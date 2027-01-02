// src/domain/auszugText.js
// Leser „Text eines Kontoauszugs → Umsätze“ (rein, testbar, kein Netz, kein DOM).
// Quelle: der Text eines Kontoauszugs, wie er aus einem PDF (Textebene) oder aus der
// Texterkennung (OCR) kommt. Liefert dieselbe Form wie parseBankauszug (bankimport.js)
// mit format 'text' und zusätzlich je Umsatz `unsicher`/`grund`, `rechnungsnummern`,
// sowie `saldoStimmt` und `warnungen` für den ganzen Auszug.
//
// Allgemein gebaut, nicht für eine Bank: erkennt Umsatzzeilen am Datum vorn (TT.MM.,
// TT.MM.JJ, TT.MM.JJJJ, JJJJ-MM-TT, auch zwei Daten Buchung/Wert) und am Betrag hinten
// (Vorzeichen vorn oder hinten, „S“/„H“, „Soll“/„Haben“, CR/DR, oder getrennte Spalten
// Soll/Haben bzw. Belastung/Gutschrift über die Spaltenlage der Kopfzeile). Mehrzeilige
// Verwendungszwecke werden angehängt; Seitenumbrüche (Übertrag, Blatt/Seite, wiederholte
// Kopfzeile) und Fußzeilen (Hinweise der Bank) werden übersprungen.
//
// EHRLICHER HINWEIS: Der Text ist eine Lesung, keine Buchung. Darum rechnet der Leser
// Anfangssaldo + Umsätze gegen den Endsaldo (und, falls gedruckt, gegen „Summe
// Belastungen/Gutschriften“, gegen Überträge, eine Saldo-Spalte und den nächsten Auszug im
// selben Text; saldoRechnung.js). Fehlt ein Vorzeichen, wird es nur aus der Rechnung
// hergeleitet und so gekennzeichnet; gehen zwei Lesarten auf, steht beides in `saldoFrage`. Unleserliche Beträge (Texterkennung) werden nur dann
// eingesetzt, wenn genau eine Lesart die Gegenrechnung schließt — auch dann bleibt die
// Zeile „unsicher“. Stimmt die Gegenrechnung nicht, sind ALLE Umsätze unsicher. Keine
// Zeile wird still verworfen: was wie ein Umsatz aussieht, aber keinen lesbaren Betrag
// hat, kommt mit betragCent null und Grund zurück.

import { gegenrechnen } from './saldoRechnung.js';

// ---------- kleine Helfer ----------

// Nie mitten in einer Zahl anfangen: „1,200.00“ ist 1.200,00 und nicht 200,00; „19,194,48“ ist verlesen (28.12.2026).
const BETRAG_KERN = String.raw`(?<!\d)(?<!\d[.,':;·’])(?:\d{1,3}(?:[.']\d{3})+|\d{1,3}(?:,\d{3})+(?=\.)|\d+)[,.]\d{2}`;
// Betrag mit Vorzeichen/Kennzeichen, am Zeilenende (danach höchstens EUR/€).
const BETRAG_ENDE = new RegExp(String.raw`([+\-])?\s?(${BETRAG_KERN})(?![\d])\s?[.°'"]?\s?([+\-]|S\b|H\b|Soll\b|Haben\b|CR\b|DR\b|Cr\b|Dr\b)?\s*(?:EUR|€)?\s*$`, 'i');
const BETRAG_ALLE = new RegExp(String.raw`([+\-])?\s?(${BETRAG_KERN})(?![\d])\s?([+\-](?![\d])|S\b|H\b|Soll\b|Haben\b|CR\b|DR\b)?`, 'gi');

// Was am Ende hinter dem Betrag steht (02.01.2027, Klaus: „das Minus hinter der Zahl wurde nicht erkannt“). Ein Minus hinter der Währung, hinter einem Tabellenstrich, mit
// Abstand in eigener Spalte oder als Klammer gilt als Minus; ein verlesenes Zeichen (_ ~ = ¬ · * ,) ist nur ein Hinweis darauf, das sagt die Rechnung.
const HINTER_WAEHRUNG = new RegExp(String.raw`(${BETRAG_KERN})\s*(?:EUR|€)\s*([+\-]|S|H|Soll|Haben)\s*$`, 'i');
const MINUS_MIT_REST = new RegExp(String.raw`(${BETRAG_KERN}\s?[+\-])\s?[.,'’"°|]+\s*$`);
const MINUS_FERN = new RegExp(String.raw`(${BETRAG_KERN})(\s{2,})([+\-])\s*$`);
const KLAMMER = new RegExp(String.raw`\(\s?(${BETRAG_KERN})\s?\)\s*(?:EUR|€)?\s*$`, 'i');
const ZEICHEN_VERLESEN = new RegExp(String.raw`(${BETRAG_KERN})\s?[_~=¬·*,]{1,2}\s*(?:EUR|€)?\s*$`, 'i');
const AM_BETRAG_DAVOR = new RegExp(String.raw`${BETRAG_KERN}$`);
/** @returns {{z:string, zeichen:''|'fern'|'verlesen'}} dieselbe Zeile mit dem Zeichen direkt hinter dem Betrag */
function zeichenHinten(zeile) {
  let z = zeile.replace(/\s*\|\s*$/, '');
  z = z.replace(HINTER_WAEHRUNG, '$1$2').replace(MINUS_MIT_REST, '$1');
  if (MINUS_FERN.test(z)) return { z: z.replace(MINUS_FERN, '$1$3'), zeichen: 'fern' };
  if (KLAMMER.test(z)) return { z: z.replace(KLAMMER, ' $1-'), zeichen: 'fern' };
  if (ZEICHEN_VERLESEN.test(z)) return { z: z.replace(ZEICHEN_VERLESEN, '$1'), zeichen: 'verlesen' };
  return { z, zeichen: '' };
}

