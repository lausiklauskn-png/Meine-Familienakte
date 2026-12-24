import { nachbarIds } from "./family-relations.ts";
import type { FamilyRecordType, FamilyRecordUnion, FamilyRelation } from "./family-data-model.ts";
import type { FamilyCockpitDocument } from "./family-cockpit.ts";
import { cockpitRecordLabel } from "./family-cockpit.ts";
import { interpretFamilySearchQuery, normalisierterSuchtext, normalizeFamilySearch, scoreFamilySearchText } from "./family-search.ts";
import { protectedFamilyLabel } from "./family-privacy.ts";
import { readIntakeMetadata } from "./document-intake-metadata.ts";
import { ARBEIT_WOERTER, VERSICHERUNG_WOERTER } from "./sortier-woerter.ts";
import { canonicalFamilyCategory, type FamilyCategory } from "./family-categories.ts";

export const DOCUMENT_LIBRARY_VERSION = 1 as const;

export type DocumentLibrarySort = "newest" | "oldest" | "title" | "area" | "updated" | "year";
export type DocumentLibrarySection = "documents" | "health" | "family" | "cockpit" | "reminders" | "purchases";

export type DocumentLibraryReference = {
  id: string;
  type: FamilyRecordType;
  label: string;
  section: DocumentLibrarySection;
  sensitive: boolean;
};

export type DocumentLibraryItem = {
  id: string;
  title: string;
  area: string;
  documentType: string;
  date: string | null;
  updatedAt: string;
  status: string;
  description: string;
  sensitive: boolean;
  protectedHealth: boolean;
  previewUrl: string | null;
  searchable: string;
  references: DocumentLibraryReference[];
  source: FamilyCockpitDocument;
};

export type DocumentLibraryFilters = {
  query?: string;
  area?: string;
  documentType?: string;
  startDate?: string;
  endDate?: string;
  /** Gerätetest 2.28.107 (Punkt 6): Jahr der Unterlage („2025“) oder OHNE_JAHR. */
  year?: string;
  sort?: DocumentLibrarySort;
};

/** Gerätetest 2.28.107 (Punkt 6): Jahr nach dem Datum der Unterlage (nicht nach dem Ablegen); ohne Datum = OHNE_JAHR. */
export const OHNE_JAHR = "ohne Jahr";
export const jahrVon = (item: Pick<DocumentLibraryItem, "date">) => (item.date && /^\d{4}/.test(item.date) ? item.date.slice(0, 4) : OHNE_JAHR);
/** Jahresblöcke: neuestes Jahr zuerst, „ohne Jahr“ zuletzt; innen bleibt die Reihenfolge der Liste. */
export function nachJahr<T extends Pick<DocumentLibraryItem, "date">>(items: T[]): Array<{ jahr: string; items: T[] }> {
  const m = new Map<string, T[]>();
  for (const i of items) { const j = jahrVon(i); m.set(j, [...(m.get(j) || []), i]); }
  return [...m.entries()].sort(([a], [b]) => (a === OHNE_JAHR ? 1 : b === OHNE_JAHR ? -1 : b.localeCompare(a))).map(([jahr, liste]) => ({ jahr, items: liste }));
}

const healthPattern = /(gesund|arzt|ärzt|medizin|diagnos|krank|krankenkasse|pflege|physio|heuschnupfen|erkält|rücken|heuschnupfen|zahn|klinik|labor)/i;

/** Gespeicherter Textauszug eines Dokuments, falls das Register ihn führt (Feld „textauszug“); sonst leer. */
export function textauszugVon(document: unknown) {
  const d = document as { textauszug?: unknown; textAuszug?: unknown } | null;
  const value = d?.textAuszug ?? d?.textauszug;
  return typeof value === "string" ? value : "";
}

function validDate(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  return Number.isNaN(date.getTime()) ? null : date;
}


/** Ein Wörterbuch für Bereiche: die Lebensbereiche des Eingangs (FAMILY_CATEGORIES). Ältere oder freie Angaben
 *  („Gesundheit“, „Fahrzeuge“, „Finanzen“) werden darauf abgebildet, damit kein Thema doppelt erscheint. */
