/**
 * Weniger unsichere Wörter (2.28.115 Block G, Klaus 10.12.2026: zu viel rot unterstrichen). Die Texterkennung meldet je Wort eine Sicherheit;
 * unter der Grenze des Lesekerns galt bisher jedes Wort als unsicher. Jetzt:
 *  • Wichtige Angaben bleiben immer markiert, wenn sie unter der Grenze liegen: alles mit Ziffern (Datum, Betrag, IBAN, Zeichen, Nummern,
 *    Kennzeichen), Zeichen wie € @ / und Wörter, die nicht im Wörterbuch stehen (Namen, Orte, Fachwörter – dort kann die Erkennung raten).
 *  • Bekannte Wörter (kleine Grundliste deutscher Briefwörter + Wörter, die auf derselben Seite sicher erkannt wurden) werden bei mittlerer
 *    Sicherheit (ab MITTEL unter der Grenze) nicht mehr markiert – „Sehr geehrte“, „Rechnung“, „bitte“ sind fast nie falsch.
 * Ohne Importe; die Akte ruft es in ocrZeilen (app/wfpdf-kern.ts) auf.
 */

/** Wie weit unter der Grenze ein bekanntes Wort noch als sicher gilt (Prozentpunkte). Darunter: markiert. */
export const MITTEL_ABSTAND = 25;
/** Ab dieser Sicherheit zählt ein Wort derselben Seite als „bekannt“ (Seiten-Wörterbuch). */
export const BEKANNT_AB = 85;

// Häufige Wörter in Briefen, Rechnungen, Bescheiden (klein, ohne Satzzeichen). Absichtlich keine Namen und keine Zahlwörter.
const GRUND = `der die das und oder in im am an auf aus bei mit nach von vom zu zum zur für über unter vor bis seit durch gegen ohne um als wie
ein eine einen einem einer eines kein keine ist sind war waren wird werden wurde wurden hat haben hatte sein seine ihre ihr ihnen ihren ihrem
ihres sie wir uns unser unsere unseren unserem unserer es er man sich nicht auch noch nur schon sehr bitte danke dank vielen herzlichen
freundlichen freundliche grüßen gruß grüße geehrte geehrter geehrten damen herren herr herrn frau familie liebe lieber hallo
mit freundlichen ihnen dieser diese dieses diesem diesen jener welche welcher wenn dann daher dass damit wegen sowie bzw usw ggf evtl
rechnung rechnungsnummer betrag gesamtbetrag summe netto brutto mwst ust mehrwertsteuer zahlung zahlen zahlbar überweisung überweisen
konto kontonummer bankverbindung iban bic bank kreditinstitut lastschrift abbuchung einzug fällig fälligkeit frist fristen termin termine
datum tag monat jahr jahre jahres monats monatlich jährlich quartal woche heute morgen gestern januar februar märz april mai juni juli
august september oktober november dezember montag dienstag mittwoch donnerstag freitag samstag sonntag
kunde kunden kundennummer vertrag vertragsnummer vertrages versicherung versicherungsnummer police beitrag beiträge leistung leistungen
antrag anträge bescheid bescheinigung mitteilung schreiben brief briefe anlage anlagen seite seiten betreff zeichen aktenzeichen
unser ihr nummer nr telefon fax mail email internet adresse anschrift straße str weg platz postfach postleitzahl ort
abrechnung jahresabrechnung abschlag abschläge verbrauch zählerstand strom gas wasser heizung miete nebenkosten wohnung haus
steuer steuern finanzamt einkommensteuer steuernummer erstattung nachzahlung einspruch widerspruch rechtsbehelfsbelehrung
gemeinde stadt amt behörde landratsamt grundsteuer kfz fahrzeug inspektion werkstatt auftrag angebot kostenvoranschlag
kosten gebühr gebühren preis preise position menge einzelpreis gesamtpreis rabatt skonto mahnung erinnerung zahlungserinnerung
bestätigen bestätigung bitten bitte prüfen prüfung erhalten erhalt mitteilen teilen informieren information informationen
fragen frage erreichen erreichbar werktags uhr kundenservice service ansprechpartner sachbearbeiter sachbearbeiterin
folgende folgenden folgendes angegebenen angegebene beigefügten beigefügte unterlagen angaben hinweis hinweise hinweisen beachtung
übersicht berechnung entnehmen entnehmen sie innerhalb eingelegt eingereicht einreichen werden kann können muss müssen soll sollen
sollten möchten möchte wünschen wir uns freuen ihr ihre ihrem bezug bezogen gemäß laut entsprechend vereinbart vereinbarung
neu neue neuen alt alte gültig gültigkeit ab bis zum spätestens sofort bereits weiterhin außerdem zusätzlich insgesamt jeweils
gesamt teil teile ende anfang beginn änderung änderungen anpassung beitragsanpassung hausrat haftpflicht kranken krankenkasse
dank mfg ag gmbh kg ev e.v ohg ug`;
export const GRUNDWOERTER: ReadonlySet<string> = new Set(GRUND.split(/\s+/).filter(Boolean));

/** Wort für den Vergleich: klein, Satzzeichen am Rand weg. */
export const wortKern = (w: string) => w.toLocaleLowerCase("de").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

/** Wichtige Angabe: bleibt markiert, wenn die Erkennung unsicher ist. */
export function wichtigesWort(w: string): boolean { return /\p{N}/u.test(w) || /[€@/§%]/.test(w) || /^\p{Lu}{1,3}-?\p{Lu}{0,2}$/u.test(w.trim()); }

/**
 * Je Wort einer Seite: unsicher markieren? `sicherheit` 0–100, `grenze` wie der Lesekern (z. B. 63). `seite` = alle Wörter der Seite
 * (für das Seiten-Wörterbuch; ohne Angabe nur die Grundliste).
 */
export function unsicherMarkieren(wort: string, sicherheit: number, grenze: number, bekannt: ReadonlySet<string> = new Set()): boolean {
  if (sicherheit >= grenze) return false;
  if (!/[\p{L}\p{N}]/u.test(wort) || wichtigesWort(wort)) return true;
  const k = wortKern(wort);
  if (k.length >= 2 && (GRUNDWOERTER.has(k) || bekannt.has(k)) && sicherheit >= grenze - MITTEL_ABSTAND) return false;
  return true;
}

/** Seiten-Wörterbuch: Wörter (ab 3 Buchstaben, ohne Ziffern), die auf der Seite mit hoher Sicherheit erkannt wurden. */
export function seitenWoerter(woerter: Array<{ text?: string; confidence?: number }>): Set<string> {
  const s = new Set<string>();
  for (const w of woerter) { const k = wortKern(String(w.text || "")); if (k.length >= 3 && !/\p{N}/u.test(k) && (w.confidence ?? 0) >= BEKANNT_AB) s.add(k); }
  return s;
}
