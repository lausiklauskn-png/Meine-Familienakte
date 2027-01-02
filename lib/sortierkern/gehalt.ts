/**
 * Gehaltsabrechnung lesen (Aufbau wie in üblichen Lohnprogrammen, z. B. „Abrechnung der Brutto/Netto-Bezüge“).
 * Reine Rechnung auf dem Text (PDF-Textebene oder Texterkennung). Unsicher heißt leer, nie geraten.
 * Liefert, was für Familienakte und Haushaltsbuch zählt: Zeitraum, Brutto, Netto, Auszahlung, Steuern, Sozialversicherung,
 * Steuerklasse, Steuer-ID, SV-Nummer, Krankenkasse und die einzelnen Bezüge (Gehalt, Provision, Zuschläge …).
 */
import { betragFunde, textFunde } from "./betraege.ts";
export type GehaltPosten = { bezeichnung: string; betrag: string };
export type Gehalt = {
  zeitraum?: string; brutto?: string; netto?: string; auszahlung?: string; lohnsteuer?: string; kirchensteuer?: string; soli?: string;
  kv?: string; rv?: string; av?: string; pv?: string; steuerklasse?: string; steuerId?: string; svNummer?: string; krankenkasse?: string;
  personalNr?: string; bezuege: GehaltPosten[];
};

const MON = ["januar", "februar", "märz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember"];
// 0.4.64: der Betrag kommt immer aus dem EINEN Leser (lib/betraege.ts); was dort unsicher ist, bleibt hier leer
const zeile = (t: string, wort: string) => {
  const re = new RegExp(`^\\s*(?:\\d{3,4}\\s+)?${wort}`, "i");
  const zeilen = t.split("\n"), alle = textFunde(t);
  for (let i = 0; i < zeilen.length; i++) {
    const z = zeilen[i], m = re.exec(z); if (!m) continue;
    const f = alle.filter((x) => x.zeile === i).find((x) => x.index >= m[0].length && !x.ohneCent); if (!f || !/^[^\d]{0,40}$/.test(z.slice(m[0].length, f.index))) continue;
    return f.sicher ? f.text : undefined;
  }
  return undefined;
};

const LOHN_TITEL = /(?:lohn|gehalts|entgelt|bezüge|bezuege|verdienst)[\p{L}]*\s*-?\s*(?:ab|be)rechnung|verdienst(?:bescheinigung|nachweis)|abrechnung der (?:brutto|bezüge|lohn|gehalts)/iu;
const DARLEHEN_TITEL = /^(?:[\p{L}-]+\s+){0,2}[\p{L}-]*(?:darlehens?|kredit|finanzierungs?)[\s-]*(?:vertrag|antrag|angebot|zusage|bestätigung|kündigung|abrechnung)/iu;
/** Darlehensvertrag, Kreditantrag und Ähnliches am Zeilenanfang der ersten Zeilen – die Überschrift, nicht ein Wort im Satz. */
export const darlehenTitel = (text: string): string | null => { for (const z of text.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 10)) { const m = DARLEHEN_TITEL.exec(z); if (m && !/\b(bitte|senden|reichen|legen|ihre?n?)\b/i.test(m[0])) return m[0]; } return null; };
/** 0.4.68 (Klaus 30.12.2026: Darlehensvertrag stand als „Gehaltsabrechnung“ da): Banken fragen nach Gehalt, Netto und Versicherung, Rentenbescheide nennen Brutto, Netto und Beiträge.
 *  Die Überschrift entscheidet; fehlt sie, zählen Wörter, die nur in Darlehen stehen (Zins, Darlehensnehmer) – ein Arbeitgeberdarlehen auf der Abrechnung hat sie nicht. */
export function nieLohn(text: string): boolean {
  if ((globalThis as { __artLohnAlt?: boolean }).__artLohnAlt) return false;
  const zeilen = text.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 12), titel = zeilen.findIndex((z, i) => LOHN_TITEL.test(z) && !/\b(bitte|letzten?|senden|reichen|legen|vorlage|prüfung)\b/i.test(z) && !(!echtAlt() && inAufzaehlung(zeilen, i)));
  if (darlehenTitel(text)) return true; if (titel >= 0) return false;
  if (zeilen.some((z) => z.length <= 80 && /^(?:[\p{L}-]+\s+){0,2}[\p{L}-]*bescheid\b/iu.test(z))) return true;
  if (!echtAlt() && kreditBrief(text)) return true;
  const t = text.toLowerCase(), nurKredit = /(?:effektiver?|gebundener)\s+(?:jahreszins|sollzins)|sollzins|darlehensnehmer|kreditnehmer|nettodarlehen/.test(t);
  return nurKredit && [/darlehen|kredit/, /tilgung/, /\braten?\b|ratenzahlung/, /jahreszins/, /sollzins/, /restschuld/, /(?:darlehens|kredit)(?:nehmer|betrag|summe)/].filter((r) => r.test(t)).length >= 3;
}

// ---------- Ist das Blatt selbst eine Abrechnung? (0.4.69) ----------
/** Gegenprobe-Schalter: Stand vor „nur erwähnt“ */
const echtAlt = () => !!(globalThis as { __echteLohnAlt?: boolean }).__echteLohnAlt;
const LOHN_PAPIER = /(?:gehalts|lohn|entgelt|verdienst|bezüge|lohn- und gehalts)-?\s?(?:abrechnung(?:en)?|nachweise?|bescheinigung(?:en)?|zettel)/iu;
/** Andere Papiere, die Banken, Ämter und Vermieter in derselben Liste nennen */
const ANDERES_PAPIER = /personalausweis|reisepass|kontoausz[uü]g|selbstauskunft|schufa|arbeitsvertrag|mietvertrag|steuerbescheid|lohnsteuerbescheinigung|meldebescheinigung|mietschuldenfreiheit|nachweise?\b|\bkopien?\b|kündigung|geburtsurkunde|vollmacht|grundbuch|exposé|ausweis\b|antrag\b|formular/iu;
const ANFORDERN = /anlagen?\b|unterlagen|bitte|benötig|brauchen|(?:ein|nach|vor)(?:zu)?reichen|reichen sie|beifügen|beigefügt|beilegen|vorlegen|vorzulegen|(?:zurück|zu|über|ein)?senden|schicken|hochladen|mitbringen|folgende|checkliste|erforderlich|fehl(?:t|en)\b|nachweis|letzten?\b|\bder (?:letzten|vergangenen)/iu;
/** Steht diese Zeile in einer Liste verlangter oder beigelegter Papiere? Aufzählungszeichen, eine Anforderung in den Zeilen davor oder ein anderes Papier gleich daneben. */
function inAufzaehlung(z: string[], i: number): boolean {
  if (/^\s*(?:[-–•*·☐□○▢✓xX]\s|\[\s?[xX]?\s?\]|\d{1,2}[.)]\s|[a-h]\)\s)/.test(z[i]) || ANFORDERN.test(z[i]) || ANDERES_PAPIER.test(z[i].replace(LOHN_PAPIER, " "))) return true;
  const betrag = (x?: string) => !!x && GELD.test(x);
  for (let k = i - 1; k >= 0 && k >= i - 5; k--) { if (betrag(z[k])) break; if (/(?:anlagen?|unterlagen|nachweise|checkliste|folgende\w*|benötig\w*|(?:ein|nach)(?:zu)?reichen|beifügen|vorlegen)\b[^.]{0,40}:?\s*$/iu.test(z[k])) return true; }
  if (/^\s*(?:fehl(?:t|en)|brauchen|benötigen|bitte\b.*\b(?:einreichen|senden|schicken|abgeben|vorlegen|nachreichen|beifügen|beilegen|mitbringen)|liegt|einreichen|vorlegen|nachreichen)\b/i.test(z[i + 1] || "")) return true;
  if (new RegExp(`(?<![\\p{L}])(?:nach|laut|gemäß|lt\\.?|ihrer|seiner|deiner|einer|jeder|nächsten)\\s+(?:\\p{L}+\\s+)?${LOHN_PAPIER.source}`, "iu").test(z[i])) return true; // „berechnet nach Ihrer Entgeltabrechnung April“
  return nebenPapier(z, i);
}
/** Gleich darüber oder darunter steht ein anderes Papier als eigener Listenpunkt (Personalausweis, Kontoauszüge, Gehaltsabrechnungen …). */
export function nebenPapier(z: string[], i: number): boolean {
  for (const k of [i - 1, i + 1, i + 2]) if (z[k] && z[k].length <= 70 && !GELD.test(z[k]) && /^\W*(?:\p{L}+\s+){0,2}(?:(?:gehalts|lohn|entgelt)abrechnungen|personalausweis|reisepass|kontoauszüge|selbstauskunft|schufa|arbeitsvertrag|mietvertrag|steuerbescheid|mietschuldenfreiheit|kündigung)/iu.test(z[k])) return true;
  return false;
}
/** Ein Geldbetrag, kein Prozentsatz: „3.200,00“, „3,200.00“, mit Lesefehlern „2.23O,00“ */
const GELD = /(?<![\d.,])\d[\dOo]{0,2}(?:[., ]?[\dOo]{3})*\s?[.,]\s?[\dOo]{2}(?![\d])(?!\s?%)(?!\.\d)/;
const LOHN_ZEILEN: RegExp[] = [
  /br[uü]tt[o0]|\bbrut\b|gr[o0]ss\s+(?:pay|earnings)|^\s*gross\b/i, /nett[o0]|net\s+pay|^\s*net\b/i, /l[o0]h[nr]\s?-?steuer(?!-?\s?(?:klasse|karte|besch|id))|\bLSt\b|kirchenst|solidarit|steuerrechtl|income\s+tax|federal\s+tax|\bPAYE\b|\btax\b/i,
  /(?:k[rn]a[nr]ke[nr]|re[nr]te[nr]|pflege|arbeitsl(?:ose[nr])?|s[o0]zial)[-.\s]?vers|\b[KRAP]V\b|\bSV\b|SV-?(?:rechtl|beitr|anteil)|national\s+insurance|social\s+security/i, /ausz[ao]hl|[uü]berweis|zahlbetrag|ausgezahlt|amount\s+paid/i,
  /grund(?:gehalt|lohn|verg)|stundenlohn|monatslohn|monatsgehalt|festlohn|aushilfslohn|tarifgehalt|tabellenentgelt|ausbildungsverg|vergütung|arbeitsentgelt|^\s*(?:\d{3,4}\s+)?(?:gehalt|lohn|entgelt)\b/i,
];
/** Wie viele verschiedene Lohnzeilen (Brutto, Netto, Steuer, Sozialversicherung, Auszahlung, Grundlohn) wirklich einen Betrag tragen – in der Zeile, direkt darunter oder
 *  spaltenweise gelesen (erst alle Bezeichnungen, dann alle Beträge). */
