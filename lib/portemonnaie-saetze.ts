import type { FamilyRecordUnion, FamilyRelation } from "./family-data-model.ts";

/**
 * Datensätze des Portemonnaies (2.28.149): Buchungen (`payment` mit `portemonnaie` oder `bank`), Konten (`object` mit `bankkonto`) und das Haushaltsbuch selbst. Sie liegen im selben Register
 * (damit im Backup), gehören aber nur ins Portemonnaie: in Listen, Auswahlfeldern, Neuigkeiten, Suche, Suchindex und bei der KI haben Einkäufe und Kontostände nichts verloren.
 */
export const istPortemonnaieSatz = (r: { recordType: string; data: unknown }) => { const d = r.data as { portemonnaie?: unknown; bank?: unknown; bankkonto?: unknown; haushaltsbuch?: unknown } | null;
  return !!d && (r.recordType === "payment" ? !!d.portemonnaie || d.bank === true : r.recordType === "object" && (!!d.bankkonto || !!d.haushaltsbuch)); };
export const istHaushaltsbuch = (r: { recordType: string; status: string; data: unknown }) => r.recordType === "object" && r.status !== "archiviert" && !!(r.data as { haushaltsbuch?: unknown } | null)?.haushaltsbuch;

/** Unterlagen von einem Gerät ohne gemeinsames Portemonnaie (2.28.170): hier nur ablegen, nie fragen, nie zählen. Der Kern fragt nach sieben Tagen bei allem, was „dort“ heißt; jeder andere Vermerk gilt ihm als erledigt. Von Hand wählen geht weiter. */
export const bonsFremd = <R extends { recordType: string; status: string; data?: unknown }>(records: R[], ids: string[]): R[] => !ids.length || (globalThis as { __bonFremdAlt?: boolean }).__bonFremdAlt /* nur Gegenprobe */ ? records : records.map((r) => istHaushaltsbuch(r as never) ? { ...r, data: { ...(r.data as object), gesehen: { ...Object.fromEntries(ids.map((id) => [id, "fremd"])), ...tafel((r.data as { gesehen?: unknown }).gesehen) } } } : r);

/** Was die übrige Akte zu sehen bekommt. Die Unterlagen (Bons, Kontoauszüge) bleiben ganz normal in der Bibliothek. */
export function ohnePortemonnaie(records: FamilyRecordUnion[], relations: FamilyRelation[]): { records: FamilyRecordUnion[]; relations: FamilyRelation[]; haushaltsbuch: boolean } {
  const weg = new Set(records.filter(istPortemonnaieSatz).map((r) => r.id)); if (!weg.size) return { records, relations, haushaltsbuch: false };
  return { records: records.filter((r) => !weg.has(r.id)), relations: relations.filter((x) => !weg.has(x.fromId) && !weg.has(x.toId)), haushaltsbuch: records.some(istHaushaltsbuch) };
}

// ---------- Zusammenführen zweier Akten (lib/abgleich.ts) ----------
type Daten = Record<string, unknown>; type Tafel<T> = Record<string, T>;
const tafel = <T>(v: unknown): Tafel<T> => (v && typeof v === "object" && !Array.isArray(v) ? v : {}) as Tafel<T>, liste = <T>(v: unknown): T[] => (Array.isArray(v) ? v : []) as T[];
/** Bekommt ein Konto oder eine Unterlage beim Zusammenführen eine neue Nummer, wandern Verweise mit, die nicht als ganzer Wert dastehen: die Schlüssel im Haushaltsbuch (Stände je Konto,
 *  gelesene Bons, „Unterlage#Nummer“) und der Anfang des Umsatz-Schlüssels. Sonst stimmt der Kontostand nicht, und derselbe Kontoauszug zählt ein zweites Mal. */
