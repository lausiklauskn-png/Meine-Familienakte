// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/schirm.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Umsätze aus Bildschirmfotos der Bank-App (0.9.92, Klaus 24.12.2026: Einnahmen und Ausgaben des Monats als Bildschirmfoto, „Texterkennung drüber laufen lassen“). Rein: Wörter mit ihrer Lage → Vorschläge.
 *  Bank-Apps zeigen keine Tabelle: das Datum steht als Überschrift über den Umsätzen oder klein darunter, der Betrag rechts, einen Endsaldo zum Gegenrechnen gibt es nicht.
 *  ⛔ Darum ist alles ein Vorschlag, den jemand bestätigt. Was nicht sicher gelesen ist (Vorzeichen, Tag, Betrag), ist `unsicher`, mit Grund. Was wie ein Umsatz aussieht und keinen lesbaren Betrag hat, kommt mit `cent: null`, nie still weg. */
import { aehnlich, tagPlus } from "./rechnen.ts";

export type SchirmWort = { t: string; x: number; y: number; b: number; h: number };
export type SchirmBild = { breite: number; worte: SchirmWort[]; /** zweite, größere Lesung der rechten Spalte */ rechts?: SchirmWort[]; /** Tag der Aufnahme, JJJJ-MM-TT; `genau`: steht im Dateinamen */ tag: string; genau: boolean };
export type SchirmUmsatz = { am: string; cent: number | null; titel: string; zusatz: string; unsicher: boolean; gruende: Array<"vorzeichen" | "tag" | "betrag" | "name" | "doppelt" | "offen">; /** noch nicht gebucht („Vorgemerkt“) */ offen?: boolean; /** ab Werk nicht angehakt */ aus?: boolean };

