/** 2.28.125 (HS5/Klaus 18.12., für BookLedger): mehrere Beträge eines Briefs mit Rolle. Hauptbetrag je Art: Gehaltsabrechnung = Auszahlung,
 *  Rechnung = Zu zahlen, Bescheid = Erstattung bzw. Nachzahlung, Mahnung = Offener Betrag; Nebenbeträge Brutto, Netto, Verpflegung, MwSt, Retoure …
 *  Das alte Feld `betrag` bleibt der Hauptbetrag (Rückwärtsverträglichkeit). Ohne Oberfläche, ohne Netz. */
import { vorzeichen, sollHabenSpalten, spalte } from "./vorzeichen.ts";
import { betraegeImText, findeBrutto } from "./blp-betrag.ts";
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

/** 0.4.64: Endsumme ist Endsumme – alle Wörter, die sagen, was am Ende zu zahlen ist. */
export const ENDSUMME = /(?:noch |insgesamt )?zu (?:be)?zahlen(?:der betrag)?|zahlbetrag|(?<!netto[- ]?)(?:(?:rechnungs)?end-?(?:betrag|summe)|(?:ab)?schluss-?(?:betrag|summe)|rechnungs-?(?:betrag|summe)|gesamt-?(?:betrag|summe)(?! der eink))|(?<!\p{L})m(?:ü|ue)ssen sie|sie m(?:ü|ue)ssen|(?:ü|ue)berweisen sie|zahlen sie|begleichen sie/iu;
/** Hinter dem Betrag: „1.318,75 € ist zu zahlen“, „… sind bis zum 03.12. zu überweisen“. */
export const ZAHLEN_DANACH = /^\s*(?:€|eur(?:o)?)?[\s,]*(?:(?:ist|sind|bleiben|bleibt)\s)(?:(?!nicht)[^\d\n.!?]|\d{1,2}\.\s?|\d{4}(?!\d)){0,40}?zu (?:(?:be)?zahlen|(?:ü|ue)berweisen|begleichen|entrichten)(?!\p{L})/iu;
export const BEITRAG = /(?<!\p{L})(?:(?:gesamt|jahres|halbjahres|vierteljahres|quartals|monats|versicherungs|mitglieds|folge|erst)-?)?(?:beitrag|pr(?:ä|ae)mie)(?!\p{L})/iu;
/** Beträge, die im Brief stehen, aber nie sein Betrag sind. */
export const NIE_HAUPT = /selbst-?(?:beteiligung|behalt)|(?:versicherungs|deckungs|invalidit(?:ä|ae)ts|todesfall|erlebensfall)-?summe|(?:h(?:ö|oe)chst|frei|grenz|pausch)-?betrag|lohn-?(?:anteil|kosten|nebenkosten)(?:\s+(?:im|am|des|vom)\s+\p{L}+)?|anzahlung(?!s)|streitwert|warenkorbwert|mindestbestellwert/iu;

