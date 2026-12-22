/** Text für eine KI kürzen, BEVOR er verdeckt wird (2.28.136, Datenschutz): ein Schnitt mitten in einer Nummer oder einem Namen ließe ein Stück
 *  stehen, das die Maske nicht mehr erkennt („DE89 3704 0044“). Geschnitten wird am Zeilenende oder an einem Leerzeichen, danach fällt ein
 *  angefangener Rest aus Ziffern und großgeschriebenen Wörtern weg. Fassung der Privaten Akte (src/kuerzen.ts @ 8fad738): Wort für Wort von
 *  hinten statt mit einem Muster – ein Muster über mehrere Wörter hält die App an langen Ziffernfolgen an. Meister für alle Apps, ohne Importe. */
const alt = () => Boolean((globalThis as { __kuerzenAlt?: boolean }).__kuerzenAlt); // nur Gegenprobe: hart schneiden wie vorher
const REST = 200; // so viel fällt höchstens weg
/** Ein Wort, das zu einer angefangenen Angabe gehören kann: beginnt groß oder mit einer Ziffer (auch „E89“, „(0171)“, „+49“). */
const offen = (w: string) => /^[("'„+]*(?:\p{Lu}|\p{L}?\d)/u.test(w) || /^[-–/.+()]+$/.test(w);
/** Anfang des letzten Worts (Zeichen für Zeichen, damit auch ein sehr langes Wort ohne Leerzeichen schnell bleibt). */
const wortAnfang = (s: string) => { let ab = s.length; while (ab > 0 && !/\s/.test(s[ab - 1])) ab--; return ab; };

/** Ende eines abgeschnittenen Textes sauber machen. `mitten`: der Schnitt kann in einem Wort liegen – das letzte Wort fällt immer weg. */
export function endeSichern(text: string, mitten = true): string {
  if (alt()) return text;
  let s = mitten ? text.slice(0, wortAnfang(text)) : text;
  const grenze = s.length - REST;
  for (;;) {
    s = s.trimEnd(); const ab = wortAnfang(s), w = s.slice(ab);
    if (!w || s.length <= grenze || /[:;,]$/.test(w) || !offen(w)) return s; // nach : ; , ist die Angabe davor zu Ende
    // „IBAN:DE89“ – nur das hinter dem letzten Doppelpunkt/Komma ist angefangen
    const k = Math.max(w.lastIndexOf(":"), w.lastIndexOf(";"), w.lastIndexOf(",")); if (k >= 0) return s.slice(0, ab + k + 1);
    s = s.slice(0, ab);
  }
}
/** Anfang eines Ausschnitts, der mitten im Text beginnt: das erste (halbe) Wort und eine fortgesetzte Nummer oder ein Name fallen weg (höchstens `hoechstens` Zeichen). */
export function anfangSichern(text: string, hoechstens = 55): string {
  if (alt()) return text;
  let s = /^\s/.test(text) ? text.trimStart() : text.replace(/^\S+\s*/, ""); const ende = text.length - hoechstens;
  for (;;) { const m = /^(\S+)\s*/.exec(s); if (!m || !offen(m[1]) || s.length - m[0].length < ende) return s; s = s.slice(m[0].length); if (/[.:;,]$/.test(m[1])) return s; }
}
/** Text auf höchstens `max` Zeichen kürzen, ohne eine halbe Angabe stehen zu lassen. */
export function sicherKuerzen(text: string, max: number): string {
  if (text.length <= max || alt()) return text.slice(0, max);
  const roh = text.slice(0, max), zeile = roh.lastIndexOf("\n");
  return zeile >= max - Math.min(400, max >> 3) ? endeSichern(roh.slice(0, zeile), false) : endeSichern(roh, !/\s/.test(text[max]));
}
