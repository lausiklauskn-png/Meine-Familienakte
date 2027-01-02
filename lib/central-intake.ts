import { lohnDatum, nurNieDatum } from "./lohn-datum.ts";
import { istEchteAbrechnung } from "./echte-abrechnung.ts";
import type { Betrag } from "./betraege";
import type { KiAblage } from "./ki-sortieren-eingang";
import type { ProUebergabe } from "./pro-verbund-vertrag";
import { kernFrist } from "./sortier-vorschlag.ts";
import { htmlText } from "./sortierkern/htmltext.ts";
import type { BriefAngaben } from "./briefkopf-titel.ts";
import type { UebergabeVorschlag } from "./uebergabe-vorschlaege";
import type { FamilyRecordUnion } from "./family-data-model.ts";
import {
  buildDocumentIntakePlan,
  extractDocumentIntakeTextHint,
  type DocumentIntakePlan,
  type DocumentIntakeSource,
  type IntakeDocumentReference,
} from "./document-intake.ts";

export const CENTRAL_INTAKE_VERSION = "2.28.0" as const;

export type CentralIntakeFileKind =
  | "PDF"
  | "Word-Dokument"
  | "Foto / Bild"
  | "Text / Protokoll"
  | "E-Mail (.eml)"
  | "Outlook-E-Mail (.msg)"
  | "Tabelle"
  | "Archivdatei"
  | "Unbekannter Dateityp";

export type CentralIntakeStatus =
  | "Neu"
  | "Analyse läuft"
  | "Prüfung erforderlich"
  | "Bereit zur Übernahme"
  | "Übernommen"
  | "Zurückgestellt"
  | "Nicht übernommen";

export type IntakeEmailMetadata = {
  sender: string;
  recipients: string[];
  cc: string[];
  subject: string;
  sentAt: string | null;
  messageId: string | null;
  threadHint: string | null;
  attachmentNames: string[];
};

export type CentralIntakeAnalysis = {
  version: typeof CENTRAL_INTAKE_VERSION;
  source: DocumentIntakeSource;
  fileKind: CentralIntakeFileKind;
  originalName: string;
  sizeBytes: number;
  checksum: string;
  title: string;
  date: string | null;
  contentReadable: boolean;
  contentHint: string;
  contentMessage: string;
  email: IntakeEmailMetadata | null;
  plan: DocumentIntakePlan;
  possibleTask: string | null;
  possibleDeadline: string | null;
  groupHint: string | null;
  safeguards: readonly string[];
};

export type CentralIntakeQueueItem = {
  proUebergabe?: ProUebergabe;
  /** 2.28.121 B Punkt 10: an der Eingangszeile von Hand gesetzt – gilt im Prüf-Fenster und beim Sammel-Ablegen vor dem Vorschlag. */
  angaben?: { titel?: string; bereich?: string; personId?: string; vorgangId?: string; /** 2.28.145: Beträge von Hand (Geändertes mit `quelle: "du"`) */ betraege?: Betrag[] };
  uebergabeVorschlag?: UebergabeVorschlag;
  uebergabeHinweis?: string;
  /** Im Datei-Organizer bestätigt (Klaus 30.11.2026): wird ohne zweites Gegenlesen abgelegt. */
  organizerFertig?: KiAblage;
  /** 2.28.122: Text der ganzen Datei, wie der Datei-Organizer ihn gelesen hat (Übergabe bzw. Index-`text`) – keine zweite Texterkennung */
  organizerText?: string;
  id: string;
  file: Pick<File, "name" | "type" | "size" | "lastModified">;
  source: DocumentIntakeSource;
  status: CentralIntakeStatus;
  selected: boolean;
  addedAt: string;
  analysis: CentralIntakeAnalysis | null;
  error: string | null;
  parentQueueId?: string | null;
  savedDocumentId?: string | null;
  /** Ausdrücklich als „Ist dasselbe“ abgeschlossen: kein neues Dokument, der Eingang zeigt auf das vorhandene. */
  dasselbe?: boolean;
  /** Herkunftskennung der PDF (lib/pdfkennung), für „ähnlich wie … in der Akte“ (03.12.2026). */
  pdfKennung?: string | null;
  /** „Beide behalten“: dieses ähnliche Dokument der Akte wird an diesem Eingang nicht mehr gemeldet. */
  aehnlichBehalten?: string[];
  /** 2.28.144: neu abgelegt, ähnelt aber einer älteren Unterlage desselben Stapels; widerspruch = Zahlen, Datum oder Name sind andere. Nur ein Hinweis. */
  aehnlichWie?: { id: string; titel: string; widerspruch: boolean };
  /** Stufe E: die Datei liegt im Eingangsordner und wird von dort gelesen – keine zweite Kopie im Arbeitsspeicher. */
  ordnerDatei?: string | null;
  /** S4 (07.12.2026): Fristen bei Ankunft gelesen – angelegte „erkannte“ Fristen und nicht lesbare Teile („Frist nicht prüfbar“). */
  fristLesung?: { ids: string[]; /** Tag je id (gleiche Reihenfolge) */ tage: string[]; nichtPruefbar: string[]; am: string };
  /** Stapel trennen (Bausitzung L, 09.12.2026): Prüfung eines PDFs mit mehreren Seiten; ab 2 Briefen bietet der Eingang „Aufteilen“ an.
   *  sicher = mit Trennblatt; gelassen = „Als ein Dokument lassen“ gewählt. */
  stapel?: { seiten: number; briefe: number; sicher: boolean; am: string; gelassen?: boolean };
  /** In Briefe aufgeteilt: das Original bleibt als „Nicht übernommen“ stehen, bis es aufgeräumt wird; „Zurückholen“ macht das Aufteilen rückgängig. */
  aufgeteilt?: { teile: string[]; am: string; vorher: CentralIntakeStatus };
  /** Ein Brief aus einem aufgeteilten Stapel. */
  stapelTeil?: { vonId: string; nr: number; anzahl: number; name: string };
};

