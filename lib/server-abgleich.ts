/**
 * Briefe und Dokumente über den Server von Gerät zu Gerät (2.28.154, Klaus 30.12.2026: „Es sollen auch die Dokumente synchronisiert werden“). Reine Rechnung ohne Netz und Speicher.
 *
 * Zweite Fassung nach der unabhängigen Prüfung vom 30.12. (sieben Abläufe, in denen etwas verloren ging). Jeder Eintrag hat:
 *  - eine feste Kennung (`uid`), überall gleich. Laufende Nummern (FRIST-000005) vergibt jedes Gerät selbst; darum gehört die Anlagezeit dazu. Bekommt ein Eintrag hier eine andere Nummer,
 *    steht seine Kennung im Feld `ursprung`. Auf dem Server stehen nur diese Kennungen, auch in allen Verweisen.
 *  - eine Versionsgeschichte (`v`): je Gerät ein Zähler, der nie zweimal vergeben wird. Damit steht fest, ob eine Fassung auf der anderen aufbaut oder beide nebeneinander entstanden.
 *    Aufbauend → gilt ohne Frage. Nebeneinander → der Mensch wird gefragt; seine Antwort gilt nur für genau diese beiden Fassungen.
 * Gelöschtes lässt einen Vermerk (`tot`) und kommt nie zurück. Auf dem anderen Gerät wird nichts gelöscht; nur gelöste Verknüpfungen lösen sich auch dort, wenn beide Enden noch da sind.
 * Uhren entscheiden nie. Das Portemonnaie hat seinen eigenen Abgleich und bleibt draußen; mit gehen nur die Verknüpfungen seiner Buchungen zu den Belegen.
 */
import { BEREICHE, fingerabdruck, kennungenErsetzen, mitLokalenFeldern, ohneLokaleFelder, stabil, titelVon, wirklicherEintrag, zeitVon, type Akte, type Bereich, type Item, type Seite } from "./abgleich.ts";
import { aktenBereicheZusammenfuehren } from "./akten-bereiche.ts";
import { lebenderTermin, recordSchluessel } from "./kalender-doppelte.ts";
import { angekommen, mitNummern, ohneNummern } from "./kalender-nummern.ts";
import { eigeneKennung as eigen, uidVon, zaehlerNachziehen } from "./kennungen.ts";
import { istHaushaltsbuch, istPortemonnaieSatz } from "./portemonnaie-saetze.ts";

/** Versionsgeschichte: Gerät → Zähler. „=…“ steht für einen Inhalt, dessen Herkunft niemand mehr weiß (erste Runde): gleicher Inhalt gibt auf jedem Gerät dieselbe. */
export type Geschichte = Record<string, number>;
export type Zeile = { /** Nummer auf diesem Gerät */ id: string; /** Fingerabdruck in der gemeinsamen Schreibweise */ f: string; v: Geschichte; tot?: 1; /** gilt als gleich mit dieser Fassung des anderen Geräts */ wie?: string; /** frühere Fassungen dieses Geräts, die jüngste zuerst */ war?: Array<[string, Geschichte]>; /** Verknüpfung: ihre beiden Enden */ k?: [string, string] };
/** Woran man merkt, dass dieses Gerät auf einen älteren Stand zurückgeholt wurde. */
export type Spur = { linie: string; revision: number; protokoll: string };
export type Buch = { ich: string; n: number; zeilen: Record<string, Zeile>; /** Kennung eines anderen Geräts → eigene (dieselbe Datei auf beiden abgelegt) */ gleich: Record<string, string>; spur?: Spur; /** eigene Lebensbereiche und Unterpunkte als Ganzes */ bereiche?: { f: string; v: Geschichte } };
export type Eintrag = { b: Bereich; x: Item; v: Geschichte };
export type Fachinhalt = { e?: Record<string, Eintrag>; tot?: Record<string, Geschichte>; auditLog?: Item[]; aktenBereiche?: Akte["aktenBereiche"]; bereicheV?: Geschichte; /** gelöste Verknüpfungen, deren beide Enden noch stehen */ los?: string[] };
export type Fern = { geraet: string; name: string; e: Map<string, Eintrag>; tot: Map<string, Geschichte>; auditLog: Item[]; aktenBereiche?: Akte["aktenBereiche"]; bereicheV?: Geschichte; los: Set<string>; will: Set<string> };
/** Zettel eines Geräts. `marke` wechselt mit jedem Hinlegen: steht auf dem Server eine fremde, benutzt ein zweites Gerät dieselbe Kennung. */
export type Zettel = { v: 2; geraet: string; name: string; marke: string; faecher: Record<string, string>; will: string[]; /** 2.28.159: wann dieses Gerät zuletzt vollständig gesichert hat */ gesichert?: string; /** 2.28.166: Familiengruppe dieses Geräts (lib/familiengruppe.ts gruppeText); geht nur an die eigenen Geräte mit dem Briefe-Code */ familie?: string; /** 2.28.170: daran erkennen zwei Geräte derselben Akte, ob sie auch dasselbe Portemonnaie haben; verrät es nicht. Leer = keines, fehlt bei älteren Fassungen */ geld?: string };
/** Verknüpfung einer Buchung des Portemonnaies mit ihrem Beleg. Sie geht nur zwischen Geräten mit demselben Portemonnaie hin und her (2.28.170). */
export const buchungsVerknuepfung = (b: Bereich, x: Item) => b === "relations" && x.fromType === "payment" && x.source === "Portemonnaie" && !alt("__geldMitAlt");
/** Ein Fach eines Geräts ohne gemeinsames Portemonnaie, bevor es hier abgelegt wird. ⛔ Nur weglassen, nie als gelöst vermerken: sonst verschwände die Verknüpfung beim anderen. */
export function ohneBuchungen(f: Fachinhalt): Fachinhalt { if (!f.e || !Object.values(f.e).some((e) => buchungsVerknuepfung(e.b, e.x))) return f; return { ...f, e: Object.fromEntries(Object.entries(f.e).filter(([, e]) => !buchungsVerknuepfung(e.b, e.x))) }; }
export type Antwort = { hier: string; dort: string; wahl: Seite };
export type Unterschied = { uid: string; geraet: string; name: string; titel: string; hier: string; dort: string; hierZeit: string | null; dortZeit: string | null; /** worin sie sich unterscheiden */ worin?: Array<{ feld: string; hier: unknown; dort: unknown }> };

