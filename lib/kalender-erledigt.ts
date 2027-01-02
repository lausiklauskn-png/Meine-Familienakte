/** Erledigt-Merker (2.28.122, HS4 nach Klaus' Test: abgehakte Termine kamen beim Holen aus dem Kalender wieder).
 *
 *  Ein erledigter, archivierter (auch „im Kalender gelöscht“), zurückgestellter oder in den Papierkorb gelegter Termin darf durch
 *  Kalender holen, Doppelte zusammenführen oder Backup einlesen nie wieder als offener Termin entstehen. Erkannt wird er an
 *  - seiner Herkunft beim Anbieter („anbieter:kennung“ aus kalenderQuelle und den Zuordnungen), oder
 *  - Titel (ohne Groß-/Kleinschreibung und Leerzeichen), Tag und Uhrzeit.
 *  Damit greift es auch, wenn derselbe Termin über einen anderen Anbieter kommt, seine Kennung beim Anbieter sich änderte oder sein
 *  Titel dort geändert wurde (dann über die Kennung).
 *  Die Liste im Register (`kalenderErledigt`) hält die Merkmale auch dann, wenn der Datensatz selbst nicht mehr da ist (Papierkorb geleert).
 *  Wird ein Termin wieder geöffnet, fällt sein Merker weg. Reine Rechnung, ohne Dateizugriff. */
import type { FamilyRecordUnion } from "./family-data-model.ts";
import { istTermin, kalenderFelder, kurzHash, type KalenderAnbieter } from "./kalender.ts";
import { erledigtGewinnt, fertigerTermin, merkerAus, recordSchluessel, terminSchluessel } from "./kalender-doppelte.ts";
export { erledigtGewinnt, fertigerTermin };

export type ErledigtMerker = {
  /** Kennungen beim Anbieter: „google:abc“, „microsoft:xyz“, „uid:…“ */
  k: string[];
  /** „titel|tag|uhrzeit“ (terminSchluessel) oder null; nach „Endgültig löschen“ nur noch sein Abdruck „#…“, daraus ist nichts zurückzulesen */
  s: string | null;
  /** Kennung des Datensatzes in der Akte */
  id: string;
  /** im Papierkorb (gelöscht) statt erledigt/archiviert – „Jetzt holen“ nach dem Neuverbinden darf solche zurückholen (Klaus 04.12.2026) */
  g?: true;
  am: string;
};
export const MERKER_HOECHSTENS = 3000;

const kurz = (s: string) => `#${kurzHash(s)}${kurzHash(`2|${s}`)}`;
/** Endgültig gelöscht: vom Termin bleibt nur, woran ihn Kalender, Abgleich und Familiengruppe erkennen (2.28.169, HS-GELD: Titel und Tag standen weiter im Verzeichnis). */
export const geleert = (r: FamilyRecordUnion) => Boolean((r.data as { endgueltig?: string }).endgueltig);
const BLEIBT = ["geloeschtAm", "kalender", "kalenderQuelle", "kalenderEintragen", "kalenderErledigt", "familie"];
export function leeren(r: FamilyRecordUnion, am: string): void {
  /* Abdruck von Titel und Tag: daran erkennt ein zweites Gerät, das denselben Termin aus demselben Kalender holt, dass er weg ist. Nicht lesbar; wer Titel und Tag schon weiß, könnte ihn nachrechnen */ const s = (globalThis as { __spurAlt?: boolean }).__spurAlt /* nur Gegenprobe */ ? "" : recordSchluessel(r);
  const d = r.data as Record<string, unknown>; r.data = { title: "Endgültig gelöscht", ...(s ? { spur: kurz(s) } : {}), ...Object.fromEntries(BLEIBT.filter((k) => d[k] !== undefined).map((k) => [k, d[k]])), endgueltig: am } as unknown as typeof r.data;
  r.notes = null; r.status = "archiviert"; r.updatedAt = am;
}
const geloescht = (r: FamilyRecordUnion) => Boolean((r.data as { geloeschtAm?: string }).geloeschtAm);

