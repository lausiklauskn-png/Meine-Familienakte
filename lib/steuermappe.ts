/**
 * Steuermappe (Plan 2026-12-08, Bausitzung D, Stufen S1 + S2): Belege eines Steuerjahres sammeln, ordnen und weitergeben.
 * Rein, ohne Browser: Kategorien, Pauschbeträge je Jahr, Wörterliste für den Vorschlag, Mappe (Kacheln, Stand, „Fehlt noch“,
 * „Zum Bestätigen“), Übergabe-JSON für BookLedgerPro und CSV. Keine Steuerberechnung, keine Aussage „absetzbar: ja“.
 */
import { erkenneAbsender, erkenneBetrag, erkenneDatum } from "./sortierkern/erkennen.ts";
import { betragBrutto } from "./betrag-brutto.ts";
import { betragText, centAusText, hauptBetrag, rolleWort, type Betrag } from "./betraege.ts";
import { betragFunde } from "./sortierkern/betraege.ts";
export type SteuerKategorieId = "lohn" | "arbeit" | "vorsorge" | "kinder" | "haus" | "gesundheit" | "spenden" | "geldanlage" | "vermietung" | "finanzamt";
export type SteuerRichtung = "aus" | "ein" | "info";

export type SteuerKategorie = {
  id: SteuerKategorieId; wort: string; fach: string;
  /** Begriffe der Übergabe (BookLedgerPro „Geldkarte“). */
  steuerart: string; anlage: string; richtung: SteuerRichtung;
  /** Erwartete Belege für den Fortschritt (0 = zählt nicht mit). */
  soll: number;
  /** Kommt über den Belegabruf in ELSTER – nichts selbst fotografieren. */
  elster?: string;
  /** Nur sichtbar, wenn die Situation passt (Kategorien mit Belegen stehen immer da). */
  wenn?: (s: SteuerSituation) => boolean;
};

export const STEUER_KATEGORIEN: SteuerKategorie[] = [
  { id: "lohn", wort: "Lohn & Gehalt", fach: "Anlage N", steuerart: "arbeitslohn", anlage: "N", richtung: "ein", soll: 1, elster: "kommt über ELSTER", wenn: (s) => s.arbeitnehmer },
  { id: "arbeit", wort: "Arbeit & Pendeln", fach: "Werbungskosten · Anlage N", steuerart: "werbungskosten", anlage: "N", richtung: "aus", soll: 2, wenn: (s) => s.arbeitnehmer },
  { id: "vorsorge", wort: "Versicherungen & Vorsorge", fach: "Sonderausgaben · Vorsorgeaufwand", steuerart: "vorsorgeaufwand", anlage: "Vorsorgeaufwand", richtung: "aus", soll: 1, elster: "Kranken-/Pflege kommt über ELSTER" },
  { id: "kinder", wort: "Kinder", fach: "Anlage Kind", steuerart: "kinderbetreuung", anlage: "Kind", richtung: "aus", soll: 1, wenn: (s) => s.kinder > 0 },
  { id: "haus", wort: "Haus & Handwerker", fach: "§ 35a · haushaltsnahe Dienste", steuerart: "haushaltsnah", anlage: "Haushaltsnahe Aufwendungen", richtung: "aus", soll: 1 },
  { id: "gesundheit", wort: "Gesundheit", fach: "Außergewöhnliche Belastungen", steuerart: "gesundheit", anlage: "Außergewöhnliche Belastungen", richtung: "aus", soll: 0 },
  { id: "spenden", wort: "Spenden & Beiträge", fach: "Sonderausgaben", steuerart: "spenden", anlage: "Sonderausgaben", richtung: "aus", soll: 0 },
  { id: "geldanlage", wort: "Geldanlage", fach: "Anlage KAP", steuerart: "kap", anlage: "KAP", richtung: "ein", soll: 1, wenn: (s) => s.geldanlage },
  { id: "vermietung", wort: "Vermietung", fach: "Anlage V", steuerart: "vermietung", anlage: "V", richtung: "ein", soll: 1, wenn: (s) => s.vermietung },
  { id: "finanzamt", wort: "Briefe vom Finanzamt", fach: "Bescheide, Vorauszahlungen", steuerart: "bescheid", anlage: "", richtung: "info", soll: 0 },
];
export const kategorieVon = (id: string) => STEUER_KATEGORIEN.find((k) => k.id === id);

