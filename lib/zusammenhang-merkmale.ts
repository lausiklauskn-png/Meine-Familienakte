/**
 * 2.28.147 (Klaus' Gerätetest: eine Kontakt-Anfrage von heute wurde einer Lohnabrechnung von 2004 zugeschlagen): Woran zwei Unterlagen wirklich zusammengehören, aus dem GELESENEN
 * INHALT: beschriftete Nummern (Aktenzeichen, Kunden-, Vertrags-, Schadennummer …), Absender, Betreff, seltene Begriffe. Reine Rechnung, ohne Speicher und Oberfläche.
 * Es zählen nie: Tage, Jahre, Uhrzeiten, Geldbeträge, Bankdaten, Telefon- und Registernummern der Fußzeile, Dateinummern des Scanners, Allerweltswörter, der eigene Name.
 */
export const normal = (value: string) => value.toLocaleLowerCase("de").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9+]+/g, " ").trim();
const schluessel = (v: string) => normal(v).replace(/[ +]/g, "");
const ziffern = (v: string) => (v.match(/\d/g) || []).length;

const MONAT = "(?:januar|februar|m(?:ä|ae)rz|april|mai|juni|juli|august|september|oktober|november|dezember|jan|feb|mrz|apr|jun|jul|aug|sept?|okt|nov|dez)\\.?";
/** Tage, Monate, Uhrzeiten, Geld, IBAN – durch einen Strich ersetzt, damit sie weder eine Nummer sind noch zu einer dazugehören. */
const KEINE_NUMMER: RegExp[] = [
  /\b[A-Z]{2}\d{2}(?:\s?[0-9A-Z]{4}){3,7}(?:\s?[0-9A-Z]{1,3})?\b/g,
  /(?<!\d)\d{1,2}\s?\.\s?\d{1,2}\s?\.\s?(?:\d{4}|\d{2})(?!\d)/g, /(?<!\d)(?:19|20)\d\d-\d{2}-\d{2}(?:T[\d:.]+Z?)?/g, /(?<!\d)(?:19|20)\d\d(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?!\d)/g, /(?<!\d)(?:0[1-9]|[12]\d|3[01])(?:0[1-9]|1[0-2])(?:19|20)\d\d(?!\d)/g,
  new RegExp(`(?<!\\d)(?:\\d{1,2}\\.?\\s?)?${MONAT}\\s*(?:19|20)\\d\\d(?!\\d)`, "giu"), /(?<!\d)(?:0?[1-9]|1[0-2])[/.](?:19|20)\d\d(?!\d)/g, /(?<![\d/-])(?:19|20)\d\d(?:\s?[-–/]\s?(?:(?:19|20)\d\d|\d{2}))?(?![\d/]|-\d)/g,
  /(?<!\d)\d{1,2}:\d{2}(?::\d{2})?(?:\s?uhr)?/gi, /(?<![\d.,/-])\d{1,3}(?:[. ]\d{3})*,(?:\d{2}(?!\d)|-)/g, /(?:€|\beur\b)\s?\d[\d.,]*/gi, /\d[\d.,]*\s?(?:€|\beuro?\b|%|kwh\b|m²|km\b|kg\b)/gi];
const ohneTage = (t: string) => KEINE_NUMMER.reduce((x, m) => x.replace(m, " | "), t);

/** Zeilen, die auf jedem Brief desselben Absenders oder derselben Bank stehen. */
const STANDARD_ZEILE = /\biban\b|\bbic\b|bankverbindung|kontoinhaber|\bblz\b|registergericht|amtsgericht|handelsregister|\bhr[ab]\b|gesch(?:ä|ae)ftsf(?:ü|ue)hr|vorstand|aufsichtsrat|ust\.?\s?-?\s?id|umsatzsteuer-?id|gl(?:ä|ae)ubiger|steuer-?(?:nr|nummer|id)|\btel(?:efon)?\b|\bfax\b|www\.|https?:|@/iu;
export const ohneStandard = (text: string) => text.split(/\r?\n|\f/).filter((z) => !STANDARD_ZEILE.test(z)).join("\n");