function lohnZeilen(z: string[]): boolean[] {
  const nurBetrag = (x?: string) => !!x && /^\s*[-+]?[\dOo.,\s]+(?:EUR|€|DM)?\s*$/i.test(x) && GELD.test(x), spalte = new Set<number>();
  for (let i = 0; i < z.length; i++) if (nurBetrag(z[i]) && !nurBetrag(z[i - 1])) { let n = 1; while (nurBetrag(z[i + n])) n++; if (n >= 3) for (let k = i - 1; k >= 0 && k >= i - n && !GELD.test(z[k]); k--) spalte.add(k); }
  return LOHN_ZEILEN.map((r) => z.some((x, i) => { if (!r.test(x) || /anmeldung|beitragsnachweis|honorar/i.test(x)) return false; return GELD.test(x) || spalte.has(i) || ( /^\s*[-+]?\d/.test(z[i + 1] || "") && GELD.test(z[i + 1])); }));
}
/** „Abrechnungsnummer“, „Abrechnungsbetrag“ und „Gehaltsabrechnung Nr. 5“ sind keine Rechnung */
const RECHNUNG_TITEL = /^\s*(?:rechnung|invoice)\b|(?<!ab)rechnung\s*(?:nr|nummer|-nr)|(?<!ab)rechnungsnummer|(?<!ab)rechnungsbetrag/im;
const STEUER_AUSWEIS = /(?<![\p{L}])(?:umsatzsteuer|ust|mwst)\.?\s+\d|\d\s?%\s*(?:umsatzsteuer|ust|mwst)/iu;
/** Das Lohnbüro stellt Lohnabrechnungen in Rechnung. Ein Umsatzsteuersatz allein zählt nicht, wenn das Blatt selbst Überschrift, Lohnsteuer und Sozialversicherung mit Beträgen trägt (Firmenwagen, Reisekosten). */
const lohnRechnung = (text: string, z = zeilenVon(text)): boolean => { if (RECHNUNG_TITEL.test(text)) return true; if (!STEUER_AUSWEIS.test(text)) return false; const an = lohnZeilen(z); return /honorar|nettobetrag|endbetrag|zahlbar|zu zahlen|je (?:abrechnung|arbeitnehmer)/i.test(text) || !((an[2] && an[3] || an.filter(Boolean).length >= 5) && blattUeberschrift(z) >= 0); };
const BRIEF_FORM = /sehr geehrte|^\s*(?:guten tag|hallo|liebe[rs]?)\b|mit freundlichen grüßen|freundliche grüße|viele grüße/im;
/** Ersatzleistungen und Renten nennen Brutto, Netto und Beiträge, sind aber ein Bescheid oder Brief */
const ERSATZ_LEISTUNG = /(?:kranken|eltern|mutterschafts|übergangs|arbeitslosen|verletzten|pflegeunterstützungs|kurzarbeiter|insolvenz)geld|rentenanpassung|rentenbescheid|anpassung ihrer rente|regelentgelt|kontoauszug|kontostand|selbstauskunft|bewilligung/i;
/**
 * Ist dieses Blatt SELBST eine Lohn-, Gehalts-, Bezüge- oder Entgeltabrechnung? (0.4.69, für alle Apps, die den Kern nutzen)
 * Ja nur mit Lohnzeilen, die Beträge tragen: unter einer Überschrift mindestens zwei, ohne Überschrift mindestens vier und kein Brief.
 * Ein Bankbrief, eine Checkliste oder eine Anforderung, die „Gehaltsabrechnung“ nur nennt, ist keine; ebenso Darlehen, Bescheid, Lohnsteuerbescheinigung.
 */
