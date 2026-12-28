/** 2.28.125 (HS5/Klaus 18.12., für BookLedger): mehrere Beträge eines Briefs mit Rolle. Hauptbetrag je Art: Gehaltsabrechnung = Auszahlung,
 *  Rechnung = Zu zahlen, Bescheid = Erstattung bzw. Nachzahlung, Mahnung = Offener Betrag; Nebenbeträge Brutto, Netto, Verpflegung, MwSt, Retoure …
 *  Das alte Feld `betrag` bleibt der Hauptbetrag (Rückwärtsverträglichkeit). Ohne Oberfläche, ohne Netz. */
import { vorzeichen, sollHabenSpalten, spalte } from "./vorzeichen.ts";
/** Feste Kennwörter (Schnittstelle mit dem FA-Strang, HS5 18.12. 08:15) – Anzeige-Wörter macht jede App selbst (`ROLLE_ANZEIGE`). */
// 2.28.131 (HS5/Klaus 20.12.): Kontoauszug – nur die Kopfzahlen (alter/neuer Saldo, Summe Gutschriften/Belastungen), keine Einzelbuchungen
export const BETRAG_ROLLEN = ["auszahlung", "zu-zahlen", "erstattung", "nachzahlung", "offen", "brutto", "netto", "verpflegung", "retoure", "mwst", "gebuehr", "beitrag", "sonstiges", "saldo-alt", "saldo-neu", "gutschriften", "belastungen", "lohnsteuer", "soli", "kirchensteuer", "sv-an"] as const;
export type BetragRolle = typeof BETRAG_ROLLEN[number];
/** Anzeige-Wörter des Organizers (Deutsch). */
export const ROLLE_ANZEIGE: Record<string, string> = { auszahlung: "Auszahlung", "zu-zahlen": "Zu zahlen", erstattung: "Erstattung", nachzahlung: "Nachzahlung", offen: "Offener Betrag",
  brutto: "Brutto", netto: "Netto", verpflegung: "Verpflegung", retoure: "Retoure", mwst: "MwSt", gebuehr: "Gebühr", beitrag: "Beitrag", sonstiges: "Sonstiges",
  "saldo-alt": "Alter Saldo", "saldo-neu": "Neuer Saldo", gutschriften: "Summe Gutschriften", belastungen: "Summe Belastungen",
  lohnsteuer: "Lohnsteuer", soli: "Solidaritätszuschlag", kirchensteuer: "Kirchensteuer", "sv-an": "SV-Anteil Arbeitnehmer" };
export const rolleAnzeige = (r: string) => ROLLE_ANZEIGE[r] || r;
/** Kennwort aus Kennwort oder Anzeige-Wort („Zu zahlen“, „Offener Betrag“ …); sonst null. */
export function rolleAus(v: string): BetragRolle | null {
  const t = (v || "").trim().toLowerCase();
  const k = (BETRAG_ROLLEN as readonly string[]).find((r) => r === t) || Object.entries(ROLLE_ANZEIGE).find(([, a]) => a.toLowerCase() === t)?.[0];
  return (k as BetragRolle) || null;
}
export type Betrag = { rolle: BetragRolle; cent: number; quelle: "regel" | "ki" | "du"; sicher: boolean; grund?: string };

