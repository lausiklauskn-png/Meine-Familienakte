// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/gleich-akte.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Abgleich zweier Geräte, Anschluss an das Register (0.9.75): aus den Datensätzen des Haushaltsbuchs werden Dinge mit weltweit eindeutigen Kennungen, und zurück. Die laufenden Nummern des Registers
 *  („ZAHLUNG-0007“) gibt es auf jedem Gerät für sich, darum trägt jeder Datensatz dazu `gid`. Bons und Auszüge selbst gehen nicht mit: nur, dass es einen gibt (`_bon`).
 *    k:<gid> Konto · z:<gid> Buchung · f:<id> Fach · r:<id> Regelmäßiges · a:bar|<gid> eingegebene Stände · b:kopf|gelernt|namen|liste|firma|weg */
import { BAR, type Anker, type Fach, type Regel } from "./rechnen.ts";
import { fest, offenAus, wert, wurzel, type Flach, type Heft } from "./gleich.ts";
type Satz = { id: string; recordType: string; status: string; createdAt: string; updatedAt: string; source?: string | null; data: Record<string, unknown> };
type Bezug = { fromType: string; fromId: string; toType: string; toId: string; relationType: string };
type Buch = { id: string | null; faecher: Fach[]; gelernt: Record<string, string>; regelmaessig: Regel[]; weg: string[]; anker: Record<string, Anker[]>; start: { am: string; zeit: string } | null; namen: Record<string, string>; liste?: Record<string, string>; firma?: Record<string, string> };
type Ganz = Buch & { gesehen: Record<string, unknown>; offen: Record<string, unknown>; vorher?: Vorher[] };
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
  aus["b:kopf"] = { start: buch.start, reihe: buch.faecher.map((x) => x.id) }; aus["b:gelernt"] = { ...buch.gelernt }; aus["b:namen"] = { ...buch.namen }; if (heft["b:liste"] || Object.keys(buch.liste || {}).length) aus["b:liste"] = { ...buch.liste }; if (heft["b:firma"] || Object.keys(buch.firma || {}).length) aus["b:firma"] = { ...buch.firma }; aus["b:weg"] = Object.fromEntries(buch.weg.map((x) => [x, 1]));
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
// ---------- Früheres Haushaltsbuch (0.9.83): beim Verbinden wird das eigene ersetzt, der alte Stand bleibt als Ganzes liegen ----------
/** Was zum Zurückholen nötig ist. Konten stehen darin mit ihrer `gid`, nicht mit der Nummer des Registers: beim Einlesen in eine andere Akte bekommen sie dort eine neue.
 *  `satz`: Buchungen und Konten, die damals galten (Kennung → Nummer im Register). `kopien`: der Inhalt derer, die das andere Buch auch kennt und dabei geändert hat. */
