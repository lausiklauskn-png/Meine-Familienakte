/**
 * Zweite, unabhängige Lesung der Fristen in einer Unterlage (Klaus 07.12.2026, Bausitzung S4: „darf kein Fehler passieren …
 * lieber mehr Zeit und Geld als Fehlerquote“). Eigene Datums- und Fristregeln, ohne Importe – bewusst NICHT aus dem Sortier-Kern
 * (lib/sortierkern/, byte-gleich, nie ändern). Der Abgleich mit dem Kern, der großen KI oder dem Datei-Organizer steht in
 * lib/fristen-sicher.ts. Rein, ohne Browser; nichts verlässt das Gerät.
 *
 * Grundsätze: lieber eine Frist zu viel zeigen (rot „bitte gegenlesen“) als eine übersehen; ein gerechnetes Datum nie später als
 * der Text hergibt (Postweg und Zugang werden NICHT dazugerechnet – die echte Frist ist eher später); ein Datum ohne Jahr bekommt
 * das Jahr des Briefs (liegt es davor, das folgende).
 */

export type FristArt = "zahlung" | "kuendigung" | "widerspruch" | "hu" | "termin" | "allgemein";

export type GegenFrist = {
  /** Tag der Frist (JJJJ-MM-TT), wie im Text steht oder gerechnet. */
  datum: string;
  art: FristArt;
  /** Textstelle (höchstens 160 Zeichen), aus der die Frist stammt. */
  zitat: string;
  /** Seite, nur wenn der Text Seitenwechsel (\f) trägt; sonst null – nichts wird geraten. */
  seite: number | null;
  /** Welche Regel griff (für die Anzeige und die Probe). */
  regel: string;
  /** Hinweis, z. B. „fällt auf einen Sonntag“, „ab Briefdatum gerechnet“. */
  hinweis: string;
  pos: number;
};

export type GegenLesung = { briefdatum: string | null; fristen: GegenFrist[] };

const MONATE: Record<string, number> = {
  januar: 1, jan: 1, jänner: 1, februar: 2, feb: 2, märz: 3, maerz: 3, mär: 3, mrz: 3, april: 4, apr: 4, mai: 5, juni: 6, jun: 6,
  juli: 7, jul: 7, august: 8, aug: 8, september: 9, sept: 9, sep: 9, oktober: 10, okt: 10, november: 11, nov: 11, dezember: 12, dez: 12,
};
const MONAT_RE = "(januar|jänner|jan\\.?|februar|feb\\.?|märz|maerz|mär\\.?|mrz\\.?|april|apr\\.?|mai|juni|jun\\.?|juli|jul\\.?|august|aug\\.?|september|sept?\\.?|oktober|okt\\.?|november|nov\\.?|dezember|dez\\.?)";
const WOCHENTAG_RE = "(?:(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonnabend|sonntag|mo|di|mi|do|fr|sa|so)\\.?,?\\s+(?:den\\s+)?)?";

const ZAHLWORT: Record<string, number> = {
  ein: 1, eine: 1, einem: 1, einer: 1, eines: 1, einen: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, fuenf: 5, sechs: 6, sieben: 7, acht: 8,
  neun: 9, zehn: 10, elf: 11, zwölf: 12, zwoelf: 12, vierzehn: 14, einundzwanzig: 21, dreißig: 30, dreissig: 30,
};

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (j: number, m: number, t: number) => `${j}-${pad(m)}-${pad(t)}`;
function gueltig(j: number, m: number, t: number) {
  if (m < 1 || m > 12 || t < 1 || j < 1990 || j > 2100) return false;
  return t <= tageImMonat(j, m);
}
export function tageImMonat(j: number, m: number) { return new Date(Date.UTC(j, m, 0)).getUTCDate(); }
const teile = (d: string) => d.split("-").map(Number) as [number, number, number];
const utc = (d: string) => Date.parse(`${d}T12:00:00Z`);
const ausUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const plusTage = (d: string, n: number) => ausUtc(utc(d) + n * 864e5);
/** § 188 Abs. 2/3 BGB: gleicher Tag im Zielmonat, sonst dessen letzter Tag. Negativ = rückwärts. */
export function plusMonate(d: string, n: number) {
  const [j, m, t] = teile(d);
  const ziel = (j * 12 + (m - 1)) + n, zj = Math.floor(ziel / 12), zm = ziel % 12 + 1;
  // Monatsende bleibt Monatsende (Vertrag „zum 31.12.“ minus drei Monate = 30.09.)
  const ende = t === tageImMonat(j, m);
  return iso(zj, zm, ende ? tageImMonat(zj, zm) : Math.min(t, tageImMonat(zj, zm)));
}