/** „Meine Situation“ – bleibt auf dem Gerät; danach richtet sich, welche Kategorien stehen. */
export type SteuerSituation = { arbeitnehmer: boolean; verheiratet: boolean; kinder: number; pendelnKm: number | null; homeoffice: boolean; geldanlage: boolean; vermietung: boolean; rente: boolean };
export const SITUATION_START: SteuerSituation = { arbeitnehmer: true, verheiratet: false, kinder: 0, pendelnKm: null, homeoffice: false, geldanlage: false, vermietung: false, rente: false };
export function situationLesen(roh: unknown): SteuerSituation {
  const s = (roh && typeof roh === "object" ? roh : {}) as Partial<Record<keyof SteuerSituation, unknown>>;
  const ja = (k: keyof SteuerSituation) => typeof s[k] === "boolean" ? s[k] as boolean : SITUATION_START[k] as boolean;
  const zahl = (v: unknown, max: number) => typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.min(max, Math.round(v)) : null;
  return { arbeitnehmer: ja("arbeitnehmer"), verheiratet: ja("verheiratet"), kinder: zahl(s.kinder, 12) ?? 0, pendelnKm: zahl(s.pendelnKm, 500), homeoffice: ja("homeoffice"), geldanlage: ja("geldanlage"), vermietung: ja("vermietung"), rente: ja("rente") };
}
/** Kurze Chips, je höchstens drei Wörter. */
export function situationChips(s: SteuerSituation): string[] {
  return [
    s.arbeitnehmer && "Arbeitnehmer",
    s.rente && "Rente",
    s.verheiratet && "verheiratet",
    s.kinder > 0 && (s.kinder === 1 ? "1 Kind" : `${s.kinder} Kinder`),
    s.pendelnKm ? `Pendeln ${s.pendelnKm} km` : "",
    s.homeoffice && "Homeoffice",
    s.geldanlage && "Geldanlage",
    s.vermietung && "Vermietung",
  ].filter((x): x is string => !!x);
}

/**
 * Pauschbeträge und Grenzen je Jahr – nur HIER, nicht im Code verstreut. Werte in Euro, Stand 08.12.2026, ohne Gewähr
 * (Jahressteuergesetz 2024: Kinderbetreuung ab 2025 80 % bis 4.800 €; Steueränderungsgesetz 2025: Entfernungspauschale ab 2026 38 ct ab dem ersten km).
 */
export type SteuerPausch = { arbeitnehmer: number; homeofficeTag: number; homeofficeMax: number; pendelnBis20: number; pendelnAb21: number; sparer: number; sonderausgaben: number; handwerkerMax: number; haushaltsnaheMax: number; kitaAnteil: number; kitaMax: number };
export const PAUSCHBETRAEGE: Record<number, SteuerPausch> = {
  2022: { arbeitnehmer: 1200, homeofficeTag: 5, homeofficeMax: 600, pendelnBis20: 0.30, pendelnAb21: 0.38, sparer: 801, sonderausgaben: 36, handwerkerMax: 1200, haushaltsnaheMax: 4000, kitaAnteil: 2 / 3, kitaMax: 4000 },
  2023: { arbeitnehmer: 1230, homeofficeTag: 6, homeofficeMax: 1260, pendelnBis20: 0.30, pendelnAb21: 0.38, sparer: 1000, sonderausgaben: 36, handwerkerMax: 1200, haushaltsnaheMax: 4000, kitaAnteil: 2 / 3, kitaMax: 4000 },
  2024: { arbeitnehmer: 1230, homeofficeTag: 6, homeofficeMax: 1260, pendelnBis20: 0.30, pendelnAb21: 0.38, sparer: 1000, sonderausgaben: 36, handwerkerMax: 1200, haushaltsnaheMax: 4000, kitaAnteil: 2 / 3, kitaMax: 4000 },
  2025: { arbeitnehmer: 1230, homeofficeTag: 6, homeofficeMax: 1260, pendelnBis20: 0.30, pendelnAb21: 0.38, sparer: 1000, sonderausgaben: 36, handwerkerMax: 1200, haushaltsnaheMax: 4000, kitaAnteil: 0.8, kitaMax: 4800 },
  2026: { arbeitnehmer: 1230, homeofficeTag: 6, homeofficeMax: 1260, pendelnBis20: 0.38, pendelnAb21: 0.38, sparer: 1000, sonderausgaben: 36, handwerkerMax: 1200, haushaltsnaheMax: 4000, kitaAnteil: 0.8, kitaMax: 4800 },
};
/** Fehlt ein Jahr in der Tabelle, gilt das nächstliegende (mit Hinweis „Stand …“ in der App). */
export function pauschFuer(jahr: number): { jahr: number; werte: SteuerPausch } {
  const jahre = Object.keys(PAUSCHBETRAEGE).map(Number).sort((a, b) => a - b);
  const j = jahre.includes(jahr) ? jahr : jahr < jahre[0] ? jahre[0] : jahre[jahre.length - 1];
  return { jahr: j, werte: PAUSCHBETRAEGE[j] };
}
const eurText = (e: number) => e.toLocaleString("de-DE", { minimumFractionDigits: e % 1 ? 2 : 0, maximumFractionDigits: 2 }) + " €";
/** Erklärung je Kategorie (nur hinter ⓘ), mit den Werten des Jahres. */
export function kategorieTipp(id: SteuerKategorieId, jahr: number, s: SteuerSituation, summeCent: number): string {
  const { jahr: j, werte: p } = pauschFuer(jahr);
  const stand = j === jahr ? "" : ` (Werte von ${j})`;
  switch (id) {
    case "lohn": return "Lohnsteuerbescheinigung und Lohn meldet der Arbeitgeber dem Finanzamt; in ELSTER über den Belegabruf. Hier reicht die Kopie zum Nachsehen.";
    case "arbeit": {
      const km = s.pendelnKm ? ` Pendeln ${s.pendelnKm} km: ${p.pendelnBis20 === p.pendelnAb21 ? `${eurText(p.pendelnAb21)} je km` : `${eurText(p.pendelnBis20)} je km bis 20 km, ab dem 21. km ${eurText(p.pendelnAb21)}`} und Arbeitstag.` : "";
      return `Bisher ${eurText(summeCent / 100)}. Pauschale für Arbeitnehmer${stand}: ${eurText(p.arbeitnehmer)} – erst darüber zählen Belege.${km}${s.homeoffice ? ` Homeoffice: ${eurText(p.homeofficeTag)} je Tag, höchstens ${eurText(p.homeofficeMax)}.` : ""}`;
    }
    case "vorsorge": return "Kranken- und Pflegeversicherung, Rentenbeiträge meldet die Kasse bzw. der Arbeitgeber; in ELSTER über den Belegabruf. Hier: Haftpflicht, Unfall, Berufsunfähigkeit, Riester/Rürup.";
    case "kinder": return `Betreuung (Kita, Tagesmutter, Hort)${stand}: ${Math.round(p.kitaAnteil * 100)} % der Kosten, höchstens ${eurText(p.kitaMax)} je Kind. Nur Überweisung, nicht bar; Essen zählt nicht.`;
    case "haus": return `Nur der Lohnanteil (Arbeit, Fahrt) zählt, nicht das Material – und nur bei Überweisung, nicht bar. 20 % davon gehen von der Steuer ab, Handwerker höchstens ${eurText(p.handwerkerMax)}, haushaltsnahe Dienste höchstens ${eurText(p.haushaltsnaheMax)}${stand}. Auch aus der Nebenkostenabrechnung (Hausmeister, Reinigung, Winterdienst).`;
    case "gesundheit": return "Eigenanteile, Zuzahlungen, Brille mit Verordnung, Zahnersatz. Zählt erst über der zumutbaren Belastung (hängt vom Einkommen ab).";
    case "spenden": return `Zuwendungsbestätigung bis 300 € reicht der Kontoauszug. Ohne Belege gilt der Sonderausgaben-Pauschbetrag von ${eurText(p.sonderausgaben)}${stand}.`;
    case "geldanlage": return `Jahressteuerbescheinigung der Bank. Sparer-Pauschbetrag${stand}: ${eurText(p.sparer)}${s.verheiratet ? ` (gemeinsam ${eurText(p.sparer * 2)})` : ""}.`;
    case "vermietung": return "Mieteinnahmen, Nebenkosten, Zinsen, Reparaturen und Abschreibung der vermieteten Wohnung.";
    case "finanzamt": return "Bescheide und Vorauszahlungen – zum Nachsehen, sie zählen nicht als Beleg.";
  }
}