export type Vorher = { am: string; zahl: number; satz: Record<string, string>; kopien: Record<string, Record<string, unknown>>; buch: Record<string, unknown> };
type Bild = { satz: Map<string, { id: string; konto: boolean; data: Record<string, unknown> }>; buch: Record<string, unknown> };
const nummern = (records: Satz[]) => new Map(records.filter((r) => r.data.gid && (istKonto(r) || istZahlung(r))).map((r) => [r.id, String(r.data.gid)]));
/** Verweise auf andere Datensätze übersetzen: Nummer → `gid` beim Aufheben, zurück beim Holen. */
const verweise = (d: Record<string, unknown>, um: Map<string, string>) => { const n = structuredClone(d); for (const k of ["konto", "vielleicht"]) if (typeof n[k] === "string" && um.has(n[k] as string)) n[k] = um.get(n[k] as string); return n; };
/** „Unterlage#Nummer“ steht aufgehoben in Teilen: beim Einlesen in eine andere Akte zieht der Klon Nummern nur dort nach, wo sie als ganzer Wert stehen. */
type Merk = [dok: string, teil: string | null, wert: unknown];
const alsListe = (t: Record<string, unknown>): Merk[] => Object.entries(t).map(([k, w]) => { const i = k.lastIndexOf("#"); return i < 0 ? [k, null, w] : [k.slice(0, i), k.slice(i + 1), w]; });
const alsTafel = (l: Merk[]) => Object.fromEntries(l.map(([dok, teil, w]) => [teil === null ? dok : `${dok}#${teil}`, w]));
/** Vor dem Ersetzen: so sieht das Buch jetzt aus. Jede Buchung braucht dafür schon ihre Kennung (`gidSetzen`). */
export function buchBild(records: Satz[], buch: Ganz): Bild {
  const nach = nummern(records), { vorher: _v, id: _i, ...rest } = structuredClone(buch); const b = rest as Record<string, unknown>;
  b.regelmaessig = buch.regelmaessig.map((x) => ({ ...x, wo: nach.get(x.wo) || x.wo })); b.anker = Object.fromEntries(Object.entries(buch.anker).map(([k, l]) => [nach.get(k) || k, structuredClone(l)])); b.gesehen = alsListe(buch.gesehen); b.offen = structuredClone(alsListe(buch.offen));
  return { buch: b, satz: new Map(records.filter((r) => lebt(r) && nach.has(r.id)).map((r) => [nach.get(r.id)!, { id: r.id, konto: istKonto(r), data: verweise(r.data, nach) }])) };
}
/** Nach dem Ersetzen: aufheben, was es jetzt nicht mehr so gibt. Steht alles noch da (dasselbe Buch, nur neu verbunden), wird nichts aufgehoben. Höchstens drei Stände. */
export function buchAufheben(records: Satz[], buch: Ganz, alt: Bild, jetzt: string): boolean {
  const nach = nummern(records), da = new Map(records.filter((r) => lebt(r) && nach.has(r.id)).map((r) => [nach.get(r.id)!, verweise(r.data, nach)])), kopien: Vorher["kopien"] = {}; let fehlt = false;
  const kern = (d: Record<string, unknown>) => fest(Object.fromEntries(Object.entries(d).filter(([k, w]) => !HIER.has(k) && !k.startsWith("_") && w !== null && w !== undefined)));
  for (const [g, x] of alt.satz) { const r = da.get(g); if (!r) { fehlt = true; const alter = records.find((y) => y.id === x.id); if (!alter || fest(verweise(alter.data, nach)) !== fest(x.data)) kopien[g] = x.data; } else if (kern(r) !== kern(x.data) || r.konto !== x.data.konto) { fehlt = true; kopien[g] = x.data; } }
  const regeln = new Set(buch.regelmaessig.map((x) => x.id)); if ((alt.buch.regelmaessig as Regel[]).some((x) => !regeln.has(x.id))) fehlt = true;
  const staende = new Set(Object.values(buch.anker).flat().map((a) => a.zeit)); if (Object.values(alt.buch.anker as Buch["anker"]).flat().some((a) => !staende.has(a.zeit))) fehlt = true;
  if (!fehlt) return false;
  buch.vorher = [{ am: jetzt, zahl: [...alt.satz.values()].filter((x) => !x.konto).length, satz: Object.fromEntries([...alt.satz].map(([g, x]) => [g, x.id])), kopien, buch: alt.buch }, ...(buch.vorher || [])].slice(0, 3); return true;
}
/** Das jüngste aufgehobene Buch gilt wieder, genau so wie damals. Das jetzige muss vorher aufgehoben und geleert sein. Gelerntes (Fach, Namen, Firma) kommt zusammen, davon geht nie etwas verloren. */
export function buchHolen(records: Satz[], buch: Ganz, v: Vorher, jetzt: string): number {
  const nr = new Map<string, string>(), satz = new Map<string, Satz>(); let n = 0;
  for (const [g, id] of Object.entries(v.satz)) { const passt = (r: Satz) => String(r.data.gid || "") === g && (istKonto(r) || istZahlung(r)), r = records.find((x) => x.id === id && passt(x)) || records.find(passt); if (r) { nr.set(g, r.id); satz.set(g, r); } }
  for (const [g, r] of satz) { if (v.kopien[g]) { r.data = verweise(v.kopien[g]!, nr); if (r.data.bank && r.data.schluessel) r.data.schluessel = `${String(r.data.konto).replace(/\s/g, "").slice(-8)}|${schluesselRest(r.data.schluessel)}`; } r.status = "aktiv"; r.updatedAt = jetzt; if (istZahlung(r)) n++; }
  const b = structuredClone(v.buch) as unknown as Ganz; buch.faecher = b.faecher; buch.start = b.start; buch.weg = b.weg; buch.liste = b.liste; buch.gelernt = { ...buch.gelernt, ...b.gelernt }; buch.namen = { ...buch.namen, ...b.namen }; buch.firma = { ...buch.firma, ...b.firma };
  buch.regelmaessig = b.regelmaessig.map((x) => ({ ...x, wo: nr.get(x.wo) || x.wo })); buch.anker = Object.fromEntries(Object.entries(b.anker).map(([k, l]) => [nr.get(k) || k, l])); buch.gesehen = { ...buch.gesehen, ...alsTafel(b.gesehen as unknown as Merk[]) }; buch.offen = alsTafel(b.offen as unknown as Merk[]); return n;
}
/** Fehlt hier etwas ganz, das im Heft lebt? Buchungen und Konten werden im Register nie gelöscht, nur archiviert. Fehlt eine, ist das Register ein anderes: verloren und neu angelegt oder ein älterer Stand.
 *  Dann holt dieses Gerät nur auf. Was ein leeres Register zeigt (Fächer wie am ersten Tag, nichts Gelerntes, nichts Regelmäßiges), ist keine Änderung des Nutzers und darf dem anderen Gerät nichts wegnehmen. */
