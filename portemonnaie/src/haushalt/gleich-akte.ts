// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/gleich-akte.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Abgleich zweier Geräte, Anschluss an das Register (0.9.75): aus den Datensätzen des Haushaltsbuchs werden Dinge mit weltweit eindeutigen Kennungen, und zurück. Die laufenden Nummern des Registers
 *  („ZAHLUNG-0007“) gibt es auf jedem Gerät für sich, darum trägt jeder Datensatz dazu `gid`. Bons und Auszüge selbst gehen nicht mit: nur, dass es einen gibt (`_bon`).
 *    k:<gid> Konto · z:<gid> Buchung · f:<id> Fach · r:<id> Regelmäßiges · a:bar|<gid> eingegebene Stände · b:kopf|gelernt|namen|liste|weg */
import { BAR, type Anker, type Fach, type Regel } from "./rechnen.ts";
import { fest, offenAus, wert, wurzel, type Flach, type Heft } from "./gleich.ts";
type Satz = { id: string; recordType: string; status: string; createdAt: string; updatedAt: string; source?: string | null; data: Record<string, unknown> };
type Bezug = { fromType: string; fromId: string; toType: string; toId: string; relationType: string };
type Buch = { id: string | null; faecher: Fach[]; gelernt: Record<string, string>; regelmaessig: Regel[]; weg: string[]; anker: Record<string, Anker[]>; start: { am: string; zeit: string } | null; namen: Record<string, string>; liste?: Record<string, string> };
const lebt = (r: Satz) => r.status !== "archiviert";
export const istKonto = (r: Satz) => r.recordType === "object" && !!r.data.bankkonto;
export const istZahlung = (r: Satz) => r.recordType === "payment" && !!(r.data.portemonnaie || r.data.bank);
/** Monat vorn: so liegt ein Monat zusammen, und nur der geänderte geht hinaus. */
export const neueGid = (jetzt = new Date()) => `${jetzt.toISOString().slice(0, 7).replace("-", "")}-${crypto.randomUUID()}`;
export const teilVonDing = (id: string) => (id.startsWith("z:") && /^z:\d{6}-/.test(id) ? id.slice(2, 8) : "kern");
/** Nur auf diesem Gerät gültig: die Kennung der Mitteilung in Android und der Hinweis, dass der Bon anderswo liegt. `urheber`, `aufgegangen`, `vonHand` stehen im Heft als `_geraet`, `_in`, `_hand`; am Datensatz stehen sie,
 *  damit nichts verloren geht, wenn die App zwischen dem Register und dem Heft endet. */
const HIER = new Set(["urheber", "aufgegangen", "vonHand", "gid", "konto", "vielleicht", "schluessel", "meldung", "bonFern"]);
const schluesselRest = (s: unknown) => { const t = String(s || ""), i = t.indexOf("|"); return i < 0 ? t : t.slice(i + 1); };

/** Fehlt noch eine Kennung, oder steht dieselbe zweimal da (Backup vom anderen Gerät eingelesen)? */
export function gidFehlt(records: Satz[]): boolean { const da = new Set<string>(); for (const r of records) { if (!lebt(r) || !(istKonto(r) || istZahlung(r))) continue; const g = String(r.data.gid || ""); if (!g || da.has(g)) return true; da.add(g); } return false; }
export function gidSetzen(akte: { records: Satz[]; relations: Bezug[] }, buch: Buch): void {
  const da = new Map<string, Satz>(), ersatz = new Map<string, string>();
  for (const r of akte.records) { if (!lebt(r) || !(istKonto(r) || istZahlung(r))) continue; const g = String(r.data.gid || ""), alt = g ? da.get(g) : undefined;
    if (alt) { r.status = "archiviert"; ersatz.set(r.id, alt.id); for (const b of akte.relations) if (b.fromId === r.id && !akte.relations.some((x) => x.fromId === alt.id && x.toId === b.toId && x.relationType === b.relationType)) b.fromId = alt.id; continue; }
    if (!g) r.data.gid = neueGid(new Date(Date.parse(r.createdAt) || Date.now())); da.set(String(r.data.gid), r); }
  if (ersatz.size) { for (const r of akte.records) if (typeof r.data.konto === "string" && ersatz.has(r.data.konto)) r.data.konto = ersatz.get(r.data.konto); for (const r of buch.regelmaessig) r.wo = ersatz.get(r.wo) || r.wo; for (const [a, b] of ersatz) if (buch.anker[a]) { buch.anker[b] = buch.anker[b] || buch.anker[a]; delete buch.anker[a]; } }
}

