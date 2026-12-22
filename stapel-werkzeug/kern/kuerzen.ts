/** Text für eine KI kürzen, BEVOR er verdeckt wird (2.28.136 f., Datenschutz): ein Schnitt mitten in einer Nummer oder einem Namen ließe ein Stück
 *  stehen, das die Maske nicht mehr erkennt („DE89 3704 0044“). Geschnitten wird an einem Zeilenende, sonst an einem Leerzeichen; danach fällt ein
 *  angefangener Rest aus Ziffern, großgeschriebenen Wörtern und Trennzeichen am Ende weg. Ohne Importe – für alle Apps gleich. */
export function sicherKuerzen(text: string, max: number): string {
  if (text.length <= max || (globalThis as { __kuerzenAlt?: boolean }).__kuerzenAlt) return text.slice(0, max); // Schalter: Gegenprobe
  const roh = text.slice(0, max), zeile = roh.lastIndexOf("\n");
  // Zeilenende nur, wenn dabei höchstens 400 Zeichen wegfallen; die nächste Zeile kann eine Nummer fortsetzen – darum auch dort den Rest prüfen
  let s = zeile >= Math.max(0, max - 400) ? roh.slice(0, zeile) : /\s/.test(text[max]) ? roh : roh.replace(/\S+$/, "");
  const rest = /(?:^|[\s:;,(])((?:(?:\p{Lu}[\p{L}'-]*|[\p{L}]?\d[\p{L}\d]*)[ \t\n./-]*)+)$/u.exec(s.slice(-200));
  if (rest && s.length > 200) s = s.slice(0, s.length - rest[1].length);
  return s.trimEnd();
}