const ARTEN: ReadonlyArray<readonly [string, string]> = [
  ["Aktenzeichen", "aktenzeichen|az|gesch(?:ä|ae)ftszeichen|gesch(?:ä|ae)fts-?nr|gz|kassenzeichen|buchungszeichen|(?:ihr|unser|mein|dein)e?\\s+zeichen"], ["Schadennummer", "schadens?-?\\s?(?:nummer|nr)|fall-?(?:nummer|nr)"], ["Vorgangsnummer", "vorgangs-?(?:nummer|nr|id)|ticket-?(?:nummer|nr|id)"],
  ["Vertragsnummer", "vertrags-?(?:nummer|nr)|vertragskonto(?:-?(?:nummer|nr))?|versicherungs(?:schein)?-?(?:nummer|nr)|policen?-?(?:nummer|nr)"], ["Kundennummer", "kunden-?(?:nummer|nr)|kd\\.?-?nr|mitglieds-?(?:nummer|nr)|teilnehmer-?(?:nummer|nr)|debitoren-?(?:nummer|nr)"],
  ["Rechnungsnummer", "rechnungs-?(?:nummer|nr)|rechnung\\s+nr|rg\\.?-?nr|beleg-?(?:nummer|nr)"], ["Auftragsnummer", "auftrags-?(?:nummer|nr)|bestell-?(?:nummer|nr)|reparatur-?(?:nummer|nr)|ger(?:ä|ae)te-?(?:nummer|nr)|serien-?(?:nummer|nr)"], ["Personalnummer", "personal-?(?:nummer|nr)|pers\\.?-?nr"]];
const BESCHRIFTET = new RegExp(`(?<![\\p{L}\\d])(?:${ARTEN.map(([, m]) => `(${m})`).join("|")})(?!\\p{L})\\s*(?:nr\\.?)?\\s*[.:#]*\\s*(?:lautet\\s+|ist\\s+)?`, "giu");
/** Der Wert: Stücke mit Ziffer, dazwischen höchstens kurze Großbuchstaben („4 B 77/26“, „S 12 AS 345/24“, „WF-7412-22“). */
const WERT = /^(?:[A-ZÄÖÜ]{1,4}[ -]?)?[A-Z]{0,4}\d[A-Z0-9]*(?:(?:\s?[-/.]\s?|\s)(?:[A-ZÄÖÜ]{1,3}\s)?[A-Z]{0,3}\d[A-Z0-9]*|[-/][A-Z0-9]+)*/;
export type Nummer = { art: string; wert: string; key: string };
export function beschriftete(text: string): Nummer[] {
  const t = ohneTage(text), aus: Nummer[] = [];
  for (const m of t.matchAll(BESCHRIFTET)) {
    const w = WERT.exec(t.slice(m.index + m[0].length, m.index + m[0].length + 40).split("\n")[0])?.[0].trim().replace(/[-/.\s]+$/, ""); if (!w || ziffern(w) < 3) continue;
    const key = schluessel(w); if (!aus.some((x) => x.key === key)) aus.push({ art: ARTEN[m.slice(1, ARTEN.length + 1).findIndex(Boolean)][0], wert: w.replace(/\s+/g, " "), key });
  }
  return aus;
}
const INTERN = /^(?:doc|dok|vorg|event|org|pers|person|case|fall|task|deadline|frist|obj|object|rel|img|scan|dokumentscan|foto|pxl|dsc|dcim|screenshot|bild|seite|page|whatsapp)[-_ ]?\d/i;
/** Alle Stücke mit genug Ziffern, auch ohne Beschriftung („zu 4711-22/09 teilen wir mit …“): sie zählen nur, wenn auf der ANDEREN Seite dieselbe Nummer beschriftet steht oder beide
 *  Seiten sie so tragen und sie Buchstaben und Ziffern mischt. */