export function canonicalDocumentArea(value: string | null | undefined) {
  const clean = value?.trim();
  if (!clean) return null;
  const canonical = canonicalFamilyCategory(clean).category;
  if (canonical) return canonical;
  const legacy: Record<string, FamilyCategory> = {
    gesundheit: "Gesundheit & Pflege", fahrzeuge: "Auto & Mobilität", finanzen: "Finanzen & Konten", behorden: "Steuern & Behörden",
    "rechnungen & garantien": "Einkäufe, Rechnungen & Garantien", "kaufe & garantien": "Einkäufe, Rechnungen & Garantien", vertrage: "Verträge & Abonnements",
    "technik & gerate": "Technik, Geräte & Reparaturen", "arbeit, rente & sozialversicherung": "Rente, Arbeit & Sozialversicherung",
    "familie & personliche unterlagen": "Familie & persönliche Dokumente", hauptakte: "Familie & persönliche Dokumente",
    krankenversicherung: "Gesundheit & Pflege", "arbeit / arbeitgeber": "Rente, Arbeit & Sozialversicherung",
  };
  return legacy[clean.toLocaleLowerCase("de").normalize("NFD").replace(/[\u0300-\u036f]/g, "")] || null;
}

/** Sammelbereiche der Lebensbereich-Seiten: „Fahrzeuge“ umfasst Auto und Motorrad usw. */
export const DOCUMENT_AREA_GROUPS: Record<string, readonly string[]> = {
  Fahrzeuge: ["Auto & Mobilität", "Motorrad"],
  "Käufe & Garantien": ["Einkäufe, Rechnungen & Garantien", "Technik, Geräte & Reparaturen"],
};

export function documentAreaMatches(itemArea: string, filterArea: string) {
  if (!filterArea || itemArea === filterArea) return true;
  const group = DOCUMENT_AREA_GROUPS[filterArea];
  if (group) return group.includes(itemArea);
  return canonicalDocumentArea(filterArea) === itemArea;
}

/** Brief 2026-12-08 Punkt 16: derselbe Bereich wie in der Bibliothek, auch für den Eingang. */
export const dokumentBereich = (document: FamilyCockpitDocument) => areaFor(document);

// Bereich je Unterlage gemerkt (600 Unterlagen: Startseite, Bibliothek und Eingang fragen ihn bei jedem Zeichnen). Gilt nur, solange die drei
// Angaben, aus denen er entsteht, dieselben sind.
const BEREICH = new WeakMap<object, { c: unknown; n: unknown; o: unknown; area: string }>();
function areaFor(document: FamilyCockpitDocument) {
  const da = BEREICH.get(document);
  if (da && da.c === document.category && da.n === document.notes && da.o === document.originalName) return da.area;
  const area = bereichRechnen(document);
  BEREICH.set(document, { c: document.category, n: document.notes, o: document.originalName, area });
  return area;
}
function bereichRechnen(document: FamilyCockpitDocument): string {
  const selected = readIntakeMetadata(document.notes).lifeArea;
  if (selected) return canonicalDocumentArea(selected) || selected;
  const text = `${document.category} ${document.originalName} ${document.notes || ""}`;
  const klein = text.toLocaleLowerCase("de").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss");
  if (ARBEIT_WOERTER.test(klein) || /(arbeitgeber|arbeitszeit|arbeit \/ rente)/.test(klein)) return "Rente, Arbeit & Sozialversicherung";
  if (healthPattern.test(text)) return "Gesundheit & Pflege";
  if (VERSICHERUNG_WOERTER.test(klein)) return "Versicherungen";
  const fromCategory = canonicalDocumentArea(document.category);
  if (fromCategory) return fromCategory;
  if (/(motorrad|motoria|guzzi)/i.test(text)) return "Motorrad";
  if (/(fahrzeug|auto|kfz|tüv|werkstatt|wartung)/i.test(text)) return "Auto & Mobilität";
  if (/(wohnung|haus|miete|vermieter|nebenkosten)/i.test(text)) return "Haus & Wohnung";
  if (/(garten|grundstück)/i.test(text)) return "Garten & Grundstück";
  // Gerätetest 2.28.107 (Punkt 4): „Sozialversicherung“ in der Dokumentart der Gehaltsabrechnung zog sie unter „Versicherungen“ (Demo
  // schreibt für diesen Bereich keinen FaWoGa-Vermerk). Arbeit zuerst; Sozial-/Renten-/Kranken-/Pflege-/Arbeitslosenversicherung zählen nicht.
  if (/(?<!sozial|renten|kranken|pflege|arbeitslosen|unfall)versicherung|police/i.test(text)) return "Versicherungen";
  if (/(behörd|bescheid|amt|antrag|steuer)/i.test(text)) return "Steuern & Behörden";
  if (/(vertrag|abo)/i.test(text)) return "Verträge & Abonnements";
  if (/(rechnung|garantie|kauf|beleg)/i.test(text)) return "Einkäufe, Rechnungen & Garantien";
  if (/(technik|gerät|computer|telefon)/i.test(text)) return "Technik, Geräte & Reparaturen";
  if (/(arbeit|arbeitgeber|rente|rentenversicherung|sozial|teilzeit|gehalt|lohn)/i.test(text)) return "Rente, Arbeit & Sozialversicherung";
  if (/(finanz|bank|konto|zahlung|kosten)/i.test(text)) return "Finanzen & Konten";
  if (/(strom|gas|wasser|energie)/i.test(text)) return "Energie & Versorgung";
  if (/(familie|person|vollmacht|vorsorge)/i.test(text)) return "Familie & persönliche Dokumente";
  return document.category?.trim() || "Weitere Dokumente";
}

