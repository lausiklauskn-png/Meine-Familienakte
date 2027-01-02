// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt.ts (bis auf die benannten Ersetzungen gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
// Haushaltsbuch im Portemonnaie (Runde 1, 0.9.69, Klaus 24.12.2026): Anbindung an den Tresor. Gerechnet wird in src/haushalt/ (rein, ohne App-Namen).
//  - Buchungen bleiben, was sie seit 0.7.0/0.8.0 sind: Datensätze `payment` (Merkmal `portemonnaie` = Bargeld, `bank` = Konto). Neu und freiwillig am Datensatz:
//    `fach`, `stand` (vorgemerkt/bestaetigt), `regel`, `vielleicht`, `gebucht` (Buchungstag der Bank), `paar` (beide Hälften einer Abhebung). Alles aus älteren Fassungen gilt unverändert weiter.
//  - Fächer, Gelerntes, Regelmäßiges, eingegebene Stände: EIN Datensatz `object` mit Merkmal `haushaltsbuch` – damit im Backup.
//  - Jede Änderung ist ein einziges Schreiben des Registers (ganz oder gar nicht), nacheinander unter der Sperre der Hülle.
import { akteFuerAbgleich, browserVault, fileChecksum, listLocalDocuments, readLocalDocumentFile, readLocalVaultData, saveLocalDocument } from "../klone/familienakte/app/local-vault.ts";
import { akteNachAbgleichSchreiben } from "./nachsehen.ts";
import { createFamilyRecord, nextFamilyRecordId, type FamilyRecordType } from "../klone/familienakte/lib/family-data-model.ts";
import { formatEuro } from "../klone/bookledger/src/domain/money.js";
import { baueMonatsdatei, monatsdateiName } from "../klone/bookledger/src/domain/portemonnaieImport.js";
import { umsatzSchluessel } from "../klone/bookledger/src/domain/bankCsv.js";
import { antworten, frageLesen, verwandte, zeitWahl, type Antwort, type Gefragt, type Zeitraum } from "./haushalt/frage.ts";
import { BAR, FAECHER_START, abgleichen, erwartet, erzeugen, fachZiel, istTag, jeMonat, letzterTag, monatPlus, monatVon, monatsBlick, neueZeilen, nichtZugeordnet, regelAb, standAm, tageZwischen, tagPlus, type Anker, type Buchung, type Fach, type Regel, type Stand, type Takt } from "./haushalt/rechnen.ts";
import { fachFuer, ladenSchluessel } from "./haushalt/regeln.ts";
import { bonAuswerten, bonKlar, bonVerdacht, stapelVerdacht, type Bon } from "./haushalt/bon.ts";
import { artikelLesen, artikelName, artikelRest, besteLesung, artikelSchluessel, stueckpreis, waren, type Artikel } from "./haushalt/artikel.ts";
import { blaetterTeilen, type Blatt } from "./haushalt/blatt.ts";
import { bonLage, bonZeilen, verlesen, type BonZeile, type SicherWort } from "./haushalt/lage.ts";
import { AN, firmaCent, gelernteFirma, ware } from "./haushalt/firma.ts";
import type { BonAnsicht } from "./text-lesen.ts";
import { merkOeffnen, merkZugriff } from "./merk-db.ts";
import { istFrei, RUHE, wennFrei } from "./rettung.ts";
export const BONS_DB = "PrivateAkteBons1";
/** Zuletzt vergebene Nummer eines gemerkten Fotos: zwei auf einmal gewählte bekamen bis 0.9.80 selten (1 von 1000) dieselbe, das zweite überschrieb das erste. `add` überschreibt nie, auch nicht aus einem zweiten Fenster. */
let bonNr = 0;
import { meldungLesen, nochmal, zurMeldung, type Roh } from "./haushalt/meldung.ts";
import { gleicherName } from "./haushalt/schirm.ts";
import { auszugVergleichen } from "./haushalt/auszug-zeilen.ts";
import { bonMitCode, codeLesen } from "./haushalt/code.ts";
import { merken as heftMerken, mischen, zwillinge, type Heft } from "./haushalt/gleich.ts";
import { aendertHier, anwenden, buchAufheben, buchBild, buchHolen, flachAus, gidFehlt, gidSetzen, neuanfangZurueck, neueGid, registerFremd, spurFehlt, spurVon, type Vorher } from "./haushalt/gleich-akte.ts";

type Satz = { id: string; recordType: string; status: string; createdAt: string; updatedAt: string; source?: string | null; data: Record<string, unknown> };
type Bezug = { id: string; fromType: string; fromId: string; toType: string; toId: string; relationType: string; source: string | null; notes: string | null; createdAt: string };
type Akte = { records: Satz[]; relations: Bezug[]; sequences: never };
export type Buch = { id: string | null; faecher: Fach[]; gelernt: Record<string, string>; regelmaessig: Regel[]; weg: string[]; anker: Record<string, Anker[]>; start: { am: string; zeit: string } | null; gesehen: Record<string, string>;
  /** Gelesene Bons, zu denen noch eine Frage offen ist (0.9.70). Schlüssel: Unterlage, im Stapel „Unterlage#Nummer“. */ offen: Record<string, Offen>; /** So nennt der Nutzer eine Ware: Name vom Bon → sein Name */ namen: Record<string, string>;
  /** Bon und Einkaufsliste (0.9.77): „Name auf dem Bon|Zeile der Liste“ → ja oder nein */ liste: Record<string, string>;
  /** Privat und Firma (0.9.80): `an` = 1, wenn getrennt wird; `w:<Ware>` = 1, was beim letzten Mal Firma war */ firma: Record<string, string>;
  /** Haushaltsbücher, die beim Verbinden ersetzt wurden, das jüngste vorn (0.9.83) */ vorher?: Vorher[] };
type Offen = { bon: Bon; titel: string; grund: string; artikel: Artikel[]; seite: number; teil?: number };
type KontoKurz = { id: string; bank: string; name: string; iban: string; anfangCent: number; anfangAm: string; /** Endnummern der Karten, die auf dieses Konto gehen */ karten?: string[] };
type AuszugWerte = { amountCents: unknown; richtung: unknown; schluessel: unknown; vielleicht: unknown };
export type AuszugRueck = { posten: Array<{ id: string; vor: AuszugWerte; nach: AuszugWerte }>; anker: Array<{ konto: string; zeit: string; am: string; cent: number }> };
type Zeile = { valuta: string; buchung?: string; betragCent: number; richtung: string; zweck: string; gegen: string };
type Lesung = { buch: Buch; konten: KontoKurz[]; echte: Einkauf[]; alle: Einkauf[]; heute: string; /** nur dieses Konto (oder Bargeld) */ nur?: string };
export type Frage = { art: "bon"; id: string; titel: string; bon: Bon; grund: string; seite: number; teil?: number } | { art: "doppelt"; id: string; andere: string; titel: string; anderer: string; cent: number; am: string };

const BON_BEREICH = "Einkäufe, Rechnungen & Garantien", KONTO_BEREICH = "Finanzen & Konten";
const BAR_WORT = /bargeld|barauszahlung|bargeldauszahlung|geldautomat|barabhebung|auszahlung ga|^ga |\bga\b/i;
const text = (v: unknown, n = 200) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
/** Heute nach der Uhr des Geräts, nicht nach Weltzeit (nachts um halb eins ist schon der neue Tag). */
export const heuteTag = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** „1.250,00“, „-80“, „−80,00 €“, „1250“ → Cent mit Vorzeichen, sonst null. */
export function centLesen(eingabe: string): number | null {
  const t = String(eingabe || "").replace(/€|eur(?:o)?/gi, "").replace(/[−–]/g, "-").replace(/\s/g, ""), neg = t.startsWith("-"), z = t.replace(/^[-+]/, "");
  if (!/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(z) && !/^\d{1,9}(?:[.,]\d{1,2})?$/.test(z)) return null;
  // „1.200“ sind zwölfhundert, „12.50“ sind zwölf fünfzig (parseEuroToCents läse „1.200“ als 1,20)
  const c = Math.round(Number(/^\d+\.\d{1,2}$/.test(z) ? z : z.replace(/\./g, "").replace(",", ".")) * 100); return Number.isSafeInteger(c) ? (neg ? -c : c) : null;
}

const leeresBuch = (): Buch => ({ id: null, faecher: FAECHER_START.map((f) => ({ ...f })), gelernt: {}, regelmaessig: [], weg: [], anker: {}, start: null, gesehen: {}, offen: {}, namen: {}, liste: {}, firma: {} });
const lebt = (r: Satz) => r.status !== "archiviert";
function buchAus(records: Satz[]): Buch {
  const r = records.find((x) => x.recordType === "object" && lebt(x) && x.data.haushaltsbuch), b = leeresBuch(); if (!r) return b;
  const d = structuredClone(r.data) as Partial<Buch>;
  return { id: r.id, faecher: Array.isArray(d.faecher) && d.faecher.length ? d.faecher : b.faecher, gelernt: d.gelernt || {}, regelmaessig: d.regelmaessig || [], weg: d.weg || [], anker: d.anker || {}, start: d.start || null, gesehen: d.gesehen || {}, offen: d.offen || {}, namen: d.namen || {}, liste: d.liste || {}, firma: d.firma || {}, ...(d.vorher?.length ? { vorher: d.vorher } : {}) };
}
const buchDaten = (b: Buch) => ({ title: "Haushaltsbuch", haushaltsbuch: true, faecher: b.faecher, gelernt: b.gelernt, regelmaessig: b.regelmaessig, weg: b.weg, anker: b.anker, start: b.start, gesehen: b.gesehen, offen: b.offen, namen: b.namen, ...(Object.keys(b.liste).length ? { liste: b.liste } : {}), ...(Object.keys(b.firma).length ? { firma: b.firma } : {}), ...(b.vorher?.length ? { vorher: b.vorher } : {}) });
/** Buchung mit dem, was auf dem Bon stand. `teil`/`seite`: der wievielte Bon in einem Stapel. */
export type Einkauf = Buchung & { artikel?: Artikel[]; seite?: number; teil?: number; /** von der Bank-App gemeldet */ meldung?: boolean; /** Der Bon liegt auf dem anderen Gerät */ bonFern?: boolean; /** von Hand mit dem Papier verglichen */ geprueft?: boolean; /** ganze Ausgabe für die Firma, wenn sie keine Artikel hat */ firma?: boolean; /** verbindet beide Hälften einer Umbuchung */ paar?: string };
/** Zu welchem Konto gehört die Karte auf dem Bon? Bei einem einzigen Konto immer dieses. */
export const kontoFuer = (konten: KontoKurz[], karte?: string): string | null => (konten.length === 1 ? konten[0].id : (karte && konten.filter((k) => k.karten?.includes(karte)).map((k) => k.id)[0]) || null);
const fotoMarke = (id: number) => `foto:${id}`;
/** So viele Tage wartet ein Bon vom anderen Gerät auf seine Buchung, danach wird gefragt. */
const DORT_TAGE = 7;
const mitBon = (b: Einkauf) => !!(b.bon || b.bonFern);
const teilVon = (k: string) => { const i = k.lastIndexOf("#"); return i < 0 ? { dok: k, teil: undefined } : { dok: k.slice(0, i), teil: Number(k.slice(i + 1)) || undefined }; };
const alsArtikel = (l: unknown): Artikel[] => (Array.isArray(l) ? l : []).slice(0, 200).map((x) => ({ n: text(x?.n, 80) || "Ohne Namen", a: Number(x?.a) > 0 ? Math.round(Number(x.a) * 1000) / 1000 : 1, c: Math.round(Number(x?.c)) || 0, ...(Number(x?.m) > 0 ? { m: Number(x.m), e: text(x.e, 10) } : {}), ...(x?.x ? { x: 1 as const } : {}), ...(x?.f === 1 || x?.f === 2 ? { f: x.f as 1 | 2 } : {}) }));
function buchungenAus(records: Satz[], relations: Bezug[], konten: ReadonlySet<string>): Einkauf[] {
  const beleg = new Map<string, string>(), auszug = new Map<string, string>();
  for (const x of relations) if (x.fromType === "payment" && x.toType === "document") (x.relationType === "Kontoauszug" ? auszug : beleg).set(x.fromId, x.toId);
  return records.filter((r) => r.recordType === "payment" && lebt(r) && (r.data.portemonnaie || (r.data.bank && konten.has(String(r.data.konto || ""))))).map((r) => {
    const d = r.data, bank = !!d.bank;
    return { id: r.id, wo: bank ? String(d.konto) : BAR, am: String(d.am || r.createdAt.slice(0, 10)), cent: (d.richtung === "rein" ? 1 : -1) * (Number(d.amountCents) || 0), titel: String(d.title || ""), gegen: String(d.gegen || ""),
      angelegt: String(d.eingang || r.createdAt), stand: ((d.stand as Stand) || (r.source === "Kontoauszug" ? "bestaetigt" : "")) as Stand, umbuchung: bank ? !!d.zurKasse : !!d.vomKonto, fach: (d.fach as string) || undefined, wofuer: String(d.wofuer || ""),
      bon: beleg.get(r.id) || null, auszug: auszug.get(r.id) || null, gebucht: (d.gebucht as string) || undefined, regel: (d.regel as string) || undefined, vielleicht: (d.vielleicht as string) || undefined,
      ...(Array.isArray(d.artikel) ? { artikel: d.artikel as Artikel[] } : {}), ...(d.meldung || d.gemeldet !== undefined ? { meldung: true } : {}), ...(d.bonFern ? { bonFern: true } : {}), ...(d.geprueft ? { geprueft: true } : {}), ...(d.firma ? { firma: true } : {}), ...(d.paar ? { paar: String(d.paar) } : {}), ...(d.seite ? { seite: Number(d.seite) } : {}), ...(d.teil ? { teil: Number(d.teil) } : {}) };
  }).sort((a, b) => a.am.localeCompare(b.am) || a.angelegt.localeCompare(b.angelegt));
}
export const fachVon = (buch: Buch) => (b: Buchung) => b.fach || fachFuer(`${b.gegen} ${b.titel} ${b.wofuer || ""}`, buch.gelernt);

