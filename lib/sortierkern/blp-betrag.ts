/* eslint-disable */
// @ts-nocheck
// Zweiter Betragsleser, byte-gleich aus BookLedgerPro @ f73300c5fd362c51ccefc8ea51b4c6f007aeb86d. Nicht von Hand ändern: tools/blp-betrag-nachziehen.mjs.
// >>> src/domain/betragLeser.js (ganz, byte-gleich)
// src/domain/betragLeser.js — EIN Leser für Beträge in Belegtexten (Klaus/HS-WPP 28.12.2026). Rein, kein DOM.
//
// Vorher hatte jede Stelle ihr eigenes Muster; das der Positionen war ohne Anker und machte aus „1409,46“ → 409,46. Oft ist es die
// Texterkennung, die den Punkt verliert oder verwechselt (Klaus: „weil der Scan den Punkt nicht mitliest“). Grundsätze:
//   · nie eine abgeschnittene Zahl: davor und danach darf keine Ziffer und kein Trennzeichen mit Ziffer stehen,
//   · im Zweifel `sicher: false` mit Grund und der anderen Lesart, nie still raten,
//   · „2 409,46“ kann 2.409,46 oder 2 × 409,46 sein: entschieden wird nur mit einem Beleg dafür (Rechnung in der Zeile, klarer Betrag im Text, Summenwort),
//   · fehlt das Komma („140946 €“), gibt es keinen Betrag, nur `moeglich`,
//   · ein Summenwort ist kein Beweis: Kilowattstunden, Kundennummern und Fristen stehen auch hinter „Gesamt“ (unabhängige Prüfung 28.12.2026).
// Grundregel: Im Zweifel unsicher. Was 0.1.36 richtig las, wird nie zu einem anderen sicheren Betrag (`altBrutto`, tests/vergleich_betrag.mjs).