export const buchNeu = (ich: string): Buch => ({ ich, n: 0, zeilen: {}, gleich: {} });
const NUMMER = /^([A-Z]{2,7})-(\d{6})$/, KURZ: Record<Bereich, string> = { documents: "d", records: "r", relations: "v", memoryDrafts: "m", linkDecisions: "l" };
export { uidVon };
const geld = (r: Item) => istPortemonnaieSatz(r as never) || istHaushaltsbuch(r as never);
const alt = (n: string) => !!(globalThis as Record<string, unknown>)[n]; // Schalter nur für die Gegenproben

// ---------- Gemeinsame Schreibweise ----------
/** Dokumente ohne alles, was nur dieses Gerät betrifft: Orte, der volle Text (geht getrennt, nach seinem Zeitpunkt), Ordner „Aussortiert“. */
function reisefertig(b: Bereich, x: Item): Item { const o: Item = { ...ohneLokaleFelder(b, x) }; delete o.ursprung; if (b === "documents") { delete o.volltext; if (o.aussortiert) o.aussortiert = { am: (o.aussortiert as { am: string }).am }; } return o; }
export type Lage = { /** uid → Eintrag */ e: Map<string, { b: Bereich; x: Item; f: string; id: string }>; /** Nummer hier → uid, auch für Buchungen */ uid: Map<string, string>; buchungen: Set<string>; /** Fingerabdruck der Lebensbereiche */ bereiche: string };
/** Bringt die Akte in die gemeinsame Schreibweise. `ohne` = Beispieldaten. */
export function lageVon(akte: Akte, ohne: ReadonlySet<string> = new Set()): Lage {
  const uid = new Map<string, string>(), buchungen = new Set<string>(), e: Lage["e"] = new Map();
  for (const b of BEREICHE) for (const x of akte[b] || []) { const u = uidVon(b, x); if (!uid.has(x.id)) uid.set(x.id, u); if (b === "records" && geld(x)) buchungen.add(u); }
  const tafel = tafelAus(uid);
  for (const b of BEREICHE) for (const x of akte[b] || []) { const u = uidVon(b, x); if (ohne.has(x.id) || buchungen.has(u) || e.has(u) || (b === "relations" && (ohne.has(String(x.fromId)) || ohne.has(String(x.toId))))) continue; if (b === "documents" && !x.checksum) continue; /* ohne Prüfsumme lässt sich die Datei nicht mitschicken */ if ((b === "memoryDrafts" || b === "linkDecisions") && ohne.size && nennt(x, ohne)) continue;
    const y = { ...kennungenErsetzen(reisefertig(b, x), tafel), id: u }; e.set(u, { b, x: y, f: fingerabdruck(y), id: x.id }); }
  return { e, uid, buchungen, bereiche: fingerabdruck(akte.aktenBereiche ?? null) };
}
const nennt = (w: unknown, ids: ReadonlySet<string>): boolean => (typeof w === "string" ? ids.has(w) : !!w && typeof w === "object" && Object.values(w).some((x) => nennt(x, ids)));
const tafelAus = (m: Iterable<[string, string]>): Record<string, string> => Object.assign(Object.create(null) as Record<string, string>, Object.fromEntries([...m].filter(([a, b]) => a !== b)));

// ---------- Versionsgeschichte ----------
const enthaelt = (a: Geschichte, b: Geschichte) => Object.entries(b).every(([k, n]) => (a[k] || 0) >= n);
const beide = (a: Geschichte, b: Geschichte): Geschichte => { const o = { ...a }; for (const [k, n] of Object.entries(b)) o[k] = Math.max(o[k] || 0, n); return o; };
const unbekannt = (f: string): Geschichte => ({ [`=${f.slice(0, 16)}`]: 1 });
const frueher = (z: Zeile): Array<[string, Geschichte]> => (z.f ? [[z.f, z.v] as [string, Geschichte], ...(z.war || [])].slice(0, 12) : z.war || []);

export const spurVon = (s: { linie?: string; revision: number; auditLog?: Item[] }): Spur => ({ linie: s.linie || "", revision: s.revision, protokoll: s.auditLog?.[0]?.id || "" });
/** Steht die Akte vor dem Stand der letzten Runde? (eingelesene ältere Sicherung, zurückgeholtes Verzeichnis) */
export const zurueckgeholt = (s: { linie?: string; revision: number; auditLog?: Item[] }, spur: Spur | undefined) => !alt("__zurueckAlt") && !!spur && (s.revision < spur.revision || (s.linie || "") !== spur.linie || (!!spur.protokoll && !(s.auditLog || []).some((e) => e.id === spur.protokoll)));