export function stuecke(text: string): Map<string, string> {
  const aus = new Map<string, string>();
  for (const m of ohneTage(text).matchAll(/(?<![\p{L}\d+])(?=[\p{L}\d/.-]*\d)[A-Za-zÄÖÜ\d]+(?:[-/.][A-Za-zÄÖÜ\d]+)*(?![\p{L}\d])/gu)) { const w = m[0].replace(/\.[a-z]{2,4}$/i, ""), key = schluessel(w); if (ziffern(key) >= 3 && key.length >= 5 && !INTERN.test(w)) aus.set(key, w); }
  return aus;
}
const gemischt = (key: string) => /[a-z]/.test(key) && ziffern(key) >= 3;
/** Gemeinsame Nummer zweier Seiten, die aussagekräftigste zuerst. */
export type Nummern = { beschriftet: Nummer[]; stuecke: Map<string, string> };
export function gleicheNummer(a: Nummern, b: { beschriftet: ReadonlyMap<string, Nummer>; stuecke: ReadonlyMap<string, unknown> }): Nummer | null {
  for (const n of a.beschriftet) { const x = b.beschriftet.get(n.key); if (x && (ziffern(n.key) >= 5 || x.art === n.art)) return n; if (ziffern(n.key) >= 5 && b.stuecke.has(n.key)) return n; }
  for (const [key, wert] of a.stuecke) { const x = ziffern(key) >= 5 ? b.beschriftet.get(key) : undefined; if (x) return x; if (gemischt(key) && b.stuecke.has(key)) return { art: "Kennung", wert, key }; }
  return null;
}
export const nummerSatz = (n: Nummer) => `${n.art === "Aktenzeichen" ? "gleiches" : "gleiche"} ${n.art} ${n.wert}`;

/** Betreff: nach „Betreff:“/„Betr.:“, sonst die letzte sprechende Zeile vor der Anrede. */
export function betreffAus(text: string): string {
  const kopf = text.slice(0, 3000), m = /(?:^|\n)\s*betr(?:eff|\.)?\s*:\s*([^\n]{4,160})/i.exec(kopf); if (m) return m[1].trim();
  const i = kopf.search(/(?:^|\n)\s*(?:sehr geehrte|liebe[rs]?\s|guten tag|hallo\s)/i); if (i < 1) return "";
  return kopf.slice(0, i).split("\n").map((z) => z.trim()).filter(Boolean).slice(-3).reverse().find((z) => z.length <= 120 && !STANDARD_ZEILE.test(z) && !/\b\d{5}\s+\p{L}/u.test(z) && (ohneTage(z).match(/\p{L}{4,}/gu) || []).length >= 2) || "";
}