const MON = ["jan", "feb", "mär", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "dez"], WTAG = "(?:mo|di|mi|do|fr|sa|so|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonnabend|sonntag)";
const ziffern = (s: string) => s.replace(/[OoQ]/g, "0").replace(/[Il|]/g, "1");
const echterTag = (j: number, m: number, t: number) => { const s = `${j}-${String(m).padStart(2, "0")}-${String(t).padStart(2, "0")}`, d = new Date(`${s}T12:00:00Z`); return d.getUTCMonth() + 1 === m && d.getUTCDate() === t ? s : ""; };
/** Ist die ganze Zeile ein Datum? `relativ`: „Heute“, „Gestern“ hängen am Tag der Aufnahme. */
export function tagDerZeile(zeile: string, aufnahme: string): { am: string; relativ: boolean } | null {
  const z = zeile.toLocaleLowerCase("de").replace(/[•·|,;]+/g, " ").replace(/\s+/g, " ").trim(), wort = /^(heute|gestern|vorgestern)\b(.*)$/.exec(z);
  if (wort) { const rest = wort[2].trim(), d = rest ? tagDerZeile(rest, aufnahme) : null; if (d) return d; return rest && !/^\d{1,2}[:.]\d\d( uhr)?$/.test(rest) ? null : { am: tagPlus(aufnahme, { heute: 0, gestern: -1, vorgestern: -2 }[wort[1] as "heute"]!), relativ: true }; }
  const o = z.replace(new RegExp(`^${WTAG}\\.? `), "").replace(/^den /, ""), fertig = (t: number, m: number, j?: string) => {
    if (j) { const s = echterTag(j.length === 2 ? 2000 + Number(j) : Number(j), m, t); return s ? { am: s, relativ: false } : null; }
    const jahr = Number(aufnahme.slice(0, 4)), s = echterTag(jahr, m, t); return s && s <= tagPlus(aufnahme, 1) ? { am: s, relativ: false } : echterTag(jahr - 1, m, t) ? { am: echterTag(jahr - 1, m, t), relativ: false } : null; }; // ohne Jahr: der jüngste Tag, der nicht nach der Aufnahme liegt
  let m = /^([\doqil]{1,2})[.,] ?([\doqil]{1,2})[.,]?(?: ?(\d{4}|\d{2}))?(?: \d{1,2}:\d\d(?: uhr)?)?$/.exec(o); if (m) return fertig(Number(ziffern(m[1])), Number(ziffern(m[2])), m[3]);
  m = /^([\doqil]{1,2})\.? ?([a-zäöü]{3,9})\.?(?: (\d{4}))?(?: \d{1,2}:\d\d(?: uhr)?)?$/.exec(o); if (m) { const n = MON.findIndex((x) => m![2].replace(/^mae?r/, "mär").startsWith(x)); if (n >= 0) return fertig(Number(ziffern(m[1])), n + 1, m[3]); }
  m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(o); return m ? fertig(Number(m[3]), Number(m[2]), m[1]) : null;
}
type Betrag = { ab: number; cent: number | null; ziffern?: string; zeichen: "+" | "-" | ""; rechts: number; /** zwei Lesungen sagen Verschiedenes */ uneins?: boolean };
/** Betrag am Ende einer Zeile. `cent` ohne Vorzeichen; `zeichen` "" = keins zu sehen. */
export function betragAmEnde(worte: SchirmWort[]): Betrag | null {
  for (let n = Math.min(4, worte.length); n >= 1; n--) { const w = worte.slice(-n); if (w.some((x, i) => i && x.x - (w[i - 1].x + w[i - 1].b) > 1.1 * Math.max(x.h, w[i - 1].h))) continue;
    const roh = w.map((x) => x.t).join(" ").replace(/[−–—]/g, "-"), m = /^([+-]?) ?(\d{1,3}(?:[. ']\d{3})+|\d+)([,.])(\d{2}) ?(?:€|eur|euro|e|c)?\.?$/i.exec(ziffernImBetrag(roh)); if (!m) continue;
    if (m[3] === "." && !/€|eur/i.test(roh) && !m[1]) continue; // „12.30“ ohne Euro ist eine Uhrzeit oder ein Tag
    return { ab: worte.length - n, cent: Number(m[2].replace(/\D/g, "")) * 100 + Number(m[4]), zeichen: m[1] as "+" | "-" | "", rechts: w[n - 1].x + w[n - 1].b }; }
  // Sieht aus wie ein Betrag, ist aber nicht ganz zu lesen: „745 €“ (das Komma fehlt), „€“ für sich allein. `ziffern` ist nur ein Hinweis
  for (let n = Math.min(3, worte.length); n >= 1; n--) { const w = worte.slice(-n); if (w.some((x, i) => i && x.x - (w[i - 1].x + w[i - 1].b) > 1.1 * Math.max(x.h, w[i - 1].h))) continue; const m = /^([+-]?) ?([\d., ]*) ?(€|eur)?$/i.exec(ziffernImBetrag(w.map((x) => x.t).join(" ").replace(/[−–—]/g, "-"))); if (!m || (!m[3] && !(m[1] && m[2]))) continue;
    return { ab: worte.length - n, cent: null, ziffern: m[2].replace(/\D/g, ""), zeichen: m[1] as "+" | "-" | "", rechts: w[n - 1].x + w[n - 1].b }; }
  return null;
}
const ziffernImBetrag = (s: string) => s.replace(/(?<=[\d.,+-])[OoQ]|[OoQ](?=[.,]?\d)/g, "0").replace(/(?<=[\d.,+-])[Il|]|[Il|](?=[.,]?\d)/g, "1");
type Zeile = { worte: SchirmWort[]; y: number; h: number; text: string };
function zeilen(worte: SchirmWort[]): Zeile[] {
  const l: SchirmWort[][] = []; for (const w of [...worte].sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2)) { const m = w.y + w.h / 2, z = l.find((r) => r.some((x) => Math.abs(x.y + x.h / 2 - m) < 0.45 * Math.max(Math.min(x.h, w.h), 0.6 * Math.max(x.h, w.h)))); if (z) z.push(w); else l.push([w]); }
  return l.map((r) => { r.sort((a, b) => a.x - b.x); const h = [...r].sort((a, b) => a.h - b.h)[r.length >> 1].h; return { worte: r, y: r.reduce((a, x) => a + x.y + x.h / 2, 0) / r.length, h, text: r.map((x) => x.t).join(" ") }; }).sort((a, b) => a.y - b.y);
}
/** Kopf der App, kein Umsatz: nur, wenn die ganze Beschriftung daraus besteht. */
const KOPF = /^(?:(?:aktueller?|neuer|alter|verfügbarer?s?|gebuchter?) )?(?:konto|kontostand|saldo|verfügbar|verfügbarer betrag|guthaben|dispo|dispokredit|überziehungsrahmen|limit|gesamt|gesamtsaldo|summe|einnahmen|ausgaben|eingänge|ausgänge|vermögen|umsätze|tagessaldo)(?: heute| aktuell| gesamt| bis \S+)?:?$/i;
const OFFEN = /^(?:vorgemerkte?(?: umsätze)?|vormerkungen|offene?(?: umsätze)?|ausstehend|in bearbeitung|reserviert(?:e umsätze)?|noch nicht gebucht)\b/i;
/** Kurzes links der Namenskante, neben dem nichts Weiteres steht. */
const istSymbol = (w: SchirmWort, kante: number, alle: SchirmWort[]) => w.t.replace(/[^\p{L}\p{N}]/gu, "").length <= 3 && w.x + w.b < kante && !alle.some((v) => v !== w && Math.abs(v.y + v.h / 2 - w.y - w.h / 2) < 0.4 * w.h && v.x < kante && v.x + v.b > w.x);
/** Symbole und Anfangsbuchstaben im Kreis vor dem Namen: einzelne Zeichen mit Abstand. */
const ohneSymbol = (w: SchirmWort[]) => { let l = w; while (l.length > 1 && (!/[\p{L}\p{N}]/u.test(l[0].t) || (l[0].t.replace(/[^\p{L}\p{N}]/gu, "").length <= 2 && l[1].x - l[0].x - l[0].b > 1.1 * l[1].h))) l = l.slice(1); while (l.length && !/[\p{L}\p{N}]/u.test(l[l.length - 1].t)) l = l.slice(0, -1); return l; };

type Posten = { y: number; h: number; b: Betrag };
/** Zwei Lesungen desselben Betrags. Einig = sicher; fehlt einer nur das Komma („745 €“ und „7,45“), auch. */
function einigen(g: Betrag, r: Betrag): Betrag {
  const zeichen = g.zeichen === "-" || r.zeichen === "-" ? "-" : g.zeichen || r.zeichen, streit = !!g.zeichen && !!r.zeichen && g.zeichen !== r.zeichen, zf = (x: Betrag) => x.cent === null ? x.ziffern || "" : String(x.cent).padStart(3, "0");
  if (g.cent === null && r.cent === null) return { ...g, zeichen, ziffern: r.ziffern || g.ziffern }; if (g.cent === null || r.cent === null) return { ...g, cent: (g.cent ?? r.cent)!, zeichen, uneins: streit || (!!zf(g) && !!zf(r) && zf(g) !== zf(r)) };
  return { ...g, cent: zf(g).length > zf(r).length && zf(g).endsWith(zf(r)) ? g.cent : r.cent, zeichen, uneins: streit || r.cent !== g.cent }; // verlorene Ziffer vorn: die längere Lesung
}
/** Ein Bild: Umsätze von oben nach unten. `am` ist leer, wenn über dem ersten keine Überschrift steht. */
export function schirmLesen(b: SchirmBild): SchirmUmsatz[] {
  const lage = (w: SchirmWort[]) => ({ y: w.reduce((a, x) => a + x.y + x.h / 2, 0) / w.length, h: Math.max(...w.map((x) => x.h)) }), rechts = (g: Betrag | null): g is Betrag => !!g && g.rechts > b.breite * 0.6, erste = zeilen(b.worte);
  // Links stehen oft Zeichen oder Anfangsbuchstaben im Kreis; die Namen beginnen alle an derselben Kante
  const raster = b.breite / 60, n = new Map<number, number>(); for (const z of erste) { const w = z.worte.find((x) => x.x < b.breite * 0.5 && /\p{L}{3}/u.test(x.t)); if (w) n.set(Math.round(w.x / raster), (n.get(Math.round(w.x / raster)) || 0) + 1); }
  const best = [...n].sort((p, q) => q[1] - p[1])[0], kante = best && best[1] >= 3 ? (best[0] - 1) * raster : 0;
  // Beträge für sich, aus beiden Lesungen: sie stehen oft auf halber Höhe zwischen Name und Zusatz
  const posten: Posten[] = [], texte: Array<{ y: number; h: number; t: string; x: number }> = [];
  for (const z of erste) { const g = betragAmEnde(z.worte), da = rechts(g); if (da) posten.push({ ...lage(z.worte.slice(g.ab)), b: g }); const w = ohneSymbol((da ? z.worte.slice(0, g.ab) : z.worte).filter((x) => !kante || !istSymbol(x, kante, b.worte))); if (w.length) texte.push({ ...lage(w), t: w.map((x) => x.t).join(" "), x: w[0].x }); }
  for (const z of zeilen(b.rechts || [])) { const g = betragAmEnde(z.worte); if (!rechts(g)) continue; const l = lage(z.worte.slice(g.ab)), da = posten.find((p) => Math.abs(p.y - l.y) < 0.8 * Math.max(p.h, l.h)); if (da) da.b = einigen(da.b, g); else posten.push({ ...l, b: g }); }
  // Überschriften und der Kopf der App; was auf ihrer Höhe steht, ist eine Tagessumme oder der Kontostand, kein Umsatz
  const tage: Array<{ am: string; relativ: boolean; y: number }> = [], marken: Array<{ y: number; offen: boolean }> = [], namen: typeof texte = [];
  for (const t of texte) { const d = tagDerZeile(t.t, b.tag), kopf = !!d || OFFEN.test(t.t) || /^gebucht(?:e umsätze)?$/i.test(t.t) || KOPF.test(t.t); if (!kopf) { namen.push(t); continue; } if (d) tage.push({ ...d, y: t.y }); else if (!KOPF.test(t.t)) marken.push({ y: t.y, offen: OFFEN.test(t.t) }); }
  const koepfe = texte.filter((t) => !namen.includes(t)), dicht = (p: Posten) => koepfe.some((t) => Math.abs(t.y - p.y) < 0.6 * Math.max(t.h, p.h) && !(tage.some((d) => d.y === t.y) && namen.some((q) => Math.abs(q.y - p.y) < 2 * p.h && q.y < t.y)));
  const gross = [...posten].sort((p, q) => p.h - q.h)[posten.length >> 1]?.h || 0; let l = posten.filter((p) => !dicht(p) && !(p.h > 1.5 * gross && !namen.some((t) => Math.abs(t.y - p.y) < 0.6 * p.h))); // groß gedruckt und ohne Namen: der Kontostand
  if (!l.length) return []; l.sort((p, q) => p.y - q.y);
  const zu = new Map<Posten, typeof texte>(), trennt = (p: number, q: number) => tage.some((d) => (d.y - p) * (d.y - q) < 0), waisen: typeof texte = [], ab = Math.min(l[0].y, ...tage.map((d) => d.y));
  for (const t of namen) { if (!/[\p{L}]{2}/u.test(t.t)) continue; const nah = l.filter((p) => !trennt(p.y, t.y) || Math.abs(p.y - t.y) < 0.6 * p.h).sort((p, q) => Math.abs(p.y - t.y) - Math.abs(q.y - t.y))[0]; if (nah && Math.abs(nah.y - t.y) <= 2.3 * Math.max(nah.h, t.h)) zu.set(nah, [...(zu.get(nah) || []), t]); else if (t.y > ab && t.x < b.breite * 0.5) waisen.push(t); }
  // Ein Name ohne jeden Betrag daneben: die Zeile gab es, nur der Betrag war nicht zu sehen. Nie still weg
  let offenes: Posten | null = null, vor = 0; for (const t of waisen) { if (offenes && t.y - vor < 2.4 * t.h && !trennt(vor, t.y)) zu.get(offenes)!.push(t); else { offenes = { y: t.y, h: t.h, b: { ab: 0, cent: null, zeichen: "", rechts: b.breite } }; l.push(offenes); zu.set(offenes, [t]); } vor = t.y; } l = l.sort((p, q) => p.y - q.y);
  // Steht das Datum als Überschrift darüber oder klein unter jedem Umsatz? Beides gibt es; es gilt für das ganze Bild
  const darunter = tage.length > 0 && tage[0].y > l[0].y && tage.filter((d) => { const v = l.filter((p) => p.y < d.y).pop(), k = l.find((p) => p.y > d.y); return v && (!k || d.y - v.y < k.y - d.y); }).length >= Math.max(1, tage.length * 0.7);
  const plus = l.filter((p) => p.b.zeichen === "+").length, minus = l.filter((p) => p.b.zeichen === "-").length, ohne = l.length - plus - minus;
  return l.map((p, k) => { const worte = (zu.get(p) || []).sort((x, y) => x.y - y.y).map((x) => x.t), bis = l[k + 1]?.y ?? Infinity, d = darunter ? tage.find((x) => x.y > p.y - p.h && x.y < bis) : tage.filter((x) => x.y < p.y).pop();
    const mk = marken.filter((m) => m.y < p.y).pop(), offen = !!mk?.offen && (marken.some((m) => !m.offen && m.y > p.y) || darunter || !tage.some((x) => x.y < p.y && x.y > mk.y)); // die erste Tagesüberschrift danach beendet „Vorgemerkt“, außer es folgt ausdrücklich „Gebucht“
    const zahl = p.b.cent ?? (p.b.ziffern && p.b.ziffern.length >= 3 ? Number(p.b.ziffern) : null), gruende: SchirmUmsatz["gruende"] = [], cent = zahl === null ? null : p.b.zeichen === "-" || (!p.b.zeichen && !minus) ? -zahl : zahl;
    if (!p.b.zeichen && !(plus && !minus && ohne >= 2)) gruende.push("vorzeichen"); // das Minus ist dünn und geht beim Lesen leicht verloren
    if (!d || (d.relativ && !b.genau)) gruende.push("tag"); if (p.b.cent === null || p.b.uneins) gruende.push("betrag"); if (!worte.length) gruende.push("name"); if (offen) gruende.push("offen");
    return { am: d?.am || "", cent, titel: (worte[0] || "").slice(0, 200), zusatz: worte.slice(1).join(" · ").slice(0, 200), unsicher: gruende.length > 0, gruende, ...(offen ? { offen: true, aus: true } : {}) }; });
}
/** Ein Buchstabe daneben ist bei Texterkennung normal. */
export const gleicherName = (a: string, b: string) => { const k = (t: string) => t.toLocaleLowerCase("de").replace(/[^\p{L}\p{N}]/gu, ""), p = k(a), q = k(b); return p === q || (!p || !q) || p.startsWith(q) || q.startsWith(p) || aehnlich(a, b) || (p.length === q.length && p.length > 3 && [...p].filter((c, i) => c !== q[i]).length <= Math.ceil(p.length / 6)); };
const gleicherBetrag = (a: SchirmUmsatz, b: SchirmUmsatz) => a.cent === b.cent ? a.cent !== null || (!!a.titel && !!b.titel) : a.cent === null || b.cent === null ? !!a.titel && !!b.titel : a.cent === -b.cent && [...a.gruende, ...b.gruende].includes("vorzeichen");
const selber = (a: SchirmUmsatz, b: SchirmUmsatz) => gleicherBetrag(a, b) && (!a.am || !b.am || a.am === b.am) && gleicherName(a.titel, b.titel);
/** Derselbe Umsatz, auf einem der Bilder eine Ziffer falsch gelesen („7,45“, „1,45“): gilt nur mitten in einer langen gemeinsamen Stelle, und der Betrag ist dann zum Prüfen. */
const verlesen = (a: SchirmUmsatz, b: SchirmUmsatz) => { if (a.cent === null || b.cent === null || !a.titel || !b.titel || (!!a.am && !!b.am && a.am !== b.am) || !gleicherName(a.titel, b.titel)) return false; const p = String(Math.abs(a.cent)), q = String(Math.abs(b.cent)); return p.length === q.length && p.length >= 3 && [...p].filter((c, i) => c !== q[i]).length === 1; };
/** So viele Umsätze am Ende von `a` stehen noch einmal am Anfang von `b` (beim Rollen überlappen Bildschirmfotos). Am Rand darf einer angeschnitten sein. */
function ueberlappung(a: SchirmUmsatz[], b: SchirmUmsatz[]): { n: number; vonA: number; vonB: number } {
  let best = { n: 0, vonA: a.length, vonB: 0 }; for (let fa = 0; fa <= Math.min(1, a.length - 1); fa++) for (let fb = 0; fb <= Math.min(1, b.length - 1); fb++) for (let n = Math.min(a.length - fa, b.length - fb); n > best.n; n--) { let ok = true, anders = 0; for (let i = 0; i < n && ok; i++) { const x = a[a.length - fa - n + i], y = b[fb + i]; ok = selber(x, y) || (!(globalThis as { __schirmVerlesenAlt?: boolean }).__schirmVerlesenAlt /* nur Gegenprobe */ && ++anders <= n / 4 && verlesen(x, y)); } if (ok) best = { n, vonA: a.length - fa, vonB: fb + n }; }
  return best;
}
const besser = (a: SchirmUmsatz, b: SchirmUmsatz): SchirmUmsatz => { const [x, y] = a.gruende.length <= b.gruende.length ? [a, b] : [b, a], uneins = x.cent !== null && y.cent !== null && Math.abs(x.cent) !== Math.abs(y.cent) && !x.gruende.includes("betrag"); /* zwei Lesungen, zwei Beträge: nie still eine davon */ return { ...x, ...(uneins ? { unsicher: true, gruende: [...x.gruende, "betrag" as const] } : {}), am: x.am || y.am, titel: x.titel.length >= y.titel.length ? x.titel : y.titel, zusatz: x.zusatz || y.zusatz }; };
/** Mehrere Bilder zu einer Liste: in der richtigen Reihenfolge aneinander, Doppeltes einmal. Zwei gleiche Einkäufe auf EINEM Bild bleiben zwei. */
export function schirmeVerbinden(bilder: SchirmUmsatz[][]): SchirmUmsatz[] {
  const l = bilder.filter((x) => x.length).map((x) => [...x]);
  for (;;) { let best: { i: number; j: number; u: ReturnType<typeof ueberlappung> } | null = null; for (let i = 0; i < l.length; i++) for (let j = 0; j < l.length; j++) if (i !== j) { const u = ueberlappung(l[i], l[j]); const weg = l[i].length - u.vonA + u.vonB - u.n; if (u.n && (!best || u.n > best.u.n || (u.n === best.u.n && !(globalThis as { __schirmErsteNaht?: boolean }).__schirmErsteNaht /* nur Gegenprobe */ && weg < l[best.i].length - best.u.vonA + best.u.vonB - best.u.n))) best = { i, j, u }; } // gleich lang: die Naht, an der nichts wegfällt
    if (!best || (globalThis as { __schirmOhneNaht?: boolean }).__schirmOhneNaht /* nur Gegenprobe */) break; const { i, j, u } = best, a = l[i], b = l[j], ab = u.vonA - u.n, mitte = Array.from({ length: u.n }, (_, k) => { const m = besser(a[ab + k], b[u.vonB - u.n + k]); return u.n === 1 && !m.gruende.includes("doppelt") ? { ...m, unsicher: true, gruende: [...m.gruende, "doppelt" as const] } : m; }); // nur einer gemeinsam: das könnten auch zwei gleiche Einkäufe sein
    const neu = [...a.slice(0, ab), ...mitte, ...b.slice(u.vonB)], r = l.filter((_, k) => k !== i && k !== j); l.length = 0; l.push(...r, neu); }
  for (const r of l) { let am = ""; for (const x of r) if (x.am) am = x.am; else if (am) { x.am = am; x.gruende = x.gruende.filter((g) => g !== "tag"); x.unsicher = x.gruende.length > 0; } } // die Überschrift stand auf dem Bild davor
  const aus: SchirmUmsatz[] = []; for (const r of l) { const vorher = [...aus]; for (const x of r) { const k = vorher.findIndex((y) => y.am && selber(x, y)); if (k >= 0) { vorher.splice(k, 1); aus.push({ ...x, unsicher: true, aus: true, gruende: [...x.gruende, "doppelt"] }); } else aus.push(x); } } // ohne gemeinsame Stelle: nie still weg, aber nicht angehakt
  return aus.map((x, i) => ({ x, i })).sort((p, q) => (q.x.am || "9").localeCompare(p.x.am || "9") || p.i - q.i).map((p) => p.x);
}
/** Tag der Aufnahme: viele Geräte schreiben ihn in den Dateinamen („Screenshot_20261230-181502“). */
export function aufnahmeTag(name: string, geaendert: number, heute: string): { tag: string; genau: boolean } {
  const m = /(20\d{2})[-_. ]?([01]\d)[-_. ]?([0-3]\d)/.exec(name), s = m ? echterTag(Number(m[1]), Number(m[2]), Number(m[3])) : ""; if (s && s <= heute) return { tag: s, genau: true };
  const d = geaendert > 0 ? new Date(geaendert) : null, t = d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : ""; return { tag: t && t <= heute ? t : heute, genau: false };
}
