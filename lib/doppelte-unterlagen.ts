// „Doppelte Unterlagen“ am Inhalt (2.28.146). Derselbe Brief liegt manchmal zweimal in der Akte: einmal als Foto, einmal als Scan, oder neu getrennt. Die Dateien sind
// dann verschieden, der gelesene Text ist fast gleich. Hier wird NUR verglichen; entschieden wird immer vom Nutzer, nie etwas zusammengelegt.
// Streng, weil Formularbriefe sich ähneln (Prüfberichte zweier Autos: 86 % gleicher Text, 24.12.2026): Steht auf beiden Seiten ein anderes Datum oder eine andere Nummer,
// sind es zwei Briefe. Lieber einen Doppelten nicht finden als zwei Briefe für einen halten. Rein, ohne Browser.
export type DoppelUnterlage = { id: string; text?: string | null; checksum?: string | null };
export type DoppelPaarung = { schluessel: string; ids: string[]; art: "datei" | "inhalt"; /** Zahlen, die sich um ein Zeichen unterscheiden (Lesefehler oder nicht – bitte ansehen) */ unterschied: string[] };
export type DoppelErgebnis = { gruppen: DoppelPaarung[]; verglichen: number; ohneText: number };

/** Anteil gemeinsamer Wörter, ab dem zwei Texte als derselbe Brief in Frage kommen (zweimal gescannt liegt darüber). */
export const GLEICH_AB = 0.8;
/** Mit weniger verschiedenen Wörtern sagt der Vergleich nichts (Quittung, leeres Blatt). */
export const WOERTER_MIN = 25;
const MONATE = ["januar", "februar", "märz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember"];
const tag = (j: number, m: number, t: number) => { const jahr = j < 100 ? (j > 50 ? 1900 : 2000) + j : j; return m >= 1 && m <= 12 && t >= 1 && t <= 31 && jahr >= 1900 && jahr <= 2100 ? `${jahr}-${String(m).padStart(2, "0")}-${String(t).padStart(2, "0")}` : ""; };
type Merkmale = { id: string; woerter: Set<string>; daten: Set<string>; zahlen: Set<string> };
export function merkmale(id: string, roh: string): Merkmale {
  let text = roh.normalize("NFC").toLocaleLowerCase("de"); const daten = new Set<string>(), zahlen = new Set<string>();
  const nimm = (muster: RegExp, lies: (m: string[]) => string) => { text = text.replace(muster, (...m) => { const d = lies(m as string[]); if (!d) return m[0] as string; daten.add(d); return " "; }); };
  nimm(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (m) => tag(+m[1], +m[2], +m[3]));
  nimm(/\b(\d{1,2})\s?[.]\s?(\d{1,2})\s?[.]\s?(\d{4}|\d{2})\b/g, (m) => tag(+m[3], +m[2], +m[1]));
  nimm(new RegExp(`\\b(\\d{1,2})\\s?[.]?\\s?(${MONATE.join("|")})\\s+(\\d{4})\\b`, "g"), (m) => tag(+m[3], MONATE.indexOf(m[2]) + 1, +m[1]));
  // Beträge und Nummern: Trenner fallen weg („DE12 3456“ und „DE123456“ sind dieselbe); ab drei Ziffern, damit Seitenzahlen nicht zählen
  for (const m of text.matchAll(/\d(?:[ .,/-]?\d)*/g)) { const z = m[0].replace(/\D/g, ""); if (z.length >= 3) zahlen.add(z); }
  return { id, woerter: new Set(text.match(/[a-zäöüß]{3,}/g) || []), daten, zahlen };
}
const ohne = (a: Set<string>, b: Set<string>) => [...a].filter((x) => !b.has(x));
const einZeichen = (a: string, b: string) => a.length === b.length && [...a].filter((z, i) => z !== b[i]).length === 1;
/** null = zwei verschiedene Briefe; sonst die Zahlen, in denen sie sich um ein Zeichen unterscheiden. */
export function gleicherInhalt(a: Merkmale, b: Merkmale): string[] | null {
  const klein = Math.min(a.woerter.size, b.woerter.size); if (klein < WOERTER_MIN) return null;
  let gemeinsam = 0; for (const w of a.woerter) if (b.woerter.has(w)) gemeinsam++;
  if (gemeinsam / (a.woerter.size + b.woerter.size - gemeinsam) < GLEICH_AB) return null;
  if (ohne(a.daten, b.daten).length && ohne(b.daten, a.daten).length) return null; // jeder nennt einen Tag, den der andere nicht nennt
  const nurA = ohne(a.zahlen, b.zahlen), nurB = ohne(b.zahlen, a.zahlen), nah: string[] = [];
  const restA = nurA.filter((x) => { const y = nurB.find((z) => einZeichen(x, z)); if (y) nah.push(`${x} / ${y}`); return !y; }), restB = nurB.filter((x) => !nurA.some((z) => einZeichen(x, z)));
  return restA.length && restB.length ? null : nah;
}
export const paarSchluessel = (a: string, b: string) => [a, b].sort().join("|");
/** Sucht Gruppen gleicher Unterlagen. `getrennt`: Paare, die der Nutzer schon als zwei Briefe bestätigt hat. Kandidaten kommen über seltene Wörter, darum auch bei Tausenden schnell. */
export async function doppelteUnterlagen(liste: readonly DoppelUnterlage[], o: { getrennt?: ReadonlySet<string>; stand?: (n: number, gesamt: number) => void; abbruch?: AbortSignal; pause?: () => Promise<void> } = {}): Promise<DoppelErgebnis> {
  const paare: { a: string; b: string; art: "datei" | "inhalt"; nah: string[] }[] = [], frei = (a: string, b: string) => !o.getrennt?.has(paarSchluessel(a, b)), datei = new Map<string, string>();
  for (const d of liste) if (d.checksum) { const da = datei.get(d.checksum); if (!da) datei.set(d.checksum, d.id); else if (frei(da, d.id)) paare.push({ a: da, b: d.id, art: "datei", nah: [] }); }
  const alle: Merkmale[] = [];
  for (const [i, d] of liste.entries()) { if (i % 50 === 0) { o.abbruch?.throwIfAborted(); o.stand?.(i, liste.length * 2); await o.pause?.(); } if (d.text) { const m = merkmale(d.id, d.text); if (m.woerter.size >= WOERTER_MIN) alle.push(m); } }
  const oft = new Map<string, number>(); for (const m of alle) for (const w of m.woerter) oft.set(w, (oft.get(w) || 0) + 1);
  // Zwei Texte mit mindestens 80 % gemeinsamen Wörtern teilen immer eines ihrer 20 % seltensten – nur solche werden verglichen.
  const index = new Map<string, Merkmale[]>(), summe = new Map(liste.map((d) => [d.id, d.checksum || ""]));
  for (const [i, m] of alle.entries()) {
    if (i % 50 === 0) { o.abbruch?.throwIfAborted(); o.stand?.(liste.length + Math.round(i / Math.max(1, alle.length) * liste.length), liste.length * 2); await o.pause?.(); }
    const selten = [...m.woerter].sort((x, y) => oft.get(x)! - oft.get(y)! || (x < y ? -1 : 1)).slice(0, m.woerter.size - Math.ceil(GLEICH_AB * m.woerter.size) + 1), gesehen = new Set<string>();
    for (const w of selten) { const bei = index.get(w) || []; for (const x of bei) if (!gesehen.has(x.id)) { gesehen.add(x.id); if (!frei(x.id, m.id) || (summe.get(x.id) && summe.get(x.id) === summe.get(m.id))) continue; const nah = gleicherInhalt(x, m); if (nah) paare.push({ a: x.id, b: m.id, art: "inhalt", nah }); } bei.push(m); index.set(w, bei); }
  }
  const wurzel = new Map<string, string>(), oben = (x: string): string => { const w = wurzel.get(x); return w && w !== x ? oben(w) : x; }; for (const p of paare) { wurzel.set(oben(p.b), oben(p.a)); }
  const reihe = new Map(liste.map((d, i) => [d.id, i])), gruppen = new Map<string, { ids: Set<string>; art: "datei" | "inhalt"; nah: Set<string> }>();
  for (const p of paare) { const k = oben(p.a), g = gruppen.get(k) || { ids: new Set<string>(), art: "datei" as "datei" | "inhalt", nah: new Set<string>() }; g.ids.add(p.a).add(p.b); if (p.art === "inhalt") g.art = "inhalt"; for (const n of p.nah) g.nah.add(n); gruppen.set(k, g); }
  o.stand?.(liste.length * 2, liste.length * 2);
  return { gruppen: [...gruppen.values()].map((g) => { const ids = [...g.ids].sort((x, y) => reihe.get(x)! - reihe.get(y)!); return { schluessel: ids.join("|"), ids, art: g.art, unterschied: [...g.nah].slice(0, 5) }; }), verglichen: alle.length, ohneText: liste.length - alle.length };
}
