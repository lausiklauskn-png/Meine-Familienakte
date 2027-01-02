// src/domain/money.js
// Geld wird intern als ganzzahlige Cent gespeichert (keine Float-Rundungsfehler).
// Anzeige/Eingabe in deutschem Format (Komma als Dezimaltrenner).

/** Zahl aus einer Datei (E-Rechnung, camt, JSON): der Punkt ist immer das Dezimalzeichen, „1.500“ sind 1,50. */
export function dezimalZuCents(input) {
  if (typeof input === 'number') return Math.round(input * 100);
  let s = String(input).trim().replace(/[€\s]/g, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const val = Number(s);
  return Number.isFinite(val) ? Math.round(val * 100) : NaN;
}

/** Parst eine Eingabe von Hand zu Cent: „1.234,56“, „1234,56“, „1 234,56“, „1234.56“, „1.234“ (= 1234 €, vorher 1,23), „1,234.56“, „12“. Sonst NaN. */
export function parseEuroToCents(input) {
  if (typeof input === 'number') return Math.round(input * 100);
  let s = String(input).trim().replace(/[€\s'’]/g, '');
  if (/^[-+]?[1-9]\d{0,2}(?:\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');       // nur Tausenderpunkte; „0.500“ sind 0,50
  else if (/^[-+]?[1-9]\d{0,2}(?:,\d{3})+\.\d{1,2}$/.test(s)) s = s.replace(/,/g, '');  // englisch
  else if (/,.*\./.test(s)) return NaN;                                             // „1,40.9“: nicht raten
  return dezimalZuCents(s);
}

/** Formatiert Cent als deutschen Betrag, ohne Währungssymbol ("1.234,56"). */
export function formatCents(cents) {
  const n = (cents || 0) / 100;
  return n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Wie formatCents, mit Euro-Zeichen. */
export function formatEuro(cents) {
  return formatCents(cents) + ' €';
}

export function isValidCents(cents) {
  return Number.isInteger(cents) && cents >= 0;
}
