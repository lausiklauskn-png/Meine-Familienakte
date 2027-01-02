/**
 * 2.28.169 (mehrere Gehaltsabrechnungen verschiedener Monate trugen alle dasselbe alte Datum): bei Lohn-, Gehalts-, Bezüge- und Rentenabrechnungen zählt der Abrechnungsmonat.
 * Ursache: die Datumsleser nehmen „Datum …“ oder das erste Datum im Kopf – auf einer Abrechnung ist das der Eintritt, die Geburt, „Steuerklasse gültig ab“ oder der Druck. Der
 * gemeinsame Sortier-Kern (lib/sortierkern/gehalt.ts, Quelle Datei-Organizer) kennt nur „März 2024“ und „Abrechnungszeitraum 03.2024“ und nimmt den ERSTEN Monat im Text, auch wenn
 * er hinter „Eintritt“ steht. Er wird hier nicht geändert; diese Datei entscheidet davor.
 * Tag: der genannte Abrechnungs- oder Zahltag, wenn er in diesem Monat liegt, sonst der letzte Tag des Monats (so speichert es auch der Sortier-Kern; der Titel zeigt nur den Monat).
 * Alles andere als eine Abrechnung liefert null, dort bleibt jedes Datum, wie es war. Ohne Oberfläche, ohne Speicher. Gegenprobe-Schalter `__lohnDatumAlt`.
 */
import { hatRechnungsMerkmal, istEchteAbrechnung, istGehaltsabrechnung, istLohnsteuerBeleg, istMeldebescheinigung, nebenPapier, nieLohn } from "./sortierkern/gehalt.ts";

export type LohnDatum = { /** JJJJ-MM-TT, null = Abrechnung ohne lesbaren Monat und ohne brauchbares Datum */ datum: string | null; /** JJJJ-MM */ monat: string | null; /** die Zeile, aus der es kommt */ stelle: string };

const MONATE = ["januar", "februar", "märz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember"];
export const monatWort = (iso: string) => { const m = MONATE[Number(iso.slice(5, 7)) - 1] || ""; return `${m.charAt(0).toUpperCase()}${m.slice(1)} ${iso.slice(0, 4)}`; };
const zwei = (n: number) => String(n).padStart(2, "0");
const letzter = (m: string) => `${m}-${zwei(new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).getUTCDate())}`;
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
  ["rentenabrechnung", 0], ["pensionsabrechnung", 0], ["betriebsrentenabrechnung", 1], ["bezügemitteilung", 1], ["gehaltsmitteilung", 1], ["entgeltnachweis", 1], ["verdienstnachweis", 1], ["gehaltsnachweis", 1], ["lohnzettel", 0], ["gehaltszettel", 0], ["abrechnungderbruttonettobezüge", 3], ["abrechnungderbezüge", 1],
  ["abrechnungderversorgungsbezüge", 2], ["lohngehaltsabrechnung", 2], ["entgeltberechnung", 0], ["payslip", 0], ["salarystatement", 1], ["earningsstatement", 1], ["paystatement", 0], ["payrollstatement", 1], ["paystub", 0]] as Array<[string, number]>).map(([w, n]) => [falten(w), n]);
