// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/lage.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Bon prüfen (0.9.80, Klaus 29.12.2026: „Text, der über den Kassenbon gesetzt wurde … stimmt, stimmt, stimmt“): welcher Artikel steht auf welcher Zeile des Fotos, und wo hat sich die Texterkennung
 *  wahrscheinlich verlesen? Rein, ohne Bild. Geändert wird hier nichts: Verdächtiges wird gelb, einen Vorschlag gibt es nur, wenn der Bon damit genau aufgeht. */
import { artikelRest, artikelSchluessel, type Artikel } from "./artikel.ts";
import { zeilenAus, type Wort } from "./blatt.ts";

/** `s` = Sicherheit der Texterkennung, 0 bis 1 */
export type SicherWort = Wort & { s?: number };
export type BonZeile = { x: number; y: number; b: number; h: number; t: string; cent: number | null; /** rechter Rand des Betrags */ rechts: number; sicher: number; sicherBetrag: number };
export type Platz = { nr: number; zeile: number | null; gelb: boolean; vorschlag: number | null };
export type Lage = { zeilen: BonZeile[]; posten: Platz[]; summe: number | null; /** Zeilen mit Betrag über der Summe, zu denen kein Artikel gehört */ frei: number[]; rest: number };

const BETRAG = /^([-–−]?)(\d{1,4})[.,](\d{2})([-–−]?)$/, SUMME = /^\s*(?:summe|gesamt|total|zu zahlen|zu bezahlen|endsumme)/i, KOPF = /zwischensumme/i;
const betragVon = (t: string) => { const m = BETRAG.exec(t.replace(/(?:€|EUR)$/i, "")); return m ? (m[1] || m[4] ? -1 : 1) * (+m[2] * 100 + +m[3]) : null; };
export function bonZeilen(worte: SicherWort[]): BonZeile[] {
  return zeilenAus(worte).map((z) => { const w = z.w as SicherWort[], x = Math.min(...w.map((q) => q.x)), y = Math.min(...w.map((q) => q.y)), bis = Math.max(...w.map((q) => q.x + q.b)), unten = Math.max(...w.map((q) => q.y + q.h)), i = w.findLastIndex((q) => betragVon(q.t) !== null), g = i < 0 ? null : w[i], minus = i > 0 && /^[-–−]$/.test(w[i - 1].t);
    const namen = w.filter((q, k) => k !== i && /\p{L}{3}/u.test(q.t)); return { x, y, b: bis - x, h: unten - y, t: w.map((q) => q.t).join(" "), cent: g ? betragVon(g.t)! * (minus ? -1 : 1) : null, rechts: g ? g.x + g.b : bis, sicher: Math.min(1, ...namen.map((q) => q.s ?? 1)), sicherBetrag: g?.s ?? 1 }; });
}
/** Wie ähnlich sind zwei Namen (0 bis 1)? Buchstaben, die gleich bleiben, nach Levenshtein. */
export function aehnlich(a: string, b: string): number {
  const p = artikelSchluessel(a), q = artikelSchluessel(b); if (!p || !q) return 0; let v = Array.from({ length: q.length + 1 }, (_, i) => i);
  for (let i = 1; i <= p.length; i++) { const n = [i]; for (let j = 1; j <= q.length; j++) n[j] = Math.min(v[j] + 1, n[j - 1] + 1, v[j - 1] + (p[i - 1] === q[j - 1] ? 0 : 1)); v = n; }
  return 1 - v[q.length] / Math.max(p.length, q.length);
}
/** Name so weit wie möglich am Anfang der Zeile: der Rest sind Menge, Preis, Steuer. */
const nameNah = (n: string, z: string) => { const k = artikelSchluessel(n), t = artikelSchluessel(z); return !k ? 0 : t.includes(k) ? 1 : aehnlich(k, t.slice(0, k.length + 2)); };
/** Unterscheiden sich zwei Beträge in genau einer Ziffer? So verliest sich die Texterkennung (2,79 → 2,19). */
export const eineZiffer = (a: number, b: number) => { const p = String(Math.abs(a)), q = String(Math.abs(b)); return Math.sign(a) === Math.sign(b) && p.length === q.length && [...p].filter((c, i) => c !== q[i]).length === 1; };

/** `frueher`: was dieselbe Ware sonst gekostet hat (je Stück, in Cent). */
export function bonLage(zeilen: BonZeile[], artikel: Artikel[], cent: number, frueher: (name: string) => number[] = () => []): Lage {
  const rest = artikelRest(artikel, cent), ganz = Math.abs(cent), summen = zeilen.map((z, i) => ({ z, i })).filter(({ z }) => SUMME.test(z.t) && !KOPF.test(z.t)), summe = (summen.find(({ z }) => z.cent !== null && Math.abs(z.cent) === ganz) || summen[0])?.i ?? null;
  const belegt = new Set<number>(summe === null ? [] : [summe]), platz: Array<number | null> = artikel.map(() => null);
  const alle = artikel.flatMap((a, nr) => zeilen.map((z, i) => { const gleich = z.cent !== null && Math.abs(z.cent) === Math.abs(a.c), nah = nameNah(a.n, z.t); return { nr, i, wert: belegt.has(i) || (summe !== null && i > summe && !a.x) || (!gleich && nah < 0.7) ? 0 : (gleich ? 1 : 0) + nah * 2 - Math.abs(nr / artikel.length - i / zeilen.length) * 0.3 }; })).filter((x) => x.wert > 0.4).sort((a, b) => b.wert - a.wert);
  for (const x of alle) if (platz[x.nr] === null && !belegt.has(x.i)) { platz[x.nr] = x.i; belegt.add(x.i); }
  const kann = artikel.map((a) => rest !== 0 && eineZiffer(a.c, a.c + rest)), sonst = artikel.map((a, i) => kann[i] && frueher(a.n).some((p) => Math.abs(p * a.a - (a.c + rest)) <= 1)), genau = sonst.filter(Boolean).length === 1 ? sonst : kann, einer = genau.filter(Boolean).length === 1;
  const posten = artikel.map((_, nr) => { const z = platz[nr] === null ? null : zeilen[platz[nr]!], zahl = rest !== 0 && (genau[nr] || (!!z && z.sicherBetrag < 0.6)); return { nr, zeile: platz[nr], gelb: zahl || (!!z && z.sicher < 0.5), vorschlag: genau[nr] ? artikel[nr].c + rest : null }; });
  // Ein einziger Verdacht: dann sind die übrigen Beträge es nicht
  if (einer) for (const p of posten) if (!genau[p.nr]) { const z = p.zeile === null ? null : zeilen[p.zeile]; p.gelb = !!z && z.sicher < 0.5; }
  const erste = Math.min(...posten.flatMap((p) => p.zeile ?? []), Infinity), frei = rest === 0 ? [] : zeilen.flatMap((z, i) => z.cent !== null && !belegt.has(i) && i >= Math.min(erste, summe ?? Infinity) && (summe === null || i < summe) && /\p{L}{2}/u.test(z.t) && !/^\s*\d+\s*(?:stk|st)?\s*[x×*]/i.test(z.t) && !KOPF.test(z.t) ? [i] : []);
  return { zeilen, posten, summe, frei, rest };
}
/** Darf die Akte sich „so gelesen → so heißt es“ von selbst merken? Nur wenn es dasselbe Wort sein kann, sonst hieße nach einem Vertippen jeder Joghurt Butter. */
export const verlesen = (alt: string, neu: string) => artikelSchluessel(alt) !== artikelSchluessel(neu) && aehnlich(alt, neu) >= 0.6;
