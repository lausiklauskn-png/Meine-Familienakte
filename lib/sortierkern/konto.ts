/** Kontoauszüge (Kern, FA/PA ziehen nach): Konto aus dem Kopf (IBAN mit Lesefehler-Berichtigung, Konto + BLZ), Kontoinhaber, Bank als Absender,
 *  Zeitraum. 2.28.131 (HS5/Klaus 20.12., Gerätefund): beim Kontoauszug ist die Bank der Absender – nie der Kontoinhaber; der Kontoinhaber ist die Person.
 *  Ohne Oberfläche, ohne Netz. */
import { bankAusBlz, blzSchreibweise } from "./blz.ts";
import { istGehaltsabrechnung } from "./gehalt.ts";
import { anschriftfeldZeilen, empfaengerImText, istEigenerName } from "./ich.ts";

type Kennung = { art: string; wert: string };


/** Buchungszeile: beginnt mit einem Datum („12.03.“, „12.03.2024“) – Gegenkonten darin zählen nie. */
export const BUCHUNG = /^\s*\d{1,2}\.\d{1,2}\.(?:\d{2,4})?(?:\s|$)/;
const VERWECHSEL: Record<string, string[]> = { O: ["0"], "0": ["O", "8", "6"], I: ["1"], L: ["1"], "1": ["7", "I"], S: ["5"], "5": ["S", "6"], B: ["8"], "8": ["B", "0", "3"], Z: ["2"], "2": ["Z"], G: ["6"], "6": ["G", "5", "8"], "3": ["8"], "7": ["1"], "4": ["9"], "9": ["4"] };
export function ibanGueltig(iban: string): boolean {
  const s = iban.replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false;
  const r = s.slice(4) + s.slice(0, 4); let rest = 0;
  for (const ch of r) { const v = /\d/.test(ch) ? ch : String(ch.charCodeAt(0) - 55); for (const z of v) rest = (rest * 10 + Number(z)) % 97; }
  return rest === 1;
}
/** 0.4.61 (Klaus 24.12.: „Kontoauszug · Bank · …6BIC“): hinter der IBAN steht oft gleich „BIC“ – jede IBAN hat je Land eine feste Länge, der Rest gehört nicht dazu.
 *  Unbekanntes Land oder zu kurz: "" (lieber kein Konto als ein falsches). */
const IBAN_LAENGE: Record<string, number> = { DE: 22, AT: 20, CH: 21, LI: 21, LU: 20, NL: 18, BE: 16, FR: 27, IT: 27, ES: 24, PT: 25, DK: 18, SE: 24, NO: 15, FI: 18, PL: 28, CZ: 24, SK: 24, HU: 28, GB: 22, IE: 22, GR: 27, HR: 21, SI: 19, RO: 24, BG: 22, EE: 20, LV: 21, LT: 20, MT: 31, CY: 28, IS: 26, MC: 27, SM: 27, TR: 26, RS: 22, UA: 29 };
function ibanLang(s: string): string { const n = IBAN_LAENGE[s.slice(0, 2)]; return n && s.length >= n ? s.slice(0, n) : ""; }
/** Kontoauszug, Girokonto, Rechnungsabschluss und Gehaltsabrechnung haben nie eine Frist (Klaus' Regel, 24.12.2026) – ein Datum darin ist ein Buchungs-, Abschluss-
 *  oder Eintrittsdatum. Mahnung, Rechnung, Kündigung, Bescheid … sind nie gemeint, auch wenn sie ein Konto nennen. */
export function nieFrist(art: string | undefined, text: string): boolean {
  if ((globalThis as { __nieFristAlt?: boolean }).__nieFristAlt) return false;
  const a = (art || "").trim();
  if (/kontoauszug|(?:gehalts|lohn|entgelt|verdienst|bezüge)[- ]?abrechnung/i.test(a)) return true;
  if (a && !/^(?:abrechnung|bescheinigung|brief|unklar|unbekannt)$/i.test(a)) return false;
  if (/^(?:abrechnung|unklar|unbekannt)?$/i.test(a) && istGehaltsabrechnung(text)) return true;
  return /^[ \t]*(?:(?:rechnungs|konto)abschluss|abschluss (?:ihres )?(?:giro)?kontos?|kontoauszug|girokonto(?=[ \t]*(?:$|nr|nummer|[:\d])))(?!\p{L})/imu.test(text.split(/\r?\n/).slice(0, 12).join("\n"));
}
/** IBAN mit höchstens EINEM Lesefehler (O/0, I/1, S/5, B/8 …) über die Prüfziffer berichtigen; eindeutig oder null. */
export function ibanBerichtigen(roh: string): string | null {
  const s = ibanLang(roh.replace(/\s/g, "").toUpperCase()); if (!s) return null;
  if (ibanGueltig(s)) return s;
  const treffer = new Set<string>();
  for (let i = 2; i < s.length; i++) for (const e of VERWECHSEL[s[i]] || []) { const t = s.slice(0, i) + e + s.slice(i + 1); if (ibanGueltig(t)) treffer.add(t); }
  return treffer.size === 1 ? [...treffer][0] : null;
}
/** Konto-Kennung eines Kontoauszugs aus dem Kopf (Zeilen vor der ersten Buchung): IBAN, sonst Kontonummer + BLZ, sonst Kontonummer mit Feldwort.
 *  Deutsche IBAN und Kontonummer + BLZ ergeben dieselbe Kennung („DE|BLZ|Konto“). */