/** Das Merkmal „Für die Steuer“ an einer Unterlage. „nein“ = bewusst nicht (wird nicht wieder vorgeschlagen). */
export type SteuerMerkmal = {
  stand: "ja" | "nein"; jahr: number; kategorie: SteuerKategorieId;
  /** Kennung der Person in der Akte; leer = Familie/gemeinsam. */
  person?: string | null;
  cent?: number | null; absender?: string | null; am: string;
  /** Kennung des zuletzt an BookLedgerPro gegebenen Postens (für `ersetzt`). */
  uebergeben?: string | null;
};
export function merkmalLesen(roh: unknown): SteuerMerkmal | null {
  if (!roh || typeof roh !== "object") return null;
  const m = roh as Record<string, unknown>;
  if ((m.stand !== "ja" && m.stand !== "nein") || !Number.isInteger(m.jahr) || (m.jahr as number) < 1990 || (m.jahr as number) > 2100 || !kategorieVon(String(m.kategorie))) return null;
  const cent = Number.isSafeInteger(m.cent) && (m.cent as number) >= 0 ? m.cent as number : null;
  const txt = (v: unknown, n: number) => typeof v === "string" && v.trim() ? v.trim().slice(0, n) : null;
  return { stand: m.stand, jahr: m.jahr as number, kategorie: m.kategorie as SteuerKategorieId, person: txt(m.person, 80), cent, absender: txt(m.absender, 120), am: txt(m.am, 40) || new Date(0).toISOString(), uebergeben: txt(m.uebergeben, 80) };
}

