/** Fertige Datums-Formatierer je Angabe (24.12.2026): `new Intl.DateTimeFormat` und `toLocaleDateString(…, optionen)` bauen je Aufruf alles neu auf
 *  (gebremst rund 1 ms) – in Listen mit Hunderten Zeilen stand die Seite dadurch. Gleiche Angabe = derselbe Formatierer. */
const FERTIG = new Map<string, Intl.DateTimeFormat>();
export function datumFormat(sprache: string, optionen?: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const k = `${sprache}|${optionen ? JSON.stringify(optionen) : ""}`;
  let f = FERTIG.get(k);
  if (!f) FERTIG.set(k, f = new Intl.DateTimeFormat(sprache, optionen));
  return f;
}
export const datumText = (d: Date, optionen?: Intl.DateTimeFormatOptions) => datumFormat("de-DE", optionen).format(d);
