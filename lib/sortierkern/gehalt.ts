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
  const zeilen = text.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 12), titel = zeilen.findIndex((z) => LOHN_TITEL.test(z) && !/\b(bitte|letzten?|senden|reichen|legen|vorlage|prüfung)\b/i.test(z));
  if (darlehenTitel(text)) return true; if (titel >= 0) return false;
  if (zeilen.some((z) => z.length <= 80 && /^(?:[\p{L}-]+\s+){0,2}[\p{L}-]*bescheid\b/iu.test(z))) return true;
  const t = text.toLowerCase(), nurKredit = /(?:effektiver?|gebundener)\s+(?:jahreszins|sollzins)|sollzins|darlehensnehmer|kreditnehmer|nettodarlehen/.test(t);
  return nurKredit && [/darlehen|kredit/, /tilgung/, /\braten?\b|ratenzahlung/, /jahreszins/, /sollzins/, /restschuld/, /(?:darlehens|kredit)(?:nehmer|betrag|summe)/].filter((r) => r.test(t)).length >= 3;
}

/** Ist das eine Gehaltsabrechnung? (Brutto und Netto/Auszahlung und mindestens ein Sozialversicherungs- oder Steuerwort) */
export function istGehaltsabrechnung(text: string): boolean {
  if (nieLohn(text)) return false;
  const t = text.toLowerCase();
  // Prüf-Sitzung 17.12. (Punkt 15): Krankengeld-/Elterngeld-Bescheid und Arbeitsvertrag nennen Brutto/Netto, sind aber keine Abrechnung
  const kopf = t.split("\n").slice(0, 8).join("\n");
  if (/(kranken|eltern|mutterschafts|übergangs|arbeitslosen)geld/.test(kopf) && /bescheid|bewilligung/.test(kopf)) return false;
  if (/\barbeitsvertrag\b|\banstellungsvertrag\b/.test(kopf)) return false;
  return /(brutto|bezüge|entgelt|bruttolohn)/.test(t) && /(netto|auszahlung)/.test(t) && /(lohnsteuer|rentenversicherung|krankenversicherung|sv-nummer|sozialversicherung)/.test(t);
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
  return mitForm.replace(/^.*?\barbeitgeber\s*:\s*/i, "").split(/\s*[,·|;]\s*|\s{2,}|\s+arbeitnehmer\b/i)[0].replace(/\s+/g, " ").trim().slice(0, 80) || null;
}
/** Wörter, die nur auf Lohn- und Gehaltsunterlagen stehen (nicht „brutto/netto“ allein – die hat jede Rechnung mit Mehrwertsteuer). */
const LOHN_WORT = /\b(lohnsteuer|steuerklasse|sozialversicherung|rentenversicherung|arbeitslosenversicherung|pflegeversicherung|solidarit(ä|ae)tszuschlag|kirchensteuer|arbeitslohn|bruttolohn|nettolohn|bruttoarbeitslohn|monatslohn|stundenlohn|entgelt\w*|gehalt\w*|lohnabrechnung|arbeitgeber\w*|arbeitnehmer\w*|personalnummer|sv-?nummer|kinderfreibetr(a|ä)g\w*)\b/gi;
/** Wie viele verschiedene Lohnwörter im Text stehen. */
export function lohnWoerter(text: string): number {
  return new Set((text.match(LOHN_WORT) || []).map((w) => w.toLowerCase().replace(/ae/g, "ä"))).size;
}
/** Umsatzsteuer, „Rechnung Nr.“, Rechnungsbetrag, zzgl. – dann ist es eine Rechnung, auch mit Lohnwörtern. */
export const hatRechnungsMerkmal = (text: string) => /(umsatzsteuer|\bust\b|\bust[.-]|mwst|mehrwertsteuer|rechnungsbetrag|rechnung\s*(nr|nummer|-nr)|zzgl\.?)/i.test(text);
/** Was der Kern sonst „Rechnung“ nennen würde, ist mit mindestens zwei Lohnwörtern eine Gehaltsabrechnung (Texterkennung mit Lücken, kein „Netto“).
 *  Nur als Korrektur einer „Rechnung“ – Steuerbescheide, Arbeitsverträge, Rentenbescheide tragen dieselben Wörter (Messung 17.12.). */
export function rechnungIstLohn(text: string): boolean {
  // Rechnungsmerkmale (Umsatzsteuer, „Rechnung Nr.“, Rechnungsbetrag) gehen vor: ein Lohnbüro oder eine Steuerkanzlei stellt Lohnabrechnungen in Rechnung
  if (hatRechnungsMerkmal(text) || nieLohn(text)) return false;
  return lohnWoerter(text) >= 2 && /\b(lohnsteuer|steuerklasse|monatslohn|stundenlohn|bruttolohn|nettolohn|gehalt\b|gehaltsabrechnung|lohnabrechnung|entgeltabrechnung)\b/i.test(text);
}

export function gehaltLesen(text: string): Gehalt | null {
  if (!istGehaltsabrechnung(text)) return null;
  const t = text.replace(/\r/g, "");
  const g: Gehalt = { bezuege: [] };
  // Zeitraum: „für Oktober 2026“, „Gehaltsabrechnung Oktober 2026“, „Abrechnungszeitraum 10.2026“
  const m1 = t.match(new RegExp(`(${MON.join("|")})\\s+(20\\d{2})`, "i"));
  const m2 = t.match(/abrechnungszeitraum\s*:?\s*(\d{2})\.(20\d{2})/i);
  if (m1) g.zeitraum = `${m1[2]}-${String(MON.indexOf(m1[1].toLowerCase()) + 1).padStart(2, "0")}`;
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