/** Wort direkt vor dem Betrag → Rolle (Reihenfolge = Vorrang). „erste“ = die erste Fundstelle zählt (Brutto/Netto oben), sonst die letzte (Summe unten). */
const ROLLEN: Array<{ rolle: BetragRolle; muster: RegExp; erste?: boolean }> = [
  { rolle: "verpflegung", muster: /verpflegung/i },
  { rolle: "retoure", muster: /retoure|gutschrift|erstattet\b|r(?:ü|ue)ckerstattung/i },
  { rolle: "erstattung", muster: /(?<!\p{L})(?:erstattung(?:sbetrag)?|zu erstatten|guthaben)(?!\p{L})/iu },
  { rolle: "nachzahlung", muster: /(?<!\p{L})(?:nachzahlung|nachzuzahlen|nachforderung)(?!\p{L})/iu },
  { rolle: "offen", muster: /offener betrag|noch offen|offen(?:er)? (?:posten|summe)|r(?:ü|ue)ckstand|f(?:ä|ae)lliger betrag/i },
  { rolle: "auszahlung", muster: /(?<!\p{L})(?:auszahlung(?:sbetrag)?|ausgezahlt)(?!\p{L}|\s+an\b)/iu },
  { rolle: "mwst", muster: /mwst|(?<!\p{L})ust\b|umsatzsteuer|mehrwertsteuer/iu },
  { rolle: "brutto", muster: /gesamt-?brutto|brutto-?bez(?:ü|ue)ge|brutto(?:betrag|lohn|gehalt)?\b/i, erste: true },
  { rolle: "netto", muster: /netto-?verdienst|netto-?bez(?:ü|ue)ge|netto(?:betrag|lohn|gehalt)?\b/i, erste: true },
  { rolle: "zu-zahlen", muster: /zu zahlen(?:der betrag)?|zahlbetrag|endbetrag|rechnungsbetrag|gesamtbetrag|gesamtsumme|noch zu zahlen/i },
];
/** Rollen, bei denen auch ganze Euro ohne Nachkommastellen zählen („Zu zahlen: 1.318 €“) – bei Brutto/MwSt stehen so meist Grenzen und Summen aus dem Kleingedruckten. */
const GANZE_EURO = new Set<BetragRolle>(["auszahlung", "zu-zahlen", "erstattung", "nachzahlung", "offen"]);
/** Kontoauszug: nur diese Rollen (Kopf- und Summenzeilen); Buchungszeilen werden nie zerlegt. */
const KONTO_ROLLEN: Array<{ rolle: BetragRolle; muster: RegExp; erste?: boolean }> = [
  { rolle: "saldo-alt", muster: /alt(?:er)?\s+(?:konto)?(?:stand|saldo)|saldo\s+alt|saldovortrag|(?<!\p{L})vortrag|anfangs(?:saldo|bestand)|(?<!\p{L})(?:ü|ue)bertrag/iu, erste: true },
  { rolle: "saldo-neu", muster: /neu(?:er)?\s+(?:konto)?(?:stand|saldo)|saldo\s+neu|end-?saldo|schluss-?saldo|endbestand/i },
  { rolle: "gutschriften", muster: /summe\s+(?:der\s+)?(?:gutschriften|haben|eing(?:ä|ae)nge|einnahmen)|(?:gutschriften|haben)\s+(?:gesamt|insgesamt|summe)/i },
  { rolle: "belastungen", muster: /summe\s+(?:der\s+)?(?:belastungen|lastschriften|soll|ausg(?:ä|ae)nge|ausgaben)|(?:belastungen|soll)\s+(?:gesamt|insgesamt|summe)/i },
];
// ---------- 0.4.64: EIN Betragsleser für alles (Zeilen, Felder, Antworten der KI, Eingaben von Hand) ----------
// Vorher hatte jede Stelle ihr eigenes Muster; das in `centAus` war ohne Anker und machte aus „1318,75“ → 318,75. Grundsatz: im Zweifel keine Zahl
// oder „nicht sicher“ mit Grund, nie eine abgeschnittene.
/** Ein Betrag in einer Zeile. `cent` immer ≥ 0, das gedruckte Zeichen steht in `vz`. `vielleicht`: so viel wäre es, wenn der Strich davor eine 1 ist. */
export type BetragFund = { cent: number; index: number; ende: number; /** wie im Text, Tausender als Punkt */ text: string; vz: -1 | 0 | 1; sicher: boolean; grund?: string; vielleicht?: number; /** „1.318 €“ ohne Nachkommastellen */ ohneCent?: true };
const TAUSEND = "[. \\u00a0\\u2007\\u2009\\u202f'’‘´]";
const GRUPPEN = `\\d{1,3}(?<t>${TAUSEND})\\d{3}(?:\\k<t>\\d{3})*`;
// „1.318,75“ · „1318,75“ · „1 318,75“ · „1'318,75“ · „1.318,-“   |   „1318.75“ · „1,318.75“ · „1'318.75“
const MIT_CENT = new RegExp(`(?<!\\d)(?<!\\d[.,])(?:(?<g>${GRUPPEN}|\\d+)(?:,(?<c>\\d{2})(?!\\d)|[.,](?<s>--?|[–—])(?![\\d-]))|(?<e>\\d{1,3}(?<u>[ ,.\\u00a0\\u2009\\u202f'’])\\d{3}(?:\\k<u>\\d{3})*|\\d+)\\.(?<ec>\\d{2})(?!\\d|[.,]\\d|\\.(?=\\s*\\d)))`, "g");
const OHNE_CENT = new RegExp(`(?<![\\d.,])(?:${GRUPPEN}|\\d{1,7})(?![\\d]|[.,'’]\\d|[.,]-)`, "g");
const WAEHRUNG_NACH = /^\s?(?:€|eur(?:o)?(?!\p{L}))/iu, WAEHRUNG_VOR = /(?:€|(?<!\p{L})eur(?:o)?)\s?[-−–]?\s?$/iu;
/** Zeichen, als die eine Eins gelesen wird. */
const STRICH = "[lIi|!/\\\\¦]";
const nurZiffern = (s: string) => s.replace(/\D/g, "");
const ganzText = (c: number) => `${String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+$)/g, ".")},${String(c % 100).padStart(2, "0")}`;
/** „|“ in mindestens zwei Zeilen: Trennstrich einer Tabelle, keine Eins. */
const strichTabelle = (zeilen: readonly string[]) => zeilen.filter((z) => z.includes("|")).length > 1;

