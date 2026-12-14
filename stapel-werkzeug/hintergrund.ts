/** „Im Hintergrund vorbereiten“ im Modus „organizer“ (Paket 119 Punkt 9, HS2 14.12.2026): Lesen, Texterkennung und Trennvorschläge laufen
 *  ohne offenes Fenster; am Ende gehen die Teile nach dem Vorschlag (Rückseiten mit Kleingedrucktem nach der gemerkten Wahl) über den
 *  Anschluss `uebergeben` in die Liste der App – nicht in einen Eingang. Fortschritt als EINE benannte Zeile (B7) über `vorgang`; am Ende
 *  dieselbe Zeile als fertige Meldung mit Link (z. B. „Im Organizer ansehen“). Die Liste der App ist ein Arbeitsstand: dort lässt sich
 *  jeder Teil ansehen, neu trennen oder zusammenführen. Ohne App-Namen: Name und Link-Text kommen vom Aufrufer. */
import { kleingedrucktAnwenden, kleingedrucktFinden, teileAusSchnitten, teilName, teilText } from "./kern/index.ts";
import type { StapelAnalyse, StapelDienste } from "./dienste";
import type { StapelAnschluss, StapelHintergrund, StapelQuelle, StapelTeil } from "./anschluss";
import { kleinLesen } from "./lernen";

/** Eine Zeile für die Fortschritts-Anzeige der App (B7). `fertig` = kein Balken mehr, nur die Meldung (mit Link). */
export type VorgangZeile = { id: string; name: string; n?: number; gesamt?: number; text?: string; ende?: boolean; fertig?: boolean; link?: { text: string; ziel: string } };
export type OrganizerHgStand = { laeuft: boolean; text?: string; briefe: number; fehler?: string; fertig: number; gesamt: number; teile: number };

/** Teile eines gelesenen Stapels nach dem Vorschlag (ohne Bestätigung): Schnitte, vorgeschlagene Weglassungen, Kleingedrucktes. */
export function vorschlagTeile(a: StapelAnalyse, kleingedruckt?: string): number[][] {
  const lern = kleinLesen(kleingedruckt);
  let st: { schnitte: Map<number, string>; weg: Map<number, string> } = { schnitte: new Map(a.vorschlag.schnitte), weg: new Map(Object.entries(a.wegGrund || {}).map(([i, g]) => [Number(i), String(g)])) };
  for (const k of kleingedrucktFinden(a.seiten, [...st.weg.keys()])) st = kleingedrucktAnwenden(st.schnitte, st.weg, k.seite, lern[k.art]?.wahl || "anhaengen");
  return teileAusSchnitten(a.seiten.length, st.schnitte.keys(), st.weg.keys());
}

export function organizerHintergrund(o: {
  dienste: StapelDienste; uebergeben: StapelAnschluss["uebergeben"];
  /** Name der Zeile (z. B. „Stapel prüfen“), Link am Ende (z. B. { text: "Im Organizer ansehen", ziel: "organizer" }) */
  name: string; link?: { text: string; ziel: string };
  vorgang?: (m: VorgangZeile) => void;
  /** Schlüssel der Lernpaare Kleingedrucktes (wie `speicher.kleingedruckt` im Anschluss) */
  kleingedruckt?: string;
}): StapelHintergrund<OrganizerHgStand> {
  let job: OrganizerHgStand | null = null;
  const hoerer = new Set<(j: OrganizerHgStand | null) => void>();
  const id = "stapel-hintergrund";
  const melden = () => { const j = job; hoerer.forEach((h) => h(j ? { ...j } : null)); };
  const zeile = (m: Omit<VorgangZeile, "id" | "name">) => { try { o.vorgang?.({ id, name: o.name, ...m }); } catch { /* Anzeige stört den Lauf nicht */ } };
  return {
    fenster: () => undefined,
    hoeren: (h) => { hoerer.add(h); return () => { hoerer.delete(h); }; },
    stand: () => job,
    // Die Teile sind schon in der Liste – im Fenster gibt es nichts zu übernehmen.
    uebernehmen: () => { if (!job || job.laeuft) return null; job = null; melden(); return null; },
    starten: (quellen: StapelQuelle[]) => {
      if (job?.laeuft) return false;
      const j: OrganizerHgStand = { laeuft: true, briefe: 0, fertig: 0, gesamt: quellen.length, teile: 0, text: "" };
      job = j; melden(); zeile({ n: 0, gesamt: quellen.length, text: "wird gelesen …" });
      void (async () => {
        for (const [i, q] of quellen.entries()) {
          if (!q.file) continue;
          try {
            const a = await o.dienste.stapelLesen(q.file, (t) => { j.text = `Stapel ${i + 1} von ${quellen.length} · ${t}`; melden(); zeile({ n: i, gesamt: quellen.length, text: j.text }); });
            const teile = vorschlagTeile(a, o.kleingedruckt);
            const ganz = teile.length === 1 && teile[0].length === a.seiten.length;
            const dateien = ganz ? [q.file] : await o.dienste.stapelTeilen(q.file, a, teile, (nr, anz) => teilName(q.name, nr, anz));
            const fertige: StapelTeil[] = dateien.map((datei, x) => ({ datei, text: teilText(a, (ganz ? [a.seiten.map((_, s) => s)] : teile)[x] || []), seiten: (ganz ? [a.seiten.map((_, s) => s)] : teile)[x] || [] }));
            j.teile += (await o.uebergeben(q, fertige, !ganz)).length;
            j.briefe += teile.length; j.fertig = i + 1; melden(); zeile({ n: i + 1, gesamt: quellen.length, text: `${j.teile} ${j.teile === 1 ? "Teil" : "Teile"} in der Liste` });
            void o.dienste.stapelVergessen(q.file);
          } catch (e) {
            j.fehler = (e as Error)?.name === "StapelAbgebrochen" ? `Angehalten bei Stapel ${i + 1} von ${quellen.length} – gelesene Seiten sind gemerkt.` : `„${q.name}“: ${e instanceof Error ? e.message : "nicht lesbar"}`;
            break;
          }
        }
        j.laeuft = false; j.text = ""; melden();
        zeile({ fertig: true, text: j.fehler ? `${j.teile} ${j.teile === 1 ? "Teil" : "Teile"} in der Liste · ${j.fehler}` : `✓ ${j.teile} ${j.teile === 1 ? "Teil" : "Teile"} in der Liste`, ...(o.link ? { link: o.link } : {}) });
      })();
      return true;
    },
  };
}