export function registerFremd(records: Satz[], heft: Heft): boolean {
  const da = new Set(records.filter((r) => r.data.gid && (istKonto(r) || istZahlung(r))).map((r) => `${istKonto(r) ? "k" : "z"}:${r.data.gid}`));
  return Object.keys(heft).some((id) => /^[kz]:/.test(id) && !wert(heft[id], "_weg") && !da.has(id));
}
/** Der jüngste Eintrag im Protokoll des Registers. Jedes Schreiben setzt einen neuen davor. */
export const spurVon = (akte: unknown): string => String((akte as { auditLog?: Array<{ id?: string }> }).auditLog?.[0]?.id || "");
/** Stammt dieses Register von dem Stand ab, den der letzte Abgleich gesehen hat? Kennt sein Protokoll die gemerkte Spur nicht, ist es ein früherer Stand (zurückgeholt, eingelesen) oder ein neu begonnenes. Dasselbe gilt, wenn seither ein anderer Stand hereinkam.
 *  Die Nummer reicht dafür nicht: ein zurückgeholter Stand bekommt eine neue, höhere. Ohne gemerkte Spur (Fassungen bis 0.9.80) gelten nur Nummer und fehlende Buchungen. */
export function spurFehlt(akte: unknown, spur: string): boolean {
  if (!spur) return false; const log = (akte as { auditLog?: Array<{ id?: string; action?: string }> }).auditLog || [], i = log.findIndex((e) => e.id === spur);
  return i < 0 || log.slice(0, i).some((e) => EINGESPIELT.has(String(e.action)));
}
/** Danach wurde ein anderer Stand hereingeholt. Beim Zusammenführen kommt das Protokoll beider Seiten herein, vom Portemonnaie aber nur eine: die Spur kann dastehen, obwohl ihr Inhalt fehlt. */
const EINGESPIELT = new Set(["Stand zurückgeholt", "Backup eingelesen", "Backup zusammengeführt", "Paket eingelesen", "Abgleich mit der Festplatte"]);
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
  if (dinge("f").some(anders) || ["b:kopf", "b:gelernt", "b:namen", "b:liste", "b:firma", "b:weg"].some((id) => heft[id] && anders(id))) {
    const f = new Map(dinge("f").map((id) => [id.slice(2), { ...roh(id), id: id.slice(2) } as unknown as Fach])), reihe = (wert(heft["b:kopf"], "reihe") as string[] | undefined) || [];
    buch.faecher = [...reihe.map((x) => f.get(x)).filter((x): x is Fach => !!x), ...[...f.values()].filter((x) => !reihe.includes(x.id))]; buch.start = (wert(heft["b:kopf"], "start") as Buch["start"]) || null;
    buch.gelernt = roh("b:gelernt") as Record<string, string>; buch.namen = roh("b:namen") as Record<string, string>; if (heft["b:liste"]) buch.liste = roh("b:liste") as Record<string, string>; if (heft["b:firma"]) buch.firma = roh("b:firma") as Record<string, string>; buch.weg = Object.keys(offenAus(heft["b:weg"] || {})); }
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