/** Trägt ein, was sich hier seit der letzten Runde geändert hat. */
export function nachtragen(buch: Buch, l: Lage, zurueck = false): void {
  const erst = !Object.keys(buch.zeilen).length, ende = (e: { b: Bereich; x: Item }): Partial<Zeile> => (e.b === "relations" ? { k: [String(e.x.fromId), String(e.x.toId)] } : {}), plus = (v: Geschichte): Geschichte => ({ ...v, [buch.ich]: ++buch.n });
  for (const [u, e] of l.e) {
    const z = buch.zeilen[u];
    if (!z) { buch.zeilen[u] = { id: e.id, f: e.f, v: erst || zurueck ? unbekannt(e.f) : plus({}), ...ende(e) }; continue; }
    z.id = e.id; if (!z.tot && z.f === e.f) { Object.assign(z, ende(e)); continue; }
    const vorher = frueher(z); // zurückgeholt: diese Fassung ist alt, das Neuere der anderen gilt; kennt sie niemand, wird gefragt
    const v = zurueck ? vorher.find(([f]) => f === e.f)?.[1] || unbekannt(e.f) : plus(z.v); buch.zeilen[u] = { id: e.id, f: e.f, v, war: vorher, ...ende(e) };
  }
  for (const [u, z] of Object.entries(buch.zeilen)) if (!l.e.has(u) && !z.tot) { if (zurueck) delete buch.zeilen[u]; /* fehlt nur, weil der Stand alt ist: kommt wieder */ else buch.zeilen[u] = { id: z.id, f: "", v: plus(z.v), tot: 1, war: frueher(z).slice(0, 4), ...(z.k ? { k: z.k } : {}) }; }
  if (!buch.bereiche || buch.bereiche.f !== l.bereiche) buch.bereiche = { f: l.bereiche, v: !buch.bereiche || zurueck ? unbekannt(l.bereiche) : plus(buch.bereiche.v) };
}
/** Erste Runde, aber die Akte ist nicht neu (der Merker ging verloren): was laut eigenem Protokoll endgültig gelöscht wurde, bleibt gelöscht. */
export function geloeschtesVermerken(buch: Buch, akte: Akte, l: Lage): void {
  for (const e of akte.auditLog || []) for (const u of [...(e.action === "Endgültig gelöscht" && e.recordId ? [String(e.recordId)] : []), ...(Array.isArray(e.geloeschtKennungen) ? (e.geloeschtKennungen as unknown[]).map(String) : []), ...(Array.isArray(e.geloescht) ? (e.geloescht as unknown[]).map(String).filter((x) => !NUMMER.test(x)) : [])]) if (!l.e.has(u) && !buch.zeilen[u]) buch.zeilen[u] = { id: "", f: "", v: { [buch.ich]: ++buch.n }, tot: 1 };
}
/** Passt der gelesene Text zur Datei, die hier gilt? */
export const textPasst = (d: { checksum?: string | null; volltext?: { summe?: string } | null }) => !!d.volltext && (!d.volltext.summe || d.volltext.summe === d.checksum);
/** Höchster Zähler, den andere unter dieser Gerätekennung gesehen haben. */
export function gesehen(ich: string, fern: Iterable<Fern>): number { let n = 0; for (const f of fern) { for (const e of f.e.values()) n = Math.max(n, e.v[ich] || 0); for (const v of f.tot.values()) n = Math.max(n, v[ich] || 0); n = Math.max(n, f.bereicheV?.[ich] || 0); } return n; }
/**
 * Dieselbe Gerätekennung auf zwei Geräten (App mitsamt Daten kopiert), oder Akte und Merker zusammen auf einen älteren Stand zurückgespielt: dann würden Zähler ein zweites Mal vergeben, und eine neue Eingabe
 * sähe aus wie eine alte. Dieses Gerät bekommt eine neue Kennung; alles, was es seit dem letzten Hinlegen (`gelegt`) gezählt hat, zählt ab jetzt unter ihr.
 */
export function neueKennung(buch: Buch, gelegt: number, neu: string, andere: Iterable<Fern> = []): void {
  /* Was laut Zähler schon hinausging, kann trotzdem niemand haben (abgebrochen, abgelaufen, vom Doppelgänger überschrieben): hat kein anderer genau diese Fassung, zählt auch sie neu. Im Zweifel wird gefragt. */
  const altK = buch.ich, hat = new Map<string, Set<string>>(); for (const g of andere) for (const [u, e] of g.e) hat.set(u, (hat.get(u) || new Set()).add(fingerabdruck(e.x)));
  const um = (v: Geschichte, neuZaehlen: boolean, war: Array<[string, Geschichte]>, u: string): Geschichte => { const n = v[altK] || 0; if (!n || !(n > gelegt || neuZaehlen)) return v; const d = war.find(([f, w]) => (w[altK] || 0) < n && (!w[altK] || ((w[altK] || 0) <= gelegt && hat.get(u)?.has(f))))?.[1][altK] || 0, o = { ...v, [neu]: n }; if (d) o[altK] = d; else delete o[altK]; return o; };
  for (const [u, z] of Object.entries(buch.zeilen)) { const war = z.war || []; z.v = um(z.v, !z.tot && !hat.get(u)?.has(z.f), war, u); if (z.war) z.war = war.map(([f, v], i) => [f, um(v, !hat.get(u)?.has(f), war.slice(i + 1), u)]); }
  if (buch.bereiche) buch.bereiche = { ...buch.bereiche, v: um(buch.bereiche.v, false, [], "") }; buch.ich = neu;
}

