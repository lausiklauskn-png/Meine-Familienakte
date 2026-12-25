/**
 * Rangfolge der Bedeutungssuche (S12, 07.12.2026) – dieselbe wie in der Privaten Akte (`src/tresor.ts` › `bedeutung.suchen`):
 *
 *   1. Wörter und Bedeutung in EINER Rangliste nach Sage-Protokol Modul 04 `queryLocal(…, { hybrid: true })`
 *      (public/sbkim/04_match.js, byte-gleich gepinnt): je Abschnitt Cosinus und BM25 (k1 1,5 · b 0,75, Wörter = Buchstaben-/Ziffernläufe,
 *      klein geschrieben); aufgenommen wird ein Abschnitt mit Cosinus ≥ 0,80 ODER einem gemeinsamen Wort; verschmolzen per
 *      Reciprocal Rank Fusion (k 60), bei Gleichstand der höhere Cosinus zuerst.
 *   2. Zentrierter Cosinus: der Mittelwert aller Abschnitte des eigenen Bestands wird abgezogen (ab drei Abschnitten). Dann liegt
 *      Fremdes um 0 und nur Verwandtes klar darüber. Eine Unterlage, in der kein Inhaltswort der Frage steht und die zentriert
 *      unter 0,1 liegt, fällt heraus. Abweichung von der Privaten Akte (dort müssen ALLE Wörter im Text stehen): hier genügt EIN
 *      Inhaltswort – sonst verschwand bei „Wie viele Urlaubstage habe ich?“ der Arbeitsvertrag mit „Urlaubstage“, weil „viele“ fehlte.
 *
 * Warum: der rohe e5-Cosinus liegt auch bei Fremdem um 0,82 (Sage, docs/LEHRE-EMBEDDING-MATCH-KALIBRIERUNG.md) – als einzige
 * Rangfolge reiht er Unterlagen mit dem gesuchten Wort oft hinter fremde ein. Modul 04 nimmt nur 384 Werte; die Rechnung steht darum
 * hier für jede Modellstufe (384, 768, 1024), die Probe `scripts/run-bedeutung-rang-tests.mjs` vergleicht sie mit Modul 04 selbst.
 * Ohne Importe außer der Wortsuche der Akte (für „steht im Text“: dieselben Pflichtwörter und Ersatzwörter wie die Wortsuche).
 */
import { interpretFamilySearchQuery, hasFamilySearchContent, normalizeFamilySearch, scoreFamilySearchText, type FamilySearchInterpretation } from "./family-search.ts";

export const RANG = { BM25_K1: 1.5, BM25_B: 0.75, RRF_K: 60, VEKTOR_BODEN: 0.8, NAEHE_MIN: 0.1, MITTE_AB: 3, MINDESTENS: 3 } as const;

export type RangAbschnitt = { id: string; text: string; vektor: Float32Array };
export type RangTreffer = {
  id: string;
  /** Verschmolzener Rang des besten Abschnitts (Sage `fused`). */
  fused: number;
  /** Roher Cosinus des besten Abschnitts (Sage `score`). */
  score: number;
  /** Zentrierter Cosinus des nächsten Abschnitts; null, solange der Bestand für einen Mittelwert zu klein ist. */
  naehe: number | null;
  /** Ein Wort der Frage steht in einem Abschnitt (BM25 > 0). */
  wort: boolean;
  /** Alle Pflichtwörter der Frage (wie in der Wortsuche) stehen in einem Abschnitt. */
  imText: boolean;
  /** Wenigstens ein Inhaltswort der Frage (wie die Wortsuche es versteht, mit ihren Ersatzwörtern) steht in einem Abschnitt. */
  teilweise: boolean;
};

/** Steht wenigstens ein Inhaltswort der Frage (ohne Füllwörter, mit Ersatzwörtern der Wortsuche) im Text? */
export function einWortImText(text: string, deutung: FamilySearchInterpretation): boolean {
  const teile = deutung.alternatives.length ? deutung.alternatives : [deutung];
  const n = normalizeFamilySearch(text), woerter = new Set(n.split(/[\s.]+/).filter(Boolean));
  const passt = (w: string) => w.split(" ").every((t) => t.length <= 2 ? woerter.has(t) : t.length >= 4 && n.includes(t));
  return teile.some((d) => d.groups.some((g) => !g.optional && (passt(g.word) || g.alternatives.some(passt))));
}

