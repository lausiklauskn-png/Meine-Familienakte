/**
 * 2.28.147: Die Notiz einer Unterlage besteht aus Teilen mit „ · “ dazwischen („FaWoGa: …“, „Absender: …“). Steht das Trennzeichen (oder ein Zeilenwechsel) in einem WERT,
 * zerfiel die Notiz: ein Absender „Muster GmbH · FaWoGa: Archiv“ stellte den Bereich um. Jeder Wert und jeder einzelne Teil geht darum hier durch, bevor er in eine Notiz kommt.
 * Nie auf eine schon zusammengesetzte Notiz anwenden. Ohne Importe.
 */
export const notizTeil = (wert: string | null | undefined): string => {
  const t = String(wert ?? ""); if ((globalThis as { __notizTeilAlt?: boolean }).__notizTeilAlt) return t;
  return t.replace(/\s*[·\r\n\f\v\u0085\u2028\u2029]+\s*/g, " – ").replace(/^[\s–]+|[\s–]+$/g, "");
};
/** Einzelne Teile zu einer Notiz; leere fallen weg. */
export const notizAusTeilen = (teile: ReadonlyArray<string | null | undefined>): string => teile.map(notizTeil).filter(Boolean).join(" · ");