function typeFor(document: FamilyCockpitDocument) {
  const selected = readIntakeMetadata(document.notes).documentType;
  if (selected) return selected;
  const mime = document.mimeType || "";
  const extension = document.originalName.split(".").pop()?.toLocaleLowerCase("de") || "";
  if (mime.includes("pdf") || extension === "pdf") return "PDF";
  if (mime.startsWith("image/") || ["jpg", "jpeg", "png", "webp"].includes(extension)) return "Bild";
  if (mime.includes("word") || extension === "doc" || extension === "docx") return "Word";
  if (mime.includes("sheet") || mime.includes("excel") || ["xls", "xlsx", "csv"].includes(extension)) return "Tabelle";
  if (extension === "txt" || mime.startsWith("text/")) return "Text";
  return document.category?.trim() || "Dokument";
}

function sectionForRecord(record: FamilyRecordUnion, sensitive: boolean): DocumentLibrarySection {
  if (sensitive) return "health";
  if (["deadline", "task", "reminder"].includes(record.recordType)) return "reminders";
  if (["case", "object", "organisation", "payment"].includes(record.recordType)) return "cockpit";
  if (["contract", "warranty"].includes(record.recordType)) return "purchases";
  if (record.recordType === "person") return "family";
  return "documents";
}

/** 2.28.143: einmal je Lauf vorbereitet – vorher lief jede Unterlage über alle Einträge und alle Verknüpfungen (600 × 3.000). */
type Bezugslage = { platz: Map<string, number>; jeName: Map<string, string[]> };
function bezugslage(records: FamilyRecordUnion[]): Bezugslage {
  const platz = new Map<string, number>(), jeName = new Map<string, string[]>();
  records.forEach((record, i) => {
    if (!platz.has(record.id)) platz.set(record.id, i);
    if (record.recordType !== "document") return;
    const data = record.data as Record<string, unknown>, name = String(data.originalName || data.fileName || "");
    if (name) { const k = normalizeFamilySearch(name); jeName.set(k, [...(jeName.get(k) || []), record.id]); }
  });
  return { platz, jeName };
}

function referencesFor(document: FamilyCockpitDocument, records: FamilyRecordUnion[], relations: FamilyRelation[], lage: Bezugslage) {
  const aliases = new Set([document.id, ...(lage.jeName.size ? lage.jeName.get(normalizeFamilySearch(document.originalName)) || [] : [])]);
  const relatedIds = new Set<string>(); for (const id of aliases) for (const x of nachbarIds(id, relations)) relatedIds.add(x);
  return [...relatedIds].map((id) => lage.platz.get(id)).filter((i): i is number => i !== undefined).sort((a, b) => a - b).map((i) => records[i])
    .filter((record) => record.recordType !== "document")
    .map((record): DocumentLibraryReference => {
      const sensitive = false; // keine Abdeckung in der App (Klaus 30.11.2026)
      return {
        id: record.id,
        type: record.recordType,
        label: sensitive ? "Geschützter Eintrag" : cockpitRecordLabel(record),
        section: sectionForRecord(record, sensitive),
        sensitive,
      };
    })
    .sort((a, b) => a.type.localeCompare(b.type, "de") || a.label.localeCompare(b.label, "de"));
}