/** Steht die Abrechnung als eigene Zeile mit ihrem Monat oben („Lohnabrechnung 07/2018“)? Nicht in einer Liste verlangter Papiere („es fehlen: … Personalausweis“) und nicht im Satz. */
export function eigeneUeberschrift(text: string): boolean {
  const z = zeilenVon(text).slice(0, 25);
  return z.some((x, i) => titelZeile(x) && !/\b(?:ihre[rnms]?|deine[rnms]?|dank|lt|laut|gemäß)\b/i.test(x) && !/^\s*(?:[-–•*·☐]|\d{1,2}[.)]\s|anlagen?\b)/i.test(x) && x.trim().split(/\s+/).length <= 9 && monate(x, true).length > 0 && !nebenPapier(z, i) && !z.slice(Math.max(0, i - 3), i).some((y) => /:\s*$|(?:fehl|benötig|unterlagen|reichen|anlagen?)\b/i.test(y)));
}
/** Eigene Überschrift mit Monat und dazu Beträge: eine Abrechnung, auch wenn der Kern die Lohnzeilen nicht lesen kann (Spalten untereinander, Arbeitgeberdarlehen) */
export const klarUeberschrieben = (text: string) => (text.match(/\d[.,]\d{2}(?![.\d])/g) || []).length >= 4 && eigeneUeberschrift(text);
/** Ein Satz über eine Abrechnung („Anbei Ihre Lohnabrechnung …“) ist keine Überschrift, ein Muster oder eine Anforderung auch nicht. */
const SATZ = /\b(?:bitte|anbei|senden|sende|reichen|einreichen|legen|vorlage|vorlegen|prüfung|prüfen|letzten?|erhalten|benötigen|beigefügt|anlagen?|erstellung|pauschale|je|pro|attached|please|guthaben|online)\b/i;
/** „Rentenbezugsmitteilung“ (jährliche Meldung ans Finanzamt) und die Unterschrift „gez. Muster, Entgeltabrechnung“ sind keine Überschrift einer Abrechnung (Fund beim Datei-Organizer 0.4.69, dort dieselbe Regel) */
const KEIN_TITEL = /rentenbezugsmitteilung|^\s*(?:gez\b|i\.\s?[AV]\.)/i;
export const titelZeile = (z: string) => { if (z.length > 120 || SATZ.test(z) || (KEIN_TITEL.test(z) && !(globalThis as { __keinTitelAlt?: boolean }).__keinTitelAlt /* nur Gegenprobe */)) return false; const f = falten(z).replace(/[^a-z]/g, ""); return f.length >= 7 && TITEL.some(([w, n]) => etwa(f, w, n)); };
const LOHN_WORTE = [/brutto|\bgross\b/i, /netto|\bnet\s+pay\b/i, /auszahlung|überweisung|zahlbetrag|amount\s+paid/i, /lohnsteuer|\bLSt\b|income\s+tax|\bPAYE\b|\btax\b/i, /steuerklasse|st\.?\s?kl|tax\s+code|tax\s+class/i, /rentenvers|krankenvers|sozialvers|\bSV-|\bKV\b|pension|national\s+insurance|social\s+security/i, /pers(?:onal)?\.?[\s-]*(?:nr|nummer)|employee\s+(?:no|number|id)/i, /versorgungsbez|rentenbetrag|monatsrente/i];
const ART_LOHN = /^(?:lohn|gehalts|entgelt|verdienst|bez(?:ü|ue)ge|besoldungs|versorgungs|renten|pensions|lohn- und gehalts)-?\s?(?:abrechnung|mitteilung)\b/i;