const L = '[ \\t\\u00a0\\u2007\\u2009\\u202f]', T = "[.'’‘´]", GANZ = `\\d{1,3}(?:${T}\\d{3})+|\\d+`;
const START = `(?<!\\d)(?<!\\d[.,'’‘´/])`, ENDE = '(?!\\d|[.,]\\d)';
const MUSTER = new RegExp(START + '(?:' + [
  `(?<a>${GANZ}),(?<ac>\\d{2})`,                                   // 1.409,46 · 1409,46 · 1'409,46
  '(?<b>\\d{1,3}(?:,\\d{3})+)\\.(?<bc>\\d{2})',                    // 1,409.46 (englisch)
  '(?<c>\\d{1,3}(?:[.,]\\d{3})+)[.,](?<cc>\\d{2})',                // 1,409,46 · 1.409.46 (Punkt und Komma verwechselt)
  `(?<d>\\d{1,3}(?:['’]\\d{3})+|\\d+)\\.(?<dc>\\d{2})`,            // 1409.46
  `(?:(?<![A-Za-zÄÖÜäöüß])|(?<=EUR))(?<e>\\d{1,3})(?<s>\\.?${L}|${L}\\.)(?<f>\\d{3}(?:(?:${T}|${L})\\d{3})*)(?:${L}?,${L}?)(?<fc>\\d{2})`, // 1 409,46 · 1. 409,46
  `(?<h>${GANZ})(?<hs>${L},${L}?|,${L})(?<hc>\\d{2})`,             // 1409 ,46 · 1409, 46
].join('|') + ')' + ENDE, 'g');
const OHNE_KOMMA = new RegExp(`${START}(?:(?<g>\\d{1,3}(?:\\.\\d{3})+)|(?<z>\\d{4,9}))(?<strich>,[-–—]{1,2})?(?!\\d|[.,'’]\\d)`, 'g');
const MIT_BUCHSTABEN = /(?:(?<=\.\.)|(?<![\p{L}\d.,]))(?=[\d.,]*[OolI])(?=[OolI.,]*\d)[\dOolI][\d.OolI]*,[\dOolI]{2}(?![\p{L}\d])/gu;
const WAEHRUNG_NACH = /^\s?(?:€|eur(?:o)?(?!\p{L}))/iu, WAEHRUNG_VOR = /(?:€|(?<!\p{L})eur(?:o)?)\s?[-−–]?\s?$/iu;
/** Wörter, hinter denen eine Summe steht (keine Menge davor). */
export const SUMMENWORT = /(gesamt|summe|rechnungsbetrag|zu\s*zahlen|zahlbetrag|brutto|endbetrag|total)/i;
const BEZAHLT = /(?<!\p{L})(?:ec|bar|gegeben|bezahlt|zahlung|visa|mastercard|girocard|lastschrift|betrag)|karte(?!\p{L})/iu;
const NUMMERNWORT = /(?:(?<!\p{L})(?:pos|nr|no|art|artikel(?:nummer|-?nr)?|seite)\.?|#)\s*$/iu;

// Mengen, keine Beträge: „12,50 kg“, „2.350 kWh“
const EINHEIT = /^\s?(?:%|‰|(?:kg|km|kwh|mwh|wh|kw|kwp|m²|m³|m2|m3|qm|cbm|cm|mm|ml|cl|dl|liter|ltr\.?|stunden?|std\.?|min\.?|tage?|stk\.?|stück|mb|gb|tb|ps|punkte?|uhr)(?![\p{L}\d])|[glhmt](?=\s|$|[.,;)]))/iu;
// Einheit VOR der Zahl: „kWh 2.350,50“ ist eine Menge. Steht davor eine eigene Zahl („3 Stk 249,99“), gehört die Einheit dorthin und dies ist der Betrag.
// Verworfen wird nur Strom, alles andere bleibt mit Zweifel stehen, auch ein Preis „je kg“ (Nachprüfung 28.12.2026: „Gesamt 1 Stk 28,75“ verschwand, ein anderer Betrag galt als sicher).
const EINHEIT_VOR = /(?<!\p{L})(kwh|mwh|kg|km|m²|m³|m2|m3|qm|cbm|liter|ltr\.?|stück|stk\.?)\s*:?\s*$/iu, EIGENE_ZAHL = /\d[\s.]*$/, JE = /(?:(?<!\p{L})(?:je|pro|per|à)|\/)\s*$/iu, JAHR = /(?<!\d)(?:19|20)\d{2}\s*$/;
const einheitDavor = (vor) => { const m = EINHEIT_VOR.exec(vor); if (!m) return ''; const davor = vor.slice(0, m.index); return JE.test(davor) ? 'je ' + m[1] : !EIGENE_ZAHL.test(davor) || JAHR.test(davor) ? m[1] : ''; };
const FRIST = /(?<!\p{L})(?:bis|am|vom|zum|ab|seit|fällig|datum)\s*:?\s*$/iu;         // davor: der Tag eines Datums
const ziffern = (s) => String(s).replace(/\D/g, '');
const cents = (ganz, c) => Number(ziffern(ganz)) * 100 + Number(c);
/** Cent → „1.409,46“ */
export const betragText = (c) => `${c < 0 ? '-' : ''}${String(Math.floor(Math.abs(c) / 100)).replace(/\B(?=(\d{3})+$)/g, '.')},${String(Math.abs(c) % 100).padStart(2, '0')}`;

/**
 * Alle Beträge einer Zeile, von links nach rechts.
 * @returns {Array<{cent:number|null, start:number, ende:number, text:string, sicher:boolean, grund:string, andere?:number, moeglich?:number,
 *   menge?:number, punkt?:true, ganzeEuro?:true, waehrung:boolean, summe:boolean}>}
 *   punkt = „12.50“, kann auch Datum oder Uhrzeit sein; ganzeEuro = ohne Cent; schwach = Zahl mit Tausenderpunkt ohne Euro-Zeichen; stueck = nur der Rest einer verlesenen Zahl; moeglich = so viel wäre es mit Komma (cent ist dann null).
 */