// Sichtbare Beschreibung ohne interne Kürzel (Prüfbericht Neuling: „Was ist FaWoGa, file-picker?“). Die Notiz selbst bleibt
// unverändert, denn readIntakeMetadata liest die Marken „FaWoGa:“ und „Dokumentart:“ daraus.
const EINGANG_NAMEN: Record<string, string> = { "file-picker": "Dateiauswahl", "drag-drop": "Hineingezogen", "local-inbox": "Lokaler Eingangsordner", "onedrive-inbox": "OneDrive- oder Cloud-Ordner", "camera-scan": "Foto oder Scan" };
export function lesbareNotiz(notes: string) {
  return notes
    .replace(/FaWoGa:\s*/g, "Lebensbereich: ")
    .replace(/Eingang:\s*(file-picker|drag-drop|local-inbox|onedrive-inbox|camera-scan)\b/g, (_alles, quelle: string) => `Eingang: ${EINGANG_NAMEN[quelle]}`)
    .replace(/Eingang 2\.28\.0:/g, "Eingang:");
}

function shorten(value: string, max = 150) {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

export function buildDocumentLibraryItems(documents: FamilyCockpitDocument[], records: FamilyRecordUnion[], relations: FamilyRelation[]): DocumentLibraryItem[] {
  const lage = bezugslage(records);
  return documents.map((document) => {
    // Keine Abdeckung in der App (Klaus 30.11.2026).
    const protectedHealth = false;
    const sensitive = false;
    const references = referencesFor(document, records, relations, lage);
    const area = areaFor(document);
    const documentType = typeFor(document);
    const date = document.documentDate || null;
    const updatedAt = document.updatedAt || document.createdAt || document.documentDate || "";
    const description = protectedHealth
      ? "Gesundheitsunterlage. Einzelheiten sind nur im Gesundheitsbereich sichtbar."
      : shorten(document.notes ? lesbareNotiz(document.notes) : `Das Dokument ist im Bereich „${area}“ gespeichert und mit seinem ursprünglichen Datensatz verknüpft.`);
    const searchable = [
      document.id, document.originalName, document.dateiname || "", protectedHealth ? "" : textauszugVon(document), document.category, documentType, date || "", document.status,
      document.notes || "", document.storageType || "", document.storedPath || "", document.relativePath || "", document.oneDrivePath || "",
      ...references.flatMap((reference) => [reference.id, reference.type, reference.label]),
    ].join(" ");
    return {
      id: document.id,
      title: protectedFamilyLabel({ label: document.originalName, category: document.category, notes: document.notes, sensitive: protectedHealth }),
      area,
      documentType,
      date,
      updatedAt,
      status: document.status,
      description,
      sensitive,
      protectedHealth,
      previewUrl: !sensitive && document.previewUrl ? document.previewUrl : null,
      searchable,
      references,
      source: document,
    };
  });
}

export function filterDocumentLibraryItems(items: DocumentLibraryItem[], filters: DocumentLibraryFilters = {}) {
  const interpretation = interpretFamilySearchQuery(filters.query || "");
  const query = normalizeFamilySearch(filters.query || "");
  const start = validDate(filters.startDate || null);
  const end = validDate(filters.endDate || null);
  const filtered = items.filter((item) => {
    if (filters.area && !documentAreaMatches(item.area, filters.area)) return false;
    if (filters.documentType && item.documentType !== filters.documentType) return false;
    if (filters.year && jahrVon(item) !== filters.year) return false;
    const date = validDate(item.date || item.updatedAt);
    if (start && (!date || date < start)) return false;
    if (end) {
      const endOfDay = new Date(end); endOfDay.setHours(23, 59, 59, 999);
      if (!date || date > endOfDay) return false;
    }
    if (query && scoreFamilySearchText(item.searchable, interpretation, [item.date]) === 0 && !normalisierterSuchtext(item.searchable).includes(query)) return false;
    return true;
  });
  const time = (item: DocumentLibraryItem, updated = false) => validDate(updated ? item.updatedAt : item.date || item.updatedAt)?.getTime() || 0;
  const sort = filters.sort || "newest";
  return [...filtered].sort((a, b) => {
    if (sort === "oldest") return time(a) - time(b) || a.title.localeCompare(b.title, "de");
    if (sort === "title") return a.title.localeCompare(b.title, "de");
    if (sort === "area") return a.area.localeCompare(b.area, "de") || time(b) - time(a);
    if (sort === "updated") return time(b, true) - time(a, true) || a.title.localeCompare(b.title, "de");
    if (sort === "year") { const da = validDate(a.date)?.getTime() || 0, db = validDate(b.date)?.getTime() || 0; return (db - da) || a.title.localeCompare(b.title, "de"); }
    return time(b) - time(a) || a.title.localeCompare(b.title, "de");
  });
}

export function runDocumentLibrarySelfTests() {
  const documents: FamilyCockpitDocument[] = [
    { id: "DOC-A", originalName: "TÜV Motoria Strada.pdf", category: "Motorrad", documentDate: "2026-10-05", status: "eingearbeitet", createdAt: "2026-10-05T12:00:00Z", mimeType: "application/pdf", notes: "Nächste HU ist mit dem Vorgang verknüpft." },
    { id: "DOC-B", originalName: "Zahnmedizin Arztbrief.pdf", category: "Gesundheit", documentDate: "2026-09-01", status: "geprüft", createdAt: "2026-09-01T12:00:00Z", mimeType: "application/pdf", notes: "Vertrauliche Diagnose" },
    { id: "DOC-C", originalName: "Stromrechnung.xlsx", category: "Haus & Wohnung", documentDate: "2025-12-01", status: "eingearbeitet", createdAt: "2025-12-01T12:00:00Z", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", notes: "Rechnungsnummer RG-77" },
  ];
  const records: FamilyRecordUnion[] = [
    { id: "VORG-000001", recordType: "case", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-10-05T00:00:00Z", status: "offen", source: "Test", notes: null, data: { title: "Hauptuntersuchung Motoria" } },
    { id: "OBJ-000001", recordType: "object", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-10-05T00:00:00Z", status: "aktiv", source: "Test", notes: null, data: { name: "Motoria Strada", objectType: "Motorrad" } },
  ];
  const relations: FamilyRelation[] = [
    { id: "REL-1", fromType: "document", fromId: "DOC-A", toType: "case", toId: "VORG-000001", relationType: "gehört zu", createdAt: "2026-10-05T00:00:00Z", source: "Test", notes: null },
    { id: "REL-2", fromType: "document", fromId: "DOC-A", toType: "object", toId: "OBJ-000001", relationType: "betrifft", createdAt: "2026-10-05T00:00:00Z", source: "Test", notes: null },
  ];
  const snapshot = JSON.stringify({ documents, records, relations });
  const items = buildDocumentLibraryItems(documents, records, relations);
  const newest = filterDocumentLibraryItems(items, { sort: "newest" });
  const searched = filterDocumentLibraryItems(items, { query: "Stromrechnung.xlsx" });
  const health = items.find((item) => item.id === "DOC-B");
  const linked = items.find((item) => item.id === "DOC-A");
  const checks = {
    sameCount: items.length === documents.length,
    uniqueIds: new Set(items.map((item) => item.id)).size === documents.length,
    newestFirst: newest[0]?.id === "DOC-A",
    searchable: searched.length === 1 && searched[0]?.id === "DOC-C",
    healthProtected: health?.protectedHealth === false && !health.description.includes("Geschützt"), // keine Abdeckung (Klaus 30.11.2026)
    caseLinked: !!linked?.references.some((item) => item.id === "VORG-000001"),
    objectLinked: !!linked?.references.some((item) => item.id === "OBJ-000001"),
    unchanged: snapshot === JSON.stringify({ documents, records, relations }),
  };
  const failed = Object.entries(checks).filter(([, value]) => !value).map(([name]) => name);
  const passed = failed.length === 0;
  return {
    passed,
    summary: passed
      ? "Gemeinsame Dokumentdaten, Sortierung, Suche, Datenschutz, Verknüpfungen und unveränderter Ausgangsbestand wurden praktisch geprüft."
      : `Mindestens ein praktischer Bibliothekstest ist fehlgeschlagen: ${failed.join(", ")}.`,
  };
}
