/**
 * Briefname, Absender und Datum aus dem gelesenen Text (2.28.120, Klaus' Tablet-Test der 119 über HS2: „Brief 3“, die Bank als Absender,
 * „30-07-99“ als Datum, die Kündigungsfrist als Briefdatum). Ohne Importe – gilt für jede App, die das Stapel-Werkzeug nutzt.
 *
 *  • briefDatum: Ausstellungsdatum nur aus „Datum:“, „Bestätigt“, „Ort, den …“, „den …“; zweistellige Jahre werden vierstellig
 *    (30-07-99 → 1999-07-30). Ein Datum hinter „zum“, „bis“, „spätestens“, „fällig“ … ist nie das Briefdatum, sondern eine Frist.
 *  • fristDaten: genau diese Daten als Termin-Vorschlag („Kündigung zum 31.10.1998“).
 *  • absenderFinden: Zeilen mit Bankverbindung, Konto, BLZ, IBAN, BIC, Telefon, Fax, Mail, Register und die Fußzeilen sind nie Absender;
 *    die erste Zeile des Absenderblocks gilt, die Schreibweise wird wiederhergestellt (MUSTER LOGISTIK GMBH → Muster Logistik GmbH).
 *  • briefName: „Dokumentart · Gegenpartei (· Kernangabe)“, z. B. „Arbeitsvertrag · Muster Logistik GmbH“, „Kündigung · Muster Transporte ·
 *    zum 31.10.1998“. Gegenpartei aus „zwischen … und …“, sonst der Absender – nie der eigene Name (Empfänger im Anschriftfeld oder von der
 *    App genannt), nie die Bank aus der Bankverbindung. Unsicher → „Name?“ (die App bietet „Mit KI benennen“ an).
 *  • vertragAngaben: Vertragsnummer, Laufzeit, Kündigungsfrist als Zusatzangabe.
 */

const MONATE = ["januar", "februar", "märz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember"];
const zwei = (n: number) => String(n).padStart(2, "0");