// ---------- Daten und Monate in einer Zeile ----------
type Tag = { iso: string; von: number; bis: number };
const gueltig = (j: number, m: number, t: number) => (j >= 1950 && j <= new Date().getFullYear() + 1 && m >= 1 && m <= 12 && t >= 1 && t <= new Date(Date.UTC(j, m, 0)).getUTCDate() ? `${j}-${zwei(m)}-${zwei(t)}` : null);
function tage(z: string): Tag[] {
  const aus: Tag[] = [], dazu = (iso: string | null, m: RegExpMatchArray) => { const von = m.index!, bis = von + m[0].length; if (iso && !aus.some((x) => von < x.bis && bis > x.von)) aus.push({ iso, von, bis }); };
  for (const m of z.matchAll(/(?<![\d./-])(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/g)) dazu(gueltig(Number(m[1]), Number(m[2]), Number(m[3])), m);
  for (const m of z.matchAll(/(?<![\d])(\d{1,2})\s?([./-])\s?(\d{1,2})\s?\2\s?(\d{4}|\d{2})(?!\d)/g)) { const j = jahrVoll(m[4]); dazu(gueltig(j, Number(m[3]), Number(m[1])) || (m[2] === "/" ? gueltig(j, Number(m[1]), Number(m[3])) : null), m); }
  for (const m of z.matchAll(/(?<!\d)(\d{1,2})(?:\.|st|nd|rd|th)?\s?([\p{L}|01]{3,10})\.?,?\s(\d{4})(?!\d)/gu)) dazu(gueltig(Number(m[3]), monatZahl(m[2]), Number(m[1])), m);
  return aus.sort((a, b) => a.von - b.von);
}
type Monat = { monat: string; von: number; bis: number };
const monatOk = (j: number, m: number) => (m >= 1 && m <= 12 && j >= 1950 && j <= new Date().getFullYear() + 1 ? `${j}-${zwei(m)}` : null);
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
const NIE_WORT = String.raw`(?:ein|aus)[\s./-]*(?:und\s+)?(?:aus)?tritts?(?:s?datum)?|eintr\.?|austr\.?|geb(?:urts?)?[\s.-]*(?:datum|tag|dat\.?)?|geboren(?:\s+am)?|g[üu]ltig(?:\s+(?:ab|seit|bis|von))?|tarif(?:lich)?(?:\s+(?:ab|seit|vom))?|(?:steuer|lohn|tarif|gehalts|entgelt)[\s-]?(?:klasse|gruppe|stufe)[^\d]{0,20}(?:ab|seit)|betriebszugeh[öo]rigkeit|besch[äa]ftigt\s+(?:ab|seit)|befristet|probezeit|jubil[äa]um\w*|st(?:eu)?er\s?karte|freibetrag|vertragsbeginn|rentenbeginn|beginn|stufenaufstieg|hire\s+date|start\s+date|date\s+of\s+(?:birth|joining|hire)|d\.?o\.?b\.?|joined|(?:ab|seit|since|from)`;
const NIE_DAVOR = new RegExp(String.raw`(?:^|[^\p{L}])(?:${NIE_WORT})[\s.:;|/*()-]*(?:am|dem|den|zum|vom|on)?[\s.:|]*$`, "iu"), NIE_KOPF = new RegExp(String.raw`(?:^|[^\p{L}])(?:eintritts?(?:datum)?|konzerneintritt|austritt(?:sdatum)?|geburts?[\s.-]*(?:datum|tag|dat\.?)|geb\.?[\s-]*dat\w*|g[üu]ltig\s+ab|tarif\s+ab|date\s+of\s+birth|hire\s+date|start\s+date)(?![\p{L}])`, "iu");
/** Zeilen über einen anderen Monat als den abgerechneten */
const ANDERER_MONAT = /r[üu]ckrechnung|nachberechnung|nachzahlung|nachverrechnung|korrektur|vormonat|aus\s+abrechnung|kumuliert|kumul|jahressumme|jahreswerte|resturlaub|urlaubsanspruch|lstb|lohnsteuer-?bescheinigung|year\s+to\s+date|\bytd\b/i;
/** Davor nennt der Monat das Formular oder den Druck („Druckdatum“, „Version 03/2020“), nicht die Abrechnung */
const NEBEN = /(?:druck\w*|version|stand|formular\w*|erstellt(?:\s+am)?|(?<![\p{L}])datum|ausgabe)[\s.:/-]*$/iu;
/** Steht dieses Datum/dieser Monat hinter „Eintritt“, „geb.“, „gültig ab“ … – oder in der Tabelle darunter? */
function nie(zeilen: string[], i: number, von: number, /** Monatsangabe, kein ganzes Datum */ monat = false): boolean {
  const davor = zeilen[i].slice(Math.max(0, von - 48), von); if (NIE_DAVOR.test(davor) || /konzerneintritt\w*[\s.:|]*$/i.test(davor)) return true;
  // Tabelle: „Personal-Nr.  Geburtsdatum  Eintritt“ und darunter nur Werte
  const kopf = zeilen[i - 1] || ""; return !/[\p{L}]{4,}[\s.:]*$/u.test(davor.trim()) && NIE_KOPF.test(kopf) && !tage(kopf).length && !monate(kopf).length && !/\b(?:abrechnungs(?:tag|datum)|zahl|auszahlungs)/i.test(kopf) && !(monat && MONAT_ETIKETT.some((r) => r.test(kopf)));
}
/** Manche PDF liefern die ganze Seite als eine Zeile: dann vor den Wörtern trennen, die auf dem Blatt eine eigene Zeile beginnen – nicht mitten im Satz („… Ihre Gehaltsabrechnung für …“). */
const LANGE = /(?<!\b(?:die|der|den|dem|das|[Ii]hre[rnms]?|[Dd]eine[rnms]?|meine[rnms]?|eine[rnms]?|zur|diese[rnms]?|letzte[rnms]?|und|von|mit|für|je|pro|als)\s)(?<=\s)(?=(?:Abrechnung der|Gehaltsabr|Lohnabr|Lohn- und|Entgeltabr|Verdienstabr|Bezügemitt|Personal|Pers\.|Eintritt|Geburts|Geb\.|Steuerklasse|Abrechnungs(?:monat|zeitraum)|Zeitraum|Zahltag|Lohnsteuer|Gesamt-?[Bb]rutto|Payslip|Pay (?:Slip|Period|Date)|Employee|Hire Date)\b|(?:Gehalts|Lohn|Entgelt|Verdienst)abrechnung\b)/g;
const zeilenVon = (text: string) => text.replace(/\r/g, "").split("\n").flatMap((z) => (z.length > 120 ? z.split(LANGE) : [z])).map((z) => ziffernGerade(z.replace(/[\t\u00a0]+/g, " "))).filter((z) => z.trim());

/** Jedes Vorkommen dieses Tages steht hinter „Eintritt“, „geboren“, „gültig ab“ … – dann ist es sicher nicht das Datum des Papiers. */
export function nurNieDatum(text: string, iso: string): boolean {
  const z = zeilenVon(text), funde = z.flatMap((x, i) => tage(x).filter((t) => t.iso === iso).map((t) => nie(z, i, t.von)));
  return funde.length > 0 && funde.every(Boolean);
}
/** Steht dieser Tag irgendwo im Text? */
export const tagImText = (text: string, iso: string) => zeilenVon(text).some((x) => tage(x).some((t) => t.iso === iso));

const MONAT_ETIKETT = [
  /(?:abr(?:echnungs|\.|echn\.)?|lohn|gehalts|entgelt|verdienst|bez(?:ü|u|ue)ge|zahl|auszahlungs)[\s-]*mon(?:at)?\b\.?(?:\s*\/\s*jahr)?|pay(?:roll)?\s+month/i,
  /(?:abrechnungs|entgelt|lohn|bezugs|verdienst)[\s-]*(?:zeitraum|periode)|pay(?:roll)?\s+period|period\s+(?:covered|ending)|(?:^|[^\p{L}])zeitraum/iu,
  /(?:^|[^\p{L}])(?:für\s+(?:den\s+)?monat|monat(?:\s*\/\s*jahr)?|periode|month|period)(?![\p{L}])/iu,
];
const ZAHLTAG = /(?:zahl(?:ungs)?tag|auszahlungs?(?:tag|datum)|ausgezahlt\s+am|auszahlung\s+(?:am|zum)|überweisung\s+(?:am|zum)|überwiesen\s+am|abrechnungs(?:tag|datum)|abrechnung\s+vom|valuta|wertstellung|pay(?:ment)?\s+date)[^\d]{0,24}$/i;

/** Datum einer Lohn-, Gehalts-, Bezüge- oder Rentenabrechnung; null = keine Abrechnung (dann gilt alles wie bisher). `art`: die Dokumentart, falls schon bekannt. */
/** Ein Brief, der eine Abrechnung nur erwähnt (Jobcenter fordert sie an, Arbeitgeber legt sie bei): Anrede, Gruß oder Betreff, oder kaum Beträge. Er behält sein Briefdatum (Fund HS-WPP 2, 02.01.2027). „Von: 01.03.2024“ ist ein Zeitraum, kein Absender. */
const nurErwaehnt = (text: string) => !(globalThis as { __lohnBriefAlt?: boolean }).__lohnBriefAlt /* nur Gegenprobe */ && (/sehr geehrte|guten tag|^\s*(?:hallo|liebe[rs]?)\b|mit freundlichen grüßen|viele grüße|^\s*(?:betreff|von|an|gesendet)\s*:(?!\s*\d)/im.test(text) || (text.match(/\d[.,]\d{2}(?![.\d])/g) || []).length < 2);
export function lohnDatum(text: string, o: { art?: string | null } = {}): LohnDatum | null {
  if ((globalThis as { __lohnDatumAlt?: boolean }).__lohnDatumAlt || !text || !/\d/.test(text)) return null; // __lohnDatumAlt: nur Gegenprobe
  const z = zeilenVon(text), kopf = z.slice(0, 25), ti = kopf.findIndex(titelZeile), artLohn = ART_LOHN.test((o.art || "").trim());
  const etikettDa = () => z.slice(0, 40).some((x) => MONAT_ETIKETT[0].test(x) || /abrechnungszeitraum/i.test(x));
  if (ti < 0 && !artLohn && !(etikettDa() && istGehaltsabrechnung(text))) return null;
  // ein Lohnbüro, das Lohnabrechnungen in Rechnung stellt, ein Darlehen, eine Lohnsteuerbescheinigung: keine Abrechnung
  if (nieLohn(text) || istLohnsteuerBeleg(text) || istMeldebescheinigung(text) || hatRechnungsMerkmal(z.slice(0, 40).join("\n"))) return null;
  // auch eine echte Abrechnung grüßt manchmal („Liebe Kolleginnen“, „An: Anna Erfunden“); ein E-Mail-Kopf bleibt ein Brief
  if (!artLohn && nurErwaehnt(text) && ((globalThis as { __lohnAnredeAlt?: boolean }).__lohnAnredeAlt /* nur Gegenprobe */ || /^\s*(?:betreff|gesendet)\s*:/im.test(text) || !(istEchteAbrechnung(text) || klarUeberschrieben(text)))) return null;
  if (!artLohn && LOHN_WORTE.filter((r) => r.test(text)).length < 2 && !istEchteAbrechnung(text)) return null;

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
  if (f) return { monat: f.monat, datum: zahltage.find((t) => t.iso.slice(0, 7) === f.monat)?.iso || letzter(f.monat), stelle: f.stelle.replace(/\s+/g, " ").slice(0, 90) };
  // kein Monat lesbar: Zahltag, sonst ein Datum, das als solches beschriftet ist, sonst das erste im Kopf – nie Eintritt, Geburt, „gültig ab“
  const rest = z.slice(0, 40).flatMap((x, i) => tage(x).filter((t) => !nie(z, i, t.von)).map((t) => ({ iso: t.iso, stelle: x.trim(), beschriftet: /(?<![\p{L}])(?:datum|erstellt\s+am|druckdatum|date)[\s.:]*$/iu.test(x.slice(0, t.von)) })));
  const w = zahltage[0] || rest.find((t) => t.beschriftet) || rest[0]; return { monat: null, datum: w?.iso || null, stelle: (w?.stelle || "").replace(/\s+/g, " ").slice(0, 90) };
}

/** Das Datum, das die Leser der App gefunden haben, für Abrechnungen berichtigt; bei allem anderen kommt es unverändert zurück. */
export const mitLohnDatum = (text: string, sonst: string | null | undefined, art?: string | null): string | null => { const l = lohnDatum(text, { art }); return l ? l.datum : sonst || null; };
/** Ergebnis des Briefkopf-Lesers mit dem berichtigten Datum – sonst stünde der Eintritt im Titel „Brief von …, 01.04.2015“. */
export function mitLohnKopf<T>(kopf: T, text: string): T {
  const l = lohnDatum(text); if (!l || !kopf || typeof kopf !== "object") return kopf;
  return { ...kopf, datum: l.datum ? { ...((kopf as { datum?: object | null }).datum || {}), wert: l.datum, fund: l.stelle } : null };
}
const tag = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
/** Titel mit dem neuen Datum an derselben Stelle; trug er das alte nicht, null. Eine „…abrechnung“ nennt den Monat, alles andere den Tag. */
export function titelMitDatum(titel: string, alt: string, neu: string): string | null {
  const wort = /^(?:[\p{L} -]*abrechnung|bezügemitteilung)(?= ·|$)/iu.test(titel); let t = titel.split(tag(alt)).join(wort ? monatWort(neu) : tag(neu));
  t = t.split(monatWort(alt)).join(monatWort(neu)); return t === titel ? null : t;
}
