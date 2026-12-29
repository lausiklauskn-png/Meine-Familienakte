// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/meldung-filter.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Bank-Mitteilungen: was überhaupt gelesen werden darf. Aufgehoben wird nur Erlaubtes: eine erkennbare, abgeschlossene Kartenzahlung mit genau einem Betrag. TANs, Codes, Freigaben, Kontostände,
 *  Werbung und alles Fragliche fallen weg; den Betrag bringt dann der Kontoauszug. Einzelne lange Zahlen bleiben nie stehen (Kartennummer, Filiale, Postleitzahl), eine Zahl wie ein Code verwirft alles.
 *  ⛔ Die Muster stehen wortgleich in BankMeldungen.java (test-native vergleicht sie), beide Seiten laufen über tests/bank-mitteilungen.tsv. */
export const GEHEIM = "tans?(?!\\p{L})|tan[ -]?(?:nummer|code|verfahren|liste|eingabe|generator)|(?<!\\p{L})t[ ._-]a[ ._-]n(?!\\p{L})|(?<!\\p{L})(?:sms|app|mobile|online)?[ -]?pins?(?!\\p{L})|code|kode|passwor|kennwort|geheimzahl|kennzahl|einmal|one[ -]?time|(?<!\\p{L})otp(?!\\p{L})|3[ -]?d[ -]?secure|identity ?check|verified by|sicherheits|security|best(?:ä|ae|a)tig(?!t(?!\\p{L}))|autorisier(?!t(?!\\p{L}))|authori[sz](?!ed(?!\\p{L}))|freigab|freigeb|freizug|freischalt|confirm(?!ed(?!\\p{L}))|approv(?!ed(?!\\p{L}))|verif|authenti|anmeld|einlog|login|zugang|registrier";
export const SONST = "\\?|(?<!\\p{L})(?:nicht|noch|bitte|muss|m(?:ü|ue)ssen|soll|sollen|wird|werden|offen|tippen|klicken|(?:ö|oe)ffnen|not|please|must|needs?|tap|click|open)(?!\\p{L})|wart(?:e|et|en)(?!\\p{L})|ausstehend|angefragt|anfrage|request|required|pending|waiting|abgelehnt|fehlgeschlagen|gescheitert|storn|widerruf|declin|reject|failed|cancel|revers|r(?:ü|ue)ck(?:erstatt|zahl|buch)|erstatt|refund|gutschr|gutgeschr|eingang|erhalten|received|credited|deposit|kontostand|saldo|guthaben|verf(?:ü|ue)gbar|verf(?:ü|ue)gungsrahmen|kreditrahmen|restbetrag|balance|available|(?<!\\p{L})limits?(?!\\p{L})|geldautomat|bargeld|auszahlung|abhebung|abgehoben|withdraw|cashback|(?<!\\p{L})atm(?!\\p{L})|(?:ü|ue)berweis|lastschrift|dauerauftrag|f(?:ä|ae)llig|unbezahlt|mahnung|angebot|gewinn|sichern|gratis|bonus|pr(?:ä|ae)mie|jetzt|rabatt";
export const KARTE = "kart(?:e|en)[ -]?(?:zahlung|umsatz|verf(?:ü|ue)gung|einsatz)|zahlung mit (?:der |ihrer |deiner )?karte|giro ?card|(?:kredit|debit|giro|ec)[ -]?karte|debit|visa(?!\\p{L})|master ?card|maestro|american express|(?:be|ge)zahlt|autorisiert|card (?:payment|purchase|transaction)|purchase|(?<!\\p{L})(?:paid|spent)(?!\\p{L})|authori[sz]ed";
export const GELD = "(?<![\\d.,])(?:\\d{1,3}(?:[.,]\\d{3})+[.,]\\d{2}|\\d{1,6}[.,]\\d{2})(?!\\d) ?(?:eur|euro|€|usd|us\\$|\\$|gbp|£|chf|pln|dkk|sek|nok|czk|huf|try)(?!\\p{L})|(?<!\\p{L})(?:eur|euro|€|usd|us\\$|\\$|gbp|£|chf|pln|dkk|sek|nok|czk|huf|try) ?(?:\\d{1,3}(?:[.,]\\d{3})+[.,]\\d{2}|\\d{1,6}[.,]\\d{2})(?!\\d)(?![.,]\\d)";
export const FREI = "(?<!\\d)(?:0?[1-9]|[12]\\d|3[01])\\.(?:0?[1-9]|1[0-2])\\.(?:20\\d{2}|\\d{2})?(?!\\d)|(?<!\\d)20\\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])(?!\\d)|(?<!\\d)(?:0?[1-9]|[12]\\d|3[01])/(?:0?[1-9]|1[0-2])/20\\d{2}(?!\\d)|(?<!\\d)(?:[01]?\\d|2[0-3]):[0-5]\\d(?::[0-5]\\d)?(?!\\d)";
export const ZIFFERN = "\\d+(?:[ ._/–—-]{1,3}\\d+)*";
export const KENNUNG = "(?:karten?(?:nummer|nr)?\\.?|card|endziffern?|endet auf|ending(?: in)?)[ :.*x•#-]*$";
const geheim = new RegExp(GEHEIM, "iu"), sonst = new RegExp(SONST, "iu"), karte = new RegExp(KARTE, "iu"), geld = new RegExp(GELD, "giu"), frei = new RegExp(FREI, "gu"), ziffern = new RegExp(ZIFFERN, "gu"), kennung = new RegExp(KENNUNG, "iu");
const LANG = 2000;
/** Eine Schreibweise für alles: unsichtbare Zeichen weg, breite Ziffern und besondere Leerzeichen gewöhnlich. */
export const glatt = (t: string) => t.normalize("NFKC").replace(/[\p{Cf}\p{Mn}\p{Me}]/gu, "").replace(/[\p{Cc}\s]+/gu, " ").trim();
/** Text ohne lange Zahlen. `null`: darin steht etwas, das ein Code sein könnte. Betrag, Tag und Uhrzeit zählen nicht. */
export function ohneZahlen(t: string): string | null {
  if (/\p{Nd}/u.test(t.replace(/[0-9]/g, ""))) return null; const leer = (s: string) => "§".repeat(s.length), rest = t.replace(frei, leer).replace(geld, leer); let aus = "", ab = 0;
  for (const m of rest.matchAll(ziffern)) { const teile = m[0].match(/\d+/g)!, n = teile.join("").length, vor = rest.slice(0, m.index); if (n <= 3) continue;
    if (n <= 8 && (n >= 6 || (teile.length > 1 && n >= 5) || teile.length > 2 || (/[:=#] ?$/.test(vor) && !kennung.test(vor)))) return null;
    aus += t.slice(ab, m.index); ab = m.index! + m[0].length; }
  return (aus + t.slice(ab)).replace(/ +/g, " ").trim();
}
/** Geheimes in irgendeinem Teil der Mitteilung? */
export const heikel = (t: string) => { const g = glatt(t); return t.length > LANG || geheim.test(g) || ohneZahlen(g) === null; };
export function pruefen(titel: string, text: string): { titel: string; text: string } | null {
  if (heikel(titel) || heikel(text)) return null; const a = ohneZahlen(glatt(titel)), b = ohneZahlen(glatt(text)); if (a === null || b === null) return null; const ganz = `${a}\n${b}`; if (geheim.test(ganz) || sonst.test(ganz) || !karte.test(ganz)) return null;
  const cent = new Set([...ganz.matchAll(geld)].map((m) => m[0].replace(/\D/g, ""))); return cent.size === 1 ? { titel: a, text: b } : null;
}