export function kontoKennung(text: string): Kennung | null {
  const kopf: string[] = [];
  for (const z of text.split(/\r?\n/)) { if (BUCHUNG.test(z) && kopf.length > 2) break; kopf.push(z); if (kopf.length > 40) break; }
  const k = kopf.join("\n");
  for (const m of k.matchAll(/IBAN[ \t]*:?[ \t]*([A-Z]{2} ?\d{2}(?: ?[A-Z0-9]{2,4}){3,8})/gi)) {
    const iban = ibanBerichtigen(m[1]);
    if (!iban || (iban.startsWith("DE") && !/^DE\d{20}$/.test(iban))) continue;
    if (iban.startsWith("DE") && iban.length === 22) return { art: "Konto", wert: `DE|${iban.slice(4, 12)}|${iban.slice(12).replace(/^0+/, "")}` };
    return { art: "Konto", wert: iban };
  }
  const blz = /\b(?:BLZ|Bankleitzahl)\s*:?\s*(\d{3}\s?\d{3}\s?\d{2})\b/i.exec(k)?.[1]?.replace(/\s/g, "");
  const nr = /\b(?:Konto(?:-?nr\.?|nummer)?|Kto\.?(?:-?Nr\.?)?)\s*:?\s*(\d[\d ]{3,12}\d)\b/i.exec(k)?.[1]?.replace(/\s/g, "");
  if (nr && blz) return { art: "Konto", wert: `DE|${blz}|${nr.replace(/^0+/, "")}` };
  if (nr) return { art: "Konto", wert: `NR|${nr.replace(/^0+/, "")}` };
  return null;
}
/** „Kontoinhaber: Vorname Nachname“ im Kopf eines Kontoauszugs (Wörter mit genau einem Leerzeichen – zwei Leerzeichen sind schon die nächste Spalte). */
export function kontoinhaber(text: string): string | null {
  const m = /Konto(?:inhaber(?:in)?|inh\.)[ \t]*:?[ \t]*([A-ZÄÖÜ][\p{L}'-]+(?: [A-ZÄÖÜ][\p{L}'-]+){1,3})/u.exec(text.split(/\r?\n/).slice(0, 40).join("\n"));
  return m ? m[1].trim() : null;
}

// ---------- Bank als Absender ----------
/** Bankwort im Namen („Beispielbank Musterhausen eG“, „Kreissparkasse …“, „Volksbank …“, „Postbank“, „ING“ …). */
export const BANKWORT = /(?<!\p{L})(?:\p{L}*(?:bank|kasse)|raiffeisen\p{L}*|postbank|comdirect|consorsbank|norisbank|targobank|santander|unicredit|ing(?:-diba)?|dkb|n26)(?![\p{L}])/iu;
const KEIN_NAME = /\b(?:iban|bic|blz|bankleitzahl|konto(?:nummer|-?nr|stand|inhaber|auszug)?|kto|saldo|seite|blatt|auszug|datum|wert|vorgang|betrag|eur\b|telefon|tel\.|fax|e-?mail|www\.|https?:|ust-?id|steuer|amtsgericht|handelsregister|vorstand|aufsichtsrat|filiale|geschäftsstelle|überweisung|lastschrift|gutschrift|dauerauftrag|kartenzahlung)/i;
/** Name einer Bank aus einer Zeile: der Teil vor „Kontoauszug“, „ · “, „, “, „ | “ oder zwei Leerzeichen, mit Bankwort, ohne Feldwörter. */
function bankAusZeile(z: string): string | null {
  for (const roh of z.replace(/\s+(?:konto)?auszug\b.*$/i, "").split(/\s{2,}|\s[·|•–—-]\s|,\s/)) {
    const teil = roh.trim().replace(/^[-–—·|•\s]+|[-–—·|•.:;\s]+$/g, "");
    if (!teil || teil.length < 3 || teil.length > 60 || /\d{4,}/.test(teil) || !BANKWORT.test(teil)) continue;
    const vorBank = teil.split(BANKWORT)[0] || "";
    if (KEIN_NAME.test(vorBank) || /^(?:herrn?|frau|firma)\b/i.test(teil)) continue;
    // Kassen, die keine Bank sind (Geschäfts-/Hand-/Portokasse, Kranken-/Pflege-/Familien-/Stadtkasse …)
    if (/(?:gesch(?:ä|ae)fts|hand|porto|kaffee|bar|laden|registrier|tages|kranken|pflege|ersatz|familien|stadt|kreis|bundes|landes|gemeinde|amts|gerichts|sterbe|unterst(?:ü|ue)tzungs)kasse/i.test(teil)) continue;
    // nur ein Bankwort ohne Großbuchstaben vorn ist kein Name („über die bank“)
    if (!/^[A-ZÄÖÜ0-9]/.test(teil)) continue;
    return teil;
  }
  return null;
}
/** Die Bank eines Kontoauszugs: erst der Kopf (Zeilen vor der ersten Buchung, höchstens 12), dann der Fuß (letzte 8 Zeilen ohne Buchung),
 *  sonst die Bankleitzahl der eigenen Konto-Kennung (nur eindeutig). Gegenkonten in Buchungszeilen zählen nie. */