export function istEchteAbrechnung(text: string): boolean {
  if (!text) return false; const alt = `${!!(globalThis as { __artLohnAlt?: boolean }).__artLohnAlt}`;
  if (echtZuletzt?.text !== text || echtZuletzt.alt !== alt) echtZuletzt = { text, alt, w: echtLesen(text) }; return echtZuletzt.w;
}
/** je Lauf fragen Art, Bereich, Datum und Name dasselbe Blatt mehrmals */
let echtZuletzt: { text: string; alt: string; w: boolean } | null = null;
function echtLesen(text: string): boolean {
  if (nieLohn(text) || istLohnsteuerBeleg(text) || istMeldebescheinigung(text)) return false;
  const z = zeilenVon(text), an = lohnZeilen(z), n = an.filter(Boolean).length;
  if (lohnRechnung(text, z)) return false;
  const brief = BRIEF_FORM.test(text), ti = blattUeberschrift(z);
  // „Entgeltabrechnung 08.2026“ als eigene Zeile, Personalnummer und ein Lohnbetrag: eine kurze Abrechnung, auch mit Anrede
  if (ti >= 0 && n >= 1 && monate(z[ti]).length > 0 && z[ti].trim().length <= 70 && z.slice(0, 25).some((x) => /pers(?:onal)?[.\s-]*(?:nr|nummer)/i.test(x))) return true;
  if (ti >= 0) return n >= (/\bihre[rn]?\b/i.test(z[ti]) ? 4 : brief ? 3 : 2) || (n === 1 && !brief && z.slice(0, 40).some((x) => MONAT_ETIKETT.some((r) => r.test(x)) && monate(x, true).length > 0));
  if (n >= 3 && (an[2] || an[3]) && !brief && z.slice(0, 6).some((x) => /(?<![\p{L}])abrechnung\b/iu.test(x) && monate(x).length > 0)) return true; // „Abrechnung 04/2026“, das Lohnwort fehlt
  return n >= 4 && an[0] && (an[2] || an[3]) && (!brief || n >= 5 && an[1] && an[2] && an[3] && z.some((x) => LOHN_PAPIER.test(x) && monate(x).length > 0)) && !ERSATZ_LEISTUNG.test(z.slice(0, 12).join("\n"));
}
/** Zeile der eigenen Überschrift im Kopf („Gehaltsabrechnung März 2026“), -1 = keine – eine Aufzählung oder Anforderung zählt nicht. */
const lohnUeberschrift = (z: string[]) => z.slice(0, 25).findIndex((x, i) => (titelZeile(x) || /abrechnung\b.*(?:geringfügig|minijob|aushilfe)/i.test(x) && !SATZ.test(x)) && !inAufzaehlung(z, i));
/** Wie `lohnUeberschrift`; spaltenweise gelesene Seiten haben die Überschrift manchmal erst ganz am Ende – dort nur als kurze Zeile mit Monat. */
const blattUeberschrift = (z: string[]) => { const k = lohnUeberschrift(z); if (k >= 0) return k; const ab = Math.max(25, z.length - 8), e = z.slice(ab).findIndex((x, i) => x.trim().length <= 60 && titelZeile(x) && [x, z[ab + i + 1] || ""].some((y) => monate(y).length > 0 || zeitraumMonat(y)) && !inAufzaehlung(z, ab + i)); return e < 0 ? -1 : ab + e; };
/** Trägt der Kopf eine eigene Überschrift „Gehaltsabrechnung …“ (nicht in einer Liste, nicht angefordert)? Auch ohne lesbare Beträge. */
export const traegtLohnUeberschrift = (text: string): boolean => lohnUeberschrift(zeilenVon(text)) >= 0;
/** Nennt ein Brief, eine Liste oder ein Kreditpapier eine „Gehaltsabrechnung“ nur, fällt das Wort weg, damit es die Art nicht bestimmt. Steht es als eigene Überschrift da (auch ohne lesbare Beträge), bleibt alles. */
export function lohnErwaehnungWeg(text: string, ganz = text): string {
  if (echtAlt() || !LOHN_PAPIER.test(text) || istEchteAbrechnung(ganz) || istLohnsteuerBeleg(ganz)) return text;
  if (RECHNUNG_TITEL.test(ganz)) return text.replace(new RegExp(`(?:je|pro)\\s+abrechnung|${LOHN_PAPIER.source}`, "giu"), " "); // Lohnbüro: „Rechnungsnummer 4711 … Lohnabrechnung März“ ist eine Rechnung
  if (lohnRechnung(ganz)) return text;
  const z = zeilenVon(ganz); if (!nieLohn(ganz) && lohnUeberschrift(z) >= 0 && (!BRIEF_FORM.test(ganz) || lohnZeilen(z).some(Boolean))) return text;
  return ohneListenpapiere(text).replace(new RegExp(LOHN_PAPIER.source, "giu"), " ");
}
/** In derselben Liste oder Bitte stehen oft Arbeitsvertrag, Kontoauszüge, Steuerbescheid: auch sie sind nicht die Art des Briefes. */
export function ohneListenpapiere(text: string): string {
  const z = text.split("\n"), papier = /(?<![\p{L}])(?:kontoausz[uü]ge?n?|arbeitsvertr[aä]ge?s?|mietvertr[aä]ge?s?|kaufvertr[aä]ge?s?|\p{L}*bescheid(?:e[sn]?)?|(?:lohnsteuer|melde|arbeits|mietschuldenfreiheits)bescheinigung(?:en)?|grundbuchauszug|geburtsurkunde)(?![\p{L}])/giu;
  return z.map((x, i) => (inAufzaehlung(z, i) ? x.replace(papier, " ") : x)).join("\n");
}

const KREDIT_KOPF = /darlehen|(?<![\p{L}])(?:\p{L}+)?kredit(?!karte|orisch|or)|umschuldung|(?:bau|anschluss|immobilien|auto|kauf)?finanzierung|restschuld|ratenschutz|ratenkauf/iu;
/** Ein Brief, dessen Kopf von einem Darlehen handelt (Umschuldung, Finanzierung, Ratenkredit) und der Rate, Laufzeit, Zins oder Darlehensbetrag nennt: das Wort aus dem Kopf, sonst null. */
export function kreditBrief(text: string): string | null {
  const z = text.split("\n").map((x) => x.trim()).filter(Boolean), m = KREDIT_KOPF.exec(z.slice(0, 14).filter((x) => !LOHN_ZEILEN.some((r) => r.test(x) && GELD.test(x))).join("\n")); if (!m) return null;
  const an = lohnZeilen(z); if (an[2] && an[3]) return null; // Lohnsteuer und Sozialversicherung mit Beträgen: eine Abrechnung mit Arbeitgeberdarlehen
  const t = text.toLowerCase(), n = [/darlehens?|kredit(?!karte)/, /\b(?:monats|monatliche\s+|kredit|darlehens)?raten?\b/, /laufzeit/, /tilgung/, /zins/, /restschuld|ablöse/, /(?:darlehens|kredit|finanzierungs)(?:betrag|summe|nehmer|vertrag|antrag)|umschuldung/].filter((r) => r.test(t)).length;
  return n >= 3 ? m[0].trim() : null;
}

/** Nennt Brutto, Netto oder Auszahlung und Beiträge – eine Abrechnung oder ein Brief darüber (Krankengeld, Rentenanpassung): dort gilt die Auszahlung als Betrag. */
export function nenntLohnwerte(text: string): boolean {
  if (nieLohn(text)) return false;
  const t = text.toLowerCase(), kopf = t.split("\n").slice(0, 8).join("\n");
  if (/(kranken|eltern|mutterschafts|übergangs|arbeitslosen)geld/.test(kopf) && /bescheid|bewilligung/.test(kopf) || /\barbeitsvertrag\b|\banstellungsvertrag\b/.test(kopf)) return false;
  return /(brutto|bezüge|entgelt|bruttolohn)/.test(t) && /(netto|auszahlung)/.test(t) && /(lohnsteuer|rentenversicherung|krankenversicherung|sv-nummer|sozialversicherung)/.test(t);
}
/** Ist das eine Gehaltsabrechnung? (Brutto und Netto/Auszahlung und mindestens ein Sozialversicherungs- oder Steuerwort) */
export function istGehaltsabrechnung(text: string): boolean {
  // Prüf-Sitzung 17.12. (Punkt 15): Krankengeld-/Elterngeld-Bescheid und Arbeitsvertrag nennen Brutto/Netto, sind aber keine Abrechnung
  if (echtAlt()) return nenntLohnwerte(text);
  return istEchteAbrechnung(text) && (nenntLohnwerte(text) || !/renten-?\s?abrechnung|pensionsabrechnung|versorgungs(?:abrechnung|bez(?:ü|ue)ge)/i.test(text.slice(0, 1500))); // 0.4.69: das Blatt selbst, nicht ein Brief, der sie nennt
}