/** Alle Beträge einer Zeile. `tabelle` = „|“ ist in diesem Text ein Trennstrich (zwei Striche in der Zeile genügen auch so). */
export function betragFunde(zeile: string, tabelle = false): BetragFund[] {
  const z = zeile || "", aus: BetragFund[] = []; if (!/\d/.test(z)) return aus;
  const trenner = tabelle || (z.match(/\|/g) || []).length > 1;
  const dazu = (index: number, roh: string, ganz: string, cent2: string, ohneCent = false) => {
    let start = index, sicher = true, grund: string | undefined, vielleicht: number | undefined, ziffern = nurZiffern(ganz);
    const ende = index + roh.length, vor = z.slice(0, index), nach = z.slice(ende);
    if (/^\s?%/.test(nach) || ziffern.length > 9) return;
    const mehr = (davor: string) => Number(davor + ziffern) * 100 + Number(cent2);
    const drei = /^\d{3}(?!\d)/.test(ganz); // nur vor genau drei Ziffern kann ein Tausender fehlen
    const strich = "davor steht ein Strich, vielleicht eine gelesene 1";
    let m: RegExpExecArray | null;
    if (drei && !ohneCent && (m = new RegExp(`(?<![\\p{L}\\d.,])(?:(\\d{1,3})\\s|${STRICH})\\.$`, "u").exec(vor))) { ziffern = (m[1] || "1") + ziffern; start = index - m[0].length; } // „l.318,75“, „1 .318,75“
    else if (/[.,]$/.test(vor) && !/(?:\.\s?){2,}$/.test(vor)) { sicher = false; grund = "der Anfang des Betrags ist nicht lesbar"; if (drei) vielleicht = mehr("1"); }
    else if (drei && (m = /(?<![\d.,])(\d{1,3})\.\s$/.exec(vor))) { // „1. 318,75“: Lücke im Betrag oder Nummer einer Aufzählung
      sicher = false; grund = "Lücke nach dem Punkt – gehört die Zahl davor zum Betrag?";
      if (m.index === 0 || !/\S/.test(vor.slice(0, m.index))) vielleicht = mehr(m[1]); else { vielleicht = mehr(""); ziffern = m[1] + ziffern; start = m.index; }
    } else if ((m = /(?<![\d.,])\d{1,3}\.(\d{1,2})\s$/.exec(vor)) && m[1].length + ganz.search(/\D|$/) === 3) { sicher = false; grund = "Lücke mitten in der Zahl"; } // „1.31 8,75“
    else if (drei && (m = new RegExp(`(?<![\\p{L}\\d])(${STRICH})\\s?$`, "u").exec(vor)) && !(m[1] === "|" && trenner) && !(m[1] === "l" && /\d\s?l\s$/.test(vor))) { sicher = false; grund = strich; vielleicht = mehr("1"); }
    else if (/\p{L}$/u.test(vor) && !/(?:(?<!\p{L})(?:eur|euro|dm|chf|x|à)|\d\s?x)$/iu.test(vor)) { sicher = false; grund = "klebt an einem Buchstaben – vielleicht unvollständig gelesen"; }
    if (ohneCent && sicher && /^\d{5,}$/.test(ganz)) { sicher = false; grund = "ohne Punkt und Komma – vielleicht fehlt das Komma"; } // „1025186 €“
    const cent = Number(ziffern) * 100 + Number(cent2), glatt = start === index && /^\d[\d.\s'’‘´]*,\d{2}$/.test(roh);
    aus.push({ cent, index: start, ende, text: glatt ? roh.replace(/[\s'’‘´]/g, ".") : ganzText(cent), vz: vorzeichen(z, start, ende), sicher, ...(grund ? { grund } : {}), ...(vielleicht !== undefined ? { vielleicht } : {}), ...(ohneCent ? { ohneCent: true as const } : {}) });
  };
  for (const m of z.matchAll(MIT_CENT)) {
    const g = m.groups!, i = m.index || 0;
    // Punkt vor den Cent: „12.50“ kann ein Datum oder eine Uhrzeit sein – nur mit Währung oder ab vier Stellen; „1.318.75“ nur mit Währung
    if (g.ec && (nurZiffern(g.e).length < 4 || g.u === ".") && !WAEHRUNG_NACH.test(z.slice(i + m[0].length)) && !WAEHRUNG_VOR.test(z.slice(0, i))) continue;
    dazu(i, m[0], g.g || g.e, g.c || g.ec || "00");
  }
  if (/€|eur/i.test(z)) for (const m of z.matchAll(OHNE_CENT)) {
    const i = m.index || 0, ende = i + m[0].length, nach = z.slice(ende); if (aus.some((f) => i < f.ende && ende > f.index)) continue;
    if (WAEHRUNG_NACH.test(nach) && !/^\s?(?:€|euro?)\s?\//i.test(nach) || WAEHRUNG_VOR.test(z.slice(0, i))) dazu(i, m[0], m[0], "00", true);
  }
  aus.sort((a, b) => a.index - b.index);
  // „1 318,75   318,75“ / „2 318,75   637,50“: die Zahl davor ist die Menge, kein Tausender
  for (const f of aus) {
    const m = /^(\d{1,3})\s(\d{3})[,.]/.exec(z.slice(f.index, f.ende)); if (!m) continue;
    const einzel = f.cent % 100_000; if (einzel && aus.some((x) => x !== f && (x.cent === einzel || x.cent === einzel * Number(m[1])))) { f.cent = einzel; f.index += m[1].length + 1; f.text = ganzText(einzel); }
  }
  return aus;
}
export type TextFund = BetragFund & { zeile: number };
let letzte: { text: string; funde: TextFund[] } | null = null;
/** Alle Beträge des Textes mit Zeilennummer. Ein unsicherer Betrag wird sicher, wenn der Rest des Briefs ihn klärt (derselbe Betrag steht noch einmal klar da). */
export function textFunde(text: string): TextFund[] {
  const t = (text || "").replace(/\r/g, ""); if (letzte?.text === t) return letzte.funde;
  const zeilen = t.split("\n"), tab = strichTabelle(zeilen), funde = zeilen.flatMap((z, zeile) => betragFunde(z, tab).map((f) => ({ ...f, zeile })));
  const klar = new Set(funde.filter((f) => f.sicher).map((f) => f.cent));
  for (const f of funde) if (!f.sicher && f.vielleicht !== undefined) {
    const gross = klar.has(f.vielleicht), klein = klar.has(f.cent); if (gross === klein) continue;
    if (gross) { f.cent = f.vielleicht; f.text = ganzText(f.cent); }
    f.sicher = true; f.grund = `${ganzText(f.cent)} steht noch einmal klar im Text`; delete f.vielleicht;
  }
  letzte = { text: t, funde }; return funde;
}
// ---------- Rechenprobe (0.4.64) ----------
/** Was in einem Brief abgezogen wird. */
const ABZUG = /(?<!\p{L})(?:abz(?:ü|ue)glich|abzgl\.?|minus|\.\/\.|selbst(?:beteiligung|behalt)|eigen(?:anteil|beteiligung)|(?:geleistete\s+)?(?:anzahlung|vorauszahlung|abschl(?:a|ä)g)\p{L}*|(?:schon|bereits)\s+(?:bezahlt|gezahlt|geleistet))/iu;
/** Was danach übrig bleibt. */
const ERGEBNIS = /(?<!\p{L})(?:\p{L}*leistung|erstattung(?:sbetrag)?|auszahlung(?:sbetrag)?|zahlbetrag|endbetrag|endsumme|restbetrag|verbleib\p{L}*|noch zu zahlen|zu zahlen(?:der betrag)?|nachzahlung|guthaben|offener betrag|ergibt|=)(?!\p{L})/iu;
/** Wort an der Summe, von der abgezogen wird. */
const SUMMENWORT = /summe|gesamt|kosten|betrag|schaden|rechnung|preis|brutto|total/i;
/** Rechnet nach, was der Brief selbst vorrechnet: Summe − Abzug = Ergebnis (Kosten, minus Selbstbeteiligung, = Leistung) und Netto + MwSt = Brutto.
 *  Ergebnis: Cent → Grund für jeden Betrag, der nicht aufgeht. Lässt sich der Unterschied mit anderen Beträgen des Briefs erklären (Versand, zweiter
 *  Steuersatz, Gutschrift), ist es kein Fehler. */
export function rechenprobe(text: string, art?: string): Map<number, string> {
  const aus = new Map<number, string>(); if (/kontoauszug/i.test(art || "")) return aus;
  const funde = textFunde(text).filter((f) => f.cent > 0 && !f.ohneCent), zeilen = (text || "").replace(/\r/g, "").split("\n"); if (funde.length < 3 || funde.length > 400) return aus;
  const alle = [...new Set(funde.map((f) => f.cent))], fast = (a: number, b: number) => Math.abs(a - b) <= Math.max(2, Math.abs(b) * 0.0005); // Rundung
  const vor = (f: TextFund) => { const v = zeilen[f.zeile].slice(0, f.index), i = funde.filter((x) => x.zeile === f.zeile && x.ende <= f.index).pop(); return i ? v.slice(i.ende) : v; };
  const erklaert = (rest: number, ohne: number[]) => { const n = alle.filter((c) => !ohne.includes(c)); return n.some((a) => fast(a, rest)) || n.length <= 60 && n.some((a, i) => n.slice(i + 1).some((b) => fast(a + b, rest) || fast(Math.abs(a - b), rest))); };
  const melden = (cents: number[], satz: string) => { for (const c of cents) if (!aus.has(c)) aus.set(c, satz); };
  // Netto + MwSt = Brutto (eine Zeile mit allen dreien oder je eine Zeile)
  const suche = (re: RegExp, nie?: RegExp) => funde.filter((f) => { const v = vor(f); return re.test(v) && !(nie && nie.test(v)); }).pop();
  const netto = suche(/(?<!\p{L})netto(?:-?betrag|summe)?(?!\p{L})/iu), mwst = suche(/mwst|(?<!\p{L})ust\b|umsatzsteuer|mehrwertsteuer/iu, /inkl|enthalten|einschl/i), brutto = suche(/(?<!\p{L})(?:brutto(?:-?betrag|summe)?|rechnungsbetrag|gesamtbetrag|endbetrag|zu zahlen)(?!\p{L})/iu, /netto/i);
  if (netto && mwst && brutto && brutto.zeile >= netto.zeile && !alle.some((c) => fast(netto.cent + mwst.cent, c)) && !fast(netto.cent + mwst.cent + funde.slice(funde.indexOf(mwst) + 1, funde.indexOf(brutto)).reduce((a, f) => a + f.cent, 0), brutto.cent) && !erklaert(Math.abs(brutto.cent - netto.cent - mwst.cent), [netto.cent, mwst.cent, brutto.cent])) {
    // nur werten, wenn die MwSt zum Netto oder zum Brutto passt – sonst gehören die drei nicht zusammen
    const saetze = [0.19, 0.07, 0.16, 0.05], zumNetto = saetze.some((q) => Math.abs(mwst.cent - netto.cent * q) <= 2), zumBrutto = saetze.some((q) => Math.abs(mwst.cent - brutto.cent * q / (1 + q)) <= 2);
    if (zumNetto || zumBrutto) melden(zumNetto ? [brutto.cent] : [netto.cent], `Netto ${ganzText(netto.cent)} + MwSt ${ganzText(mwst.cent)} ergibt nicht ${ganzText(brutto.cent)}`);
  }
  // Summe − Abzug = Ergebnis: der Betrag davor, die Abzüge, das Ergebnis danach (höchstens drei Zeilen auseinander)
  for (let i = 1; i < funde.length - 1; i++) {
    if (!ABZUG.test(vor(funde[i])) || ABZUG.test(vor(funde[i - 1]))) continue;
    const summe = funde[i - 1]; let abzug = 0, j = i;
    while (j < funde.length && ABZUG.test(vor(funde[j]))) abzug += funde[j++].cent;
    const erg = funde[j]; if (!erg || erg.zeile - funde[j - 1].zeile > 3 || funde[i].zeile - summe.zeile > 3 || !ERGEBNIS.test(vor(erg))) continue;
    const abzuege = funde.slice(i, j).map((f) => f.cent), rest = Math.abs(summe.cent - abzug);
    if (fast(rest, erg.cent) || alle.some((c) => c !== erg.cent && fast(Math.abs(c - abzug), erg.cent)) || erklaert(Math.abs(rest - erg.cent), [summe.cent, erg.cent, ...abzuege])) continue;
    let lauf = 0; if (funde.slice(Math.max(0, i - 15), i).reverse().some((f) => fast(Math.abs((lauf += f.cent) - abzug), erg.cent))) continue; // mehrere Posten, dann der Abzug
    // nur werten, wenn davor eine Summe steht oder genau Tausender fehlen („318,75 − 150,00 = 1.168,75“)
    const fehlt = Math.abs(summe.cent - abzug - erg.cent); if (!(fehlt >= 100_000 && fast(fehlt % 100_000, 0)) && !(abzug < summe.cent && SUMMENWORT.test(vor(summe)))) continue;
    melden([summe.cent, erg.cent], `${ganzText(summe.cent)} − ${ganzText(abzug)} ergibt nicht ${ganzText(erg.cent)}`);
  }
  return aus;
}
export const centText = (c: number) => `${(c / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
/** Ein Feld oder eine Eingabe → Cent: „1.799,85 €“, „1318,75“, „1 318,75“, „1318.75“, „1.318,-“, „1318“, „EUR 12,5“, „-12,50 €“ → -1250.
 *  Zwei verschiedene Beträge, ein unsicherer oder gar keiner → null, nie ein Teil der Zahl. */
export const centAus = (wert: string | undefined | null): number | null => {
  const t = (wert || "").replace(/€|(?<!\p{L})eur(?:o)?(?!\p{L})/giu, " ").replace(/^\s*([−–-])\s+/, "$1").trim();
  const m = new RegExp(`^([−–+-])?(${GRUPPEN}|\\d+)(?:[.,](\\d{1,2}))?$`).exec(t); // das ganze Feld ist eine Zahl
  if (m) { const z = nurZiffern(m[2]); return z.length > 9 ? null : (/[−–-]/.test(m[1] || "") ? -1 : 1) * (Number(z) * 100 + Number((m[4] || "0").padEnd(2, "0"))); }
  const roh = (wert || "").replace(/\s+/g, " ").trim(), a = betragFunde(roh), f = a.concat(betragFunde(t)), eins = f.length ? f[0] : null;
  if (/\d/.test(a.reduceRight((x, y) => x.slice(0, y.index) + x.slice(y.ende), roh))) return null; // daneben stehen noch andere Ziffern
  if (!eins || f.some((x) => !x.sicher || x.cent !== eins.cent)) return null;
  return (f.some((x) => x.vz < 0) || /^[−–-]/.test(t) ? -1 : 1) * eins.cent;
};

/** Hauptrolle je Art (Feld `schriftstueck`); `gehalt` = Gehaltsabrechnung erkannt. */
export function hauptRolle(art: string | undefined, betraege: Betrag[], gehalt = false): string | undefined {
  const hat = (r: string) => betraege.some((b) => b.rolle === r);
  const a = (art || "").toLowerCase();
  if (gehalt || /abrechnung/.test(a) && hat("auszahlung")) return hat("auszahlung") ? "auszahlung" : undefined;
  if (/mahnung|zahlungserinnerung/.test(a)) return hat("offen") ? "offen" : hat("zu-zahlen") ? "zu-zahlen" : undefined;
  if (/bescheid/.test(a)) return hat("erstattung") ? "erstattung" : hat("nachzahlung") ? "nachzahlung" : hat("zu-zahlen") ? "zu-zahlen" : undefined;
  if (/rechnung|beleg|quittung|kassenbon/.test(a)) return hat("zu-zahlen") ? "zu-zahlen" : undefined;
  if (/kontoauszug/.test(a) && !(globalThis as { __kontoauszugAlt?: boolean }).__kontoauszugAlt) return hat("saldo-neu") ? "saldo-neu" : undefined; // 2.28.131: neuer Saldo
  return undefined; // andere Arten (Vertrag …) haben keinen Hauptbetrag
}

/** Alle Beträge mit Rolle aus dem Text. Jahreswerte („Auszahlung ** …“) und DM-Beträge zählen nicht; ohne Rollenwort kein Eintrag.
 *  Vorzeichen (2.28.131): vor- oder nachgestelltes Minus, „S/H“, „Soll/Haben“, „DR/CR“ am Betrag oder die Spalte unter „Soll | Haben“.
 *  `art` = Feld `schriftstueck`: beim Kontoauszug nur die Kopf- und Summenzahlen (KONTO_ROLLEN), sonst die Rollen des Briefs. */
export function betraegeLesen(text: string, art?: string): Betrag[] {
  const funde = new Map<BetragRolle, { cent: number; zeile: string; idx: number; sicher: boolean; grund?: string }>(), jeZeile = new Map<number, TextFund[]>();
  for (const f of textFunde(text)) jeZeile.set(f.zeile, [...(jeZeile.get(f.zeile) || []), f]);
  const konto = /kontoauszug/i.test(art || "") && !(globalThis as { __kontoauszugAlt?: boolean }).__kontoauszugAlt;
  const rollen = konto ? KONTO_ROLLEN : ROLLEN, zeichen = !(globalThis as { __vorzeichenAlt?: boolean }).__vorzeichenAlt;
  let sp: { soll: number; haben: number } | null = null;
  (text || "").replace(/\r/g, "").split("\n").forEach((z, idx) => {
    if (zeichen) { const k = sollHabenSpalten(z); if (k && !/\d,\d{2}/.test(z)) { sp = k; return; } }
    // Buchungszeilen eines Kontoauszugs („12.03. 12.03. Auszahlung Geldautomat 200,00“) tragen keine Rolle des Briefs
    if (/^\s*[|\s]*\d{1,2}\.\d{1,2}\.(?:\d{2,4})?\s/.test(z)) return;
    for (const m of jeZeile.get(idx) || []) {
      // Kontoauszug: Kopf-/Summenzeilen stehen oft weit links, der Betrag in der Spalte ganz rechts – lange Leerräume zählen dort als ein Abstand
      const vor = konto ? z.slice(0, m.index).replace(/\s{3,}/g, "  ").slice(-45) : z.slice(Math.max(0, m.index - 45), m.index);
      const nach = z.slice(m.ende, m.ende + 6);
      if (/\*\*/.test(vor.slice(-14)) || /^\s*DM\b/i.test(nach)) continue;
      // das Rollenwort, das am nächsten vor dem Betrag steht (mehrspaltige Zeilen: „Auszahlung ** 5.703,73   Mehraufwendung für Verpflegung 107,31“)
      let best: { r: typeof ROLLEN[number]; pos: number } | null = null;
      for (const r of rollen) { const all = [...vor.matchAll(new RegExp(r.muster.source, r.muster.flags.includes("u") ? "giu" : "gi"))]; const l = all[all.length - 1]; if (l && (!best || (l.index || 0) > best.pos)) best = { r, pos: l.index || 0 }; }
      if (!best || m.ohneCent && !GANZE_EURO.has(best.r.rolle)) continue;
      // ein weiterer Betrag zwischen Rollenwort und diesem Betrag: das Wort gehört zu dem anderen
      const wort = best.pos, ab = m.index - vor.length + wort;
      if (/\d,\d{2}/.test(vor.slice(wort).replace(/\d+,\d{2}\s?%/g, "")) || !konto && (jeZeile.get(idx) || []).some((x) => x !== m && x.index >= ab && x.ende <= m.index)) continue;
      const betragC = m.cent; if (!betragC) continue;
      const s = zeichen ? (m.vz || (sp ? spalte(sp, m.index, m.ende) : 0)) : 0;
      const c = s < 0 ? -betragC : betragC;
      const alt = funde.get(best.r.rolle);
      // ein sicher gelesener Betrag geht vor einem unsicheren, sonst gilt die erste bzw. letzte Fundstelle
      if (!alt || (alt.sicher === m.sicher ? !best.r.erste : m.sicher)) funde.set(best.r.rolle, { cent: c, zeile: z.trim().slice(0, 80), idx, sicher: m.sicher, grund: m.grund });
    }
  });
  const probe = konto ? new Map<number, string>() : rechenprobe(text, art);
  return [...funde.entries()].map(([rolle, f]) => { const zweifel = (f.sicher ? "" : f.grund) || probe.get(Math.abs(f.cent)) || "";
    return { rolle, cent: f.cent, quelle: "regel" as const, sicher: f.sicher && !zweifel, grund: `„${f.zeile}“${zweifel ? ` – ${zweifel}, bitte prüfen` : ""}` }; });
}

// ---------- Vorhandene Unterlagen nachrechnen, ohne KI und ohne Netz (0.4.64, für die Akten-Apps) ----------
/** Steht dieser Betrag so im Text? `null` = der Text hat gar keine Beträge (dann lässt sich nichts sagen). */
export function betragImText(text: string, cent: number): boolean | null {
  const f = textFunde(text); return f.length ? f.some((x) => x.sicher && x.cent === Math.abs(cent)) : null;
}
/** Was eine App gespeichert hat: das alte Textfeld `betrag` (Text oder `{ wert, quelle }`) und/oder die Beträge mit Rolle. */
export type BetraegeGespeichert = { betrag?: string | { wert?: string; quelle?: string } | null; betraege?: ReadonlyArray<{ rolle: string; cent: number; quelle?: string; sicher?: boolean; haupt?: boolean }> | null };
/** `alt`/`neu` in Cent. `neu: null` = nichts Besseres gefunden, nur als „bitte prüfen“ zeigen (nie löschen). `alt: null` = bisher nichts eingetragen. */
export type BetragVorschlag = { rolle: string; alt: number | null; neu: number | null; grund: string; sicher: boolean };
export type BetraegePruefung = { vorschlaege: BetragVorschlag[]; /** für das alte Textfeld `betrag` */ haupt: (BetragVorschlag & { text: string | null }) | null };
const vonHand = (q?: string) => /^(?:du|von dir|hand|von hand|nutzer|mensch|manuell)$/i.test((q || "").trim());
/** Gespeicherte Beträge gegen den gespeicherten Text halten. Nur Abweichungen kommen zurück; von Hand Gesetztes (Quelle „du“) wird nie angefasst. */
export function betraegePruefen(text: string, art: string | undefined, gespeichert: BetraegeGespeichert): BetraegePruefung {
  const funde = textFunde(text).filter((f) => f.cent > 0), liste = [...(gespeichert.betraege || [])], leer: BetraegePruefung = { vorschlaege: [], haupt: null }; if (!funde.length) return leer;
  const gelesen = betraegeLesen(text, art), klar = new Set(funde.filter((f) => f.sicher).map((f) => f.cent)), probe = rechenprobe(text, art), T = (c: number) => `${ganzText(Math.abs(c))} €`;
  const pruefen = (rolle: string, alt: number, quelle?: string): BetragVorschlag | null => {
    const a = Math.abs(alt), minus = alt < 0 ? -1 : 1, g = gelesen.find((b) => b.rolle === rolle), fertig = (neu: number, grund: string, sicher: boolean): BetragVorschlag => { const p = probe.get(neu); return { rolle, alt, neu: minus * neu, grund: p ? `${grund} – ${p}` : grund, sicher: sicher && !p }; };
    // 1. abgeschnittene Tausender: im Text steht 1.318,75, gespeichert ist 318,75, und 318,75 steht nirgends allein
    if (!klar.has(a)) {
      const passt = (c: number) => c > a && c >= 100_000 && c % 100_000 === a, gross = [...new Set(funde.filter((f) => f.sicher && passt(f.cent)).map((f) => f.cent))];
      const eins = gross.length === 1 ? gross[0] : gross.find((c) => g && Math.abs(g.cent) === c);
      if (eins) return fertig(eins, `im Text steht ${T(eins)}, gespeichert war nur das Ende der Zahl`, gross.length === 1 || !!g?.sicher);
      if (gross.length) return fertig(gross[0], `im Text stehen ${gross.map(T).join(" und ")}, gespeichert war nur das Ende der Zahl – welche ist es?`, false);
      const strich = funde.find((f) => !f.sicher && f.cent === a && f.vielleicht); if (strich) return fertig(strich.vielleicht!, `${T(a)}: ${strich.grund}`, false);
      const zweifel = funde.find((f) => !f.sicher && passt(f.cent)); if (zweifel) return fertig(zweifel.cent, `im Text steht wohl ${T(zweifel.cent)} (${zweifel.grund})`, false);
      if (funde.some((f) => !f.sicher && f.cent === a)) return null; // steht da, nur undeutlich
      if (g && Math.abs(g.cent) !== a) return fertig(Math.abs(g.cent), `${T(a)} steht nicht im Text – dort steht ${g.grund}`, g.sicher && quelle === "regel");
      return { rolle, alt, neu: null, grund: `${T(a)} steht nicht im Text – bitte prüfen`, sicher: false };
    }
    // 2. der Betrag steht im Text, aber an der Stelle dieser Rolle steht ein anderer: nur bei selbst gelesenen Beträgen, die KI kennt den Zusammenhang
    if (g && g.sicher && quelle === "regel" && Math.abs(g.cent) !== a) return fertig(Math.abs(g.cent), `gelesen: ${g.grund}`, false);
    const p = probe.get(a); return p ? { rolle, alt, neu: null, grund: `${p} – bitte prüfen`, sicher: false } : null;
  };
  const vorschlaege = liste.flatMap((b) => { if (vonHand(b.quelle) || !b.cent) return []; const v = pruefen(b.rolle, b.cent, b.quelle); return v ? [v] : []; });
  // das alte Textfeld `betrag` = Hauptbetrag
  const feld = typeof gespeichert.betrag === "string" ? { wert: gespeichert.betrag, quelle: undefined } : gespeichert.betrag || {}, alt = centAus(feld.wert);
  const hr = liste.find((b) => b.haupt)?.rolle || hauptRolle(art, liste as Betrag[]) || hauptRolle(art, gelesen) || "", hb = liste.find((b) => b.rolle === hr);
  let haupt: BetragVorschlag | null = null;
  if (!vonHand(feld.quelle) && !vonHand(hb?.quelle)) {
    if (alt) haupt = vorschlaege.find((v) => v.rolle === hr && v.alt !== null && Math.abs(v.alt) === Math.abs(alt)) || vorschlaege.find((v) => v.alt !== null && Math.abs(v.alt) === Math.abs(alt)) || pruefen(hr, alt, feld.quelle);
    else if (!(feld.wert || "").trim()) { // nichts eingetragen: der Hauptbetrag aus dem Text (oder der schon gespeicherte mit Rolle)
      const v = vorschlaege.find((x) => x.rolle === hr && x.neu !== null), g = gelesen.find((b) => b.rolle === hr), neu = v?.neu ?? hb?.cent ?? g?.cent;
      if (neu) haupt = { rolle: hr, alt: null, neu, grund: v?.grund || (hb ? "schon als Betrag mit Rolle gespeichert" : g?.grund || ""), sicher: v ? v.sicher : hb ? hb.sicher !== false : !!g?.sicher };
    }
  }
  return { vorschlaege, haupt: haupt && { ...haupt, text: haupt.neu === null ? null : `${haupt.neu < 0 ? "-" : ""}${T(haupt.neu)}` } };
}
