/** Doppelte Termine (Klaus 03.12.2026: „gleiche Termine beim Einlesen erkennen“ und „Doppelte zusammenführen, den du vorher bestätigst“).
 *
 *  Als gleich gelten zwei offene Termine (Frist oder Aufgabe), wenn
 *  - sie aus demselben Eintrag beim Anbieter stammen (gleiche Kennung bzw. UID), oder
 *  - Titel (ohne Groß-/Kleinschreibung und Leerzeichen), Tag und Uhrzeit gleich sind.
 *  Behalten wird ab Werk der ältere; er bekommt Notiz, Farbe und Erinnerungen des anderen, wenn er selbst keine hat.
 *  Reine Rechnung ohne Dateizugriff – das Zusammenführen selbst macht local-vault (der andere geht in den Papierkorb). */
import type { FamilyRecordUnion } from "./family-data-model.ts";
import { istTermin, kalenderFelder } from "./kalender.ts";

/** Titel ohne Groß-/Kleinschreibung, Leerzeichen und Satzzeichen am Rand. */
export const titelKern = (t: unknown) => String(t || "").toLocaleLowerCase("de").replace(/\s+/g, "").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

/** Schlüssel „Titel|Tag|Uhrzeit“ eines Termins oder null, wenn ein Teil fehlt. */
export function terminSchluessel(titel: unknown, tag: unknown, zeit: unknown): string | null {
  const k = titelKern(titel), d = String(tag || "").slice(0, 10);
  if (!k || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  return `${k}|${d}|${String(zeit || "").slice(0, 5)}`;
}
export const recordSchluessel = (r: FamilyRecordUnion) => { const d = r.data as { title?: string; dueAt?: string; dueTime?: string | null }; return terminSchluessel(d.title, d.dueAt, d.dueTime); };

/** Kennung beim Anbieter (eingelesen) – „anbieter|eintrag“; dazu die UID, wenn bekannt. */
function herkunft(r: FamilyRecordUnion): string[] {
  const q = kalenderFelder(r).kalenderQuelle; if (!q) return [];
  return [`${q.anbieter}|${q.kalenderId}|${q.eintragId}`];
}

export const lebenderTermin = (r: FamilyRecordUnion) => istTermin(r) && r.status !== "archiviert" && !(r.data as { geloeschtAm?: string }).geloeschtAm;
/** Nur Proben: Gegenprobe „alter Stand“ (vor 2.28.122) */
export const merkerAus = () => Boolean((globalThis as { __erledigtMerkerAus?: boolean }).__erledigtMerkerAus);
/** 2.28.122 (Erledigt-Merker): Termin, der nicht wieder offen werden darf – erledigt, archiviert, zurückgestellt oder im Papierkorb. */
export const fertigerTermin = (r: FamilyRecordUnion) => istTermin(r) && (["erledigt", "archiviert", "zurückgestellt"].includes(String(r.status)) || Boolean((r.data as { geloeschtAm?: string }).geloeschtAm));
/** 2.28.122: „Erledigt gewinnt“ beim Zusammenführen zweier gleicher Termine – ist einer erledigt, ist es der behaltene auch. */
export function erledigtGewinnt(behalten: FamilyRecordUnion, anderer: FamilyRecordUnion): { status?: string; completedAt?: string } {
  if (merkerAus() || behalten.status === "erledigt" || anderer.status !== "erledigt") return {};
  const c = (anderer.data as { completedAt?: string }).completedAt;
  return { status: "erledigt", ...(c ? { completedAt: c } : {}) };
}

export type DoppelGruppe = {
  /** Fester Schlüssel der Gruppe (für Haken und „Beide behalten“). */
  schluessel: string;
  grund: "gleiche Kennung" | "gleicher Titel, Tag und Uhrzeit";
  /** Ältester zuerst. */
  ids: string[];
  titel: string; tag: string; zeit: string;
};

const aelter = (a: FamilyRecordUnion, b: FamilyRecordUnion) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")) || a.id.localeCompare(b.id);

/** Findet Gruppen doppelter offener Termine. `ausnehmen` = Schlüssel, die der Nutzer mit „Beide behalten“ gemerkt hat. */
export function doppelteTermine(records: FamilyRecordUnion[], ausnehmen: Iterable<string> = []): DoppelGruppe[] {
  const aus = new Set(ausnehmen);
  const lebend = records.filter(lebenderTermin).sort(aelter);
  // Union-Find über beide Merkmale, damit A=B (Kennung) und B=C (Titel) eine Gruppe werden.
  const eltern = new Map<string, string>(lebend.map((r) => [r.id, r.id]));
  const wurzel = (id: string): string => { let x = id; while (eltern.get(x) !== x) x = eltern.get(x)!; return x; };
  const grund = new Map<string, DoppelGruppe["grund"]>();
  const verbinde = (a: string, b: string, g: DoppelGruppe["grund"]) => { const ra = wurzel(a), rb = wurzel(b); if (ra === rb) return; eltern.set(rb, ra); if (g === "gleiche Kennung" || !grund.has(ra)) grund.set(ra, g); };
  const erster = new Map<string, string>();
  for (const r of lebend) {
    for (const k of herkunft(r)) { const da = erster.get(`h:${k}`); if (da) verbinde(da, r.id, "gleiche Kennung"); else erster.set(`h:${k}`, r.id); }
    const s = recordSchluessel(r); if (!s) continue;
    const da = erster.get(`s:${s}`); if (da) verbinde(da, r.id, "gleicher Titel, Tag und Uhrzeit"); else erster.set(`s:${s}`, r.id);
  }
  const gruppen = new Map<string, FamilyRecordUnion[]>();
  for (const r of lebend) { const w = wurzel(r.id); const g = gruppen.get(w) || []; g.push(r); gruppen.set(w, g); }
  const aus2: DoppelGruppe[] = [];
  for (const [w, liste] of gruppen) {
    if (liste.length < 2) continue;
    const d = liste[0].data as { title?: string; dueAt?: string; dueTime?: string | null };
    const schluessel = liste.map((r) => r.id).sort().join("+");
    if (aus.has(schluessel)) continue;
    aus2.push({ schluessel, grund: grund.get(w) || "gleicher Titel, Tag und Uhrzeit", ids: liste.map((r) => r.id), titel: String(d.title || ""), tag: String(d.dueAt || "").slice(0, 10), zeit: String(d.dueTime || "") });
  }
  return aus2.sort((a, b) => a.tag.localeCompare(b.tag) || a.zeit.localeCompare(b.zeit));
}

/** Was der behaltene Eintrag vom anderen übernimmt (nur, was ihm fehlt). */
export function ergaenzung(behalten: FamilyRecordUnion, anderer: FamilyRecordUnion): { notes?: string; data: Record<string, unknown> } {
  const b = behalten.data as Record<string, unknown>, a = anderer.data as Record<string, unknown>;
  const data: Record<string, unknown> = {};
  if (!b.farbe && a.farbe) data.farbe = a.farbe;
  if (!Array.isArray(b.erinnerungen) && Array.isArray(a.erinnerungen)) data.erinnerungen = a.erinnerungen;
  if (!b.dueTime && a.dueTime) data.dueTime = a.dueTime;
  if (!b.bisTag && a.bisTag) data.bisTag = a.bisTag;
  if (!b.endeZeit && a.endeZeit) data.endeZeit = a.endeZeit;
  // Herkunft beim Anbieter mitnehmen, damit ein späteres Einlesen den Termin wiedererkennt und nicht neu anlegt.
  if (!b.kalenderQuelle && a.kalenderQuelle) data.kalenderQuelle = a.kalenderQuelle;
  const out: { notes?: string; data: Record<string, unknown> } = { data };
  if (!behalten.notes && anderer.notes) out.notes = anderer.notes;
  return out;
}

/** Wird ein eingelesener Termin (aus Google & Co.) beim Einlesen schon in der Akte gefunden? Liefert die Kennung des vorhandenen. */
export function schonDa(records: FamilyRecordUnion[], titel: string, tag: string, zeit: string | null): string | null {
  const s = terminSchluessel(titel, tag, zeit); if (!s) return null;
  const r = records.filter(lebenderTermin).sort(aelter).find((x) => recordSchluessel(x) === s);
  return r ? r.id : null;
}

/** Backup zusammenführen (Klaus 03.12.2026, Fehler in der Privaten Akte gefunden, in der Familienakte gleich): ein Termin, der aus der
 *  Sicherung neu dazukäme, aber hier schon als offener Termin liegt (gleiche Kennung beim Anbieter oder gleicher Titel, Tag und Uhrzeit),
 *  wird nicht noch einmal angelegt. Liefert: Kennung in der Sicherung → Kennung des vorhandenen Termins hier. */
export function schonHierBeimEinlesen(hier: FamilyRecordUnion[], neuDazu: FamilyRecordUnion[]): Map<string, string> {
  // 2.28.122: auch erledigte, archivierte, gelöschte hier sind Ziel – ein offener Stand aus der Sicherung belebt sie nicht wieder.
  // Lebende zuerst (sie bekommen, was fehlt), dann die übrigen.
  const lebend = [...hier.filter(lebenderTermin).sort(aelter), ...(merkerAus() ? [] : hier.filter((r) => fertigerTermin(r) && !lebenderTermin(r)).sort(aelter))];
  const nachHerkunft = new Map<string, string>(), nachSchluessel = new Map<string, string>();
  for (const r of lebend) { for (const k of herkunft(r)) if (!nachHerkunft.has(k)) nachHerkunft.set(k, r.id); const s = recordSchluessel(r); if (s && !nachSchluessel.has(s)) nachSchluessel.set(s, r.id); }
  const aus = new Map<string, string>();
  for (const r of neuDazu) {
    if (!lebenderTermin(r)) continue;
    const h = herkunft(r).map((k) => nachHerkunft.get(k)).find(Boolean);
    const s = recordSchluessel(r);
    const ziel = h || (s ? nachSchluessel.get(s) : undefined);
    if (ziel) aus.set(r.id, ziel);
  }
  return aus;
}

/** Für alle Wege des Zusammenführens (Sicherung, Festplatte, Paket): Termine, die nur „dort“ liegen, hier aber schon als derselbe Termin,
 *  fallen weg; der vorhandene bekommt, was ihm fehlt, Verknüpfungen zeigen auf ihn. Ändert `ergebnis` an Ort und Stelle. */
export function termineEntdoppeln(hierRecords: FamilyRecordUnion[], ergebnis: { records: Array<{ id: string }>; relations: Array<{ id: string }> }): { schonHier: number; farben: number } {
  const hierIds = new Set(hierRecords.map((r) => r.id));
  const recs = ergebnis.records as unknown as FamilyRecordUnion[];
  const hierAktuell = recs.filter((r) => hierIds.has(r.id));
  const schonHier = schonHierBeimEinlesen(hierAktuell, recs.filter((r) => !hierIds.has(r.id)));
  if (!schonHier.size) return { schonHier: 0, farben: 0 };
  let farben = 0;
  for (const [dortId, hierId] of schonHier) {
    const i = recs.findIndex((r) => r.id === hierId), dort = recs.find((r) => r.id === dortId);
    if (i < 0 || !dort) continue;
    // Kopie statt Änderung am Eingang (der Plan hält noch die Stände von hier).
    const da = { ...recs[i], data: { ...(recs[i].data as object) } } as FamilyRecordUnion;
    const erg = ergaenzung(da, dort); Object.assign(da.data as Record<string, unknown>, erg.data); if (erg.notes) da.notes = erg.notes;
    const eg = erledigtGewinnt(da, dort); if (eg.status) { da.status = eg.status; if (eg.completedAt) (da.data as Record<string, unknown>).completedAt = eg.completedAt; } // 2.28.122
    if (erg.data.farbe) farben++;
    recs[i] = da;
  }
  ergebnis.records = recs.filter((r) => !schonHier.has(r.id)) as never;
  const gesehen = new Set<string>();
  ergebnis.relations = (ergebnis.relations as Array<{ id: string; fromId: string; toId: string; relationType: string }>)
    .map((rel) => ({ ...rel, fromId: schonHier.get(rel.fromId) || rel.fromId, toId: schonHier.get(rel.toId) || rel.toId }))
    .filter((rel) => { const k = `${rel.fromId}|${rel.toId}|${rel.relationType}`; if (rel.fromId === rel.toId || gesehen.has(k)) return false; gesehen.add(k); return true; }) as never;
  return { schonHier: schonHier.size, farben };
}
