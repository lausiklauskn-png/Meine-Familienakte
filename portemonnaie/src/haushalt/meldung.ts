// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/meldung.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Haushaltsbuch: die Meldung der Bank-App über eine Kartenzahlung („12,34 EUR, MARKT BEISP, Ort, 24.12.2026 …“). Rein. Es wird nur gelesen, was dasteht:
 *  ohne eindeutigen Betrag in Euro, bei Ablehnung, Gutschrift, Werbung oder Einmal-Codes gibt es keine Buchung. */
import { pruefen } from "./meldung-filter.ts";
import { istTag, tagPlus, tageZwischen, woerter } from "./rechnen.ts";
export type Roh = { id: string; titel: string; text: string; /** Millisekunden */ zeit: number };
export type Zahlung = { cent: number; laden: string; tag: string; /** der Tag steht in der Mitteilung selbst */ genau?: boolean };
const BETRAG = /(?<![\d.,])(-?\s?\d{1,3}(?:\.\d{3})+,\d{2}|-?\s?\d{1,6},\d{2}|-?\s?\d{1,6}\.\d{2}(?!\.?\d))\s?(EUR\b|Euro\b|€)|(EUR\b|€)\s?(\d{1,3}(?:\.\d{3})+,\d{2}|\d{1,6}[.,]\d{2})(?![\d.])/gi;
const zahl = (s: string) => Math.round(Number(/,\d{2}$/.test(s) ? s.replace(/[.\s]/g, "").replace(",", ".") : s.replace(/\s/g, "")) * 100);
const zwei = (n: number) => String(n).padStart(2, "0");
export function meldungLesen(m: Roh): Zahlung | null {
  const p = pruefen(m.titel, m.text); if (!p) return null; const ganz = `${p.titel}\n${p.text}`;
  if (/(?<![\d.,:/*#\p{L}-])\d{1,3}[ \u00a0\u202f]\d{3},\d{2}(?!\d)/u.test(ganz)) return null; // „1 624,38“: Tausender oder etwas anderes davor, nicht eindeutig (0.9.72)
  const b = [...ganz.matchAll(BETRAG)].map((x) => ({ c: Math.abs(zahl(x[1] || x[4])), s: x[0].trim() })), verschieden = [...new Set(b.map((x) => x.c))]; if (verschieden.length !== 1 || !(verschieden[0] > 0)) return null;
  const d = new Date(m.zeit), gemeldet = `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`; let tag = gemeldet, genau = false;
  for (const x of ganz.matchAll(/\b(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})\b/g)) { const t = `${x[3].length === 2 ? "20" + x[3] : x[3]}-${x[2].padStart(2, "0")}-${x[1].padStart(2, "0")}`; if (istTag(t) && t <= tagPlus(gemeldet, 1) && t >= tagPlus(gemeldet, -10)) { tag = t; genau = true; break; } }
  return { cent: verschieden[0], laden: ladenAus(p.text, b[0].s), tag, genau };
}
/** Der Laden: hinter „bei“/„an“, sonst das erste Stück nach dem Betrag. Orte, Zeiten und Kartennummern sind keiner. */
function ladenAus(t: string, betrag: string): string {
  const saeubern = (s: string) => s.replace(/\b\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2})?(?=\s|$)|\b\d{1,2}:\d{2}(?::\d{2})?\b/g, " ").replace(/\s+/g, " ").replace(/^[\s,;:–-]+|[\s,;:.–-]+$/g, "").slice(0, 60), gut = (s: string) => /\p{L}{2}|\p{L}&\p{L}/u.test(s) && !/^(?:karte|visa|girocard|debit|kartenzahlung|autorisiert|eur|am|um|mit)\b/i.test(s);
  const bei = /\b(?:bei|an)\s+(.+?)(?=\s+(?:am|um|mit|wurde|in H(?:ö|oe)he|autorisiert|bezahlt|über)\b|[,;\n]|\.\s|\.$|$)/i.exec(t.replace(betrag, " ")); if (bei && gut(saeubern(bei[1]))) return saeubern(bei[1]);
  const i = t.indexOf(betrag), nach = i < 0 ? t : t.slice(i + betrag.length); for (const s of nach.split(/[,;\n|·]/).map(saeubern)) if (gut(s) && !/\d{1,2}[.:]\d{2}/.test(s)) return s; return "";
}
export type Kandidat = { id: string; am: string; cent: number; name: string };
/** Welche Buchung meint die Meldung? Gleicher Betrag, höchstens ein Tag daneben. Bei mehreren entscheidet der Name; bleibt es offen, keine – dann fragt die App. */
export function zurMeldung(z: Zahlung, l: Kandidat[]): { id: string | null; offen: string | null; /** der Name passt, nicht nur der Betrag */ klingt?: boolean } {
  const p = l.filter((b) => Math.abs(b.cent) === z.cent && Math.abs(tageZwischen(b.am, z.tag)) <= 1); if (!p.length) return { id: null, offen: null };
  const w = woerter(z.laden), klingt = p.filter((b) => woerter(b.name).some((x) => w.some((y) => x === y || (Math.min(x.length, y.length) >= 4 && (x.startsWith(y) || y.startsWith(x))))));
  if (klingt.length) return { id: klingt[0].id, offen: null, klingt: true }; return p.length === 1 ? { id: p[0].id, offen: null } : { id: null, offen: p[0].id };
}
/** Bank-Apps zeigen dieselbe Mitteilung manchmal noch einmal, auch wenn die erste längst abgeholt ist. Gleicher Laden, Betrag und Tag wie eine schon gemeldete Zahlung: ob es zwei Einkäufe waren,
 *  weiß nur der Nutzer. Steht kein Tag in der Mitteilung, zählt über Mitternacht auch der Tag davor, wenn höchstens zwölf Stunden dazwischen liegen. */
export function nochmal(z: Zahlung, zeit: number, l: Array<{ id: string; am: string; cent: number; laden: string; zeit: number }>): string | null {
  const w = (t: string) => woerter(t).join(" "), a = w(z.laden);
  return l.filter((b) => Math.abs(b.cent) === z.cent && (!a || !w(b.laden) || w(b.laden) === a) && (b.am === z.tag || (!z.genau && b.zeit > 0 && Math.abs(zeit - b.zeit) <= 43200000 && Math.abs(tageZwischen(b.am, z.tag)) <= 1))).pop()?.id || null;
}