/** Wörterliste: zuerst die eindeutigen Belege, dann die breiteren Wörter. Reihenfolge zählt (Lohnsteuerbescheinigung vor Finanzamt). */
const WOERTER: Array<{ k: SteuerKategorieId; w: RegExp; was: string }> = [
  { k: "lohn", w: /lohnsteuerbescheinigung|lohnsteuer-?bescheinigung/i, was: "Lohnsteuerbescheinigung" },
  { k: "geldanlage", w: /jahressteuerbescheinigung|erträgnisaufstellung|ertraegnisaufstellung|steuerbescheinigung für kapital|kapitalerträge|kapitalertraege/i, was: "Jahressteuerbescheinigung" },
  { k: "spenden", w: /zuwendungsbestätigung|zuwendungsbestaetigung|spendenquittung|spendenbescheinigung|bestätigung über (?:geld)?zuwendungen/i, was: "Zuwendungsbestätigung" },
  { k: "kinder", w: /\bkita\b|kita-?beitr|kindertagesstätte|kindertagesstaette|kindergarten|tagesmutter|tagespflege|\bhort\b|betreuungsgeb|elternbeitrag|ferienbetreuung/i, was: "Kinderbetreuung" },
  { k: "haus", w: /lohnanteil|arbeitskosten|handwerker|schornsteinfeger|heizungswartung|wartung (?:der )?heizung|malerbetrieb|malerarbeiten|haushaltsnah|haushaltshilfe|gartenpflege|winterdienst|treppenhausreinigung|hausmeister|nebenkostenabrechnung|betriebskostenabrechnung/i, was: "Handwerker / haushaltsnah" },
  { k: "arbeit", w: /fachbuch|fachliteratur|arbeitsmittel|fortbildung|weiterbildung|seminargebühr|bewerbungskosten|arbeitszimmer|homeoffice|monatskarte|jobticket|deutschlandticket|berufskleidung|gewerkschaft/i, was: "Werbungskosten" },
  { k: "vorsorge", w: /haftpflicht|berufsunfähigkeit|berufsunfaehigkeit|unfallversicherung|risikolebensversicherung|riester|rürup|basisrente|beitragsbescheinigung|beitragsnachweis/i, was: "Versicherungsbeitrag" },
  { k: "gesundheit", w: /zuzahlung|eigenanteil|zahnersatz|heil- und kostenplan|\bbrille\b|kontaktlinsen|hörgerät|physiotherapie|krankengymnastik|heilpraktiker|apotheke/i, was: "Gesundheitskosten" },
  { k: "spenden", w: /\bspende\b|\bspenden\b|parteibeitrag/i, was: "Spende" },
  { k: "lohn", w: /gehaltsabrechnung|entgeltabrechnung|lohnabrechnung|verdienstabrechnung|bezügemitteilung/i, was: "Gehaltsabrechnung" },
  { k: "finanzamt", w: /finanzamt|steuerbescheid|einkommensteuerbescheid|vorauszahlungsbescheid/i, was: "Brief vom Finanzamt" },
  { k: "vermietung", w: /mieteinnahmen|anlage v\b|vermietete wohnung/i, was: "Vermietung" },
];

export type SteuerVorschlag = { kategorie: SteuerKategorieId; jahr: number; cent: number | null; absender: string | null; grund: string; jahrPruefen: boolean };
export type SteuerQuelle = { titel?: string | null; name?: string | null; text?: string | null; datum?: string | null; hinzugefuegt?: string | null; bereich?: string | null; absender?: string | null;
  /** 2.28.125: Beträge mit Rolle (Organizer) – Lohnanteil bzw. Hauptbetrag gehen vor dem Lesen im Text. */ betraege?: Betrag[] | null };

const LOHNANTEIL = /lohnanteil|arbeitskosten|lohnkosten|anteil (?:arbeit|lohn)|davon arbeit/gi;
/** Der Lohnanteil aus dem Text: der erste Betrag hinter dem Wort (höchstens 40 Zeichen, keine andere Zahl dazwischen). */
function lohnanteilImText(text: string) {
  for (const m of text.matchAll(LOHNANTEIL)) { const danach = text.slice(m.index + m[0].length, m.index + m[0].length + 80).replace(/[\r\n]/g, " "), f = betragFunde(danach)[0]; if (f && f.index <= 40 && !/\d/.test(danach.slice(0, f.index))) return f; }
  return null;
}
const ZAHLUNG = /(?:bezahlt|gezahlt|überwiesen|ueberwiesen|zahlungseingang|abgebucht|eingezogen|zahlung)\s*(?:am|vom)?\s*:?\s*(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})/i;