/** So sieht das Buch auf diesem Gerät aus. Was vor dem Verbinden schon herausgenommen war, geht niemanden an. Was danach kam und gleich wieder wegging, muss das andere Gerät wissen: es hat vielleicht dieselbe Zahlung gemeldet. */
export function flachAus(records: Satz[], relations: Bezug[], buch: Buch, heft: Heft, geraet: string): Flach {
  const aus: Flach = {}, schonDa = Object.keys(heft).length > 0, dabei = Number(heft[`g:${geraet}`]?.name?.[1]) || Infinity, gid = new Map<string, string>(), beleg = new Set(relations.filter((r) => r.fromType === "payment" && r.toType === "document" && r.relationType !== "Kontoauszug").map((r) => r.fromId));
  for (const r of records) if (r.data.gid && (istKonto(r) || istZahlung(r))) gid.set(r.id, String(r.data.gid));
  const lebend = new Set(records.filter((r) => lebt(r) && gid.has(r.id)).map((r) => gid.get(r.id)!));
  for (const r of records) { const g = gid.get(r.id); if (!g) continue; const konto = istKonto(r), id = `${konto ? "k" : "z"}:${g}`; if (!lebt(r) && ((!heft[id] && !(Date.parse(r.createdAt) >= dabei)) || lebend.has(g))) continue;
    const d = r.data, f: Record<string, unknown> = {}; for (const [k, w] of Object.entries(d)) if (!HIER.has(k) && !k.startsWith("_") && w !== undefined && w !== null) f[k] = w;
    if (!konto) { if (d.bank) { const k = gid.get(String(d.konto || "")); if (!k) continue; f.konto = k; } if (d.schluessel) f.schluessel = schluesselRest(d.schluessel);
      const v = String(d.vielleicht || ""); if (v) { const x = v.startsWith("regel:") ? v : gid.has(v) ? `z:${gid.get(v)}` : null; if (x) f.vielleicht = x; } if (beleg.has(r.id) || d.bonFern) f._bon = true; }
    f._quelle = r.source || null; f._seit = r.createdAt; f._geraet = wert(heft[id], "_geraet") ?? (schonDa ? d.urheber : undefined) ?? geraet;
    // Dieses Gerät hat seine eigene Mitteilung an diese Buchung gehängt: es hat hier seinen Platz, auch wenn die Buchung vom anderen kommt
    for (const [k, x] of Object.entries(heft[id] || {})) if (k.startsWith("_m:") && x[0]) f[k] = 1; if (d.meldung && f._geraet !== geraet) f[`_m:${geraet}`] = 1;
    if (!lebt(r)) { f._weg = 1; const ein = wert(heft[id], "_in") ?? d.aufgegangen, hand = wert(heft[id], "_weg") ? wert(heft[id], "_hand") : d.vonHand ? "ja" : d.aufgegangen ? undefined : "weg"; if (ein) f._in = ein; if (hand) f._hand = hand; } aus[id] = f; }
  if (!buch.id) return aus;
  for (const x of buch.faecher) aus[`f:${x.id}`] = { ...x, id: undefined };
  const regeln = new Set<string>(); for (const x of buch.regelmaessig) { const wo = x.wo === BAR ? BAR : gid.get(x.wo); if (!wo) continue; regeln.add(x.id); aus[`r:${x.id}`] = { ...x, id: undefined, wo }; }
  for (const id of Object.keys(heft)) if (id.startsWith("r:") && !regeln.has(id.slice(2)) && !wert(heft[id], "_weg")) aus[id] = { ...offenAus(heft[id]), _weg: 1 };
  aus["b:kopf"] = { start: buch.start, reihe: buch.faecher.map((x) => x.id) }; aus["b:gelernt"] = { ...buch.gelernt }; aus["b:namen"] = { ...buch.namen }; if (heft["b:liste"] || Object.keys(buch.liste || {}).length) aus["b:liste"] = { ...buch.liste }; aus["b:weg"] = Object.fromEntries(buch.weg.map((x) => [x, 1]));
  const orte = new Map<string, string>([[BAR, BAR], ...records.filter((r) => istKonto(r) && gid.has(r.id)).map((r) => [r.id, gid.get(r.id)!] as [string, string])]);
  for (const [wo, g] of orte) { const l = buch.anker[wo] || []; if (l.length || heft[`a:${g}`]) aus[`a:${g}`] = Object.fromEntries(l.map((a) => [a.zeit, a])); }
  return aus;
}