// ---------- Fächer ----------
const FAECHER: Record<Bereich, number> = { documents: 24, records: 8, relations: 8, memoryDrafts: 1, linkDecisions: 1 }, LOESCHUNG = /gelöscht|geleert|abgleich|sicherung|backup/i;
const fachNr = (u: string, n: number) => parseInt(fingerabdruck(u).slice(0, 8), 16) % n;
/** Der Stand dieses Geräts, in Fächer geteilt: eine Änderung berührt nur ihr Fach. */
export function faecher(akte: Akte, l: Lage, buch: Buch, /** Niemand in dieser Akte hat dasselbe Portemonnaie: dessen Verknüpfungen bleiben hier (kein Vermerk „gelöst“) */ ohneGeld = false): Record<string, Fachinhalt> {
  const aus: Record<string, Fachinhalt> = { s: {} }, in_ = (f: string) => (aus[f] ||= {});
  for (const [u, e] of [...l.e].sort(([a], [b]) => (a < b ? -1 : 1))) { const z = buch.zeilen[u]; if (ohneGeld && buchungsVerknuepfung(e.b, e.x)) continue; if (z && !z.tot) (in_(`${KURZ[e.b]}${fachNr(u, FAECHER[e.b])}`).e ||= {})[u] = { b: e.b, x: e.x, v: z.v }; }
  for (const u of Object.keys(buch.zeilen).sort()) if (buch.zeilen[u].tot) (in_("tot").tot ||= {})[u] = buch.zeilen[u].v;
  const tafel = tafelAus(l.uid); for (const p of akte.auditLog || []) { const u = l.uid.get(String(p.recordId || "")); if (!u || !l.e.has(u) || LOESCHUNG.test(String(p.action || "")) || p.geloescht) continue; (in_(`p${String(p.at || "").slice(0, 7)}`).auditLog ||= []).push(kennungenErsetzen(p, tafel)); }
  const da = (u: string) => l.e.has(zielVon(buch.gleich, u)) || l.buchungen.has(u), los = Object.keys(buch.zeilen).filter((u) => { const z = buch.zeilen[u]; return z.tot && z.k && z.k.every(da); }).sort(); if (los.length) in_("tot").los = los;
  // gelöscht, bevor die anderen von der gemeinsamen Kennung erfuhren: der Vermerk gilt auch unter der, die sie noch benutzen
  for (const x of Object.keys(buch.gleich).sort()) { const u = zielVon(buch.gleich, x), z = buch.zeilen[u]; if (!z?.tot || buch.zeilen[x]) continue; (in_("tot").tot ||= {})[x] = z.v; if (los.includes(u)) (in_("tot").los ||= []).push(x); }
  if (akte.aktenBereiche) aus.s.aktenBereiche = akte.aktenBereiche; if (buch.bereiche) aus.s.bereicheV = buch.bereiche.v; return aus;
}
/** Setzt den Stand eines anderen Geräts zusammen. */
export function fernAus(geraet: string, name: string, l: Fachinhalt[], will: string[] = []): Fern {
  const a: Fern = { geraet, name, e: new Map(), tot: new Map(), auditLog: [], los: new Set(), will: new Set(will) };
  for (const f of l) { for (const [u, e] of Object.entries(f.e || {})) a.e.set(u, e.b === "records" ? { ...e, x: ohneNummern(e.x) } : e); /* bis 2.28.156 gingen Nummern des Gerätekalenders mit hinaus */ for (const [u, v] of Object.entries(f.tot || {})) a.tot.set(u, v); a.auditLog.push(...(f.auditLog || [])); for (const u of f.los || []) a.los.add(u); if (f.aktenBereiche) a.aktenBereiche = f.aktenBereiche; if (f.bereicheV) a.bereicheV = f.bereicheV; } return a;
}

// ---------- Dasselbe auf zwei Geräten angelegt ----------
type Original = { checksum?: string } | null | undefined;
export const summenVon = (x: Item): string[] => [x.checksum, (x.original as Original)?.checksum].filter((s): s is string => typeof s === "string" && !!s);
const kante = (x: Item) => [x.fromType, x.fromId, x.toType, x.toId, x.relationType].join("|");
/** Woran man erkennt, dass zwei Einträge mit verschiedener Kennung dasselbe sind: dieselbe Datei, derselbe Kalender-Eintrag, derselbe Termin (Titel, Tag, Uhrzeit), dieselbe Verknüpfung, oder Wort für Wort derselbe Eintrag mit anderer Nummer. */
function merkmal(b: Bereich, x: Item): string[] {
  if (b === "documents") return [x.checksum, x.bereinigtVon].filter((s): s is string => typeof s === "string" && !!s).map((s) => `datei|${s}`);
  if (b === "relations") return [`kante|${kante(x)}`]; if (b !== "records") return []; const aus: string[] = [], q = (x.data as { kalenderQuelle?: { anbieter?: string; kalenderId?: string; eintragId?: string } } | undefined)?.kalenderQuelle; if (q?.eintragId) aus.push(`kal|${q.anbieter}|${q.kalenderId}|${q.eintragId}`);
  if (x.createdAt) aus.push(`inhalt|${String(x.recordType)}|${String(x.createdAt)}|${fingerabdruck(stabil(x.data ?? null))}`);
  if (lebenderTermin(x as never)) { const t = recordSchluessel(x as never); if (t) aus.push(`termin|${t}`); } return aus;
}
/** Zwei aus dem Gerätekalender geholte Termine, die nur wegen derselben Nummer zusammengerieten: getrennt angelegt, Titel und Tag verschieden, und keiner baut auf dem anderen auf. */
const zweiTermine = (a: Item, b: Item) => { const kal = (x: Item) => /^Kalender: /.test(String(x.source || "")), t = (x: Item) => String(recordSchluessel(x as never) || "").split("|"), p = t(a), q = t(b); return a.recordType === "deadline" && b.recordType === "deadline" && a.createdAt !== b.createdAt && kal(a) && kal(b) && p.length === 3 && q.length === 3 && p[0] !== q[0] && p[1] !== q[1]; };
/** Wer an einem Termin hängt. „Zahnarzt“ für Anna und „Zahnarzt“ für Max am selben Tag sind zwei Termine. */
const leute = (e: Map<string, { b: Bereich; x: Item }>, u: string) => { const aus = new Set<string>(), mensch = (id: unknown) => typeof id === "string" && e.get(id)?.x.recordType === "person"; for (const { b, x } of e.values()) if (b === "relations") { if (x.fromId === u && mensch(x.toId)) aus.add(String(x.toId)); if (x.toId === u && mensch(x.fromId)) aus.add(String(x.fromId)); }
  const tief = (w: unknown): void => { if (mensch(w)) aus.add(w as string); else if (w && typeof w === "object") Object.values(w).forEach(tief); }; tief(e.get(u)?.x.data); return aus; };