/** Vorschlag aus Titel, Dateiname und gelesenem Text (Sortier-Kern für Betrag, Datum, Absender). Ohne Treffer: null. */
export function steuerVorschlag(q: SteuerQuelle, situation: SteuerSituation = SITUATION_START): SteuerVorschlag | null {
  const kopf = [q.titel, q.name].filter(Boolean).join(" · ");
  const text = (q.text || "").slice(0, 6000);
  let treffer: { k: SteuerKategorieId; was: string; wo: string } | null = null;
  for (const [wo, inhalt] of [["Titel", kopf], ["Text", text]] as const) {
    if (!inhalt) continue;
    const t = WOERTER.find((x) => x.w.test(inhalt) && (x.k !== "vermietung" || situation.vermietung));
    if (t) { treffer = { k: t.k, was: t.was, wo }; break; }
  }
  if (!treffer) return null;
  // Steuerjahr nach Zahlungstag, sonst nach Belegdatum, sonst nach dem Tag des Ablegens.
  const zahlung = text.match(ZAHLUNG);
  const belegDatum = q.datum && /^\d{4}-\d{2}-\d{2}/.test(q.datum) ? q.datum.slice(0, 10) : text ? erkenneDatum(text)?.wert : undefined;
  let jahr: number; let jahrPruefen = false;
  if (zahlung) jahr = Number(zahlung[3]);
  else if (belegDatum) { jahr = Number(belegDatum.slice(0, 4)); const md = belegDatum.slice(5); jahrPruefen = md >= "12-15" || md <= "01-15"; }
  else jahr = Number((q.hinzugefuegt || new Date().toISOString()).slice(0, 4));
  // Lohnsteuerbescheinigung, Jahressteuerbescheinigung, Kita-Jahresbescheinigung: das genannte Jahr gilt („… 2025“), nicht der Tag des Schreibens.
  const genannt = `${kopf} ${text.slice(0, 1500)}`.match(/(?:bescheinigung|aufstellung|beiträge|beitraege|abrechnung|kosten|spenden?)\D{0,25}((?:19|20)\d{2})\b/i);
  if (genannt && ["lohn", "geldanlage", "kinder", "spenden", "haus", "vorsorge"].includes(treffer.k) && Math.abs(Number(genannt[1]) - jahr) <= 1) { jahr = Number(genannt[1]); jahrPruefen = false; }
  let betrag: number | null = null;
  // 2.28.125: Beträge mit Rolle aus dem Organizer gehen vor – bei Handwerkern der Lohnanteil, sonst der Hauptbetrag (nicht bei Lohn/Finanzamt)
  if (q.betraege?.length) {
    const lohnanteil = q.betraege.find((b) => b.rolle === "lohnanteil");
    if (treffer.k === "haus" && lohnanteil) betrag = lohnanteil.cent;
    else if (treffer.k !== "lohn" && treffer.k !== "finanzamt" && treffer.k !== "haus") betrag = hauptBetrag(q.betraege)?.cent ?? null;
  }
  let unklar = false; // ein Betrag ist da, aber nicht sicher zu lesen: dann lieber keiner als ein falscher
  if (betrag === null && treffer.k === "haus") { const f = lohnanteilImText(text); if (f?.sicher) betrag = f.cent; else unklar = !!f; }
  // 121 B Punkt 9: Gesamtbetrag (brutto, „zu zahlen“) vor dem Kern – der nahm „Nettobetrag“ (lib/betrag-brutto.ts).
  if (betrag === null && !unklar && text && treffer.k !== "lohn" && treffer.k !== "finanzamt") {
    const b = betragBrutto(text);
    if (b) betrag = b.unklar ? null : b.cent; else { const k = erkenneBetrag(text); if (k && !/netto|mwst|ust|steuer/i.test(k.grund)) betrag = centAusText(k.wert); }
  }
  const absender = q.absender || (text ? erkenneAbsender(text)?.wert : undefined) || null;
  return { kategorie: treffer.k, jahr, cent: betrag && betrag > 0 ? betrag : null, absender, grund: `${treffer.was} (Wort im ${treffer.wo})`, jahrPruefen };
}

// ---------- Mappe ----------
export type SteuerDokument = { id: string; titel: string; name: string; datum: string | null; hinzugefuegt: string; bereich: string; text?: string | null; mime?: string; groesse?: number; sha256?: string | null; steuer?: SteuerMerkmal | null; aussortiert?: boolean;
  /** 2.28.125: Beträge mit Rolle an der Unterlage (Hauptbetrag vorn). */ betraege?: Betrag[] | null };
/** 2.28.125: die Rolle des Betrags, der im Merkmal steht (gleicher Cent-Wert in den Beträgen der Unterlage), sonst leer. */
export const merkmalRolle = (b: SteuerBeleg): string | null => b.merkmal.cent != null ? b.dokument.betraege?.find((x) => x.cent === b.merkmal.cent)?.rolle ?? null : null;
export type SteuerBeleg = { dokument: SteuerDokument; merkmal: SteuerMerkmal };
export type SteuerKachel = { kategorie: SteuerKategorie; belege: SteuerBeleg[]; cent: number; status: "elster" | "voll" | "fehlt" | "leer" | "info"; fehlt: number };
export type FehltNoch = { art: "vorjahr" | "typisch" | "elster"; titel: string; kurz: string; kategorie: SteuerKategorieId };
export type ZumBestaetigen = { dokument: SteuerDokument; vorschlag: SteuerVorschlag };
export type SteuerMappe = { jahr: number; kacheln: SteuerKachel[]; da: number; soll: number; prozent: number; fehlt: FehltNoch[]; bestaetigen: ZumBestaetigen[]; belege: SteuerBeleg[] };

/** Alles, was „Zum Bestätigen“ stehen kann, über alle Jahre. Liest den Text jeder Unterlage: einmal je Bestand rechnen, nicht je Jahr. */
export function steuerOffen(dokumente: SteuerDokument[], situation: SteuerSituation): ZumBestaetigen[] {
  const l: ZumBestaetigen[] = [];
  for (const d of dokumente) {
    if (d.aussortiert || d.steuer) continue;
    const v = steuerVorschlag({ titel: d.titel, name: d.name, text: d.text, datum: d.datum, hinzugefuegt: d.hinzugefuegt, bereich: d.bereich, betraege: d.betraege }, situation);
    if (v) l.push({ dokument: d, vorschlag: v });
  }
  return l;
}

/** Jahre zur Auswahl: dieses, das letzte und jedes mit Belegen oder offenen Vorschlägen (seit 01.01.2027: sonst war 2025 mit lauter Vorschlägen nicht mehr zu erreichen). */
export function steuerJahre(dokumente: SteuerDokument[], offen: ZumBestaetigen[], heute = new Date()): number[] {
  const j = new Set<number>([heute.getFullYear(), heute.getFullYear() - 1]);
  for (const d of dokumente) if (d.steuer?.stand === "ja") j.add(d.steuer.jahr);
  if (!(globalThis as { __jahreAlt?: boolean }).__jahreAlt /* nur Gegenprobe */) for (const o of offen) j.add(o.vorschlag.jahr);
  return [...j].sort((a, b) => b - a);
}

