// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/naht.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Ein langer Bon auf mehreren Fotos (0.9.80, Klaus 29.12.2026: „da, wo es eine Doppelung gibt, erkennt sie, aha, da ist der Text doppelt und da geht der Bon weiter“). Rein: zwei Listen von Zeilen, gesucht ist die
 *  Stelle, an der das Ende der einen und der Anfang der anderen dieselben Zeilen zeigen. Die Texterkennung liest dieselbe Zeile auf zwei Fotos selten ganz gleich, und eine Kante schneidet Zeilen an – darum ähnlich statt
 *  gleich, und einzelne Zeilen dürfen fehlen. Zwei gleiche Einkäufe hintereinander sehen aus wie eine Doppelung: gehen Artikel und Summe nur an einer Stelle auf, gilt die. */
const kern = (z: string) => z.toLocaleLowerCase("de").replace(/[^\p{L}\p{N}]+/gu, "");
function nah(p: string, q: string): number {
  if (!p || !q) return 0; if (p === q) return 1; if (Math.min(p.length, q.length) / Math.max(p.length, q.length) < 0.6) return 0; let v = Array.from({ length: q.length + 1 }, (_, i) => i);
  for (let i = 1; i <= p.length; i++) { const n = [i]; for (let j = 1; j <= q.length; j++) n[j] = Math.min(v[j] + 1, n[j - 1] + 1, v[j - 1] + (p[i - 1] === q[j - 1] ? 0 : 1)); v = n; }
  return 1 - v[q.length] / Math.max(p.length, q.length);
}
export type Naht = { /** von a bleibt alles bis hierher (einschließlich) */ a: number; /** von b alles danach */ b: number; paare: Array<[number, number]>; wert: number };
/** Mögliche Nahtstellen, die beste zuerst. Mindestens zwei gleiche Zeilen, davon eine mit einem richtigen Wort. */
export function naehte(a: string[], b: string[], hoechstens = 6): Naht[] {
  const p = a.map(kern), q = b.map(kern), W = p.map(() => new Float64Array(q.length)), von: Array<Array<[number, number] | null>> = p.map(() => Array(q.length).fill(null)), LUECKE = 0.5, ANFANG = 0.35, ENDE = 0.35;
  const gewicht = (i: number) => (p[i].length >= 8 ? 1 : p[i].length >= 4 ? 0.6 : 0.2);
  for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) { const n = nah(p[i], q[j]), m = n >= 0.72 ? n * gewicht(i) : -0.8; let best = -ANFANG * j, w: [number, number] | null = null;
    for (const [di, dj] of [[1, 1], [2, 1], [1, 2], [3, 1], [1, 3]] as const) if (i >= di && j >= dj) { const s = W[i - di][j - dj] - LUECKE * (di + dj - 2); if (s > best) { best = s; w = [i - di, j - dj]; } }
    W[i][j] = best + m; von[i][j] = w; }
  const alle: Naht[] = [];
  for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) { if (nah(p[i], q[j]) < 0.72) continue; const wert = W[i][j] - ENDE * (p.length - 1 - i), paare: Array<[number, number]> = []; for (let x: [number, number] | null = [i, j]; x; x = von[x[0]][x[1]]) if (nah(p[x[0]], q[x[1]]) >= 0.72) paare.unshift(x);
    if (paare.length < 2 || !paare.some(([x]) => /\p{L}{4}/u.test(a[x])) || wert < 0.6) continue; const mitte = paare[paare.length >> 1]; alle.push({ a: mitte[0], b: mitte[1], paare, wert }); }
  const gesehen = new Set<string>(); return alle.sort((x, y) => y.wert - x.wert).filter((x) => { const k = String(x.a - x.b); if (gesehen.has(k)) return false; gesehen.add(k); return true; }).slice(0, hoechstens);
}
export type Fuegung = { /** Steht b oben und a darunter? */ gedreht: boolean; naht: Naht | null; art: "doppelt" | "summe" };
/** Zwei Stücke zu einem. `rund`: geht dieser Text als Bon auf? Ohne gemeinsame Zeilen nur, wenn die Rechnung es beweist (Scanner schneidet lange Bons ohne Überlappung). */
export function fuegen(a: string[], b: string[], rund: (text: string) => boolean): Fuegung | null {
  const wege = [false, true].flatMap((gedreht) => { const [o, u] = gedreht ? [b, a] : [a, b]; return naehte(o, u).map((naht) => ({ gedreht, naht, o, u })); }).sort((x, y) => y.naht.wert - x.naht.wert);
  const auf = wege.find((w) => rund([...w.o.slice(0, w.naht.a + 1), ...w.u.slice(w.naht.b + 1)].join("\n"))); if (auf) return { gedreht: auf.gedreht, naht: auf.naht, art: "doppelt" };
  // Geht ein Stück für sich schon auf, ist es ein ganzer Bon: was dahinter steht, zählt beim Rechnen nicht mit und bewiese nichts. Sonst schlägt die Rechnung die Ähnlichkeit (zweimal dieselbe Milch an der Schnittkante).
  if (!rund(a.join("\n")) && !rund(b.join("\n"))) for (const gedreht of [false, true]) if (rund((gedreht ? [...b, ...a] : [...a, ...b]).join("\n"))) return { gedreht, naht: null, art: "summe" };
  return wege[0] ? { gedreht: wege[0].gedreht, naht: wege[0].naht, art: "doppelt" } : null;
}