const gleicheLeute = (a: Set<string>, b: Set<string>) => !a.size || !b.size || (a.size === b.size && [...a].every((x) => b.has(x)));
/** Legt gleiche Einträge auf eine gemeinsame Kennung (die kleinere). Nur wenn auf beiden Seiten genau einer passt. Gibt die umbenannten eigenen zurück. */
function gleicheFinden(l: Lage, buch: Buch, fern: Fern): Map<string, string> {
  const hier = new Map<string, string[]>(), dort = new Map<string, string[]>(), um = new Map<string, string>(), in_ = (m: Map<string, string[]>, k: string, u: string) => m.set(k, [...(m.get(k) || []), u]);
  for (const [u, e] of l.e) if (!fern.e.has(u) && !fern.tot.has(u)) for (const k of merkmal(e.b, e.x)) in_(hier, k, u); if (!hier.size) return um;
  for (const [u, e] of fern.e) if (!buch.zeilen[u]) for (const k of merkmal(e.b, e.x)) in_(dort, k, u);
  const fertig = new Set<string>(); for (const [k, d] of dort) { const h = hier.get(k); if (h?.length !== 1 || d.length !== 1 || fertig.has(h[0]) || fertig.has(d[0]) || (k.startsWith("termin|") && !gleicheLeute(leute(l.e, h[0]), leute(fern.e, d[0])))) continue; fertig.add(h[0]).add(d[0]); if (h[0] < d[0]) buch.gleich[d[0]] = h[0]; else { buch.gleich[h[0]] = d[0]; um.set(h[0], d[0]); } }
  return um;
}
const zielVon = (gleich: Record<string, string>, u: string) => { for (let i = 0; i < 20 && gleich[u] && gleich[u] !== u; i++) u = gleich[u]; return u; };
/** Ein anderes Gerät benutzt vielleicht noch die ältere Kennung desselben Eintrags. */
function uebersetzt(fern: Fern, { gleich, zeilen }: Buch): Fern {
  const ziel = (u: string) => zielVon(gleich, u), tafel: Record<string, string> = Object.create(null); let n = 0;
  for (const u of [...fern.e.keys(), ...fern.tot.keys()]) { const z = ziel(u); if (z !== u && !fern.e.has(z)) { const e = fern.e.get(u), t = zeilen[z]; if (e?.b === "relations" && t?.tot && !enthaelt(t.v, e.v)) continue; /* gelöst wurde die andere, von dieser wusste niemand */ tafel[u] = z; n++; } } if (!n) return fern;
  return { ...fern, e: new Map([...fern.e].map(([u, e]) => [tafel[u] || u, { ...e, x: kennungenErsetzen(e.x, tafel) }])), tot: new Map([...fern.tot].filter(([u]) => !tafel[u] || !fern.e.has(u)).map(([u, v]) => [tafel[u] || u, v])), los: new Set([...fern.los].map((u) => tafel[u] || u)), auditLog: kennungenErsetzen(fern.auditLog, tafel) };
}

// ---------- Zusammenführen ----------
/** Unterscheiden sich zwei Fassungen nur in dem, was die App selbst nachträgt, fragt niemand: es gilt auf beiden Geräten dieselbe. */
const NEBENSACHE = ["updatedAt", "addedAt", "createdAt", "textAuszug", "source", "gelesenAm"] as const;
const ohneStempel = (w: unknown, kalender = false): unknown => (Array.isArray(w) ? w.map((x) => ohneStempel(x, kalender)) : w && typeof w === "object" ? Object.fromEntries(Object.entries(w).filter(([k]) => !(kalender && k === "am")).map(([k, x]) => [k, ohneStempel(x, kalender || /^kalender/.test(k))])) : w); // wann ein Kalender-Eintrag geholt wurde
const leer = (w: unknown) => w === null || w === "" || (Array.isArray(w) && !w.length);
/** Die Verbindung zum Kalender führt die App selbst; bei einem geholten Termin auch Farbe und Haken. „Nichts eingetragen“ und „leer“ sind dasselbe. */
const angaben = (x: Item): Item => { const o: Item = { ...x }; for (const k of NEBENSACHE) delete o[k]; if (alt("__kalenderFrageAlt")) return o;
  if (o.data && typeof o.data === "object") { const d = { ...(o.data as Item) } as Record<string, unknown>; delete d.kalenderQuelle; delete d.kalender; if (/^Kalender: /.test(String(x.source || ""))) { delete d.farbe; delete d.kalenderEintragen; } for (const k of Object.keys(d)) if (leer(d[k])) delete d[k]; o.data = d; } for (const k of Object.keys(o)) if (leer(o[k])) delete o[k]; return o; };
const wesentlich = (x: Item) => stabil(ohneStempel(angaben(x)));
/** Worin sich zwei Fassungen unterscheiden: die Angaben beider Seiten, damit der Mensch weiß, wonach er gefragt wird. */
export function unterschiede(hier: Item, dort: Item): Array<{ feld: string; hier: unknown; dort: unknown }> {
  const a = angaben(hier), b = angaben(dort), aus: Array<{ feld: string; hier: unknown; dort: unknown }> = [], flach = (x: Item) => { const { data, ...rest } = x; return { ...rest, ...((data as object) || {}) } as Record<string, unknown>; }, p = flach(a), q = flach(b);
  for (const k of new Set([...Object.keys(p), ...Object.keys(q)])) if (k !== "id" && stabil(ohneStempel(p[k] ?? null, /^kalender/.test(k))) !== stabil(ohneStempel(q[k] ?? null, /^kalender/.test(k)))) aus.push({ feld: k, hier: p[k] ?? null, dort: q[k] ?? null });
  return aus;
}
/** Zum ersten Mal zusammen (keine gemeinsame Vergangenheit) und nur der Stand ist verschieden: erledigt gilt, wie überall beim Zusammenführen gleicher Termine. */
const nurErledigt = (a: Eintrag["x"], b: Eintrag["x"], v: Geschichte, w: Geschichte): "a" | "b" | null => { if (alt("__kalenderFrageAlt") || Object.keys(v).some((k) => k in w)) return null; const ohne = (x: Item) => { const y = { ...x, data: { ...((x.data as object) || {}) } as Record<string, unknown> } as Item; delete y.status; delete (y.data as Record<string, unknown>).completedAt; return wesentlich(y); }; if (!lebend(a) || !lebend(b) || ohne(a) !== ohne(b)) return null; return a.status === "erledigt" && b.status === "offen" ? "a" : b.status === "erledigt" && a.status === "offen" ? "b" : null; };
const lebend = (x: Item) => lebenderTermin(x as never);
export type Ergebnis = { akte: Akte; buch: Buch; /** die Akte hat sich geändert und muss geschrieben werden */ anders: boolean; neu: number; uebernommen: number; offen: Unterschied[]; /** Dokumente, deren Datei noch fehlt */ warten: string[]; /** Prüfsummen, die fehlen */ will: string[]; benutzt: string[] };
/**
 * Führt den Stand eines anderen Geräts in diese Akte. `buch` muss nachgetragen sein und wird nicht verändert. `dateiDa` = diese Datei liegt hier oder ist geholt. `antworten` = Entscheidungen des
 * Menschen, Schlüssel `uid|gerät`.
 */