/** Kennungen eines Datensatzes beim Anbieter. */
export function kennungenVon(r: FamilyRecordUnion): string[] {
  const f = kalenderFelder(r); const k = new Set<string>();
  if (f.kalenderQuelle?.anbieter && f.kalenderQuelle.eintragId) k.add(`${f.kalenderQuelle.anbieter}:${f.kalenderQuelle.eintragId}`);
  for (const z of f.kalender || []) if (z.anbieter && z.eintragId) k.add(`${z.anbieter}:${z.eintragId}`);
  return [...k];
}
/** Kennungen eines Termins beim Anbieter (zum Vergleich). */
export function kennungenDort(anbieter: KalenderAnbieter, t: { eintragId: string; uid?: string | null }): string[] {
  return [`${anbieter}:${t.eintragId}`, ...(t.uid ? [`uid:${t.uid}`] : [])];
}

/** Merker aus den Datensätzen nachziehen: fertige kommen dazu bzw. werden erneuert, wieder geöffnete fallen weg, Merker von Datensätzen,
 *  die es nicht mehr gibt, bleiben (höchstens MERKER_HOECHSTENS, neueste zuerst). */
export function merkerPflegen(alt: ErledigtMerker[] | undefined, records: FamilyRecordUnion[], jetzt = new Date().toISOString()): ErledigtMerker[] {
  const da = new Map(records.filter(istTermin).map((r) => [r.id, r]));
  const vorher = new Map((Array.isArray(alt) ? alt : []).map((m) => [m.id, m]));
  const neu: ErledigtMerker[] = [];
  for (const r of da.values()) {
    if (!fertigerTermin(r)) continue;
    const m: ErledigtMerker = { k: kennungenVon(r), s: recordSchluessel(r), id: r.id, ...(geloescht(r) ? { g: true as const } : {}), am: vorher.get(r.id)?.am || jetzt };
    const v = vorher.get(r.id);
    // bekannte Kennungen behalten (der Abgleich löst Zuordnungen beim Löschen), nur dazunehmen
    if (v) for (const k of v.k) if (!m.k.includes(k)) m.k.push(k);
    if (!m.s && v?.s) m.s = v.s;
    if (geleert(r)) m.s = (r.data as { spur?: string }).spur || (m.s && !m.s.startsWith("#") ? kurz(m.s) : m.s);
    neu.push(m);
  }
  for (const v of vorher.values()) if (!da.has(v.id)) neu.push(v); // Datensatz weg (Papierkorb geleert): Merker bleibt
  return neu.sort((a, b) => b.am.localeCompare(a.am)).slice(0, MERKER_HOECHSTENS);
}

/** Ist dieser Termin beim Anbieter ein schon erledigter (bzw. archivierter, gelöschter) der Akte? Liefert die Kennung des Datensatzes
 *  (oder null, wenn nur der Merker blieb) – sonst undefined. `geloeschteNeu`: gelöschte zählen nicht (Klaus 04.12.2026). */
export function erledigtTreffer(records: FamilyRecordUnion[], merker: ErledigtMerker[] | undefined, anbieter: KalenderAnbieter,
  t: { eintragId: string; uid?: string | null }, felder: { title: string; dueAt: string; dueTime: string | null }, o: { geloeschteNeu?: boolean } = {}): { recordId: string | null } | undefined {
  if (merkerAus()) return undefined;
  const dort = new Set(kennungenDort(anbieter, t));
  const s = terminSchluessel(felder.title, felder.dueAt, felder.dueTime);
  const passt = (k: string[], sch: string | null) => k.some((x) => dort.has(x)) || (!!s && (sch === s || sch === kurz(s)));
  const ids = new Set<string>();
  // zuerst über die Kennung (genauer), dann über Titel/Tag/Uhrzeit
  const kandidaten = records.filter((r) => fertigerTermin(r) && !(o.geloeschteNeu && geloescht(r)));
  for (const r of kandidaten) { ids.add(r.id); if (kennungenVon(r).some((x) => dort.has(x))) return { recordId: r.id }; }
  for (const r of kandidaten) if (s && recordSchluessel(r) === s) return { recordId: r.id };
  const alle = new Set(records.filter((r) => !geleert(r)).map((r) => r.id));
  for (const m of merker || []) {
    if (alle.has(m.id)) continue; // Datensatz da: oben schon entschieden (z. B. wieder geöffnet → kein Treffer)
    if (o.geloeschteNeu && m.g) continue;
    if (passt(m.k, m.s)) return { recordId: null };
  }
  return undefined;
}
