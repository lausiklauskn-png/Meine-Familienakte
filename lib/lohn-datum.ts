/**
 * 2.28.169 (mehrere Gehaltsabrechnungen verschiedener Monate trugen alle dasselbe alte Datum): bei Lohn-, Gehalts-, Bezüge- und Rentenabrechnungen zählt der Abrechnungsmonat. Monat und Datum liest
 * der gemeinsame Sortier-Kern (`lohnDatum` in lib/sortierkern/gehalt.ts, Quelle Datei-Organizer); die eigene Rechnung, mit der es hier begann, ist weg: an 11.400 erfundenen Blättern las der Kern
 * 2.905 richtig, die sie nicht konnte. Hier steht nur, was die Akte daraus macht.
 * Tag: der genannte Abrechnungs- oder Zahltag, wenn er in diesem Monat liegt, sonst der letzte Tag des Monats. Ohne Oberfläche, ohne Speicher. Gegenprobe-Schalter `__lohnDatumAlt` (im Kern).
 */
import { istEchteAbrechnung, lohnDatum as kernDatum, nebenPapier, nurNieDatum, type LohnDatum } from "./sortierkern/gehalt.ts";
export { nurNieDatum };
export type { LohnDatum };

const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
export const monatWort = (iso: string) => `${MONATE[Number(iso.slice(5, 7)) - 1] || ""} ${iso.slice(0, 4)}`;
/** Die Überschrift der Abrechnung als ganze Zeile: „Lohnabrechnung 07/2018“, „Abrechnung der Brutto/Netto-Bezüge für März 2024“, „Entgeltabrechnung Nr. 3“ */
const KOPFZEILE = /^\W*(?:(?:lohn|gehalts|entgelt|verdienst|vergütungs|bez(?:ü|ue|u)ge)-?\s?abrechnung|lohn-?\s?(?:und|\/|&)\s?gehaltsabrechnung|abrechnung\s+der\s+(?:brutto|bez)[\p{L}/\s-]{2,24}?)(?:\s+(?:für|nr\.?\s?\d{1,3}|(?:den\s+)?monat))*(?:\s+(?:\p{L}{3,9}\.?\s+(?:19|20)\d{2}|\d{1,2}\s?[./]\s?(?:19|20)\d{2}|(?:19|20)\d{4}))?\W*$/iu;
/** Trägt das Blatt diese Überschrift selbst? Nicht in einer Liste verlangter Papiere („es fehlen: … Personalausweis“) und nicht im Satz („danke für Ihre Gehaltsabrechnung“). Enger als
 *  `traegtLohnUeberschrift` im Kern: die nimmt auch Briefe der Bank, die sich für eine bedanken. */
export function eigeneUeberschrift(text: string): boolean {
  const z = text.split("\n").filter((x) => x.trim()).slice(0, 25);
  return z.some((x, i) => KOPFZEILE.test(x) && !/^\s*(?:[-–•*·☐]|\d{1,2}[.)]\s)/.test(x) && !nebenPapier(z, i) && !z.slice(Math.max(0, i - 3), i).some((y) => /:\s*$|(?:fehl|benötig|unterlagen|reichen|anlagen?)\b/i.test(y)));
}
/** Eigene Überschrift und Beträge: eine Abrechnung, auch wenn der Kern ihre Lohnzeilen nicht lesen kann (Spalten untereinander, Arbeitgeberdarlehen) */
export const klarUeberschrieben = (text: string) => (text.match(/\d[.,]\d{2}(?![.\d])/g) || []).length >= 4 && eigeneUeberschrift(text);
/** Datum einer Lohn-, Gehalts-, Bezüge- oder Rentenabrechnung; null = keine Abrechnung (dann gilt alles wie bisher). Eine Abrechnung, auf der kein Monat zu lesen ist, bekommt kein Datum: das erste
 *  auf dem Blatt ist fast immer der Eintritt. */
export function lohnDatum(text: string, o: { art?: string | null } = {}): LohnDatum | null {
  return kernDatum(text, o) || (!(globalThis as { __lohnDatumAlt?: boolean }).__lohnDatumAlt && text && !/^\s*(?:betreff|gesendet)\s*:/im.test(text) && eigeneUeberschrift(text) && (istEchteAbrechnung(text) || klarUeberschrieben(text)) ? { datum: null, monat: null, stelle: "" } : null);
}
const JJ = (j: string) => (j.length === 4 ? j : `${Number(j) <= (new Date().getFullYear() % 100) + 1 ? 20 : 19}${j}`), zwei = (s: string) => s.padStart(2, "0");
/** Steht dieser Tag irgendwo im Text („05.06.1980“, „5.6.80“, „1980-06-05“, „5. Juni 1980“)? */
export function tagImText(text: string, iso: string): boolean {
  for (const m of text.matchAll(/(?<!\d)(\d{1,2})\s?[./-]\s?(\d{1,2})\s?[./-]\s?(\d{4}|\d{2})(?!\d)/g)) if (`${JJ(m[3])}-${zwei(m[2])}-${zwei(m[1])}` === iso || `${JJ(m[3])}-${zwei(m[1])}-${zwei(m[2])}` === iso && m[0].includes("/")) return true;
  if (new RegExp(`(?<!\\d)${iso}(?!\\d)`).test(text)) return true;
  const [j, m, t] = iso.split("-"); return new RegExp(`(?<!\\d)0?${Number(t)}\\.?\\s*${(MONATE[Number(m) - 1] || "").slice(0, 3).replace("ä", "[äa]")}\\p{L}*\\.?\\s*${j}(?!\\d)`, "iu").test(text);
}
/** Ergebnis des Briefkopf-Lesers mit dem berichtigten Datum – sonst stünde der Eintritt im Titel „Brief von …, 01.04.2015“. */
export function mitLohnKopf<T>(kopf: T, text: string): T {
  const l = lohnDatum(text); if (!kopf || typeof kopf !== "object") return kopf;
  const da = (kopf as { datum?: { wert?: unknown } | null }).datum?.wert; if (!l) return typeof da === "string" && nurNieDatum(text, da) && istEchteAbrechnung(text) ? { ...kopf, datum: null } : kopf;
  return { ...kopf, datum: l.datum ? { ...((kopf as { datum?: object | null }).datum || {}), wert: l.datum, fund: l.stelle } : null };
}
const tag = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
/** Titel mit dem neuen Datum an derselben Stelle; trug er das alte nicht, null. Eine „…abrechnung“ nennt den Monat, alles andere den Tag. */
export function titelMitDatum(titel: string, alt: string, neu: string): string | null {
  const wort = /^(?:[\p{L} -]*abrechnung|bezügemitteilung)(?= ·|$)/iu.test(titel); let t = titel.split(tag(alt)).join(wort ? monatWort(neu) : tag(neu));
  t = t.split(monatWort(alt)).join(monatWort(neu)); return t === titel ? null : t;
}