/** 0.4.45 (Klaus 17.12.2026, Tablet-Test): Lohnsteuerbescheinigung, Lohnsteuerkarte – eindeutig Lohn und Steuer, nie Rechnung. */
export function istLohnsteuerBeleg(text: string): boolean {
  // nur als Titel (Zeilenanfang) – „bitte senden Sie die Lohnsteuerbescheinigung“ in einem Brief ist keine (Messung 17.12.).
  // Prüf-Sitzung 17.12. (Punkt 14): auch mit Lücken der Texterkennung („beschein igung“) und weiter unten (bis Zeile 15)
  const kopf = text.split("\n").map((z) => z.trim()).filter(Boolean).slice(0, 15);
  return kopf.some((z) => /^(ausdruck der\s+)?(elektronischen?\s+)?lohn\s*steuer\s*-?\s*(b\s*e\s*s\s*c\s*h\s*e\s*i\s*n\s*i\s*g\s*u\s*n\s*g|k\s*a\s*r\s*t\s*e)(?![\p{L}])/iu.test(z) && !/\b(bitte|senden|reichen|fehlt|benötig)/i.test(z));
}
/** 0.4.45 (HS4/Klaus 17.12.): „Meldebescheinigung zur Sozialversicherung“ (Jahresmeldung, Anmeldung …) als Titel in den ersten Zeilen. */
export function istMeldebescheinigung(text: string): boolean {
  const kopf = text.split("\n").map((z) => z.trim()).filter(Boolean).slice(0, 6);
  return kopf.some((z) => /^meldebescheinigung\s+zur\s+sozialversicherung\b/i.test(z) && !/\b(bitte|senden|reichen|fehlt|benötig)/i.test(z));
}
/** Absender einer Meldebescheinigung: der Arbeitgeber (Rechtsform/„Arbeitgeber:“), sonst die Krankenkasse aus dem Kopf. */
export function meldeAbsender(text: string): string | null {
  const ag = arbeitgeberZeile(text); if (ag) return ag;
  const z = text.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 12);
  const kk = z.find((x) => /\b(krankenkasse|AOK|BKK|IKK|DAK|Barmer|Techniker Krankenkasse|Ersatzkasse|Knappschaft)\b/i.test(x) && x.length <= 80 && !/^meldebescheinigung/i.test(x));
  return kk ? kk.replace(/\s+/g, " ").trim() : null;
}
/** Arbeitgeber auf Lohnsteuerbescheinigung/-karte: „Arbeitgeber: …“ oder die erste Zeile mit Rechtsform in den ersten zwölf Zeilen (ohne Finanzamt). */
export function arbeitgeberZeile(text: string): string | null {
  const z = text.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 12);
  const feld = z.map((x) => /\barbeitgeber\s*:\s*(.{3,80}?)(?=\s{2,}|\s*[,;·|]|\s+arbeitnehmer|$)/i.exec(x)?.[1]).find(Boolean);
  const mitForm = feld || z.find((x) => (/\b(gmbh|mbh|gbr)\b/i.test(x) || /\b(AG|KG|OHG|UG|SE|e\.\s?K\.|e\.\s?V\.)(?![\p{L}])/u.test(x)) && !/finanzamt|krankenkasse/i.test(x));
  if (!mitForm) return null;
  // 0.4.69: „Muster GmbH - Ort - Amtsgericht …“ und „Entgeltabrechnung 08/2026 Muster GmbH 5“ – nur die Firma
  return mitForm.replace(/^\W*[\p{L}/-]*abrechnung\s+(?:\d{1,2}[\s/.-]+)?(?:\d{4}\s+)?(?=\p{L})/iu, "").replace(/(\b(?:gmbh|mbh|gbr|AG|KG|OHG|UG|SE|e\.\s?K\.|e\.\s?V\.))\s+[-–—\d].*$/iu, "$1").replace(/^.*?\barbeitgeber\s*:\s*/i, "").split(/\s*[,·|;]\s*|\s{2,}|\s+arbeitnehmer\b/i)[0].replace(/\s+/g, " ").trim().slice(0, 80) || null;
}
/** Wörter, die nur auf Lohn- und Gehaltsunterlagen stehen (nicht „brutto/netto“ allein – die hat jede Rechnung mit Mehrwertsteuer). */
const LOHN_WORT = /\b(lohnsteuer|steuerklasse|sozialversicherung|rentenversicherung|arbeitslosenversicherung|pflegeversicherung|solidarit(ä|ae)tszuschlag|kirchensteuer|arbeitslohn|bruttolohn|nettolohn|bruttoarbeitslohn|monatslohn|stundenlohn|entgelt\w*|gehalt\w*|lohnabrechnung|arbeitgeber\w*|arbeitnehmer\w*|personalnummer|sv-?nummer|kinderfreibetr(a|ä)g\w*)\b/gi;
/** Wie viele verschiedene Lohnwörter im Text stehen. */
export function lohnWoerter(text: string): number {
  return new Set((text.match(LOHN_WORT) || []).map((w) => w.toLowerCase().replace(/ae/g, "ä"))).size;
}
/** Umsatzsteuer, „Rechnung Nr.“, Rechnungsbetrag, zzgl. – dann ist es eine Rechnung, auch mit Lohnwörtern. */
export const hatRechnungsMerkmal = (text: string) => /(umsatzsteuer|\bust\b|\bust[.-]|mwst|mehrwertsteuer|(?<!ab)rechnungsbetrag|(?<!ab)rechnung\s*(nr|nummer|-nr)|zzgl\.?)/i.test(text);
/** Was der Kern sonst „Rechnung“ nennen würde, ist mit mindestens zwei Lohnwörtern eine Gehaltsabrechnung (Texterkennung mit Lücken, kein „Netto“).
 *  Nur als Korrektur einer „Rechnung“ – Steuerbescheide, Arbeitsverträge, Rentenbescheide tragen dieselben Wörter (Messung 17.12.). */
export function rechnungIstLohn(text: string): boolean {
  // Rechnungsmerkmale (Umsatzsteuer, „Rechnung Nr.“, Rechnungsbetrag) gehen vor: ein Lohnbüro oder eine Steuerkanzlei stellt Lohnabrechnungen in Rechnung
  if (hatRechnungsMerkmal(text) || nieLohn(text)) return false;
  return lohnWoerter(text) >= 2 && /\b(lohnsteuer|steuerklasse|monatslohn|stundenlohn|bruttolohn|nettolohn|gehalt\b|gehaltsabrechnung|lohnabrechnung|entgeltabrechnung)\b/i.test(text);
}

// ---------- Datum einer Abrechnung (0.4.69) ----------
/** 0.4.69 (Abrechnungen verschiedener Monate trugen dasselbe alte Datum): bei Lohn-, Gehalts-, Bezüge- und Rentenabrechnungen zählt der Abrechnungsmonat.
 *  Ursache: gelesen wurden nur „März 2024“ und „Abrechnungszeitraum 03.2024“, sonst der erste Monat bzw. das erste Datum im Text – der Eintritt, die Geburt, „gültig ab“.
 *  Tag: der genannte Zahl- oder Abrechnungstag, wenn er in diesem Monat liegt, sonst der letzte Tag des Monats. Keine Abrechnung = null, dann gilt alles wie bisher.
 *  Regel zuerst in der Familienakte gebaut (lib/lohn-datum.ts, 2.28.169); ab hier ist dieser Kern die Quelle. Gegenprobe-Schalter `__lohnDatumAlt`. */
export type LohnDatum = { /** JJJJ-MM-TT, null = Abrechnung ohne lesbaren Monat und ohne brauchbares Datum */ datum: string | null; /** JJJJ-MM */ monat: string | null; /** die Zeile, aus der es kommt */ stelle: string };
const lohnDatumAlt = () => !!(globalThis as { __lohnDatumAlt?: boolean }).__lohnDatumAlt;
const zwei = (n: number) => String(n).padStart(2, "0");
/** Letzter Tag eines Monats („2024-02“ → „2024-02-29“). */
export const monatsLetzter = (m: string) => `${m}-${zwei(new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).getUTCDate())}`;
const jahrVoll = (r: string) => { const n = Number(r); return r.length === 4 ? n : (n <= (new Date().getFullYear() % 100) + 1 ? 2000 : 1900) + n; };