// ---------- Feiertage (bundeseinheitlich; Landesfeiertage nicht – Grenze) ----------
function ostersonntag(j: number) {
  const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(j, monat, tag);
}
const feiertagCache = new Map<number, Map<string, string>>();
export function feiertage(j: number): Map<string, string> {
  const da = feiertagCache.get(j); if (da) return da;
  const o = ostersonntag(j);
  const f = new Map<string, string>([
    [iso(j, 1, 1), "Neujahr"], [plusTage(o, -2), "Karfreitag"], [plusTage(o, 1), "Ostermontag"], [iso(j, 5, 1), "Tag der Arbeit"],
    [plusTage(o, 39), "Christi Himmelfahrt"], [plusTage(o, 50), "Pfingstmontag"], [iso(j, 10, 3), "Tag der Deutschen Einheit"],
    [iso(j, 12, 25), "1. Weihnachtstag"], [iso(j, 12, 26), "2. Weihnachtstag"],
  ]);
  feiertagCache.set(j, f); return f;
}
/** Kein Werktag: Samstag, Sonntag oder bundesweiter Feiertag. Der Name steht im Hinweis. */
export function keinWerktag(d: string): string | null {
  const wt = new Date(utc(d)).getUTCDay();
  if (wt === 0) return "Sonntag"; if (wt === 6) return "Samstag";
  return feiertage(teile(d)[0]).get(d) || null;
}
/** Letzter Werktag am oder vor d. */
export function werktagDavor(d: string) { let x = d; for (let i = 0; i < 10 && keinWerktag(x); i++) x = plusTage(x, -1); return x; }
/** n Werktage vor d (d selbst zählt nicht). */
export function werktageZurueck(d: string, n: number) { let x = d; for (let k = 0; k < n; k++) { x = plusTage(x, -1); while (keinWerktag(x)) x = plusTage(x, -1); } return x; }

// ---------- Daten im Text ----------
type Stelle = { datum: string; pos: number; ende: number; ohneJahr: boolean; roh: string };

function jahrVoll(s: string | undefined, bezug: string | null, m: number, t: number): { j: number; ohneJahr: boolean } | null {
  if (s) { const n = Number(s); return { j: s.length === 2 ? (n >= 70 ? 1900 : 2000) + n : n, ohneJahr: false }; }
  if (!bezug) return null;
  const [bj] = teile(bezug);
  const kandidat = iso(bj, m, t);
  return { j: kandidat < bezug ? bj + 1 : bj, ohneJahr: true };
}