const punkt = (a: Float32Array, b: Float32Array) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
function cosinus(a: Float32Array, b: Float32Array) { const n = Math.sqrt(punkt(a, a) * punkt(b, b)); return n > 0 ? punkt(a, b) / n : 0; }

/** Wörter für BM25 wie Sage `tokenizeBM25`. */
export const bm25Woerter = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];

/** BM25 je Text wie Sage `bm25Scores` (Robertson-Sparck-Jones-IDF mit +1 unter dem Log, nie negativ). */
export function bm25(frage: string, texte: string[]): number[] {
  const N = texte.length; if (!N) return [];
  const woerter = texte.map(bm25Woerter), df = new Map<string, number>();
  let gesamt = 0;
  for (const w of woerter) { gesamt += w.length; for (const t of new Set(w)) df.set(t, (df.get(t) || 0) + 1); }
  const mittel = gesamt / N || 1, q = [...new Set(bm25Woerter(frage))];
  return woerter.map((w) => {
    const tf = new Map<string, number>(); for (const t of w) tf.set(t, (tf.get(t) || 0) + 1);
    let s = 0;
    for (const t of q) {
      const f = tf.get(t) || 0; if (!f) continue;
      const n = df.get(t) || 0, idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      s += idf * (f * (RANG.BM25_K1 + 1)) / (f + RANG.BM25_K1 * (1 - RANG.BM25_B + RANG.BM25_B * (w.length / mittel)));
    }
    return s;
  });
}

/** Sage Modul 04 `queryLocal` hybrid, je Abschnitt (beste zuerst). */
export function hybridRang(frage: string, frageVektor: Float32Array, abschnitte: RangAbschnitt[]) {
  const cos = abschnitte.map((a) => cosinus(frageVektor, a.vektor)), bm = bm25(frage, abschnitte.map((a) => a.text));
  const drin = abschnitte.map((_, i) => i).filter((i) => cos[i] >= RANG.VEKTOR_BODEN || bm[i] > 0);
  const vekRang = new Map([...drin].sort((a, b) => cos[b] - cos[a]).map((i, r) => [i, r + 1]));
  const lexRang = new Map(drin.filter((i) => bm[i] > 0).sort((a, b) => bm[b] - bm[a]).map((i, r) => [i, r + 1]));
  return drin.map((i) => ({ i, score: cos[i], bm25: bm[i], fused: 1 / (RANG.RRF_K + vekRang.get(i)!) + (lexRang.has(i) ? 1 / (RANG.RRF_K + lexRang.get(i)!) : 0) }))
    .sort((a, b) => b.fused - a.fused || b.score - a.score);
}

/** Mittelwert aller Abschnitte (ab drei), sonst null. */
export function mitteVon(vektoren: Float32Array[]): Float32Array | null {
  if (vektoren.length < RANG.MITTE_AB) return null;
  const m = new Float32Array(vektoren[0].length);
  for (const v of vektoren) for (let i = 0; i < m.length; i++) m[i] += v[i] / vektoren.length;
  return m;
}
export function zentriert(a: Float32Array, b: Float32Array, mitte: Float32Array) {
  return cosinus(a.map((v, i) => v - mitte[i]), b.map((v, i) => v - mitte[i]));
}

/** 2.28.144: nächste Unterlagen allein nach Bedeutung (zentriert, je Unterlage ihr bester Abschnitt) – für die Suche, die von selbst mitläuft. Was deutlich schwächer ist als der
 *  beste Treffer, bleibt weg: lieber drei passende als zehn ungefähre. */