// ---------- Schreibfehler der Texterkennung ----------
/** Ziffern, die in einer Zahl als Buchstabe gelesen wurden: „O3/2O24“, „0l.03.2024“ */
const ziffernGerade = (z: string) => z.replace(/(?<![\p{L}])[\dOoIl|S]+(?:[./-][\dOoIl|S]+)+(?![\p{L}])|(?<![\p{L}\d])[12][\dOo]{3}(?![\p{L}\d])/gu, (t) => (/\d/.test(t) ? t.replace(/[Oo]/g, "0").replace(/[Il|]/g, "1").replace(/S/g, "5") : t));
/** Buchstaben auf eine Form: ohne Akzente, 0→o, 1/l/|→i, 5→s, 8→b */
const falten = (w: string) => w.toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/0/g, "o").replace(/[1l|!]/g, "i").replace(/5/g, "s").replace(/8/g, "b");
/** Kommt `wort` in `text` mit höchstens `fehler` falschen, fehlenden oder zusätzlichen Zeichen vor? */
function etwa(text: string, wort: string, fehler: number): boolean {
  if (text.includes(wort)) return true; if (!fehler) return false;
  // mit höchstens n Fehlern ist mindestens eines von n + 1 Stücken des Wortes fehlerfrei da – das spart bei 2000 Unterlagen fast alle Rechnungen
  const teil = Math.floor(wort.length / (fehler + 1)); if (!Array.from({ length: fehler + 1 }, (_, i) => wort.slice(i * teil, i === fehler ? undefined : (i + 1) * teil)).some((x) => text.includes(x))) return false;
  let v = Array.from({ length: wort.length + 1 }, (_, i) => i);
  for (const c of text) { const n = [0]; for (let i = 1; i <= wort.length; i++) n[i] = Math.min(v[i] + 1, n[i - 1] + 1, v[i - 1] + (wort[i - 1] === c ? 0 : 1)); if (n[wort.length] <= fehler) return true; v = n; }
  return false;
}
const MONAT_FORMEN: Array<[string, number]> = ([["januar", 1], ["jan", 1], ["janner", 1], ["january", 1], ["februar", 2], ["feb", 2], ["februari", 2], ["february", 2], ["marz", 3], ["maerz", 3], ["mrz", 3], ["mar", 3], ["march", 3], ["april", 4], ["apr", 4], ["mai", 5], ["may", 5], ["juni", 6], ["jun", 6], ["june", 6],
  ["juli", 7], ["jul", 7], ["july", 7], ["august", 8], ["aug", 8], ["september", 9], ["sept", 9], ["sep", 9], ["oktober", 10], ["okt", 10], ["october", 10], ["oct", 10], ["november", 11], ["nov", 11], ["dezember", 12], ["dez", 12], ["december", 12], ["dec", 12]] as Array<[string, number]>).map(([w, n]) => [falten(w), n]);
function monatZahl(roh: string): number {
  const w = falten(roh.replace(/\.$/, "")); const g = MONAT_FORMEN.find(([f]) => f === w || f === w.replace(/rn/g, "m")); if (g) return g[1];
  return w.length < 6 ? 0 : MONAT_FORMEN.find(([f]) => f.length >= 6 && Math.abs(f.length - w.length) <= 1 && etwa(w, f, 1))?.[1] || 0;
}

// ---------- Ist es eine Abrechnung? ----------
/** Überschriften in gefalteter Form, mit erlaubten Lesefehlern. Kurze Wörter nur genau: „Telefonabrechnung“ ist von „Lohnabrechnung“ nur zwei Zeichen entfernt. */
const TITEL: Array<[string, number]> = ([["gehaltsabrechnung", 2], ["verdienstabrechnung", 2], ["entgeltabrechnung", 2], ["vergütungsabrechnung", 2], ["lohnabrechnung", 1], ["lohnundgehaltsabrechnung", 2], ["bezügeabrechnung", 0], ["besoldungsabrechnung", 1], ["versorgungsabrechnung", 1],
  ["rentenabrechnung", 0], ["pensionsabrechnung", 0], ["betriebsrentenabrechnung", 1], ["bezügemitteilung", 1], ["gehaltsmitteilung", 1], ["entgeltnachweis", 1], ["entgeltmitteilung", 1], ["abrechnungderausbildungsvergütung", 2], ["verdienstnachweis", 1], ["gehaltsnachweis", 1], ["lohnzettel", 0], ["gehaltszettel", 0], ["abrechnungderbruttonettobezüge", 3], ["abrechnungderbezüge", 1],
  ["abrechnungderversorgungsbezüge", 2], ["lohngehaltsabrechnung", 2], ["entgeltberechnung", 0], ["payslip", 0], ["salarystatement", 1], ["earningsstatement", 1], ["paystatement", 0], ["payrollstatement", 1], ["paystub", 0]] as Array<[string, number]>).map(([w, n]) => [falten(w), n]);
/** Ein Satz über eine Abrechnung („Anbei Ihre Lohnabrechnung …“) ist keine Überschrift, ein Muster oder eine Anforderung auch nicht. */
const SATZ = /\b(?:bitte|anbei|senden|sende|reichen|einreichen|legen|vorlage|vorlegen|prüfung|prüfen|letzten?|erhalten|benötigen|beigefügt|anlagen?|erstellung|pauschale|je|pro|attached|please|guthaben|online)\b/i;
/** „Rentenbezugsmitteilung“ (Meldung ans Finanzamt) und die Unterschrift „gez. Muster, Entgeltabrechnung“ sind auch keine. */
const KEIN_TITEL = /rentenbezugsmitteilung|^\s*(?:gez\b|i\.\s?[AV]\.)/i;
const titelZeile = (z: string) => { if (z.length > 120 || SATZ.test(z) || KEIN_TITEL.test(z)) return false; const f = falten(z).replace(/[^a-z]/g, ""); return f.length >= 7 && TITEL.some(([w, n]) => etwa(f, w, n)); };
const LOHN_WORTE = [/brutto|\bgross\b/i, /netto|\bnet\s+pay\b/i, /auszahlung|überweisung|zahlbetrag|amount\s+paid/i, /lohnsteuer|\bLSt\b|income\s+tax|\bPAYE\b|\btax\b/i, /steuerklasse|st\.?\s?kl|tax\s+code|tax\s+class/i, /rentenvers|krankenvers|sozialvers|\bSV-|\bKV\b|pension|national\s+insurance|social\s+security/i, /pers(?:onal)?\.?[\s-]*(?:nr|nummer)|employee\s+(?:no|number|id)/i, /versorgungsbez|rentenbetrag|monatsrente/i];
const ART_LOHN = /^(?:lohn|gehalts|entgelt|verdienst|bez(?:ü|ue)ge|besoldungs|versorgungs|renten|pensions|lohn- und gehalts)-?\s?(?:abrechnung|mitteilung)\b/i;