export function betraegeInZeile(zeile) {
  const z = String(zeile || ''), aus = [];
  if (!/\d/.test(z)) return aus;
  const lage = (i, ende) => {
    const vor = z.slice(0, i), nach = z.slice(ende), davor = aus.length ? vor.slice(aus[aus.length - 1].ende) : vor;
    return { nach, vor, waehrung: WAEHRUNG_NACH.test(nach) || WAEHRUNG_VOR.test(vor), summe: SUMMENWORT.test(davor), schluss: /^\s*[-*]?\s*$/.test(nach) };
  };
  const zweifel = (f, grund) => { f.sicher = false; f.grund ||= grund; };
  for (const m of z.matchAll(MUSTER)) {
    const g = m.groups, start = m.index, ende = start + m[0].length, o = lage(start, ende);
    const einheit = o.waehrung ? '' : einheitDavor(o.vor);
    if (EINHEIT.test(o.nach) && !/^\s?[HT](?:\s|$)/.test(o.nach) || /^[km]wh$/i.test(einheit)) continue;      // Prozentsatz, Menge mit Einheit („H“ ist Haben)
    const f = { cent: 0, start, ende, text: m[0], sicher: true, grund: '', waehrung: o.waehrung, summe: o.summe };
    if (einheit) zweifel(f, `vor „${m[0]}“ steht „${einheit}“, das ist vielleicht nicht der Endbetrag`);
    if (g.a) f.cent = cents(g.a, g.ac);
    else if (g.b) f.cent = cents(g.b, g.bc);
    else if (g.c) { f.cent = cents(g.c, g.cc); zweifel(f, `im Text steht „${m[0]}“, wohl Punkt und Komma verwechselt`); }
    else if (g.d) {
      // „28.12.“ und „15.01“ sind Tage, „12.30“ kann eine Uhrzeit sein: ohne Währung nur mit mehr als zwei Stellen ein Betrag
      if (!f.waehrung && ziffern(g.d).length < 3) { if (/^\./.test(o.nach) || FRIST.test(o.vor)) continue; f.punkt = true; }
      f.cent = cents(g.d, g.dc); if (f.punkt) zweifel(f, `„${m[0]}“ kann auch ein Datum oder eine Uhrzeit sein`);
    } else if (g.h) {
      if (!(o.waehrung || o.summe || (o.schluss && !/^,/.test(g.hs)))) continue;   // „Seite 12, 46 Stück“
      f.cent = cents(g.h, g.hc); zweifel(f, `im Text steht „${m[0]}“`);
    } else {
      const gross = cents(g.e + g.f, g.fc), klein = cents(g.f, g.fc), fest = /^[\u2007\u2009\u202f]$/.test(g.s);
      f.cent = gross; f.andere = klein; f.zahlDavor = Number(g.e); f.kleinAb = start + g.e.length + g.s.length;
      if (/^0/.test(g.e) || NUMMERNWORT.test(o.vor) || (g.s.length > 1 && FRIST.test(o.vor))) { f.cent = klein; f.start = f.kleinAb; delete f.andere; }  // „01 409,46“, „Pos. 1 409,46“, „bis 15. 409,46“
      else if (klein === 0) delete f.andere;                                    // „15 000,00“ kann nicht 15 × 0,00 sein
      else if (!fest) zweifel(f, `„${m[0]}“ kann ${betragText(gross)} oder ${g.e} × ${betragText(klein)} sein`);
    }
    // „8 82,79“, „3.6 72,58“: Der Leerraum kann mitten in der Zahl stehen. Vorgeschlagen wird der kleine Betrag wie bisher, sicher ist er erst mit einem Beleg dafür.
    const kopf = g.a && /(?:(?<=(?:^|\s)[-−–]|\.\.)|(?<![\p{L}\d.,\/'’−–-]))(\d{1,3}(?:\.\d{1,3})?)[ \u00a0]$/u.exec(o.vor);
    if (kopf && !/^0/.test(kopf[1]) && !NUMMERNWORT.test(o.vor.slice(0, kopf.index)) && !FRIST.test(o.vor.slice(0, kopf.index))) {
      f.andere = f.cent; f.cent = cents(kopf[1] + g.a, g.ac); f.zahlDavor = Number(kopf[1]); f.kleinAb = start; f.start = kopf.index; f.text = z.slice(kopf.index, ende); f.kurz = true;
      zweifel(f, `„${f.text}“ kann ${betragText(f.andere)} oder ${betragText(f.cent)} sein`);
    }
    // Hängt vorn oder hinten noch ein Stück Zahl („1.4O9,46“, „1..409,46“, „14 09,46“), ist der Betrag abgeschnitten.
    const klebt = /\S*$/.exec(z.slice(0, f.start))[0], text = z.slice(f.start, ende);
    if ((/\d/.test(klebt) && !/[x×*=:(+@]$/i.test(klebt) && !/\d[-−–]$/.test(klebt.replace(/^.*?(?=\d[-−–]$)/, '')) && !/^\S*,[-−–]+$/.test(klebt)) || (/^0\d/.test(text) && /\d\s$/.test(z.slice(0, f.start))) || /^[OolI]/.test(o.nach)) {
      f.stueck = true; zweifel(f, `der Betrag „${(klebt + text).slice(-20)}“ ist nicht sauber zu lesen`);
    }
    aus.push(f);
  }
  // Buchstaben in der Zahl („4.492,O5“): Texterkennung. Nie ein Betrag, nur ein Hinweis; ein Rest davon zählt nicht einzeln.
  for (const m of z.matchAll(MIT_BUCHSTABEN)) {
    const start = m.index, ende = start + m[0].length, zahl = Number(ziffern(m[0].replace(/[Oo]/g, '0').replace(/[lI]/g, '1')));
    for (let k = aus.length - 1; k >= 0; k--) if (aus[k].start < ende && aus[k].ende > start) aus.splice(k, 1);
    aus.push({ cent: null, moeglich: zahl, start, ende, text: m[0], sicher: false, grund: `im Text steht „${m[0]}“, vielleicht ${betragText(zahl)}`, waehrung: false, summe: SUMMENWORT.test(z.slice(0, start)) });
  }
  for (const m of z.matchAll(OHNE_KOMMA)) {
    const g = m.groups, start = m.index, ende = start + m[0].length;
    if (aus.some((f) => start < f.ende && ende > f.start)) continue;
    const vor = z.slice(0, start), nach = z.slice(ende), geld = WAEHRUNG_NACH.test(nach) || WAEHRUNG_VOR.test(vor), summe = SUMMENWORT.test(vor), schluss = /^\s*$/.test(nach);
    if (EINHEIT.test(nach) || (!geld && einheitDavor(vor)) || (/\S$/.test(vor) && !/(?:€|eur|[:=(])$/i.test(vor))) continue;
    if (!g.strich && !geld && !(summe && schluss && !/^(?:19|20)\d{2}$/.test(m[0]))) continue;
    const f = { cent: null, start, ende, text: m[0], sicher: false, grund: '', waehrung: geld, summe }, zahl = Number(ziffern(g.g || g.z));
    // Ganze Euro sind nur mit Währung oder „,-“ ein Betrag. „Gesamtverbrauch 2.350“ ist keiner, „Gesamt 2.350“ nur ein Hinweis.
    if (g.strich || (g.g && geld)) { f.cent = zahl * 100; f.sicher = true; f.ganzeEuro = true; }
    else if (g.g) { f.schwach = true; f.moeglich = zahl * 100; f.grund = `im Text steht „${m[0]}“ ohne Cent und ohne Euro-Zeichen`; }
    else { f.moeglich = zahl; const wahl = [betragText(zahl), betragText(zahl * 100)]; if (m[0].length < 5) wahl.reverse(); f.grund = `im Text steht „${m[0]}“ ohne Komma, vielleicht ${wahl.join(' oder ')}`; }
    aus.push(f);
  }
  aus.sort((x, y) => x.start - y.start);
  // Rechnung in der Zeile: „2 409,46  818,92“ → 2 × 409,46
  for (const f of aus) if (f.andere != null && f.zahlDavor > 1 && aus.some((x) => x.start > f.start && (x.sicher || x.kurz) && [x.cent, x.andere].includes(f.andere * f.zahlDavor))) kleiner(f, true);
  return aus;
}
function kleiner(f, mitMenge) { f.belegt = true; f.cent = f.andere; f.start = f.kleinAb; f.sicher = true; f.grund = ''; if (mitMenge) f.menge = f.zahlDavor; delete f.andere; }
function groesser(f) { f.belegt = true; f.sicher = true; f.grund = ''; delete f.andere; }

/** Was bei einer unentschiedenen Lesart gezeigt wird: „1 409,46“ → 1.409,46, aber „8 82,79“ → 82,79 wie bisher. */
export const vorgeschlagen = (f) => (f.kurz && f.andere != null ? f.andere : f.cent);

/** Legt eine zweideutige Lesart fest (true = die Zahl davor war eine Menge oder Nummer). */
export function lesartFestlegen(f, klein) { if (f.andere != null) { if (klein) kleiner(f, true); else groesser(f); } }

/** Alle Beträge eines Textes mit Zeilennummer. Eine unsichere Lesart wird sicher, wenn derselbe Betrag noch einmal klar dasteht. */
export function betraegeImText(text) {
  const funde = String(text || '').split(/\r?\n/).flatMap((zeile, nr) => betraegeInZeile(zeile).map((f) => ({ ...f, zeile: nr, zeilentext: zeile })));
  // Als Beweis zählt nur eine Summen- oder Zahlungszeile, in der derselbe Betrag klar steht. Zwei gleiche Posten können Zufall sein.
  const inSumme = (f) => SUMMENWORT.test(f.zeilentext), fest = funde.filter((f) => f.sicher && f.cent != null && (!f.punkt || f.waehrung));
  const klar = new Set(fest.filter((f) => inSumme(f) || BEZAHLT.test(f.zeilentext)).map((f) => f.cent));
  for (const f of funde) {
    if (f.sicher || f.stueck) continue;                 // der Rest einer verlesenen Zahl wird nie bestätigt
    if (f.cent == null) { if (klar.has(f.moeglich)) { f.cent = f.moeglich; f.sicher = true; f.grund = ''; } continue; }
    if (f.andere != null) { const g = klar.has(f.cent), k = klar.has(f.andere); if (g !== k) lesartFestlegen(f, k); }
    else if (klar.has(f.cent)) { f.sicher = true; f.grund = ''; }
  }
  // Ergeben alle Zeilen mit einer der beiden Lesarten genau die klare Summe, gilt diese Lesart
  const mitMinus = (f) => /[-−–]\s?$/.test(f.zeilentext.slice(0, f.start)) || /^\s?[-−–]/.test(f.zeilentext.slice(f.ende));   // dann rechnet belegPositionen.js mit Vorzeichen
  const summe = funde.find((f) => f.sicher && f.cent != null && !f.ganzeEuro && SUMMENWORT.test(f.zeilentext));
  if (summe && funde.some((f) => f.andere != null && f.zeile < summe.zeile)) {
    const je = new Map(); for (const f of funde) if (f.zeile < summe.zeile && f.cent != null && !f.ganzeEuro && !SUMMENWORT.test(f.zeilentext)) je.set(f.zeile, f);
    const zusammen = (klein) => [...je.values()].reduce((s, f) => s + (klein && f.andere != null ? f.andere : f.cent), 0), k = zusammen(true) === summe.cent && ![...je.values()].some((f) => f.andere === 0), g = zusammen(false) === summe.cent;
    if (k !== g && ![...je.values()].some(mitMinus)) for (const f of je.values()) if (f.andere != null) lesartFestlegen(f, k);
  }
  // Summenzeile: die Beträge der Zeilen davor (je Zeile der letzte) ergeben genau eine der beiden Lesarten
  for (const f of funde) {
    if (f.sicher || f.andere == null || !SUMMENWORT.test(f.zeilentext)) continue;
    const je = new Map(); for (const x of funde) if (x.zeile < f.zeile && x.sicher && x.cent != null && !x.ganzeEuro && !SUMMENWORT.test(x.zeilentext)) je.set(x.zeile, x.cent);
    const summe = [...je.values()].reduce((a, b) => a + b, 0);
    if (je.size && !funde.some((x) => x.zeile < f.zeile && mitMinus(x)) && (summe === f.cent || summe === f.andere)) lesartFestlegen(f, summe === f.andere);
  }
  return funde;
}

/** So las der Buchungsvorschlag bis 0.1.36: der größte Betrag mit Komma, in Summenzeilen zuerst. Nur zum Vergleichen. @returns {{cent:number, stellen:Array<{zeile:number,start:number,ende:number}>}|null} */
export function altBrutto(text) {
  const alle = [];
  String(text || '').split(/\r?\n/).forEach((zeile, nr) => {
    for (const m of zeile.matchAll(/\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2}/g)) { const cent = Number(ziffern(m[0])); if (cent > 0) alle.push({ cent, zeile: nr, start: m.index, ende: m.index + m[0].length, nach: zeile.slice(m.index + m[0].length), summe: SUMMENWORT.test(zeile) }); }
  });
  const summen = alle.filter((a) => a.summe), wahl = summen.length ? summen : alle;
  if (!wahl.length) return null;
  const cent = Math.max(...wahl.map((a) => a.cent));
  return { cent, stellen: wahl.filter((a) => a.cent === cent) };
}

const NETTO_ZEILE = /(?<!\p{L})netto/iu, STEUER_ZEILE = /mwst|(?<!\p{L})ust(?!\p{L}|\s?-?\s?id)|umsatzsteuer|mehrwertsteuer/iu, STEUER_NIE = /inkl|enthalten|einschl|ust-?\s?id|frei|ohne/i;
/**
 * Netto + Steuer aus dem Text, nur wenn beide eindeutig sind und zueinander passen (19 % oder 7 %).
 * @returns {{netto:number, steuer:number, brutto:number}|null}
 */
export function nettoUndSteuer(funde) {
  const letzter = (zeilen) => { const m = new Map(); for (const f of zeilen) if (f.cent != null && f.sicher) m.set(f.zeile, f.cent); return [...new Set(m.values())]; };
  const netto = letzter(funde.filter((f) => NETTO_ZEILE.test(f.zeilentext) && !STEUER_ZEILE.test(f.zeilentext) && !/brutto/i.test(f.zeilentext)));
  const steuer = letzter(funde.filter((f) => STEUER_ZEILE.test(f.zeilentext) && !STEUER_NIE.test(f.zeilentext) && !NETTO_ZEILE.test(f.zeilentext)));
  if (netto.length !== 1 || steuer.length !== 1) return null;
  const [n] = netto, [s] = steuer;
  return [0.19, 0.07].some((q) => Math.abs(n * q - s) <= 2) ? { netto: n, steuer: s, brutto: n + s } : null;
}
// <<< src/domain/betragLeser.js
// >>> src/ai/extract.js: findeBrutto (byte-gleich)
/** Wählt den Bruttobetrag: bevorzugt Summen-Zeilen, sonst größter Betrag. Was nicht sicher zu lesen ist, kommt mit Hinweis zurück (domain/betragLeser.js). */
function findeBrutto(text) {
  const alle = betraegeImText(text).filter((f) => f.cent !== 0 || f.stueck), inSumme = (f) => SUMMENWORT.test(f.zeilentext);
  const probe = nettoUndSteuer(alle), klar = alle.filter((f) => f.sicher && f.cent != null), werte = new Set(klar.map((f) => f.cent));
  const fertig = (cents, viaKeyword, hinweis = null) => ({ cents, viaKeyword, hinweis });
  const groesster = (l) => l.reduce((a, b) => ((b.cent ?? b.moeglich) > (a.cent ?? a.moeglich) ? b : a));
  // Reihenfolge: klarer Betrag mit Cent in einer Summenzeile, dann ganze Euro, dann der größte klare Betrag. Unsicheres verdrängt nie etwas Klares.
  const wahl = [klar.filter((f) => inSumme(f) && !f.ganzeEuro), klar.filter((f) => inSumme(f)), klar.filter((f) => !f.ganzeEuro), klar].find((l) => l.length);
  const f = wahl ? groesster(wahl) : null, viaKeyword = !!f && inSumme(f), offen = alle.filter((x) => !x.sicher);
  // Eine unsichere Zahl in einer Summenzeile, wo keine klare steht, oder eine größere als die gewählte: nicht darüber hinweggehen.
  const stoert = offen.filter((x) => !((x.schwach || (x.cent == null && !x.waehrung && !/,/.test(x.text))) && viaKeyword)).filter((x) => (inSumme(x) && !viaKeyword) || ((x.cent ?? x.moeglich) > (f ? f.cent : 0) && (inSumme(x) || !viaKeyword)));
  if (stoert.length) {
    const x = groesster(stoert.some(inSumme) ? stoert.filter(inSumme) : stoert);
    if (probe && [x.cent, x.andere, x.moeglich].includes(probe.brutto)) return fertig(probe.brutto, true);
    if (x.cent == null || x.punkt || x.stueck) return fertig(viaKeyword ? f.cent : null, viaKeyword, x.grund);
    return fertig(viaKeyword ? f.cent : vorgeschlagen(x), viaKeyword || inSumme(x), x.grund);
  }
  const alt = altBrutto(text);
  if (!f) return fertig(null, false, alt && alt.stellen.some((a) => !/^\s?[%‰]/.test(a.nach)) ? `im Beleg steht ${betragText(alt.cent)}, vielleicht eine Menge` : null);   // nie stumm leer
  if (viaKeyword && probe && probe.brutto !== f.cent && !werte.has(probe.brutto) && probe.netto !== f.cent) {
    const rest = Math.abs(f.cent - probe.brutto);                    // Versand, Anzahlung …: der Unterschied steht selbst im Beleg
    if (!werte.has(rest)) return fertig(f.cent, viaKeyword, `Netto ${betragText(probe.netto)} und Steuer ${betragText(probe.steuer)} ergeben ${betragText(probe.brutto)}, gelesen wurde ${betragText(f.cent)}`);
  }
  // Gegenprobe mit dem Leser von 0.1.36: Kam dort ein anderer Betrag heraus, ist nichts sicher, auch wenn der gewählte mehrmals dasteht oder Netto + Steuer ihn
  // ergeben. Einzige Ausnahme: Der alte Leser las nur ein Stück genau der Zahl, die hier ganz gelesen ist (mit Leerraum darin nur, wenn die Lesart belegt ist).
  const stueck = (a) => alle.some((x) => x.zeile === a.zeile && x.start <= a.start && x.ende >= a.ende && (x.start < a.start || x.ende > a.ende) && (x.belegt || !/[ \t\u00a0]/.test(x.text)));
  if (alt && alt.cent !== f.cent && !alt.stellen.every(stueck)) return fertig(f.cent, viaKeyword, `im Beleg steht auch ${betragText(alt.cent)}`);
  return fertig(f.cent, viaKeyword);
}
// <<< src/ai/extract.js
export { findeBrutto };
