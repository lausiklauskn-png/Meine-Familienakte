// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/tresor.ts (Ausschnitt geld und bank). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
import { akteFuerAbgleich, akteNachAbgleichSchreiben, browserVault, createLocalFamilyRecord, createLocalFamilyRelation, readLocalDocumentFile, readLocalVaultData, saveLocalDocument } from "../klone/familienakte/app/local-vault.ts";
import { registerErneut } from "../anschluss.ts";
import { auszugVergleichen, type AuszugPruefung } from "./haushalt/auszug-zeilen.ts";
import { auszugText, schirmWorte, bonAnsicht, bonTeile, bonTexte, fotoKleiner, pdfZeilen, qrCodes, seitenWorte, textLesen, textGemerkt, textMerken, istBild, istPdf, leseLage, leseLageSetzen, pdfSeitenText, LESE_SPRACHEN, type LeseSprache } from "./text-lesen.ts";
import { aufnahmeTag, schirmeVerbinden, schirmLesen, type SchirmUmsatz } from "./haushalt/schirm.ts";
import { parseEuroToCents, formatEuro } from "../klone/bookledger/src/domain/money.js";
import { parseBankauszug, pruefeBankauszug } from "../klone/bookledger/src/domain/bankimport.js";
import { leseAuszugText } from "../klone/bookledger/src/domain/auszugText.js";
import { errateCsv, leseBankCsv, passtEinstellung, pruefeZuordnung, textAusBytes, istCsvText, umsatzSchluessel, DATUMSFORMEN } from "../klone/bookledger/src/domain/bankCsv.js";
import { xlsxZeilen } from "../klone/bookledger/src/domain/xlsxZeilen.js";
type Stand = Awaited<ReturnType<typeof readLocalVaultData>>;
const lebt = (r: { status: string }) => r.status !== "archiviert";