export function portemonnaieUmschreiben<R extends { recordType?: unknown; data?: unknown }>(alt: R, neu: R, tabelle: Record<string, string>): R {
  if (!alt.data || !istPortemonnaieSatz(alt as { recordType: string; data: unknown })) return neu;
  const d = alt.data as Daten, e: Daten = { ...(neu.data as Daten) };
  if (alt.recordType === "payment") { const von = String(d.konto || ""), nach = tabelle[von], s = String(d.schluessel || ""), vorn = `${von.slice(-8)}|`; if (nach && s.startsWith(vorn)) e.schluessel = `${nach.slice(-8)}|${s.slice(vorn.length)}`; return { ...neu, data: e }; }
  if (!d.haushaltsbuch) return neu;
  const um = (k: string) => { const i = k.lastIndexOf("#"), id = i < 0 ? k : k.slice(0, i); return tabelle[id] ? tabelle[id] + (i < 0 ? "" : k.slice(i)) : k; };
  for (const f of ["anker", "gesehen", "offen"]) if (e[f]) e[f] = Object.fromEntries(Object.entries(tafel(e[f])).map(([k, v]) => [um(k), v]));
  return { ...neu, data: e };
}
type Anker = { cent: number; am: string; zeit: string };
/** Zwei Haushaltsbücher werden eines: das jüngere gilt, was nur im anderen steht, kommt dazu (Fächer, Gelerntes, Regelmäßiges, Stände, gelesene Bons). Verloren geht nichts. */
/** ⛔ `gesehen: "dort"` heißt: diese Unterlage kam vom anderen Gerät, DAS zählt sie. Der Vermerk gilt nur auf dem Gerät, das ihn gesetzt hat. Käme er mit herüber, hielte jedes Gerät das andere für zuständig: eine offene Frage
 *  verschwände, und der Bon zählte nirgends (Fund der Durchsicht, 30.12.2026). Nur für Unterlagen, die es hier noch gar nicht gab, bleibt er. `schonHier`: gibt es diese Unterlage hier schon? */
export function haushaltsbuecherVereinen(hier: Daten, dort: Daten, juenger: "hier" | "dort", schonHier: (unterlage: string) => boolean = () => false): Daten {
  if (Object.values(tafel(dort.gesehen)).includes("dort")) dort = { ...dort, gesehen: Object.fromEntries(Object.entries(tafel(dort.gesehen)).filter(([k, v]) => v !== "dort" || !schonHier(k.split("#")[0]!))) };
  const a = juenger === "hier" ? hier : dort, b = juenger === "hier" ? dort : hier, dazu = <T extends { id: string }>(f: string) => { const l = liste<T>(a[f]), da = new Set(l.map((x) => x.id)); return [...l, ...liste<T>(b[f]).filter((x) => !da.has(x.id))]; };
  const anker: Tafel<Anker[]> = {}; for (const q of [a, b]) for (const [wo, l] of Object.entries(tafel<Anker[]>(q.anker))) for (const x of liste<Anker>(l)) if (!(anker[wo] ||= []).some((y) => y.zeit === x.zeit && y.am === x.am && y.cent === x.cent)) anker[wo].push(x);
  for (const l of Object.values(anker)) l.sort((x, y) => x.am.localeCompare(y.am) || x.zeit.localeCompare(y.zeit));
  const start = [a.start, b.start].filter((x): x is { am: string; zeit: string } => !!x).sort((x, y) => x.zeit.localeCompare(y.zeit))[0] || null;
  return { ...b, ...a, faecher: dazu("faecher"), regelmaessig: dazu("regelmaessig"), weg: [...new Set([...liste<string>(a.weg), ...liste<string>(b.weg)])], gelernt: { ...tafel(b.gelernt), ...tafel(a.gelernt) }, namen: { ...tafel(b.namen), ...tafel(a.namen) }, ...(a.liste || b.liste ? { liste: { ...tafel(b.liste), ...tafel(a.liste) } } : {}), gesehen: { ...tafel(b.gesehen), ...tafel(a.gesehen) }, offen: { ...tafel(b.offen), ...tafel(a.offen) }, anker, start };
}
