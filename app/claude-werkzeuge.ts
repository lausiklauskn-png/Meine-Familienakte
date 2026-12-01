// Die Werkzeuge von „Direkt mit Claude“ in der Akte (Stufe K1): die App führt sie aus, Claude bekommt nur das Ergebnis –
// und das erst nach Schleuse und Maske im Kern (lib/claudekern/lauf.ts). Alle drei lesen nur.
// Schleuse beim Lesen einer Unterlage: der Prüfkern aus Workflow PDF (dateiPruefen) muss „sauber“ melden; „Warnung“ und
// „ungeprüft“ gehen nicht hinaus. Gelesen wird der Text, den ein Mensch sieht – bei PDFs die ersten 10 Seiten, so weit der
// Prüfkern gegenliest (ohne Seitengrenze: Stufe K5). Gesundheit: erst nach dem Ja des Nutzers für diesen Auftrag (F1).
import type { FamilyRecordUnion } from "../lib/family-data-model.ts";
import type { Ausfuehrer, WerkzeugErgebnis } from "../lib/claudekern/lauf.ts";
import { Kennungen, akteSuchen, akteUebersicht, dokumentTitel, istGesundheit, pruefSperre, type AkteDokument } from "../lib/claude-akte.ts";
import { inventoryTextHint, type LocalDocument } from "./local-vault";
import { loadPdfJs } from "./file-viewer";
import { dateiPruefen } from "./wfpdf-kern";

export const LESE_SEITEN = 10;
export const LESE_ZEICHEN = 40_000;

export type AkteZugang = {
  documents: LocalDocument[]; records: FamilyRecordUnion[];
  readDocument: (id: string) => Promise<File>;
};
export type Freigabe = (titel: string) => Promise<boolean>;

/** Die Schreibwege der Akte für bestätigte Vorschläge (Stufe K2). Die Hauptseite reicht sie herein; jeder gibt den Weg zurück
 *  mit (Rückgängig) oder null, wenn es keinen gibt. Aufgerufen werden sie nur aus dem Tipp auf „Bestätigen“. */
export type Rueckweg = (() => Promise<void>) | null;
export type Schreiber = {
  bereiche: string[];
  termin: (e: { art: "frist" | "aufgabe"; titel: string; datum: string; uhrzeit: string; docId: string | null }) => Promise<Rueckweg>;
  notiz: (text: string) => Promise<Rueckweg>;
  einordnen: (docId: string, bereich: string, alt: string) => Promise<Rueckweg>;
};

const istPdf = (f: File) => /\.pdf$/i.test(f.name) || f.type === "application/pdf";

async function pdfSeiten(file: File): Promise<{ text: string; gelesen: number; gesamt: number }> {
  type Seite = { getTextContent: () => Promise<{ items: Array<{ str?: string; hasEOL?: boolean }> }> };
  const lib = await loadPdfJs();
  const doc = await (lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise as unknown as Promise<{ numPages: number; getPage: (n: number) => Promise<Seite> }>);
  const teile: string[] = [], gelesen = Math.min(doc.numPages, LESE_SEITEN);
  for (let n = 1; n <= gelesen; n++) {
    const inhalt = await (await doc.getPage(n)).getTextContent();
    teile.push(inhalt.items.map((i) => (i.str || "") + (i.hasEOL ? "\n" : " ")).join("").replace(/[ \t]+/g, " ").trim());
  }
  return { text: teile.filter(Boolean).join("\n\n"), gelesen, gesamt: doc.numPages };
}

/** Baut die Ausführer für ein Gespräch. `akte` liefert bei jedem Aufruf den aktuellen Stand; `freigabe` fragt den Nutzer;
 *  `freigegeben` gilt für einen Auftrag und wird vom Fenster vor jedem neuen Auftrag geleert. */
export function claudeAusfuehrer(akte: () => AkteZugang, kennungen: Kennungen, freigabe: Freigabe, freigegeben: Set<string>): Ausfuehrer {
  const lesen = async (kennung: string): Promise<WerkzeugErgebnis> => {
    const a = akte();
    const id = kennungen.id(kennung);
    const d = id ? a.documents.find((x) => x.id === id && !x.aussortiert) : undefined;
    if (!d) return { stuecke: [], gesperrt: [], leer: `Die Kennung ${kennung} gibt es in diesem Gespräch nicht. Erst mit suchen nachsehen.` };
    const titel = dokumentTitel(d as AkteDokument);
    const sperre = (grund: string): WerkzeugErgebnis => ({ stuecke: [], gesperrt: [{ kennung, titel, grund }] });
    if (istGesundheit(d as AkteDokument) && !freigegeben.has(d.id)) {
      if (!(await freigabe(titel))) return sperre("Gesundheit: von der Person für diesen Auftrag nicht freigegeben");
      freigegeben.add(d.id);
    }
    let datei: File;
    try { datei = await a.readDocument(d.id); } catch (e) { return sperre(`Datei nicht erreichbar (${e instanceof Error ? e.message : String(e)})`); }
    const nichtSauber = pruefSperre(await dateiPruefen(datei.name, datei));
    if (nichtSauber) return sperre(nichtSauber);

    let text = "", hinweis = "";
    if (istPdf(datei)) {
      const r = await pdfSeiten(datei);
      text = r.text;
      if (r.gesamt > r.gelesen) hinweis = `nur die ersten ${r.gelesen} von ${r.gesamt} Seiten`;
      if (!text.trim()) {
        try { const { dokumentTextOcr } = await import("./ki-auftrag-dialog"); text = await dokumentTextOcr(datei); if (text.trim()) hinweis = "per Texterkennung gelesen, kann Lesefehler enthalten"; } catch { /* unten: kein Text */ }
      }
    } else text = (await inventoryTextHint(datei)).textHint;
    if (!text.trim()) return { stuecke: [], gesperrt: [], leer: `${kennung} hat keinen lesbaren Text (Scan oder Foto ohne erkannten Text).` };
    if (text.length > LESE_ZEICHEN) { text = text.slice(0, LESE_ZEICHEN); hinweis = [hinweis, `gekürzt auf ${LESE_ZEICHEN.toLocaleString("de-DE")} Zeichen`].filter(Boolean).join("; "); }
    const kopf = [d.category ? `Bereich: ${d.category}` : "", d.documentDate ? `Datum: ${d.documentDate}` : ""].filter(Boolean).join(" · ");
    return { stuecke: [{ kennung, art: "unterlage", titel, text: [kopf, text].filter(Boolean).join("\n\n"), ...(hinweis ? { hinweis } : {}) }], gesperrt: [] };
  };
  return {
    suchen: async ({ frage }) => { const a = akte(); return akteSuchen(frage, a.documents as AkteDokument[], a.records, kennungen); },
    unterlage_lesen: ({ kennung }) => lesen(kennung),
    uebersicht: async () => { const a = akte(); return akteUebersicht(a.documents as AkteDokument[], a.records); },
  };
}