/** Ein Datum (30.07.99, 30-07-1999, 30/7/99, 30. Juli 1999) → JJJJ-MM-TT; zweistellige Jahre bis heute + 1 → 20xx, sonst 19xx. */
export function datumNormal(roh: string, heute: Date = new Date()): string | null {
  const t = roh.trim();
  let d: number, m: number, j: number, jr: string;
  const z = t.match(/^(\d{1,2})\s?[./-]\s?(\d{1,2})\s?[./-]\s?(\d{4}|\d{2})$/);
  const w = t.match(/^(\d{1,2})\.?\s+([A-Za-zÄÖÜäöüß]+)\.?\s+(\d{4})$/);
  if (z) { d = Number(z[1]); m = Number(z[2]); jr = z[3]; }
  else if (w) { d = Number(w[1]); const i = MONATE.findIndex((x) => x.startsWith(w[2].toLowerCase().replace("maerz", "märz").slice(0, 3))); if (i < 0) return null; m = i + 1; jr = w[3]; }
  else return null;
  if (jr.length === 2) { const yy = Number(jr), grenze = (heute.getFullYear() % 100) + 1; j = yy <= grenze ? 2000 + yy : 1900 + yy; } else j = Number(jr);
  if (m < 1 || m > 12 || d < 1 || d > 31 || j < 1900 || j > heute.getFullYear() + 30) return null;
  const tage = new Date(Date.UTC(j, m, 0)).getUTCDate(); if (d > tage) return null;
  return `${j}-${zwei(m)}-${zwei(d)}`;
}
/** JJJJ-MM-TT → TT.MM.JJJJ */
export const datumAnzeige = (iso: string) => { const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${m[3]}.${m[2]}.${m[1]}` : iso; };

const DATUM_IM_TEXT = /(?<![\d.])(\d{1,2}\s?[./-]\s?\d{1,2}\s?[./-]\s?(?:\d{4}|\d{2})|\d{1,2}\.?\s+(?:Januar|Februar|März|Maerz|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s+\d{4})(?![\d])/gi;
/** Wörter direkt vor einem Datum, die es zur Frist machen (nie Briefdatum). */
const FRIST_VOR = /(?:\bzum|\bbis(?:\s+zum|\s+spätestens)?|\bspätestens(?:\s+(?:am|bis))?|\bfällig(?:\s+am)?|\bfrist(?:\s+bis)?|\bendet(?:\s+am)?|\bablauf|\bwirksam\s+(?:zum|ab)|\bkündigung\s+zum|\bab\s+dem|\bab|\bvom|\bgültig\s+(?:bis|ab))\s*:?\s*$/i;
const BRIEF_KONTEXT = /\b(datum(?:\s+der\s+ausstellung)?|bestätigt|ausgestellt(?:\s+am)?|ausstellungsdatum|rechnungsdatum|bescheiddatum|druckdatum|erstellt(?:\s+am)?)\b\s*:?/i;
/** 2.28.124 (Klaus' Versicherungsnachweis, Formular): Datum in Kästchen „24 | 02 | 97“ bzw. von der Texterkennung als „24 02 97“ gelesen.
 *  Kästchen mit „|“ gelten immer als Datum; nur mit Leerzeichen getrennt nur in der Zeile eines Datumsworts oder direkt darunter. */
const KAESTCHEN_STRICH = /(?<![\d|])(\d{1,2})\s*\|\s*(\d{1,2})\s*\|\s*(\d{4}|\d{2})(?![\d|])/g;
const KAESTCHEN_LEER = /(?<![\d.])(\d{2})\s+(\d{2})\s+(\d{4}|\d{2})(?![\d.])/g;
const kaestchenAlt = () => !!(globalThis as { __kaestchenDatumAlt?: boolean }).__kaestchenDatumAlt; // nur Gegenprobe: alter Stand
const ORT_DEN = /(?:^|\s)[A-ZÄÖÜ][\wäöüß.-]{2,}(?:\s+[A-ZÄÖÜ(][\wäöüß.)-]+)?,\s*(?:den\s+)?$/;

type Fund = { datum: string; zeile: number; vor: string; roh: string };
function datumFunde(zeilen: string[], heute: Date): Fund[] {
  const aus: Fund[] = [];
  zeilen.forEach((z0, i) => {
    let z = z0;
    if (!kaestchenAlt()) {
      z = z.replace(KAESTCHEN_STRICH, "$1.$2.$3");
      if (BRIEF_KONTEXT.test(z) || (i > 0 && BRIEF_KONTEXT.test(zeilen[i - 1]))) z = z.replace(KAESTCHEN_LEER, "$1.$2.$3");
    }
    for (const m of z.matchAll(DATUM_IM_TEXT)) {
      const iso = datumNormal(m[1].replace(/\s+/g, " ").replace(/\s?([./-])\s?/g, "$1"), heute); if (!iso) continue;
      // Steht das Datum allein in seiner Zeile (Formular: Wort darüber, Datum darunter), gilt die Zeile darüber als Kontext
      const vorHier = z.slice(Math.max(0, (m.index || 0) - 40), m.index || 0);
      const vor = !vorHier.trim() && i > 0 && !kaestchenAlt() ? zeilen[i - 1].slice(-40) + " " : vorHier;
      aus.push({ datum: iso, zeile: i, vor, roh: m[1] });
    }
  });
  return aus;
}

/** Ausstellungsdatum (JJJJ-MM-TT) aus dem Kontext „Datum:“, „Bestätigt“, „Ort, den …“, „den …“ – sonst null. Fristen nie. */
export function briefDatum(text: string, heute: Date = new Date()): string | null {
  const zeilen = text.split("\n");
  const funde = datumFunde(zeilen, heute).filter((f) => !FRIST_VOR.test(f.vor));
  const k = funde.find((f) => BRIEF_KONTEXT.test(f.vor)) || funde.find((f) => ORT_DEN.test(f.vor)) || funde.find((f) => /\bden\s*$/i.test(f.vor));
  return k?.datum || null;
}
/** Daten hinter „zum“, „bis“, „spätestens“ … als Termin-Vorschlag, mit der Textstelle. */
export function fristDaten(text: string, heute: Date = new Date()): Array<{ datum: string; zitat: string }> {
  const zeilen = text.split("\n"), aus: Array<{ datum: string; zitat: string }> = [];
  for (const f of datumFunde(zeilen, heute)) {
    if (!/\b(zum|bis|spätestens|fällig|frist|endet|ablauf|wirksam)\b[^.]{0,20}$/i.test(f.vor)) continue;
    if (aus.some((a) => a.datum === f.datum)) continue;
    aus.push({ datum: f.datum, zitat: zeilen[f.zeile].trim().slice(0, 160) });
  }
  return aus;
}
/** Ist dieses Datum im Text eine Frist (steht hinter „zum“, „bis“ …) und nirgends als Briefdatum? */
export function istNurFrist(text: string, iso: string, heute: Date = new Date()): boolean {
  const f = datumFunde(text.split("\n"), heute).filter((x) => x.datum === iso);
  return f.length > 0 && f.every((x) => FRIST_VOR.test(x.vor));
}

// ---------- Absender ----------
/** Zeilen, die nie Absender sind (Klaus' Fund: „Bankverbindung: Musterbank …“ als Absender). */
export const NIE_ABSENDER = /\b(bankverbindung|bankverbindungen|kontoverbindung|konto(?:-?nr\.?|nummer)?|kto\.?|blz|iban|bic|swift|telefon|tel\.|tel:|fax|telefax|e-?mail|mail:|www\.|https?:|internet|ust\.?-?id|ust-?idnr|steuer-?nr|steuernummer|finanzamt\s+\w+\s+st|amtsgericht|registergericht|handelsregister|hrb|hra|geschäftsführ\w*|vorstand|aufsichtsrat|vorsitz\w*|sitz der gesellschaft|gläubiger-?id|seite\s+\d|page\s+\d)\b/i;
const RECHTSFORM_WORT = /\b(gmbh|mbh|ag|kg|ohg|se|ug|kgaa|e\.\s?v\.?|ev|gbr|co\.?\s?kg|versicherung\w*|sparkasse|bank|volksbank|raiffeisenbank|stadtwerke|stadt|gemeinde|amt|landratsamt|finanzamt|krankenkasse|aok|rentenversicherung|berufsgenossenschaft|agentur|verwaltung|hausverwaltung|kanzlei|praxis|klinik\w*|zentrum|verein|verband|genossenschaft|gesellschaft|holding|logistik|transporte?|service|werke?)\b/i;
const STRASSE = /\b\w*(straße|str\.|weg|platz|allee|gasse|ring|damm|ufer|chaussee)\s*\d/i;
const PLZ = /\b\d{5}\s+[A-ZÄÖÜ]/;
const EIN_DATUM = new RegExp(DATUM_IM_TEXT.source, "i");

const tabellenkopfAlt = () => !!(globalThis as { __tabellenkopfAlt?: boolean }).__tabellenkopfAlt;
const KOPF_WORT = /^(brutto|netto|steuerklasse|stkl\.?|anteil|anteile|tage|summe|betrag|beträge|lohnart|bezeichnung|menge|faktor|satz|abzüge|abzug|bezüge|monat|jahr|kumuliert|gesamt|arbeitgeber|arbeitnehmer|ag|an|kv|rv|av|pv|uv|sv|lst|kist|soli|solz|st|kirchensteuer|lohnsteuer|einheit|stunden|std\.?|zuschlag|zulage|freibetrag|kinder|kinderfreibetrag|konfession|gruppe|schlüssel|pgr|bgr)$/i;
/** 2.28.138, Regel gleich im Datei-Organizer (lib/erkennen.ts, 0.4.54). (Klaus' Abrechnungen 2004: „SV-Tage KV RV AV PV St-Tage SV-AG Anteil“ war der Absender): eine Zeile aus Spaltenköpfen und Abkürzungen der
 *  Abrechnungstabelle ist nie ein Absender – mindestens drei Wörter, davon mindestens drei Viertel Kürzel (bis 4 Großbuchstaben, „SV-Tage“, „St-Tage“)
 *  oder Spaltenwörter, keine Rechtsform. */
export function istTabellenkopf(s: string): boolean {
  if (tabellenkopfAlt()) return false;
  // 0.4.54 (HS5 22.12.2026, Klaus' Bildschirm): auch mit Leerzeichen um den Strich („SV - Tage“), „SV-Tg.“, „SV-AG-Anteil“ und als kurzer Rest („AV PV“, „SV-Tage KV“)
  const w = s.replace(/[|·:;,/]+/g, " ").replace(/\s+[-–]\s+(?=\p{L})/gu, "-").trim().split(/\s+/).filter(Boolean);
  const SPALTE = /^(?:[S5]V|St)-(?:Tage?|Tg|AG|AN)(?:-Anteile?)?\.?$/i, ZWEIG = /^(?:KV|RV|AV|PV|UV)$/;
  if (w.length && w.every((x) => SPALTE.test(x) || ZWEIG.test(x) || /^(?:Anteile?|Tage|Tg\.?)$/i.test(x)) && (w.length > 1 || SPALTE.test(w[0]))) return true;
  if (w.length < 3 || /(?<![-\p{L}])(?:GmbH|mbH|AG|KG|OHG|UG|SE|GbR|KGaA)(?![-\p{L}])|e\.\s?[VK]\./u.test(s)) return false; // „SV-AG“ ist keine Rechtsform
  const kurz = (x: string) => /^[A-ZÄÖÜ]{1,4}(?:-[A-Za-zÄÖÜäöüß]{1,8}){0,2}\.?$/.test(x) || /^[A-ZÄÖÜ][a-zäöü]?-[A-ZÄÖÜ][a-zäöüß]{1,8}$/.test(x) || KOPF_WORT.test(x.replace(/\.$/, ""));
  return w.filter(kurz).length >= Math.ceil(w.length * 0.75);
}
/** Schreibweise wiederherstellen: GROSS GESCHRIEBENES → Wörter groß am Anfang, Rechtsformen wie üblich (GmbH, mbH, AG, e.V. …). */
export function schreibweise(t: string): string {
  const s = t.trim().replace(/\s+/g, " ");
  const b = s.replace(/[^\p{L}]/gu, ""); if (b.length < 4) return s;
  const gross = (b.match(/\p{Lu}/gu) || []).length / b.length;
  const RF: Record<string, string> = { gmbh: "GmbH", mbh: "mbH", ag: "AG", kg: "KG", ohg: "OHG", se: "SE", ug: "UG", kgaa: "KGaA", gbr: "GbR", "e.v.": "e.V.", ev: "e.V.", "co.": "Co.", co: "Co.", und: "und", der: "der", die: "die", das: "das", für: "für", von: "von", vom: "vom" };
  return s.split(" ").map((w, i) => {
    const k = w.toLowerCase(); if (k in RF && (i > 0 || k.length <= 4)) return RF[k];
    if (gross < 0.7) return w;
    if (w.replace(/[^\p{L}]/gu, "").length <= 3 && /^\p{Lu}+$/u.test(w.replace(/[^\p{L}]/gu, ""))) return w; // AOK, VW, DRK
    return w.charAt(0) + w.slice(1).toLocaleLowerCase("de");
  }).join(" ");
}

/** Seiten des Textes (teilText trennt Seiten mit einer Leerzeile). */
const seitenVon = (text: string) => text.split(/\n\s*\n/).map((s) => s.split("\n").map((z) => z.trim()).filter(Boolean)).filter((s) => s.length);
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** Namen im Anschriftfeld (bis 4 Zeilen über der Zeile mit PLZ und Ort, nicht im Absenderblock) – das ist der Empfänger, also „eigen“. */
export function empfaengerNamen(text: string): string[] {
  const s = seitenVon(text)[0] || [], aus: string[] = [];
  const plz = s.findIndex((z, i) => i <= 30 && PLZ.test(z) && !NIE_ABSENDER.test(z) && !/[·|]/.test(z));
  if (plz < 0) return aus;
  for (let i = plz - 1; i >= Math.max(0, plz - 4); i--) {
    const z = s[i]; if (/[·|•]/.test(z)) break; // Absenderzeile über dem Anschriftfeld: darüber beginnt der Absender
    if (STRASSE.test(z) || NIE_ABSENDER.test(z)) continue;
    if (RECHTSFORM_WORT.test(z)) break;
    if (/^(herrn?|frau|familie|eheleute|firma|an)$/i.test(z)) continue;
    const ohne = z.replace(/^(herrn?|frau|familie|eheleute|firma)\s+/i, "").trim();
    if (/^\p{Lu}[\p{L}.'-]+(\s+\p{Lu}[\p{L}.'-]+){0,3}$/u.test(ohne)) aus.push(ohne);
  }
  return aus;
}
const istEigen = (k: string, eigene: string[]) => { const n = norm(k); return !!n && eigene.some((e) => { const x = norm(e); return x.length >= 3 && (n === x || n.includes(x) || x.split(" ").filter((t) => t.length >= 3).every((t) => n.split(" ").includes(t))); }); };

function absenderKandidat(z: string): string {
  // Absenderzeile über dem Anschriftfeld: „Muster GmbH · Hafenstr. 1 · 12345 Ort“ → erster Teil
  const teil = z.split(/\s[·|•]\s|\s[-–]\s(?=\S)|,\s(?=\D*\d{5})/)[0];
  return teil.replace(/^(absender|von|from)\s*:\s*/i, "").replace(/[,;:·|–-]+$/, "").trim();
}
function taugtAlsAbsender(z: string): boolean {
  if (!z || z.length < 3 || z.length > 70) return false;
  if (NIE_ABSENDER.test(z) || STRASSE.test(z) || PLZ.test(z) || EIN_DATUM.test(z) || istTabellenkopf(z)) return false;
  if ((z.match(/\d/g) || []).length > 3) return false;
  if (!/\p{L}{2,}/u.test(z)) return false;
  if (/^(sehr geehrte|guten tag|betreff|betr\.|ihr zeichen|unser zeichen|seite|anlage|datum|herrn?|frau)\b/i.test(z)) return false;
  return true;
}

/** Absender aus dem Text: erste Zeile des Absenderblocks (oben auf Seite 1), nie Bank-/Telefon-/Fußzeilen, nie der eigene Name. */
/** 2.28.124 („Muster Werbe-⏎gesellschaft mbH“ wurde zu „gesellschaft mbH“): am Trennstrich umbrochene Zeilen zusammenziehen,
 *  wenn die nächste Zeile klein beginnt („Werbe-“ + „gesellschaft“ → „Werbegesellschaft“). Gegenprobe `__trennstrichAlt`. */
function trennZusammen(z: string[]): string[] {
  if ((globalThis as { __trennstrichAlt?: boolean }).__trennstrichAlt) return z;
  const aus: string[] = [];
  for (let i = 0; i < z.length; i++) {
    const n = z[i + 1];
    if (/\p{L}-$/u.test(z[i]) && n && /^\p{Ll}/u.test(n)) { aus.push(z[i].slice(0, -1) + n); i++; } else aus.push(z[i]);
  }
  return aus;
}
export function absenderFinden(text: string, o: { eigene?: string[] } = {}): string {
  const s = trennZusammen(seitenVon(text)[0] || []); if (!s.length) return "";
  const eigene = [...(o.eigene || []), ...empfaengerNamen(text)];
  const fussAb = Math.max(8, s.length - 5); // die letzten Zeilen der Seite: Fußzeile
  let best = "", bestP = -1;
  s.slice(0, Math.min(18, fussAb)).forEach((z, i) => {
    const k = absenderKandidat(z); if (!taugtAlsAbsender(k) || istEigen(k, eigene)) return;
    let p = 10 - i * 0.5;
    const anschriftFolgt = s.slice(i + 1, i + 3).some((n) => STRASSE.test(n) || PLZ.test(n) || /^postfach\b/i.test(n));
    if (RECHTSFORM_WORT.test(k)) p += 6; else if (!anschriftFolgt && !(/[·|•]/.test(z) && PLZ.test(z))) return;
    if (/[·|•]/.test(z) && PLZ.test(z)) p += 3; // Absenderzeile über dem Anschriftfeld
    if (/^\p{Lu}/u.test(k)) p += 1;
    if (k.split(" ").length > 7) p -= 4;
    if (p > bestP) { bestP = p; best = k; }
  });
  return bestP >= 8 ? schreibweise(best) : "";
}

// ---------- Briefname ----------
const ART_ENDE = "(?:vertrag|bescheid|abrechnung|rechnung|bestätigung|bescheinigung|kündigung|mahnung|zeugnis|police|versicherungsschein|vereinbarung|angebot|auftragsbestätigung|antrag|mitteilung|erinnerung|kontoauszug|nachweis|quittung|lieferschein|gutschrift|beitragsrechnung|kontoeröffnung|eröffnungsantrag|zusage|absage|einladung|vollmacht|urkunde|bewilligung|festsetzung)";
const ART = new RegExp(`(?:^|[\\s„"(])((?:[A-ZÄÖÜ][a-zäöüß]+)?${ART_ENDE}(?:s|es)?)(?=$|[\\s,.:;)"“])`, "i");
const BETREFF_ZEILE = /^(betreff|betr\.|betrifft|thema)\s*:?\s*/i;
const PARTEI_VORN = /^(?:der\s+firma|die\s+firma|der|dem|den|die|firma|herrn?|frau|eheleute)\s+/i;
/** „zwischen A und B“ (auch über Zeilen) → [A, B]; jede Partei endet an Komma, Klammer, Zeilenende oder „nachfolgend“. */
function zwischenParteien(kopf: string): string[] {
  const i = kopf.search(/\bzwischen\b/i); if (i < 0) return [];
  const rest = kopf.slice(i + 8, i + 400).replace(/^\s*:?\s*/, "");
  const ende = (t: string) => t.replace(PARTEI_VORN, "").split(/,|\(|\n|\s+nachfolgend|\s+im folgenden|\s+-\s/i)[0].trim();
  const a = ende(rest);
  const u = rest.search(/(?:^|[\s,])und\s+/i); if (u < 0) return a ? [a] : [];
  const b = ende(rest.slice(u).replace(/^[\s,]*und\s+/i, ""));
  return [a, b].filter((x) => x.length >= 3);
}

function artAus(wort: string): string {
  const a = wort.replace(/(vertrag|bescheid|nachweis|antrag|auftrag|zeugnis)(es|s)$/i, "$1");
  return a.charAt(0).toUpperCase() + a.slice(1);
}

/** Dokumentart aus Überschrift oder Betreff (oben auf Seite 1) – leer, wenn keine klare Überschrift da ist. */
export function dokumentArt(text: string): string {
  const s = seitenVon(text)[0] || [];
  for (const z of s.slice(0, 25)) {
    if (NIE_ABSENDER.test(z) || istTabellenkopf(z)) continue;
    const betreff = BETREFF_ZEILE.test(z);
    const zeile = z.replace(BETREFF_ZEILE, "");
    const ueberschrift = zeile.split(/\s+/).length <= 6 && zeile.length <= 60 && !/[.]$/.test(zeile);
    if (!betreff && !ueberschrift) continue;
    const m = zeile.match(ART);
    if (m) return artAus(m[1]);
    // Betreff ohne bekanntes Wort: der Betreff selbst ist die Art („Einkommensteuer 2025“, „Inspektion Ihres Fahrzeugs“) – kurz
    if (betreff && zeile.trim()) return zeile.split(/\s[–-]\s|[,;:(]/)[0].trim().split(/\s+/).slice(0, 4).join(" ").replace(/^(ihr|ihre|ihres|unser|unsere)\s+/i, (w) => w).slice(0, 40);
  }
  return "";
}

/** Kernangabe: „zum 31.10.1998“ bei Kündigung/Frist, „2023“ bei Bescheid/Abrechnung für ein Jahr. */
function kernAngabe(text: string, art: string, heute: Date): string {
  if (/kündigung/i.test(art)) { const f = fristDaten(text, heute)[0]; if (f) return `zum ${datumAnzeige(f.datum)}`; }
  if (/bescheid|abrechnung|bescheinigung/i.test(art)) { const k = (seitenVon(text)[0] || []).find((z) => z.toLowerCase().includes(art.toLowerCase())); const nach = k?.match(new RegExp(`${art}\\s+(?:für\\s+)?((?:19|20)\\d{2})\\b`, "i")); if (nach) return nach[1]; const j = text.match(/\b(?:für|jahr|veranlagungsjahr|abrechnungsjahr|kalenderjahr)\s+((?:19|20)\d{2})\b/i); if (j) return j[1]; }
  return "";
}

/** Gegenpartei: aus „zwischen A und B“ die Partei, die nicht man selbst ist; sonst der Absender. Nie eigener Name, nie Bank der Bankverbindung. */
export function gegenpartei(text: string, o: { eigene?: string[] } = {}): string {
  const eigene = [...(o.eigene || []), ...empfaengerNamen(text)];
  const kopf = (seitenVon(text)[0] || []).slice(0, 40).join("\n");
  const parteien = zwischenParteien(kopf).filter((p) => !NIE_ABSENDER.test(p) && !istTabellenkopf(p));
  if (parteien.length) {
    const fremd = parteien.filter((p) => !istEigen(p, eigene));
    const mitForm = fremd.find((p) => RECHTSFORM_WORT.test(p)) || (fremd.length === 1 ? fremd[0] : "");
    if (mitForm) return schreibweise(mitForm);
  }
  return absenderFinden(text, o);
}

export type BriefName = { titel: string; art: string; gegenpartei: string; kern: string; sicher: boolean };
/** „Dokumentart · Gegenpartei (· Kernangabe)“; unsicher (Art oder Gegenpartei fehlt) → `sicher: false`, ganz ohne Angaben „Name?“. */
export function briefName(text: string, o: { eigene?: string[]; heute?: Date } = {}): BriefName {
  const heute = o.heute || new Date();
  const art = dokumentArt(text), gp = gegenpartei(text, o), kern = art ? kernAngabe(text, art, heute) : "";
  const teile = [art, gp, kern].filter(Boolean);
  return { titel: teile.length ? teile.join(" · ") : "Name?", art, gegenpartei: gp, kern, sicher: !!art && !!gp };
}

// ---------- Vertragsangaben (Zusatz) ----------
export type VertragAngaben = { nummer?: string; laufzeit?: string; kuendigungsfrist?: string };
const VERTRAGS_NR = /\b(?:vertrags|konto|versicherungs(?:schein)?|darlehens|kredit|police|mitglieds|kunden)[-\s]*(?:nummer|nr\.?)\s*[:.]?\s*([A-Z0-9][A-Z0-9/.-]{2,24}(?:\s[0-9]{2,6}){0,2})/i;
export function vertragAngaben(text: string): VertragAngaben {
  const a: VertragAngaben = {};
  const nr = text.match(VERTRAGS_NR); if (nr) a.nummer = nr[1].trim();
  const lz = text.match(/\blaufzeit\s*(?:von|:)?\s*([^.\n]{3,60}?)(?:[.\n]|$)/i); if (lz) a.laufzeit = lz[1].trim();
  const kf = text.match(/\bkündigungsfrist\s*(?:von|beträgt|:)?\s*([^.\n]{3,60}?)(?:[.\n]|$)/i) || text.match(/\bmit einer frist von\s+([^.\n]{3,60}?)(?:[.\n]|$)/i);
  if (kf) a.kuendigungsfrist = kf[1].trim();
  return a;
}

/** 2.28.125 (DO über HS5: Organizer übernahm „Steuerrückstände · … · 17.12.2026“ als „von dir“): was aus dem Fenster „Titel und Datum“
 *  an der Schnittlinie als Vorgabe von Hand gilt (geht als StapelTeil.titel/datum an die App, dort „von dir“). Nur was der Nutzer wirklich
 *  geändert hat: ein Titel ungleich dem Vorschlag, ein Datum ungleich dem vorgeschlagenen Briefdatum – oder schon vorher von Hand gesetzt.
 *  Unverändert gespeichert = keine Vorgabe (der Vorschlag bleibt Vorschlag). `alt` = Gegenprobe (alter Stand: jedes Datum wird Vorgabe). */
export function kopfVorgabe(f: { titel: string; datum: string; vorschlag: string; vorschlagDatum: string }, vorher?: { titel?: string; datum?: string }, alt = false): { titel?: string; datum?: string } {
  const titel = f.titel.trim(), datum = /^\d{4}-\d{2}-\d{2}$/.test(f.datum) ? f.datum : "";
  const handDatum = !!datum && (alt || datum !== f.vorschlagDatum.slice(0, 10) || !!vorher?.datum);
  return { ...(titel && titel !== f.vorschlag ? { titel } : {}), ...(handDatum ? { datum } : {}) };
}