export const NAH = { MIN: 0.12, ANTEIL: 0.6 } as const;
export function naechste(frage: Float32Array, zeilen: ReadonlyArray<{ id: string; v: Float32Array }>, max = 8): Array<{ id: string; naehe: number }> {
  if (!zeilen.length) return [];
  const d = frage.length, mitte = new Float32Array(d), genug = zeilen.length >= RANG.MITTE_AB; if (genug) for (const z of zeilen) for (let i = 0; i < d; i++) mitte[i] += z.v[i] / zeilen.length;
  let nf = 0; const f = new Float32Array(d); for (let i = 0; i < d; i++) { f[i] = frage[i] - mitte[i]; nf += f[i] * f[i]; }
  const je = new Map<string, number>();
  for (const z of zeilen) { let p = 0, n = 0; for (let i = 0; i < d; i++) { const x = z.v[i] - mitte[i]; p += x * f[i]; n += x * x; } const c = n > 0 && nf > 0 ? p / Math.sqrt(n * nf) : 0; if (c > (je.get(z.id) ?? -2)) je.set(z.id, c); }
  const alle = [...je].map(([id, naehe]) => ({ id, naehe })).sort((a, b) => b.naehe - a.naehe), grenze = Math.max(genug ? NAH.MIN : RANG.VEKTOR_BODEN, (alle[0]?.naehe || 0) * NAH.ANTEIL);
  return alle.filter((t) => t.naehe >= grenze).slice(0, max);
}

/**
 * Rangliste der Unterlagen zur Frage, beste zuerst. Je Unterlage zählt ihr bester Abschnitt in der verschmolzenen Rangliste.
 * Herausgefiltert wird nur, was weder die Wörter der Frage im Text trägt noch zentriert nahe liegt. Ist der Bestand für einen
 * Mittelwert zu klein (unter drei Abschnitten), bleibt alles Aufgenommene stehen – sonst fände ein kleiner Bestand nur Wörter.
 */
export function bedeutungRang(frage: string, frageVektor: Float32Array, abschnitte: RangAbschnitt[], max = 20): RangTreffer[] {
  if (!frage.trim() || !abschnitte.length) return [];
  const mitte = mitteVon(abschnitte.map((a) => a.vektor));
  const deutung = interpretFamilySearchQuery(frage), mitInhalt = hasFamilySearchContent(deutung);
  const je = new Map<string, RangTreffer>();
  for (const t of hybridRang(frage, frageVektor, abschnitte)) {
    const a = abschnitte[t.i];
    const naehe = mitte ? zentriert(frageVektor, a.vektor, mitte) : null, imText = mitInhalt && scoreFamilySearchText(a.text, deutung) > 0;
    const teilweise = imText || (mitInhalt && einWortImText(a.text, deutung));
    const da = je.get(a.id);
    if (!da) { je.set(a.id, { id: a.id, fused: t.fused, score: t.score, naehe, wort: t.bm25 > 0, imText, teilweise }); continue; }
    da.imText ||= imText; da.teilweise ||= teilweise; da.wort ||= t.bm25 > 0; da.score = Math.max(da.score, t.score);
    if (naehe !== null) da.naehe = Math.max(da.naehe ?? -1, naehe);
  }
  const treffer = [...je.values()].filter((e) => e.teilweise || e.naehe === null || e.naehe >= RANG.NAEHE_MIN).slice(0, max);
  // Nie leer, solange der Index etwas hat: unter MINDESTENS Treffern füllen die nächstliegenden nach rohem Cosinus auf (hinten angehängt,
  // die Spitze bleibt die Rangfolge oben). Gemessen mit e5-small (CI „models“): „When is our holiday at the lake?“ fand sonst nichts
  // – Fragen ohne gemeinsames Wort liegen unter dem Boden 0,80 und bei kleinem Bestand zentriert unter 0,1.
  if (treffer.length < Math.min(RANG.MINDESTENS, max)) {
    const roh = new Map<string, number>();
    for (const a of abschnitte) roh.set(a.id, Math.max(roh.get(a.id) ?? -2, cosinus(frageVektor, a.vektor)));
    const da = new Set(treffer.map((t) => t.id));
    for (const [id, score] of [...roh].sort((x, y) => y[1] - x[1])) {
      if (treffer.length >= Math.min(RANG.MINDESTENS, max)) break;
      if (da.has(id)) continue;
      const e = je.get(id);
      treffer.push(e ? { ...e, fused: 0 } : { id, fused: 0, score, naehe: mitte ? zentriert(frageVektor, abschnitte.find((a) => a.id === id)!.vektor, mitte) : null, wort: false, imText: false, teilweise: false });
    }
  }
  return treffer;
}