export function zusammenfuehren(akte: Akte, buchVorher: Buch, fernRoh: Fern, o: { ohne?: ReadonlySet<string>; dateiDa: (summe: string) => boolean; antworten?: Record<string, Antwort>; jetzt?: string }): Ergebnis {
  const buch: Buch = { ...buchVorher, zeilen: { ...buchVorher.zeilen }, gleich: { ...buchVorher.gleich } }, a: Akte = { ...akte }; let l = lageVon(a, o.ohne), anders = false, neu = 0, uebernommen = 0;
  // 1. Dasselbe unter zwei Kennungen
  for (let i = 0; i < 3; i++) { /* erst Briefe und Einträge, dann die Verknüpfungen dazwischen */ const vorher = Object.keys(buch.gleich).length, um = gleicheFinden(l, buch, uebersetzt(fernRoh, buch)); if (Object.keys(buch.gleich).length === vorher) break; if (!um.size) continue;
    for (const b of BEREICHE) a[b] = (a[b] || []).map((x) => { const z = um.get(uidVon(b, x)); if (!z) return x; const y = { ...x }; delete y.ursprung; return eigen(b, y) === z ? y : { ...y, ursprung: z }; });
    for (const [von, nach] of um) { buch.zeilen[nach] = buch.zeilen[von]; delete buch.zeilen[von]; } l = lageVon(a, o.ohne); for (const [u, e] of l.e) { const z = buch.zeilen[u]; if (z && !z.tot) buch.zeilen[u] = { ...z, ...(z.f !== e.f ? { f: e.f, wie: undefined } : {}), ...(z.k ? { k: [String(e.x.fromId), String(e.x.toId)] as [string, string] } : {}) }; /* nur die Schreibweise der Verweise */ } anders = true;
  }
  // Bis 2.28.156 galten zwei geholte Termine mit derselben Gerätenummer als einer. Sind Titel UND Tag verschieden, sind es zwei: der hier umbenannte bekommt seine eigene Kennung zurück, gefragt wird nicht.
  const paare = new Set<string>(); if (!alt("__paareAlt")) { let getrennt = false; for (const [u, p] of uebersetzt(fernRoh, buch).e) { const hier = l.e.get(u), v = buch.zeilen[u]?.v || {}; if (p.b !== "records" || !hier || enthaelt(p.v, v) || enthaelt(v, p.v) || !zweiTermine(hier.x, p.x)) continue; const x = a.records.find((r) => uidVon("records", r) === u); paare.add(u); if (!x?.ursprung) continue; // der andere hieß schon immer so; dort wird getrennt
      const y = { ...x }; delete y.ursprung; const eigene = eigen("records", y); if (l.e.has(eigene) || buch.zeilen[eigene]?.tot) continue; a.records = a.records.map((r) => (r === x ? y : r)); delete buch.gleich[eigene]; delete buch.zeilen[u]; paare.delete(u); getrennt = true; }
    if (getrennt) { l = lageVon(a, o.ohne); nachtragen(buch, l); for (const u of Object.keys(buch.zeilen)) if (buch.zeilen[u].tot && !buchVorher.zeilen[u]?.tot) delete buch.zeilen[u]; anders = true; } }
  const fern = uebersetzt(fernRoh, buch), nimm = new Map<string, Eintrag>(), offen: Unterschied[] = [], warten: string[] = [], will = new Set<string>(), benutzt: string[] = [], plus = (v: Geschichte): Geschichte => ({ ...v, [buch.ich]: ++buch.n });
  const setzen = (u: string, z: Partial<Zeile>) => { buch.zeilen[u] = { ...buch.zeilen[u], ...z } as Zeile; };
  // 2. Was gilt?
  for (const [u, p] of fern.e) {
    if (p.b === "relations") continue; const z = buch.zeilen[u], hier = l.e.get(u), pf = fingerabdruck(p.x); let x = p.x, v = p.v;
    if (z?.tot) continue; // hier gelöscht: kommt nicht zurück
    if (paare.has(u)) continue; // zwei verschiedene Termine: das andere Gerät gibt seinem gleich seine eigene Kennung zurück
    if (z && hier) {
      if (z.f === pf || z.wie === pf) { setzen(u, { v: beide(z.v, p.v) }); continue; }
      const dortNeuer = enthaelt(p.v, z.v), hierNeuer = enthaelt(z.v, p.v); if (hierNeuer && !dortNeuer) continue;
      if (hierNeuer === dortNeuer) { // nebeneinander entstanden
        const k = `${u}|${fern.geraet}`, w = o.antworten?.[k], nurHier = !!hier.x.ausDatei, nurDort = !!p.x.ausDatei; v = beide(z.v, p.v);
        if (nurDort && !nurHier) continue; // das andere Gerät ergänzt seinen Eintrag aus diesem und schickt ihn zurück
        if (nurHier && !nurDort) { x = { ...wirklicherEintrag(hier.x as never, p.x as never, (akte.auditLog || []).map((e) => (e.recordId === hier.id ? { ...e, recordId: u } : e))), id: u }; if (fingerabdruck(x) !== pf) v = plus(v); }
        else if (p.b === "records" && nurErledigt(hier.x, p.x, z.v, p.v) === "a") { setzen(u, { v: plus(v) }); continue; }
        else if (p.b === "records" && nurErledigt(hier.x, p.x, z.v, p.v) === "b") { /* dort erledigt: gilt */ }
        else if (wesentlich(hier.x) === wesentlich(p.x)) { const zh = String(zeitVon(hier.x) || ""), zd = String(zeitVon(p.x) || ""); if (zh > zd || (zh === zd && z.f > pf)) { setzen(u, { v }); continue; } }
        else if (w && w.hier === z.f && w.dort === pf) { if (w.wahl === "hier") { benutzt.push(k); setzen(u, { v: plus(v) }); continue; } }
        else { offen.push({ uid: u, geraet: fern.geraet, name: fern.name, titel: titelVon(p.b, { ...hier.x, id: hier.id }).replace(/^[\p{L}_-]+: /u, ""), hier: z.f, dort: pf, hierZeit: zeitVon(hier.x), dortZeit: zeitVon(p.x), worin: unterschiede(hier.x, p.x).slice(0, 6) }); continue; }
      }
    }
    const fehlt = p.b === "documents" ? summenVon(x).filter((s) => !o.dateiDa(s)) : []; if (fehlt.length) { warten.push(u); for (const s of fehlt) will.add(s); continue; }
    nimm.set(u, { b: p.b, x, v });
  }
  const daNachher = new Set([...l.e.keys(), ...nimm.keys(), ...l.buchungen]), kanten = new Set([...l.e.values()].filter((e) => e.b === "relations").map((e) => kante(e.x)));
  for (const [u, p] of fern.e) { if (p.b !== "relations") continue; const z = buch.zeilen[u], pf = fingerabdruck(p.x); if (z?.tot && !(enthaelt(p.v, z.v) && !enthaelt(z.v, p.v))) continue; // gelöst bleibt gelöst, außer jemand, der das wusste, hat sie wieder gesetzt (Rückgängig)
    if (z && l.e.has(u)) { if (z.f === pf || z.wie === pf) { setzen(u, { v: beide(z.v, p.v) }); continue; } if (enthaelt(z.v, p.v) && !enthaelt(p.v, z.v)) continue; if (!enthaelt(p.v, z.v) && z.f > pf) { setzen(u, { v: beide(z.v, p.v) }); continue; } } else if (kanten.has(kante(p.x))) continue; // dieselbe Verbindung gibt es schon
    if (daNachher.has(String(p.x.fromId)) && daNachher.has(String(p.x.toId))) nimm.set(u, { ...p, v: z ? beide(z.v, p.v) : p.v }); }
  // Dort gelöste Verknüpfungen lösen sich auch hier – nur, wenn beide Enden dort noch stehen (sonst wurde dort ein Eintrag gelöscht, und hier bleibt alles)
  const los = new Set<string>(); for (const [u, v] of fern.tot) { const e = l.e.get(u), z = buch.zeilen[u]; if (e?.b !== "relations" || !z || z.tot || (enthaelt(z.v, v) && !enthaelt(v, z.v))) continue; /* nebeneinander gelöst und geändert: gelöst gilt, auf allen Geräten gleich */ if (fern.los.has(u)) { los.add(u); buch.zeilen[u] = { id: z.id, f: "", v, tot: 1, ...(z.k ? { k: z.k } : {}) }; } }
  // 3. Nummern vergeben und eintragen
  if (nimm.size || los.size) {
    anders = true; const belegt = new Set(l.uid.keys()), nach = new Map<string, string>([...l.uid].map(([id, u]) => [u, id])), hoch: Record<string, number> = {}; for (const id of belegt) { const m = NUMMER.exec(id); if (m) hoch[m[1]] = Math.max(hoch[m[1]] || 0, Number(m[2])); }
    for (const u of nimm.keys()) { if (nach.has(u)) continue; let id = /^[a-z]:([A-Z]{2,7}-\d{6})@/.exec(u)?.[1] || u; const m = NUMMER.exec(id); if (m && belegt.has(id)) { do id = `${m[1]}-${String(hoch[m[1]] = (hoch[m[1]] || 0) + 1).padStart(6, "0")}`; while (belegt.has(id)); } else if (m) hoch[m[1]] = Math.max(hoch[m[1]] || 0, Number(m[2])); belegt.add(id); nach.set(u, id); }
    const tafel = tafelAus(nach);
    const heim = (e: Eintrag, u: string, hier: Item | undefined): Item => { const id = nach.get(u)!; let y: Item = { ...kennungenErsetzen(e.x, tafel), id }; if (e.b === "documents") { y = hier ? mitLokalenFeldern("documents", y, hier) : { ...y, storedPath: "" }; if (hier?.volltext) y.volltext = hier.checksum === y.checksum || !hier.checksum ? hier.volltext : { ...(hier.volltext as object), summe: (hier.volltext as { summe?: string }).summe || hier.checksum }; const s = y.aussortiert as { am: string } | null | undefined, h = hier?.aussortiert as { am: string } | null | undefined; if (s) y.aussortiert = h && h.am === s.am ? h : { am: s.am, vorherPfad: String(hier?.storedPath || ""), verschoben: false }; } if (e.b === "records") { y = mitNummern(y, hier); if ((hier?.data as { kalenderEintragen?: boolean } | undefined)?.kalenderEintragen !== true) y = angekommen(y, o.jetzt || new Date().toISOString()); /* neu, oder der Haken „In den Kalender eintragen“ kam erst jetzt */ } if (eigen(e.b, y) !== u) y.ursprung = u; return y; };
    for (const b of BEREICHE) { const da = new Set<string>(), liste = (a[b] || []).flatMap((x) => { const u = uidVon(b, x), e = nimm.get(u); if (los.has(u)) return []; if (!e || e.b !== b || !l.e.has(u)) return [x]; da.add(u); uebernommen++; return [heim(e, u, x)]; }); for (const [u, e] of nimm) if (e.b === b && !da.has(u)) { neu++; liste.push(heim(e, u, undefined)); } a[b] = liste; }
    a.sequences = zaehlerNachziehen(a.records, akte.sequences) as Record<string, number>;
    const ids = new Set((akte.auditLog || []).map((e) => e.id)), dazu = fern.auditLog.filter((e) => !ids.has(e.id) && nach.has(String(e.recordId))).map((e) => kennungenErsetzen(e, tafel)); if (dazu.length) a.auditLog = [...(akte.auditLog || []), ...dazu].sort((x, y) => String(y.at || "").localeCompare(String(x.at || "")));
    const nachher = lageVon(a, o.ohne); for (const [u, e] of nimm) { const n = nachher.e.get(u), z = buch.zeilen[u], pf = fingerabdruck(e.x); buch.zeilen[u] = n ? { id: n.id, f: n.f, v: e.v, ...(n.f !== pf ? { wie: pf } : {}), ...(z ? { war: frueher(z) } : {}), ...(e.b === "relations" ? { k: [String(e.x.fromId), String(e.x.toId)] as [string, string] } : {}) } : { id: nach.get(u) || "", f: "", v: e.v, tot: 1 }; }
    for (const [u, n] of nachher.e) { const z = buch.zeilen[u]; if (z && !z.tot && !nimm.has(u) && z.f !== n.f) buch.zeilen[u] = { ...z, f: n.f }; } // ein Verweis fand jetzt sein Ziel
  }
  // Lebensbereiche als Ganzes: Aufbauendes gilt (auch ein gelöschter), nebeneinander Entstandenes wird vereint
  if (fern.bereicheV && buch.bereiche) { const z = buch.bereiche, pf = fingerabdruck(fern.aktenBereiche ?? null), v = beide(z.v, fern.bereicheV);
    if (z.f === pf) buch.bereiche = { f: pf, v };
    else if (enthaelt(z.v, fern.bereicheV) && !enthaelt(fern.bereicheV, z.v)) { /* hier neuer */ }
    else { const neuer = enthaelt(fern.bereicheV, z.v) && !enthaelt(z.v, fern.bereicheV), b = neuer ? fern.aktenBereiche : aktenBereicheZusammenfuehren(a.aktenBereiche, fern.aktenBereiche) || undefined, f = fingerabdruck(b ?? null); if (f !== z.f) { if (b) a.aktenBereiche = b; else delete a.aktenBereiche; anders = true; } buch.bereiche = { f, v: f === pf ? v : plus(v) }; } }
  return { akte: a, buch, anders, neu, uebernommen, offen, warten, will: [...will], benutzt };
}