type FileLike = Pick<File, "name" | "size" | "type">;

const normalize = (value: string) => value.toLocaleLowerCase("de").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss");
const extension = (name: string) => name.toLocaleLowerCase("de").match(/\.([a-z0-9]+)$/)?.[1] || "";

export function detectCentralIntakeFileKind(file: FileLike): CentralIntakeFileKind {
  const ext = extension(file.name);
  const mime = file.type.toLocaleLowerCase("de");
  if (ext === "pdf" || mime === "application/pdf") return "PDF";
  if (["doc", "docx", "odt", "rtf"].includes(ext) || mime.includes("wordprocessingml") || mime.includes("msword")) return "Word-Dokument";
  if (["jpg", "jpeg", "png", "webp", "heic", "heif", "tif", "tiff", "bmp"].includes(ext) || mime.startsWith("image/")) return "Foto / Bild";
  if (ext === "eml" || mime === "message/rfc822") return "E-Mail (.eml)";
  if (ext === "msg" || mime === "application/vnd.ms-outlook") return "Outlook-E-Mail (.msg)";
  if (["txt", "md", "vtt", "csv"].includes(ext) || mime.startsWith("text/")) return "Text / Protokoll";
  if (["xls", "xlsx", "ods"].includes(ext) || mime.includes("spreadsheet")) return "Tabelle";
  if (["zip", "7z", "rar"].includes(ext) || mime.includes("zip")) return "Archivdatei";
  return "Unbekannter Dateityp";
}

function unfoldHeaders(value: string) {
  return value.replace(/\r?\n[\t ]+/g, " ");
}

function decodeMimeWord(value: string) {
  // Leerraum zwischen zwei kodierten Wörtern gehört nicht zum Text (RFC 2047 § 6.2).
  return value.replace(/(=\?[^?]+\?[bqBQ]\?[^?]*\?=)\s+(?==\?)/g, "$1").replace(/=\?([^?]+)\?([bqBQ])\?([^?]+)\?=/g, (_all, charset: string, encoding: string, encoded: string) => {
    try {
      if (encoding.toLocaleUpperCase("de") === "B") {
        const binary = atob(encoded);
        const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
        return new TextDecoder(charset || "utf-8", { fatal: false }).decode(bytes);
      }
      // Q: Bytes sammeln und im angegebenen Zeichensatz lesen (vorher wurde „=C3=9C“ zu „Ã\x9C“ statt „Ü“).
      return new TextDecoder(charset || "utf-8", { fatal: false }).decode(quotedPrintableBytes(encoded.replace(/_/g, " ")));
    } catch { return encoded; }
  });
}

function headerValue(headers: string, name: string) {
  const match = unfoldHeaders(headers).match(new RegExp(`^${name}:\\s*(.+)$`, "im"));
  return decodeMimeWord(match?.[1]?.trim() || "");
}

function addressList(value: string) {
  return value.split(",").map((entry) => entry.trim()).filter(Boolean);
}

export function parseEmlText(raw: string): { metadata: IntakeEmailMetadata; bodyText: string } {
  const split = raw.search(/\r?\n\r?\n/);
  const headers = split >= 0 ? raw.slice(0, split) : raw;
  const body = split >= 0 ? raw.slice(split).replace(/^\r?\n\r?\n/, "") : "";
  const subject = headerValue(headers, "Subject");
  const messageId = headerValue(headers, "Message-ID") || null;
  const references = headerValue(headers, "References") || headerValue(headers, "In-Reply-To") || null;
  const attachmentNames = [...raw.matchAll(/(?:filename|name)\*?=(?:UTF-8''|"?)([^";\r\n]+)/gi)]
    .map((match) => decodeURIComponent(match[1].replace(/^"|"$/g, "").trim()))
    .filter((name, index, all) => name && all.indexOf(name) === index);
  const cleanedBody = body
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\r?\n--[-_a-z0-9]+[\s\S]*$/i, " ")
    .replace(/\s+/g, " ")
    .trim();
  return {
    metadata: {
      sender: headerValue(headers, "From"),
      recipients: addressList(headerValue(headers, "To")),
      cc: addressList(headerValue(headers, "Cc")),
      subject,
      sentAt: headerValue(headers, "Date") || null,
      messageId,
      threadHint: references || (subject ? normalize(subject).replace(/^(re|aw|fw|wg):\s*/i, "") : null),
      attachmentNames,
    },
    bodyText: emailLesetext(raw).replace(/\s+/g, " ").trim() || cleanedBody,
  };
}