/** Wort direkt vor dem Betrag → Rolle (Reihenfolge = Vorrang). „erste“ = die erste Fundstelle zählt (Brutto/Netto oben), sonst die letzte (Summe unten). */
const ROLLEN: Array<{ rolle: BetragRolle | null; muster: RegExp; erste?: boolean }> = [
  { rolle: null, muster: NIE_HAUPT }, // Selbstbeteiligung, Versicherungssumme, Lohnanteil …: gehört zum Brief, ist aber nie einer seiner Beträge
  { rolle: "verpflegung", muster: /verpflegung/i },
  { rolle: "retoure", muster: /retoure|gutschrift|erstattet\b|r(?:ü|ue)ckerstattung/i },
  { rolle: "erstattung", muster: /(?<!\p{L})(?:(?:kosten|r(?:ü|ue)ck)?erstattung(?:sbetrag)?|zu erstatten|guthaben|(?:(?:teil|voll)?kasko|schaden|haftpflicht)?ersatzleistung|versicherungsleistung|entsch(?:ä|ae)digung(?:sbetrag|sleistung)?|(?:(?:ü|ue)berweisen|zahlen) wir (?:ihnen|dir)|wir (?:(?:ü|ue)berweisen|zahlen) (?:ihnen|dir)|(?:erstatten|verg(?:ü|ue)ten) wir|wir (?:erstatten|verg(?:ü|ue)ten))(?!\p{L})/iu },
  { rolle: "nachzahlung", muster: /(?<!\p{L})(?:nachzahlung|nachzuzahlen|nachforderung)(?!\p{L})/iu },
  { rolle: "offen", muster: /offener betrag|noch offen|offen(?:er)? (?:posten|summe)|r(?:ü|ue)ckstand|f(?:ä|ae)lliger betrag/i },
  { rolle: "auszahlung", muster: /(?<!\p{L})(?:auszahlung(?:sbetrag)?|ausgezahlt)(?!\p{L}|\s+an\b)/iu },
  { rolle: "mwst", muster: /mwst|(?<!\p{L})ust\b|umsatzsteuer|mehrwertsteuer/iu },
  { rolle: "brutto", muster: /gesamt-?brutto|brutto-?bez(?:ü|ue)ge|brutto(?:betrag|lohn|gehalt)?\b/i, erste: true },
  { rolle: "netto", muster: /netto-?verdienst|netto-?bez(?:ü|ue)ge|netto(?:betrag|lohn|gehalt)?\b/i, erste: true },
  { rolle: "zu-zahlen", muster: ENDSUMME },
  { rolle: "beitrag", muster: BEITRAG },
];
/** Rollen, bei denen auch ganze Euro ohne Nachkommastellen zählen („Zu zahlen: 1.318 €“) – bei Brutto/MwSt stehen so meist Grenzen und Summen aus dem Kleingedruckten. */
const GANZE_EURO = new Set<BetragRolle>(["auszahlung", "zu-zahlen", "erstattung", "nachzahlung", "offen", "beitrag"]);
/** Rollen, die auch mitten im Satz stehen („falls eine Nachzahlung entsteht …“): der Betrag direkt hinter dem Wort geht vor. */
const NAH_VOR = new Set<BetragRolle>(["auszahlung", "erstattung", "nachzahlung", "offen", "saldo-alt", "saldo-neu"]);
/** Kontoauszug: nur diese Rollen (Kopf- und Summenzeilen); Buchungszeilen werden nie zerlegt. */
const KONTO_ROLLEN: Array<{ rolle: BetragRolle | null; muster: RegExp; erste?: boolean }> = [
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
// „1.318,75“ · „1318,75“ · „1 318,75“ · „1'318,75“ · „1,318,75“ · „1.318 ,75“ · „1.318,-“   |   „1318.75“ · „1,318.75“ · „1.318.75“ · „1'318.75“   |   „1.318, 75“
const MIT_CENT = new RegExp(`(?<!\\d)(?<!\\d[.,])(?:(?<g>${GRUPPEN}|\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\s?,(?<c>\\d{2})(?!\\d)|[.,](?<s>--?|[–—])(?![\\d-]))|(?<e>\\d{1,3}(?<u>[ ,.\\u00a0\\u2009\\u202f'’])\\d{3}(?:\\k<u>\\d{3})*|\\d+)\\.(?<ec>\\d{2})(?!\\d|[.,]\\d|\\.(?=\\s*\\d))|(?<h>\\d{1,3}(?:\\.\\d{3})+),\\s(?<hc>\\d{2})(?![\\d]|[.,]\\d))`, "g");
const OHNE_CENT = new RegExp(`(?<![\\d.,])(?:${GRUPPEN}|\\d{1,7})(?![\\d]|[.,'’]\\d|[.,]-)`, "g");
/** Ein Wort für einen Betrag und direkt dahinter eine Zahl ganz ohne Trennzeichen. */
const KOMMA_FEHLT = /(?:summe|betrag|gesamt|zahlen|leistung|erstattung|zahlung|guthaben|beitrag|kosten)[ \t:]*(?:€|eur)?[ \t:]*(\d{4,9})(?![\d.,'’]|\s\d|\s?%)/giu, KOMMA_GRUND = "das Komma fehlt";
const WAEHRUNG_NACH = /^\s?(?:€|eur(?:o)?(?!\p{L}))/iu, WAEHRUNG_VOR = /(?:€|(?<!\p{L})eur(?:o)?)\s?[-−–]?\s?$/iu;
/** 0.4.65: Eine Zahl mit Einheit dahinter ist eine Menge, kein Betrag („Verbrauch gesamt 1.318,75 kWh“, „1.409,46 m³“, „19 %“, „32,50 ct/kWh“). Einzelne
 *  Buchstaben nur klein (g, h, m, t): „H“ und „S“ sind Haben und Soll. */
const EINHEIT_NACH = /^\s?(?:[%‰]|(?:prozent|[km]?wh|kwp?|kva|km(?:\/h)?|[cm]m|[km]?m[²³23®]|[cd]?m\^[23]|qm|cbm|ml|cl|hl|liter|ltr|kg|mg|gramm|tonnen?|zentner|ztr|st(?:ü|ue)cke?|stck|stk|std|stunden?|min(?:uten?)?|sek(?:unden?)?|tagen?|wochen|monaten?|jahren?|uhr|personen|punkten?|seiten?|kb|mb|gb|tb|mbit\/s|kcal|kj|volt|watt|amp(?:ere)?|ps|grad|°\s?c?|ct|cent)(?![\p{L}\d]))/iu, EINHEIT_BUCHSTABE = /^\s?[ghmt](?=\s|$|[.;)])/, LITER = /^\s?l(?=\s|$|[.,;)])/;
/** Einheit VOR der Zahl („Gesamtverbrauch kWh 1.318,75“) – nicht, wenn sie zu einer eigenen Zahl gehört („1.200 kWh 384,00“, „3 Stück 249,99“) oder zu einem Preis („je kg“). */
const EINHEIT_VOR = /(?<![\p{L}/])([km]?wh|m[²³23]|cbm|qm|kg|km|liter|ltr|st(?:ü|ue)ck|stk)\.?[\s:.)\]]*$/iu, STROM = /wh|m[³3]|cbm/i;
/** Hinter diesen Wörtern stehen Ablesewerte. */
const ZAEHLER = /(?:z(?:ä|ae)hler-?(?:st(?:a|ä|ae)nd|wert|nummer|nr)\p{L}*|ablese(?:wert|stand)|(?:anfangs|end|alter|neuer)[- ]?(?:z(?:ä|ae)hler)?stand(?= z(?:ä|ae)hler)|zustandszahl|brennwert)/giu, KEIN_ZAEHLER = /kosten|preis|betrag|summe|entgelt|geb(?:ü|ue)hr|gutschrift|€|(?<!\p{L})eur/iu;
const VERBRAUCH = /(?:verbrauch|gewicht|menge|fl(?:ä|ae)che)[\s:.]*(?:(?:gesamt|insgesamt|(?:19|20)\d\d)[\s:.]*)*$/iu;
/** Menge statt Betrag? `null` = Betrag, "" = Menge (zählt nirgends), sonst der Grund, warum es unklar ist. */
function menge(vor: string, nach: string): string | null {
  if (EINHEIT_NACH.test(nach) || EINHEIT_BUCHSTABE.test(nach) && !(/^\s?h/.test(nach) && /saldo|kontostand|(?<!\d)\d{1,2}\.\d{1,2}\./i.test(vor))) return ""; // „Kontostand 318,75 h“ = Haben
  if (WAEHRUNG_NACH.test(nach) || WAEHRUNG_VOR.test(vor)) return null;
  if (LITER.test(nach)) return /^\s?l\s*[\d€]/.test(nach) || /summe|betrag|zahlen/i.test(vor) ? "dahinter steht „l“ – Liter oder ein Trennstrich?" : ""; // „45,20 l 318,75“, „Summe 318,75 l“
  const z = [...vor.matchAll(ZAEHLER)].pop(); if (z && !KEIN_ZAEHLER.test(vor.slice((z.index || 0) + z[0].length))) return "";
  const e = EINHEIT_VOR.exec(vor); if (e) { const davor = vor.slice(0, e.index); if (!/(?:(?<!\p{L})(?:je|pro|per|à)|\/)\s*$/iu.test(davor) && (!/\d[\s.]*$/.test(davor) || /(?<!\d)(?:19|20)\d\d\s*$/.test(davor))) return STROM.test(e[1]) || VERBRAUCH.test(davor) ? "" : `davor steht „${e[1]}“ – vielleicht eine Menge`; }
  return VERBRAUCH.test(vor) ? "ohne Euro-Zeichen – vielleicht ein Verbrauch, kein Betrag" : null;
}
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
  const dazu = (index: number, roh: string, ganz: string, cent2: string, ohneCent = false, zweifel = "") => {
    let start = index, sicher = !zweifel, grund: string | undefined = zweifel || undefined, vielleicht: number | undefined, ziffern = nurZiffern(ganz);
    const ende = index + roh.length, vor = z.slice(0, index), nach = z.slice(ende);
    if (ziffern.length > 9) return; const mg = menge(vor, nach); if (mg === "") return; // eine Menge ist nie ein Betrag
    const mehr = (davor: string) => Number(davor + ziffern) * 100 + Number(cent2);
    const drei = /^\d{3}(?!\d)/.test(ganz); // nur vor genau drei Ziffern kann ein Tausender fehlen
    const strich = "davor steht ein Strich, vielleicht eine gelesene 1";
    let m: RegExpExecArray | null;
    if (drei && !ohneCent && (m = new RegExp(`(?<![\\p{L}\\d.,])(?:(\\d{1,3})\\s|${STRICH})\\.\\s?$`, "u").exec(vor))) { ziffern = (m[1] || "1") + ziffern; start = index - m[0].length; } // „l.318,75“, „1 .318,75“, „1 . 318,75“
    else if (drei && !ohneCent && (m = /(?<![\d,]|(?<!\.)\.)(\d{1,3})(?:\.\.|[·•])$/.exec(vor))) { sicher = false; grund = "der Tausenderpunkt ist nicht sauber zu lesen"; vielleicht = mehr(""); ziffern = m[1] + ziffern; start = index - m[0].length; } // „6..351,31“, „6·351,31“ (0.4.65)
    else if (/[.,]$/.test(vor) && !/(?:\.\s?){2,}$/.test(vor)) { sicher = false; grund = "der Anfang des Betrags ist nicht lesbar"; if (drei) vielleicht = mehr("1"); }
    else if (drei && (m = /(?<![\d,]|(?<!\.)\.)(\d{1,3})\.\s$/.exec(vor))) { // „Summe 1. 318,75“: Leerzeichen am Trennpunkt; am Zeilenanfang oder hinter „am“, „Nr.“ kann es eine Aufzählung oder ein Tag sein
      const davor = vor.slice(0, m.index).trim();
      if (!davor || /(?<!\p{L})(?:am|vom|zum|bis|nr\.?|pos\.?|position|den|der|dem|punkt)$/iu.test(davor)) { sicher = false; grund = "Lücke nach dem Punkt – gehört die Zahl davor zum Betrag?"; vielleicht = mehr(m[1]); } else { ziffern = m[1] + ziffern; start = m.index; }
    } else if ((m = /(?<![\d.,])\d{1,3}\.(\d{1,2})\s$/.exec(vor)) && m[1].length + ganz.search(/\D|$/) === 3) { sicher = false; grund = "Lücke mitten in der Zahl"; } // „1.31 8,75“
    else if (drei && (m = new RegExp(`(?<![\\p{L}\\d])(${STRICH})\\s?$`, "u").exec(vor)) && !(m[1] === "|" && trenner) && !(m[1] === "l" && /\d\s?l\s$/.test(vor))) { sicher = false; grund = strich; vielleicht = mehr("1"); }
    else if (/\p{L}$/u.test(vor) && !/(?:(?<!\p{L})(?:eur|euro|dm|chf|x|à)|\d\s?x)$/iu.test(vor)) { sicher = false; grund = "klebt an einem Buchstaben – vielleicht unvollständig gelesen"; }
    else if (!ohneCent && (m = /^(\d{1,3}) (\d{3})/.exec(ganz)) && !/^0/.test(ganz)) { sicher = false; grund = `„${m[1]}“ davor kann ein Tausender oder die Menge sein`; vielleicht = Number(ziffern.slice(m[1].length)) * 100 + Number(cent2); } // „2 318,75“: erst mit Gegenprobe sicher
    if (ohneCent && /^[.,][OoQIl\d]/.test(nach)) { sicher = false; grund = "ein Buchstabe steht in der Zahl"; } // „2.375,O6“
    if (mg && sicher) { sicher = false; grund = mg; }
    if (ohneCent && /^\d{4,}$/.test(ganz) && (grund === KOMMA_GRUND || ganz.length > 4)) { sicher = false; grund = KOMMA_GRUND; vielleicht = Number(ganz); } // „131875 €“
    const cent = Number(ziffern) * 100 + Number(cent2), glatt = start === index && /^\d[\d.\s'’‘´]*,\d{2}$/.test(roh);
    aus.push({ cent, index: start, ende, text: glatt ? roh.replace(/\s+(?=,)/g, "").replace(/[\s'’‘´]/g, ".") : ganzText(cent), vz: vorzeichen(z, start, ende), sicher, ...(grund ? { grund } : {}), ...(vielleicht !== undefined ? { vielleicht } : {}), ...(ohneCent ? { ohneCent: true as const } : {}) });
  };
  for (const m of z.matchAll(MIT_CENT)) {
    const g = m.groups!, i = m.index || 0;
    // Punkt vor den Cent: „12.50“ kann ein Datum oder eine Uhrzeit sein – nur mit Währung oder ab vier Stellen
    if (g.ec && nurZiffern(g.e).length < 4 && !WAEHRUNG_NACH.test(z.slice(i + m[0].length)) && !WAEHRUNG_VOR.test(z.slice(0, i))) continue;
    dazu(i, m[0], g.g || g.e || g.h, g.c || g.ec || g.hc || "00", false, g.h && !WAEHRUNG_NACH.test(z.slice(i + m[0].length)) ? "Lücke hinter dem Komma" : "");
  }
  // „Endsumme 131875“: das Komma fehlt ganz – nie raten, nur zeigen
  for (const m of z.matchAll(KOMMA_FEHLT)) { const i = (m.index || 0) + m[0].length - m[1].length; if (!/^(?:19|20)\d\d$/.test(m[1]) && !aus.some((f) => i < f.ende && i + m[1].length > f.index)) dazu(i, m[1], m[1], "00", true, KOMMA_GRUND); }
  if (/€|eur/i.test(z)) for (const m of z.matchAll(OHNE_CENT)) {
    const i = m.index || 0, ende = i + m[0].length, nach = z.slice(ende); if (aus.some((f) => i < f.ende && ende > f.index)) continue;
    if (/^(?:\s?(?:€|eur(?:o)?))?\s?\d/i.test(nach) && aus.some((f) => f.index >= ende && /^[\s€eurEURO]*$/.test(z.slice(ende, f.index)) && !WAEHRUNG_NACH.test(z.slice(f.ende)))) continue; // „Betrag 8 €12.289,94“, „EUR 1 1.801,43“: die Zahl davor ist kein eigener Betrag (0.4.65)
    if (WAEHRUNG_NACH.test(nach) && !/^\s?(?:€|euro?)\s?\//i.test(nach) || WAEHRUNG_VOR.test(z.slice(0, i))) dazu(i, m[0], m[0], "00", true);
  }
  aus.sort((a, b) => a.index - b.index);
  // „1 318,75   318,75“ / „2 318,75   637,50“: die Zahl davor ist die Menge, kein Tausender
  for (const f of aus) {
    const m = /^(\d{1,3})\s(\d{3})\s?[,.]/.exec(z.slice(f.index, f.ende)); if (!m) continue;
    const einzel = f.cent % 100_000; if (einzel && aus.some((x) => x !== f && (x.cent === einzel || x.cent === einzel * Number(m[1])))) { f.cent = einzel; f.index += m[1].length + 1; f.text = ganzText(einzel); f.sicher = true; delete f.grund; delete f.vielleicht; }
  }
  return aus;
}
export type TextFund = BetragFund & { zeile: number };
let letzte: { text: string; funde: TextFund[] } | null = null;
/** Alle Beträge des Textes mit Zeilennummer. Ein unsicherer Betrag wird sicher, wenn der Rest des Briefs ihn klärt (steht noch einmal klar da oder geht rechnerisch auf). */
export function textFunde(text: string): TextFund[] {
  const t = (text || "").replace(/\r/g, ""); if (letzte?.text === t) return letzte.funde;
  const zeilen = t.split("\n"), tab = strichTabelle(zeilen), funde = zeilen.flatMap((z, zeile) => betragFunde(z, tab).map((f) => ({ ...f, zeile })));
  const sichere = funde.filter((f) => f.sicher && f.cent > 0), klar = new Set(sichere.map((f) => f.cent));
  // Gegenprobe an den klaren Beträgen ringsum: Summe oder Unterschied zweier Beträge, Summe der Positionen davor, Steuer 19/7 %
  const belegt = (c: number, f: TextFund): string => {
    if (klar.has(c)) return "steht noch einmal klar im Text"; if (c < 1000) return "";
    const mitte = sichere.findIndex((x) => x.zeile > f.zeile || x.zeile === f.zeile && x.index > f.index), bis = mitte < 0 ? sichere.length : mitte, um = sichere.slice(Math.max(0, bis - 8), bis + 8).map((x) => x.cent);
    if (um.some((a, i) => um.some((b, j) => j > i && (a + b === c || Math.abs(a - b) === c)))) return "geht mit den Beträgen daneben auf";
    if (um.some((a) => [0.19, 0.07].some((q) => Math.abs(a - c * q) <= 1 || Math.abs(a - c * q / (1 + q)) <= 1))) return "passt zur Steuer";
    let s = 0; for (let i = bis - 1, n = 1; i >= Math.max(0, bis - 20); i--, n++) if ((s += sichere[i].cent) === c && n > 2) return "ist die Summe der Positionen davor";
    return "";
  };
  for (const f of funde.filter((x) => !x.sicher && x.vielleicht !== undefined)) {
    const anders = belegt(f.vielleicht!, f), so = f.ohneCent ? "" : belegt(f.cent, f); if (!anders === !so) continue; // beides oder nichts belegt: bleibt offen
    if (anders) { f.cent = f.vielleicht!; f.text = ganzText(f.cent); delete f.ohneCent; }
    f.sicher = true; f.grund = `${ganzText(f.cent)} ${anders || so}`; delete f.vielleicht;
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
// ---------- Zweite Meinung (0.4.65) ----------
// Der Leser von BookLedgerPro (lib/blp-betrag.ts, byte-gleich) liest denselben Text unabhängig davon. Sind sich beide einig, ist der Betrag sicher; sonst
// „zwei Lesarten: a oder b“ und nicht sicher, nie still. Er kennt weder „noch zu zahlen“ noch Netto: er nimmt den größten Betrag der Summenzeilen. Erklärt der
// Brief den Unterschied selbst (Abschlag abgezogen, Nachlass, Steuer), ist das keine zweite Lesart (gemessen an 760 Belegen: sonst verlören 40 von 668 richtigen ihr „sicher“, so sind es 3).
type ZweitFund = { cent: number | null; andere?: number; moeglich?: number; kurz?: boolean; schwach?: boolean; sicher: boolean; grund: string; start: number; ende: number; zeile: number; zeilentext: string };
let zweitText: string | null = null, zweitFunde: ZweitFund[] = [];
const zweiter = (t: string): ZweitFund[] => { if (zweitText !== t) { zweitFunde = betraegeImText(t) as ZweitFund[]; zweitText = t; } return zweitFunde; };
export const ZWEI_LESARTEN = "zwei Lesarten:";
const lesarten = (a: number, b: number) => `${ZWEI_LESARTEN} ${ganzText(a)} oder ${ganzText(b)}`;
/** Liest der zweite Leser an DIESER Stelle eine andere Zahl? („Gesamt 1 1.853,65“ → 1.853,65 oder 11.853,65). "" = nein. */
export function zweiteLesart(text: string, f: TextFund): string {
  if (!f.sicher || f.grund) return ""; // schon unsicher, oder mit einer Gegenprobe belegt
  const x = zweiter(text).find((y) => y.zeile === f.zeile && y.start < f.ende && y.ende > f.index); if (!x || x.sicher) return "";
  const anders = [x.cent, x.andere, x.moeglich].find((c): c is number => typeof c === "number" && c !== f.cent);
  return x.kurz && x.andere === undefined || anders === undefined ? "" : x.kurz || x.cent === null || x.cent !== f.cent ? lesarten(f.cent, anders) : "";
}
const ABGEZOGEN = /abz(?:ü|ue)gl|abzgl|minus|abschl(?:a|ä)g|(?:an|voraus|teil)-?zahlung|(?:be|ge)zahlt|geleistet|erhalten|nachlass|rabatt|skonto|gutschrift|eigenanteil|selbst(?:behalt|beteiligung)/i, REST = /noch|rest|verbleib/i;
/** Wählt der zweite Leser für den ganzen Text eine ANDERE Endsumme? `wort` = Beschriftung des gewählten Betrags. "" = einig, keine Meinung oder vom Brief erklärt. */
export function zweiteEndsumme(text: string, cent: number, wort = ""): string {
  const t = (text || "").replace(/\r/g, ""), b = findeBrutto(t) as { cents: number | null; viaKeyword: boolean; hinweis: string | null };
  let c = b.cents;
  if (c === null) { const x = b.hinweis ? zweiter(t).find((y) => y.grund === b.hinweis && !y.schwach) : undefined; if (!x || x.cent === cent || x.andere === cent || textFunde(t).some((f) => f.cent === cent && !!f.grund && f.sicher && f.zeile === x.zeile && f.index < x.ende && f.ende > x.start)) return ""; // keine Meinung, oder dieselbe Zahl, hier mit einer Gegenprobe belegt
    c = x.moeglich ?? x.cent; }
  else if (!b.viaKeyword) return ""; // nur der größte Betrag im Text, keine Summenzeile
  if (c === cent || !c) return "";
  const zeilen = t.split("\n"), funde = textFunde(t).filter((f) => f.cent > 0), je = (f: TextFund) => beschriftung(zeilen, funde.filter((x) => x.zeile === f.zeile), f, f.zeile).text;
  // Netto oder Zwischensumme ist keine Endsumme; Netto + Steuer = gewählter Betrag
  const dort = funde.filter((f) => f.cent === c); if (dort.length && dort.every((f) => /(?<!\p{L})netto|zwischen-?summe/iu.test(je(f)) && !/brutto/i.test(je(f)))) return "";
  const bei = zweiter(t).filter((y) => y.cent === c); if (bei.length && bei.every((y) => menge(y.zeilentext.slice(0, y.start), y.zeilentext.slice(y.ende)) === "")) return ""; // ein Zählerstand („Zählerstand gesamt 48.025,88“)
  if ([0.19, 0.07].some((q) => Math.abs(c! * (1 + q) - cent) <= 2)) return "";
  // „Gesamt 8.942,85 − Abschlag 3.000,00 = noch zu zahlen 5.942,85“
  if (c > cent) { const rest = c - cent, ab = funde.filter((f) => f.cent !== c && f.cent !== cent && (ABGEZOGEN.test(je(f)) || REST.test(wort))).map((f) => f.cent), eins = [...new Set(ab)]; if (eins.includes(rest) || ab.length > 1 && [ab, eins].some((l) => l.reduce((x, y) => x + y, 0) === rest)) return ""; }
  // der gewählte Betrag steht unter der Summe, und die Beträge dazwischen sind genau der Unterschied („Rente 1.465,47 − 119,40 − 52,75 = Zahlbetrag 1.293,32“)
  const unten = funde.map((f) => f.cent).lastIndexOf(cent); let oben = unten; while (oben >= 0 && funde[oben].cent !== c) oben--;
  if (oben >= 0) { let s = 0; for (let i = unten - 1; i > oben; i--) if ((s += funde[i].cent) === Math.abs(c - cent)) return ""; }
  return lesarten(cent, c);
}
const WORT = /\p{L}{2,}/u, ohneWaehrung = (t: string) => t.replace(/(?<!\p{L})(?:eur(?:o)?|dm|chf)(?!\p{L})/giu, " ");
/** Was zu einem Betrag gehört: der Text zwischen dem vorigen Betrag der Zeile und diesem (lange Lücken und Führungspunkte zählen als ein Abstand) – oder,
 *  wenn die Zeile nur aus Zahlen besteht, die Beschriftung in der Zeile darüber (gleiche Spalte). */
export function beschriftung(zeilen: readonly string[], inZeile: readonly BetragFund[], f: BetragFund, zeile: number): { text: string; darueber: boolean } {
  const z = zeilen[zeile], vorher = inZeile[inZeile.indexOf(f as TextFund) - 1], knapp = (t: string) => t.replace(/(?:[.·_…]\s?){3,}|\s{3,}/g, "  ");
  const eigen = knapp(z.slice(vorher ? vorher.ende : 0, f.index)); if (WORT.test(ohneWaehrung(eigen))) return { text: eigen, darueber: false };
  const rest = inZeile.reduceRight((t, x) => t.slice(0, x.index) + " " + t.slice(x.ende), z); if (WORT.test(ohneWaehrung(rest))) return { text: eigen, darueber: false };
  let i = zeile - 1; while (i >= 0 && zeile - i <= 2 && !zeilen[i].trim()) i--;
  const kopf = i >= 0 ? zeilen[i] : ""; if (zeile - i > 2 || !WORT.test(kopf) || /\d,\d{2}/.test(kopf) || kopf.trim().length > 120) return { text: eigen, darueber: false };
  const spalten = [...kopf.matchAll(/[^\s|](?:[^|\s]|\s(?!\s|\|))*/g)].map((m) => ({ t: m[0].trim(), a: m.index || 0, e: (m.index || 0) + m[0].length }));
  if (spalten.length === inZeile.length) return { text: spalten[inZeile.indexOf(f as TextFund)].t, darueber: true };
  if (inZeile.length === 1 && spalten.length === 1) return { text: spalten[0].t.slice(-60), darueber: true };
  const abstand = (s: { a: number; e: number }) => Math.max(0, s.a - f.ende, f.index - s.e), nah = spalten.reduce((x, y) => (abstand(y) < abstand(x) ? y : x));
  return abstand(nah) <= 2 ? { text: nah.t, darueber: true } : { text: eigen, darueber: false };
}
export const centText = (c: number) => `${(c / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
/** Ein Feld oder eine Eingabe → Cent: „1.799,85 €“, „1318,75“, „1 318,75“, „1318.75“, „1.318,-“, „1318“, „EUR 12,5“, „-12,50 €“ → -1250.
 *  Zwei verschiedene Beträge, ein unsicherer oder gar keiner → null, nie ein Teil der Zahl. */
export const centAus = (wert: string | undefined | null): number | null => {
  const t = (wert || "").replace(/€|(?<!\p{L})eur(?:o)?(?!\p{L})/giu, " ").replace(/^\s*([−–-])\s+/, "$1").trim();
  // das ganze Feld ist eine Zahl – hier gibt es keine Menge davor, und Leerzeichen am Trennzeichen („1. 318,75“) gehören dazu
  const m = new RegExp(`^([−–+-])?(${GRUPPEN}|\\d{1,3}(?:,\\d{3})+(?=,\\d{2}$)|\\d+)(?:[.,](\\d{1,2}))?$`).exec(t.replace(/(\d)\s*([.,])\s*(?=\d)/g, "$1$2"));
  if (m) { if (!m[4] && /^\d{5,}$/.test(m[2])) return null; // „131875“: das Komma fehlt, nicht raten
    const z = nurZiffern(m[2]); return z.length > 9 ? null : (/[−–-]/.test(m[1] || "") ? -1 : 1) * (Number(z) * 100 + Number((m[4] || "0").padEnd(2, "0"))); }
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
  if (/rechnung|beleg|quittung|kassenbon/.test(a) && !/abrechnung/.test(a)) return hat("zu-zahlen") ? "zu-zahlen" : /rechnung/.test(a) && hat("beitrag") ? "beitrag" : undefined;
  if (/kontoauszug/.test(a) && !(globalThis as { __kontoauszugAlt?: boolean }).__kontoauszugAlt) return hat("saldo-neu") ? "saldo-neu" : undefined; // 2.28.131: neuer Saldo
  // 0.4.64: Vertrag und Versicherung = der Beitrag; sonst, was zu zahlen ist oder ausgezahlt wird
  if (/vertrag|versicherung|police/.test(a)) return hat("beitrag") ? "beitrag" : hat("zu-zahlen") ? "zu-zahlen" : undefined;
  const reihe = /brief/.test(a) ? ["zu-zahlen", "erstattung", "nachzahlung", "beitrag"] : /abrechnung/.test(a) ? ["nachzahlung", "erstattung", "zu-zahlen"] : /aufforderung/.test(a) ? ["zu-zahlen", "nachzahlung"] : [];
  if (reihe.length) return reihe.find(hat);
  return undefined; // Termin, Werbung, Befund … haben keinen Hauptbetrag
}

/** Alle Beträge mit Rolle aus dem Text. Jahreswerte („Auszahlung ** …“) und DM-Beträge zählen nicht; ohne Rollenwort kein Eintrag.
 *  Vorzeichen (2.28.131): vor- oder nachgestelltes Minus, „S/H“, „Soll/Haben“, „DR/CR“ am Betrag oder die Spalte unter „Soll | Haben“.
 *  `art` = Feld `schriftstueck`: beim Kontoauszug nur die Kopf- und Summenzahlen (KONTO_ROLLEN), sonst die Rollen des Briefs. */
export function betraegeLesen(text: string, art?: string): Betrag[] {
  const funde = new Map<BetragRolle, { cent: number; zeile: string; idx: number; sicher: boolean; nah?: boolean; grund?: string; fund?: TextFund }>(), jeZeile = new Map<number, TextFund[]>();
  for (const f of textFunde(text)) jeZeile.set(f.zeile, [...(jeZeile.get(f.zeile) || []), f]);
  const konto = /kontoauszug/i.test(art || "") && !(globalThis as { __kontoauszugAlt?: boolean }).__kontoauszugAlt;
  const rollen = konto ? KONTO_ROLLEN : ROLLEN, zeichen = !(globalThis as { __vorzeichenAlt?: boolean }).__vorzeichenAlt;
  let sp: { soll: number; haben: number } | null = null; const beitraege: number[] = []; let wechsel = false;
  const zeilen = (text || "").replace(/\r/g, "").split("\n");
  zeilen.forEach((z, idx) => {
    if (zeichen) { const k = sollHabenSpalten(z); if (k && !/\d,\d{2}/.test(z)) { sp = k; return; } }
    // Buchungszeilen eines Kontoauszugs („12.03. 12.03. Auszahlung Geldautomat 200,00“) tragen keine Rolle des Briefs
    if (/^\s*[|\s]*\d{1,2}\.\d{1,2}\.(?:\d{2,4})?\s/.test(z)) return;
    for (const m of jeZeile.get(idx) || []) {
      const schild = beschriftung(zeilen, jeZeile.get(idx) || [], m, idx), vor = schild.text.slice(-60), nach = z.slice(m.ende, m.ende + 6);
      if (/\*\*/.test(vor.slice(-14)) || /^\s*DM\b/i.test(nach)) continue;
      // das Rollenwort, das am nächsten vor dem Betrag steht (mehrspaltige Zeilen: „Auszahlung ** 5.703,73   Mehraufwendung für Verpflegung 107,31“)
      let best: { r: typeof ROLLEN[number]; pos: number } | null = null, ende = -1;
      for (const r of rollen) { const l = [...vor.matchAll(new RegExp(r.muster.source, r.muster.flags.includes("u") ? "giu" : "gi"))].pop(); if (l && (!best || (l.index || 0) + l[0].length > ende)) { best = { r, pos: l.index || 0 }; ende = (l.index || 0) + l[0].length; } }
      if (!konto && best?.r.rolle !== null && ZAHLEN_DANACH.test(z.slice(m.ende))) best = { r: ROLLEN.find((x) => x.rolle === "zu-zahlen")!, pos: 0 };
      if (schild.darueber && best && (best.r.rolle === "brutto" || best.r.rolle === "netto" || best.r.rolle === "mwst")) continue; // Steuertabelle je Satz
      if (/verf(?:ü|ue)gbar/i.test(vor)) continue; // „noch verfügbar nach dieser Erstattung 1.787,00“
      if (!best || !best.r.rolle || m.ohneCent && !GANZE_EURO.has(best.r.rolle)) continue;
      if (best.r.rolle === "beitrag") { // „steigt von 312,00 auf 334,80“, „bisher …“, „um 31,90“: nur der neue Beitrag zählt
        if (/(?<!\p{L})(?:bisher\p{L}*|alte[rn]?|vorjahr\p{L}*|statt|um)(?!\p{L})[^\p{L}]*$/iu.test(vor)) continue;
        const neu = /^\s*(?:€|eur(?:o)?)?\s*(?:\([^)]*\)\s*)?(?:(?:pro|im|je) \p{L}+\s+)?auf\s+(?:jetzt |nun |künftig )?(?:€|eur)?\s*$/iu, n = (jeZeile.get(idx) || []).find((x) => x.index >= m.ende); if (n && neu.test(z.slice(m.ende, n.index))) { beitraege.push(n.cent); funde.set("beitrag", { cent: n.cent, zeile: z.trim().slice(0, 80), idx, sicher: n.sicher, grund: n.grund }); continue; }
        if (/(?<!\p{L})von\s*(?:€|eur)?\s*$/iu.test(vor) && /erh(?:ö|oe)h|steig|(?:ä|ae)nder|sink|senk|anpass/i.test(`${zeilen[idx - 1] || ""} ${z}`)) wechsel = true; // „steigt von 74,20“, der neue steht erst in der nächsten Zeile
        if ((jeZeile.get(idx) || []).some((x) => x !== m && x.index > m.index && !WORT.test(ohneWaehrung(z.slice(m.ende, x.index))))) wechsel = true; // zwei Spalten: bisher | neu
        beitraege.push(m.cent);
      } else if (!konto && /^\s*(?:€|eur(?:o)?)?\s*(?:je|pro)(?!\p{L})/iu.test(`${z.slice(m.ende)} ${zeilen[idx + 1] || ""}`) && GANZE_EURO.has(best.r.rolle)) continue; // „13,00 EUR je Kalendertag“ ist keine Summe
      const betragC = m.cent; if (!betragC) continue;
      const s = zeichen ? (m.vz || (sp ? spalte(sp, m.index, m.ende) : 0)) : 0;
      const c = s < 0 ? -betragC : betragC;
      const alt = funde.get(best.r.rolle);
      // ein sicher gelesener Betrag geht vor einem unsicheren, dann der direkt hinter dem Wort, sonst gilt die erste bzw. letzte Fundstelle
      // „Nachzahlung   212,48“ geht vor „Wenn eine Nachzahlung entsteht: ab August monatlich 195,00“
      const rest = vor.slice(best.pos).replace(new RegExp(best.r.muster.source, best.r.muster.flags), "").replace(/(?<!\p{L})(?:von|in h(?:ö|oe)he|inkl|einschl\p{L}*|mwst|ust|brutto|betrag|insgesamt|zu (?:ihren|meinen) gunsten)(?!\p{L})/giu, " "), nah = NAH_VOR.has(best.r.rolle) && !WORT.test(ohneWaehrung(rest));
      if (!alt || (alt.sicher !== m.sicher ? m.sicher : alt.nah !== nah ? nah : !best.r.erste)) funde.set(best.r.rolle, { cent: c, zeile: z.trim().slice(0, 80), idx, sicher: m.sicher, grund: m.grund, nah, fund: m });
    }
  });
  // mehrere verschiedene Beiträge (je Monat, je Person, alt und neu): keiner ist sicher der Betrag, außer er steht als Summe da
  const bei = funde.get("beitrag"), ganz = /gesamt|inkl|einschl|zu zahl/i;
  if (bei && /rechnung/i.test(art || "") && !ganz.test(bei.zeile) && !/(?:jahres|versicherungs)-?(?:beitrag|pr(?:ä|ae)mie)/i.test(bei.zeile)) { bei.sicher = false; bei.grund ||= "einzelner Beitrag in einer Rechnung"; }
  if (bei && (wechsel || new Set(beitraege).size > 1 && !ganz.test(bei.zeile))) { bei.sicher = false; bei.grund ||= "mehrere Beiträge im Text"; }
  const probe = konto ? new Map<number, string>() : rechenprobe(text, art);
  const t = (text || "").replace(/\r/g, ""), zweit = (rolle: string, f: { cent: number; zeile: string; fund?: TextFund }) => konto ? "" : f.fund && zweiteLesart(t, f.fund) || (rolle === "zu-zahlen" ? zweiteEndsumme(t, Math.abs(f.cent), f.zeile) : "");
  return [...funde.entries()].map(([rolle, f]) => { const zweifel = (f.sicher ? "" : f.grund) || probe.get(Math.abs(f.cent)) || zweit(rolle, f) || "";
    return { rolle, cent: f.cent, quelle: "regel" as const, sicher: f.sicher && !zweifel, grund: `„${f.zeile}“${zweifel ? ` – ${zweifel}, bitte prüfen` : ""}` }; });
}

// ---------- Vorhandene Unterlagen nachrechnen, ohne KI und ohne Netz (0.4.64, für die Akten-Apps) ----------
/** Steht dieser Betrag so im Text? `null` = der Text hat gar keine Beträge (dann lässt sich nichts sagen). */
export function betragImText(text: string, cent: number): boolean | null {
  const f = textFunde(text); return f.length ? f.some((x) => x.sicher && x.cent === Math.abs(cent)) : null;
}
/** Beträge aus dem Plan der KI mit den gelesenen zusammenführen (0.4.64). Von dir Gesetztes bleibt. Einen Betrag, der im Text nicht vorkommt, übernimmt
 *  niemand still: steht im Text an dieser Stelle ein anderer, bleibt der aus dem Text, sonst kommt der der KI – beides „nicht sicher“ mit Grund. */
export function betraegeMitKi(text: string, vorhanden: readonly Betrag[] | undefined, ki: ReadonlyArray<{ rolle: string; betrag: string }>): Betrag[] {
  const alt = vorhanden || [], du = alt.filter((b) => b.quelle === "du"), neu: Betrag[] = [];
  for (const x of ki) {
    const cent = centAus(x.betrag), rolle = rolleAus(x.rolle); if (!cent || !rolle || du.some((b) => b.rolle === rolle) || neu.some((b) => b.rolle === rolle)) continue;
    if (betragImText(text, cent)) { neu.push({ rolle, cent, quelle: "ki", sicher: true, grund: "aus dem Plan der KI, steht so im Text" }); continue; }
    const undeutlich = textFunde(text).find((f) => !f.sicher && (f.cent === Math.abs(cent) || f.vielleicht === Math.abs(cent)));
    if (undeutlich) { neu.push({ rolle, cent, quelle: "ki", sicher: false, grund: `im Text undeutlich: ${undeutlich.grund}, bitte prüfen` }); continue; }
    const g = alt.find((b) => b.rolle === rolle && b.quelle === "regel" && b.sicher), satz = `die KI nennt ${centText(cent)}, das steht nicht im Text`;
    neu.push(g && Math.abs(g.cent) !== Math.abs(cent) ? { ...g, sicher: false, grund: `${satz} – dort steht ${g.grund || centText(g.cent)}, bitte prüfen` } : { rolle, cent, quelle: "ki", sicher: false, grund: `${satz} – bitte prüfen` });
  }
  return [...du, ...neu, ...alt.filter((b) => b.quelle !== "du" && b.quelle !== "ki" && !neu.some((k) => k.rolle === b.rolle))];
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
      if (funde.some((f) => !f.sicher && (f.cent === a || f.vielleicht === a))) return null; // steht da, nur undeutlich
      if (g && Math.abs(g.cent) !== a) return fertig(Math.abs(g.cent), `${T(a)} steht nicht im Text – dort steht ${g.grund}`, g.sicher && quelle === "regel");
      return { rolle, alt, neu: null, grund: `${T(a)} steht nicht im Text – bitte prüfen`, sicher: false };
    }
    // 2. der Betrag steht im Text, aber an der Stelle dieser Rolle steht ein anderer: nur bei selbst gelesenen Beträgen, die KI kennt den Zusammenhang
    if (g && g.sicher && quelle === "regel" && Math.abs(g.cent) !== a) return fertig(Math.abs(g.cent), `gelesen: ${g.grund}`, false);
    // auch dann, wenn das Ende der Zahl zufällig noch einmal für etwas anderes dasteht („MwSt 380,00“ und „Endsumme 2.380,00“)
    if (g && Math.abs(g.cent) >= 100_000 && Math.abs(g.cent) > a && Math.abs(g.cent) % 100_000 === a) return fertig(Math.abs(g.cent), `im Text steht ${g.grund}, gespeichert war nur das Ende der Zahl`, g.sicher && gelesen.some((b) => b.rolle !== rolle && Math.abs(b.cent) === a));
    // Endsumme ist Endsumme: nennt die KI einen anderen Betrag des Briefs, wird gefragt (nie vorab angehakt)
    if (g && g.sicher && rolle === "zu-zahlen" && Math.abs(g.cent) !== a) return fertig(Math.abs(g.cent), `gelesen: ${g.grund}`, false);
    // 0.4.65: die beiden Leser sind sich nicht einig – nie still, aber auch nie vorab angehakt (was die KI genauso las, bleibt)
    if (g && !g.sicher && g.grund?.includes(ZWEI_LESARTEN) && quelle !== "ki" && (Math.abs(g.cent) === a || quelle === "regel")) return Math.abs(g.cent) === a ? { rolle, alt, neu: null, grund: g.grund, sicher: false } : fertig(Math.abs(g.cent), g.grund, false);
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