/** Welche Dateien hinausgehen: was ein anderes Gerät ausdrücklich will, und was ihm nach seinem Stand fehlt. Kleine zuerst, damit schnell viele Briefe ankommen. */
export function hinaus(l: Lage, buch: Buch, andere: Fern[]): string[] {
  const groesse = new Map<string, number>(), aus = new Set<string>(); for (const e of l.e.values()) if (e.b === "documents") for (const s of summenVon(e.x)) if (!groesse.has(s)) groesse.set(s, Number(e.x.sizeBytes || 0));
  for (const roh of andere) { const g = uebersetzt(roh, buch), hat = new Set([...g.e.values()].filter((p) => p.b === "documents").flatMap((p) => summenVon(p.x))); for (const s of g.will) if (groesse.has(s)) aus.add(s);
    for (const [u, e] of l.e) { if (e.b !== "documents" || g.tot.has(u)) continue; const p = g.e.get(u), z = buch.zeilen[u]; if (p && z && enthaelt(p.v, z.v)) continue; for (const s of summenVon(e.x)) if (!hat.has(s)) aus.add(s); } }
  return [...aus].sort((x, y) => groesse.get(x)! - groesse.get(y)! || (x < y ? -1 : 1));
}

/** Zwei verschiedene Codes (2.28.163). Gaben beide den Code des anderen ein, waren sie vertauscht und wieder verschieden (Fund HS-WPP 01.01.2027): darum rechnen alle Geräte dieselbe Regel. Gültig ist der Code, den die meisten Geräte haben, bei Gleichstand der
 *  mit dem kleinsten Kennzeichen; eingegeben wird nur, wo ein anderer steht. Wer seinen Code ausdrücklich neu gegeben hat, soll nicht wieder den alten der Mehrheit eingeben; bei Gleichstand sorgt schon das Würfeln dafür (`codeVorschlagen`).
 *  Alte, nie abgemeldete Geräte: gibt es auch lebende (Zeichen in den letzten sieben Tagen), zählen nur die. Hat noch ein Gerät denselben Code wie dieses (`leise`), ist ein abweichender Code nur ein Hinweis, kein Zwang; „Das ist nicht mein Gerät“ merkt es sich. */