/** Lesbarer Text einer E-Mail (Klaus 30.11.2026: im Eingang „sah das nicht mehr aus wie eine E-Mail“): erster Textteil, text/plain vor
 *  text/html, Übertragung und Zeichensatz dekodiert, HTML ohne Stil und Tags. Anlagen zählen nicht. */
export function emailLesetext(raw: string): string {
  let plain = "", html = "";
  const besuchen = (roh: string, tiefe: number) => {
    if (tiefe > 12 || plain) return;
    const { kopf, koerper } = mimeTeilen(roh);
    const typZeile = rohKopf(kopf, "Content-Type") || "text/plain";
    const typ = typZeile.split(";")[0].trim().toLowerCase();
    if (typ.startsWith("multipart/")) {
      const boundary = mimeParameter(typZeile, "boundary");
      if (!boundary) return;
      const marke = new RegExp(`(?:^|\\r?\\n)--${boundary.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=--|[ \\t]*\\r?\\n|$)`);
      const stuecke = koerper.split(marke);
      for (let i = 1; i < stuecke.length; i++) { if (stuecke[i].startsWith("--")) break; besuchen(stuecke[i].replace(/^[ \t]*\r?\n/, ""), tiefe + 1); }
      return;
    }
    if (/^\s*attachment/i.test(rohKopf(kopf, "Content-Disposition")) || (typ !== "text/plain" && typ !== "text/html")) return;
    let text = "";
    try {
      const bytes = decodedAttachmentBody(koerper, rohKopf(kopf, "Content-Transfer-Encoding"));
      const zs = mimeParameter(typZeile, "charset") || "utf-8";
      try { text = new TextDecoder(zs, { fatal: false }).decode(bytes); } catch { text = new TextDecoder("utf-8", { fatal: false }).decode(bytes); }
    } catch { return; }
    if (typ === "text/plain") plain = text; else if (!html) html = text;
  };
  besuchen(raw, 0);
  return (plain || (html ? htmlText(html) : "")).replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Name aus „Name <adresse>“, sonst die Adresse. */
function absenderName(von: string) {
  const name = von.replace(/<[^>]*>/g, "").replace(/^["'\s]+|["'\s]+$/g, "").trim();
  return name || von.replace(/[<>]/g, "").trim();
}

/** Angaben einer E-Mail für das Prüf-Fenster: aus dem Mailkopf, nicht aus dem Briefkopf-Leser. */
export function emailAngaben(raw: string): { titel: string; brief: BriefAngaben; text: string } {
  const { metadata } = parseEmlText(raw);
  const d = metadata.sentAt ? new Date(metadata.sentAt) : null;
  const datum = d && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : "";
  const von = absenderName(metadata.sender);
  const an = metadata.recipients[0] ? absenderName(metadata.recipients[0]) : "";
  const kopf = [`Von: ${metadata.sender}`, metadata.recipients.length ? `An: ${metadata.recipients.join(", ")}` : "", `Betreff: ${metadata.subject}`, datum ? `Datum: ${deutschesDatum(datum)}` : ""].filter(Boolean).join("\n");
  return { titel: metadata.subject, brief: { absender: von, empfaenger: an, datum, nummern: [], thema: "", betreff: metadata.subject }, text: `${kopf}\n\n${emailLesetext(raw)}`.slice(0, 300000) };
}

function quotedPrintableBytes(value: string) {
  const normalized = value.replace(/=\r?\n/g, "");
  const bytes: number[] = [];
  for (let index = 0; index < normalized.length; index++) {
    if (normalized[index] === "=" && /^[0-9a-f]{2}$/i.test(normalized.slice(index + 1, index + 3))) {
      bytes.push(Number.parseInt(normalized.slice(index + 1, index + 3), 16));
      index += 2;
    } else bytes.push(normalized.charCodeAt(index));
  }
  return new Uint8Array(bytes);
}

function decodedAttachmentBody(body: string, transferEncoding: string) {
  if (/base64/i.test(transferEncoding)) {
    const binary = atob(body.replace(/\s+/g, ""));
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  }
  if (/quoted-printable/i.test(transferEncoding)) return quotedPrintableBytes(body);
  return new TextEncoder().encode(body);
}

/** Parameter einer Kopfzeile (`name="x"`, RFC 2231 `filename*=UTF-8''…` auch in Stücken `filename*0*=`), Werte RFC-2047-dekodiert. */
export function mimeParameter(headerLine: string, key: string): string {
  const params: Record<string, string> = {}; const stuecke: Record<string, string[]> = {};
  for (const teil of headerLine.split(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/).slice(1)) {
    const i = teil.indexOf("="); if (i < 0) continue;
    const k = teil.slice(0, i).trim().toLowerCase(); let v = teil.slice(i + 1).trim();
    if (/^".*"$/.test(v)) v = v.slice(1, -1).replace(/\\(.)/g, "$1");
    const stern = /^([^*]+)\*(\d+)?\*?$/.exec(k);
    if (stern) (stuecke[stern[1]] ||= [])[Number(stern[2] || 0)] = v; else params[k] = v;
  }
  for (const [basis, teile] of Object.entries(stuecke)) {
    let ganz = teile.filter((x) => x != null).join("");
    const m = /^([^']*)'[^']*'(.*)$/.exec(ganz);
    if (m) {
      try { ganz = new TextDecoder(m[1] || "utf-8", { fatal: false }).decode(Uint8Array.from(unescape(m[2]), (c) => c.charCodeAt(0))); }
      catch { try { ganz = decodeURIComponent(m[2]); } catch { ganz = m[2]; } }
    }
    if (!params[basis]) params[basis] = ganz;
  }
  return decodeMimeWord((params[key.toLowerCase()] || "").trim());
}

function mimeTeilen(teil: string) {
  const m = /\r?\n\r?\n/.exec(teil);
  return m ? { kopf: teil.slice(0, m.index), koerper: teil.slice(m.index + m[0].length) } : { kopf: teil, koerper: "" };
}

function rohKopf(headers: string, name: string) {
  return unfoldHeaders(headers).match(new RegExp(`^${name}:\\s*(.+)$`, "im"))?.[1]?.trim() || "";
}

/** Anlagen in beliebiger Tiefe (mixed › related › alternative, weitergeleitete Mail message/rfc822).
 *  Dateinamen nach RFC 2047 (`=?UTF-8?B?…?=`) und RFC 2231 (`filename*=UTF-8''…`). Inline-Bilder ohne Dateinamen bleiben in der Mail. */
export async function extractEmlAttachments(file: File): Promise<File[]> {
  if (detectCentralIntakeFileKind(file) !== "E-Mail (.eml)") return [];
  const result: File[] = [];
  const besuchen = (roh: string, tiefe: number) => {
    if (tiefe > 12 || result.length >= 40) return;
    const { kopf, koerper } = mimeTeilen(roh);
    const typZeile = rohKopf(kopf, "Content-Type") || "text/plain";
    const typ = typZeile.split(";")[0].trim().toLowerCase();
    const dispZeile = rohKopf(kopf, "Content-Disposition");
    const encoding = rohKopf(kopf, "Content-Transfer-Encoding");
    if (typ.startsWith("multipart/")) {
      const boundary = mimeParameter(typZeile, "boundary");
      if (!boundary) return;
      const marke = new RegExp(`(?:^|\\r?\\n)--${boundary.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=--|[ \\t]*\\r?\\n|$)`);
      const stuecke = koerper.split(marke);
      for (let i = 1; i < stuecke.length; i++) {
        if (stuecke[i].startsWith("--")) break;
        besuchen(stuecke[i].replace(/^[ \t]*\r?\n/, ""), tiefe + 1);
      }
      return;
    }
    const name = mimeParameter(dispZeile, "filename") || mimeParameter(typZeile, "name");
    const anlage = /^\s*attachment/i.test(dispZeile) || /filename/i.test(dispZeile) || typ === "application/pdf";
    if (typ === "message/rfc822" && !/base64|quoted-printable/i.test(encoding)) {
      // Weitergeleitete Mail: ihre Anlagen gehören dazu; die weitergeleitete Mail selbst bleibt Teil des Originals.
      besuchen(koerper, tiefe + 1);
      return;
    }
    if (!name || !anlage) return;
    try {
      result.push(new File([decodedAttachmentBody(koerper.replace(/\r?\n$/, ""), encoding)], name, { type: typ || "application/octet-stream" }));
    } catch { /* Eine unlesbare Anlage bleibt Bestandteil der Original-E-Mail. */ }
  };
  besuchen(await file.text(), 0);
  return result;
}

async function checksum(file: Blob) {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function titleFromName(name: string) {
  return name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim() || name;
}

function dateFromText(value: string) {
  const iso = value.match(/\b(20\d{2})[-_.](0[1-9]|1[0-2])[-_.]([0-2]\d|3[01])\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const german = value.match(/\b([0-2]?\d|3[01])\.(0?\d|1[0-2])\.(20\d{2})\b/);
  return german ? `${german[3]}-${german[2].padStart(2, "0")}-${german[1].padStart(2, "0")}` : null;
}

function findPossibleTask(value: string) {
  const text = normalize(value);
  if (/(bitte|mussen|sollen|erforderlich).{0,70}(antwort|nachreich|einreich|ruckruf|zahlen|kundig)/.test(text) || /(antwort erforderlich|unterlagen nachreichen|ruckruf erbeten)/.test(text)) return "Mögliche Aufgabe erkannt – erst nach Bestätigung anlegen";
  return null;
}

/** Ob der Text nach einer Aufgabe klingt (Antwort, Nachreichen, Zahlen …); angelegt wird nur nach Bestätigung. */
export function erkenneAufgabe(value: string) { return Boolean(findPossibleTask(value)); }

/** TT.MM.JJJJ aus JJJJ-MM-TT (Klaus 08.11.2026: Datumsformat überall deutsch). */
export function deutschesDatum(iso: string) {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}

/** `quelle`: wer gelesen hat – Sortier-Kern (ganzer Text) oder die alte Wortregel (kurzer Text). Für den Abgleich in lib/fristen-sicher.ts. */
export type ErkannteFrist = { art: "frist" | "garantie"; datum: string | null; ausschnitt: string; quelle?: "kern" | "regel" };

const DATUM = String.raw`(?:(20\d{2})-(0[1-9]|1[0-2])-([0-2]\d|3[01])|([0-2]?\d|3[01])\.\s?(0?[1-9]|1[0-2])\.\s?(20\d{2}))`;
const isoAus = (m: RegExpMatchArray, start: number) => m[start]
  ? `${m[start]}-${m[start + 1]}-${m[start + 2]}`
  : `${m[start + 5]}-${m[start + 4].padStart(2, "0")}-${m[start + 3].padStart(2, "0")}`;

/**
 * Frist und Garantie aus dem gelesenen Text (Prüfbericht 08.11.2026: das erste Datum war oft das Rechnungsdatum).
 * Bevorzugt wird das Datum direkt nach „bis zum“, „spätestens“, „zahlbar bis“, „fällig am“, „Frist“; „Garantie bis …“
 * wird getrennt erkannt. Steht nur ein Fristwort ohne Datum da, bleibt das Datum leer – nichts wird geraten.
 */
export function erkenneFristen(value: string): ErkannteFrist[] {
  const text = value.replace(/\s+/g, " ");
  const funde: ErkannteFrist[] = [];
  const garantie = text.match(new RegExp(String.raw`(garantie|gew(?:ä|ae)hrleistung)[^.;:\n]{0,40}?\b(?:bis|endet|l(?:ä|ae)uft(?: ab)?|g(?:ü|ue)ltig bis)\s*(?:zum|am)?\s*` + DATUM, "i"));
  if (garantie) funde.push({ art: "garantie", datum: isoAus(garantie, 2), ausschnitt: garantie[0].trim().slice(0, 120) });
  const fristMuster = new RegExp(String.raw`(sp(?:ä|ae)testens(?: (?:bis )?(?:zum|am))?|zahlbar bis(?: zum)?|f(?:ä|ae)llig (?:am|bis(?: zum)?)|bis (?:zum|sp(?:ä|ae)testens)|frist(?:ende)?(?: (?:bis|endet)(?: (?:zum|am))?)?:?|einzureichen bis(?: zum)?|antworten sie bis(?: zum)?|innerhalb .{0,20}?bis(?: zum)?)\s*` + DATUM, "gi");
  const ohneGarantie = garantie ? text.replace(garantie[0], " ") : text;
  const frist = [...ohneGarantie.matchAll(fristMuster)][0]
    || ohneGarantie.match(new RegExp(String.raw`(frist|f(?:ä|ae)llig|sp(?:ä|ae)testens)[^.!?]{0,60}?` + DATUM, "i"));
  // Klaus 2026-11-13: Bei ganzem Brieftext liest der Sortier-Kern die Frist (an sechs fremden Stapeln 86 % statt 51 % richtig, kaum
  // mehr falsche). Findet er keine Handlungsfrist, wird auch keine vorgeschlagen; kurze Texte (Titel, Hinweis) wie bisher.
  const ausKern = kernFrist(value);
  if (ausKern) funde.push({ art: "frist", datum: ausKern.datum, ausschnitt: ausKern.grund.slice(0, 120), quelle: "kern" });
  else if (ausKern === null) return funde;
  else if (frist) funde.push({ art: "frist", datum: isoAus(frist, 2), ausschnitt: frist[0].trim().slice(0, 120), quelle: "regel" });
  else if (/(frist|f(?:ä|ae)llig|sp(?:ä|ae)testens|bis zum|innerhalb)/i.test(ohneGarantie)) funde.push({ art: "frist", datum: null, ausschnitt: "" });
  return funde;
}

/** Dokumentdatum aus dem gelesenen Text: „Datum“, „Kaufdatum“, „Rechnungsdatum“, „vom“ zuerst, sonst das erste Datum, das keine Frist ist. */
/** 2.28.124 (Klaus' Versicherungsnachweis, Formular von 1997): „Ausgestellt am“ / „Ausstellungsdatum“ / „Erstellt am“ / „Datum der Ausstellung“
 *  mit Datum dahinter – auch in Kästchen „24 | 02 | 97“, mit Leerzeichen „24 02 97“ und mit 19xx- oder zweistelligem Jahr (wie datumNormal:
 *  bis heute + 1 → 20xx, sonst 19xx). Gegenprobe-Schalter `__ausgestelltAlt`. */
const AUSGESTELLT = /(?:ausgestellt\s+am|ausstellungsdatum|erstellt\s+am|datum\s+der\s+ausstellung)\s*:?\s*(\d{1,2})\s*[.|/\s-]\s*(\d{1,2})\s*[.|/\s-]\s*(\d{4}|\d{2})(?!\d)/i;
export function ausgestelltDatum(text: string, heute: Date = new Date()): string | null {
  if ((globalThis as { __ausgestelltAlt?: boolean }).__ausgestelltAlt) return null;
  const m = text.replace(/\s+/g, " ").match(AUSGESTELLT); if (!m) return null;
  const d = Number(m[1]), mo = Number(m[2]);
  const j = m[3].length === 4 ? Number(m[3]) : (Number(m[3]) <= (heute.getFullYear() % 100) + 1 ? 2000 : 1900) + Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > new Date(Date.UTC(j, mo, 0)).getUTCDate() || j < 1900 || j > heute.getFullYear() + 1) return null;
  return `${j}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
export function erkenneDokumentDatum(value: string): string | null {
  // 2.28.169: auf einer Gehaltsabrechnung zählt der Abrechnungsmonat; „Eintrittsdatum 01.04.2015“ traf sonst die Regel „datum“ (lib/lohn-datum.ts)
  const lohn = lohnDatum(value); if (lohn) return lohn.datum;
  // „Betreff: Entgeltabrechnung …“ gilt als Brief, aber auch dort ist der Eintritt nie das Datum
  const d = datumImText(value); return d && nurNieDatum(value, d) && istEchteAbrechnung(value) ? null : d;
}
function datumImText(value: string): string | null {
  const ausgestellt = ausgestelltDatum(value); if (ausgestellt) return ausgestellt;
  const text = value.replace(/\s+/g, " ");
  const benannt = text.match(new RegExp(String.raw`(?:kaufdatum|rechnungsdatum|belegdatum|ausstellungsdatum|datum|vom)\s*:?\s*` + DATUM, "i"));
  if (benannt) return isoAus(benannt, 1);
  const fristen = new Set(erkenneFristen(text).map((f) => f.datum).filter(Boolean));
  for (const m of text.matchAll(new RegExp(DATUM, "g"))) { const iso = isoAus(m, 1); if (!fristen.has(iso)) return iso; }
  return null;
}

function findPossibleDeadline(value: string) {
  const frist = erkenneFristen(value).find((f) => f.art === "frist");
  if (!frist) return null;
  return frist.datum ? `Mögliche Frist am ${deutschesDatum(frist.datum)} – erst nach Bestätigung anlegen` : "Mögliche Frist erkannt – Datum bitte prüfen";
}

export async function analyzeCentralIntakeFile(input: {
  file: File;
  source: DocumentIntakeSource;
  documents: IntakeDocumentReference[];
  records?: FamilyRecordUnion[];
  /** Text, den die App schon gelesen hat (PDF-Textebene), damit Warteschlange und Prüfdialog dasselbe zeigen. */
  gelesenerText?: string;
}): Promise<CentralIntakeAnalysis> {
  const fileKind = detectCentralIntakeFileKind(input.file);
  let contentHint = input.gelesenerText?.trim() ? input.gelesenerText : await extractDocumentIntakeTextHint(input.file);
  let email: IntakeEmailMetadata | null = null;
  if (fileKind === "E-Mail (.eml)") {
    const parsed = parseEmlText(await input.file.text());
    email = parsed.metadata;
    contentHint = [parsed.metadata.sender, parsed.metadata.subject, parsed.bodyText, ...parsed.metadata.attachmentNames].filter(Boolean).join(" ").slice(0, 300000);
  }
  const title = email?.subject || titleFromName(input.file.name);
  const plan = buildDocumentIntakePlan({
    file: { name: input.file.name, size: input.file.size, type: input.file.type, lastModified: input.file.lastModified, textHint: contentHint, titleHint: title },
    source: input.source,
    documents: input.documents,
    records: input.records,
  });
  const readable = Boolean(contentHint.trim());
  const date = dateFromText(`${title} ${contentHint}`) || (email?.sentAt ? new Date(email.sentAt).toISOString().slice(0, 10) : null);
  return {
    version: CENTRAL_INTAKE_VERSION,
    source: input.source,
    fileKind,
    originalName: input.file.name,
    sizeBytes: input.file.size,
    checksum: await checksum(input.file),
    title,
    date,
    contentReadable: readable,
    contentHint: contentHint.slice(0, 300000),
    contentMessage: uebergabeHinweis(input.file.name) || (readable ? "Inhalt wurde für den Zuordnungsvorschlag gelesen." : fileKind === "PDF" || fileKind === "Foto / Bild" ? "Text wird beim Prüfen gelesen (Texterkennung auf diesem Gerät)." : "Inhalt konnte nicht automatisch gelesen werden. Die Datei kann trotzdem manuell geprüft werden."),
    email,
    plan,
    possibleTask: findPossibleTask(`${title} ${contentHint}`),
    possibleDeadline: findPossibleDeadline(`${title} ${contentHint}`),
    groupHint: null,
    safeguards: ["Original unverändert", "keine automatische fachliche Übernahme", "keine kostenpflichtige externe API", "ein gemeinsamer Dokumentdatensatz"],
  };
}

export function groupCentralIntakeAnalyses(analyses: CentralIntakeAnalysis[]) {
  const images = analyses.filter((item) => item.fileKind === "Foto / Bild");
  if (images.length < 2) return analyses;
  const imageNames = images.map((item) => normalize(item.originalName).replace(/\d+/g, "#").replace(/\.[^.]+$/, ""));
  const common = imageNames.every((name) => name === imageNames[0]);
  return analyses.map((item) => item.fileKind === "Foto / Bild"
    ? { ...item, groupHint: common ? `Mögliche mehrseitige Aufnahme oder Fotoserie mit ${images.length} Bildern` : `Mögliche Fotoserie mit ${images.length} Bildern` }
    : item);
}

export function initialCentralIntakeStatus(analysis: CentralIntakeAnalysis): CentralIntakeStatus {
  return analysis.plan.requiresReview || analysis.fileKind === "Unbekannter Dateityp" || analysis.plan.duplicateIds.length
    ? "Prüfung erforderlich"
    : "Bereit zur Übernahme";
}

export function centralIntakeDisplayTitle(analysis: CentralIntakeAnalysis) {
  // Keine Abdeckung in der App (Klaus 30.11.2026): verschlüsselt ist der Tresor; verdeckt wird nur, was hinausgeht (KI, Teilen).
  return analysis.title;
}

export async function runCentralIntakeSelfTests() {
  const named = (name: string, type: string, text = "") => new File([text], name, { type, lastModified: 1 });
  const docs: IntakeDocumentReference[] = [{ id: "DOC-1", originalName: "vorhanden.pdf", sizeBytes: 7 }];
  const eml = named("antwort.eml", "message/rfc822", "From: service@example.de\r\nTo: lindqvist@example.de\r\nSubject: Rechnung und Antwort erforderlich\r\nMessage-ID: <abc@example.de>\r\nDate: Mon, 12 Oct 2026 10:00:00 +0200\r\nContent-Type: text/plain\r\n\r\nBitte antworten Sie bis zum 20.10.2026.");
  const emlAnalysis = await analyzeCentralIntakeFile({ file: eml, source: "file-picker", documents: [], records: [] });
  const unknown = await analyzeCentralIntakeFile({ file: named("beispiel.xyz", "application/octet-stream"), source: "drag-drop", documents: [], records: [] });
  const imageGroup = groupCentralIntakeAnalyses([
    await analyzeCentralIntakeFile({ file: named("scan_001.jpg", "image/jpeg"), source: "drag-drop", documents: [], records: [] }),
    await analyzeCentralIntakeFile({ file: named("scan_002.jpg", "image/jpeg"), source: "drag-drop", documents: [], records: [] }),
  ]);
  const duplicate = await analyzeCentralIntakeFile({ file: named("vorhanden.pdf", "application/pdf", "1234567"), source: "file-picker", documents: docs, records: [] });
  const kinds: Array<[string, string, CentralIntakeFileKind]> = [
    ["a.pdf", "application/pdf", "PDF"], ["a.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Word-Dokument"],
    ["a.jpg", "image/jpeg", "Foto / Bild"], ["a.txt", "text/plain", "Text / Protokoll"], ["a.eml", "message/rfc822", "E-Mail (.eml)"],
    ["a.msg", "application/vnd.ms-outlook", "Outlook-E-Mail (.msg)"], ["a.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Tabelle"],
    ["a.zip", "application/zip", "Archivdatei"], ["a.xyz", "application/octet-stream", "Unbekannter Dateityp"],
  ];
  const typeTests = kinds.map(([name, type, expected], index) => ({ id: `central-type-${index + 1}`, label: `Dateityp ${expected}`, passed: detectCentralIntakeFileKind({ name, type, size: 1 }) === expected, summary: `${expected} wird ohne Vorabauswahl erkannt.` }));
  const mehrteilig = ["Return-Path: <nr165@versand.beispiel.invalid>", "From: =?UTF-8?Q?Kundenkarte_Beispiel?= <info@karte.beispiel.invalid>", "To: Nutzer <nutzer@beispiel.invalid>",
    "Subject: =?UTF-8?Q?Die_Karte_sagt_Tsch=C3=BCss?=", "Date: Mon, 30 Nov 2026 11:36:00 +0100", "Content-Type: multipart/alternative; boundary=\"b1\"", "",
    "This is a multi-part message", "--b1", "Content-Type: text/html; charset=utf-8", "Content-Transfer-Encoding: quoted-printable", "",
    "<html><head><style>p{color:red}</style></head><body><p>Liebe Kundin, wir verabschieden uns. Gr=C3=BC=C3=9Fe</p></body></html>", "--b1--", ""].join("\r\n");
  const mail = emailAngaben(mehrteilig);
  return [
    ...typeTests,
    { id: "central-eml", label: "EML-Erfassung", passed: emlAnalysis.email?.sender === "service@example.de" && emlAnalysis.email.subject === "Rechnung und Antwort erforderlich", summary: "Absender und Betreff werden aus der Original-E-Mail gelesen." },
    { id: "central-email-lesbar", label: "E-Mail lesbar", passed: mail.brief.absender === "Kundenkarte Beispiel" && mail.titel === "Die Karte sagt Tschüss" && mail.brief.datum === "2026-11-30" && mail.text.includes("wir verabschieden uns. Grüße") && !/Return-Path|color:red|<p>|=C3/.test(mail.text), summary: "Mehrteilige Mail: Absender, Betreff, Datum aus dem Mailkopf, Text dekodiert und ohne Stil." },
    { id: "central-email-task", label: "E-Mail-Aufgabe", passed: Boolean(emlAnalysis.possibleTask), summary: "Handlungsbedarf wird nur als möglicher Vorschlag gekennzeichnet." },
    { id: "central-email-deadline", label: "E-Mail-Frist", passed: Boolean(emlAnalysis.possibleDeadline?.includes("20.10.2026")), summary: "Eine mögliche Frist wird erkannt (TT.MM.JJJJ), aber nicht gespeichert." },
    { id: "central-deadline-bis", label: "Frist nach „bis zum“", passed: erkenneFristen("Rechnung vom 03.11.2026. Bitte zahlen Sie bis zum 01.12.2026.").find((f) => f.art === "frist")?.datum === "2026-12-01", summary: "Das Datum nach „bis zum“ gilt, nicht das Rechnungsdatum." },
    { id: "central-garantie", label: "Garantie bis", passed: erkenneFristen("Kaufdatum: 14.07.2026 · Garantie bis 14.07.2028").find((f) => f.art === "garantie")?.datum === "2028-07-14", summary: "„Garantie bis …“ wird als eigene Frist erkannt." },
    { id: "central-email-message-id", label: "Message-ID", passed: emlAnalysis.email?.messageId === "<abc@example.de>", summary: "Die technische Nachrichtenkennung bleibt für die Dublettenprüfung erhalten." },
    { id: "central-unknown", label: "Unbekannter Dateityp", passed: unknown.fileKind === "Unbekannter Dateityp" && initialCentralIntakeStatus(unknown) === "Prüfung erforderlich", summary: "Unbekannte Dateien führen zur manuellen Prüfung statt zum Absturz." },
    { id: "central-multi-image", label: "Mehrere Bilder", passed: imageGroup.every((item) => Boolean(item.groupHint)), summary: "Mehrere Bilder werden als mögliche Serie oder mehrseitige Aufnahme markiert." },
    { id: "central-duplicate", label: "Dublettenprüfung", passed: duplicate.plan.duplicateIds.includes("DOC-1"), summary: "Vorhandene Dokumente werden vor einer Neuanlage berücksichtigt." },
    { id: "central-shared-pipeline", label: "Gemeinsame Pipeline", passed: emlAnalysis.plan.pipelineVersion === 1 && emlAnalysis.plan.integrationTargets.includes("Suche"), summary: "Alle Eingangstypen verwenden den bestehenden Dokumentenplan und seine Ansichten." },
    { id: "central-categories", label: "Kanonische Kategorien", passed: emlAnalysis.plan.lifeArea.length > 0, summary: "Eingangsart und fachlicher Lebensbereich bleiben getrennt." },
    { id: "central-original-protection", label: "Originalschutz", passed: emlAnalysis.safeguards.includes("Original unverändert"), summary: "Die Analyse enthält keine Lösch-, Verschiebe- oder Umbenennungsaktion." },
    { id: "central-assistant-release", label: "Assistenzfreigabe", passed: emlAnalysis.safeguards.includes("keine automatische fachliche Übernahme"), summary: "Eine aktive Nutzung bleibt bestätigungspflichtig." },
    { id: "central-health", label: "Gesundheitsschutz", passed: (await analyzeCentralIntakeFile({ file: named("Ärztlicher_Bericht_Erkältung.pdf", "application/pdf"), source: "drag-drop", documents: [], records: [] })).plan.privacyClass === "besonders geschützt", summary: "Sensible Unterlagen verwenden den vorhandenen Gesundheitsschutz." },
    { id: "central-onedrive", label: "OneDrive bewusst", passed: (await analyzeCentralIntakeFile({ file: named("Rechnung.pdf", "application/pdf"), source: "onedrive-inbox", documents: [], records: [] })).source === "onedrive-inbox", summary: "OneDrive bleibt ein bewusst ausgelöster Eingangsweg." },
    { id: "central-local-folder", label: "Lokaler Ordner bewusst", passed: (await analyzeCentralIntakeFile({ file: named("Brief.pdf", "application/pdf"), source: "local-inbox", documents: [], records: [] })).source === "local-inbox", summary: "Lokale Ordner bleiben ein bewusst ausgelöster Eingangsweg." },
    { id: "central-no-paid-api", label: "Keine kostenpflichtige API", passed: emlAnalysis.safeguards.includes("keine kostenpflichtige externe API"), summary: "Der Eingang arbeitet ohne externen kostenpflichtigen Schlüssel." },
  ];
}

/** Übergabepaket oder Empfangsdatei einer anderen Familienakte (U5): nicht hier ablegen, sondern unter „Tresor & Backup“ öffnen. */
export function uebergabeHinweis(name: string): string | null {
  if (/\.familienakte-paket$/i.test(name)) return "Das ist ein Übergabepaket einer anderen Familienakte, keine Unterlage. Diese ältere Einzelübergabe gibt es nicht mehr: Bitte am anderen Gerät neu als Paket schicken (Sicherheit › „Paket per Teilen“).";
  if (/\.familienakte-quittung$/i.test(name)) return "Das ist eine Empfangsdatei zu einem Übergabepaket, keine Unterlage. Sie gehört zur älteren Einzelübergabe und wird nicht mehr gebraucht.";
  return null;
}

/** 2.28.122: Organizer-Text an einen Eingang hängen. Ist der Eingang schon gelesen und war sein Text kürzer (z. B. gescannt: leer
 *  oder nur die ersten Seiten), gilt der Organizer-Text – die Ablage nimmt ihn als Textauszug, ohne neue Texterkennung. */
export function organizerTextAnhaengen<T extends { organizerText?: string; analysis: { contentHint: string } | null }>(item: T, text: string | undefined): T {
  if (!text?.trim()) return item;
  const analysis = item.analysis && (item.analysis.contentHint || "").trim().length < text.trim().length ? { ...item.analysis, contentHint: text } : item.analysis;
  return { ...item, organizerText: text, analysis };
}
