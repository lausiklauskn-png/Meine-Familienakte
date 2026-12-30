// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/blatt.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Haushaltsbuch: liegen mehrere Bons auf einem Blatt oder in einem Stapel? Gerechnet nur mit der Lage der Wörter, rein, ohne Bild.
 *  Regel: getrennt wird nur, wo beide Teile für sich ein Bon mit eigener Endsumme sind – im Zweifel bleibt es einer und die App fragt. */
import { artikelLesen, artikelRest } from "./artikel.ts";
import { bonAuswerten, summenZahl } from "./bon.ts";
/** Lage in beliebiger Einheit, y nach unten */ export type Wort = { t: string; x: number; y: number; b: number; h: number };
export type Blatt = { breite: number; worte: Wort[] };
export type Teil = { text: string; /** Seite, auf der er beginnt, ab 1 */ seite: number };
type Zeile = { y: number; h: number; w: Wort[] };
const mitte = (l: number[]) => { const s = [...l].sort((a, b) => a - b); return s[s.length >> 1] || 1; };
/** Schief aufgelegt: erst die Neigung benachbarter Wörter (der Mittelwert vieler), dann fein die, bei der alles am schärfsten auf Zeilen liegt. Fein gesucht wird nur
 *  bis zu einer Drittelzeile über die ganze Breite – weiter lägen die Preise auf der Zeile daneben genauso scharf, und jeder Betrag gehörte zum falschen Artikel. */
function gerade(worte: Wort[], dazu = 0): Wort[] {
  if (worte.length < 12) return worte; const m = (w: Wort) => w.y + w.h / 2, h = mitte(worte.map((w) => w.h)), breit = Math.max(...worte.map((w) => w.x + w.b)) - Math.min(...worte.map((w) => w.x)), neig: Array<{ n: number; x: number; y: number }> = [];
  for (const w of worte) { let q: Wort | null = null; for (const v of worte) { const g = v.x - w.x - w.b; if (g >= 0 && g < h * 2 && Math.abs(m(v) - m(w)) < h * 0.5 && (!q || v.x < q.x)) q = v; } if (q) { const x = q.x + q.b / 2 - w.x - w.b / 2, y = m(q) - m(w); neig.push({ n: y / x, x, y }); } }
  const halb = mitte(neig.map((p) => p.n + 10)) - 10, weit = mitte(neig.map((p) => Math.abs(p.n - halb))), nah = neig.filter((p) => Math.abs(p.n - halb) <= weit * 3), grob = neig.length >= 8 ? nah.reduce((a, p) => a + p.y, 0) / nah.reduce((a, p) => a + p.x, 0) + dazu * h / breit : 0, schritt = h * 0.4 / breit / 8, fach = h / 5; let best = grob, wert = -1;
  for (let i = 0; i <= 16; i++) { const n = grob + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * schritt, je = new Map<number, number>(); // von der Mitte nach außen: bei Gleichstand gewinnt die Mitte
    for (const w of worte) { const k = Math.round((m(w) - w.x * n) / fach); je.set(k, (je.get(k) || 0) + 1); }
    let q = 0; for (const [k, a] of je) { const z = a + (je.get(k + 1) || 0); q += z * z; } if (q > wert * 1.02) { wert = q; best = n; } }
  return best ? worte.map((w) => ({ ...w, y: w.y - w.x * best })) : worte;
}
/** Wörter zu Zeilen: von links nach rechts an die Zeile, die im Mittel auf gleicher Höhe steht (ein einzelnes Wort sitzt oft etwas zu hoch oder zu tief). */
export function zeilenAus(roh: Wort[], dazu = 0): Zeile[] {
  const z: Zeile[] = [], worte = gerade(roh, dazu);
  for (const w of [...worte].sort((a, b) => a.x - b.x)) { const m = w.y + w.h / 2; let best: Zeile | null = null, weg = Infinity;
    for (const q of z) { const l = q.w[q.w.length - 1], d = Math.abs(q.w.reduce((s, v) => s + v.y + v.h / 2, 0) / q.w.length - m); if (d < Math.min(l.h, w.h) * 0.6 && d < weg && w.x >= l.x + l.b * 0.5) { best = q; weg = d; } }
    if (best) best.w.push(w); else z.push({ y: 0, h: 0, w: [w] }); }
  for (const q of z) { q.h = mitte(q.w.map((w) => w.h)); q.y = q.w.reduce((s, w) => s + w.y + w.h / 2, 0) / q.w.length; }
  return z.sort((a, b) => a.y - b.y);
}
/** Wenige Wörter je Zeile, ungenaue Lage: dann kann alles um eine Zeile verrutschen. Geht der Bon so nicht auf, wird die Neigung eine halbe Zeile weiter versucht –
 *  genommen wird sie nur, wenn die Endsumme dann von einer zweiten Stelle bestätigt ist UND die Artikel sie ergeben. */