export function bankImKontoauszug(text: string): { name: string; grund: string } | null {
  const zeilen = (text || "").replace(/\r/g, "").split("\n").map((z) => z.trim()).filter(Boolean);
  const kopf: string[] = [];
  for (const z of zeilen) { if (BUCHUNG.test(z)) break; kopf.push(z); if (kopf.length >= 12) break; }
  for (const z of kopf) { const b = bankAusZeile(z); if (b) return { name: b, grund: `Bank im Kopf des Kontoauszugs („${z.slice(0, 60)}“)` }; }
  const fuss = zeilen.filter((z) => !BUCHUNG.test(z)).slice(-8);
  for (const z of fuss) { const b = bankAusZeile(z); if (b) return { name: b, grund: `Bank im Fuß des Kontoauszugs („${z.slice(0, 60)}“)` }; }
  const k = kontoKennung(text), blz = k?.wert.startsWith("DE|") ? k.wert.split("|")[1] : "";
  const bank = blz ? bankAusBlz(blz) : null;
  if (bank?.eindeutig) return { name: bank.name, grund: `Bank aus der Bankleitzahl ${blzSchreibweise(blz)} (Verzeichnis der Bundesbank)` };
  return null;
}

// ---------- Zeitraum ----------
const DAT = /(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})\b/;
const iso = (t: string, m: string, j: string) => `${j.length === 2 ? (Number(j) > 50 ? "19" : "20") + j : j}-${m.padStart(2, "0")}-${t.padStart(2, "0")}`;
/** Gedruckter Zeitraum eines Kontoauszugs im Kopf: „vom 01.08.2026 bis 31.08.2026“, „Zeitraum: 01.08.2026 – 31.08.2026“, „01.08.2026 - 31.08.2026“.
 *  Nur was gedruckt ist – kein Raten aus den Buchungen. */
export function zeitraumImKontoauszug(text: string): { von: string; bis: string; grund: string } | null {
  const kopf: string[] = [];
  for (const z of (text || "").replace(/\r/g, "").split("\n")) { if (BUCHUNG.test(z) && kopf.length > 2) break; kopf.push(z); if (kopf.length > 40) break; }
  const re = new RegExp(`(?:vom|zeitraum|von)?\\s*:?\\s*${DAT.source}\\s*(?:bis(?:\\s+zum)?|[–—-])\\s*${DAT.source}`, "i");
  for (const z of kopf) {
    const m = re.exec(z); if (!m) continue;
    const von = iso(m[1], m[2], m[3]), bis = iso(m[4], m[5], m[6]);
    if (von <= bis) return { von, bis, grund: `„${z.trim().slice(0, 60)}“` };
  }
  return null;
}

// ---------- Kontoinhaber ----------
const nurBuchstaben = (s: string) => s.toLowerCase().normalize("NFC").replace(/[^a-zäöüß]/g, "");
/** Ist `wert` der Kontoinhaber (Feld „Kontoinhaber:“, Name im Anschriftfeld, „Herrn/Frau …“) oder dein Name? Beim Kontoauszug nie der Absender –
 *  gilt für die Siebe, den KI-Plan und den Vorbild-Abgleich (2.28.131). */
export function istKontoinhaber(wert: string, text: string): boolean {
  if (!wert) return false;
  if (istEigenerName(wert, text)) return true;
  const w = nurBuchstaben(wert.replace(/^(?:herrn?|frau)\s+/i, "")); if (w.length < 5) return false;
  return [kontoinhaber(text), ...anschriftfeldZeilen(text), ...empfaengerImText(text)].some((n) => { const x = n ? nurBuchstaben(n.replace(/^(?:herrn?|frau)\s+/i, "")) : ""; return x.length >= 5 && (x === w || x.includes(w) || w.includes(x)); });
}
/** Beim Kontoauszug: ein Absender von außen (KI-Plan, Vorbild), der der Kontoinhaber ist, wird nicht übernommen – statt dessen die Bank (oder nichts). */
export function absenderFuerKontoauszug(wert: string | undefined, text: string, art: string | undefined): { wert: string; grund: string } | null | undefined {
  if (!wert || !/kontoauszug/i.test(art || "") || (globalThis as { __kontoauszugAlt?: boolean }).__kontoauszugAlt || !istKontoinhaber(wert, text)) return undefined; // undefined = Wert passt
  const b = bankImKontoauszug(text);
  return b ? { wert: b.name, grund: `${b.grund} – „${wert}“ ist der Kontoinhaber, nicht der Absender` } : null; // null = nicht übernehmen
}