/** Wörter, die in fast jeder Akte vorkommen: Arten von Schriftstücken, Bereiche, Monate, Höflichkeit, die App selbst. */
const ALLERWELT = new Set(normal(`aber alle allem allen aller alles also andere anderen anderer auch auf aus bald beim bereits bitte dabei damit danach dann darf dass deine deinen deiner denn der deren deshalb diese diesem diesen dieser dieses doch dort durch eigene eigenen einem einen einer eines eine erst etwas euch euer
  frau freundlichen gegen geehrte geehrten geehrter gerne grüße grüßen guten habe haben hatte heute herr herrn hier ihnen ihre ihrem ihren ihrer immer jeder jetzt kann keine keinen können kommt letzte letzten liebe lieber mehr mein meine meinem meinen meiner mich muss nach neue neuen neuer nicht noch nur oder ohne schon sehr sein seine seit sich sind soll sowie teil
  über unser unsere unserem unseren unserer unter viele vielen vom von vor wegen weiter weitere weiterhin wenn werden wieder wird wollen worden wurde wurden zurück zwischen
  abrechnung abschluss absender akte aktenzeichen allgemein anfrage anfragen angaben angebot anhang anlage anlagen anmeldung anruf anschreiben antrag antwort anzeige arbeit archiv arzt aufforderung aufgabe auftrag auskunft ausweis auszug bank beantwortet beitrag beleg benachrichtigung bericht bescheid bescheinigung bestätigung bestellung betrag betreff bild brief datei datum dokument dokumente dokumentart eingang einladung einzahlung
  email empfänger entwurf ergebnis erinnerung erinnerungen erklärung erledigt ersatz fall familie familienakte familienkalender firma formular foto fragen frist garantie gehalt gehaltsabrechnung geld gesamt gesellschaft gespräch gesundheit gutschrift handwerker haushalt haus hinweis info information informationen jahr jahre jahren kalender kasse kassenbon kaufen kauf kinder konto kontakt kontakte kontoauszug kopie korrespondenz kosten kunde kunden kundennummer kündigung
  leben leistung leistungen lieferung liste lohn lohnabrechnung mahnung mail meldung minuten mitteilung mobilität monat monate monatlich montag dienstag mittwoch donnerstag freitag samstag sonntag nachricht nachweis name notiz notizen nummer objekt offen offene ordner original paket person personen persönliche pflege plan post private privat problem protokoll prüfen rechnung rechnungen rechnungsnummer reparatur rückfrage rückmeldung schaden schreiben schule seite seiten sendung service sonstige sonstiges stand
  steuer steuern straße stadt stunden tage tagebuch telefon telefonat termin termine text titel uhr umzug unterlage unterlagen unterschrift urlaub verein vereinbarung vereinbart verlängerung versicherung versicherungen versicherungsfall vertrag verträge verwaltung vollmacht vorgang vorgänge vorsorge wasser werbung wichtig wohnen wohnung zahlung zeugnis zuordnung zusammenhang zustellung
  januar februar märz april mai juni juli august september oktober november dezember behörden finanzen konten energie garten grundstück einkäufe garantien rente sozialversicherung auto motorrad technik geräte reparaturen abonnements erbschaft vollmachten reisen freizeit ärztliche befund test probe beispiel erfunden manuell benutzer bestätigt benutzerbestätigter offener`).split(" "));
const stamm = (w: string) => (w.length > 6 ? w.replace(/(?:en|er|es|em|e|n|s)$/, "") : w);
const ALLERWELT_STAMM = new Set([...ALLERWELT].map(stamm));
/** Begriffe, die etwas aussagen: ab 5 Buchstaben, keine Allerweltswörter, keine Zahlen, nicht das Wort „Vorgangsnummer“ selbst (erst ihr Wert sagt etwas). Grundform → Wort, wie es dasteht. */
export function begriffe(text: string): Map<string, string> {
  const aus = new Map<string, string>();
  for (const m of text.matchAll(/\p{L}{5,}/gu)) { const n = normal(m[0]); if (n.includes(" ") || n.length < 5 || /nummern?$/.test(n) || ALLERWELT.has(n)) continue; const s = stamm(n); if (!ALLERWELT_STAMM.has(s) && !aus.has(s)) aus.set(s, m[0]); }
  return aus;
}
const RECHTSFORM = /(?<![\p{L}])(?:gmbh|mbh|ag|kg|ohg|gbr|ug|se|eg|e\.?\s?v\.?|co\.?|inc\.?|ltd\.?|haftungsbeschr\p{L}*)(?![\p{L}])|&/giu;
/** Wörter eines Namens ohne Klammerzusatz und Rechtsform. */
export const nameWoerter = (name: string) => normal(name.replace(/\([^)]*\)/g, " ").replace(RECHTSFORM, " ")).split(" ").filter((w) => w.length >= 2);
/** Taugt der Name als Merkmal? („Post“, „Bank“, „Arzt“ allein nicht.) */
export const nameTaugt = (w: readonly string[]) => w.join("").length >= 5 && w.some((x) => x.length >= 4 && !ALLERWELT.has(x));
export const gleicheWoerter = (a: readonly string[], b: readonly string[]) => { const [k, l] = a.length <= b.length ? [a, b] : [b, a]; return nameTaugt(k) && k.every((x) => l.includes(x)); };