export function mappeBauen(dokumente: SteuerDokument[], jahr: number, situation: SteuerSituation, offen: ZumBestaetigen[] = steuerOffen(dokumente, situation)): SteuerMappe {
  const aktiv = dokumente.filter((d) => !d.aussortiert);
  const belegeVon = (j: number) => aktiv.filter((d) => d.steuer?.stand === "ja" && d.steuer.jahr === j).map((d) => ({ dokument: d, merkmal: d.steuer! }))
    .sort((a, b) => (a.dokument.datum || a.dokument.hinzugefuegt).localeCompare(b.dokument.datum || b.dokument.hinzugefuegt));
  const belege = belegeVon(jahr), vorjahr = belegeVon(jahr - 1);
  const kacheln: SteuerKachel[] = [];
  for (const k of STEUER_KATEGORIEN) {
    const b = belege.filter((x) => x.merkmal.kategorie === k.id);
    if (!b.length && k.wenn && !k.wenn(situation)) continue;
    const c = b.reduce((s, x) => s + (x.merkmal.cent || 0), 0);
    const status: SteuerKachel["status"] = k.richtung === "info" ? "info" : k.elster && k.id === "lohn" ? "elster" : b.length >= Math.max(1, k.soll) ? "voll" : b.length ? "fehlt" : k.elster ? "elster" : k.soll ? "leer" : "info";
    kacheln.push({ kategorie: k, belege: b, cent: c, status, fehlt: Math.max(0, k.soll - b.length) });
  }
  // Fortschritt: ELSTER-Kategorien gelten als erledigt; „info“ und soll 0 zählen nicht.
  let da = 0, soll = 0;
  for (const k of kacheln) {
    const n = k.kategorie.soll; if (!n) continue;
    soll += n; da += k.status === "elster" ? n : Math.min(n, k.belege.length);
  }
  const fehlt: FehltNoch[] = [];
  for (const k of kacheln) {
    if (k.belege.length || k.kategorie.richtung === "info") continue;
    const vj = vorjahr.filter((x) => x.merkmal.kategorie === k.kategorie.id);
    if (vj.length) fehlt.push({ art: "vorjahr", titel: vj.length === 1 ? vj[0].dokument.titel : k.kategorie.wort, kurz: `Letztes Jahr ${vj.length === 1 ? "gab es einen" : `${vj.length} Belege`} – auch ${jahr}?`, kategorie: k.kategorie.id });
  }
  const da_ = (id: SteuerKategorieId) => kacheln.find((k) => k.kategorie.id === id);
  if (situation.arbeitnehmer && !da_("lohn")?.belege.length) fehlt.push({ art: "elster", titel: "Lohnsteuerbescheinigung", kurz: "kommt über ELSTER", kategorie: "lohn" });
  if (!da_("vorsorge")?.belege.some((b) => /kranken|pflege/i.test(b.dokument.titel))) fehlt.push({ art: "elster", titel: "Kranken- und Pflegeversicherung", kurz: "kommt über ELSTER", kategorie: "vorsorge" });
  if (situation.geldanlage && !da_("geldanlage")?.belege.length && !fehlt.some((f) => f.kategorie === "geldanlage")) fehlt.push({ art: "typisch", titel: "Jahressteuerbescheinigung der Bank", kurz: "für Anlage KAP", kategorie: "geldanlage" });
  if (situation.kinder > 0 && !da_("kinder")?.belege.length && !fehlt.some((f) => f.kategorie === "kinder")) fehlt.push({ art: "typisch", titel: "Kita- oder Betreuungskosten", kurz: "Jahresbescheinigung", kategorie: "kinder" });
  if (situation.vermietung && !da_("vermietung")?.belege.length && !fehlt.some((f) => f.kategorie === "vermietung")) fehlt.push({ art: "typisch", titel: "Mieteinnahmen und Kosten", kurz: "für Anlage V", kategorie: "vermietung" });
  const bestaetigen = offen.filter((o) => o.vorschlag.jahr === jahr);
  bestaetigen.sort((a, b) => (b.dokument.datum || b.dokument.hinzugefuegt).localeCompare(a.dokument.datum || a.dokument.hinzugefuegt));
  return { jahr, kacheln, da, soll, prozent: soll ? Math.round(da / soll * 100) : 100, fehlt, bestaetigen, belege };
}

