/**
 * 2.28.125 (3) (Klaus 18.12.2026 über HS5): zweites Ziel des Organizers in der Familienakte – „Private Akte“. Die Akte legt dann nichts
 * bei sich ab, sondern gibt jede im Organizer bestätigte Datei über den gemeinsamen Pro-Tresor ins Fach `eingang-private-akte`
 * (Vertrag `familienakte-uebergabe/1`, wie die übrigen Pro-Übergaben); zuletzt den Index des Organizers mit genau diesen Dateien,
 * damit die Private Akte Bereich, Art, Absender, Datum und Beträge als Vorschlag hat. Schnittstelle mit der DO-Sitzung über HS5 abzustimmen
 * (Brief `docs/BRIEF_DO-PRIVATE-AKTE_2026-12-18_ORGANIZER-ZIEL.md`). Rein, ohne Importe.
 */
// 2.28.134 (HS5 21.12.2026): drittes Ziel „Private Brain Pro“ – gleicher Weg wie die Private Akte, Fach `eingang-private-brain`
// (Vertrag familienakte-uebergabe/1, quelle „familienakte“, ziel „private-brain“; Format von der PB-Sitzung festgelegt).
export type OrganizerZiel = "familienakte" | "private-akte" | "private-brain";
/** Ziele über den Pro-Tresor (alles außer der Familienakte selbst). */
export type TresorOrganizerZiel = Exclude<OrganizerZiel, "familienakte">;
export const ORGANIZER_ZIELE: ReadonlyArray<{ id: OrganizerZiel; name: string; art: "akte" | "app"; ueber?: "pro-tresor" }> = [
  { id: "familienakte", name: "Familienakte", art: "akte" },
  { id: "private-akte", name: "Private Akte", art: "akte", ueber: "pro-tresor" },
  { id: "private-brain", name: "Private Brain Pro", art: "app", ueber: "pro-tresor" },
];
/** Fremder Wert aus der Nachricht des Rahmens: nur „private-akte“/„private-brain“ wählen ein Tresor-Ziel, alles andere (auch fehlend) = Familienakte. */
export const zielLesen = (v: unknown): OrganizerZiel => v === "private-akte" || v === "private-brain" ? v : "familienakte";
/** „an die Private Akte“, aber „an Private Brain Pro“ (App-Name ohne Artikel). */
export const zielAn = (z: TresorOrganizerZiel) => z === "private-brain" ? "an Private Brain Pro" : "an die Private Akte";
/** Alle Dateien EINER Übergabe tragen denselben Bezug (Kennung nach Regel des Kanons: [A-Za-z0-9_.-], höchstens 160). */
export const bezugFuer = (uebergabe: string) => `organizer-${uebergabe.replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 140) || "uebergabe"}`;
/** Dokument-Kennung je Datei aus ihrer Prüfsumme – dieselbe Datei hat bei erneuter Übergabe dieselbe Kennung. */
export const dokumentIdFuer = (sha256: string) => `organizer:${sha256.slice(0, 32)}`;
export const INDEX_DOKUMENT = (uebergabe: string) => `organizer:index:${uebergabe.replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 120) || "uebergabe"}`;
export const INDEX_NAME = "organizer-index.json";

/** Was wirklich im Tresor-Fach angekommen ist: Name, Größe und Prüfsumme der gesendeten Bytes (aus dem Übergabevertrag). */
export type Gesendet = { pfad: string; name: string; groesse: number; sha256: string };
type IndexEintrag = Record<string, unknown> & { pfad: string };
const istEintrag = (e: unknown): e is IndexEintrag => !!e && typeof e === "object" && typeof (e as { pfad?: unknown }).pfad === "string";
const dateiname = (p: string) => p.split(/[\\/]/).filter(Boolean).pop() || p;

/** Der Eintrag des Organizers zu einer gesendeten Datei – mit Name, Größe und Prüfsumme der GESENDETEN Bytes. 2.28.142 (Bitte von Private Brain
 *  Pro): eine PDF kann beim Senden noch bereinigt werden; stand im Index die alte Prüfsumme (oder keine), bekam die Datei drüben bei gleichem
 *  Namen die Angaben einer anderen. Die Prüfsumme des Briefs vor dem Bereinigen bleibt als `bereinigtVon` stehen. */
export function eintragFuer(indexText: string, g: Gesendet): IndexEintrag | null {
  const o = indexLesen(indexText); if (!o) return null;
  const k = (p: string) => p.toLocaleLowerCase("de"), alle = o.dateien.filter(istEintrag);
  if ((globalThis as { __indexSummeAlt?: boolean }).__indexSummeAlt) return alle.find((x) => k(x.pfad) === k(g.pfad)) || null; // Gegenprobe: Stand bis 2.28.141
  // Der Index der Hülle ist flach (nur Dateinamen, je Name höchstens einmal), der Pfad der Datei kann einen Ordner tragen.
  const e = alle.find((x) => x.pfad === g.pfad) || alle.find((x) => k(x.pfad) === k(g.pfad)) || alle.find((x) => x.pfad === dateiname(g.pfad)) || alle.find((x) => k(x.pfad) === k(dateiname(g.pfad)));
  if (!e) return null;
  const vorher = typeof e.sha256 === "string" && /^[0-9a-f]{64}$/i.test(e.sha256) ? e.sha256.toLowerCase() : "";
  return { ...e, name: g.name, groesse: g.groesse, sha256: g.sha256, ...(!e.bereinigtVon && vorher && vorher !== g.sha256 ? { bereinigtVon: vorher } : {}) };
}
function indexLesen(indexText: string): (Record<string, unknown> & { dateien: unknown[] }) | null {
  let o: { format?: unknown; dateien?: unknown };
  try { o = JSON.parse(indexText); } catch { return null; }
  return o && typeof o === "object" && o.format === "datei-organizer-index" && Array.isArray(o.dateien) ? o as Record<string, unknown> & { dateien: unknown[] } : null;
}
/** Index für das Tresor-Fach: genau die Einträge der gesendeten Dateien, sonst unverändert. null, wenn er nicht lesbar ist. */
export function indexFuer(indexText: string, eintraege: readonly unknown[]): string | null {
  const o = indexLesen(indexText);
  return o ? JSON.stringify({ ...o, dateien: eintraege }) : null;
}

/** Satz für die Leiste der Hülle und die Antwort an den Organizer. */
export function privateAkteAntwort(o: { gesendet: number; gesamt: number; fehler: number; unbestaetigt: number; /** die Sortierung (Index) ließ sich nicht senden */ ohneSortierung?: boolean; /** Ort des Tresors, in dem die Dateien jetzt liegen (2.28.144) */ ort?: string }, ziel: TresorOrganizerZiel = "private-akte"): string {
  const teile = [`${o.gesendet === o.gesamt && o.gesamt && !o.ohneSortierung ? "✓ " : ""}${o.gesendet} von ${o.gesamt} ${zielAn(ziel)} übergeben (${o.ort ? `Tresor „${o.ort}“` : "Pro-Tresor"}) – ${ziel === "private-brain" ? "es holt" : "sie holt"} die Dateien beim nächsten Öffnen ab.`];
  if (o.fehler) teile.push(`${o.fehler} nicht übergeben – Grund an der Zeile.`);
  if (o.ohneSortierung) teile.push("Die Sortierung ging nicht mit; sie wird beim nächsten Übergeben nachgereicht.");
  if (o.unbestaetigt) teile.push(`${o.unbestaetigt} ${o.unbestaetigt === 1 ? "bleibt" : "bleiben"} im Organizer, bis du sie bestätigst.`);
  return teile.join(" ");
}
