/** „Stapel prüfen“ im Hintergrund (Klaus 09.12.2026 über die Hauptsitzung): nach dem Start per Tipp läuft alles bis zur ersten Bestätigung
 *  ohne offenes Fenster – Lesen, Texterkennung, Trennblatt, Trennvorschläge – Stapel für Stapel. Am Ende meldet die Akte
 *  „n Briefe bereit zum Prüfen“ (Ereignis STAPEL_BEREIT); „Prüfen“ (STAPEL_PRUEFEN_OEFFNEN) öffnet das Werkzeug bei Schritt 2 mit den fertigen
 *  Ergebnissen. Kein Beobachten von Ordnern – nur, was der Nutzer gewählt und gestartet hat. Android hält die App über den Dauerdienst wach. */
import type { StapelAnalyse } from "./stapel-trennen";
import type { StapelQuelle } from "./stapel-pruefen";

export const STAPEL_BEREIT = "familienakte:stapel-bereit";
export const STAPEL_PRUEFEN_OEFFNEN = "familienakte:stapel-pruefen-oeffnen";

export type HintergrundStand = { quellen: StapelQuelle[]; fertig: number; briefe: number; laeuft: boolean; text: string; fehler: string; analysen: Map<string, StapelAnalyse>; uebernommen?: boolean;
  /** 2.28.120 Punkt 10: „Anhalten“ getippt – hält nach der aktuellen Datei an */ haltWunsch?: boolean };
let job: HintergrundStand | null = null;
const hoerer = new Set<(s: HintergrundStand | null) => void>();
const melden = () => hoerer.forEach((h) => h(job));

export const hintergrundStand = () => job;
/** Ist das Werkzeug offen? Dann zeigt es selbst „✓ n Briefe bereit“; nur bei geschlossenem Fenster kommt eine Mitteilung (Android). */
let fensterOffen = false;
export function hintergrundFenster(offen: boolean) { fensterOffen = offen; }
export function hintergrundHoeren(h: (s: HintergrundStand | null) => void) { hoerer.add(h); return () => { hoerer.delete(h); }; }
/** Das Werkzeug übernimmt einen fertigen Auftrag (ein laufender bleibt im Hintergrund und meldet sich am Ende). */
export function hintergrundUebernehmen(): HintergrundStand | null { const j = job; if (!j || j.laeuft) return null; j.uebernommen = true; job = null; melden(); return j; }

/** 2.28.120 Punkt 10: „Anhalten“ – nach der aktuellen Datei; Gelesenes bleibt gemerkt. */
export function hintergrundAnhalten() { if (job?.laeuft) { job.haltWunsch = true; melden(); } }

/** Startet das Lesen aller gewählten Stapel (Dateien schon geholt). Läuft schon einer, wird nichts neu gestartet. */
export function hintergrundStarten(quellen: StapelQuelle[]) {
  if (job?.laeuft) return false;
  const j: HintergrundStand = { quellen, fertig: 0, briefe: 0, laeuft: true, text: "", fehler: "", analysen: new Map() };
  job = j; melden();
  void (async () => {
    const { stapelLesen } = await import("./stapel-trennen"); // erst beim Start laden (die Akte bindet nur die Ereignisnamen ein)
    // 2.28.122 (Nachttest): EIN Wachdienst über alle Stapel – sonst ist er zwischen zwei Stapeln kurz aus (das Lesen je Stapel
    // startet und beendet ihn selbst), und bei ausgeschaltetem Bildschirm schläft die App genau dort ein.
    const { arbeitDienst } = await import("./arbeit-dienst");
    await arbeitDienst.start(`Stapel 1 von ${quellen.length}`, "Familienakte liest Stapel", hintergrundAnhalten);
    const fehler: string[] = [];
    try {
    for (const [i, q] of quellen.entries()) {
      if (j.haltWunsch) { fehler.push(`Angehalten nach Stapel ${i} von ${quellen.length} – gelesene Seiten sind gemerkt.`); break; }
      if (!q.file) continue;
      try {
        const a = await stapelLesen(q.file, (t) => { j.text = `Stapel ${i + 1} von ${quellen.length} · ${t}`; melden(); }, { nachlesen: true }); // HS2: schlecht gelesene Seite einmal mit „Genau“
        j.analysen.set(q.key, a); j.fertig = i + 1; j.briefe += a.teile.length; melden();
      } catch (e) {
        if ((e as Error)?.name === "StapelAbgebrochen") { fehler.push(`Angehalten bei Stapel ${i + 1} von ${quellen.length} – gelesene Seiten sind gemerkt.`); break; }
        fehler.push(`„${q.name}“: ${e instanceof Error ? e.message : "nicht lesbar"}`); // 2.28.120: der Lauf hält nicht an – der nächste Stapel kommt dran
      }
    }
    } finally { await arbeitDienst.stop(); }
    j.fehler = fehler.join(" · ");
    j.laeuft = false; j.text = ""; melden();
    if (j.uebernommen) return;
    window.dispatchEvent(new CustomEvent(STAPEL_BEREIT, { detail: { briefe: j.briefe, stapel: j.fertig, gesamt: quellen.length, fehler: j.fehler } }));
    // Klaus 10.12.2026: Fenster zu → zusätzlich eine Mitteilung in der Android-Leiste; Antippen öffnet die App, oben steht „Jetzt prüfen“.
    if (!fensterOffen) { await arbeitDienst.fertig(`${j.briefe} ${j.briefe === 1 ? "Brief" : "Briefe"} bereit zum Prüfen`, "Stapel prüfen: antippen und „Jetzt prüfen“ wählen."); }
  })();
  return true;
}