// ---------- Ausgabe ----------
export const eur = (c: number) => (c / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
const kommaBetrag = (c: number) => (c / 100).toFixed(2).replace(".", ",");
const tag = (iso: string | null) => iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : "";
/** Kurzer, stabiler Schlüssel (FNV-1a, 32 bit) – für Posten-Kennungen, kein Schutz. */
export function kurzSchluessel(s: string): string { let h = 0x811c9dc5; for (const ch of s) { h ^= ch.codePointAt(0)!; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0"); }
export function postenId(b: SteuerBeleg): string {
  const m = b.merkmal; return `fa-${b.dokument.id}-${kurzSchluessel([m.jahr, m.kategorie, m.cent ?? "", m.person ?? ""].join("|"))}`;
}
const dateiTeil = (s: string, n = 40) => s.normalize("NFC").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, "_").replace(/^[._]+|[._]+$/g, "").slice(0, n) || "Beleg";
/** Sprechender Name je Beleg: 2025-03-14_Arbeit-und-Pendeln_Fachbuch_42,90EUR.pdf */
export function belegName(b: SteuerBeleg, nr = 0): string {
  const k = kategorieVon(b.merkmal.kategorie)!;
  const endung = (b.dokument.name.match(/\.[A-Za-z0-9]{1,6}$/)?.[0] || "").toLowerCase();
  const datum = (b.dokument.datum || b.dokument.hinzugefuegt).slice(0, 10);
  const betrag = b.merkmal.cent ? `_${kommaBetrag(b.merkmal.cent)}EUR` : "";
  return `${nr ? String(nr).padStart(2, "0") + "_" : ""}${datum}_${dateiTeil(k.wort.replace(/&/g, "und"), 30)}_${dateiTeil(b.dokument.titel)}${betrag}${endung}`;
}

export type SteuerPerson = { id: string; name: string };
/** Werbungskosten-Feld für BookLedgerPro (Rückmeldung Sitzung F, 08.12.): aus Titel und Text, sonst ohne. */
export function unterartVon(b: SteuerBeleg): string | undefined {
  if (b.merkmal.kategorie !== "arbeit") return undefined;
  const t = `${b.dokument.titel} ${b.dokument.name} ${(b.dokument.text || "").slice(0, 3000)}`;
  const regeln: Array<[string, RegExp]> = [
    ["doppelt", /doppelte haushaltsführung|zweitwohnung/i], ["reisekosten", /reisekosten|dienstreise|hotel|übernachtung/i],
    ["wege", /monatskarte|jobticket|deutschlandticket|fahrtkosten|pendel|entfernungspauschale/i], ["homeoffice", /homeoffice|home-office|arbeitszimmer/i],
    ["fortbildung", /fortbildung|weiterbildung|seminar|kurs|lehrgang/i], ["gewerkschaft", /gewerkschaft|berufsverband/i],
    ["arbeitsmittel", /fachbuch|fachliteratur|arbeitsmittel|berufskleidung|laptop|computer|bürostuhl|schreibtisch/i],
  ];
  return regeln.find(([, r]) => r.test(t))?.[0];
}
/** Kommt über den Belegabruf in ELSTER (Lohn; Kranken-/Pflegeversicherung). */
export const kommtUeberElster = (b: SteuerBeleg) => b.merkmal.kategorie === "lohn" || (b.merkmal.kategorie === "vorsorge" && /kranken|pflege/i.test(b.dokument.titel));
const csvFeld = (v: string) => /[;"\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
/** Tabelle zum Ansehen: Semikolon, Komma-Dezimal, BOM für Tabellenprogramme. */
export function steuerCsv(mappe: SteuerMappe, personen: SteuerPerson[]): string {
  const name = (id?: string | null) => id ? personen.find((p) => p.id === id)?.name || "Person" : "Familie";
  // 2.28.125: zwei Spalten hinten dran – Art des Betrags (Rolle) und alle Beträge der Unterlage mit Rolle
  const kopf = ["Jahr", "Kategorie", "Fachbegriff", "Anlage", "Datum", "Titel", "Absender", "Person", "Betrag", "Beleg", "Betragsart", "Alle Beträge"];
  const zeilen = mappe.belege.map((b, i) => { const k = kategorieVon(b.merkmal.kategorie)!; return [String(mappe.jahr), k.wort, k.fach, k.anlage, tag(b.dokument.datum || b.dokument.hinzugefuegt), b.dokument.titel, b.merkmal.absender || "", name(b.merkmal.person), b.merkmal.cent != null ? kommaBetrag(b.merkmal.cent) : "", belegName(b, i + 1),
    merkmalRolle(b) ? rolleWort(merkmalRolle(b)!) : "", (b.dokument.betraege || []).map(betragText).join("; ")]; });
  return "﻿" + [kopf, ...zeilen].map((z) => z.map(csvFeld).join(";")).join("\r\n") + "\r\n";
}

export type SteuerPosten = { /** 2.28.125: Rolle des Betrags `cent` (z. B. "auszahlung", "lohnanteil") und alle Beträge der Unterlage mit Rolle – nur wenn bekannt */
  rolle?: string; betraege?: Array<{ rolle: string; cent: number; haupt?: true }>; id: string; datum: string; cent: number; richtung: SteuerRichtung; steuerart: string; anlage: string; unterart?: string; elster?: true; person: string; absender?: string; text: string; zuordnung: "privat-steuer"; beleg: { dokumentId: string; name: string; sha256?: string }; ersetzt?: string };
export type SteuermappeJson = {
  art: "steuermappe"; fassung: 1; quelle: "familienakte"; jahr: number; erstellt: string;
  personen: Array<{ id: string; rolle: "steuerpflichtig" | "person" | "familie"; name?: string }>;
  posten: SteuerPosten[];
  summen: Array<{ anlage: string; steuerart: string; richtung: SteuerRichtung; cent: number }>;
  anlagen: { mappePdf?: { name: string; sha256: string }; tabelle?: { name: string; sha256: string } };
  fehlt: Array<{ titel: string; steuerart: string; anlage: string; vorjahr?: true; elster?: true }>;
};
/** Übergabe-Format für BookLedgerPro (Plan 2026-12-08). Cent immer positiv, Richtung getrennt; gleiche `id` = derselbe Posten. */
export function steuermappeJson(mappe: SteuerMappe, personen: SteuerPerson[], ich: string | null, optionen: { erstellt?: string; sha256?: Record<string, string>; anlagen?: SteuermappeJson["anlagen"] } = {}): SteuermappeJson {
  const genutzt = [...new Set(mappe.belege.map((b) => b.merkmal.person || ""))];
  const nr = new Map<string, string>();
  const liste: SteuermappeJson["personen"] = [];
  for (const id of genutzt.sort((a, b) => (a === ich ? -1 : b === ich ? 1 : 0))) {
    const pid = `p${liste.length + 1}`; nr.set(id, pid);
    liste.push(id ? { id: pid, rolle: id === ich ? "steuerpflichtig" : "person", name: personen.find((p) => p.id === id)?.name } : { id: pid, rolle: "familie" });
  }
  const posten: SteuerPosten[] = mappe.belege.map((b, i) => {
    const k = kategorieVon(b.merkmal.kategorie)!; const id = postenId(b);
    const sha = optionen.sha256?.[b.dokument.id] || b.dokument.sha256 || undefined;
    const unterart = unterartVon(b);
    const rolle = merkmalRolle(b), betraege = (b.dokument.betraege || []).map((x) => ({ rolle: x.rolle, cent: x.cent, ...(x.haupt ? { haupt: true as const } : {}) }));
    return { id, datum: (b.dokument.datum || b.dokument.hinzugefuegt).slice(0, 10), cent: Math.abs(b.merkmal.cent || 0), ...(rolle ? { rolle } : {}), ...(betraege.length ? { betraege } : {}), richtung: k.richtung, steuerart: k.steuerart, anlage: k.anlage,
      ...(unterart ? { unterart } : {}), ...(kommtUeberElster(b) ? { elster: true as const } : {}),
      person: nr.get(b.merkmal.person || "")!, ...(b.merkmal.absender ? { absender: b.merkmal.absender } : {}), text: b.dokument.titel, zuordnung: "privat-steuer",
      beleg: { dokumentId: b.dokument.id, name: belegName(b, i + 1), ...(sha ? { sha256: sha } : {}) }, ...(b.merkmal.uebergeben && b.merkmal.uebergeben !== id ? { ersetzt: b.merkmal.uebergeben } : {}) };
  });
  const summen = new Map<string, { anlage: string; steuerart: string; richtung: SteuerRichtung; cent: number }>();
  for (const p of posten) { if (p.richtung === "info") continue; const key = `${p.anlage}|${p.steuerart}`; const s = summen.get(key) || { anlage: p.anlage, steuerart: p.steuerart, richtung: p.richtung, cent: 0 }; s.cent += p.cent; summen.set(key, s); }
  return { art: "steuermappe", fassung: 1, quelle: "familienakte", jahr: mappe.jahr, erstellt: optionen.erstellt || new Date().toISOString(), personen: liste, posten, summen: [...summen.values()], anlagen: optionen.anlagen || {},
    fehlt: mappe.fehlt.map((f) => { const k = kategorieVon(f.kategorie)!; return { titel: f.titel, steuerart: k.steuerart, anlage: k.anlage, ...(f.art === "vorjahr" ? { vorjahr: true as const } : {}), ...(f.art === "elster" ? { elster: true as const } : {}) }; }) };
}

/** Übersicht für die erste Seite der Mappen-PDF (Text, wird zu PDF gesetzt). */
export function uebersichtText(mappe: SteuerMappe, situation: SteuerSituation, personen: SteuerPerson[], heute = new Date()): string {
  const name = (id?: string | null) => id ? personen.find((p) => p.id === id)?.name || "Person" : "Familie";
  const z: string[] = [`Steuermappe ${mappe.jahr}`, `Erstellt am ${heute.toLocaleDateString("de-DE")} mit der Familienakte. Nur Vorbereitung, keine Steuerberatung.`, ""];
  const chips = situationChips(situation); if (chips.length) z.push(`Meine Situation: ${chips.join(", ")}`, "");
  z.push(`Stand: ${mappe.da} von ${mappe.soll} Punkten erledigt (${mappe.prozent} %) – „kommt über ELSTER“ zählt als erledigt`, "");
  let nr = 0;
  for (const k of mappe.kacheln) {
    if (!k.belege.length) continue;
    z.push(`${k.kategorie.wort} (${k.kategorie.fach}) – ${k.belege.length} ${k.belege.length === 1 ? "Beleg" : "Belege"}${k.cent ? ` – ${eur(k.cent)}` : ""}`);
    for (const b of k.belege) { nr++; z.push(`  ${String(nr).padStart(2, "0")}  ${tag(b.dokument.datum || b.dokument.hinzugefuegt)}  ${b.dokument.titel.slice(0, 46)} · ${name(b.merkmal.person)}${b.merkmal.cent != null ? ` · ${eur(b.merkmal.cent)}` : ""}`); }
    z.push("");
  }
  if (mappe.fehlt.length) { z.push("Fehlt noch:"); for (const f of mappe.fehlt) z.push(`  – ${f.titel}: ${f.kurz}`); z.push(""); }
  z.push("Belege aufbewahren – das Finanzamt fordert sie nur bei Bedarf an.");
  return z.join("\n");
}