export type AndererCode = { /** Name des Geräts, leer = keins */ name: string; kennzeichen: string; hier: boolean; leise: boolean };
export const KEIN_ANDERER: AndererCode = { name: "", kennzeichen: "", hier: false, leise: false }; const LEBT = 7 * 864e5;
export function andererCodeVon(mein: string, codes: Array<{ name: string; kennzeichen: string; am: number }>, o: { nichtMeine: string[]; selbstNeu: boolean; jetzt: number }): AndererCode {
  const alle = codes.filter((x) => !o.nichtMeine.includes(x.kennzeichen)), lebend = alle.filter((x) => o.jetzt - x.am < LEBT), leise = alle.some((x) => x.kennzeichen === mein), l = lebend.length || leise ? lebend : alle, zahl = (k: string) => l.filter((x) => x.kennzeichen === k).length + (k === mein ? 1 : 0);
  const fremd = l.filter((x) => x.kennzeichen !== mein).sort((a, b) => zahl(b.kennzeichen) - zahl(a.kennzeichen) || (a.kennzeichen < b.kennzeichen ? -1 : 1))[0]; if (!fremd) return KEIN_ANDERER;
  const n = zahl(fremd.kennzeichen) - zahl(mein); return { name: fremd.name, kennzeichen: fremd.kennzeichen, leise, hier: (n > 0 && !o.selbstNeu) || (n === 0 && fremd.kennzeichen < mein) };
}
