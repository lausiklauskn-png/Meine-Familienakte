/**
 * 2.28.125 (3) (Klaus 18.12.2026 über HS5): zweites Ziel des Organizers in der Familienakte – „Private Akte“. Die Akte legt dann nichts
 * bei sich ab, sondern gibt jede im Organizer bestätigte Datei über den gemeinsamen Pro-Tresor ins Fach `eingang-private-akte`
 * (Vertrag `familienakte-uebergabe/1`, wie die übrigen Pro-Übergaben); zuletzt den Index des Organizers mit genau diesen Dateien,
 * damit die Private Akte Bereich, Art, Absender, Datum und Beträge als Vorschlag hat. Schnittstelle mit der DO-Sitzung über HS5 abzustimmen
 * (Brief `docs/BRIEF_DO-PRIVATE-AKTE_2026-12-18_ORGANIZER-ZIEL.md`). Rein, ohne Importe.
 */
export type OrganizerZiel = "familienakte" | "private-akte";
export const ORGANIZER_ZIELE: ReadonlyArray<{ id: OrganizerZiel; name: string; art: "akte"; ueber?: "pro-tresor" }> = [
  { id: "familienakte", name: "Familienakte", art: "akte" },
  { id: "private-akte", name: "Private Akte", art: "akte", ueber: "pro-tresor" },
];
/** Fremder Wert aus der Nachricht des Rahmens: nur „private-akte“ wählt das zweite Ziel, alles andere (auch fehlend) = Familienakte. */
export const zielLesen = (v: unknown): OrganizerZiel => v === "private-akte" ? "private-akte" : "familienakte";
/** Alle Dateien EINER Übergabe tragen denselben Bezug (Kennung nach Regel des Kanons: [A-Za-z0-9_.-], höchstens 160). */
export const bezugFuer = (uebergabe: string) => `organizer-${uebergabe.replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 140) || "uebergabe"}`;
/** Dokument-Kennung je Datei aus ihrer Prüfsumme – dieselbe Datei hat bei erneuter Übergabe dieselbe Kennung. */
export const dokumentIdFuer = (sha256: string) => `organizer:${sha256.slice(0, 32)}`;
export const INDEX_DOKUMENT = (uebergabe: string) => `organizer:index:${uebergabe.replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 120) || "uebergabe"}`;
export const INDEX_NAME = "organizer-index.json";

/** Der Index nur mit den übergebenen Dateien (Pfad gleich, ohne Groß/klein); sonst unverändert. null, wenn er nicht lesbar ist. */
export function indexFuer(indexText: string, pfade: readonly string[]): string | null {
  let o: { format?: unknown; dateien?: unknown };
  try { o = JSON.parse(indexText); } catch { return null; }
  if (!o || typeof o !== "object" || o.format !== "datei-organizer-index" || !Array.isArray(o.dateien)) return null;
  const k = (p: string) => p.toLocaleLowerCase("de");
  const da = new Set(pfade.map(k));
  return JSON.stringify({ ...o, dateien: o.dateien.filter((e) => !!e && typeof e === "object" && typeof (e as { pfad?: unknown }).pfad === "string" && da.has(k((e as { pfad: string }).pfad))) });
}

/** Satz für die Leiste der Hülle und die Antwort an den Organizer. */
export function privateAkteAntwort(o: { gesendet: number; gesamt: number; fehler: number; unbestaetigt: number }): string {
  const teile = [`${o.gesendet === o.gesamt && o.gesamt ? "✓ " : ""}${o.gesendet} von ${o.gesamt} an die Private Akte übergeben (Pro-Tresor) – sie holt die Dateien beim nächsten Öffnen ab.`];
  if (o.fehler) teile.push(`${o.fehler} nicht übergeben – Grund an der Zeile.`);
  if (o.unbestaetigt) teile.push(`${o.unbestaetigt} ${o.unbestaetigt === 1 ? "bleibt" : "bleiben"} im Organizer, bis du sie bestätigst.`);
  return teile.join(" ");
}