// ---------- Daten und Monate in einer Zeile ----------
type Tag = { iso: string; von: number; bis: number };
const gueltig = (j: number, m: number, t: number) => (j >= 1950 && j <= 2100 && m >= 1 && m <= 12 && t >= 1 && t <= new Date(Date.UTC(j, m, 0)).getUTCDate() ? `${j}-${zwei(m)}-${zwei(t)}` : null);
function tage(z: string): Tag[] {
  const aus: Tag[] = [], dazu = (iso: string | null, m: RegExpMatchArray) => { const von = m.index!, bis = von + m[0].length; if (iso && !aus.some((x) => von < x.bis && bis > x.von)) aus.push({ iso, von, bis }); };
  for (const m of z.matchAll(/(?<![\d./-])(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/g)) dazu(gueltig(Number(m[1]), Number(m[2]), Number(m[3])), m);
  for (const m of z.matchAll(/(?<![\d])(\d{1,2})\s?([./-])\s?(\d{1,2})\s?\2\s?(\d{4}|\d{2})(?!\d)/g)) { const j = jahrVoll(m[4]); dazu(gueltig(j, Number(m[3]), Number(m[1])) || (m[2] === "/" ? gueltig(j, Number(m[1]), Number(m[3])) : null), m); }
  for (const m of z.matchAll(/(?<!\d)(\d{1,2})(?:\.|st|nd|rd|th)?\s?([\p{L}|01]{3,10})\.?,?\s(\d{4})(?!\d)/gu)) dazu(gueltig(Number(m[3]), monatZahl(m[2]), Number(m[1])), m);
  return aus.sort((a, b) => a.von - b.von);
}
type Monat = { monat: string; von: number; bis: number };
const monatOk = (j: number, m: number) => (m >= 1 && m <= 12 && j >= 1950 && j <= 2100 ? `${j}-${zwei(m)}` : null);
/** Monatsangaben einer Zeile, die nicht Teil eines ganzen Datums sind: „März 2024“, „03/2024“, „2024-03“, „202403“; `kurz`: auch „März 24“ und „03/24“. */
function monate(z: string, kurz = false): Monat[] {
  const belegt = tage(z), aus: Monat[] = [], dazu = (w: string | null, von: number, lang: number) => { const bis = von + lang; if (w && !belegt.some((x) => von < x.bis && bis > x.von) && !aus.some((x) => von < x.bis && bis > x.von)) aus.push({ monat: w, von, bis }); };
  for (const m of z.matchAll(kurz ? /(?<![\p{L}\d])([\p{L}][\p{L}01|]{2,9})\.?\s*[-/']?\s*((?:19|20)\d{2}|\d{2})(?![\d.,/-]\d|\d)/gu : /(?<![\p{L}\d])([\p{L}][\p{L}01|]{2,9})\.?\s*[-/]?\s*((?:19|20)\d{2})(?![\d.,/-]\d|\d)/gu)) { const n = monatZahl(m[1]); if (n) dazu(monatOk(jahrVoll(m[2]), n), m.index!, m[0].length); }
  for (const m of z.matchAll(/(?<![\d.,/-])(\d{1,2})\s?[./-]\s?((?:19|20)\d{2})(?![\d]|[./,-]\d)/g)) dazu(monatOk(Number(m[2]), Number(m[1])), m.index!, m[0].length);
  for (const m of z.matchAll(/(?<![\d.,/-])((?:19|20)\d{2})\s?[./-]\s?(\d{1,2})(?![\d]|[./,-]\d)/g)) dazu(monatOk(Number(m[1]), Number(m[2])), m.index!, m[0].length);
  if (kurz) for (const m of z.matchAll(/(?<![\d.,/-])(\d{1,2})\s?[/]\s?(\d{2})(?![\d]|[./,-]\d)/g)) dazu(monatOk(jahrVoll(m[2]), Number(m[1])), m.index!, m[0].length);
  if (kurz) for (const m of z.matchAll(/(?<![\d.,/-])((?:19|20)\d{2})(0[1-9]|1[0-2])(?![\d]|[./,-]\d)/g)) dazu(monatOk(Number(m[1]), Number(m[2])), m.index!, m[0].length);
  return aus.sort((a, b) => a.von - b.von);
}
/** Zeitraum „01.03.2024–31.03.2024“, „01.03.–31.03.2024“, „01.-31.03.2024“: der Monat, in dem er endet. Länger als ein Monat (Jahreswerte, Quartal) zählt nicht. */
function zeitraumMonat(z: string): string | null {
  const teil = z.replace(/(?<!\d)(\d{1,2})\.\s?(?:(\d{1,2})\.)?\s?(-|–|—|bis)\s?(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})(?!\d)/gi, (_, t1, m1, _s, t2, m2, j) => { const jahr = m1 && Number(m1) > Number(m2) ? Number(j) - 1 : j; return `${t1}.${m1 || m2}.${jahr} - ${t2}.${m2}.${j}`; });
  const t = tage(teil);
  for (let i = 0; i + 1 < t.length; i++) if (/^\s*(?:-|–|—|~|bis(?:\s+zum)?|to|until|through):?\s*$/i.test(teil.slice(t[i].bis, t[i + 1].von))) {
    let a = t[i].iso, b = t[i + 1].iso; const us = (x: string) => gueltig(Number(x.slice(0, 4)), Number(x.slice(8)), Number(x.slice(5, 7)));
    if (a.slice(8) === "01" && b < a) continue;
    // amerikanische Schreibung „03/01/2024 - 03/31/2024“: das zweite Datum gibt es nur so, dann gilt es auch fürs erste
    if (/\//.test(teil.slice(t[i].von, t[i].bis)) && a.slice(0, 7) !== b.slice(0, 7) && us(a)?.slice(0, 7) === b.slice(0, 7)) a = us(a)!;
    const tageLang = (Date.parse(b) - Date.parse(a)) / 864e5; if (tageLang >= 0 && tageLang <= 31) return b.slice(0, 7); b = "";
  }
  return null;
}

// ---------- Was nie das Datum der Abrechnung ist ----------
const NIE_WORT = String.raw`(?:e[il1|][nr]|aus)[\s./-]*(?:und\s+)?(?:aus)?tr[il1|]tts?(?:s?datum)?|eintr\.?|austr\.?|geb(?:urts?)?[\s.-]*(?:datum|tag|dat\.?)?|geboren(?:\s+am)?|g[üu]ltig(?:\s+(?:ab|seit|bis|von))?|tarif(?:lich)?(?:\s+(?:ab|seit|vom))?|(?:steuer|lohn|tarif|gehalts|entgelt)[\s-]?(?:klasse|gruppe|stufe)[^\d]{0,20}(?:ab|seit)|betriebszugeh[öo]rigkeit|besch[äa]ftigt\s+(?:ab|seit)|befristet|probezeit|jubil[äa]um\w*|st(?:eu)?er\s?karte|freibetrag|vertragsbeginn|rentenbeginn|beginn|stufenaufstieg|hire\s+date|start\s+date|date\s+of\s+(?:birth|joining|hire)|d\.?o\.?b\.?|joined|(?:ab|seit|since|from)`;
const NIE_DAVOR = new RegExp(String.raw`(?:^|[^\p{L}])(?:${NIE_WORT})[\s.:;|/*()-]*(?:am|dem|den|zum|vom|on)?[\s.:|]*$`, "iu"), NIE_KOPF = new RegExp(String.raw`(?:^|[^\p{L}])(?:e[il1|][nr]tr[il1|]tts?(?:datum)?|konzerneintritt|austritt(?:sdatum)?|geburts?[\s.-]*(?:datum|tag|dat\.?)|geb\.?[\s-]*dat\w*|g[üu]ltig\s+ab|tarif\s+ab|date\s+of\s+birth|hire\s+date|start\s+date)(?![\p{L}])`, "iu");
/** Zeilen über einen anderen Monat als den abgerechneten */
const ANDERER_MONAT = /r[üu]ckrechnung|nachberechnung|nachzahlung|nachverrechnung|korrektur|vormonat|aus\s+abrechnung|kumuliert|kumul|jahressumme|jahreswerte|resturlaub|urlaubsanspruch|lstb|lohnsteuer-?bescheinigung|year\s+to\s+date|\bytd\b/i;
/** Davor nennt der Monat das Formular oder den Druck („Druckdatum“, „Version 03/2020“), nicht die Abrechnung */
const NEBEN = /(?:druck\w*|version|stand|formular\w*|erstellt(?:\s+am)?|(?<![\p{L}])datum|ausgabe)[\s.:/-]*$/iu;
/** Spaltenweise gelesen: erst alle Bezeichnungen untereinander, dann alle Werte („Personal-Nr.“, „Eintritt“, „4711“, „01.04.2015“). Der Wert gehört zur Bezeichnung an derselben Stelle. */
function nieSpalte(z: string[], i: number): boolean {
  const wert = (x?: string) => !!x && x.trim().length <= 24 && !/\p{L}{3}/u.test(x); if (!wert(z[i])) return false;
  let a = i, b = i; while (wert(z[a - 1])) a--; while (wert(z[b + 1])) b++;
  const n = b - a + 1, felder = z.slice(Math.max(0, a - n), a); if (!felder.length || felder.some((x) => x.length > 40)) return false;
  return NIE_KOPF.test(felder[i - a] || "") || (felder.some((x) => NIE_KOPF.test(x)) && !felder.some((x) => /(?<!\p{L})(?:datum|zahltag|abrechnungs(?:tag|datum))/iu.test(x)));
}
/** Steht dieses Datum/dieser Monat hinter „Eintritt“, „geb.“, „gültig ab“ … – oder in der Tabelle darunter? */
function nie(zeilen: string[], i: number, von: number, /** Monatsangabe, kein ganzes Datum */ monat = false): boolean {
  const davor = zeilen[i].slice(Math.max(0, von - 48), von); if (NIE_DAVOR.test(davor) || /konzerneintritt\w*[\s.:|]*$/i.test(davor)) return true;
  if (!monat && !rechnungAlt() && nieSpalte(zeilen, i)) return true;
  // Tabelle: „Personal-Nr.  Geburtsdatum  Eintritt“ und darunter nur Werte
  const kopf = zeilen[i - 1] || ""; return !/[\p{L}]{4,}[\s.:]*$/u.test(davor.trim()) && NIE_KOPF.test(kopf) && !tage(kopf).length && !monate(kopf).length && !/\b(?:abrechnungs(?:tag|datum)|zahl|auszahlungs)/i.test(kopf) && !(monat && MONAT_ETIKETT.some((r) => r.test(kopf)));
}
/** Manche PDF liefern die ganze Seite als eine Zeile: dann vor den Wörtern trennen, die auf dem Blatt eine eigene Zeile beginnen – nicht mitten im Satz („… Ihre Gehaltsabrechnung für …“). */
const LANGE = /(?<!\b(?:die|der|den|dem|das|[Ii]hre[rnms]?|[Dd]eine[rnms]?|meine[rnms]?|eine[rnms]?|zur|diese[rnms]?|letzte[rnms]?|und|von|mit|für|je|pro|als)\s)(?<=\s)(?=(?:Abrechnung der|Gehaltsabr|Lohnabr|Lohn- und|Entgeltabr|Verdienstabr|Bezügemitt|Personal|Pers\.|Eintritt|Geburts|Geb\.|Steuerklasse|Abrechnungs(?:monat|zeitraum)|Zeitraum|Zahltag|Lohnsteuer|Gesamt-?[Bb]rutto|Payslip|Pay (?:Slip|Period|Date)|Employee|Hire Date)\b|(?:Gehalts|Lohn|Entgelt|Verdienst)abrechnung\b)/g;
const zeilenVon = (text: string) => text.replace(/\r/g, "").split("\n").flatMap((z) => (z.length > 120 ? z.split(LANGE) : [z])).map((z) => ziffernGerade(z.replace(/[\t\u00a0]+/g, " "))).filter((z) => z.trim());

const MONAT_ETIKETT = [
  /(?:abr(?:echnungs|\.|echn\.)?|lohn|gehalts|entgelt|verdienst|bez(?:ü|u|ue)ge|zahl|auszahlungs)[\s-]*mon(?:at)?\b\.?(?:\s*\/\s*jahr)?|pay(?:roll)?\s+month/i,
  /(?:abrechnungs|entgelt|lohn|bezugs|verdienst)[\s-]*(?:zeitraum|periode)|pay(?:roll)?\s+period|period\s+(?:covered|ending)|(?:^|[^\p{L}])zeitraum/iu,
  /(?:^|[^\p{L}])(?:für\s+(?:den\s+)?monat|monat(?:\s*\/\s*jahr)?|periode|month|period)(?![\p{L}])/iu,
];
const ZAHLTAG = /(?:zahl(?:ungs)?tag|auszahlungs?(?:tag|datum)|ausgezahlt\s+am|auszahlung\s+(?:am|zum)|überweisung\s+(?:am|zum)|überwiesen\s+am|abrechnungs(?:tag|datum)|abrechnung\s+vom|valuta|wertstellung|pay(?:ment)?\s+date)[^\d]{0,24}$/i;

/** Datum einer Lohn-, Gehalts-, Bezüge- oder Rentenabrechnung; null = keine Abrechnung (dann gilt alles wie bisher). `art`: die Dokumentart, falls schon bekannt. */
export function lohnDatum(text: string, o: { art?: string | null } = {}): LohnDatum | null {
  if (lohnDatumAlt() || !text || !/\d/.test(text)) return null;
  const art = o.art || ""; if (zuletzt?.text !== text || zuletzt.art !== art) zuletzt = { text, art, w: lohnDatumLesen(text, art) };
  return zuletzt.w;
}
/** dieselbe Abrechnung wird je Lauf mehrmals gefragt (Datum, Gehalt, Name) */
let zuletzt: { text: string; art: string; w: LohnDatum | null } | null = null;
/** Ein Brief, der eine Abrechnung nur erwähnt (Jobcenter fordert sie an, Arbeitgeber legt sie bei): Anrede, Gruß oder Betreff, oder kaum Beträge. Er behält sein Briefdatum (Fund HS-WPP 2, 02.01.2027). „Von: 01.03.2024“ ist ein Zeitraum, kein Absender. */
const nurErwaehnt = (text: string) => !(globalThis as { __lohnBriefAlt?: boolean }).__lohnBriefAlt /* nur Gegenprobe */ && (/sehr geehrte|guten tag|^\s*(?:hallo|liebe[rs]?)\b|mit freundlichen grüßen|viele grüße|^\s*(?:betreff|von|an|gesendet)\s*:(?!\s*\d)/im.test(text) || (text.match(/\d[.,]\d{2}(?![.\d])/g) || []).length < 2);
/** Gegenprobe-Schalter: Stand vor der Durchsicht vom 02.01.2027 */
const rechnungAlt = () => !!(globalThis as { __lohnAnredeAlt?: boolean }).__lohnAnredeAlt;
/** Jedes Vorkommen dieses Tages steht hinter „Eintritt“, „geboren“, „gültig ab“ … oder in deren Tabelle – dann ist es nie das Datum einer Abrechnung. */
export function nurNieDatum(text: string, iso: string): boolean {
  const z = zeilenVon(text), funde = z.flatMap((x, i) => tage(x).filter((t) => t.iso === iso).map((t) => nie(z, i, t.von))); return funde.length > 0 && funde.every(Boolean);
}
function lohnDatumLesen(text: string, art: string): LohnDatum | null {
  const z = zeilenVon(text), kopf = z.slice(0, 25), vorn = kopf.findIndex(titelZeile), ti = vorn >= 0 || rechnungAlt() ? vorn : blattUeberschrift(z), artLohn = ART_LOHN.test(art.trim());
  const etikettDa = () => z.slice(0, 40).some((x) => MONAT_ETIKETT[0].test(x) || /abrechnungszeitraum/i.test(x));
  if (ti < 0 && !artLohn && !(etikettDa() && istGehaltsabrechnung(text))) return null;
  // ein Lohnbüro, das Lohnabrechnungen in Rechnung stellt, ein Darlehen, eine Lohnsteuerbescheinigung: keine Abrechnung
  if (nieLohn(text) || istLohnsteuerBeleg(text) || istMeldebescheinigung(text) || (rechnungAlt() ? hatRechnungsMerkmal(z.slice(0, 40).join("\n")) : lohnRechnung(text, z))) return null;
  // eine echte Abrechnung mit Anrede („Liebe Kolleginnen“, „An: …“) bleibt eine; ein Schreiben mit Betreff oder „Gesendet:“ behält sein Briefdatum
  if (!artLohn && nurErwaehnt(text) && (rechnungAlt() || /^\s*(?:betreff|gesendet)\s*:/im.test(text) || !istEchteAbrechnung(text))) return null;
  if (!artLohn && LOHN_WORTE.filter((r) => r.test(text)).length < 2) return null;

  const finden = (): { monat: string; stelle: string } | null => {
    const aus = (i: number, kurz: boolean, ab = 0): { monat: string; stelle: string } | null => {
      if (i !== ti && ANDERER_MONAT.test(z[i])) return null;
      const r = zeitraumMonat(z[i].slice(ab)); if (r) return { monat: r, stelle: z[i].trim() };
      const m = monate(z[i], kurz).find((x) => x.von >= ab && !nie(z, i, x.von, true) && !NEBEN.test(z[i].slice(0, x.von))); return m ? { monat: m.monat, stelle: z[i].trim() } : null;
    };
    const hoechstens = Math.min(z.length, 40);
    /** Etikett, der Wert dahinter oder in der Zeile darunter */
    const etikett = (r: RegExp) => { for (let i = 0; i < hoechstens; i++) { const m = r.exec(z[i]); if (!m || ANDERER_MONAT.test(z[i])) continue;
      const ab = m.index + m[0].length, hier = aus(i, true, ab); if (hier && monateNah(z[i], ab)) return hier;
      if (!/\d/.test(z[i].slice(ab)) && i + 1 < z.length) { const u = aus(i + 1, true); if (u && !ohneMonat(z[i + 1])) return u; } } return null; };
    const monateNah = (x: string, ab: number) => /^[^\d]{0,40}\d/.test(x.slice(ab));
    const ohneMonat = (x: string) => x.length > 160;
    const e = etikett(MONAT_ETIKETT[0]); if (e) return e;
    if (ti >= 0) for (const i of [ti, ti + 1, ti + 2, ti - 1]) if (i >= 0 && i < z.length) { const r = aus(i, i === ti); if (r) return r; }
    for (const r of MONAT_ETIKETT.slice(1)) { const x = etikett(r); if (x) return x; }
    // „für März 2024“ vor jedem anderen einzeln stehenden Monat im Kopf
    for (const nur of [/(?:^|[^\p{L}])(?:für|for)\s+(?:den\s+)?(?:monat\s+)?$/iu, null]) for (let i = 0; i < hoechstens; i++) { if (ANDERER_MONAT.test(z[i])) continue; const m = monate(z[i]).find((x) => !nie(z, i, x.von, true) && !NEBEN.test(z[i].slice(0, x.von)) && (!nur || nur.test(z[i].slice(0, x.von)))); if (m) return { monat: m.monat, stelle: z[i].trim() }; }
    return null;
  };
  const f = finden(), zahltage = z.flatMap((x, i) => tage(x).filter((t) => ZAHLTAG.test(x.slice(0, t.von)) && !nie(z, i, t.von)).map((t) => ({ iso: t.iso, stelle: x.trim() })));
  if (f) return { monat: f.monat, datum: zahltage.find((t) => t.iso.slice(0, 7) === f.monat)?.iso || monatsLetzter(f.monat), stelle: f.stelle.replace(/\s+/g, " ").slice(0, 90) };
  // kein Monat lesbar: Zahltag, sonst ein Datum, das als solches beschriftet ist, sonst das erste im Kopf – nie Eintritt, Geburt, „gültig ab“
  const rest = z.slice(0, 40).flatMap((x, i) => tage(x).filter((t) => !nie(z, i, t.von)).map((t) => ({ iso: t.iso, stelle: x.trim(), beschriftet: /(?<![\p{L}])(?:datum|erstellt\s+am|druckdatum|date)[\s.:]*$/iu.test(x.slice(0, t.von)) })));
  const w = zahltage[0] || rest.find((t) => t.beschriftet) || rest[0]; return { monat: null, datum: w?.iso || null, stelle: (w?.stelle || "").replace(/\s+/g, " ").slice(0, 90) };
}
/** Aufbau einer Abrechnung ohne Überschrift und ohne Monatsfeld: der erste ausgeschriebene Monat wie bisher, aber nie der hinter „Eintritt“, „geb.“, „gültig ab“. */
function ersterMonat(t: string): RegExpMatchArray | undefined {
  const z = t.split("\n"), re = new RegExp(`(${MON.join("|")})\\s+(20\\d{2})`, "gi");
  for (let i = 0; i < z.length; i++) for (const m of z[i].matchAll(re)) if (lohnDatumAlt() || !nie(z, i, m.index!, true)) return m;
  return undefined;
}

/** `erwaehnt`: auch aus einem Brief, der die Werte nur nennt (für die Auszahlung, nie für die Art) */
export function gehaltLesen(text: string, erwaehnt = false): Gehalt | null {
  if (!istGehaltsabrechnung(text) && !(erwaehnt && nenntLohnwerte(text))) return null;
  const t = text.replace(/\r/g, "");
  const g: Gehalt = { bezuege: [] };
  // Zeitraum: der Abrechnungsmonat; ohne Überschrift „… Oktober 2026“ oder „Abrechnungszeitraum 10.2026“ irgendwo im Text
  const ld = lohnDatum(t), m1 = ld ? undefined : ersterMonat(t), m2 = ld ? null : t.match(/abrechnungszeitraum\s*:?\s*(\d{2})\.(20\d{2})/i);
  if (ld?.monat) g.zeitraum = ld.monat;
  else if (m1) g.zeitraum = `${m1[2]}-${zwei(MON.indexOf(m1[1].toLowerCase()) + 1)}`;
  else if (m2) g.zeitraum = `${m2[2]}-${m2[1]}`;
  g.brutto = zeile(t, "(?:gesamt-brutto|bruttolohn gesamt|gesamtbrutto|brutto gesamt|bruttobezüge)");
  g.netto = zeile(t, "(?:nettobezüge|nettolohn|nettoverdienst|netto)");
  g.auszahlung = zeile(t, "(?:auszahlungsbetrag|auszahlung|überweisungsbetrag)");
  g.lohnsteuer = zeile(t, "lohnsteuer");
  g.kirchensteuer = zeile(t, "kirchensteuer");
  g.soli = zeile(t, "solidaritätszuschlag");
  g.kv = zeile(t, "krankenversicherung");
  g.rv = zeile(t, "rentenversicherung");
  g.av = zeile(t, "arbeitslosenversicherung");
  g.pv = zeile(t, "pflegeversicherung");
  g.steuerklasse = t.match(/(?:st\.?\s?kl\.?|steuerklasse)\s*:?\s*([1-6])\b/i)?.[1];
  const id = t.match(/(?:steuer-id|identifikationsnummer)[^\d\n]{0,20}((?:\d\s?){11})/i)?.[1];
  if (id) g.steuerId = id.replace(/\s/g, "");
  const sv = t.match(/(?:sv-nummer|sozialversicherungsnummer|versicherungsnummer)\s*:?\s*(\d{2}\s?\d{6}\s?[A-Z]\s?\d{3})/i)?.[1];
  if (sv) g.svNummer = sv.replace(/\s/g, "");
  g.krankenkasse = t.match(/krankenkasse\s*:?\s+([^\n]+?)(?:\s{2,}|$)/im)?.[1]?.trim();
  g.personalNr = t.match(/personal-?\s?(?:nr\.?|nummer)\s*:?\s*(\d{3,})/i)?.[1];
  // Bezüge: Zeilen zwischen Kopf und Brutto-Summe mit Lohnart oder „Bezeichnung: Betrag“
  const bis = t.search(/gesamt-brutto|bruttolohn gesamt|gesamtbrutto/i);
  for (const z of t.slice(0, bis > 0 ? bis : t.length).split("\n")) {
    const f = betragFunde(z).pop(); if (!f || !f.sicher || f.ohneCent || !/^(?:\s*EUR)?\s*$/.test(z.slice(f.ende))) continue;
    const m = /^\s*(?:\d{4}\s+)?([A-Za-zÄÖÜäöüß][^:\d]{2,40}?)\s*:?\s+$/.exec(z.slice(0, f.index));
    if (m && !/steuer-id|personal|eintritt|sv-nummer|kinderfreibetrag/i.test(m[1])) g.bezuege.push({ bezeichnung: m[1].trim(), betrag: f.text });
  }
  return g;
}
