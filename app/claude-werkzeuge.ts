// Die Werkzeuge von „Direkt mit Claude“ in der Akte (Stufen K1, K3, V1): die App führt sie aus, Claude bekommt nur das Ergebnis –
// und das erst nach Schleuse und Maske im Kern (lib/claudekern/lauf.ts). Alle lesen nur: Akte, Eingang, Postfach.
// Schleuse beim Lesen einer Unterlage: der Prüfkern aus Workflow PDF (dateiPruefen) muss „sauber“ melden; „Warnung“ und
// „ungeprüft“ gehen nicht hinaus. Gelesen wird der Text, den ein Mensch sieht – bei PDFs die ersten 10 Seiten, so weit der
// Prüfkern gegenliest (ohne Seitengrenze: Stufe K5). Gesundheit: erst nach dem Ja des Nutzers für diesen Auftrag (F1).
import type { FamilyRecordUnion } from "../lib/family-data-model.ts";
import type { Ausfuehrer, WerkzeugErgebnis } from "../lib/claudekern/lauf.ts";
import { Kennungen, MailMerker, akteSuchen, akteUebersicht, dokumentTitel, istGesundheit, mailGesundheit, mailStueck, mailTreffer, postNachsehen, pruefSperre, GESUNDHEIT_GRUND, type AkteDokument, type PostEingang } from "../lib/claude-akte.ts";
import { KEIN_KONTO, KEIN_POSTFACH, mailGeraet, mailTextHolen, mailZeilenHolen } from "./claude-mail";
import { inventoryTextHint, type LocalDocument } from "./local-vault";
import { loadPdfJs } from "./file-viewer";
import { dateiPruefen } from "./wfpdf-kern";

export const LESE_SEITEN = 10;
export const LESE_ZEICHEN = 40_000;

export type AkteZugang = {
  documents: LocalDocument[]; records: FamilyRecordUnion[];
  readDocument: (id: string) => Promise<File>;
  /** Der Eingang der Akte (Warteschlange) und die Bereiche, in die abgelegt werden kann. */
  eingang: PostEingang[]; bereiche: string[];
  /** Zahl der Übergaben anderer Apps, die im Pro-Tresor noch nicht abgeholt sind. Wirft oder fehlt: nicht lesbar. */
  fach?: () => Promise<number>;
};
/** Die Kennungen eines Gesprächs: Unterlagen U…, Eingänge P…, Mails M…. */
export type GespraechKennungen = { unterlagen: Kennungen; post: Kennungen; mail: MailMerker };
export const neueKennungen = (): GespraechKennungen => ({ unterlagen: new Kennungen("U"), post: new Kennungen("P"), mail: new MailMerker() });
export type Freigabe = (titel: string) => Promise<boolean>;

/** Die Schreibwege der Akte für bestätigte Vorschläge (Stufe K2). Die Hauptseite reicht sie herein; jeder gibt den Weg zurück
 *  mit (Rückgängig) oder null, wenn es keinen gibt. Aufgerufen werden sie nur aus dem Tipp auf „Bestätigen“. */
export type Rueckweg = (() => Promise<void>) | null;
export type Schreiber = {
  bereiche: string[];
  termin: (e: { art: "frist" | "aufgabe"; titel: string; datum: string; uhrzeit: string; docId: string | null }) => Promise<Rueckweg>;
  notiz: (text: string) => Promise<Rueckweg>;
  einordnen: (docId: string, bereich: string, alt: string) => Promise<Rueckweg>;
  /** Einen Eingang ablegen (wie „ablegen“ in der Eingangszentrale) oder aussortieren (Stand „Nicht übernommen“, nichts wird gelöscht). */
  postAblegen: (itemId: string, a: { bereich: string; person: string; fristTitel: string; fristDatum: string }) => Promise<Rueckweg>;
  postAussortieren: (itemId: string, standVorher: string) => Promise<Rueckweg>;
  /** Eine Unterlage aus der Akte nehmen (kommt zu „Aussortiert“; der Rückweg holt sie zurück). */
  entfernen?: (docId: string) => Promise<Rueckweg>;
};
/** Öffnet das Schreibfenster mit einem Entwurf (Postfach der Akte oder die Mail-App des Geräts). Gesendet wird dort, von der Person. */
export type MailEntwurf = (e: { an: string; betreff: string; text: string; anlage?: File | null }) => Promise<"postfach" | "mailapp">;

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
export function claudeAusfuehrer(akte: () => AkteZugang, k: GespraechKennungen, freigabe: Freigabe, freigegeben: Set<string>): Ausfuehrer {
  const kennungen = k.unterlagen;
  const nichts = (leer: string): WerkzeugErgebnis => ({ stuecke: [], gesperrt: [], leer });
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
    post_nachsehen: async () => {
      const a = akte();
      let fach: number | null = null;
      try { fach = a.fach ? await a.fach() : null; } catch { fach = null; }
      return postNachsehen(a.eingang, k.post, a.bereiche, fach);
    },
    mail_suchen: async ({ frage, tage }) => {
      const g = mailGeraet();
      if (!g) return nichts(KEIN_POSTFACH);
      const r = await mailZeilenHolen(g, tage);
      if (!r.konten) return nichts(KEIN_KONTO);
      const e = mailTreffer(r.zeilen, frage, k.mail);
      // Antwortete ein Konto nicht, steht das dabei – ein fester Satz der App, kein Inhalt aus dem Postfach.
      return r.fehler.length ? { ...e, leer: `${e.leer} (${r.fehler.join(" ")})`, stuecke: e.stuecke.map((s, i) => (i === e.stuecke.length - 1 ? { ...s, hinweis: [s.hinweis, `Nicht alle Postfächer haben geantwortet: ${r.fehler.join(" ")}`].filter(Boolean).join(" ") } : s)) } : e;
    },
    mail_lesen: async ({ kennung }) => {
      const z = k.mail.zeile(kennung);
      if (!z) return nichts(`Die Kennung ${kennung} gibt es in diesem Gespräch nicht. Erst mit mail_suchen nachsehen.`);
      const g = mailGeraet();
      if (!g) return nichts(KEIN_POSTFACH);
      const titel = z.betreff || "(ohne Betreff)", merk = `mail:${kennung}`;
      if (mailGesundheit(z) && !freigegeben.has(merk)) {
        if (!(await freigabe(titel))) return { stuecke: [], gesperrt: [{ kennung, titel, grund: GESUNDHEIT_GRUND }] };
        freigegeben.add(merk);
      }
      const m = await mailTextHolen(g, z);
      return { stuecke: [mailStueck(kennung, z, m.text, m.anhaenge)], gesperrt: [] };
    },
  };
}