/** „Neu anfangen“ zurücknehmen: das Alte kommt wieder, und was inzwischen dazukam (vom anderen Gerät oder hier), bleibt daneben stehen. */
export function neuanfangZurueck(buch: Buch & { gesehen: Record<string, unknown>; offen: Record<string, unknown> }, alt: { regelmaessig: Regel[]; weg: string[]; anker: Record<string, Anker[]>; start: Buch["start"]; gesehen: Record<string, unknown>; offen: Record<string, unknown> }): void {
  const da = new Set(alt.regelmaessig.map((x) => x.id)); buch.regelmaessig = [...alt.regelmaessig, ...buch.regelmaessig.filter((x) => !da.has(x.id))]; buch.weg = [...new Set([...alt.weg, ...buch.weg])]; buch.start = alt.start || buch.start;
  buch.anker = Object.fromEntries([...new Set([...Object.keys(alt.anker), ...Object.keys(buch.anker)])].map((wo) => [wo, [...new Map([...(alt.anker[wo] || []), ...(buch.anker[wo] || [])].map((a) => [a.zeit, a])).values()].sort((x, y) => x.zeit.localeCompare(y.zeit))]));
  buch.gesehen = { ...alt.gesehen, ...buch.gesehen }; buch.offen = { ...Object.fromEntries(Object.entries(alt.offen).filter(([k]) => !buch.gesehen[k])), ...buch.offen };
}
type Hilfe = { akte: { records: Satz[]; relations: Bezug[] }; buch: Buch; jetzt: string; neu: (art: "payment" | "object", data: Record<string, unknown>, source: string) => Satz; verknuepfen: (von: string, dok: string, wort: string) => void };
/** Das zusammengeführte Heft in das Register dieses Geräts. Angefasst wird nur, was abweicht. Gibt die neu dazugekommenen Buchungen zurück. */
export function anwenden({ akte, buch, jetzt, neu, verknuepfen }: Hilfe, heft: Heft, flach: Flach): string[] {
  const nach = new Map<string, Satz>(), frisch: string[] = []; for (const r of akte.records) if (r.data.gid && (istKonto(r) || istZahlung(r)) && (lebt(r) || !nach.has(String(r.data.gid)))) nach.set(String(r.data.gid), r);
  const ohneLeere = (f: Record<string, unknown> = {}) => Object.fromEntries(Object.entries(f).filter(([, w]) => w !== null && w !== undefined)), anders = (id: string) => fest(offenAus(heft[id])) !== fest(ohneLeere(flach[id])), dinge = (art: string) => Object.keys(heft).filter((id) => id.startsWith(`${art}:`)).sort(), roh = (id: string) => Object.fromEntries(Object.entries(offenAus(heft[id])).filter(([k]) => !k.startsWith("_")));
  const satzFuer = (id: string, art: "payment" | "object"): Satz | null => { const g = id.slice(2), weg = !!wert(heft[id], "_weg"); let r = nach.get(g);
    if (!r) { if (weg) return null; r = neu(art, { ...roh(id), gid: g }, String(wert(heft[id], "_quelle") || "Portemonnaie")); r.createdAt = String(wert(heft[id], "_seit") || r.createdAt); nach.set(g, r); if (art === "payment") frisch.push(r.id); }
    r.status = weg ? "archiviert" : "aktiv"; r.updatedAt = jetzt; return r; };
  for (const id of dinge("k")) if (anders(id)) { const r = satzFuer(id, "object"); if (r) r.data = { ...roh(id), gid: id.slice(2) }; }
  const zahlungen = dinge("z").filter(anders); for (const id of zahlungen) satzFuer(id, "payment"); // erst alle da, dann die Verweise aufeinander
  for (const id of zahlungen) { const r = nach.get(id.slice(2)); if (!r) continue; const d: Record<string, unknown> = { ...roh(id), gid: id.slice(2) }, alt = r.data;
    if (alt.meldung) d.meldung = alt.meldung; if (d.bank) { const k = nach.get(String(d.konto)); d.konto = k ? k.id : alt.konto ?? ""; if (d.schluessel) d.schluessel = `${String(d.konto).replace(/\s/g, "").slice(-8)}|${d.schluessel}`; }
    const v = String(d.vielleicht || ""); if (v && !v.startsWith("regel:")) { const x = nach.get(v.slice(2)); if (x) d.vielleicht = x.id; else delete d.vielleicht; }
    if (wert(heft[id], "_bon") && !akte.relations.some((x) => x.fromId === r.id && x.toType === "document" && x.relationType !== "Kontoauszug")) d.bonFern = true;
    const von = wert(heft[id], "_geraet"), ein = wert(heft[id], "_weg") && wert(heft[id], "_in"); if (von) d.urheber = von; if (ein) d.aufgegangen = ein; if (ein && wert(heft[id], "_hand") === "ja") d.vonHand = 1; r.data = d; }
  // In einer anderen aufgegangen: was hier daran hing (Bon, Auszug, Kennung der Mitteilung), geht zur bleibenden Buchung
  for (const id of zahlungen) { const ziel = wurzel(heft, id), r = nach.get(id.slice(2)), z = ziel !== id ? nach.get(ziel.slice(2)) : undefined; if (!r || !z || lebt(r)) continue; if (r.data.meldung && !z.data.meldung) z.data.meldung = r.data.meldung;
    for (const b of akte.relations.filter((x) => x.fromId === r.id && x.toType === "document")) { verknuepfen(z.id, b.toId, b.relationType); if (b.relationType !== "Kontoauszug") delete z.data.bonFern; } }
  const ort = (g: unknown) => (g === BAR ? BAR : nach.get(String(g))?.id);
  if (dinge("f").some(anders) || ["b:kopf", "b:gelernt", "b:namen", "b:liste", "b:weg"].some((id) => heft[id] && anders(id))) {
    const f = new Map(dinge("f").map((id) => [id.slice(2), { ...roh(id), id: id.slice(2) } as unknown as Fach])), reihe = (wert(heft["b:kopf"], "reihe") as string[] | undefined) || [];
    buch.faecher = [...reihe.map((x) => f.get(x)).filter((x): x is Fach => !!x), ...[...f.values()].filter((x) => !reihe.includes(x.id))]; buch.start = (wert(heft["b:kopf"], "start") as Buch["start"]) || null;
    buch.gelernt = roh("b:gelernt") as Record<string, string>; buch.namen = roh("b:namen") as Record<string, string>; if (heft["b:liste"]) buch.liste = roh("b:liste") as Record<string, string>; buch.weg = Object.keys(offenAus(heft["b:weg"] || {})); }
  if (dinge("r").some(anders)) buch.regelmaessig = [...buch.regelmaessig.filter((x) => !heft[`r:${x.id}`]), ...dinge("r").filter((id) => !wert(heft[id], "_weg")).map((id) => ({ ...roh(id), id: id.slice(2), wo: ort(wert(heft[id], "wo")) || "" }) as unknown as Regel)];
  for (const id of dinge("a")) if (anders(id)) { const wo = ort(id.slice(2)); if (wo) buch.anker[wo] = (Object.values(offenAus(heft[id])) as Anker[]).sort((x, y) => x.zeit.localeCompare(y.zeit)); if (wo && !buch.anker[wo].length) delete buch.anker[wo]; }
  return frisch;
}
/** Würde `anwenden` hier überhaupt etwas ändern? Vieles im Heft geht dieses Gerät nichts an (Namen der Geräte, Herausgenommenes, das es nie hatte). Ohne diese Frage schriebe jede Runde das ganze Register. */
export function aendertHier(akte: { records: Satz[]; relations: Bezug[] }, buch: Buch, heft: Heft, flach: Flach): boolean {
  const da = structuredClone({ records: akte.records.filter((r) => istKonto(r) || istZahlung(r)), relations: akte.relations.filter((r) => r.fromType === "payment") }), b = structuredClone(buch), bild = () => fest([da.records.map((r) => [r.id, r.status, r.data]), da.relations.map((r) => [r.fromId, r.toId, r.relationType]), b]), vor = bild(); let n = 0;
  anwenden({ akte: da, buch: b, jetzt: "", neu: (art, data, source) => { const r: Satz = { id: `neu-${n++}`, recordType: art, status: "aktiv", createdAt: "", updatedAt: "", source, data }; da.records.push(r); return r; }, verknuepfen: (von, dok, wort) => { if (!da.relations.some((x) => x.fromId === von && x.toId === dok && x.relationType === wort)) da.relations.push({ fromType: "payment", fromId: von, toType: "document", toId: dok, relationType: wort }); } }, heft, flach);
  return bild() !== vor;
}