function geradeText(z: Zeile[]): string {
  const t = alsText(z), b = bon(t); if (!b.istBon || b.summeSicher) return t;
  const worte = z.flatMap((q) => q.w); for (const d of [0.6, -0.6, 1.2, -1.2]) { const u = alsText(zeilenAus(worte, d)), v = bon(u); if (v.istBon && v.summeSicher && v.cent !== null && artikelRest(artikelLesen(u, v.cent), v.cent) === 0) return u; }
  return t;
}
const alsText = (z: Zeile[]) => z.map((q) => q.w.map((w) => w.t).join(" ").replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
/** Beginnt rechts der Lücke jede zweite Zeile mit einem Betrag, trennt sie Name und Preis eines Bons, nicht zwei Bons. */
const vorPreisen = (worte: Wort[], x: number) => { const erste = zeilenAus(worte).map((z) => z.w.find((w) => w.x + w.b / 2 >= x)).filter((w): w is Wort => !!w && w.x - x < w.h * 14); return erste.filter((w) => /^-?\d{1,5}[.,]\d{2}/.test(w.t)).length * 3 > erste.length; };
/** Spalten: eine senkrechte Lücke, in die kein Wort ragt, und links wie rechts eine eigene Endsumme. */
function spalten(worte: Wort[], breite: number): Wort[][] {
  const s = [...worte].sort((a, b) => a.x - b.x), luecken: Array<{ x: number; g: number }> = []; let ende = -Infinity;
  for (const w of s) { if (ende > -Infinity && w.x - ende >= breite * 0.015) luecken.push({ x: (w.x + ende) / 2, g: w.x - ende }); ende = Math.max(ende, w.x + w.b); }
  for (const l of luecken.sort((a, b) => b.g - a.g)) { const li = worte.filter((w) => w.x + w.b / 2 < l.x), re = worte.filter((w) => w.x + w.b / 2 >= l.x);
    if (!vorPreisen(worte, l.x) && summenZahl(alsText(zeilenAus(li))) && summenZahl(alsText(zeilenAus(re)))) return [...spalten(li, breite), ...spalten(re, breite)]; }
  return [worte];
}
const HEUTE = "2100-01-01"; // hier zählt nur, OB es ein Bon ist
const bon = (t: string) => bonAuswerten(t, HEUTE);
/** Der Kartenbeleg unter (oder nach) dem Bon nennt denselben Betrag noch einmal: kein zweiter Einkauf. */
const KARTENBELEG = /kundenbeleg|h(?:ä|ae)ndlerbeleg|genehmigung|terminal-?\s?id|trace-?\s?n|autorisierung|\bvu-?\s?nr/i;
const kartenbeleg = (oben: string, unten: string) => { const a = bon(oben).cent, b = bon(unten).cent; return KARTENBELEG.test(unten) && (b === null || a === b || kartenBetrag(unten, a)); };
const kartenBetrag = (t: string, c: number | null) => c !== null && t.replace(/\s/g, "").includes((c / 100).toFixed(2).replace(".", ","));
/** Untereinander: an der größten Lücke zwischen zwei Endsummen, wenn oben und unten je ein ganzer Bon steht. */
function untereinander(z: Zeile[]): string[] {
  const ganz = alsText(z); if (z.length < 6 || summenZahl(ganz) < 2) return [geradeText(z)];
  const takt = mitte(z.slice(1).map((q, i) => q.y - z[i].y).filter((d) => d > 0)), schnitte = z.slice(1).map((q, i) => ({ i: i + 1, g: q.y - z[i].y })).filter((x) => x.g >= takt * 2.2).sort((a, b) => b.g - a.g);
  for (const { i } of schnitte) { const oben = z.slice(0, i), unten = z.slice(i), a = alsText(oben), b = alsText(unten);
    if (bon(a).istBon && bon(b).istBon && !kartenbeleg(a, b)) return [...untereinander(oben), ...untereinander(unten)]; }
  return [geradeText(z)];
}
const preise = (t: string) => t.split("\n").filter((z) => /\p{L}{2,}.*\d[.,]\d{2}\s*\S{0,2}$/u.test(z)).length;
/** Alle Seiten → je Bon ein Text. Ein langer Bon über zwei Seiten bleibt einer, der Kartenbeleg gehört zu seinem Bon. */
export function blaetterTeilen(blaetter: Blatt[]): Teil[] {
  const roh: Teil[] = blaetter.flatMap((b, i) => spalten(b.worte, b.breite).flatMap((w) => untereinander(zeilenAus(w))).filter((t) => t.trim()).map((text) => ({ text, seite: i + 1 }))), aus: Teil[] = [];
  for (const t of roh) { const v = aus[aus.length - 1];
    if (v && ((!summenZahl(v.text) && preise(v.text) >= 2) || (summenZahl(v.text) > 0 && kartenbeleg(v.text, t.text)))) v.text += `\n${t.text}`; else aus.push({ ...t }); }
  return aus;
}