/** Alle Kalendertage im Text (TT.MM.JJJJ, TT.MM.JJ, TT.MM., „12. März 2027“, JJJJ-MM-TT). */
export function datenImText(t: string, bezug: string | null): Stelle[] {
  const aus: Stelle[] = [];
  const re = new RegExp(String.raw`(?<![\d.,/])(\d{1,2})\.\s?(\d{1,2})\.(?:\s?(\d{4}|\d{2})(?!\d))?(?!\d)|(?<![\d.])(\d{1,2})\.?\s+` + MONAT_RE + String.raw`(?:\s+(\d{4}))?(?![a-zäöü])|(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)`, "gi");
  for (const m of t.matchAll(re)) {
    let j: number, mo: number, ta: number, ohneJahr = false;
    if (m[1]) {
      ta = Number(m[1]); mo = Number(m[2]);
      // „1.5.“ in „Absatz 1.5.“ oder Gliederungen: ohne Jahr nur, wenn ein Wort wie „bis“, „am“, „zum“ oder ein Wochentag davor steht
      if (!m[3] && !/(?:bis|am|zum|vom|ab|den|dem|spätestens|einschließlich|frist|fällig|termin|datum|stichtag|zahlungsziel|\b(?:mo|di|mi|do|fr|sa|so)\.?,?)\s*$/i.test(t.slice(Math.max(0, m.index! - 30), m.index))) continue;
      const jv = jahrVoll(m[3], bezug, mo, ta); if (!jv) continue; j = jv.j; ohneJahr = jv.ohneJahr;
    } else if (m[4]) {
      ta = Number(m[4]); mo = MONATE[m[5].toLowerCase().replace(".", "")] || 0;
      const jv = jahrVoll(m[6], bezug, mo, ta); if (!jv) continue; j = jv.j; ohneJahr = jv.ohneJahr;
    } else { j = Number(m[7]); mo = Number(m[8]); ta = Number(m[9]); }
    if (!gueltig(j, mo, ta)) continue;
    aus.push({ datum: iso(j, mo, ta), pos: m.index!, ende: m.index! + m[0].length, ohneJahr, roh: m[0] });
  }
  return aus;
}

const BRIEFDATUM_ETIKETT = /(?:^|[\s(])(?:datum|briefdatum|ausstellungsdatum|rechnungsdatum|bescheiddatum|erstellt am|druckdatum)\s*:?\s*$/i;
/** Datum des Schreibens (unabhängig vom Kern gelesen): Etikett „Datum:“, „Ort, (den) TT.MM.JJJJ“ oder eine Zeile nur mit Datum. */
export function briefdatumLesen(text: string): string | null {
  const kopf = text.slice(0, 2500);
  const alle = datenImText(kopf, null).filter((s) => !s.ohneJahr);
  for (const s of alle) if (BRIEFDATUM_ETIKETT.test(kopf.slice(Math.max(0, s.pos - 30), s.pos))) return s.datum;
  for (const s of alle) {
    const vor = kopf.slice(Math.max(0, s.pos - 50), s.pos);
    if (/(?:^|\n)[^\n]{0,40}?[A-ZÄÖÜ][a-zäöüß-]+(?:\s(?:am|an der|i\.|\/)\s?[A-Za-zäöüß. -]+)?,\s*(?:den\s+)?$/.test(vor) && !/(?:vom|bis|am|zum|frist|termin)\s*$/i.test(vor)) return s.datum;
  }
  for (const s of alle) {
    const zeileVor = kopf.slice(0, s.pos).split("\n").pop() || "", zeileNach = kopf.slice(s.ende).split("\n")[0] || "";
    if (!zeileVor.trim() && !zeileNach.trim()) return s.datum;
  }
  return null;
}

/** 2.28.143: steht dieser Tag im Text nur ohne Jahr („bis 15.03.“)? Dann ist das Jahr ergänzt. Kommt er gar nicht vor (gerechnete Frist), gilt er nicht als ergänzt. */
export function jahrErgaenzt(roh: string, datum: string): boolean {
  const gleich = datenImText(String(roh || "").normalize("NFC").replace(/[ \t\r]+/g, " "), datum).filter((s) => s.datum.slice(5) === datum.slice(5));
  return gleich.length > 0 && !gleich.some((s) => !s.ohneJahr && s.datum === datum);
}

/** 2.28.143: allgemeine Klausel („kündbar zum 31.03. eines Jahres“, „jeweils zum 30.06.“) – sagt, wann etwas grundsätzlich geht, ist aber keine Frist für diesen Brief. */
const KLAUSEL_NACH = /^[^.\n]{0,30}?\b(?:eines|jedes|jeden|des\s+jeweiligen|eines\s+jeden)\s+(?:kalender|versicherungs|vertrags|geschäfts|folge)?(?:jahr(?:es|e)?|monats?|quartals?)\b/i, KLAUSEL_VOR = /\b(?:jeweils|jährlich|alljährlich|regelmäßig|jedes\s+jahr)\s+(?:nur\s+)?(?:bis\s+)?(?:spätestens\s+)?(?:zum|am|bis|bis\s+zum|ab|vom)?\s*$/i;
const istKlausel = (t: string, s: { pos: number; ende: number; ohneJahr: boolean }) => s.ohneJahr && !(globalThis as { __fristKlauselAlt?: boolean }).__fristKlauselAlt && (KLAUSEL_NACH.test(t.slice(s.ende, s.ende + 70)) || KLAUSEL_VOR.test(t.slice(Math.max(0, s.pos - 60), s.pos)));
/** Steht dieser Tag im Text nur in allgemeinen Klauseln? (auch für die erste Lesung durch Kern, KI oder Organizer) */
export function nurKlausel(roh: string, datum: string): boolean {
  const t = String(roh || "").normalize("NFC").replace(/[ \t\r]+/g, " "), gleich = datenImText(t, datum).filter((s) => s.datum.slice(5) === datum.slice(5));
  return gleich.length > 0 && gleich.every((s) => istKlausel(t, s));
}

// ---------- Hilfen ----------
function satzUm(t: string, pos: number, ende: number) {
  const start = Math.max(0, pos - 220), vor = t.slice(start, pos);
  const schnitt = Math.max(vor.lastIndexOf(". "), vor.lastIndexOf("\n\n"), vor.lastIndexOf("! "), vor.lastIndexOf("? "));
  const rest = t.slice(ende), b = rest.search(/[.!?]\s+[A-ZÄÖÜ]|\n\n/);
  return t.slice(start + (schnitt >= 0 ? schnitt + 2 : 0), ende + (b >= 0 ? b : Math.min(rest.length, 200)));
}
function artAus(satz: string): FristArt {
  const s = satz.toLowerCase();
  if (/widerspruch|einspruch|klage\b|rechtsbehelf|beschwerde|anfecht/.test(s)) return "widerspruch";
  if (/kündig|kuendig|vertragsende|verlänger/.test(s)) return "kuendigung";
  if (/hauptuntersuchung|\bhu\b|tüv|prüfplakette|abgasuntersuchung/.test(s)) return "hu";
  if (/zahl|überweis|begleich|betrag|rechnung|lastschrift|ausgleich|€|eur\b/.test(s)) return "zahlung";
  return "allgemein";
}
const kurz = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 160);
function seiteBei(roh: string, pos: number): number | null {
  if (!roh.includes("\f")) return null;
  return roh.slice(0, pos).split("\f").length;
}
function zahl(s: string): number | null {
  const x = s.toLowerCase();
  if (/^\d{1,3}$/.test(x)) return Number(x);
  return ZAHLWORT[x] ?? null;
}