export function haushaltBauen(o: { sperre: <T>(v: () => Promise<T>) => Promise<T>; registerErneut: <T>(v: () => Promise<T>) => Promise<T>; konten: () => Promise<KontoKurz[]>; textLesen: (f: File) => Promise<{ text?: string | null }>; /** Textebene eines PDF in Zeilen, sonst leer */ pdfZeilen: (f: File) => Promise<string>;
  /** Wörter mit Lage je Seite */ seitenWorte: (f: File, schritt?: (seite: number, von: number) => void) => Promise<Blatt[]>; qrCodes: (f: File, seite?: number, hoechstens?: number) => Promise<string[]>; /** Bon zum Prüfen: Bild und Wörter mit Lage */ bonAnsicht: (f: File, seite?: number, ganz?: boolean, rund?: (t: string) => boolean) => Promise<BonAnsicht>; /** Ein Bon auf mehreren Fotos: zusammengesetzt, dazu ein PDF mit allen Fotos */ bonTeile: (f: File[], rund: (t: string) => boolean) => Promise<BonAnsicht & { datei: File }>; fotoKleiner: (f: File) => Promise<File>; /** Wie nah stehen diese Namen der Frage dem Sinn nach (0.9.83)? null = kein Sprachmodell auf dem Gerät. Lädt nie etwas herunter. */ bedeutung?: (frage: string, texte: string[]) => Promise<Array<number | null> | null>; /** Bon als Bild, gerade gezogen und geputzt: eine oder mehrere Lesungen */ bonTexte: (f: File, fertig: (t: string) => boolean) => Promise<string[]> }) {
  const ansichten = new Map<string, Promise<{ bild: Blob; breite: number; hoehe: number; zeilen: BonZeile[] }>>(), zeilenGemerkt = new Map<string, string>(), keinBon = new Set<string>(); // je Unterlage einmal je Sitzung
  type Hilfe = { akte: Akte; buch: Buch; jetzt: string; neu: (art: FamilyRecordType, data: Record<string, unknown>, source: string) => Satz; satz: (id: string) => Satz; verknuepfen: (von: string, dok: string, wort: string) => void; buchungen: () => Einkauf[] };
  /** Nur lesen, mit derselben Geduld wie beim Schreiben: entsteht das Verzeichnis gerade, kommt es gleich. */
  const akteLesen = () => o.registerErneut(async () => akteFuerAbgleich(await browserVault()));
  /** Ein Schreiben für die ganze Änderung: gelingt es nicht, ist nichts geändert. */
  const schreiben = <T>(was: string, tun: (h: Hilfe) => T): Promise<T> => o.sperre(async () => {
    const h = await browserVault();
    return o.registerErneut(async () => {
      const { akte: roh, revision } = await akteFuerAbgleich(h), akte = roh as unknown as Akte, buch = buchAus(akte.records), vorher = JSON.stringify(buchDaten(buch)), jetzt = new Date().toISOString();
      const neu: Hilfe["neu"] = (art, data, source) => { const n = nextFamilyRecordId(art, akte.sequences as never); akte.sequences = n.sequences as never; const r = createFamilyRecord({ id: n.id, recordType: art, status: "aktiv" as never, source, notes: null, data: (art === "payment" && !data.gid ? { ...data, gid: neueGid() } : data) as never, now: jetzt }) as unknown as Satz; akte.records.push(r); return r; };
      const satz = (id: string) => { const r = akte.records.find((x) => x.id === id && lebt(x)); if (!r) throw new Error("Diese Buchung gibt es nicht mehr."); r.updatedAt = jetzt; return r; };
      const verknuepfen = (von: string, dok: string, wort: string) => { if (akte.relations.some((x) => x.fromId === von && x.toId === dok && x.relationType === wort)) return; akte.relations.push({ id: crypto.randomUUID(), fromType: "payment", fromId: von, toType: "document", toId: dok, relationType: wort, source: "Portemonnaie", notes: null, createdAt: jetzt }); };
      const buchungen = () => buchungenAus(akte.records, akte.relations, new Set(akte.records.filter((r) => r.recordType === "object" && lebt(r) && r.data.bankkonto).map((r) => r.id)));
      const erg = tun({ akte, buch, jetzt, neu, satz, verknuepfen, buchungen });
      if (JSON.stringify(buchDaten(buch)) !== vorher) { const r = buch.id ? akte.records.find((x) => x.id === buch.id) : null; if (r) { r.data = buchDaten(buch); r.updatedAt = jetzt; } else neu("object", buchDaten(buch), "Portemonnaie"); }
      await akteNachAbgleichSchreiben(h, roh, revision, was, `Portemonnaie: ${was}.`);
      return erg;
    });
  });
  const leerMachen = ({ akte, buch, jetzt }: Hilfe) => {
    const ids = akte.records.filter((r) => lebt(r) && ((r.recordType === "payment" && (r.data.portemonnaie || r.data.bank)) || (r.recordType === "object" && r.data.bankkonto))).map((r) => r.id);
    for (const r of akte.records) if (ids.includes(r.id)) { r.status = "archiviert"; r.updatedAt = jetzt; }
    const alt = { regelmaessig: buch.regelmaessig, weg: buch.weg, anker: buch.anker, start: buch.start, gesehen: buch.gesehen, offen: buch.offen };
    Object.assign(buch, { regelmaessig: [], weg: [], anker: {}, start: null, gesehen: {}, offen: {} }); return { ids, alt };
  };
  const kontoDaten = (e: { bank: string; name: string }) => ({ title: `${e.bank} · ${e.name}`, bankkonto: true, bank: e.bank, kontoname: e.name, iban: "", anfangCent: 0, anfangAm: heuteTag(), verfahren: "hand", csv: null });
  const zahlung = (e: { wo: string; cent: number; titel: string; am: string; fach?: string; wofuer?: string; stand?: Stand; gegen?: string; umbuchung?: boolean; regel?: string; paar?: string }) => {
    if (!Number.isInteger(e.cent) || !e.cent) throw new Error("Bitte einen Betrag eintragen."); if (!istTag(e.am)) throw new Error("Bitte einen gültigen Tag eintragen.");
    const d: Record<string, unknown> = { title: text(e.titel) || (e.cent > 0 ? "Einnahme" : "Ausgabe"), amountCents: Math.abs(e.cent), currency: "EUR", richtung: e.cent > 0 ? "rein" : "raus", am: e.am };
    if (e.wo === BAR) Object.assign(d, { portemonnaie: true, wofuer: text(e.wofuer, 120), vomKonto: !!e.umbuchung }); else Object.assign(d, { bank: true, konto: e.wo, gegen: text(e.gegen, 120), wofuer: text(e.wofuer, 120), zurKasse: !!e.umbuchung });
    if (e.fach) d.fach = e.fach; if (e.stand) d.stand = e.stand; if (e.regel) d.regel = e.regel; if (e.paar) d.paar = e.paar; return d;
  };
  /** Von Hand oder per Bon eingetragen, was „Regelmäßig“ schon (oder gleich) rechnet: ersetzt die geschätzte Buchung, statt dazuzukommen. */
  const regelZu = (h: Pick<Hilfe, "buch" | "buchungen">, e: { wo: string; cent: number; titel: string; am: string }) => {
    const p = abgleichen([{ am: e.am, cent: e.cent, titel: e.titel, gegen: "" }], erzeugen(h.buch.regelmaessig.filter((r) => r.wo === e.wo), h.buchungen(), new Set(h.buch.weg), tagPlus(heuteTag(), 10)))[0]; return p?.sicher ? p.buchung.slice(6) : undefined;
  };
  /** Die andere Hälfte einer Abhebung (Konto ↔ Bargeld). */
  const haelfte = (akte: Akte, r: Satz) => (r.data.paar ? akte.records.find((x) => x !== r && lebt(x) && x.data.paar === r.data.paar) : undefined);
  const dateiVon = async (id: string) => { const x = await readLocalDocumentFile(await browserVault(), id); return (x as unknown as { file?: File }).file || (x as unknown as File); };
  /** Text einer Unterlage mit Zeilen: der gespeicherte Text eines PDF hat keine. */
  /** Die Buchung dazu ist schon da (gleicher Betrag, gleicher Tag, Bon auf dem anderen Gerät), nur die Verknüpfung fehlt noch. */
  const wartetNoch = (l: Lesung, t: string) => { const b = bonAuswerten(t, l.heute); return b.cent !== null && l.echte.some((x) => x.bonFern && !x.bon && x.cent === -b.cent! && x.am === b.tag); };
  /** Genau diese Datei liegt schon in der Akte (vom anderen Gerät, oder früher abgelehnt): dann gilt sie. Bis 0.9.82 brach das Einlesen hier ab. Liegt sie nur noch unter „Aussortiert“, wird sie neu abgelegt. */
  const liegtSchon = async (f: File): Promise<{ id: string | null; wahl: { allowDuplicate?: true } }> => { const summe = await fileChecksum(f), l = (await listLocalDocuments(await browserVault())).filter((d) => [d.checksum, d.original?.checksum, d.bereinigtVon].includes(summe)); return { id: l.find((d) => !d.aussortiert)?.id || null, wahl: l.length ? { allowDuplicate: true } : {} }; };
  const zeilenVon = async (d: { id: string; mimeType?: string | null; textAuszug?: string | null }) => {
    const t = d.textAuszug || ""; if (!/pdf/i.test(d.mimeType || "")) return t;
    if (!zeilenGemerkt.has(d.id)) zeilenGemerkt.set(d.id, await dateiVon(d.id).then((f) => o.pdfZeilen(f)).catch(() => ""));
    const z = zeilenGemerkt.get(d.id)!; return z.replace(/\s/g, "").length >= 20 ? z : t;
  };
  /** Reicht der Text nicht, sagt der Prüfcode der Kasse, was bezahlt wurde. Nur bei genau einem Code auf der Seite – sonst wäre nicht klar, zu welchem Bon er gehört. */
  const mitCode = async (b: Bon, f: File | null, seite = 1): Promise<Bon> => {
    if (!f || !b.istBon || bonKlar(b)) return b; const l = (await o.qrCodes(f, seite, 3).catch(() => [])).map(codeLesen).filter((c) => !!c); return l.length === 1 ? bonMitCode(b, l[0]!, heuteTag()) : b;
  };
  const alsBon = (t: string) => bonAuswerten(t, heuteTag()), gehtAuf = (t: string) => { const b = besteLesung([t], alsBon)!; return b.rund && bonKlar(b.bon); };
  /** Das Bild selbst lesen, wenn der vorhandene Text nicht aufgeht (oder keiner da ist). Ohne Gewinn bleibt der vorhandene Text. */
  const genauer = async (f: File, da: string) => { if (da && gehtAuf(da)) return da; const neu = await o.bonTexte(f, gehtAuf).catch(() => [] as string[]); return besteLesung([...(da ? [da] : []), ...neu], alsBon)?.text ?? da; };
  /** Fehlt auf diesem Foto ein Stück des Bons? Artikel ohne Summe, oder eine Summe, die viel größer ist als alles, was dasteht. */
  const fehltEtwas = (t: string) => { const b = alsBon(t), l = artikelLesen(t, b.cent), n = l.filter((x) => !x.x).length; if (b.cent === null) return n >= 2; const rest = artikelRest(l, b.cent); return !b.rueckgabe && n >= 1 && rest > 0 && rest >= b.cent * 0.15; };
  type Fund = { dok: string; teil?: number; seite: number; bon: Bon; artikel: Artikel[] };
  /** Liegen mehrere Bons in dieser Datei (Stapel aus dem Scanner, zwei nebeneinander)? Sonst null. */
  const stapelLesen = async (dok: string, f: File, schritt?: (seite: number, von: number) => void): Promise<Fund[] | null> => {
    const teile = blaetterTeilen(await o.seitenWorte(f, schritt)).map((t) => ({ ...t, bon: bonAuswerten(t.text, heuteTag()) })), bons = teile.filter((t) => t.bon.istBon); if (bons.length < 2) return null;
    const aus: Fund[] = []; for (const [i, t] of bons.entries()) aus.push({ dok, teil: i + 1, seite: t.seite, bon: bons.filter((x) => x.seite === t.seite).length === 1 ? await mitCode(t.bon, f, t.seite) : t.bon, artikel: artikelLesen(t.text, t.bon.cent) }); return aus;
  };
  const grundVon = (b: Bon, bekannt: boolean, konten: number) => bekannt ? "Diesen Betrag gab es an dem Tag schon einmal." : b.rueckgabe ? "Das sieht nach einer Rückgabe aus." : b.zahlart === "gemischt" ? "Bar und Karte stehen beide darauf." : !b.zahlart ? "Wie bezahlt?" : b.grund === "bezahlt wurde ein anderer Betrag" ? "Bezahlt wurde ein anderer Betrag als die Summe."
    : b.grund.startsWith("Bon und Prüfcode") ? "Bon und Prüfcode nennen verschiedene Beträge." : b.zahlart === "karte" && konten > 1 ? "Mit welchem Konto bezahlt?" : !b.tag ? "Der Tag war nicht zu lesen." : "Stimmt der Betrag?";
  /** „Mit welchem Konto bezahlt?“ ist beantwortet: diese Karte gehört künftig zu diesem Konto. */
  const karteMerken = (akte: Akte, wo: string, karte?: string) => { if (karte && wo !== BAR) for (const r of akte.records) if (r.recordType === "object" && lebt(r) && r.data.bankkonto) { const l = Array.isArray(r.data.karten) ? (r.data.karten as string[]) : [], n = r.id === wo ? [...new Set([...l, karte])] : l.filter((x) => x !== karte); if (n.length !== l.length) { r.data.karten = n; r.updatedAt = new Date().toISOString(); } } };
  /** Einen Bon zählen – innerhalb eines laufenden Schreibens. Steht die Kartenzahlung schon da (Auszug, von Hand), hängt er sich an: gezählt wird einmal. */
  const zaehlen = ({ akte, buch, neu, verknuepfen, buchungen, satz }: Hilfe, schl: string, e: { cent: number; wo: string; titel: string; am: string; fach?: string; artikel?: Artikel[]; seite?: number; /** auf diese Antwort hin gemerkt: die Karte gehört zu diesem Konto */ karte?: string }) => {
    karteMerken(akte, e.wo, e.karte);
    const { dok, teil } = teilVon(schl); buch.gesehen[schl] = "ja"; const merk = buch.offen[schl]; delete buch.offen[schl]; const artikel = e.artikel || merk?.artikel || [], seite = e.seite || merk?.seite;
    const da = akte.relations.filter((r) => r.toId === dok && r.fromType === "payment").map((r) => akte.records.find((x) => x.id === r.fromId && lebt(x))).find((x) => x && (x.data.teil || undefined) === teil); if (da) return { id: da.id, angehaengt: true };
    const dazu = (r: Satz) => { if (artikel.length) r.data.artikel = alsArtikel(gelernteFirma(artikel, buch.firma, buch.namen)); if (teil) r.data.teil = teil; if (seite && seite > 1) r.data.seite = seite; verknuepfen(r.id, dok, "Beleg"); };
    // Die Bank-App hat die Zahlung schon gemeldet: gleicher Betrag am selben Tag reicht, der Laden heißt dort oft anders als auf dem Bon
    if (e.wo !== BAR && e.cent < 0) { const m = zurMeldung({ cent: -e.cent, laden: e.titel, tag: e.am }, buchungen().filter((b) => b.wo !== BAR && b.meldung && !mitBon(b) && b.cent < 0).map((b) => ({ id: b.id, am: b.am, cent: b.cent, name: `${b.titel} ${b.gegen}` })));
      if (m.id) { const r = satz(m.id); if (!vomAuszug(r)) r.data.konto = e.wo; /* der Bon weiß, welche Karte es war; die Mitteilung nennt nur die App */ if (e.fach) r.data.fach = e.fach; if (r.data.title === r.data.gegen && e.titel && e.titel !== "Einkauf") r.data.title = text(e.titel); dazu(r); return { id: r.id, angehaengt: true }; } }
    // Bar: von Hand Eingetragenes höchstens zwei Tage daneben; Karte: der Auszug bucht oft später
    const p = abgleichen([{ am: e.am, cent: e.cent, titel: e.titel, gegen: "" }], buchungen().filter((b) => b.wo === e.wo && !mitBon(b) && !b.umbuchung && (e.wo !== BAR || Math.abs(tageZwischen(b.am, e.am)) <= 2)).map((b) => ({ ...b, am: b.am > e.am && Date.parse(b.am) - Date.parse(e.am) <= 10 * 86400000 ? e.am : b.am })));
    if (p[0]?.sicher) { const r = satz(p[0].buchung); if (e.fach) r.data.fach = e.fach; dazu(r); return { id: r.id, angehaengt: true }; }
    const r = neu("payment", { ...zahlung({ ...e, stand: e.wo === BAR ? "" : "vorgemerkt", regel: regelZu({ buch, buchungen }, e) }), ...(p[0] ? { vielleicht: p[0].buchung } : {}) }, "Portemonnaie"); dazu(r); return { id: r.id, angehaengt: false };
  };
  /** Gelesene Bons aufnehmen, alle in einem Schreiben: Klares zählen, der Rest wird eine Frage und bleibt gemerkt (ein Stapel wird nie zweimal gelesen). */
  const aufnehmen = (funde: Fund[], stapel: string[], kein: string[], konten: KontoKurz[], /** Unterlage → Grund: darüber entscheidet jemand, gezählt wird nie von selbst */ fragen: ReadonlyMap<string, string> = new Map()) => schreiben("Bons gelesen", (h) => {
    const { buch } = h, gezaehlt: Array<{ id: string; titel: string; cent: number }> = []; let alt = 0;
    for (const f of funde) { const schl = f.teil ? `${f.dok}#${f.teil}` : f.dok, b = f.bon, titel = b.laden || "Einkauf", konto = kontoFuer(konten, b.karte), frage = fragen.get(f.dok); if (buch.gesehen[schl] ? !frage : buch.offen[schl]) continue;
      if (b.tag && buch.start && b.tag < buch.start.am) { buch.gesehen[schl] = "alt"; alt++; continue; }
      if (frage) { delete buch.gesehen[schl]; buch.offen[schl] = { bon: b, titel, grund: frage, artikel: f.artikel, seite: f.seite, ...(f.teil ? { teil: f.teil } : {}) }; continue; }
      const bekannt = b.cent !== null && h.buchungen().some((x) => mitBon(x) && Math.abs(x.cent) === b.cent && (!b.tag || x.am === b.tag));
      // Die Bank-App hat genau diesen Betrag an dem Tag gemeldet: damit sind Zahlart, Konto und Summe geklärt
      if (b.cent !== null && b.tag && !b.rueckgabe && (!b.zahlart || b.zahlart === "karte") && !bekannt) { const da = h.buchungen().filter((x) => x.meldung && !mitBon(x) && x.cent < 0), m = zurMeldung({ cent: b.cent, laden: titel, tag: b.tag }, da.map((x) => ({ id: x.id, am: x.am, cent: x.cent, name: `${x.titel} ${x.gegen}` }))), y = da.find((x) => x.id === m.id);
        if (y) { gezaehlt.push({ id: zaehlen(h, schl, { cent: -b.cent, wo: konto || y.wo, titel, am: b.tag, artikel: f.artikel, seite: f.seite }).id, titel, cent: -b.cent }); continue; } }
      if (bonKlar(b) && !bekannt && (b.zahlart === "bar" || konto)) { const cent = -b.cent!; gezaehlt.push({ id: zaehlen(h, schl, { cent, wo: b.zahlart === "bar" ? BAR : konto!, titel, am: b.tag!, artikel: f.artikel, seite: f.seite }).id, titel, cent }); continue; }
      buch.offen[schl] = { bon: b, titel, grund: grundVon(b, bekannt, konten.length), artikel: f.artikel, seite: f.seite, ...(f.teil ? { teil: f.teil } : {}) };
    }
    for (const d of stapel) buch.gesehen[d] = "stapel"; for (const d of kein) buch.gesehen[d] = "kein"; return { gezaehlt, alt };
  });
  const vomAuszug = (r: Satz) => r.source === "Kontoauszug" || r.data.stand === "bestaetigt";

  const H = {
    istFrei, wennFrei, RUHE,
    BAR, euro: (c: number) => formatEuro(c), cent: centLesen, heute: heuteTag, monatPlus, jeMonat, schluessel: ladenSchluessel,
    async lesen(heute = heuteTag()): Promise<Lesung> {
      const konten = await o.konten(), { records, relations } = await readLocalVaultData(await browserVault());
      const buch = buchAus(records as unknown as Satz[]), echte = buchungenAus(records as unknown as Satz[], relations as unknown as Bezug[], new Set(konten.map((k) => k.id)));
      const orte = new Set([BAR, ...konten.map((k) => k.id)]), regeln = buch.regelmaessig.filter((r) => orte.has(r.wo));
      return { buch, konten, echte, alle: [...echte, ...erzeugen(regeln, echte, new Set(buch.weg), heute)].sort((a, b) => a.am.localeCompare(b.am) || a.angelegt.localeCompare(b.angelegt)), heute };
    },
    /** Alles für einen Monat: Zahlen oben, Fächer, Stände, Rest, was noch kommt. */
    blick(l: Lesung, monat: string) {
      const ende = letzterTag(monat), vor = letzterTag(monatPlus(monat, -1)), orte = [{ id: BAR, name: "Bargeld", start: 0 }, ...l.konten.map((k) => ({ id: k.id, name: l.konten.length > 1 ? k.name : "Konto", start: k.anfangCent }))].filter((x) => !l.nur || x.id === l.nur);
      const staende = orte.map((x) => { const a = l.buch.anker[x.id] || [], letzter = [...a].sort((p, q) => p.am.localeCompare(q.am) || p.zeit.localeCompare(q.zeit)).pop();
        return { ...x, cent: standAm(l.alle, x.id, a, ende, x.start), geschaetzt: !!letzter?.geschaetzt, bestaetigtAm: letzter?.auszug ? letzter.am : null, hatStart: a.length > 0,
          vorgemerkt: l.alle.filter((b) => b.wo === x.id && b.stand === "vorgemerkt" && b.am <= ende).reduce((s, b) => s + b.cent, 0) }; });
      const rest = orte.flatMap((x) => nichtZugeordnet(l.alle, x.id, l.buch.anker[x.id] || []).filter((r) => monatVon(r.am) === monat).map((r) => ({ ...r, wo: x.id, name: x.name })));
      return { ...monatsBlick(l.alle, l.buch.faecher, monat, fachVon(l.buch)), staende, rest, vorgaenger: monatsBlick(l.alle, l.buch.faecher, monatVon(vor), fachVon(l.buch)).faecher, kommt: erwartet(l.buch.regelmaessig, l.echte, new Set(l.buch.weg), l.heute, monat) };
    },
    /** Fragen ans Portemonnaie (0.9.83, src/haushalt/frage.ts): „Wie viel für Gemüse dieses Jahr?“ Gerechnet wird aus dem Gelesenen, gespeichert nichts. */
    zeitWahl: () => zeitWahl(heuteTag()),
    frage(l: Lesung, text: string, zeit?: Zeitraum) { const g = frageLesen(text, l.heute, l.buch.faecher, zeit); return { g, a: antworten(g, { alle: l.alle, faecher: l.buch.faecher, fachVon: fachVon(l.buch), namen: l.buch.namen, heute: l.heute }) }; },
    /** Was dem Sinn nach dazugehören könnte. Ohne Sprachmodell auf dem Gerät: nichts, und es wird auch keines geladen. */
    async verwandt(r: { g: Gefragt; a: Antwort }) {
      const l = r.a.uebrig.slice(0, 60); if (!o.bedeutung || r.g.themen.length !== 1 || l.length < 3) return [];
      return verwandte(l, await o.bedeutung(r.g.themen[0].name, l.map((x) => x.name)).catch(() => null));
    },
    fach: (l: { buch: Buch }, b: Buchung) => fachZiel(l.buch.faecher, fachVon(l.buch)(b)),
    /** Start: geschätzt reicht. Ohne Konto wird eines angelegt; vorhandene Buchungen bleiben und stecken im eingegebenen Stand. */
    start: (e: { barCent: number | null; konten: Array<{ id: string | null; cent: number }>; geschaetzt: boolean }) => schreiben("Anfangsstand eingegeben", ({ akte, buch, jetzt, neu }) => {
      const am = heuteTag(); let konto = akte.records.find((r) => r.recordType === "object" && lebt(r) && r.data.bankkonto)?.id;
      if (!konto) konto = neu("object", kontoDaten({ bank: "Konto", name: "Girokonto" }), "Portemonnaie").id;
      if (e.barCent !== null) (buch.anker[BAR] = buch.anker[BAR] || []).push({ cent: e.barCent, am, zeit: jetzt, geschaetzt: e.geschaetzt });
      for (const k of e.konten) (buch.anker[k.id || konto] = buch.anker[k.id || konto] || []).push({ cent: k.cent, am, zeit: jetzt, geschaetzt: e.geschaetzt });
      buch.start = buch.start || { am, zeit: jetzt }; return konto;
    }),
    /** Stand nachtragen: die Buchungen bleiben, der Unterschied steht als „nicht zugeordnet“ da. */
    standSetzen: (wo: string, cent: number, geschaetzt: boolean) => schreiben("Stand nachgetragen", ({ buch, jetzt }) => {
      const am = heuteTag(); (buch.anker[wo] = buch.anker[wo] || []).push({ cent, am, zeit: jetzt, ...(geschaetzt ? { geschaetzt: true } : {}) }); buch.start = buch.start || { am, zeit: jetzt };
    }),
    eintragen: async (e: { wo: string; cent: number; titel: string; am: string; fach?: string; wofuer?: string; stand?: Stand; bon?: File | null; bonText?: string; bonId?: string | null; regel?: string; karte?: string; foto?: number | null }) => {
      zahlung(e); let dok = e.bonId || null; // erst prüfen, dann den Bon ablegen
      const schon = e.bon ? await liegtSchon(e.bon) : null; if (schon?.id) { if ((await H.lesen()).echte.some((b) => b.bon === schon.id)) throw new Error("Dieser Bon ist schon gezählt."); dok = schon.id; }
      if (e.bon && !dok) dok = (await saveLocalDocument(await browserVault(), e.bon, { category: BON_BEREICH, documentDate: e.am, notes: `Bon aus dem Portemonnaie – ${formatEuro(Math.abs(e.cent))}`, titel: `Bon ${text(e.titel) || "Einkauf"}`.slice(0, 200), textAuszug: e.bonText || null, andereDatei: true, ...schon!.wahl })).id;
      return schreiben(e.cent > 0 ? "Einnahme eingetragen" : "Ausgabe eingetragen", ({ akte, neu, verknuepfen, buch, buchungen }) => { karteMerken(akte, e.wo, e.karte); if (e.foto) buch.gesehen[fotoMarke(e.foto)] = "ja"; const r = neu("payment", zahlung({ ...e, regel: e.regel || regelZu({ buch, buchungen }, e) }), "Portemonnaie"), a = e.bonText && e.cent < 0 ? artikelLesen(e.bonText, e.cent) : []; if (a.length) r.data.artikel = gelernteFirma(a, buch.firma, buch.namen); if (dok) { verknuepfen(r.id, dok, "Beleg"); buch.gesehen[dok] = "ja"; } return { id: r.id, bon: dok }; });
    },
    /** Geld abgehoben: Konto runter, Bargeld rauf – ein Schreiben, keine Ausgabe. */
    abheben: (cent: number, am: string, konto: string | null) => schreiben("Geld abgehoben", ({ neu }) => {
      const c = Math.abs(cent), paar = crypto.randomUUID(), ids = [neu("payment", zahlung({ wo: BAR, cent: c, titel: "Geld abgehoben", am, umbuchung: true, paar }), "Portemonnaie").id];
      if (konto) ids.push(neu("payment", zahlung({ wo: konto, cent: -c, titel: "Geld abgehoben", am, umbuchung: true, stand: "vorgemerkt", paar }), "Portemonnaie").id); return ids;
    }),
    /** Geld zwischen zwei eigenen Konten (Kreditkarte ausgeglichen, Haushaltskonto aufgefüllt): keine Ausgabe, keine Einnahme. Steht die andere Hälfte schon da, wird sie genommen, sonst kommt sie dazu. */
    umbuchen: (id: string, nach: string) => schreiben("Zwischen eigenen Konten", ({ akte, satz, neu, buchungen }) => {
      const b = buchungen().find((x) => x.id === id), r = satz(id); if (!b || b.umbuchung || r.data.paar || b.wo === nach) throw new Error("Diese Buchung lässt sich nicht umbuchen."); const paar = crypto.randomUUID(), um = (x: Satz) => { x.data.paar = paar; x.data[x.data.bank ? "zurKasse" : "vomKonto"] = true; };
      const da = buchungen().filter((x) => x.wo === nach && x.cent === -b.cent && !x.umbuchung && Math.abs(tageZwischen(x.am, b.am)) <= 5); um(r); if (da.length === 1) { um(satz(da[0].id)); return { id, andere: da[0].id, neu: false }; }
      return { id, andere: neu("payment", zahlung({ wo: nach, cent: -b.cent, titel: "Umbuchung", am: b.am, umbuchung: true, stand: nach === BAR ? "" : "vorgemerkt", paar }), "Portemonnaie").id, neu: true };
    }),
    umbuchenZurueck: (z: { id: string; andere: string; neu: boolean }) => schreiben("Umbuchung zurückgenommen", ({ satz }) => { for (const id of [z.id, z.andere]) { const r = satz(id); delete r.data.paar; r.data[r.data.bank ? "zurKasse" : "vomKonto"] = false; } if (z.neu) satz(z.andere).status = "archiviert"; }),
    kontoFuer: (l: Lesung, karte?: string) => kontoFuer(l.konten, karte),
    /** Nur ein Konto (oder das Bargeld) ansehen, im selben Portemonnaie. */
    nur: (l: Lesung, wo: string): Lesung => ({ ...l, nur: wo, echte: l.echte.filter((b) => b.wo === wo), alle: l.alle.filter((b) => b.wo === wo), buch: { ...l.buch, regelmaessig: l.buch.regelmaessig.filter((r) => r.wo === wo) } }),
    /** Buchung ändern: nur, was genannt ist. `immer` merkt sich das Fach für diesen Laden. */
    aendern: (id: string, e: { titel?: string; cent?: number; am?: string; fach?: string; wo?: string }, immer = false) => schreiben("Buchung geändert", ({ akte, satz, buch, buchungen }) => {
      const r = satz(id), d = r.data, h2 = haelfte(akte, r); // beide Hälften einer Abhebung bleiben gleich, sonst verschwindet Geld
      if (h2 && vomAuszug(h2) && e.cent !== undefined) throw new Error("Dieser Betrag steht so im Kontoauszug. Stimmt er nicht, nimm die Buchung heraus.");
      if (h2) { const o = satz(h2.id).data; if (e.cent !== undefined) o.amountCents = Math.abs(e.cent); if (e.am !== undefined && istTag(e.am) && !vomAuszug(h2)) o.am = e.am; }
      if (e.titel !== undefined) d.title = text(e.titel) || d.title;
      if (e.cent !== undefined) { if (!Number.isInteger(e.cent) || !e.cent) throw new Error("Bitte einen Betrag eintragen."); d.amountCents = Math.abs(e.cent); d.richtung = e.cent > 0 ? "rein" : "raus"; }
      if (e.am !== undefined) { if (!istTag(e.am)) throw new Error("Bitte einen gültigen Tag eintragen."); d.am = e.am; }
      if (e.fach !== undefined) d.fach = e.fach;
      if (e.wo !== undefined && r.source !== "Kontoauszug") { const bank = e.wo !== BAR, um = !!(d.zurKasse || d.vomKonto); for (const k of ["portemonnaie", "bank", "konto", "zurKasse", "vomKonto", "stand", "gebucht"]) delete d[k]; Object.assign(d, bank ? { bank: true, konto: e.wo, zurKasse: um, stand: "vorgemerkt" } : { portemonnaie: true, vomKonto: um }); }
      if (immer && e.fach) { const b = buchungen().find((x) => x.id === id), k = b && ladenSchluessel(`${b.gegen} ${b.titel}`); if (k) buch.gelernt[k] = e.fach; }
    }),
    /** „Immer so?“ – Ja: für diesen Laden gemerkt; andere Buchungen ohne eigenes Fach folgen von selbst. */
    lernen: (laden: string, fach: string) => schreiben("Fach gemerkt", ({ buch }) => { const k = ladenSchluessel(laden); if (k) buch.gelernt[k] = fach; return !!k; }),
    /** Die Buchung steckte schon im zuletzt eingegebenen Stand (am selben Tag vergessen und danach eingetragen): sie ändert ihn nicht noch einmal. */
    schonImStand: (id: string) => schreiben("Buchung lag schon im Stand", ({ buch, satz, buchungen }) => { const b = buchungen().find((x) => x.id === id), a = b && (buch.anker[b.wo] || []).filter((x) => x.am === b.am).pop(); if (a) satz(id).data.eingang = new Date(Date.parse(a.zeit) - 1).toISOString(); return !!a; }),
    entfernen: (ids: string[]) => schreiben("Buchung herausgenommen", ({ akte, satz }) => {
      const alle = new Set(ids); for (const id of ids) { const h2 = haelfte(akte, satz(id)); if (h2 && !vomAuszug(h2)) alle.add(h2.id); } // was der Auszug belegt, bleibt
      for (const id of alle) satz(id).status = "archiviert"; return [...alle];
    }),
    zurueck: (ids: string[]) => schreiben("Buchung zurückgeholt", ({ akte, jetzt }) => { for (const r of akte.records) if (ids.includes(r.id)) { r.status = "aktiv"; r.updatedAt = jetzt; delete r.data.aufgegangen; delete r.data.vonHand; } }),
    // ---------- Fächer ----------
    faecherReihe: (ids: string[]) => schreiben("Fächer geordnet", ({ buch }) => { const p = new Map(ids.map((x, i) => [x, i])); buch.faecher = buch.faecher.map((f, i) => ({ f, i })).sort((a, b) => (p.get(a.f.id) ?? 1000 + a.i) - (p.get(b.f.id) ?? 1000 + b.i)).map((x) => x.f); }),
    fachSpeichern: (e: { id?: string; name: string; grenzeCent: number | null; ziel?: string }) => schreiben(e.id ? "Fach geändert" : "Fach angelegt", ({ buch }) => {
      const name = text(e.name, 40); if (!name) throw new Error("Bitte einen Namen eintragen.");
      if (buch.faecher.some((f) => f.id !== e.id && !f.ziel && f.name.toLocaleLowerCase("de") === name.toLocaleLowerCase("de"))) throw new Error(`Das Fach „${name}“ gibt es schon.`);
      if (!e.id) { const f: Fach = { id: `f-${crypto.randomUUID().slice(0, 8)}`, name, ...(e.grenzeCent ? { grenzeCent: e.grenzeCent } : {}) }; buch.faecher.push(f); return f.id; }
      const f = buch.faecher.find((x) => x.id === e.id); if (!f) throw new Error("Dieses Fach gibt es nicht mehr.");
      f.name = name; if (e.grenzeCent) f.grenzeCent = e.grenzeCent; else delete f.grenzeCent;
      if (e.ziel && e.ziel !== f.id && f.id !== "sonstiges" && fachZiel(buch.faecher, e.ziel) !== f.id) f.ziel = e.ziel; return f.id;
    }),
    // ---------- Regelmäßig ----------
    regelSpeichern: (e: { id?: string; name: string; cent: number; takt: number; tag: number; monat?: number; wo: string; fach?: string }) => schreiben("Regelmäßiges eingetragen", ({ buch, buchungen }) => {
      const name = text(e.name, 80); if (!name) throw new Error("Bitte eintragen, was es ist."); if (!Number.isInteger(e.cent) || !e.cent) throw new Error("Bitte einen Betrag eintragen, ungefähr reicht.");
      const tag = Math.round(Number(e.tag)), takt = Number(e.takt) as Takt; if (!(tag >= 1 && tag <= 31)) throw new Error("Bitte den Tag im Monat eintragen, 1 bis 31."); if (![1, 3, 6, 12].includes(takt)) throw new Error("Bitte wählen, wie oft.");
      const alt = e.id ? buch.regelmaessig.find((r) => r.id === e.id) : undefined, monat = takt > 1 ? Math.min(12, Math.max(1, Math.round(Number(e.monat) || 1))) : undefined, heute = heuteTag();
      const r: Regel = { id: `r-${crypto.randomUUID().slice(0, 8)}`, name, cent: e.cent, takt, tag, ...(monat ? { monat } : {}), wo: e.wo, ...(e.fach ? { fach: e.fach } : {}), ab: heute };
      // Was schon gerechnet wurde, bleibt; der laufende Monat zählt genau einmal, auch wenn der Tag sich ändert.
      if (alt && alt.ab !== heute) r.ab = regelAb(alt, buchungen(), buch.weg, heute);
      if (alt) { if (alt.ab === heute) buch.regelmaessig = buch.regelmaessig.filter((x) => x !== alt); else alt.bis = heute; }
      buch.regelmaessig.push(r); return r.id;
    }),
    regelBeenden: (id: string) => schreiben("Regelmäßiges beendet", ({ buch }) => { const r = buch.regelmaessig.find((x) => x.id === id), heute = heuteTag(); if (!r) return; if (r.ab === heute) buch.regelmaessig = buch.regelmaessig.filter((x) => x !== r); else r.bis = heute; }),
    regelLebt: (r: Regel, heute = heuteTag()) => !r.bis || r.bis > heute,
    /** Diesmal nicht: die geschätzte Buchung dieses Monats entfällt. */
    regelAuslassen: (schluessel: string, an = true) => schreiben(an ? "Geschätzte Buchung ausgelassen" : "Geschätzte Buchung zurückgeholt", ({ buch }) => { buch.weg = buch.weg.filter((x) => x !== schluessel); if (an) buch.weg.push(schluessel); }),
    // ---------- Kontoauszug ----------
    /** Übernehmen: gleiche Zeilen werden gezählt statt weggeworfen, Vorhandenes (Bon, von Hand, geschätzt) wird bestätigt statt verdoppelt. */
    async uebernehmen(konto: KontoKurz, datei: File | null, umsaetze: Zeile[], x: { einstellung?: Record<string, unknown> | null; saldoEndeCent?: number | null; saldoStimmt?: boolean } = {}) {
      const h = await browserVault(), schl = umsaetze.map((u) => umsatzSchluessel(u, konto.id) as string), gegen = umsaetze.map((u) => u.gegen || "");
      const vorhanden = (records: Satz[]) => records.filter((r) => r.recordType === "payment" && lebt(r) && r.data.bank && r.data.konto === konto.id && (r.source === "Kontoauszug" || r.data.stand === "bestaetigt")).map((r) => ({ s: String(r.data.schluessel || ""), g: String(r.data.bankGegen ?? r.data.gegen ?? "") }));
      // Derselbe Auszug noch einmal: was daraus schon gebucht ist, ist da, auch mit anderem Vorzeichen, Betrag oder Namen (früher falsch gelesen, von Hand umbenannt)
      let anders = 0; /* daraus gebucht, aber mit anderer Richtung oder anderem Betrag, als heute auf dem Auszug gelesen wird */ const schon = datei ? await liegtSchon(datei) : null, neueNr = (records: Satz[], bezuege: Array<{ fromId: string; toId: string; relationType: string }>) => { const aus = new Set(schon?.id && !(globalThis as { __auszugNochmalAlt?: boolean }).__auszugNochmalAlt /* nur Gegenprobe */ ? bezuege.filter((r) => r.toId === schon.id && r.relationType === "Kontoauszug").map((r) => r.fromId) : []), alle = vorhanden(records.filter((r) => !aus.has(r.id)));
        const hier = records.filter((r) => aus.has(r.id) && lebt(r) && r.data.konto === konto.id), v = auszugVergleichen(hier.map((r) => ({ id: r.id, am: String(r.data.gebucht || r.data.am || ""), cent: (r.data.richtung === "rein" ? 1 : -1) * Number(r.data.amountCents), titel: String(r.data.title || ""), gegen: String(r.data.bankText || r.data.bankGegen || r.data.gegen || ""), fest: !!r.data.paar })), { umsaetze, saldoStartCent: null, saldoEndeCent: null }), fertig = new Set(v.zeilen), rest = umsaetze.map((_, i) => i).filter((i) => !fertig.has(i)); anders = v.vorschlaege.length;
        return neueZeilen(rest.map((i) => schl[i]), alle.map((y) => y.s), rest.map((i) => gegen[i]), alle.map((y) => y.g)).map((i) => rest[i]); };
      const vorab = await readLocalVaultData(h), nr = neueNr(vorab.records as unknown as Satz[], vorab.relations), tage = umsaetze.map((u) => u.buchung || u.valuta).filter(Boolean).sort();
      let auszug: string | null = null;
      if (nr.length && datei) { auszug = schon!.id || (await saveLocalDocument(h, datei, { allowDuplicate: true, category: KONTO_BEREICH, documentDate: tage[tage.length - 1], titel: `Kontoauszug ${konto.bank} ${konto.name} ${tage[0]} – ${tage[tage.length - 1]}`.slice(0, 200), notes: `Kontoauszug, eingelesen im Portemonnaie – ${nr.length} Umsätze`, textAuszug: null })).id; } // derselbe Auszug noch einmal (0.9.92: bis dahin brach es mit „Mögliche Dublette“ ab, Fehlendes ließ sich nicht nachholen; Banken erzeugen dieselbe Datei auch mit anderen Bytes neu)
      return schreiben("Kontoauszug eingelesen", ({ akte, buch, jetzt, neu, satz, verknuepfen, buchungen }) => {
        const neuNr = neueNr(akte.records, akte.relations), alle = buchungen(), orte = buch.regelmaessig.filter((r) => r.wo === konto.id), bis = tage[tage.length - 1] || heuteTag();
        const offen = [...alle.filter((b) => b.wo === konto.id && b.stand !== "bestaetigt" && !b.auszug), ...erzeugen(orte, alle, new Set(buch.weg), tagPlus(bis > heuteTag() ? bis : heuteTag(), 10))]; // zehn Tage voraus: Gehalt kommt oft vor dem Ersten
        const zeilen = neuNr.map((i) => { const u = umsaetze[i]; return { am: u.buchung || u.valuta, cent: (u.richtung === "einnahme" ? 1 : -1) * u.betragCent, titel: u.zweck || "", gegen: u.gegen || "", umbuchung: u.richtung !== "einnahme" && BAR_WORT.test(`${u.zweck} ${u.gegen}`) }; });
        // Stand heute eingegeben und die Bank hat heute gebucht: das stand schon auf dem Konto, sonst zählte es doppelt. Ein Endsaldo im Auszug berichtigt es ohnehin.
        const imStand = (wo: string, am: string) => { const a = (buch.anker[wo] || []).filter((y) => y.am === am).pop(); return a && !a.auszug ? { eingang: new Date(Date.parse(a.zeit) - 1).toISOString() } : {}; }; let drin = 0;
        const paare = new Map(abgleichen(zeilen, offen).map((p) => [p.umsatz, p])); let bestaetigt = 0, fragen = 0;
        // Vom Bildschirmfoto: dort kann ein anderer Tag stehen als im Auszug. Gleicher Betrag bis vier Tage daneben: fragen, nie still doppelt
        const vergeben = new Set([...paare.values()].map((p) => p.buchung)), fotos = offen.filter((b) => !b.erzeugt && !vergeben.has(b.id) && !(globalThis as { __schirmNahAlt?: boolean }).__schirmNahAlt /* nur Gegenprobe */ && akte.records.some((y) => y.id === b.id && y.data.foto));
        const fotoNah = (u: { am: string; cent: number }) => { const i = fotos.findIndex((b) => b.cent === u.cent && Math.abs(tageZwischen(b.am, u.am)) <= 4); return i < 0 ? null : fotos.splice(i, 1)[0]; };
        zeilen.forEach((u, i) => {
          const p = paare.get(i), b = p && offen.find((y) => y.id === p.buchung), s = schl[neuNr[i]];
          if (p?.sicher && b && !b.erzeugt) { const r = satz(b.id); Object.assign(r.data, { stand: "bestaetigt", gebucht: u.am, schluessel: s, gegen: r.data.gegen || text(u.gegen, 120), bankGegen: text(u.gegen, 120), bankText: text(`${u.gegen} ${u.titel}`) }); if (auszug) verknuepfen(b.id, auszug, "Kontoauszug"); bestaetigt++; return; }
          const umb = u.umbuchung, da2 = imStand(konto.id, u.am); if (da2.eingang) drin++;
          const r = neu("payment", { title: text(u.titel || u.gegen) || (u.cent > 0 ? "Gutschrift" : "Lastschrift"), amountCents: Math.abs(u.cent), currency: "EUR", bank: true, konto: konto.id, richtung: u.cent > 0 ? "rein" : "raus", am: u.am, gegen: text(u.gegen, 120), zurKasse: umb, schluessel: s, stand: "bestaetigt", ...da2,
            ...(p?.sicher && b?.erzeugt ? { regel: b.regel, ...(b.fach ? { fach: b.fach } : {}) } : {}), ...(p && !p.sicher && b ? { vielleicht: b.id } : {}) }, "Kontoauszug");
          if (!p) { const f = fotoNah(u); if (f) { r.data.vielleicht = f.id; fragen++; } }
          if (p?.sicher) bestaetigt++; else if (p) fragen++;
          if (auszug) verknuepfen(r.id, auszug, "Kontoauszug");
          // Abgehoben und im Bargeld noch nicht eingetragen: dort dazu – nur wer mit einem Anfangsstand rechnet; ältere Bestände bleiben, wie sie sind
          // Jede Abhebung bekommt ihre eigene Hälfte: zwei gleiche in einer Woche bleiben zwei.
          if (umb && buch.anker[BAR]?.length) { const paar = crypto.randomUUID(); r.data.paar = paar;
            const da = akte.records.find((y) => y.recordType === "payment" && lebt(y) && y.data.portemonnaie && y.data.vomKonto && !y.data.paar && y.data.richtung === "rein" && y.data.amountCents === -u.cent && Math.abs(tageZwischen(String(y.data.am), u.am)) <= 4);
            if (da) satz(da.id).data.paar = paar; else Object.assign(neu("payment", zahlung({ wo: BAR, cent: -u.cent, titel: "Geld abgehoben", am: u.am, umbuchung: true, paar }), "Portemonnaie").data, imStand(BAR, u.am)); }
        });
        const k = satz(konto.id); if (x.einstellung) k.data.csv = x.einstellung;
        if (x.saldoEndeCent != null && tage.length) { k.data.saldoAuszug = { cent: x.saldoEndeCent, am: bis }; const a = (buch.anker[konto.id] = buch.anker[konto.id] || []);
          if (x.saldoStimmt !== false && bis <= heuteTag() && (!a.length || bis >= a[a.length - 1].am) && !a.some((y) => y.auszug && y.am === bis && y.cent === x.saldoEndeCent)) a.push({ cent: x.saldoEndeCent, am: bis, zeit: jetzt, auszug: true }); }
        return { neu: neuNr.length, schon: umsaetze.length - neuNr.length, anders, bestaetigt, fragen, auszug, drin: x.saldoEndeCent == null ? drin : 0 };
      });
    },
    /** „Auszüge nachrechnen“ › Übernehmen (0.9.92): Richtung und Betrag schon vorhandener Umsätze, nur wo noch der geprüfte Stand steht. Alles in einem Schreiben, nichts Neues entsteht.
     *  Der Schlüssel zieht mit, sonst käme derselbe Umsatz beim nächsten Einlesen doppelt. Passt ein Bon oder etwas Eingetragenes erst jetzt dazu, fragt die App, ob es dasselbe ist. */
    async auszugBerichtigen(l: Array<{ konto: string; bis: string; saldoEndeCent: number | null; /** der ganze Auszug geht jetzt auf */ ganz: boolean; wahl: Array<{ id: string; alt: number; neu: number; umsatz: Zeile }> }>): Promise<{ n: number; fragen: number; monate: string[]; rueck: AuszugRueck }> {
      return schreiben("Kontoauszug nachgerechnet", ({ akte, buch, jetzt, satz, buchungen }) => { const rueck: AuszugRueck = { posten: [], anker: [] }; let fragen = 0; const monate = new Set<string>();
        for (const a of l) { let alle = 0;
          for (const w of a.wahl) { const r = akte.records.find((x) => x.id === w.id && lebt(x)); if (!r || r.data.paar || (r.data.richtung === "rein" ? 1 : -1) * Number(r.data.amountCents) !== w.alt || !w.neu) continue; satz(r.id); alle++;
            const vor = { amountCents: r.data.amountCents, richtung: r.data.richtung, schluessel: r.data.schluessel, vielleicht: r.data.vielleicht }, d = r.data; Object.assign(d, { amountCents: Math.abs(w.neu), richtung: w.neu > 0 ? "rein" : "raus", schluessel: umsatzSchluessel({ ...w.umsatz, betragCent: Math.abs(w.neu), richtung: w.neu > 0 ? "einnahme" : "ausgabe" }, a.konto) });
            const am = String(d.gebucht || d.am), p = d.vielleicht ? null : abgleichen([{ am, cent: w.neu, titel: String(d.title || ""), gegen: String(d.gegen || "") }], buchungen().filter((b) => b.wo === a.konto && b.id !== r.id && b.stand !== "bestaetigt" && !b.auszug))[0]; if (p) { d.vielleicht = buchungen().filter((b) => b.wo === a.konto && b.id !== r.id && b.stand !== "bestaetigt" && !b.auszug).find((b) => b.id === p.buchung)?.id || d.vielleicht; fragen++; }
            rueck.posten.push({ id: r.id, vor, nach: { amountCents: d.amountCents, richtung: d.richtung, schluessel: d.schluessel, vielleicht: d.vielleicht } }); monate.add(String(d.am).slice(0, 7)); }
          // Geht der Auszug erst jetzt auf, gilt sein Endstand wie beim Einlesen
          const l2 = (buch.anker[a.konto] = buch.anker[a.konto] || []); if (alle && alle === a.wahl.length && a.ganz && a.saldoEndeCent !== null && a.bis && a.bis <= heuteTag() && (!l2.length || a.bis >= l2[l2.length - 1].am) && !l2.some((y) => y.auszug && y.am === a.bis && y.cent === a.saldoEndeCent)) { l2.push({ cent: a.saldoEndeCent, am: a.bis, zeit: jetzt, auszug: true }); rueck.anker.push({ konto: a.konto, zeit: jetzt, am: a.bis, cent: a.saldoEndeCent }); } if (!l2.length) delete buch.anker[a.konto]; }
        return { n: rueck.posten.length, fragen, monate: [...monate].sort(), rueck }; });
    },
    /** Ein Rückgängig für alles; nur, was noch so steht, wie dieser Lauf es gesetzt hat. */
    auszugZurueck: (rueck: AuszugRueck): Promise<number> => schreiben("Nachrechnen zurückgenommen", ({ akte, buch, satz }) => { let n = 0;
      for (const p of rueck.posten) { const r = akte.records.find((x) => x.id === p.id && lebt(x)); if (!r || r.data.amountCents !== p.nach.amountCents || r.data.richtung !== p.nach.richtung) continue; satz(r.id); for (const k of ["amountCents", "richtung", "schluessel", "vielleicht"] as const) { if (k === "vielleicht" && r.data.vielleicht !== p.nach.vielleicht) continue; if (p.vor[k] === undefined) delete r.data[k]; else r.data[k] = p.vor[k]; } n++; }
      for (const a of rueck.anker) { buch.anker[a.konto] = (buch.anker[a.konto] || []).filter((y) => !(y.auszug && y.zeit === a.zeit && y.am === a.am && y.cent === a.cent)); if (!buch.anker[a.konto].length) delete buch.anker[a.konto]; } return n; }),
    /** Umsätze von Bildschirmfotos (0.9.92), nur was jemand angehakt hat. Kein Auszug: sie bleiben vorgemerkt, ein späterer Kontoauszug hängt sich an sie wie an alles andere.
     *  Schon da ist, was an diesem Tag mit diesem Betrag unter diesem Namen steht; gezählt, zwei gleiche bleiben zwei. Was nur ähnlich ist, wird gefragt. */
    async fotosUebernehmen(konto: string, l: Array<{ am: string; cent: number; titel: string; /** wie es auf dem Bild stand, falls jemand den Namen geändert hat */ gelesen?: string }>): Promise<{ neu: string[]; schon: number; gehoert: number; fragen: number; drin: number }> {
      return schreiben("Umsätze von Bildschirmfotos", (h) => { const { akte, buch, jetzt, neu, satz, buchungen } = h, alle = buchungen(), aus = { neu: [] as string[], schon: 0, gehoert: 0, fragen: 0, drin: 0 }; void jetzt;
        const frei = new Set(alle.filter((b) => b.wo === konto).map((b) => b.id)), von = new Map(alle.map((b) => [b.id, b])), name = (b: Buchung) => [b.titel, b.gegen, String(satz(b.id).data.bankText || "")];
        const rest = (globalThis as { __schirmSchonAlt?: boolean }).__schirmSchonAlt /* nur Gegenprobe */ ? l : l.filter((x) => { for (const id of frei) { const b = von.get(id)!; if (b.cent === x.cent && (b.am === x.am || b.gebucht === x.am || satz(id).data.fotoTag === x.am) && name(b).some((n) => n && (gleicherName(n, x.titel) || gleicherName(n, x.gelesen || x.titel)))) { frei.delete(id); aus.schon++; return false; } } return true; });
        const zeilen = rest.map((x) => ({ am: x.am, cent: x.cent, titel: x.titel, gegen: x.gelesen || x.titel, umbuchung: x.cent < 0 && BAR_WORT.test(`${x.gelesen || ""} ${x.titel}`) })), tage = zeilen.map((z) => z.am).sort(), bis = tage[tage.length - 1] || heuteTag();
        const offen = [...alle.filter((b) => frei.has(b.id) && b.stand !== "bestaetigt" && !b.auszug && !satz(b.id).data.foto), ...erzeugen(buch.regelmaessig.filter((r) => r.wo === konto), alle, new Set(buch.weg), tagPlus(bis > heuteTag() ? bis : heuteTag(), 10))], paare = new Map(abgleichen(zeilen, offen).map((p) => [p.umsatz, p]));
        const belegt = alle.filter((b) => frei.has(b.id) && (b.stand === "bestaetigt" || b.auszug)), nahBei = (u: { am: string; cent: number }) => { if ((globalThis as { __schirmNahAlt?: boolean }).__schirmNahAlt /* nur Gegenprobe */) return undefined; const k = belegt.filter((b) => b.cent === u.cent && Math.min(Math.abs(tageZwischen(b.am, u.am)), b.gebucht ? Math.abs(tageZwischen(b.gebucht, u.am)) : 99) <= 4).sort((x, y) => Math.abs(tageZwischen(x.am, u.am)) - Math.abs(tageZwischen(y.am, u.am)))[0]; if (k) belegt.splice(belegt.indexOf(k), 1); return k; }; // schon im Kontoauszug, nur mit anderem Tag oder Namen: fragen, nie still doppelt
        zeilen.forEach((u, i) => { const p = paare.get(i), b = p && offen.find((y) => y.id === p.buchung);
          if (p?.sicher && b && !b.erzeugt) { const d = satz(b.id).data; d.foto = 1; d.fotoTag = u.am; /* Tag, den die Bank zeigt: daran erkennt ihn dasselbe Bild beim nächsten Mal */ if (!d.gegen) d.gegen = text(u.gegen, 120); aus.gehoert++; return; } // der Bon oder die Mitteilung stand schon da
          const a = (buch.anker[konto] || []).filter((y) => y.am === u.am).pop(), drin = a && !a.auszug ? { eingang: new Date(Date.parse(a.zeit) - 1).toISOString() } : {}; if (a && !a.auszug) aus.drin++; // vom Tag des eingegebenen Stands: steckt schon darin, wie beim Auszug
          const e = { wo: konto, cent: u.cent, titel: u.titel || (u.cent > 0 ? "Gutschrift" : "Ausgabe"), gegen: u.gegen, am: u.am, stand: "vorgemerkt" as const, umbuchung: u.umbuchung }, regel = p?.sicher && b?.erzeugt ? b.regel : regelZu(h, e);
          const r = neu("payment", { ...zahlung({ ...e, regel, ...(p?.sicher && b?.fach ? { fach: b.fach } : {}) }), foto: 1, ...drin, ...(p && !p.sicher && b ? { vielleicht: b.id } : {}) }, "Portemonnaie"); aus.neu.push(r.id); const k = p ? undefined : nahBei(u); if (k) r.data.vielleicht = k.id; if (k || (p && !p.sicher)) aus.fragen++;
          if (u.umbuchung && buch.anker[BAR]?.length) { const paar = crypto.randomUUID(); r.data.paar = paar; const da = akte.records.find((y) => y.recordType === "payment" && lebt(y) && y.data.portemonnaie && y.data.vomKonto && !y.data.paar && y.data.richtung === "rein" && y.data.amountCents === -u.cent && Math.abs(tageZwischen(String(y.data.am), u.am)) <= 4);
            if (da) satz(da.id).data.paar = paar; else aus.neu.push(neu("payment", zahlung({ wo: BAR, cent: -u.cent, titel: "Geld abgehoben", am: u.am, umbuchung: true, paar }), "Portemonnaie").id); } }); // wie beim Auszug: das Bargeld bekommt seine Hälfte
        return aus; });
    },
    /** „Gehört das zusammen?“ – Ja: eine Buchung (die vom Auszug bleibt, Bon und Fach wandern mit). Nein: beide bleiben. */
    zusammen: (id: string, andere: string, ja: boolean) => schreiben(ja ? "Zwei Buchungen zusammengeführt" : "Zwei verschiedene Buchungen", ({ akte, satz, verknuepfen }) => {
      let a = satz(id); delete a.data.vielleicht; if (!ja) { const x = akte.records.find((y) => y.id === andere)?.data.gid; if (x) a.data.zwei = [...new Set([...(Array.isArray(a.data.zwei) ? a.data.zwei : []), `z:${x}`])].sort(); return; } // `zwei`: der Abgleich legt die beiden nie zusammen
      if (andere.startsWith("regel:")) { a.data.regel = andere.slice(6); return; }
      let b = satz(andere); if (b.source === "Kontoauszug" && a.source !== "Kontoauszug") [a, b] = [b, a]; // die Zeile vom Auszug bleibt, sonst käme sie beim nächsten Einlesen wieder
      if (b.source !== "Kontoauszug" && a.source === "Kontoauszug") { a.data.gebucht = a.data.am; a.data.am = b.data.am; } // Tag des Einkaufs
      if (b.data.zurKasse && !a.data.zurKasse) { a.data.zurKasse = true; a.data.paar = b.data.paar; }
      // Zwei Abhebungen werden eine: auch im Bargeld bleibt nur eine Hälfte
      else if (b.data.paar && b.data.paar !== a.data.paar) { const ha = haelfte(akte, a), hb = haelfte(akte, b); if (!ha) a.data.paar = b.data.paar; else if (hb) { hb.status = "archiviert"; hb.updatedAt = a.updatedAt; Object.assign(hb.data, { aufgegangen: `z:${ha.data.gid}`, vonHand: 1 }); } }
      if (b.data.regel && !a.data.regel) a.data.regel = b.data.regel;
      if (b.data.fach && !a.data.fach) a.data.fach = b.data.fach; if (b.data.title && !/^(?:ausgabe|einkauf|einnahme)$/i.test(String(b.data.title))) { a.data.bankText = a.data.title; a.data.title = b.data.title; }
      for (const k of ["artikel", "teil", "seite"]) if (b.data[k] !== undefined && a.data[k] === undefined) a.data[k] = b.data[k];
      for (const r of akte.relations.filter((y) => y.fromId === b.id && y.toType === "document")) verknuepfen(a.id, r.toId, r.relationType); b.status = "archiviert"; Object.assign(b.data, { aufgegangen: `z:${a.data.gid}`, vonHand: 1 }); // sonst sähe es für den Abgleich aus wie herausgenommen
    }),
    // ---------- Bons ----------
    /** Aus einem Foto wird dabei ein PDF (`datei`): gerade, höchstens 300 dpi, mit Text. */
    async bonLesen(f: File) { let datei: File | null = null; let t = /^text\//.test(f.type) ? await f.text() : ""; if (!t) { t = await o.pdfZeilen(f).catch(() => ""); if (t.replace(/\s/g, "").length < 20) t = ""; if (/^image\//.test(f.type)) { const a = await o.bonTeile([f], gehtAuf).catch(() => null); if (a?.text) { t = a.text; if (!stapelVerdacht(t)) datei = a.datei; } } if (!stapelVerdacht(t)) t = await genauer(f, t); if (!t) t = (await o.textLesen(f)).text || ""; }
      return { datei, text: t, artikel: artikelLesen(t, bonAuswerten(t, heuteTag()).cent), bon: await mitCode(bonAuswerten(t, heuteTag()), /^text\//.test(f.type) ? null : f), stapel: !/^text\//.test(f.type) && stapelVerdacht(t), weiter: !/^text\//.test(f.type) && fehltEtwas(t) }; },
    /** Ein langer Bon auf mehreren Fotos. `passt` falsch: es fand sich weder eine doppelte Stelle noch geht die Rechnung auf. */
    async bonTeile(l: File[]) { const a = await o.bonTeile(l, gehtAuf), t = a.text; return { datei: a.datei, text: t, artikel: artikelLesen(t, alsBon(t).cent), bon: await mitCode(alsBon(t), a.datei), stapel: false, weiter: fehltEtwas(t), passt: a.passt }; },
    /** Mehrere Dateien auf einmal gewählt: Stücke eines Bons gehören zusammen, der Rest bleibt einzeln. */
    async bonGruppen(l: File[], melde?: (t: string) => void) {
      type Teil = { datei: File; r: Awaited<ReturnType<typeof H.bonLesen>> | null; /** aus welchen der gewählten Dateien */ von: number[] }; const aus: Teil[] = [], offen: Teil[] = []; for (const [i, f] of l.entries()) { melde?.(`Datei ${i + 1} von ${l.length}`); const r = await H.bonLesen(f).catch(() => null), x: Teil = { datei: f, r, von: [i] }; aus.push(x); if (r?.weiter && !r.stapel) offen.push(x); }
      while (offen.length > 1) { const x = offen.shift()!; let teile = [x.datei], stand = x; for (let n = 0; n < offen.length && stand.r?.weiter; ) { melde?.("Fotos werden zusammengesetzt"); const r = await H.bonTeile([...teile, offen[n].datei]).catch(() => null); if (!r?.passt) { n++; continue; } teile = [...teile, offen[n].datei]; const von = [...stand.von, ...offen[n].von]; aus.splice(aus.indexOf(offen[n]), 1); offen.splice(n, 1); stand = { datei: r.datei, r, von }; n = 0; } aus[aus.indexOf(x)] = stand; }
      return aus;
    },
    bonAuswerten: (t: string) => bonAuswerten(t, heuteTag()), bonKlar,
    /** Bons, die seit dem Start auf irgendeinem Weg in die Akte kamen (Scan, Organizer, Datei hineingelegt), auch mehrere in einer Datei: Klares zählen, der Rest wird gefragt.
     *  `kam`: welche vom anderen Gerät kamen (0.9.83). Dort wurden sie gezählt oder dort wird gefragt, hier werden sie nur vermerkt. Gefragt wird erst nach der Liste der Unterlagen; weiß es niemand, zählt hier nichts.
     *  Steht ein solcher Bon nach einer Woche an keiner Buchung (das andere Gerät ist kaputt oder weg), wird hier einmal gefragt; von selbst zählt er auch dann nicht.
     *  `nur`: genau diese Unterlagen, auch ohne Anfangsstand (im Portemonnaie gewählt). `melde` sagt, was gerade gelesen wird. */
    async bonsPruefen(nur?: string[], melde?: (t: string) => void, kam?: () => Promise<ReadonlySet<string>>): Promise<{ gezaehlt: Array<{ id: string; titel: string; cent: number }>; alt: number; fragen: Frage[] }> {
      const l = await H.lesen(), gezaehlt: Array<{ id: string; titel: string; cent: number }> = []; let alt = 0, geschrieben = false;
      const h = await browserVault(), alleDok = l.buch.start || nur || Object.keys(l.buch.offen).length ? (await listLocalDocuments(h)).filter((d) => !d.aussortiert) : [];
      if (l.buch.start || nur) {
        const { relations } = await readLocalVaultData(h), lebend = new Set(l.echte.map((b) => b.id)), verbunden = new Set((relations as unknown as Bezug[]).filter((r) => r.fromType === "payment" && r.toType === "document" && (!nur || lebend.has(r.fromId))).map((r) => r.toId)), frist = Date.now() - DORT_TAGE * 86400000;
        // Von Hand gewählt gilt immer, auch wenn die Unterlage schon einen Vermerk trägt: dann wird gefragt statt gezählt
        const fragen = new Map<string, string>(); for (const d of alleDok) { const v = l.buch.gesehen[d.id]; if (!v || !d.textAuszug || verbunden.has(d.id)) continue; if (nur ? nur.includes(d.id) : v === "dort" && Date.parse(d.addedAt) < frist && !wartetNoch(l, d.textAuszug)) fragen.set(d.id, v === "dort" ? "Kam vom anderen Gerät und ist noch nicht gezählt." : "Lag schon da und wurde nicht gezählt."); }
        const alleOffen = alleDok.filter((d) => d.textAuszug && (nur ? nur.includes(d.id) : d.addedAt >= l.buch.start!.zeit) && !verbunden.has(d.id) && (!l.buch.gesehen[d.id] && !l.buch.offen[d.id] || fragen.has(d.id)) && d.category !== KONTO_BEREICH && !keinBon.has(`${d.id}:${d.textAuszug!.length}`));
        const fremd = !nur && alleOffen.length ? await kam?.() : undefined, dort = !fremd?.size ? [] : alleOffen.filter((d) => fremd.has(d.id) && !fragen.has(d.id) && (stapelVerdacht(d.textAuszug!) || bonVerdacht(d.textAuszug!) || bonAuswerten(d.textAuszug!, l.heute).istBon)), offen = alleOffen.filter((d) => nur || fragen.has(d.id) || !fremd?.has(d.id));
        if (dort.length) await schreiben("Bons vom anderen Gerät", ({ buch }) => { for (const d of dort) buch.gesehen[d.id] = "dort"; });
        let funde: Fund[] = [], stapel: string[] = [], kein: string[] = [];
        const weg = async () => { if (!funde.length && !stapel.length && !kein.length) return; geschrieben = true; const e = await aufnehmen(funde, stapel, kein, l.konten, fragen); gezaehlt.push(...e.gezaehlt); alt += e.alt; funde = []; stapel = []; kein = []; };
        for (const [i, d] of offen.entries()) {
          const roh = d.textAuszug || "", bild = !/^text\//.test(d.mimeType || ""), mehrere = bild && stapelVerdacht(roh); let t = roh, f: File | null = null;
          if (offen.length > 1 || mehrere) melde?.(offen.length > 1 ? `Bon ${i + 1} von ${offen.length}` : "Bons werden gelesen");
          if (mehrere || (bild && bonVerdacht(roh))) f = await dateiVon(d.id).catch(() => null); if (bonVerdacht(roh)) t = await zeilenVon(d);
          if (mehrere && f) { const s = await stapelLesen(d.id, f, (n, von) => { if (von > 1) melde?.(`Bons werden gelesen, Seite ${n} von ${von}`); }).catch(() => null); if (s) { funde.push(...s); stapel.push(d.id); await weg(); continue; } }
          if (f && bonVerdacht(roh)) t = await genauer(f, t);
          const bon = await mitCode(bonAuswerten(t, l.heute), f); if (!bon.istBon) { if (mehrere || fragen.has(d.id)) kein.push(d.id); else keinBon.add(`${d.id}:${roh.length}`); continue; }
          funde.push({ dok: d.id, seite: 1, bon, artikel: artikelLesen(t, bon.cent) }); if (funde.length >= 10) await weg();
        }
        await weg();
      }
      const n = geschrieben ? await H.lesen() : l, da = new Set(alleDok.map((d) => d.id)), fragen: Frage[] = [];
      for (const b of n.echte) if (b.vielleicht) { const a = n.alle.find((y) => y.id === b.vielleicht); if (a) fragen.push({ art: "doppelt", id: b.id, andere: a.id, titel: b.gegen || b.titel, anderer: a.titel, cent: b.cent, am: a.am }); }
      for (const [k, x] of Object.entries(n.buch.offen)) if (!n.buch.gesehen[k] && da.has(teilVon(k).dok)) fragen.push({ art: "bon", id: k, titel: x.titel, bon: x.bon, grund: x.grund, seite: x.seite, ...(x.teil ? { teil: x.teil } : {}) });
      return { gezaehlt, alt, fragen };
    },
    // ---------- Bon prüfen (0.9.80) ----------
    wareName: (l: { buch: Buch }, n: string) => artikelName(n, l.buch.namen),
    /** Was es zu prüfen gibt: eine gezählte Buchung oder ein Bon, zu dem noch eine Frage offen ist. Namen so, wie sie in der Liste heißen. */
    pruefling(l: Lesung, ziel: string): { dok: string; seite: number; teil: boolean; titel: string; am: string | null; cent: number; artikel: Artikel[]; fest: boolean; offen: boolean; geprueft: boolean } | null {
      const mit = (a: Artikel[]): Artikel[] => a.map((x) => ({ ...x, n: artikelName(x.n, l.buch.namen) })), b = l.echte.find((x) => x.id === ziel);
      if (b) return b.bon && b.cent < 0 ? { dok: b.bon, seite: b.seite || 1, teil: !!b.teil, titel: b.titel, am: b.am, cent: -b.cent, artikel: mit(b.artikel || []), fest: !!b.auszug || b.stand === "bestaetigt", offen: false, geprueft: !!b.geprueft } : null;
      const f = l.buch.offen[ziel]; return f && f.bon.cent ? { dok: teilVon(ziel).dok, seite: f.seite || 1, teil: !!f.teil, titel: f.titel, am: f.bon.tag, cent: f.bon.cent, artikel: mit(alsArtikel(f.artikel)), fest: false, offen: true, geprueft: false } : null;
    },
    /** Bild und Zeilen des Bons; einmal gelesen, bleibt es für diese Sitzung. */
    async bonAnsicht(p: { dok: string; seite: number; teil: boolean }): Promise<{ bild: Blob; breite: number; hoehe: number; zeilen: BonZeile[] }> {
      const k = `${p.dok}:${p.seite}:${p.teil}`; let v = ansichten.get(k); if (v) return v;
      v = dateiVon(p.dok).then((f) => o.bonAnsicht(f, p.seite, p.teil, gehtAuf)).then((a) => ({ bild: a.bild, breite: a.breite, hoehe: a.hoehe, zeilen: bonZeilen(a.worte) })); ansichten.set(k, v); v.catch(() => ansichten.delete(k)); if (ansichten.size > 6) ansichten.delete(ansichten.keys().next().value!); return v;
    },
    bonLage: (l: Lesung, ziel: string, zeilen: BonZeile[], artikel: Artikel[], cent: number) => bonLage(zeilen, artikel, cent, (n) => { const k = artikelSchluessel(n); return l.echte.flatMap((b) => (b.id === ziel ? [] : b.artikel || []).filter((x) => x.a > 0 && artikelSchluessel(artikelName(x.n, l.buch.namen)) === k).map((x) => Math.round(x.c / x.a))); }),
    /** Von Hand berichtigt oder bestätigt, alles in einem Schreiben. `lernen`: so gelesen → so heißt es, nur wenn es dasselbe Wort sein kann. Gibt zurück, was dafür in der Namensliste stand (für „Rückgängig“). */
    bonBerichtigen: (ziel: string, e: { artikel?: Artikel[]; cent?: number; lernen?: [string, string]; vergessen?: Array<[string, string | null]>; geprueft?: boolean }) => schreiben(e.geprueft ? "Bon geprüft" : "Bon berichtigt", ({ buch, satz }) => {
      const f = buch.offen[ziel], r = f ? null : satz(ziel); if (e.cent !== undefined && (!Number.isInteger(e.cent) || e.cent <= 0)) throw new Error("Bitte einen Betrag eintragen.");
      if (r && e.cent !== undefined && vomAuszug(r)) throw new Error("Dieser Betrag steht so im Kontoauszug. Stimmt er nicht, nimm die Buchung heraus.");
      if (e.artikel) { if (f) f.artikel = alsArtikel(e.artikel); else r!.data.artikel = alsArtikel(e.artikel); } if (e.cent !== undefined) { if (f) f.bon = { ...f.bon, cent: e.cent, summeSicher: true }; else r!.data.amountCents = e.cent; }
      if (r && e.geprueft !== undefined) { if (e.geprueft) r.data.geprueft = 1; else delete r.data.geprueft; }
      for (const [k, war] of e.vergessen || []) if (war === null) delete buch.namen[k]; else buch.namen[k] = war;
      const [alt, neu] = e.lernen || ["", ""], k = artikelSchluessel(alt), n = text(neu, 60); if (!alt || !n || !verlesen(alt, n)) return [] as Array<[string, string | null]>;
      const war = [...Object.keys(buch.namen).filter((x) => artikelSchluessel(buch.namen[x]) === k), k].filter((x, i, l) => l.indexOf(x) === i).map((x): [string, string | null] => [x, Object.prototype.hasOwnProperty.call(buch.namen, x) ? buch.namen[x] : null]); for (const [x] of war) buch.namen[x] = n; return war;
    }),
    // ---------- Privat oder Firma (0.9.80) ----------
    trennt: (l: { buch: Buch }) => l.buch.firma[AN] === "1", firmaCent: (b: Einkauf) => (b.umbuchung ? 0 : firmaCent(b)),
    trennen: (an: boolean) => schreiben("Privat und Firma", ({ buch }) => { buch.firma[AN] = an ? "1" : "0"; }),
    /** Artikel (oder alle) einer Ausgabe umstellen und für das nächste Mal merken. Ohne Artikel gilt es für die ganze Ausgabe. Geht auch bei einem Bon, zu dem noch eine Frage offen ist. */
    firmaSetzen: (ziel: string, nummern: number[] | "alle", firma: boolean) => schreiben(firma ? "Für die Firma" : "Privat", ({ buch, satz }) => { const o2 = buch.offen[ziel], r = o2 ? null : satz(ziel), l = alsArtikel(o2 ? o2.artikel : r!.data.artikel);
      if (!l.length && r) { if (firma) r.data.firma = 1; else delete r.data.firma; return; }
      l.forEach((x, i) => { if (nummern !== "alle" && !nummern.includes(i)) return; if (firma) x.f = 1; else delete x.f; if (x.x) return; const k = ware(artikelName(x.n, buch.namen)); if (k === "w:") return; if (firma) buch.firma[k] = "1"; else delete buch.firma[k]; }); if (o2) o2.artikel = l; else r!.data.artikel = l; }),
    /** Stand auf der Einkaufsliste aus Mein Rezeptbuch: dann ist es privat, auch wenn es beim letzten Mal Firma war. Von Hand Gesetztes bleibt. Gibt zurück, ob sich etwas geändert hat. */
    async listeIstPrivat(l: Lesung, aufListe: (id: string, name: string) => boolean): Promise<boolean> { const t = l.echte.filter((b) => b.artikel?.some((x) => x.f === 2 && aufListe(b.id, x.n))).map((b) => b.id); if (!t.length) return false;
      await schreiben("Von der Einkaufsliste, also privat", ({ satz }) => { for (const id of t) { const d = satz(id).data; d.artikel = alsArtikel(d.artikel).map((x) => { if (x.f === 2 && aufListe(id, x.n)) delete x.f; return x; }); } }); return true; },
    // ---------- Meldungen der Bank-App ----------
    /** Gemeldete Kartenzahlungen, alle in einem Schreiben. Jede zählt einmal: zuerst beantwortet sie die Frage zu einem Bon („Wie bezahlt?“), dann hängt sie sich an die Buchung, die schon dasteht,
     *  sonst wird sie eine vorgemerkte Ausgabe. `null`: noch kein Anfang oder kein Konto – die Meldungen bleiben dann beim Gerät liegen. */
    async meldungenAufnehmen(l: Roh[], konto: string): Promise<{ neu: Array<{ id: string; titel: string; cent: number }>; angehaengt: number; unklar: number } | null> {
      const x = await H.lesen(); if (!x.buch.start || !x.konten.some((k) => k.id === konto)) return null; const aus = { neu: [] as Array<{ id: string; titel: string; cent: number }>, angehaengt: 0, unklar: 0 }; if (!l.length) return aus;
      return schreiben("Kartenzahlungen gemeldet", (h) => { const { akte, buch, neu, satz, buchungen } = h, da = new Set(akte.records.map((r) => String(r.data.meldung || "")).filter(Boolean)); // auch herausgenommene: sie kommen nicht wieder
        const merken = (id: string, m: Roh, laden: string) => Object.assign(satz(id).data, { meldung: m.id, gemeldet: laden, gemeldetUm: m.zeit });
        for (const m of [...l].sort((a, b) => a.zeit - b.zeit)) { if (da.has(m.id)) continue; const z = meldungLesen(m); if (!z) { aus.unklar++; continue; } if (z.tag < buch.start!.am) continue; da.add(m.id); const laden = z.laden || "Kartenzahlung";
          // Das andere Gerät hat diese Zahlung schon gemeldet, hier kommt dieselbe Mitteilung noch einmal an: ein Einkauf, keine Frage
          const drueben = nochmal(z, m.zeit, buchungen().filter((b) => b.wo !== BAR && b.cent < 0 && b.meldung && !satz(b.id).data.meldung).map((b) => { const d = satz(b.id).data; return { id: b.id, am: b.am, cent: b.cent, laden: String(d.gemeldet ?? ""), zeit: Number(d.gemeldetUm) || 0 }; }));
          if (drueben) { satz(drueben).data.meldung = m.id; aus.angehaengt++; continue; }
          const frage = Object.entries(buch.offen).filter(([k, f]) => !buch.gesehen[k] && f.bon.cent === z.cent && !f.bon.rueckgabe && (f.bon.zahlart === "" || f.bon.zahlart === "karte") && (!f.bon.tag || Math.abs(tageZwischen(f.bon.tag, z.tag)) <= 1));
          // Dieselbe Zahlung war schon gemeldet? Dann nie still zählen und nie still weglassen: sie kommt dazu und die App fragt „Gehört das zusammen?“
          const schon = nochmal(z, m.zeit, buchungen().filter((b) => b.wo !== BAR && b.cent < 0 && b.meldung).map((b) => { const d = satz(b.id).data; return { id: b.id, am: b.am, cent: b.cent, laden: d.gemeldet === undefined ? b.gegen || b.titel : String(d.gemeldet), zeit: Number(d.gemeldetUm) || 0 }; }));
          if (frage.length === 1 && !schon) { const [k, f] = frage[0], r = zaehlen(h, k, { cent: -z.cent, wo: kontoFuer(x.konten, f.bon.karte) || konto, titel: f.titel, am: f.bon.tag || z.tag }); merken(r.id, m, z.laden); aus.angehaengt++; continue; }
          const p = zurMeldung(z, buchungen().filter((b) => b.wo !== BAR && b.cent < 0 && !b.meldung && !b.umbuchung).map((b) => ({ id: b.id, am: b.am, cent: b.cent, name: `${b.titel} ${b.gegen}` })));
          if (p.id && (!schon || p.klingt)) { merken(p.id, m, z.laden); aus.angehaengt++; continue; }
          const e = { wo: konto, cent: -z.cent, titel: laden, gegen: laden, am: z.tag, stand: "vorgemerkt" as const }, r = neu("payment", { ...zahlung({ ...e, regel: schon ? undefined : regelZu(h, e) }), meldung: m.id, gemeldet: z.laden, gemeldetUm: m.zeit, eingang: new Date(m.zeit).toISOString(), ...(schon || p.offen ? { vielleicht: schon || p.offen } : {}) }, "Portemonnaie"); aus.neu.push({ id: r.id, titel: laden, cent: -z.cent }); }
        return aus; });
    },
    // ---------- Was habe ich gekauft ----------
    /** Artikel für schon gezählte Bons nachlesen (Bestand aus 0.9.69), höchstens `n` auf einmal. Gibt zurück, wie viele noch fehlen. */
    async artikelNachtragen(n = 15): Promise<number> {
      const l = await H.lesen(), ohne = l.echte.filter((b) => b.bon && !b.teil && b.cent < 0 && !b.artikel); if (!ohne.length) return 0;
      const dok = new Map((await listLocalDocuments(await browserVault())).map((d) => [d.id, d])), aus = new Map<string, Artikel[]>();
      for (const b of ohne.slice(0, n)) { const d = dok.get(b.bon!); aus.set(b.id, d ? artikelLesen(await zeilenVon(d), b.cent) : []); }
      await schreiben("Artikel von Bons gelesen", ({ akte }) => { for (const r of akte.records) if (aus.has(r.id) && lebt(r) && !r.data.artikel) r.data.artikel = aus.get(r.id); }); return Math.max(0, ohne.length - n);
    },
    /** Artikel eines Einkaufs, von Hand berichtigt. Der Betrag der Buchung ändert sich dadurch nie. */
    /** Einen herausgenommenen Artikel wieder an seinen Platz. Nur dieser eine: was sonst an der Liste geändert wurde, bleibt. */
    artikelZurueck: (id: string, nr: number, a: Artikel) => schreiben("Artikel zurückgeholt", ({ satz }) => { const r = satz(id), l = alsArtikel(r.data.artikel); l.splice(Math.min(nr, l.length), 0, ...alsArtikel([a])); r.data.artikel = l; }),
    artikelSetzen: (id: string, l: Artikel[]) => schreiben("Artikel geändert", ({ satz }) => { satz(id).data.artikel = alsArtikel(l); }),
    /** So heißt die Ware künftig in der Liste, auch auf späteren Bons. Leer = wieder wie auf dem Bon. */
    wareNennen: (alt: string, neu: string) => schreiben("Ware benannt", ({ buch }) => { const k = artikelSchluessel(alt), n = text(neu, 60); if (!k) return;
      for (const [v, z] of Object.entries(buch.namen)) if (artikelSchluessel(z) === k) { if (n) buch.namen[v] = n; else delete buch.namen[v]; }
      if (n && artikelSchluessel(n) !== k) buch.namen[k] = n; else if (n && n !== alt) buch.namen[k] = n; else delete buch.namen[k]; }),
    /** Bestätigt oder verneint: dieser Artikel ist diese Zeile der Einkaufsliste. `null` vergisst es wieder. */
    listeLernen: (neu: Record<string, string | null>) => schreiben("Artikel der Einkaufsliste zugeordnet", ({ buch }) => { for (const [k, w] of Object.entries(neu)) if (w) buch.liste[k] = w; else delete buch.liste[k]; }),
    waren: (l: Lesung, monat: string | null) => waren(l.echte.filter((b) => !b.umbuchung), l.buch.namen, (b) => !monat || monatVon(b.am) === monat),
    artikelRest, stueckpreis, artikelSchluessel,
    /** Bon aus dem Portemonnaie ablegen; dieselbe Datei liegt nur einmal in der Akte. */
    /** Fotografiert, aber noch nicht erledigt: das Foto wartet hier, bis der Bon gezählt, abgelegt oder verworfen ist. Geht das Merken nicht (Speicher voll), wird trotzdem gelesen. */
    async bonMerken(f: File): Promise<number> { const db = await merkOeffnen(BONS_DB, "bon"); try {
      for (let mal = 0; ; mal++) { const id = bonNr = Math.max(bonNr + 1, Date.now() * 1000 + Math.floor(Math.random() * 1000)); try { await merkZugriff(db, "bon", "readwrite", (x) => x.add(f, id)); return id; } catch (e) { if (mal > 3) throw e; } } } finally { db.close(); } },
    async bonVergessen(id: number | null): Promise<void> { if (id == null) return; const db = await merkOeffnen(BONS_DB, "bon"); try { await merkZugriff(db, "bon", "readwrite", (x) => x.delete(id)); } catch { /* wird beim nächsten Öffnen noch einmal gelesen und dann gefragt */ } finally { db.close(); } },
    /** Endete die App genau zwischen Zählen und Streichen, liegt das Foto noch da, ist aber erledigt. */
    bonErledigt: (l: Lesung, id: number) => !!l.buch.gesehen[fotoMarke(id)],
    async bonGemerkt(): Promise<Array<{ id: number; datei: File }>> { const db = await merkOeffnen(BONS_DB, "bon"); try { const k = (await merkZugriff(db, "bon", "readonly", (x) => x.getAllKeys())) || [], w = (await merkZugriff(db, "bon", "readonly", (x) => x.getAll())) || []; return k.map((id, i) => ({ id: Number(id), datei: w[i] as File })).filter((x) => x.datei instanceof Blob); } finally { db.close(); } },
    async bonAblegen(f: File, t: string, b: Bon) { f = await o.fotoKleiner(f).catch(() => f); const schon = await liegtSchon(f); if (schon.id) return schon.id; return (await saveLocalDocument(await browserVault(), f, { category: BON_BEREICH, documentDate: b.tag, notes: `Bon aus dem Portemonnaie${b.cent ? ` – ${formatEuro(b.cent)}` : ""}`, titel: `Bon ${b.laden || "Einkauf"}`.slice(0, 200), textAuszug: t || null, andereDatei: true /* gleicher Name und gleiche Größe sind kein Beweis: Kameras nennen jedes Foto gleich */, ...schon.wahl })).id; },
    /** Bon zählen (Schlüssel: Unterlage, im Stapel „Unterlage#Nummer“). */
    bonZaehlen: (schl: string, e: { cent: number; wo: string; titel: string; am: string; fach?: string; artikel?: Artikel[]; karte?: string; /** Kennung des gemerkten Fotos: im selben Schreiben als erledigt vermerkt */ foto?: number | null }) => schreiben("Bon gezählt", (h) => { if (e.foto) h.buch.gesehen[fotoMarke(e.foto)] = "ja"; return zaehlen(h, schl, e); }),
    bonNicht: (schl: string, an = true) => schreiben(an ? "Bon nur abgelegt" : "Bon wieder offen", ({ buch }) => { if (an) buch.gesehen[schl] = "nein"; else delete buch.gesehen[schl]; }),
    // ---------- Handy und Tablet abgleichen (0.9.75; Netz und Schlüssel in src/abgleich.ts) ----------
    /** Eine Runde: was hier geändert wurde, bekommt seine Zeit; was die anderen Geräte haben, kommt dazu; das Ergebnis geht in einem Schreiben ins Register. Geschrieben wird nur, wenn sich hier etwas ändert.
     *  `erst`: dieses Gerät kommt gerade dazu – bei Fächern und Gelerntem gilt im Zweifel das andere. */
    async abgleichen(heft: Heft, geraet: string, fern: Heft[], erst = false, leeren = false, stand = 0, spur = ""): Promise<{ heft: Heft; neu: number; anders: boolean; stand: number; spur: string }> {
      // Ein älteres Register als beim letzten Mal (aus einer Registersicherung zurückgeholt): seine alten Werte sind keine neuen Änderungen, es holt nur auf
      const rechnen = (akte: Akte, buch: Buch, alt: boolean) => { const h = structuredClone(heft), flach = flachAus(akte.records, akte.relations, buch, h, geraet), jetzt = Date.now(), zeit = new Map(akte.records.filter((r) => r.data.gid).map((r) => [`${r.recordType === "payment" ? "z" : "k"}:${r.data.gid}`, Date.parse(r.updatedAt) || jetzt])), buchZeit = Date.parse(akte.records.find((r) => r.id === buch.id)?.updatedAt || "") || jetzt;
        heftMerken(h, alt ? Object.fromEntries(Object.entries(flach).filter(([id]) => !heft[id])) : flach, geraet, (id) => Math.min(jetzt, zeit.get(id) ?? (erst ? 1 : buchZeit))); for (const f of fern) mischen(h, f); zwillinge(h, geraet, jetzt); return { h, flach }; };
      const alt = (a: Akte, nr: number) => nr < stand || spurFehlt(a, spur) || registerFremd(a.records, heft);
      const { akte: roh, revision } = await akteLesen(), akte = roh as unknown as Akte;
      if (!leeren && !gidFehlt(akte.records)) { const buch = buchAus(akte.records), { h, flach } = rechnen(akte, buch, alt(akte, revision)); if (!aendertHier(akte as never, buch, h, flach)) return { heft: h, neu: 0, anders: false, stand: revision, spur: spurVon(akte) }; }
      const erg = await schreiben(fern.length ? "Mit dem anderen Gerät abgeglichen" : "Für den Abgleich vorbereitet", (x) => {
        const eigenes = leeren ? (gidSetzen(x.akte, x.buch), buchBild(x.akte.records, x.buch)) : null; if (leeren) leerMachen(x); // in demselben Schreiben: das eigene Buch ist nie weg, ohne dass das andere schon dasteht
        gidSetzen(x.akte, x.buch); const { h, flach } = rechnen(x.akte, x.buch, alt(x.akte, revision)), frisch = anwenden(x as never, h, flach);
        // „Wie bezahlt?“ zu einem Bon hier: das andere Gerät hat die Zahlung inzwischen gemeldet
        for (const [k, f] of Object.entries(x.buch.offen)) { if (x.buch.gesehen[k] || f.bon.cent === null || !f.bon.tag || f.bon.rueckgabe || f.bon.zahlart === "bar" || f.bon.zahlart === "gemischt") continue; const da = x.buchungen().filter((b) => b.meldung && !mitBon(b) && b.cent < 0), m = zurMeldung({ cent: f.bon.cent, laden: f.titel, tag: f.bon.tag }, da.map((b) => ({ id: b.id, am: b.am, cent: b.cent, name: `${b.titel} ${b.gegen}` }))), y = da.find((b) => b.id === m.id); if (y) zaehlen(x, k, { cent: -f.bon.cent, wo: y.wo, titel: f.titel, am: f.bon.tag }); }
        if (eigenes) buchAufheben(x.akte.records, x.buch, eigenes, x.jetzt);
        return { heft: h, neu: frisch.length, anders: true, stand: revision + 1 }; // so steht das Register nach diesem Schreiben
      });
      return { ...erg, spur: spurVon((await akteLesen()).akte) }; // erst das Schreiben setzt seinen Eintrag
    },
    // ---------- Neu anfangen, hinaus ----------
    /** Leert Buchungen, Stände und Regelmäßiges. Fächer und Gelerntes bleiben, Bons und Auszüge bleiben in der Akte. Gibt zurück, was für „Rückgängig“ nötig ist. */
    neuAnfangen: () => schreiben("Portemonnaie neu angefangen", leerMachen),
    neuAnfangenZurueck: (z: { ids: string[]; alt: Pick<Buch, "regelmaessig" | "weg" | "anker" | "start" | "gesehen" | "offen"> }) => schreiben("Neuanfang zurückgenommen", ({ akte, buch, jetzt }) => { for (const r of akte.records) if (z.ids.includes(r.id)) { r.status = "aktiv"; r.updatedAt = jetzt; } neuanfangZurueck(buch as never, z.alt as never); }),
    /** Das Haushaltsbuch, das beim Verbinden ersetzt wurde, gilt wieder; das jetzige liegt danach an seiner Stelle. Nur ohne laufenden Abgleich, sonst ginge es zum anderen Gerät. Gibt die Zahl der Buchungen zurück. */
    vorherHolen: () => schreiben("Früheres Haushaltsbuch zurückgeholt", (x) => { const [v, ...rest] = x.buch.vorher || []; if (!v) throw new Error("Hier liegt kein früheres Haushaltsbuch."); gidSetzen(x.akte, x.buch); const jetziges = buchBild(x.akte.records, x.buch); x.buch.vorher = rest; leerMachen(x);
      const n = buchHolen(x.akte.records, x.buch, v, x.jetzt); buchAufheben(x.akte.records, x.buch, jetziges, x.jetzt); return n; }),
    /** Kennung je Buchung, auf allen Geräten dieselbe. Geschrieben wird nur, wenn eine fehlt. */
    async gids(): Promise<Record<string, string>> {
      const lies = async () => (await akteLesen()).akte as unknown as Akte; let a = await lies(); if (gidFehlt(a.records)) { await schreiben("Kennungen vergeben", ({ akte, buch }) => gidSetzen(akte, buch)); a = await lies(); }
      return Object.fromEntries(a.records.filter((r) => r.recordType === "payment" && lebt(r) && r.data.gid).map((r) => [r.id, String(r.data.gid)]));
    },
    /** Monatsdatei für BookLedgerPro (Fassung 1). Geschätztes geht nie hinaus; ein nachgetragener Stand steht als eigener Posten darin, damit Anfang und Ende aufgehen. */
    monatsdatei(l: Lesung, monat: string) {
      const vor = letzterTag(monatPlus(monat, -1)), fach = (wo: string, start: number) => { const a = l.buch.anker[wo] || [];
        return { anfangCent: standAm(l.echte, wo, a, vor, start), posten: [...l.echte.filter((b) => b.wo === wo && monatVon(b.am) === monat).map((b) => ({ id: b.id, datum: b.am, cent: Math.abs(b.cent), richtung: b.cent > 0 ? "ein" : "aus", text: b.titel, gegen: b.gegen, wofuer: b.wofuer, beleg: mitBon(b) ? "Bon in der Akte" : "", ...(wo === BAR ? { vomKonto: b.umbuchung } : { zurKasse: b.umbuchung }) })),
          ...nichtZugeordnet(l.echte, wo, a).filter((r) => monatVon(r.am) === monat).map((r) => ({ id: `rest-${r.am}`, datum: r.am, cent: Math.abs(r.cent), richtung: r.cent > 0 ? "ein" : "aus", text: "Nicht zugeordnet (Stand nachgetragen)" }))] }; };
      return baueMonatsdatei({ monat, quelle: "familienakte", faecher: [{ fach: "bargeld", name: "Bargeld", ...fach(BAR, 0) }, ...l.konten.map((k) => ({ fach: "bank", name: k.name, bank: k.bank, iban: k.iban, ...fach(k.id, k.anfangCent) }))] });
    },
    monatsdateiName,
    /** Alles Gekaufte des Monats als Tabelle, eine Zeile je Posten. */
    warenCsv(l: Lesung, monat: string) {
      const z = (t: string) => `"${(/^[=+\-@\t]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`, w = H.waren(l, monat), geld = (c: number) => formatEuro(c).replace(/\s?€/, "");
      return ["Datum;Was;Anzahl;Betrag;Laden", ...w.waren.flatMap((x) => x.kaeufe.map((k) => ({ ...k, name: x.name }))).sort((a, b) => a.am.localeCompare(b.am)).map((k) => [k.am, z(k.name), k.e === "g" && k.m ? z(`${k.m} g`) : String(k.a).replace(".", ","), geld(k.c), z(k.laden)].join(";"))].join("\r\n");
    },
    /** Der Monat als Tabelle. Text, der wie eine Formel beginnt, bekommt ein Hochkomma (sonst rechnet Excel ihn aus). */
    csv(l: Lesung, monat: string) {
      const z = (t: string) => `"${(/^[=+\-@\t]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`, name = new Map<string, string>(l.buch.faecher.map((f) => [f.id, f.name])), ort = new Map<string, string>([[BAR, "Bargeld"], ...l.konten.map((k) => [k.id, k.name] as [string, string])]), geld = (c: number) => formatEuro(Math.abs(c)).replace(/\s?€/, "");
      return ["Datum;Was;Fach;Bargeld oder Konto;Einnahme;Ausgabe;Stand", ...l.alle.filter((b) => monatVon(b.am) === monat).map((b) => [b.am, z(b.titel), z(b.umbuchung ? "Umbuchung" : b.cent > 0 ? "" : name.get(H.fach(l, b)) || ""), z(ort.get(b.wo) || ""), b.cent > 0 ? geld(b.cent) : "", b.cent < 0 ? geld(b.cent) : "", b.stand === "geschaetzt" ? "geschätzt" : b.stand === "bestaetigt" ? "bestätigt" : b.stand].join(";"))].join("\r\n");
    },
  };
  return H;
}
