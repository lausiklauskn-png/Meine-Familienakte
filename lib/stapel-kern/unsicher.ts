/**
 * Weniger unsichere Wörter (2.28.115 Block G, Klaus 10.12.2026: zu viel rot unterstrichen). Die Texterkennung meldet je Wort eine Sicherheit;
 * unter der Grenze des Lesekerns galt bisher jedes Wort als unsicher. Jetzt:
 *  • Wichtige Angaben bleiben immer markiert, wenn sie unter der Grenze liegen: alles mit Ziffern (Datum, Betrag, IBAN, Zeichen, Nummern,
 *    Kennzeichen), Zeichen wie € @ / und Wörter, die nicht im Wörterbuch stehen (Namen, Orte, Fachwörter – dort kann die Erkennung raten).
 *  • Bekannte Wörter (kleine Grundliste deutscher Briefwörter + Wörter, die auf derselben Seite sicher erkannt wurden) werden nicht mehr
 *    markiert (ab 4 Buchstaben immer, kürzere ab mittlerer Sicherheit) – „Sehr geehrte“, „Rechnung“, „bitte“ sind fast nie falsch.
 *  • Wichtige Angaben (Ziffern) brauchen WICHTIG_AB, auch über der Grenze des Lesekerns. Verwechselte Zeichen: zeichenBerichtigen.
 * Ohne Importe; die Akte ruft es in ocrZeilen (app/wfpdf-kern.ts) auf.
 */

/** Wie weit unter der Grenze ein bekanntes Wort noch als sicher gilt (Prozentpunkte). Darunter: markiert. */
export const MITTEL_ABSTAND = 25;
/** Wichtige Angaben (Ziffern: Datum, Betrag, Nummer) gelten erst ab dieser Sicherheit als sicher – auch über der Grenze des Lesekerns
 *  (Messung 10.12.: falsch gelesene Daten kamen mit 66–78 % Sicherheit, z. B. „30.12.2028“ statt „30.12.2026“). */
export const WICHTIG_AB = 80;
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
  if (!/[\p{L}\p{N}]/u.test(wort)) return false;
  if (wichtigesWort(wort)) return sicherheit < Math.max(grenze, WICHTIG_AB);
  if (sicherheit >= grenze) return false;
  const k = wortKern(wort);
  // bekanntes Wort: ab 4 Buchstaben nie (die Erkennung trifft so ein Wort kaum zufällig), kürzere ab mittlerer Sicherheit
  if (k.length >= 2 && (GRUNDWOERTER.has(k) || bekannt.has(k)) && (k.length >= 4 || sicherheit >= grenze - MITTEL_ABSTAND)) return false;
  return true;
}

/** Seiten-Wörterbuch: Wörter (ab 3 Buchstaben, ohne Ziffern), die auf der Seite mit hoher Sicherheit erkannt wurden. */
export function seitenWoerter(woerter: Array<{ text?: string; confidence?: number }>): Set<string> {
  const s = new Set<string>();
  for (const w of woerter) { const k = wortKern(String(w.text || "")); if (k.length >= 3 && !/\p{N}/u.test(k) && (w.confidence ?? 0) >= BEKANNT_AB) s.add(k); }
  return s;
}

// ---------- Verwechselte Zeichen (Klaus 10.12.2026: „O und 0, 1 und T werden oft verwechselt, B und 3 bei schlechten Scans“) ----------
// Nur gleich lange Tausche (die Lage der Wörter in der Zeile bleibt). In Zahlen: O/o → 0, T/I/l/| → 1; in Wörtern: 0 zwischen Buchstaben → O/o.
// B ↔ 3/8 wird nie geraten – so ein Wort bleibt markiert. Gemischte Angaben (Kennzeichen, IBAN, Aktenzeichen) bleiben unangetastet.
const ZAHL_FORM = [
  /^\d{1,2}\.\d{1,2}\.(\d{2}|\d{4})[.,;:]?$/, // Datum
  /^\d{1,3}(\.\d{3})*,\d{2}(€|[.,;:])?$/, /^\d+,\d{2}(€|[.,;:])?$/, // Betrag
  /^\d{1,2}:\d{2}[.,;:]?$/, // Uhrzeit
  /^\d{4,}[.,;:]?$/, // Postleitzahl, Nummer
];
const ALS_ZIFFER: Record<string, string> = { O: "0", o: "0", T: "1", I: "1", l: "1", "|": "1" };

/** Echte Abkürzungen mit „VV“ (Versicherungsverein a. G., Versicherungsvertragsgesetz …) – kein verlesenes W. */
const VV_ABKUERZUNG = /^(VVaG|VVG|VV|VVO|VVV)$/;

/** Ein Wort der Texterkennung prüfen. `wort` = berichtigt (O/0, T/1 gleich lang; „VV“ → „W“ ein Zeichen kürzer), `geaendert` = etwas
 *  getauscht, `zweifel` = unklar (B/3/8, „VV“ ohne bekanntes Wort) – beides wird markiert. `bekannt` = Seiten-Wörterbuch. */
export function zeichenBerichtigen(wort: string, bekannt: ReadonlySet<string> = new Set()): { wort: string; geaendert: boolean; zweifel: boolean } {
  // Klaus 10.12.2026 (Nachtrag): „W wird oft als zwei V gelesen“ – nur zu W, wenn daraus ein bekanntes Wort wird; sonst markieren
  if (/vv/i.test(wort) && !/\p{N}/u.test(wort)) {
    const ohne = wort.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
    if (!VV_ABKUERZUNG.test(ohne)) {
      const neu = wort.replace(/VV/g, "W").replace(/vv/g, "w").replace(/Vv/g, "W");
      const k = wortKern(neu);
      if (k.length >= 2 && (GRUNDWOERTER.has(k) || bekannt.has(k))) return { wort: neu, geaendert: true, zweifel: false };
      return { wort, geaendert: false, zweifel: true };
    }
  }
  const ziffern = (wort.match(/\d/g) || []).length, buchst = (wort.match(/\p{L}/gu) || []).length;
  // Zahl: mindestens eine echte Ziffer, alle Buchstaben verwechselbar (O, T, I, l, B), und nach dem Tausch eine klare Zahlform
  const nurVerwechselbar = [...wort].filter((c) => /\p{L}/u.test(c)).every((c) => c in ALS_ZIFFER || c === "B");
  if (ziffern > 0 && nurVerwechselbar) {
    const neu = [...wort].map((c) => ALS_ZIFFER[c] ?? c).join("");
    if (neu !== wort && ZAHL_FORM.some((f) => f.test(neu))) return { wort: neu, geaendert: true, zweifel: false };
    if (/[B]/.test(wort) && ZAHL_FORM.some((f) => f.test(wort.replace(/B/g, "8")))) return { wort, geaendert: false, zweifel: true }; // 3 oder 8?
    return { wort, geaendert: false, zweifel: false };
  }
  // Wort: eine 0 zwischen Buchstaben (nur ein Fall, keine weiteren Ziffern) → O bzw. o
  if (ziffern === 1 && buchst >= 3 && /\p{L}0\p{L}/u.test(wort)) {
    const i = wort.search(/(?<=\p{L})0(?=\p{L})/u);
    const gross = /\p{Lu}/u.test(wort[i + 1] || "") && /\p{Lu}/u.test(wort[i - 1] || "");
    return { wort: wort.slice(0, i) + (gross ? "O" : "o") + wort.slice(i + 1), geaendert: true, zweifel: false };
  }
  return { wort, geaendert: false, zweifel: false };
}