// Zeitraum, Gültigkeit, Garantie, Öffnungszeit: kein „bis“, auf das man handeln muss
const KEIN_HANDELN = /(?:zeitraum|leistungszeitraum|abrechnungszeitraum|laufzeit vom|gültig|gilt|garantie|gewährleistung|geöffnet|geschlossen|urlaub|abwesend|abwesenheit|erreichbar|befristet|beschäftigt|versichert|anreise|aufenthalt|läuft|endet|laufzeit|vertragsdauer)\b[^.\n]{0,60}$/i;
const VERGANGEN_NACH = /^\s*(?:\S+\s+){0,3}(?:abgelaufen|verstrichen|überschritten)|^[^.\n]{0,25}\b(?:war|waren|wurde|gewesen)\b/i;

/**
 * Zweite Lesung: alle Handlungsfristen im Text, früheste zuerst. Ein Datum vor dem Briefdatum zählt nicht
 * (Mahnung nennt die alte Fälligkeit), ein Zeitraum „vom … bis …“ auch nicht.
 */
export function fristenGegenlesen(roh: string, optionen: { heute?: string; briefdatum?: string | null; /** 2.28.143: ohne Briefdatum kein Jahr ergänzen (Altbestand aus dem Datei-Organizer) */ jahrRaten?: boolean } = {}): GegenLesung {
  const text = String(roh || "");
  // Texterkennung: „u ̈“ / getrennte Umlaute zusammenführen; fehlende Umlaute (spatestens, fallig) fangen die Muster unten ab
  const t = text.normalize("NFC").replace(/([aouAOU])\s?\u0308/g, (_, v: string) => ({ a: "ä", o: "ö", u: "ü", A: "Ä", O: "Ö", U: "Ü" } as Record<string, string>)[v]).replace(/[ \t\r]+/g, " ");
  const briefdatum = optionen.briefdatum !== undefined ? optionen.briefdatum : briefdatumLesen(t);
  const bezug = briefdatum || (optionen.jahrRaten === false ? null : optionen.heute) || null;
  const funde: GegenFrist[] = [];
  const dazu = (f: Omit<GegenFrist, "seite" | "hinweis"> & { hinweis?: string }) => {
    if (briefdatum && f.datum < briefdatum) return;
    if (funde.some((x) => x.datum === f.datum && x.art === f.art)) return;
    const frei = keinWerktag(f.datum);
    const hinweis = [f.hinweis || "", frei ? `fällt auf ${/tag$/.test(frei) && !/^(?:Samstag|Sonntag)$/.test(frei) ? `einen Feiertag (${frei})` : `einen ${frei}`} – sicher ist der Werktag davor` : ""].filter(Boolean).join(" · ");
    // Seite: Stelle im Originaltext suchen (Leerzeichen sind zusammengefasst)
    const roh50 = f.zitat.slice(-30); const p = roh50 ? text.replace(/[ \t\r]+/g, " ").indexOf(roh50) : -1;
    funde.push({ ...f, hinweis, seite: p >= 0 ? seiteBei(text, p) : null });
  };
  const stellen = datenImText(t, bezug).filter((s) => !istKlausel(t, s));
  const zeitraumVorher = (pos: number) => /\d{1,2}\.(?:\d{1,2}\.)?(?:\d{2,4})?\s*(?:–|-|bis)\s*(?:zum\s+)?(?:[a-z]{2}\.?,?\s+)?$/i.test(t.slice(Math.max(0, pos - 30), pos));

  // 1. Ausdrückliches Datum nach „bis (spätestens) zum“, „spätestens am“, „zahlbar bis“, „fällig am“, „Frist:“, „Zahlungsziel:“ …
  const VOR = new RegExp(String.raw`(?:\bbis\s+(?:sp(?:ä|a|ae)testens\s+|einschlie(?:ß|ss)lich\s+|zum\s+|zu[mr]\s+|am\s+)*|sp(?:ä|a|ae)testens\s+(?:bis\s+)?(?:zum\s+|am\s+|den\s+)?|zahlbar\s+(?:bis\s+)?(?:zum\s+|am\s+)?|f(?:ä|a|ae)llig(?:keit)?\s*(?:am|zum|bis(?:\s+zum)?|:)\s*|(?:frist|fristende|fristablauf|zahlungsziel|zahlungsfrist|abgabefrist|einsendeschluss|abgabetermin|stichtag|letzter\s+termin|einreichungsfrist|r(?:ü|u|ue)ckmeldefrist|anmeldeschluss)\s*:?\s*(?:bis\s+)?(?:zum\s+|am\s+)?|(?:frist|zahlungsfrist)\s+(?:endet|l(?:ä|a|ae)uft)\s+(?:am|mit\s+ablauf\s+des)\s+|(?:muss|müssen)\s+(?:\S+\s+){0,4}(?:am|zum)\s+)` + WOCHENTAG_RE + "$", "i");
  for (const s of stellen) {
    const davor = t.slice(Math.max(0, s.pos - 80), s.pos);
    const m = davor.match(VOR); if (!m) continue;
    const satz = satzUm(t, s.pos, s.ende);
    const kontext = t.slice(Math.max(0, s.pos - m[0].length - 60), s.pos - m[0].length);
    // „Schriftsatz vom 14.09. bis zum 20.10. Stellung zu nehmen“ ist kein Zeitraum: folgt eine Handlung, gilt die Frist (blinder Stapel 07.12.)
    const handlungDanach = /^[^.]{0,70}?\b(?:zu\s+(?:zahlen|überweisen|nehmen|äußern|erklären|melden|senden|übersenden)|stellung|einzureichen|nachzureichen|einzusenden|mitzuteilen|zurückzu\w+|vorzulegen|abzugeben|zu\s+begleichen)\b/i.test(t.slice(s.ende));
    if ((zeitraumVorher(s.pos) && !handlungDanach) || (/^\s*bis\b/i.test(m[0]) && KEIN_HANDELN.test(kontext))) continue;
    if (VERGANGEN_NACH.test(t.slice(s.ende, s.ende + 50))) continue;
    // „Kündigung bis zum“ = Kündigung muss eingehen; „Vertrag läuft bis zum“ steht unter 3.
    dazu({ datum: s.datum, art: artAus(satz), zitat: kurz(`${davor.slice(-60)}${s.roh}`), regel: "Datum nach Fristwort", pos: s.pos, hinweis: s.ohneJahr ? "Jahr aus dem Briefdatum ergänzt" : "" });
  }

  // 2. Gerechnet: „innerhalb (von) n Tagen/Wochen/Monaten (nach Zugang/Erhalt/Bekanntgabe/Rechnungsdatum)“, „binnen …“
  const REL = /(?:innerhalb|binnen)\s+(?:von\s+|einer\s+frist\s+von\s+)?(\d{1,3}|[a-zäöüß]+)\s+(tag|tage|tagen|woche|wochen|monat|monats|monate|monaten)\b([^.\n]{0,90})/gi;
  for (const m of t.matchAll(REL)) {
    const n = zahl(m[1]); if (!n || n > 400) continue;
    const einheit = m[2].toLowerCase();
    const satz = satzUm(t, m.index!, m.index! + m[0].length);
    // Rückgabe- und Widerrufsfristen von Käufen, Lieferzeiten und Bearbeitungszeiten sind keine Pflicht des Empfängers
    if (/rückgabe|umtausch|lieferung|liefer\w*zeit|bearbeit|wir\s+(?:werden|melden|erhalten|zahlen|überweisen|erstatten)|erstatt|gutschrift|widerrufsrecht|widerrufsbelehrung/i.test(satz)) continue;
    const ab = briefdatum || null; if (!ab) continue;
    const datum = /tag/.test(einheit) ? plusTage(ab, n) : /woche/.test(einheit) ? plusTage(ab, n * 7) : plusMonate(ab, n);
    const nachWas = (m[3].match(/nach\s+(?:dem\s+|der\s+)?(zugang|erhalt|bekanntgabe|zustellung|eingang|rechnungsdatum|rechnungsstellung|datum|ausstellung)\w*/i) || [])[1] || "";
    const zugang = /zugang|erhalt|bekanntgabe|zustellung|eingang/i.test(nachWas);
    dazu({ datum, art: artAus(satz), zitat: kurz(m[0]), regel: "gerechnet ab Briefdatum", pos: m.index!,
      hinweis: zugang ? `ab Briefdatum gerechnet – der Postweg (Zugang) ist nicht dazugerechnet, die echte Frist ist eher später` : "ab Briefdatum gerechnet" });
  }

  // 2a. Rechtsbehelfsbelehrung „Die (Einspruchs-)Frist … beträgt einen Monat“ (Beginn mit der Bekanntgabe) – ab Briefdatum gerechnet
  const BETRAEGT = /(?:einspruchsfrist|widerspruchsfrist|klagefrist|frist\s+für\s+die\s+(?:einlegung|erhebung)\s+de[sr]\s+(?:einspruchs|widerspruchs|klage|rechtsbehelfs))\s+beträgt\s+(\d{1,2}|[a-zäöüß]+)\s+(tag|tage|woche|wochen|monat|monate)\b/gi;
  for (const m of t.matchAll(BETRAEGT)) {
    const n = zahl(m[1]); if (!n || !briefdatum) continue;
    const e = m[2].toLowerCase();
    const datum = /tag/.test(e) ? plusTage(briefdatum, n) : /woche/.test(e) ? plusTage(briefdatum, 7 * n) : plusMonate(briefdatum, n);
    dazu({ datum, art: "widerspruch", zitat: kurz(m[0]), regel: "Rechtsbehelfsfrist beträgt", pos: m.index!, hinweis: "ab Briefdatum gerechnet – die Bekanntgabe (Postweg) ist nicht dazugerechnet, die echte Frist ist eher später" });
  }

  // 2b. „bis zum Ablauf des zweiten Kalendermonats nach Zugang“ (Mieterhöhung) = letzter Tag dieses Monats, ab Briefmonat gezählt
  const KM = /(?:bis\s+zum\s+)?ablauf\s+des\s+(\d{1,2}\.|ersten|zweiten|dritten|vierten|fünften|sechsten)\s+kalendermonats?\s+nach\s+(?:dem\s+)?(?:zugang|erhalt|eingang|bekanntgabe)\w*/gi;
  const ORDNUNG: Record<string, number> = { ersten: 1, zweiten: 2, dritten: 3, vierten: 4, fünften: 5, sechsten: 6 };
  for (const m of t.matchAll(KM)) {
    if (!briefdatum) continue;
    const n = ORDNUNG[m[1].toLowerCase()] || Number(m[1].replace(".", "")); if (!n || n > 12) continue;
    const [j, mo] = teile(briefdatum); const z = j * 12 + (mo - 1) + n, zj = Math.floor(z / 12), zm = z % 12 + 1;
    dazu({ datum: iso(zj, zm, tageImMonat(zj, zm)), art: artAus(satzUm(t, m.index!, m.index! + m[0].length)), zitat: kurz(m[0]), regel: "Kalendermonat nach Zugang", pos: m.index!,
      hinweis: "ab dem Monat des Briefs gezählt – kommt der Brief erst im Folgemonat an, ist die Frist einen Monat später" });
  }

  // 3. Kündigung: „Kündigungsfrist (von) n Monaten zum Vertragsende“ / „n Monate vor Ablauf“ + Vertragsende im Text
  const ENDE_RE = /(?:vertragsende|vertragsablauf|ablauf\s+der\s+(?:mindest)?(?:vertrags)?laufzeit|ende\s+der\s+(?:mindest)?(?:vertrags)?laufzeit|(?:vertrag|versicherung|mitgliedschaft|abonnement|abo|laufzeit)\s+(?:\S+\s+){0,3}(?:endet|läuft|ist\s+befristet)\s+(?:\S+\s+){0,2}(?:am|bis(?:\s+zum)?|zum)|(?:endet|läuft\s+(?:\S+\s+){0,2}aus)\s+(?:am|zum)|kündbar\s+(?:erstmals\s+)?zum|laufzeit\s*(?:bis|:)\s*(?:zum\s+)?|mindestlaufzeit\s+bis(?:\s+zum)?|hauptfälligkeit\s*:?)\s*:?\s*$/i;
  const enden = stellen.filter((s) => ENDE_RE.test(t.slice(Math.max(0, s.pos - 90), s.pos)) && (!briefdatum || s.datum >= briefdatum));
  const KF = /(?:kündigungsfrist\s+(?:beträgt\s+|von\s+|:\s*)?(?:jeweils\s+)?|(?:mit\s+einer\s+frist\s+von|unter\s+einhaltung\s+einer\s+frist\s+von)\s+|(?:spätestens|bis)\s+)(\d{1,2}|[a-zäöüß]+)\s+(monat|monate|monaten|woche|wochen|tag|tage|tagen)\b(?:\s+(?:vor|zum|zu[mr])\s+(?:dem\s+|der\s+)?(?:ende|ablauf|vertragsende|ablauf\s+der\s+\S+|ende\s+der\s+\S+|jeweiligen\s+\S+))?/gi;
  for (const m of t.matchAll(KF)) {
    const satz = satzUm(t, m.index!, m.index! + m[0].length);
    if (!/kündig|vertragsende|ablauf|verlänger/i.test(satz + t.slice(m.index!, m.index! + 160))) continue;
    if (/^(?:spätestens|bis)/i.test(m[0]) && !/\bvor\b/i.test(m[0])) continue; // „bis n Tage“ ohne „vor“ ist keine Kündigungsfrist
    const n = zahl(m[1]); if (!n || n > 36) continue;
    const ende = enden.find((e) => Math.abs(e.pos - m.index!) < 900) || (/\b(?:eines|jedes)\s+(?:kalender|versicherungs|vertrags)?(?:jahr|monat|quartal)/i.test(t.slice(m.index!, m.index! + m[0].length + 50)) ? undefined : enden[0]);
    if (!ende) continue;
    const e = m[2].toLowerCase();
    const datum = /monat/.test(e) ? plusMonate(ende.datum, -n) : /woche/.test(e) ? plusTage(ende.datum, -7 * n) : plusTage(ende.datum, -n);
    dazu({ datum, art: "kuendigung", zitat: kurz(`${m[0]} · Vertragsende ${ende.roh}`), regel: "Kündigungsfrist vor Vertragsende", pos: m.index!,
      hinweis: "Tag, an dem die Kündigung spätestens beim Empfänger sein muss" });
  }

  // 4. Hauptuntersuchung: Monat/Jahr („HU 03/27“, „nächste HU: 03.2027“, „TÜV bis März 2027“) = letzter Tag des Monats
  const HU = new RegExp(String.raw`(?:nächste\s+)?(?:hauptuntersuchung|\bhu\b|tüv|prüfplakette|plakette|\bhu\/au\b|abgasuntersuchung|\bau\b)[^.\n]{0,40}?(?:(?<![\d.])(0?[1-9]|1[0-2])\s?[/.]\s?(\d{4}|\d{2})(?!\d|\.\d)|` + MONAT_RE + String.raw`\s+(\d{4}))`, "gi");
  for (const m of t.matchAll(HU)) {
    const mo = m[1] ? Number(m[1]) : MONATE[m[3].toLowerCase().replace(".", "")]; const jr = m[2] || m[4];
    const j = jr.length === 2 ? 2000 + Number(jr) : Number(jr);
    if (!gueltig(j, mo, 1)) continue;
    // „durchgeführt am 03/2025“, „seit 03/2025“: keine Frist
    const vorDatum = m[0].replace(/(?:(?:0?[1-9]|1[0-2])\s?[/.]\s?(?:\d{4}|\d{2})|[a-zä.]+\s+\d{4})$/i, "");
    if (/(?:durchgeführt|vom|am|seit|zuletzt|erfolgt)\s*$/i.test(vorDatum)) continue;
    dazu({ datum: iso(j, mo, tageImMonat(j, mo)), art: "hu", zitat: kurz(m[0]), regel: "HU-Monat", pos: m.index!, hinweis: "HU gilt bis zum Ende dieses Monats" });
  }

  // 5. Termin: Datum mit Uhrzeit und einem Wort wie „Termin“, „Einladung“, „erscheinen“
  for (const s of stellen) {
    const nach = t.slice(s.ende, s.ende + 40), vor = t.slice(Math.max(0, s.pos - 140), s.pos);
    if (!/^\s*[,;]?\s*(?:um|ab|gegen|von)?\s*\d{1,2}(?:[:.]\d{2})?\s*uhr|^\s*[,;]?\s*(?:um\s+)?\d{1,2}:\d{2}\b/i.test(nach)) continue;
    if (!/termin|einladung|eingeladen|erscheinen|vorstellen|vorsprache|untersuchung|sprechstunde|abholung|besichtigung|anhörung|verhandlung|sitzung|gespräch|bitte\s+kommen/i.test(vor + nach)) continue;
    if (/(?:gesendet|datum|date|sent|vom)\s*:\s*(?:\S+\s+)?$/i.test(vor)) continue;
    dazu({ datum: s.datum, art: "termin", zitat: kurz(`${vor.slice(-50)}${s.roh}${nach.slice(0, 14)}`), regel: "Termin mit Uhrzeit", pos: s.pos });
  }

  funde.sort((a, b) => a.datum.localeCompare(b.datum) || a.pos - b.pos);
  return { briefdatum, fristen: funde };
}