type Posten = { id: string; titel: string; cent: number; am: string; wofuer: string; bon: string | null; vomKonto: boolean };
const BON_BEREICH = "Einkäufe, Rechnungen & Garantien";
const geld = {
  euro: (cent: number) => formatEuro(cent),
  cent: (eingabe: string) => parseEuroToCents(eingabe),
  async posten(daten?: Stand): Promise<Posten[]> {
    const { records, relations } = daten || await readLocalVaultData(await browserVault());
    return records.filter((r) => r.recordType === "payment" && lebt(r) && (r.data as { portemonnaie?: boolean }).portemonnaie).map((r) => {
      const d = r.data as { title?: string; amountCents?: number; richtung?: string; am?: string; wofuer?: string; vomKonto?: boolean };
      return { id: r.id, titel: d.title || "", cent: (d.richtung === "rein" ? 1 : -1) * (d.amountCents || 0), am: d.am || r.createdAt.slice(0, 10), wofuer: d.wofuer || "", vomKonto: !!d.vomKonto,
        bon: relations.find((x) => x.fromType === "payment" && x.fromId === r.id && x.toType === "document")?.toId || null };
    }).sort((a, b) => a.am.localeCompare(b.am) || a.id.localeCompare(b.id));
  },
  async eintragen(e: { titel: string; cent: number; rein: boolean; wofuer: string; am: string; bon?: File | null; bonText?: string; vomKonto?: boolean }) {
    if (!Number.isInteger(e.cent) || e.cent <= 0) throw new Error("Bitte einen Betrag eintragen.");
    const h = await browserVault();
    let bon: string | null = null;
    if (e.bon) bon = (await saveLocalDocument(h, e.bon, { category: BON_BEREICH, documentDate: e.am, notes: `Bon aus dem Portemonnaie – ${formatEuro(e.cent)}${e.wofuer ? " · wofür: " + e.wofuer : ""}`, titel: `Bon ${e.titel}`.slice(0, 200), textAuszug: e.bonText || null })).id;
    const r = await createLocalFamilyRecord(h, { recordType: "payment", status: "aktiv", source: "Portemonnaie", notes: null,
      data: { title: e.titel.slice(0, 200), amountCents: e.cent, currency: "EUR", portemonnaie: true, richtung: e.rein ? "rein" : "raus", am: e.am, wofuer: e.wofuer.slice(0, 120), vomKonto: !!e.vomKonto } as never });
    if (bon) await createLocalFamilyRelation(h, { fromType: "payment", fromId: r.id, toType: "document", toId: bon, relationType: "Beleg", source: "Portemonnaie", notes: null });
    return { id: r.id, bon };
  },
  /** Posten herausnehmen: im Register „archiviert“ (nicht gelöscht); der Bon bleibt als Unterlage. */
  async entfernen(id: string) {
    const h = await browserVault(); await registerErneut(async () => { const { akte, revision } = await akteFuerAbgleich(h);
    const r = (akte as unknown as { records: Array<{ id: string; status: string; updatedAt: string }> }).records.find((x) => x.id === id); if (!r) return;
    r.status = "archiviert"; r.updatedAt = new Date().toISOString();
    await akteNachAbgleichSchreiben(h, akte, revision, "Posten herausgenommen", `${id}: im Portemonnaie herausgenommen (archiviert).`); });
  },
};
// Bank im Portemonnaie (0.8.0, Klaus 18.11.: zweites Fach neben dem Bargeld). Jedes Konto frei angelegt (Bank, Kontoname, IBAN freiwillig,
// Anfangssaldo, Verfahren); Konto = Datensatz `object` mit Merkmal `bankkonto`, Umsatz = `payment` mit Merkmal `bank`, der eingelesene
// Kontoauszug = Unterlage („Finanzen & Konten“) mit `payment → document „Kontoauszug“`. Lesen und Rechnen aus BookLedgerPro (Klon mit Pin):
// MT940/CAMT `bankimport.js`, CSV/Excel `bankCsv.js` + `xlsxZeilen.js`, PDF `auszugText.js`, Monatsdatei `portemonnaieImport.js`.
type Konto = { id: string; bank: string; name: string; iban: string; anfangCent: number; anfangAm: string; verfahren: string; csv: Record<string, unknown> | null; karten: string[] };
type Umsatz = { id: string; konto: string; am: string; cent: number; titel: string; gegen: string; zurKasse: boolean; auszug: string | null };
type Gelesen = { format: string | null; konto: string; saldoStartCent: number | null; saldoEndeCent: number | null; umsaetze: Array<{ valuta: string; buchung?: string; betragCent: number; richtung: string; zweck: string; gegen: string; unsicher?: boolean; grund?: string }>; saldoStimmt?: boolean; /** mehrere Lesarten der Kontostände gehen auf: fragen */ saldoFrage?: Array<{ saldoStartCent: number; saldoEndeCent: number }> | null; /** am Kontostand fehlt das Minus, nur so geht es auf */ saldoHergeleitet?: unknown; /** für die Antwort auf `saldoFrage` */ text?: string };
const VERFAHREN = ["hand", "csv", "camt", "mt940", "pdf", "excel"] as const;
async function registerAendern(id: string, aendern: (d: Record<string, unknown>) => void, was: string) {
  const h = await browserVault(); await registerErneut(async () => { const { akte, revision } = await akteFuerAbgleich(h);
  const r = (akte as unknown as { records: Array<{ id: string; data: Record<string, unknown>; updatedAt: string }> }).records.find((x) => x.id === id);
  if (!r) throw new Error("Nicht gefunden.");
  aendern(r.data); r.updatedAt = new Date().toISOString();
  await akteNachAbgleichSchreiben(h, akte, revision, was, `${id}: ${was}`); });
}
/** Nur die letzten vier Ziffern, nie eine ganze Kartennummer. */
const kartenLesen = (v: unknown): string[] => [...new Set((Array.isArray(v) ? v : String(v || "").split(/[,;\s]+/)).map((x) => String(x).replace(/\D/g, "").slice(-4)).filter((x) => x.length === 4))].slice(0, 12);
/** Kontoauszug als PDF (0.9.92): mit Zeilen und Spalten gelesen; geht die Rechnung so nicht auf, noch einmal wie bis 0.9.91. Es gilt die Lesart, die zu den Kontoständen passt. */
async function auszugPdf(datei: File): Promise<Gelesen | null> {
  const lies = (t: string): Gelesen | null => { if (!t) return null; const g = leseAuszugText(t) as unknown as Gelesen; /* beiden Kontoständen fehlt das Minus, nur so geht es auf: nie still sicher */ if (g.saldoHergeleitet && !(globalThis as { __hergeleitetAlt?: boolean }).__hergeleitetAlt /* nur Gegenprobe */) for (const u of g.umsaetze) { u.unsicher = true; u.grund ||= "Vorzeichen: Kontostand ohne Minus gedruckt"; } return { ...g, text: t }; }, wert = (g: Gelesen | null) => !g?.umsaetze.length ? -1 : (g.saldoStimmt ? 1e6 : 0) + g.umsaetze.filter((u) => u.betragCent !== null && u.betragCent !== undefined).length * 10 - g.umsaetze.filter((u) => u.unsicher).length;
  if ((globalThis as { __auszugAlt?: boolean }).__auszugAlt /* nur Gegenprobe */) return lies((await textLesen(datei)).text);
  let best = lies(await auszugText(datei)), fehler: unknown = null; if (best?.saldoStimmt) return best;
  for (const weg of [() => pdfZeilen(datei, 60), async () => (await textLesen(datei)).text]) { const g = await weg().then(lies).catch((e) => { fehler = e; return null; }); if (wert(g) > wert(best)) best = g; }
  if (!best && fehler) throw fehler; return best;
}
type NachrechnenAuszug = { dok: string; name: string; konto: string; von: string; bis: string; saldoEndeCent: number | null; pruefung: AuszugPruefung; umsaetze: Gelesen["umsaetze"] };
const bank = {
  VERFAHREN,
  /** Der Nutzer hat gesagt, welcher Kontostand stimmt: mit dieser Antwort noch einmal rechnen. */
  auszugAntwort(text: string, antwort: { startCent: number; endeCent: number }) { const g = { ...(leseAuszugText(text, antwort) as unknown as Gelesen), text }; return { gelesen: g, pruef: pruefeBankauszug(g) }; },
  /** „Auszüge nachrechnen“ (0.9.92, Fund von Klaus): schon eingelesene Kontoauszüge mit dem heutigen Leser noch einmal lesen und mit den Umsätzen daraus vergleichen. Ändert nichts. */
  async auszuegePruefen(stand?: (i: number, n: number) => void, abbruch?: () => boolean): Promise<{ auszuege: NachrechnenAuszug[]; gelesen: number; offen: number }> {
    const h = await browserVault(), { records, relations, documents } = await readLocalVaultData(h), konten = new Map((await this.konten()).map((k) => [k.id, k])), je = new Map<string, typeof records>();
    for (const x of relations) { if (x.fromType !== "payment" || x.toType !== "document" || x.relationType !== "Kontoauszug") continue; const r = records.find((y) => y.id === x.fromId); if (r && lebt(r) && (r.data as { bank?: boolean }).bank) je.set(x.toId, [...(je.get(x.toId) || []), r]); }
    const aus: NachrechnenAuszug[] = []; let gelesen = 0, offen = 0, i = 0;
    for (const [dok, l] of je) { if (abbruch?.()) break; stand?.(++i, je.size); const d = documents.find((x) => x.id === dok && !x.aussortiert), konto = konten.get(String((l[0].data as { konto?: string }).konto || "")); if (!d || !konto) { offen++; continue; }
      try { const r = await this.lesen(await readLocalDocumentFile(h, dok), konto), g = r.gelesen || (r.tabelle?.gemerkt ? this.tabelleLesen(r.tabelle.eingabe, r.tabelle.einstellung).gelesen : null); if (!g?.umsaetze.length) { offen++; continue; } gelesen++;
        const p = auszugVergleichen(l.map((x) => { const e = x.data as Record<string, unknown>; return { id: x.id, am: String(e.gebucht || e.am || ""), cent: (e.richtung === "rein" ? 1 : -1) * (Number(e.amountCents) || 0), titel: String(e.title || ""), gegen: String(e.bankText || e.bankGegen || e.gegen || ""), fest: !!e.paar }; }), g), tage = g.umsaetze.map((u) => u.buchung || u.valuta).filter(Boolean).sort();
        if (p.vorschlaege.length || p.fehlen) aus.push({ dok, name: d.titel || d.originalName, konto: konto.id, von: tage[0] || "", bis: tage[tage.length - 1] || "", saldoEndeCent: g.saldoEndeCent, pruefung: p, umsaetze: g.umsaetze }); } catch { offen++; } }
    return { auszuege: aus, gelesen, offen };
  },
  async konten(): Promise<Konto[]> {
    const { records } = await readLocalVaultData(await browserVault());
    return records.filter((r) => r.recordType === "object" && lebt(r) && (r.data as { bankkonto?: boolean }).bankkonto).map((r) => {
      const d = r.data as Record<string, unknown>;
      return { id: r.id, bank: String(d.bank || ""), name: String(d.kontoname || ""), iban: String(d.iban || ""), anfangCent: Number(d.anfangCent) || 0,
        anfangAm: String(d.anfangAm || r.createdAt.slice(0, 10)), verfahren: String(d.verfahren || "hand"), csv: (d.csv as Record<string, unknown>) || null, karten: kartenLesen(d.karten) };
    }).sort((a, b) => a.id.localeCompare(b.id));
  },
  async kontoAnlegen(e: { bank: string; name: string; iban?: string; anfangCent?: number; anfangAm?: string; verfahren?: string; karten?: string }) {
    const bankName = e.bank.trim(), name = e.name.trim() || (bankName ? "Girokonto" : "");
    if (!name) throw new Error("Bitte dem Konto einen Namen geben, ein Kürzel reicht.");
    const iban = (e.iban || "").replace(/\s/g, "").toUpperCase();
    const r = await createLocalFamilyRecord(await browserVault(), { recordType: "object", status: "aktiv", source: "Portemonnaie", notes: null,
      data: { title: [bankName, name].filter(Boolean).join(" · ").slice(0, 200), bankkonto: true, bank: bankName.slice(0, 80), kontoname: name.slice(0, 80), iban: iban.slice(0, 34),
        anfangCent: Number.isInteger(e.anfangCent) ? e.anfangCent : 0, anfangAm: e.anfangAm || new Date().toISOString().slice(0, 10),
        verfahren: (VERFAHREN as readonly string[]).includes(e.verfahren || "") ? e.verfahren : "hand", csv: null, ...(kartenLesen(e.karten).length ? { karten: kartenLesen(e.karten) } : {}) } as never });
    return r.id;
  },
  async kontoAendern(id: string, teil: Partial<{ bank: string; name: string; iban: string; anfangCent: number; verfahren: string; csv: Record<string, unknown> | null; karten: string }>) {
    await registerAendern(id, (d) => {
      if (teil.bank != null) d.bank = teil.bank.trim().slice(0, 80);
      if (teil.name != null) d.kontoname = teil.name.trim().slice(0, 80);
      if (teil.bank != null || teil.name != null) d.title = [d.bank, d.kontoname].filter(Boolean).join(" · ");
      if (teil.karten != null) d.karten = kartenLesen(teil.karten);
      if (teil.iban != null) d.iban = teil.iban.replace(/\s/g, "").toUpperCase().slice(0, 34);
      if (teil.anfangCent != null) d.anfangCent = teil.anfangCent;
      if (teil.verfahren != null && (VERFAHREN as readonly string[]).includes(teil.verfahren)) d.verfahren = teil.verfahren;
      if (teil.csv !== undefined) d.csv = teil.csv;
    }, "Bankkonto geändert");
  },
  /** Konto herausnehmen: im Register „archiviert“ (nicht gelöscht); seine Umsätze und Kontoauszüge bleiben, wie sie sind. */
  async kontoEntfernen(id: string) {
    const h = await browserVault(); await registerErneut(async () => { const { akte, revision } = await akteFuerAbgleich(h);
    const r = (akte as unknown as { records: Array<{ id: string; status: string; updatedAt: string; data: { bankkonto?: boolean } }> }).records.find((x) => x.id === id);
    if (!r || !r.data?.bankkonto) throw new Error("Konto nicht gefunden.");
    r.status = "archiviert"; r.updatedAt = new Date().toISOString();
    await akteNachAbgleichSchreiben(h, akte, revision, "Bankkonto herausgenommen", `${id}: im Portemonnaie herausgenommen (archiviert), Umsätze bleiben.`); });
  },
  async umsaetze(): Promise<Umsatz[]> {
    const { records, relations } = await readLocalVaultData(await browserVault());
    return records.filter((r) => r.recordType === "payment" && lebt(r) && (r.data as { bank?: boolean }).bank).map((r) => {
      const d = r.data as Record<string, unknown>;
      return { id: r.id, konto: String(d.konto || ""), am: String(d.am || r.createdAt.slice(0, 10)), cent: (d.richtung === "rein" ? 1 : -1) * (Number(d.amountCents) || 0),
        titel: String(d.title || ""), gegen: String(d.gegen || ""), zurKasse: !!d.zurKasse,
        auszug: relations.find((x) => x.fromType === "payment" && x.fromId === r.id && x.toType === "document")?.toId || null };
    }).sort((a, b) => a.am.localeCompare(b.am) || a.id.localeCompare(b.id));
  },
  async eintragen(kontoId: string, e: { titel: string; cent: number; rein: boolean; am: string; gegen?: string; zurKasse?: boolean }) {
    if (!Number.isInteger(e.cent) || e.cent <= 0) throw new Error("Bitte einen Betrag eintragen.");
    const r = await createLocalFamilyRecord(await browserVault(), { recordType: "payment", status: "aktiv", source: "Portemonnaie", notes: null,
      data: { title: e.titel.slice(0, 200), amountCents: e.cent, currency: "EUR", bank: true, konto: kontoId, richtung: e.rein ? "rein" : "raus", am: e.am,
        gegen: (e.gegen || "").slice(0, 120), zurKasse: !!e.zurKasse, schluessel: umsatzSchluessel({ buchung: e.am, betragCent: e.cent, richtung: e.rein ? "einnahme" : "ausgabe", zweck: e.titel }, kontoId) } as never });
    return r.id;
  },
  async zurKasse(id: string, an: boolean) { await registerAendern(id, (d) => { d.zurKasse = an; }, an ? "Umsatz als Barabhebung markiert" : "Barabhebung aufgehoben"); },
  /** Datei lesen, noch nichts übernehmen. Ergebnis: Auszug (MT940/CAMT), Tabelle (CSV/Excel, mit Zuordnung) oder PDF-Vorschlag. */
  async lesen(datei: File, konto: Konto | null): Promise<{ art: "auszug" | "tabelle" | "pdf" | "leer"; gelesen?: Gelesen; pruef?: ReturnType<typeof pruefeBankauszug>; tabelle?: { eingabe: string | string[][]; einstellung: Record<string, unknown>; kopf: string[]; beispiele: string[][]; gemerkt: boolean } }> {
    const bytes = new Uint8Array(await datei.arrayBuffer());
    const tabelle = (eingabe: string | string[][]) => {
      const g = errateCsv(eingabe) as { einstellung: Record<string, unknown>; kopf: string[]; beispiele: string[][] };
      const gemerkt = !!konto?.csv && passtEinstellung(konto.csv, eingabe);
      return { art: "tabelle" as const, tabelle: { eingabe, einstellung: gemerkt ? structuredClone(konto!.csv!) : g.einstellung, kopf: g.kopf, beispiele: g.beispiele, gemerkt } };
    };
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) return tabelle((await xlsxZeilen(bytes)).zeilen);
    if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Error("Alte Excel-Datei (.xls): bitte in Excel als .xlsx oder CSV speichern.");
    if (istPdf(datei)) {
      const g = await auszugPdf(datei);
      if (!g || !g.umsaetze.length) return { art: "leer" };
      return { art: "pdf", gelesen: g, pruef: pruefeBankauszug(g) };
    }
    const text = textAusBytes(bytes), g = parseBankauszug(text) as Gelesen;
    if (g.format === "MT940" || g.format === "CAMT") return { art: "auszug", gelesen: g, pruef: pruefeBankauszug(g) };
    if (istCsvText(text)) return tabelle(text);
    return { art: "leer" };
  },
  /** Bildschirmfotos der Bank-App (0.9.92): nur ein Vorschlag, gelesen auf dem Gerät. Ein Bild, das sich nicht lesen lässt, hält die anderen nicht auf. */
  async fotosLesen(dateien: File[], schritt?: (nr: number, von: number) => void): Promise<{ zeilen: SchirmUmsatz[]; leer: number }> {
    const jetzt = new Date(), heute = `${jetzt.getFullYear()}-${String(jetzt.getMonth() + 1).padStart(2, "0")}-${String(jetzt.getDate()).padStart(2, "0")}`, bilder: SchirmUmsatz[][] = []; let leer = 0;
    for (const [i, f] of dateien.entries()) { schritt?.(i + 1, dateien.length); const l = await schirmWorte(f).then((b) => schirmLesen({ ...b, ...aufnahmeTag(f.name, f.lastModified, heute) })).catch(() => []); if (l.length) bilder.push(l); else leer++; }
    return { zeilen: schirmeVerbinden(bilder), leer };
  },
  tabelleLesen(eingabe: string | string[][], einstellung: Record<string, unknown>) {
    const g = leseBankCsv(eingabe, einstellung) as Gelesen & { fehler: string[]; uebersprungen: unknown[] };
    return { gelesen: g, pruef: pruefeBankauszug({ ...g, format: "CSV" }), fehler: pruefeZuordnung(einstellung) as string[] };
  },
  DATUMSFORMEN: DATUMSFORMEN as string[],
};
export { bank, geld };
