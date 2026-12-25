/** 2.28.144 „Auch geschrieben als“ (Klaus 24.12.2026): Briefe nennen dieselbe Person mal „Max Mustermann“, mal „Max Peter Mustermann“. Der Anzeigename
 *  bleibt der erste; die weiteren Schreibweisen stehen als Liste an der Person (`auchAls`) und gelten für Zuordnung, Suche, Maske und Organizer. Ohne DOM. */
import { gleichePerson, ichNorm } from "./ich-abgleich.ts";
export const SCHREIBWEISEN_MAX = 12;
const glatt = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();
type Daten = Record<string, unknown> | null | undefined;
/** Eingabe „Max P. Mustermann / Mustermann, Max“ → Liste ohne Leeres, Doppeltes und den Anzeigenamen selbst. */
export function schreibweisenLesen(eingabe: string | readonly unknown[], anzeigename = ""): string[] {
  const roh = typeof eingabe === "string" ? eingabe.split(/[/\n;]+/) : [...eingabe], aus: string[] = [], da = new Set([ichNorm(anzeigename).trim()]);
  for (const r of roh) { const n = glatt(r).slice(0, 80), k = ichNorm(n).trim(); if (k.length < 2 || da.has(k)) continue; da.add(k); aus.push(n); if (aus.length >= SCHREIBWEISEN_MAX) break; }
  return aus;
}
export const auchAls = (d: Daten): string[] => Array.isArray(d?.auchAls) ? (d!.auchAls as unknown[]).map(glatt).filter(Boolean) : [];
/** Anzeigename zuerst, dann die weiteren Schreibweisen. */
export const alleNamen = (d: Daten): string[] => [...new Set([glatt(d?.displayName), ...auchAls(d)].filter(Boolean))];

type Person = { id: string; recordType: string; status?: string; data?: unknown };
const geburt = (d: Daten) => glatt(d?.birthDate || d?.geburtsdatum) || null;
export type DoppeltesPaar = { a: string; b: string; nameA: string; nameB: string };
/** Paare, die nach der Regel `gleichePerson` dieselbe Person sein können. Verschiedene Geburtsdaten, sen./jun. und ein gemerktes „Nein“ fallen heraus –
 *  zusammengelegt wird nie von selbst. `a` ist die Person mit dem längeren Namen bzw. den meisten Angaben (sie bliebe). */
export function doppeltePersonen(records: readonly Person[]): DoppeltesPaar[] {
  const leute = records.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => ({ id: r.id, d: (r.data || {}) as Record<string, unknown> })).filter((p) => glatt(p.d.displayName));
  const nein = (x: typeof leute[number], y: typeof leute[number]) => [x, y].some((p, i) => Array.isArray(p.d.nichtGleich) && (p.d.nichtGleich as unknown[]).includes([y, x][i].id));
  const gewicht = (p: typeof leute[number]) => Object.values(p.d).filter((v) => (Array.isArray(v) ? v.length : glatt(v))).length * 100 + glatt(p.d.displayName).length, aus: DoppeltesPaar[] = [];
  for (let i = 0; i < leute.length; i++) for (let j = i + 1; j < leute.length; j++) {
    const x = leute[i], y = leute[j]; if (nein(x, y)) continue;
    const eintraege = alleNamen(y.d).map((name) => ({ id: y.id, name, geburt: geburt(y.d) }));
    if (!alleNamen(x.d).some((n) => eintraege.some((e) => gleichePerson(n, [e], geburt(x.d)).art === "gleich"))) continue;
    const [a, b] = gewicht(x) >= gewicht(y) ? [x, y] : [y, x]; aus.push({ a: a.id, b: b.id, nameA: glatt(a.d.displayName), nameB: glatt(b.d.displayName) });
  }
  return aus;
}
/** Angaben beim Zusammenlegen: die bleibende Person behält alles, Leeres kommt von der anderen; deren Namen werden Schreibweisen; Ausweise und
 *  weitere Einträge kommen dazu, Gleiches (Art/Name und Wert) nur einmal. */
export function personenDatenZusammen(bleibt: Record<string, unknown>, geht: Record<string, unknown>): Record<string, unknown> {
  const neu: Record<string, unknown> = { ...bleibt };
  for (const [k, v] of Object.entries(geht)) if (!["auchAls", "nichtGleich", "ausweise", "eintraege", "displayName", "geloeschtAm", "zusammengefuehrtIn"].includes(k) && !glatt(neu[k]) && glatt(v)) neu[k] = v;
  const namen = schreibweisenLesen([...auchAls(bleibt), ...alleNamen(geht)], glatt(bleibt.displayName)); if (namen.length) neu.auchAls = namen;
  for (const [feld, a, b] of [["ausweise", "art", "nummer"], ["eintraege", "name", "wert"]] as const) {
    const l = [...(Array.isArray(bleibt[feld]) ? bleibt[feld] as Array<Record<string, unknown>> : [])], da = new Set(l.map((x) => `${ichNorm(glatt(x[a]))}|${ichNorm(glatt(x[b]))}`));
    for (const x of Array.isArray(geht[feld]) ? geht[feld] as Array<Record<string, unknown>> : []) { const s = `${ichNorm(glatt(x[a]))}|${ichNorm(glatt(x[b]))}`; if (!da.has(s)) { da.add(s); l.push(x); } }
    if (l.length) neu[feld] = l;
  }
  return neu;
}

/** An so vielen Terminen stehen beide Personen zusammen (für wen, von wem, Antwort). Beim Zusammenlegen bleibt dort nur eine, und „Rückgängig“ trennt sie an diesen Terminen nicht wieder. */
export function gemeinsameTermine(records: readonly { status?: string; data: unknown }[], a: string, b: string): number {
  return records.filter((r) => { const d = (r.data || {}) as { fuer?: unknown; von?: unknown; antworten?: unknown };
    const da = new Set<unknown>([...(Array.isArray(d.fuer) ? d.fuer : []), d.von, ...Object.keys(d.antworten && typeof d.antworten === "object" ? d.antworten : {})]); return r.status !== "archiviert" && da.has(a) && da.has(b); }).length;
}