function centAus(kern) {
  // Letztes Trennzeichen vor genau zwei Ziffern ist das Komma; alles davor sind Tausender.
  const m = String(kern).match(/^(.*)[,.](\d{2})$/);
  if (!m) return null;
  const ganz = m[1].replace(/[.,']/g, '');
  if (!/^\d+$/.test(ganz)) return null;
  return Number(ganz) * 100 + Number(m[2]);
}

function kennzeichenRichtung(vorne, hinten) {
  const h = String(hinten || '').toLowerCase();
  if (vorne === '-' || h === '-' || h === 's' || h === 'soll' || h === 'dr') return 'ausgabe';
  if (vorne === '+' || h === '+' || h === 'h' || h === 'haben' || h === 'cr') return 'einnahme';
  return null;
}

// Texterkennung: O/o statt 0, l/I statt 1 in Zifferngruppen.
function ziffernFix(s) {
  return String(s).replace(/[OoIl](?=[\d.,]*\d)|(?<=\d[\d.,]*)[OoIl]/g, (c) => (c === 'O' || c === 'o' ? '0' : '1'));
}

function norm(s) {
  return String(s || '').toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
}

// ---------- Datum ----------

const DATUM_VORN = /^\s*([0-9OoIl]{1,2})[.,]([0-9OoIl]{1,2})[.,]?((?:[0-9OoIl]{4}|[0-9OoIl]{2})(?![\d.,:]))?/;
const ISO_VORN = /^\s*(\d{4})-(\d{2})-(\d{2})/;

function zahl(s) { return Number(ziffernFix(s)); }

/** Liest ein oder zwei Daten am Zeilenanfang. @returns {{daten:Array<{t,m,j}>, rest:string}|null} */
function datenVorn(zeile) {
  let rest = zeile;
  const daten = [];
  for (let i = 0; i < 2; i++) {
    let m = rest.match(ISO_VORN);
    let d;
    if (m) d = { t: Number(m[3]), m: Number(m[2]), j: Number(m[1]) };
    else {
      m = rest.match(DATUM_VORN);
      if (!m) break;
      // „08.57“ (Uhrzeit) oder „1.OG“ sind kein Datum: Tag/Monat prüfen; ohne Jahr muss ein Punkt folgen,
      // es sei denn, ein zweites Datum oder Leerraum schließt sich an.
      d = { t: zahl(m[1]), m: zahl(m[2]), j: m[3] ? zahl(m[3]) : null };
      if (d.j != null && d.j < 100) d.j += 2000;
      const ende = m[0];
      if (!d.j && !/[.,]$/.test(ende) && i === 0 && !/^\s/.test(rest.slice(ende.length))) break;
      // Zweites Datum ohne Punkt nach einem ersten mit Punkt ist eine Uhrzeit („11.03. 16.04 GIROCARD“).
      if (i === 1 && !d.j && !/[.,]$/.test(ende) && daten[0] && daten[0]._punkt) break;
      d._punkt = /[.,]$/.test(ende);
    }
    if (!(d.t >= 1 && d.t <= 31 && d.m >= 1 && d.m <= 12)) break;
    daten.push(d);
    rest = rest.slice(m[0].length).replace(/^\s*[/|]?\s*/, (x) => (x.includes('/') || x.includes('|') ? ' ' : x));
    if (!/^\s/.test(rest) && rest.length) {
      // Datum klebt an Text („03.03.SEPA…“) — nur gelten lassen, wenn es ein vollständiges TT.MM. war.
      if (i === 0 && !/[.,]$/.test(m[0])) return null;
    }
  }
  if (!daten.length) return null;
  return { daten, rest };
}

function iso(d, jahrFuer) {
  if (!d) return '';
  const j = d.j || jahrFuer(d);
  if (!j) return '';
  return `${j}-${String(d.m).padStart(2, '0')}-${String(d.t).padStart(2, '0')}`;
}

// ---------- Zeilenarten ----------

const SALDO_WORT = /(kontostand|saldo|guthaben\s+(?:am|vom)|stand\s+(?:am|vom)|anfangsbestand|endbestand|schlussbestand)/i;
const SALDO_ALT = /(alt|anfang|vortrag|vorher|letzt|start|eröffnung|eroeffnung|vorig)/i;
const SALDO_NEU = /(neu|end|schluss|aktuell)/i;
const UEBERTRAG = /(übertrag|uebertrag|ubertrag|zwischensumme|vortrag\s+(?:auf|von)\s+(?:blatt|seite))/i;
const SEITE = /^\s*(?:(?:seite|blatt)\s+\d+(?:\s*(?:von|\/)\s*\d+)?|-\s*\d+\s*-)\s*$/i;
const SUMME = /\bsumme\b|\bsummen\b|\bgesamtumsatz|\bumsatzsumme/i;
// Hinweise der Bank am Fuß einer Seite — beenden einen Verwendungszweck.
const FUSS = /(einwendungen|kontoüberziehung|kontoueberziehung|sollzins|habenzins|bitte prüfen|bitte pruefen|vorstand|aufsichtsrat|handelsregister|\bhrb\b|\bgenr\b|amtsgericht|ust-?id|rechnungsabschluss\s+gilt|einlagensicherung|seite\s+\d+\s+von\s+\d+|blatt\s+\d+\s+von\s+\d+|kontoauszug\s+nr|auszug\s+nr)/i;
const TRENNER = /^\s*[-=_*·.]{8,}\s*$/;
const KOPF = /(bu-?tag|buchungs?tag|buchung|datum|valuta|wert(?:stellung)?)\b.*\b(betrag|umsatz|soll|haben|belastung|gutschrift|eur)\b/i;

// Buchungsarten (der „Vorgang“ in der Umsatzzeile), nach Richtung, wo sie eindeutig sind.
const ART_EIN = /(gutschrift|zahlungseingang|eingang|lohn|gehalt|rente|erstattung|zinsgutschrift|bareinzahlung|einzahlung|habenzins|überweisungseingang|ueberweisungseingang)/i;
const ART_AUS = /(lastschrift|abbuchung|kartenzahlung|kartenumsatz|girocard|maestro|debitkarte|entgelt|gebühr|gebuehr|barauszahlung|bargeldauszahlung|auszahlung|geldautomat|dauerauftrag|überweisung|ueberweisung|echtzeit|online-?banking|kontoführung|kontofuehrung|abschluss|sollzins)/i;
const BUCHUNGSART = /^(?:(?:sepa|basis|firmen|echtzeit|online|dauer|einzel|sammel|euro)[-\s]?)*(?:lastschrift(?:einzug)?|basislastschrift|überweisung(?:sgutschrift)?|ueberweisung(?:sgutschrift)?|gutschrift|dauerauftrag|kartenzahlung|kartenumsatz|girocard|entgelt(?:abrechnung|abschluss)?|abschluss|abrechnung|zinsen|rechnungsabschluss|bargeldauszahlung|barauszahlung|bareinzahlung|auszahlung|einzahlung|umbuchung|zahlungseingang|zahlungsausgang|lohn|gehalt|rente|storno|rückbuchung|rueckbuchung|retoure|kontoführung|kontofuehrung|gebühren|gebuehren)(?:\s+(?:girocard|maestro|visa|debit|inland|ausland|sepa|online|beleglos|lastschrift))*\b[\s:.-]*/i;
const BANKINTERN = /^(?:entgelt|abschluss|rechnungsabschluss|zinsen|kontoführung|kontofuehrung|gebühren|gebuehren|sollzins|habenzins)/i;
const BAR = /^(?:bargeld\w*|bar(?:auszahlung|einzahlung|geld)\w*|geldautomat\w*|auszahlung\s+(?:geldautomat|ga)\b|einzahlung\b)/i;
const FIRMENNAME = /\b(bank|sparkasse|eg|ag|gmbh|kasse|se|kg)\b/i;

// ---------- Rechnungsnummern ----------

// Kennwörter, nach denen eine Rechnungs-/Belegnummer steht (Groß/Klein egal).
const RE_KENN = String.raw`(?:rechnungs?(?:-?\s?(?:nummer|nr)\.?)?|rechn\.?|rg\.?\s?-?\s?nr\.?|rg\.?|re\.?\s?-?\s?nr\.?|re\.?|r\.?-?nr\.?|beleg(?:-?\s?nr\.?|nummer)?|invoice(?:\s?(?:no|nr|number|#)\.?)?|inv\.?\s?(?:no\.?)?|schlussrechnung|abschlagsrechnung|teilrechnung|gutschrift(?:s-?nr\.?)?)`;
const KENN_RE = new RegExp(String.raw`(?<![A-Za-zÄÖÜäöüß])${RE_KENN}(?:\s?(?:nr|no|nummer)\.?)?\s?[:.#]?\s?(?=[A-Z]{0,4}-?\d)`, 'gi');
// Die Nummer selbst (Groß-/Kleinschreibung zählt): Ziffern, Bindestriche, Schrägstriche, kurze Buchstabenteile
// („RE-2025-0102“, „2025-Q4-017“, „26-ER-0081447“, „2026/17“, „2026 0087“).
const NR_RE = /(?:[A-Z]{1,4}-?)?\d[\dA-Z]*(?:[-\/.](?=[\dA-Z]*\d|[A-Z]{1,3}[-\/]\d)[\dA-Z]+)*(?:\s\d{2,}(?=\s|$)|\s\d{3,}(?![\d,.]))*/y;
// Nummern mit Rechnungs-Vorsatz ohne Kennwort: RE-2025-0102, AR-2025-0231, SR-2026-164, GS-2025-0031.
const RE_VORSATZ = /(?<![A-Za-z0-9-])((?:RE|RG|AR|SR|GS|TR)-\d{2,4}[-\/]\d{2,}[\dA-Z-]*)/g;
// Übliche Belegnummer aus Kürzel, Jahr und laufender Nummer: AK-25-1047, ZM-2026-01877, B-2025-0417.
const JAHR_NR = /(?<![A-Za-z0-9-])([A-Z]{1,3}-(?:\d{2}|(?:19|20)\d{2})-\d{3,7})(?![\dA-Za-z-])/g;
// Was KEINE Rechnungsnummer ist (Kennwort direkt davor).
const KEINE_NR = /(kd|kunden?|kundennr|mandat|mandats|vertrag|vertrags|vk|kassenzeichen|kz|stnr|st\.?-?nr|steuer\w*|mitgl|mitglieds\w*|rv-?nr|iban|bic|auftrag|az|aktenzeichen|police|versicherungsschein|vs-?nr|personal\w*|ref|referenz|end-?to-?end|eref|mref|cred|gläubiger-?id|glaeubiger-?id)\.?\s?-?\s?(?:nr\.?|nummer)?\s?[:.]?\s?$/i;

/** Liest eine Nummer ab Stelle `ab` (für Rechnungsnummern). @returns {string} */
export function nummerAb(text, ab) {
  NR_RE.lastIndex = ab;
  const m = NR_RE.exec(String(text || ''));
  return m ? m[0] : '';
}

function nummernSammeln(liste) {
  const fest = (x) => x.replace(/[^0-9A-Za-z]/g, '').toUpperCase();
  const out = [];
  for (const roh of liste) {
    const n = String(roh || '').trim().replace(/^[-\/.]+|[-\/.,;:]+$/g, '');
    if ((n.match(/\d/g) || []).length < 3) continue;
    if (/^\d{1,2}\.\d{1,2}\.(\d{2,4})?$/.test(n)) continue;          // Datum
    if (/^(19|20)\d{2}$/.test(n)) continue;                         // nur ein Jahr
    if (/^[A-Z]{2}\d{2}(?:\s?[0-9A-Z]{4}){3,}/.test(n)) continue;    // IBAN
    const k = fest(n);
    const i = out.findIndex((x) => fest(x).includes(k) || k.includes(fest(x)));
    if (i < 0) out.push(n);
    else if (k.length > fest(out[i]).length) out[i] = n;            // die längere Schreibweise behalten
  }
  return out;
}

/**
 * Rechnungsnummern aus einem Verwendungszweck (best-effort, lieber leer als falsch).
 * Kunden-, Mandats-, Vertragsnummern, Kassenzeichen, Steuernummern und IBAN sind keine.
 * @returns {string[]}
 */
export function rechnungsnummernAusZweck(zweck, opts = {}) {
  const s = String(zweck || '');
  const funde = [];
  let m;
  KENN_RE.lastIndex = 0;
  while ((m = KENN_RE.exec(s))) {
    const davor = s.slice(Math.max(0, m.index - 20), m.index);
    if (/(kd|kunden?|vertrag|mandat)[\s.-]*$/i.test(davor)) continue;
    const nr = nummerAb(s, m.index + m[0].length);
    if (nr) funde.push(nr);
  }
  // Kürzel-Jahr-Nummer ohne Kennwort nur bei Zahlungen, die wir leisten: bei Eingängen von Kassen und Ämtern
  // sind solche Kürzel meist Schadens-, Leistungs- oder Versichertennummern.
  for (const re of opts.richtung === 'ausgabe' ? [RE_VORSATZ, JAHR_NR] : [RE_VORSATZ]) {
    re.lastIndex = 0;
    while ((m = re.exec(s))) {
      if (KEINE_NR.test(s.slice(0, m.index))) continue;
      funde.push(m[1]);
    }
  }
  return nummernSammeln(funde);
}

// ---------- Betrag am Zeilenende ----------

/**
 * Liest den Betrag (oder zwei: Betrag + laufender Saldo) am Zeilenende.
 * @returns {{cent:number, vorne:string, hinten:string, start:number, ende:number, zweiter?:object}|{unleserlich:string, start:number}|null}
 */
function betragHinten(zeile, mitBuchstaben = false) {
  const { z, zeichen } = zeichenHinten(zeile), b = betragAmEnde(z, mitBuchstaben);
  return b && zeichen && !b.unleserlich ? { ...b, zeichen } : b;
}
function betragAmEnde(zeile, mitBuchstaben) {
  // „1 409,46 Haben“, „1.409 46 DR“: Wörter hinter der Zahl gelten wie S und H, auch wenn die Zahl verlesen ist (bis 0.1.38 brach das Einlesen daran ab).
  // Leerraum am Komma („1.177, 18H“, „1.142 ,378H“) gehört nicht in den Betrag.
  // Ein verlesener Tausenderpunkt („8:149,45“, „694-668,79“, „8 .247,06“) gilt wie ein fehlender: Leerraum, beide Lesarten gehen in die Gegenrechnung.
  const z = zeile.replace(/\s+$/, '').replace(/(\d[\d.,']*)\s?(soll|dr|haben|cr)$/i, (x, n, w) => `${n} ${/^[sd]/i.test(w) ? 'S' : 'H'}`).replace(/(\d)\s?([,.])[,.]{0,2}\s?(\d{2}(?:\S{0,3}|\s[SH+-])?)$/, '$1$2$3').replace(/(?<=\d)[’‘´`](?=\d{3})/g, "'")
    .replace(/(?<=(?<!\d)\d{1,3})(?:\s?[:;·•*_]\s?|\s[.,]\s?|[.,]{2,}\s?|[.,]\s|-|\s\s)(?=\d{3}(?:[^\dA-Za-z]{1,2}\d{3})*[.,]\d{2}(?!\d)\s?[+\-SH]?\s*(?:EUR|€)?$)/gi, ' ');
  const fix = z.replace(/[0-9OoIl.,']+(?:\s?[SH5$8+\-])?\s*$/, (x) => ziffernFix(x));
  const m = fix.match(BETRAG_ENDE);
  // „500,00- 1.700,00“: das Minus klebt am Betrag davor und gehört zu ihm, nicht zum Kontostand dahinter (bis 0.1.41 umgekehrt).
  // Mit Leerraum auf beiden Seiten („603,49 - 1.673,53“) ebenso; „500,00 -1.000,00“ ist ein Kontostand im Minus.
  if (m && m[1] && (AM_BETRAG_DAVOR.test(fix.slice(0, m.index)) || (/^.\s/.test(m[0]) && AM_BETRAG_DAVOR.test(fix.slice(0, m.index).trimEnd())))) { const rest = m[0].slice(1); m.index += 1; m[0] = rest; m[1] = ''; }
  if (m) {
    const cent = centAus(m[2]);
    // „1 409,46“: der Punkt fehlt vielleicht. Nicht 409,46 nehmen, sondern beide Lesarten zur Saldo-Gegenrechnung geben.
    const luecke = /(?:(?<![^\s])([+-])\s?|(?<![\d.,\/+-]))([1-9]\d{0,2}(?: \d{3})*)[ \u00a0\u202f]$/.exec(fix.slice(0, m.index + m[0].length - m[0].replace(/^\s+/, '').length));
    if (cent != null && luecke && /^\d{3}(?:[.']\d{3})*[,.]\d{2}$/.test(m[2]) && !m[1]) return { unleserlich: `${luecke[1] || ''}${luecke[2]} ${m[2]}${m[3] ? ' ' + m[3] : ''}`, start: luecke.index, luecke: true };
    if (cent != null) {
      const start = m.index + (m[0].length - m[0].replace(/^\s+/, '').length);
      const res = { cent, vorne: m[1] || '', hinten: m[3] || '', start, ende: fix.length };
      // Zweiter Betrag davor? (Spalten Betrag + Saldo, oder Soll + Haben)
      const davor = fix.slice(0, start).replace(/\s+$/, '');
      const m2 = davor.match(BETRAG_ENDE);
      if (m2 && /\s{2,}$|\s$/.test(fix.slice(0, start)) && centAus(m2[2]) != null) {
        const s2 = m2.index + (m2[0].length - m2[0].replace(/^\s+/, '').length);
        res.zweiter = { cent: centAus(m2[2]), vorne: m2[1] || '', hinten: m2[3] || '', start: s2, ende: davor.length };
      }
      return res;
    }
  }
  // Unleserlicher Betrag: Ziffernhaufen am Ende (z. B. „95,2055“, „3919535“, „23,190 5“).
  const u = fix.match(/(?:^|\s)((?:[\d.,']*\d[\d.,']*)(?:[°.]?\s?[\dSHsh$°]{1,3})?)\s*$/);
  if (u && (u[1].match(/\d/g) || []).length >= 3 && /[,.]|\d{5,}/.test(u[1])) {
    return { unleserlich: u[1], start: u.index + u[0].indexOf(u[1]) };
  }
  if (mitBuchstaben) {
    // Ganz verlesener Betrag mit Buchstaben dazwischen („1e1777, 1880“, „Ae177180h“): nur die Ziffern zählen.
    const w = fix.match(/(?:^|\s)((?:\S*\d\S*)(?:\s\S*\d\S*){0,2})\s*$/);
    if (w && (w[1].match(/\d/g) || []).length >= 4) return { unleserlich: w[1], start: w.index + w[0].indexOf(w[1]), ganzVerlesen: true };
  }
  return null;
}

// Mögliche Lesarten eines unleserlichen Betrags (Kosten steigen mit der Gewagtheit).
function lesarten(roh, mitKennzeichen) {
  const out = [];
  const vorn = /^[+-]/.test(roh) ? (roh[0] === '-' ? 'ausgabe' : 'einnahme') : null;      // „-1 409,46“
  if (vorn) return lesarten(roh.slice(1), mitKennzeichen).map((x) => ({ ...x, r: vorn }));
  const s = roh.replace(/\s/g, '');
  const kenn = (rest) => {
    if (!rest) return { r: null, ok: true };
    if (rest === '-' || rest === '+') return { r: rest === '-' ? 'ausgabe' : 'einnahme', ok: true };
    // Kennzeichen hinten, davor höchstens ein verlesenes Zeichen (Leerraum als „5“, „°“, „.“).
    const m = rest.match(/^[\d°.'"]?([S5$sH8h])$/) || rest.match(/^([S5$s]{2}|[H8h]{2})$/);
    if (!m) return /^[\d°.'"]$/.test(rest) ? { r: null, ok: true, junk: true } : { r: null, ok: false };
    return { r: /[S5$s]/.test(m[1].slice(-1)) ? 'ausgabe' : 'einnahme', ok: mitKennzeichen };
  };
  if (/[^\d.,'°SHsh$+-]/.test(s)) return out;      // Buchstaben dazwischen: keine Lesart, nur die Gegenrechnung
  const l = /^(\d{1,3}(?: \d{3})*)\s(\d{3}(?:[.']\d{3})*)[,.](\d{2})\s?([+\-SHsh])?$/.exec(roh.trim());
  if (l) { const k = kenn(l[4] || ''); out.push({ cent: Number(l[2].replace(/\D/g, '')) * 100 + Number(l[3]), r: k.r, kosten: 1 }); }   // die Zahl davor gehört zum Text
  const komma = s.search(/[,.](?=\d{2}[^,.]*$)/);
  if (komma > 0) {
    const ganz = s.slice(0, komma).replace(/[.,']/g, '');
    const cents = s.slice(komma + 1, komma + 3);
    const rest = s.slice(komma + 3);
    const k = kenn(rest);
    if (/^\d+$/.test(ganz) && k.ok) out.push({ cent: Number(ganz) * 100 + Number(cents), r: k.r, kosten: k.junk ? 2 : 1 });
  } else {
    const d = s.replace(/[.']/g, '');
    if (/^\d+$/.test(d)) {
      for (let i = 1; i <= d.length - 2; i++) {
        for (const sprung of [0, 1]) {   // 1 = das Komma wurde als Ziffer gelesen
          const c = d.slice(i + sprung, i + sprung + 2);
          if (c.length < 2) continue;
          const k = kenn(d.slice(i + sprung + 2));
          if (!k.ok) continue;
          out.push({ cent: Number(d.slice(0, i)) * 100 + Number(c), r: k.r, kosten: 2 + sprung + (k.junk ? 1 : 0) });
        }
      }
    }
  }
  return out;
}

// ---------- Hauptleser ----------

/** Sieht der Text wie ein Kontoauszug aus (und nicht wie MT940/CAMT)? */
export function istAuszugText(text) {
  const s = String(text || '');
  if (/(^|\n):61:/.test(s) || /<(?:[\w.-]+:)?(?:Ntry|Stmt|BkToCstmrStmt)\b/.test(s)) return false;
  if (!/(kontoauszug|kontostand|saldo|\biban\b|buchungstag|bu-?tag|valuta|wertstellung|umsätze|umsaetze|auszug)/i.test(s)) return false;
  let n = 0, staende = 0;
  for (const z of s.replace(/\r\n?/g, '\n').split('\n')) {
    const d = datenVorn(z);
    if (d && betragHinten(d.rest)) n++;
    if (!d && SALDO_WORT.test(z) && betragHinten(z)) staende++;
    if (n >= 2 || (n === 1 && staende >= 2)) return true;      // auch ein Auszug mit einem einzigen Umsatz
  }
  return false;
}

/**
 * Liest den Text eines Kontoauszugs.
 * @returns {{format:'text', konto:string, saldoStartCent:number|null, saldoEndeCent:number|null,
 *   umsaetze:Array<{valuta:string, buchung:string, betragCent:number|null, richtung:'einnahme'|'ausgabe',
 *   zweck:string, gegen:string, rechnungsnummern:string[], unsicher:boolean, grund:string,
 *   vorzeichen:'gelesen'|'spalte'|'schreibweise'|'buchungsart'|'rechnung'}>,
 *   saldoStimmt:boolean, warnungen:Array<{code:string, [k:string]:any}>,
 *   saldoHergeleitet:{start:boolean, ende:boolean}|null,
 *   saldoFrage:Array<{saldoStartCent:number, saldoEndeCent:number, umsaetze:Array}>|null}}
 *   saldoHergeleitet = am Kontostand fehlt das Minus, nur so geht die Rechnung auf (bestätigen lassen); saldoFrage = mehrere Lesarten gehen auf (fragen).
 * @param {{startCent:number, endeCent:number}} [antwort]  Kontostände mit Vorzeichen, vom Nutzer bestätigt
 */
export function leseAuszugText(text, antwort = null) {
  const roh = String(text || '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ').replace(/[   ]/g, ' ').replace(/[−–—―‐‑‒﹣－]/g, '-').replace(/(?<=\d[.,]\d{2}\s?)\u00ad/g, '-').replace(/\u00ad/g, '');
  const zeilen = roh.split('\n');
  const warnungen = [];

  // Konto (IBAN), Texterkennung O→0 in den Ziffernstellen.
  let konto = '';
  const ib = roh.match(/\bIBAN\b[:\s]*([A-Z]{2}[0-9O]{2}(?:\s?[0-9A-Z]{4}){2,7}(?:\s?[0-9A-Z]{1,3})?)/);
  if (ib) konto = ib[1].replace(/\s/g, '').replace(/^([A-Z]{2})([0-9O]{2})/, (x, l, p) => l + p.replace(/O/g, '0'));
  else {
    const kn = roh.match(/\b(?:konto(?:-?nr\.?|nummer)?)[:\s]+(\d[\d\s]{5,14}\d)/i);
    if (kn) konto = kn[1].replace(/\s/g, '');
  }

  // Jahr für Daten ohne Jahr: Zeitraum „01.03.2025 bis 31.03.2025“, sonst das häufigste Jahr.
  const voll = (s) => { const m = ziffernFix(s).match(/(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})/); if (!m) return null; let j = Number(m[3]); if (j < 100) j += 2000; return { t: Number(m[1]), m: Number(m[2]), j }; };
  let von = null, bis = null;
  const zr = ziffernFix(roh).match(/(\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2}))\s*(?:bis|-|–)\s*(\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2}))/i);
  if (zr) { von = voll(zr[1]); bis = voll(zr[2]); }
  const jahre = {};
  for (const m of ziffernFix(roh).matchAll(/\b\d{1,2}\.\d{1,2}\.(20\d{2})\b/g)) jahre[m[1]] = (jahre[m[1]] || 0) + 1;
  for (const m of roh.matchAll(/\b(?:nr\.?|auszug)\s*\d{1,3}\s*\/\s*(20\d{2})\b/gi)) jahre[m[1]] = (jahre[m[1]] || 0) + 1;
  const haeufig = Object.entries(jahre).sort((a, b) => b[1] - a[1])[0];
  const jahrFuer = (d) => {
    if (von && bis) {
      if (von.j === bis.j) return von.j;
      return d.m >= von.m ? von.j : bis.j;               // Zeitraum über den Jahreswechsel
    }
    return haeufig ? Number(haeufig[0]) : null;
  };

  // Kopfzeile: Spaltenlage für getrennte Soll-/Haben-Spalten und Reihenfolge Buchung/Wert.
  let spalteAus = null, spalteEin = null, spalteSaldo = null, wertZuerst = false;
  for (const z of zeilen) {
    if (!KOPF.test(z)) continue;
    const l = z.toLowerCase();
    const pos = (re) => { const m = l.match(re); return m ? m.index + m[0].length : null; };
    spalteAus = pos(/\b(soll|belastung(?:en)?|lastschrift(?:en)?|ausgang|ausgänge|abgang|abgänge|abbuchung(?:en)?)\b(?:\s?(?:eur|€|in eur))?/);
    spalteEin = pos(/\b(haben|gutschrift(?:en)?|eingang|eingänge|zugang|zugänge)\b(?:\s?(?:eur|€|in eur))?/);
    spalteSaldo = pos(/\b(saldo|kontostand)\b/);
    const iw = l.search(/\b(wert|valuta)/), ib2 = l.search(/\b(bu-?tag|buchung)/);
    wertZuerst = iw >= 0 && ib2 >= 0 && iw < ib2;
    // Spalten nur, wenn die Kopfzeile wirklich Spalten hat (Leerraum dazwischen); nach der Texterkennung fehlt er.
    if (spalteAus != null && spalteEin != null
      && (Math.abs(spalteAus - spalteEin) < 4 || !/\s{3,}/.test(l.slice(Math.min(spalteAus, spalteEin) - 4, Math.max(spalteAus, spalteEin))))) { spalteAus = spalteEin = null; }
    break;
  }

  // Durchgang: Zeilen einordnen.
  const roheUmsaetze = [];
  let summeAus = null, summeEin = null, postenLaut = null;
  let aktuell = null, ueberspringen = false, einzugBlock = null, saldoVerlesen = false, start = null, ende = null;
  const staende = [];          // jeder gedruckte Kontostand: { nach: Umsätze davor, art, opts, zeile }
  // Ein Stand mit allen Lesarten. Ohne Zeichen im Text gilt zuerst Plus, das Minus ist nur eine Möglichkeit für die Rechnung.
  const standAus = (cents, r) => cents.flatMap((c, i) => {
    if (r || c === 0) return [{ v: r === 'ausgabe' ? -c : c, kosten: i }];
    return [{ v: c, kosten: i, ohne: true }, { v: -c, kosten: i + 1, ohne: true }];
  }).sort((a, b) => a.kosten - b.kosten);
  const spaltenRichtung = (stelle) => {
    if (spalteAus == null || spalteEin == null || spalteSaldo != null) return null;
    const a = Math.abs(stelle - spalteAus), e = Math.abs(stelle - spalteEin);
    return Math.min(a, e) > 3 ? null : a < e ? 'ausgabe' : 'einnahme';
  };
  let plusAmStand = false;
  const saldoAus = (zeile) => standLesen(betragHinten(zeile));
  const standLesen = (b) => {
    if (!b) return null;
    if (b.unleserlich) {
      const alle = lesarten(b.unleserlich, true);
      // „1 409,46 H“: der Punkt fehlt, beide Lesarten kommen in die Rechnung.
      if (alle.length && /^[+-]?\d{1,3}(?: \d{3})+(?:[.']\d{3})*[,.]\d{2}/.test(b.unleserlich)) return standAus([...new Set(alle.map((x) => x.cent))].sort((x, y) => y - x), alle[0].r || spaltenRichtung(b.start + b.unleserlich.length));
      // Verlesener Saldo („12.671,734H“): nur wenn genau eine Lesart mit Kennzeichen bleibt.
      const l = alle.filter((x) => x.r);
      if (l.length !== 1) return null;
      saldoVerlesen = true;
      return standAus([l[0].cent], l[0].r);
    }
    const gelesen = kennzeichenRichtung(b.vorne, b.hinten); if (gelesen === 'einnahme') plusAmStand = true;
    return standAus([b.cent], gelesen || spaltenRichtung(b.ende));
  };
  const blockEnde = () => { aktuell = null; einzugBlock = null; };

  for (let i = 0; i < zeilen.length; i++) {
    const zeile = zeilen[i];
    const t = zeile.trim();
    if (!t) continue;

    // Summenzeile(n) am Ende: „Summe Belastungen: 2.475,59 S  Summe Gutschriften: 4.246,13 H  Posten: 20“
    if (SUMME.test(t) && !datenVorn(zeile)) {
      const s = ziffernFix(t);
      const ma = s.match(new RegExp(String.raw`(?:belastung\w*|lastschrift\w*|soll|ausg[aä]ng\w*|abg[aä]ng\w*|abbuchung\w*)\D{0,12}?(${BETRAG_KERN})`, 'i'));
      const me = s.match(new RegExp(String.raw`(?:gutschrift\w*|haben|eing[aä]ng\w*|zug[aä]ng\w*)\D{0,12}?(${BETRAG_KERN})`, 'i'));
      if (ma) summeAus = centAus(ma[1]);
      if (me) summeEin = centAus(me[1]);
      const mp = s.match(/\b(?:posten|buchungen|umsätze|umsaetze|anzahl)\D{0,3}(\d{1,4})\b/i);
      if (mp) postenLaut = Number(mp[1]);
      blockEnde(); continue;
    }
    // Übertrag / Seitenwechsel: kein Umsatz; bis zur nächsten Umsatzzeile überspringen.
    if (UEBERTRAG.test(t) && !/kontostand|saldo/i.test(t.replace(UEBERTRAG, ''))) {
      const o = /zwischensumme/i.test(t) ? null : saldoAus(zeile);
      if (o && roheUmsaetze.length) staende.push({ nach: roheUmsaetze.length, art: 'uebertrag', opts: o, zeile: i + 1 });
      blockEnde(); ueberspringen = true; continue;
    }
    if (SEITE.test(t)) { blockEnde(); ueberspringen = true; continue; }
    // Saldo-Zeile
    if (SALDO_WORT.test(t) && !(aktuell && !betragHinten(zeile))) {
      const wert = saldoAus(zeile);
      if (wert != null || /kontostand|saldo/i.test(t)) {
        const alt = SALDO_ALT.test(t), neu = SALDO_NEU.test(t) && !alt;
        if (wert != null) {
          const p = { nach: roheUmsaetze.length, art: alt ? 'alt' : neu ? 'neu' : '', opts: wert, zeile: i + 1 };
          if (alt || (!neu && !roheUmsaetze.length && !start)) { if (!start) start = p; else staende.push(p); }
          else { ende = p; staende.push(p); }
        }
        blockEnde();
        if (UEBERTRAG.test(t)) ueberspringen = true;
        continue;
      }
    }
    if (TRENNER.test(t)) { blockEnde(); continue; }
    if (KOPF.test(t) && !datenVorn(zeile)) { blockEnde(); ueberspringen = false; continue; }

    // Der Betrag steht allein in der nächsten Zeile (manche PDFs trennen ihn ab): er gehört zum Umsatz darüber, der noch keinen hat.
    if (aktuell && aktuell.betrag.unleserlich === '') {
      const allein = betragHinten(zeile);
      if (allein && !allein.unleserlich && !zeile.slice(0, allein.start).trim()) { aktuell.betrag = allein; aktuell.versatz = 0; continue; }
    }
    // Umsatzzeile: Datum vorn, Betrag hinten.
    const dv = datenVorn(zeile);
    const mitArt = !!dv && (dv.daten.length >= 2 || BUCHUNGSART.test(dv.rest.trim()));
    let bh = dv ? betragHinten(dv.rest, mitArt) : null;
    // Umsatzzeile ohne lesbaren Betrag (zwei Daten oder Buchungsart vorn): nicht verwerfen, sondern unsicher führen.
    if (dv && !bh && mitArt && /[A-Za-zÄÖÜäöü]{3,}/.test(dv.rest)) {
      const w = dv.rest.replace(/\s+$/, '').match(/(\S+)$/);
      bh = { unleserlich: w && /\d/.test(w[1]) && !BUCHUNGSART.test(w[1]) ? w[1] : '', start: w && /\d/.test(w[1]) ? w.index : dv.rest.length, ganzVerlesen: true };
    }
    if (dv && bh && !(bh.unleserlich && dv.daten.length < 2 && !/[A-Za-zÄÖÜäöü]{3,}/.test(dv.rest.slice(0, bh.start)))) {
      ueberspringen = false;
      const [d1, d2] = dv.daten;
      const buchung = wertZuerst && d2 ? d2 : d1;
      const wert = wertZuerst && d2 ? d1 : (d2 || d1);
      // Saldo-Spalte: die letzte Zahl ist der Stand nach der Zeile, die davor der Betrag.
      let standDanach = null, doppelt = null;
      const vor = betragHinten(dv.rest.slice(0, bh.start));
      if (spalteSaldo == null && vor && !vor.unleserlich && !bh.unleserlich && spalteAus == null) doppelt = { betrag: vor, stand: bh, zeile: i + 1 };      // vielleicht ein laufender Kontostand ohne Überschrift
      if (spalteSaldo != null) {
        if (vor && (!vor.unleserlich || /\d[.,]\d{2}(?!\d)/.test(vor.unleserlich))) { standDanach = standLesen(bh); bh = vor; }
      }
      let vorgang = dv.rest.slice(0, bh.start).trim();
      const u = {
        buchungD: buchung, wertD: wert, vorgang, folge: [],
        betrag: bh, versatz: zeile.length - dv.rest.length,
        einzug: null, doppelt,
      };
      roheUmsaetze.push(u);
      // Saldo-Spalte: der Stand nach jeder Zeile
      if (standDanach) staende.push({ nach: roheUmsaetze.length, art: 'spalte', opts: standDanach, zeile: i + 1 });
      aktuell = u;
      continue;
    }
    if (ueberspringen) continue;
    if (FUSS.test(t)) { blockEnde(); ueberspringen = true; continue; }
    // Folgezeile eines Umsatzes (Gegenpartei, Verwendungszweck).
    if (aktuell) {
      const einzug = zeile.length - zeile.trimStart().length;
      if (einzugBlock == null) einzugBlock = einzug;
      else if (einzugBlock >= 6 && einzug < einzugBlock - 3) { blockEnde(); continue; }   // aus der Spalte gefallen
      aktuell.folge.push(t);
    }
  }

  // Laufender Kontostand hinter jeder Zeile: Unterscheiden sich zwei Nachbarn immer genau um den Betrag daneben, ist die letzte Zahl der Stand, und die Richtung steht fest
  // („Miete 500,00 500,00 / Gehalt 1.200,00 1.700,00“). Auch mit der jüngsten Zeile oben, dann wird die Reihenfolge gedreht.
  let kette = false, ohneBeleg = false;
  {
    const standVon = (u, k) => { const p = staende.find((q) => q.art === 'spalte' && q.nach === k + 1); return p ? p.opts[0].v : u.doppelt ? standLesen(u.doppelt.stand)[0].v : null; };
    const werte = roheUmsaetze.map(standVon), cents = roheUmsaetze.map((u) => (u.doppelt ? u.doppelt.betrag.cent : u.betrag.cent)), n = werte.length;
    const passt = (vor) => n >= 2 && werte.every((v, k) => v != null && (k === 0 || (cents[vor ? k : k - 1] > 0 && Math.abs(v - werte[k - 1]) === cents[vor ? k : k - 1])));
    const vorwaerts = passt(true), rueckwaerts = !vorwaerts && !start && !ende && passt(false);
    if (vorwaerts || rueckwaerts) {
      if (rueckwaerts) { roheUmsaetze.reverse(); werte.reverse(); cents.reverse(); staende.length = 0; }
      // Fehlt auch an den Kontoständen das Minus (Konto im Minus), wären alle Richtungen verkehrt herum. Darum braucht es ein Zeichen oder eine Buchungsart, die dazu passt, und keine, die widerspricht.
      const spricht = roheUmsaetze.map((u, k) => { const b = u.doppelt ? u.doppelt.betrag : u.betrag, x = kennzeichenRichtung(b.vorne, b.hinten) || (ART_EIN.test(u.vorgang) ? 'einnahme' : ART_AUS.test(u.vorgang) ? 'ausgabe' : null); return !k || !x ? 0 : (x === 'einnahme') === (werte[k] > werte[k - 1]) ? 1 : -1; });
      const gezeichnet = roheUmsaetze.some((u) => u.doppelt && kennzeichenRichtung(u.doppelt.stand.vorne, u.doppelt.stand.hinten));
      kette = !spricht.includes(-1) && (gezeichnet || spricht.includes(1));
      if (!gezeichnet && !start && spricht.includes(-1) && !spricht.includes(1)) werte.forEach((v, k) => { werte[k] = -v; });      // alles spricht für ein Konto im Minus; als sicher gilt es nicht
      roheUmsaetze.forEach((u, k) => { if (u.doppelt) { u.betrag = u.doppelt.betrag; u.vorgang = u.vorgang.slice(0, u.betrag.start).trim(); } if (rueckwaerts || u.doppelt) staende.push({ nach: k + 1, art: 'spalte', opts: [{ v: werte[k], kosten: 0 }], zeile: u.doppelt ? u.doppelt.zeile : 0 }); });
      ohneBeleg = !kette;
      if (!ende) ende = { nach: n, art: 'neu', opts: [{ v: werte[n - 1], kosten: 0 }] };
      if (!start) {      // der Stand vor der ersten Zeile steht nirgends: er folgt nur, wenn ihr Zeichen gelesen ist
        const u = roheUmsaetze[0], r = kennzeichenRichtung(u.betrag.vorne, u.betrag.hinten), vor = (x) => werte[0] - (x === 'einnahme' ? cents[0] : -cents[0]), a = ART_EIN.test(u.vorgang) ? 'einnahme' : ART_AUS.test(u.vorgang) ? 'ausgabe' : null;
        start = { nach: 0, art: 'alt', opts: r ? [{ v: vor(r), kosten: 0 }] : ['ausgabe', 'einnahme'].map((x) => ({ v: vor(x), kosten: a && a !== x ? 1 : 0 })).sort((x, y) => x.kosten - y.kosten) };
      }
    }
  }

  // Schreibweise des Auszugs: Kennzeichen S/H? Vorzeichen? Spalten?
  const klar = roheUmsaetze.filter((u) => !u.betrag.unleserlich);
  const mitSH = klar.filter((u) => /^(s|h|soll|haben)$/i.test(u.betrag.hinten)).length;
  const mitMinus = klar.filter((u) => kennzeichenRichtung(u.betrag.vorne, u.betrag.hinten) === 'ausgabe').length;
  const mitKennzeichen = klar.length > 0 && mitSH * 2 >= klar.length;
  const vorzeichenStil = !mitKennzeichen && mitMinus > 0;
  // Druckt der Auszug auch das Plus („100,00+“), fehlt bei einer Zahl ohne Zeichen etwas: Plus ist dann nur eine Annahme.
  const plusGedruckt = klar.some((u) => kennzeichenRichtung(u.betrag.vorne, u.betrag.hinten) === 'einnahme') || plusAmStand;

  const umsaetze = roheUmsaetze.map((u, idx) => {
    const b = u.betrag;
    let vorgang = u.vorgang;
    const folge = u.folge.slice();
    // Richtung
    let richtung = null, sicherR = 'hoch', quelle = 'gelesen';
    if (!b.unleserlich) richtung = kennzeichenRichtung(b.vorne, b.hinten);
    if (!richtung && (!b.unleserlich || (b.luecke && !/[-+SHsh]/.test(b.unleserlich))) && spalteAus != null && spalteEin != null) {
      const stelle = u.versatz + (b.luecke ? b.start + b.unleserlich.length : b.ende);
      richtung = Math.abs(stelle - spalteAus) < Math.abs(stelle - spalteEin) ? 'ausgabe' : 'einnahme';
      const nah = Math.min(Math.abs(stelle - spalteAus), Math.abs(stelle - spalteEin)), fern = Math.max(Math.abs(stelle - spalteAus), Math.abs(stelle - spalteEin));
      quelle = 'spalte'; sicherR = nah * 2 > fern ? 'keine' : nah <= 3 ? 'hoch' : nah > 12 ? 'niedrig' : 'mittel';      // genau unter der Spalte: gelesen; zwischen den Spalten: nur geraten
    }
    if (richtung && b.zeichen === 'fern') sicherR = 'mittel';
    const verlesen = !richtung && b.zeichen === 'verlesen';      // „500,00_“: da stand ein Zeichen, wahrscheinlich das Minus; nie still als Plus nehmen
    if (!richtung && vorzeichenStil && !b.unleserlich && !verlesen) { richtung = 'einnahme'; sicherR = 'mittel'; quelle = 'schreibweise'; }
    const artText = `${vorgang} ${folge.slice(0, 1).join(' ')}`;
    const artR = ART_EIN.test(vorgang) ? 'einnahme' : (ART_AUS.test(vorgang) ? 'ausgabe' : (ART_EIN.test(artText) ? 'einnahme' : (ART_AUS.test(artText) ? 'ausgabe' : null)));
    const angenommen = quelle === 'schreibweise' && (plusGedruckt || artR === 'ausgabe'); if (angenommen) sicherR = 'niedrig';
    if (verlesen) { richtung = artR === 'einnahme' ? null : 'ausgabe'; sicherR = richtung ? 'niedrig' : 'keine'; quelle = 'rechnung'; }
    else if (!richtung) { richtung = artR; sicherR = artR ? 'niedrig' : 'keine'; quelle = artR ? 'buchungsart' : 'rechnung'; }

    // Gegenpartei und Zweck
    vorgang = vorgang.replace(/^[^A-Za-zÄÖÜäöü]*(?=[A-Za-zÄÖÜäöü])/, '');   // Reste eines verlesenen Datums vorn
    const art = vorgang.match(BUCHUNGSART);
    const restVorgang = art ? vorgang.slice(art[0].length).trim() : vorgang;
    const bankintern = BANKINTERN.test(vorgang);
    let gegen = '', zweckTeile = folge;
    if (!art && /[A-Za-zÄÖÜäöü]{3,}/.test(restVorgang) && folge.length === 0) { gegen = restVorgang; }
    else if (art && /[A-Za-zÄÖÜäöü]{3,}/.test(restVorgang) && restVorgang.length >= 4) { gegen = restVorgang; }
    else if (!art && /[A-Za-zÄÖÜäöü]{3,}/.test(restVorgang)) { gegen = restVorgang; }
    else if (BAR.test(vorgang)) { gegen = art ? art[0].trim() : vorgang; }   // Bargeld: keine Gegenpartei, die Buchungsart steht dafür
    else if (folge.length && (!bankintern || FIRMENNAME.test(folge[0]))) { gegen = folge[0]; zweckTeile = folge.slice(1); }
    const zweck = zweckTeile.join(' ').replace(/\s+/g, ' ').trim();

    // Lesarten für die Gegenrechnung
    const optionen = [];
    let grund = '';
    if (!b.unleserlich) {
      optionen.push({ cent: b.cent, r: richtung, kosten: 0 });
      if (sicherR !== 'hoch') {
        const anders = richtung === 'einnahme' ? 'ausgabe' : 'einnahme';
        optionen.push({ cent: b.cent, r: anders, kosten: sicherR === 'keine' ? 0 : (sicherR === 'niedrig' ? 1 : 2) });
        if (!richtung) optionen[0].r = 'ausgabe';
      }
    } else {
      grund = 'Betrag unleserlich';
      for (const l of lesarten(b.unleserlich, mitKennzeichen || !!b.luecke)) {
        const rs = l.r ? [l.r] : (richtung ? [richtung] : ['ausgabe', 'einnahme']);
        for (const r of rs) optionen.push({ cent: l.cent, r, kosten: l.kosten + (l.r || sicherR === 'hoch' ? 0 : 1), gelesen: !!l.r });
      }
      const rs = richtung ? [richtung] : ['ausgabe', 'einnahme'];
      // Bei „1 409,46“ sind die Ziffern klar, nur der Punkt fehlt: nie einen anderen Betrag errechnen, sonst verdeckt er den Fehler einer anderen Zeile.
      if (!b.luecke) for (const r of rs) optionen.push({ frei: true, r, kosten: 4, roh: b.unleserlich });
    }
    // Nie ohne Lesart: sonst bliebe die Zeile leer (bis 0.1.38 brach das Einlesen hier ab).
    if (!optionen.length) for (const r of richtung ? [richtung] : ['ausgabe', 'einnahme']) optionen.push({ frei: true, r, kosten: 4, roh: b.unleserlich });
    return {
      _i: idx, _optionen: optionen, _quelle: quelle, zweifel: angenommen, ohneRichtung: sicherR === 'keine',
      valuta: iso(u.wertD, jahrFuer), buchung: iso(u.buchungD, jahrFuer),
      betragCent: optionen[0] && !optionen[0].frei ? optionen[0].cent : null,
      richtung: (optionen[0] && optionen[0].r) || richtung || 'ausgabe',
      zweck, gegen, vorgang: art ? art[0].trim() : '',
      rechnungsnummern: [], _nrText: `${restVorgang && !gegen ? restVorgang + ' ' : ''}${zweck}`,
      unsicher: false, grund,
    };
  });

  // ---------- Gegenrechnung (saldoRechnung.js) ----------
  // Weitere Auszüge im selben Text: „neuer Stand“ des einen, dann „alter Stand“ des nächsten. Ein „neuer Stand“ vor der ersten Zeile (Kopf) oder ein
  // „alter Stand“ hinter der letzten (Zusammenfassung) ist kein Zwischenstand.
  const n = umsaetze.length, letzter = ende;
  const mitte = staende.filter((p) => p !== letzter && p.nach > 0 && (p.art === 'spalte' || p.art === 'uebertrag' || p.nach < n || p.art === '')
    && (p.art !== 'alt' || staende.some((q) => q !== p && q.art !== 'alt' && q.nach === p.nach)) && !(p.nach === n && letzter && p.art !== 'spalte'));
  const folgeAuszug = mitte.some((p) => p.art === 'alt');
  if (folgeAuszug) { summeAus = null; summeEin = null; }        // die Summen gelten nur für einen Auszug
  const mitAntwort = (p, cent) => p && p.opts.some((o) => o.v === cent) ? { ...p, opts: [{ v: cent, kosten: 0 }] } : p;      // nur, was der Text hergibt
  if (antwort) { start = mitAntwort(start, antwort.startCent); ende = mitAntwort(ende, antwort.endeCent); }
  const g = gegenrechnen(umsaetze, { start, ende, mitte, ausgabe: summeAus, einnahme: summeEin });
  const bekannt = !!(start && ende) || summeAus != null || summeEin != null, saldoStimmt = g.stimmt;
  const gewaehlt = g.w || umsaetze.map((u) => u._optionen[0]), saldoStartCent = g.z ? g.z.s.v : start ? start.opts[0].v : null, saldoEndeCent = g.z ? g.z.e.v : ende ? ende.opts[0].v : null;
  const betragVon = (o) => (o.cent == null ? 0 : o.r === 'einnahme' ? o.cent : -o.cent), euro = (c) => (Math.abs(c) / 100).toFixed(2).replace('.', ',');
  const diff = saldoStimmt ? 0 : start && ende ? saldoEndeCent - saldoStartCent - gewaehlt.reduce((a, o) => a + betragVon(o), 0) : null;
  const fraglich = saldoStimmt || g.abschnitte ? g.frage : null;
  if (!bekannt) warnungen.push({ code: 'saldo-fehlt', detail: 'Anfangs- oder Endsaldo nicht lesbar – keine Gegenrechnung' });

  // Ein Kontostand mit zwei Lesarten und dazu ein unleserlicher Betrag: Die Rechnung kann dann mit beiden Lesarten aufgehen und beweist nichts.
  // Ebenso, wenn am Kontostand das Zeichen fehlt und auch an mehreren Zeilen: Dann stützt sich eine Annahme auf die andere.
  const ohneZeichen = umsaetze.filter((u, i) => u.zweifel || u.ohneRichtung || u._quelle === 'buchungsart' || gewaehlt[i].r !== u._optionen[0].r).length;
  const standOffen = (!antwort && !!g.z && (g.z.s.ohne || g.z.e.ohne) && ohneZeichen > 1) || !antwort && umsaetze.some((u, i) => gewaehlt[i].errechnet || (u.grund && u._optionen.length > 1)) && [start, ende].some((p) => p && new Set(p.opts.map((o) => Math.abs(o.v))).size > 1);
  // Zwei oder mehr Zeichen gegen die Schreibweise umgedreht: Das kann Zufall sein, dann ist keine Zeile sicher.
  const gewagt = umsaetze.filter((u, i) => gewaehlt[i].r !== u._optionen[0].r && !u.ohneRichtung && u._quelle !== 'buchungsart').length > 1;
  const herleitung = umsaetze.some((u, i) => u._quelle === 'buchungsart' || u.ohneRichtung || gewaehlt[i].r !== u._optionen[0].r) || !!(g.z && ((g.z.s.ohne && g.z.s.v < 0) || (g.z.e.ohne && g.z.e.v < 0)));
  // Ergebnis je Umsatz
  umsaetze.forEach((u, i) => {
    const o = gewaehlt[i], erste = u._optionen[0], teil = g.abschnitte && g.abschnitte.find((x) => i >= x.von && i < x.bis), geht = saldoStimmt || !!(teil && teil.stimmt);
    u.betragCent = o.cent != null ? o.cent : null;
    u.richtung = o.r || u.richtung;
    u.vorzeichen = o.r !== erste.r || (u.ohneRichtung && !o.gelesen) ? 'rechnung' : o.gelesen ? 'gelesen' : u._quelle;
    const gruende = [];
    if (u.grund) gruende.push(u.grund);
    if (geht && !g.rein) {
      if (o.errechnet) gruende.push('Betrag aus der Saldo-Gegenrechnung errechnet');
      else if (o.cent !== erste.cent) gruende.push('Lesart über die Saldo-Gegenrechnung gewählt');
      if (g.mehrdeutig && !(kette && i > 0) && u._optionen.length > 1) gruende.push('mehrere Lesarten möglich');
    }
    const ausKette = kette && geht && o.cent === erste.cent && (i > 0 || !fraglich);      // zwei gedruckte Kontostände beweisen die Richtung
    if (u.vorzeichen === 'rechnung' && !ausKette) gruende.push(geht ? 'Vorzeichen aus der Rechnung hergeleitet' : 'Vorzeichen fehlt im Text');
    if (u.vorzeichen === 'buchungsart' && !ausKette) gruende.push('Vorzeichen aus der Buchungsart hergeleitet');
    if (u.vorzeichen === 'schreibweise' && !ausKette && (u.zweifel || herleitung)) gruende.push('Vorzeichen fehlt im Text, Plus nur angenommen');
    if ((fraglich || standOffen || (ohneBeleg && i > 0)) && !ausKette) gruende.push('Kontostand nicht eindeutig');
    if (gewagt && !ausKette) gruende.push('mehrere Vorzeichen hergeleitet, bitte den ganzen Auszug prüfen');
    if (!u.valuta) gruende.push('Datum ohne Jahr');
    if (u.betragCent == null) gruende.push('kein Betrag');
    if (!geht) {
      if (teil) gruende.push(`Fehler in diesem Abschnitt (Differenz ${euro(teil.differenz)} EUR)`);
    }
    if (!saldoStimmt) {      // solange der Auszug nicht aufgeht, gilt keine Zeile als sicher; der Abschnitt zeigt nur, wo zu suchen ist
      gruende.push(bekannt ? `Saldo-Gegenrechnung stimmt nicht${diff ? ` (Differenz ${euro(diff)} EUR)` : ''}` : 'keine Saldo-Gegenrechnung möglich');
    }
    u.rechnungsnummern = rechnungsnummernAusZweck(u._nrText, { richtung: u.richtung });
    u.unsicher = gruende.length > 0;
    u.grund = [...new Set(gruende)].join('; ');
  });
  for (const u of umsaetze) { delete u._i; delete u._optionen; delete u._quelle; delete u._nrText; delete u.ohneRichtung; delete u.zweifel; }

  const hergeleitet = !fraglich && saldoStimmt && g.z && !antwort ? { start: !!g.z.s.ohne && g.z.s.v < 0, ende: !!g.z.e.ohne && g.z.e.v < 0 } : null;
  const saldoHergeleitet = hergeleitet && (hergeleitet.start || hergeleitet.ende) ? hergeleitet : null;
  const saldoFrage = fraglich ? fraglich.map((l) => ({ saldoStartCent: l.z.s.v, saldoEndeCent: l.z.e.v,
    umsaetze: umsaetze.map((u, i) => ({ valuta: u.valuta, betragCent: l.w[i].cent, richtung: l.w[i].r, i })).filter((x) => fraglich.some((m) => m.w[x.i].r !== x.richtung || m.w[x.i].cent !== x.betragCent)).slice(0, 3).map(({ i, ...x }) => x) })) : null;
  if (saldoFrage) warnungen.push({ code: 'saldo-mehrdeutig' });
  if (saldoHergeleitet) warnungen.push({ code: 'saldo-hergeleitet', ...saldoHergeleitet });
  if (!saldoStimmt && bekannt && umsaetze.length) {
    const alle = (g.abschnitte || []).filter((x) => !x.stimmt), falsch = alle.filter((x) => x.von < x.bis);
    for (const x of alle) if (x.von === x.bis) warnungen.push({ code: 'auszug-fehlt', differenzCent: x.differenz });   // neuer Stand ≠ nächster alter Stand
    warnungen.push({ code: 'saldo-differenz', differenzCent: diff, ...(falsch.length ? { abschnitte: falsch.map((x) => ({ von: x.von + 1, bis: x.bis, differenzCent: x.differenz })) } : {}) });
  }
  for (const p of g.verfehlt) warnungen.push({ code: 'zwischenstand-abweichend', zeile: p.zeile });
  if (saldoVerlesen) warnungen.push({ code: 'saldo-verlesen', detail: 'Saldo nur aus verlesenem Text gelesen' });
  if (postenLaut != null && postenLaut !== umsaetze.length) warnungen.push({ code: 'anzahl-abweichend', erwartet: postenLaut, gelesen: umsaetze.length });
  const unsicher = umsaetze.filter((u) => u.unsicher).length;
  if (unsicher) warnungen.push({ code: 'unsichere-umsaetze', anzahl: unsicher });
  if (!umsaetze.length) warnungen.push({ code: 'keine-umsaetze' });

  return { format: 'text', konto, saldoStartCent, saldoEndeCent, umsaetze, saldoStimmt, warnungen, saldoHergeleitet, saldoFrage };
}
