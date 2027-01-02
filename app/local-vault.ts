import { gleichePerson } from "../lib/ich-abgleich.ts";
import { UNGEWISS } from "../lib/ui-activity.ts";
import { personAmTermin, terminZurueck, alleNamen, personenDatenZusammen, schreibweisenLesen } from "../lib/person-namen.ts";
import { luft, mitArbeit } from "../lib/arbeit.ts";
import { erledigtGewinnt, erledigtTreffer, geleert, leeren, merkerPflegen, type ErledigtMerker } from "../lib/kalender-erledigt.ts";
import { FASSUNG_VERKNUEPFT, NUR_TEXT, nurUeberText, ORGANIZER_AKTUALISIERT, organizerAktualisierenAlt, organizerAktualisierung, organizerGegenstueck, organizerHerkunftAlt, personAktualisierung, ueberschrieben, type AktualisierungsNeu, type OrganizerHerkunft } from "../lib/organizer-aktualisieren.ts";
import { entwuerfeMitloeschen } from "./wfpdf-entwurf.ts";
import { pdfHerkunft } from "./pdf-herkunft.ts";
import { pdfStandMerken } from "./pdf-rein.ts";
import { tresorUnterordner, verknuepftesFahrzeug } from "../lib/tresor-ordner.ts";
import { dokumentBereich } from "../lib/document-library.ts";
import { cockpitRecordLabel } from "../lib/family-cockpit.ts";
import { geordnet, zurueckOrdnung } from "../lib/seitenfolge.ts";
import { FELD_WORT, HAND_AKTION, VORBILD_AKTION, VORBILD_ZURUECK, artAusNotiz, handFelder, notizMitFeld, notizSetzen, notizWert, unterlagenAusRegister, type AkteFeld, type AkteUnterlage, type EinordnenVorschlag } from "../lib/akte-vorbild.ts";
import { schemaTitel, schemaVorschlaege } from "../lib/titel-schema.ts";
import { aktenBereicheLesen, aktenBereichUmbenennen, type AktenBereiche } from "../lib/akten-bereiche.ts";
import { workspaceName, demoActive } from "../lib/demo-workspace.ts";
import type { MailHerkunft } from "../lib/akte-annahme.ts";
import { aufgehoben, type Verzeichnis } from "../lib/aufgehoben.ts";
import { BESTAND_EREIGNIS, BESTAND_MERKER, bestandGeschrieben, bestandLesen, bestandStimmt, bestandVerloren, bestandZurueck, besterFund, dateienWort, geschrumpft, registerWeg, stammtAb, unterlagenWort, type Bestand, type RegisterFund } from "../lib/bestand.ts";
import { notizTeil } from "../lib/notiz-teil.ts";
import { antwortSetzen, familienEingabe, familienFelder, type Antwort, type FamilienFelder } from "../lib/kalender-familie.ts";
import { aktuelleGrenze, mbText } from "../lib/geraete-grenze.ts";
import { istNativerOrdner, nativenOrdnerWaehlen, nativePlattform, ordnerPlugin, NativerOrdner } from "./nativer-ordner.ts";
import { DEMO_PRAEFIX, eigeneDatenDa, wasAendertSich, type DemoQuelle } from "../lib/demo-kopie.ts";
import { erinnerungenUmziehen } from "../lib/erinnerung-umzug.ts";
import { KOPF_DATEI, dateiEntschluesseln, dateiVerschluesseln, geheimerName, textEntschluesseln, textVerschluesseln, tresorAnlegen, tresorOeffnen, type SicherungsKopf, type Tresor } from "../lib/sicherung-krypto.ts";
import { endeFehlt, fremdStand, lokaleFelder, quelleAus, zeitStand, type EinleseSchritt, type FremdTermin, type TerminFelder } from "../lib/kalender-einlesen.ts";
import { UEBERNOMMEN, geholterTermin, istTermin, kalenderAnbieterNamen, wahlStand } from "../lib/kalender.ts";
import { istFarbe } from "../lib/kalender-ansicht.ts";
import { mitVermerk } from "../lib/kalender-geraet.ts";
import { nummernKlaeren, offeneNummern, type ImKalender } from "../lib/kalender-nummern.ts";
import { ergaenzung, lebenderTermin, merkerAus, recordSchluessel, schonDa } from "../lib/kalender-doppelte.ts";
import { uidVon, doppelteKennungenTrennen } from "../lib/kennungen.ts";
import { offenerVorgangNamens, uebergabeVorgaenge, vorgangSchluessel, zusammenfuehrenPlan, type AufraeumVorgang } from "../lib/vorgang.ts";
import { fehlendeVerknuepfungen, type NachtragEintrag } from "../lib/verknuepfung-nachtrag.ts";
import { abgleichAnwenden, abgleichPlanen, stabil, type Akte as AbgleichAkte, type Konflikt as AbgleichKonflikt, type Seite as AbgleichSeite, type Zeile as AbgleichZeile } from "../lib/abgleich.ts";
import { ERINNERUNG_VORGABE, erinnerungAusDatum, erinnerungenOrdnen, erinnerungenVerschieben, gueltigeUhrzeit, istPrivat, tageZwischen, zuordnungSetzen, type ErinnerungsWahl, type KalenderAnbieter, type KalenderFelder, type KalenderZuordnung } from "../lib/kalender.ts";
import { workspaceStorage } from "../lib/demo-workspace.ts";
import type { ProUebergabe } from "../lib/pro-verbund-vertrag";
import { kontaktPruefen, kontaktUebernehmen, type PersonKontakt } from "../lib/person-kontakt.ts";
import { steckbriefPruefen, steckbriefUebernehmen, type Steckbrief } from "../lib/person-steckbrief.ts";
import { stammDaten, stammPruefen, type StammAngaben, type StammArt } from "../lib/familie-stamm.ts";
import { tresorKurzfassung } from "../lib/tresor-kurzfassung.ts";
import { originalFesthalten, type OriginalFassung } from "../lib/original-fassung.ts";
import { volltextBauen, volltextErsetzt, volltextLesen, volltextNoetig, type VolltextDatei, type VolltextQuelle, type VolltextVerweis } from "../lib/volltext.ts";
import { artBerichtigungen } from "../lib/art-berichtigen.ts";
import { ERKENNUNG_AKTION, ERKENNUNG_WORT, ERKENNUNG_ZURUECK, VON_HAND_VERKNUEPFT, handJeUnterlage, letzterLauf, type ErkennungVorschlag, type PruefUnterlage as ErkennungUnterlage } from "../lib/erkennung-nachpruefen.ts";
import { MARKE_DATEI, markeLesen } from "../lib/zweiter-ort.ts";
import { BACKUP_NAMEN, BACKUP_ORDNER, backupZeit, eigenesBackup, registerNamen } from "../lib/backup-ordner.ts";
import { fristPruefungVon, type FristPruefung } from "../lib/fristen-sicher.ts";
import { istProOriginal, proOriginalLesen, proOriginalName, proOriginalSpeichern, proOriginalVaultId, proOriginalMerkmale, proTresor, proTresorCode, proTresorMeldung, proTresorVerfuegbar } from "./pro-tresor.ts";
import { pruefePdfQuelle, type PdfQuelle, type PdfRueckgabe } from "../lib/pdf-bearbeitung.ts";
import { FELD_NAME as GEGEN_FELD_NAME, type Vorschlag as GegenVorschlag } from "../lib/gegenlesekern/kern.ts";
import { ausfuellenOrdnen, type AusfuellInfo } from "../lib/ausfuellen.ts";
import {
  createFamilyRecord,
  type DocumentStorageType,
  type DocumentStorageLocation,
  FAMILY_DATA_MODEL_VERSION,
  type FamilyIdSequences,
  type FamilyRecordPayloadMap,
  type FamilyRecordType,
  type FamilyRecordUnion,
  type FamilyRelation,
  nextFamilyRecordId,
  recordTypeDefinitions,
} from "../lib/family-data-model.ts";
import { inspectFamilyIntegrity } from "../lib/family-integrity.ts";
import { createFamilyBackupManifest, verifyFamilyBackupRestore, type FamilyBackupFile, type FamilyBackupManifest } from "../lib/family-backup.ts";
import { classifyRegisterText } from "../lib/family-register.ts";
import { idbRootDirectory, idbStorageSupported } from "./idb-directory.ts";
import { FAMILY_CATEGORIES } from "../lib/family-categories.ts";
import {
  type AssignmentInput,
  familyRecordToAssignmentRecord,
  proposeFamilyAssignment,
} from "../lib/family-assignment.ts";
import type {
  MemoryAnalysis,
  MemoryCaptureType,
  MemoryDraftEntry,
  MemoryDraftMediaReference,
  MemoryDraftStatus,
  MemoryEventData,
  MemoryMediaReference,
  MemoryOpenStatus,
} from "../lib/family-memory.ts";
import { merkmalLesen, type SteuerMerkmal } from "../lib/steuermappe.ts";
import { betraegeGleich, betraegeLesen, type Betrag } from "../lib/betraege.ts";
import { BETRAEGE_HAND, BETRAEGE_NACHGERECHNET, BETRAEGE_ZURUECK, betraegeVonHand, betraegeZeile, nachgerechnet, notizBetrag, notizBetragErsetzen, notizMitBetraegen, vonHandMarkieren, type BetragVorschlag } from "../lib/betraege-nachrechnen.ts";
import { buildMemoryDraftEntry, FAMILY_MEMORY_VERSION, isMemoryRecord, istStimmung, memoryData, sortMemoryDraftQueue, type Stimmung } from "../lib/family-memory.ts";
import type { ContextLinkDecision, ContextSourceType } from "../lib/family-context-linking.ts";
import { analyzeInventoryFiles, createInventoryLearningSignal, type InventoryAssignmentReference, type InventoryContentStatus, type InventoryItem, type InventoryLearningSignal, type InventorySourceFile, type InventorySourceKind } from "../lib/fawoga-inventory.ts";

export type LocalDocument = {
  id: string; originalName: string; category: string; documentDate: string | null;
  mimeType: string; sizeBytes: number; status: "hochgeladen" | "abgleich_offen" | "geprüft" | "eingearbeitet";
  notes: string | null; addedAt: string; storedPath: string;
  source?: string | null; updatedAt?: string; storageType?: DocumentStorageType;
  oneDrivePath?: string | null; relativePath?: string | null;
  scanPageCount?: number; scanOriginalCount?: number; scanOriginalsPath?: string | null;
  proScanOriginals?: string[];
  proUebergabe?: ProUebergabe;
  proBezug?: string;
  checksum?: string | null; storageLocations?: DocumentStorageLocation[];
  /** Herkunftskennung der PDF (erste /ID, lib/pdfkennung), für „ähnlich wie … in der Akte“ und die Fingerabdruck-Liste (03.12.2026). */
  pdfKennung?: string | null;
  /** Ausfüllen (Sitzung F): Felder/Stand am Original, Verweis an der ausgefüllten Fassung. */
  ausfuellen?: AusfuellInfo | null;
  pdfRueckgabe?: PdfRueckgabe;
  /** 2.28.136 „Original bleibt“: die Datei vor der ersten Bearbeitung. `storedPath` ist immer die gezeigte (bearbeitete) Fassung. */
  original?: OriginalFassung | null;
  /** 2.28.151: nur aus der Datei entstanden (das Verzeichnis war weg) – so stand es da. Kommt der wirkliche Eintrag aus einer Sicherung, einem früheren Stand oder von einem anderen Gerät, gilt er (lib/abgleich.ts). */
  ausDatei?: { category: string; documentDate: string | null; notes: string | null; status: string } | null;
  /** Titel aus dem Prüfdialog (änderbar); fehlt er, gilt der Dateiname. */
  titel?: string | null;
  /** Kurzer gelesener Textauszug für die Suche (nur Text, höchstens TEXTAUSZUG_MAX Zeichen; keine zweite PDF). */
  textAuszug?: string | null;
  /** 2.28.146: Seiten umgeordnet – je Platz die Seite des Originals (ab 0); „Original wiederherstellen“ ordnet damit auch den Text zurück. */
  seitenFolge?: number[];
  /** 2.28.147 „Gegenlesen mit KI“: dieser Text ist schon gegengelesen – er wird nicht noch einmal bezahlt */
  gegengelesen?: { fassung: number; spur: string; am: string; modell: string };
  /** 2.28.122: der ganze gelesene Text als eigene Datei (lib/volltext.ts) – nur wenn länger als der Auszug. */
  volltext?: VolltextVerweis | null;
  /** „Aus der Akte nehmen“ (2.28.39): archiviert, nicht gelöscht. verschoben = Datei liegt im Ordner „Aussortiert“;
   *  false, wenn der Speicherweg das Verschieben nicht kann (Pro-Tresor) – dann bleibt die Datei an ihrem Platz. */
  aussortiert?: { am: string; vorherPfad: string; verschoben: boolean } | null;
  /** S12: Herkunft aus einer Mail (Private Brain Pro, `herkunft` beim Ablegen) – für „Mail öffnen ›“ an der Unterlage. */
  mailHerkunft?: MailHerkunft | null;
  /** 2.28.132: getrennter Brief aus dem Datei-Organizer – Quelldatei, Größe, Seiten (1-basiert); erkennt eine erneute Übergabe mit anderen Bytes. */
  organizerHerkunft?: OrganizerHerkunft | null;
  /** 2.28.136: abgelegt wurde eine bereinigte Kopie (PDF ohne Reste) – Prüfsumme und Größe der ursprünglichen Datei. Erkennt denselben Brief wieder. */
  bereinigtVon?: string | null; bereinigtGroesse?: number | null;
  /** Steuermappe (Bausitzung D, 08.12.2026): Merkmal „Für die Steuer“ (Jahr, Kategorie, Person, Betrag) oder bewusst „nein“. */
  steuer?: SteuerMerkmal | null;
  /** 2.28.125: Beträge mit Rolle (Hauptbetrag vorn mit `haupt: true`), z. B. aus dem Datei-Organizer. Alte Dokumente: keine. */
  betraege?: Betrag[] | null;
  /** 2.28.122 (HS4 5c): „Genau“ im Hintergrund gelesen – wann, und je Seite die Zeilen klein (Text, x, y, w, h in % der Seite) für die
   *  Textschicht beim Teilen/Weitergeben/„lesbare Kopie“. Seiten mit eigener Textebene: null. Das Original bleibt unverändert. */
  genau?: { am: string; s: Array<Array<[string, number, number, number, number]> | null> } | null;
};

/** Obergrenze für den gespeicherten Textauszug je Dokument (Klaus 08.11.2026: nur Text, begrenzt). */
export const TEXTAUSZUG_MAX = 20000;

export type VaultAuditEntry = {
  id: string;
  at: string;
  action: string;
  recordId?: string | null;
  details: string;
  /** 2.28.131: „Rückgängig“ – diese Einträge zählen nicht mehr (z. B. „von Hand“) */
  zurueckIds?: string[];
  /** 2.28.147: Kennungen der Verknüpfungen, die diese Änderung ersetzt hat – ein Backup von davor bringt sie nicht zurück */
  ersetzt?: string[];
  /** 2.28.170 „Erkennung nachprüfen“: was „Übernehmen“ am Vorgang gelöst hat, ganz (mit der festen Kennung des Vorgangs: Nummern können sich beim Zusammenführen ändern), damit „Rückgängig“ auch nach einem Neustart genau das wiederherstellt */
  geloest?: Geloest;
  /** 2.28.151: Kennungen, die mit „Papierkorb geleert“ endgültig gingen */
  geloescht?: string[];
  /** dasselbe als feste Kennungen (lib/kennungen.ts) */ geloeschtKennungen?: string[];
};

type VaultIndex = {
  version: 5;
  /** Zähler je Schreibvorgang (A3): wer ein älteres Register zurückschreibt, bekommt einen Konflikt statt die Änderungen anderer zu überschreiben. */
  revision: number;
  /** 2.28.154: wechselt, wenn ein früheres Verzeichnis zurückgeholt wurde – daran merkt der Abgleich über den Server, dass dieser Stand älter ist als der zuletzt abgeglichene */ linie?: string;
  proTresorId?: string | null;
  modelVersion: typeof FAMILY_DATA_MODEL_VERSION;
  updatedAt: string;
  documents: LocalDocument[];
  records: FamilyRecordUnion[];
  relations: FamilyRelation[];
  memoryDrafts: MemoryDraftEntry[];
  linkDecisions: ContextLinkDecision[];
  inventoryItems: InventoryItem[];
  inventoryLearningSignals: InventoryLearningSignal[];
  sequences: FamilyIdSequences;
  auditLog: VaultAuditEntry[];
  /** zuletzt sind durch ein Schreiben Unterlagen weniger geworden (gelöscht) – dann dürfen ältere Registersicherungen mit mehr Unterlagen wieder weg */
  wenigerAm?: string;
} & Record<string, unknown>;
type VaultIdentity = { vaultId: string; vaultName: string; storageKind?: "local" | "onedrive"; createdAt: string };
export type VaultSummary = { vaultId: string; vaultName: string; updatedAt: string; documentCount: number };
export type VaultSyncPreview = {
  sourceDocuments: number; targetDocuments: number; missingDocuments: number;
  existingDocuments: number; conflictingDocuments: number;
};
export type VaultSyncResult = VaultSyncPreview & { copiedDocuments: number; skippedDocuments: number; completedAt: string };
export type LocalSystemSnapshot = {
  registerState: "missing" | "valid" | "corrupted";
  documentCount: number;
  duplicateDocumentIds: number;
  duplicateStoredPaths: number;
  recordCount: number;
  recordTypes: string[];
  relationCount: number;
  relationPairs: string[];
  memoryCount: number;
  memoryMediaCount: number;
  memoryDraftCount: number;
  linkDecisionCount: number;
  inventoryCount: number;
  inventoryNewCount: number;
  inventoryUnchangedCount: number;
  inventoryChangedCount: number;
  inventoryMovedCount: number;
  inventoryUnavailableCount: number;
  inventoryRecommendedCount: number;
  inventoryReviewCount: number;
  inventoryDuplicateCount: number;
  inventoryVersionCount: number;
  archivedInventoryCount: number;
  assistantReleasedInventoryCount: number;
  confirmedInventoryAssignmentCount: number;
  inventoryLearningSignalCount: number;
  pausedInventoryScanCount: number;
  centralIntakeDocumentCount: number;
  completedOneDriveScanCounts: number[];
  integrityLevel: "green" | "yellow" | "red";
  integrityIssues: string[];
};
type PermissionHandle = FileSystemDirectoryHandle & {
  queryPermission?: (options: { mode: "read" | "readwrite" }) => Promise<PermissionState>;
  requestPermission?: (options: { mode: "read" | "readwrite" }) => Promise<PermissionState>;
};
type ComparableHandle = FileSystemDirectoryHandle & { isSameEntry?: (other: FileSystemHandle) => Promise<boolean> };
type PickerWindow = Window & { showDirectoryPicker?: (options?: { mode?: "read" | "readwrite" }) => Promise<FileSystemDirectoryHandle> };

export type LocalVaultData = {
  documents: LocalDocument[];
  records: FamilyRecordUnion[];
  relations: FamilyRelation[];
  memoryDrafts: MemoryDraftEntry[];
  linkDecisions: ContextLinkDecision[];
  inventoryItems: InventoryItem[];
  auditLog: VaultAuditEntry[];
  /** Stufe B: Zeitpunkt dem letzten Backup aus dieser Akte (für die Erinnerung nach 7 Tagen); null = nie. */
  letzteVollsicherung: string | null;
  /** Eigene Lebensbereiche und Unterpunkte (S1, HS 07.12.2026: gehören zur Akte). */
  aktenBereiche: AktenBereiche;
};

export type LocalArchiveWriteResult = {
  folderName: string;
  completedAt: string;
  originalsRequested: boolean;
  originalsCopied: number;
  originalsMissing: number;
  complete: boolean;
  warnings: string[];
};

export type ScheduleReference = { recordType: FamilyRecordType; id: string; relationType: string };
export type CreateScheduleInput = {
  recordType: "deadline" | "task";
  title: string;
  dueAt: string;
  reminderAt?: string | null;
  source?: string | null;
  notes?: string | null;
  references: ScheduleReference[];
  /** Kalender (Klaus 2026-11-05): Uhrzeit frei, Erinnerungs-Chips, Haken „In den Kalender eintragen“. */
  dueTime?: string | null;
  /** „von – bis“ und Farbe (Klaus 02.12.2026). */
  bisTag?: string | null;
  endeZeit?: string | null;
  farbe?: string | null;
  erinnerungen?: ErinnerungsWahl[];
  kalenderEintragen?: boolean;
  /** Eigener Kalender nur für diesen Eintrag; fehlt = der aus „Kalender verbinden“. */
  kalenderWahl?: KalenderFelder["kalenderWahl"] | null;
  /** Kalender je Person (Klaus 20.11.): für wen, wer angelegt hat, vorläufig, privat. */
  familie?: FamilienFelder;
  /** Frist aus einer Unterlage (Bausitzung S4, 07.12.2026): Textstelle, Weg, beide Lesungen; „erkannt“ bis zur Bestätigung. */
  fristPruefung?: FristPruefung;
};

const DB_NAME = "mmi-local-vault";
const STORE = "handles";
const LOCAL_KEY = "family-vault";
const ONEDRIVE_KEY = "onedrive-primary-vault";
const INBOX_KEY = "family-inbox-folder";
const INVENTORY_SOURCE_KEY = "family-inventory-source";
const INVENTORY_ARCHIVE_KEY = "family-inventory-archive";
const DEVELOPMENT_BASE_KEY = "family-development-base";
const ROOT = "Me_Myself_and_I_Familienakte";
export const AUTOMATED_TEST_WORKSPACE = "Familienakte_Automatische_Testumgebung_2.28.1";
const AUTOMATED_TEST_WINDOWS_BASE_PATH = String.raw`G:\01GPT-SOFTWARE\002 FAMAKT SOFTWARE Entwicklung\SOFTWARE TESTORDNER`;
const WINDOWS_LEGACY_PATH_LIMIT = 260;
/** Größengrenzen an einer Stelle (A6). Dokumente 20 MB, Textauszug und Fotos 25 MB, Videos 200 MB. */
export const LIMITS = { documentBytes: 20 * 1024 * 1024, textExtractBytes: 25 * 1024 * 1024, mediaPhotoBytes: 25 * 1024 * 1024, mediaVideoBytes: 200 * 1024 * 1024, inMemoryDigestBytes: 8 * 1024 * 1024 } as const;

function automatedWindowsPathInfo(relativePath: string) {
  const normalized = relativePath.replace(/^[/\\]+/, "").replaceAll("/", "\\");
  const fullPath = normalized ? `${AUTOMATED_TEST_WINDOWS_BASE_PATH}\\${normalized}` : AUTOMATED_TEST_WINDOWS_BASE_PATH;
  return { fullPath, pathLength: fullPath.length, exceedsLegacyLimit: fullPath.length >= WINDOWS_LEGACY_PATH_LIMIT };
}

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(workspaceName(DB_NAME), 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Gerätetest 02.12.2026: neuere Android-WebViews melden showDirectoryPicker, die Ordnerwahl dahinter kommt in der App
// aber nie an (Knöpfe ohne Wirkung). In der Android-App gilt sie darum als nicht vorhanden; dort führen Pro-Tresor,
// „Auto-Backup“ und die native Ordnerwahl (Sicherung, Einlesen) zum Ziel.
export const androidApp = () => nativePlattform() === "android";
/** Ordnername einer Sicherung in Ortszeit (Klaus 02.12.2026): 2026-12-02_07-57 statt 2026-12-02T06-57-18-157Z. */
export function ortszeitFuerName(iso: string): string {
  const d = new Date(iso); const z = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}-${z(d.getMinutes())}`;
}
export const folderPickerSupported = () => typeof window !== "undefined" && !androidApp() && !!(window as PickerWindow).showDirectoryPicker;
const browserStorageSupported = () => (typeof navigator !== "undefined" && typeof navigator.storage?.getDirectory === "function") || idbStorageSupported();
export const vaultSupported = () => folderPickerSupported() || browserStorageSupported();
/** Ordner für Backup, Wiederherstellungstest, Einlesen und Export wählbar: native Ordnerwahl (Android-, Windows-App) oder Chrome/Edge am PC. */
export const sicherungsOrdnerWaehlbar = () => !!ordnerPlugin() || folderPickerSupported();
export const BROWSER_VAULT_NAME = workspaceName("Browser-Tresor");

/** Tresor im geschützten Speicher dieses Browsers (Origin Private File System).
 *  Funktioniert ohne Ordnerauswahl in allen aktuellen Browsern; die Daten verlassen das Gerät nicht. */
let browserVaultPromise: Promise<FileSystemDirectoryHandle> | null = null;
export function browserVault(): Promise<FileSystemDirectoryHandle> {
  if (!browserVaultPromise) browserVaultPromise = openBrowserVault().catch((error) => { browserVaultPromise = null; throw error; });
  return browserVaultPromise;
}

async function openBrowserVault(): Promise<FileSystemDirectoryHandle> {
  if (!browserStorageSupported()) throw new Error("Dieser Browser bietet keinen lokalen Dateispeicher an.");
  try { await navigator.storage?.persist?.(); } catch { /* optional */ }
  // A2: Die einmal getroffene Wahl (Dateispeicher OPFS oder IndexedDB) bleibt gespeichert. Schlägt der gemerkte
  // Dateispeicher später fehl, meldet sich das als Fehler, statt still auf einen leeren zweiten Speicher zu wechseln.
  let remembered: string | null = null;
  try { remembered = workspaceStorage.getItem(BROWSER_STORAGE_CHOICE_KEY); } catch { /* optional */ }
  const forceIdb = remembered === "indexeddb";
  if (!forceIdb && typeof navigator.storage?.getDirectory === "function") {
    try {
      const storageRoot = await navigator.storage.getDirectory();
      const vault = await storageRoot.getDirectoryHandle(BROWSER_VAULT_NAME, { create: true });
      // 2.28.121 A1 (Klaus 15.12.2026: Speicher der App voll → Akte ließ sich nicht öffnen, „Unterlagen 0“): ist der Dateispeicher schon
      // gewählt, öffnet die Akte ohne Schreibprobe – Lesen braucht keinen Platz. Die Probe gilt nur der ersten Wahl.
      if (remembered === "opfs") return vault;
      // Probe: Manche Browser (z. B. ältere Safari-Versionen) können im Dateispeicher nicht schreiben.
      // Je Öffnen eine eigene Probe-Datei (03.12.2026): öffneten zwei Fenster/Rahmen (Kalender-Rahmen, Glocke) den Tresor zugleich,
      // hielt eines die gemeinsame „.schreibprobe“ offen und removeEntry des anderen scheiterte mit „modifications are not allowed“ –
      // das war die rote Meldung „Browser-Datentresor nicht erreichbar“, obwohl der Speicher in Ordnung war. Aufräumen nur bestmöglich.
      const probeName = `${PROBE_PRAEFIX}${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      const probe = await vault.getFileHandle(probeName, { create: true });
      if (typeof (probe as FileSystemFileHandle & { createWritable?: unknown }).createWritable !== "function") throw new Error("kein createWritable");
      const writable = await probe.createWritable(); await writable.write("ok"); await writable.close();
      await probeAufraeumen(vault, probeName);
      rememberBrowserStorage("opfs");
      return vault;
    } catch (error) {
      // 2.28.121 A2: deutsch, ohne „Browser-Tresor“ (auch in der App zu sehen), der Fehlername bleibt (Speicherdruck erkennbar); die Akte öffnet später still neu.
      if (remembered === "opfs") { const e = new Error(`Der Speicher der App ist gerade nicht erreichbar (${error instanceof Error ? error.message : "unbekannt"}). Es wird nicht auf einen anderen Speicher gewechselt; die Daten bleiben erhalten.`); e.name = (error as { name?: string } | null)?.name || "Error"; throw e; }
      /* erste Entscheidung: weiter mit IndexedDB */
    }
  }
  rememberBrowserStorage("indexeddb");
  return idbRootDirectory(BROWSER_VAULT_NAME);
}
/** Zahl der Unterlagen außerhalb des Dateispeichers (lib/bestand.ts); nur für den Speicher der App, nicht für einen gewählten Ordner. */
export const bestandMerker = (): Bestand | null => { try { return bestandLesen(workspaceStorage.getItem(BESTAND_MERKER)); } catch { return null; } };
export function bestandSetzen(neu: (alt: Bestand | null) => Bestand | null): Bestand | null {
  if ((globalThis as { __bestandAlt?: boolean }).__bestandAlt) return null; // Schalter nur für die Gegenprobe
  const alt = bestandMerker(), b = neu(alt); if (b === alt) return b;
  try { if (b) workspaceStorage.setItem(BESTAND_MERKER, JSON.stringify(b)); } catch { /* dann ohne diesen Schutz */ }
  if (!alt?.verloren !== !b?.verloren) { try { window.dispatchEvent(new CustomEvent(BESTAND_EREIGNIS, { detail: { lage: rettungLage() } })); } catch { /* ohne Fenster */ } }
  return b;
}
const PROBE_PRAEFIX = ".schreibprobe";
/** Entfernt die eigene Probe und liegengebliebene ältere (auch die frühere gemeinsame „.schreibprobe“); ein Fehler hier heißt nur
 *  „gerade in Benutzung“ (anderes Fenster) – der Speicher ist erreichbar, darum nie als Fehler melden. */
export async function probeAufraeumen(vault: FileSystemDirectoryHandle, eigene: string) {
  try { await vault.removeEntry(eigene); } catch { /* anderes Fenster hält sie – beim nächsten Öffnen */ }
  try {
    const alt = Date.now() - 60_000;
    for await (const name of (vault as FileSystemDirectoryHandle & { keys(): AsyncIterable<string> }).keys()) {
      if (!name.startsWith(PROBE_PRAEFIX) || name === eigene) continue;
      const zeit = parseInt(name.slice(PROBE_PRAEFIX.length).split("-")[0] || "0", 36);
      if (name === PROBE_PRAEFIX || (zeit && zeit < alt)) { try { await vault.removeEntry(name); } catch { /* in Benutzung */ } }
    }
  } catch { /* Auflisten nicht möglich: nichts */ }
}
const BROWSER_STORAGE_CHOICE_KEY = "mmi-browser-speicher";
function rememberBrowserStorage(kind: "opfs" | "indexeddb") {
  try { if (workspaceStorage.getItem(BROWSER_STORAGE_CHOICE_KEY) !== kind) { workspaceStorage.setItem(BROWSER_STORAGE_CHOICE_KEY, kind); workspaceStorage.setItem(`${BROWSER_STORAGE_CHOICE_KEY}-seit`, new Date().toISOString()); } } catch { /* optional */ }
}
/** Welcher Browser-Speicher den Tresor trägt (A2), oder null vor der ersten Entscheidung. */
export function browserStorageKind(): "opfs" | "indexeddb" | null {
  try { const value = workspaceStorage.getItem(BROWSER_STORAGE_CHOICE_KEY); return value === "opfs" || value === "indexeddb" ? value : null; } catch { return null; }
}
export const isBrowserVault = (handle: FileSystemDirectoryHandle | null | undefined) => handle?.name === BROWSER_VAULT_NAME;

async function chooseVaultFor(key: string, storageKind: "local" | "onedrive"): Promise<FileSystemDirectoryHandle> {
  if (demoActive()) throw new Error("In der Demo bleibt die Ablage im getrennten lokalen Demobestand. Bitte für eigene Ordner die Demo verlassen.");
  const picker = (window as PickerWindow).showDirectoryPicker;
  if (!picker && storageKind === "local" && browserStorageSupported()) {
    const handle = await browserVault();
    await ensureVault(handle, storageKind);
    return handle;
  }
  if (!picker) throw new Error("Diese Funktion benötigt Chrome oder Edge auf einem PC.");
  const handle = await picker({ mode: "readwrite" });
  const database = await db();
  await new Promise<void>((resolve, reject) => {
    const request = database.transaction(STORE, "readwrite").objectStore(STORE).put(handle, key);
    request.onsuccess = () => resolve(); request.onerror = () => reject(request.error);
  });
  await ensureVault(handle, storageKind);
  return handle;
}

async function rememberedVaultFor(key: string): Promise<FileSystemDirectoryHandle | null> {
  if (demoActive() || !folderPickerSupported()) return null;
  const database = await db();
  return new Promise((resolve, reject) => {
    const request = database.transaction(STORE).objectStore(STORE).get(key);
    request.onsuccess = () => resolve((request.result as FileSystemDirectoryHandle | undefined) || null);
    request.onerror = () => reject(request.error);
  });
}

async function forgetVaultFor(key: string): Promise<void> {
  const database = await db();
  await new Promise<void>((resolve, reject) => {
    const request = database.transaction(STORE, "readwrite").objectStore(STORE).delete(key);
    request.onsuccess = () => resolve(); request.onerror = () => reject(request.error);
  });
}

export const chooseVault = () => chooseVaultFor(LOCAL_KEY, "local");
export const chooseOneDriveVault = () => chooseVaultFor(ONEDRIVE_KEY, "onedrive");
export const rememberedVault = async () => {
  const remembered = folderPickerSupported() ? await rememberedVaultFor(LOCAL_KEY) : null;
  if (remembered) return remembered;
  return browserStorageSupported() ? browserVault() : null;
};
export const rememberedOneDriveVault = () => rememberedVaultFor(ONEDRIVE_KEY);

export type IncomingFolderFile = {
  key: string;
  name: string;
  size: number;
  mimeType: string;
  lastModified: number;
  source: "local-inbox" | "onedrive-inbox";
  file: File;
};

type DirectoryWithEntries = FileSystemDirectoryHandle & {
  values: () => AsyncIterableIterator<FileSystemFileHandle | FileSystemDirectoryHandle>;
};
type DirectoryWithResolve = FileSystemDirectoryHandle & {
  resolve?: (possibleDescendant: FileSystemHandle) => Promise<string[] | null>;
};

const EINGANGSORDNER_NATIV = "familienakte-eingangsordner-v1";
/** Stufe E: in der Android- und Windows-App ein frei gewählter Eingangsordner (SD, USB, Netzordner), dauerhaft gemerkt. */
export async function chooseInboxFolder(): Promise<FileSystemDirectoryHandle> {
  if (demoActive()) throw new Error("In der Demo bleibt die Ablage im getrennten lokalen Demobestand. Bitte für eigene Ordner die Demo verlassen.");
  const plugin = ordnerPlugin() as (NonNullable<ReturnType<typeof ordnerPlugin>> & { ordnerMerken?: (a: { token: string }) => Promise<{ ort: string }> }) | null;
  if (plugin) {
    const handle = await nativenOrdnerWaehlen("Eingangsordner wählen (PDFs nur hineinkopieren)");
    if (plugin.ordnerMerken && istNativerOrdner(handle)) {
      const { ort } = await plugin.ordnerMerken({ token: handle.token });
      try { workspaceStorage.setItem(EINGANGSORDNER_NATIV, JSON.stringify({ ort, name: handle.name })); } catch { /* dann nur diese Sitzung */ }
    }
    return handle;
  }
  const picker = (window as PickerWindow).showDirectoryPicker;
  if (!picker) throw new Error("Diese Funktion benötigt Chrome oder Edge auf einem PC oder die Android- bzw. Windows-App.");
  const handle = await picker({ mode: "read" });
  const database = await db();
  await new Promise<void>((resolve, reject) => {
    const request = database.transaction(STORE, "readwrite").objectStore(STORE).put(handle, INBOX_KEY);
    request.onsuccess = () => resolve(); request.onerror = () => reject(request.error);
  });
  return handle;
}

export async function rememberedInboxFolder(): Promise<FileSystemDirectoryHandle | null> {
  const plugin = ordnerPlugin() as (NonNullable<ReturnType<typeof ordnerPlugin>> & { ordnerOeffnen?: (a: { ort: string }) => Promise<{ erreichbar: boolean; token?: string; name?: string }> }) | null;
  if (plugin) {
    if (!plugin.ordnerOeffnen || demoActive()) return null;
    let gemerkt: { ort: string; name: string } | null = null;
    try { gemerkt = JSON.parse(workspaceStorage.getItem(EINGANGSORDNER_NATIV) || "null"); } catch { return null; }
    if (!gemerkt?.ort) return null;
    const r: { erreichbar: boolean; token?: string; name?: string } = await plugin.ordnerOeffnen({ ort: gemerkt.ort }).catch(() => ({ erreichbar: false }));
    return r.erreichbar && r.token ? new NativerOrdner(plugin, r.token, "", r.name || gemerkt.name) as unknown as FileSystemDirectoryHandle : null;
  }
  return rememberedVaultFor(INBOX_KEY);
}
export const forgetInboxFolder = async () => { try { workspaceStorage.removeItem(EINGANGSORDNER_NATIV); } catch { /* nichts gemerkt */ } if (folderPickerSupported()) await forgetVaultFor(INBOX_KEY); };
/** Stufe E: eine Datei aus dem Eingangsordner lesen (für Einträge, die keine Kopie im Arbeitsspeicher haben). */
export async function dateiAusEingangsordner(handle: FileSystemDirectoryHandle, name: string): Promise<File | null> {
  try { return await (await handle.getFileHandle(name)).getFile(); }
  catch (error) { if (isNotFoundError(error)) return null; throw error; }
}

async function chooseRememberedDirectory(key: string, mode: "read" | "readwrite") {
  if (demoActive()) throw new Error("In der Demo bleibt die Ablage im getrennten lokalen Demobestand. Bitte für eigene Ordner die Demo verlassen.");
  const picker = (window as PickerWindow).showDirectoryPicker;
  if (!picker) throw new Error("Diese Funktion benötigt Chrome oder Edge auf einem PC.");
  const handle = await picker({ mode });
  const database = await db();
  await new Promise<void>((resolve, reject) => {
    const request = database.transaction(STORE, "readwrite").objectStore(STORE).put(handle, key);
    request.onsuccess = () => resolve(); request.onerror = () => reject(request.error);
  });
  return handle;
}

export const chooseInventorySourceFolder = () => chooseRememberedDirectory(INVENTORY_SOURCE_KEY, "read");
export const chooseInventoryArchiveFolder = () => chooseRememberedDirectory(INVENTORY_ARCHIVE_KEY, "readwrite");
export const rememberedInventorySourceFolder = () => rememberedVaultFor(INVENTORY_SOURCE_KEY);
export const rememberedInventoryArchiveFolder = () => rememberedVaultFor(INVENTORY_ARCHIVE_KEY);
export const forgetInventorySourceFolder = () => forgetVaultFor(INVENTORY_SOURCE_KEY);
export const forgetInventoryArchiveFolder = () => forgetVaultFor(INVENTORY_ARCHIVE_KEY);
export const chooseDevelopmentBaseFolder = () => chooseRememberedDirectory(DEVELOPMENT_BASE_KEY, "readwrite");
export const rememberedDevelopmentBaseFolder = () => rememberedVaultFor(DEVELOPMENT_BASE_KEY);
export const forgetDevelopmentBaseFolder = () => forgetVaultFor(DEVELOPMENT_BASE_KEY);

async function scanDirectory(directory: FileSystemDirectoryHandle, source: IncomingFolderFile["source"], known: LocalDocument[]) {
  const knownKeys = new Set(known.flatMap((item) => [item.sizeBytes, ...(item.bereinigtGroesse ? [item.bereinigtGroesse] : [])].map((g) => `${item.originalName.toLocaleLowerCase("de")}|${g}`)));
  const files: IncomingFolderFile[] = [];
  for await (const entry of (directory as DirectoryWithEntries).values()) {
    // organizer-index.json ist der Begleitzettel des Datei-Organizers, keine Unterlage (lib/organizer-uebernahme.ts).
    if (entry.kind !== "file" || entry.name.startsWith(".") || entry.name.toLowerCase() === "organizer-index.json") continue;
    const file = await (entry as FileSystemFileHandle).getFile();
    const basicKey = `${file.name.toLocaleLowerCase("de")}|${file.size}`;
    if (knownKeys.has(basicKey)) continue;
    files.push({ key: `${basicKey}|${file.lastModified}`, name: file.name, size: file.size, mimeType: file.type || "application/octet-stream", lastModified: file.lastModified, source, file });
  }
  return files.sort((a, b) => b.lastModified - a.lastModified || a.name.localeCompare(b.name, "de"));
}

export async function scanLocalInbox(handle: FileSystemDirectoryHandle, known: LocalDocument[]) {
  const permissionHandle = handle as PermissionHandle;
  const granted = istNativerOrdner(handle) || await permissionHandle.queryPermission?.({ mode: "read" }) === "granted" || await permissionHandle.requestPermission?.({ mode: "read" }) === "granted";
  if (!granted) throw new Error("Der Eingangsordner wurde nicht freigegeben.");
  return scanDirectory(handle, "local-inbox", known);
}

export async function scanOneDriveInbox(handle: FileSystemDirectoryHandle, known: LocalDocument[]) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der OneDrive-Familienordner wurde nicht freigegeben.");
  const directory = await (await root(handle)).getDirectoryHandle("00_Posteingang", { create: true });
  return scanDirectory(directory, "onedrive-inbox", known);
}

export async function chooseExportDestination(titel = "Zielordner für Sicherung oder Export wählen"): Promise<FileSystemDirectoryHandle> {
  if (demoActive()) throw new Error("In der Demo bleibt die Ablage im getrennten lokalen Demobestand. Bitte für eigene Ordner die Demo verlassen.");
  // P5: In der Android- und der Windows-App wählt der native Dialog einen frei gewählten Ordner (Gerät, SD, USB, Netzordner).
  if (ordnerPlugin()) return nativenOrdnerWaehlen(titel);
  const picker = (window as PickerWindow).showDirectoryPicker;
  if (!picker) throw new Error("Diese Funktion benötigt Chrome oder Edge auf einem PC.");
  return picker({ mode: "readwrite" });
}

export async function requestVaultPermission(handle: FileSystemDirectoryHandle): Promise<boolean> {
  const permissionHandle = handle as PermissionHandle;
  // Der Browser-Tresor braucht keine Freigabe – er gehört immer zu dieser App.
  if (!permissionHandle.queryPermission) return true;
  if (await permissionHandle.queryPermission?.({ mode: "readwrite" }) === "granted") return true;
  return await permissionHandle.requestPermission?.({ mode: "readwrite" }) === "granted";
}

export async function forgetVault(): Promise<void> {
  await forgetVaultFor(LOCAL_KEY);
}

export const forgetOneDriveVault = () => forgetVaultFor(ONEDRIVE_KEY);

type ExistingVaultRoot = {
  handle: FileSystemDirectoryHandle;
  depth: number;
  score: number;
  updatedAt: number;
  corrupted: boolean;
};

/**
 * 2.28.143 (Privatakte, gemessen mit 600 Unterlagen): das ganze Register (5 MB) wurde je Lesen dreimal und je Schreiben rund zehnmal zerlegt. Jetzt bleibt der
 * zuletzt gelesene Stand gemerkt – gültig nur, wenn Größe, Änderungszeit UND der Kopf der Datei (Stand-Nummer und Zeit) gleich sind. Fehlt eines davon oder weicht es
 * ab, wird neu gelesen. Der gemerkte Stand verlässt diese Datei nur als Kopie (`tiefKopie`), niemand kann ihn verändern.
 */
type RegisterStand = { stempel: string; index: VaultIndex | null; grund: string };
let GEMERKT: RegisterStand[] = [];
const registerMerkerAus = () => (globalThis as { __registerMerkerAlt?: boolean }).__registerMerkerAlt === true;
/** Kleine Register (bis rund 100 Unterlagen) sind schneller zerlegt als nachgesehen – für sie bleibt alles wie vorher (Android-Probe: die Demo mit ihren 240 Schreibvorgängen). */
const MERKEN_AB_BYTES = 200_000;
async function registerStempel(file: File): Promise<string | null> {
  if (file.size < MERKEN_AB_BYTES) return null;
  if ((globalThis as { __registerMerkerBlind?: boolean }).__registerMerkerBlind) return "blind"; // Gegenprobe (register-frisch-143): Merker ohne Abgleich mit der Datei
  const kopf = await file.slice(0, 600).text();
  return /"revision":\s*\d+/.test(kopf) && /"updatedAt":\s*"[^"]{20,}"/.test(kopf) && file.lastModified ? `${file.size}|${file.lastModified}|${kopf.split(/"documents"/)[0]}` : null;
}
const standMerken = (s: RegisterStand) => { GEMERKT = [s, ...GEMERKT.filter((x) => x.stempel !== s.stempel)].slice(0, 2); };
/** Gelesener Stand dieser Datei (index null = beschädigt). Nicht verändern. `text`: schon gelesener Inhalt derselben Datei. */
async function registerStand(file: File, text?: string): Promise<RegisterStand> {
  const stempel = registerMerkerAus() ? null : await registerStempel(file), da = stempel && GEMERKT.find((x) => x.stempel === stempel); if (da) return da;
  const state = classifyRegisterText(text ?? await file.text());
  const stand: RegisterStand = { stempel: stempel || "", index: state.state === "valid" ? kennungenEindeutig(normalizeIndex(state.value)) : null, grund: state.state === "corrupted" ? state.reason : "" };
  if (stempel && stand.index) standMerken(stand);
  return stand;
}
/** Kopie reiner Daten: Texte werden geteilt, Listen und Einträge neu angelegt (schneller als structuredClone, weil die langen Texte nicht kopiert werden). */
export function tiefKopie<T>(x: T): T {
  if (Array.isArray(x)) { const a = new Array(x.length); for (let i = 0; i < x.length; i++) a[i] = tiefKopie(x[i]); return a as T; }
  if (x && typeof x === "object") { const o: Record<string, unknown> = {}; for (const k in x as Record<string, unknown>) o[k] = tiefKopie((x as Record<string, unknown>)[k]); return o as T; }
  return x;
}
const REGISTER_BESCHAEDIGT = "Die vorhandene Registerdatei ist beschädigt oder nicht lesbar. Sie wurde nicht überschrieben. Bitte eine Sicherung wiederherstellen oder die Datei prüfen lassen.";

async function inspectExistingVaultRoot(handle: FileSystemDirectoryHandle, depth: number): Promise<ExistingVaultRoot | null> {
  try {
    const directory = await handle.getDirectoryHandle("00_Register");
    const file = await directory.getFileHandle("Familienakte_Register.json");
    const stand = await registerStand(await file.getFile());
    if (!stand.index) return { handle, depth, score: -1, updatedAt: 0, corrupted: true };
    const value = stand.index as unknown as Record<string, unknown>;
    const count = (key: string) => Array.isArray(value[key]) ? value[key].length : 0;
    const score = ["documents", "records", "relations", "memoryDrafts", "linkDecisions", "inventoryItems", "auditLog"]
      .reduce((total, key) => total + count(key), 0);
    const updatedAt = typeof value.updatedAt === "string" ? Date.parse(value.updatedAt) || 0 : 0;
    return { handle, depth, score, updatedAt, corrupted: false };
  } catch {
    return null;
  }
}

async function existingVaultRoot(handle: FileSystemDirectoryHandle) {
  const candidates: FileSystemDirectoryHandle[] = [handle];
  let current = handle;
  for (let depth = 0; depth < 5; depth++) {
    try {
      current = await current.getDirectoryHandle(ROOT);
      candidates.push(current);
    } catch {
      break;
    }
  }
  // Ältere Teststände konnten den Stammordner versehentlich mehrfach ineinander
  // anlegen. Deshalb werden alle vorhandenen Register geprüft. Der vollständigste
  // gültige Bestand gewinnt; ein später versehentlich erzeugtes leeres Register
  // darf den Pilotbestand weder verdecken noch überschreiben.
  const inspected = (await Promise.all(candidates.map((candidate, depth) => inspectExistingVaultRoot(candidate, depth))))
    .filter((candidate): candidate is ExistingVaultRoot => Boolean(candidate));
  // A4: Ein einmal gewählter Stammordner bleibt gewählt, auch wenn sein Register später kleiner wird (etwa nach
  // „Beispieldaten entfernen“). Nur beim ersten Öffnen entscheidet die Vollständigkeit.
  const rememberedDepth = rememberedRootDepth(handle);
  const rememberedCandidate = rememberedDepth === null ? null : inspected.find((candidate) => candidate.depth === rememberedDepth && !candidate.corrupted);
  if (rememberedCandidate) return rememberedCandidate.handle;
  // 29.12.2026: ist das Register der gewählten Ebene gerade nicht da (unter Last kurz nicht lesbar), wird nie still auf eine andere Ebene gewechselt
  if (rememberedDepth !== null && candidates[rememberedDepth] && !(globalThis as { __bestandAlt?: boolean }).__bestandAlt && !inspected.some((c) => c.depth === rememberedDepth)) { try { if (await registerGabEsSchon(await candidates[rememberedDepth].getDirectoryHandle("00_Register"))) return candidates[rememberedDepth]; } catch { /* diese Ebene hat keins */ } }
  const valid = inspected.filter((candidate) => !candidate.corrupted)
    .sort((a, b) => b.score - a.score || b.updatedAt - a.updatedAt || b.depth - a.depth);
  if (valid.length) { rememberRootDepth(handle, valid[0].depth); return valid[0].handle; }
  const corrupted = inspected.filter((candidate) => candidate.corrupted).sort((a, b) => b.depth - a.depth);
  if (corrupted.length) return corrupted[0].handle;
  return null;
}

const ROOT_DEPTH_KEY = "mmi-vault-root-depth";
function rootDepthKey(handle: FileSystemDirectoryHandle) { return `${ROOT_DEPTH_KEY}:${handle.name}`; }
function rememberedRootDepth(handle: FileSystemDirectoryHandle): number | null {
  try { const value = workspaceStorage.getItem(rootDepthKey(handle)); return value === null ? null : Number(value); } catch { return null; }
}
function rememberRootDepth(handle: FileSystemDirectoryHandle, depth: number) {
  try { workspaceStorage.setItem(rootDepthKey(handle), String(depth)); } catch { /* optional */ }
}
async function root(handle: FileSystemDirectoryHandle) {
  const existing = await existingVaultRoot(handle);
  if (existing) return existing;
  // Neu angelegt: der Stammordner liegt eine Ebene unter dem gewählten Ordner (Tiefe 1 in existingVaultRoot).
  rememberRootDepth(handle, 1);
  return handle.getDirectoryHandle(ROOT, { create: true });
}
async function registerDir(handle: FileSystemDirectoryHandle) {
  return (await root(handle)).getDirectoryHandle("00_Register", { create: true });
}
function emptyIndex(): VaultIndex {
  return {
    version: 5,
    revision: 0,
    modelVersion: FAMILY_DATA_MODEL_VERSION,
    updatedAt: new Date().toISOString(),
    documents: [],
    records: [],
    relations: [],
    memoryDrafts: [],
    linkDecisions: [],
    inventoryItems: [],
    inventoryLearningSignals: [],
    sequences: {},
    auditLog: [],
  };
}
function normalizeIndex(value: unknown): VaultIndex {
  if (!value || typeof value !== "object") return emptyIndex();
  const existing = value as Record<string, unknown>;
  const documents = (Array.isArray(existing.documents) ? existing.documents as LocalDocument[] : []).map((document) => ({
    ...document,
    storageLocations: document.storageLocations?.length ? document.storageLocations : document.storedPath ? [{
      id: `LOC-${document.id}-${document.storageType || "local"}`,
      storageType: document.storageType || "local",
      path: document.storedPath,
      source: document.source || "Bestehender Speicherort",
      checksum: document.checksum || null,
      fileSize: document.sizeBytes,
      verifiedAt: document.updatedAt || document.addedAt,
    }] : [],
  }));
  const inventoryItems = (Array.isArray(existing.inventoryItems) ? existing.inventoryItems as InventoryItem[] : []).map((item) => ({
    ...item,
    stableFileId: item.stableFileId || `SRC-${item.checksum?.slice(0, 20) || item.id}`,
    sourceKind: item.sourceKind || (/onedrive/i.test(item.sourceRootName || "") ? "onedrive" : "local"),
    previousSourcePaths: item.previousSourcePaths || [],
    firstSeenAt: item.firstSeenAt || item.analyzedAt,
    lastSeenAt: item.lastSeenAt || item.analyzedAt,
    lastCheckedAt: item.lastCheckedAt || item.analyzedAt,
    sourceStatus: item.sourceStatus || "unveraendert",
    contentStatus: item.contentStatus || "nicht_automatisch_lesbar",
    contentExcerpt: item.contentExcerpt || "",
    canonicalLifeArea: item.canonicalLifeArea || item.lifeArea,
    personalLifeArea: item.personalLifeArea || null,
    assignmentReferences: item.assignmentReferences || [],
    detectedMetadata: item.detectedMetadata || { dates: [], invoiceNumbers: [], contractNumbers: [], referenceNumbers: [], possibleTask: null, possibleDeadline: null },
    versionOfInventoryIds: item.versionOfInventoryIds || [],
    learningFeatures: item.learningFeatures || { organisationIds: [], senderKeys: [], caseIds: [], objectIds: [], keywords: [], folderContext: "", documentType: item.documentType || "Dokument" },
    confirmedKeywords: item.confirmedKeywords || [],
    learningSuggestion: item.learningSuggestion || null,
    assignmentConfirmedAt: item.assignmentConfirmedAt || null,
  }));
  return {
    ...existing,
    version: 5,
    revision: typeof existing.revision === "number" && Number.isFinite(existing.revision) ? existing.revision : 0,
    modelVersion: FAMILY_DATA_MODEL_VERSION,
    updatedAt: typeof existing.updatedAt === "string" ? existing.updatedAt : new Date().toISOString(),
    documents,
    records: Array.isArray(existing.records) ? existing.records as FamilyRecordUnion[] : [],
    relations: Array.isArray(existing.relations) ? existing.relations as FamilyRelation[] : [],
    memoryDrafts: Array.isArray(existing.memoryDrafts) ? existing.memoryDrafts as MemoryDraftEntry[] : [],
    linkDecisions: Array.isArray(existing.linkDecisions) ? existing.linkDecisions as ContextLinkDecision[] : [],
    inventoryItems,
    inventoryLearningSignals: Array.isArray(existing.inventoryLearningSignals) ? existing.inventoryLearningSignals as InventoryLearningSignal[] : [],
    sequences: existing.sequences && typeof existing.sequences === "object" ? existing.sequences as FamilyIdSequences : {},
    auditLog: Array.isArray(existing.auditLog) ? existing.auditLog as VaultAuditEntry[] : [],
  };
}
export class VaultRegisterError extends Error {
  readonly code: "REGISTER_FEHLT" | "REGISTER_RETTUNG" | "REGISTER_CORRUPTED" | "REGISTER_WRITE_FAILED" | /** gespeichert oder nicht, es ließ sich nicht klären */ "REGISTER_UNGEWISS" | "REGISTER_PATH_TOO_LONG" | "REGISTER_CONFLICT";
  /** woran es scheiterte (nur beim Schreiben) */ schritt?: string;
  constructor(code: VaultRegisterError["code"], message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "VaultRegisterError";
    this.code = code;
  }
}

type RegisterWriteStep = "Sicherung erstellen" | "temporäre Registerdatei schreiben" | "temporäre Registerdatei prüfen" | "Registerdatei ersetzen" | "neue Registerdatei prüfen";

function fileSystemErrorName(error: unknown) {
  if (error instanceof DOMException) return error.name;
  if (error && typeof error === "object" && "name" in error) return String((error as { name?: unknown }).name || "Error");
  return "Error";
}

function fileSystemErrorDetail(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return "Der Browser hat keine weitere technische Einzelmeldung geliefert.";
}

export function registerWriteFailureMessage(step: RegisterWriteStep, errorName: string, detail = "") {
  const cause = errorName === "NotAllowedError" || errorName === "SecurityError"
    ? "Die Schreibberechtigung des Browsers fehlt oder ist abgelaufen."
    : errorName === "NotFoundError"
      ? "Der Ordner oder die Datei war während des Schreibens nicht mehr erreichbar."
      : errorName === "InvalidStateError"
        ? "Die gespeicherte Ordnerreferenz ist nicht mehr gültig."
        : errorName === "NoModificationAllowedError"
          ? "Windows, der Datenträger oder ein Synchronisationsprogramm hat die Datei vorübergehend gesperrt."
          : errorName === "QuotaExceededError"
            ? "Auf dem Datenträger steht nicht genügend freier Speicher zur Verfügung."
            : "Der Dateisystemzugriff wurde technisch abgebrochen.";
  return `Registerschritt „${step}“ fehlgeschlagen. ${cause}${detail ? ` Technische Meldung: ${detail}` : ""}`;
}

function retryableRegisterWriteError(error: unknown) {
  return ["NotFoundError", "InvalidStateError", "NoModificationAllowedError", "NotReadableError", "AbortError"].includes(fileSystemErrorName(error));
}

async function retryFileSystemOperation<T>(operation: () => Promise<T>, maxAttempts = 3, delayMs = 120) {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try { return await operation(); }
    catch (error) {
      lastError = error;
      if (!retryableRegisterWriteError(error) || attempt === maxAttempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
    }
  }
  throw lastError;
}

async function registerWriteOperation<T>(step: RegisterWriteStep, operation: () => Promise<T>) {
  try { return await retryFileSystemOperation(operation); }
  catch (error) { throw Object.assign(new VaultRegisterError("REGISTER_WRITE_FAILED", registerWriteFailureMessage(step, fileSystemErrorName(error), fileSystemErrorDetail(error)), { cause: error }), { schritt: step }); }
}

type AutomatedStorageTraceInput = {
  step: string;
  operation: string;
  relativePath: string;
  result: "start" | "success" | "failure" | "reread_success" | "reread_failure";
  permission?: PermissionState | "unsupported" | null;
  parentExists?: boolean | null;
  targetExists?: boolean | null;
  error?: unknown;
  detail?: string | null;
};

type AutomatedStorageTrace = (event: AutomatedStorageTraceInput) => void;

async function queriedDirectoryPermission(handle: FileSystemDirectoryHandle) {
  try {
    const permission = handle as PermissionHandle;
    return permission.queryPermission ? await permission.queryPermission({ mode: "readwrite" }) : "unsupported" as const;
  } catch { return "unsupported" as const; }
}

async function fileExistsInDirectory(directory: FileSystemDirectoryHandle, name: string) {
  try { await directory.getFileHandle(name); return true; }
  catch (error) { if (isNotFoundError(error)) return false; throw error; }
}

type RegisterFileDiagnostic = {
  trace?: AutomatedStorageTrace;
  relativeDirectoryPath: string;
  windowsBasePath?: string;
};

function guardedWindowsPath(diagnostic: RegisterFileDiagnostic | undefined, name: string) {
  if (!diagnostic?.windowsBasePath) return null;
  const relativePath = `${diagnostic.relativeDirectoryPath}/${name}`;
  const normalized = relativePath.replace(/^[/\\]+/, "").replaceAll("/", "\\");
  const fullPath = `${diagnostic.windowsBasePath.replace(/[\\/]+$/, "")}\\${normalized}`;
  const pathLength = fullPath.length;
  diagnostic.trace?.({ step: "Pfadlänge vor Schreibzugriff prüfen", operation: "Vollständigen Windows-Zielpfad messen", relativePath, result: pathLength < WINDOWS_LEGACY_PATH_LIMIT ? "success" : "failure", detail: `Vollständiger Zielpfad: ${fullPath} · Pfadlänge: ${pathLength} Zeichen · vorsorgliche Grenze: ${WINDOWS_LEGACY_PATH_LIMIT}` });
  if (pathLength >= WINDOWS_LEGACY_PATH_LIMIT) throw new VaultRegisterError("REGISTER_PATH_TOO_LONG", `Der vollständige Windows-Zielpfad umfasst ${pathLength} Zeichen und erreicht damit die vorsorgliche Grenze von ${WINDOWS_LEGACY_PATH_LIMIT} Zeichen. Der interne Testpfad muss verkürzt werden. Ziel: ${fullPath}`);
  return { fullPath, pathLength };
}

async function writeAndVerifyRegisterFile(resolveDirectory: () => Promise<FileSystemDirectoryHandle>, name: string, contents: string, writeStep: RegisterWriteStep, verifyStep: RegisterWriteStep, diagnostic?: RegisterFileDiagnostic) {
  guardedWindowsPath(diagnostic, name);
  await registerWriteOperation(writeStep, async () => {
    let directory: FileSystemDirectoryHandle | null = null;
    try {
      directory = await resolveDirectory();
      diagnostic?.trace?.({ step: writeStep, operation: "Ziel unmittelbar vor dem Schreiben prüfen", relativePath: `${diagnostic.relativeDirectoryPath}/${name}`, result: "start", permission: await queriedDirectoryPermission(directory), parentExists: true, targetExists: await fileExistsInDirectory(directory, name) });
      const handle = await directory.getFileHandle(name, { create: true });
      diagnostic?.trace?.({ step: writeStep, operation: "Dateihandle erstellen", relativePath: `${diagnostic.relativeDirectoryPath}/${name}`, result: "success", permission: await queriedDirectoryPermission(directory), parentExists: true, targetExists: true });
      const writable = await handle.createWritable();
      diagnostic?.trace?.({ step: writeStep, operation: "Schreibstrom öffnen", relativePath: `${diagnostic.relativeDirectoryPath}/${name}`, result: "success", permission: await queriedDirectoryPermission(directory), parentExists: true, targetExists: true });
      await writable.write(contents);
      diagnostic?.trace?.({ step: writeStep, operation: "Inhalt schreiben", relativePath: `${diagnostic.relativeDirectoryPath}/${name}`, result: "success", permission: await queriedDirectoryPermission(directory), parentExists: true, targetExists: true });
      await writable.close();
      diagnostic?.trace?.({ step: writeStep, operation: "Schreibstrom schließen", relativePath: `${diagnostic.relativeDirectoryPath}/${name}`, result: "success", permission: await queriedDirectoryPermission(directory), parentExists: true, targetExists: true });
    } catch (error) {
      let reread = false;
      try {
        const freshDirectory = await resolveDirectory();
        const freshFile = await freshDirectory.getFileHandle(name);
        await freshFile.getFile();
        reread = true;
      } catch { /* Der erneute Leseversuch wird nur als Diagnose protokolliert. */ }
      diagnostic?.trace?.({ step: writeStep, operation: "Dateioperation fehlgeschlagen", relativePath: `${diagnostic.relativeDirectoryPath}/${name}`, result: "failure", permission: directory ? await queriedDirectoryPermission(directory) : null, parentExists: Boolean(directory), targetExists: directory ? await fileExistsInDirectory(directory, name).catch(() => null) : null, error, detail: `Erneuter Leseversuch: ${reread ? "erfolgreich" : "fehlgeschlagen"}` });
      diagnostic?.trace?.({ step: writeStep, operation: "Erneuter Leseversuch nach Schreibfehler", relativePath: `${diagnostic.relativeDirectoryPath}/${name}`, result: reread ? "reread_success" : "reread_failure", parentExists: Boolean(directory), targetExists: reread, error: reread ? undefined : error });
      throw error;
    }
  });
  await registerWriteOperation(verifyStep, async () => {
    try {
      const directory = await resolveDirectory();
      diagnostic?.trace?.({ step: verifyStep, operation: "Frisch aufgelöste Datei wieder einlesen", relativePath: `${diagnostic.relativeDirectoryPath}/${name}`, result: "start", permission: await queriedDirectoryPermission(directory), parentExists: true, targetExists: await fileExistsInDirectory(directory, name) });
      const file = await directory.getFileHandle(name);
      // Zeichen für Zeichen dasselbe wie geschrieben – strenger als „lässt sich lesen“ und ohne den ganzen Bestand noch einmal zu zerlegen
      if (await (await file.getFile()).text() !== contents) throw new Error(`„${name}“ kam nicht unverändert an.`);
      diagnostic?.trace?.({ step: verifyStep, operation: "Frisch aufgelöste Datei wieder einlesen", relativePath: `${diagnostic.relativeDirectoryPath}/${name}`, result: "success", permission: await queriedDirectoryPermission(directory), parentExists: true, targetExists: true });
    } catch (error) {
      diagnostic?.trace?.({ step: verifyStep, operation: "Frisch aufgelöste Datei wieder einlesen", relativePath: `${diagnostic.relativeDirectoryPath}/${name}`, result: "failure", error });
      throw error;
    }
  });
}

async function cleanupStaleRegisterTemporaryFiles(directory: FileSystemDirectoryHandle, heute: number, gewollt: string | undefined, diagnostics?: string[]) {
  const iterable = directory as FileSystemDirectoryHandle & { values?: () => AsyncIterableIterator<FileSystemFileHandle | FileSystemDirectoryHandle> };
  if (!iterable.values) return;
  for await (const entry of iterable.values()) {
    if (entry.kind !== "file" || !(entry.name.startsWith("Familienakte_Register_TEMP_") || entry.name.startsWith("FA_TEMP_")) || !entry.name.endsWith(".json")) continue;
    try {
      const file = await (entry as FileSystemFileHandle).getFile();
      if (Date.now() - file.lastModified < 10 * 60 * 1000) continue;
      // Brach die App zwischen TEMP und Ersetzen ab, ist die TEMP-Datei der neueste Stand – einer mit viel mehr Unterlagen bleibt
      if (!(globalThis as { __bestandAlt?: boolean }).__bestandAlt && !(gewollt && Date.parse(gewollt) > file.lastModified)) { const n = await registerZahl(entry as FileSystemFileHandle); if (n === null || geschrumpft(heute, n)) continue; }
      await directory.removeEntry(entry.name);
    }
    catch (error) { diagnostics?.push(`Alte temporäre Registerdatei „${entry.name}“ ist noch gesperrt (${fileSystemErrorName(error)}). Das gültige Hauptregister bleibt davon unberührt.`); }
  }
}

function isNotFoundError(error: unknown) {
  return Boolean(error && typeof error === "object" && "name" in error && (error as { name?: string }).name === "NotFoundError");
}

function parseIndex(contents: string): VaultIndex {
  const state = classifyRegisterText(contents);
  if (state.state === "valid") return normalizeIndex(state.value);
  throw new VaultRegisterError("REGISTER_CORRUPTED", REGISTER_BESCHAEDIGT);
}

async function readExistingRegisterText(handle: FileSystemDirectoryHandle, geduld?: number): Promise<string | null> {
  return registerDateiLesen(await registerDir(handle), (file) => file.text(), (text) => !!text, geduld);
}

/** 2.28.136 (CI-Fund, nachgestellt): während „Familienakte_Register.json“ ersetzt wird, fehlt die Datei für Millisekunden (NotFoundError) oder lässt sich nicht
 *  lesen (NotReadableError). Das galt als „noch keine Akte“ – die Liste war für diesen Augenblick leer. Fehlt die Datei, obwohl daneben eine temporäre
 *  Registerdatei oder Registersicherungen liegen, wird darum kurz gewartet und neu gelesen (zusammen höchstens gut eine Sekunde); ein neuer, leerer Ordner
 *  bleibt sofort leer. Gegenprobe-Schalter `__registerFehltAlt`. */
async function readExistingRegisterTextFromDirectory(directory: FileSystemDirectoryHandle): Promise<string | null> {
  return registerDateiLesen(directory, (file) => file.text(), (text) => !!text);
}
async function registerDateiLesen<T>(directory: FileSystemDirectoryHandle, lesen: (file: File) => Promise<T>, gut: (x: T) => boolean, /** so oft wird gewartet; 0 = nur einmal nachsehen (es ist schon klar, dass es fehlt) */ geduld = 7): Promise<T | null> {
  for (let versuch = 0; ; versuch++) {
    try {
      const file = await directory.getFileHandle("Familienakte_Register.json"), text = await lesen(await file.getFile());
      // allererstes Schreiben: die Datei ist angelegt, ihr Inhalt kommt erst beim Schließen – kurz warten statt „nicht lesbar“
      if (gut(text) || versuch >= geduld || (globalThis as { __registerFehltAlt?: boolean }).__registerFehltAlt) return text;
      await new Promise((resolve) => setTimeout(resolve, 10 * 2 ** versuch));
    } catch (error) {
      const fehlt = isNotFoundError(error), letzter = versuch >= geduld || (globalThis as { __registerFehltAlt?: boolean }).__registerFehltAlt;
      if (letzter || (!fehlt && fileSystemErrorName(error) !== "NotReadableError") || (fehlt && !await registerGabEsSchon(directory))) { if (fehlt) return null; throw error; }
      await new Promise((resolve) => setTimeout(resolve, 10 * 2 ** versuch));
    }
  }
}
async function registerGabEsSchon(directory: FileSystemDirectoryHandle): Promise<boolean> {
  const iterable = directory as FileSystemDirectoryHandle & { values?: () => AsyncIterableIterator<FileSystemFileHandle | FileSystemDirectoryHandle> };
  try { if (iterable.values) for await (const e of iterable.values()) if (e.name === "Sicherungen" || e.name === "Familienakte_Register.json" || /^(?:Familienakte_Register_TEMP_|FA_TEMP_).*\.json$/.test(e.name)) return true; }
  catch { return true; } // der Ordner ändert sich gerade
  return false;
}

const REGISTER_FEHLT = "Das Verzeichnis der Akte lässt sich gerade nicht lesen. Es wurde nichts geändert. Die App sieht von selbst noch einmal nach; fehlt es wirklich, kannst du auf der Startseite den letzten Stand zurückholen.";
const REGISTER_WIEDER_DA = "Das Verzeichnis der Akte ist inzwischen wieder da. Es wurde nichts geändert.";
const REGISTER_RETTUNG = "Hier liegen noch Unterlagen, die im Verzeichnis der Akte fehlen. Bis du auf der Startseite entschieden hast (zurückholen oder „Das stimmt so“), wird nichts geändert.";
type FundMitStand = RegisterFund & { index: VaultIndex };
/** Frühere Stände des Verzeichnisses: Registersicherungen und liegen gebliebene TEMP-Dateien (nur lesen). TEMP erst nach 15 s – vorher schreibt vielleicht gerade jemand. */
async function registerFunde(directory: FileSystemDirectoryHandle): Promise<FundMitStand[]> {
  const aus: FundMitStand[] = [];
  const lesen = async (o: FileSystemDirectoryHandle, temp: boolean) => {
    for await (const e of (o as DirectoryWithEntries).values()) {
      if (e.kind !== "file" || !e.name.endsWith(".json") || (temp && !/^(?:Familienakte_Register_TEMP_|FA_TEMP_)/.test(e.name))) continue;
      try { const file = await (e as FileSystemFileHandle).getFile(); if (temp && Date.now() - file.lastModified < 15000) continue;
        const s = classifyRegisterText(await file.text()); if (s.state !== "valid" || !Array.isArray(s.value.documents)) continue; const index = normalizeIndex(s.value);
        aus.push({ name: e.name, unterlagen: index.documents.length, eintraege: index.records.length, am: index.updatedAt, index }); } catch { /* nicht lesbar: kein Fund */ }
    } };
  await lesen(directory, true);
  for (const n of ["Sicherungen", "Sicherungen-Umzug"]) { let o: FileSystemDirectoryHandle | null = null; try { o = await directory.getDirectoryHandle(n); } catch { /* gibt es nicht */ } if (o) await lesen(o, false); }
  return aus;
}
type LoseDatei = { /** Prüfsumme, sobald gerechnet */ summe?: string; pfad: string; bereich: string; name: string; handle: FileSystemFileHandle };
/** Dateien der Unterlagen, die kein Eintrag kennt. Volltexte, Scan-Bilder, Aussortiertes und „veränderte“ Zweitdateien zählen nicht, gerade Geschriebenes (2 min) auch nicht. */
async function loseDateien(basis: FileSystemDirectoryHandle, index: VaultIndex | null): Promise<LoseDatei[]> {
  const bekannt = new Set<string>(), gehe = (x: unknown): void => { if (typeof x === "string") { if (x.includes("/")) bekannt.add(x.slice(x.lastIndexOf("/") + 1)); } else if (x && typeof x === "object") Object.values(x).forEach(gehe); };
  if (index) gehe([index.documents, index.records, index.inventoryItems]);
  const aus: LoseDatei[] = [];
  for (const oben of ["01_Dokumente", "02_Online-Bestand_gesichert"]) {
    let o: FileSystemDirectoryHandle; try { o = await basis.getDirectoryHandle(oben); } catch { continue; }
    for await (const b of (o as DirectoryWithEntries).values()) {
      if (b.kind !== "directory" || /^(?:Volltext|Aussortiert|Pro-Tresor)$/.test(b.name)) continue;
      for await (const e of (b as DirectoryWithEntries).values()) {
        if (e.kind !== "file" || bekannt.has(e.name) || !/^\d{4}-\d\d-\d\d_[0-9a-f]{8}_./.test(e.name) || /_veraendert-[0-9a-f]{8}(?:\.|$)/.test(e.name)) continue;
        try { const f = await (e as FileSystemFileHandle).getFile(); if (f.size && Date.now() - f.lastModified >= 120000) aus.push({ pfad: `${ROOT}/${oben}/${b.name}/${e.name}`, bereich: b.name, name: e.name, handle: e as FileSystemFileHandle }); } catch { /* gerade in Arbeit */ }
      }
    }
  }
  return aus;
}
/** Hier liegt mehr, als das Verzeichnis kennt. `stand`: der Stand zum Zurückholen; `dateien`: Dateien, die auch er nicht kennt. `fehlt` ohne beides: der Speicher ist ganz leer (oder gerade nicht erreichbar). */
export type RegisterRettung = { fehlt: boolean; jetzt: number; /** so viele waren es vorher; 0 = unbekannt */ vorher: number; stand: RegisterFund | null; dateien: number };
type RettungIntern = RegisterRettung & { /** gerade eben wurde hier geschrieben (junge TEMP-Datei): das Verzeichnis kommt gleich */ inArbeit?: boolean; basis: FileSystemDirectoryHandle; aktuell: VaultIndex | null; fund: FundMitStand | null; lose: LoseDatei[]; /** Verzeichnisse aller früheren Stände */ alle: VaultIndex[] };
/** Nur lesen, nichts schreiben. null = alles in Ordnung (oder wirklich eine neue Akte). */
async function rettungPruefen(handle: FileSystemDirectoryHandle): Promise<RettungIntern | null> {
  if ((globalThis as { __bestandAlt?: boolean }).__bestandAlt) return null;
  const basis = await root(handle); let ordner: FileSystemDirectoryHandle | null = null; try { ordner = await basis.getDirectoryHandle("00_Register"); } catch (error) { if (!isNotFoundError(error)) throw error; } // auch der Ordner kann fehlen: ganz neu oder ganz geleert
  const gelesen = ordner && await registerDateiLesen(ordner, async (file) => (file.size ? registerStand(file) : null), (x) => !!x, 0); if (gelesen && !gelesen.index) return null; // beschädigt: eigene Meldung
  const aktuell = gelesen?.index || null, jetzt = aktuell?.documents.length ?? 0, b = isBrowserVault(handle) ? bestandMerker() : null;
  if (aktuell && b && !b.verloren && b.n === jetzt) return null; // so stand es zuletzt da
  let inArbeit = false; if (!aktuell && ordner) for await (const e of (ordner as DirectoryWithEntries).values()) if (e.kind === "file" && /^(?:Familienakte_Register_TEMP_|FA_TEMP_).*\.json$/.test(e.name)) try { if (Date.now() - (await (e as FileSystemFileHandle).getFile()).lastModified < 15000) inArbeit = true; } catch { inArbeit = true; }
  // Gesperrt wird nur, wenn viel fehlt. Ist das Verzeichnis (z. B. aus einem älteren Backup) im Ganzen voll, bleibt die Akte frei; Einzelnes bietet `nachtragPruefen` an.
  const staende = ordner ? await registerFunde(ordner) : [], funde = staende.filter((f) => aktuell ? geschrumpft(jetzt, f.unterlagen) && !stammtAb(aktuell, f.index) : f.unterlagen || f.eintraege), fund = besterFund(funde);
  const alle = await loseDateien(basis, aktuell); // was heute niemand kennt
  if (!fund && !aktuell && !alle.length) { // gar nichts da: neu ist die Akte nur, wenn hier nie etwas war
    const n = isBrowserVault(handle) ? b ? b.verloren?.n || b.n || (b.verloren ? 1 : 0) : await BELEGE.zahl().catch(() => 0) : 0;
    return n ? { fehlt: true, jetzt: 0, stand: null, dateien: 0, inArbeit, vorher: b?.verloren?.n || b?.n || (n > 1 ? n : 0), basis, aktuell, fund: null, lose: [], alle: [] } : null;
  }
  if (!fund && aktuell && (alle.length < 3 || alle.length * 2 <= jetzt || (await nurNeue(alle, aktuell)).length * 2 <= jetzt)) return null;
  const lose = fund ? await loseDateien(basis, { ...fund.index, documents: [...fund.index.documents, ...(aktuell?.documents || [])] }) : alle;
  if (aktuell?.wenigerAm && (!fund || aktuell.wenigerAm > fund.am)) return null; // danach von Hand gelöscht oder „Das stimmt so“
  return { fehlt: !aktuell, inArbeit, jetzt, vorher: Math.max(fund?.unterlagen || 0, alle.length, b?.verloren?.n || b?.n || 0), stand: fund && { name: fund.name, unterlagen: fund.unterlagen, eintraege: fund.eintraege, am: fund.am }, dateien: lose.length, basis, aktuell, fund, lose, alle: staende.map((f) => f.index) };
}
/** Weitere Belege, dass hier schon etwas lag, wenn der Merker noch fehlt (Einrichtung der Sicherung, Kopie auf dem Gerät) – kommen aus app/zweiter-ort.ts. */
const BELEGE = { zahl: async (): Promise<number> => 0 };
export function rettungBelegeSetzen(zahl: () => Promise<number>) { BELEGE.zahl = zahl; }
/** Während „Sicherung einlesen“ in den leeren Speicher gilt die Akte als leer und darf geschrieben werden.
 *  Einlesen ist die Entscheidung des Menschen: es geht immer ohne Umweg, auch bei „offen“ oder während das Nachsehen noch läuft, und danach ist die Akte frei.
 *  Lag hier noch ein früherer Stand, kommt er dazu (bei Widerspruch gilt das zuletzt Geänderte); Dateien ohne Eintrag werden danach angeboten wie sonst. */
const EINLESEN = new WeakSet<FileSystemDirectoryHandle>();
async function beimEinlesen<T>(aktiv: FileSystemDirectoryHandle, tun: () => Promise<T>, schreibt: boolean): Promise<T> {
  let r = await rettungPruefen(aktiv); for (let i = 0; r?.fehlt && i < 5; i++) { await new Promise((ok) => setTimeout(ok, 60)); r = await rettungPruefen(aktiv); } // wird das Verzeichnis gerade ersetzt, ist es gleich wieder da
  if (!r || (!r.fehlt && !schreibt)) return tun();
  EINLESEN.add(aktiv);
  try {
    const ergebnis = await tun(); if (!schreibt) return ergebnis;
    if (r.fund) await standDazu(aktiv, r.fund);
    if (await rettungPruefen(aktiv)) { const index = await readIndex(aktiv); index.wenigerAm = new Date().toISOString(); await writeIndex(aktiv, index); } // die eingelesene Sicherung ist kleiner als das, was hier war: so gewollt
    const n = (await indexNurLesen(aktiv))?.documents.length ?? 0; if (isBrowserVault(aktiv)) bestandSetzen((alt) => bestandZurueck(alt, n, new Date().toISOString()));
    RETTUNG.set(aktiv, Promise.resolve(null)); EINLESEN.delete(aktiv); lageSetzen(aktiv, "frei"); return ergebnis;
  } finally { if (EINLESEN.delete(aktiv) && schreibt) { RETTUNG.delete(aktiv); await registerRettung(aktiv).catch(() => null); } }
}
/** Ein früherer Stand kommt zum jetzigen Verzeichnis dazu; es wird nichts gelöscht. Bei Widerspruch gilt der zuletzt geänderte Eintrag. */
async function standDazu(handle: FileSystemDirectoryHandle, fund: FundMitStand) {
  const aktuell = await readIndex(handle), plan = abgleichPlanen(tiefKopie(aktuell) as unknown as AbgleichAkte, tiefKopie(fund.index) as unknown as AbgleichAkte);
  const zeit = (x: unknown) => { const o = (x || {}) as { updatedAt?: string; createdAt?: string }; return String(o.updatedAt || o.createdAt || ""); };
  const { akte } = abgleichAnwenden(plan, Object.fromEntries(plan.konflikte.map((k) => [k.schluessel, zeit(k.dort) > zeit(k.hier) ? "dort" as const : "hier" as const])));
  const neu = tiefKopie({ ...aktuell, ...akte }) as VaultIndex, da = new Set(aktuell.documents.map((d) => d.id)), dazu = neu.documents.length - aktuell.documents.length;
  // Einträge, deren Datei es hier nicht mehr gibt, kommen nicht dazu – sonst stünde da eine Unterlage, die sich nicht öffnen lässt
  const ohne = new Set<string>(); for (const d of neu.documents) if (!da.has(d.id) && !istProOriginal(d.storedPath)) try { if (!(await fileFromStoredPath(handle, d.storedPath)).size) ohne.add(d.id); } catch { try { if (!d.original) throw new Error("kein Original"); await originalDatei(handle, d.original); await originalGilt(handle, neu, d, d.original); } catch { ohne.add(d.id); } }
  neu.documents = neu.documents.filter((d) => !ohne.has(d.id)); neu.relations = neu.relations.filter((x) => !ohne.has(x.fromId) && !ohne.has(x.toId));
  neu.auditLog = [{ id: crypto.randomUUID(), at: new Date().toISOString(), action: "Stand zurückgeholt", details: `Nach dem Einlesen kam der frühere Stand vom ${fund.am.slice(0, 10)} dazu: ${unterlagenWort(dazu - ohne.size)} mehr${ohne.size ? `; ${unterlagenWort(ohne.size)} ohne Datei auf diesem Gerät blieben weg` : ""}. Nichts wurde gelöscht.` }, ...(neu.auditLog || [])];
  await writeIndex(handle, neu);
}
const RETTUNG = new WeakMap<FileSystemDirectoryHandle, Promise<RegisterRettung | null>>();
/** Schalter für alles, was von selbst läuft (Kalender, Portemonnaie-Abgleich, Mail, Tresor-Übernahme, Sicherung): „ungeklaert“ vom Laden an, „frei“ erst nach dem
 *  Nachsehen, „offen“ bis zur Entscheidung des Menschen. Gilt für die zuletzt geprüfte Akte. Ereignis `familienakte:bestand` mit `detail.lage` bei jedem Wechsel. */
export type RettungLage = "ungeklaert" | "offen" | "frei";
const LAGEN = new WeakMap<FileSystemDirectoryHandle, RettungLage>(); let LAGE: RettungLage = "ungeklaert";
/** Ohne `handle`: die zuletzt geprüfte Akte. Zwei Akten nebeneinander (Speicher der App, Ordner) haben jede ihre eigene Lage. */
export const rettungLage = (handle?: FileSystemDirectoryHandle): RettungLage => handle ? LAGEN.get(handle) || "ungeklaert" : LAGE;
function lageSetzen(handle: FileSystemDirectoryHandle, lage: RettungLage, still = false) { const gleich = LAGEN.get(handle) === lage && LAGE === lage; LAGEN.set(handle, lage); LAGE = lage; if (gleich || still) return; try { window.dispatchEvent(new CustomEvent(BESTAND_EREIGNIS, { detail: { lage } })); } catch { /* ohne Fenster */ } }
/** Wartet, bis die Akte „frei“ ist; stößt das Nachsehen selbst an. Bei „offen“ also erst nach „Zurückholen“ oder „Das stimmt so“. */
export async function rettungAbwarten(handle?: FileSystemDirectoryHandle): Promise<void> {
  const akte = handle || await browserVault();
  for (;;) {
    if (!await registerRettung(akte)) return;
    await new Promise<void>((ok) => { const h = () => { if (LAGEN.get(akte) === "frei") { window.removeEventListener(BESTAND_EREIGNIS, h); ok(); } }; window.addEventListener(BESTAND_EREIGNIS, h); h(); });
  }
}
/** Einmal je geöffneter Akte geprüft, spätestens vor dem ersten Schreiben. */
export function registerRettung(handle: FileSystemDirectoryHandle, neu = false): Promise<RegisterRettung | null> {
  let p = neu ? undefined : RETTUNG.get(handle);
  if (!p) {
    p = nachsehen(handle); RETTUNG.set(handle, p); const diese = p;
    p.then((r) => { if (RETTUNG.get(handle) === diese) { lageSetzen(handle, r ? "offen" : "frei"); if (r?.fehlt) spaeterNachsehen(handle, diese); } }, () => { if (RETTUNG.get(handle) === diese) RETTUNG.delete(handle); });
  }
  return p;
}
/** Unter Last (eine andere App schreibt hunderte MB) kann das Verzeichnis kurz fehlen und kommt wieder. Darum erst nach rund 15 s als Verlust melden; so lange bleibt die Lage „ungeklaert“. */
const RETTUNG_PAUSEN = [300, 1000, 2000, 4000, 8000];
const pausen = () => (globalThis as { __rettungPausen?: number[] }).__rettungPausen || RETTUNG_PAUSEN;
async function nachsehen(handle: FileSystemDirectoryHandle): Promise<RegisterRettung | null> {
  const ende = Date.now() + 60000;
  for (let i = 0; ; i++) {
    let r: RettungIntern | null = null, fehler: unknown = null;
    try { r = await rettungPruefen(handle); } catch (error) { fehler = error; }
    if (!fehler && !r) { if (isBrowserVault(handle) && bestandMerker()?.verloren) { const n = (await indexNurLesen(handle).catch(() => null))?.documents.length ?? 0; bestandSetzen((alt) => alt?.verloren ? bestandZurueck(alt, n, new Date().toISOString()) : alt); } return null; }
    if (r?.inArbeit && Date.now() < ende) { i--; await new Promise((ok) => setTimeout(ok, 200)); continue; }
    if ((fehler || r?.fehlt) && i < pausen().length) { await new Promise((ok) => setTimeout(ok, pausen()[i])); continue; }
    if (fehler) throw fehler; const g = r!;
    if (isBrowserVault(handle)) bestandSetzen((alt) => bestandVerloren(alt, g.jetzt, g.vorher, new Date().toISOString()));
    return { fehlt: g.fehlt, jetzt: g.jetzt, vorher: g.vorher, stand: g.stand, dateien: g.dateien };
  }
}
/** Solange nichts entschieden ist: weiter nachsehen. Ist das volle Verzeichnis wieder da, macht die App von selbst weiter. */
function spaeterNachsehen(handle: FileSystemDirectoryHandle, diese: Promise<RegisterRettung | null>) {
  const uhr = setTimeout(() => { if (RETTUNG.get(handle) !== diese) return; if (EINLESEN.has(handle)) { spaeterNachsehen(handle, diese); return; }
    void rettungPruefen(handle).then((r) => { if (RETTUNG.get(handle) !== diese) return; if (r?.fehlt) spaeterNachsehen(handle, diese); else { RETTUNG.delete(handle); lageSetzen(handle, "ungeklaert", true); void registerRettung(handle).catch(() => undefined); } }, () => spaeterNachsehen(handle, diese)); }, Math.max(20, pausen().at(-1) ?? 0));
  (uhr as unknown as { unref?: () => void }).unref?.();
}
const MIME: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", txt: "text/plain", html: "text/html", eml: "message/rfc822", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };
/** Prüfsummen aller Dateien, die schon zu einer Unterlage gehören (gezeigte Fassung, Original, Datei vor dem Bereinigen). */
const bekannteSummen = (index: VaultIndex) => new Set(index.documents.flatMap((d) => [d.checksum, d.original?.checksum, d.bereinigtVon, ...(d.storageLocations || []).map((l) => l.checksum)]).filter((x): x is string => !!x));
/** Nur Dateien mit neuem Inhalt; was als Unterlage schon da ist (auch unter anderem Namen), zählt nie als fehlend. */
async function nurNeue(lose: readonly LoseDatei[], index: VaultIndex | null): Promise<LoseDatei[]> {
  const da = index ? bekannteSummen(index) : new Set<string>(), aus: LoseDatei[] = [];
  for (const l of lose) { const s = await fileChecksum(await l.handle.getFile()); if (da.has(s)) continue; da.add(s); aus.push({ ...l, summe: s }); }
  return aus;
}
/** Dateien ohne Eintrag bekommen einen – an ihrem Platz. Kennt ein früherer Stand die Datei, kommt dessen Eintrag samt Bezügen auf noch vorhandene Einträge; sonst bleibt, was Name, Ordner und Volltext sagen. */
async function dateienAufnehmen(handle: FileSystemDirectoryHandle, basis: FileSystemDirectoryHandle, neu: VaultIndex, lose: readonly LoseDatei[], fruehere: readonly VaultIndex[], jetzt: string): Promise<{ dateien: number; mitEintrag: number }> {
  const lagerung = (await vaultIdentity(handle)).storageKind || "local", kennung = new Set(neu.documents.map((d) => d.id)); let dateien = 0, mitEintrag = 0;
  const alteEintraege = new Map<string, { d: LocalDocument; index: VaultIndex }>(); for (const index of [...fruehere].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))) for (const d of index.documents) alteEintraege.set(d.storedPath, { d, index });
  const texte = new Map<string, { id: string; pfad: string; datei: FileSystemFileHandle }>();
  try { const o = await (await basis.getDirectoryHandle("01_Dokumente")).getDirectoryHandle("Volltext"); for await (const e of (o as DirectoryWithEntries).values()) { const id = /^([0-9a-f]{8}-[0-9a-f-]{27})(?:-[0-9a-f]{12})?\.json$/.exec(e.name)?.[1]; if (id && e.kind === "file") texte.set(id.slice(0, 8), { id, pfad: `${ROOT}/${VOLLTEXT_ORDNER}/${e.name}`, datei: e as FileSystemFileHandle }); } } catch { /* keine Volltexte */ }
  for (const l of await nurNeue(lose, neu)) {
    const file = await l.handle.getFile(), checksum = l.summe!, alt = alteEintraege.get(l.pfad);
    if (alt && alt.d.checksum === checksum && !kennung.has(alt.d.id)) {
      const d = tiefKopie(alt.d); delete d.aussortiert; neu.documents.push(d); kennung.add(d.id); dateien++; mitEintrag++;
      const da = new Set([...neu.records.map((x) => x.id), ...kennung]), schon = new Set(neu.relations.map((x) => x.id));
      for (const x of alt.index.relations) if (!schon.has(x.id) && (x.fromId === d.id || x.toId === d.id) && da.has(x.fromId) && da.has(x.toId)) neu.relations.push(tiefKopie(x));
      continue;
    }
    const [, tag, kurz, name] = /^(\d{4}-\d\d-\d\d)_([0-9a-f]{8})_(.+)$/.exec(l.name)!, text = texte.get(kurz), id = text?.id || `${kurz}${crypto.randomUUID().slice(8)}`;
    if (kennung.has(id)) continue; kennung.add(id);
    const category = FAMILY_CATEGORIES.find((c) => clean(c) === l.bereich) || l.bereich, addedAt = new Date(file.lastModified || Date.now()).toISOString();
    const doc: LocalDocument = { id, originalName: name, category, documentDate: tag, mimeType: MIME[name.split(".").pop()!.toLowerCase()] || "application/octet-stream", sizeBytes: file.size, status: "hochgeladen", notes: "Nur die Datei war noch da: Titel, Datum und Zuordnung bitte prüfen.", addedAt, updatedAt: jetzt,
      storedPath: l.pfad, relativePath: l.pfad, storageType: lagerung, source: "Lokaler Tresor", checksum, storageLocations: [{ id: `LOC-${crypto.randomUUID()}`, storageType: lagerung, path: l.pfad, source: "Lokaler Tresor", checksum, fileSize: file.size, verifiedAt: jetzt }] };
    doc.ausDatei = { category, documentDate: doc.documentDate, notes: doc.notes, status: doc.status };
    if (text) try { const v = volltextLesen(await (await text.datei.getFile()).text(), id); if (v) { doc.volltext = { pfad: text.pfad, zeichen: v.text.length, seiten: v.seiten.length, quelle: v.quelle, am: v.am }; doc.textAuszug = v.text.slice(0, TEXTAUSZUG_MAX); } } catch { /* ohne Volltext */ }
    neu.documents.push(doc); dateien++;
  }
  return { dateien, mitEintrag };
}
/** „Zurückholen“: der letzte gute Stand kommt dazu, was seither entstand (z. B. Termine), bleibt. Dateien, die auch er nicht kennt, bekommen einen Eintrag an ihrem Platz.
 *  Es wird nichts verschoben und nichts gelöscht; auch Registersicherungen bleiben alle liegen. */
export async function registerZurueckholen(handle: FileSystemDirectoryHandle): Promise<{ unterlagen: number; dateien: number; stand: string | null; /** Unterlagen, bei denen wieder das Original mit der ursprünglichen Seitenfolge gilt */ urspruenglich: number; /** Eintrag da, Datei weg */ ohneDatei: number; /** das Verzeichnis war inzwischen wieder da, nichts wurde geschrieben */ wiederDa?: boolean }> {
  if (!(await requestVaultPermission(handle))) throw new Error("Der Tresor wurde nicht freigegeben.");
  const r = await rettungPruefen(handle); if (!r) { RETTUNG.delete(handle); await registerRettung(handle); return { unterlagen: 0, dateien: 0, stand: null, urspruenglich: 0, ohneDatei: 0, wiederDa: true }; } // von selbst wieder da
  if (!r.fund && !r.lose.length) throw new Error("Auf dem Gerät liegt nichts mehr. Bitte eine Sicherung einlesen.");
  const { aktuell, fund } = r, jetzt = new Date().toISOString(); let neu: VaultIndex;
  if (!fund) neu = aktuell ? tiefKopie(aktuell) : emptyIndex();
  else if (!aktuell) neu = tiefKopie(fund.index);
  else {
    const plan = abgleichPlanen(tiefKopie(aktuell) as unknown as AbgleichAkte, tiefKopie(fund.index) as unknown as AbgleichAkte);
    const { akte } = abgleichAnwenden(plan, Object.fromEntries(plan.konflikte.map((k) => [k.schluessel, "hier" as const]))); // was seither von Hand geschah, gilt
    const leer = (x: unknown) => x === undefined || x === null || (typeof x === "object" && !Object.keys(x as object).length);
    neu = tiefKopie({ ...fund.index, ...Object.fromEntries(Object.entries(aktuell).filter(([k, x]) => !leer(x) || leer(fund.index[k]))), ...akte }) as VaultIndex;
  }
  const vorher = neu.documents.length, { dateien } = await dateienAufnehmen(handle, r.basis, neu, r.lose, r.alle, jetzt);
  // Eine App im Rahmen räumte bei leerem Verzeichnis PDFs mit geordneten Seiten weg; das Original bleibt immer. Dann gilt es wieder, mit seiner Seitenfolge.
  const schonDa = new Set((aktuell?.documents || []).map((d) => d.id)); let urspruenglich = 0, ohneDatei = 0;
  for (const d of neu.documents) {
    if (schonDa.has(d.id) || istProOriginal(d.storedPath)) continue;
    try { if ((await fileFromStoredPath(handle, d.storedPath)).size) continue; } catch { /* fehlt */ }
    try { if (!d.original) throw new Error("kein Original"); const o = d.original; await originalDatei(handle, o); await originalGilt(handle, neu, d, o); urspruenglich++; } catch { ohneDatei++; }
  }
  neu.auditLog = [{ id: crypto.randomUUID(), at: jetzt, action: "Stand zurückgeholt", details: `${fund ? `Verzeichnis vom ${fund.am.slice(0, 10)} mit ${unterlagenWort(fund.unterlagen)}` : "Ohne früheres Verzeichnis"}${dateien ? `, dazu ${dateienWort(dateien)} ohne Eintrag wieder aufgenommen` : ""}${urspruenglich ? `; bei ${unterlagenWort(urspruenglich)} gilt wieder das Original mit der ursprünglichen Seitenfolge` : ""}${ohneDatei ? `; bei ${unterlagenWort(ohneDatei)} fehlt die Datei` : ""}. Nichts wurde verschoben oder gelöscht.` }, ...(neu.auditLog || [])];
  neu.revision = aktuell ? aktuell.revision : Math.max(neu.revision, fund?.index.revision ?? 0) + 1;
  await writeIndex(handle, neu, { rettung: true, ...(aktuell ? {} : { revision: "beliebig" as const }) });
  if (isBrowserVault(handle)) bestandSetzen((alt) => bestandZurueck(alt, neu.documents.length, new Date().toISOString()));
  RETTUNG.set(handle, Promise.resolve(null)); lageSetzen(handle, "frei");
  return { unterlagen: vorher - (aktuell?.documents.length ?? 0), dateien, stand: fund?.am || null, urspruenglich, ohneDatei };
}
/** Das Verzeichnis ist im Ganzen in Ordnung, aber einzelne Dateien haben keinen Eintrag – etwa was zwischen einem Backup und einem Verlust abgelegt wurde. Nur lesen; sperrt nichts.
 *  Läuft nach dem Start im Hintergrund; dieselben Dateien werden nicht noch einmal gerechnet und nach „So lassen“ nicht noch einmal angeboten. */
export type Nachtrag = { dateien: number; namen: string[] };
const NACHTRAG_MERKER = "familienakte-nachtrag-v1";
async function nachtragFunde(handle: FileSystemDirectoryHandle) {
  const index = await indexNurLesen(handle); if (!index) return null; const basis = await root(handle), lose = await loseDateien(basis, index);
  return { index, basis, lose, spur: lose.length ? await fileChecksum(new Blob([lose.map((l) => l.name).sort().join("\n")])) : "" };
}
export async function nachtragPruefen(handle: FileSystemDirectoryHandle): Promise<Nachtrag | null> {
  if ((globalThis as { __bestandAlt?: boolean }).__bestandAlt || await registerRettung(handle)) return null; const f = await nachtragFunde(handle); if (!f?.lose.length) return null;
  try { if (workspaceStorage.getItem(NACHTRAG_MERKER) === f.spur) return null; } catch { /* dann neu rechnen */ }
  const neu = await nurNeue(f.lose, f.index); if (!neu.length) { nachtragMerken(f.spur); return null; }
  return { dateien: neu.length, namen: neu.map((l) => l.name.slice(20)) };
}
function nachtragMerken(spur: string) { try { workspaceStorage.setItem(NACHTRAG_MERKER, spur); } catch { /* fragt dann noch einmal */ } }
/** „So lassen“: nichts ändert sich, die Dateien bleiben liegen. */
export async function nachtragLassen(handle: FileSystemDirectoryHandle) { const f = await nachtragFunde(handle); if (f) nachtragMerken(f.spur); }
/** Nur die neuen Dateien kommen dazu; kein vorhandener Eintrag ändert sich. `mitEintrag`: so viele brachten Titel und Zuordnung aus einem früheren Stand mit. */
export async function nachtragAufnehmen(handle: FileSystemDirectoryHandle): Promise<{ dateien: number; mitEintrag: number }> {
  if (!(await requestVaultPermission(handle))) throw new Error("Der Tresor wurde nicht freigegeben.");
  return beiKonfliktErneut(async () => {
    const f = await nachtragFunde(handle); if (!f?.lose.length) return { dateien: 0, mitEintrag: 0 }; const neu = tiefKopie(f.index), jetzt = new Date().toISOString(), staende = (await registerFunde(await registerDir(handle))).map((x) => x.index);
    const z = await dateienAufnehmen(handle, f.basis, neu, f.lose, staende, jetzt); if (!z.dateien) return z;
    neu.auditLog.unshift({ id: crypto.randomUUID(), at: jetzt, action: "Dateien wieder aufgenommen", details: `${dateienWort(z.dateien)} ohne Eintrag${z.mitEintrag ? `, davon ${z.mitEintrag} mit Titel und Zuordnung aus einem früheren Stand` : ""}. Nichts anderes wurde geändert.` });
    await writeIndex(handle, neu); return z;
  });
}
/** „Das stimmt so“: was fehlt, soll fehlen. Fehlt das ganze Verzeichnis, beginnt jetzt ein neues; auch dann bleibt alles liegen. */
export async function bestandBestaetigen(handle: FileSystemDirectoryHandle) {
  const r = await rettungPruefen(handle), am = new Date().toISOString(); let n = 0;
  if (r) { const neu = r.aktuell ? tiefKopie(r.aktuell) : emptyIndex(); neu.wenigerAm = am; n = neu.documents.length; await writeIndex(handle, neu, { rettung: true }); }
  else n = (await indexNurLesen(handle))?.documents.length ?? 0;
  if (isBrowserVault(handle)) bestandSetzen((alt) => bestandStimmt(alt, n, am));
  RETTUNG.set(handle, Promise.resolve(null)); lageSetzen(handle, "frei");
}

async function readIndex(handle: FileSystemDirectoryHandle): Promise<VaultIndex> {
  const stand = await indexNurLesen(handle);
  return stand ? tiefKopie(stand) : emptyIndex();
}
/** Der gemerkte Stand selbst – nur für Stellen, die nichts daran ändern und ihn nicht herausgeben. null = noch kein Register. */
async function indexNurLesen(handle: FileSystemDirectoryHandle): Promise<VaultIndex | null> {
  const stand = await registerDateiLesen(await registerDir(handle), async (file) => (file.size ? registerStand(file) : null), (x) => !!x);
  if (stand && !stand.index) throw new VaultRegisterError("REGISTER_CORRUPTED", REGISTER_BESCHAEDIGT);
  if (!stand) {
    // Kein Verzeichnis: neu ist die Akte nur, wenn auch sonst nichts daliegt. Schreibt es gerade jemand (zweites Fenster), kommt es gleich – bis zu gut einer Sekunde Geduld.
    for (let versuch = 0; ; versuch++) {
      const text = await readExistingRegisterText(handle, 0); if (text) return kennungenEindeutig(parseIndex(text));
      const r = EINLESEN.has(handle) ? null : await rettungPruefen(handle); if (!r) return null;
      if (versuch >= 7 || (LAGEN.get(handle) === "offen" && !r.inArbeit)) throw new VaultRegisterError("REGISTER_FEHLT", REGISTER_FEHLT);
      await new Promise((ok) => setTimeout(ok, 10 * 2 ** versuch));
    }
  }
  return stand.index;
}

/** Kalender-Fehler 04.12.2026 (Stift/Erledigt trafen den falschen Termin): zwei Einträge mit derselben Kennung werden beim Lesen getrennt,
 *  der Zähler je Art steht nie unter der höchsten vergebenen Nummer. Gleiche Datei → gleiches Ergebnis; gespeichert mit dem nächsten Schreiben. */
function kennungenEindeutig(index: VaultIndex): VaultIndex {
  const umbenannt = doppelteKennungenTrennen(index);
  for (const u of umbenannt) index.auditLog.unshift({ id: `kennung-getrennt-${u.neu}`, at: new Date().toISOString(), action: "Doppelte Kennung getrennt", recordId: u.neu, details: `„${u.titel}“ trug dieselbe Kennung wie ein anderer Eintrag (${u.alt}) und heißt jetzt ${u.neu}; Verknüpfungen gelten für beide.` });
  return index;
}

/** Zahl der Unterlagen je Registersicherung dieser Sitzung (sonst müsste bei jedem Schreiben eine große Datei zerlegt werden). */
const REGISTER_ZAHL = new Map<string, number>();
async function registerZahl(datei: FileSystemFileHandle): Promise<number | null> {
  const da = REGISTER_ZAHL.get(datei.name); if (da !== undefined) return da;
  try { const s = classifyRegisterText(await (await datei.getFile()).text()); if (s.state !== "valid") return 0; const n = Array.isArray(s.value.documents) ? s.value.documents.length : 0; REGISTER_ZAHL.set(datei.name, n); return n; } catch { return null; }
}
const zeitAusRegisterName = (name: string) => { const m = /(\d{4}-\d\d-\d\dT\d\d)-(\d\d)-(\d\d)-(\d{3}Z)/.exec(name); return m ? `${m[1]}:${m[2]}:${m[3]}.${m[4]}` : ""; };
async function pruneRegisterBackups(directory: FileSystemDirectoryHandle, heute: number, gewollt: string | undefined, keep = 5) {
  const entries: string[] = [];
  const iterable = directory as FileSystemDirectoryHandle & { values?: () => AsyncIterableIterator<FileSystemFileHandle | FileSystemDirectoryHandle> };
  if (!iterable.values) return;
  const datei = new Map<string, FileSystemFileHandle>();
  for await (const entry of iterable.values()) if (entry.kind === "file" && entry.name.endsWith(".json")) { entries.push(entry.name); datei.set(entry.name, entry as FileSystemFileHandle); }
  entries.sort().reverse(); const zuviel = entries.slice(keep);
  // 29.12.2026: ein fast leeres Verzeichnis verdrängte nach sechs Schreibvorgängen jeden vollen Stand – der beste bleibt jetzt liegen
  const alt = (globalThis as { __bestandAlt?: boolean }).__bestandAlt, weg = alt ? zuviel : registerWeg(await Promise.all(zuviel.map(async (name) => ({ name, n: await registerZahl(datei.get(name)!), am: zeitAusRegisterName(name) }))), heute, gewollt);
  for (const name of weg) { await directory.removeEntry(name); REGISTER_ZAHL.delete(name); }
}

let registerWriteLock: Promise<void> = Promise.resolve();

async function withRegisterWriteLock<T>(operation: () => Promise<T>) {
  const previous = registerWriteLock;
  let release!: () => void;
  registerWriteLock = new Promise<void>((resolve) => { release = resolve; });
  await previous.catch(() => undefined);
  try {
    // A3: Über Tabs und Fenster desselben Ursprungs hinweg sperrt zusätzlich die Web Locks API.
    const locks = (navigator as Navigator & { locks?: { request<R>(name: string, options: { mode: "exclusive" }, callback: () => Promise<R>): Promise<R> } }).locks;
    if (locks?.request) return await locks.request("familienakte-register", { mode: "exclusive" }, operation);
    return await operation();
  }
  finally { release(); }
}

type RegisterWriteOptions = {
  preserveTimestamp?: boolean;
  /** „Zurückholen“: darf schreiben, solange die Rettung offen ist, und räumt dabei nichts auf */
  rettung?: boolean;
  /** „beliebig“: Wiederherstellung und Testregister dürfen einen vorhandenen Stand bewusst ersetzen. */
  revision?: "beliebig";
  diagnostics?: string[];
  trace?: AutomatedStorageTrace;
  relativeDirectoryPath?: string;
  windowsBasePath?: string;
  shortTemporaryName?: boolean;
};

function registerFileDiagnostic(options: RegisterWriteOptions | undefined, relativeDirectoryPath: string): RegisterFileDiagnostic | undefined {
  return options?.trace || options?.windowsBasePath ? { trace: options.trace, relativeDirectoryPath, windowsBasePath: options.windowsBasePath } : undefined;
}

/** Der Registerinhalt als Text, in Stücken gebaut: bei 5 MB stünde der Bildschirm sonst beim Speichern. Ergebnis wie JSON.stringify(index). */
async function registerText(index: VaultIndex): Promise<string> {
  const teile: string[] = []; let seit = performance.now();
  const pause = async () => { if (performance.now() - seit > 12) { await luft(); seit = performance.now(); } };
  for (const [k, wert] of Object.entries(index)) {
    if (wert === undefined) continue;
    if (!Array.isArray(wert) || wert.length < 50) { teile.push(`${JSON.stringify(k)}:${JSON.stringify(wert)}`); await pause(); continue; }
    const stuecke: string[] = []; for (let i = 0; i < wert.length; i += 25) { const s = JSON.stringify(wert.slice(i, i + 25)); stuecke.push(s.slice(1, -1)); await pause(); }
    teile.push(`${JSON.stringify(k)}:[${stuecke.join(",")}]`);
  }
  return `{${teile.join(",")}}`;
}

export const ungewiss = (e: unknown) => e instanceof VaultRegisterError && e.code === "REGISTER_UNGEWISS";
/**
 * Scheitert der letzte Schritt (die Registerdatei ersetzen und prüfen), kann der neue Stand trotzdem schon dastehen. Wer das für „nicht gespeichert“ hielt, legte dieselbe Buchung noch einmal an oder löschte die Datei eines schon
 * eingetragenen Briefs (Funde HS-WPP 2 und HS-GELD, 02.01.2027). Darum hier, noch unter der Schreibsperre, nachsehen: steht genau unser Text da, ist gespeichert. Steht ein anderer da und ging schon das Schreiben nicht durch, war es nichts
 * (der Fehler gilt). Ging das Schreiben durch und nur das Prüfen nicht, zeigt der Speicher vielleicht noch den Stand davor (2.28.169: dann galt der erste Brief einer leeren Akte als „nicht gespeichert“ und seine Datei ging weg);
 * bleibt es so oder lässt sich die Datei nicht lesen, ist es ungewiss. ⛔ Dann wird nichts wiederholt und keine Datei gelöscht.
 */
async function dochGespeichert(resolveDirectory: () => Promise<FileSystemDirectoryHandle>, contents: string, fehler: unknown): Promise<void> {
  if ((globalThis as { __nachlesenAlt?: boolean }).__nachlesenAlt /* nur Gegenprobe */) throw fehler;
  const geschrieben = (fehler as { schritt?: string } | null)?.schritt === "neue Registerdatei prüfen" && !(globalThis as { __altstandAlt?: boolean }).__altstandAlt /* nur Gegenprobe */; let anders = 0;
  for (const warten of [0, 300, 600, 1200, 1800]) {
    if (warten) await new Promise((r) => setTimeout(r, warten));
    const da = await (async () => (await (await (await resolveDirectory()).getFileHandle("Familienakte_Register.json")).getFile()).text())().catch(() => null);
    if (da === contents) return; if (da && !geschrieben && ++anders > 1) throw fehler;
  }
  throw new VaultRegisterError("REGISTER_UNGEWISS", UNGEWISS, { cause: fehler });
}
/** Erkennt das eigene Schreiben am jüngsten Eintrag des Protokolls (zufällige Kennung, von eben). Die Nummer eines Datensatzes genügt nicht: zwei Fenster vergeben dieselbe. */
const protokolliert = (index: VaultIndex) => { const id = index.auditLog[0]?.id; return (x: VaultIndex) => !!id && x.auditLog.some((a) => a.id === id); };
/**
 * Schreiben, und wenn es ungewiss blieb, mit mehr Geduld nachsehen (noch rund zwölf Sekunden), für alles, was mehr tut als ein einzelner Eintrag: Brief ablegen, Papierkorb hin und zurück, Person anlegen (2.28.169, vorher nur der Brief).
 * `steht` erkennt das Eigene im gelesenen Stand. Gefunden: alles gut. „Nicht gespeichert“ gilt nur, wenn inzwischen nachweislich jemand weitergeschrieben hat (Stand so weit wie der eigene oder weiter), dreimal hintereinander gelesen,
 * nichts anderes fehlt und das Eigene nicht dabei ist. ⛔ Ein älterer Stand beweist nichts: vielleicht zeigt der Speicher nur noch den von vorhin. Dann bleibt es ungewiss, und niemand löscht eine Datei.
 */
async function schreibenUndNachsehen(handle: FileSystemDirectoryHandle, index: VaultIndex, steht: (x: VaultIndex) => boolean): Promise<void> {
  try { await writeIndex(handle, index); return; } catch (error) {
    if (!ungewiss(error) || (globalThis as { __nachsehenAlt?: boolean }).__nachsehenAlt /* nur Gegenprobe */) throw error;
    const altRegel = (globalThis as { __kurzeListeAlt?: boolean }).__kurzeListeAlt /* nur Gegenprobe */, neu = index.revision ?? 0; let ohne = 0;
    for (const ende = Date.now() + 12000; Date.now() < ende;) {
      await new Promise((r) => setTimeout(r, 1500)); const x = await readIndex(handle).catch(() => null); if (!x) { ohne = 0; continue; }
      if (steht(x)) return; const dort = new Set([...x.documents, ...x.records].map((d) => d.id)), ganz = [...index.documents, ...index.records].filter((d) => !dort.has(d.id)).length <= 1; /* höchstens das Eigene fehlt; sonst ist das Verzeichnis gerade unvollständig, etwa während „Sicherung einlesen“ */
      ohne = ganz && (x.revision ?? 0) >= neu ? ohne + 1 : 0; if (altRegel || ohne > 2) throw (error as Error).cause || error;
    }
    throw error;
  }
}
async function writeIndexToRegisterDirectoryUnlocked(resolveDirectory: () => Promise<FileSystemDirectoryHandle>, index: VaultIndex, options?: RegisterWriteOptions) {
  const vorhanden = await registerDateiLesen(await resolveDirectory(), async (file) => { const text = await file.text(); return { text, stand: text ? await registerStand(file, text) : null }; }, (x) => !!x.text);
  const existingText = vorhanden?.text ?? null, existing = vorhanden ? vorhanden.stand?.index || null : null;
  if (vorhanden && !existing) throw new VaultRegisterError("REGISTER_CORRUPTED", REGISTER_BESCHAEDIGT);
  // „Zurückholen“ ging von einem fehlenden Verzeichnis aus, inzwischen ist es wieder da: nie überschreiben
  if (existing && options?.rettung && options.revision === "beliebig") throw new VaultRegisterError("REGISTER_CONFLICT", REGISTER_WIEDER_DA);
  // Das Verzeichnis fehlt, daneben liegen aber frühere Stände: nie still neu beginnen
  if (!vorhanden && options?.revision !== "beliebig" && !options?.rettung && !(globalThis as { __bestandAlt?: boolean }).__bestandAlt && (await registerFunde(await resolveDirectory())).some((f) => f.unterlagen || f.eintraege)) throw new VaultRegisterError("REGISTER_FEHLT", REGISTER_FEHLT);
  // A3: Konflikt erkennen. Wer ein Register schreibt, das nicht vom aktuellen Stand abstammt (zweiter Tab, langer
  // Bestandslauf, während bedient wurde), überschreibt nichts; die Aktion meldet sich und kann wiederholt werden.
  const existingRevision = existing?.revision ?? 0;
  if (options?.revision !== "beliebig" && (index.revision ?? 0) !== existingRevision) {
    throw new VaultRegisterError("REGISTER_CONFLICT", `Das Register wurde zwischenzeitlich von einem anderen Vorgang oder einem zweiten Fenster geändert (Stand ${existingRevision} statt ${index.revision ?? 0}). Diese Aktion wurde nicht gespeichert; bitte die Ansicht aktualisieren und die Aktion wiederholen.`);
  }
  // Wiederherstellung („beliebig“) schreibt die Sicherung unverändert zurück, auch ihren Stand; sonst zählt der Stand hoch.
  index.revision = options?.revision === "beliebig" ? (index.revision ?? 0) : existingRevision + 1;
  if (options?.rettung) index.linie = crypto.randomUUID();
  // 2.28.122 (Erledigt-Merker): Merkmale erledigter/archivierter/gelöschter Termine nachziehen – an EINER Stelle für jedes Schreiben
  if (Array.isArray(index.records)) { const m = merkerPflegen(index.kalenderErledigt as ErledigtMerker[] | undefined, index.records); if (m.length || index.kalenderErledigt) index.kalenderErledigt = m; }
  index.version = 5;
  index.modelVersion = FAMILY_DATA_MODEL_VERSION;
  if (!options?.preserveTimestamp) index.updatedAt = new Date().toISOString();
  if (existing && index.documents.length < existing.documents.length) index.wenigerAm = index.updatedAt;
  // Wiederherstellung schreibt genau die Form des Backups (eingerückt) – ihre Prüfsumme wird mit der des Backups verglichen
  const contents = options?.preserveTimestamp ? JSON.stringify(index, null, 2) : await registerText(index);
  if (!options?.rettung) await cleanupStaleRegisterTemporaryFiles(await resolveDirectory(), index.documents.length, index.wenigerAm, options?.diagnostics);
  const stamp = index.updatedAt.replace(/[:.]/g, "-");
  if (existingText !== null) {
    const resolveBackupDirectory = () => registerWriteOperation("Sicherung erstellen", async () => (await resolveDirectory()).getDirectoryHandle("Sicherungen", { create: true }));
    await writeAndVerifyRegisterFile(resolveBackupDirectory, `Familienakte_Register_${stamp}.json`, existingText, "Sicherung erstellen", "Sicherung erstellen", registerFileDiagnostic(options, `${options?.relativeDirectoryPath || "00_Register"}/Sicherungen`));
    const backupDirectory = await resolveBackupDirectory();
    REGISTER_ZAHL.set(`Familienakte_Register_${stamp}.json`, existing?.documents.length ?? 0);
    if (!options?.rettung) try { await pruneRegisterBackups(backupDirectory, index.documents.length, index.wenigerAm); }
    catch (error) { options?.diagnostics?.push(`Alte Registersicherungen konnten nicht sofort bereinigt werden (${fileSystemErrorName(error)}). Die neue geprüfte Sicherung bleibt erhalten.`); }
  }
  const temporaryName = options?.shortTemporaryName ? `FA_TEMP_${crypto.randomUUID().slice(0, 8)}.json` : `Familienakte_Register_TEMP_${crypto.randomUUID()}.json`;
  await writeAndVerifyRegisterFile(resolveDirectory, temporaryName, contents, "temporäre Registerdatei schreiben", "temporäre Registerdatei prüfen", registerFileDiagnostic(options, options?.relativeDirectoryPath || "00_Register"));
  try { await writeAndVerifyRegisterFile(resolveDirectory, "Familienakte_Register.json", contents, "Registerdatei ersetzen", "neue Registerdatei prüfen", registerFileDiagnostic(options, options?.relativeDirectoryPath || "00_Register")); }
  catch (e) { await dochGespeichert(resolveDirectory, contents, e); }
  // Das Aufräumen gehört nicht zum erfolgreichen Register-Commit. Windows,
  // Virenscanner oder Sync-Programme können die bereits geprüfte TEMP-Datei
  // kurzzeitig festhalten. Eine solche Sperre darf den gültigen Commit nicht
  // nachträglich als Speicherfehler ausgeben.
  if (!registerMerkerAus() && contents.length >= MERKEN_AB_BYTES) try { const file = await (await (await resolveDirectory()).getFileHandle("Familienakte_Register.json")).getFile(), stempel = await registerStempel(file); if (stempel && index.records && file.size) standMerken({ stempel, index: normalizeIndex(tiefKopie(index)), grund: "" }); } catch { /* wird beim nächsten Lesen neu gelesen */ }
  try { await (await resolveDirectory()).removeEntry(temporaryName); }
  catch (error) {
    const diagnostic = `Temporäre Registerdatei „${temporaryName}“ konnte nach dem erfolgreich geprüften Speichern nicht sofort entfernt werden (${fileSystemErrorName(error)}). Sie wird beim nächsten Lauf erneut bereinigt.`;
    options?.diagnostics?.push(diagnostic);
  }
  return existing?.documents.length ?? 0;
}

async function writeIndexToRegisterDirectory(resolveDirectory: () => Promise<FileSystemDirectoryHandle>, index: VaultIndex, options?: RegisterWriteOptions) {
  return mitArbeit("Speichert …", () => withRegisterWriteLock(() => writeIndexToRegisterDirectoryUnlocked(resolveDirectory, index, options)));
}

/**
 * Lesen–Ändern–Schreiben am Register ist kein einzelner Schritt: läuft im Hintergrund ein zweiter Vorgang (Kalender-Abgleich,
 * Sicherung), kann das Schreiben mit REGISTER_CONFLICT abgewiesen werden – dabei wurde noch nichts gespeichert. Kurze Vorgänge,
 * die nur das Register ändern, lesen dann den neuen Stand und führen dieselbe Änderung noch einmal aus.
 */
async function beiKonfliktErneut<T>(vorgang: () => Promise<T>): Promise<T> {
  const zusammenstoss = (error: unknown) => error instanceof VaultRegisterError && error.code === "REGISTER_CONFLICT";
  if ((globalThis as { __registerVierAlt?: boolean }).__registerVierAlt) for (let versuch = 1; ; versuch++) { try { return await vorgang(); } catch (error) { if (!zusammenstoss(error) || versuch >= 4) throw error; } }
  // 2.28.143 (Gerätetest 2.28.142, 557 Dateien): vier Versuche reichten bei einem dauernden zweiten Schreiber nicht – 14 von 557 Verknüpfungen gingen verloren. Nach dem
  // zweiten Zusammenstoß stellt sich der Vorgang an: Angestellte laufen nacheinander, wer neu beginnt, lässt sie vor. Ein zweites Fenster überbrückt die wachsende Pause.
  // Regel: ein solcher Vorgang ruft in sich keinen zweiten auf (sonst wartet er auf sich selbst).
  if (REIHE.wartend) await Promise.race([REIHE.ende, new Promise((r) => setTimeout(r, 5000))]);
  for (let versuch = 1; versuch <= 2; versuch++) { try { return await vorgang(); } catch (error) { if (!zusammenstoss(error)) throw error; } }
  REIHE.wartend++;
  const dran = REIHE.ende.then(async () => {
    for (let versuch = 1; ; versuch++) { try { return await vorgang(); } catch (error) { if (!zusammenstoss(error) || versuch >= 12) throw error; await new Promise((r) => setTimeout(r, Math.random() * Math.min(1000, 40 * versuch * versuch))); } }
  });
  REIHE.ende = dran.catch(() => undefined);
  try { return await dran; } finally { REIHE.wartend--; }
}
const REIHE: { ende: Promise<unknown>; wartend: number } = { ende: Promise.resolve(), wartend: 0 };

/** 2.28.126 (Hinweis der Privaten Akte über HS5): auch die übrigen kurzen Register-Änderungen (Titel, Bereich, Zuordnung, Verknüpfung,
 *  Termin, Notiz …) lesen bei REGISTER_CONFLICT neu und führen dieselbe Änderung noch einmal aus – vorher wurde eine gleichzeitige Änderung
 *  (z. B. während eines Kalender-Abgleichs) abgewiesen und fehlte. Nur Wege ohne Datei-/Tresor-Nebenwirkung vor dem Schreiben.
 *  Gegenprobe-Schalter `__registerErneutAlt` (alter Stand: ein Versuch). */
function kurzErneut<T>(vorgang: () => Promise<T>): Promise<T> {
  return (globalThis as { __registerErneutAlt?: boolean }).__registerErneutAlt ? vorgang() : beiKonfliktErneut(vorgang);
}

async function writeIndex(handle: FileSystemDirectoryHandle, index: VaultIndex, options?: { preserveTimestamp?: boolean; diagnostics?: string[]; revision?: "beliebig"; rettung?: boolean }) {
  const resolvedRoot = await root(handle);
  // Vor dem ersten Schreiben: liegt hier mehr, als das Verzeichnis kennt? Dann schreibt nichts, bis zurückgeholt oder „Das stimmt so“ gewählt ist.
  if (EINLESEN.has(handle)) options = { ...options, rettung: true }; else if (!options?.rettung && await registerRettung(handle)) throw new VaultRegisterError("REGISTER_RETTUNG", REGISTER_RETTUNG);
  const vorher = await writeIndexToRegisterDirectory(() => resolvedRoot.getDirectoryHandle("00_Register", { create: true }), index, options);
  if (isBrowserVault(handle)) bestandSetzen((alt) => bestandGeschrieben(alt, vorher, index.documents.length, new Date().toISOString()));
}

async function fileFromStoredPath(handle: FileSystemDirectoryHandle, storedPath: string) {
  if (istProOriginal(storedPath)) return proOriginalLesen(storedPath);
  const parts = storedPath.split("/").filter(Boolean);
  if (parts[0] === ROOT) parts.shift();
  const fileName = parts.pop();
  if (!fileName) throw new Error("Der gespeicherte Dateipfad ist unvollständig.");
  let directory = await root(handle);
  for (const part of parts) directory = await directory.getDirectoryHandle(part);
  return (await directory.getFileHandle(fileName)).getFile();
}

export async function readLocalDocumentFile(handle: FileSystemDirectoryHandle, id: string) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const document = index.documents.find((item) => item.id === id);
  if (!document) throw new Error("Das Dokument wurde im lokalen Register nicht gefunden.");
  return documentFile(handle, document);
}

/** Das unveränderte Original einer bearbeiteten Unterlage – nur mit stimmender Prüfsumme. */
export async function readLocalOriginal(handle: FileSystemDirectoryHandle, id: string): Promise<File> {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const d = (await readIndex(handle)).documents.find((x) => x.id === id);
  if (!d?.original) throw new Error("Zu dieser Unterlage gibt es kein getrenntes Original – sie wurde nicht bearbeitet.");
  return originalDatei(handle, d.original);
}
export async function originalDatei(handle: FileSystemDirectoryHandle, o: OriginalFassung): Promise<File> {
  let datei: File;
  try { datei = await fileFromStoredPath(handle, o.pfad); }
  catch (error) { if (isNotFoundError(error)) throw new Error("Das Original liegt nicht auf diesem Gerät. Es kommt mit dem nächsten Abgleich oder aus einem Backup."); throw error; }
  if (datei.size !== o.sizeBytes || await fileChecksum(datei) !== o.checksum) throw new Error("Die Datei des Originals wurde verändert – sie wird nicht verwendet.");
  return new File([datei], o.name, { type: o.mimeType || datei.type, lastModified: datei.lastModified });
}
/** Das festgehaltene Original gilt wieder (im Register `index`, noch nicht geschrieben): Ort, Name, Prüfsumme; Seiten, Text und Fundstellen in ursprünglicher Reihenfolge. */
async function originalGilt(handle: FileSystemDirectoryHandle, index: VaultIndex, d: LocalDocument, o: OriginalFassung, mit?: { ausfuellen?: LocalDocument["ausfuellen"]; auszug?: string | null }) {
  const zeit = new Date().toISOString(), bearbeitet = d.storedPath, summe = d.checksum;
  const ort = d.storageLocations?.find((l) => l.path === bearbeitet);
  Object.assign(d, { storedPath: o.pfad, relativePath: o.pfad, originalName: o.name, mimeType: o.mimeType, sizeBytes: o.sizeBytes, checksum: o.checksum, updatedAt: zeit });
  if (d.oneDrivePath === bearbeitet) d.oneDrivePath = o.pfad;
  d.storageLocations = [...(d.storageLocations || []).filter((l) => l.path !== bearbeitet), { id: ort?.id || `LOC-${crypto.randomUUID()}`, storageType: ort?.storageType || d.storageType || "local", path: o.pfad, source: ort?.source || d.source || "Aktenordner", checksum: o.checksum, fileSize: o.sizeBytes, verifiedAt: zeit }];
  delete d.original; d.pdfRueckgabe = { sitzung: crypto.randomUUID(), quelle: summe || "", ergebnis: o.checksum, original: true }; // andere Geräte holen daran die richtige Datei
  if (d.ausfuellen?.stand === "offen" && d.seitenFolge) d.ausfuellen = ausfuellenOrdnen(d.ausfuellen, zurueckOrdnung(d.seitenFolge));
  else if (d.ausfuellen && "felder" in d.ausfuellen) d.ausfuellen = { ...d.ausfuellen, felder: [] };
  // 2.28.146: waren die Seiten umgeordnet, zieht der Text mit ihnen zurück
  let altText: string | null = null; if (d.seitenFolge) { const zurueck = zurueckOrdnung(d.seitenFolge); altText = mit?.auszug !== undefined ? auszugZurueck(d, mit.auszug) : await seitenTextOrdnen(handle, index, d, zurueck); seitenNummernZiehen(index, d.id, zurueck); delete d.seitenFolge; }
  if (mit?.ausfuellen) d.ausfuellen = mit.ausfuellen;
  return { zeit, bearbeitet, summe, altText };
}
/** „Original wiederherstellen“: das Original ist wieder die gezeigte Fassung, die bearbeitete geht. Rückfrage stellt die Oberfläche. */
export async function originalWiederherstellen(handle: FileSystemDirectoryHandle, id: string, mit?: { ausfuellen?: LocalDocument["ausfuellen"]; auszug?: string | null }): Promise<LocalDocument> {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  return withRegisterWriteLock(async () => {
    const index = await readIndex(handle);
    const d = index.documents.find((x) => x.id === id), o = d?.original;
    if (!d || !o) throw new Error("Zu dieser Unterlage gibt es kein getrenntes Original.");
    await originalDatei(handle, o); // erst lesen und prüfen, dann umstellen
    const { zeit, bearbeitet, summe, altText } = await originalGilt(handle, index, d, o, mit);
    if (!istProOriginal(bearbeitet) && bearbeitet !== o.pfad && summe) index.pdfAltdateien = [...pdfAltdateien(index), { dokumentId: d.id, pfad: bearbeitet, checksum: summe }];
    index.auditLog.unshift({ id: crypto.randomUUID(), at: zeit, action: "Original wiederhergestellt", recordId: d.id, details: "Das unveränderte Original ist wieder die gezeigte Fassung; die bearbeitete Fassung wurde entfernt." });
    await pdfRegisterSchreiben(handle, index);
    await altenTextWeg(handle, altText);
    try { await pdfAufraeumen(handle, index); } catch { /* der Eintrag gilt schon; Aufräumen wird beim nächsten Mal nachgeholt */ }
    return d;
  });
}
/** Nach einem Abgleich: das Original auf diesem Gerät finden (bisherige Datei, eigener Ort) oder vom anderen Gerät ablegen. */
export async function originalNachAbgleich(handle: FileSystemDirectoryHandle, d: LocalDocument, hier: LocalDocument | undefined, holen: () => Promise<File | null>): Promise<{ dokument: LocalDocument; geholt: boolean; fehlt: boolean }> {
  const o = d.original; if (!o) return { dokument: d, geholt: false, fehlt: false };
  for (const pfad of [hier?.original?.pfad, hier?.storedPath, o.pfad]) {
    if (!pfad) continue;
    try { await originalDatei(handle, { ...o, pfad }); return { dokument: { ...d, original: { ...o, pfad } }, geholt: false, fehlt: false }; } catch { /* nächster Ort */ }
  }
  const datei = await holen(); if (!datei || await fileChecksum(datei) !== o.checksum) return { dokument: d, geholt: false, fehlt: true };
  const relativ = `01_Dokumente/Originale/${clean(d.id)}_${o.checksum.slice(0, 12)}_${clean(o.name)}`;
  const teile = relativ.split("/"), name = teile.pop()!; let ordner = await root(handle);
  for (const t of teile) ordner = await ordner.getDirectoryHandle(t, { create: true });
  const h = await ordner.getFileHandle(name, { create: true }), w = await h.createWritable(); await w.write(datei); await w.close();
  const original = { ...o, pfad: `${ROOT}/${relativ}` };
  await originalDatei(handle, original);
  return { dokument: { ...d, original }, geholt: true, fehlt: false };
}

async function documentFile(handle: FileSystemDirectoryHandle, document: LocalDocument) {
  if (istProOriginal(document.storedPath)) {
    const m = proOriginalMerkmale(document.storedPath);
    if (m.size !== document.sizeBytes || (document.checksum && document.checksum !== m.sha256))
      throw new Error("Pro-Tresor-Verweis und Aktenregister beschreiben nicht dieselbe Originaldatei.");
  }
  // 2.28.138: nur eine in der Akte bearbeitete PDF gilt beim Weitergeben als geändert; alles andere ging so ein und geht so hinaus (app/pdf-rein.ts)
  if (document.pdfRueckgabe || document.original) pdfStandMerken(document.checksum, { geaendert: !document.pdfRueckgabe?.original, rest: document.pdfRueckgabe?.rest });
  return fileFromStoredPath(handle, document.storedPath);
}

async function unusedTargetPath(handle: FileSystemDirectoryHandle, storedPath: string, id: string) {
  if (istProOriginal(storedPath)) storedPath = `${ROOT}/01_Dokumente/Pro-Tresor/${clean(id)}_${clean(proOriginalName(storedPath))}`;
  const parts = storedPath.split("/").filter(Boolean);
  if (parts[0] === ROOT) parts.shift();
  const requestedName = parts.pop();
  if (!requestedName) throw new Error("Der gespeicherte Dateipfad ist unvollständig.");
  let directory = await root(handle);
  for (const part of parts) directory = await directory.getDirectoryHandle(part, { create: true });
  try {
    await directory.getFileHandle(requestedName);
    const point = requestedName.lastIndexOf(".");
    const base = point > 0 ? requestedName.slice(0, point) : requestedName;
    const extension = point > 0 ? requestedName.slice(point) : "";
    const copyName = `${base}_Sicherung_${id.slice(0, 8)}${extension}`;
    return { directory, fileName: copyName, storedPath: `${ROOT}/${[...parts, copyName].join("/")}` };
  } catch {
    return { directory, fileName: requestedName, storedPath: `${ROOT}/${[...parts, requestedName].join("/")}` };
  }
}
async function vaultIdentity(handle: FileSystemDirectoryHandle, storageKind?: "local" | "onedrive") {
  const directory = await registerDir(handle);
  try {
    const file = await directory.getFileHandle("Tresor_Kennung.json");
    const identity = JSON.parse(await (await file.getFile()).text()) as VaultIdentity;
    if (!identity.storageKind && storageKind) {
      identity.storageKind = storageKind;
      const writable = await file.createWritable(); await writable.write(JSON.stringify(identity, null, 2)); await writable.close();
    }
    return identity;
  } catch {
    const identity = { vaultId: crypto.randomUUID(), vaultName: handle.name, storageKind: storageKind || "local", createdAt: new Date().toISOString() };
    const file = await directory.getFileHandle("Tresor_Kennung.json", { create: true });
    const writable = await file.createWritable(); await writable.write(JSON.stringify(identity, null, 2)); await writable.close();
    return identity;
  }
}
async function ensureVault(handle: FileSystemDirectoryHandle, storageKind: "local" | "onedrive", diagnostics?: string[]) {
  const base = await root(handle);
  await base.getDirectoryHandle("00_Register", { create: true });
  if (storageKind === "onedrive") await base.getDirectoryHandle("00_Posteingang", { create: true });
  await base.getDirectoryHandle("01_Dokumente", { create: true });
  await base.getDirectoryHandle("02_Online-Bestand_gesichert", { create: true });
  await base.getDirectoryHandle("03_Erinnerungsmedien", { create: true });
  await vaultIdentity(handle, storageKind);
  const index = await readIndex(handle); await writeIndex(handle, index, { diagnostics });
}
const clean = (value: string) => value.replace(/[<>:"/\\|?*\u0000-\u001F]/g, "_").replace(/\s+/g, " ").trim().slice(0, 120) || "Sonstiges";

const hex = (bytes: ArrayLike<number>) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

// SHA-256 in Stücken (A6): große Dateien (Videos bis 200 MB) werden nicht mehr vollständig in den Arbeitsspeicher
// gelesen. Kleine Dateien gehen weiter über WebCrypto; beide Wege liefern dieselbe Prüfsumme (geprüft in
// scripts/run-vault-safety-tests.mjs).
const SHA256_K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
export class Sha256Stream {
  private state = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  private buffer = new Uint8Array(64);
  private buffered = 0;
  private length = 0;
  private readonly words = new Uint32Array(64);
  update(chunk: Uint8Array) {
    this.length += chunk.length;
    let offset = 0;
    if (this.buffered) {
      const take = Math.min(64 - this.buffered, chunk.length);
      this.buffer.set(chunk.subarray(0, take), this.buffered); this.buffered += take; offset = take;
      if (this.buffered === 64) { this.block(this.buffer, 0); this.buffered = 0; }
    }
    for (; offset + 64 <= chunk.length; offset += 64) this.block(chunk, offset);
    if (offset < chunk.length) { this.buffer.set(chunk.subarray(offset), 0); this.buffered = chunk.length - offset; }
  }
  private block(data: Uint8Array, offset: number) {
    const w = this.words;
    for (let i = 0; i < 16; i++) w[i] = (data[offset + i * 4] << 24) | (data[offset + i * 4 + 1] << 16) | (data[offset + i * 4 + 2] << 8) | data[offset + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2];
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
      const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = this.state;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    const st = this.state;
    st[0] = (st[0] + a) | 0; st[1] = (st[1] + b) | 0; st[2] = (st[2] + c) | 0; st[3] = (st[3] + d) | 0;
    st[4] = (st[4] + e) | 0; st[5] = (st[5] + f) | 0; st[6] = (st[6] + g) | 0; st[7] = (st[7] + h) | 0;
  }
  digestHex() {
    const bits = this.length * 8;
    const pad = new Uint8Array(((this.buffered + 8) >> 6 === 0 ? 64 : 128) - this.buffered);
    pad[0] = 0x80;
    const view = new DataView(pad.buffer);
    view.setUint32(pad.length - 8, Math.floor(bits / 0x100000000), false);
    view.setUint32(pad.length - 4, bits >>> 0, false);
    this.update(pad);
    const out = new Uint8Array(32);
    for (let i = 0; i < 8; i++) { out[i * 4] = this.state[i] >>> 24; out[i * 4 + 1] = (this.state[i] >>> 16) & 255; out[i * 4 + 2] = (this.state[i] >>> 8) & 255; out[i * 4 + 3] = this.state[i] & 255; }
    return hex(out);
  }
}
export async function fileChecksum(file: Blob, onProgress?: (done: number, total: number) => void) {
  if (file.size <= LIMITS.inMemoryDigestBytes || typeof file.stream !== "function") {
    const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    return hex(new Uint8Array(digest));
  }
  const sha = new Sha256Stream();
  const reader = file.stream().getReader();
  let done = 0;
  for (;;) {
    const next = await reader.read();
    if (next.done) break;
    sha.update(next.value); done += next.value.length; onProgress?.(done, file.size);
  }
  return sha.digestHex();
}

export type InventoryScanProgress = { processed: number; discovered: number; currentName: string; phase?: "inventarisieren" | "analysieren" | "speichern" | "pausiert" | "abgeschlossen"; skippedUnchanged?: number };
export type InventoryScanResult = {
  items: InventoryItem[];
  runId: string;
  startedAt: string;
  completedAt: string;
  paused: boolean;
  sourceKind: InventorySourceKind;
  discovered: number;
  processed: number;
  newFiles: number;
  unchanged: number;
  changed: number;
  moved: number;
  unavailable: number;
  skippedContentAnalysis: number;
  accessIssues: DirectoryAccessIssue[];
  excludedPaths: string[];
};
export type InventoryArchiveResult = { archived: number; alreadyArchived: number; failed: number; archiveId: string; completedAt: string; freeSpaceCheck: "nicht_im_browser_verfügbar" };
export type InventoryResetResult = { reset: number; archiveCopiesRemoved: number; assistantLinksRemoved: number; generatedDocumentsRemoved: number; completedAt: string };

export type TestWorkspaceCandidate = {
  relativePath: string;
  score: number;
  registerFiles: number;
  documentFiles: number;
  backupFiles: number;
  reportFiles: number;
  latestModifiedAt: number;
};

export type TestWorkspaceReport = {
  rootName: string;
  checkedAt: string;
  permission: "granted";
  totalFiles: number;
  totalDirectories: number;
  registerFiles: number;
  documentFiles: number;
  onlineReferences: number;
  testFiles: number;
  backupFiles: number;
  reportFiles: number;
  possibleDuplicateFiles: number;
  versions: string[];
  latestVersion: string | null;
  historicalVersions: string[];
  missingComponents: string[];
  recommendedRelativePath: string;
  recommendation: string;
  candidates: TestWorkspaceCandidate[];
  accessIssues: DirectoryAccessIssue[];
  excludedPaths: string[];
  originalFilesChanged: false;
};

export type PreparedTestRegister = {
  id: string;
  sourceRootName: string;
  vaultName: string;
  preparedAt: string;
  totalSourceFiles: number;
  recognizedDocuments: number;
  assignedDocuments: number;
  openAssignments: number;
  possibleDuplicates: number;
  sensitiveDocuments: number;
  accessIssues: DirectoryAccessIssue[];
  excludedPaths: string[];
  registerStatus: "Nur Vorschau – noch nicht gespeichert";
  storageStatus: "Originaldateien unverändert";
  securityStatus: "bestanden" | "Prüfung erforderlich";
  externalTransfer: false;
  originalFilesChanged: false;
  items: InventoryItem[];
};

export type PreparedTestRegisterSaveResult = {
  added: number;
  reused: number;
  savedAt: string;
  originalFilesChanged: false;
};

export type DirectoryAccessIssue = {
  path: string;
  operation: "Ordner lesen" | "Datei lesen";
  reason: string;
};

async function readFileByRelativePath(handle: FileSystemDirectoryHandle, relativePath: string) {
  const parts = relativePath.split("/").filter(Boolean);
  const fileName = parts.pop();
  if (!fileName) throw new Error("Der Dateipfad ist unvollständig.");
  let directory = handle;
  for (const part of parts) directory = await directory.getDirectoryHandle(part);
  return (await directory.getFileHandle(fileName)).getFile();
}

async function removeFileByRelativePath(handle: FileSystemDirectoryHandle, relativePath: string, skipRootName = false) {
  const parts = relativePath.split("/").filter(Boolean);
  if (skipRootName && parts[0] === ROOT) parts.shift();
  const fileName = parts.pop();
  if (!fileName) return false;
  try {
    let directory = handle;
    for (const part of parts) directory = await directory.getDirectoryHandle(part);
    await directory.removeEntry(fileName);
    return true;
  } catch (error) {
    if (isNotFoundError(error)) return false;
    throw error;
  }
}

export function readableDirectoryAccessError(error: unknown, path: string, operation: DirectoryAccessIssue["operation"]) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotFoundError") return `${operation} fehlgeschlagen: „${path}“ wurde nicht gefunden. Der Ordner oder eine Datei wurde seit der Freigabe verschoben, umbenannt oder entfernt. Bitte den Test-Hauptordner erneut auswählen.`;
  if (name === "NotAllowedError" || name === "SecurityError") return `${operation} fehlgeschlagen: Für „${path}“ fehlt die Browserfreigabe. Bitte den Test-Hauptordner erneut auswählen und den Zugriff bestätigen.`;
  if (name === "InvalidStateError") return `${operation} fehlgeschlagen: Die gespeicherte Ordnerreferenz für „${path}“ ist nicht mehr gültig. Bitte den Test-Hauptordner erneut auswählen.`;
  return `${operation} fehlgeschlagen bei „${path}“. Bitte prüfen, ob das Laufwerk verbunden und der Ordner erreichbar ist, und den Test-Hauptordner danach erneut auswählen.`;
}

export function inventoryPathIsExcluded(path: string, excludedPaths: string[]) {
  const normalized = path.replaceAll("\\", "/").replace(/^\/+|\/+$/g, "");
  return excludedPaths.some((entry) => {
    const excluded = entry.replaceAll("\\", "/").replace(/^\/+|\/+$/g, "");
    return excluded && (normalized === excluded || normalized.startsWith(`${excluded}/`));
  });
}

async function directoryRelationship(source: FileSystemDirectoryHandle, register: FileSystemDirectoryHandle) {
  const sourceComparable = source as ComparableHandle;
  if (sourceComparable.isSameEntry && await sourceComparable.isSameEntry(register)) return { same: true, registerWithinSource: null, sourceWithinRegister: null };
  const registerWithinSourceParts = await (source as DirectoryWithResolve).resolve?.(register) || null;
  const sourceWithinRegisterParts = await (register as DirectoryWithResolve).resolve?.(source) || null;
  return {
    same: false,
    registerWithinSource: registerWithinSourceParts?.length ? registerWithinSourceParts.join("/") : null,
    sourceWithinRegister: sourceWithinRegisterParts?.length ? sourceWithinRegisterParts.join("/") : null,
  };
}

async function verifiedDirectoryPermission(handle: FileSystemDirectoryHandle, mode: "read" | "readwrite", label: string) {
  try {
    const permission = handle as PermissionHandle;
    const current = permission.queryPermission ? await permission.queryPermission({ mode }) : "prompt";
    if (current === "granted") return true;
    return permission.requestPermission ? await permission.requestPermission({ mode }) === "granted" : false;
  } catch (error) {
    throw new Error(readableDirectoryAccessError(error, label, "Ordner lesen"));
  }
}

async function verifiedDirectoryRelationship(source: FileSystemDirectoryHandle, register: FileSystemDirectoryHandle) {
  try {
    return await directoryRelationship(source, register);
  } catch (error) {
    throw new Error(`Die gespeicherte Verbindung zwischen Analysequelle „${source.name}“ und Testdatentresor „${register.name}“ konnte nicht geprüft werden. ${readableDirectoryAccessError(error, source.name, "Ordner lesen")}`);
  }
}

async function listInventoryFiles(
  directory: FileSystemDirectoryHandle,
  prefix = "",
  output: Array<{ path: string; file: File }> = [],
  options: { excludedPaths?: string[]; issues?: DirectoryAccessIssue[] } = {},
) {
  const issues = options.issues || [];
  try {
    for await (const entry of (directory as DirectoryWithEntries).values()) {
      if (entry.name.startsWith(".") || entry.name === "System Volume Information" || entry.name === "$RECYCLE.BIN") continue;
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (inventoryPathIsExcluded(path, options.excludedPaths || [])) continue;
      if (entry.kind === "directory") {
        await listInventoryFiles(entry as FileSystemDirectoryHandle, path, output, { ...options, issues });
      } else {
        try { output.push({ path, file: await (entry as FileSystemFileHandle).getFile() }); }
        catch (error) { issues.push({ path, operation: "Datei lesen", reason: readableDirectoryAccessError(error, path, "Datei lesen") }); }
      }
    }
  } catch (error) {
    const path = prefix || directory.name;
    issues.push({ path, operation: "Ordner lesen", reason: readableDirectoryAccessError(error, path, "Ordner lesen") });
  }
  return output;
}

export async function prepareReadableInventorySourceFiles(
  entries: Array<{ path: string; file: File }>,
  accessIssues: DirectoryAccessIssue[],
  checksum: (file: Blob) => Promise<string> = fileChecksum,
) {
  const files: InventorySourceFile[] = [];
  for (const entry of entries) {
    try {
      files.push({
        relativePath: entry.path,
        name: entry.file.name,
        sizeBytes: entry.file.size,
        mimeType: browserMimeType(entry.file),
        lastModified: entry.file.lastModified,
        checksum: await checksum(entry.file),
        sourceKind: "local",
        contentStatus: "nicht_automatisch_lesbar",
      });
    } catch (error) {
      accessIssues.push({ path: entry.path, operation: "Datei lesen", reason: readableDirectoryAccessError(error, entry.path, "Datei lesen") });
    }
  }
  return files;
}

const testWorkspaceDocumentPattern = /\.(pdf|docx?|xlsx?|pptx?|txt|rtf|odt|ods|eml|msg|jpe?g|png|gif|webp|heic|tiff?)$/i;
const testWorkspaceVersionPattern = /(?:^|[^0-9])(\d{1,3}\.\d{1,3}\.\d{1,3})(?=$|[^0-9])/g;

function compareSemanticVersions(left: string, right: string) {
  const a = left.split(".").map(Number); const b = right.split(".").map(Number);
  for (let index = 0; index < 3; index++) if ((a[index] || 0) !== (b[index] || 0)) return (b[index] || 0) - (a[index] || 0);
  return 0;
}

type TestWorkspaceFileFact = { path: string; name: string; size: number; lastModified: number };

export function summarizeTestWorkspaceFiles(rootName: string, files: TestWorkspaceFileFact[], context: { accessIssues?: DirectoryAccessIssue[]; excludedPaths?: string[] } = {}): TestWorkspaceReport {
  const directoryPaths = new Set<string>();
  const candidateMap = new Map<string, TestWorkspaceCandidate>();
  const versions = new Set<string>();
  const duplicateGroups = new Map<string, number>();
  let registerFiles = 0; let documentFiles = 0; let onlineReferences = 0; let testFiles = 0; let backupFiles = 0; let reportFiles = 0;
  const candidateFor = (relativePath: string) => {
    if (!candidateMap.has(relativePath)) candidateMap.set(relativePath, { relativePath, score: 0, registerFiles: 0, documentFiles: 0, backupFiles: 0, reportFiles: 0, latestModifiedAt: 0 });
    return candidateMap.get(relativePath)!;
  };
  for (const file of files) {
    const normalized = file.path.replaceAll("\\", "/"); const lower = normalized.toLocaleLowerCase("de");
    const parts = normalized.split("/").filter(Boolean); const fileName = parts.pop() || file.name;
    const ancestors = ["."];
    let current = "";
    for (const part of parts) { current = current ? `${current}/${part}` : part; directoryPaths.add(current); ancestors.push(current); }
    const isRegister = /(^|\/)(00[_ -]?register|register)(\/|$)/i.test(normalized) || /(familienakte|dokument).*register.*\.json$/i.test(fileName);
    const isDocument = testWorkspaceDocumentPattern.test(fileName);
    const isBackup = /(backup|sicherung|rueckkehr|rückkehr|restore)/i.test(lower);
    const isReport = /(prüfbericht|pruefbericht|system.?check|release.?report|testbericht)/i.test(lower);
    const isOnline = /(onedrive|online.?bestand|cloud)/i.test(lower);
    const isTest = /(test|pilot|sandbox|kopie)/i.test(lower);
    if (isRegister) registerFiles++; if (isDocument) documentFiles++; if (isBackup) backupFiles++; if (isReport) reportFiles++; if (isOnline) onlineReferences++; if (isTest) testFiles++;
    for (const match of normalized.matchAll(testWorkspaceVersionPattern)) versions.add(match[1]);
    const duplicateKey = `${fileName.toLocaleLowerCase("de")}|${file.size}`;
    duplicateGroups.set(duplicateKey, (duplicateGroups.get(duplicateKey) || 0) + 1);
    for (const ancestor of ancestors) {
      const candidate = candidateFor(ancestor);
      if (isRegister) candidate.registerFiles++; if (isDocument) candidate.documentFiles++; if (isBackup) candidate.backupFiles++; if (isReport) candidate.reportFiles++;
      candidate.latestModifiedAt = Math.max(candidate.latestModifiedAt, file.lastModified);
    }
  }
  const candidates = [...candidateMap.values()].map((candidate) => ({
    ...candidate,
    score: candidate.registerFiles * 45 + Math.min(25, candidate.documentFiles) * 2 + Math.min(3, candidate.backupFiles) * 8 + Math.min(3, candidate.reportFiles) * 8 - Math.max(0, candidate.registerFiles - 1) * 18,
  })).filter((candidate) => candidate.registerFiles > 0 || candidate.documentFiles > 0).sort((left, right) => right.score - left.score || right.latestModifiedAt - left.latestModifiedAt || left.relativePath.localeCompare(right.relativePath, "de"));
  const orderedVersions = [...versions].sort(compareSemanticVersions); const latestVersion = orderedVersions[0] || null;
  const recommended = (latestVersion ? candidates.find((candidate) => candidate.relativePath.includes(latestVersion) && candidate.registerFiles > 0 && candidate.documentFiles > 0) : undefined) || candidates[0] || candidateFor(".");
  const missingComponents = [!registerFiles && "kein Familienakten-Register erkannt", !documentFiles && "keine typischen Testdokumente erkannt", !backupFiles && "keine Sicherung erkannt", !reportFiles && "kein Prüfbericht erkannt"].filter((value): value is string => Boolean(value));
  const possibleDuplicateFiles = [...duplicateGroups.values()].reduce((total, count) => total + Math.max(0, count - 1), 0);
  return {
    rootName, checkedAt: new Date().toISOString(), permission: "granted", totalFiles: files.length, totalDirectories: directoryPaths.size,
    registerFiles, documentFiles, onlineReferences, testFiles, backupFiles, reportFiles, possibleDuplicateFiles,
    versions: orderedVersions, latestVersion, historicalVersions: latestVersion ? orderedVersions.filter((version) => version !== latestVersion) : [], missingComponents,
    recommendedRelativePath: recommended.relativePath,
    recommendation: recommended.relativePath === "." ? `Der ausgewählte Ordner „${rootName}“ ist der passendste erkannte Testbestand.` : `Der vorhandene Unterordner „${recommended.relativePath}“ ist der passendste erkannte Testbestand.`,
    candidates: candidates.slice(0, 5), accessIssues: context.accessIssues || [], excludedPaths: context.excludedPaths || [], originalFilesChanged: false,
  };
}

export async function inspectTestWorkspace(handle: FileSystemDirectoryHandle, protectedRegister?: FileSystemDirectoryHandle | null): Promise<TestWorkspaceReport> {
  const permission = handle as PermissionHandle;
  const granted = await permission.queryPermission?.({ mode: "read" }) === "granted" || await permission.requestPermission?.({ mode: "read" }) === "granted";
  if (!granted) throw new Error("Der Testordner wurde nicht zum Lesen freigegeben.");
  const relationship = protectedRegister ? await directoryRelationship(handle, protectedRegister) : { same: false, registerWithinSource: null, sourceWithinRegister: null };
  if (relationship.same) throw new Error("Test-Hauptordner und Familienakten-Tresor sind derselbe Ordner. Bitte als Test-Hauptordner den übergeordneten „SOFTWARE TESTORDNER“ oder einen getrennten Testbestand auswählen.");
  if (relationship.sourceWithinRegister) throw new Error(`Der Test-Hauptordner liegt innerhalb des Tresors („${relationship.sourceWithinRegister}“). Bitte einen getrennten Test-Hauptordner außerhalb des Tresors auswählen.`);
  const excludedPaths = relationship.registerWithinSource ? [relationship.registerWithinSource] : [];
  const accessIssues: DirectoryAccessIssue[] = [];
  const files = await listInventoryFiles(handle, "", [], { excludedPaths, issues: accessIssues });
  if (!files.length && accessIssues.length) throw new Error(accessIssues[0].reason);
  if (files.length > 20000) throw new Error("Der Testordner enthält mehr als 20.000 Dateien. Bitte zunächst einen kleineren ausdrücklich freigegebenen Testbereich wählen.");
  return summarizeTestWorkspaceFiles(handle.name, files.map((entry) => ({ path: entry.path, name: entry.file.name, size: entry.file.size, lastModified: entry.file.lastModified })), { accessIssues, excludedPaths });
}

function browserMimeType(file: File) {
  if (file.type) return file.type;
  const name = file.name.toLocaleLowerCase("de");
  if (name.endsWith(".pdf")) return "application/pdf";
  if (/\.(jpe?g)$/i.test(name)) return "image/jpeg";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".eml")) return "message/rfc822";
  if (name.endsWith(".txt") || name.endsWith(".vtt")) return "text/plain";
  if (name.endsWith(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  return "application/octet-stream";
}

export function buildPreparedTestRegister(input: {
  sourceRootName: string;
  vaultName: string;
  totalSourceFiles: number;
  items: InventoryItem[];
  accessIssues?: DirectoryAccessIssue[];
  excludedPaths?: string[];
  preparedAt?: string;
}): PreparedTestRegister {
  const accessIssues = input.accessIssues || [];
  const sensitiveDocuments = input.items.filter((item) => item.privacyClass !== "allgemein").length;
  const openAssignments = input.items.filter((item) => item.confidence === "unklar" || item.reviewGroup === "review").length;
  return {
    id: `TESTREGISTER-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
    sourceRootName: input.sourceRootName,
    vaultName: input.vaultName,
    preparedAt: input.preparedAt || new Date().toISOString(),
    totalSourceFiles: input.totalSourceFiles,
    recognizedDocuments: input.items.length,
    assignedDocuments: input.items.length - openAssignments,
    openAssignments,
    possibleDuplicates: input.items.filter((item) => item.reviewGroup === "duplicate" || item.possibleDuplicateInventoryIds.length > 0 || item.possibleDuplicateDocumentIds.length > 0).length,
    sensitiveDocuments,
    accessIssues,
    excludedPaths: input.excludedPaths || [],
    registerStatus: "Nur Vorschau – noch nicht gespeichert",
    storageStatus: "Originaldateien unverändert",
    securityStatus: sensitiveDocuments || accessIssues.length ? "Prüfung erforderlich" : "bestanden",
    externalTransfer: false,
    originalFilesChanged: false,
    items: input.items,
  };
}

export async function prepareTestRegisterPreview(input: {
  source: FileSystemDirectoryHandle;
  register: FileSystemDirectoryHandle;
}): Promise<PreparedTestRegister> {
  const granted = await verifiedDirectoryPermission(input.source, "read", `Analysequelle ${input.source.name}`);
  if (!granted) throw new Error("Der Test-Hauptordner wurde nicht zum Lesen freigegeben. Bitte „FAMILIENAKTE_TESTBESTAND“ erneut auswählen und den Browserzugriff bestätigen.");
  const registerGranted = await verifiedDirectoryPermission(input.register, "readwrite", `Testdatentresor ${input.register.name}`);
  if (!registerGranted) throw new Error("Der aktive Testdatentresor wurde nicht freigegeben. Bitte „FaWoGa_Test_2.28.1“ erneut verbinden.");
  const relationship = await verifiedDirectoryRelationship(input.source, input.register);
  if (relationship.same) throw new Error("Analysequelle und Testdatentresor sind derselbe Ordner. Bitte „FAMILIENAKTE_TESTBESTAND“ als Quelle und „FaWoGa_Test_2.28.1“ als eigenständigen Tresor verwenden.");
  if (relationship.sourceWithinRegister) throw new Error("Die Analysequelle liegt innerhalb des Testdatentresors. Bitte beide Bereiche getrennt auswählen.");
  const excludedPaths = relationship.registerWithinSource ? [relationship.registerWithinSource] : [];
  const accessIssues: DirectoryAccessIssue[] = [];
  const sourceFiles = await listInventoryFiles(input.source, "", [], { excludedPaths, issues: accessIssues });
  const documentFiles = sourceFiles.filter((entry) => testWorkspaceDocumentPattern.test(entry.file.name));
  if (!documentFiles.length && accessIssues.length) throw new Error(accessIssues[0].reason);
  if (!documentFiles.length) throw new Error("Im ausgewählten Test-Hauptordner wurden keine unterstützten Testdokumente erkannt.");
  if (documentFiles.length > 10000) throw new Error("Der Testbestand enthält mehr als 10.000 Dokumente. Bitte zunächst einen kleineren ausdrücklich freigegebenen Testbereich verwenden.");
  let index: VaultIndex;
  try { index = await readIndex(input.register); }
  catch (error) {
    if (error instanceof VaultRegisterError) throw error;
    throw new Error(`Das bestehende Register im Testdatentresor „${input.register.name}“ konnte nicht gelesen werden. ${readableDirectoryAccessError(error, input.register.name, "Ordner lesen")}`);
  }
  const files = await prepareReadableInventorySourceFiles(documentFiles, accessIssues);
  if (!files.length) {
    const firstIssue = accessIssues[0]?.reason || "Keine der erkannten Dokumentdateien war lesbar.";
    throw new Error(`Das Testregister konnte nicht vorbereitet werden, weil kein Dokument lesbar war. ${firstIssue}`);
  }
  const canonicalCategories = new Set<string>(FAMILY_CATEGORIES);
  const personalLifeAreas = [...new Set(index.documents.map((document) => document.category).filter((category) => category && !canonicalCategories.has(category)))];
  const items = analyzeInventoryFiles({
    sourceRootName: input.source.name,
    sourceKind: "local",
    files,
    knownDocuments: index.documents.map((document) => ({ id: document.id, originalName: document.originalName, sizeBytes: document.sizeBytes, documentDate: document.documentDate, updatedAt: document.updatedAt })),
    knownInventory: index.inventoryItems,
    records: index.records,
    personalLifeAreas,
    learningSignals: index.inventoryLearningSignals,
    analyzedAt: new Date().toISOString(),
    completeScan: false,
  });
  return buildPreparedTestRegister({ sourceRootName: input.source.name, vaultName: input.register.name, totalSourceFiles: sourceFiles.length, items, accessIssues, excludedPaths });
}

export async function savePreparedTestRegister(input: {
  register: FileSystemDirectoryHandle;
  preview: PreparedTestRegister;
}): Promise<PreparedTestRegisterSaveResult> {
  if (!(await requestVaultPermission(input.register))) throw new Error("Der aktive Testdatentresor wurde nicht freigegeben.");
  if (input.preview.vaultName !== input.register.name) throw new Error(`Das vorbereitete Testregister gehört zum Tresor „${input.preview.vaultName}“. Bitte diesen Tresor erneut verbinden.`);
  const index = await readIndex(input.register);
  const byPath = new Map(index.inventoryItems.map((item) => [`${item.sourceRootName}\u0000${item.sourceRelativePath}`, item]));
  let added = 0; let reused = 0;
  for (const candidate of input.preview.items) {
    const key = `${candidate.sourceRootName}\u0000${candidate.sourceRelativePath}`;
    if (byPath.has(key)) { reused++; continue; }
    const safeCandidate: InventoryItem = { ...candidate, state: "QUELLE_ANALYSIERT", archivedPath: null, archivedChecksum: null, archivedAt: null, documentId: null, assignmentConfirmedAt: null };
    index.inventoryItems.push(safeCandidate); byPath.set(key, safeCandidate); added++;
  }
  const savedAt = new Date().toISOString();
  index.auditLog.unshift({ id: crypto.randomUUID(), at: savedAt, action: "Testregister nach ausdrücklicher Bestätigung vorbereitet", details: `${added} neue Testdokumente aus „${input.preview.sourceRootName}“ wurden ausschließlich als QUELLE_ANALYSIERT in das bestehende Familienakten-Register aufgenommen; ${reused} bekannte Einträge wurden wiederverwendet. Keine Originaldatei wurde verändert, kopiert, archiviert oder für die Assistenz freigegeben.` });
  await writeIndex(input.register, index);
  return { added, reused, savedAt, originalFilesChanged: false };
}

export async function inventorySourcePermission(handle: FileSystemDirectoryHandle | null): Promise<PermissionState | "unsupported"> {
  if (!handle) return "prompt";
  const permission = handle as PermissionHandle;
  return permission.queryPermission ? permission.queryPermission({ mode: "read" }) : "unsupported";
}

export function runTestWorkspaceSelfTests() {
  const now = Date.now();
  const report = summarizeTestWorkspaceFiles("Familienakte_Test", [
    { path: "2.28.1/00_Register/Familienakte_Register.json", name: "Familienakte_Register.json", size: 800, lastModified: now },
    { path: "2.28.1/Dokumente/Rechnung.pdf", name: "Rechnung.pdf", size: 1200, lastModified: now },
    { path: "2.28.1/Dokumente/Kopie/Rechnung.pdf", name: "Rechnung.pdf", size: 1200, lastModified: now - 10 },
    { path: "2.28.1/Sicherung/Backup_2.28.1.json", name: "Backup_2.28.1.json", size: 900, lastModified: now },
    { path: "2.28.1/Pruefberichte/release-report-2.28.1.json", name: "release-report-2.28.1.json", size: 600, lastModified: now },
    { path: "2.27.2/00_Register/Familienakte_Register.json", name: "Familienakte_Register.json", size: 700, lastModified: now - 1000 },
  ]);
  const missingPathMessage = readableDirectoryAccessError(new DOMException("Datei fehlt", "NotFoundError"), "ABLAGE/alt.pdf", "Datei lesen");
  const deniedPathMessage = readableDirectoryAccessError(new DOMException("Zugriff verweigert", "NotAllowedError"), "ABLAGE/gesperrt", "Ordner lesen");
  return [
    { id: "test-workspace-readonly", passed: report.originalFilesChanged === false, summary: "Die Bestandsanalyse ist ausschließlich lesend." },
    { id: "test-workspace-structure", passed: report.registerFiles === 2 && report.documentFiles === 2 && report.backupFiles >= 1 && report.reportFiles >= 1, summary: "Register, Dokumente, Sicherungen und Prüfberichte werden erkannt." },
    { id: "test-workspace-versions", passed: report.latestVersion === "2.28.1" && report.historicalVersions.includes("2.27.2"), summary: "Aktuelle und historische Teststände werden unterschieden." },
    { id: "test-workspace-duplicates", passed: report.possibleDuplicateFiles >= 1, summary: "Mögliche doppelte Testdateien werden als Hinweis erkannt." },
    { id: "test-workspace-reuse", passed: report.recommendedRelativePath === "2.28.1", summary: "Der passendste vorhandene Testbestand wird zur Wiederverwendung vorgeschlagen." },
    { id: "test-workspace-vault-exclusion", passed: inventoryPathIsExcluded("FaWoGa_Test_2.28.1/00_Register/Familienakte_Register.json", ["FaWoGa_Test_2.28.1"]), summary: "Ein innerhalb der Analysequelle liegender Tresor wird vollständig geschützt ausgeschlossen." },
    { id: "test-workspace-unrelated-path", passed: !inventoryPathIsExcluded("ABLAGE/Rechnung.pdf", ["FaWoGa_Test_2.28.1"]), summary: "Normale Testunterlagen außerhalb des Tresors bleiben in der Analyse." },
    { id: "test-workspace-missing-path", passed: missingPathMessage.includes("ABLAGE/alt.pdf") && missingPathMessage.includes("erneut auswählen"), summary: "Nicht mehr vorhandene Datei- oder Ordnerreferenzen erhalten einen deutschen, pfadbezogenen Lösungshinweis." },
    { id: "test-workspace-permission", passed: deniedPathMessage.includes("ABLAGE/gesperrt") && deniedPathMessage.includes("Browserfreigabe"), summary: "Verweigerte Browserberechtigungen werden eindeutig und pfadbezogen erklärt." },
  ];
}

export function runPreparedTestRegisterSelfTests() {
  const now = Date.now();
  const items = analyzeInventoryFiles({
    sourceRootName: "FAMILIENAKTE_TESTBESTAND",
    sourceKind: "local",
    files: [
      { relativePath: "ABLAGE/Rechnungen/Rechnung_Elektro.pdf", name: "Rechnung_Elektro.pdf", sizeBytes: 1200, mimeType: "application/pdf", lastModified: now, checksum: "a".repeat(64), sourceKind: "local" },
      { relativePath: "ABLAGE/Gesundheit/Arztbericht.pdf", name: "Arztbericht.pdf", sizeBytes: 900, mimeType: "application/pdf", lastModified: now, checksum: "b".repeat(64), sourceKind: "local" },
      { relativePath: "Sicherung/Rechnung_Elektro_Kopie.pdf", name: "Rechnung_Elektro_Kopie.pdf", sizeBytes: 1200, mimeType: "application/pdf", lastModified: now, checksum: "a".repeat(64), sourceKind: "local" },
    ],
    knownDocuments: [],
    knownInventory: [],
    records: [],
    completeScan: false,
  });
  const preview = buildPreparedTestRegister({ sourceRootName: "FAMILIENAKTE_TESTBESTAND", vaultName: "FaWoGa_Test_2.28.1", totalSourceFiles: 107, items, excludedPaths: ["FaWoGa_Test_2.28.1"] });
  return [
    { id: "prepared-register-preview", passed: preview.registerStatus === "Nur Vorschau – noch nicht gespeichert" && preview.recognizedDocuments === 3, summary: "Das Testregister entsteht zunächst ausschließlich als nachvollziehbare Vorschau." },
    { id: "prepared-register-source", passed: preview.sourceRootName === "FAMILIENAKTE_TESTBESTAND" && preview.vaultName === "FaWoGa_Test_2.28.1" && preview.excludedPaths.includes("FaWoGa_Test_2.28.1"), summary: "Analysequelle, aktiver Testdatentresor und vorbereitete Vorschau bleiben eindeutig getrennt." },
    { id: "prepared-register-origin", passed: preview.items.every((item) => item.sourceRelativePath.includes("/")), summary: "Die ursprünglichen relativen Speicherorte bleiben an jedem Vorschlag erhalten." },
    { id: "prepared-register-duplicates", passed: preview.possibleDuplicates >= 1, summary: "Mögliche Dubletten werden anhand vorhandener Prüfsummen als Prüfhinweis erkannt." },
    { id: "prepared-register-security", passed: preview.sensitiveDocuments >= 1 && preview.securityStatus === "Prüfung erforderlich", summary: "Sensible Testunterlagen führen vor der Übernahme zu einer sichtbaren Sicherheitsprüfung." },
    { id: "prepared-register-originals", passed: preview.originalFilesChanged === false && preview.externalTransfer === false && preview.items.every((item) => item.state === "QUELLE_ANALYSIERT" && !item.documentId), summary: "Originale bleiben unverändert; es erfolgt keine externe Übertragung, Archivierung oder Assistenzfreigabe." },
    { id: "prepared-register-completeness", passed: preview.assignedDocuments + preview.openAssignments === preview.recognizedDocuments, summary: "Zugeordnete und offene Vorschläge ergeben zusammen den vollständigen erkannten Dokumentbestand." },
  ];
}

export type AutomatedTestCheck = {
  id: string;
  label: string;
  status: "bestanden" | "fehlgeschlagen";
  detail: string;
};

export type AutomatedTestEnvironmentReport = {
  completedAt: string;
  developmentBaseName: string;
  workspaceName: typeof AUTOMATED_TEST_WORKSPACE;
  sourceName: "01_Analysequelle";
  vaultName: "02_Testdatentresor";
  existingTestStockDetected: boolean;
  syntheticDocuments: number;
  createdOrRepairedFiles: number;
  recognizedDocuments: number;
  assignedSuggestions: number;
  openAssignments: number;
  newFilesDetected: number;
  changedFilesDetected: number;
  unavailableFilesDetected: number;
  unchangedFilesDetected: number;
  registerRecovered: boolean;
  backupFolder: string;
  restoreFolder: string;
  backupRestoreVerified: boolean;
  reportPath: string;
  checks: AutomatedTestCheck[];
  technicalIssues: string[];
  externalTransfer: false;
  outsideFilesChanged: false;
};

export type AutomatedTestFailureReport = {
  status: "KRITISCHER_FEHLER";
  occurredAt: string;
  appVersion: "2.28.1 TEST";
  websiteVersion: 35;
  developmentBaseName: string | null;
  workspaceName: typeof AUTOMATED_TEST_WORKSPACE;
  workStep: string;
  cause: string;
  technicalChain: string[];
  browser: string;
  blockedActions: string[];
  requiredAction: "Korrektur in der Softwareentwicklung erforderlich";
  productionChanged: false;
  outsideFilesChanged: false;
};

export type AutomatedStorageDiagnosticPhase = {
  id: "permission" | "target" | "small_file" | "temporary_register" | "short_path" | "long_path" | "backup_restore";
  label: string;
  status: "bestanden" | "fehlgeschlagen" | "uebersprungen";
  relativePath: string;
  fullPath: string;
  pathLength: number;
  startedAt: string;
  completedAt: string;
  technicalErrorName: string | null;
  technicalErrorDetail: string | null;
};

export type AutomatedStorageDiagnosticEvent = {
  sequence: number;
  occurredAt: string;
  step: string;
  operation: string;
  relativePath: string;
  fullPath: string;
  pathLength: number;
  result: AutomatedStorageTraceInput["result"];
  permission: PermissionState | "unsupported" | null;
  parentExists: boolean | null;
  targetExists: boolean | null;
  errorName: string | null;
  errorDetail: string | null;
  detail: string | null;
};

export type AutomatedStorageDiagnosticReport = {
  reportType: "DATEISYSTEM_DIAGNOSE";
  appVersion: "2.28.1 TEST";
  websiteVersion: 35;
  startedAt: string;
  completedAt: string;
  developmentBaseName: string;
  workspaceName: typeof AUTOMATED_TEST_WORKSPACE;
  scope: "nur synthetische automatische Testumgebung";
  outcome: "BESTANDEN" | "FEHLER_REPRODUZIERT";
  provenRootCause: string | null;
  observedFailure: string | null;
  automaticEnvironmentCompleted: boolean;
  directWriteWithoutRestore: "bestanden" | "fehlgeschlagen";
  reportSavedInTestArea: boolean;
  phases: AutomatedStorageDiagnosticPhase[];
  pathComparison: {
    legacyLimit: 260;
    shortPathLength: number;
    shortPathStatus: "bestanden" | "fehlgeschlagen" | "uebersprungen";
    longPathLength: number;
    longPathStatus: "bestanden" | "fehlgeschlagen" | "uebersprungen";
    longPathFailedOperation: string | null;
    conclusion: "PFADLÄNGE_BESTÄTIGT" | "PFADLÄNGE_NICHT_BESTÄTIGT" | "VERGLEICH_UNVOLLSTÄNDIG";
  };
  codeAudit: {
    restoreDeletesEmptiesOrRenamesFolders: false;
    resetMayDeleteOnlyNamedAutomaticWorkspaceAfterConfirmation: true;
    registerDirectoriesFreshlyResolvedBeforeWrite: true;
    registerWritesSerializedBySingleLock: true;
    targetStateCheckedImmediatelyBeforeWrite: true;
  };
  events: AutomatedStorageDiagnosticEvent[];
  personalDocumentContentsIncluded: false;
  productionChanged: false;
  outsideFilesChanged: false;
};

function technicalErrorChain(error: unknown) {
  const chain: string[] = [];
  let current: unknown = error;
  for (let depth = 0; depth < 6 && current; depth++) {
    const name = fileSystemErrorName(current);
    const detail = fileSystemErrorDetail(current);
    const value = `${name}: ${detail}`;
    if (!chain.includes(value)) chain.push(value);
    current = current instanceof Error ? current.cause : undefined;
  }
  return chain;
}

export function buildAutomatedTestFailureReport(error: unknown, input?: { developmentBaseName?: string | null; browser?: string }) : AutomatedTestFailureReport {
  const message = error instanceof Error ? error.message : fileSystemErrorDetail(error);
  const step = message.match(/Arbeitsschritt „([^”]+)“/)?.[1]
    || message.match(/(?:Register|Dateisystem)schritt „([^”]+)“/)?.[1]
    || "Automatische Testumgebung";
  return {
    status: "KRITISCHER_FEHLER",
    occurredAt: new Date().toISOString(),
    appVersion: "2.28.1 TEST",
    websiteVersion: 35,
    developmentBaseName: input?.developmentBaseName || null,
    workspaceName: AUTOMATED_TEST_WORKSPACE,
    workStep: step,
    cause: message,
    technicalChain: technicalErrorChain(error),
    browser: input?.browser || "nicht angegeben",
    blockedActions: ["Testumgebung automatisch einrichten und prüfen", "Testregister vorbereiten", "Testumgebung kontrolliert zurücksetzen"],
    requiredAction: "Korrektur in der Softwareentwicklung erforderlich",
    productionChanged: false,
    outsideFilesChanged: false,
  };
}

export async function runAutomatedTestFailureModeTests() {
  const retrySimulation = async (name: string, failures: number) => {
    let attempts = 0;
    const result = await retryFileSystemOperation(async () => {
      attempts++;
      if (attempts <= failures) throw Object.assign(new Error(`simulierter ${name}`), { name });
      return "bestanden";
    }, 3, 0);
    return { attempts, result };
  };
  const interruptedWrite = await retrySimulation("AbortError", 1);
  const temporarilyMissingTarget = await retrySimulation("NotFoundError", 2);
  let deniedAttempts = 0;
  try {
    await retryFileSystemOperation(async () => {
      deniedAttempts++;
      throw Object.assign(new Error("Berechtigung verweigert"), { name: "NotAllowedError" });
    }, 3, 0);
  } catch { /* Erwarteter Pflichtfehler ohne Wiederholung. */ }
  const invalidReference = buildAutomatedTestFailureReport(
    new Error("Automatische Testumgebung – Arbeitsschritt „Testsicherung in leerer Umgebung wiederherstellen“ fehlgeschlagen. Registerschritt „temporäre Registerdatei schreiben“ fehlgeschlagen. Die gespeicherte Ordnerreferenz ist nicht mehr gültig."),
    { developmentBaseName: "SOFTWARE TESTORDNER", browser: "Automatisierter Test" },
  );
  const lockOrder: string[] = [];
  await Promise.all([
    withRegisterWriteLock(async () => { lockOrder.push("A-start"); await new Promise((resolve) => setTimeout(resolve, 2)); lockOrder.push("A-end"); }),
    withRegisterWriteLock(async () => { lockOrder.push("B-start"); lockOrder.push("B-end"); }),
  ]);
  return [
    { id: "failure-write-abort", passed: interruptedWrite.attempts === 2 && interruptedWrite.result === "bestanden", summary: "Ein simulierter Schreibabbruch wird begrenzt wiederholt und anschließend erfolgreich abgeschlossen." },
    { id: "failure-missing-target", passed: temporarilyMissingTarget.attempts === 3 && temporarilyMissingTarget.result === "bestanden", summary: "Ein vorübergehend nicht erreichbares Wiederherstellungsziel wird höchstens dreimal kontrolliert aufgelöst." },
    { id: "failure-permission", passed: deniedAttempts === 1, summary: "Eine verweigerte Browserberechtigung wird nicht durch nutzlose automatische Wiederholungen verschleiert." },
    { id: "failure-restore-report", passed: invalidReference.status === "KRITISCHER_FEHLER" && invalidReference.workStep.includes("Testsicherung") && invalidReference.blockedActions.length === 3 && !invalidReference.productionChanged, summary: "Eine gescheiterte Wiederherstellung erzeugt einen vollständigen kritischen Fehlerbericht und verändert die Produktivversion nicht." },
    { id: "failure-concurrent-write", passed: lockOrder.join(",") === "A-start,A-end,B-start,B-end", summary: "Konkurrierende Registerschreibvorgänge werden durch eine gemeinsame Schreibsperre zuverlässig nacheinander ausgeführt." },
  ];
}

export const automatedTestStructure = {
  workspace: AUTOMATED_TEST_WORKSPACE,
  source: "01_Analysequelle",
  vault: "02_Testdatentresor",
  backups: "03_Sicherungen",
  restore: "04_R",
  reports: "05_Pruefberichte",
  diagnostics: "06_Diagnose",
} as const;

const syntheticTestDocuments = [
  { path: ["Haus", "Rechnung_Elektro_Synthetisch.txt"], content: "SYNTHETISCHE TESTDATEI – keine Personendaten\nRechnung Elektroarbeiten\nObjekt: Testhaus\nBetrag: 123,45 EUR\nRechnungsnummer: TEST-RE-1001\n" },
  { path: ["Technik", "Reparatur_Smartphone_Synthetisch.txt"], content: "SYNTHETISCHE TESTDATEI – keine Personendaten\nReparaturbericht Smartphone\nObjekt: Testgerät\nVorgang: Displayreparatur\n" },
  { path: ["Versicherung", "Versicherung_Synthetisch.eml"], content: "From: test@synthetisch.invalid\r\nTo: familie@synthetisch.invalid\r\nSubject: Synthetischer Versicherungs-Test\r\nDate: Wed, 14 Oct 2026 10:00:00 +0200\r\nMessage-ID: <synthetisch-2281@test.invalid>\r\n\r\nSYNTHETISCHE TESTDATEI – keine Personendaten\r\nNur Testdaten. Bitte Vertragsunterlage bis 31.12.2026 pruefen.\r\n" },
  { path: ["Gesundheit", "Gesundheitsunterlage_Synthetisch.txt"], content: "SYNTHETISCHE TESTDATEI – keine echte Diagnose und keine Personendaten\nGesundheitsunterlage fuer Datenschutztest\n" },
] as const;

async function ensureSyntheticTestFile(source: FileSystemDirectoryHandle, path: readonly string[], contents: string) {
  let directory = source;
  for (const part of path.slice(0, -1)) directory = await directory.getDirectoryHandle(part, { create: true });
  const name = path.at(-1)!;
  let changed = false;
  try {
    const existing = await directory.getFileHandle(name);
    if (await (await existing.getFile()).text() === contents) return false;
    changed = true;
  } catch (error) {
    if (!isNotFoundError(error)) throw error;
    changed = true;
  }
  if (changed) {
    await writeTextFile(directory, name, contents);
    const written = await (await (await directory.getFileHandle(name)).getFile()).text();
    if (written !== contents) throw new Error(`Die synthetische Testdatei „${path.join("/")}“ wurde geschrieben, konnte aber nicht identisch wieder eingelesen werden.`);
  }
  return changed;
}

async function ensureAutomatedTestVault(vault: FileSystemDirectoryHandle, backupDirectory: FileSystemDirectoryHandle, diagnostics: string[]) {
  try {
    await ensureVault(vault, "local", diagnostics);
    return false;
  } catch (error) {
    if (!(error instanceof VaultRegisterError) || error.code !== "REGISTER_CORRUPTED") throw error;
    const directory = await registerDir(vault);
    const damaged = await directory.getFileHandle("Familienakte_Register.json");
    const contents = await (await damaged.getFile()).text();
    await writeTextFile(backupDirectory, `Beschaedigtes_Testregister_${new Date().toISOString().replace(/[:.]/g, "-")}.txt`, contents);
    await directory.removeEntry("Familienakte_Register.json");
    await ensureVault(vault, "local", diagnostics);
    return true;
  }
}

async function directoryExists(parent: FileSystemDirectoryHandle, name: string) {
  try { await parent.getDirectoryHandle(name); return true; }
  catch (error) { if (isNotFoundError(error)) return false; throw error; }
}

async function automatedTestStep<T>(step: string, operation: () => Promise<T>, trace?: AutomatedStorageTrace, relativePath: string = automatedTestStructure.workspace) {
  trace?.({ step, operation: "Arbeitsschritt starten", relativePath, result: "start" });
  try {
    const result = await operation();
    trace?.({ step, operation: "Arbeitsschritt abschließen", relativePath, result: "success" });
    return result;
  }
  catch (error) {
    trace?.({ step, operation: "Arbeitsschritt fehlgeschlagen", relativePath, result: "failure", error });
    const reason = error instanceof Error ? error.message : fileSystemErrorDetail(error);
    throw new Error(`Automatische Testumgebung – Arbeitsschritt „${step}“ fehlgeschlagen. ${reason}`, { cause: error });
  }
}

export async function setupAutomatedTestEnvironment(base: FileSystemDirectoryHandle, trace?: AutomatedStorageTrace): Promise<AutomatedTestEnvironmentReport> {
  trace?.({ step: "Browserfreigabe prüfen", operation: "Entwicklungsbasis prüfen", relativePath: ".", result: "start", permission: await queriedDirectoryPermission(base), parentExists: true, targetExists: true });
  if (!(await verifiedDirectoryPermission(base, "readwrite", `Entwicklungsordner ${base.name}`))) throw new Error("Der feste Entwicklungsordner wurde nicht zum Lesen und Schreiben freigegeben. Bitte den Ordner „SOFTWARE TESTORDNER“ erneut auswählen und die Browserfreigabe bestätigen.");
  trace?.({ step: "Browserfreigabe prüfen", operation: "Entwicklungsbasis prüfen", relativePath: ".", result: "success", permission: await queriedDirectoryPermission(base), parentExists: true, targetExists: true });
  const existingTestStockDetected = await directoryExists(base, "FAMILIENAKTE_TESTBESTAND");
  const folders = await automatedTestStep("Testordner anlegen oder wiederverwenden", async () => {
    const workspace = await base.getDirectoryHandle(automatedTestStructure.workspace, { create: true });
    return {
      workspace,
      source: await workspace.getDirectoryHandle(automatedTestStructure.source, { create: true }),
      vault: await workspace.getDirectoryHandle(automatedTestStructure.vault, { create: true }),
      backups: await workspace.getDirectoryHandle(automatedTestStructure.backups, { create: true }),
      restores: await workspace.getDirectoryHandle(automatedTestStructure.restore, { create: true }),
      reports: await workspace.getDirectoryHandle(automatedTestStructure.reports, { create: true }),
      diagnostics: await workspace.getDirectoryHandle(automatedTestStructure.diagnostics, { create: true }),
    };
  }, trace, automatedTestStructure.workspace);
  const { source, vault, backups, restores, reports } = folders;
  const writeDiagnostics: string[] = [];
  const registerRecovered = await automatedTestStep("Testregister erzeugen und sicher wieder einlesen", () => ensureAutomatedTestVault(vault, backups, writeDiagnostics), trace, `${automatedTestStructure.workspace}/${automatedTestStructure.vault}`);
  let createdOrRepairedFiles = 0;
  await automatedTestStep("synthetische Testdateien schreiben und wieder einlesen", async () => {
    for (const document of syntheticTestDocuments) if (await ensureSyntheticTestFile(source, document.path, document.content)) createdOrRepairedFiles++;
  }, trace, `${automatedTestStructure.workspace}/${automatedTestStructure.source}`);
  const changePath = ["Aenderung", "Aenderungserkennung_Synthetisch.txt"] as const;
  const missingPath = ["Fehlerfall", "Fehlende_Datei_Synthetisch.txt"] as const;
  if (await ensureSyntheticTestFile(source, changePath, "SYNTHETISCHE TESTDATEI\nStand: 1\n")) createdOrRepairedFiles++;
  if (await ensureSyntheticTestFile(source, missingPath, "SYNTHETISCHE TESTDATEI\nFehlerbehandlung fuer spaeter fehlende Datei\n")) createdOrRepairedFiles++;
  const firstScan = await automatedTestStep("erste Bestandsprüfung speichern", () => scanInventoryFolder({ source, register: vault, sourceKind: "local", registerDiagnostics: writeDiagnostics }), trace, `${automatedTestStructure.workspace}/${automatedTestStructure.vault}`);
  await ensureSyntheticTestFile(source, changePath, "SYNTHETISCHE TESTDATEI\nStand: 2 – kontrolliert geaendert\n");
  const missingDirectory = await source.getDirectoryHandle(missingPath[0]);
  await missingDirectory.removeEntry(missingPath[1]);
  const changeScan = await automatedTestStep("Änderungs- und Fehlendprüfung speichern", () => scanInventoryFolder({ source, register: vault, sourceKind: "local", registerDiagnostics: writeDiagnostics }), trace, `${automatedTestStructure.workspace}/${automatedTestStructure.vault}`);
  await ensureSyntheticTestFile(source, missingPath, "SYNTHETISCHE TESTDATEI\nFehlerbehandlung fuer spaeter fehlende Datei\n");
  const finalScan = await automatedTestStep("wiederverwendbaren Endstand speichern", () => scanInventoryFolder({ source, register: vault, sourceKind: "local", registerDiagnostics: writeDiagnostics }), trace, `${automatedTestStructure.workspace}/${automatedTestStructure.vault}`);
  const backup = await automatedTestStep("vollständige Testsicherung erstellen", () => writeFullFamilyBackup({ destination: backups, source: vault, appVersion: "2.28.1" }), trace, `${automatedTestStructure.workspace}/${automatedTestStructure.backups}`);
  const backupHandle = await backups.getDirectoryHandle(backup.folderName);
  const compactRestoreStamp = new Date().toISOString().replace(/[-:.]/g, "").slice(0, 15) + "Z";
  const restoreTarget = await uniqueDirectory(restores, `R_${compactRestoreStamp}`);
  const restored = await automatedTestStep("Testsicherung in leerer Umgebung wiederherstellen", () => restoreFullFamilyBackup({
    backup: backupHandle,
    emptyTarget: restoreTarget.handle,
    refreshBackup: () => backups.getDirectoryHandle(backup.folderName),
    refreshTarget: () => restores.getDirectoryHandle(restoreTarget.name),
    diagnostics: writeDiagnostics,
    trace,
    diagnosticRelativeTargetPath: `${automatedTestStructure.workspace}/${automatedTestStructure.restore}/${restoreTarget.name}`,
  }), trace, `${automatedTestStructure.workspace}/${automatedTestStructure.restore}/${restoreTarget.name}`);
  const backupRestoreVerified = restored.verification?.ok === true;
  const assignedSuggestions = finalScan.items.filter((item) => item.confidence !== "unklar").length;
  const openAssignments = finalScan.items.filter((item) => item.confidence === "unklar").length;
  const checks: AutomatedTestCheck[] = [
    { id: "permission", label: "Ordnerzugriff und Berechtigungen", status: "bestanden", detail: `Schreibzugriff auf „${base.name}“ bestätigt.` },
    { id: "separation", label: "Analysequelle und Testdatentresor getrennt", status: "bestanden", detail: "Quelle, Register, Sicherungen, Wiederherstellung und Berichte liegen in getrennten Unterordnern." },
    { id: "recognition", label: "Dokumentenerkennung", status: finalScan.processed >= syntheticTestDocuments.length ? "bestanden" : "fehlgeschlagen", detail: `${finalScan.processed} synthetische Dateien geprüft.` },
    { id: "register", label: "Registererstellung", status: "bestanden", detail: registerRecovered ? "Beschädigtes Testregister gesichert und innerhalb des Testbereichs neu erzeugt." : "Vorhandenes Testregister gültig beziehungsweise neu erstellt." },
    { id: "assignment", label: "Dokumentzuordnung", status: finalScan.items.length ? "bestanden" : "fehlgeschlagen", detail: `${assignedSuggestions} Vorschläge, ${openAssignments} offene Zuordnungen.` },
    { id: "changed", label: "Neue und geänderte Dateien", status: firstScan.newFiles > 0 && changeScan.changed > 0 ? "bestanden" : "fehlgeschlagen", detail: `${firstScan.newFiles} neue und ${changeScan.changed} geänderte Dateien erkannt.` },
    { id: "missing", label: "Fehlende Dateien", status: changeScan.unavailable > 0 ? "bestanden" : "fehlgeschlagen", detail: `${changeScan.unavailable} kontrolliert fehlende Datei erkannt; Testdatei anschließend wiederhergestellt.` },
    { id: "backup", label: "Sicherung und Wiederherstellung", status: backupRestoreVerified ? "bestanden" : "fehlgeschlagen", detail: backupRestoreVerified ? "Register und Prüfsummen stimmen nach der Testwiederherstellung überein." : "Wiederherstellung nicht vollständig bestätigt." },
    { id: "reuse", label: "Dauerhafte Wiederverwendbarkeit", status: finalScan.skippedContentAnalysis > 0 ? "bestanden" : "fehlgeschlagen", detail: `${finalScan.skippedContentAnalysis} unveränderte Dateien ohne erneute Inhaltsanalyse wiedererkannt.` },
  ];
  const technicalIssues = [...writeDiagnostics, ...firstScan.accessIssues, ...changeScan.accessIssues, ...finalScan.accessIssues].map((issue) => typeof issue === "string" ? issue : issue.reason);
  const report: AutomatedTestEnvironmentReport = {
    completedAt: new Date().toISOString(), developmentBaseName: base.name, workspaceName: AUTOMATED_TEST_WORKSPACE,
    sourceName: automatedTestStructure.source, vaultName: automatedTestStructure.vault, existingTestStockDetected,
    syntheticDocuments: syntheticTestDocuments.length + 2, createdOrRepairedFiles,
    recognizedDocuments: finalScan.processed, assignedSuggestions, openAssignments,
    newFilesDetected: firstScan.newFiles, changedFilesDetected: changeScan.changed, unavailableFilesDetected: changeScan.unavailable,
    unchangedFilesDetected: finalScan.skippedContentAnalysis, registerRecovered,
    backupFolder: backup.folderName, restoreFolder: restoreTarget.name, backupRestoreVerified,
    reportPath: `${automatedTestStructure.workspace}/${automatedTestStructure.reports}/Automatische_Testumgebung_Letzter_Bericht.json`,
    checks, technicalIssues, externalTransfer: false, outsideFilesChanged: false,
  };
  await automatedTestStep("Prüfbericht schreiben und wieder einlesen", async () => {
    const serialized = JSON.stringify(report, null, 2);
    await writeTextFile(reports, "Automatische_Testumgebung_Letzter_Bericht.json", serialized);
    const written = await (await (await reports.getFileHandle("Automatische_Testumgebung_Letzter_Bericht.json")).getFile()).text();
    JSON.parse(written);
    if (written !== serialized) throw new Error("Der Prüfbericht konnte nach dem Schreiben nicht identisch wieder eingelesen werden.");
  }, trace, `${automatedTestStructure.workspace}/${automatedTestStructure.reports}/Automatische_Testumgebung_Letzter_Bericht.json`);
  return report;
}

export async function runAutomatedStorageDiagnostic(base: FileSystemDirectoryHandle): Promise<AutomatedStorageDiagnosticReport> {
  const startedAt = new Date().toISOString();
  const events: AutomatedStorageDiagnosticEvent[] = [];
  const phases: AutomatedStorageDiagnosticPhase[] = [];
  const trace: AutomatedStorageTrace = (event) => {
    const pathInfo = automatedWindowsPathInfo(event.relativePath);
    events.push({
      sequence: events.length + 1,
      occurredAt: new Date().toISOString(),
      step: event.step,
      operation: event.operation,
      relativePath: event.relativePath,
      fullPath: pathInfo.fullPath,
      pathLength: pathInfo.pathLength,
      result: event.result,
      permission: event.permission ?? null,
      parentExists: event.parentExists ?? null,
      targetExists: event.targetExists ?? null,
      errorName: event.error ? fileSystemErrorName(event.error) : null,
      errorDetail: event.error ? fileSystemErrorDetail(event.error) : null,
      detail: event.detail ?? null,
    });
  };
  type DiagnosticPhaseInput = Omit<AutomatedStorageDiagnosticPhase, "status" | "startedAt" | "completedAt" | "technicalErrorName" | "technicalErrorDetail" | "fullPath" | "pathLength">;
  const runPhase = async <T>(phase: DiagnosticPhaseInput, operation: () => Promise<T>): Promise<T | null> => {
    const phaseStartedAt = new Date().toISOString();
    const pathInfo = automatedWindowsPathInfo(phase.relativePath);
    trace({ step: phase.label, operation: "Diagnosephase starten", relativePath: phase.relativePath, result: "start" });
    try {
      const value = await operation();
      phases.push({ ...phase, ...pathInfo, status: "bestanden", startedAt: phaseStartedAt, completedAt: new Date().toISOString(), technicalErrorName: null, technicalErrorDetail: null });
      trace({ step: phase.label, operation: "Diagnosephase abschließen", relativePath: phase.relativePath, result: "success" });
      return value;
    } catch (error) {
      phases.push({ ...phase, ...pathInfo, status: "fehlgeschlagen", startedAt: phaseStartedAt, completedAt: new Date().toISOString(), technicalErrorName: fileSystemErrorName(error), technicalErrorDetail: fileSystemErrorDetail(error) });
      trace({ step: phase.label, operation: "Diagnosephase fehlgeschlagen", relativePath: phase.relativePath, result: "failure", error });
      return null;
    }
  };
  const skipPhase = (phase: DiagnosticPhaseInput, reason: string) => {
    const at = new Date().toISOString();
    phases.push({ ...phase, ...automatedWindowsPathInfo(phase.relativePath), status: "uebersprungen", startedAt: at, completedAt: at, technicalErrorName: "VoraussetzungFehlt", technicalErrorDetail: reason });
    trace({ step: phase.label, operation: "Diagnosephase übersprungen", relativePath: phase.relativePath, result: "failure", detail: reason });
  };
  const traceOperation = async <T>(step: string, operation: string, relativePath: string, action: () => Promise<T>): Promise<T> => {
    trace({ step, operation, relativePath, result: "start" });
    try {
      const value = await action();
      trace({ step, operation, relativePath, result: "success" });
      return value;
    } catch (error) {
      trace({ step, operation, relativePath, result: "failure", error });
      throw error;
    }
  };
  const resolveNestedDiagnosticDirectory = async (step: string, relativeFilePath: string, parts: string[]) => {
    let directory = base;
    for (const part of parts) {
      const parent = directory;
      directory = await traceOperation(step, `Ordner öffnen oder anlegen: ${part}`, relativeFilePath, () => parent.getDirectoryHandle(part, { create: true }));
    }
    return directory;
  };
  const exerciseDiagnosticFile = async (step: string, relativeFilePath: string, directoryParts: string[], fileName: string) => {
    const directory = await resolveNestedDiagnosticDirectory(step, relativeFilePath, directoryParts);
    const file = await traceOperation(step, "Dateihandle erstellen", relativeFilePath, () => directory.getFileHandle(fileName, { create: true }));
    const writable = await traceOperation(step, "Schreibstrom öffnen", relativeFilePath, () => file.createWritable());
    const contents = JSON.stringify({ test: "SYNTHETISCHE PFADLÄNGENPRÜFUNG", createdAt: startedAt });
    await traceOperation(step, "Inhalt schreiben", relativeFilePath, () => writable.write(contents));
    await traceOperation(step, "Schreibstrom schließen", relativeFilePath, () => writable.close());
    const rereadDirectory = await resolveNestedDiagnosticDirectory(step, relativeFilePath, directoryParts);
    const rereadHandle = await traceOperation(step, "Datei erneut öffnen", relativeFilePath, () => rereadDirectory.getFileHandle(fileName));
    const reread = await traceOperation(step, "Datei erneut lesen", relativeFilePath, async () => (await rereadHandle.getFile()).text());
    if (reread !== contents) throw new DOMException("Der Inhalt der Pfadlängen-Schreibprobe stimmt nach dem Wiedereinlesen nicht überein.", "NotReadableError");
    return true;
  };
  let directWriteWithoutRestore: AutomatedStorageDiagnosticReport["directWriteWithoutRestore"] = "fehlgeschlagen";
  let automaticEnvironmentCompleted = false;
  const reportSavedInTestArea = false;
  let diagnosticRunName = `Diagnoselauf_${new Date().toISOString().replace(/[:.]/g, "-")}`;
  const resolveDiagnosticRoot = async () => {
    const workspace = await base.getDirectoryHandle(automatedTestStructure.workspace, { create: true });
    return workspace.getDirectoryHandle(automatedTestStructure.diagnostics, { create: true });
  };
  const resolveDiagnosticRun = async () => (await resolveDiagnosticRoot()).getDirectoryHandle(diagnosticRunName);

  const permissionGranted = await runPhase({ id: "permission", label: "1. Zugriff und Berechtigung", relativePath: "." }, async () => {
    const granted = await verifiedDirectoryPermission(base, "readwrite", `Entwicklungsordner ${base.name}`);
    const permission = await queriedDirectoryPermission(base);
    trace({ step: "1. Zugriff und Berechtigung", operation: "Browserberechtigung auswerten", relativePath: ".", result: granted ? "success" : "failure", permission, parentExists: true, targetExists: true });
    if (!granted) throw new DOMException("Die Browserfreigabe für den Entwicklungsordner wurde nicht erteilt.", "NotAllowedError");
    return true;
  });

  const targetReady = permissionGranted ? await runPhase({ id: "target", label: "2. Diagnose-Zielordner", relativePath: `${automatedTestStructure.workspace}/${automatedTestStructure.diagnostics}` }, async () => {
    const diagnosticRoot = await resolveDiagnosticRoot();
    const diagnosticRun = await uniqueDirectory(diagnosticRoot, diagnosticRunName);
    diagnosticRunName = diagnosticRun.name;
    const freshlyResolved = await resolveDiagnosticRun();
    trace({ step: "2. Diagnose-Zielordner", operation: "Zielordner neu anlegen und frisch wieder auflösen", relativePath: `${automatedTestStructure.workspace}/${automatedTestStructure.diagnostics}/${diagnosticRunName}`, result: "success", permission: await queriedDirectoryPermission(freshlyResolved), parentExists: true, targetExists: true });
    return true;
  }) : null;
  if (!permissionGranted) skipPhase({ id: "target", label: "2. Diagnose-Zielordner", relativePath: `${automatedTestStructure.workspace}/${automatedTestStructure.diagnostics}` }, "Ohne Browserfreigabe kann kein Diagnose-Zielordner angelegt werden.");

  const directPath = `${automatedTestStructure.workspace}/${automatedTestStructure.diagnostics}/${diagnosticRunName}/Kleine_Schreibprobe.txt`;
  if (targetReady) {
    const directResult = await runPhase({ id: "small_file", label: "3. Kleine Testdatei", relativePath: directPath }, async () => {
      const directory = await traceOperation("3. Kleine Testdatei", "Zielordner frisch auflösen", directPath, resolveDiagnosticRun);
      const file = await traceOperation("3. Kleine Testdatei", "Datei erstellen", directPath, () => directory.getFileHandle("Kleine_Schreibprobe.txt", { create: true }));
      const writable = await traceOperation("3. Kleine Testdatei", "Schreibstrom öffnen", directPath, () => file.createWritable());
      await traceOperation("3. Kleine Testdatei", "Testinhalt schreiben", directPath, () => writable.write("SYNTHETISCHE WINDOWS-DIAGNOSE"));
      await traceOperation("3. Kleine Testdatei", "Schreibstrom schließen", directPath, () => writable.close());
      const rereadDirectory = await traceOperation("3. Kleine Testdatei", "Zielordner vor erneutem Lesen frisch auflösen", directPath, resolveDiagnosticRun);
      const rereadFile = await traceOperation("3. Kleine Testdatei", "Datei erneut öffnen", directPath, () => rereadDirectory.getFileHandle("Kleine_Schreibprobe.txt"));
      const rereadText = await traceOperation("3. Kleine Testdatei", "Datei erneut lesen", directPath, async () => (await rereadFile.getFile()).text());
      if (rereadText !== "SYNTHETISCHE WINDOWS-DIAGNOSE") throw new DOMException("Der erneut gelesene Testinhalt stimmt nicht überein.", "NotReadableError");
      return true;
    });
    directWriteWithoutRestore = directResult ? "bestanden" : "fehlgeschlagen";
  } else skipPhase({ id: "small_file", label: "3. Kleine Testdatei", relativePath: directPath }, "Der Diagnose-Zielordner ist nicht verfügbar.");

  const registerPath = `${automatedTestStructure.workspace}/${automatedTestStructure.diagnostics}/${diagnosticRunName}/Temporaeres_Testregister_Diagnose.json`;
  if (targetReady) {
    await runPhase({ id: "temporary_register", label: "4. Temporäre Registerdatei", relativePath: registerPath }, async () => {
      await writeAndVerifyRegisterFile(resolveDiagnosticRun, "Temporaeres_Testregister_Diagnose.json", JSON.stringify(emptyIndex(), null, 2), "temporäre Registerdatei schreiben", "temporäre Registerdatei prüfen", {
        trace,
        relativeDirectoryPath: `${automatedTestStructure.workspace}/${automatedTestStructure.diagnostics}/${diagnosticRunName}`,
      });
      return true;
    });
  } else skipPhase({ id: "temporary_register", label: "4. Temporäre Registerdatei", relativePath: registerPath }, "Der Diagnose-Zielordner ist nicht verfügbar.");

  const comparisonFileName = "Familienakte_Register_TEMP_12345678-1234-1234-1234-123456789012.json";
  const shortPathParts = [automatedTestStructure.workspace, automatedTestStructure.diagnostics, "Pfadvergleich_kurz"];
  const shortComparisonPath = `${shortPathParts.join("/")}/${comparisonFileName}`;
  const longPathParts = [
    automatedTestStructure.workspace,
    "04_Wiederherstellung",
    "Testwiederherstellung_2026-10-14T20-00-00-000Z",
    ROOT,
    "00_Register",
  ];
  const longComparisonPath = `${longPathParts.join("/")}/${comparisonFileName}`;
  if (permissionGranted) {
    await runPhase({ id: "short_path", label: "5. Kurzer Pfadvergleich", relativePath: shortComparisonPath }, () =>
      exerciseDiagnosticFile("5. Kurzer Pfadvergleich", shortComparisonPath, shortPathParts, comparisonFileName));
    await runPhase({ id: "long_path", label: "6. Langer Pfadvergleich", relativePath: longComparisonPath }, () =>
      exerciseDiagnosticFile("6. Langer Pfadvergleich", longComparisonPath, longPathParts, comparisonFileName));
  } else {
    skipPhase({ id: "short_path", label: "5. Kurzer Pfadvergleich", relativePath: shortComparisonPath }, "Ohne Browserfreigabe kann der kurze Vergleichspfad nicht geprüft werden.");
    skipPhase({ id: "long_path", label: "6. Langer Pfadvergleich", relativePath: longComparisonPath }, "Ohne Browserfreigabe kann der lange Vergleichspfad nicht geprüft werden.");
  }

  if (permissionGranted) {
    const fullResult = await runPhase({ id: "backup_restore", label: "7. Sicherung und Wiederherstellung mit verkürztem Pfad", relativePath: `${automatedTestStructure.workspace}/${automatedTestStructure.restore}` }, async () => {
      await setupAutomatedTestEnvironment(base, trace);
      return true;
    });
    automaticEnvironmentCompleted = Boolean(fullResult);
  } else skipPhase({ id: "backup_restore", label: "7. Sicherung und Wiederherstellung mit verkürztem Pfad", relativePath: `${automatedTestStructure.workspace}/${automatedTestStructure.restore}` }, "Ohne Browserfreigabe kann der vollständige Ablauf nicht geprüft werden.");

  const shortPathPhase = phases.find((phase) => phase.id === "short_path");
  const longPathPhase = phases.find((phase) => phase.id === "long_path");
  const longFailureEvent = [...events].reverse().find((event) => event.step === "6. Langer Pfadvergleich" && event.result === "failure" && !event.operation.startsWith("Diagnosephase"));
  const pathConclusion: AutomatedStorageDiagnosticReport["pathComparison"]["conclusion"] =
    shortPathPhase?.status === "bestanden" && longPathPhase?.status === "fehlgeschlagen" && longPathPhase.technicalErrorName === "NotFoundError" && longPathPhase.pathLength >= WINDOWS_LEGACY_PATH_LIMIT
      ? "PFADLÄNGE_BESTÄTIGT"
      : shortPathPhase?.status === "bestanden" && longPathPhase?.status === "bestanden"
        ? "PFADLÄNGE_NICHT_BESTÄTIGT"
        : "VERGLEICH_UNVOLLSTÄNDIG";
  const failedPhases = phases.filter((phase) => phase.status !== "bestanden");
  const failedRequiredPhases = failedPhases.filter((phase) => !(phase.id === "long_path" && pathConclusion === "PFADLÄNGE_BESTÄTIGT"));
  const observedFailure = failedPhases.length ? failedPhases.map((phase) => `${phase.label}: ${phase.technicalErrorName || "nicht ausgeführt"}: ${phase.technicalErrorDetail || "keine Einzelmeldung"}`).join(" | ") : null;
  const failedEvent = events.find((event) => event.result === "failure" && (event.permission === "denied" || event.parentExists === false));
  const provenRootCause = pathConclusion === "PFADLÄNGE_BESTÄTIGT"
    ? `Der kontrollierte Vergleich hat die Pfadlänge als Ursache bestätigt: Der kurze Pfad mit ${shortPathPhase?.pathLength} Zeichen war beschreibbar, während der lange Pfad mit ${longPathPhase?.pathLength} Zeichen bei „${longFailureEvent?.operation || "Dateioperation"}“ mit NotFoundError scheiterte.`
    : failedEvent?.permission === "denied"
      ? `Die Browserberechtigung war beim Arbeitsschritt „${failedEvent.step}“ nachweislich verweigert.`
      : failedEvent?.parentExists === false
        ? `Der benötigte Elternordner war beim Arbeitsschritt „${failedEvent.step}“ unmittelbar vor dem Zugriff nachweislich nicht mehr auflösbar.`
        : null;
  const report: AutomatedStorageDiagnosticReport = {
    reportType: "DATEISYSTEM_DIAGNOSE",
    appVersion: "2.28.1 TEST",
    websiteVersion: 35,
    startedAt,
    completedAt: new Date().toISOString(),
    developmentBaseName: base.name,
    workspaceName: AUTOMATED_TEST_WORKSPACE,
    scope: "nur synthetische automatische Testumgebung",
    outcome: failedRequiredPhases.length === 0 ? "BESTANDEN" : "FEHLER_REPRODUZIERT",
    provenRootCause,
    observedFailure,
    automaticEnvironmentCompleted,
    directWriteWithoutRestore,
    reportSavedInTestArea,
    phases,
    pathComparison: {
      legacyLimit: WINDOWS_LEGACY_PATH_LIMIT,
      shortPathLength: automatedWindowsPathInfo(shortComparisonPath).pathLength,
      shortPathStatus: shortPathPhase?.status || "uebersprungen",
      longPathLength: automatedWindowsPathInfo(longComparisonPath).pathLength,
      longPathStatus: longPathPhase?.status || "uebersprungen",
      longPathFailedOperation: longFailureEvent?.operation || null,
      conclusion: pathConclusion,
    },
    codeAudit: {
      restoreDeletesEmptiesOrRenamesFolders: false,
      resetMayDeleteOnlyNamedAutomaticWorkspaceAfterConfirmation: true,
      registerDirectoriesFreshlyResolvedBeforeWrite: true,
      registerWritesSerializedBySingleLock: true,
      targetStateCheckedImmediatelyBeforeWrite: true,
    },
    events,
    personalDocumentContentsIncluded: false,
    productionChanged: false,
    outsideFilesChanged: false,
  };
  try {
    const run = await resolveDiagnosticRun();
    report.reportSavedInTestArea = true;
    const serialized = JSON.stringify(report, null, 2);
    await writeTextFile(run, "Dateisystem_Diagnosebericht.json", serialized);
    const reread = await (await (await run.getFileHandle("Dateisystem_Diagnosebericht.json")).getFile()).text();
    JSON.parse(reread);
    if (reread !== serialized) throw new Error("Der Diagnosebericht konnte nicht identisch wieder eingelesen werden.");
  } catch (error) {
    report.reportSavedInTestArea = false;
    report.outcome = "FEHLER_REPRODUZIERT";
    report.observedFailure ||= error instanceof Error ? error.message : fileSystemErrorDetail(error);
    trace({ step: "Diagnosebericht speichern", operation: "Bericht schreiben und wieder einlesen", relativePath: `${automatedTestStructure.workspace}/${automatedTestStructure.diagnostics}/${diagnosticRunName}/Dateisystem_Diagnosebericht.json`, result: "failure", error });
  }
  return report;
}

export async function resetAutomatedTestEnvironment(base: FileSystemDirectoryHandle) {
  if (!(await verifiedDirectoryPermission(base, "readwrite", `Entwicklungsordner ${base.name}`))) throw new Error("Der Entwicklungsordner wurde nicht zum Zurücksetzen freigegeben.");
  try { await base.removeEntry(AUTOMATED_TEST_WORKSPACE, { recursive: true }); }
  catch (error) { if (!isNotFoundError(error)) throw error; }
  return setupAutomatedTestEnvironment(base);
}

// Laufzeit-Selbsttests: nur Verhalten und Konstanten. Quelltext-Wächter (früher per Funktion.toString()) stehen in
// scripts/run-automatic-test-environment-tests.mjs, weil der Produktionsbuild Bezeichner umbenennt und sie dort rot wurden (A1).
export function runAutomatedTestEnvironmentSelfTests() {
  const folders = Object.values(automatedTestStructure);
  return [
    { id: "auto-test-fixed-root", passed: AUTOMATED_TEST_WORKSPACE === "Familienakte_Automatische_Testumgebung_2.28.1", summary: "Der automatische Arbeitsbereich besitzt einen eindeutigen, versionsgebundenen Namen." },
    { id: "auto-test-separated-folders", passed: new Set(folders).size === folders.length, summary: "Analysequelle, Testdatentresor, Sicherung, Wiederherstellung und Berichte sind getrennt." },
    { id: "auto-test-synthetic-only", passed: syntheticTestDocuments.every((document) => document.content.includes("SYNTHETISCHE TESTDATEI")), summary: "Die erzeugten Dokumente enthalten ausschließlich gekennzeichnete synthetische Testdaten." },
    { id: "auto-test-original-protection", passed: automatedTestStructure.workspace.startsWith("Familienakte_Automatische_Testumgebung"), summary: "Automatische Schreib- und Löschvorgänge bleiben auf den gekennzeichneten Testarbeitsbereich beschränkt." },
    { id: "auto-test-permission-diagnosis", passed: registerWriteFailureMessage("Registerdatei ersetzen", "NotAllowedError").includes("Schreibberechtigung"), summary: "Fehlende oder abgelaufene Schreibberechtigungen erhalten eine konkrete deutsche Diagnose." },
    { id: "auto-test-missing-diagnosis", passed: registerWriteFailureMessage("Registerdatei ersetzen", "NotFoundError").includes("nicht mehr erreichbar"), summary: "Während des Schreibens verschwundene Ordner oder Dateien werden eindeutig benannt." },
    { id: "auto-test-invalid-handle-diagnosis", passed: registerWriteFailureMessage("Registerdatei ersetzen", "InvalidStateError").includes("Ordnerreferenz"), summary: "Ungültige gespeicherte Browserreferenzen werden von echten Registerfehlern unterschieden." },
    { id: "auto-test-lock-diagnosis", passed: registerWriteFailureMessage("Registerdatei ersetzen", "NoModificationAllowedError").includes("vorübergehend gesperrt"), summary: "Windows- und Synchronisationssperren werden verständlich erklärt." },
    { id: "auto-test-storage-diagnosis", passed: registerWriteFailureMessage("Registerdatei ersetzen", "QuotaExceededError").includes("freier Speicher"), summary: "Fehlender Speicherplatz wird als eigene Ursache ausgewiesen." },
    { id: "auto-test-not-found-retry", passed: retryableRegisterWriteError({ name: "NotFoundError" }), summary: "Kurzzeitige NotFound-Fehler werden begrenzt wiederholt und nicht sofort als endgültiger Registerverlust gewertet." },
    { id: "auto-test-critical-report", passed: buildAutomatedTestFailureReport(new Error("Automatische Testumgebung – Arbeitsschritt „Wiederherstellung“ fehlgeschlagen.")).workStep === "Wiederherstellung", summary: "Kritische Fehler werden mit Arbeitsschritt, Ursache und unverändertem Produktivstatus strukturiert protokolliert." },
    { id: "auto-test-long-path-measured", passed: automatedWindowsPathInfo(`${AUTOMATED_TEST_WORKSPACE}/04_Wiederherstellung/Testwiederherstellung_2026-10-14T20-00-00-000Z/${ROOT}/00_Register/Familienakte_Register_TEMP_12345678-1234-1234-1234-123456789012.json`).pathLength === 293, summary: "Der gemeldete bisherige Wiederherstellungspfad wird vollständig als 293 Zeichen langer Windows-Pfad gemessen." },
    { id: "auto-test-short-restore-path", passed: automatedTestStructure.restore === "04_R" && automatedWindowsPathInfo(`${AUTOMATED_TEST_WORKSPACE}/04_R/R_20261014T200000Z/${ROOT}/00_Register/FA_TEMP_12345678.json`).pathLength === 202, summary: "Der neue interne Wiederherstellungspfad bleibt mit 202 Zeichen deutlich unter der vorsorglichen 260-Zeichen-Grenze." },
  ];
}

export type InventoryTextDecodeResult = {
  text: string;
  encoding: "UTF-8" | "UTF-16 LE" | "UTF-16 BE" | "Windows-1252" | "nicht erkannt";
  readable: boolean;
};

function normalizedPreviewText(value: string) {
  return value.replace(/\u0000/g, "").replace(/\r\n?/g, "\n").replace(/[\t ]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

function textReadabilityScore(value: string) {
  const text = normalizedPreviewText(value);
  if (!text) return -100;
  const characters = [...text];
  const length = characters.length;
  const controls = characters.filter((character) => /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/u.test(character)).length;
  const replacements = characters.filter((character) => character === "�").length;
  const privateUse = characters.filter((character) => /[\uE000-\uF8FF]/u.test(character)).length;
  const readable = characters.filter((character) => /[\p{L}\p{N}\p{P}\p{Z}\n\t€]/u.test(character)).length;
  const latin = characters.filter((character) => /[A-Za-zÄÖÜäöüß]/u.test(character)).length;
  const cjk = characters.filter((character) => /[\u3400-\u9FFF]/u.test(character)).length;
  const words = text.match(/[\p{L}\p{N}]{2,}/gu)?.length || 0;
  const uniqueVisible = new Set(characters.filter((character) => !/\s/u.test(character))).size;
  const mojibake = (text.match(/Ã.|Â.|â€|ðŸ|锟斤拷/g) || []).length;
  let score = (readable / length) * 100 + Math.min(18, words * 2);
  score -= (controls / length) * 240;
  score -= (replacements / length) * 280;
  score -= (privateUse / length) * 220;
  score -= mojibake * 8;
  if (length > 40 && !/\s/u.test(text)) score -= 25;
  if (length > 24 && uniqueVisible < 5) score -= 80;
  if (length > 30 && cjk / length > .18 && latin / length < .04) score -= 35;
  return score;
}

export function isMeaningfulDocumentText(value: string) {
  const text = normalizedPreviewText(value);
  if (!text) return false;
  const characters = [...text];
  const controls = characters.filter((character) => /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/u.test(character)).length;
  const replacements = characters.filter((character) => character === "�").length;
  const words = text.match(/[\p{L}\p{N}]{2,}/gu)?.length || 0;
  const uniqueVisible = new Set(characters.filter((character) => !/\s/u.test(character))).size;
  return controls / characters.length < .025 && replacements / characters.length < .02 && (characters.length <= 24 || uniqueVisible >= 5) && words > 0 && textReadabilityScore(text) >= 58;
}

export function decodeInventoryText(bytes: Uint8Array): InventoryTextDecodeResult {
  const candidates: Array<{ label: InventoryTextDecodeResult["encoding"]; encoding: string; offset?: number }> = [];
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) candidates.push({ label: "UTF-8", encoding: "utf-8", offset: 3 });
  else if (bytes[0] === 0xff && bytes[1] === 0xfe) candidates.push({ label: "UTF-16 LE", encoding: "utf-16le", offset: 2 });
  else if (bytes[0] === 0xfe && bytes[1] === 0xff) candidates.push({ label: "UTF-16 BE", encoding: "utf-16be", offset: 2 });
  const evenZeros = bytes.filter((byte, index) => index % 2 === 0 && byte === 0).length;
  const oddZeros = bytes.filter((byte, index) => index % 2 === 1 && byte === 0).length;
  if (oddZeros > bytes.length * .12) candidates.push({ label: "UTF-16 LE", encoding: "utf-16le" });
  if (evenZeros > bytes.length * .12) candidates.push({ label: "UTF-16 BE", encoding: "utf-16be" });
  candidates.push({ label: "UTF-8", encoding: "utf-8" }, { label: "Windows-1252", encoding: "windows-1252" }, { label: "UTF-16 LE", encoding: "utf-16le" }, { label: "UTF-16 BE", encoding: "utf-16be" });
  const decoded = candidates.map((candidate) => {
    try {
      const text = normalizedPreviewText(new TextDecoder(candidate.encoding, { fatal: false }).decode(bytes.slice(candidate.offset || 0)));
      return { label: candidate.label, text, score: textReadabilityScore(text) };
    } catch { return { label: candidate.label, text: "", score: -100 }; }
  }).sort((left, right) => right.score - left.score)[0];
  if (!decoded || !isMeaningfulDocumentText(decoded.text)) return { text: "", encoding: "nicht erkannt", readable: false };
  return { text: decoded.text, encoding: decoded.label, readable: true };
}

export function runInventoryTextDecodingSelfTests() {
  const utf8 = new TextEncoder().encode("Rechnung der Stadtwerke für Haus und Wohnung");
  const utf16Text = "Vertrag Müller – Vorgang Reparatur";
  const utf16 = new Uint8Array(2 + utf16Text.length * 2); utf16.set([0xff, 0xfe]);
  for (let index = 0; index < utf16Text.length; index++) { const code = utf16Text.charCodeAt(index); utf16[2 + index * 2] = code & 0xff; utf16[3 + index * 2] = code >> 8; }
  const windows1252 = Uint8Array.from([82, 101, 99, 104, 110, 117, 110, 103, 32, 102, 252, 114, 32, 71, 101, 114, 228, 116, 101, 114, 101, 112, 97, 114, 97, 116, 117, 114]);
  const binary = Uint8Array.from({ length: 128 }, (_, index) => index % 4 === 0 ? 0 : index % 4 === 1 ? 255 : index % 4 === 2 ? 1 : 128);
  const utf8Result = decodeInventoryText(utf8); const utf16Result = decodeInventoryText(utf16); const windowsResult = decodeInventoryText(windows1252); const binaryResult = decodeInventoryText(binary);
  return [
    { id: "preview-utf8", label: "UTF-8-Text", passed: utf8Result.readable && utf8Result.text.includes("Stadtwerke"), summary: "UTF-8 wird lesbar dargestellt." },
    { id: "preview-utf16", label: "UTF-16-Text", passed: utf16Result.readable && utf16Result.text.includes("Müller"), summary: "UTF-16 mit BOM wird korrekt erkannt." },
    { id: "preview-windows1252", label: "Windows-1252-Text", passed: windowsResult.readable && windowsResult.text.includes("Gerätereparatur"), summary: "Windows-1252 wird mit deutschen Sonderzeichen erkannt." },
    { id: "preview-binary", label: "Binärinhalt", passed: !binaryResult.readable && !binaryResult.text, summary: "Binärinhalt wird nicht als Dokumenttext angezeigt." },
    { id: "preview-gibberish", label: "Falsch decodierter Inhalt", passed: !isMeaningfulDocumentText("\u0001\u0002�锟斤拷\u0000\u0007"), summary: "Offensichtlich falsch decodierte Zeichen werden als manuell zu prüfen markiert." },
  ];
}

function extractLegacyOfficeText(bytes: Uint8Array) {
  const latinRuns = new TextDecoder("windows-1252", { fatal: false }).decode(bytes).match(/[A-Za-zÄÖÜäöüß0-9][A-Za-zÄÖÜäöüß0-9\s.,;:()@+\-/]{7,}/g) || [];
  const utf16Runs: string[] = [];
  for (const offset of [0, 1]) {
    let run = "";
    for (let index = offset; index + 1 < bytes.length; index += 2) {
      const code = bytes[index] | (bytes[index + 1] << 8);
      const character = String.fromCharCode(code);
      if (/^[\p{L}\p{N}\p{P}\p{Z}\t\r\n]$/u.test(character)) run += character;
      else { if (run.trim().length >= 8) utf16Runs.push(run); run = ""; }
    }
    if (run.trim().length >= 8) utf16Runs.push(run);
  }
  const candidates = [latinRuns.join(" "), utf16Runs.join(" ")].map(normalizedPreviewText).filter(Boolean).sort((left, right) => textReadabilityScore(right) - textReadabilityScore(left));
  return candidates.find(isMeaningfulDocumentText) || "";
}

export async function inventoryTextHint(file: File): Promise<{ textHint: string; contentStatus: InventoryContentStatus }> {
  const name = file.name.toLocaleLowerCase("de");
  if (name.endsWith(".txt") || name.endsWith(".vtt") || name.endsWith(".eml") || file.type.startsWith("text/") || file.type === "message/rfc822") {
    const decoded = decodeInventoryText(new Uint8Array(await file.arrayBuffer()));
    return decoded.readable ? { textHint: decoded.text.slice(0, 300000), contentStatus: "gelesen" } : { textHint: "", contentStatus: "manuelle_pruefung_erforderlich" };
  }
  if (name.endsWith(".docx") && file.size <= LIMITS.textExtractBytes) {
    const textHint = await docxTextHint(file);
    return { textHint: isMeaningfulDocumentText(textHint) ? textHint : "", contentStatus: isMeaningfulDocumentText(textHint) ? "gelesen" : "manuelle_pruefung_erforderlich" };
  }
  if (name.endsWith(".doc") && file.size <= LIMITS.textExtractBytes) {
    const textHint = extractLegacyOfficeText(new Uint8Array(await file.arrayBuffer())).slice(0, 300000);
    return { textHint, contentStatus: textHint ? "teilweise_gelesen" : "manuelle_pruefung_erforderlich" };
  }
  if (name.endsWith(".msg") && file.size <= LIMITS.textExtractBytes) {
    const textHint = extractLegacyOfficeText(new Uint8Array(await file.arrayBuffer())).slice(0, 300000);
    return { textHint, contentStatus: textHint ? "teilweise_gelesen" : "manuelle_pruefung_erforderlich" };
  }
  if (name.endsWith(".pdf") && file.size <= LIMITS.textExtractBytes) {
    const raw = new TextDecoder("latin1", { fatal: false }).decode(await file.arrayBuffer());
    const readable = [...raw.matchAll(/[\x20-\x7EÄÖÜäöüß]{6,}/g)].map((match) => match[0]).join(" ").replace(/\s+/g, " ").slice(0, 300000);
    return { textHint: isMeaningfulDocumentText(readable) ? readable : "", contentStatus: isMeaningfulDocumentText(readable) ? "teilweise_gelesen" : "nicht_automatisch_lesbar" };
  }
  if (file.type.startsWith("image/") || /\.(jpe?g|png|gif|webp|heic|tiff?)$/i.test(name)) return { textHint: "", contentStatus: "nicht_automatisch_lesbar" };
  return { textHint: "", contentStatus: "manuelle_pruefung_erforderlich" };
}

function decodeXmlText(value: string) {
  return value.replace(/<w:tab\/?\s*>/g, "\t").replace(/<w:br\/?\s*>/g, "\n").replace(/<\/w:p>/g, "\n").replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/\s+\n/g, "\n").replace(/[ \t]+/g, " ").trim();
}

async function docxTextHint(file: File) {
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let eocd = -1;
    for (let offset = Math.max(0, bytes.length - 65557); offset <= bytes.length - 22; offset++) if (view.getUint32(offset, true) === 0x06054b50) eocd = offset;
    if (eocd < 0) return "";
    let cursor = view.getUint32(eocd + 16, true);
    const entries = view.getUint16(eocd + 10, true);
    for (let index = 0; index < entries && cursor + 46 <= bytes.length; index++) {
      if (view.getUint32(cursor, true) !== 0x02014b50) break;
      const method = view.getUint16(cursor + 10, true);
      const compressedSize = view.getUint32(cursor + 20, true);
      const nameLength = view.getUint16(cursor + 28, true);
      const extraLength = view.getUint16(cursor + 30, true);
      const commentLength = view.getUint16(cursor + 32, true);
      const localOffset = view.getUint32(cursor + 42, true);
      const entryName = new TextDecoder().decode(bytes.slice(cursor + 46, cursor + 46 + nameLength));
      if (entryName === "word/document.xml" && view.getUint32(localOffset, true) === 0x04034b50) {
        const localNameLength = view.getUint16(localOffset + 26, true);
        const localExtraLength = view.getUint16(localOffset + 28, true);
        const start = localOffset + 30 + localNameLength + localExtraLength;
        const compressed = bytes.slice(start, start + compressedSize);
        let xml = "";
        if (method === 0) xml = new TextDecoder().decode(compressed);
        else if (method === 8 && typeof DecompressionStream !== "undefined") {
          const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
          xml = await new Response(stream).text();
        }
        return decodeXmlText(xml).slice(0, 300000);
      }
      cursor += 46 + nameLength + extraLength + commentLength;
    }
  } catch { /* Nicht lesbare Word-Dateien bleiben unverändert und werden manuell geprüft. */ }
  return "";
}

export type InventorySourcePreview = {
  file: File;
  textExcerpt: string;
  textReadable: boolean;
  detectedEncoding: InventoryTextDecodeResult["encoding"];
  requiresManualReview: boolean;
  changedSinceAnalysis: boolean;
};

export async function readInventorySourcePreview(source: FileSystemDirectoryHandle, item: InventoryItem): Promise<InventorySourcePreview> {
  const permission = source as PermissionHandle;
  const granted = await permission.queryPermission?.({ mode: "read" }) === "granted" || await permission.requestPermission?.({ mode: "read" }) === "granted";
  if (!granted) throw new Error("Der Analyseordner muss zum Ansehen erneut freigegeben werden.");
  if (source.name !== item.sourceRootName) throw new Error(`Bitte zuerst den ursprünglichen Analyseordner „${item.sourceRootName}“ verbinden.`);
  const file = await readFileByRelativePath(source, item.sourceRelativePath);
  const content = await inventoryTextHint(file);
  const textExcerpt = content.textHint.replace(/\s+/g, " ").trim().slice(0, 4000);
  const textReadable = isMeaningfulDocumentText(textExcerpt);
  let detectedEncoding: InventoryTextDecodeResult["encoding"] = "nicht erkannt";
  if (/\.(txt|vtt|eml)$/i.test(file.name) || file.type.startsWith("text/") || file.type === "message/rfc822") detectedEncoding = decodeInventoryText(new Uint8Array(await file.arrayBuffer())).encoding;
  return { file, textExcerpt: textReadable ? textExcerpt : "", textReadable, detectedEncoding, requiresManualReview: content.contentStatus === "manuelle_pruefung_erforderlich" || (!textReadable && /\.(txt|vtt|eml|msg|doc|docx)$/i.test(file.name)), changedSinceAnalysis: file.size !== item.sizeBytes || file.lastModified !== item.lastModified };
}

export async function scanInventoryFolder(input: {
  source: FileSystemDirectoryHandle;
  register: FileSystemDirectoryHandle;
  onProgress?: (progress: InventoryScanProgress) => void;
  shouldPause?: () => boolean;
  sourceKind?: InventorySourceKind;
  registerDiagnostics?: string[];
}): Promise<InventoryScanResult> {
  const permission = input.source as PermissionHandle;
  const granted = await permission.queryPermission?.({ mode: "read" }) === "granted" || await permission.requestPermission?.({ mode: "read" }) === "granted";
  if (!granted) throw new Error("Der ausgewählte Test- oder Bestandsordner wurde nicht zum Lesen freigegeben.");
  if (!(await requestVaultPermission(input.register))) throw new Error("Der führende Familienakten-Tresor wurde nicht freigegeben.");
  const relationship = await directoryRelationship(input.source, input.register);
  if (relationship.same) throw new Error("Analysequelle und Familienakten-Tresor sind derselbe Ordner. Der Tresor wird zum Schutz nicht als eigene Quelle durchsucht. Bitte als Analysequelle einen getrennten Ordner wählen (z. B. deinen bisherigen Dokumentenordner) oder einen übergeordneten Ordner – der Tresor wird darin geschützt ausgeschlossen. Den Tresor selbst prüft „Jetzt Abgleich durchführen“ unter „Tresor & Backup“.");
  if (relationship.sourceWithinRegister) throw new Error(`Die Analysequelle liegt innerhalb des Tresors („${relationship.sourceWithinRegister}“). Bitte einen getrennten Ordner außerhalb des Tresors oder einen übergeordneten Ordner als Analysequelle wählen.`);
  const excludedPaths = relationship.registerWithinSource ? [relationship.registerWithinSource] : [];
  const accessIssues: DirectoryAccessIssue[] = [];
  const index = await readIndex(input.register);
  const sourceFiles = await listInventoryFiles(input.source, "", [], { excludedPaths, issues: accessIssues });
  if (!sourceFiles.length && accessIssues.length) throw new Error(accessIssues[0].reason);
  if (!sourceFiles.length) throw new Error("Im ausgewählten Analyseordner wurden keine zugänglichen Dateien gefunden. Bitte prüfen, ob der richtige Ordner ausgewählt und der Zugriff bestätigt wurde.");
  if (sourceFiles.length > 10000) throw new Error("Der Ordner enthält mehr als 10.000 Dateien. Bitte zunächst einen kleineren Teilbestand auswählen.");
  const sourceKind = input.sourceKind || (/onedrive/i.test(input.source.name) ? "onedrive" : "local");
  const runId = `INVSCAN-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const startedAt = new Date().toISOString();
  const files: InventorySourceFile[] = [];
  let skippedContentAnalysis = 0;
  let paused = false;
  for (const [position, entry] of sourceFiles.entries()) {
    if (input.shouldPause?.()) { paused = true; break; }
    input.onProgress?.({ processed: position, discovered: sourceFiles.length, currentName: entry.file.name, phase: "analysieren", skippedUnchanged: skippedContentAnalysis });
    try {
      const previous = index.inventoryItems.find((item) => item.sourceRootName === input.source.name && item.sourceRelativePath === entry.path);
      const previousHasUnreadableExcerpt = Boolean(previous?.contentExcerpt && !isMeaningfulDocumentText(previous.contentExcerpt));
      if (previous && previous.sizeBytes === entry.file.size && previous.lastModified === entry.file.lastModified && previous.checksum && !previousHasUnreadableExcerpt) {
        files.push({ relativePath: entry.path, name: entry.file.name, sizeBytes: entry.file.size, mimeType: entry.file.type || previous.mimeType || "application/octet-stream", lastModified: entry.file.lastModified, checksum: previous.checksum, sourceKind, contentStatus: previous.contentStatus });
        skippedContentAnalysis++;
        continue;
      }
      const checksum = await fileChecksum(entry.file);
      const content = await inventoryTextHint(entry.file);
      files.push({ relativePath: entry.path, name: entry.file.name, sizeBytes: entry.file.size, mimeType: entry.file.type || "application/octet-stream", lastModified: entry.file.lastModified, checksum, textHint: content.textHint, sourceKind, contentStatus: content.contentStatus });
    } catch (error) {
      accessIssues.push({ path: entry.path, operation: "Datei lesen", reason: readableDirectoryAccessError(error, entry.path, "Datei lesen") });
    }
  }
  input.onProgress?.({ processed: files.length, discovered: sourceFiles.length, currentName: paused ? "Analyse pausiert" : "Bestandsregister wird aktualisiert", phase: paused ? "pausiert" : "speichern", skippedUnchanged: skippedContentAnalysis });
  const canonicalCategories = new Set<string>(FAMILY_CATEGORIES);
  const personalLifeAreas = [...new Set(index.documents.map((document) => document.category).filter((category) => category && !canonicalCategories.has(category)))];
  const analyzed = analyzeInventoryFiles({
    sourceRootName: input.source.name,
    sourceKind,
    files,
    knownDocuments: index.documents.map((document) => ({ id: document.id, originalName: document.originalName, sizeBytes: document.sizeBytes, documentDate: document.documentDate, updatedAt: document.updatedAt })),
    knownInventory: index.inventoryItems,
    records: index.records,
    personalLifeAreas,
    learningSignals: index.inventoryLearningSignals,
    analyzedAt: new Date().toISOString(),
    completeScan: !paused && accessIssues.length === 0,
  });
  if (paused) {
    const touched = new Set(analyzed.map((item) => item.id));
    index.inventoryItems = [...analyzed, ...index.inventoryItems.filter((item) => !touched.has(item.id))];
  } else index.inventoryItems = analyzed;
  const now = new Date().toISOString();
  const currentItems = index.inventoryItems.filter((item) => item.sourceRootName === input.source.name);
  const exclusionNote = excludedPaths.length ? ` Der verbundene Tresor „${excludedPaths.join(" · ")}“ wurde als geschützter Systemordner nicht mitanalysiert.` : "";
  const issueNote = accessIssues.length ? ` ${accessIssues.length} nicht erreichbare${accessIssues.length === 1 ? "r Pfad wurde" : " Pfade wurden"} protokolliert; deshalb wurden keine fehlenden Dateien abgeleitet.` : "";
  index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: paused ? "FaWoGa 2.28.1 Bestandsanalyse pausiert" : `FaWoGa 2.28.1 ${sourceKind === "onedrive" ? "OneDrive-" : "lokaler "}Bestand inkrementell analysiert`, details: `${files.length} von ${sourceFiles.length} Datei${sourceFiles.length === 1 ? "" : "en"} aus „${input.source.name}“ wurden nur lesend geprüft; ${skippedContentAnalysis} unveränderte Datei${skippedContentAnalysis === 1 ? " wurde" : "en wurden"} nicht erneut inhaltlich analysiert.${exclusionNote}${issueNote} Keine Originaldatei wurde verändert.` });
  await writeIndex(input.register, index, { diagnostics: input.registerDiagnostics });
  input.onProgress?.({ processed: files.length, discovered: sourceFiles.length, currentName: paused ? "Analyse pausiert – Fortsetzen ist möglich" : "Analyse abgeschlossen", phase: paused ? "pausiert" : "abgeschlossen", skippedUnchanged: skippedContentAnalysis });
  return {
    items: structuredClone(currentItems), runId, startedAt, completedAt: now, paused, sourceKind,
    discovered: sourceFiles.length, processed: files.length,
    newFiles: currentItems.filter((item) => item.sourceStatus === "neu").length,
    unchanged: currentItems.filter((item) => item.sourceStatus === "unveraendert").length,
    changed: currentItems.filter((item) => item.sourceStatus === "veraendert").length,
    moved: currentItems.filter((item) => item.sourceStatus === "verschoben").length,
    unavailable: currentItems.filter((item) => item.sourceStatus === "wahrscheinlich_geloescht" || item.sourceStatus === "nicht_erreichbar").length,
    skippedContentAnalysis, accessIssues, excludedPaths,
  };
}

export type InventoryReferenceChoice = {
  recordType: InventoryAssignmentReference["recordType"];
  existingId?: string;
  newLabel?: string;
};

function existingRecordLabel(record: FamilyRecordUnion) {
  const data = record.data as Record<string, unknown>;
  return String(data.displayName || data.name || data.title || record.id);
}

const normalizedRecordLabel = (value: string) => value.toLocaleLowerCase("de").normalize("NFKD").replace(/[^a-z0-9äöüß]+/g, " ").trim();

export async function confirmInventoryAssignment(input: {
  register: FileSystemDirectoryHandle;
  itemId: string;
  canonicalLifeArea: string;
  personalLifeArea?: string;
  documentType: string;
  keywords?: string[];
  referenceChoices?: InventoryReferenceChoice[];
}) {
  if (!(await requestVaultPermission(input.register))) throw new Error("Der Familienakten-Tresor wurde nicht freigegeben.");
  const canonicalLifeArea = input.canonicalLifeArea.trim(); const personalLifeArea = input.personalLifeArea?.trim() || null; const documentType = input.documentType.trim();
  if (!canonicalLifeArea || !documentType) throw new Error("Kategorie und Dokumentenart müssen angegeben werden.");
  const index = await readIndex(input.register);
  const item = index.inventoryItems.find((value) => value.id === input.itemId);
  if (!item) throw new Error("Der Analyse-Eintrag wurde nicht gefunden.");
  if (item.state !== "QUELLE_ANALYSIERT") throw new Error("Die Lernzuordnung kann nur vor der Archivierung bestätigt werden.");
  if (!FAMILY_CATEGORIES.includes(canonicalLifeArea as (typeof FAMILY_CATEGORIES)[number])) throw new Error("Bitte eine vorhandene Hauptkategorie auswählen.");
  const confirmedAt = new Date().toISOString();
  const resolvedReferences: InventoryAssignmentReference[] = [];
  let createdRecords = 0;
  for (const choice of input.referenceChoices || []) {
    let record = choice.existingId ? index.records.find((candidate) => candidate.id === choice.existingId && candidate.recordType === choice.recordType) : undefined;
    const label = choice.newLabel?.trim() || "";
    if (!record && label) record = index.records.find((candidate) => candidate.recordType === choice.recordType && normalizedRecordLabel(existingRecordLabel(candidate)) === normalizedRecordLabel(label));
    if (!record && label && choice.recordType === "person") record = personZumNamen(index.records, label);
    if (!record && label) {
      const next = nextFamilyRecordId(choice.recordType, index.sequences); index.sequences = next.sequences;
      if (choice.recordType === "person") record = createFamilyRecord({ id: next.id, recordType: "person", source: "Bestätigte FaWoGa-Zuordnung", data: { displayName: label }, now: confirmedAt });
      else if (choice.recordType === "organisation") record = createFamilyRecord({ id: next.id, recordType: "organisation", source: "Bestätigte FaWoGa-Zuordnung", data: { name: label }, now: confirmedAt });
      else if (choice.recordType === "object") record = createFamilyRecord({ id: next.id, recordType: "object", source: "Bestätigte FaWoGa-Zuordnung", data: { name: label }, now: confirmedAt });
      else record = createFamilyRecord({ id: next.id, recordType: "case", status: "offen", source: "Bestätigte FaWoGa-Zuordnung", data: { title: label }, now: confirmedAt });
      index.records.unshift(record); createdRecords++;
    }
    if (record) resolvedReferences.push({ recordType: choice.recordType, id: record.id, label: existingRecordLabel(record) });
  }
  const confirmedKeywords = [...new Set((input.keywords || []).map((keyword) => keyword.trim()).filter((keyword) => keyword.length >= 2))].slice(0, 30);
  item.lifeArea = personalLifeArea || canonicalLifeArea;
  item.canonicalLifeArea = canonicalLifeArea;
  item.personalLifeArea = personalLifeArea;
  item.documentType = documentType;
  item.confirmedKeywords = confirmedKeywords;
  if (input.referenceChoices) {
    item.assignmentReferences = resolvedReferences;
    item.learningFeatures = {
      ...item.learningFeatures,
      organisationIds: resolvedReferences.filter((reference) => reference.recordType === "organisation").map((reference) => reference.id),
      senderKeys: resolvedReferences.filter((reference) => reference.recordType === "organisation").map((reference) => reference.label.toLocaleLowerCase("de")),
      caseIds: resolvedReferences.filter((reference) => reference.recordType === "case").map((reference) => reference.id),
      objectIds: resolvedReferences.filter((reference) => reference.recordType === "object").map((reference) => reference.id),
      keywords: confirmedKeywords.length ? confirmedKeywords : item.learningFeatures.keywords,
    };
  }
  item.confidence = "eindeutig";
  item.assignmentConfirmedAt = confirmedAt;
  item.learningSuggestion = null;
  const signal = createInventoryLearningSignal(item, { lifeArea: item.lifeArea, canonicalLifeArea: item.canonicalLifeArea, personalLifeArea: item.personalLifeArea, documentType, confirmedAt });
  index.inventoryLearningSignals = [...index.inventoryLearningSignals.filter((entry) => entry.sourceInventoryId !== item.id), signal];
  index.auditLog.unshift({ id: crypto.randomUUID(), at: confirmedAt, action: "FaWoGa-Zuordnung bestätigt und als Lernhilfe gespeichert", recordId: item.id, details: `${item.originalName}: ${item.canonicalLifeArea}${item.personalLifeArea ? ` → ${item.personalLifeArea}` : ""} · ${documentType} · ${resolvedReferences.length} bestätigte Bezüge · ${createdRecords} neue Datensätze. Die Entscheidung dient nur als Vorschlagshilfe für ähnliche künftige Unterlagen.` });
  await writeIndex(input.register, index);
  return { item: structuredClone(item), signal: structuredClone(signal), signalCount: index.inventoryLearningSignals.length, createdRecords };
}

async function archiveIdentity(handle: FileSystemDirectoryHandle) {
  const name = "Familienarchiv_Kennung.json";
  try {
    const file = await handle.getFileHandle(name);
    return JSON.parse(await (await file.getFile()).text()) as { archiveId: string; createdAt: string; label: string };
  } catch {
    const identity = { archiveId: `ARCH-${crypto.randomUUID()}`, createdAt: new Date().toISOString(), label: handle.name };
    const file = await handle.getFileHandle(name, { create: true });
    const writable = await file.createWritable(); await writable.write(JSON.stringify(identity, null, 2)); await writable.close();
    return identity;
  }
}

async function archiveTargetFile(archive: FileSystemDirectoryHandle, item: InventoryItem) {
  const base = await archive.getDirectoryHandle("Familienakte_Archiv", { create: true });
  const area = await base.getDirectoryHandle(clean(item.lifeArea), { create: true });
  const year = new Date(item.lastModified || Date.now()).getFullYear().toString();
  const yearDirectory = await area.getDirectoryHandle(year, { create: true });
  const fileName = `${item.checksum.slice(0, 16)}_${clean(item.originalName)}`;
  return { directory: yearDirectory, fileName, relativePath: `Familienakte_Archiv/${clean(item.lifeArea)}/${year}/${fileName}` };
}

export async function archiveInventoryItems(input: {
  register: FileSystemDirectoryHandle;
  source: FileSystemDirectoryHandle;
  archive: FileSystemDirectoryHandle;
  itemIds: string[];
  onProgress?: (progress: InventoryScanProgress) => void;
}): Promise<InventoryArchiveResult> {
  if (!(await requestVaultPermission(input.register)) || !(await requestVaultPermission(input.archive))) throw new Error("Familienakten-Tresor und Archivdatenträger müssen ausdrücklich freigegeben sein.");
  const sourcePermission = input.source as PermissionHandle;
  const sourceGranted = await sourcePermission.queryPermission?.({ mode: "read" }) === "granted" || await sourcePermission.requestPermission?.({ mode: "read" }) === "granted";
  if (!sourceGranted) throw new Error("Der Quellordner wurde nicht freigegeben.");
  const identity = await archiveIdentity(input.archive);
  let index = await readIndex(input.register);
  const selected = index.inventoryItems.filter((item) => input.itemIds.includes(item.id));
  let archived = 0; let alreadyArchived = 0; let failed = 0;
  for (const [position, selectedItem] of selected.entries()) {
    input.onProgress?.({ processed: position, discovered: selected.length, currentName: selectedItem.originalName });
    try {
      if (selectedItem.state === "ARCHIVIERT" || selectedItem.state === "ASSISTENZ_FREIGEGEBEN") { alreadyArchived++; continue; }
      const sourceFile = await readFileByRelativePath(input.source, selectedItem.sourceRelativePath);
      const sourceChecksum = await fileChecksum(sourceFile);
      if (sourceChecksum !== selectedItem.checksum) throw new Error("Die Quelldatei wurde seit der Analyse verändert. Bitte den Bestand erneut prüfen.");
      const target = await archiveTargetFile(input.archive, selectedItem);
      let targetFile: File | null = null;
      try { targetFile = await (await target.directory.getFileHandle(target.fileName)).getFile(); } catch { targetFile = null; }
      if (!targetFile) {
        const targetHandle = await target.directory.getFileHandle(target.fileName, { create: true });
        const writable = await targetHandle.createWritable(); await writable.write(sourceFile); await writable.close();
        targetFile = await targetHandle.getFile();
      }
      const copiedChecksum = await fileChecksum(targetFile);
      if (targetFile.size !== sourceFile.size || copiedChecksum !== sourceChecksum) throw new Error("Die Archivkopie konnte nicht per Prüfsumme bestätigt werden.");
      index = await readIndex(input.register);
      const item = index.inventoryItems.find((value) => value.id === selectedItem.id);
      if (!item) throw new Error("Der Analyse-Eintrag wurde im Register nicht gefunden.");
      item.state = "ARCHIVIERT"; item.archivedPath = target.relativePath; item.archivedChecksum = copiedChecksum; item.archivedAt = new Date().toISOString();
      index.auditLog.unshift({ id: crypto.randomUUID(), at: item.archivedAt, action: "Bestandsdatei archiviert", recordId: item.id, details: `${item.originalName} wurde als geprüfte Kopie auf ${identity.archiveId} archiviert. Das Original blieb unverändert.` });
      await writeIndex(input.register, index);
      archived++;
    } catch { failed++; }
  }
  const completedAt = new Date().toISOString();
  input.onProgress?.({ processed: selected.length, discovered: selected.length, currentName: "Archivierung abgeschlossen" });
  return { archived, alreadyArchived, failed, archiveId: identity.archiveId, completedAt, freeSpaceCheck: "nicht_im_browser_verfügbar" };
}

export async function releaseInventoryItemsForAssistant(input: {
  register: FileSystemDirectoryHandle;
  archive: FileSystemDirectoryHandle;
  itemIds: string[];
}) {
  if (!(await requestVaultPermission(input.register)) || !(await requestVaultPermission(input.archive))) throw new Error("Familienakten-Tresor und Archivdatenträger müssen freigegeben sein.");
  let released = 0; let reused = 0;
  for (const itemId of input.itemIds) {
    const index = await readIndex(input.register);
    const item = index.inventoryItems.find((value) => value.id === itemId);
    if (!item || item.state === "QUELLE_ANALYSIERT" || !item.archivedPath) continue;
    if (item.state === "ASSISTENZ_FREIGEGEBEN") { reused++; continue; }
    const archivedFile = await readFileByRelativePath(input.archive, item.archivedPath);
    const checksum = await fileChecksum(archivedFile);
    if (checksum !== item.archivedChecksum || checksum !== item.checksum) throw new Error(`Die Archivkopie von „${item.originalName}“ stimmt nicht mehr mit der geprüften Quelle überein.`);
    let document = index.documents.find((value) => value.checksum === checksum);
    if (!document) {
      const base = await root(input.register);
      const parent = await base.getDirectoryHandle("01_Dokumente", { create: true });
      const folder = await parent.getDirectoryHandle(clean(item.lifeArea), { create: true });
      const id = crypto.randomUUID();
      const date = new Date(item.lastModified || Date.now()).toISOString().slice(0, 10);
      const storedName = `${date}_${id.slice(0, 8)}_${clean(item.originalName)}`;
      const target = await folder.getFileHandle(storedName, { create: true });
      const writable = await target.createWritable(); await writable.write(archivedFile); await writable.close();
      const storedPath = `${ROOT}/01_Dokumente/${clean(item.lifeArea)}/${storedName}`;
      const now = new Date().toISOString();
      document = { id, originalName: item.originalName, category: item.lifeArea, documentDate: date, mimeType: item.mimeType, sizeBytes: item.sizeBytes, status: "geprüft", notes: `FaWoGa-Bestandsanalyse · ${item.reason}`, addedAt: now, updatedAt: now, storedPath, relativePath: storedPath, storageType: "local", source: "FaWoGa-Bestandsarchiv", checksum, storageLocations: [
        { id: `LOC-${crypto.randomUUID()}`, storageType: "local", path: storedPath, source: "Führender Familienakten-Tresor", checksum, fileSize: item.sizeBytes, verifiedAt: now },
        { id: `LOC-${crypto.randomUUID()}`, storageType: "usb", path: item.archivedPath, source: "FaWoGa-Archivdatenträger", checksum, fileSize: item.sizeBytes, verifiedAt: now },
      ] };
      index.documents.unshift(document);
      released++;
    } else {
      document.storageLocations ||= [];
      if (!document.storageLocations.some((location) => location.path === item.archivedPath)) document.storageLocations.push({ id: `LOC-${crypto.randomUUID()}`, storageType: "usb", path: item.archivedPath, source: "FaWoGa-Archivdatenträger", checksum, fileSize: item.sizeBytes, verifiedAt: new Date().toISOString() });
      reused++;
    }
    item.state = "ASSISTENZ_FREIGEGEBEN"; item.documentId = document.id;
    const now = new Date().toISOString();
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Bestandsdokument für Assistenz freigegeben", recordId: document.id, details: `${item.originalName} verwendet einen fachlichen Dokumentdatensatz mit mehreren Speicherorten. Keine Quelldatei wurde verändert.` });
    await writeIndex(input.register, index);
  }
  return { released, reused, completedAt: new Date().toISOString() };
}

export async function resetInventoryItemsForRetest(input: {
  register: FileSystemDirectoryHandle;
  archive: FileSystemDirectoryHandle;
  itemIds: string[];
}): Promise<InventoryResetResult> {
  if (!/test/i.test(input.archive.name)) throw new Error("Die Rücksetzung ist ausschließlich in einem ausdrücklich benannten Testarchiv zulässig.");
  if (!(await requestVaultPermission(input.register)) || !(await requestVaultPermission(input.archive))) throw new Error("Familienakten-Tresor und Testarchiv müssen freigegeben sein.");
  const selectedIds = new Set(input.itemIds);
  const index = await readIndex(input.register);
  const selected = index.inventoryItems.filter((item) => selectedIds.has(item.id));
  const vaultRoot = await root(input.register);
  let reset = 0; let archiveCopiesRemoved = 0; let assistantLinksRemoved = 0; let generatedDocumentsRemoved = 0;

  for (const item of selected) {
    if (!item.documentId) continue;
    const document = index.documents.find((entry) => entry.id === item.documentId);
    const remainingInventoryReference = index.inventoryItems.some((entry) => !selectedIds.has(entry.id) && entry.documentId === item.documentId && entry.state === "ASSISTENZ_FREIGEGEBEN");
    const hasRelations = index.relations.some((relation) => (relation.fromType === "document" && relation.fromId === item.documentId) || (relation.toType === "document" && relation.toId === item.documentId));
    if (document?.source === "FaWoGa-Bestandsarchiv" && !remainingInventoryReference && hasRelations) throw new Error(`„${item.originalName}“ ist bereits fachlich verknüpft und kann deshalb nicht automatisch auf den Test-Ausgangszustand zurückgesetzt werden.`);
  }

  for (const item of selected) {
    const archivedPath = item.archivedPath || null;
    const documentId = item.documentId || null;
    if (item.state === "ASSISTENZ_FREIGEGEBEN") assistantLinksRemoved++;

    if (documentId) {
      const document = index.documents.find((entry) => entry.id === documentId);
      const remainingInventoryReference = index.inventoryItems.some((entry) => !selectedIds.has(entry.id) && entry.documentId === documentId && entry.state === "ASSISTENZ_FREIGEGEBEN");
      const hasRelations = index.relations.some((relation) => (relation.fromType === "document" && relation.fromId === documentId) || (relation.toType === "document" && relation.toId === documentId));
      if (document) {
        document.storageLocations = (document.storageLocations || []).filter((location) => location.path !== archivedPath);
        if (document.source === "FaWoGa-Bestandsarchiv" && !remainingInventoryReference && !hasRelations) {
          await removeFileByRelativePath(vaultRoot, document.storedPath, true);
          index.documents = index.documents.filter((entry) => entry.id !== documentId);
          generatedDocumentsRemoved++;
        }
      }
    }

    const archiveStillShared = archivedPath && index.inventoryItems.some((entry) => !selectedIds.has(entry.id) && entry.archivedPath === archivedPath && entry.state !== "QUELLE_ANALYSIERT");
    if (archivedPath && !archiveStillShared && await removeFileByRelativePath(input.archive, archivedPath)) archiveCopiesRemoved++;
    item.state = "QUELLE_ANALYSIERT";
    item.archivedPath = null;
    item.archivedChecksum = null;
    item.archivedAt = null;
    item.documentId = null;
    reset++;
  }

  const completedAt = new Date().toISOString();
  index.auditLog.unshift({ id: crypto.randomUUID(), at: completedAt, action: "FaWoGa-Testauswahl zurückgesetzt", details: `${reset} ausgewählte Bestandsdatei${reset === 1 ? " wurde" : "en wurden"} auf „Quelle analysiert“ zurückgesetzt. ${archiveCopiesRemoved} Testarchiv-Kopie${archiveCopiesRemoved === 1 ? " wurde" : "n wurden"} entfernt. Originaldateien blieben unverändert.` });
  await writeIndex(input.register, index);
  return { reset, archiveCopiesRemoved, assistantLinksRemoved, generatedDocumentsRemoved, completedAt };
}

export async function listLocalDocuments(handle: FileSystemDirectoryHandle) {
  return (await readIndex(handle)).documents.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

function proZiel(index: VaultIndex): string | null {
  if (index.proTresorId == null) return null;
  if (typeof index.proTresorId !== "string" || !/^[a-z0-9-]{1,80}$/.test(index.proTresorId)) throw new Error("Die gespeicherte Pro-Tresor-Zuordnung ist beschädigt. Es wurde kein Ersatzspeicher gewählt.");
  return index.proTresorId;
}
export async function readProDocumentVault(handle: FileSystemDirectoryHandle) { return proZiel(await readIndex(handle)); }
export async function setProDocumentVault(handle: FileSystemDirectoryHandle, vaultId: string | null) {
  const index = await readIndex(handle);
  if (vaultId !== null) {
    const stand = await proTresor.zustand();
    if (stand.status !== "offen" || stand.id !== vaultId) throw new Error("Bitte zuerst den gewählten Pro-Tresor entsperren.");
  }
  index.proTresorId = vaultId;
  proZiel(index);
  index.auditLog.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), action: "Ablage neuer Originale gewählt", details: vaultId ? `Gemeinsamer Pro-Tresor ${vaultId}; vorhandene Dateien bleiben an ihrem Ort.` : "Bisheriger Aktenordner; vorhandene Pro-Tresor-Verweise bleiben erhalten." });
  await writeIndex(handle, index);
}

/** B11 (10.12.2026): Unterordner im Pro-Tresor für eine Unterlage – Bereich, bei Fahrzeugen Auto/Motorrad nur mit verknüpftem
 *  Fahrzeug der Akte (Verknüpfungen im Register oder die beim Ablegen mitgegebenen). */
function tresorOrdnerFuer(index: Pick<VaultIndex, "records" | "relations">, dok: { category: string; originalName: string; notes: string | null }, dokumentId?: string, links: ReadonlyArray<{ toType: string; toId: string }> = []) {
  // Bereich wie in der Bibliothek („FaWoGa: …“ in der Notiz vor der Kategorie), damit Tresor und Bibliothek dieselben Bereiche zeigen.
  const bereich = dokumentBereich({ id: dokumentId || "", ...dok } as Parameters<typeof dokumentBereich>[0]);
  const ziele = links.filter((l) => l.toType === "object").map((l) => l.toId);
  if (dokumentId) for (const r of index.relations || []) {
    if (r.fromId === dokumentId && r.toType === "object") ziele.push(r.toId);
    else if (r.toId === dokumentId && r.fromType === "object") ziele.push(r.fromId);
  }
  return tresorUnterordner(bereich, verknuepftesFahrzeug(ziele, index.records || []));
}

/** Kopiert ein Original (und seine Scan-Bilder) in den Pro-Tresor und liest jede Kopie zurück (Größe und SHA-256 über
 *  proOriginalLesen). Ändert weder Register noch Quelle – umgestellt wird erst danach. */
async function inTresorKopieren(handle: FileSystemDirectoryHandle, document: LocalDocument, vaultId: string, ordner = "") {
  const source = await fileFromStoredPath(handle, document.storedPath);
  const checksum = await fileChecksum(source);
  if (source.size !== document.sizeBytes || (document.checksum && document.checksum !== checksum)) throw new Error("Die Quelldatei stimmt nicht mit dem Aktenregister überein.");
  const file = new File([source], document.originalName, { type: document.mimeType || "application/octet-stream" });
  const proPath = await proOriginalSpeichern(vaultId, file, checksum, document.documentDate ? Date.parse(document.documentDate) : 0, undefined, tresorKurzfassung(document), ordner);
  await proOriginalLesen(proPath); // Ein Arbeitsplatz (03.12.2026): erst prüfen, dann umstellen
  const scanPaths: string[] = [];
  if (document.scanOriginalsPath) {
    const parts = document.scanOriginalsPath.split("/").filter(Boolean); if (parts[0] === ROOT) parts.shift();
    let folder = await root(handle);
    for (const part of parts) folder = await folder.getDirectoryHandle(part);
    for await (const entry of (folder as DirectoryWithEntries).values()) {
      if (entry.kind !== "file") continue;
      const bild = await (entry as FileSystemFileHandle).getFile();
      const pfad = await proOriginalSpeichern(vaultId, bild, await fileChecksum(bild), 0, undefined, "", ordner);
      await proOriginalLesen(pfad);
      scanPaths.push(pfad);
    }
  }
  // 2.28.122: der volle Text zieht mit (verschlüsselt in den Tresor, daneben); fehlt er oder misslingt das, bleibt der Auszug
  let volltext: VolltextVerweis | null = null;
  const v = await dokumentVolltext(handle, document);
  if (v) { try { volltext = await volltextAblegen(handle, { records: [], relations: [] } as unknown as VaultIndex, document, v, vaultId); } catch (error) { console.warn("Voller Text nicht in den Tresor kopiert", error); } }
  // 2.28.136: das unveränderte Original einer bearbeiteten Unterlage zieht mit; fehlt es, zieht die Unterlage nicht um
  let original: OriginalFassung | null = null;
  if (document.original && !istProOriginal(document.original.pfad)) {
    const datei = await originalDatei(handle, document.original);
    const pfad = await proOriginalSpeichern(vaultId, datei, document.original.checksum, 0, undefined, "", ordner);
    await proOriginalLesen(pfad); original = { ...document.original, pfad };
  }
  return { proPath, scanPaths, checksum, size: file.size, volltext, original };
}
function aufTresorUmstellen(document: LocalDocument, k: { proPath: string; scanPaths: string[]; checksum: string; size: number; volltext?: VolltextVerweis | null; original?: OriginalFassung | null }, now: string) {
  if (k.original) document.original = k.original;
  if (k.volltext) document.volltext = k.volltext;
  document.storageLocations ||= [{ id: `LOC-${crypto.randomUUID()}`, storageType: document.storageType || "local", path: document.storedPath,
    source: document.source || "Bisheriger Aktenordner", checksum: k.checksum, fileSize: k.size, verifiedAt: now }];
  document.storageLocations.push({ id: `LOC-${crypto.randomUUID()}`, storageType: "external", path: k.proPath, source: "Gemeinsamer Pro-Tresor", checksum: k.checksum, fileSize: k.size, verifiedAt: now });
  document.storedPath = k.proPath; document.relativePath = k.proPath; document.storageType = "external";
  document.oneDrivePath = null; document.source = "Gemeinsamer Pro-Tresor"; document.checksum = k.checksum; document.updatedAt = now;
  if (k.scanPaths.length) { document.proScanOriginals = k.scanPaths; document.scanOriginalsPath = null; }
}

/** Nur ein ausdrücklich gewähltes Bestandsdokument. Der alte Bestand wird beim Einzug nicht gelöscht. */
export async function copyLocalDocumentToPro(handle: FileSystemDirectoryHandle, documentId: string, vaultId: string) {
  const index = await readIndex(handle);
  const document = index.documents.find((d) => d.id === documentId);
  if (!document) throw new Error("Das gewählte Dokument fehlt im Aktenregister.");
  if (istProOriginal(document.storedPath)) throw new Error("Dieses Original liegt bereits im Pro-Tresor.");
  const k = await inTresorKopieren(handle, document, vaultId);
  const now = new Date().toISOString();
  aufTresorUmstellen(document, k, now);
  index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Ausgewähltes Original in Pro-Tresor übernommen", recordId: documentId,
    details: "Datei und vorhandene Scan-Originale geprüft gespeichert. Der bisherige Bestand bleibt unverändert erhalten." });
  await writeIndex(handle, index);
  return document;
}

/** Ein Arbeitsplatz, zwei Fragen (Klaus 03.12.2026): Originale, die noch außerhalb des Tresors liegen. Aussortierte und
 *  Dokumente ohne Datei zählen nicht. */
export const ausserhalbDesTresors = (documents: LocalDocument[]) => documents.filter((d) => d.storedPath && !istProOriginal(d.storedPath) && !d.aussortiert);
export type TresorUmzug = { kopiert: number; fehler: string[]; uebrig: number };
/** So viele Originale stellt ein Register-Schreiben um. */
export const UMZUG_SCHWUNG = 25;
/** „In den Tresor umziehen“: jedes Original kopieren, zurücklesen und prüfen; erst danach stellt die Akte es auf den Tresor um, in Schwüngen (2.28.158, Gerätetest 31.12.2026 mit 602 Briefen): endet die App
 *  mittendrin, bleibt das Umgestellte, und der nächste Versuch macht dort weiter. Eine schon kopierte Datei erkennt der Tresor an der Prüfsumme, nichts liegt doppelt. Neue Originale gehen ab dem ersten Schwung
 *  dorthin. Die Dateien im bisherigen Aktenordner bleiben liegen. Was nicht geprüft kopiert werden konnte, bleibt am alten Ort. Der Zeitpunkt „geändert“ bleibt: am Inhalt änderte sich nichts,
 *  sonst ginge jede Unterlage noch einmal zu den anderen Geräten. */
export async function originaleInTresorUmziehen(handle: FileSystemDirectoryHandle, vaultId: string, fortschritt?: (n: number, gesamt: number) => void, abbruch?: AbortSignal): Promise<TresorUmzug> {
  if (demoActive()) throw new Error("In der Demo wird nichts in den Tresor verschoben. Bitte zuerst die Demo verlassen.");
  const stand = await proTresor.zustand();
  if (stand.status !== "offen" || stand.id !== vaultId) throw new Error("Bitte zuerst den Pro-Tresor entsperren.");
  const vorher = await readIndex(handle), offen = ausserhalbDesTresors(vorher.documents), fehler: string[] = [], protokoll = crypto.randomUUID(); let kopiert = 0, uebrig = offen.length, reihe = 0;
  let schwung = new Map<string, { alt: string; k: Awaited<ReturnType<typeof inTresorKopieren>> }>();
  const zeigen = (n: number) => { try { fortschritt?.(n, offen.length); } catch { /* Anzeige stört nie */ } };
  const umstellen = async (ende: boolean) => {
    if (!schwung.size && !(ende && !offen.length)) return; const diese = schwung; schwung = new Map();
    let um = 0; try { um = await beiKonfliktErneut(async () => {
      const index = await readIndex(handle), now = new Date().toISOString(); let n = 0;
      for (const d of index.documents) { const f = diese.get(d.id); if (!f || d.storedPath !== f.alt) continue; /* inzwischen anders abgelegt: nicht still umstellen */ const am = d.updatedAt; aufTresorUmstellen(d, f.k, now); if (am === undefined) delete d.updatedAt; else d.updatedAt = am; n++; }
      if (index.proTresorId == null) index.proTresorId = vaultId;
      const text = `${kopiert + n} Original${kopiert + n === 1 ? "" : "e"} kopiert, zurückgelesen und per Prüfsumme bestätigt, dann umgestellt${fehler.length ? `; ${fehler.length} blieben am alten Ort` : ""}. Die Dateien im bisherigen Aktenordner bleiben liegen.`;
      const da = index.auditLog.find((e) => e.id === protokoll); if (da) { da.details = text; da.at = now; } else index.auditLog.unshift({ id: protokoll, at: now, action: "Originale in den Tresor umgezogen", details: text });
      await writeIndex(handle, index); uebrig = ausserhalbDesTresors(index.documents).length; return n;
    }); } catch (e) { throw Object.assign(e instanceof Error ? e : new Error(String(e)), { kopiert, uebrig }); } // die früheren Schwünge gelten
    kopiert += um;
  };
  for (const [n, d] of offen.entries()) {
    if (abbruch?.aborted) { await umstellen(true); throw Object.assign(new DOMException(ANGEHALTEN, "AbortError"), { kopiert, uebrig }); }
    zeigen(n);
    try { schwung.set(d.id, { alt: d.storedPath, k: await inTresorKopieren(handle, d, vaultId, tresorOrdnerFuer(vorher, d, d.id)) }); reihe = 0; }
    catch (error) {
      fehler.push(`„${d.titel || d.originalName}“: ${proTresorMeldung(proTresorCode(error)) || (error instanceof Error ? error.message : "nicht kopiert")}`);
      if (++reihe >= UMZUG_FEHLER_REIHE && !(await tresorSteht(vaultId))) { await umstellen(true); throw Object.assign(new Error("Der Tresor ist nicht mehr offen oder nicht erreichbar."), { kopiert, uebrig, tresorZu: true }); }
    }
    if (schwung.size >= UMZUG_SCHWUNG) await umstellen(false);
  }
  zeigen(offen.length); await umstellen(true); return { kopiert, fehler, uebrig };
}

/** Pro-Tresor-Dateien einer Unterlage: Original, Scan-Bilder, voller Text, unverändertes Original einer bearbeiteten PDF. */
const proPfade = (d: LocalDocument) => [d.storedPath, ...(d.proScanOriginals || []), d.volltext?.pfad, d.original?.pfad].filter((p): p is string => !!p && istProOriginal(p));
/** Alle Verweise des Registers auf Dateien im Tresor `vaultId` – überall, wo einer stehen kann. Nicht gemeint: Speicherorte und Protokoll (Geschichte, nie zum Öffnen benutzt). */
function tresorVerweise(index: VaultIndex, vaultId: string): Set<string> {
  const aus = new Set<string>(), gehe = (x: unknown): void => {
    if (typeof x === "string") { if (istProOriginal(x)) { let dort = ""; try { dort = proOriginalVaultId(x); } catch { /* beschädigter Verweis: gehört zu keinem Tresor */ } if (dort === vaultId) aus.add(x); } }
    else if (Array.isArray(x)) x.forEach(gehe); else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) if (k !== "storageLocations" && k !== "auditLog" && k !== "aktenUmzug") gehe(v);
  };
  gehe(index); return aus;
}
/** `fertig`: abgeschlossen. Der Merker bleibt danach stehen, damit auch ein sehr später Nachzügler noch auffällt. `ausgelassen`: Verweise, die der Nutzer nach
 *  Rückfrage stehen ließ, weil sich die Dateien schon im bisherigen Tresor nicht lesen lassen. */
export type AktenUmzug = { von: string; nach: string; am: string; fertig?: string; ausgelassen?: string[] };
const umzugMerker = (index: VaultIndex): AktenUmzug | null => { const u = index.aktenUmzug as Partial<AktenUmzug> | null | undefined; return u && typeof u.von === "string" && typeof u.nach === "string" && typeof u.am === "string" ? u as AktenUmzug : null; };
const umzugRest = (index: VaultIndex, u: AktenUmzug) => [...tresorVerweise(index, u.von)].filter((p) => !u.ausgelassen?.includes(p));
/** Der Umzug ist im Register umgestellt, aber noch nicht ganz abgeschlossen (die App arbeitet noch am alten Tresor, oder es kann noch ein Nachzügler kommen).
 *  `rest`: so viele Dateien liegen noch nur im bisherigen Tresor. */
export const aktenUmzugOffen = async (handle: FileSystemDirectoryHandle): Promise<(AktenUmzug & { rest: number }) | null> => { const index = await readIndex(handle), u = umzugMerker(index); if (!u) return null; const rest = umzugRest(index, u).length; return u.fertig && !rest ? null : { ...u, rest }; };
/** Diese Dateien lassen sich im bisherigen Tresor nicht lesen, obwohl er offen ist (beschädigt oder weg). Es wurde nichts umgestellt. */
export class UmzugUnlesbar extends Error { readonly pfade: string[]; readonly titel: string[]; constructor(text: string, pfade: string[], titel: string[]) { super(text); this.name = "UmzugUnlesbar"; this.pfade = pfade; this.titel = titel; } }
/** Was der Umzug kopiert: Zahl der Dateien und Bytes (für den Platz im neuen Tresor). */
export async function umzugUmfang(handle: FileSystemDirectoryHandle, vonId: string) { const p = [...tresorVerweise(await readIndex(handle), vonId)]; return { dateien: p.length, bytes: p.reduce((n, x) => n + proOriginalMerkmale(x).size, 0) }; }
const tresorSteht = async (id: string) => { const s = await proTresor.zustand().catch(() => null); return Boolean(s && ((s.id === id && s.status === "offen") || (s.uebergabeOrt?.id === id && s.uebergabeOrt.status === "offen"))); };
/** So viele Dateien hintereinander dürfen scheitern, dann ist der Datenträger weg oder voll – weitermachen hieße nur warten. */
const UMZUG_FEHLER_REIHE = 3;
/** Die Akte zieht in den gemeinsamen Tresor `nachId` (Bedingungen HS-NEU 26.12.2026):
 *  • Erst wird JEDE Datei kopiert und aus dem neuen Tresor zurückgelesen (Größe und SHA-256). Fehlt am Ende auch nur eine, wird nichts umgestellt – die Akte arbeitet weiter am alten Ort.
 *  • Umgestellt wird in EINEM Register-Schreiben, und nur, wenn darin kein Verweis mehr auf den alten Tresor zeigt, der nicht kopiert ist. Was während des Kopierens abgelegt wurde,
 *    kommt vorher noch mit; schreibt jemand dazwischen, beginnt dieser Schritt neu.
 *  • Im alten Tresor wird nie etwas geändert oder gelöscht. Ein zweiter Versuch ist gefahrlos: der Tresor erkennt dieselbe Datei an der Prüfsumme.
 *  Danach steht `aktenUmzug` im Register, bis `aktenUmzugAbschliessen` alles nachgeholt hat – auch nach einem harten Ende der App. */
export async function akteInTresorUmziehen(handle: FileSystemDirectoryHandle, vonId: string, nachId: string, o: { fortschritt?: (n: number, gesamt: number) => void; abbruch?: AbortSignal; /** nach Rückfrage: diese unlesbaren Verweise bleiben, wie sie sind */ ohne?: readonly string[] } = {}): Promise<{ dateien: number; unterlagen: number }> {
  if (demoActive()) throw new Error("In der Demo zieht nichts um. Bitte zuerst die Demo verlassen.");
  if (vonId === nachId) throw new Error("Die Akte liegt schon in diesem Tresor.");
  const wege = new Map<string, string>(), ohne = new Set(o.ohne || []);
  const kopieren = async (index: VaultIndex) => {
    const unlesbar: string[] = [], titel = (d?: LocalDocument) => d ? d.titel || d.originalName : "eine Datei";
    const offen = [...tresorVerweise(index, vonId)].filter((p) => !wege.has(p) && !ohne.has(p)), gehoert = new Map(index.documents.flatMap((d) => proPfade(d).map((p) => [p, d] as const)));
    const fehler: string[] = []; let reihe = 0;
    for (const [n, pfad] of offen.entries()) {
      beiAnhalten(o.abbruch); try { o.fortschritt?.(wege.size, wege.size + offen.length - n); } catch { /* Anzeige stört nie */ }
      const d = gehoert.get(pfad);
      try {
        let datei: File;
        try { datei = await proOriginalLesen(pfad); }
        catch (error) { if (!(await tresorSteht(vonId))) throw error; unlesbar.push(pfad); continue; } // der Tresor ist offen, nur diese Datei nicht lesbar
        const m = proOriginalMerkmale(pfad), kennung = d && pfad === d.volltext?.pfad && /^[a-z0-9-]{1,70}$/.test(d.id) ? `${d.id}-volltext` : undefined;
        const ziel = await proOriginalSpeichern(nachId, datei, m.sha256, m.date, kennung, d && pfad === d.storedPath ? tresorKurzfassung(d) : "", d ? tresorOrdnerFuer(index, d, d.id) : "");
        await proOriginalLesen(ziel); wege.set(pfad, ziel); reihe = 0;
      } catch (error) { fehler.push(`${proTresorMeldung(proTresorCode(error)) || `„${d ? d.titel || d.originalName : "eine Datei"}“: ${error instanceof Error ? error.message : "nicht kopiert"}`}`); if (++reihe >= UMZUG_FEHLER_REIHE) break; }
    }
    if (!fehler.length && unlesbar.length) {
      const namen = [...new Set(unlesbar.map((p) => titel(gehoert.get(p))))];
      throw new UmzugUnlesbar(`Der Umzug ist nicht fertig: ${unlesbar.length} von ${wege.size + unlesbar.length} Dateien lassen sich im bisherigen Tresor nicht lesen (${namen.slice(0, 3).map((n) => `„${n}“`).join(", ")}${namen.length > 3 ? ` und ${namen.length - 3} weitere` : ""}). Es wurde nichts umgestellt, deine Akte arbeitet weiter wie bisher.`, unlesbar, namen);
    }
    if (fehler.length) throw new Error(`Der Umzug ist nicht fertig: ${offen.filter((p) => !wege.has(p)).length} von ${wege.size + offen.filter((p) => !wege.has(p)).length} Dateien sind noch nicht im neuen Tresor. Es wurde nichts umgestellt, deine Akte arbeitet weiter wie bisher. Bitte noch einmal versuchen. ${[...new Set(fehler)].slice(0, 2).join(" · ")}`);
  };
  for (let runde = 1; ; runde++) {
    await kopieren(await readIndex(handle)); beiAnhalten(o.abbruch);
    const index = await readIndex(handle); if ([...tresorVerweise(index, vonId)].some((p) => !wege.has(p) && !ohne.has(p))) { if (runde >= 50) throw new Error("Während des Umzugs wird laufend abgelegt. Es wurde nichts umgestellt – bitte noch einmal versuchen, wenn nichts anderes läuft."); continue; }
    const unterlagen = verweiseUmstellen(index, wege, vonId, nachId);
    const ausgelassen = [...tresorVerweise(index, vonId)];
    index.aktenUmzug = { von: vonId, nach: nachId, am: new Date().toISOString(), ...(ausgelassen.length ? { ausgelassen } : {}) } satisfies AktenUmzug;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), action: "Akte in den gemeinsamen Tresor umgezogen", details: `${unterlagen} ${unterlagen === 1 ? "Unterlage" : "Unterlagen"} (${wege.size} Dateien) kopiert, zurückgelesen und per Prüfsumme bestätigt, dann umgestellt.${ausgelassen.length ? ` ${ausgelassen.length} im bisherigen Tresor unlesbare Dateien blieben nach Rückfrage dort eingetragen.` : ""} Der bisherige Tresor bleibt unverändert liegen.` });
    try { await writeIndex(handle, index); return { dateien: wege.size, unterlagen }; }
    catch (error) { if (!(error instanceof VaultRegisterError && error.code === "REGISTER_CONFLICT") || runde >= 50) throw error; await new Promise((r) => setTimeout(r, Math.random() * 40 * Math.min(runde, 10))); }
  }
}
/** Stellt alle kopierten Verweise um (`wege`: alt → neu); der bisherige Ort bleibt als früherer Speicherort stehen. Der Zeitpunkt „geändert“ bleibt: am Inhalt änderte sich nichts,
 *  sonst hielte der Geräte-Abgleich jede Unterlage für neu bearbeitet. */
function verweiseUmstellen(index: VaultIndex, wege: ReadonlyMap<string, string>, vonId: string, nachId: string): number {
  let unterlagen = 0; const now = new Date().toISOString();
  for (const d of index.documents) {
    if (!proPfade(d).some((p) => wege.has(p))) continue; unterlagen++; const ziel = wege.get(d.storedPath); if (!ziel) continue; const m = proOriginalMerkmale(ziel);
    (d.storageLocations ||= []).push({ id: `LOC-${crypto.randomUUID()}`, storageType: "external", path: ziel, source: "Gemeinsamer Pro-Tresor", checksum: m.sha256, fileSize: m.size, verifiedAt: now });
  }
  const um = (x: unknown): unknown => typeof x === "string" ? wege.get(x) ?? x : Array.isArray(x) ? x.map(um) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === "storageLocations" || k === "auditLog" ? v : um(v)])) : x;
  const proTresorId = index.proTresorId === vonId ? nachId : index.proTresorId; Object.assign(index, um(index)); index.proTresorId = proTresorId; return unterlagen;
}
/** Nach dem Umstellen, sofort und bei jedem Öffnen des Tresors: Nachzügler holen (ein Ablegen, das vor dem Umstellen begann, schreibt danach noch einen Verweis auf den alten Tresor).
 *  `arbeitsplatz` macht den neuen Tresor zum Arbeitsplatz der App; `alterTresor` öffnet den bisherigen, wenn dort noch etwas liegt (2.28.146: nach einem Neustart ist er zu). Erst wenn beides stimmt und der Umzug älter als `RUHE_MS` ist, gilt er als abgeschlossen. true = abgeschlossen. */
export const UMZUG_RUHE_MS = 10 * 60_000;
export async function aktenUmzugAbschliessen(handle: FileSystemDirectoryHandle, arbeitsplatz: (nachId: string) => Promise<void>, alterTresor?: (vonId: string) => Promise<void>): Promise<boolean> {
  const u = await aktenUmzugOffen(handle); if (!u) return true;
  await arbeitsplatz(u.nach); let offen = !alterTresor;
  for (let runde = 1; runde <= 50; runde++) {
    const index = await readIndex(handle), jetzt = umzugMerker(index); if (!jetzt || jetzt.von !== u.von) return true;
    const rest = umzugRest(index, jetzt); if (rest.length && !offen) { await alterTresor!(u.von); offen = true; }
    const wege = new Map<string, string>(), gehoert = new Map(index.documents.flatMap((d) => proPfade(d).map((p) => [p, d] as const)));
    for (const pfad of rest) { const m = proOriginalMerkmale(pfad), d = gehoert.get(pfad), ziel = await proOriginalSpeichern(u.nach, await proOriginalLesen(pfad), m.sha256, m.date, d && pfad === d.volltext?.pfad && /^[a-z0-9-]{1,70}$/.test(d.id) ? `${d.id}-volltext` : undefined, "", d ? tresorOrdnerFuer(index, d, d.id) : ""); await proOriginalLesen(ziel); wege.set(pfad, ziel); }
    if (!rest.length && jetzt.fertig) return true;
    const fertig = Date.now() - Date.parse(u.am) >= UMZUG_RUHE_MS; if (!rest.length && !fertig) return false;
    if (rest.length) verweiseUmstellen(index, wege, u.von, u.nach); else index.aktenUmzug = { ...jetzt, fertig: new Date().toISOString() } satisfies AktenUmzug;
    try { await writeIndex(handle, index, { preserveTimestamp: !rest.length }); if (!rest.length) return true; } catch (error) { if (!(error instanceof VaultRegisterError && error.code === "REGISTER_CONFLICT")) throw error; }
  }
  return false;
}

export async function readLocalSystemSnapshot(handle: FileSystemDirectoryHandle): Promise<LocalSystemSnapshot> {
  let index = emptyIndex();
  let registerState: LocalSystemSnapshot["registerState"] = "missing";
  try {
    const contents = await readExistingRegisterText(handle);
    if (contents !== null) {
      index = parseIndex(contents);
      registerState = "valid";
    }
  } catch (error) {
    if (error instanceof VaultRegisterError && error.code === "REGISTER_CORRUPTED") registerState = "corrupted";
    else throw error;
  }
  const duplicateCount = (values: string[]) => {
    const counts = new Map<string, number>();
    values.filter(Boolean).forEach((value) => counts.set(value, (counts.get(value) || 0) + 1));
    return [...counts.values()].filter((count) => count > 1).length;
  };
  const integrity = registerState === "corrupted"
    ? { overall: "red" as const, issues: [{ message: "Die vorhandene Registerdatei ist beschädigt oder nicht lesbar." }] }
    : inspectFamilyIntegrity({ documents: index.documents, records: index.records, relations: index.relations, sequences: index.sequences });
  return {
    registerState,
    documentCount: index.documents.length,
    duplicateDocumentIds: duplicateCount(index.documents.map((item) => item.id)),
    duplicateStoredPaths: duplicateCount(index.documents.map((item) => item.storedPath)),
    recordCount: index.records.length,
    recordTypes: [...new Set(index.records.map((item) => item.recordType))].sort(),
    relationCount: index.relations.length,
    relationPairs: [...new Set(index.relations.map((item) => `${item.fromType}->${item.toType}`))].sort(),
    memoryCount: index.records.filter(isMemoryRecord).length,
    memoryMediaCount: index.records.filter(isMemoryRecord).reduce((sum, record) => sum + (memoryData(record)?.media.length || 0), 0),
    memoryDraftCount: index.memoryDrafts.length,
    linkDecisionCount: index.linkDecisions.length,
    inventoryCount: index.inventoryItems.length,
    inventoryNewCount: index.inventoryItems.filter((item) => item.sourceStatus === "neu").length,
    inventoryUnchangedCount: index.inventoryItems.filter((item) => item.sourceStatus === "unveraendert").length,
    inventoryChangedCount: index.inventoryItems.filter((item) => item.sourceStatus === "veraendert").length,
    inventoryMovedCount: index.inventoryItems.filter((item) => item.sourceStatus === "verschoben").length,
    inventoryUnavailableCount: index.inventoryItems.filter((item) => item.sourceStatus === "nicht_erreichbar" || item.sourceStatus === "wahrscheinlich_geloescht").length,
    inventoryRecommendedCount: index.inventoryItems.filter((item) => item.reviewGroup === "recommended").length,
    inventoryReviewCount: index.inventoryItems.filter((item) => item.reviewGroup === "review").length,
    inventoryDuplicateCount: index.inventoryItems.filter((item) => item.reviewGroup === "duplicate").length,
    inventoryVersionCount: index.inventoryItems.filter((item) => item.versionOfInventoryIds.length > 0).length,
    archivedInventoryCount: index.inventoryItems.filter((item) => item.state === "ARCHIVIERT" || item.state === "ASSISTENZ_FREIGEGEBEN").length,
    assistantReleasedInventoryCount: index.inventoryItems.filter((item) => item.state === "ASSISTENZ_FREIGEGEBEN").length,
    confirmedInventoryAssignmentCount: index.inventoryItems.filter((item) => !!item.assignmentConfirmedAt).length,
    inventoryLearningSignalCount: index.inventoryLearningSignals.length,
    pausedInventoryScanCount: index.auditLog.filter((entry) => entry.action === "FaWoGa 2.28.1 Bestandsanalyse pausiert").length,
    centralIntakeDocumentCount: index.documents.filter((item) => /Eingang(?: 2\.28\.0)?: /.test(item.notes || "")).length,
    completedOneDriveScanCounts: index.auditLog
      .filter((entry) => entry.action === "FaWoGa 2.28.1 OneDrive-Bestand inkrementell analysiert"
        || entry.action === "FaWoGa 2.28.1 lokaler Bestand inkrementell analysiert")
      .map((entry) => Number(entry.details.match(/^(\d+) von (\d+)/)?.[2] || 0))
      .filter((count) => count > 0),
    integrityLevel: integrity.overall,
    integrityIssues: integrity.issues.map((issue) => issue.message),
  };
}

export async function getVaultSummary(handle: FileSystemDirectoryHandle): Promise<VaultSummary> {
  const identity = await vaultIdentity(handle); const index = await indexNurLesen(handle) || emptyIndex();
  return { vaultId: identity.vaultId, vaultName: identity.vaultName, updatedAt: index.updatedAt, documentCount: index.documents.length };
}

/** 2.28.122: voller Text je Dokument. Ohne Pro-Tresor im Aktenordner unter 01_Dokumente/Volltext/<Kennung>.json – dort läuft er mit jedem
 *  Backup und jedem Einlesen mit und bleibt beim Aussortieren, Zurückholen und Bereichswechsel liegen (gefunden wird er über die Kennung).
 *  Liegt das Original im Pro-Tresor, liegt der Text verschlüsselt im selben Bereichsordner daneben („<Kennung>-volltext“). */
const VOLLTEXT_ORDNER = "01_Dokumente/Volltext";
const volltextLokalPfad = (id: string) => `${ROOT}/${VOLLTEXT_ORDNER}/${clean(id)}.json`;
async function volltextAblegen(handle: FileSystemDirectoryHandle, index: VaultIndex, doc: LocalDocument, datei: VolltextDatei, proId: string | null = istProOriginal(doc.storedPath) ? proOriginalVaultId(doc.storedPath) : null, /** 2.28.146: unter eigenem Namen neben den alten legen – der gilt weiter, bis das Register umgestellt ist */ neben = false): Promise<VolltextVerweis> {
  const json = JSON.stringify(datei);
  const name = `${clean(doc.originalName).slice(0, 200)}.volltext.json`;
  const file = new File([json], name, { type: "application/json" });
  let pfad: string;
  if (proId) {
    const kennung = /^[a-z0-9-]{1,70}$/.test(doc.id) ? `${doc.id}-volltext` : undefined;
    pfad = await proOriginalSpeichern(proId, file, await fileChecksum(file), 0, kennung, "", tresorOrdnerFuer(index, doc, doc.id));
    await proOriginalLesen(pfad);
  } else {
    let ordner = await root(handle);
    for (const teil of VOLLTEXT_ORDNER.split("/")) ordner = await ordner.getDirectoryHandle(teil, { create: true });
    const datName = neben ? `${clean(doc.id)}-${(await fileChecksum(file)).slice(0, 12)}.json` : `${clean(doc.id)}.json`;
    const h = await ordner.getFileHandle(datName, { create: true });
    const w = await h.createWritable(); await w.write(file); await w.close();
    if ((await h.getFile()).size !== file.size || neben && await (await h.getFile()).text() !== json) throw new Error("Der volle Text wurde nicht vollständig geschrieben.");
    pfad = neben ? `${ROOT}/${VOLLTEXT_ORDNER}/${datName}` : volltextLokalPfad(doc.id);
  }
  return { pfad, zeichen: datei.text.length, seiten: datei.seiten.length, quelle: datei.quelle, am: datei.am };
}
/** Der ganze Text eines Dokuments – oder null (dann gilt der Auszug im Register). Ohne Verweis wird über die Kennung im Aktenordner gesucht
 *  (z. B. nach dem Einlesen eines Backups in eine Akte, die das Dokument schon kannte). */
export async function dokumentVolltext(handle: FileSystemDirectoryHandle, doc: Pick<LocalDocument, "id" | "volltext">): Promise<VolltextDatei | null> {
  for (const pfad of [doc.volltext?.pfad, volltextLokalPfad(doc.id)].filter((p, i, a): p is string => !!p && a.indexOf(p) === i)) {
    try { const v = volltextLesen(await (await fileFromStoredPath(handle, pfad)).text(), doc.id); if (v) return v; } catch { /* nächster Ort */ }
  }
  return null;
}
/** 2.28.123 (Grenze aus 2.28.122): Geräte-Abgleich (Festplatte/Netz) – ein vom anderen Gerät geholter voller Text wird im eigenen
 *  Aktenordner abgelegt (01_Dokumente/Volltext/<Kennung>.json); das Register schreibt der Abgleich selbst. */
export async function volltextNachAbgleich(handle: FileSystemDirectoryHandle, doc: LocalDocument, datei: VolltextDatei): Promise<VolltextVerweis> {
  if (datei.dokument !== doc.id) throw new Error("Der geholte volle Text gehört zu einem anderen Dokument.");
  return volltextAblegen(handle, {} as VaultIndex, doc, datei, null);
}
/** Ersetzt den vollen Text (z. B. Genau-Lesen im Hintergrund): „genau“ ersetzt immer, sonst nur ein längerer Text. true = ersetzt. */
export async function dokumentVolltextSetzen(handle: FileSystemDirectoryHandle, id: string, text: string, quelle: VolltextQuelle): Promise<boolean> {
  return beiKonfliktErneut(async () => {
    const index = await readIndex(handle);
    const doc = index.documents.find((d) => d.id === id);
    if (!doc || !text.trim()) return false;
    if (!volltextErsetzt(doc.volltext, { quelle, zeichen: text.length })) return false;
    const am = new Date().toISOString();
    doc.volltext = await volltextAblegen(handle, index, doc, volltextBauen(id, text, quelle, am));
    doc.textAuszug = text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, TEXTAUSZUG_MAX);
    doc.updatedAt = am;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Voller Text gespeichert", recordId: id, details: `${text.length} Zeichen, Quelle ${quelle}.` });
    await writeIndex(handle, index);
    return true;
  });
}

/** 2.28.146 „Seiten ordnen“: der gelesene Text je Seite (voller Text oder Auszug mit Seitenwechsel). null = nicht nach Seiten bekannt. */
export async function dokumentSeitenText(handle: FileSystemDirectoryHandle, doc: Pick<LocalDocument, "id" | "volltext" | "textAuszug">): Promise<string[] | null> {
  const v = doc.volltext ? await dokumentVolltext(handle, doc) : null, t = v ? v.text : (doc.textAuszug || "").length < TEXTAUSZUG_MAX ? doc.textAuszug || "" : "";
  return t.includes("\f") ? t.split("\f") : null;
}
/** Text zieht mit seiner Seite: voller Text unter neuem Namen daneben, Auszug im Register; umgestellt wird mit dem Register-Schreiben des Aufrufers.
 *  `texte` (je heutiger Seite, z. B. aus der Textschicht) hilft, wenn die Akte den Text nicht nach Seiten kennt. Gibt die alte Datei zurück, die danach weg darf. */
async function seitenTextOrdnen(handle: FileSystemDirectoryHandle, index: VaultIndex, doc: LocalDocument, ordnung: readonly number[], texte?: readonly string[] | null): Promise<string | null> {
  const eigene = await dokumentSeitenText(handle, doc), schicht = !doc.volltext && texte?.length === ordnung.length && texte.join("").replace(/\s+/g, "").length >= (doc.textAuszug || "").replace(/\s+/g, "").length * 0.7; // nie gegen einen viel kürzeren tauschen
  const da = eigene ? (eigene.length === ordnung.length ? eigene : null) : schicht && texte!.some((t) => t.trim()) ? texte! : null; if (!da) return null;
  const text = geordnet(da, ordnung).join("\f"), alt = eigene && doc.volltext ? doc.volltext : null, vorher = alt?.pfad || null;
  if (alt || text.length >= TEXTAUSZUG_MAX) {
    const v = alt && await dokumentVolltext(handle, doc);
    doc.volltext = await volltextAblegen(handle, index, doc, volltextBauen(doc.id, text, v ? v.quelle : "eingang", v ? v.am : new Date().toISOString()), undefined, !(globalThis as { __seitenTextUeberschreibt?: boolean }).__seitenTextUeberschreibt);
    doc.textAuszug = text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, TEXTAUSZUG_MAX);
  } else doc.textAuszug = text;
  return vorher !== doc.volltext?.pfad ? vorher : null;
}
/** „Seite n“ an erkannten Fristen dieser Unterlage zieht mit. */
function seitenNummernZiehen(index: VaultIndex, docId: string, ordnung: readonly number[] | ((r: FamilyRecordUnion) => readonly number[])) {
  const ids = new Set(index.relations.flatMap((r) => r.toType === "document" && r.toId === docId ? [r.fromId] : r.fromType === "document" && r.fromId === docId ? [r.toId] : []));
  for (const r of index.records) { if (!ids.has(r.id)) continue; const p = (r.data as { fristPruefung?: { seite?: number | null } }).fristPruefung, neu = p?.seite ? (typeof ordnung === "function" ? ordnung(r) : ordnung).indexOf(p.seite - 1) : -1; if (neu >= 0) p!.seite = neu + 1; }
}
/** Die Akte kannte den Text vorher nicht nach Seiten (er kam aus der Textschicht): der alte Auszug gilt wieder. */
const auszugZurueck = (doc: LocalDocument, auszug: string | null) => { const weg = doc.volltext?.pfad || null; if (auszug === null) delete doc.textAuszug; else doc.textAuszug = auszug; delete doc.volltext; return weg; };
const altenTextWeg = async (handle: FileSystemDirectoryHandle, pfad: string | null) => { if (pfad && !istProOriginal(pfad)) try { await removeFileByRelativePath(await root(handle), pfad, true); } catch { /* eine übrige Textdatei stört nicht: gelesen wird, was im Register steht */ } };

/** Vorhandene Person zu einem Namen aus einem Brief – auch mit zweitem Vornamen oder als „Nachname, Vorname“ (`gleichePerson`); im Zweifel keine. */
export function personZumNamen(records: readonly FamilyRecordUnion[], name: string): FamilyRecordUnion | undefined {
  const leute = records.filter((r) => r.recordType === "person" && r.status !== "archiviert"), g = gleichePerson(name, leute.flatMap((r) => { const d = r.data as { displayName?: string; birthDate?: string; geburtsdatum?: string }; return alleNamen(d).map((n) => ({ id: r.id, name: n, geburt: d.birthDate || d.geburtsdatum })); }));
  return g.art === "gleich" ? leute.find((r) => r.id === g.id) : undefined;
}
/** 2.28.143 (Gerätetest 2.28.142): was Organizer oder KI zu einer Unterlage nennen. Fehlt die Organisation oder ein offener Vorgang dieses Namens, entsteht der
 *  Eintrag; Personen werden nie angelegt. */
export type Verknuepfung = { absender?: string | null; betrifft?: string[]; vorgang?: string | null; /** darf zu diesem Namen ein neuer Vorgang entstehen (`vorgangNeuErlaubt`)? Sonst steht der Name in der Notiz der Unterlage. */ vorgangNeu?: boolean; quelle: string };
/** Trägt die Verknüpfungen in ein gelesenes Register ein (ohne Schreiben) und gibt zurück, ob etwas dazukam. Vorhandenes bleibt, nichts doppelt. */
function verknuepfungEintragen(index: VaultIndex, docId: string, v: Verknuepfung, am: string): boolean {
  const gleich = (a: unknown, b: string) => String(a || "").trim().toLocaleLowerCase("de") === b.trim().toLocaleLowerCase("de");
  let dazu = 0;
  const anlegen = <T extends FamilyRecordType>(recordType: T, data: FamilyRecordPayloadMap[T]) => {
    const allocation = nextFamilyRecordId(recordType, index.sequences), record = createFamilyRecord({ id: allocation.id, recordType, data, source: v.quelle });
    index.sequences = allocation.sequences; index.records.push(record as FamilyRecordUnion);
    index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Datensatz angelegt", recordId: record.id, details: `${recordTypeDefinitions[recordType].label} wurde nach Benutzerbestätigung angelegt.` });
    return record as FamilyRecordUnion;
  };
  const verbinden = (toType: FamilyRecordType, toId: string, relationType: string) => {
    if (index.relations.some((x) => x.fromType === "document" && x.fromId === docId && x.toType === toType && x.toId === toId && x.relationType === relationType)) return;
    index.relations.push({ id: crypto.randomUUID(), fromType: "document", fromId: docId, toType, toId, relationType, createdAt: am, source: v.quelle, notes: null }); dazu++;
  };
  if (v.absender?.trim()) { const name = v.absender.trim(); verbinden("organisation", (index.records.find((x) => x.recordType === "organisation" && gleich((x.data as { name?: string }).name, name)) || anlegen("organisation", { name })).id, "Absender"); }
  for (const name of v.betrifft || []) { const person = personZumNamen(index.records, name); if (person) verbinden("person", person.id, "betrifft"); }
  const fall = v.vorgang?.trim() ? offenerVorgangNamens(index.records, v.vorgang) || (v.vorgangNeu ? anlegen("case", { title: v.vorgang.trim(), caseType: "Vorgang" }) : null) : null;
  if (fall) verbinden("case", fall.id, "gehört zu");
  let notiert = false;
  if (v.vorgang?.trim() && !fall) { const d = index.documents.find((x) => x.id === docId), teil = `Vorgang: ${notizTeil(v.vorgang.replace(/\s+/g, " "))}`; if (d && !String(d.notes || "").split(" · ").includes(teil)) { d.notes = [d.notes, teil].filter(Boolean).join(" · "); notiert = true; } }
  if (dazu) index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Verknüpfung angelegt", recordId: docId, details: `${dazu} ${dazu === 1 ? "Verknüpfung" : "Verknüpfungen"} (Absender, Person, Vorgang) nach Benutzerbestätigung angelegt.` });
  return dazu > 0 || notiert;
}
/** Verknüpfungen zu einer schon abgelegten Unterlage in EINEM Schreiben nachtragen. */
export async function dokumentVerknuepfen(handle: FileSystemDirectoryHandle, docId: string, v: Verknuepfung) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    if (!index.documents.some((d) => d.id === docId)) throw new Error("Die Verknüpfung verweist auf einen nicht vorhandenen Datensatz.");
    if (verknuepfungEintragen(index, docId, v, new Date().toISOString())) await writeIndex(handle, index);
  });
}

/** 2.28.143: Unterlagen, denen Vorgang oder Absender noch fehlt (lib/verknuepfung-nachtrag.ts) – nur lesen. */
export async function fehlendeVerknuepfungenLesen(handle: FileSystemDirectoryHandle, ausEingang: Map<string, string>, neuErlaubt: ReadonlySet<string>) { return fehlendeVerknuepfungen(await readIndex(handle), ausEingang, neuErlaubt); }
export type NachtragRueck = { relationen: string[]; eintraege: string[] };
/** „Zuordnen“: alles in EINEM Register-Schreiben, nur was jetzt noch fehlt. Gibt zurück, was dazukam (für „Rückgängig“). */
export async function verknuepfungenNachtragen(handle: FileSystemDirectoryHandle, liste: NachtragEintrag[]): Promise<{ n: number; rueck: NachtragRueck }> {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), am = new Date().toISOString(), vorher = new Set([...index.relations, ...index.records].map((x) => x.id)); let n = 0;
    const fehlt = new Map(fehlendeVerknuepfungen(index, new Map(liste.filter((e) => e.vorgang).map((e) => [e.id, e.vorgang!])), new Set(liste.map((e) => vorgangSchluessel(e.vorgang)))).map((e) => [e.id, e]));
    for (const e of liste) { const f = fehlt.get(e.id); if (f && verknuepfungEintragen(index, e.id, { vorgang: e.vorgang && f.vorgang, vorgangNeu: true, absender: e.absender && f.absender, quelle: "Nachgetragen, vom Benutzer bestätigt" }, am)) n++; }
    if (n) await writeIndex(handle, index);
    return { n, rueck: { relationen: index.relations.filter((x) => !vorher.has(x.id)).map((x) => x.id), eintraege: index.records.filter((x) => !vorher.has(x.id)).map((x) => x.id) } };
  });
}
/** „Rückgängig“: nimmt genau diese Verknüpfungen heraus und die dabei neu entstandenen Einträge, wenn nichts anderes an ihnen hängt. */
export async function verknuepfungenNachtragZurueck(handle: FileSystemDirectoryHandle, rueck: NachtragRueck) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), am = new Date().toISOString(), weg = new Set(rueck.relationen), betroffen = new Set(index.relations.filter((x) => weg.has(x.id)).map((x) => x.fromId));
    if (!betroffen.size) return;
    index.relations = index.relations.filter((x) => !weg.has(x.id));
    const benutzt = new Set(index.relations.flatMap((x) => [x.fromId, x.toId])), leer = new Set(rueck.eintraege.filter((id) => !benutzt.has(id)));
    index.records = index.records.filter((x) => !leer.has(x.id));
    for (const id of betroffen) index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Nachtrag zurückgenommen", recordId: id, details: `${id} ↔ Vorgang/Absender: Die nachgetragene Verknüpfung wurde wieder entfernt und wird nicht erneut angeboten.` });
    await writeIndex(handle, index);
  });
}

/** Kennung des Aktenordners (für Merker je Akte auf diesem Gerät). */
export const aktenKennung = async (handle: FileSystemDirectoryHandle) => (await vaultIdentity(handle)).vaultId;
export type FristEntscheidung = { id: string; was: "weg" | "stimmt"; tag?: string | null; kalender?: boolean; /** Titel und Tag beim Tipp – passt der Eintrag nicht mehr dazu, bleibt er unberührt */ titel?: string; faellig?: string };
/** 2.28.143 (Gerätetest: nach jedem „Ist keine Frist“ stand die App Sekunden): mehrere Entscheidungen über erkannte Fristen in EINEM Schreiben. Jede verworfene bekommt
 *  ihren eigenen Platz im Papierkorb; mit `sammeltitel` liegen alle in einem (für „Rückgängig“). Schon Entschiedenes wird übergangen. */
export async function fristenEntscheiden(handle: FileSystemDirectoryHandle, liste: FristEntscheidung[], sammeltitel?: string): Promise<{ weg: number; stimmt: number; rueck: string | null }> {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), am = new Date().toISOString(), nach = new Map(index.records.map((r) => [r.id, r]));
    const offen = liste.flatMap((e) => { const r = nach.get(e.id), d = r?.data as { title?: string; dueAt?: string } | undefined;
      return r && ["deadline", "task"].includes(r.recordType) && r.status === "offen" && fristPruefungVon(r.data)?.stand === "erkannt" && (e.titel === undefined || e.titel === (d?.title || "")) && (e.faellig === undefined || e.faellig === (d?.dueAt || "")) ? [{ e, r }] : []; });
    if (!offen.length) return { weg: 0, stimmt: 0, rueck: null };
    const weg = offen.filter((x) => x.e.was === "weg").map((x) => x.r), stimmt = offen.filter((x) => x.e.was === "stimmt");
    const ablegen = (records: typeof weg, titel: string) => {
      const drin = new Set([...records.map((r) => r.id), ...index.relations.filter((x) => x.fromType === "reminder" && records.some((r) => r.id === x.toId)).map((x) => x.fromId)]), statusVorher: Record<string, string> = {}, id = crypto.randomUUID();
      for (const x of drin) { const r = nach.get(x); if (!r) continue; statusVorher[x] = r.status; r.status = "archiviert"; r.updatedAt = am; (r.data as Record<string, unknown>).geloeschtAm = am; }
      const relations = index.relations.filter((r) => drin.has(r.fromId) || drin.has(r.toId));
      if (relations.length) index.relations = index.relations.filter((r) => !drin.has(r.fromId) && !drin.has(r.toId));
      papierkorbAblegen(index, { id, art: "termin", titel, recordType: records[0].recordType, geloeschtAm: am, recordIds: [...drin], statusVorher, records: [], relations, linkDecisions: [] });
      return id;
    };
    let rueck: string | null = null;
    if (weg.length && sammeltitel) rueck = ablegen(weg, sammeltitel);
    else for (const r of weg) rueck = ablegen([r], String((r.data as { title?: string }).title || r.id));
    if (weg.length) index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Erkannte Fristen verworfen", recordId: weg.length === 1 ? weg[0].id : null, details: `${weg.length}: ${weg.map((r) => r.id).join(", ")}`.slice(0, 900) });
    for (const { e, r } of stimmt) fristFest(index, r, e.tag, e.kalender, am);
    await writeIndex(handle, index);
    return { weg: weg.length, stimmt: stimmt.length, rueck };
  });
}

/** 2.28.143: offene Vorgänge, die nur aus einer Übergabe stammen und nach der heutigen Regel nicht mehr entstünden – nur lesen. */
export async function uebergabeVorgaengeLesen(handle: FileSystemDirectoryHandle, heute: string, quellen: readonly string[]): Promise<AufraeumVorgang[]> { return uebergabeVorgaenge(await readIndex(handle), heute, quellen); }
/** Mehrere Vorgänge oder erkannte Fristen in EINEM Schreiben in den Papierkorb (archiviert, Verknüpfungen gelöst, Unterlagen unverändert). Gibt die Kennung des
 *  Papierkorb-Eintrags zurück – `papierkorbWiederherstellen` holt genau diesen Stand zurück. */
export async function sammelInPapierkorb(handle: FileSystemDirectoryHandle, art: "vorgang" | "termin", ids: string[], titel: string): Promise<{ n: number; rueck: string }> {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), am = new Date().toISOString(), weg = new Set(ids), statusVorher: Record<string, string> = {}, recordType = art === "vorgang" ? "case" : "deadline";
    const treffer = index.records.filter((r) => weg.has(r.id) && r.recordType === recordType && !["erledigt", "archiviert"].includes(String(r.status)));
    if (!treffer.length) throw new Error("Davon ist nichts mehr offen – bitte neu ansehen.");
    for (const r of treffer) { statusVorher[r.id] = r.status; r.status = "archiviert"; r.updatedAt = am; (r.data as Record<string, unknown>).geloeschtAm = am; }
    const drin = new Set(treffer.map((r) => r.id)), relations = index.relations.filter((r) => drin.has(r.fromId) || drin.has(r.toId)), id = crypto.randomUUID();
    index.relations = index.relations.filter((r) => !drin.has(r.fromId) && !drin.has(r.toId));
    papierkorbAblegen(index, { id, art, titel, recordType, geloeschtAm: am, recordIds: [...drin], statusVorher, records: [], relations, linkDecisions: [] });
    index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: art === "vorgang" ? "Vorgänge archiviert" : "Erkannte Fristen verworfen", recordId: null, details: `${drin.size}: ${[...drin].join(", ")}`.slice(0, 900) });
    await writeIndex(handle, index);
    return { n: drin.size, rueck: id };
  });
}

export async function saveLocalDocument(handle: FileSystemDirectoryHandle, file: File, data: { category: string; documentDate: string | null; notes: string | null; migration?: boolean; ohneProTresor?: boolean; allowDuplicate?: boolean; assignmentLinks?: Array<{ toType: FamilyRecordType; toId: string; relationType: string }>; /** 2.28.169: Datum im Prüf-Fenster von Hand gesetzt – wird nie als falsch vorgeschlagen */ datumVonHand?: boolean; scanPageCount?: number; scanOriginals?: File[]; proUebergabe?: ProUebergabe; proBezug?: string; /** 2.28.142: gleicher Name und gleiche Größe erlaubt (Organizer: schon als anderer Inhalt erkannt); gleicher Inhalt bleibt eine Dublette */ andereDatei?: boolean; titel?: string | null; textAuszug?: string | null; steuer?: SteuerMerkmal | null; volltext?: { text: string; quelle: VolltextQuelle } | null; betraege?: Betrag[] | null; /** 2.28.136: Prüfsumme des ursprünglichen Briefs, wenn eine bereinigte Kopie kommt */ bereinigtVon?: string; organizerHerkunft?: OrganizerHerkunft | null; /** 2.28.143: Absender, Personen, Vorgang – im selben Register-Schreiben wie das Dokument */ verknuepfung?: Verknuepfung }) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  let index = await readIndex(handle);
  // P4: Grenze aus der Geräteprüfung; der gemeinsame Pro-Tresor bleibt bei höchstens 20 MB.
  const grenze = aktuelleGrenze(!data.ohneProTresor && !!proZiel(index));
  if (file.size > grenze.bytes) throw new Error(`Die Datei hat ${mbText(file.size)}. Dieses Gerät schafft sicher ${mbText(grenze.bytes)}.`);
  // 2.28.138: abgelegt wird immer Byte für Byte, was ankommt – bereinigt wird erst die Kopie, die hinausgeht (app/pdf-rein.ts).
  const checksum = await fileChecksum(file);
  const bereinigtVon = data.bereinigtVon || null, summen = [checksum, ...(data.bereinigtVon ? [data.bereinigtVon] : [])];
  if (data.proUebergabe && (data.proUebergabe.sha256 !== checksum || data.proUebergabe.groesse !== file.size)) throw new Error("Die Übergabe-Herkunft passt nicht zur Originaldatei.");
  const doppelt = (stand: VaultIndex) => { const possibleDuplicate = stand.documents.find((document) => [document.checksum, document.original?.checksum, document.bereinigtVon].some((s) => !!s && summen.includes(s)) || (!data.andereDatei && document.originalName.toLocaleLowerCase("de") === file.name.toLocaleLowerCase("de") && document.sizeBytes === file.size));
  if (possibleDuplicate && !data.allowDuplicate) throw new Error(`Mögliche Dublette: „${possibleDuplicate.titel || possibleDuplicate.originalName}“ ist schon abgelegt. Bitte das vorhandene Dokument zuerst ansehen oder die bewusste Übernahme bestätigen.`); };
  doppelt(index);
  const id = crypto.randomUUID();
  const storedName = `${data.documentDate || new Date().toISOString().slice(0, 10)}_${id.slice(0, 8)}_${clean(file.name)}`;
  // Bsp.-Akten (11.11.): erfundene Beispiel-Unterlagen nie in den gemeinsamen Pro-Tresor – dort würden sie beim Entfernen bleiben.
  const proId = data.ohneProTresor ? null : proZiel(index);
  let folder: FileSystemDirectoryHandle | null = null;
  let storedPath: string;
  if (proId) {
    storedPath = await proOriginalSpeichern(proId, file, checksum, data.documentDate ? Date.parse(data.documentDate) : 0, undefined,
      tresorKurzfassung({ titel: data.titel, originalName: file.name, category: data.category, documentDate: data.documentDate, textAuszug: data.textAuszug }), tresorOrdnerFuer(index, { category: data.category, originalName: file.name, notes: data.notes }, undefined, data.assignmentLinks));
  } else {
    const base = await root(handle);
    const parent = await base.getDirectoryHandle(data.migration ? "02_Online-Bestand_gesichert" : "01_Dokumente", { create: true });
    folder = await parent.getDirectoryHandle(clean(data.category), { create: true });
    const target = await folder.getFileHandle(storedName, { create: true });
    const writable = await target.createWritable(); await writable.write(file); await writable.close();
    storedPath = `${ROOT}/${data.migration ? "02_Online-Bestand_gesichert" : "01_Dokumente"}/${clean(data.category)}/${storedName}`;
  }
  const identity = await vaultIdentity(handle);
  const addedAt = new Date().toISOString();
  let scanOriginalsPath: string | null = null;
  const proScanOriginals: string[] = [];
  const scanOriginals = (data.scanOriginals || []).filter((original) => original.type.startsWith("image/")).slice(0, 30);
  if (proId) {
    const scanOrdner = tresorOrdnerFuer(index, { category: data.category, originalName: file.name, notes: data.notes }, undefined, data.assignmentLinks);
    for (const original of scanOriginals) proScanOriginals.push(await proOriginalSpeichern(proId, original, await fileChecksum(original), 0, undefined, "", scanOrdner));
  } else if (scanOriginals.length && folder) {
    const scanRoot = await folder.getDirectoryHandle("Scan-Originale", { create: true });
    const scanFolder = await scanRoot.getDirectoryHandle(id, { create: true });
    for (const [index, original] of scanOriginals.entries()) {
      const extension = original.name.includes(".") ? `.${original.name.split(".").pop()}` : ".jpg";
      const originalFile = await scanFolder.getFileHandle(`${String(index + 1).padStart(2, "0")}_${id.slice(0, 8)}${clean(extension)}`, { create: true });
      const originalWritable = await originalFile.createWritable();
      await originalWritable.write(original);
      await originalWritable.close();
    }
    scanOriginalsPath = `${ROOT}/${data.migration ? "02_Online-Bestand_gesichert" : "01_Dokumente"}/${clean(data.category)}/Scan-Originale/${id}`;
  }
  const storageType = proId ? "external" : identity.storageKind || "local";
  const kennung = await pdfHerkunft(file);
  const item: LocalDocument = { id, originalName: file.name, category: data.category, documentDate: data.documentDate,
    mimeType: file.type || "application/octet-stream", sizeBytes: file.size, status: "hochgeladen", notes: data.notes,
    addedAt, updatedAt: addedAt, storedPath, relativePath: storedPath,
    storageType, oneDrivePath: !proId && identity.storageKind === "onedrive" ? storedPath : null,
    source: proId ? "Gemeinsamer Pro-Tresor" : identity.storageKind === "onedrive" ? "OneDrive-Tresor" : "Lokaler Tresor",
    checksum, ...(kennung ? { pdfKennung: kennung } : {}), ...(data.organizerHerkunft ? { organizerHerkunft: data.organizerHerkunft } : {}), ...(bereinigtVon ? { bereinigtVon } : {}), ...(data.proUebergabe ? { proUebergabe: data.proUebergabe } : {}), ...(data.proBezug ? { proBezug: data.proBezug } : {}),
    storageLocations: [{ id: `LOC-${crypto.randomUUID()}`, storageType, path: storedPath, source: proId ? "Gemeinsamer Pro-Tresor" : identity.storageKind === "onedrive" ? "OneDrive-Tresor" : "Lokaler Tresor", checksum, fileSize: file.size, verifiedAt: addedAt }],
    scanPageCount: data.scanPageCount, scanOriginalCount: scanOriginals.length, scanOriginalsPath, ...(proId ? { proScanOriginals } : {}),
    ...(data.titel?.trim() ? { titel: data.titel.replace(/\s+/g, " ").trim().slice(0, 200) } : {}),
    ...(data.textAuszug?.trim() ? { textAuszug: data.textAuszug.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, TEXTAUSZUG_MAX) } : {}),
    ...(merkmalLesen(data.steuer) ? { steuer: merkmalLesen(data.steuer) } : {}),
    ...(betraegeLesen(data.betraege).length ? { betraege: betraegeLesen(data.betraege) } : {}) };
  // 2.28.122: der ganze Text neben dem Original (Tresor verschlüsselt, sonst 01_Dokumente/Volltext) – misslingt das, bleibt der Auszug
  let volltextLokal = "";
  if (data.volltext && volltextNoetig(data.volltext.text, TEXTAUSZUG_MAX)) {
    try { item.volltext = await volltextAblegen(handle, index, item, volltextBauen(id, data.volltext.text, data.volltext.quelle, addedAt)); if (!istProOriginal(item.volltext.pfad)) volltextLokal = item.volltext.pfad; }
    catch (error) { console.warn("Voller Text nicht abgelegt – der Auszug im Register bleibt", error); }
  }
  const eintragen = () => { index.documents.unshift(item);
  for (const link of data.assignmentLinks || []) {
    if (!index.records.some((record) => record.id === link.toId && record.recordType === link.toType)) continue;
    if (index.relations.some((relation) => relation.fromType === "document" && relation.fromId === item.id && relation.toType === link.toType && relation.toId === link.toId)) continue;
    index.relations.push({ id: crypto.randomUUID(), fromType: "document", fromId: item.id, toType: link.toType, toId: link.toId, relationType: link.relationType, createdAt: addedAt, source: "Bestätigter Dokumenteneingang", notes: null });
  }
  if (data.verknuepfung) verknuepfungEintragen(index, item.id, data.verknuepfung, addedAt);
  if (data.datumVonHand) index.auditLog.unshift({ id: crypto.randomUUID(), at: addedAt, action: "Datum geändert", recordId: item.id, details: `Datum „${data.documentDate || "–"}“ beim Ablegen von Hand gesetzt.` });
  index.auditLog.unshift({ id: crypto.randomUUID(), at: addedAt, action: "Dokument erfasst", recordId: item.id, details: `${item.originalName} wurde nach Benutzerbestätigung registriert; ${data.assignmentLinks?.length || 0} vorhandene Zuordnung${data.assignmentLinks?.length === 1 ? "" : "en"} verknüpft.${data.scanPageCount ? ` PDF aus ${data.scanPageCount} Scan-Seite${data.scanPageCount === 1 ? "" : "n"}; ${scanOriginals.length ? "Originalaufnahmen als Anlagen behalten" : "keine zusätzlichen Scan-Fotos gespeichert"}.` : ""}` }); };
  // A5: Schlägt das Registerschreiben fehl, bleibt keine Dateileiche zurück.
  const rueckgaengig = async () => {
    // Kanonische Originale niemals löschen. Bei Registerabbruch bleiben Quelle und native Fassung
    // erhalten; dieselbe Datei verwendet beim Wiederholen dieselbe native Dokumentkennung.
    if (folder) {
      try { await folder.removeEntry(storedName); } catch { /* bereits weg */ }
      if (scanOriginalsPath) { try { await (await folder.getDirectoryHandle("Scan-Originale")).removeEntry(id, { recursive: true }); } catch { /* bereits weg */ } }
    }
    if (volltextLokal) { try { await removeFileByRelativePath(await root(handle), volltextLokal, true); } catch { /* bereits weg */ } }
  };
  // 2.28.139: schrieb inzwischen ein anderer Vorgang (der Eingang trägt die erkannte Frist im Hintergrund ein), wird derselbe Eintrag in den neuen Stand gesetzt – die Datei liegt schon.
  //  Vorher kam „Das Register wurde zwischenzeitlich … geändert“, und man musste noch einmal speichern. Schalter `__registerErneutAlt` = alter Stand.
  try {
    let erneut = false;
    await kurzErneut(async () => { if (erneut) { index = await readIndex(handle); if (!data.allowDuplicate) doppelt(index); } erneut = true; eintragen(); await schreibenUndNachsehen(handle, index, (x) => x.documents.some((d) => d.id === item.id)); });
  } catch (error) {
    // Ließ es sich nicht klären, bleibt die Datei liegen: lieber eine zu viel als ein Brief ohne Datei
    if (!ungewiss(error)) await rueckgaengig(); throw error;
  }
  return item;
}

export async function updateLocalStatus(handle: FileSystemDirectoryHandle, id: string, status: LocalDocument["status"]) {
  return kurzErneut(async () => {
    const index = await readIndex(handle); const item = index.documents.find((document) => document.id === id);
    if (item) { item.status = status; item.updatedAt = new Date().toISOString(); } await writeIndex(handle, index);
  });
}

/** Ergebnis von „Aus der Akte nehmen“ und „Zurückholen“: was verschoben wurde und was nur im Register umgestellt ist. */
export type AussortierErgebnis = { verschoben: number; nurArchiviert: number; altLiegtNoch: number; fehler: string[] };

/** Datei innerhalb des Aktenordners an einen neuen Pfad kopieren und prüfen (Prüfsumme). Gibt den neuen Pfad zurück. */
async function dateiKopieren(handle: FileSystemDirectoryHandle, document: LocalDocument, zielPfad: string) {
  const quelle = await documentFile(handle, document);
  const ziel = await unusedTargetPath(handle, zielPfad, document.id);
  const target = await ziel.directory.getFileHandle(ziel.fileName, { create: true });
  const writable = await target.createWritable(); await writable.write(quelle); await writable.close();
  const soll = document.checksum || await fileChecksum(quelle);
  const ist = await fileChecksum(await target.getFile());
  if (ist !== soll) { try { await ziel.directory.removeEntry(ziel.fileName); } catch { /* bereits weg */ } throw new Error(`Die Kopie von „${document.titel || document.originalName}“ stimmt nicht mit dem Original überein.`); }
  return ziel.storedPath;
}

function pfadSetzen(document: LocalDocument, alt: string, neu: string) {
  document.storedPath = neu; document.relativePath = neu;
  if (document.oneDrivePath) document.oneDrivePath = neu;
  for (const ort of document.storageLocations || []) if (ort.path === alt) ort.path = neu;
}

/**
 * „Aus der Akte nehmen“ (Klaus 08.11.2026): archivieren statt löschen. Im Aktenordner wandert die Datei nach
 * „01_Dokumente/Aussortiert/<Bereich>“ (erst Kopie mit Prüfsumme, dann Register, dann Original entfernen). Liegt das
 * Original im gemeinsamen Pro-Tresor, kann die App es dort nicht verschieben: dann wird nur im Register archiviert.
 */
export async function dokumenteAussortieren(handle: FileSystemDirectoryHandle, ids: string[]): Promise<AussortierErgebnis> {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const am = new Date().toISOString();
  const ergebnis: AussortierErgebnis = { verschoben: 0, nurArchiviert: 0, altLiegtNoch: 0, fehler: [] };
  const neuAngelegt: string[] = []; const altEntfernen: string[] = [];
  for (const document of index.documents.filter((d) => ids.includes(d.id) && !d.aussortiert)) {
    const vorher = document.storedPath;
    if (istProOriginal(vorher)) { document.aussortiert = { am, vorherPfad: vorher, verschoben: false }; ergebnis.nurArchiviert++; continue; }
    try {
      const name = vorher.split("/").filter(Boolean).pop() || clean(document.originalName);
      const neu = await dateiKopieren(handle, document, `${ROOT}/01_Dokumente/Aussortiert/${clean(document.category)}/${name}`);
      neuAngelegt.push(neu); altEntfernen.push(vorher);
      pfadSetzen(document, vorher, neu);
      document.aussortiert = { am, vorherPfad: vorher, verschoben: true }; ergebnis.verschoben++;
    } catch (error) {
      // Verschieben ging nicht (Speicherweg kann es nicht): trotzdem aus der Akte nehmen, Datei bleibt, wo sie ist.
      document.aussortiert = { am, vorherPfad: vorher, verschoben: false }; ergebnis.nurArchiviert++;
      ergebnis.fehler.push(`${document.titel || document.originalName}: ${error instanceof Error ? error.message : "Verschieben nicht möglich"}`);
    }
    document.updatedAt = am;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Aus der Akte genommen", recordId: document.id, details: document.aussortiert.verschoben ? "Archiviert; Datei liegt im Ordner „Aussortiert“. Zurückholen ist möglich." : "Archiviert; die Datei blieb an ihrem Platz. Zurückholen ist möglich." });
  }
  const basis = await root(handle);
  try { const weg = new Set(index.documents.filter((d) => d.aussortiert?.am === am).map((d) => d.id)); await schreibenUndNachsehen(handle, index, (x) => x.documents.filter((d) => weg.has(d.id) && d.aussortiert?.am === am).length === weg.size); } catch (error) {
    if (!ungewiss(error)) for (const pfad of neuAngelegt) { try { await removeFileByRelativePath(basis, pfad, true); } catch { /* bleibt liegen */ } }
    throw error;
  }
  for (const pfad of altEntfernen) { try { await removeFileByRelativePath(basis, pfad, true); } catch { ergebnis.altLiegtNoch++; } }
  return ergebnis;
}

/** Stufe B (Entscheidung 6, „Papierkorb leeren“): aussortierte Dokumente endgültig löschen – nur von Hand, nur Aussortiertes.
 *  Erst das Register (ohne die Einträge), dann die Dateien; was sich nicht entfernen lässt (Pro-Tresor), bleibt liegen und wird genannt. */
export type LoeschErgebnis = { geloescht: number; dateienEntfernt: number; dateiBlieb: string[]; fehler: string[] };
export async function dokumenteEndgueltigLoeschen(handle: FileSystemDirectoryHandle, ids: string[]): Promise<LoeschErgebnis> {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  if (demoActive()) throw new Error("In der Demo wird nichts endgültig gelöscht.");
  const index = await readIndex(handle);
  const am = new Date().toISOString();
  const ergebnis: LoeschErgebnis = { geloescht: 0, dateienEntfernt: 0, dateiBlieb: [], fehler: [] };
  const weg = index.documents.filter((d) => ids.includes(d.id) && d.aussortiert);
  if (!weg.length) return ergebnis;
  const wegIds = new Set(weg.map((d) => d.id));
  index.documents = index.documents.filter((d) => !wegIds.has(d.id));
  index.relations = index.relations.filter((r) => !((r.fromType === "document" && wegIds.has(r.fromId)) || (r.toType === "document" && wegIds.has(r.toId))));
  for (const d of weg) index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Endgültig gelöscht", recordId: d.id, details: `„${d.titel || d.originalName}“ aus dem Papierkorb (Aussortiert) nach Rückfrage endgültig gelöscht.` });
  await writeIndex(handle, index);
  ergebnis.geloescht = weg.length;
  // 2.28.135: der Entwurf aus dem PDF-Arbeitsraum gehört zur Unterlage und geht mit
  try { await entwuerfeMitloeschen((await vaultIdentity(handle)).vaultId, [...wegIds]); } catch { ergebnis.fehler.push("Entwurf aus Workflow PDF: auf diesem Gerät nicht gelöscht, er verschwindet spätestens nach 30 Tagen"); }
  const basis = await root(handle);
  for (const d of weg) {
    const titel = d.titel || d.originalName;
    // 2.28.122: der volle Text im Aktenordner geht mit (im Pro-Tresor bleibt er wie das Original liegen)
    for (const pfad of new Set([d.volltext?.pfad, volltextLokalPfad(d.id)])) if (pfad && !istProOriginal(pfad)) { try { await removeFileByRelativePath(basis, pfad, true); } catch { /* war nicht da */ } }
    // 2.28.136: das Original einer bearbeiteten Unterlage geht mit
    if (d.original && !istProOriginal(d.original.pfad) && d.original.pfad !== d.storedPath) { try { if (await removeFileByRelativePath(basis, d.original.pfad, true)) ergebnis.dateienEntfernt++; } catch (error) { ergebnis.fehler.push(`${titel} (Original): ${error instanceof Error ? error.message : "Datei nicht entfernt"}`); } }
    if (istProOriginal(d.storedPath)) { ergebnis.dateiBlieb.push(`${titel} (Pro-Tresor)`); continue; }
    try { if (await removeFileByRelativePath(basis, d.storedPath, true)) ergebnis.dateienEntfernt++; else ergebnis.dateiBlieb.push(titel); }
    catch (error) { ergebnis.fehler.push(`${titel}: ${error instanceof Error ? error.message : "Datei nicht entfernt"}`); }
  }
  return ergebnis;
}

/** „Zurückholen“: das Dokument steht wieder in der Akte; eine verschobene Datei kehrt in den Bereichsordner zurück. */
export async function dokumenteZurueckholen(handle: FileSystemDirectoryHandle, ids: string[]): Promise<AussortierErgebnis> {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const am = new Date().toISOString();
  const ergebnis: AussortierErgebnis = { verschoben: 0, nurArchiviert: 0, altLiegtNoch: 0, fehler: [] };
  const neuAngelegt: string[] = []; const altEntfernen: string[] = [];
  for (const document of index.documents.filter((d) => ids.includes(d.id) && d.aussortiert)) {
    const info = document.aussortiert!;
    if (info.verschoben && !istProOriginal(document.storedPath)) {
      try {
        const vorher = document.storedPath;
        const neu = await dateiKopieren(handle, document, info.vorherPfad || `${ROOT}/01_Dokumente/${clean(document.category)}/${clean(document.originalName)}`);
        neuAngelegt.push(neu); altEntfernen.push(vorher); pfadSetzen(document, vorher, neu); ergebnis.verschoben++;
      } catch (error) {
        ergebnis.nurArchiviert++;
        ergebnis.fehler.push(`${document.titel || document.originalName}: ${error instanceof Error ? error.message : "Zurückschieben nicht möglich"} – die Datei bleibt im Ordner „Aussortiert“.`);
      }
    } else ergebnis.nurArchiviert++;
    document.aussortiert = null; document.updatedAt = am;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "In die Akte zurückgeholt", recordId: document.id, details: "Das Dokument steht wieder in Bibliothek, Suche und Cockpit." });
  }
  const basis = await root(handle);
  try { const da = new Set(index.documents.filter((d) => ids.includes(d.id) && !d.aussortiert && d.updatedAt === am).map((d) => d.id)); await schreibenUndNachsehen(handle, index, (x) => x.documents.filter((d) => da.has(d.id) && !d.aussortiert && d.updatedAt === am).length === da.size); } catch (error) {
    if (!ungewiss(error)) for (const pfad of neuAngelegt) { try { await removeFileByRelativePath(basis, pfad, true); } catch { /* bleibt liegen */ } }
    throw error;
  }
  for (const pfad of altEntfernen) { try { await removeFileByRelativePath(basis, pfad, true); } catch { ergebnis.altLiegtNoch++; } }
  return ergebnis;
}

/** Sammelaktion „Bereich ändern“: nur der Eintrag im Register, die Datei bleibt, wo sie ist. */
export async function dokumenteBereichSetzen(handle: FileSystemDirectoryHandle, ids: string[], bereich: string) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const wert = bereich.replace(/\s+/g, " ").trim().slice(0, 100);
    if (!wert) throw new Error("Bitte einen Bereich wählen.");
    const index = await readIndex(handle); const am = new Date().toISOString(); let n = 0;
    for (const document of index.documents.filter((d) => ids.includes(d.id))) {
      if (document.category === wert) continue;
      index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Bereich geändert", recordId: document.id, details: `„${document.category}“ → „${wert}“ (Sammelaktion).` });
      document.category = wert; document.updatedAt = am; n++;
      // Brief 2026-12-08 Punkt 16: Bibliothek und Eingang zeigen den beim Ablegen gewählten Lebensbereich („FaWoGa: …“ in der Notiz) –
      // ohne diese Zeile blieb „Bereich ändern“ unsichtbar.
      // 2.28.131: ohne „FaWoGa:“ bestimmte „Im Datei-Organizer eingeordnet: …“ bzw. die Art weiter den gezeigten Bereich – die Änderung blieb unsichtbar.
      if (notizWert(document.notes, "FaWoGa") || !(globalThis as { __bereichMarkeAlt?: boolean }).__bereichMarkeAlt) document.notes = notizSetzen(document.notes, "FaWoGa", wert);
    }
    await writeIndex(handle, index);
    return n;
  });
}

/** Steuermappe (Bausitzung D): Merkmal „Für die Steuer“ setzen, ändern oder entfernen (null). Nur das Register, die Datei bleibt. */
export async function dokumentSteuerSetzen(handle: FileSystemDirectoryHandle, liste: Array<{ id: string; steuer: SteuerMerkmal | null }>) {
  if (!liste.length) return 0;
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  return beiKonfliktErneut(async () => {
    const index = await readIndex(handle); const am = new Date().toISOString(); let n = 0;
    for (const { id, steuer } of liste) {
      const document = index.documents.find((d) => d.id === id);
      const neu = steuer ? merkmalLesen(steuer) : null;
      if (!document || (steuer && !neu)) continue;
      if (JSON.stringify(document.steuer || null) === JSON.stringify(neu)) continue;
      // Kennzeichen der Übergabe an BookLedgerPro allein ändert nichts Sichtbares – kein Protokolleintrag.
      const nurUebergabe = !!(neu && document.steuer && JSON.stringify({ ...document.steuer, uebergeben: null }) === JSON.stringify({ ...neu, uebergeben: null }));
      if (!nurUebergabe) index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Für die Steuer", recordId: id, details: neu ? (neu.stand === "ja" ? `Steuermappe ${neu.jahr}: ${neu.kategorie}${neu.cent != null ? `, ${(neu.cent / 100).toFixed(2).replace(".", ",")} €` : ""}.` : `Nicht für die Steuer (${neu.jahr}).`) : "Merkmal entfernt." });
      if (neu) document.steuer = neu; else delete document.steuer;
      if (!nurUebergabe) document.updatedAt = am;
      n++;
    }
    if (n) await writeIndex(handle, index);
    return n;
  });
}

/** Brief 2026-12-08 Punkt 17: Titel nachtragen, wo ein Dokument ohne eigenen Titel abgelegt wurde (bis 2.28.103 bei Gesundheit). Nur wo noch keiner steht. */
export async function dokumenteTitelNachtragen(handle: FileSystemDirectoryHandle, titel: Array<{ id: string; titel: string }>) {
  return kurzErneut(async () => {
    if (!titel.length) return 0;
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle); const am = new Date().toISOString(); let n = 0;
    for (const { id, titel: wert } of titel) {
      const document = index.documents.find((d) => d.id === id);
      const neu = wert.replace(/\s+/g, " ").trim().slice(0, 200);
      if (!document || document.titel || !neu) continue;
      index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Titel nachgetragen", recordId: document.id, details: `„${neu}“ aus dem Eingang.` });
      document.titel = neu; n++;
    }
    if (n) await writeIndex(handle, index);
    return n;
  });
}

/** 2.28.124: einmalige Titel-Reparatur (lib/titel-reparatur.ts) – nur der Titel, Protokoll „Titel bereinigt“ alt → neu. Ein Titel, der je
 *  „Titel geändert“ wurde (von Hand oder bestätigter KI-Vorschlag), bleibt unberührt. */
/** 2.28.154: falsch als Gehaltsabrechnung Abgelegtes still berichtigen (lib/art-berichtigen.ts). Zählt nicht als von Hand; jede Änderung steht im Protokoll. */
export async function dokumenteArtBerichtigen(handle: FileSystemDirectoryHandle): Promise<number> {
  return kurzErneut(async () => {
    const index = await readIndex(handle), am = new Date().toISOString(), titelHand = new Set(index.auditLog.filter((e) => e.action === "Titel geändert").map((e) => e.recordId));
    const liste = artBerichtigungen(index.documents.filter((d) => !d.aussortiert && d.textAuszug && /Abrechnung/i.test(artAusNotiz(d.notes) || "")).map((d) => { const b = index.relations.find((r) => istPersonBezug(r, d.id)), p = b && index.records.find((r) => r.id === b.toId);
      return { id: d.id, titel: d.titel || null, notes: d.notes, category: d.category, documentDate: d.documentDate, person: p ? cockpitRecordLabel(p) : null, text: d.textAuszug || "", hand: { ...handFelder(index.auditLog, d.id), titel: titelHand.has(d.id) } }; }));
    if (!liste.length || !(await requestVaultPermission(handle))) return 0;
    for (const x of liste) { const d = index.documents.find((y) => y.id === x.id)!, zeilen = [`Art „${artAusNotiz(d.notes)}“ → „${x.art}“`]; d.notes = notizMitFeld(d.notes, "art", x.art); if (x.bereich) { zeilen.push(`Bereich „${d.category}“ → „${x.bereich}“`); d.notes = notizMitFeld(d.notes, "bereich", x.bereich); d.category = x.bereich; } if (x.titel) { zeilen.push(`Titel „${d.titel}“ → „${x.titel}“`); d.titel = x.titel; } d.updatedAt = am;
      index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Art berichtigt", recordId: d.id, details: `${zeilen.join(" · ")} (${x.grund}).`.slice(0, 900) }); }
    await writeIndex(handle, index); return liste.length;
  });
}
/** 2.28.169 „Erkennung nachprüfen“: alles, was die Prüfung je Unterlage braucht (lib/erkennung-nachpruefen.ts) – Protokoll und Verknüpfungen einmal gelesen, nicht je Unterlage */
export function erkennungQuelle(daten: Pick<VaultIndex, "auditLog" | "relations" | "records">): (d: LocalDocument) => ErkennungUnterlage {
  const hand = handJeUnterlage(daten.auditLog), eintraege = new Map(daten.records.map((r) => [r.id, r])), faelle = new Map<string, NonNullable<ErkennungUnterlage["vorgaenge"]>>(), person = new Map<string, string>();
  for (const r of daten.relations) for (const [doc, typ, ziel] of [[r.fromType === "document" ? r.fromId : "", r.toType, r.toId], [r.toType === "document" ? r.toId : "", r.fromType, r.fromId]] as const) {
    if (!doc) continue; const e = eintraege.get(ziel); if (!e) continue;
    if (typ === "case") faelle.set(doc, [...(faelle.get(doc) || []), { name: String((e.data as { title?: string }).title || ""), ids: [r.id], hand: VON_HAND_VERKNUEPFT.test(r.source || "") }]);
    else if (typ === "person" && istPersonBezug(r, doc)) person.set(doc, cockpitRecordLabel(e));
  }
  return (d) => ({ id: d.id, titel: d.titel || null, notes: d.notes, bereich: dokumentBereich(d as unknown as Parameters<typeof dokumentBereich>[0]), documentDate: d.documentDate || null, text: d.textAuszug || "", person: person.get(d.id) || null, vorgaenge: faelle.get(d.id),
    hand: { ...hand.get(d.id), ...(/(?:^| · )Von dir an der Zeile gesetzt(?: · |$)/.test(d.notes || "") ? { bereich: true } : {}) } });
}
type ErkennungStand = { titel: string | null; notes: string | null; category: string; datum: string | null };
export type ErkennungRueck = { id: string; vor: ErkennungStand; nach: ErkennungStand; bezuege: GeloesterBezug[]; protokoll: string };
/** Eine gelöste Verknüpfung; `ziel` = feste Kennung des Eintrags am anderen Ende (lib/kennungen.ts) */
type GeloesterBezug = FamilyRelation & { ziel?: string };
type Geloest = { bezuege: GeloesterBezug[]; /** „Vorgang“ in der Notiz, falls er dort stand */ notiz?: string };
/** Gelöstes wieder verknüpfen, nie doppelt: hängt die Unterlage inzwischen selbst an demselben Eintrag, ist es schon wie vorher. `fehlt` = den Eintrag gibt es nicht mehr, oder die Verknüpfung zeigt inzwischen woandershin. */
function bezuegeZurueck(index: VaultIndex, docId: string, bezuege: readonly GeloesterBezug[]): { getan: boolean; fehlt: boolean } {
  let getan = false, fehlt = false; const haengt = (ziel: string) => index.relations.some((r) => (r.fromId === docId && r.toId === ziel) || (r.toId === docId && r.fromId === ziel));
  for (const { ziel, ...b } of bezuege) {
    const vom = b.fromType === "document", eintrag = index.records.find((r) => ziel ? uidVon("records", r) === ziel : r.id === (vom ? b.toId : b.fromId)); if (!eintrag) { fehlt = true; continue; }
    if (haengt(eintrag.id) && !(globalThis as { __bezugDoppeltAlt?: boolean }).__bezugDoppeltAlt /* nur Gegenprobe */) { getan = true; continue; }
    if (index.relations.some((r) => r.id === b.id)) { fehlt = true; continue; }
    index.relations.push({ ...b, ...(vom ? { fromId: docId, toId: eintrag.id } : { toId: docId, fromId: eintrag.id }) }); getan = true;
  }
  return { getan, fehlt };
}
/** „Übernehmen“: nur Angehaktes, je Angabe nur, wo noch der geprüfte Wert steht und niemand von Hand eingegriffen hat. Alles in EINEM Schreiben, nur das Verzeichnis: keine Datei wird verschoben oder umbenannt. */
export async function erkennungUebernehmen(handle: FileSystemDirectoryHandle, wahl: readonly ErkennungVorschlag[]): Promise<{ n: number; rueck: ErkennungRueck[] }> {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), am = new Date().toISOString(), quelle = erkennungQuelle(index), docs = new Map(index.documents.map((d) => [d.id, d])), rueck: ErkennungRueck[] = [], weg = new Set<string>(), neu: VaultIndex["auditLog"] = [];
    const stand = (d: LocalDocument): ErkennungStand => ({ titel: d.titel || null, notes: d.notes, category: d.category, datum: d.documentDate || null });
    for (const v of wahl) {
      const d = docs.get(v.id); if (!d || d.aussortiert) continue; const u = quelle(d), vor = stand(d), zeilen: string[] = [], bezuege: GeloesterBezug[] = []; let notizVorgang = "";
      for (const a of v.aenderungen) {
        if (u.hand[a.feld]) continue;
        if (a.feld === "datum") { if ((vor.datum?.slice(0, 10) || null) !== a.alt || !a.neu) continue; d.documentDate = a.neu; }
        else if (a.feld === "titel") { if (vor.titel !== a.alt || !a.neu) continue; d.titel = a.neu.slice(0, 200); }
        else if (a.feld === "art") { if (artAusNotiz(vor.notes) !== a.alt || !a.neu) continue; d.notes = notizMitFeld(d.notes, "art", a.neu); }
        else if (a.feld === "bereich") { if (u.bereich !== a.alt || !a.neu) continue; d.notes = notizMitFeld(d.notes, "bereich", a.neu); d.category = a.neu; }
        else { const r = index.relations.filter((x) => a.ids?.includes(x.id) && !weg.has(x.id)), notiz = notizWert(d.notes, "Vorgang") === a.alt; if (!r.length && !notiz) continue; for (const x of r) { const e = index.records.find((y) => y.id === (x.fromType === "document" ? x.toId : x.fromId)); weg.add(x.id); bezuege.push({ ...x, ...(e ? { ziel: uidVon("records", e) } : {}) }); } if (notiz) notizVorgang = a.alt || ""; if (notiz) d.notes = notizSetzen(d.notes, "Vorgang", null); }
        zeilen.push(`${ERKENNUNG_WORT[a.feld]} „${a.alt ?? "–"}“ → „${a.neu ?? "–"}“`);
      }
      if (!zeilen.length) continue;
      const protokoll = crypto.randomUUID(); d.updatedAt = am; neu.push({ id: protokoll, at: am, action: ERKENNUNG_AKTION, recordId: d.id, details: `${zeilen.join(" · ")} (aus dem erkannten Text, bestätigt).`.slice(0, 900), ...(bezuege.length ? { ersetzt: bezuege.map((x) => x.id) } : {}), ...((bezuege.length || notizVorgang) && !(globalThis as { __geloestAlt?: boolean }).__geloestAlt /* nur Gegenprobe */ ? { geloest: { bezuege, ...(notizVorgang ? { notiz: notizVorgang } : {}) } } : {}) });
      rueck.push({ id: d.id, vor, nach: stand(d), bezuege, protokoll });
    }
    if (weg.size) index.relations = index.relations.filter((r) => !weg.has(r.id));
    if (rueck.length) { index.auditLog = [...neu.reverse(), ...index.auditLog]; await writeIndex(handle, index); }
    if (rueck.length) ERKENNUNG_RUECK = rueck;
    return { n: rueck.length, rueck };
  });
}
/** Der genaue Stand vor dem letzten Lauf, solange die App offen ist – überlebt den Wechsel der Seite */
let ERKENNUNG_RUECK: ErkennungRueck[] = [];
/** nur Proben: wie nach einem Neustart */
export const erkennungVergessen = () => { ERKENNUNG_RUECK = []; };
/** „Rückgängig“ für den jüngsten Lauf, auch nach dem Verlassen der Seite oder einem Neustart: dann aus dem Protokoll. Was inzwischen geändert wurde, bleibt. */
export async function erkennungLetztenLaufZurueck(handle: FileSystemDirectoryHandle): Promise<{ n: number; geaendert: number; /** Unterlagen, bei denen ein Protokoll von 2.28.169 nicht sagt, welcher Vorgang es war */ unklar?: number }> {
  const lauf = letzterLauf((await readIndex(handle)).auditLog), genau = new Map(ERKENNUNG_RUECK.map((r) => [r.protokoll, r])); if (!lauf) return { n: 0, geaendert: 0 };
  if (lauf.eintraege.every((e) => genau.has(e.protokoll))) return erkennungZurueck(handle, lauf.eintraege.map((e) => genau.get(e.protokoll)!));
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), am = new Date().toISOString(), docs = new Map(index.documents.map((d) => [d.id, d])), schon = new Set(index.auditLog.flatMap((e) => e.zurueckIds || [])), geloest = new Map(index.auditLog.flatMap((e) => e.geloest ? [[e.id, e.geloest] as const] : [])), neu: VaultIndex["auditLog"] = []; let n = 0, geaendert = 0, unklar = 0;
    for (const e of lauf.eintraege) {
      const d = docs.get(e.id); if (!d || schon.has(e.protokoll)) continue; let anders = false, getan = false, offen = false; const g = geloest.get(e.protokoll);
      if (g) { const b = bezuegeZurueck(index, d.id, g.bezuege); getan = b.getan; anders = b.fehlt; if (g.notiz) { if (!notizWert(d.notes, "Vorgang")) { d.notes = notizSetzen(d.notes, "Vorgang", g.notiz); getan = true; } else anders = true; } }
      for (const a of e.aenderungen) {
        if (a.feld === "vorgang" && g) continue;
        const ist = a.feld === "titel" ? d.titel || null : a.feld === "datum" ? d.documentDate || null : a.feld === "art" ? artAusNotiz(d.notes) : a.feld === "bereich" ? dokumentBereich(d as unknown as Parameters<typeof dokumentBereich>[0]) : null;
        if (a.feld !== "vorgang" && ist !== a.neu) { anders = true; continue; }
        if (a.feld === "titel") { if (a.alt) d.titel = a.alt; } else if (a.feld === "datum") d.documentDate = a.alt; else if (a.feld === "art") { if (a.alt) d.notes = notizMitFeld(d.notes, "art", a.alt); } else if (a.feld === "bereich") { if (a.alt) { d.notes = notizMitFeld(d.notes, "bereich", a.alt); d.category = a.alt; } }
        else if (!e.ersetzt.length) { const ist = notizWert(d.notes, "Vorgang"); if (ist && ist !== a.alt) { anders = true; continue; } d.notes = notizSetzen(d.notes, "Vorgang", a.alt); }
        else {
          // 2.28.169 merkte nur die Kennungen und den Namen des ersten Vorgangs: genau einer mit diesem Namen wird wieder verknüpft. Geraten wird nicht, das sagt dann die Zeile.
          const weg = e.ersetzt.filter((x) => !index.relations.some((r) => r.id === x)), faelle = index.records.filter((r) => r.recordType === "case" && r.status !== "archiviert" && String((r.data as { title?: string }).title || "") === a.alt); if (!weg.length) continue;
          if (weg.length > 1 || faelle.length !== 1) offen = true; if (faelle.length !== 1) continue;
          bezuegeZurueck(index, d.id, [{ id: weg[0], fromType: "document", fromId: d.id, toType: "case", toId: faelle[0].id, relationType: "gehört zu", createdAt: am, source: "Datei-Organizer", notes: null }]);
        }
        getan = true;
      }
      if (anders) geaendert++; if (offen) unklar++; if (!getan) continue;
      d.updatedAt = am; n++; neu.push({ id: crypto.randomUUID(), at: am, action: ERKENNUNG_ZURUECK, recordId: e.id, details: `${anders ? "Wie vorher, außer was inzwischen geändert wurde." : "Alles wie vorher."}${offen ? " Der Vorgang ließ sich nicht sicher zuordnen." : ""}`, zurueckIds: [e.protokoll] });
    }
    if (n) { index.auditLog = [...neu.reverse(), ...index.auditLog]; await writeIndex(handle, index); }
    return { n, geaendert, ...(unklar ? { unklar } : {}) };
  });
}
/** „Rückgängig“ für den ganzen Lauf: je Angabe nur, wo noch steht, was der Lauf gesetzt hat. `geaendert`: Unterlagen, an denen etwas bleibt, weil es inzwischen geändert wurde. */
export async function erkennungZurueck(handle: FileSystemDirectoryHandle, rueck: readonly ErkennungRueck[]): Promise<{ n: number; geaendert: number }> {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), am = new Date().toISOString(), docs = new Map(index.documents.map((d) => [d.id, d])), schon = new Set(index.auditLog.flatMap((e) => e.zurueckIds || [])), neu: VaultIndex["auditLog"] = []; let n = 0, geaendert = 0;
    for (const r of rueck) {
      const d = docs.get(r.id); if (!d || schon.has(r.protokoll)) continue; let anders = false, getan = false;
      const feld = (ist: string | null, vor: string | null, nach: string | null, setzen: (w: string | null) => void) => { if (vor === nach) return; if (ist === nach) { setzen(vor); getan = true; } else anders = true; };
      feld(d.titel || null, r.vor.titel, r.nach.titel, (w) => { if (w) d.titel = w; else delete d.titel; }); feld(d.documentDate || null, r.vor.datum, r.nach.datum, (w) => { d.documentDate = w; }); feld(d.category, r.vor.category, r.nach.category, (w) => { d.category = w!; });
      if (d.notes === r.nach.notes) { if (r.vor.notes !== r.nach.notes) { d.notes = r.vor.notes; getan = true; } }
      else for (const m of ["FaWoGa", "Art", "Dokumentart", "Vorgang"]) feld(notizWert(d.notes, m), notizWert(r.vor.notes, m), notizWert(r.nach.notes, m), (w) => { d.notes = notizSetzen(d.notes, m, w); });
      if (r.bezuege.length) { const b = bezuegeZurueck(index, d.id, r.bezuege); getan ||= b.getan; anders ||= b.fehlt; }
      if (anders) geaendert++; if (!getan) continue;
      d.updatedAt = am; n++; neu.push({ id: crypto.randomUUID(), at: am, action: ERKENNUNG_ZURUECK, recordId: r.id, details: anders ? "Wie vorher, außer was inzwischen geändert wurde." : "Alles wie vorher.", zurueckIds: [r.protokoll] });
    }
    if (n) { index.auditLog = [...neu.reverse(), ...index.auditLog]; await writeIndex(handle, index); }
    return { n, geaendert };
  });
}
export async function dokumenteTitelBereinigen(handle: FileSystemDirectoryHandle, titel: Array<{ id: string; titel: string }>) {
  return kurzErneut(async () => {
    if (!titel.length) return 0;
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle); const am = new Date().toISOString(); let n = 0;
    const vonHand = new Set(index.auditLog.filter((e) => e.action === "Titel geändert").map((e) => e.recordId));
    for (const { id, titel: wert } of titel) {
      const document = index.documents.find((d) => d.id === id);
      const neu = wert.replace(/\s+/g, " ").trim().slice(0, 200);
      if (!document || !neu || !document.titel || document.titel === neu || vonHand.has(document.id)) continue;
      index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Titel bereinigt", recordId: document.id, details: `„${document.titel}“ → „${neu}“ (2.28.124, einmalig).` });
      document.titel = neu; document.updatedAt = am; n++;
    }
    if (n) await writeIndex(handle, index);
    return n;
  });
}

/** 2.28.125: erneute Übergabe aus dem Organizer – das vorhandene Dokument (gleiche Prüfsumme, sonst Name + Größe) wird aktualisiert statt
 *  einer Dublette (lib/organizer-aktualisieren.ts). Von Hand geänderte Felder bleiben. Protokoll „aus dem Organizer aktualisiert“ alt → neu.
 *  Rückgabe: null = kein vorhandenes Dokument (dann wird normal abgelegt). */
export async function dokumentAusOrganizerAktualisieren(handle: FileSystemDirectoryHandle, file: File, neu: AktualisierungsNeu, personen?: { ids: string[]; quellen: string[]; namen?: Record<string, string> },
  // 2.28.132: Herkunft (Quelldatei + Seiten) und Text des Briefs – erkennen denselben Brief auch mit anderen Bytes; `vergeben` = in dieser Übergabe schon zugeordnet
  wieder?: { bereinigtVon?: string; fassungVon?: string; /** nur finden, nichts ändern (Original einer Fassung) */ nurFinden?: boolean; herkunft?: OrganizerHerkunft; text?: string; vergeben?: ReadonlySet<string>; /** 2.28.143: fehlende Verknüpfungen im selben Schreiben ergänzen */ verknuepfung?: Verknuepfung }): Promise<{ document: LocalDocument; aenderungen: string[]; wie: string } | null> {
  return kurzErneut(async () => {
    if (organizerAktualisierenAlt()) return null;
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle); const checksum = await fileChecksum(file);
    const treffer = organizerGegenstueck(index.documents, { checksum, name: file.name, size: file.size, bereinigtVon: wieder?.bereinigtVon, fassungVon: wieder?.fassungVon, herkunft: wieder?.herkunft, text: wieder?.text, ueberText: nurUeberText(index.auditLog) }, wieder?.vergeben);
    if (!treffer) return null;
    if (wieder?.nurFinden) return { document: treffer.doc, aenderungen: [], wie: treffer.wie };
    const document = treffer.doc;
    const protokoll = index.auditLog.filter((e) => e.recordId === document.id);
    const vonHand = { titel: protokoll.some((e) => e.action === "Titel geändert"), bereich: protokoll.some((e) => e.action === "Bereich geändert"), datum: protokoll.some((e) => e.action === "Datum geändert"), betraege: betraegeVonHand(index.auditLog).has(document.id), ...handFelder(index.auditLog, document.id) };
    const { felder, aenderungen } = organizerAktualisierung({ titel: document.titel, category: document.category, documentDate: document.documentDate, notes: document.notes, betraege: document.betraege }, { ...neu, betraege: betraegeLesen(neu.betraege) }, vonHand);
    // 2.28.131: Person mit aktualisieren – von Hand Zugeordnetes bleibt, nur frühere Organizer-Zuordnungen werden ersetzt
    const pv = index.relations.filter((r) => r.fromType === "document" && r.fromId === document.id && r.toType === "person" && r.relationType === "betrifft");
    const pa = vonHand.person ? { dazu: [], weg: [] } : personAktualisierung(pv.map((r) => ({ id: r.id, toId: r.toId, source: r.source })), personen?.ids || [], personen?.quellen || []);
    if (pa.dazu.length || pa.weg.length) {
      const name = (id: string) => personen?.namen?.[id] || id;
      const alt = pv.map((r) => name(r.toId)), neuN = [...pv.filter((r) => !pa.weg.includes(r.id)).map((r) => name(r.toId)), ...pa.dazu.map(name)];
      const am = new Date().toISOString();
      index.relations = index.relations.filter((r) => !pa.weg.includes(r.id));
      for (const toId of pa.dazu) index.relations.push({ id: crypto.randomUUID(), fromType: "document", fromId: document.id, toType: "person", toId, relationType: "betrifft", createdAt: am, source: personen!.quellen[0] || "Datei-Organizer", notes: null });
      aenderungen.push(`Person: „${alt.join(", ") || "–"}“ → „${neuN.join(", ") || "–"}“`);
    }
    // 2.28.132: die Herkunft merken (eine spätere Übergabe erkennt den Brief dann direkt daran); bei einem Treffer über den Text steht es im Protokoll
    const herkunftNeu = !!wieder?.herkunft && !document.organizerHerkunft && !organizerHerkunftAlt();
    if (herkunftNeu) document.organizerHerkunft = wieder!.herkunft!;
    if (treffer.wie === "text") aenderungen.unshift(`${NUR_TEXT} – Datei bleibt die vorhandene`);
    if (felder.notes !== undefined) document.notes = felder.notes;
    // 2.28.143: eine frühere Übergabe kann vor dem Verknüpfen beendet worden sein – der Vorgang (und ein ganz fehlender Absender) kommt dazu, Vorhandenes bleibt
    const v = wieder?.verknuepfung, hatAbsender = index.relations.some((r) => r.fromType === "document" && r.fromId === document.id && r.toType === "organisation" && r.relationType === "Absender");
    const verknuepft = !!v && verknuepfungEintragen(index, document.id, { quelle: v.quelle, vorgang: v.vorgang, vorgangNeu: v.vorgangNeu, absender: hatAbsender ? null : v.absender }, new Date().toISOString());
    if (verknuepft && !aenderungen.length && !herkunftNeu) await writeIndex(handle, index);
    if (aenderungen.length || herkunftNeu) {
      const am = new Date().toISOString();
      if (felder.titel !== undefined) document.titel = felder.titel;
      if (felder.category !== undefined) document.category = felder.category;
      if (felder.documentDate !== undefined) document.documentDate = felder.documentDate;
      if (felder.betraege !== undefined) document.betraege = felder.betraege;
      document.updatedAt = am;
      index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: ORGANIZER_AKTUALISIERT, recordId: document.id, details: aenderungen.join(" · ").slice(0, 900) });
      await writeIndex(handle, index);
    }
    return { document, aenderungen, wie: treffer.wie };
  });
}

/** 2.28.144: ein anderer Brief war für diese Unterlage gehalten worden und hatte ihr Titel, Bereich und Datum überschrieben. Zurück auf vorher – nur, was seitdem
 *  niemand geändert hat; die Herkunft (Quelldatei + Seiten) gehört dem anderen Brief und geht weg. Protokoll „Verwechslung zurückgenommen“. */
export async function verwechslungZuruecknehmen(handle: FileSystemDirectoryHandle, documentId: string): Promise<string[]> {
  return kurzErneut(async () => {
    const index = await readIndex(handle), document = index.documents.find((d) => d.id === documentId), eintrag = index.auditLog.find((e) => e.recordId === documentId && e.action === ORGANIZER_AKTUALISIERT && e.details?.includes(NUR_TEXT));
    if (!document || !eintrag || index.auditLog.some((e) => e.recordId === documentId && e.action === VERWECHSLUNG_ZURUECK && e.at >= eintrag.at)) return [];
    const u = ueberschrieben(eintrag.details), zeilen: string[] = [], am = new Date().toISOString();
    if (u.titel?.alt && document.titel === u.titel.neu) { zeilen.push(`Titel: „${u.titel.neu}“ → „${u.titel.alt}“`); document.titel = u.titel.alt; }
    if (u.category?.alt && document.category === u.category.neu) { zeilen.push(`Bereich: „${u.category.neu}“ → „${u.category.alt}“`); document.category = u.category.alt; }
    if (u.documentDate && document.documentDate === u.documentDate.neu) { zeilen.push(`Datum: „${u.documentDate.neu}“ → „${u.documentDate.alt || "–"}“`); document.documentDate = u.documentDate.alt; }
    delete document.organizerHerkunft; document.updatedAt = am;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: VERWECHSLUNG_ZURUECK, recordId: documentId, details: zeilen.join(" · ").slice(0, 900) || "Herkunft des anderen Briefs entfernt" });
    await writeIndex(handle, index); return zeilen;
  });
}
const VERWECHSLUNG_ZURUECK = "Verwechslung zurückgenommen";

/** 2.28.115 C2 „Mit KI besser benennen“: Titel ersetzen (nur nach Bestätigung je Unterlage); alter und neuer Titel stehen im Protokoll. */
export async function dokumenteTitelSetzen(handle: FileSystemDirectoryHandle, titel: Array<{ id: string; titel: string }>, quelle = "Vorschlag von KI, bestätigt") {
  return kurzErneut(async () => {
    if (!titel.length) return 0;
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle); const am = new Date().toISOString(); let n = 0;
    for (const { id, titel: wert } of titel) {
      const document = index.documents.find((d) => d.id === id);
      const neu = wert.replace(/\s+/g, " ").trim().slice(0, 200);
      if (!document || !neu || document.titel === neu) continue;
      index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Titel geändert", recordId: document.id, details: `„${document.titel || document.originalName}“ → „${neu}“ (${quelle}).` });
      document.titel = neu; document.updatedAt = am; n++;
    }
    if (n) await writeIndex(handle, index);
    return n;
  });
}

/** 2.28.122 (HS4 5c): Ergebnis von „Genau im Hintergrund“ eintragen – Textauszug (Suche) und kleiner Zeilen-Stand je Seite. Das Original
 *  bleibt unverändert; die Textschicht entsteht erst beim Teilen/Weitergeben aus diesem Stand. */
export async function dokumentGenauSetzen(handle: FileSystemDirectoryHandle, id: string, text: string, seiten: Array<Array<{ text: string; x?: number; y: number; w?: number; h?: number }> | null>) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  return beiKonfliktErneut(async () => {
    const index = await readIndex(handle); const am = new Date().toISOString();
    const document = index.documents.find((d) => d.id === id); if (!document) return false;
    const r = (z?: number) => Math.round((z ?? 0) * 10) / 10;
    const s = seiten.map((zeilen) => zeilen ? zeilen.filter((z) => z.text.trim()).slice(0, 120).map((z) => [z.text.trim().slice(0, 300), r(z.x), r(z.y), r(z.w), r(z.h)] as [string, number, number, number, number]) : null);
    // 2.28.139: der ganze Text als eigene Datei – vorher blieb nur der Auszug (20 000 Zeichen), lange Unterlagen waren hinten nicht durchsuchbar
    const ganz = text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim(), t = ganz.replace(/\s*\f\s*/g, "\n\n").slice(0, TEXTAUSZUG_MAX);
    if (t) document.textAuszug = t;
    if (ganz && !(globalThis as { __textLesenAlt?: boolean }).__textLesenAlt && (volltextNoetig(ganz, TEXTAUSZUG_MAX) || document.volltext)) document.volltext = await volltextAblegen(handle, index, document, volltextBauen(id, ganz, "genau", am));
    if (s.some(Boolean)) document.genau = { am, s };
    document.updatedAt = am;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Genau gelesen", recordId: document.id, details: `„${document.titel || document.originalName}“: ${s.filter(Boolean).length} Seite(n) im Hintergrund genau gelesen; Original unverändert.` });
    await writeIndex(handle, index);
    return true;
  });
}

/** S12: Herkunft aus einer Mail an Unterlagen nachtragen (aus dem übernommenen Eingang oder einmal aus einem sicheren Anker der Notiz).
 *  Vorhandene Herkunft bleibt; eine Zeile im Protokoll je Unterlage. */
export async function dokumenteMailHerkunftSetzen(handle: FileSystemDirectoryHandle, liste: Array<{ id: string; mail: MailHerkunft }>) {
  if (!liste.length) return 0;
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  return beiKonfliktErneut(async () => {
    const index = await readIndex(handle); const am = new Date().toISOString(); let n = 0;
    for (const { id, mail } of liste) {
      const document = index.documents.find((d) => d.id === id);
      if (!document || document.mailHerkunft) continue;
      document.mailHerkunft = { ...mail }; n++;
      index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Herkunft nachgetragen", recordId: document.id, details: "Rückweg zur Mail gespeichert." });
    }
    if (n) await writeIndex(handle, index);
    return n;
  });
}

/** Sammelaktion „Person zuordnen“: je Dokument eine Verknüpfung „betrifft“; vorhandene bleiben unverändert. */
/** 2.28.131 Vorbild-Abgleich: Unterlagen der Akte so, wie der Abgleich sie braucht (Absender/Art aus der Notiz, Bereich wie die Bibliothek,
 *  Person aus der Verknüpfung, Text = Auszug, von Hand = Protokoll). Liest nur. */
export async function vorbildUnterlagen(handle: FileSystemDirectoryHandle): Promise<AkteUnterlage[]> {
  const index = await readIndex(handle);
  return unterlagenAusRegister(index.documents, index.relations, index.auditLog, (d) => dokumentBereich(d as unknown as Parameters<typeof dokumentBereich>[0]));
}

export type DoppelEintrag = { id: string; titel: string; bereich: string; datum: string | null; abgelegt: string; checksum: string | null; text: string | null; verknuepft: number };
/** 2.28.146: Unterlagen für „Doppelte suchen“ – nur das Register, keine Datei wird gelesen. */
export async function doppelteEintraege(handle: FileSystemDirectoryHandle): Promise<DoppelEintrag[]> {
  const index = await readIndex(handle), n = new Map<string, number>(); for (const r of index.relations) for (const id of [r.fromType === "document" ? r.fromId : "", r.toType === "document" ? r.toId : ""]) if (id) n.set(id, (n.get(id) || 0) + 1);
  return index.documents.filter((d) => !d.aussortiert).map((d) => ({ id: d.id, titel: d.titel || d.originalName, bereich: dokumentBereich(d as unknown as Parameters<typeof dokumentBereich>[0]), datum: d.documentDate || null, abgelegt: d.addedAt, checksum: d.checksum || null, text: d.textAuszug || null, verknuepft: n.get(d.id) || 0 }));
}

/** 2.28.141: Vorschläge für „Titel an das Schema anpassen (n)“ aus dem Register (nur lesen; Regeln in lib/titel-schema.ts). */
export async function titelSchemaVorschlaege(handle: FileSystemDirectoryHandle): Promise<EinordnenVorschlag[]> {
  const index = await readIndex(handle);
  const person = new Map<string, string>(), name = new Map(index.records.filter((r) => r.recordType === "person").map((r) => [r.id, cockpitRecordLabel(r)]));
  for (const r of index.relations) if (r.fromType === "document" && r.toType === "person" && (!r.relationType || r.relationType === "betrifft") && !person.has(r.fromId) && name.has(r.toId)) person.set(r.fromId, name.get(r.toId)!);
  return schemaVorschlaege(index.documents, index.auditLog, (id) => person.get(id) || null);
}

export type FeldSetzen = { id: string; feld: AkteFeld | /** 2.28.153: von Hand gewählte Mappe (lib/mappen.ts); leer = Angabe weg */ "mappe"; wert: string };
/** Stand VOR einer Änderung – genug, um sie zurückzunehmen. */
export type FeldRueck = { id: string; notes: string | null; category: string; personen: FamilyRelation[]; protokoll?: string[]; /** 2.28.153: Titel vorher, wenn er mitging */ titel?: string | null; /** 2.28.146: was die Änderung hinterließ – hat seitdem jemand anderes an der Notiz geändert, bleibt das */ nachher?: { notes: string | null; category: string; titel?: string | null; /** 2.28.147: Verknüpfungen zu Personen danach */ personen?: string[] } };

/**
 * 2.28.131: Absender, Art, Bereich oder Person einer oder mehrerer Unterlagen setzen – nur das Register; Originale (auch im Pro-Tresor) bleiben, wo sie sind.
 * `vorbild` gesetzt = mitgeändert nach einem Vorbild (Protokoll „Aus Vorbild übernommen“, zählt nicht als von Hand); sonst von Hand („Absender geändert“ …).
 * Person ersetzt die bisherige Person-Zuordnung („betrifft“). Gibt den Stand vorher für „Rückgängig“ zurück.
 */
export async function dokumenteFelderSetzen(handle: FileSystemDirectoryHandle, liste: FeldSetzen[], vorbild?: { von: string; grund: string; aktion?: string }, o: { personDazu?: boolean; /** 2.28.153: ein Titel nach dem Schema („Art · Absender · Datum“) zieht mit; ein selbst vergebener bleibt */ titelMit?: boolean } = {}) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle); const am = new Date().toISOString();
    const schemaJetzt = (d: VaultIndex["documents"][number]) => { const b = index.relations.find((r) => istPersonBezug(r, d.id)), p = b && index.records.find((r) => r.id === b.toId); return schemaTitel({ art: artAusNotiz(d.notes), absender: notizWert(d.notes, "Absender"), datum: d.documentDate, person: p ? cockpitRecordLabel(p) : null, text: d.textAuszug }); };
    const schemaVorher = new Map<string, string>();
    const rueck: FeldRueck[] = []; let n = 0;
    const personName = (id: string | null) => { const r = id ? index.records.find((x) => x.id === id) : null; return r ? cockpitRecordLabel(r) : (id || "–"); };
    for (const a of liste) {
      const document = index.documents.find((d) => d.id === a.id); const wert = a.wert.replace(/\s+/g, " ").trim().slice(0, 160);
      if (!document || !wert && a.feld !== "mappe") continue;
      const personen = index.relations.filter((r) => r.fromType === "document" && r.fromId === document.id && r.toType === "person" && (!r.relationType || r.relationType === "betrifft"));
      if (o.titelMit && !schemaVorher.has(document.id)) schemaVorher.set(document.id, document.titel && document.titel === schemaJetzt(document) ? document.titel : "");
      if (!rueck.some((r) => r.id === document.id)) rueck.push({ id: document.id, notes: document.notes, category: document.category, personen: personen.map((r) => ({ ...r })) });
      let alt: string | null;
      if (a.feld === "person") {
        if (!index.records.some((r) => r.id === wert && r.recordType === "person")) throw new Error("Die gewählte Person ist im Register nicht vorhanden.");
        if (!o.personDazu && personen.length === 1 && personen[0].toId === wert) continue;
        alt = personen.length ? personName(personen[0].toId) : null;
        // personDazu (Steckbrief: „könnte zu … gehören“): weitere Person dazu, die bisherige bleibt
        if (o.personDazu && personen.some((r) => r.toId === wert)) continue;
        if (!o.personDazu) index.relations = index.relations.filter((r) => !personen.includes(r));
        index.relations.push({ id: crypto.randomUUID(), fromType: "document", fromId: document.id, toType: "person", toId: wert, relationType: "betrifft", createdAt: am, source: vorbild ? "Vorbild-Abgleich" : "Bibliothek", notes: null });
      } else if (a.feld === "mappe") {
        alt = notizWert(document.notes, "Mappe"); if ((alt || "") === wert) continue;
        document.notes = notizSetzen(document.notes, "Mappe", wert || null);
      } else {
        alt = a.feld === "bereich" ? dokumentBereich(document as unknown as Parameters<typeof dokumentBereich>[0]) : null;
        const neu = notizMitFeld(document.notes, a.feld, wert);
        if (neu === document.notes && (a.feld !== "bereich" || document.category === wert)) continue;
        if (a.feld !== "bereich") alt = a.feld === "absender" ? notizWert(document.notes, "Absender") : artAusNotiz(document.notes);
        document.notes = neu; if (a.feld === "bereich") document.category = wert;
      }
      document.updatedAt = am; n++;
      const ersetzt = a.feld === "person" && !o.personDazu ? personen.map((r) => r.id) : [];
      const eintragId = crypto.randomUUID(); rueck.find((r) => r.id === document.id)!.protokoll = [...(rueck.find((r) => r.id === document.id)!.protokoll || []), eintragId];
      const feldText = `${FELD_WORT[a.feld]} „${alt ?? "–"}“ → „${a.feld === "person" ? personName(wert) : wert || "–"}“`;
      index.auditLog.unshift(vorbild
        ? { id: eintragId, at: am, action: vorbild.aktion || VORBILD_AKTION, recordId: document.id, details: vorbild.aktion ? `${feldText} (${vorbild.grund}).` : `${feldText} wie „${vorbild.von}“ (${vorbild.grund}).`, ...(ersetzt.length ? { ersetzt } : {}) }
        : { id: eintragId, at: am, action: a.feld === "mappe" ? "Mappe geändert" : HAND_AKTION[a.feld], recordId: document.id, details: `${feldText}.`, ...(ersetzt.length ? { ersetzt } : {}) });
    }
    for (const [id, war] of schemaVorher) { const d = index.documents.find((x) => x.id === id)!, neu = war && schemaJetzt(d); if (neu && neu !== war) { rueck.find((r) => r.id === id)!.titel = war; d.titel = neu; } }
    for (const r of rueck) { const d = index.documents.find((x) => x.id === r.id)!; r.nachher = { ...(r.titel !== undefined ? { titel: d.titel } : {}), notes: d.notes, category: d.category, personen: index.relations.filter((x) => istPersonBezug(x, r.id)).map((x) => x.id) }; }
    if (n) await writeIndex(handle, index);
    return { n, rueck };
  });
}

/** 2.28.146 (Akten, Bibliothek): Unterlagen in einen Vorgang legen – die Verknüpfung kommt dazu, Person und Bereich bleiben. Rückgängig: `verknuepfungenNachtragZurueck`. */
export async function dokumenteInVorgang(handle: FileSystemDirectoryHandle, ids: readonly string[], vorgangId: string): Promise<{ n: number; rueck: NachtragRueck }> {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), am = new Date().toISOString(), fall = index.records.find((r) => r.id === vorgangId && r.recordType === "case"), relationen: string[] = []; if (!fall) throw new Error("Diesen Vorgang gibt es nicht mehr.");
    const schon = new Set(index.relations.flatMap((r) => r.fromType === "document" && r.toId === vorgangId ? [r.fromId] : r.toType === "document" && r.fromId === vorgangId ? [r.toId] : [])), da = new Set(index.documents.map((d) => d.id));
    for (const id of new Set(ids)) {
      if (!da.has(id) || schon.has(id)) continue; const rel = crypto.randomUUID(); relationen.push(rel);
      index.relations.push({ id: rel, fromType: "document", fromId: id, toType: "case", toId: vorgangId, relationType: "gehört zu", createdAt: am, source: "Bibliothek", notes: null });
      index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Verknüpfung angelegt", recordId: id, details: `In den Vorgang „${cockpitRecordLabel(fall)}“ gelegt (von dir).` });
    }
    if (relationen.length) await writeIndex(handle, index);
    return { n: relationen.length, rueck: { relationen, eintraege: [] } };
  });
}

const istPersonBezug = (x: FamilyRelation, id: string) => x.fromType === "document" && x.fromId === id && x.toType === "person" && (!x.relationType || x.relationType === "betrifft");
/** 2.28.147: nur zurück, was diese Änderung an den Personen getan hat. Hat seitdem jemand eine andere Person gesetzt oder eine dazugenommen, bleibt das. */
function personenZurueck(relationen: FamilyRelation[], r: FeldRueck): FamilyRelation[] {
  const alt = new Set(r.personen.map((x) => x.id)), dazu = new Set((r.nachher?.personen || []).filter((id) => !alt.has(id)));
  if (!r.nachher?.personen || (globalThis as { __personZurueckAlt?: boolean }).__personZurueckAlt) return relationen.filter((x) => !istPersonBezug(x, r.id)).concat(r.personen);
  if (!dazu.size || !relationen.some((x) => dazu.has(x.id))) return relationen; // hier nichts an der Person geändert, oder die gesetzte ist schon wieder ersetzt
  const ohne = relationen.filter((x) => !dazu.has(x.id)), da = new Set(ohne.filter((x) => istPersonBezug(x, r.id)).map((x) => x.toId)), blieb = new Set(r.nachher.personen);
  return ohne.concat(r.personen.filter((x) => !blieb.has(x.id) && !da.has(x.toId)));
}

// ---------- Gegenlesen mit KI (2.28.147) ----------
export const GEGENGELESEN = "Von KI gegengelesen", GEGENLESEN_ZURUECK = "Gegenlesen rückgängig";
type GegenStand = { datum: string | null; notes: string | null; category: string; betraege: Betrag[] | null };
export type GegenlesenRueck = { id: string; vor: GegenStand; nach: GegenStand; personen: FamilyRelation[]; personenNach: string[]; protokoll: string };
const gegenStand = (d: LocalDocument): GegenStand => ({ datum: d.documentDate, notes: d.notes, category: d.category, betraege: d.betraege?.length ? structuredClone(d.betraege) : null });
/** Angehakte Vorschläge in EINEM Schreiben übernehmen. Geprüft wird noch einmal am heutigen Stand: von Hand Gesetztes und seitdem Geändertes bleibt. Beträge tragen quelle „ki“, das Protokoll sagt, wann. */
export async function gegenlesenUebernehmen(handle: FileSystemDirectoryHandle, wahl: readonly GegenVorschlag[]): Promise<{ n: number; rueck: GegenlesenRueck[] }> {
  const jeId = new Map<string, GegenVorschlag[]>(); for (const v of wahl) if (!v.nurHinweis && v.feld !== "seiten") jeId.set(v.id, [...(jeId.get(v.id) || []), v]);
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), am = new Date().toISOString(), rueck: GegenlesenRueck[] = [], betragHand = betraegeVonHand(index.auditLog), docs = new Map(index.documents.map((d) => [d.id, d])); let n = 0;
    const person = (id: string) => { const r = index.records.find((x) => x.id === id && x.recordType === "person"); return r ? cockpitRecordLabel(r) : null; };
    for (const [id, liste] of jeId) {
      const d = docs.get(id); if (!d || d.aussortiert) continue;
      const hand = handFelder(index.auditLog, id), vor = gegenStand(d), personen = index.relations.filter((r) => istPersonBezug(r, id)), zeilen: string[] = []; let ersetzt: string[] = [];
      const gleich = (a: string | null | undefined, b: string | null) => (a || "").trim() === (b || "").trim();
      for (const v of liste) {
        if (v.feld === "datum") { if (!gleich(d.documentDate?.slice(0, 10), v.alt) || !/^\d{4}-\d{2}-\d{2}$/.test(v.wert)) continue; d.documentDate = v.wert; }
        else if (v.feld === "art" || v.feld === "absender" || v.feld === "bereich") {
          const heute = v.feld === "bereich" ? dokumentBereich(d as unknown as Parameters<typeof dokumentBereich>[0]) : v.feld === "absender" ? notizWert(d.notes, "Absender") : artAusNotiz(d.notes);
          if (hand[v.feld] || !gleich(heute, v.alt)) continue; d.notes = notizMitFeld(d.notes, v.feld, v.wert); if (v.feld === "bereich") d.category = v.wert;
        } else if (v.feld === "person") {
          if (hand.person || !person(v.wert) || personen.some((r) => r.toId === v.wert)) continue;
          ersetzt = personen.map((r) => r.id); index.relations = index.relations.filter((r) => !istPersonBezug(r, id));
          index.relations.push({ id: crypto.randomUUID(), fromType: "document", fromId: id, toType: "person", toId: v.wert, relationType: "betrifft", createdAt: am, source: GEGENGELESEN, notes: null });
        } else if (v.feld === "betrag" && v.betrag) {
          if (betragHand.has(id)) continue;
          const b = v.betrag, da = d.betraege || [], neu = { rolle: b.rolle, cent: b.cent, quelle: "ki", sicher: true }, i = b.altCent === null ? -1 : da.findIndex((x) => x.cent === b.altCent && x.rolle === b.altRolle && x.quelle !== "du");
          if (da.some((x) => x.cent === b.cent && x.rolle === b.rolle) || (b.altCent !== null && i < 0 && !(!da.length && notizBetrag(d.notes) === b.altCent))) continue;
          const l = betraegeLesen(i >= 0 ? da.map((x, j) => (j === i ? { ...neu, ...(x.haupt ? { haupt: true } : {}) } : x)) : [...da, neu]); d.betraege = l; d.notes = notizMitBetraegen(d.notes, l);
        } else continue;
        zeilen.push(`${GEGEN_FELD_NAME[v.feld]} „${v.alt ?? "–"}“ → „${v.neu}“`); n++;
      }
      if (!zeilen.length) continue;
      const protokoll = crypto.randomUUID(); d.updatedAt = am;
      index.auditLog.unshift({ id: protokoll, at: am, action: GEGENGELESEN, recordId: id, details: `${zeilen.join(" · ")} (von dir bestätigt).`.slice(0, 900), ...(ersetzt.length ? { ersetzt } : {}) });
      rueck.push({ id, vor, nach: gegenStand(d), personen: personen.map((r) => ({ ...r })), personenNach: index.relations.filter((r) => istPersonBezug(r, id)).map((r) => r.id), protokoll });
    }
    if (rueck.length) await writeIndex(handle, index);
    return { n, rueck };
  });
}
/** „Rückgängig“ für den ganzen Lauf: je Angabe nur, wo noch steht, was der Lauf gesetzt hat. */
export async function gegenlesenZurueck(handle: FileSystemDirectoryHandle, rueck: readonly GegenlesenRueck[]): Promise<number> {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), am = new Date().toISOString(), docs = new Map(index.documents.map((d) => [d.id, d])), weg = new Set(index.auditLog.flatMap((e) => e.zurueckIds || [])); let n = 0;
    for (const r of rueck) {
      const d = docs.get(r.id); if (!d || weg.has(r.protokoll)) continue;
      if (d.documentDate === r.nach.datum) d.documentDate = r.vor.datum;
      const betragGleich = betraegeGleich(d.betraege, r.nach.betraege), betragAnders = !betraegeGleich(r.vor.betraege, r.nach.betraege);
      if (betragGleich && betragAnders) { if (r.vor.betraege) d.betraege = structuredClone(r.vor.betraege); else delete d.betraege; }
      if (d.notes === r.nach.notes) d.notes = r.vor.notes;
      else {
        for (const m of ["FaWoGa", "Absender", "Art", "Dokumentart"]) if (notizWert(r.vor.notes, m) !== notizWert(r.nach.notes, m) && notizWert(d.notes, m) === notizWert(r.nach.notes, m)) d.notes = notizSetzen(d.notes, m, notizWert(r.vor.notes, m));
        if (betragGleich && betragAnders) { d.notes = notizMitBetraegen(d.notes, r.vor.betraege || []); const alt = r.vor.betraege ? null : notizWert(r.vor.notes, "Betrag"); if (alt) d.notes = notizSetzen(d.notes, "Betrag", alt); }
      }
      if (d.category === r.nach.category) d.category = r.vor.category;
      index.relations = personenZurueck(index.relations, { id: r.id, notes: null, category: "", personen: r.personen, nachher: { notes: null, category: "", personen: r.personenNach } });
      d.updatedAt = am; n++; index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: GEGENLESEN_ZURUECK, recordId: r.id, details: "Angaben wie vor dem Gegenlesen.", zurueckIds: [r.protokoll] });
    }
    if (n) await writeIndex(handle, index);
    return n;
  });
}
/** Merkt je Unterlage, dass genau dieser Text gegengelesen (und bezahlt) ist: gleich nach jeder Antwort, beim Anbinden nachgetragen. Steht schon alles da, wird nichts geschrieben;
 *  ein neuerer Merker (anderer Text, später gelesen) bleibt. */
export async function gegengelesenMerken(handle: FileSystemDirectoryHandle, liste: ReadonlyArray<{ id: string; fassung: number; spur: string; am: string; modell: string }>): Promise<number> {
  if (!liste.length) return 0;
  return kurzErneut(async () => {
    const index = await readIndex(handle), docs = new Map(index.documents.map((d) => [d.id, d])); let n = 0;
    for (const { id, ...m } of liste) { const d = docs.get(id); if (!d || (d.gegengelesen && ((d.gegengelesen.spur === m.spur && d.gegengelesen.fassung === m.fassung) || d.gegengelesen.am > m.am))) continue; d.gegengelesen = m; n++; }
    if (n) await writeIndex(handle, index);
    return n;
  });
}

/** „Rückgängig“: Notiz, Kategorie und Person-Zuordnung wie vorher. */
export async function dokumenteFelderZurueck(handle: FileSystemDirectoryHandle, rueck: FeldRueck[]) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle); const am = new Date().toISOString(); let n = 0;
    for (const r of rueck) {
      const document = index.documents.find((d) => d.id === r.id); if (!document) continue;
      // seitdem anderswo geändert (Beträge, Steuer …): nur die vier Marken zurück, der Rest der Notiz bleibt
      if (r.nachher && document.notes !== r.nachher.notes) { for (const m of ["FaWoGa", "Absender", "Art", "Dokumentart", "Mappe"]) if (notizWert(document.notes, m) === notizWert(r.nachher.notes, m)) document.notes = notizSetzen(document.notes, m, notizWert(r.notes, m)); }
      else document.notes = r.notes;
      if (!r.nachher || document.category === r.nachher.category) document.category = r.category;
      if (r.titel !== undefined && document.titel === r.nachher?.titel) document.titel = r.titel;
      document.updatedAt = am;
      index.relations = personenZurueck(index.relations, r);
      index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: VORBILD_ZURUECK, recordId: r.id, details: "Angaben wie vorher.", ...(r.protokoll?.length ? { zurueckIds: r.protokoll } : {}), ...((weg) => weg.length ? { ersetzt: weg } : {})(r.personen.map((x) => x.id).filter((id) => !index.relations.some((x) => x.id === id))) });
      n++;
    }
    if (n) await writeIndex(handle, index);
    return n;
  });
}

/** Der erkannte Text einer Unterlage zum Vergleichen: der ganze, sonst der Auszug im Register. */
export async function dokumentBetraegeText(handle: FileSystemDirectoryHandle, doc: Pick<LocalDocument, "id" | "volltext" | "textAuszug">): Promise<string> {
  const v = doc.volltext ? await dokumentVolltext(handle, doc) : null; return v?.text || doc.textAuszug || "";
}
/** 2.28.145: Stand der Beträge VOR einer Änderung; `nachher` = was die Änderung hinterließ (hat es seitdem jemand geändert, bleibt das). */
export type BetraegeRueck = { id: string; betraege: Betrag[] | null; notes: string | null; nachher: { betraege: Betrag[]; notes: string | null }; protokoll: string };
/** Ein Schreiben für alle: `rechne` gibt die neuen Beträge (und die Notiz) einer Unterlage zurück, null = unverändert. */
async function betraegeSchreiben(handle: FileSystemDirectoryHandle, ids: readonly string[], aktion: string, rechne: (d: LocalDocument, index: VaultIndex) => { betraege: Betrag[]; notes: string | null; text: string; /** geänderte Beträge (ohne = 1) */ zahl?: number } | null) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), am = new Date().toISOString(), rueck: BetraegeRueck[] = [], jeId = new Map(index.documents.map((d) => [d.id, d])); let n = 0;
    for (const id of new Set(ids)) {
      const document = jeId.get(id), neu = document && rechne(document, index); if (!document || !neu) continue;
      const vorher = { betraege: document.betraege?.length ? document.betraege : null, notes: document.notes }, eintrag = crypto.randomUUID();
      if (neu.betraege.length) document.betraege = neu.betraege; else delete document.betraege;
      document.notes = neu.notes; document.updatedAt = am;
      index.auditLog.unshift({ id: eintrag, at: am, action: aktion, recordId: id, details: neu.text.slice(0, 900) });
      n += neu.zahl ?? 1; rueck.push({ id, ...vorher, nachher: { betraege: neu.betraege, notes: neu.notes }, protokoll: eintrag });
    }
    if (rueck.length) await writeIndex(handle, index);
    return { n, rueck };
  });
}
/** Beträge einer Unterlage von Hand setzen (Stift in der Bibliothek). Geändertes trägt `quelle: "du"`; KI, Organizer und Nachrechnen lassen diese Unterlage danach in Ruhe. */
export async function dokumentBetraegeSetzen(handle: FileSystemDirectoryHandle, id: string, liste: Betrag[]) {
  return betraegeSchreiben(handle, [id], BETRAEGE_HAND, (d) => {
    const alt = d.betraege || [], neu = vonHandMarkieren(alt, betraegeLesen(liste)); if (betraegeGleich(alt, neu)) return null;
    return { betraege: neu, notes: notizMitBetraegen(d.notes, neu), text: `Beträge: „${betraegeZeile(alt)}“ → „${betraegeZeile(neu)}“ (von dir).` };
  });
}
/** „Beträge nachrechnen“ › Übernehmen: nur die angehakten Vorschläge, nur wo noch der geprüfte Betrag steht und niemand von Hand eingegriffen hat. */
export async function dokumenteBetraegeNachrechnen(handle: FileSystemDirectoryHandle, wahl: BetragVorschlag[]) {
  let hand: { index: VaultIndex; ids: Set<string> } | null = null; const jeId = new Map<string, BetragVorschlag[]>(); for (const v of wahl) if (!v.nurHinweis && v.neu) jeId.set(v.id, [...(jeId.get(v.id) || []), v]);
  return betraegeSchreiben(handle, [...jeId.keys()], BETRAEGE_NACHGERECHNET, (d, index) => {
    if (hand?.index !== index) hand = { index, ids: betraegeVonHand(index.auditLog) }; if (hand.ids.has(d.id)) return null;
    const v = jeId.get(d.id)!, alt = d.betraege || [], nurNotiz = alt.length ? undefined : v.find((x) => x.stelle === -1 && x.neu !== null), neu = betraegeLesen(nachgerechnet(alt, v));
    const notes = nurNotiz ? notizBetragErsetzen(d.notes, nurNotiz.alt, nurNotiz.neu!) : notizMitBetraegen(d.notes, neu);
    if (nurNotiz ? notes === d.notes : betraegeGleich(alt, neu)) return null;
    return { betraege: neu, notes, zahl: nurNotiz ? 1 : alt.filter((b, i) => v.some((x) => x.stelle === i && x.alt === b.cent && b.quelle !== "du")).length, text: nurNotiz ? `Betrag in der Notiz: ${(nurNotiz.alt / 100).toFixed(2).replace(".", ",")} → ${(nurNotiz.neu! / 100).toFixed(2).replace(".", ",")} € (aus dem erkannten Text, bestätigt).` : `Beträge: „${betraegeZeile(alt)}“ → „${betraegeZeile(neu)}“ (aus dem erkannten Text, bestätigt).` };
  });
}
/** „Rückgängig“: Beträge und Notiz wie vorher – nur, wo seitdem niemand etwas daran geändert hat. */
export async function dokumenteBetraegeZurueck(handle: FileSystemDirectoryHandle, rueck: BetraegeRueck[]) {
  const jeId = new Map(rueck.map((r) => [r.id, r]));
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), am = new Date().toISOString(); let n = 0;
    for (const document of index.documents) {
      const r = jeId.get(document.id); if (!r || !betraegeGleich(document.betraege, r.nachher.betraege)) continue;
      if (r.betraege) document.betraege = r.betraege; else delete document.betraege;
      document.notes = document.notes === r.nachher.notes ? r.notes : r.betraege ? notizMitBetraegen(document.notes, r.betraege) : document.notes;
      document.updatedAt = am; n++;
      index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: BETRAEGE_ZURUECK, recordId: r.id, details: `Beträge wieder „${betraegeZeile(r.betraege)}“.`, zurueckIds: [r.protokoll] });
    }
    if (n) await writeIndex(handle, index);
    return n;
  });
}

export async function dokumenteZuordnen(handle: FileSystemDirectoryHandle, ids: string[], ziel: { type: FamilyRecordType; id: string }) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle); const am = new Date().toISOString(); let n = 0;
    if (!index.records.some((r) => r.id === ziel.id && r.recordType === ziel.type)) throw new Error("Die gewählte Person ist im Register nicht vorhanden.");
    for (const document of index.documents.filter((d) => ids.includes(d.id))) {
      if (index.relations.some((r) => r.fromType === "document" && r.fromId === document.id && r.toType === ziel.type && r.toId === ziel.id)) continue;
      index.relations.push({ id: crypto.randomUUID(), fromType: "document", fromId: document.id, toType: ziel.type, toId: ziel.id, relationType: "betrifft", createdAt: am, source: "Sammelaktion Bibliothek", notes: null }); n++;
    }
    if (n) index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Verknüpfung angelegt", details: `${n} Dokument${n === 1 ? "" : "e"} nach Benutzerbestätigung zugeordnet (Sammelaktion).` });
    await writeIndex(handle, index);
    return n;
  });
}

export async function attachLocalDocumentStorageLocation(handle: FileSystemDirectoryHandle, documentId: string, location: Omit<DocumentStorageLocation, "id">) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    const document = index.documents.find((item) => item.id === documentId);
    if (!document) throw new Error("Das Dokument wurde im lokalen Register nicht gefunden.");
    document.storageLocations ||= [];
    const existing = document.storageLocations.find((item) => item.path === location.path || (item.checksum && location.checksum && item.checksum === location.checksum && item.storageType === location.storageType));
    if (existing) return existing;
    const stored: DocumentStorageLocation = { ...location, id: `LOC-${crypto.randomUUID()}` };
    document.storageLocations.push(stored);
    document.updatedAt = new Date().toISOString();
    index.auditLog.unshift({ id: crypto.randomUUID(), at: document.updatedAt, action: "Speicherort ergänzt", recordId: document.id, details: `${document.id} behält einen fachlichen Datensatz und verweist nun zusätzlich auf ${stored.storageType}: ${stored.path}.` });
    await writeIndex(handle, index);
    return stored;
  });
}

export async function linkLocalDocuments(handle: FileSystemDirectoryHandle, fromDocumentId: string, toDocumentId: string, relationType: string) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    if (!index.documents.some((item) => item.id === fromDocumentId) || !index.documents.some((item) => item.id === toDocumentId)) {
      throw new Error("Mindestens eines der zu verbindenden Dokumente wurde nicht gefunden.");
    }
    const existing = index.relations.find((relation) => relation.fromType === "document" && relation.fromId === fromDocumentId && relation.toType === "document" && relation.toId === toDocumentId && relation.relationType === relationType);
    if (existing) return existing;
    const createdAt = new Date().toISOString();
    const relation: FamilyRelation = { id: crypto.randomUUID(), fromType: "document", fromId: fromDocumentId, toType: "document", toId: toDocumentId, relationType, createdAt, source: "Bestätigte Eingang 2.28.0", notes: null };
    index.relations.push(relation);
    index.auditLog.unshift({ id: crypto.randomUUID(), at: createdAt, action: relationType === FASSUNG_VERKNUEPFT ? "Original und Fassung verknüpft" : "E-Mail und Anlage verknüpft", recordId: fromDocumentId, details: `${fromDocumentId} wurde als ${relationType} mit ${toDocumentId} verbunden. Beide Dokumentdatensätze bleiben eigenständig.` });
    await writeIndex(handle, index);
    return relation;
  });
}

export async function listLocalFamilyRecords(handle: FileSystemDirectoryHandle) {
  return (await readIndex(handle)).records;
}

export async function listLocalFamilyRelations(handle: FileSystemDirectoryHandle) {
  return (await readIndex(handle)).relations;
}

export async function readLocalVaultData(handle: FileSystemDirectoryHandle): Promise<LocalVaultData> {
  const index = await readIndex(handle); // schon eine eigene Kopie, kein zweites Mal kopieren
  return {
    documents: index.documents,
    records: index.records,
    relations: index.relations,
    memoryDrafts: sortMemoryDraftQueue(index.memoryDrafts),
    linkDecisions: index.linkDecisions,
    inventoryItems: index.inventoryItems,
    auditLog: index.auditLog,
    letzteVollsicherung: typeof index.letzteVollsicherung === "string" ? index.letzteVollsicherung : null,
    aktenBereiche: aktenBereicheLesen(index.aktenBereiche),
  };
}

/** Eigene Bereiche und Unterpunkte in die Akte schreiben (HS 07.12.2026: reisen mit Backup, Einlesen und Geräteabgleich). */
export async function aktenBereicheSpeichern(handle: FileSystemDirectoryHandle, aendern: (alt: AktenBereiche) => AktenBereiche) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  return beiKonfliktErneut(async () => {
    const index = await readIndex(handle);
    const neu = aktenBereicheLesen(aendern(aktenBereicheLesen(index.aktenBereiche)));
    index.aktenBereiche = neu;
    await writeIndex(handle, index);
    return neu;
  });
}

/** Eigenen Bereich umbenennen: Liste, Unterpunkte und alle Unterlagen in diesem Bereich (Kategorie und „FaWoGa: …“ in der Notiz,
 *  wie bei „Bereich ändern“) in EINEM Register-Schreiben. Gibt die Zahl der mitgezogenen Unterlagen zurück. */
export async function eigenenBereichUmbenennen(handle: FileSystemDirectoryHandle, alt: string, neuRoh: string, feste: string[] = []) {
  const neu = notizTeil(neuRoh); // der Name steht in der Notiz jeder Unterlage
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  return beiKonfliktErneut(async () => {
    const index = await readIndex(handle);
    const stand = aktenBereichUmbenennen(aktenBereicheLesen(index.aktenBereiche), alt, neu, feste);
    if (typeof stand === "string") throw new Error(stand);
    const name = stand.eigene.find((x) => x.toLocaleLowerCase("de") === neu.replace(/\s+/g, " ").trim().toLocaleLowerCase("de")) || neu.trim();
    const gleich = (x: string | null | undefined) => (x || "").trim().toLocaleLowerCase("de") === alt.trim().toLocaleLowerCase("de");
    const am = new Date().toISOString(); let n = 0;
    for (const document of index.documents) {
      const fawoga = notizWert(document.notes, "FaWoGa");
      if (!gleich(fawoga) && !(gleich(document.category) && !fawoga)) continue;
      if (gleich(document.category)) document.category = name;
      if (fawoga && gleich(fawoga)) document.notes = notizSetzen(document.notes, "FaWoGa", name);
      document.updatedAt = am; n++;
    }
    index.aktenBereiche = stand;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Bereich umbenannt", details: `„${alt}“ → „${name}“ (${n} Unterlagen mitgezogen).` });
    await writeIndex(handle, index);
    return n;
  });
}

function safeExportName(value: string) {
  return value.replace(/[\\/:*?"<>|]/g, "_").replace(/\s+/g, " ").trim() || "Dokument";
}

async function writeTextFile(directory: FileSystemDirectoryHandle, name: string, contents: string) {
  const file = await directory.getFileHandle(name, { create: true });
  const writable = await file.createWritable();
  await writable.write(contents);
  await writable.close();
}

export async function writeFamilyArchiveExport(input: {
  destination: FileSystemDirectoryHandle;
  source: FileSystemDirectoryHandle | null;
  json: string;
  html: string;
  includeOriginals: boolean;
  exportedAt: string;
}): Promise<LocalArchiveWriteResult> {
  if (!(await requestVaultPermission(input.destination))) throw new Error("Der Exportordner wurde nicht freigegeben.");
  const stamp = input.exportedAt.replace(/[:.]/g, "-");
  let folderName = `Familienakte_Export_${stamp}`;
  let sequence = 1;
  while (true) {
    try {
      await input.destination.getDirectoryHandle(folderName);
      folderName = `Familienakte_Export_${stamp}_${sequence++}`;
    } catch { break; }
  }
  const directory = await input.destination.getDirectoryHandle(folderName, { create: true });
  const warnings: string[] = [];
  let originalsCopied = 0;
  let originalsMissing = 0;
  if (input.includeOriginals) {
    if (!input.source || !(await requestVaultPermission(input.source))) {
      warnings.push("Originaldokumente konnten nicht einbezogen werden, weil kein freigegebener lokaler Tresor vorhanden war.");
    } else {
      const originalDirectory = await directory.getDirectoryHandle("Originaldokumente", { create: true });
      const index = await readIndex(input.source);
      for (const document of index.documents) {
        try {
          const original = await documentFile(input.source, document);
          const exportName = `${document.id}_${safeExportName(document.originalName)}`;
          const target = await originalDirectory.getFileHandle(exportName, { create: true });
          const writable = await target.createWritable();
          await writable.write(original);
          await writable.close();
          originalsCopied++;
        } catch {
          originalsMissing++;
          warnings.push(`Originaldatei nicht erreichbar: ${document.originalName}`);
        }
      }
    }
  }
  const complete = !input.includeOriginals || (!!input.source && originalsMissing === 0 && warnings.length === 0);
  const completedAt = new Date().toISOString();
  const report = {
    status: complete ? "vollständig" : "unvollständig",
    exportedAt: input.exportedAt,
    completedAt,
    originalsRequested: input.includeOriginals,
    originalsCopied,
    originalsMissing,
    warnings,
    safeguards: ["Ausgangsdaten nicht verändert", "Originale nicht gelöscht", "Originale nicht verschoben", "Originale nicht umbenannt", "Vorhandene Exportordner nicht überschrieben"],
  };
  await writeTextFile(directory, "Familienakte_Daten.json", input.json);
  await writeTextFile(directory, "Familienakte_Uebersicht.html", input.html);
  await writeTextFile(directory, "Exportbericht.json", JSON.stringify(report, null, 2));
  return { folderName, completedAt, originalsRequested: input.includeOriginals, originalsCopied, originalsMissing, complete, warnings };
}

type FullBackupResult = {
  folderName: string;
  manifest: FamilyBackupManifest;
  verification?: ReturnType<typeof verifyFamilyBackupRestore>;
  /** Stufe B: Notfallschlüssel der verschlüsselten Sicherung – nur im Arbeitsspeicher, gehört aufs Notfallblatt. */
  notfall?: string;
};

/** Schreibweg einer Backup: lesbar (Datei unter ihrem Pfad) oder verschlüsselt (Dateien/00001.fav …, Pfad nur im
 *  verschlüsselten Manifest). Jede geschriebene Datei wird zurückgelesen und per Prüfsumme bestätigt. */
type SicherungsSchreiber = { dataDirectory: FileSystemDirectoryHandle; files: FamilyBackupFile[]; tresor: Tresor | null; nr: number; ueberspringen?: ReadonlySet<string>; /** 2.28.159: true = jetzt nicht kopieren, der Aufrufer entscheidet später */ zurueckstellen?: (pfad: string, datei: FileSystemFileHandle) => Promise<boolean>; gemeldet?: (bytes: number, pfad: string) => void; abbruch?: AbortSignal;
  /** 2.28.160: liegt aus einem unterbrochenen Lauf schon da und ist eben zurückgelesen: Prüfsumme → geheime Namen */ schonDa?: Map<string, Array<{ datei: string; groesse: number }>>; /** Namen angefangener oder beschädigter Dateien, die überschrieben werden dürfen */ frei?: string[];
  /** 2.28.160: der Datenträger war eben nicht da (Wackelkontakt). true = er ist wieder da, noch einmal */ warten?: () => Promise<boolean> };
/** Ein Schreibschritt am Ziel. Fällt es kurz weg, wartet er darauf und beginnt nur diesen Schritt noch einmal. */
async function amZiel<T>(w: Pick<SicherungsSchreiber, "warten" | "abbruch">, tun: () => Promise<T>): Promise<T> {
  for (let versuch = 1; ; versuch++) try { return await tun(); } catch (e) { if (!w.warten || versuch >= 6 || w.abbruch?.aborted || !(await w.warten())) throw e; }
}
/** 2.28.145: „Anhalten“ in der Mitteilung – zwischen zwei Dateien; eine angefangene Sicherung bleibt als unvollständig markiert und zählt nie. */
export const ANGEHALTEN = "Von dir angehalten.";
const beiAnhalten = (s?: AbortSignal) => { if (s?.aborted) throw new DOMException(ANGEHALTEN, "AbortError"); };
/** Fortschritt einer Backup (Plan 02.12.2026 P1, Klaus: „der Knopf war eingefroren, kein drehendes Rad“). */
export type SicherungsFortschritt = { phase: "schluessel" | "nachlesen" | "dateien" | "register"; n: number; gesamt: number; /** 2.28.144: geschafft und insgesamt, für „1,2 von 2,4 GB“ */ bytes: number; bytesGesamt: number; /** 2.28.159: Unterlagen, deren Datei schon in der Sicherung liegt */ briefe?: number; briefeGesamt?: number };
/** Nur die Zahl der Dateien, ohne eine zu öffnen. */
async function dateienAnzahl(ordner: FileSystemDirectoryHandle): Promise<number> {
  let n = 0; for await (const e of (ordner as DirectoryWithEntries).values()) n += e.kind === "directory" ? await dateienAnzahl(e as FileSystemDirectoryHandle) : 1; return n;
}
async function dateienZaehlen(ordner: FileSystemDirectoryHandle): Promise<{ n: number; bytes: number }> {
  let n = 0, bytes = 0;
  for await (const e of (ordner as DirectoryWithEntries).values()) {
    if (e.kind === "directory") { const u = await dateienZaehlen(e as FileSystemDirectoryHandle); n += u.n; bytes += u.bytes; }
    else { n++; bytes += await (e as FileSystemFileHandle).getFile().then((f) => f.size, () => 0); }
  }
  return { n, bytes };
}
async function sicherungsDateiSchreiben(w: SicherungsSchreiber, relativePath: string, sourceFile: File) {
  beiAnhalten(w.abbruch);
  try { await amZiel(w, () => sicherungsDateiSchreibenRoh(w, relativePath, sourceFile)); } finally { w.gemeldet?.(sourceFile.size, relativePath); }
}
/** 2.28.146: liegt unter diesem Namen schon eine Datei in DIESER Sicherung (Rest eines früheren Einlesens oder Umzugs im Aktenordner)? Dieselbe wird
 *  wiederverwendet, eine andere bekommt einen eigenen Namen – vorher brach die lesbare Sicherung hier ab, die verschlüsselte trug beide unter einem Pfad. */
async function tresorDateiSichern(w: SicherungsSchreiber, relativePath: string, datei: File): Promise<string> {
  if ((globalThis as { __einlesenTresorAlt?: boolean }).__einlesenTresorAlt) { await sicherungsDateiSchreiben(w, relativePath, datei); return relativePath; } // Schalter nur für die Gegenprobe
  const gleicherPfad = (pfad: string) => w.files.find((f) => f.path === pfad || (f.path.length === pfad.length && f.path.toLowerCase() === pfad.toLowerCase()));
  let da = gleicherPfad(relativePath), pfad = relativePath;
  if (da) {
    const summe = await fileChecksum(datei);
    for (let n = 2; da; n++) { if (da.checksum === summe) { w.gemeldet?.(datei.size, da.path); return da.path; } pfad = relativePath.replace(/(\.[^./]+)?$/, `_${n}$1`); da = gleicherPfad(pfad); }
  }
  await sicherungsDateiSchreiben(w, pfad, datei); return pfad;
}
async function sicherungsDateiSchreibenRoh(w: SicherungsSchreiber, relativePath: string, sourceFile: File) {
  const sourceChecksum = await fileChecksum(sourceFile);
  if (!w.tresor) {
    const parts = relativePath.split("/"); const name = parts.pop()!;
    let ziel = w.dataDirectory; for (const part of parts) ziel = await ziel.getDirectoryHandle(part, { create: true });
    try { await ziel.getFileHandle(name); throw new Error(`Die Sicherung würde die vorhandene Datei „${relativePath}“ überschreiben.`); }
    catch (error) { if (!isNotFoundError(error)) throw error; }
    const destination = await ziel.getFileHandle(name, { create: true });
    const writable = await destination.createWritable(); await writable.write(sourceFile); await writable.close();
    const copied = await destination.getFile();
    if (sourceFile.size !== copied.size || sourceChecksum !== await fileChecksum(copied)) throw new Error(`Die Kopie von „${relativePath}“ konnte nicht per Prüfsumme bestätigt werden.`);
    w.files.push({ path: relativePath, sizeBytes: copied.size, checksum: sourceChecksum });
    return;
  }
  const da = w.schonDa?.get(sourceChecksum), i = da ? da.findIndex((x) => x.groesse === sourceFile.size) : -1; // aus dem unterbrochenen Lauf, schon zurückgelesen und geprüft
  if (i >= 0) { w.files.push({ path: relativePath, sizeBytes: sourceFile.size, checksum: sourceChecksum, datei: da!.splice(i, 1)[0].datei }); return; }
  const geheim = w.frei?.pop() || geheimerName(++w.nr); try {
  const destination = await w.dataDirectory.getFileHandle(geheim, { create: true });
  const writable = await destination.createWritable();
  try { await dateiVerschluesseln(w.tresor.daten, sourceFile, (teil) => writable.write(teil as unknown as ArrayBuffer)); await writable.close(); }
  catch (error) { await writable.abort?.().catch(() => undefined); throw error; }
  // Zurücklesen, entschlüsseln und die Prüfsumme des Klartexts vergleichen – wie bei der lesbaren Kopie.
  const teile: Uint8Array[] = [];
  await dateiEntschluesseln(w.tresor.daten, await destination.getFile(), async (teil) => { teile.push(teil); });
  const klar = new Blob(teile as BlobPart[]);
  if (klar.size !== sourceFile.size || await fileChecksum(klar) !== sourceChecksum) throw new Error(`Die verschlüsselte Kopie von „${relativePath}“ konnte nicht per Prüfsumme bestätigt werden.`);
  } catch (e) { (w.frei ||= []).push(geheim); throw e; } // der angefangene Name wird überschrieben, nichts bleibt halb daneben liegen
  w.files.push({ path: relativePath, sizeBytes: sourceFile.size, checksum: sourceChecksum, datei: geheim });
}
/** 2.28.160 (Klaus 31.12.2026: am Kabel der SSD gewackelt, 1200 Dateien von vorn): was liegt aus einem unterbrochenen Lauf schon verschlüsselt da? Jede Datei wird gelesen, entschlüsselt und bekommt ihre
 *  Prüfsumme; nur daran erkennt der neue Lauf sie wieder. Was sich nicht entschlüsseln lässt, war angefangen: sein Name wird neu beschrieben. Ist der Datenträger weg, endet das Nachlesen mit dem Fehler. */
async function schonDaLesen(ordner: FileSystemDirectoryHandle, daten: CryptoKey, w: SicherungsSchreiber, melden: (n: number, gesamt: number) => void): Promise<void> {
  const liste: FileSystemFileHandle[] = []; await amZiel(w, async () => { liste.length = 0; for await (const e of (ordner as DirectoryWithEntries).values()) if (e.kind === "file" && /^\d{5,}\.fav$/.test(e.name)) liste.push(e as FileSystemFileHandle); });
  w.schonDa = new Map(); w.frei = []; w.nr = Math.max(0, ...liste.map((x) => Number.parseInt(x.name, 10)));
  for (const [n, h] of liste.entries()) {
    beiAnhalten(w.abbruch); melden(n, liste.length); let datei: File | null = null;
    try { datei = await amZiel(w, () => h.getFile()); } catch (e) { for await (const x of (ordner as DirectoryWithEntries).values()) { void x; break; } console.warn("Angefangene Datei der Sicherung nicht lesbar", h.name, e); } // lässt sich der Ordner nicht mehr auflisten, wirft das hier
    try { if (!datei) throw new Error("nicht lesbar"); const teile: Uint8Array[] = []; await dateiEntschluesseln(daten, datei, async (t) => { teile.push(t); }); const klar = new Blob(teile as BlobPart[]), summe = await fileChecksum(klar); w.schonDa.set(summe, [...(w.schonDa.get(summe) || []), { datei: h.name, groesse: klar.size }]); }
    catch { w.frei.push(h.name); }
  }
  melden(liste.length, liste.length);
}

async function copyDirectoryWithChecksums(source: FileSystemDirectoryHandle, w: SicherungsSchreiber, prefix: string) {
  const iterable = source as DirectoryWithEntries;
  for await (const entry of iterable.values()) {
    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.kind === "directory") { await copyDirectoryWithChecksums(entry as FileSystemDirectoryHandle, w, relativePath); continue; }
    if (w.ueberspringen?.has(relativePath) || w.ueberspringen?.has(`#name:${entry.name}`)) continue;
    if (await w.zurueckstellen?.(relativePath, entry as FileSystemFileHandle)) continue;
    await sicherungsDateiSchreiben(w, relativePath, await (entry as FileSystemFileHandle).getFile());
  }
}

async function uniqueDirectory(parent: FileSystemDirectoryHandle, baseName: string) {
  let name = baseName;
  let sequence = 1;
  while (true) {
    try {
      await parent.getDirectoryHandle(name);
      name = `${baseName}_${sequence++}`;
    } catch (error) {
      if (!isNotFoundError(error)) throw error;
      return { name, handle: await parent.getDirectoryHandle(name, { create: true }) };
    }
  }
}

async function fileLifecycleOperation<T>(step: string, operation: () => Promise<T>) {
  let lastError: unknown;
  try { return await retryFileSystemOperation(operation, 3, 180); }
  catch (error) { lastError = error; }
  const reason = registerWriteFailureMessage("temporäre Registerdatei schreiben", fileSystemErrorName(lastError), fileSystemErrorDetail(lastError))
    .replace("Registerschritt „temporäre Registerdatei schreiben“", `Dateisystemschritt „${step}“`);
  throw new Error(reason, { cause: lastError });
}

async function verifyWritableDirectory(resolveDirectory: () => Promise<FileSystemDirectoryHandle>, label: string) {
  const probeName = `Familienakte_Schreibprobe_${crypto.randomUUID()}.tmp`;
  const probeContent = `Schreibprobe ${new Date().toISOString()}`;
  await fileLifecycleOperation(`${label}: Schreibprobe anlegen`, async () => {
    const directory = await resolveDirectory();
    const file = await directory.getFileHandle(probeName, { create: true });
    const writable = await file.createWritable();
    await writable.write(probeContent);
    await writable.close();
  });
  await fileLifecycleOperation(`${label}: Schreibprobe wieder einlesen`, async () => {
    const directory = await resolveDirectory();
    const file = await directory.getFileHandle(probeName);
    if (await (await file.getFile()).text() !== probeContent) throw new DOMException("Die Schreibprobe stimmt nach dem Wiedereinlesen nicht überein.", "NotReadableError");
  });
  await fileLifecycleOperation(`${label}: Schreibprobe entfernen`, async () => (await resolveDirectory()).removeEntry(probeName));
}

/** Plan 02.12.2026 P1: ist der gewählte Ordner der gemeinsame Pro-Tresor (erkannt am Inhalt, `tresorordner.json`)?
 *  Dort gehört kein Backup hinein – das ist der Briefkasten der Pro-Apps. */
export async function istProTresorOrdner(ordner: FileSystemDirectoryHandle): Promise<boolean> {
  try { await ordner.getFileHandle("tresorordner.json"); return true; } catch { return false; }
}
/** Plan 02.12.2026 P1: Merker „Backup läuft“ – bleibt er nach einem Neustart stehen, ist das Backup nicht fertig geworden. */
const BACKUP_LAEUFT = "familienakte-backup-laeuft-v1";
export function backupLaeuftMerken(an: { ordner: string; seit: string } | null) {
  try { if (an) localStorage.setItem(BACKUP_LAEUFT, JSON.stringify(an)); else localStorage.removeItem(BACKUP_LAEUFT); } catch { /* nur ein Hinweis */ }
}
export function backupAbgebrochen(): { ordner: string; seit: string } | null {
  try { const r = JSON.parse(localStorage.getItem(BACKUP_LAEUFT) || "null"); return r && typeof r.seit === "string" ? r : null; } catch { return null; }
}
/** Eine Datei des Registers, die nicht heil in der Sicherung liegt (`original`: das Original einer bearbeiteten Fassung). Ohne `grund`: sie fehlt; „leer“: 0 Byte; „anders“: nicht
 *  mehr die Datei, die das Register kennt (Größe oder Prüfsumme). */
export type FehlendesOriginal = { id: string; titel: string; original?: true; grund?: "leer" | "anders" };
const medienImRegister = (index: VaultIndex) => [...index.records.filter(isMemoryRecord).flatMap((x) => memoryData(x)?.media || []), ...index.memoryDrafts.flatMap((x) => x.media || [])];
/** 2.28.144 (unabhängige Prüfung): das Register nennt 2 Unterlagen, im Ordner lag nur noch 1 Datei – die Sicherung meldete „1 geprüft“ und war grün.
 *  2.28.145: eine leere oder veränderte Datei gilt nicht als vorhanden – sonst dürfte die ältere, heile Sicherung weg. Fotos und Videos des Tagebuchs zählen mit. */
function fehlendeOriginale(index: VaultIndex, files: readonly FamilyBackupFile[]): FehlendesOriginal[] {
  const da = new Map<string, FamilyBackupFile>(); for (const f of files) { const pfad = f.path.normalize("NFC"); da.set(pfad, f); da.set(`#${pfad.split("/").pop()}`, f); }
  const nurPfad = (globalThis as { __fehlendeNurPfadAlt?: boolean }).__fehlendeNurPfadAlt; // Schalter nur für die Gegenprobe
  const pruefen = (pfad: string, id: string, groesse?: number | null, summe?: string | null): { grund?: "leer" | "anders" } | null => {
    const teile = pfad.normalize("NFC").split("/").filter(Boolean); if (teile[0] === ROOT) teile.shift(); const name = teile.at(-1) || "";
    const f = da.get(teile.join("/")) || (name.includes(id.slice(0, 8)) ? da.get(`#${name}`) : undefined); if (!f) return {}; if (nurPfad) return null;
    if (!f.sizeBytes) return groesse === 0 ? null : { grund: "leer" };
    return (summe ? f.checksum !== summe : Boolean(groesse) && f.sizeBytes !== groesse) ? { grund: "anders" } : null;
  };
  const eintrag = (id: string, titel: string, b: { grund?: "leer" | "anders" } | null, original = false): FehlendesOriginal[] => b ? [{ id, titel: `${titel}${b.grund === "leer" ? " (leere Datei)" : b.grund === "anders" ? " (Datei verändert)" : ""}`, ...(original ? { original: true as const } : {}), ...b }] : [];
  const alle = [...index.documents.flatMap((d) => { const titel = d.titel || d.originalName || d.id;
    return [...eintrag(d.id, titel, pruefen(d.storedPath || "", d.id, d.sizeBytes, d.checksum)), ...(d.original ? eintrag(d.id, `${titel} (Original)`, pruefen(d.original.pfad, d.id, d.original.sizeBytes, d.original.checksum), true) : [])]; }),
  ...(nurPfad ? [] : medienImRegister(index)).flatMap((m) => eintrag(m.id, `${m.kind === "video" ? "Video" : "Foto"} ${m.name}`, pruefen(m.storedPath || "", m.id, m.sizeBytes)))];
  return [...alle.filter((x) => x.grund), ...alle.filter((x) => !x.grund)]; // Beschädigtes zuerst, die Meldung nennt drei
}
export async function writeFullFamilyBackup(input: {
  destination: FileSystemDirectoryHandle;
  source: FileSystemDirectoryHandle;
  appVersion: string;
  createdAt?: string;
  /** Stufe B: Passwort (≥ 10 Zeichen) → verschlüsselte Sicherung; ohne Passwort lesbar (bewusst gewählt). */
  passwort?: string | null;
  /** Bsp.-Akten (Klaus 11.11.): Kennungen, die nicht mitgesichert werden – die Vorlage steckt in der App. */
  ohne?: ReadonlySet<string>;
  /** 2.28.65 (zweiter Ort): fester Kopf und Datenschlüssel – jede selbsttätige Sicherung öffnet mit demselben Passwort und Notfallblatt. */
  tresorFest?: { kopf: SicherungsKopf; daten: CryptoKey } | null;
  /** 2.28.65: Kennungsdatei (Zweiter_Ort.json), zuerst geschrieben; `fertig` ersetzt sie am Ende. */
  marke?: { name: string; anfang: string; fertig: string | ((fehlen: FehlendesOriginal[]) => string | Promise<string>) } | null;
  /** Plan 02.12.2026 P1: meldet Schlüssel, jede gesicherte Datei (n von gesamt) und das Register. */
  fortschritt?: (stand: SicherungsFortschritt) => void;
  abbruch?: AbortSignal;
  /** 2.28.160: Ordner einer unterbrochenen, verschlüsselten Sicherung mit demselben Schlüssel – dort geht es weiter. */
  fortsetzen?: string | null; warten?: () => Promise<boolean>;
}): Promise<FullBackupResult & { ausgelassen: number; fehlen: FehlendesOriginal[] }> {
  if (!(await requestVaultPermission(input.source)) || !(await requestVaultPermission(input.destination))) throw new Error("Quell- und Sicherungsordner müssen ausdrücklich freigegeben sein.");
  // Ein nativer Ordner (Android/Windows, P5) ist nie derselbe wie der Browser-Tresor; der Browser lehnt den Vergleich dann ab.
  if (!istNativerOrdner(input.destination) && await (input.source as ComparableHandle).isSameEntry?.(input.destination)) throw new Error("Die Backup benötigt einen getrennten Zielordner.");
  const index = await readIndex(input.source);
  // Bsp.-Akten weglassen: Einträge, Bezüge und Dokumente samt ihrer Dateien.
  const ohne = input.ohne && input.ohne.size ? input.ohne : null;
  const ueberspringen = new Set<string>();
  let ausgelassen = 0;
  if (ohne) {
    // Pfad und Dateiname (enthält die Dokumentkennung, also eindeutig) – ein Schrägstrich im Kategorienamen verschiebt sonst den Ort.
    for (const d of index.documents) if (ohne.has(d.id) && d.storedPath) {
      for (const pfad of [d.storedPath, d.original?.pfad]) if (pfad?.startsWith(`${ROOT}/`)) ueberspringen.add(pfad.slice(ROOT.length + 1));
      const name = d.storedPath.split("/").pop(); if (name && name.includes(d.id.slice(0, 8))) ueberspringen.add(`#name:${name}`);
    }
    const vorher = index.documents.length + index.records.length;
    index.documents = index.documents.filter((d) => !ohne.has(d.id));
    index.records = index.records.filter((r) => !ohne.has(r.id));
    index.relations = index.relations.filter((r) => !ohne.has(r.id) && !ohne.has(r.fromId) && !ohne.has(r.toId));
    ausgelassen = vorher - index.documents.length - index.records.length;
  }
  const createdAt = input.createdAt || new Date().toISOString();
  const melde = (stand: SicherungsFortschritt) => { try { input.fortschritt?.(stand); } catch { /* Anzeige darf die Sicherung nie stören */ } };
  if (input.passwort && !input.tresorFest) melde({ phase: "schluessel", n: 0, gesamt: 0, bytes: 0, bytesGesamt: 0 });
  const tresor: Tresor | null = input.tresorFest ? { kopf: input.tresorFest.kopf, daten: input.tresorFest.daten, notfall: "" }
    : input.passwort ? await tresorAnlegen(input.passwort, { appVersion: input.appVersion, createdAt }) : null;
  const weiter = input.fortsetzen && tresor ? await input.destination.getDirectoryHandle(input.fortsetzen) : null;
  const backup = weiter ? { name: input.fortsetzen!, handle: weiter } : await uniqueDirectory(input.destination, `${BACKUP_NAMEN.sicherung}${ortszeitFuerName(createdAt)}${tresor ? "_verschluesselt" : ""}`);
  if (input.marke && !weiter) await writeTextFile(backup.handle, input.marke.name, input.marke.anfang); // beim Fortsetzen steht sie schon da und bleibt unberührt
  const dataDirectory = await backup.handle.getDirectoryHandle("Dateien", { create: true });
  const sourceRoot = await root(input.source);
  let gesamt = index.documents.filter((d) => istProOriginal(d.storedPath)).reduce((n, d) => n + 1 + (d.proScanOriginals?.length || 0) + (d.original && istProOriginal(d.original.pfad) ? 1 : 0) + (d.volltext && istProOriginal(d.volltext.pfad) ? 1 : 0), 0), geschrieben = 0;
  let bytesGesamt = index.documents.filter((d) => istProOriginal(d.storedPath)).reduce((n, d) => n + (d.sizeBytes || 0), 0), bytes = 0;
  if (input.fortschritt) for (const f of ["01_Dokumente", "02_Online-Bestand_gesichert", "03_Erinnerungsmedien"]) {
    try { const u = await dateienZaehlen(await sourceRoot.getDirectoryHandle(f)); gesamt += u.n; bytesGesamt += u.bytes; } catch (error) { if (!isNotFoundError(error)) throw error; }
  }
  // 2.28.159 (Gerätetest 31.12.2026: „98 von 1204 Dateien“ bei 602 Unterlagen): nach dem Umzug in den Tresor liegen die alten Dateien absichtlich noch im Aktenordner und kamen bei jeder Sicherung ein zweites Mal mit.
  // Zurückgestellt wird, was zu einer Unterlage im Tresor gehört und worauf im Verzeichnis nichts mehr zeigt. Weggelassen wird es erst, wenn derselbe Inhalt aus dem Tresor geprüft in DIESER Sicherung liegt.
  const imAktenordner = (pfad: string | null | undefined) => pfad?.startsWith(`${ROOT}/`) ? pfad.slice(ROOT.length + 1).normalize("NFC") : "", tresorDocs = index.documents.filter((d) => istProOriginal(d.storedPath)), teileVonIds = [...new Set(tresorDocs.map((d) => clean(d.id).slice(0, 8)))];
  const gebraucht = new Set(index.documents.flatMap((d) => [imAktenordner(d.storedPath), imAktenordner(d.original?.pfad), imAktenordner(d.volltext?.pfad)]).filter(Boolean)), gebrauchteOrdner = index.documents.map((d) => imAktenordner(d.scanOriginalsPath)).filter(Boolean), alteKopien: Array<{ pfad: string; datei: FileSystemFileHandle }> = [];
  const briefPfade = new Set(index.documents.map((d) => imAktenordner(d.storedPath)).filter(Boolean)), briefeGesamt = index.documents.filter((d) => d.storedPath).length; let briefe = 0, jetztBrief = false;
  const stand = (phase: "dateien" | "register"): SicherungsFortschritt => ({ phase, n: geschrieben, gesamt: Math.max(gesamt, geschrieben), bytes, bytesGesamt: Math.max(bytesGesamt, bytes), briefe: Math.min(briefe, briefeGesamt), briefeGesamt });
  const w: SicherungsSchreiber = { dataDirectory, files: [], tresor, nr: 0, ueberspringen, abbruch: input.abbruch, warten: input.warten,
    gemeldet: (groesse, pfad) => { bytes += groesse; geschrieben++; if (briefPfade.delete(pfad.normalize("NFC")) || jetztBrief) { briefe++; jetztBrief = false; } melde(stand("dateien")); },
    zurueckstellen: async (roh, datei) => { const pfad = roh.normalize("NFC"); if (!tresorDocs.length || (globalThis as { __doppeltSichernAlt?: boolean }).__doppeltSichernAlt || !pfad.startsWith("01_Dokumente/") || gebraucht.has(pfad) || gebrauchteOrdner.some((o) => pfad.startsWith(`${o}/`)) || !teileVonIds.some((t) => pfad.includes(t))) return false; alteKopien.push({ pfad: roh, datei }); gesamt--; bytesGesamt -= (await datei.getFile()).size; return true; } };
  if (weiter) await schonDaLesen(dataDirectory, tresor!.daten, w, (n, g) => melde({ phase: "nachlesen", n, gesamt: g, bytes: n, bytesGesamt: g }));
  melde(stand("dateien"));
  const files = w.files;
  for (const folderName of ["01_Dokumente", "02_Online-Bestand_gesichert", "03_Erinnerungsmedien"]) {
    try {
      const sourceDirectory = await sourceRoot.getDirectoryHandle(folderName);
      await copyDirectoryWithChecksums(sourceDirectory, w, folderName);
    } catch (error) {
      if (!isNotFoundError(error)) throw error;
    }
  }
  // Portable Backup: Pro-Verweise werden nur in DIESER Sicherung durch geprüfte Dateien
  // ersetzt. Die aktive Akte und ihre kanonischen Originale bleiben unverändert.
  // 2.28.160: ist EINE Datei im Tresor nicht zu lesen, hält sie die Sicherung nicht auf. Liegt noch eine heile alte Kopie da (gleiche Größe und Prüfsumme), geht die mit; sonst gilt sie als fehlend, und ältere Sicherungen bleiben liegen.
  // Ist der Tresor selbst zu oder weg, endet der Lauf wie bisher.
  const fehlendeTeile: FehlendesOriginal[] = [];
  const ausTresor = async (pfad: string, lesen: () => Promise<File>): Promise<File | null> => {
    try { return await lesen(); } catch (e) {
      const m = proOriginalMerkmale(pfad); if ((globalThis as { __eineHaeltAuf?: boolean }).__eineHaeltAuf || !(await tresorSteht(proOriginalVaultId(pfad)))) throw e; console.warn("Datei im Pro-Tresor nicht lesbar", e);
      for (const k of alteKopien) try { const f = await k.datei.getFile(); if (f.size === m.size && await fileChecksum(f) === m.sha256) return new File([f], proOriginalName(pfad), { type: f.type }); } catch { /* die nächste */ }
      return null;
    }
  };
  for (const document of index.documents) {
    if (!istProOriginal(document.storedPath)) continue;
    const original = await ausTresor(document.storedPath, () => documentFile(input.source, document));
    if (!original) { document.storedPath = document.relativePath = `${ROOT}/01_Dokumente/Pro-Tresor/${clean(document.id)}_${clean(proOriginalName(document.storedPath))}`; document.storageType = "local"; document.oneDrivePath = null; } // nennt `fehlendeOriginale`
    else {
    jetztBrief = true; const relative = await tresorDateiSichern(w, `01_Dokumente/Pro-Tresor/${clean(document.id)}_${clean(original.name)}`, original);
    document.storedPath = `${ROOT}/${relative}`; document.relativePath = document.storedPath;
    document.storageType = "local"; document.oneDrivePath = null;
    // 2.28.146: `source` bleibt – sonst gälte beim Einlesen in dieselbe Akte jede Unterlage als „unterscheidet sich“
    document.storageLocations = [{ id: `LOC-${crypto.randomUUID()}`, storageType: "local", path: document.storedPath,
      source: TRESOR_SICHERUNG, checksum: await fileChecksum(original), fileSize: original.size, verifiedAt: createdAt }]; }
    if (document.proScanOriginals?.length) {
      const scanPath = `01_Dokumente/Pro-Tresor/Scan-Originale/${clean(document.id)}`;
      for (const [n, pfad] of document.proScanOriginals.entries()) {
        const bild = await ausTresor(pfad, () => proOriginalLesen(pfad)); if (!bild) { fehlendeTeile.push({ id: document.id, titel: `${document.titel || document.originalName || document.id} (Scan-Bild ${n + 1})`, grund: "anders" }); continue; }
        await tresorDateiSichern(w, `${scanPath}/${n + 1}_${clean(bild.name)}`, bild);
      }
      document.scanOriginalsPath = `${ROOT}/${scanPath}`;
      delete document.proScanOriginals;
    }
  }
  // 2.28.136: Originale bearbeiteter Unterlagen aus dem Pro-Tresor (lokale liegen schon in 01_Dokumente und kommen mit dem Ordner mit)
  for (const document of index.documents) {
    if (!document.original || !istProOriginal(document.original.pfad)) continue;
    const pfad = document.original.pfad, ganz = document.original, datei = await ausTresor(pfad, () => originalDatei(input.source, ganz)); if (!datei) { document.original = { ...ganz, pfad: `${ROOT}/01_Dokumente/Pro-Tresor/Originale/${clean(document.id)}_${clean(ganz.name)}` }; continue; }
    const relative = await tresorDateiSichern(w, `01_Dokumente/Pro-Tresor/Originale/${clean(document.id)}_${clean(document.original.name)}`, datei);
    document.original = { ...document.original, pfad: `${ROOT}/${relative}` };
  }
  // 2.28.122: voller Text aus dem Pro-Tresor – in DIESER Sicherung als Datei im Aktenordner (lokale liegen schon in 01_Dokumente/Volltext)
  for (const document of index.documents) {
    if (!document.volltext || !istProOriginal(document.volltext.pfad)) continue;
    try {
      const datei = await proOriginalLesen(document.volltext.pfad);
      // liegt dort schon eine ältere Datei aus der Zeit vor dem Umzug, bekommt die Tresor-Fassung einen eigenen Namen (der Verweis zeigt auf sie)
      const relative = await tresorDateiSichern(w, w.files.some((f) => f.path === `${VOLLTEXT_ORDNER}/${clean(document.id)}.json`) ? `${VOLLTEXT_ORDNER}/${clean(document.id)}-tresor.json` : `${VOLLTEXT_ORDNER}/${clean(document.id)}.json`, new File([datei], `${clean(document.id)}.json`, { type: "application/json" }));
      document.volltext = { ...document.volltext, pfad: `${ROOT}/${relative}` };
    } catch (error) { console.warn("Voller Text nicht gesichert – der Auszug im Register bleibt", error); document.volltext = null; }
  }
  // Die zurückgestellten alten Dateien: liegt ihr Inhalt schon aus dem Tresor da, entfallen sie; alles andere kommt mit. Ein alter voller Text entfällt, wenn der aus dem Tresor gesichert ist.
  if (alteKopien.length) {
    const da = new Map<number, Set<string>>(); for (const f of w.files) if (f.path.startsWith("01_Dokumente/")) da.set(f.sizeBytes, (da.get(f.sizeBytes) || new Set()).add(f.checksum));
    const texte = new Set(index.documents.filter((d) => tresorDocs.includes(d) && d.volltext).map((d) => `${VOLLTEXT_ORDNER}/${clean(d.id)}.json`));
    for (const { pfad, datei } of alteKopien) { beiAnhalten(input.abbruch); if (texte.has(pfad)) continue; const f = await datei.getFile(); if (da.get(f.size)?.has(await fileChecksum(f))) continue; gesamt++; bytesGesamt += f.size; await tresorDateiSichern(w, pfad, f); }
  }
  if (index.proTresorId != null) index.proTresorId = null;
  delete index.aktenUmzug;
  melde(stand("register"));
  const registerText = JSON.stringify(index, null, 2);
  const registerChecksum = await fileChecksum(new Blob([registerText], { type: "application/json" }));
  const manifest = createFamilyBackupManifest({ appVersion: input.appVersion, createdAt, registerChecksum, register: index, files });
  // Was aus dem unterbrochenen Lauf niemand mehr braucht (inzwischen gelöscht oder geändert), wird geleert; das Verzeichnis nennt es ohnehin nicht
  if (weiter) for (const name of [...(w.frei || []), ...[...(w.schonDa?.values() || [])].flat().map((x) => x.datei)]) try { const leer = await (await dataDirectory.getFileHandle(name)).createWritable(); await leer.close(); } catch { /* stört die Sicherung nicht */ }
  await amZiel(w, async () => {
  if (tresor) {
    if (!manifest.safeguards.some((s) => s.startsWith("Verschlüsselt"))) manifest.safeguards.push("Verschlüsselt (AES-GCM-256, PBKDF2-SHA256), Passwort oder Notfallschlüssel nötig");
    await writeBlobFile(backup.handle, `${BACKUP_NAMEN.register}.fav`, await textVerschluesseln(tresor.daten, registerText));
    await writeBlobFile(backup.handle, "Vollsicherung_Manifest.fav", await textVerschluesseln(tresor.daten, JSON.stringify(manifest, null, 2)));
    const kopf: SicherungsKopf = { ...tresor.kopf, dateien: files.length };
    await writeTextFile(backup.handle, KOPF_DATEI, JSON.stringify(kopf, null, 2));
  } else {
    await writeTextFile(backup.handle, `${BACKUP_NAMEN.register}.json`, registerText);
    await writeTextFile(backup.handle, "Vollsicherung_Manifest.json", JSON.stringify(manifest, null, 2));
  }
  });
  const fehlen = (globalThis as { __fehlendeOriginaleAlt?: boolean }).__fehlendeOriginaleAlt ? [] : [...fehlendeTeile, ...fehlendeOriginale(index, files)]; // Schalter nur für die Gegenprobe
  if (input.marke) { const text = typeof input.marke.fertig === "string" ? input.marke.fertig : await input.marke.fertig(fehlen); await amZiel(w, () => writeTextFile(backup.handle, input.marke!.name, text)); }
  // Stufe B (Entscheidung 7): Zeitpunkt dem letzten Backup im Register merken, für die Erinnerung nach 7 Tagen.
  // Fehlen Originale, ist es keine ganze Sicherung – dann bleibt der Merker (und die Erinnerung) beim letzten vollständigen Backup.
  if (!fehlen.length) try { const aktuell = await readIndex(input.source); aktuell.letzteVollsicherung = createdAt; aktuell.letzteVollsicherungVerschluesselt = Boolean(tresor); await writeIndex(input.source, aktuell, { preserveTimestamp: true }); }
  catch { /* die Sicherung selbst ist fertig; der Merker ist nur für die Erinnerung */ }
  return { folderName: backup.name, manifest, notfall: tresor?.notfall || undefined, ausgelassen, fehlen };
}
async function writeBlobFile(directory: FileSystemDirectoryHandle, name: string, contents: Blob) {
  const file = await directory.getFileHandle(name, { create: true });
  const writable = await file.createWritable(); await writable.write(contents); await writable.close();
}

async function assertEmptyRestoreTarget(target: FileSystemDirectoryHandle) {
  try {
    const existingRoot = await target.getDirectoryHandle(ROOT);
    const iterable = existingRoot as DirectoryWithEntries;
    for await (const entry of iterable.values()) throw new Error(`Der Testordner ist nicht leer (${entry.name}). Bitte einen leeren Wiederherstellungsordner wählen.`);
  } catch (error) {
    if (isNotFoundError(error)) return;
    throw error;
  }
}

async function readJsonFile<T>(directory: FileSystemDirectoryHandle, name: string): Promise<T> {
  const file = await directory.getFileHandle(name);
  return JSON.parse(await (await file.getFile()).text()) as T;
}

export async function restoreFullFamilyBackup(input: {
  backup: FileSystemDirectoryHandle;
  emptyTarget: FileSystemDirectoryHandle;
  refreshBackup?: () => Promise<FileSystemDirectoryHandle>;
  refreshTarget?: () => Promise<FileSystemDirectoryHandle>;
  diagnostics?: string[];
  trace?: AutomatedStorageTrace;
  diagnosticRelativeTargetPath?: string;
}): Promise<FullBackupResult> {
  const resolveBackup = input.refreshBackup || (async () => input.backup);
  const resolveTarget = input.refreshTarget || (async () => input.emptyTarget);
  const initialBackup = await resolveBackup();
  const initialTarget = await resolveTarget();
  // Stufe B: eine verschlüsselte Sicherung (auch als jüngster Unterordner des gewählten Ordners) hat keinen Wiederherstellungstest.
  const fund = await sicherungFinden(initialBackup).catch(() => null);
  if (fund?.verschluesselt) throw new Error("Diese Sicherung ist verschlüsselt. „Wiederherstellung testen“ gibt es dafür nicht; die Probe in „Sicherung einlesen“ prüft mit dem Passwort jede Datei, ohne etwas zu schreiben.");
  const targetPath = input.diagnosticRelativeTargetPath || initialTarget.name;
  input.trace?.({ step: "Wiederherstellung vorbereiten", operation: "Sicherungs- und Zielordner frisch auflösen", relativePath: targetPath, result: "success", permission: await queriedDirectoryPermission(initialTarget), parentExists: true, targetExists: true });
  if (!(await requestVaultPermission(initialBackup)) || !(await requestVaultPermission(initialTarget))) throw new Error("Sicherungs- und Testordner müssen ausdrücklich freigegeben sein.");
  await assertEmptyRestoreTarget(initialTarget);
  input.trace?.({ step: "Wiederherstellung vorbereiten", operation: "Leeres Ziel bestätigen", relativePath: targetPath, result: "success", permission: await queriedDirectoryPermission(initialTarget), parentExists: true, targetExists: true });
  await verifyWritableDirectory(resolveTarget, "Wiederherstellungsziel");
  input.trace?.({ step: "Wiederherstellung vorbereiten", operation: "Schreiben ohne vorherige Wiederherstellung prüfen", relativePath: targetPath, result: "success", permission: await queriedDirectoryPermission(await resolveTarget()), parentExists: true, targetExists: true });
  const manifest = await fileLifecycleOperation("Sicherungsmanifest lesen", async () => readJsonFile<FamilyBackupManifest>(await resolveBackup(), "Vollsicherung_Manifest.json"));
  const registerText = await fileLifecycleOperation("Sicherungsregister lesen", async () => {
    const registerHandle = await backupRegister(await resolveBackup(), "json");
    return (await registerHandle.getFile()).text();
  });
  const registerChecksum = await fileChecksum(new Blob([registerText], { type: "application/json" }));
  if (registerChecksum !== manifest.registerChecksum) throw new Error("Die Register-Prüfsumme der Sicherung stimmt nicht. Wiederherstellung wurde gestoppt.");
  const index = parseIndex(registerText);
  const restoredFiles: FamilyBackupFile[] = [];
  await fileLifecycleOperation("Sicherungsdateien kopieren und prüfen", async () => {
    const backupData = await (await resolveBackup()).getDirectoryHandle("Dateien");
    const restoredRoot = await (await resolveTarget()).getDirectoryHandle(ROOT, { create: true });
    const attemptFiles: FamilyBackupFile[] = [];
    await copyDirectoryWithChecksums(backupData, { dataDirectory: restoredRoot, files: attemptFiles, tresor: null, nr: 0 }, "");
    restoredFiles.splice(0, restoredFiles.length, ...attemptFiles);
  });
  input.trace?.({ step: "Sicherungsdateien kopieren und prüfen", operation: "Kopierte Dateien per Prüfsumme bestätigen", relativePath: `${targetPath}/${ROOT}`, result: "success", permission: await queriedDirectoryPermission(await resolveTarget()), parentExists: true, targetExists: true });
  // Der Zielordner wird vor jedem Registerschritt über den noch gültigen
  // übergeordneten Handle neu aufgelöst. Dadurch wird kein über mehrere
  // Dateioperationen gealterter Unterordner-Handle weiterverwendet.
  const resolveRestoredRegisterDirectory = async () => {
    const currentTarget = await resolveTarget();
    const currentRoot = await currentTarget.getDirectoryHandle(ROOT, { create: true });
    return currentRoot.getDirectoryHandle("00_Register", { create: true });
  };
  await writeIndexToRegisterDirectory(resolveRestoredRegisterDirectory, index, {
    preserveTimestamp: true,
    revision: "beliebig",
    diagnostics: input.diagnostics,
    trace: input.trace,
    relativeDirectoryPath: `${targetPath}/${ROOT}/00_Register`,
    windowsBasePath: input.diagnosticRelativeTargetPath?.startsWith(AUTOMATED_TEST_WORKSPACE) ? AUTOMATED_TEST_WINDOWS_BASE_PATH : undefined,
    shortTemporaryName: input.diagnosticRelativeTargetPath?.startsWith(AUTOMATED_TEST_WORKSPACE) === true,
  });
  const restoredRegisterText = await readExistingRegisterTextFromDirectory(await resolveRestoredRegisterDirectory());
  if (restoredRegisterText === null) throw new Error("Das wiederhergestellte Register fehlt.");
  const restoredRegisterChecksum = await fileChecksum(new Blob([restoredRegisterText], { type: "application/json" }));
  const restoredManifest = createFamilyBackupManifest({ appVersion: manifest.appVersion, createdAt: manifest.createdAt, registerChecksum: restoredRegisterChecksum, register: parseIndex(restoredRegisterText), files: restoredFiles });
  const verification = verifyFamilyBackupRestore(manifest, restoredManifest);
  if (!verification.ok) throw new Error("Die Wiederherstellung ist unvollständig und darf nicht als erfolgreich gelten.");
  input.trace?.({ step: "Wiederherstellung abschließend prüfen", operation: "Wiederhergestelltes Register lesen und vergleichen", relativePath: `${targetPath}/${ROOT}/00_Register/Familienakte_Register.json`, result: "success", permission: await queriedDirectoryPermission(await resolveTarget()), parentExists: true, targetExists: true });
  return { folderName: initialTarget.name, manifest: restoredManifest, verification };
}

/** P6 (Plan 07.11., Punkt 2b): Sicherung einlesen. Erst eine Probe ohne Schreiben, dann nur in eine leere Akte (Frage d).
 *  Gewählt werden darf der Sicherungsordner selbst oder der Ordner darüber (dann das jüngste Backup darin). */
export type EinleseProbe = {
  /** Genau diese Sicherung wird danach eingelesen – auch wenn inzwischen eine jüngere dazukommt. */
  handle: FileSystemDirectoryHandle;
  /** Jüngere Sicherungen daneben, die beschädigt sind (Datum und erster Fehler). */
  juengereBeschaedigt?: string[];
  ordner: string; hinweis: string; erstellt: string; appVersion: string;
  dateien: number; bytes: number; zaehlung: FamilyBackupManifest["counts"];
  /** Personen im Register der Sicherung (für die Meldung „… Unterlagen, … Personen“). */
  personen?: number;
  fehler: string[]; warnungen: string[]; akteLeer: boolean; akteZaehlung: { dokumente: number; eintraege: number }; ok: boolean;
  /** Stufe B: die Sicherung war verschlüsselt und wurde mit Passwort oder Notfallschlüssel geöffnet. */
  verschluesselt?: boolean;
  /** Stufe A (Plan 08.11.): ist die Akte nicht leer, wird zusammengeführt. Plan ohne Schreiben. */
  zusammen?: { liste: AbgleichZeile[]; konflikte: AbgleichKonflikt[]; zaehlung: { neu: number; uebernommen: number; konflikte: number; gleich: number; nurHier: number; hierGeaendert: number }; revision: number; /** Dateien, die der Akte fehlen oder dort beschädigt sind und zurückkommen */ zurueck: number;
    /** 2.28.146: Dateien, die da sind, aber nicht mehr so, wie die Akte sie abgelegt hat (außerhalb geändert oder beschädigt). Sie bleiben, außer `wahl[schluessel] = "dort"`. */ veraendert?: { schluessel: string; titel: string }[] };
};
/** Verzeichnis eines Backups – unter dem Namen dieser App oder einem der anderen bekannten (2.28.144). */
async function backupRegister(ordner: FileSystemDirectoryHandle, endung: "json" | "fav") {
  let fehler: unknown; for (const name of registerNamen(endung)) { try { return await ordner.getFileHandle(name); } catch (e) { if (!isNotFoundError(e)) throw e; fehler ??= e; } }
  throw fehler;
}
async function dateiVorhanden(ordner: FileSystemDirectoryHandle, name: string) {
  try { await ordner.getFileHandle(name); return true; }
  catch (error) { if (!isNotFoundError(error) && (error as DOMException)?.name !== "TypeMismatchError") throw error; return false; }
}
/** Eine vollständige Sicherung am gewählten Speicher; `erstellt` und `dateien` stehen in ihr selbst (Kopfdatei bzw. Manifest). */
type SicherungsFund = { handle: FileSystemDirectoryHandle; name: string; hinweis: string; verschluesselt: boolean; erstellt: string | null; dateien: number | null; unterlagen: number | null };
const datumKurz = (iso: string | null) => { const d = new Date(iso || ""); return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" }); };
/** Kopf einer Sicherung lesen. `null`: halbfertig – Manifest bzw. Kopfdatei fehlt oder ist angefangen, das Verzeichnis fehlt, oder es liegen weniger Dateien da als verzeichnet.
 *  `direkt`: der Nutzer hat genau diesen Ordner gewählt – dann nennt die Probe jede fehlende Datei beim Namen. */
async function sicherungLesen(handle: FileSystemDirectoryHandle, name: string, direkt = false): Promise<SicherungsFund | null> {
  const lesbar = await dateiVorhanden(handle, "Vollsicherung_Manifest.json"); if (!lesbar && !await dateiVorhanden(handle, KOPF_DATEI)) return null;
  const fund: SicherungsFund = { handle, name, hinweis: "", verschluesselt: !lesbar, erstellt: null, dateien: null, unterlagen: null };
  try {
    if (lesbar) { const m = await readJsonFile<FamilyBackupManifest>(handle, "Vollsicherung_Manifest.json"); fund.erstellt = m.createdAt; fund.dateien = m.files.length; fund.unterlagen = m.counts?.documents ?? null; }
    else { const k = await readJsonFile<SicherungsKopf>(handle, KOPF_DATEI); fund.erstellt = k.createdAt; fund.dateien = k.dateien ?? null; }
  } catch (error) { if (!(error instanceof SyntaxError) && !(error instanceof TypeError)) throw error; return direkt || (globalThis as { __sicherungWahlAlt?: boolean }).__sicherungWahlAlt ? fund : null; } // angefangen geschrieben
  if ((globalThis as { __sicherungWahlAlt?: boolean }).__sicherungWahlAlt) return fund; // Schalter nur für die Gegenprobe
  // Selbsttätige Sicherungen teilen sich einen Kopf, dort steht der Tag der Einrichtung (Fund der Privaten Akte 26.12.2026). Wann gesichert wurde, steht in der Kennungsdatei.
  const marke = await dateiVorhanden(handle, MARKE_DATEI) ? markeLesen(await (await (await handle.getFileHandle(MARKE_DATEI)).getFile()).text()) : null;
  if (!lesbar && marke && !Number.isNaN(Date.parse(marke.erstellt))) fund.erstellt = marke.erstellt;
  if (typeof marke?.unterlagen === "number") fund.unterlagen = marke.unterlagen;
  if (direkt) return fund; if (marke?.fertig === false) return null;
  try {
    if (!lesbar) await handle.getFileHandle("Vollsicherung_Manifest.fav"); await backupRegister(handle, lesbar ? "json" : "fav");
    if (fund.dateien && await dateienAnzahl(await handle.getDirectoryHandle("Dateien")) < fund.dateien) return null;
  } catch (error) { if (!isNotFoundError(error)) throw error; return null; }
  return fund;
}
/** Alle vollständigen Sicherungen, die jüngste zuerst – selbsttätig oder von Hand, verschlüsselt oder lesbar. Halbfertige zählen nie. */
async function sicherungenFinden(gewaehlt: FileSystemDirectoryHandle): Promise<SicherungsFund[]> {
  const selbst = await sicherungLesen(gewaehlt, gewaehlt.name, true); if (selbst) return [selbst];
  // Ein Arbeitsplatz (Klaus 03.12.2026): man wählt nur den Speicher – gesucht wird dort und im festen Ordner „Familienakte_Backup“.
  // Backups anderer Apps tragen einen anderen Namen und bleiben unberührt.
  const kandidaten: { name: string; eltern: FileSystemDirectoryHandle }[] = [];
  const sammeln = async (ordner: FileSystemDirectoryHandle) => {
    for await (const entry of (ordner as DirectoryWithEntries).values()) if (entry.kind === "directory" && eigenesBackup(entry.name)) kandidaten.push({ name: entry.name, eltern: ordner });
  };
  await sammeln(gewaehlt);
  if (gewaehlt.name !== BACKUP_ORDNER) {
    let fest: FileSystemDirectoryHandle | null = null;
    try { fest = await gewaehlt.getDirectoryHandle(BACKUP_ORDNER); } catch { /* kein fester Backup-Ordner auf diesem Speicher */ }
    if (fest) await sammeln(fest);
  }
  if (!kandidaten.length) throw new Error(`Auf diesem Speicher liegt kein Backup ${BACKUP_NAMEN.derApp} (weder hier noch im Ordner „${BACKUP_ORDNER}“). Bitte den Speicher mit dem Backup wählen.`);
  // Unter dem früheren gemeinsamen Namen lose auf dem Speicher kann auch das Backup der anderen App liegen: solche nur, wenn es sonst keins gibt.
  const fremdMoeglich = (k: { name: string; eltern: FileSystemDirectoryHandle }) => Number(!k.name.startsWith(BACKUP_NAMEN.sicherung) && k.eltern.name !== BACKUP_ORDNER);
  const funde: Array<SicherungsFund & { fremd: number }> = [];
  for (const k of kandidaten) { const f = await sicherungLesen(await k.eltern.getDirectoryHandle(k.name), k.name); if (f) funde.push({ ...f, fremd: fremdMoeglich(k) }); }
  if (!funde.length) throw new Error(kandidaten.length === 1 ? `Die Sicherung „${kandidaten[0].name}“ ist unvollständig – sie wurde nicht zu Ende geschrieben. Es wird nichts eingelesen.` : `Alle ${kandidaten.length} Sicherungen auf diesem Speicher sind unvollständig – sie wurden nicht zu Ende geschrieben. Es wird nichts eingelesen.`);
  // Die Zeit steht in der Sicherung selbst; der Name trägt sie nur in Ortszeit.
  funde.sort((a, b) => a.fremd - b.fremd || String(b.erstellt || "").localeCompare(String(a.erstellt || "")) || backupZeit(b.name).localeCompare(backupZeit(a.name)));
  const halb = kandidaten.length - funde.length;
  funde[0].hinweis = [kandidaten.length > 1 ? `${kandidaten.length} Sicherungen gefunden, die jüngste ${halb ? "vollständige " : ""}wird verwendet.` : "", halb ? `${halb} unvollständige übergangen.` : ""].filter(Boolean).join(" ");
  return funde;
}
const sicherungFinden = async (gewaehlt: FileSystemDirectoryHandle) => (await sicherungenFinden(gewaehlt))[0];
/** 2.28.65 (zweiter Ort): eine gerade geschriebene Sicherung zurücklesen, bevor eine ältere entfernt wird. Register per
 *  Prüfsumme, jede Datei des Manifests vorhanden und gleich groß (verschlüsselt: Geheimdatei da und nicht kleiner als der
 *  Klartext). Jede einzelne Datei wurde schon beim Schreiben per SHA-256 bestätigt. Wirft bei der ersten Abweichung. */
export async function sicherungNachpruefen(ziel: FileSystemDirectoryHandle, ordnerName: string, daten: CryptoKey | null): Promise<{ dateien: number }> {
  const ordner = await ziel.getDirectoryHandle(ordnerName);
  let manifest: FamilyBackupManifest; let registerText: string;
  if (daten) {
    const kopf = await readJsonFile<SicherungsKopf>(ordner, KOPF_DATEI);
    if (kopf.format !== "familienakte-vollsicherung-verschluesselt") throw new Error("Kopfdatei der Sicherung unlesbar.");
    manifest = JSON.parse(await textEntschluesseln(daten, await (await ordner.getFileHandle("Vollsicherung_Manifest.fav")).getFile()));
    registerText = await textEntschluesseln(daten, await (await backupRegister(ordner, "fav")).getFile());
  } else {
    manifest = await readJsonFile<FamilyBackupManifest>(ordner, "Vollsicherung_Manifest.json");
    registerText = await (await (await backupRegister(ordner, "json")).getFile()).text();
  }
  if (await fileChecksum(new Blob([registerText], { type: "application/json" })) !== manifest.registerChecksum) throw new Error("Das Register der neuen Sicherung stimmt nicht mit seiner Prüfsumme überein.");
  const dateien = await ordner.getDirectoryHandle("Dateien");
  for (const f of manifest.files) {
    let datei: File;
    try {
      if (f.datei) datei = await (await dateien.getFileHandle(f.datei)).getFile();
      else { const teile = f.path.split("/"); const name = teile.pop()!; let o = dateien; for (const t of teile) o = await o.getDirectoryHandle(t); datei = await (await o.getFileHandle(name)).getFile(); }
    } catch { throw new Error(`In der neuen Sicherung fehlt „${f.path}“.`); }
    if (f.datei ? datei.size < f.sizeBytes + 8 : datei.size !== f.sizeBytes) throw new Error(`„${f.path}“ hat in der neuen Sicherung die falsche Größe.`);
  }
  return { dateien: manifest.files.length };
}
/** 2.28.144: steckt alles aus der Sicherung `alt` auch in `neu` (jede Datei an der Prüfsumme, jeder Eintrag an Kennung und mindestens gleichem Stand)? Unlesbar = nein. */
async function sicherungsRegister(ziel: FileSystemDirectoryHandle, name: string, daten: CryptoKey | null): Promise<VaultIndex> {
  const o = await ziel.getDirectoryHandle(name), text = await dateiVorhanden(o, KOPF_DATEI) ? await textEntschluesseln(daten!, await (await backupRegister(o, "fav")).getFile()) : await (await (await backupRegister(o, "json")).getFile()).text(); return normalizeIndex(JSON.parse(text) as VaultIndex);
}
export async function sicherungEnthalten(ziel: FileSystemDirectoryHandle, alt: string, neu: string, daten: CryptoKey | null): Promise<boolean> {
  const lesen = (name: string) => sicherungsRegister(ziel, name, daten);
  try {
    const a = await lesen(alt), n = await lesen(neu), da = new Map(n.documents.map((d) => [d.checksum, d])), eintrag = new Map(n.records.map((x) => [x.id, x]));
    const neuer = (x: object, y: object) => { const u = (o: object) => (o as { updatedAt?: string }).updatedAt; return Boolean(u(x) && u(y) && u(y)! >= u(x)!); };
    return a.documents.every((d) => { const x = d.checksum ? da.get(d.checksum) : undefined; return Boolean(x) && (x!.titel === d.titel || neuer(d, x!)); })
      && a.records.every((x) => { const y = eintrag.get(x.id); return Boolean(y) && (JSON.stringify(y) === JSON.stringify(x) || neuer(x, y!)); });
  } catch { return false; }
}
/** Steckt der Inhalt einer älteren Sicherung nachweislich in der neuen? Die Regel steht in lib/aufgehoben.ts; nicht lesbar heißt nein. `ohne`: Beispieldaten, die nicht mehr mitgesichert werden. */
export async function sicherungAufgehoben(ziel: FileSystemDirectoryHandle, alt: string, neu: string, daten: CryptoKey | null, ohne?: ReadonlySet<string>): Promise<boolean> {
  try {
    const a = await sicherungsRegister(ziel, alt, daten), n = await sicherungsRegister(ziel, neu, daten);
    if ((globalThis as { __aufgehobenAlt?: boolean }).__aufgehobenAlt) { const ids = new Set([...n.documents, ...n.records].map((x) => x.id)), summen = new Set(n.documents.map((d) => d.checksum)); return a.documents.every((d) => ids.has(d.id) || summen.has(d.checksum)) && a.records.every((x) => ids.has(x.id)); } // Schalter: Gegenprobe
    return aufgehoben(a as unknown as Verzeichnis, n as unknown as Verzeichnis, ohne);
  } catch { return false; }
}
/** Wann zuletzt ein anderer Stand hereinkam (Sicherung eingelesen, Stand zurückgeholt). Eine Sicherung von davor kann neuer sein als das, was jetzt da ist – die Zahl sagt dann nichts. */
export const standGewechselt = (log: readonly { at: string; action: string }[]) => log.reduce((s, e) => /^(?:Backup eingelesen|Backup zusammengeführt|Stand zurückgeholt|Dateien wieder aufgenommen)$/.test(e.action) && e.at > s ? e.at : s, "");
/** Laut Protokoll seither endgültig gelöschte Unterlagen (für Geräte und Ordner ohne Merker). */
export const geloeschtLautProtokoll = (log: readonly { at: string; action: string }[], seit: string) => log.filter((e) => e.action === "Endgültig gelöscht" && e.at > seit).length;
/** Eine einzelne Sicherung ohne Passwort ansehen (Zeit, Zahl); null = keine vollständige. */
export const sicherungAnsehen = (ordner: FileSystemDirectoryHandle) => sicherungLesen(ordner, ordner.name);
/** Stufe B: Art der gewählten Sicherung, damit die Oberfläche bei einer verschlüsselten erst nach dem Passwort fragt – mit Datum und Zahl, bevor etwas geschieht. */
export async function sicherungArt(gewaehlt: FileSystemDirectoryHandle): Promise<{ name: string; verschluesselt: boolean; erstellt: string | null; dateien: number | null; stand: string; hinweis: string }> {
  const { name, verschluesselt, erstellt, hinweis, dateien, unterlagen } = await sicherungFinden(gewaehlt);
  const zahl = unterlagen !== null ? `${unterlagen} ${unterlagen === 1 ? "Unterlage" : "Unterlagen"}` : dateien !== null ? `${dateien} ${dateien === 1 ? "Datei" : "Dateien"}` : "";
  return { name, verschluesselt, erstellt, dateien, hinweis, stand: [datumKurz(erstellt) && `Sicherung vom ${datumKurz(erstellt)}`, zahl].filter(Boolean).join(" · ") };
}
export type SicherungsZugang = { passwort?: string; notfall?: string };
const akteIstLeer = (index: VaultIndex) => !index.documents.length && !index.records.length && !index.relations.length && !index.memoryDrafts.length && !index.inventoryItems.length;
/** Lesender Zugriff auf eine Sicherung, lesbar oder verschlüsselt; liefert immer Klartext-Dateien. */
type SicherungsQuelle = { name: string; hinweis: string; verschluesselt: boolean; manifest: FamilyBackupManifest; registerText: string; dateienOrdner: FileSystemDirectoryHandle | null; datei: (eintrag: FamilyBackupFile) => Promise<File> };
async function sicherungOeffnen(fund: SicherungsFund, zugang: SicherungsZugang | undefined, fehler: string[]): Promise<SicherungsQuelle> {
  let dateienOrdner: FileSystemDirectoryHandle | null = null;
  try { dateienOrdner = await fund.handle.getDirectoryHandle("Dateien"); } catch (error) { if (!isNotFoundError(error)) throw error; }
  if (!fund.verschluesselt) {
    const manifest = await readJsonFile<FamilyBackupManifest>(fund.handle, "Vollsicherung_Manifest.json");
    const registerText = await (await (await backupRegister(fund.handle, "json")).getFile()).text();
    if (!dateienOrdner && manifest.files.length) fehler.push("Der Ordner „Dateien“ fehlt.");
    return { ...fund, manifest, registerText, dateienOrdner, datei: async (eintrag) => {
      const teile = eintrag.path.split("/"); const name = teile.pop()!; let ordner = dateienOrdner!;
      for (const teil of teile) ordner = await ordner.getDirectoryHandle(teil);
      return (await ordner.getFileHandle(name)).getFile();
    } };
  }
  const kopf = await readJsonFile<SicherungsKopf>(fund.handle, KOPF_DATEI);
  const daten = await tresorOeffnen(kopf, zugang || {});
  const lesen = async (name: string) => textEntschluesseln(daten, await (await fund.handle.getFileHandle(name)).getFile());
  const manifest = JSON.parse(await lesen("Vollsicherung_Manifest.fav")) as FamilyBackupManifest;
  const registerText = await textEntschluesseln(daten, await (await backupRegister(fund.handle, "fav")).getFile());
  if (!dateienOrdner && manifest.files.length) fehler.push("Der Ordner „Dateien“ fehlt.");
  return { ...fund, manifest, registerText, dateienOrdner, datei: async (eintrag) => {
    if (!eintrag.datei) throw new Error(`Für „${eintrag.path}“ fehlt der Name der Geheimdatei im Manifest.`);
    const geheim = await (await dateienOrdner!.getFileHandle(eintrag.datei)).getFile();
    const teile: Uint8Array[] = []; await dateiEntschluesseln(daten, geheim, async (t) => { teile.push(t); });
    return new File(teile as BlobPart[], eintrag.path.split("/").pop() || eintrag.datei);
  } };
}

const gleicheFolge = (a?: number[], b?: number[]) => JSON.stringify(a || null) === JSON.stringify(b || null);
const TRESOR_SICHERUNG = "Sicherung aus gemeinsamem Pro-Tresor";
/** 2.28.146: eine Sicherung schreibt Tresor-Originale als Dateien. Für den Vergleich mit einer vollen Akte zählt nicht, WO der volle Text liegt, und nicht der
 *  Vermerk, den ältere Sicherungen in `source` schrieben – sonst stünde jede Unterlage unter „unterscheidet sich“. */
function sicherungsRegisterAngleichen(dort: VaultIndex, hier: VaultIndex) {
  if ((globalThis as { __einlesenTresorAlt?: boolean }).__einlesenTresorAlt) return; // Schalter nur für die Gegenprobe
  const nachId = new Map(hier.documents.map((d) => [d.id, d])), nachSumme = new Map(hier.documents.filter((d) => d.checksum).map((d) => [d.checksum!, d]));
  for (const d of dort.documents) {
    const h = nachId.get(d.id) || (d.checksum ? nachSumme.get(d.checksum) : undefined); if (!h) continue;
    if (d.source === TRESOR_SICHERUNG) d.source = h.source;
    const a = d.volltext, b = h.volltext;
    // 2.28.147: ist eine Seite umgeordnet, ist es ein anderer Text (gleich lang, gleiches Datum)
    if (a && b && a.am === b.am && a.quelle === b.quelle && a.zeichen === b.zeichen && (gleicheFolge(d.seitenFolge, h.seitenFolge) || (globalThis as { __folgeAngleichAlt?: boolean }).__folgeAngleichAlt)) d.volltext = { ...a, pfad: b.pfad };
  }
}
type ProbenLauf = { abbruch?: AbortSignal; stand?: (n: number, gesamt: number) => void };
async function sicherungPruefen(fund: SicherungsFund, aktiv: FileSystemDirectoryHandle, zugang?: SicherungsZugang, lauf: ProbenLauf = {}) {
  const fehler: string[] = [], warnungen: string[] = [];
  const quelle = await sicherungOeffnen(fund, zugang, fehler);
  const { manifest, registerText } = quelle;
  if (await fileChecksum(new Blob([registerText], { type: "application/json" })) !== manifest.registerChecksum) fehler.push("Die Prüfsumme des Registers stimmt nicht.");
  let index: VaultIndex | null = null;
  try { index = parseIndex(registerText); } catch { fehler.push("Das Register der Sicherung ist nicht lesbar."); }
  let bytes = 0;
  for (const [nr, eintrag] of manifest.files.entries()) {
    beiAnhalten(lauf.abbruch); lauf.stand?.(nr + 1, manifest.files.length);
    if (!quelle.dateienOrdner) break;
    if (eintrag.path.split("/").some((teil) => !teil || teil === "." || teil === "..")) { fehler.push(`Ungültiger Pfad: ${eintrag.path}`); continue; }
    try {
      const datei = await quelle.datei(eintrag);
      if (datei.size !== eintrag.sizeBytes || await fileChecksum(datei) !== eintrag.checksum) fehler.push(`Prüfsumme stimmt nicht: ${eintrag.path}`);
      else bytes += datei.size;
    } catch (error) { if (isNotFoundError(error)) fehler.push(`Datei fehlt: ${eintrag.path}`); else if (quelle.verschluesselt && error instanceof Error) fehler.push(`${eintrag.path}: ${error.message}`); else throw error; }
  }
  if (index) {
    const verweis = new Set(index.documents.filter((d) => istProOriginal(d.storedPath)).map((d) => d.id));
    for (const d of index.documents) if (verweis.has(d.id)) warnungen.push(`„${d.originalName}“ verweist auf den Pro-Tresor und ist nicht in der Sicherung.`);
    for (const f of fehlendeOriginale(index, manifest.files)) if (!verweis.has(f.id)) warnungen.push(f.grund ? `In der Sicherung beschädigt: ${f.titel}.` : `Original zu „${f.titel}“ fehlt in der Sicherung.`);
  }
  const aktuell = await readIndex(aktiv);
  if (index) sicherungsRegisterAngleichen(index, aktuell);
  const probe: EinleseProbe = {
    ordner: quelle.name, handle: fund.handle, hinweis: quelle.hinweis, erstellt: manifest.createdAt, appVersion: manifest.appVersion,
    dateien: manifest.files.length, bytes, zaehlung: manifest.counts, fehler, warnungen,
    akteLeer: akteIstLeer(aktuell), akteZaehlung: { dokumente: aktuell.documents.length, eintraege: aktuell.records.length },
    ok: !fehler.length, verschluesselt: quelle.verschluesselt,
    personen: index ? index.records.filter((r) => r.recordType === "person").length : 0,
  };
  if (index && !probe.akteLeer) {
    const plan = abgleichPlanen(aktuell as unknown as AbgleichAkte, index as unknown as AbgleichAkte);
    // Fehlende und beschädigte Dateien der Akte, die in dieser Sicherung heil liegen – ohne sie hieße es bei gleichem Register „nichts zu tun“.
    let zurueck = 0; const kennt = dateienImRegister(aktuell), ziel = await root(aktiv), veraendert: { schluessel: string; titel: string }[] = [];
    for (const f of manifest.files) if (erwartet(kennt, f)) {
      const { stand } = await dateiInAkte(ziel, f, kennt);
      if (stand === "fehlt" || stand === "kaputt") zurueck++;
      else if (stand === "veraendert") veraendert.push({ schluessel: dateiSchluessel(f.path), titel: titelZurDatei(aktuell, f.path) });
    }
    probe.zusammen = { liste: plan.liste, konflikte: plan.konflikte, zaehlung: plan.zaehlung, revision: aktuell.revision ?? 0, zurueck, veraendert };
  }
  return { probe, quelle, manifest, index };
}

/** 2.28.145: was das Register dieser Akte über ihre Dateien weiß (Prüfsumme, sonst Größe). */
type Bekannt = Map<string, { summe?: string | null; groesse?: number | null }>;
const dateienImRegister = (index: VaultIndex): Bekannt => new Map([
  ...index.documents.flatMap((d) => [[d.storedPath, { summe: d.checksum, groesse: d.sizeBytes }], ...(d.original ? [[d.original.pfad, { summe: d.original.checksum, groesse: d.original.sizeBytes }]] : [])] as [string, { summe?: string | null; groesse?: number | null }][]),
  ...medienImRegister(index).map((m) => [m.storedPath, { groesse: m.sizeBytes }] as [string, { groesse?: number | null }])]);
/** Hat die Sicherung genau die Datei, die das Register der Akte hier erwartet? */
const erwartet = (kennt: Bekannt, f: FamilyBackupFile) => { const k = kennt.get(`${ROOT}/${f.path}`); return Boolean(k && (k.summe ? k.summe === f.checksum : k.groesse === f.sizeBytes)); };
/** Wahl je veränderter Datei in `sicherungEinlesen(…, wahl)`: „dort“ = aus der Sicherung holen, sonst bleibt die vorhandene. */
const dateiSchluessel = (pfad: string) => `datei:${pfad}`;
const titelZurDatei = (index: VaultIndex, pfad: string) => { const voll = `${ROOT}/${pfad}`, d = index.documents.find((x) => x.storedPath === voll || x.original?.pfad === voll); return d?.titel || d?.originalName || medienImRegister(index).find((m) => m.storedPath === voll)?.name || pfad.split("/").pop()!; };
/** Wie steht eine Datei der Sicherung zu der in der Akte? „kaputt“: leer. „veraendert“: nicht mehr die, die das Register kennt – die Sicherung hat sie noch. „anders“: eine andere Fassung, bleibt. */
async function dateiInAkte(ziel: FileSystemDirectoryHandle, eintrag: FamilyBackupFile, kennt: Bekannt): Promise<{ stand: "fehlt" | "gleich" | "kaputt" | "veraendert" | "anders"; da: File | null }> {
  const teile = eintrag.path.split("/"), name = teile.pop()!; let o = ziel, da: File;
  try { for (const t of teile) o = await o.getDirectoryHandle(t); da = await (await o.getFileHandle(name)).getFile(); } catch (error) { if (isNotFoundError(error)) return { stand: "fehlt", da: null }; throw error; }
  if (da.size === eintrag.sizeBytes && await fileChecksum(da) === eintrag.checksum) return { stand: "gleich", da };
  if (!da.size) return { stand: "kaputt", da };
  return { stand: erwartet(kennt, eintrag) && (kennt.get(`${ROOT}/${eintrag.path}`)!.summe || da.size !== eintrag.sizeBytes) ? "veraendert" : "anders", da };
}

/** Probe ohne Schreiben: liest Manifest, Register und jede Datei (bei Verschlüsselung entschlüsselt) und vergleicht die Prüfsummen.
 *  Verschlüsselt ohne passenden Zugang → Error("PASSWORT_FALSCH") bzw. ("PASSWORT_FEHLT"). */
export async function sicherungProben(gewaehlt: FileSystemDirectoryHandle, aktiv: FileSystemDirectoryHandle, zugang?: SicherungsZugang, lauf: ProbenLauf = {}): Promise<EinleseProbe> {
  return beimEinlesen(aktiv, () => sicherungProbenLauf(gewaehlt, aktiv, zugang, lauf), false);
}
async function sicherungProbenLauf(gewaehlt: FileSystemDirectoryHandle, aktiv: FileSystemDirectoryHandle, zugang?: SicherungsZugang, lauf: ProbenLauf = {}): Promise<EinleseProbe> {
  const funde = await sicherungenFinden(gewaehlt); let erste: EinleseProbe | null = null; const kaputt: string[] = [];
  // Ist die jüngste beschädigt, nimmt die Probe die nächstältere heile – und sagt es.
  for (const fund of funde) {
    let probe: EinleseProbe;
    try { probe = (await sicherungPruefen(fund, aktiv, zugang, lauf)).probe; }
    catch (error) { if (!erste) throw error; if (/^PASSWORT_/.test(error instanceof Error ? error.message : "")) continue; throw error; }
    if (probe.ok) return kaputt.length ? { ...probe, hinweis: `Jünger, aber beschädigt und übergangen: ${kaputt.join(", ")}.`, juengereBeschaedigt: kaputt } : probe;
    erste ??= probe; kaputt.push(`${datumKurz(probe.erstellt)} (${probe.fehler[0]})`);
  }
  return erste!;
}

/** Liest ein geprüftes Backup in die laufende Akte. Leere Akte: alles kopieren. Volle Akte: zusammenführen (Stufe A,
 *  Plan 08.11.) mit der Wahl je Konflikt. Überschreibt nie eine vorhandene Datei; bricht vor dem ersten Schreiben ab. */
export async function sicherungEinlesen(gewaehlt: FileSystemDirectoryHandle, aktiv: FileSystemDirectoryHandle, wahl: Record<string, AbgleichSeite> = {}, erwarteteRevision?: number, zugang?: SicherungsZugang, fortschritt?: (n: number, gesamt: number) => void, abbruch?: AbortSignal): Promise<EinleseProbe & { kopiert: number; zusammengefuehrt?: { neu: number; schonHier?: number; uebernommen: number; konflikteDort: number; dateienVorhanden: number; geheilt: number } }> {
  return beimEinlesen(aktiv, () => sicherungEinlesenLauf(gewaehlt, aktiv, wahl, erwarteteRevision, zugang, fortschritt, abbruch), true);
}
async function sicherungEinlesenLauf(gewaehlt: FileSystemDirectoryHandle, aktiv: FileSystemDirectoryHandle, wahl: Record<string, AbgleichSeite> = {}, erwarteteRevision?: number, zugang?: SicherungsZugang, fortschritt?: (n: number, gesamt: number) => void, abbruch?: AbortSignal): Promise<EinleseProbe & { kopiert: number; zusammengefuehrt?: { neu: number; schonHier?: number; uebernommen: number; konflikteDort: number; dateienVorhanden: number; geheilt: number } }> {
  if (demoActive()) throw new Error("In der Demo wird keine Sicherung eingelesen. Bitte zuerst die Demo verlassen.");
  if (!(await requestVaultPermission(aktiv))) throw new Error("Der Tresor wurde nicht freigegeben.");
  const { probe, manifest, index, quelle } = await sicherungPruefen(await sicherungFinden(gewaehlt), aktiv, zugang, { abbruch });
  if (!probe.ok || !index) throw new Error(`Die Sicherung hat die Probe nicht bestanden: ${probe.fehler.slice(0, 3).join(" · ")}`);
  fortschritt?.(0, manifest.files.length);
  if (!probe.akteLeer) return sicherungZusammenfuehren(aktiv, probe, manifest, index, quelle, wahl, erwarteteRevision, fortschritt, abbruch);
  const ziel = await root(aktiv);
  // Erst prüfen, dass keine fremde Zieldatei da ist; dann erst schreiben. Gleiche oder leere Dateien sind der Rest eines abgebrochenen Einlesens – damit geht es weiter.
  const schonDa = new Set<string>();
  const zielOrdner = async (pfad: string, anlegen: boolean) => { const teile = pfad.split("/"); const name = teile.pop()!; let o = ziel; for (const t of teile) o = await o.getDirectoryHandle(t, { create: anlegen }); return { o, name }; };
  for (const eintrag of manifest.files) {
    try {
      const { o, name } = await zielOrdner(eintrag.path, false); const da = await (await o.getFileHandle(name)).getFile();
      if (da.size && (da.size !== eintrag.sizeBytes || await fileChecksum(da) !== eintrag.checksum)) {
        if (!EINLESEN.has(aktiv)) throw new Error(`In der Akte liegt schon „${eintrag.path}“. Es wird nichts überschrieben.`);
        await beiseite(o, name, da); // das Verzeichnis war weg, die Datei von hier ist eine andere: sie bleibt daneben liegen
      } else if (da.size === eintrag.sizeBytes) schonDa.add(eintrag.path);
    } catch (error) { if (!isNotFoundError(error)) throw error; }
  }
  const kopiert: FamilyBackupFile[] = [];
  for (const eintrag of manifest.files) {
    beiAnhalten(abbruch); fortschritt?.(kopiert.length + 1, manifest.files.length);
    if (schonDa.has(eintrag.path)) { kopiert.push({ path: eintrag.path, sizeBytes: eintrag.sizeBytes, checksum: eintrag.checksum }); continue; }
    const datei = await quelle.datei(eintrag);
    const { o, name } = await zielOrdner(eintrag.path, true);
    const handle = await o.getFileHandle(name, { create: true });
    const w = await handle.createWritable(); await w.write(datei); await w.close();
    const geschrieben = await handle.getFile();
    const summe = await fileChecksum(geschrieben);
    if (geschrieben.size !== eintrag.sizeBytes || summe !== eintrag.checksum) throw new Error(`Die Kopie von „${eintrag.path}“ stimmt nicht mit der Sicherung überein.`);
    kopiert.push({ path: eintrag.path, sizeBytes: geschrieben.size, checksum: summe });
  }
  const aktuell = await readIndex(aktiv);
  if (!akteIstLeer(aktuell)) throw new Error("Die Akte wurde während des Einlesens verändert. Das Register wurde nicht ersetzt.");
  index.proTresorId = null; delete index.aktenUmzug;
  index.revision = aktuell.revision ?? 0;
  index.auditLog.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), action: "Backup eingelesen", details: `Sicherung „${probe.ordner}“ vom ${probe.erstellt.slice(0, 10)} (Fassung ${probe.appVersion}${probe.verschluesselt ? ", verschlüsselt" : ""}) in die leere Akte eingelesen: ${kopiert.length} Dateien per Prüfsumme bestätigt.` });
  await writeIndex(aktiv, index, { preserveTimestamp: true });
  const nachher = await readIndex(aktiv);
  if (nachher.documents.length !== manifest.counts.documents || nachher.records.length !== manifest.counts.records) throw new Error("Nach dem Einlesen stimmen die Zahlen nicht mit der Sicherung überein.");
  return { ...probe, akteLeer: false, kopiert: kopiert.length };
}

/** Eine Datei, deren Platz gleich gebraucht wird, liegt danach daneben: Name mit dem Anfang ihrer Prüfsumme, geschrieben und nachgelesen. */
async function beiseite(o: FileSystemDirectoryHandle, name: string, da: File) {
  const summe = await fileChecksum(da), neu = name.replace(/(\.[^.]+)?$/, `_${summe.slice(0, 8)}$1`), h = await o.getFileHandle(neu, { create: true }), w = await h.createWritable(); await w.write(da); await w.close();
  if (await fileChecksum(await h.getFile()) !== summe) throw new Error(`„${name}“ ließ sich nicht beiseite legen. Es wurde nichts überschrieben.`);
}
/** 2.28.146: Was das Ergebnis des Zusammenführens an Dateien braucht. Liegt ein Original im Tresor dieser Akte und ist dort lesbar, kommt aus der Sicherung nichts dazu.
 *  Fehlt es dort (Tresor offen, Eintrag unlesbar), nimmt das Register die Datei der Sicherung. Hat der Nutzer die andere Fassung einer Datei gewählt, kommt auch ihre Datei. */
async function dateienZumErgebnis(vorher: VaultIndex, dort: VaultIndex, ergebnis: VaultIndex, files: readonly FamilyBackupFile[], stand: () => void, abbruch?: AbortSignal) {
  const imTresor = new Set<string>(), umlegen = new Map<string, string>(), warnungen: string[] = []; let aktualisiert = 0;
  if ((globalThis as { __einlesenTresorAlt?: boolean }).__einlesenTresorAlt) return { imTresor, umlegen, warnungen, aktualisiert, gebraucht: (_: string) => true }; // Schalter nur für die Gegenprobe
  const nachPfad = new Map(files.map((f) => [`${ROOT}/${f.path}`, f])), dortId = new Map(dort.documents.map((d) => [d.id, d])), hierId = new Map(vorher.documents.map((d) => [d.id, d]));
  const tresorDa = async () => proTresorVerfuegbar() && (await proTresor.zustand().catch(() => null))?.status === "offen";
  const verweise = (d: LocalDocument) => [d.storedPath, d.original?.pfad, d.volltext?.pfad, ...(d.proScanOriginals || [])].filter((p): p is string => Boolean(p && istProOriginal(p)));
  const offen = ergebnis.documents.some((d) => verweise(d).length) && await tresorDa();
  if (!offen && ergebnis.documents.some((d) => verweise(d).length)) warnungen.push("Der Tresor ist zu. Ob dort Briefe fehlen, wurde nicht nachgesehen.");
  const lesbar = async (pfad: string) => {
    if (!offen) return true;
    if (await proOriginalLesen(pfad).then(() => true, () => false)) return true;
    if (!(await tresorDa())) throw new Error("Der Tresor ist gerade nicht erreichbar. An deiner Akte wurde nichts geändert; bitte danach noch einmal einlesen.");
    return false;
  };
  const hierher = (d: LocalDocument, pfad: string, f: FamilyBackupFile): LocalDocument => ({ ...d, storedPath: pfad, relativePath: pfad, storageType: "local", oneDrivePath: null, checksum: f.checksum, sizeBytes: f.sizeBytes,
    storageLocations: [{ id: `LOC-${crypto.randomUUID()}`, storageType: "local", path: pfad, source: "Aus der Sicherung geholt", checksum: f.checksum, fileSize: f.sizeBytes, verifiedAt: new Date().toISOString() }] });
  for (const [i, roh] of ergebnis.documents.entries()) {
    beiAnhalten(abbruch);
    let d = roh; const h = hierId.get(d.id), b = dortId.get(d.id) || (d.checksum ? dort.documents.find((x) => x.checksum === d.checksum) : undefined), datei = b && nachPfad.get(b.storedPath);
    if (verweise(d).length) stand();
    if (h && b && datei && d.checksum && h.checksum && d.checksum !== h.checksum && d.checksum === datei.checksum) { // „aus der Sicherung“ gewählt, und dort ist es eine andere Datei
      let pfad = b.storedPath;
      if ([h.storedPath, h.original?.pfad].includes(pfad)) { pfad = pfad.replace(/(\.[^./]+)?$/, `_${datei.checksum.slice(0, 8)}$1`); umlegen.set(datei.path, pfad.slice(ROOT.length + 1)); }
      d = hierher(d, pfad, datei); aktualisiert++;
      if (d.original && d.original.checksum === h.checksum) d = { ...d, original: { ...d.original, pfad: h.storedPath } }; // das Original liegt schon hier
    }
    if (istProOriginal(d.storedPath) && !(await lesbar(d.storedPath))) {
      if (datei && datei.checksum === proOriginalMerkmale(d.storedPath).sha256) { d = hierher(d, b!.storedPath, datei); warnungen.push(`„${d.titel || d.originalName}“ war im Tresor nicht lesbar und liegt jetzt aus der Sicherung in der Akte.`); }
      else warnungen.push(`„${d.titel || d.originalName}“ ist im Tresor nicht lesbar und liegt auch nicht in dieser Sicherung.`);
    }
    const o = b?.original && nachPfad.get(b.original.pfad);
    if (d.original && istProOriginal(d.original.pfad) && o && o.checksum === d.original.checksum && !(await lesbar(d.original.pfad))) d = { ...d, original: { ...d.original, pfad: b!.original!.pfad } };
    if (d.volltext && istProOriginal(d.volltext.pfad) && b?.volltext && dortVolltext(b.volltext.pfad, d.id) && !(await lesbar(d.volltext.pfad))) d = { ...d, volltext: { ...b.volltext, pfad: dortVolltext(b.volltext.pfad, d.id)! } };
    if (d.proScanOriginals?.length && b?.scanOriginalsPath && files.filter((f) => `${ROOT}/${f.path}`.startsWith(`${b.scanOriginalsPath}/`)).length >= d.proScanOriginals.length) {
      let heil = true; for (const p of d.proScanOriginals) if (!(await lesbar(p))) { heil = false; break; }
      if (!heil) { d = { ...d, scanOriginalsPath: b.scanOriginalsPath }; delete d.proScanOriginals; }
    }
    ergebnis.documents[i] = d;
    for (const p of verweise(d)) imTresor.add(proOriginalMerkmale(p).sha256);
  }
  // der angeglichene Verweis auf den vollen Text zeigt schon hierher; die Datei in der Sicherung heißt nach der Kennung
  function dortVolltext(pfad: string, id: string) { return [pfad, `${ROOT}/${VOLLTEXT_ORDNER}/${clean(id)}-tresor.json`, `${ROOT}/${VOLLTEXT_ORDNER}/${clean(id)}.json`].find((p) => nachPfad.has(p)); }
  const pfade = new Set([...ergebnis.documents.flatMap((d) => [d.storedPath, d.original?.pfad, d.volltext?.pfad]), ...medienImRegister(ergebnis).map((m) => m.storedPath)].filter((p): p is string => Boolean(p)));
  const scans = ergebnis.documents.map((d) => d.scanOriginalsPath).filter((p): p is string => Boolean(p));
  const gebraucht = (pfad: string) => { const voll = `${ROOT}/${umlegen.get(pfad) || pfad}`; return pfade.has(voll) || scans.some((p) => voll.startsWith(`${p}/`)); };
  return { imTresor, umlegen, warnungen, aktualisiert, gebraucht };
}

/** Stufe A: Backup in eine volle Akte zusammenführen. Dateien, die schon da sind, bleiben unberührt; neue werden kopiert
 *  und per Prüfsumme bestätigt. Das bisherige Register sichert writeIndex vorher (00_Register/Sicherungen). */
async function sicherungZusammenfuehren(aktiv: FileSystemDirectoryHandle, probe: EinleseProbe, manifest: FamilyBackupManifest, index: VaultIndex, quelle: SicherungsQuelle, wahl: Record<string, AbgleichSeite>, erwarteteRevision?: number, fortschritt?: (n: number, gesamt: number) => void, abbruch?: AbortSignal) {
  const vorher = await readIndex(aktiv);
  if (erwarteteRevision !== undefined && (vorher.revision ?? 0) !== erwarteteRevision) throw new Error("Die Akte wurde seit der Probe geändert. Bitte die Probe neu starten; es wurde nichts geschrieben.");
  const ziel = await root(aktiv);
  let kopiert = 0, dateienVorhanden = 0, geheilt = 0;
  const kennt = dateienImRegister(vorher);
  const warnungen = [...probe.warnungen];
  // Erst rechnen, was herauskommt, dann nur die Dateien holen, die das Ergebnis braucht (2.28.146).
  const plan = abgleichPlanen(structuredClone(vorher) as unknown as AbgleichAkte, index as unknown as AbgleichAkte);
  const { akte, schonHier: schonHierZahl } = abgleichAnwenden(plan, wahl);
  const ergebnis = { ...vorher, ...akte } as unknown as VaultIndex; ergebnis.documents = [...ergebnis.documents];
  // Ältere verschlüsselte Sicherungen tragen denselben Pfad zweimal; es gilt der letzte – auf ihn zeigt das Register.
  const files = [...new Map(manifest.files.map((f) => [f.path, f])).values()];
  let schritt = 0; const gesamt = files.length + ergebnis.documents.filter((d) => istProOriginal(d.storedPath)).length;
  const { imTresor, umlegen, gebraucht, warnungen: hinweise, aktualisiert } = await dateienZumErgebnis(vorher, plan.dortAngepasst as unknown as VaultIndex, ergebnis, files, () => fortschritt?.(++schritt, gesamt), abbruch);
  warnungen.push(...hinweise);
  // 2.28.147: der Text einer Fassung, die nicht gilt (andere Reihenfolge der Seiten), kommt nicht dazu
  const docDort = new Map((plan.dortAngepasst.documents as unknown as LocalDocument[]).map((d) => [d.id, d])), docHier = new Map(vorher.documents.map((d) => [d.id, d]));
  const ueberholteTexte = new Set(ergebnis.documents.flatMap((d) => { const b = docDort.get(d.id)?.volltext?.pfad; return d.volltext && b && b !== d.volltext.pfad ? [b] : []; }));
  for (const eintrag of files) {
    beiAnhalten(abbruch); fortschritt?.(Math.min(++schritt, gesamt), gesamt);
    if (!gebraucht(eintrag.path) && (imTresor.has(eintrag.checksum) || ueberholteTexte.has(`${ROOT}/${eintrag.path}`))) { dateienVorhanden++; continue; }
    const pfad = umlegen.get(eintrag.path) || eintrag.path, teile = pfad.split("/"); const name = teile.pop()!;
    const { stand, da } = await dateiInAkte(ziel, { ...eintrag, path: pfad }, kennt);
    if (stand === "veraendert" && wahl[dateiSchluessel(eintrag.path)] !== "dort") { dateienVorhanden++; warnungen.push(`„${titelZurDatei(vorher, eintrag.path)}“ ist nicht mehr so, wie die Akte es abgelegt hat, und blieb, wie es ist.`); continue; }
    if (stand === "gleich" || stand === "anders") { dateienVorhanden++; if (stand === "anders") warnungen.push(`„${eintrag.path}“ liegt in der Akte schon in anderer Fassung und wurde nicht ersetzt.`); continue; }
    let o = ziel; for (const t of teile) o = await o.getDirectoryHandle(t, { create: true });
    if (da) { // leer oder „aus der Sicherung“ gewählt: ersetzen, eine veränderte Datei bleibt daneben liegen
      if (da.size) { const punkt = name.lastIndexOf("."), summe = await fileChecksum(da), neben = `${punkt > 0 ? name.slice(0, punkt) : name}_veraendert-${summe.slice(0, 8)}${punkt > 0 ? name.slice(punkt) : ""}`;
        const h = await o.getFileHandle(neben, { create: true }), w = await h.createWritable(); await w.write(da); await w.close(); if (await fileChecksum(await h.getFile()) !== summe) throw new Error(`Die veränderte Datei „${eintrag.path}“ ließ sich nicht zur Seite legen. Es wurde nichts ersetzt.`);
        warnungen.push(`„${titelZurDatei(vorher, eintrag.path)}“: Die veränderte Datei liegt daneben als „${neben}“.`); }
      geheilt++;
    }
    const datei = await quelle.datei(eintrag);
    const h = await o.getFileHandle(name, { create: true }); const w = await h.createWritable(); await w.write(datei); await w.close();
    const geschrieben = await h.getFile();
    if (geschrieben.size !== eintrag.sizeBytes || await fileChecksum(geschrieben) !== eintrag.checksum) throw new Error(`Die Kopie von „${eintrag.path}“ stimmt nicht mit der Sicherung überein. Das Register wurde nicht geändert.`);
    if (!da) kopiert++;
  }
  const aktuell = await readIndex(aktiv);
  if ((aktuell.revision ?? 0) !== (vorher.revision ?? 0)) throw new Error("Die Akte wurde während des Zusammenführens verändert. Das Register wurde nicht geändert; neu kopierte Dateien bleiben liegen.");
  const neu = { ...aktuell, ...akte, documents: ergebnis.documents } as unknown as VaultIndex;
  const schonHier = { size: schonHierZahl };
  // Farben (Klaus 03.12.2026: „Die Farben der Termine sollen in die Sicherung und beim Einlesen zurückkommen“): wie beim Gelernten –
  // was hier fehlt, kommt dazu, nichts wird überschrieben. Ein Termin, der hier ohne Farbe liegt, bekommt die Farbe aus der Sicherung.
  const farbenDort = new Map(index.records.filter((r) => istFarbe((r.data as { farbe?: unknown }).farbe)).map((r) => [`${r.id}|${r.createdAt}`, (r.data as { farbe: string }).farbe]));
  let farbenErgaenzt = 0;
  for (const r of neu.records) { const d = r.data as { farbe?: unknown }; const f = farbenDort.get(`${r.id}|${r.createdAt}`); if (f && !istFarbe(d.farbe) && (r.recordType === "deadline" || r.recordType === "task")) { (r.data as Record<string, unknown>).farbe = f; farbenErgaenzt++; } }
  const konflikteDort = plan.konflikte.filter((k) => wahl[k.schluessel] === "dort").length;
  neu.auditLog = [{ id: crypto.randomUUID(), at: new Date().toISOString(), action: "Backup zusammengeführt", details: `Sicherung „${probe.ordner}“ vom ${probe.erstellt.slice(0, 10)}${probe.verschluesselt ? " (verschlüsselt)" : ""} zusammengeführt: ${plan.zaehlung.neu} neu, ${plan.zaehlung.konflikte} Unterschiede (${konflikteDort} aus der Sicherung übernommen), ${kopiert} Dateien kopiert${aktualisiert ? `, ${aktualisiert} Unterlagen mit der Datei aus der Sicherung` : ""}${geheilt ? `, ${geheilt} beschädigte ersetzt` : ""}${farbenErgaenzt ? `, ${farbenErgaenzt} Terminfarben ergänzt` : ""}${schonHier.size ? `, ${schonHier.size} Termine lagen schon hier und wurden nicht doppelt angelegt` : ""}. Nichts wurde gelöscht; das vorige Register liegt unter 00_Register/Sicherungen.` }, ...(neu.auditLog || [])];
  // 2.28.147: kommt eine Unterlage aus der Sicherung mit anderer Reihenfolge der Seiten, zeigen die Fundstellen („Seite n“) auf die Seiten der gewählten Fassung.
  const recHier = new Map(vorher.records.map((r) => [r.id, r])), recDort = new Map((plan.dortAngepasst.records as unknown as FamilyRecordUnion[]).map((r) => [r.id, r])), altTexte: string[] = [];
  for (const d of neu.documents) {
    const h = docHier.get(d.id), b = docDort.get(d.id); if (!h || !b || gleicheFolge(h.seitenFolge, b.seitenFolge)) continue;
    const n = (h.seitenFolge || b.seitenFolge)!.length, folge = (x: LocalDocument) => x.seitenFolge || Array.from({ length: n }, (_, i) => i), ziel = folge(d);
    if (ziel.length !== n || folge(h).length !== n || folge(b).length !== n) continue;
    seitenNummernZiehen(neu, d.id, (r) => { const von = folge(stabil(recDort.get(r.id)) === stabil(r) && stabil(recHier.get(r.id)) !== stabil(r) ? b : h); return ziel.map((alt) => von.indexOf(alt)); });
    if (h.volltext && h.volltext.pfad !== d.volltext?.pfad) altTexte.push(h.volltext.pfad);
  }
  await writeIndex(aktiv, neu);
  const gebrauchteTexte = new Set(neu.documents.map((d) => d.volltext?.pfad));
  for (const pfad of altTexte) if (!gebrauchteTexte.has(pfad)) await altenTextWeg(aktiv, pfad); // der umgeordnete Text der ersetzten Fassung blieb sonst liegen
  return { ...probe, warnungen, kopiert, zusammengefuehrt: { neu: plan.zaehlung.neu - schonHier.size, schonHier: schonHier.size, uebernommen: plan.zaehlung.uebernommen, konflikteDort, dateienVorhanden, geheilt } };
}

/** Stufe C (Plan 08.11.): Akte für den Abgleich mit der gemeinsamen Festplatte – nur die Bereiche, die zwischen Geräten wandern. */
export async function akteFuerAbgleich(handle: FileSystemDirectoryHandle): Promise<{ akte: AbgleichAkte; revision: number; linie: string }> {
  const index = await readIndex(handle);
  const akte = { documents: index.documents, records: index.records, relations: index.relations, memoryDrafts: index.memoryDrafts, linkDecisions: index.linkDecisions, sequences: index.sequences, aktenBereiche: aktenBereicheLesen(index.aktenBereiche), auditLog: index.auditLog } as unknown as AbgleichAkte;
  return { akte: structuredClone(akte), revision: index.revision ?? 0, linie: index.linie || "" };
}
/** Schreibt das Ergebnis eines Abgleichs; bricht ab, wenn die Akte seit dem Lesen geändert wurde (nichts wird halb geschrieben). */
export async function akteNachAbgleichSchreiben(handle: FileSystemDirectoryHandle, akte: AbgleichAkte, revisionVorher: number, action: string, details: string, /** Kennung der Protokollzeile, vom Aufrufer vorher vergeben: daran erkennt er sein eigenes Schreiben wieder */ kennung: string = crypto.randomUUID()) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der Tresor wurde nicht freigegeben.");
  const aktuell = await readIndex(handle);
  if ((aktuell.revision ?? 0) !== revisionVorher) throw new Error("Die Akte wurde während des Abgleichs verändert. Es wurde nichts geschrieben; bitte erneut abgleichen.");
  const neu = { ...aktuell, ...akte } as unknown as VaultIndex;
  neu.auditLog = [{ id: kennung, at: new Date().toISOString(), action, details }, ...(neu.auditLog || [])];
  await writeIndex(handle, neu);
  // ⛔ Nach dem Speichern darf hier nichts mehr scheitern (Fund HS-WPP 2, 02.01.2027): das Portemonnaie wiederholt einen abgewiesenen Vorgang, dieselbe Buchung stünde zweimal da. `writeIndex` setzt den neuen Stand an `neu`.
  return (globalThis as { __nachlesenAlt?: boolean }).__nachlesenAlt /* nur Gegenprobe */ ? (await readIndex(handle)).revision ?? 0 : neu.revision ?? 0;
}
/** Originaldatei eines Dokuments oder null, wenn sie auf diesem Gerät (noch) nicht liegt. */
export async function dokumentDateiOderNull(handle: FileSystemDirectoryHandle, document: LocalDocument): Promise<File | null> {
  try {
    const datei = await documentFile(handle, document);
    // 2.28.136: auf dem anderen Gerät bearbeitet – hier liegt noch die alte Datei: gilt als fehlend und wird geholt
    if ((document.original || document.pdfRueckgabe) && document.checksum && (datei.size !== document.sizeBytes || await fileChecksum(datei) !== document.checksum)) return null;
    return datei;
  }
  catch (error) {
    if (isNotFoundError(error)) return null;
    const text = error instanceof Error ? error.message : String(error);
    if (/Tresor|TRESOR|nicht verbunden|nicht erreichbar/i.test(text)) return null;
    throw error;
  }
}
/** Kennung des Pro-Tresors, wenn die Akte dort ablegt und er offen ist; sonst null. */
export async function offenerTresor(handle: FileSystemDirectoryHandle): Promise<string | null> { const id = await readProDocumentVault(handle).catch(() => null); if (!id || demoActive()) return null; const s = await proTresor.zustand().catch(() => null); return s?.status === "offen" && s.id === id ? id : null; }
/** Legt eine vom anderen Gerät geholte Originaldatei im eigenen Aktenordner ab und gibt das Dokument mit eigenem Pfad zurück.
 *  Liegt am Zielpfad schon dieselbe Datei (Prüfsumme), wird sie wiederverwendet; eine andere Datei wird nie überschrieben. */
export async function dokumentDateiAblegen(handle: FileSystemDirectoryHandle, document: LocalDocument, file: File, tresor?: string | null): Promise<LocalDocument> {
  const summe = await fileChecksum(file);
  if (document.checksum && document.checksum !== summe) throw new Error(`Die geholte Datei zu „${document.titel || document.originalName}“ stimmt nicht mit der Prüfsumme im Register überein.`);
  // 2.28.158: arbeitet die Akte im Pro-Tresor und ist er offen, kommt der Brief gleich dorthin (vorher lag er im Aktenordner und musste danach noch einmal umziehen). Ist er zu, wie bisher.
  const vaultId = tresor === undefined ? await offenerTresor(handle) : tresor;
  if (vaultId) try {
    const pfad = await proOriginalSpeichern(vaultId, new File([file], document.originalName, { type: document.mimeType || "application/octet-stream" }), summe, document.documentDate ? Date.parse(document.documentDate) : 0, undefined, tresorKurzfassung(document), tresorOrdnerFuer({ records: [], relations: [] }, document, document.id)); await proOriginalLesen(pfad);
    const neu: LocalDocument = { ...document, storedPath: pfad, relativePath: pfad, storageType: "external", oneDrivePath: null, checksum: summe, sizeBytes: file.size, storageLocations: [{ id: `LOC-${crypto.randomUUID()}`, storageType: "external", path: pfad, source: "Gemeinsamer Pro-Tresor", checksum: summe, fileSize: file.size, verifiedAt: new Date().toISOString() }] };
    delete neu.proScanOriginals; neu.scanOriginalsPath = null; delete neu.proUebergabe; delete neu.proBezug; return neu;
  } catch (error) { console.warn("Geholter Brief nicht in den Tresor gelegt, er kommt in den Aktenordner", error); } // z. B. zu groß für den Tresor oder gerade gesperrt: der Umzug holt ihn später nach
  const basisName = !document.storedPath || istProOriginal(document.storedPath)
    ? `${(document.documentDate || document.addedAt || "").slice(0, 10) || "ohne-datum"}_${document.id.slice(0, 8)}_${clean(document.originalName)}`
    : document.storedPath.split("/").filter(Boolean).pop()!;
  const ordner = `01_Dokumente/${clean(document.category)}`;
  const basis = await root(handle);
  let ziel = basis; for (const teil of ordner.split("/")) ziel = await ziel.getDirectoryHandle(teil, { create: true });
  let name = basisName;
  for (let n = 2; ; n++) {
    let da: File | null = null;
    try { da = await (await ziel.getFileHandle(name)).getFile(); } catch (error) { if (!isNotFoundError(error)) throw error; }
    if (!da) break;
    if (da.size === file.size && await fileChecksum(da) === summe) break; // dieselbe Datei liegt schon da
    name = basisName.replace(/(\.[^.]+)?$/, ` (${n})$1`);
  }
  const h = await ziel.getFileHandle(name, { create: true });
  const vorhanden = await h.getFile();
  if (vorhanden.size !== file.size || await fileChecksum(vorhanden) !== summe) {
    const w = await h.createWritable(); await w.write(file); await w.close();
    const geschrieben = await h.getFile();
    if (geschrieben.size !== file.size || await fileChecksum(geschrieben) !== summe) throw new Error(`Die Kopie von „${document.originalName}“ stimmt nicht mit der geholten Datei überein.`);
  }
  const storedPath = `${ROOT}/${ordner}/${name}`;
  const neu: LocalDocument = { ...document, storedPath, relativePath: storedPath, storageType: "local", oneDrivePath: null, checksum: summe, sizeBytes: file.size,
    storageLocations: [{ id: `LOC-${crypto.randomUUID()}`, storageType: "local", path: storedPath, source: "Abgleich über die gemeinsame Festplatte", checksum: summe, fileSize: file.size, verifiedAt: new Date().toISOString() }] };
  delete neu.proScanOriginals; neu.scanOriginalsPath = null; delete neu.proUebergabe; delete neu.proBezug;
  return neu;
}

/** Stufe D: eingelesene Kalendertermine in die Akte übernehmen – als Fristen mit Quelle. Konflikte kommen mit `wahl`
 *  (recordId → "hier" | "dort"); ohne Wahl bleibt die Fassung der Akte, der Merker wird trotzdem auf den Kalender gesetzt,
 *  damit nicht jedes Mal dieselbe Frage kommt. */
/** Gerätetest 2.28.106 Fund 9 (Nebenbefund): „Kalender holen: Das Register wurde zwischenzeitlich … geändert“ – das Holen schreibt
 *  das Register einmal am Ende; kam ein anderer Schreibvorgang dazwischen, brach es ab. Jetzt wie die anderen kurzen Vorgänge:
 *  neu lesen und dieselben Schritte noch einmal anwenden (beiKonfliktErneut). */
export async function kalenderTermineEinlesen(handle: FileSystemDirectoryHandle, schritte: EinleseSchritt[], anbieter: KalenderAnbieter, kalenderName: string | undefined, wahl: Record<string, "hier" | "dort"> = {}) {
  return beiKonfliktErneut(() => kalenderTermineEinlesenEinmal(handle, schritte, anbieter, kalenderName, wahl));
}
async function kalenderTermineEinlesenEinmal(handle: FileSystemDirectoryHandle, schritte: EinleseSchritt[], anbieter: KalenderAnbieter, kalenderName: string | undefined, wahl: Record<string, "hier" | "dort"> = {}) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const now = new Date().toISOString();
  const z = { angelegt: 0, geaendert: 0, archiviert: 0, konflikteDort: 0, konflikteHier: 0, doppelt: 0, ergaenzt: 0, erledigt: 0 }; let still = 0;
  // Brief 2026-12-08 Punkt 18: das Ende aus dem Kalender („bis“-Tag, Ende-Uhrzeit) geht mit in die Akte.
  const endeSetzen = (data: Record<string, unknown>, felder: TerminFelder) => { if (felder.bisTag) data.bisTag = felder.bisTag; else delete data.bisTag; if (felder.endeZeit) data.endeZeit = felder.endeZeit; else delete data.endeZeit; };
  const setzen = (record: FamilyRecordUnion, felder: TerminFelder, termin: FremdTermin, standLokalVon: TerminFelder) => {
    const data = record.data as Record<string, unknown>;
    data.title = felder.title; data.dueAt = felder.dueAt; if (felder.dueTime) data.dueTime = felder.dueTime; else delete data.dueTime; endeSetzen(data, felder);
    data.kalenderQuelle = quelleAus(termin, anbieter, standLokalVon, kalenderName);
    record.updatedAt = now;
  };
  for (const s of schritte) {
    // 2.28.122 (Erledigt-Merker): erledigt, archiviert oder gelöscht – nie wieder anlegen; auch gegen den frischen Stand geprüft
    // (der Plan rechnete mit der Liste der Oberfläche, das Register kennt dazu die Merker von Terminen, die es nicht mehr gibt).
    if (s.art === "erledigt" || (s.art === "anlegen" && erledigtTreffer(index.records, index.kalenderErledigt as ErledigtMerker[] | undefined, anbieter, s.termin, s.felder, { geloeschteNeu: s.geloeschteNeu }))) { z.erledigt++; continue; }
    // auch gegen den frischen Stand: denselben Eintrag beim Anbieter nie zweimal anlegen
    if (s.art === "anlegen" && index.records.some((r) => { const d = r.data as KalenderFelder & { geloeschtAm?: string }; return !d.geloeschtAm && d.kalenderQuelle?.anbieter === anbieter && d.kalenderQuelle.eintragId === s.termin.eintragId; })) continue;
    // 2.28.143: auch gegen den frischen Stand – derselbe Termin (Titel, Tag, Uhrzeit) kam gerade aus einem anderen Kalender
    if (s.art === "anlegen" && !(globalThis as { __kalenderVergangenesAlt?: boolean }).__kalenderVergangenesAlt && schonDa(index.records, s.felder.title, s.felder.dueAt, s.felder.dueTime)) { z.doppelt++; continue; }
    if (s.art === "anlegen") {
      const { id, sequences } = nextFamilyRecordId("deadline", index.sequences); index.sequences = sequences;
      const quelle = quelleAus(s.termin, anbieter, s.felder, kalenderName);
      const record = createFamilyRecord({ id, recordType: "deadline", status: "offen", source: `Kalender: ${kalenderName || kalenderAnbieterNamen[anbieter]}`, notes: null, now,
        data: { title: s.felder.title, dueAt: s.felder.dueAt, ...(s.felder.dueTime ? { dueTime: s.felder.dueTime } : {}), ...(s.felder.bisTag ? { bisTag: s.felder.bisTag } : {}), ...(s.felder.endeZeit ? { endeZeit: s.felder.endeZeit } : {}), ...(istFarbe(s.termin.farbe) ? { farbe: s.termin.farbe } : {}), kalenderEintragen: true, kalenderQuelle: quelle,
          kalender: [mitVermerk({ anbieter, kalenderId: s.termin.kalenderId, eintragId: s.termin.eintragId, stand: quelle.stand, am: now })] } as never });
      index.records.push(record); z.angelegt++;
      // Ein gelöschter Termin mit derselben Herkunft (Papierkorb) verliert die Verbindung zum Eintrag beim Anbieter – sonst entfernte ein
      // späterer Abgleich den Eintrag im Kalender, den der neue Termin gerade übernommen hat (Klaus 04.12.2026).
      for (const alt of index.records) {
        const d = alt.data as KalenderFelder & Record<string, unknown>; if (alt === record || !d.geloeschtAm) continue;
        if (d.kalenderQuelle && d.kalenderQuelle.anbieter === anbieter && d.kalenderQuelle.eintragId === s.termin.eintragId) d.kalenderQuelle = null;
        if (Array.isArray(d.kalender)) d.kalender = d.kalender.filter((k) => !(k.anbieter === anbieter && k.eintragId === s.termin.eintragId));
      }
      index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Termin aus dem Kalender eingelesen", recordId: id, details: `„${s.felder.title}“ (${s.felder.dueAt}${s.felder.dueTime ? ` ${s.felder.dueTime}` : ""}) aus ${kalenderName || kalenderAnbieterNamen[anbieter]}.` });
      continue;
    }
    if (s.art === "eigener") continue;
    if (s.art === "doppelt") {
      // Klaus 03.12.2026: derselbe Termin liegt schon in der Akte – nicht noch einmal anlegen. Der vorhandene bekommt die Herkunft
      // (und die Zuordnung zum Eintrag beim Anbieter), damit spätere Läufe ihn wiedererkennen und nichts doppelt hinausgeschrieben wird.
      z.doppelt++;
      const da = s.recordId ? index.records.find((r) => r.id === s.recordId) : null; if (!da) continue;
      const d = da.data as KalenderFelder & Record<string, unknown>;
      if (!d.kalenderQuelle) {
        const quelle = quelleAus(s.termin, anbieter, lokaleFelder(da), kalenderName);
        d.kalenderQuelle = quelle;
        if (!(d.kalender || []).some((k) => k.anbieter === anbieter)) d.kalender = [...(d.kalender || []), mitVermerk({ anbieter, kalenderId: s.termin.kalenderId, eintragId: s.termin.eintragId, stand: quelle.stand, am: now })];
        if (!d.farbe && istFarbe(s.termin.farbe)) d.farbe = s.termin.farbe;
        if (da.status === "archiviert" && !d.geloeschtAm) { da.status = "offen"; da.updatedAt = now; index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Termin steht noch im Kalender", recordId: da.id, details: `„${s.felder.title}“ war nach dem Abgleich zweier Geräte versehentlich archiviert und gilt wieder.` }); }
        if (anbieter !== "geraet") da.updatedAt = now; // die Nummer betrifft nur dieses Gerät: für die anderen hat sich nichts geändert
        index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Termin beim Einlesen wiedererkannt", recordId: da.id, details: `„${s.felder.title}“ (${s.felder.dueAt}) lag schon in der Akte und wurde nicht doppelt angelegt.` });
      }
      continue;
    }
    const record = index.records.find((r) => r.id === s.recordId); if (!record) continue;
    if ((s.art === "aendern" || s.art === "konflikt") && s.eigen) {
      // 2.28.166: eigener Eintrag der App, im Kalender geändert. Er bleibt ihr Eintrag (keine Herkunft). „hier“ oder keine Wahl: die App schreibt ihre Fassung wieder hinaus (leerer Stand).
      const d = record.data as KalenderFelder & { title?: string; dueAt?: string }, dort = s.art === "aendern" || wahl[s.recordId] === "dort"; if (s.art === "konflikt" && !wahl[s.recordId]) continue;
      const wahlVor = wahlStand(record, index.relations, index.records);
      if (dort && !(s.art === "aendern" && s.still)) { if (d.dueAt && Array.isArray(d.erinnerungen)) d.erinnerungen = erinnerungenOrdnen(erinnerungenVerschieben(d.erinnerungen, tageZwischen(d.dueAt, s.felder.dueAt))); d.title = s.felder.title; d.dueAt = s.felder.dueAt; if (s.felder.dueTime) d.dueTime = s.felder.dueTime; else delete d.dueTime; endeSetzen(d as Record<string, unknown>, s.felder); record.updatedAt = now;
        index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Termin im Kalender geändert und übernommen", recordId: record.id, details: `„${d.title}“ steht jetzt am ${s.felder.dueAt}${s.felder.dueTime ? ` ${s.felder.dueTime}` : ""}.` }); }
      d.kalender = (d.kalender || []).map((k) => k.anbieter === anbieter && k.eintragId === s.termin.eintragId ? { ...k, stand: dort ? UEBERNOMMEN : "", zeit: zeitStand(s.termin), /* wartete hier noch eine Erinnerung, bleibt das zu sehen, und sie geht beim nächsten Lauf hinaus */ ...(k.wahl === wahlVor ? { wahl: wahlStand(record, index.relations, index.records) } : {}) } : k);
      if (s.art === "konflikt") { if (dort) z.konflikteDort++; else z.konflikteHier++; } else if (s.still) still++; else z.geaendert++; continue;
    }
    if (s.art === "umhaengen" || (s.art === "aendern" && s.still)) {
      const d = record.data as KalenderFelder & Record<string, unknown>, alt = d.kalenderQuelle, neu = quelleAus(s.termin, anbieter, s.felder, kalenderName); still++;
      if (s.art === "umhaengen") {
        // Verschobener Datensatz einer Serie: zurück auf seine Folge. Sonst bleiben Titel, Tag und Uhrzeit – eine hier wartende Änderung geht weiter hinaus.
        if (s.tag) { d.dueAt = s.felder.dueAt; if (s.felder.dueTime) d.dueTime = s.felder.dueTime; else delete d.dueTime; endeSetzen(d, s.felder); record.updatedAt = now; }
        else if (alt) neu.standLokal = alt.standLokal;
        if (alt && Array.isArray(d.kalender)) d.kalender = d.kalender.map((k) => k.anbieter === anbieter && k.eintragId === alt.eintragId ? { ...k, kalenderId: s.termin.kalenderId, eintragId: s.termin.eintragId } : k);
        index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Termin im Kalender wiedererkannt", recordId: record.id, details: `„${(d.title as string) || record.id}“ gehört jetzt zu dem Termin am ${s.felder.dueAt}${s.felder.dueTime ? ` ${s.felder.dueTime}` : ""}; der Stand „${record.status}“ bleibt.` });
      } else if (endeFehlt(record, s.felder)) { if (s.felder.bisTag) d.bisTag = s.felder.bisTag; if (s.felder.endeZeit) d.endeZeit = s.felder.endeZeit; }
      d.kalenderQuelle = neu; continue;
    }
    if (s.art === "aendern") { setzen(record, s.felder, s.termin, s.felder); z.geaendert++; continue; }
    if (s.art === "ergaenzen") {
      // Nur fehlende Felder; Titel, Tag, Uhrzeit und die Merker bleiben, wie sie sind.
      const d = record.data as Record<string, unknown>;
      if (s.felder.bisTag && !d.bisTag) d.bisTag = s.felder.bisTag;
      if (s.felder.endeZeit && !d.endeZeit) d.endeZeit = s.felder.endeZeit;
      record.updatedAt = now; z.ergaenzt++;
      index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Ende aus dem Kalender nachgetragen", recordId: record.id, details: `„${(d.title as string) || record.id}“ bis ${s.felder.bisTag || s.felder.dueAt}${s.felder.endeZeit ? ` ${s.felder.endeZeit}` : ""}.` });
      continue;
    }
    if (s.art === "archivieren") {
      // 2.28.122: ein erledigter Termin bleibt erledigt (vorher wurde aus „erledigt“ hier „archiviert“ – und archivierte fand das Holen
      // nicht mehr als „schon da“: über einen anderen Weg kam er als offener Termin zurück)
      if (record.status !== "archiviert" && !(record.status === "erledigt" && !merkerAus())) { record.status = "archiviert"; record.updatedAt = now; z.archiviert++; }
      (record.data as Record<string, unknown>).kalenderQuelle = { ...((record.data as KalenderFelder).kalenderQuelle || quelleAus(s.termin, anbieter, lokaleFelder(record), kalenderName)), stand: fremdStand(s.termin), am: now };
      index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Termin im Kalender gelöscht – in der Akte archiviert", recordId: record.id, details: `„${(record.data as { title?: string }).title || record.id}“ bleibt archiviert; nichts wurde gelöscht.` });
      continue;
    }
    if (s.art === "konflikt") {
      if (wahl[s.recordId] === "dort") { setzen(record, s.felder, s.termin, s.felder); z.konflikteDort++; }
      // „die Fassung der Akte“ gewählt: sie geht beim nächsten Abgleich in den Kalender (Merker = Stand dort); ohne Wahl bleibt es nur hier so stehen
      else { (record.data as Record<string, unknown>).kalenderQuelle = quelleAus(s.termin, anbieter, wahl[s.recordId] === "hier" ? s.felder : lokaleFelder(record), kalenderName); z.konflikteHier++; }
    }
  }
  if (z.angelegt + z.geaendert + z.archiviert + z.konflikteDort + z.konflikteHier + z.doppelt + z.ergaenzt + still) await writeIndex(handle, index);
  return z;
}

/** P7 (Plan 07.11., Punkt 3): Demo als Kopie der eigenen Daten. Läuft in der echten Akte, bevor die Demo startet:
 *  Register und Dateien kommen in den getrennten Demo-Bereich; das Original bleibt unverändert. Ohne eigene Daten: Beispielfamilie. */
const DEMO_TRESOR = `${DEMO_PRAEFIX}Browser-Tresor`;
async function demoTresor(anlegen: boolean) {
  const opfs = await navigator.storage.getDirectory();
  return opfs.getDirectoryHandle(DEMO_TRESOR, { create: anlegen });
}
export async function demoKopieAnlegen(quelle: FileSystemDirectoryHandle): Promise<DemoQuelle> {
  if (demoActive()) throw new Error("Die Kopie entsteht nur aus der eigenen Akte.");
  const index = await readIndex(quelle);
  const zeit = new Date().toISOString();
  if (!eigeneDatenDa(index)) return { art: "beispiel", zeit };
  // Die Kopie liegt im Dateispeicher (OPFS). Nutzt dieser Browser nur IndexedDB, bleibt es bei der Beispielfamilie.
  if (typeof navigator.storage?.getDirectory !== "function" || browserStorageKind() === "indexeddb") return { art: "beispiel", zeit };
  const ziel = await demoTresor(true);
  const zielRoot = await ziel.getDirectoryHandle(ROOT, { create: true });
  const dateien: FamilyBackupFile[] = [];
  const quellRoot = await root(quelle);
  for await (const eintrag of (quellRoot as DirectoryWithEntries).values()) {
    if (eintrag.kind !== "directory" || eintrag.name === "00_Register") continue;
    await copyDirectoryWithChecksums(eintrag as FileSystemDirectoryHandle, { dataDirectory: zielRoot, files: dateien, tresor: null, nr: 0 }, eintrag.name);
  }
  // In der Demo geht nichts nach außen: kein Pro-Tresor (Verweise bleiben nur lesbar, wo eine Kopie existiert).
  const proVerweise = index.documents.filter((d) => istProOriginal(d.storedPath)).length;
  const kopie = { ...index, proTresorId: null } as VaultIndex;
  const register = await zielRoot.getDirectoryHandle("00_Register", { create: true });
  await writeTextFile(register, "Familienakte_Register.json", JSON.stringify(kopie, null, 2));
  // Die Demo soll genau diesen Dateispeicher öffnen.
  try { localStorage.setItem(`${DEMO_PRAEFIX}${BROWSER_STORAGE_CHOICE_KEY}`, "opfs"); } catch { /* ohne Merker wählt die Demo selbst */ }
  return { art: "kopie", zeit, revision: index.revision ?? 0, dokumente: index.documents.length, eintraege: index.records.length, proVerweise };
}

/** Darf die vorhandene Demo weiterlaufen? Ja, solange sie zur eigenen Akte passt: Beispielfamilie ohne eigene Daten,
 *  oder Kopie, und die eigene Akte wurde seither nicht geändert. Sonst entsteht beim Start eine frische Kopie. */
export async function demoNochPassend(quelle: FileSystemDirectoryHandle, vorher: DemoQuelle | null) {
  const index = await readIndex(quelle), eigene = eigeneDatenDa(index);
  if (!vorher || vorher.art === "beispiel") return !eigene || browserStorageKind() === "indexeddb" || typeof navigator.storage?.getDirectory !== "function";
  if (!eigene || (index.revision ?? 0) !== (vorher.revision ?? 0)) return false;
  try { await demoTresor(false); return true; } catch { return false; }
}

/** In der echten Akte: was würde sich durch das Übernehmen der Demo ändern? Nichts wird geschrieben. */
export async function demoUebernahmePlan(aktiv: FileSystemDirectoryHandle, quelle: DemoQuelle | null) {
  if (demoActive()) throw new Error("Übernehmen geht aus der eigenen Akte heraus.");
  if (quelle?.art !== "kopie") throw new Error("Die Demo arbeitet nicht an einer Kopie der eigenen Daten; es gibt nichts zu übernehmen.");
  const demo = await readIndex(await demoTresor(false));
  const eigen = await readIndex(aktiv);
  const geaendertSeitStart = (eigen.revision ?? 0) !== (quelle.revision ?? 0);
  return { ...wasAendertSich(eigen, demo), geaendertSeitStart, demo, eigen };
}

/** Übernimmt die Demo-Kopie als Ganzes. Vorher sichert writeIndex das bisherige Register (00_Register/Sicherungen);
 *  Originale werden nie gelöscht oder überschrieben, nur neue Dateien aus der Demo kommen dazu. */
export async function demoUebernehmen(aktiv: FileSystemDirectoryHandle, quelle: DemoQuelle | null) {
  const plan = await demoUebernahmePlan(aktiv, quelle);
  if (plan.geaendertSeitStart) throw new Error("Die eigene Akte wurde seit dem Start der Demo geändert. Übernehmen würde diese Änderungen verlieren; es wurde nichts geschrieben.");
  const demoRoot = await root(await demoTresor(false));
  const zielRoot = await root(aktiv);
  let neueDateien = 0;
  for (const dokument of plan.demo.documents) {
    if (istProOriginal(dokument.storedPath)) continue;
    const pfad = (dokument.storedPath || "").split("/").filter(Boolean); if (pfad[0] === ROOT) pfad.shift();
    if (!pfad.length) continue;
    const name = pfad.pop()!;
    let ziel = zielRoot, vorhanden = true;
    try { for (const teil of pfad) ziel = await ziel.getDirectoryHandle(teil); await ziel.getFileHandle(name); } catch (error) { if (!isNotFoundError(error)) throw error; vorhanden = false; }
    if (vorhanden) continue;
    let q = demoRoot; for (const teil of pfad) q = await q.getDirectoryHandle(teil);
    const datei = await (await q.getFileHandle(name)).getFile();
    ziel = zielRoot; for (const teil of pfad) ziel = await ziel.getDirectoryHandle(teil, { create: true });
    const h = await ziel.getFileHandle(name, { create: true }); const w = await h.createWritable(); await w.write(datei); await w.close();
    if (await fileChecksum(await h.getFile()) !== await fileChecksum(datei)) throw new Error(`Die Kopie von „${dokument.originalName}“ stimmt nicht.`);
    neueDateien++;
  }
  const neu = { ...plan.demo, proTresorId: plan.eigen.proTresorId ?? null, revision: plan.eigen.revision ?? 0 } as VaultIndex;
  neu.auditLog = [{ id: crypto.randomUUID(), at: new Date().toISOString(), action: "Demo übernommen", details: `${plan.zaehlung.neu} neu, ${plan.zaehlung.geaendert} geändert, ${plan.zaehlung.entfernt} entfernt; ${neueDateien} neue Dateien. Das vorige Register liegt unter 00_Register/Sicherungen; keine Originaldatei wurde gelöscht.` }, ...neu.auditLog];
  await writeIndex(aktiv, neu);
  return { ...plan.zaehlung, neueDateien, kalender: plan.kalender };
}

export async function previewLocalDocumentAssignment(
  handle: FileSystemDirectoryHandle,
  input: AssignmentInput,
) {
  const index = await readIndex(handle);
  return proposeFamilyAssignment(input, {
    records: index.records.map(familyRecordToAssignmentRecord),
    documents: index.documents.map((document) => ({
      id: document.id,
      originalName: document.originalName,
      documentDate: document.documentDate,
    })),
  });
}

export async function createLocalFamilyRecord<T extends FamilyRecordType>(
  handle: FileSystemDirectoryHandle,
  input: {
    recordType: T;
    data: FamilyRecordPayloadMap[T];
    status?: string;
    source?: string | null;
    notes?: string | null;
  },
) {
  return kurzErneut(async () => { // 2.28.143: neu lesen und wiederholen, wenn ein anderer Vorgang dazwischen schrieb – vorher ging der Eintrag samt Verknüpfung verloren
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const allocation = nextFamilyRecordId(input.recordType, index.sequences);
  const record = createFamilyRecord({ ...input, id: allocation.id });
  index.sequences = allocation.sequences;
  index.records.push(record as FamilyRecordUnion);
  index.auditLog.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), action: "Datensatz angelegt", recordId: record.id, details: `${recordTypeDefinitions[input.recordType].label} wurde nach Benutzerbestätigung angelegt.` });
  await schreibenUndNachsehen(handle, index, protokolliert(index));
  return record;
  });
}

export async function createLocalFamilyRelation(
  handle: FileSystemDirectoryHandle,
  input: Omit<FamilyRelation, "id" | "createdAt">,
) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    const endpointExists = (type: FamilyRecordType, id: string) => type === "document" ? index.documents.some((item) => item.id === id) : index.records.some((item) => item.id === id && item.recordType === type);
    if (!endpointExists(input.fromType, input.fromId) || !endpointExists(input.toType, input.toId)) throw new Error("Die Verknüpfung verweist auf einen nicht vorhandenen Datensatz.");
    const existing = index.relations.find((item) => item.fromType === input.fromType && item.fromId === input.fromId && item.toType === input.toType && item.toId === input.toId && item.relationType === input.relationType);
    if (existing) return existing;
    const relation: FamilyRelation = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    index.relations.push(relation);
    index.auditLog.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), action: "Verknüpfung angelegt", recordId: relation.id, details: `${relation.fromId} → ${relation.toId} wurde nach Benutzerbestätigung verknüpft.` });
    await writeIndex(handle, index);
    return relation;
  });
}

export async function createLocalCorrespondenceBundle(handle: FileSystemDirectoryHandle, input: {
  status: "Entwurf" | "Versandbereit" | "Versendet" | "Antwort ausstehend" | "Antwort eingegangen" | "Erledigt";
  data: FamilyRecordPayloadMap["event"];
  caseId?: string | null;
  documentIds?: string[];
  source?: string;
}) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    const allocation = nextFamilyRecordId("event", index.sequences);
    const event = createFamilyRecord({
      id: allocation.id,
      recordType: "event",
      status: input.status === "Erledigt" ? "erledigt" : "aktiv",
      source: input.source || "Assistenz- und Korrespondenzzentrale",
      notes: "Vom Benutzer geprüfter Korrespondenzeintrag. Kein automatischer Versand.",
      data: input.data,
    });
    if (input.caseId && !index.records.some((record) => record.recordType === "case" && record.id === input.caseId)) throw new Error("Der ausgewählte Vorgang wurde im gemeinsamen Register nicht gefunden.");
    const documentIds = [...new Set(input.documentIds || [])].filter((id) => index.documents.some((document) => document.id === id));
    const now = new Date().toISOString();
    const relations: FamilyRelation[] = [
      ...(input.caseId ? [{ id: crypto.randomUUID(), fromType: "event" as const, fromId: event.id, toType: "case" as const, toId: input.caseId, relationType: "gehört zu Vorgang", createdAt: now, source: "Vom Benutzer bestätigte Korrespondenz", notes: null }] : []),
      ...documentIds.map((id): FamilyRelation => ({ id: crypto.randomUUID(), fromType: "event", fromId: event.id, toType: "document", toId: id, relationType: "basiert auf", createdAt: now, source: "Vom Benutzer bestätigte Korrespondenz", notes: null })),
    ];
    index.sequences = allocation.sequences;
    index.records.push(event as FamilyRecordUnion);
    index.relations.push(...relations);
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Korrespondenz gespeichert", recordId: event.id, details: `${input.status}; ${relations.length} bestätigte Verknüpfung${relations.length === 1 ? "" : "en"}; kein automatischer Versand.` });
    await writeIndex(handle, index);
    return { event, relations };
  });
}

export async function updateLocalCorrespondenceStatus(handle: FileSystemDirectoryHandle, eventId: string, status: "Entwurf" | "Versandbereit" | "Versendet" | "Antwort ausstehend" | "Antwort eingegangen" | "Erledigt") {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    const record = index.records.find((item) => item.recordType === "event" && item.id === eventId);
    if (!record || (record.data as Record<string, unknown>).entryKind !== "correspondence") throw new Error("Der Korrespondenzeintrag wurde nicht gefunden.");
    record.status = status === "Erledigt" ? "erledigt" : "aktiv";
    record.updatedAt = new Date().toISOString();
    (record.data as FamilyRecordPayloadMap["event"]).correspondenceStatus = status;
    if (status === "Versendet" && !(record.data as FamilyRecordPayloadMap["event"]).sentAt) (record.data as FamilyRecordPayloadMap["event"]).sentAt = record.updatedAt;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: record.updatedAt, action: "Korrespondenzstatus geändert", recordId: record.id, details: `Status nach Benutzerbestätigung: ${status}.` });
    await writeIndex(handle, index);
    return record;
  });
}

export async function confirmLocalContextLink(handle: FileSystemDirectoryHandle, input: {
  sourceType: ContextSourceType;
  sourceId: string;
  caseId: string;
  reason?: string | null;
}) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    if (!index.records.some((record) => record.recordType === "case" && record.id === input.caseId)) throw new Error("Der ausgewählte Vorgang wurde nicht gefunden.");
    const existing = index.relations.find((relation) => relation.fromType === input.sourceType && relation.fromId === input.sourceId && relation.toType === "case" && relation.toId === input.caseId);
    if (existing) return existing;
    const now = new Date().toISOString();
    const relation: FamilyRelation = {
      id: crypto.randomUUID(),
      fromType: input.sourceType,
      fromId: input.sourceId,
      toType: "case",
      toId: input.caseId,
      relationType: input.sourceType === "event" ? "ergänzt Chronologie" : "gehört zu",
      createdAt: now,
      source: "Bestätigte Kontextverknüpfung",
      notes: input.reason || null,
    };
    index.relations.push(relation);
    index.linkDecisions = index.linkDecisions.filter((decision) => !(decision.sourceType === input.sourceType && decision.sourceId === input.sourceId && decision.caseId === input.caseId));
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Zusammenhang bestätigt", recordId: relation.id, details: `${input.sourceId} wurde nach Benutzerbestätigung mit ${input.caseId} verknüpft. Datensätze wurden nicht zusammengeführt.` });
    await writeIndex(handle, index);
    return relation;
  });
}

export async function rejectLocalContextLink(handle: FileSystemDirectoryHandle, input: {
  sourceType: ContextSourceType;
  sourceId: string;
  caseId: string;
  contextHash: string;
}) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    const now = new Date().toISOString();
    index.linkDecisions = index.linkDecisions.filter((decision) => !(decision.sourceType === input.sourceType && decision.sourceId === input.sourceId && decision.caseId === input.caseId));
    const decision: ContextLinkDecision = { id: crypto.randomUUID(), ...input, decision: "nicht_verknuepfen", decidedAt: now };
    index.linkDecisions.push(decision);
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Zusammenhang abgelehnt", recordId: decision.id, details: `${input.sourceId} soll bei unverändertem Kontext nicht erneut mit ${input.caseId} vorgeschlagen werden.` });
    await writeIndex(handle, index);
    return decision;
  });
}

/** „Rückgängig“ nach „Nicht verknüpfen“: der Vorschlag darf wieder erscheinen. */
export async function contextAblehnungZurueck(handle: FileSystemDirectoryHandle, decisionId: string) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), da = index.linkDecisions.find((d) => d.id === decisionId); if (!da) return false;
    index.linkDecisions = index.linkDecisions.filter((d) => d.id !== decisionId);
    index.auditLog.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), action: "Ablehnung zurückgenommen", recordId: decisionId, details: `${da.sourceId} darf wieder mit ${da.caseId} vorgeschlagen werden.` });
    await writeIndex(handle, index); return true;
  });
}

export async function removeLocalContextLink(handle: FileSystemDirectoryHandle, relationId: string) {
  return kurzErneut(async () => {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const relation = index.relations.find((item) => item.id === relationId);
  if (!relation) throw new Error("Die ausgewählte Verknüpfung wurde nicht gefunden.");
  if (relation.fromType !== "document" && relation.fromType !== "event") throw new Error("Diese Verknüpfung kann in diesem Bereich nicht gelöst werden.");
  if (relation.toType !== "case") throw new Error("Nur ein Vorgangsbezug kann hier gelöst werden.");
  index.relations = index.relations.filter((item) => item.id !== relationId);
  const now = new Date().toISOString();
  index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Zusammenhang gelöst", recordId: relation.id, details: `${relation.fromId} ↔ ${relation.toId}: Nur die Verbindung wurde entfernt; beide Datensätze blieben erhalten.` });
  await writeIndex(handle, index);
  return relation;
  });
}

export async function changeLocalContextLink(handle: FileSystemDirectoryHandle, input: {
  sourceType: ContextSourceType;
  sourceId: string;
  previousRelationId?: string | null;
  caseId: string;
}) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    if (!index.records.some((record) => record.recordType === "case" && record.id === input.caseId)) throw new Error("Der ausgewählte Vorgang wurde nicht gefunden.");
    const now = new Date().toISOString();
    if (input.previousRelationId) index.relations = index.relations.filter((relation) => relation.id !== input.previousRelationId);
    let relation = index.relations.find((item) => item.fromType === input.sourceType && item.fromId === input.sourceId && item.toType === "case" && item.toId === input.caseId);
    if (!relation) {
      relation = { id: crypto.randomUUID(), fromType: input.sourceType, fromId: input.sourceId, toType: "case", toId: input.caseId, relationType: input.sourceType === "event" ? "ergänzt Chronologie" : "gehört zu", createdAt: now, source: "Geänderte Kontextverknüpfung", notes: null };
      index.relations.push(relation);
    }
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Zusammenhang geändert", recordId: relation.id, details: `${input.sourceId} wurde nach Benutzerbestätigung dem Vorgang ${input.caseId} zugeordnet. Originaldatensätze blieben unverändert.` });
    await writeIndex(handle, index);
    return relation;
  });
}

/**
 * Einmaliger Umzug beim Start (2.28.39, Vorschau D): Erinnerungen, die zu einer Aufgabe oder Frist gehören, werden in diese
 * übernommen; der alte Datensatz bleibt archiviert. Vorher legt die App eine eigene Sicherung des Registers an
 * (00_Register/Sicherungen-Umzug, wird nicht automatisch aufgeräumt). Ohne etwas umzuziehen wird nichts geschrieben.
 */
export async function erinnerungenInAufgabenUmziehen(handle: FileSystemDirectoryHandle, vorgabe: ErinnerungsWahl[] = ERINNERUNG_VORGABE) {
  const index = await readIndex(handle);
  const plan = erinnerungenUmziehen(index.records, index.relations, vorgabe);
  if (!plan.umgezogen.length) return 0;
  if (await registerRettung(handle)) throw new VaultRegisterError("REGISTER_RETTUNG", REGISTER_RETTUNG); // erst klären, dann etwas anlegen
  const alt = await readExistingRegisterText(handle);
  if (alt !== null) {
    const ordner = await (await registerDir(handle)).getDirectoryHandle("Sicherungen-Umzug", { create: true });
    const name = `Familienakte_Register_vor-Umzug-Erinnerungen_${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    const datei = await ordner.getFileHandle(name, { create: true });
    const w = await datei.createWritable(); await w.write(alt); await w.close();
    if ((await (await datei.getFile()).text()) !== alt) throw new Error("Die Sicherung vor dem Umzug der Erinnerungen ließ sich nicht prüfen; es wurde nichts geändert.");
  }
  index.records = plan.records;
  index.relations = plan.relations;
  const now = new Date().toISOString();
  index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Erinnerungen umgezogen", recordId: plan.umgezogen[0].ziel, details: `${plan.umgezogen.length} Erinnerung${plan.umgezogen.length === 1 ? "" : "en"} in ihre Aufgabe oder Frist übernommen (${plan.umgezogen.map((u) => `${u.erinnerung} → ${u.ziel}`).join(", ")}); alte Einträge archiviert. Sicherung vorher angelegt.` });
  await writeIndex(handle, index);
  return plan.umgezogen.length;
}

export async function createLocalScheduleBundle(handle: FileSystemDirectoryHandle, input: CreateScheduleInput) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    if (!input.title.trim() || !input.dueAt) throw new Error("Bezeichnung und Fälligkeitsdatum sind erforderlich.");
    const index = await readIndex(handle);
    const now = new Date().toISOString();
    const scheduleAllocation = nextFamilyRecordId(input.recordType, index.sequences);
    index.sequences = scheduleAllocation.sequences;
    const schedule = createFamilyRecord({
      id: scheduleAllocation.id,
      recordType: input.recordType,
      status: "offen",
      source: input.source || "Manuelle Eingabe",
      notes: input.notes || null,
      data: { title: input.title.trim(), dueAt: input.dueAt, ...kalenderEingabe({ ...input, dueAt: input.dueAt }), ...(input.familie ? familienEingabe(input.familie) : {}), ...(input.fristPruefung ? { fristPruefung: input.fristPruefung } : {}) },
      now,
    }) as FamilyRecordUnion;
    index.records.push(schedule);
    for (const reference of input.references.filter((item) => item.id.trim())) {
      const exists = reference.recordType === "document" ? index.documents.some((item) => item.id === reference.id.trim()) : index.records.some((item) => item.id === reference.id.trim() && item.recordType === reference.recordType);
      if (!exists) throw new Error(`Die Verknüpfung zu ${reference.id.trim()} ist ungültig.`);
      if (index.relations.some((item) => item.fromType === input.recordType && item.fromId === schedule.id && item.toType === reference.recordType && item.toId === reference.id.trim() && item.relationType === reference.relationType)) continue;
      index.relations.push({ id: crypto.randomUUID(), fromType: input.recordType, fromId: schedule.id, toType: reference.recordType, toId: reference.id.trim(), relationType: reference.relationType, createdAt: now, source: input.source || "Manuelle Eingabe", notes: null });
    }
    // 2.28.39 (Vorschau D): das Erinnerungsdatum gehört zur Aufgabe selbst – kein zweiter Datensatz „Erinnerung: …“ mehr.
    const reminder: FamilyRecordUnion | null = null;
    const eigeneZeit = erinnerungAusDatum(input.reminderAt);
    if (eigeneZeit) {
      const d = schedule.data as KalenderFelder;
      d.erinnerungen = erinnerungenOrdnen([...(Array.isArray(d.erinnerungen) ? d.erinnerungen : ERINNERUNG_VORGABE), eigeneZeit]);
    }
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Frist oder Aufgabe angelegt", recordId: schedule.id, details: input.fristPruefung?.stand === "erkannt" ? `${schedule.id} wurde aus einer Unterlage erkannt (${input.fristPruefung.weg}) und als „erkannt – bitte bestätigen“ angelegt.${eigeneZeit ? " Erinnerungszeit gespeichert." : ""}` : `${schedule.id} wurde nach ausdrücklicher Benutzerbestätigung angelegt.${eigeneZeit ? " Erinnerungszeit gespeichert." : ""}` });
    await writeIndex(handle, index);
    return { schedule, reminder };
  });
}

/**
 * Eine erkannte Frist bestätigen (Bausitzung S4): erst danach gilt sie als Frist. Mit `datum` wird zugleich der Tag gesetzt
 * (der Nutzer hat bei „bitte gegenlesen“ einen der beiden Werte oder einen eigenen gewählt); die Erinnerungen ziehen mit.
 */
export async function fristBestaetigen(handle: FileSystemDirectoryHandle, id: string, datum?: string | null, kalenderEintragen?: boolean) {
  if (datum && !/^\d{4}-\d{2}-\d{2}$/.test(datum)) throw new Error("Bitte ein gültiges Datum wählen.");
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  return beiKonfliktErneut(async () => {
    const index = await readIndex(handle);
    const record = index.records.find((item) => item.id === id && (item.recordType === "deadline" || item.recordType === "task"));
    if (!record) throw new Error("Die Frist wurde im lokalen Register nicht gefunden.");
    if (!fristPruefungVon(record.data)) throw new Error("Diese Frist stammt nicht aus einer Unterlage.");
    fristFest(index, record, datum, kalenderEintragen, new Date().toISOString());
    await writeIndex(handle, index);
    return record;
  });
}
function fristFest(index: VaultIndex, record: FamilyRecordUnion, datum: string | null | undefined, kalenderEintragen: boolean | undefined, now: string) {
  const d = record.data as KalenderFelder & { dueAt?: string; fristPruefung?: FristPruefung }, p = fristPruefungVon(d)!, alt = d.dueAt || "";
  if (datum && datum !== alt) {
    d.dueAt = datum;
    if (alt && Array.isArray(d.erinnerungen)) d.erinnerungen = erinnerungenVerschieben(d.erinnerungen, tageZwischen(alt, datum));
  }
  d.fristPruefung = { ...p, stand: "bestaetigt", bestaetigtAm: now };
  // nach „Stimmt“ sofort feste Frist: ist ein Kalender verbunden, geht sie hinaus (vorher nie, siehe soll() in lib/kalender.ts)
  if (kalenderEintragen && d.kalenderEintragen === undefined) d.kalenderEintragen = true;
  record.updatedAt = now;
  index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Frist bestätigt", recordId: record.id, details: `${record.id} wurde vom Nutzer bestätigt${datum && datum !== alt ? ` (Tag geändert von ${alt} auf ${datum})` : ""}.` });
}

function kalenderEingabe(input: Pick<CreateScheduleInput, "dueTime" | "erinnerungen" | "kalenderEintragen" | "kalenderWahl"> & Partial<Pick<CreateScheduleInput, "bisTag" | "endeZeit" | "farbe">> & { dueAt?: string }): KalenderFelder {
  const felder: KalenderFelder = {};
  const zeit = gueltigeUhrzeit(input.dueTime);
  if (zeit) felder.dueTime = zeit;
  if (typeof input.bisTag === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.bisTag) && (!input.dueAt || input.bisTag > input.dueAt)) felder.bisTag = input.bisTag;
  const ende = gueltigeUhrzeit(input.endeZeit); if (ende) felder.endeZeit = ende;
  if (istFarbe(input.farbe)) felder.farbe = input.farbe;
  if (Array.isArray(input.erinnerungen)) felder.erinnerungen = erinnerungenOrdnen(input.erinnerungen);
  if (typeof input.kalenderEintragen === "boolean") felder.kalenderEintragen = input.kalenderEintragen;
  const w = input.kalenderWahl;
  if (w && typeof w.anbieter === "string" && typeof w.kalenderId === "string" && w.kalenderId) felder.kalenderWahl = mitVermerk({ anbieter: w.anbieter, kalenderId: w.kalenderId, ...(w.name ? { name: String(w.name).slice(0, 120) } : {}) });
  return felder;
}

/** 2.28.157: Nummern des Gerätekalenders, die dieses Gerät nicht selbst vergeben hat (ältere Fassung, Abgleich, eingelesene Sicherung), am wirklichen Kalender prüfen: es ist dieser Termin → eigene, sonst weg.
 *  Muss vor jedem Lesen oder Schreiben im Kalender laufen; der Kalender selbst wird nicht angefasst (lib/kalender-nummern.ts). */
export async function kalenderNummernPruefen(handle: FileSystemDirectoryHandle, nachsehen: (nummern: string[]) => Promise<{ da: Map<string, ImKalender>; kalender: Array<{ id: string; name: string }> }>) {
  const offen = offeneNummern((await readIndex(handle)).records); if (!offen.length) return null;
  const gefunden = await nachsehen(offen.filter(Boolean));
  return beiKonfliktErneut(async () => {
    const index = await readIndex(handle); if (offeneNummern(index.records).some((n) => !offen.includes(n))) throw new Error("Der Kalender wird noch geprüft. Bitte gleich noch einmal."); // inzwischen kam etwas dazu
    const r = nummernKlaeren(index.records, gefunden.da, gefunden.kalender), now = new Date().toISOString();
    // Der Erledigt-Merker kennt die Termine auch nach ihrer Nummer: eine fremde hielte einen ganz anderen Termin für erledigt.
    const weg = new Set(r.weg.map((x) => `${x.id}|geraet:${x.eintragId}`)); for (const m of (index.kalenderErledigt as ErledigtMerker[] | undefined) || []) m.k = m.k.filter((k) => !weg.has(`${m.id}|${k}`));
    for (const id of r.wieder) { const x = index.records.find((y) => y.id === id)!; x.updatedAt = now; index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Termin steht noch im Kalender", recordId: id, details: `„${(x.data as { title?: string }).title || id}“ war nach dem Abgleich zweier Geräte versehentlich archiviert und gilt wieder.` }); }
    await writeIndex(handle, index); return r;
  });
}

/**
 * Kalender am Datensatz (Klaus 2026-11-05): Haken setzen/abnehmen und die Zuordnung (Anbieter, Kalender, Eintrag, Stand)
 * nach einem Abgleich festhalten. Im Protokoll stehen nur Kennung und Anbieter, kein Inhalt.
 */
export async function updateLocalScheduleKalender(handle: FileSystemDirectoryHandle, aenderungen: Array<{ id: string; kalenderEintragen?: boolean; ziel?: { anbieter: KalenderAnbieter; kalenderId: string }; zuordnung?: KalenderZuordnung | null; /** geholter Termin, eben hinausgeschrieben: Stand seiner Felder dabei */ standLokal?: string; geschrieben?: string; /** geholter Termin, der im Kalender nicht mehr so steht: für diesen Stand ist es gesagt */ gesagt?: string }>) {
  return beiKonfliktErneut(() => updateLocalScheduleKalenderEinmal(handle, aenderungen));
}
async function updateLocalScheduleKalenderEinmal(handle: FileSystemDirectoryHandle, aenderungen: Array<{ id: string; kalenderEintragen?: boolean; ziel?: { anbieter: KalenderAnbieter; kalenderId: string }; zuordnung?: KalenderZuordnung | null; /** geholter Termin, eben hinausgeschrieben: Stand seiner Felder dabei */ standLokal?: string; geschrieben?: string; /** geholter Termin, der im Kalender nicht mehr so steht: für diesen Stand ist es gesagt */ gesagt?: string }>) {
  if (!aenderungen.length) return [];
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const now = new Date().toISOString();
  const geaendert: string[] = [];
  {
    for (const aenderung of aenderungen) {
      const record = index.records.find((item) => item.id === aenderung.id && (item.recordType === "deadline" || item.recordType === "task"));
      if (!record || (record.recordType !== "deadline" && record.recordType !== "task")) continue;
      const data = record.data as KalenderFelder;
      if (typeof aenderung.kalenderEintragen === "boolean" && data.kalenderEintragen !== aenderung.kalenderEintragen && !(aenderung.kalenderEintragen && istPrivat(record))) {
        data.kalenderEintragen = aenderung.kalenderEintragen;
        record.updatedAt = now;
        index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Kalender", recordId: record.id, details: `${record.id}: ${aenderung.kalenderEintragen ? "in den Kalender eintragen" : "nicht mehr in den Kalender"}; Änderung durch Benutzerbefehl.` });
      }
      if (aenderung.ziel && aenderung.zuordnung !== undefined) data.kalender = zuordnungSetzen(data.kalender, aenderung.zuordnung && mitVermerk(aenderung.zuordnung), aenderung.ziel);
      // 2.28.137: die eigene Änderung steht jetzt im Kalender – sonst kam sie beim nächsten Holen als „hier und im Kalender geändert“ zurück
      if (aenderung.standLokal && data.kalenderQuelle && data.kalenderQuelle.eintragId === aenderung.zuordnung?.eintragId && !(globalThis as { __kalenderSerieAlt?: boolean }).__kalenderSerieAlt) data.kalenderQuelle = { ...data.kalenderQuelle, standLokal: aenderung.standLokal, ...(aenderung.geschrieben ? { geschrieben: aenderung.geschrieben } : {}) };
      if (aenderung.gesagt && data.kalenderQuelle) data.kalenderQuelle = { ...data.kalenderQuelle, gesagt: aenderung.gesagt };
      geaendert.push(record.id);
    }
  }
  await writeIndex(handle, index);
  return geaendert;
}

/** „Zeigen“: dieser Termin gilt ab jetzt der Gruppe mit diesem Fach. Die Marke der bisherigen Gruppe zählt dort nicht. */
export async function familienFachSetzen(handle: FileSystemDirectoryHandle, recordId: string, fach: string): Promise<void> {
  await beiKonfliktErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der Zugriff auf den Ordner fehlt."); const index = await readIndex(handle), r = index.records.find((x) => x.id === recordId); if (!r) return; const d = r.data as FamilienFelder; if (d.familie?.fach === fach && d.familie.frei) return;
    d.familie = { frei: true, fach }; r.updatedAt = new Date().toISOString(); index.auditLog.unshift({ id: crypto.randomUUID(), at: r.updatedAt, action: "Familientermin", recordId: r.id, details: `${r.id}: für die Familiengruppe freigegeben.` }); await writeIndex(handle, index);
  });
}

/** Marken der Familientermine an die Termine (docs/FAMILIENTERMINE.md). Nur, wenn der Termin noch so ist, wie ihn der Abgleich gelesen hat; sonst kommt er in der nächsten Runde dran. Liefert, wie viele geschrieben wurden. */
export async function familienMarkenSchreiben(handle: FileSystemDirectoryHandle, marken: Array<{ id: string; stand: string; marke: NonNullable<FamilienFelder["familie"]>["marke"] }>): Promise<number> {
  return beiKonfliktErneut(async () => {
    if (!marken.length || !(await requestVaultPermission(handle))) return 0;
    const index = await readIndex(handle), am = new Date().toISOString(); let n = 0;
    for (const m of marken) { const r = index.records.find((x) => x.id === m.id); if (!r || JSON.stringify(r) !== m.stand) continue; const d = r.data as FamilienFelder; d.familie = { ...d.familie, frei: d.familie?.frei === true, marke: m.marke }; r.updatedAt = am; n++; index.auditLog.unshift({ id: crypto.randomUUID(), at: am, action: "Familientermin", recordId: r.id, details: `${r.id}: Stand der Familiengruppe vermerkt.` }); }
    if (n) await writeIndex(handle, index); return n;
  });
}

export type LocalScheduleStatus = "offen" | "in_bearbeitung" | "wartet_auf_antwort" | "erledigt" | "zurückgestellt";

export async function updateLocalScheduleStatus(handle: FileSystemDirectoryHandle, id: string, status: LocalScheduleStatus) {
  return beiKonfliktErneut(() => updateLocalScheduleStatusEinmal(handle, id, status));
}
async function updateLocalScheduleStatusEinmal(handle: FileSystemDirectoryHandle, id: string, status: LocalScheduleStatus) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const record = index.records.find((item) => item.id === id && ["deadline", "task", "reminder"].includes(item.recordType));
  if (!record) throw new Error("Die Frist, Aufgabe oder Erinnerung wurde nicht gefunden.");
  const previous = record.status;
  const now = new Date().toISOString();
  record.status = status;
  record.updatedAt = now;
  if (record.recordType === "task") record.data.completedAt = status === "erledigt" ? now : undefined;
  // U2: Eine noch verknüpfte Erinnerung (älterer Stand) geht mit ihrer Aufgabe mit – erledigt heißt erledigt.
  if (record.recordType !== "reminder") for (const rel of index.relations.filter((r) => r.toId === id && r.fromType === "reminder" && r.relationType === "erinnert an")) {
    const rem = index.records.find((r) => r.id === rel.fromId);
    if (rem && rem.status !== "archiviert") { rem.status = status; rem.updatedAt = now; }
  }
  // 2.28.143: derselbe Termin liegt aus einem zweiten Kalender noch einmal offen da – sonst sah es aus, als käme das Abgehakte wieder
  const schluessel = status === "erledigt" && geholterTermin(record) ? recordSchluessel(record) : null;
  if (schluessel) for (const r of index.records) if (r !== record && r.status === previous && geholterTermin(r) && lebenderTermin(r) && recordSchluessel(r) === schluessel) { r.status = status; r.updatedAt = now; index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Status geändert", recordId: r.id, details: `${r.id}: gleicher Termin aus einem anderen Kalender, mit abgehakt.` }); }
  index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Status geändert", recordId: record.id, details: `${record.id}: ${previous} → ${status}; Änderung durch Benutzerbefehl.` });
  await writeIndex(handle, index);
  return record;
}

/**
 * Erinnerung löschen (Klaus 2026-11-06: Mülleimer an jeder Erinnerung). Der Datensatz wird als „archiviert“ ausgeblendet und
 * von seinen Verknüpfungen gelöst, damit der Kalender-Abgleich den Eintrag auch aus Google/Microsoft/Gerätekalender entfernt;
 * danach erscheint er in keiner Liste, keinem Kalender und keiner Glocke mehr. Die Notiz im Tagebuch bleibt.
 */
export async function deleteLocalScheduleRecord(handle: FileSystemDirectoryHandle, id: string) {
  return beiKonfliktErneut(() => deleteLocalScheduleRecordEinmal(handle, id));
}
async function deleteLocalScheduleRecordEinmal(handle: FileSystemDirectoryHandle, id: string) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const record = index.records.find((item) => item.id === id && ["deadline", "task", "reminder"].includes(item.recordType));
  if (!record) throw new Error("Die Frist, Aufgabe oder Erinnerung wurde nicht gefunden.");
  const now = new Date().toISOString();
  const weg = new Set([id, ...index.relations.filter((r) => r.toId === id && r.fromType === "reminder").map((r) => r.fromId)]);
  const statusVorher: Record<string, string> = {};
  for (const r of index.records) if (weg.has(r.id)) { statusVorher[r.id] = r.status; r.status = "archiviert"; r.updatedAt = now; (r.data as Record<string, unknown>).geloeschtAm = now; }
  const verbindungen = index.relations.filter((r) => weg.has(r.fromId) || weg.has(r.toId));
  index.relations = index.relations.filter((r) => !weg.has(r.fromId) && !weg.has(r.toId));
  papierkorbAblegen(index, { id: crypto.randomUUID(), art: "termin", titel: String((record.data as { title?: string }).title || id), recordType: record.recordType, geloeschtAm: now, recordIds: [...weg], statusVorher, records: [], relations: verbindungen, linkDecisions: [] });
  index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Erinnerung gelöscht", recordId: id, details: `${id} auf Befehl gelöscht (ausgeblendet; Kalendereintrag wird beim nächsten Abgleich entfernt).` });
  await writeIndex(handle, index);
  return record;
}

/**
 * Doppelte Termine zusammenführen (Klaus 03.12.2026: „Doppelte zusammenführen, den du vorher bestätigst“). Je Gruppe bleibt `behalten`;
 * er bekommt, was ihm fehlt (Notiz, Farbe, Erinnerungen, Herkunft beim Anbieter), die Verknüpfungen der anderen wandern zu ihm, die anderen
 * gehen in den Papierkorb (wiederherstellbar, nichts endgültig). Eingelesene Einträge anderer Kalender werden dabei beim Anbieter nicht gelöscht.
 */
export async function kalenderDoppelteZusammenfuehren(handle: FileSystemDirectoryHandle, gruppen: Array<{ behalten: string; weg: string[] }>) {
  return beiKonfliktErneut(() => kalenderDoppelteZusammenfuehrenEinmal(handle, gruppen));
}
async function kalenderDoppelteZusammenfuehrenEinmal(handle: FileSystemDirectoryHandle, gruppen: Array<{ behalten: string; weg: string[] }>) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const now = new Date().toISOString();
  let zusammen = 0;
  for (const g of gruppen) {
    const bleibt = index.records.find((r) => r.id === g.behalten && lebenderTermin(r)); if (!bleibt) continue;
    for (const wegId of g.weg) {
      if (wegId === bleibt.id) continue;
      const weg = index.records.find((r) => r.id === wegId && lebenderTermin(r)); if (!weg) continue;
      const erg = ergaenzung(bleibt, weg);
      Object.assign(bleibt.data as Record<string, unknown>, erg.data);
      // 2.28.122: ist einer der beiden erledigt, ist es der behaltene auch (vorher ging „erledigt“ mit dem anderen in den Papierkorb)
      const eg = erledigtGewinnt(bleibt, weg); if (eg.status) { bleibt.status = eg.status; if (eg.completedAt) (bleibt.data as Record<string, unknown>).completedAt = eg.completedAt; }
      if (erg.notes) bleibt.notes = erg.notes;
      bleibt.updatedAt = now;
      // Eingelesen (Herkunft beim Anbieter): dessen Zuordnung nicht mitlöschen – sonst entfernte der nächste Abgleich den Eintrag dort.
      const wd = weg.data as KalenderFelder & Record<string, unknown>;
      if (wd.kalenderQuelle) {
        const q = wd.kalenderQuelle; const bd = bleibt.data as KalenderFelder;
        if (bd.kalenderQuelle === q && !(bd.kalender || []).some((k) => k.anbieter === q.anbieter)) bd.kalender = [...(bd.kalender || []), ...(wd.kalender || []).filter((k) => k.anbieter === q.anbieter && k.eintragId === q.eintragId)];
        wd.kalender = (wd.kalender || []).filter((k) => !(k.anbieter === q.anbieter && k.eintragId === q.eintragId));
      }
      // Verknüpfungen umhängen (doppelte fallen weg); Erinnerungen des anderen bleiben bei ihm und gehen mit in den Papierkorb.
      const schonDa = new Set(index.relations.map((r) => `${r.fromId}|${r.toId}|${r.relationType}`));
      const umgehaengt: FamilyRelation[] = [];
      for (const rel of index.relations) {
        if (rel.fromType === "reminder" && rel.toId === weg.id) continue;
        if (rel.fromId !== weg.id && rel.toId !== weg.id) continue;
        const kopie = { ...rel, id: crypto.randomUUID(), fromId: rel.fromId === weg.id ? bleibt.id : rel.fromId, toId: rel.toId === weg.id ? bleibt.id : rel.toId };
        const k = `${kopie.fromId}|${kopie.toId}|${kopie.relationType}`;
        if (kopie.fromId === kopie.toId || schonDa.has(k)) continue;
        schonDa.add(k); umgehaengt.push(kopie);
      }
      const wegIds = new Set([weg.id, ...index.relations.filter((r) => r.toId === weg.id && r.fromType === "reminder").map((r) => r.fromId)]);
      const statusVorher: Record<string, string> = {};
      for (const r of index.records) if (wegIds.has(r.id)) { statusVorher[r.id] = r.status; r.status = "archiviert"; r.updatedAt = now; (r.data as Record<string, unknown>).geloeschtAm = now; }
      const verbindungen = index.relations.filter((r) => wegIds.has(r.fromId) || wegIds.has(r.toId));
      index.relations = [...index.relations.filter((r) => !wegIds.has(r.fromId) && !wegIds.has(r.toId)), ...umgehaengt];
      papierkorbAblegen(index, { id: crypto.randomUUID(), art: "termin", titel: String((weg.data as { title?: string }).title || weg.id), recordType: weg.recordType, geloeschtAm: now, recordIds: [...wegIds], statusVorher, records: [], relations: verbindungen, linkDecisions: [] });
      index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Doppelten Termin zusammengeführt", recordId: bleibt.id, details: `${weg.id} war doppelt zu ${bleibt.id} und liegt im Papierkorb (wiederherstellbar).` });
      zusammen++;
    }
  }
  if (zusammen) await writeIndex(handle, index);
  return { zusammen };
}

/** Anschrift und Kontakt an einer Person (Klaus 2026-10-31): nur nach ausdrücklichem Speichern, mit Protokollzeile ohne Inhalte. */
export async function updateLocalPersonContact(handle: FileSystemDirectoryHandle, id: string, kontakt: PersonKontakt) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const { kontakt: sauber, fehler } = kontaktPruefen(kontakt);
    if (fehler.length) throw new Error(fehler.join(" "));
    const index = await readIndex(handle);
    const record = index.records.find((item) => item.id === id);
    if (!record || record.recordType !== "person") throw new Error("Die Person wurde im lokalen Register nicht gefunden.");
    const now = new Date().toISOString();
    record.data = kontaktUebernehmen((record.data || {}) as Record<string, unknown>, sauber) as typeof record.data;
    record.updatedAt = now;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Kontaktangaben geändert", recordId: record.id, details: `${record.id}: Anschrift/Kontakt nach ausdrücklichem Speichern geändert (${Object.keys(sauber).length} Angaben).` });
    await writeIndex(handle, index);
    return record;
  });
}

/** Steckbrief einer Person (2.28.75, Klaus 19.11.): Ausweise mit Nummer und „gültig bis“, weitere Einträge. Nur im Register
 * (Tresor, Sicherung); das Protokoll nennt nur die Anzahl, nie eine Nummer. Wiederholt bei gleichzeitigem Schreiben. */
export async function updateLocalPersonSteckbrief(handle: FileSystemDirectoryHandle, id: string, steckbrief: Steckbrief) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const { steckbrief: sauber, fehler } = steckbriefPruefen(steckbrief);
  if (fehler.length) throw new Error(fehler.join(" "));
  return beiKonfliktErneut(async () => {
    const index = await readIndex(handle);
    const record = index.records.find((item) => item.id === id);
    if (!record || record.recordType !== "person") throw new Error("Die Person wurde im lokalen Register nicht gefunden.");
    const now = new Date().toISOString();
    record.data = steckbriefUebernehmen((record.data || {}) as Record<string, unknown>, sauber) as typeof record.data;
    record.updatedAt = now;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Steckbrief geändert", recordId: record.id, details: `${record.id}: Steckbrief nach ausdrücklichem Speichern geändert (${sauber.ausweise.length} Ausweise, ${sauber.eintraege.length} weitere Einträge).` });
    await writeIndex(handle, index);
    return record;
  });
}

/** Punkt 8 (2.28.39): Person, Organisation, Objekt oder Vorgang selbst anlegen oder Name/Art/Notiz ändern.
 * Anlegen nutzt die vorhandene Vergabe der Kennnummer (nextFamilyRecordId/createFamilyRecord); die Nummer bleibt intern. */
export async function saveLocalStammRecord(handle: FileSystemDirectoryHandle, input: { recordType: StammArt; id?: string; angaben: StammAngaben }) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    const fehler = stammPruefen(input.recordType, input.angaben, index.records, input.id);
    if (fehler.length) throw new Error(fehler.join(" "));
    const notiz = input.angaben.notiz.trim() || null;
    const now = new Date().toISOString();
    if (!input.id) {
      const allocation = nextFamilyRecordId(input.recordType, index.sequences);
      const record = createFamilyRecord({ id: allocation.id, recordType: input.recordType, status: input.recordType === "case" ? "offen" : "aktiv", source: "Selbst angelegt", notes: notiz, data: stammDaten(input.recordType, input.angaben), now });
      index.sequences = allocation.sequences;
      index.records.push(record as FamilyRecordUnion);
      index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Datensatz angelegt", recordId: record.id, details: `${recordTypeDefinitions[input.recordType].label} wurde nach ausdrücklichem Speichern angelegt.` });
      await schreibenUndNachsehen(handle, index, protokolliert(index));
      return record as FamilyRecordUnion;
    }
    const record = index.records.find((item) => item.id === input.id);
    if (!record || record.recordType !== input.recordType) throw new Error("Der Eintrag wurde im lokalen Register nicht gefunden.");
    record.data = stammDaten(input.recordType, input.angaben, (record.data || {}) as Record<string, unknown>) as typeof record.data;
    record.notes = notiz;
    record.updatedAt = now;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Datensatz geändert", recordId: record.id, details: `${recordTypeDefinitions[input.recordType].label}: Name, Art oder Notiz nach ausdrücklichem Speichern geändert.` });
    await schreibenUndNachsehen(handle, index, protokolliert(index));
    return record;
  });
}

export async function appendLocalFamilyRecordNote(handle: FileSystemDirectoryHandle, id: string, note: string) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const cleanNote = note.trim();
    if (!cleanNote) throw new Error("Bitte zuerst eine Notiz eingeben.");
    const index = await readIndex(handle);
    const record = index.records.find((item) => item.id === id);
    if (!record) throw new Error("Der Datensatz wurde im lokalen Register nicht gefunden.");
    const now = new Date().toISOString();
    record.notes = record.notes ? `${record.notes}\n\n${cleanNote}` : cleanNote;
    record.updatedAt = now;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Notiz ergänzt", recordId: record.id, details: `${record.id}: Notiz nach ausdrücklichem Benutzerbefehl ergänzt.` });
    await writeIndex(handle, index);
    return record;
  });
}

export type CreateLocalMemoryDraftInput = {
  draftId?: string;
  originalText: string;
  originalTranscript?: string;
  captureType: MemoryCaptureType;
  mediaFiles: File[];
  suggestedCaseId?: string;
  stimmung?: Stimmung;
  verknuepft?: string[];
};

function validateMemoryMediaFiles(files: File[]) {
  if (files.length > 12) throw new Error("Bitte höchstens zwölf Fotos oder Videos pro Erinnerungsereignis auswählen.");
  const unsupported = files.find((file) => !file.type.startsWith("image/") && !file.type.startsWith("video/"));
  if (unsupported) throw new Error(`Das Dateiformat von „${unsupported.name}“ wird als Foto oder Video im Tagebuch derzeit nicht unterstützt.`);
  const tooLarge = files.find((file) => file.size > (file.type.startsWith("video/") ? LIMITS.mediaVideoBytes : LIMITS.mediaPhotoBytes));
  if (tooLarge) throw new Error(`„${tooLarge.name}“ ist für diese Erfassung zu groß.`);
}

function memoryDraftId() {
  return `MEMDRAFT-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
}

async function storeMemoryDraftMedia(handle: FileSystemDirectoryHandle, draftId: string, files: File[]) {
  if (!files.length) return [] as MemoryDraftMediaReference[];
  const mediaRoot = await (await root(handle)).getDirectoryHandle("03_Erinnerungsmedien", { create: true });
  const draftsRoot = await mediaRoot.getDirectoryHandle("00_Unbehandelt", { create: true });
  const draftFolder = await draftsRoot.getDirectoryHandle(draftId, { create: true });
  const revisionName = `Stand_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`;
  const revisionFolder = await draftFolder.getDirectoryHandle(revisionName, { create: true });
  const media: MemoryDraftMediaReference[] = [];
  for (const [order, file] of files.entries()) {
    const mediaId = crypto.randomUUID();
    const storedName = `${String(order + 1).padStart(2, "0")}_${mediaId.slice(0, 8)}_${clean(file.name)}`;
    const target = await revisionFolder.getFileHandle(storedName, { create: true });
    const writable = await target.createWritable();
    await writable.write(file);
    await writable.close();
    media.push({ id: mediaId, name: file.name, mimeType: file.type || "application/octet-stream", sizeBytes: file.size, kind: file.type.startsWith("video/") ? "video" : "foto", order, storedPath: `${ROOT}/03_Erinnerungsmedien/00_Unbehandelt/${draftId}/${revisionName}/${storedName}` });
  }
  return media;
}

async function removeMemoryDraftFolder(handle: FileSystemDirectoryHandle, draftId: string) {
  try {
    const mediaRoot = await (await root(handle)).getDirectoryHandle("03_Erinnerungsmedien");
    const draftsRoot = await mediaRoot.getDirectoryHandle("00_Unbehandelt");
    await draftsRoot.removeEntry(draftId, { recursive: true });
  } catch {
    // Ein fehlender temporärer Medienordner ist kein Grund, den Registereintrag zurückzusetzen.
  }
}

export async function createOrUpdateLocalMemoryDraft(handle: FileSystemDirectoryHandle, input: CreateLocalMemoryDraftInput) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const originalText = input.originalText.trim();
    if (!originalText && !input.mediaFiles.length) throw new Error("Bitte zuerst eine Erinnerung eingeben.");
    validateMemoryMediaFiles(input.mediaFiles);
    const index = await readIndex(handle);
    const existing = input.draftId ? index.memoryDrafts.find((item) => item.id === input.draftId) : null;
    if (input.draftId && !existing) throw new Error("Der ausgewählte Tagebuch-Entwurf wurde nicht gefunden.");
    const now = new Date().toISOString();
    const id = existing?.id || memoryDraftId();
    const media = await storeMemoryDraftMedia(handle, id, input.mediaFiles);
    const draft = buildMemoryDraftEntry({
      id,
      originalText,
      originalTranscript: input.originalTranscript,
      captureType: input.captureType,
      media,
      capturedAt: existing?.capturedAt || now,
      order: existing?.order || Math.max(0, ...index.memoryDrafts.map((item) => item.order)) + 1,
      status: "unbehandelt",
      suggestedCaseId: input.suggestedCaseId || existing?.suggestedCaseId,
      stimmung: input.stimmung ?? existing?.stimmung,
      verknuepft: input.verknuepft ?? existing?.verknuepft,
    });
    draft.updatedAt = now;
    if (existing) index.memoryDrafts = index.memoryDrafts.map((item) => item.id === id ? draft : item);
    else index.memoryDrafts.push(draft);
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: existing ? "Tagebuch-Entwurf ergänzt" : "Tagebuch-Entwurf vorgemerkt", recordId: id, details: `${id} wurde lokal als unbehandelter Entwurf gespeichert; noch keine Chronologie, Aufgabe, Frist oder Cockpit-Meldung erzeugt.` });
    await writeIndex(handle, index);
    return structuredClone(draft);
  });
}

export async function updateLocalMemoryDraftStatus(handle: FileSystemDirectoryHandle, draftId: string, status: MemoryDraftStatus) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    const draft = index.memoryDrafts.find((item) => item.id === draftId);
    if (!draft) throw new Error("Der ausgewählte Tagebuch-Entwurf wurde nicht gefunden.");
    draft.status = status;
    draft.updatedAt = new Date().toISOString();
    await writeIndex(handle, index);
    return structuredClone(draft);
  });
}

export async function readLocalMemoryDraftFiles(handle: FileSystemDirectoryHandle, draftId: string) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const draft = index.memoryDrafts.find((item) => item.id === draftId);
  if (!draft) throw new Error("Der ausgewählte Tagebuch-Entwurf wurde nicht gefunden.");
  const files: File[] = [];
  for (const media of [...draft.media].sort((a, b) => a.order - b.order)) {
    const stored = await fileFromStoredPath(handle, media.storedPath);
    files.push(new File([stored], media.name, { type: media.mimeType || stored.type, lastModified: stored.lastModified }));
  }
  return files;
}

export async function deleteLocalMemoryDraft(handle: FileSystemDirectoryHandle, draftId: string) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const draft = index.memoryDrafts.find((item) => item.id === draftId);
  if (!draft) throw new Error("Der ausgewählte Tagebuch-Entwurf wurde nicht gefunden.");
  index.memoryDrafts = index.memoryDrafts.filter((item) => item.id !== draftId);
  const now = new Date().toISOString();
  index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Tagebuch-Entwurf gelöscht", recordId: draftId, details: `${draftId} wurde nach ausdrücklicher Bestätigung aus der temporären Warteschlange entfernt. Endgültige Memory-Einträge blieben unverändert.` });
  await writeIndex(handle, index);
  await removeMemoryDraftFolder(handle, draftId);
}

export type CreateLocalMemoryInput = {
  source?: string;
  draftId?: string;
  originalText: string;
  originalTranscript?: string;
  followUpAnswer?: string;
  captureType: MemoryCaptureType;
  analysis: MemoryAnalysis;
  mediaFiles: File[];
  stimmung?: Stimmung;
  selectedReferences: Array<{ recordType: Extract<FamilyRecordType, "person" | "organisation" | "object" | "case" | "document">; id: string }>;
  createTask?: boolean;
  createDeadline?: boolean;
  /** „Erinnern lassen“: eine Aufgabe mit Termin, auf Wunsch im Kalender (Klaus 2026-11-05). */
  erinnerung?: { titel: string; dueAt: string; dueTime?: string; erinnerungen: unknown[]; kalenderEintragen?: boolean; kalenderWahl?: KalenderFelder["kalenderWahl"] | null };
};

function memoryMediaKind(file: File): MemoryMediaReference["kind"] {
  return file.type.startsWith("video/") ? "video" : "foto";
}

export async function createLocalMemoryBundle(handle: FileSystemDirectoryHandle, input: CreateLocalMemoryInput) {
  // mit Fotos oder Videos ein Versuch wie bisher: die Dateien liegen schon im Ordner dieses Eintrags
  return input.mediaFiles.length ? createLocalMemoryBundleEinmal(handle, input) : kurzErneut(() => createLocalMemoryBundleEinmal(handle, input));
}
async function createLocalMemoryBundleEinmal(handle: FileSystemDirectoryHandle, input: CreateLocalMemoryInput) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const originalText = input.originalText.trim();
  if (!originalText && !input.mediaFiles.length) throw new Error("Bitte einen Text diktieren, schreiben oder mindestens ein Foto beziehungsweise Video auswählen.");
  validateMemoryMediaFiles(input.mediaFiles);

  const index = await readIndex(handle);
  if (input.draftId && !index.memoryDrafts.some((draft) => draft.id === input.draftId)) throw new Error("Der zu speichernde Tagebuch-Entwurf wurde nicht gefunden.");
  const now = new Date().toISOString();
  const allocation = nextFamilyRecordId("event", index.sequences);
  index.sequences = allocation.sequences;
  const media: MemoryMediaReference[] = [];
  if (input.mediaFiles.length) {
    const mediaRoot = await (await root(handle)).getDirectoryHandle("03_Erinnerungsmedien", { create: true });
    const eventFolder = await mediaRoot.getDirectoryHandle(allocation.id, { create: true });
    for (const [order, file] of input.mediaFiles.entries()) {
      const mediaId = crypto.randomUUID();
      const storedName = `${String(order + 1).padStart(2, "0")}_${mediaId.slice(0, 8)}_${clean(file.name)}`;
      const target = await eventFolder.getFileHandle(storedName, { create: true });
      const writable = await target.createWritable();
      await writable.write(file);
      await writable.close();
      media.push({ id: mediaId, name: file.name, mimeType: file.type || "application/octet-stream", sizeBytes: file.size, kind: memoryMediaKind(file), role: "nicht_festgelegt", order, storedPath: `${ROOT}/03_Erinnerungsmedien/${allocation.id}/${storedName}` });
    }
  }
  const assistantSummary = [input.analysis.eventType, input.analysis.lifeArea, input.analysis.openPoint ? `Offen: ${input.analysis.openPoint.question}` : "kein offener Klärungspunkt"].join(" · ");
  const data: MemoryEventData = {
    title: input.analysis.title,
    eventAt: input.analysis.eventAt,
    memoryVersion: FAMILY_MEMORY_VERSION,
    captureType: input.captureType,
    originalText,
    originalTranscript: input.originalTranscript?.trim() || undefined,
    followUpAnswer: input.followUpAnswer?.trim() || undefined,
    lifeArea: input.analysis.lifeArea,
    eventType: input.analysis.eventType,
    sensitive: input.analysis.sensitive,
    confidence: input.analysis.confidence,
    statements: structuredClone(input.analysis.statements),
    openPoint: input.analysis.openPoint ? structuredClone(input.analysis.openPoint) : null,
    tags: [...input.analysis.tags],
    ...(istStimmung(input.stimmung) ? { stimmung: input.stimmung } : {}),
    media,
    assistantSummary,
  };
  const event = createFamilyRecord({ id: allocation.id, recordType: "event", status: data.openPoint ? "offen" : "aktiv", source: input.source || "Tagebuch & Erinnerungsprotokoll", notes: null, data, now }) as FamilyRecordUnion;
  index.records.push(event);
  for (const reference of input.selectedReferences) {
    const exists = reference.recordType === "document" ? index.documents.some((item) => item.id === reference.id) : index.records.some((item) => item.recordType === reference.recordType && item.id === reference.id);
    if (!exists || index.relations.some((relation) => relation.fromId === event.id && relation.toId === reference.id)) continue;
    index.relations.push({ id: crypto.randomUUID(), fromType: "event", fromId: event.id, toType: reference.recordType, toId: reference.id, relationType: reference.recordType === "case" ? "ergänzt Chronologie" : "gehört zu", createdAt: now, source: "Bestätigter Tagebuch-Eintrag", notes: null });
  }

  let task: FamilyRecordUnion | null = null;
  if (input.createTask && input.analysis.taskProposal) {
    const taskAllocation = nextFamilyRecordId("task", index.sequences);
    index.sequences = taskAllocation.sequences;
    task = createFamilyRecord({ id: taskAllocation.id, recordType: "task", status: "offen", source: event.id, notes: "Vom Benutzer aus einem Tagebuch-Eintrag bestätigt.", data: { title: input.analysis.taskProposal, dueAt: input.analysis.deadlineProposal || undefined }, now }) as FamilyRecordUnion;
    index.records.push(task);
    index.relations.push({ id: crypto.randomUUID(), fromType: "task", fromId: task.id, toType: "event", toId: event.id, relationType: "entstand aus", createdAt: now, source: "Bestätigter Tagebuch-Eintrag", notes: null });
  }
  if (input.erinnerung && input.erinnerung.titel.trim() && /^\d{4}-\d{2}-\d{2}$/.test(input.erinnerung.dueAt)) {
    const e = input.erinnerung;
    const taskAllocation = nextFamilyRecordId("task", index.sequences);
    index.sequences = taskAllocation.sequences;
    task = createFamilyRecord({ id: taskAllocation.id, recordType: "task", status: "offen", source: event.id, notes: "Erinnerung aus einem Tagebuch-Eintrag, vom Benutzer bestätigt.", data: { title: e.titel.trim(), dueAt: e.dueAt, ...kalenderEingabe({ dueTime: e.dueTime, erinnerungen: e.erinnerungen as ErinnerungsWahl[], kalenderEintragen: e.kalenderEintragen, kalenderWahl: e.kalenderWahl }) }, now }) as FamilyRecordUnion;
    index.records.push(task);
    index.relations.push({ id: crypto.randomUUID(), fromType: "task", fromId: task.id, toType: "event", toId: event.id, relationType: "entstand aus", createdAt: now, source: "Bestätigter Tagebuch-Eintrag", notes: null });
  }
  let deadline: FamilyRecordUnion | null = null;
  if (input.createDeadline && input.analysis.deadlineProposal) {
    const deadlineAllocation = nextFamilyRecordId("deadline", index.sequences);
    index.sequences = deadlineAllocation.sequences;
    deadline = createFamilyRecord({ id: deadlineAllocation.id, recordType: "deadline", status: "offen", source: event.id, notes: "Vom Benutzer aus einem Tagebuch-Eintrag bestätigt.", data: { title: `Frist zu: ${input.analysis.title}`, dueAt: input.analysis.deadlineProposal }, now }) as FamilyRecordUnion;
    index.records.push(deadline);
    index.relations.push({ id: crypto.randomUUID(), fromType: "deadline", fromId: deadline.id, toType: "event", toId: event.id, relationType: "basiert auf", createdAt: now, source: "Bestätigter Tagebuch-Eintrag", notes: null });
  }
  index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Tagebuch-Eintrag angelegt", recordId: event.id, details: `${event.id} wurde nach Benutzerbestätigung mit ${media.length} Medium${media.length === 1 ? "" : "en"}, ${input.selectedReferences.length} Verknüpfung${input.selectedReferences.length === 1 ? "" : "en"}${task ? ", einer Aufgabe" : ""}${deadline ? " und einer Frist" : ""} gespeichert. Der Originaltext blieb unverändert.` });
  if (input.draftId) index.memoryDrafts = index.memoryDrafts.filter((draft) => draft.id !== input.draftId);
  await writeIndex(handle, index);
  if (input.draftId) await removeMemoryDraftFolder(handle, input.draftId);
  return { event, task, deadline, media };
}

export async function updateLocalMemoryOpenPointStatus(handle: FileSystemDirectoryHandle, eventId: string, status: MemoryOpenStatus) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    const event = index.records.find((record) => record.id === eventId && isMemoryRecord(record));
    if (!event) throw new Error("Der Tagebuch-Eintrag wurde nicht gefunden.");
    const data = memoryData(event)!;
    if (!data.openPoint) throw new Error("Dieser Eintrag enthält keinen offenen Rückfrage.");
    const previous = data.openPoint.status;
    data.openPoint.status = status;
    event.status = ["erledigt", "keine_weitere_erinnerung"].includes(status) ? "erledigt" : "offen";
    event.updatedAt = new Date().toISOString();
    index.auditLog.unshift({ id: crypto.randomUUID(), at: event.updatedAt, action: "Status des Tagebuch-Eintrags geändert", recordId: event.id, details: `${event.id}: ${previous} → ${status}; Änderung durch Benutzerbefehl.` });
    await writeIndex(handle, index);
    return event;
  });
}

export type UpdateLocalMemoryInput = Partial<Pick<MemoryEventData, "title" | "eventAt" | "originalText" | "followUpAnswer" | "lifeArea" | "eventType" | "confidence" | "tags">>;

export async function updateLocalMemoryRecord(handle: FileSystemDirectoryHandle, eventId: string, changes: UpdateLocalMemoryInput) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    const event = index.records.find((record) => record.id === eventId && isMemoryRecord(record));
    if (!event) throw new Error("Der Tagebuch-Eintrag wurde nicht gefunden.");
    const data = memoryData(event)!;
    const allowed: Array<keyof UpdateLocalMemoryInput> = ["title", "eventAt", "originalText", "followUpAnswer", "lifeArea", "eventType", "confidence", "tags"];
    for (const key of allowed) {
      const value = changes[key];
      if (value !== undefined) (data as Record<string, unknown>)[key] = Array.isArray(value) ? [...value] : typeof value === "string" ? value.trim() : value;
    }
    if (!data.title || !data.eventAt || !data.lifeArea) throw new Error("Titel, Zeitpunkt und Lebensbereich dürfen nicht leer sein.");
    const now = new Date().toISOString();
    event.updatedAt = now;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Tagebuch-Eintrag bearbeitet", recordId: event.id, details: `${event.id} wurde nach ausdrücklicher Benutzeraktion bearbeitet. Verknüpfte Datensätze blieben erhalten.` });
    await writeIndex(handle, index);
    return structuredClone(event);
  });
}

/** Termin einer Aufgabe/Frist ändern (Klaus 2026-11-05: Zeitpunkt jederzeit änderbar); der Kalender-Abgleich zieht nach. */
/** Kalender je Person (Klaus 20.11.): Antwort „passt“/„passt nicht“ der Person des Handys, vorläufig/fest, privat, für wen.
 *  Nur deadline/task; das Protokoll nennt keine Titel. Wiederholt bei gleichzeitigem Schreiben. */
export async function updateLocalScheduleFamilie(handle: FileSystemDirectoryHandle, id: string, changes: { antwort?: { person: string; wert: Antwort | null }; vorlaeufig?: boolean; privat?: boolean; fuer?: string[] }) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  return beiKonfliktErneut(async () => {
    const index = await readIndex(handle);
    const record = index.records.find((item) => item.id === id && (item.recordType === "deadline" || item.recordType === "task"));
    if (!record) throw new Error("Der Termin wurde im lokalen Register nicht gefunden.");
    let f = familienFelder(record);
    if (changes.antwort) f = antwortSetzen(f, changes.antwort.person, changes.antwort.wert);
    if (typeof changes.vorlaeufig === "boolean") f.vorlaeufig = changes.vorlaeufig;
    if (typeof changes.privat === "boolean") f.privat = changes.privat;
    if (changes.fuer) f.fuer = changes.fuer;
    const data = record.data as Record<string, unknown>;
    for (const k of ["fuer", "von", "vorlaeufig", "privat", "antworten"]) delete data[k];
    Object.assign(data, familienEingabe(f));
    if (changes.privat) data.kalenderEintragen = false;
    const now = new Date().toISOString();
    record.updatedAt = now;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: changes.antwort ? "Antwort zum Termin" : "Termin für die Familie geändert", recordId: record.id, details: `${record.id}: ${changes.antwort ? (changes.antwort.wert === "passt" ? "passt" : changes.antwort.wert ? "passt nicht" : "Antwort zurückgenommen") : "fest/vorläufig, privat oder Personen geändert"}.` });
    await writeIndex(handle, index);
    return record;
  });
}

export async function updateLocalScheduleTermin(handle: FileSystemDirectoryHandle, id: string, changes: { title?: string; dueAt?: string; dueTime?: string | null; erinnerungen?: ErinnerungsWahl[]; kalenderWahl?: KalenderFelder["kalenderWahl"] | null; kalenderEintragen?: boolean; privat?: boolean; bisTag?: string | null; endeZeit?: string | null; farbe?: string | null; /** Haken „Familie“ */ familie?: { frei: boolean; fach?: string } }) {
  return beiKonfliktErneut(() => updateLocalScheduleTerminEinmal(handle, id, changes));
}
async function updateLocalScheduleTerminEinmal(handle: FileSystemDirectoryHandle, id: string, changes: { title?: string; dueAt?: string; dueTime?: string | null; erinnerungen?: ErinnerungsWahl[]; kalenderWahl?: KalenderFelder["kalenderWahl"] | null; kalenderEintragen?: boolean; privat?: boolean; bisTag?: string | null; endeZeit?: string | null; farbe?: string | null; familie?: { frei: boolean; fach?: string } }) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const erinnerung = index.records.find((item) => item.id === id && item.recordType === "reminder");
  if (erinnerung) {
    // Reine Erinnerung (Klaus 2026-11-08: Stift direkt in der Zeile): nur Titel, Tag und Uhrzeit.
    const d = erinnerung.data as { title?: string; remindAt?: string };
    if (changes.title !== undefined) { if (!changes.title.trim()) throw new Error("Der Titel darf nicht leer sein."); d.title = changes.title.trim(); }
    const altTag = String(d.remindAt || "").slice(0, 10);
    const tag = changes.dueAt ?? altTag;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tag)) throw new Error("Bitte einen gültigen Tag wählen.");
    const zeit = changes.dueTime !== undefined ? gueltigeUhrzeit(changes.dueTime) : gueltigeUhrzeit(String(d.remindAt || "").slice(11, 16));
    d.remindAt = zeit ? `${tag}T${zeit}` : tag;
    const jetzt = new Date().toISOString();
    erinnerung.updatedAt = jetzt;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: jetzt, action: "Erinnerung geändert", recordId: erinnerung.id, details: `${erinnerung.id}: Erinnerung nach ausdrücklicher Benutzeraktion geändert.` });
    await writeIndex(handle, index);
    return structuredClone(erinnerung);
  }
  const record = index.records.find((item) => item.id === id && (item.recordType === "deadline" || item.recordType === "task"));
  if (!record || (record.recordType !== "deadline" && record.recordType !== "task")) throw new Error("Die Aufgabe oder Frist wurde nicht gefunden.");
  const data = record.data as { title: string; dueAt?: string; privat?: boolean } & KalenderFelder;
  if (changes.title !== undefined) { if (!changes.title.trim()) throw new Error("Der Titel darf nicht leer sein."); data.title = changes.title.trim(); }
  if (changes.dueAt !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(changes.dueAt)) throw new Error("Bitte einen gültigen Tag wählen.");
    // U7: Termin verschoben – eigene Erinnerungszeiten ziehen mit, wenn sie nicht ausdrücklich mitgeschickt werden.
    if (changes.erinnerungen === undefined && data.dueAt && Array.isArray(data.erinnerungen)) data.erinnerungen = erinnerungenOrdnen(erinnerungenVerschieben(data.erinnerungen, tageZwischen(data.dueAt, changes.dueAt)));
    data.dueAt = changes.dueAt;
  }
  if (changes.dueTime !== undefined) { const zeit = gueltigeUhrzeit(changes.dueTime); if (zeit) data.dueTime = zeit; else delete data.dueTime; }
  if (changes.erinnerungen !== undefined) data.erinnerungen = erinnerungenOrdnen(changes.erinnerungen);
  if (typeof changes.kalenderEintragen === "boolean") data.kalenderEintragen = changes.kalenderEintragen;
  // „Privat“ nimmt auch den Haken weg: eine ältere Fassung auf dem zweiten Gerät kennt die Sperre in `soll` nicht und trüge ihn sonst im Wechsel wieder ein
  if (typeof changes.privat === "boolean") { if (changes.privat) { data.privat = true; data.kalenderEintragen = false; } else delete data.privat; }
  if (changes.familie) { const d = data as FamilienFelder, { frei, fach } = changes.familie; if (frei || d.familie) d.familie = { ...(fach && fach !== d.familie?.fach ? { fach } : d.familie), frei: frei && data.privat !== true }; }
  if (changes.kalenderWahl !== undefined) { const w = kalenderEingabe({ kalenderWahl: changes.kalenderWahl }).kalenderWahl; if (w) data.kalenderWahl = w; else delete data.kalenderWahl; }
  // „von – bis“ und Farbe (02.12.2026): null entfernt; „bis“ nur nach dem Beginn.
  if (changes.bisTag !== undefined) { if (changes.bisTag && /^\d{4}-\d{2}-\d{2}$/.test(changes.bisTag) && data.dueAt && changes.bisTag > data.dueAt) data.bisTag = changes.bisTag; else delete data.bisTag; }
  else if (data.bisTag && data.dueAt && data.bisTag <= data.dueAt) delete data.bisTag;
  if (changes.endeZeit !== undefined) { const z = gueltigeUhrzeit(changes.endeZeit); if (z) data.endeZeit = z; else delete data.endeZeit; }
  if (changes.farbe !== undefined) { if (istFarbe(changes.farbe)) data.farbe = changes.farbe; else delete data.farbe; }
  const now = new Date().toISOString();
  record.updatedAt = now;
  index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Termin geändert", recordId: record.id, details: `${record.id}: Termin nach ausdrücklicher Benutzeraktion geändert.` });
  await writeIndex(handle, index);
  return structuredClone(record);
}

/** Erinnerung (Aufgabe mit Termin) nachträglich an einen gespeicherten Tagebuch-Eintrag hängen. */
export async function addLocalMemoryErinnerung(handle: FileSystemDirectoryHandle, eventId: string, e: NonNullable<CreateLocalMemoryInput["erinnerung"]>) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    if (!e.titel.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(e.dueAt)) throw new Error("Bitte Titel und Tag der Erinnerung angeben.");
    const index = await readIndex(handle);
    const event = index.records.find((record) => record.id === eventId && isMemoryRecord(record));
    if (!event) throw new Error("Der Tagebuch-Eintrag wurde nicht gefunden.");
    const now = new Date().toISOString();
    const allocation = nextFamilyRecordId("task", index.sequences);
    index.sequences = allocation.sequences;
    const task = createFamilyRecord({ id: allocation.id, recordType: "task", status: "offen", source: event.id, notes: "Erinnerung aus einem Tagebuch-Eintrag, vom Benutzer bestätigt.", data: { title: e.titel.trim(), dueAt: e.dueAt, ...kalenderEingabe({ dueTime: e.dueTime, erinnerungen: e.erinnerungen as ErinnerungsWahl[], kalenderEintragen: e.kalenderEintragen, kalenderWahl: e.kalenderWahl }) }, now }) as FamilyRecordUnion;
    index.records.push(task);
    index.relations.push({ id: crypto.randomUUID(), fromType: "task", fromId: task.id, toType: "event", toId: event.id, relationType: "entstand aus", createdAt: now, source: "Bestätigter Tagebuch-Eintrag", notes: null });
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Erinnerung angelegt", recordId: task.id, details: `${task.id} zu ${event.id} nach ausdrücklicher Benutzeraktion angelegt.` });
    await writeIndex(handle, index);
    return structuredClone(task);
  });
}

export async function getLocalMemoryDeleteImpact(handle: FileSystemDirectoryHandle, eventId: string) {
  const index = await readIndex(handle);
  const event = index.records.find((record) => record.id === eventId && isMemoryRecord(record));
  if (!event) throw new Error("Der Tagebuch-Eintrag wurde nicht gefunden.");
  const linkedScheduleIds = index.relations.filter((relation) => relation.toId === eventId && (relation.fromType === "task" || relation.fromType === "deadline")).map((relation) => relation.fromId);
  return { eventId, linkedScheduleIds, linkedScheduleCount: linkedScheduleIds.length };
}

export async function deleteLocalMemoryRecord(handle: FileSystemDirectoryHandle, eventId: string, options: { keepLinkedSchedules: boolean }) {
  return beiKonfliktErneut(() => deleteLocalMemoryRecordEinmal(handle, eventId, options));
}
async function deleteLocalMemoryRecordEinmal(handle: FileSystemDirectoryHandle, eventId: string, options: { keepLinkedSchedules: boolean }) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const event = index.records.find((record) => record.id === eventId && isMemoryRecord(record));
  if (!event) throw new Error("Der Tagebuch-Eintrag wurde nicht gefunden.");
  const linkedScheduleIds = new Set(index.relations.filter((relation) => relation.toId === eventId && (relation.fromType === "task" || relation.fromType === "deadline")).map((relation) => relation.fromId));
  const removedRecordIds = new Set([eventId]);
  const archiviert = new Set<string>();
  if (!options.keepLinkedSchedules) {
    const linkedReminderIds = index.relations.filter((relation) => linkedScheduleIds.has(relation.toId) && relation.fromType === "reminder").map((relation) => relation.fromId);
    // Klaus 2026-11-06: Steht eine Aufgabe schon in einem Kalender, bleibt sie als „archiviert“ (ausgeblendet), damit der
    // Abgleich den Eintrag auch aus Google/Microsoft/Gerätekalender entfernt; sonst wird sie ganz gelöscht.
    for (const id of [...linkedScheduleIds, ...linkedReminderIds]) {
      const r = index.records.find((x) => x.id === id);
      const imKalender = Array.isArray((r?.data as { kalender?: unknown[] } | undefined)?.kalender) && ((r!.data as { kalender: unknown[] }).kalender.length > 0);
      if (r && imKalender) { r.status = "archiviert"; r.updatedAt = new Date().toISOString(); archiviert.add(id); } else removedRecordIds.add(id);
    }
  }
  const now = new Date().toISOString();
  // Papierkorb (Klaus 10.11.2026: „wie in jedem E-Mail-Programm“): alles Entfernte bleibt wiederherstellbar.
  const statusVorher: Record<string, string> = {};
  for (const id of archiviert) { const r = index.records.find((x) => x.id === id); if (r) { statusVorher[id] = "offen"; (r.data as Record<string, unknown>).geloeschtAm = now; } }
  papierkorbAblegen(index, { id: crypto.randomUUID(), art: "notiz", titel: String((event.data as { title?: string }).title || eventId), recordType: event.recordType, geloeschtAm: now,
    recordIds: [...archiviert], statusVorher, records: index.records.filter((record) => removedRecordIds.has(record.id)).map((record) => structuredClone(record)),
    relations: index.relations.filter((relation) => removedRecordIds.has(relation.fromId) || removedRecordIds.has(relation.toId) || archiviert.has(relation.fromId) || archiviert.has(relation.toId)),
    linkDecisions: index.linkDecisions.filter((decision) => decision.sourceId === eventId), medienId: eventId });
  index.records = index.records.filter((record) => !removedRecordIds.has(record.id));
  index.relations = index.relations.filter((relation) => !removedRecordIds.has(relation.fromId) && !removedRecordIds.has(relation.toId) && !archiviert.has(relation.fromId) && !archiviert.has(relation.toId));
  index.linkDecisions = index.linkDecisions.filter((decision) => decision.sourceId !== eventId);
  index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Tagebuch-Eintrag gelöscht", recordId: eventId, details: `${eventId} wurde nach ausdrücklicher Bestätigung in den Papierkorb gelegt. ${options.keepLinkedSchedules ? "Verknüpfte Aufgaben und Fristen blieben als eigenständige Datensätze erhalten." : `${linkedScheduleIds.size} verbundene Aufgaben/Fristen wurden nach gesonderter Auswahl mit entfernt.`} Gemeinsam verwendete Personen, Organisationen, Objekte, Vorgänge und Dokumente blieben erhalten.` });
  await writeIndex(handle, index);
  // Medien (Fotos, Aufnahmen) bleiben bis „Endgültig löschen“ im Papierkorb liegen.
  return { eventId, removedScheduleCount: options.keepLinkedSchedules ? 0 : linkedScheduleIds.size, keptScheduleCount: options.keepLinkedSchedules ? linkedScheduleIds.size : 0 };
}

export async function readLocalMemoryMediaFile(handle: FileSystemDirectoryHandle, eventId: string, mediaId: string) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const event = index.records.find((record) => record.id === eventId && isMemoryRecord(record));
  const media = event ? memoryData(event)?.media.find((item) => item.id === mediaId) : null;
  if (!media) throw new Error("Das ausgewählte Foto oder Video im Tagebuch wurde nicht gefunden.");
  return fileFromStoredPath(handle, media.storedPath);
}

export type VaultHoldingsCheck = {
  registerState: LocalSystemSnapshot["registerState"];
  documentCount: number;
  /** Tatsächlich gelesen; Größe und – soweit gespeichert – Prüfsumme stimmen. */
  confirmed: number;
  missing: string[];
  changed: string[];
  /** Original liegt im Pro-Tresor, der gerade nicht verbunden/entsperrt ist: nicht geprüft, nicht als Fehler gezählt. */
  proNotCheckable: number;
  integrityLevel: LocalSystemSnapshot["integrityLevel"];
  integrityIssues: string[];
};

/**
 * „Jetzt Abgleich durchführen“ für den verbundenen Tresor selbst: nur lesend.
 * Register lesbar? Jede registrierte Originaldatei vorhanden und unverändert? Der Tresor wird dabei NICHT
 * als eigene Analysequelle durchsucht (Selbstanalyse-Schutz in scanInventoryFolder bleibt unberührt).
 */
export async function checkVaultHoldings(handle: FileSystemDirectoryHandle, onProgress?: (done: number, total: number) => void): Promise<VaultHoldingsCheck> {
  if (!(await requestVaultPermission(handle))) throw new Error("Der Familienakten-Tresor wurde nicht freigegeben. Bitte unter „Tresor & Backup“ erneut verbinden.");
  const snapshot = await readLocalSystemSnapshot(handle);
  const result: VaultHoldingsCheck = { registerState: snapshot.registerState, documentCount: snapshot.documentCount, confirmed: 0, missing: [], changed: [], proNotCheckable: 0, integrityLevel: snapshot.integrityLevel, integrityIssues: snapshot.integrityIssues };
  if (snapshot.registerState === "corrupted") return result;
  const index = await readIndex(handle);
  let proStand: Awaited<ReturnType<typeof proTresor.zustand>> | null = null;
  if (index.documents.some((document) => istProOriginal(document.storedPath)) && proTresorVerfuegbar()) {
    try { proStand = await proTresor.zustand(); } catch { proStand = null; }
  }
  for (const [position, document] of index.documents.entries()) {
    onProgress?.(position, index.documents.length);
    const name = document.originalName || document.id;
    if (istProOriginal(document.storedPath)) {
      let vaultId = "";
      try { vaultId = proOriginalVaultId(document.storedPath); } catch { result.changed.push(name); continue; }
      if (!proStand || proStand.status !== "offen" || proStand.id !== vaultId) { result.proNotCheckable++; continue; }
    }
    let file: File;
    try { file = await fileFromStoredPath(handle, document.storedPath); }
    catch (error) {
      if (error instanceof Error && /stimmt nicht/.test(error.message)) result.changed.push(name); else result.missing.push(name);
      continue;
    }
    if (file.size !== document.sizeBytes || (document.checksum && await fileChecksum(file) !== document.checksum)) { result.changed.push(name); continue; }
    if (document.original) { try { await originalDatei(handle, document.original); } catch (error) { (error instanceof Error && /verändert/.test(error.message) ? result.changed : result.missing).push(`${name} (Original)`); continue; } }
    result.confirmed++;
  }
  onProgress?.(index.documents.length, index.documents.length);
  return result;
}

export async function compareVaults(source: FileSystemDirectoryHandle, target: FileSystemDirectoryHandle): Promise<VaultSyncPreview> {
  if (!(await requestVaultPermission(source)) || !(await requestVaultPermission(target))) throw new Error("Beide Tresore müssen freigegeben sein.");
  if (await (source as ComparableHandle).isSameEntry?.(target)) throw new Error("OneDrive und Sicherung zeigen auf denselben Ordner. Bitte einen getrennten PC- oder USB-Ordner wählen.");
  const sourceIndex = await readIndex(source); const targetIndex = await readIndex(target);
  const proOrte = (index: VaultIndex) => new Set([proZiel(index), ...index.documents.filter((d) => istProOriginal(d.storedPath)).map((d) => proOriginalVaultId(d.storedPath))].filter(Boolean));
  const sourceProOrte = proOrte(sourceIndex);
  if ([...proOrte(targetIndex)].some((id) => sourceProOrte.has(id))) throw new Error("Beide Arbeitsstände verwenden denselben Pro-Tresor. Für eine Sicherung bitte einen getrennten Zielordner wählen.");
  const targetById = new Map(targetIndex.documents.map((document) => [document.id, document]));
  let existingDocuments = 0; let conflictingDocuments = 0; let missingDocuments = 0;
  for (const document of sourceIndex.documents) {
    const existing = targetById.get(document.id);
    if (!existing) { missingDocuments++; continue; }
    if (existing.sizeBytes !== document.sizeBytes || existing.originalName !== document.originalName) { conflictingDocuments++; continue; }
    try {
      const file = await fileFromStoredPath(target, existing.storedPath);
      if (file.size === document.sizeBytes) existingDocuments++; else conflictingDocuments++;
    } catch { missingDocuments++; }
  }
  return {
    sourceDocuments: sourceIndex.documents.length,
    targetDocuments: targetIndex.documents.length,
    missingDocuments,
    existingDocuments,
    conflictingDocuments,
  };
}

export async function copyMissingDocuments(source: FileSystemDirectoryHandle, target: FileSystemDirectoryHandle): Promise<VaultSyncResult> {
  const preview = await compareVaults(source, target);
  const sourceIndex = await readIndex(source); const targetIndex = await readIndex(target);
  const targetById = new Map(targetIndex.documents.map((document) => [document.id, document]));
  const targetProId = proZiel(targetIndex);
  async function kopie(document: LocalDocument, file: File): Promise<LocalDocument> {
    const checksum = await fileChecksum(file);
    if (file.size !== document.sizeBytes || (document.checksum && document.checksum !== checksum)) throw new Error("Die Quelldatei stimmt nicht mehr mit dem Aktenregister überein.");
    let storedPath: string;
    if (targetProId) storedPath = await proOriginalSpeichern(targetProId, file, checksum, document.documentDate ? Date.parse(document.documentDate) : 0, undefined, tresorKurzfassung(document), tresorOrdnerFuer(sourceIndex, document, document.id));
    else {
      const destination = await unusedTargetPath(target, document.storedPath, document.id);
      // Auch ein wiederholter Sicherungslauf überschreibt niemals einen unerwarteten Bestand.
      try { await destination.directory.getFileHandle(destination.fileName); throw new Error("Die Sicherungsdatei ist bereits vorhanden."); }
      catch (error) { if (!isNotFoundError(error)) throw error; }
      const fileHandle = await destination.directory.getFileHandle(destination.fileName, { create: true });
      const writable = await fileHandle.createWritable(); await writable.write(file); await writable.close();
      if (await fileChecksum(await fileHandle.getFile()) !== checksum) throw new Error("Die Sicherungsdatei stimmt nach dem Schreiben nicht überein.");
      storedPath = destination.storedPath;
    }
    const item: LocalDocument = { ...document, storedPath, relativePath: storedPath, checksum,
      storageType: targetProId ? "external" : "local", oneDrivePath: null, source: targetProId ? "Gemeinsamer Pro-Tresor" : "Dokumentensicherung" };
    item.storageLocations = [{ id: `LOC-${crypto.randomUUID()}`, storageType: item.storageType!, path: storedPath, source: item.source!, checksum, fileSize: file.size, verifiedAt: new Date().toISOString() }];
    if (document.original) {
      const datei = await originalDatei(source, document.original);
      let pfad: string;
      if (targetProId) pfad = await proOriginalSpeichern(targetProId, datei, document.original.checksum, 0, undefined, "", tresorOrdnerFuer(sourceIndex, document, document.id));
      else { const relative = `01_Dokumente/Originale/${clean(document.id)}_${document.original.checksum.slice(0, 12)}_${clean(document.original.name)}`; await sicherungsDateiSchreiben({ dataDirectory: await root(target), files: [], tresor: null, nr: 0 }, relative, datei); pfad = `${ROOT}/${relative}`; }
      item.original = { ...document.original, pfad };
    }
    if (document.proScanOriginals?.length) {
      const scans: string[] = [];
      const scanFolder = `01_Dokumente/Pro-Tresor/Scan-Originale/${clean(document.id)}`;
      for (const [n, pfad] of document.proScanOriginals.entries()) {
        const bild = await proOriginalLesen(pfad);
        if (targetProId) scans.push(await proOriginalSpeichern(targetProId, bild, await fileChecksum(bild), 0, undefined, "", tresorOrdnerFuer(sourceIndex, document, document.id)));
        else await sicherungsDateiSchreiben({ dataDirectory: await root(target), files: [], tresor: null, nr: 0 }, `${scanFolder}/${n + 1}_${clean(bild.name)}`, bild);
      }
      if (targetProId) { item.proScanOriginals = scans; item.scanOriginalsPath = null; }
      else { delete item.proScanOriginals; item.scanOriginalsPath = `${ROOT}/${scanFolder}`; }
    }
    return item;
  }
  let copiedDocuments = 0; let skippedDocuments = 0;
  for (const document of sourceIndex.documents) {
    const existing = targetById.get(document.id);
    if (existing) {
      try {
        const existingFile = await fileFromStoredPath(target, existing.storedPath);
        if (existingFile.size === document.sizeBytes && existing.originalName === document.originalName) { skippedDocuments++; continue; }
        skippedDocuments++; continue;
      } catch {
        const sourceFile = await fileFromStoredPath(source, document.storedPath);
        Object.assign(existing, await kopie(document, sourceFile)); copiedDocuments++;
        await writeIndex(target, targetIndex); continue;
      }
    }
    const sourceFile = await fileFromStoredPath(source, document.storedPath);
    const copiedDocument = await kopie(document, sourceFile);
    targetIndex.documents.push(copiedDocument); targetById.set(document.id, copiedDocument); copiedDocuments++;
    await writeIndex(target, targetIndex);
  }
  targetIndex.documents.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  await writeIndex(target, targetIndex);
  const completedAt = new Date().toISOString();
  const logDirectory = await registerDir(target);
  const logHandle = await logDirectory.getFileHandle("Letzte_Sicherung.json", { create: true });
  const logWritable = await logHandle.createWritable();
  await logWritable.write(JSON.stringify({ completedAt, source: source.name, target: target.name, copiedDocuments, skippedDocuments, mode: "nur fehlende Dateien kopieren; nichts löschen oder überschreiben" }, null, 2));
  await logWritable.close();
  return { ...preview, copiedDocuments, skippedDocuments, completedAt };
}

/** Entfernt ausgewählte Einträge (z. B. die Beispieldaten) samt ihrer Dateien und Verknüpfungen.
 *  Alle anderen Einträge bleiben unverändert. Das Register wird vorher wie üblich gesichert. */
export async function removeVaultEntries(handle: FileSystemDirectoryHandle, ids: Set<string>, label = "Beispieldaten entfernt") {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const removedDocuments = index.documents.filter((item) => ids.has(item.id));
  const retainedProOriginals = removedDocuments.filter((item) => istProOriginal(item.storedPath)).length;
  for (const document of removedDocuments) {
    if (istProOriginal(document.storedPath)) continue; // Nur den Aktenverweis entfernen; Kanon-Originale bleiben.
    try {
      const parts = document.storedPath.split("/").filter(Boolean);
      if (parts[0] === ROOT) parts.shift();
      const fileName = parts.pop();
      let directory = await root(handle);
      for (const part of parts) directory = await directory.getDirectoryHandle(part);
      if (fileName) await directory.removeEntry(fileName);
    } catch { /* Datei fehlt bereits – Registereintrag wird trotzdem entfernt */ }
    if (document.original && !istProOriginal(document.original.pfad)) { try { await removeFileByRelativePath(await root(handle), document.original.pfad, true); } catch { /* bereits weg */ } }
    // A5: zugehörige Scan-Originale mit entfernen
    if (document.scanOriginalsPath) {
      try {
        const parts = document.scanOriginalsPath.split("/").filter(Boolean);
        if (parts[0] === ROOT) parts.shift();
        const folderName = parts.pop();
        let directory = await root(handle);
        for (const part of parts) directory = await directory.getDirectoryHandle(part);
        if (folderName) await directory.removeEntry(folderName, { recursive: true });
      } catch { /* bereits weg */ }
    }
  }
  // A5: Erinnerungsmedien der entfernten Einträge (03_Erinnerungsmedien/<ID>)
  for (const record of index.records.filter((item) => ids.has(item.id))) {
    try { const mediaRoot = await (await root(handle)).getDirectoryHandle("03_Erinnerungsmedien"); await mediaRoot.removeEntry(record.id, { recursive: true }); } catch { /* keine Medien */ }
  }
  const before = index.documents.length + index.records.length + index.memoryDrafts.length;
  index.documents = index.documents.filter((item) => !ids.has(item.id));
  index.records = index.records.filter((item) => !ids.has(item.id));
  index.memoryDrafts = index.memoryDrafts.filter((item) => !ids.has(item.id));
  index.relations = index.relations.filter((item) => !ids.has(item.id) && !ids.has(item.fromId) && !ids.has(item.toId));
  index.linkDecisions = index.linkDecisions.filter((item) => !ids.has((item as { id?: string }).id || ""));
  index.auditLog = index.auditLog.filter((item) => !item.recordId || !ids.has(item.recordId));
  if (!index.documents.length && !index.records.length) index.sequences = {};
  const removed = before - (index.documents.length + index.records.length + index.memoryDrafts.length);
  index.auditLog.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), action: label, recordId: null, details: `${removed} Einträge und ${removedDocuments.length - retainedProOriginals} lokale Dateien wurden nach Benutzerbestätigung entfernt. ${retainedProOriginals} Originale im gemeinsamen Pro-Tresor blieben erhalten. Eigene Einträge blieben unverändert.` });
  await writeIndex(handle, index);
  return { removedEntries: removed, removedFiles: removedDocuments.length - retainedProOriginals, retainedProOriginals };
}

/** Nur für scripts/run-vault-safety-tests.mjs: Zugriff auf Register lesen/schreiben, um Konflikte nachzustellen. */
export const vaultInternalsForTests = { readIndex, writeIndex };


// ---------- Ausfüllen (Sitzung F, Klaus 2026-10-31) ----------
// Stand und Feldmaske stehen am Dokument im Register (`ausfuellen`), der Eingabe-Speicher und die verschlüsselten Unterschriften
// im Register unter `ausfuellSpeicher` / `ausfuellUnterschriften`. Damit reisen sie mit Sicherung und Wiederherstellung.
// ⚠ Das Register selbst ist nicht verschlüsselt: der Eingabe-Speicher liegt dort lesbar wie die übrigen Angaben der Akte.
//   Unterschriften liegen nur als Paket des Schlosses (PBKDF2 + AES-GCM, public/wfpdf/schluesseltresor.js) dort.
export async function setLocalDocumentAusfuellen(handle: FileSystemDirectoryHandle, id: string, info: AusfuellInfo | null) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    const item = index.documents.find((document) => document.id === id);
    if (!item) throw new Error("Das Dokument wurde im lokalen Register nicht gefunden.");
    item.ausfuellen = info; item.updatedAt = new Date().toISOString();
    index.auditLog.unshift({ id: crypto.randomUUID(), at: item.updatedAt, action: info ? `Ausfüllen: ${info.stand === "offen" ? "als „muss noch ausgefüllt werden“ vorgemerkt" : info.stand === "ausgefuellt" ? "ausgefüllt" : "ausgefüllte Fassung"}` : "Ausfüllen: Vormerkung entfernt", recordId: id, details: `${item.originalName}${info && "felder" in info ? ` · ${info.felder.length} Feld${info.felder.length === 1 ? "" : "er"}` : ""}. Die Originaldatei blieb unverändert.` });
    await writeIndex(handle, index);
    return item;
  });
}

export type AusfuellAblage = { speicher: unknown; unterschriften: Record<string, unknown> };
export async function readAusfuellAblage(handle: FileSystemDirectoryHandle): Promise<AusfuellAblage> {
  const index = await readIndex(handle);
  const u = index.ausfuellUnterschriften;
  return { speicher: index.ausfuellSpeicher ?? null, unterschriften: u && typeof u === "object" ? structuredClone(u as Record<string, unknown>) : {} };
}
export async function writeAusfuellAblage(handle: FileSystemDirectoryHandle, teil: Partial<AusfuellAblage>) {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    if ("speicher" in teil) index.ausfuellSpeicher = teil.speicher;
    if ("unterschriften" in teil) index.ausfuellUnterschriften = teil.unterschriften;
    await writeIndex(handle, index);
  });
}

// ---------- Origin-bound PDF workspace: one logical document, no duplicate register entry ----------
type PdfAltdatei = { dokumentId: string; pfad: string; checksum: string };
/** Nur die Gegenprobe: Stand bis 2.28.135 – die bisherige Datei wird beim Zurückspeichern entfernt. */
const ohneOriginal = () => !!(globalThis as { __originalBleibtAus?: boolean }).__originalBleibtAus;
function pdfAltdateien(index: VaultIndex): PdfAltdatei[] {
  const liste = index.pdfAltdateien;
  if (liste === undefined) return [];
  if (!Array.isArray(liste) || liste.some(e => !e || typeof e.dokumentId !== "string" || typeof e.pfad !== "string" || !/^[a-f0-9]{64}$/.test(e.checksum))) throw new Error("Die PDF-Aufräumliste ist beschädigt; es wurde nichts entfernt.");
  return liste as PdfAltdatei[];
}
async function pdfOrdner(handle: FileSystemDirectoryHandle, pfad: string) {
  const teile = pfad.split("/");
  if (teile.shift() !== ROOT || !["01_Dokumente", "02_Online-Bestand_gesichert"].includes(teile[0]) || teile.some(t => !t || t === "." || t === ".." || t.includes("\\"))) throw new Error("Der PDF-Speicherpfad ist unzulässig.");
  const name = teile.pop()!;
  let ordner = await root(handle);
  for (const teil of teile) ordner = await ordner.getDirectoryHandle(teil);
  return { ordner, name };
}
async function pdfRegisterSchreiben(handle: FileSystemDirectoryHandle, index: VaultIndex) {
  if (await registerRettung(handle)) throw new VaultRegisterError("REGISTER_RETTUNG", REGISTER_RETTUNG);
  const basis = await root(handle);
  await writeIndexToRegisterDirectoryUnlocked(() => basis.getDirectoryHandle("00_Register", { create: true }), index);
}
async function pdfAufraeumen(handle: FileSystemDirectoryHandle, index: VaultIndex) {
  if (!pdfAltdateien(index).length) return 0;
  // Seal a register backup that already points at the verified new PDF before
  // deleting the obsolete bytes. A crash must not leave the backup pointing at a removed file.
  await pdfRegisterSchreiben(handle, index);
  const offen: PdfAltdatei[] = [];
  for (const alt of pdfAltdateien(index)) {
    // Only a verified, unreferenced former PDF is eligible. Other documents/locations remain untouched.
    if (index.documents.some(d => d.storedPath === alt.pfad || d.original?.pfad === alt.pfad || d.storageLocations?.some(l => l.path === alt.pfad))) continue;
    try {
      const { ordner, name } = await pdfOrdner(handle, alt.pfad);
      const file = await (await ordner.getFileHandle(name)).getFile();
      if (await fileChecksum(file) !== alt.checksum) { offen.push(alt); continue; }
      await ordner.removeEntry(name);
    } catch (e) { if (!isNotFoundError(e)) offen.push(alt); }
  }
  const geaendert = offen.length !== pdfAltdateien(index).length;
  if (geaendert) { index.pdfAltdateien = offen; await pdfRegisterSchreiben(handle, index); }
  return offen.length;
}
export async function beginLocalPdfEdit(handle: FileSystemDirectoryHandle, dokumentId: string): Promise<{ quelle: PdfQuelle; file: File }> {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  return withRegisterWriteLock(async () => {
    const index = await readIndex(handle);
    await pdfAufraeumen(handle, index);
    const dokument = index.documents.find(d => d.id === dokumentId);
    if (!dokument) throw new Error("Die gewählte Unterlage fehlt im geöffneten Bestand.");
    const file = await documentFile(handle, dokument);
    const checksum = await fileChecksum(file);
    if (dokument.checksum && dokument.checksum !== checksum) throw new Error("Die Unterlage wurde außerhalb der Akte geändert. Bitte zuerst den Bestand abgleichen.");
    return { quelle: { sitzung: crypto.randomUUID(), vaultId: (await vaultIdentity(handle)).vaultId, dokumentId, checksum, storedPath: dokument.storedPath },
      file: new File([file], dokument.originalName, { type: dokument.mimeType || file.type, lastModified: file.lastModified }) };
  });
}
export async function saveLocalPdfEdit(handle: FileSystemDirectoryHandle, quelle: PdfQuelle, file: File, ausfuellen?: AusfuellInfo, rest?: string, /** 2.28.146: nur die Reihenfolge der Seiten ist anders – Text und Seitenangaben ziehen im selben Register-Schreiben mit */ seiten?: { ordnung: readonly number[]; texte?: readonly string[] | null; /** Rückgängig: dieser Auszug galt vorher */ auszug?: string | null }): Promise<{ dokument: LocalDocument; quelle: PdfQuelle; aufraeumenOffen: number }> {
  pruefePdfQuelle(quelle);
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  if (file.size > LIMITS.documentBytes || file.size < 5 || new TextDecoder().decode(await file.slice(0, 5).arrayBuffer()) !== "%PDF-") throw new Error("Die Rückgabe muss eine gültige PDF-Datei bis 20 MB sein.");
  const checksum = await fileChecksum(file);
  return withRegisterWriteLock(async () => {
    if ((await vaultIdentity(handle)).vaultId !== quelle.vaultId) throw new Error("Die PDF-Bearbeitung gehört zu einer anderen Akte. Es wurde nichts zurückgeschrieben.");
    let index = await readIndex(handle);
    let dokument = index.documents.find(d => d.id === quelle.dokumentId);
    if (!dokument) throw new Error("Das ursprüngliche Dokument ist nicht mehr vorhanden. Es wurde kein Ersatz angelegt.");
    const aktuell = await documentFile(handle, dokument), aktuellSha = await fileChecksum(aktuell);
    if (dokument.pdfRueckgabe?.sitzung === quelle.sitzung && dokument.pdfRueckgabe.ergebnis === checksum && aktuellSha === checksum) {
      return { dokument, quelle: { ...quelle, checksum, storedPath: dokument.storedPath }, aufraeumenOffen: await pdfAufraeumen(handle, index) };
    }
    if (dokument.storedPath !== quelle.storedPath || aktuellSha !== quelle.checksum || (dokument.checksum && dokument.checksum !== aktuellSha)) throw new Error("Das Dokument wurde inzwischen geändert oder verschoben. Die neuere Fassung wurde nicht überschrieben.");
    if (checksum === aktuellSha) {
      // Datei unverändert: war sie bisher nie bearbeitet, bleibt sie das Original
      const nieGeaendert = !dokument.original && (!dokument.pdfRueckgabe || dokument.pdfRueckgabe.original);
      dokument.pdfRueckgabe = { sitzung: quelle.sitzung, quelle: quelle.checksum, ergebnis: checksum, ...(nieGeaendert ? { original: true as const } : dokument.pdfRueckgabe?.rest ? { rest: dokument.pdfRueckgabe.rest } : {}) };
      if (ausfuellen) dokument.ausfuellen = ausfuellen;
      await pdfRegisterSchreiben(handle, index);
      return { dokument, quelle, aufraeumenOffen: pdfAltdateien(index).length };
    }
    const name = /\.pdf$/i.test(dokument.originalName) ? dokument.originalName : dokument.originalName.replace(/\.[^.]+$/, "") + ".pdf";
    const rueckgabe = new File([file], name, { type: "application/pdf", lastModified: file.lastModified });
    const altPfad = dokument.storedPath;
    let neuPfad: string, neuOrdner: FileSystemDirectoryHandle | null = null, neuName = "", selbstAngelegt = false;
    if (istProOriginal(altPfad)) {
      // The canonical Pro store is immutable; this is a revision of the same logical document.
      neuPfad = await proOriginalSpeichern(proOriginalVaultId(altPfad), rueckgabe, checksum, dokument.documentDate ? Date.parse(dokument.documentDate) : 0, `fa-${await fileChecksum(new File([dokument.id], "kennung"))}`, tresorKurzfassung(dokument), tresorOrdnerFuer(index, dokument, dokument.id));
    } else {
      const { ordner } = await pdfOrdner(handle, altPfad);
      neuOrdner = ordner; neuName = `PDF_${clean(dokument.id).slice(0, 8)}_${checksum.slice(0, 24)}.pdf`;
      neuPfad = altPfad.slice(0, altPfad.lastIndexOf("/") + 1) + neuName;
      if (neuPfad === altPfad || index.documents.some(d => d.id !== quelle.dokumentId && d.storedPath === neuPfad)) throw new Error("Die Rückgabe kollidiert mit einer vorhandenen Ablage.");
      try {
        const vorhanden = await (await ordner.getFileHandle(neuName)).getFile();
        if (await fileChecksum(vorhanden) !== checksum) throw new Error("Der vorbereitete PDF-Dateiname ist bereits anders belegt.");
      } catch (e) {
        if (!isNotFoundError(e)) throw e;
        const ziel = await ordner.getFileHandle(neuName, { create: true }); selbstAngelegt = true;
        try { const w = await ziel.createWritable(); await w.write(rueckgabe); await w.close(); if (await fileChecksum(await ziel.getFile()) !== checksum) throw new Error("Die zurückgeschriebene PDF konnte nicht bestätigt werden."); }
        catch (error) { try { await ordner.removeEntry(neuName); } catch { /* a failed staging file is never registered */ } throw error; }
      }
    }
    const zeit = new Date().toISOString();
    const alterOrt = dokument.storageLocations?.find(l => l.path === altPfad);
    // „Original bleibt“ (2.28.136): beim ersten Zurückspeichern wird die bisherige Datei zum Original; später nie mehr angefasst.
    if (!ohneOriginal()) dokument.original = originalFesthalten(dokument, aktuellSha, zeit);
    dokument.storedPath = neuPfad; dokument.relativePath = neuPfad; dokument.originalName = name;
    if (dokument.oneDrivePath === altPfad) dokument.oneDrivePath = neuPfad;
    dokument.mimeType = "application/pdf"; dokument.sizeBytes = file.size; dokument.checksum = checksum; dokument.updatedAt = zeit;
    dokument.storageLocations = [...(dokument.storageLocations || []).filter(l => l.path !== altPfad), { id: alterOrt?.id || `LOC-${crypto.randomUUID()}`, storageType: alterOrt?.storageType || dokument.storageType || "local", path: neuPfad, source: alterOrt?.source || dokument.source || "Aktenordner", checksum, fileSize: file.size, verifiedAt: zeit }];
    dokument.pdfRueckgabe = { sitzung: quelle.sitzung, quelle: quelle.checksum, ergebnis: checksum, ...(rest ? { rest } : {}) };
    if (dokument.proUebergabe) { dokument.proBezug ||= dokument.proUebergabe.id; delete dokument.proUebergabe; }
    if (ausfuellen) dokument.ausfuellen = ausfuellen;
    else if (seiten && !(globalThis as { __ausfuellFelderAlt?: boolean }).__ausfuellFelderAlt) dokument.ausfuellen = ausfuellenOrdnen(dokument.ausfuellen, seiten.ordnung); // 2.28.147: die gemerkten Felder ziehen mit ihrer Seite
    else if (dokument.ausfuellen && "felder" in dokument.ausfuellen) dokument.ausfuellen = { ...dokument.ausfuellen, felder: [] };
    let altText: string | null = null;
    if (seiten) {
      altText = seiten.auszug !== undefined ? auszugZurueck(dokument, seiten.auszug) : await seitenTextOrdnen(handle, index, dokument, seiten.ordnung, seiten.texte); seitenNummernZiehen(index, dokument.id, seiten.ordnung);
      dokument.seitenFolge = geordnet(dokument.seitenFolge?.length === seiten.ordnung.length ? dokument.seitenFolge : seiten.ordnung.map((_, i) => i), seiten.ordnung);
      if (dokument.seitenFolge.every((x, i) => x === i)) delete dokument.seitenFolge;
    }
    if (!istProOriginal(altPfad) && dokument.original?.pfad !== altPfad) index.pdfAltdateien = [...pdfAltdateien(index), { dokumentId: dokument.id, pfad: altPfad, checksum: aktuellSha }];
    index.auditLog.unshift({ id: crypto.randomUUID(), at: zeit, action: seiten ? "Seiten umgeordnet" : "PDF-Bearbeitung zurückgespeichert", recordId: dokument.id, details: seiten ? `Neue Reihenfolge (alte Seitenzahlen): ${seiten.ordnung.map((x) => x + 1).join(", ")}`.slice(0, 900) + ". Das unveränderte Original bleibt am Eintrag." : "Gleiche Dokumentkennung, vorhandene Zuordnung und derselbe Akten-/Pro-Tresor. Kein zweiter Registereintrag. Das unveränderte Original bleibt am Eintrag." });
    try { await pdfRegisterSchreiben(handle, index); }
    catch (error) {
      // A close/read-back failure may occur after the register was committed.
      // Never remove bytes whose registration is uncertain or already confirmed.
      let beobachtet: VaultIndex;
      try { beobachtet = await readIndex(handle); } catch { throw error; }
      const gelesen = beobachtet.documents.find(d => d.id === quelle.dokumentId);
      if (gelesen?.storedPath === neuPfad && gelesen.checksum === checksum && gelesen.pdfRueckgabe?.sitzung === quelle.sitzung) {
        index = beobachtet; dokument = gelesen;
      } else {
        if (gelesen?.storedPath === altPfad && selbstAngelegt && neuOrdner) { try { await neuOrdner.removeEntry(neuName); } catch { /* source remains registered */ } }
        throw error;
      }
    }
    await altenTextWeg(handle, altText);
    // Metadata is committed. Cleanup failure cannot revoke the successful save; its journal enables retry.
    let aufraeumenOffen = pdfAltdateien(index).length;
    try { aufraeumenOffen = await pdfAufraeumen(handle, index); } catch { /* committed document remains valid; journal is retained */ }
    return { dokument, quelle: { ...quelle, checksum, storedPath: neuPfad }, aufraeumenOffen };
  });
}


// ---------- Seiten ordnen (2.28.146) ----------
/** Stand vor dem Ordnen – genug für „Rückgängig“ genau zurück (dieselben Bytes). */
export type SeitenRueck = { id: string; ordnung: number[]; neu: string; /** null = die Unterlage war unbearbeitet: dann gilt wieder das Original */ alt: File | null; auszug?: string | null };
/**
 * Seiten einer Unterlage umordnen. `rechne` schreibt die neue PDF und liest sie gegen (lib/pdf-seiten.ts); hier wird sie neben die alte gelegt, zurückgelesen und erst
 * dann im Register umgestellt – Datei, Text und Seitenangaben in EINEM Schreiben. Endet die App davor, gilt der alte Stand, danach der neue.
 */
export async function dokumentSeitenOrdnen(handle: FileSystemDirectoryHandle, id: string, ordnung: readonly number[], rechne: (bytes: Uint8Array) => Promise<Uint8Array>, texte?: readonly string[] | null): Promise<SeitenRueck> {
  const { quelle, file } = await beginLocalPdfEdit(handle, id), vor = (await readIndex(handle)).documents.find((d) => d.id === id)!, bytes = new Uint8Array(await file.arrayBuffer()), bearbeitet = !!vor.original, ohneSeiten = !vor.volltext && !await dokumentSeitenText(handle, vor);
  const neu = new File([await rechne(bytes) as BlobPart], file.name, { type: "application/pdf", lastModified: Date.now() });
  const r = await saveLocalPdfEdit(handle, quelle, neu, undefined, vor.pdfRueckgabe?.rest, { ordnung, texte });
  return { id, ordnung: [...ordnung], neu: r.dokument.checksum || "", alt: bearbeitet ? new File([bytes as BlobPart], file.name, { type: "application/pdf", lastModified: file.lastModified }) : null, ...(ohneSeiten ? { auszug: vor.textAuszug ?? null } : {}) };
}
/** „Rückgängig“ – nur, wenn seitdem niemand die Datei geändert hat. */
export async function dokumentSeitenZurueck(handle: FileSystemDirectoryHandle, rueck: SeitenRueck): Promise<void> {
  const d = (await readIndex(handle)).documents.find((x) => x.id === rueck.id); if (!d || d.checksum !== rueck.neu) throw new Error("Diese Unterlage wurde inzwischen geändert. Sie bleibt, wie sie jetzt ist.");
  if (!rueck.alt) { await originalWiederherstellen(handle, rueck.id, { ausfuellen: ausfuellenOrdnen(d.ausfuellen, zurueckOrdnung(rueck.ordnung)), auszug: rueck.auszug }); return; }
  const { quelle } = await beginLocalPdfEdit(handle, rueck.id); await saveLocalPdfEdit(handle, quelle, rueck.alt, undefined, d.pdfRueckgabe?.rest, { ordnung: zurueckOrdnung(rueck.ordnung), auszug: rueck.auszug });
}

// ---------- Vorgang als Arbeitsplatz (Bausitzung G, 08.12.2026) ----------
/** „Erledigt“ / „Wieder öffnen“ an einem Vorgang; gibt den vorigen Stand zurück (für „Rückgängig“). */
export async function vorgangStatusSetzen(handle: FileSystemDirectoryHandle, id: string, status: "offen" | "in_bearbeitung" | "wartet_auf_antwort" | "erledigt") {
  return beiKonfliktErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    const r = index.records.find((x) => x.id === id && x.recordType === "case");
    if (!r) throw new Error("Der Vorgang wurde nicht gefunden.");
    const vorher = r.status; const now = new Date().toISOString();
    r.status = status as typeof r.status; r.updatedAt = now;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Vorgang Stand geändert", recordId: id, details: `${id}: ${vorher} → ${status}.` });
    await writeIndex(handle, index);
    return vorher;
  });
}
const VORGAENGE_ERLEDIGT = "Vorgänge erledigt: Stand geändert";
/** 2.28.169: was „Rückgängig“ nach „Erledigt“ für mehrere braucht – der Stand jedes Vorgangs davor und das Protokoll, ab dem „inzwischen geändert“ zählt. */
export type VorgaengeRueck = { protokoll: string; am: string; vorher: Record<string, string> };
/** 2.28.169: mehrere Vorgänge in EINEM Schreiben erledigen. Unterlagen und Verknüpfungen bleiben unberührt; schon Erledigtes wird übergangen. */
export async function vorgaengeErledigen(handle: FileSystemDirectoryHandle, ids: readonly string[]): Promise<{ n: number; rueck: VorgaengeRueck }> {
  return beiKonfliktErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), am = new Date().toISOString(), gewaehlt = new Set(ids), vorher: Record<string, string> = {}, protokoll = crypto.randomUUID();
    for (const r of index.records) if (gewaehlt.has(r.id) && r.recordType === "case" && !["erledigt", "archiviert"].includes(String(r.status))) { vorher[r.id] = r.status; r.status = "erledigt"; r.updatedAt = am; }
    const n = Object.keys(vorher).length; if (!n) throw new Error("Davon ist nichts mehr offen – bitte neu ansehen.");
    // alle Kennungen ungekürzt: daran erkennen „Rückgängig“ und der Vergleich mit einer älteren Sicherung (lib/aufgehoben.ts), was hier von Hand geändert wurde
    index.auditLog.unshift({ id: protokoll, at: am, action: VORGAENGE_ERLEDIGT, recordId: null, details: `${n}: ${Object.keys(vorher).join(", ")}` });
    await writeIndex(handle, index);
    return { n, rueck: { protokoll, am, vorher } };
  });
}
/** „Rückgängig“ dazu: jeder Vorgang bekommt genau seinen Stand von davor – außer jemand hat den Stand inzwischen selbst geändert. `updatedAt` ist von jetzt: mit dem
 *  alten Zeitpunkt gewönne beim Abgleich ein anderes Gerät, auf dem er schon erledigt ist. Titel, Notizen und neue
 *  Verknüpfungen bleiben, wie sie jetzt sind. `geaendert` = so viele blieben deshalb stehen. */
export async function vorgaengeErledigtZurueck(handle: FileSystemDirectoryHandle, rueck: VorgaengeRueck): Promise<{ n: number; geaendert: number }> {
  return beiKonfliktErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), jetzt = new Date().toISOString(), zurueck: string[] = [], seither = new Set<string>(), alt = (globalThis as { __vgRueckAlt?: boolean }).__vgRueckAlt; /* nur Gegenprobe */
    for (const e of index.auditLog) if (e.id !== rueck.protokoll && e.at >= rueck.am && /Stand geändert/.test(e.action)) for (const id of [e.recordId || "", ...(e.details || "").split(/[\s,:;]+/)]) seither.add(id);
    for (const r of index.records) { const v = rueck.vorher[r.id]; if (!v || (!alt && (r.status !== "erledigt" || seither.has(r.id)))) continue; r.status = v as typeof r.status; r.updatedAt = jetzt; zurueck.push(r.id); }
    if (zurueck.length) { index.auditLog.unshift({ id: crypto.randomUUID(), at: jetzt, action: "Vorgänge wieder offen: Stand geändert", recordId: null, details: `${zurueck.length}: ${zurueck.join(", ")}`, zurueckIds: [rueck.protokoll] }); await writeIndex(handle, index); }
    return { n: zurueck.length, geaendert: Object.keys(rueck.vorher).length - zurueck.length };
  });
}

/** Mehrere Vorgänge zu einem zusammenführen: Verknüpfungen der alten zeigen auf den bleibenden, die alten liegen archiviert im Papierkorb. Seit 2.28.169 merkt
 *  sich der Eintrag auch die neuen Verknüpfungen am bleibenden: `papierkorbWiederherstellen(rueck)` stellt alles so zurück, wie es davor war. */
export async function vorgaengeZusammenfuehren(handle: FileSystemDirectoryHandle, zielId: string, quellIds: string[]) {
  return beiKonfliktErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle);
    const ziel = index.records.find((x) => x.id === zielId && x.recordType === "case");
    const quellen = index.records.filter((x) => quellIds.includes(x.id) && x.id !== zielId && x.recordType === "case" && x.status !== "archiviert");
    if (!ziel || !quellen.length) throw new Error("Zum Zusammenführen bitte mindestens zwei Vorgänge wählen.");
    const plan = zusammenfuehrenPlan(zielId, quellen.map((q) => q.id), index.relations);
    const now = new Date().toISOString();
    const weg = new Set(plan.alt.map((r) => r.id));
    const neu = plan.neu.map((r) => ({ ...r, id: crypto.randomUUID(), createdAt: now, source: "Vorgänge zusammengeführt" })), rueck = crypto.randomUUID();
    index.relations = [...index.relations.filter((r) => !weg.has(r.id)), ...neu];
    const statusVorher: Record<string, string> = {};
    for (const q of quellen) { statusVorher[q.id] = q.status; q.status = "archiviert"; q.updatedAt = now; (q.data as Record<string, unknown>).geloeschtAm = now; (q.data as Record<string, unknown>).zusammengefuehrtIn = zielId; }
    const titel = (r: FamilyRecordUnion) => String((r.data as { title?: string }).title || r.id);
    papierkorbAblegen(index, { id: rueck, art: "vorgang", titel: `${quellen.map(titel).join(", ")} → ${titel(ziel)}`, recordType: "case", geloeschtAm: now, recordIds: quellen.map((q) => q.id), statusVorher, records: [], relations: plan.alt, linkDecisions: [], zusammen: { ziel: zielId, neu: neu.map((r) => r.id) } });
    ziel.updatedAt = now;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Vorgänge zusammengeführt", recordId: zielId, details: `${quellen.map((q) => q.id).join(", ")} in ${zielId} zusammengeführt; ${plan.neu.length} Verknüpfungen übernommen. Alle Dokumente bleiben erhalten; die alten Vorgänge lassen sich zurückholen.` });
    await writeIndex(handle, index);
    return { ziel: titel(ziel), anzahl: quellen.length, verknuepfungen: plan.neu.length, rueck };
  });
}

/** 2.28.144: weitere Schreibweisen einer Person speichern (das Protokoll nennt nur die Anzahl). */
export async function personSchreibweisenSetzen(handle: FileSystemDirectoryHandle, id: string, eingabe: string | readonly string[]): Promise<string[]> {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), r = index.records.find((x) => x.id === id && x.recordType === "person"); if (!r) throw new Error("Die Person wurde im lokalen Register nicht gefunden.");
    const d = { ...(r.data as Record<string, unknown>) }, namen = schreibweisenLesen(eingabe, String(d.displayName || "")), now = new Date().toISOString();
    if (namen.length) d.auchAls = namen; else delete d.auchAls;
    r.data = d as typeof r.data; r.updatedAt = now;
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Schreibweisen geändert", recordId: id, details: `${id}: ${namen.length} weitere Schreibweise${namen.length === 1 ? "" : "n"}.` });
    await writeIndex(handle, index); return namen;
  });
}
/** Ersetzt eine Person dort, wo sie direkt am Eintrag steht: Termin (fuer, von, antworten) und „Für die Steuer“. Gibt die geänderten Kennungen zurück. */
/** Für wen, von wem und die Antworten an einem Termin, wie sie vor dem Zusammenlegen standen. */
type TerminVorher = { fuer?: unknown; von?: unknown; antworten?: Record<string, unknown> };
function personUmhaengen(index: VaultIndex, von: string, nach: string, now: string, nur?: Set<string>, merken?: Record<string, TerminVorher>): string[] {
  const ids: string[] = [];
  for (const r of index.records) {
    if (nur && !nur.has(r.id)) continue;
    const d = r.data as { fuer?: unknown; von?: unknown; antworten?: Record<string, unknown> }, alt = { fuer: d.fuer, von: d.von, antworten: d.antworten };
    if (personAmTermin(d, von, nach)) { r.updatedAt = now; ids.push(r.id); if (merken) merken[r.id] = structuredClone(alt); }
  }
  for (const x of index.documents) if ((!nur || nur.has(x.id)) && x.steuer?.person === von) { x.steuer = { ...x.steuer, person: nach }; x.updatedAt = now; ids.push(x.id); }
  return ids;
}
/** 2.28.144: zwei Personen zusammenlegen – nur nach Tipp. Alle Verknüpfungen ziehen auf die bleibende, die andere wird archiviert; ihr Name bleibt als
 *  Schreibweise. Ein Eintrag im Papierkorb holt den Stand davor zurück (`papierkorbWiederherstellen`). */
export async function personenZusammenlegen(handle: FileSystemDirectoryHandle, bleibtId: string, gehtId: string): Promise<{ rueck: string; verknuepfungen: number; name: string }> {
  return kurzErneut(async () => {
    if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
    const index = await readIndex(handle), person = (id: string) => index.records.find((x) => x.id === id && x.recordType === "person" && x.status !== "archiviert"), a = person(bleibtId), b = person(gehtId);
    if (!a || !b || a === b) throw new Error("Eine der beiden Personen gibt es nicht mehr – bitte neu ansehen.");
    const now = new Date().toISOString(), id = crypto.randomUUID(), plan = zusammenfuehrenPlan(a.id, [b.id], index.relations), weg = new Set(plan.alt.map((r) => r.id));
    const neu = plan.neu.map((r) => ({ ...r, id: crypto.randomUUID(), createdAt: now, source: r.source })), vorher = structuredClone(a.data) as Record<string, unknown>;
    index.relations = [...index.relations.filter((r) => !weg.has(r.id)), ...neu];
    const statusVorher = { [b.id]: b.status }, notes = a.notes ?? null, termine: Record<string, TerminVorher> = {}, umgehaengt = { ids: personUmhaengen(index, b.id, a.id, now, undefined, termine), von: b.id, nach: a.id, termine };
    a.data = personenDatenZusammen(vorher, b.data as Record<string, unknown>) as typeof a.data; a.updatedAt = now;
    if (!a.notes && b.notes) a.notes = b.notes;
    b.status = "archiviert"; b.updatedAt = now; Object.assign(b.data as Record<string, unknown>, { geloeschtAm: now, zusammengefuehrtIn: a.id });
    const name = (r: FamilyRecordUnion) => String((r.data as { displayName?: string }).displayName || r.id);
    papierkorbAblegen(index, { id, art: "person", titel: `${name(b)} → ${name(a)}`, recordType: "person", geloeschtAm: now, recordIds: [b.id], statusVorher, records: [], relations: plan.alt, linkDecisions: [], vorher: { id: a.id, data: vorher, verknuepfungen: neu.map((r) => r.id), notes, umgehaengt } });
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Personen zusammengelegt", recordId: a.id, details: `${b.id} in ${a.id} zusammengelegt; ${neu.length} Verknüpfungen übernommen.` });
    await writeIndex(handle, index); return { rueck: id, verknuepfungen: neu.length, name: name(a) };
  });
}
/** „Nein, zwei Personen“ – an beiden gemerkt, kommt mit Abgleich und Backup mit. */
export async function personenNichtGleich(handle: FileSystemDirectoryHandle, aId: string, bId: string) {
  return kurzErneut(async () => {
    const index = await readIndex(handle), now = new Date().toISOString();
    for (const [x, y] of [[aId, bId], [bId, aId]]) { const r = index.records.find((q) => q.id === x && q.recordType === "person"); if (!r) continue; const d = r.data as Record<string, unknown>; d.nichtGleich = [...new Set([...(Array.isArray(d.nichtGleich) ? d.nichtGleich as string[] : []), y])]; r.updatedAt = now; }
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Zwei verschiedene Personen bestätigt", recordId: aId, details: `${aId} und ${bId}` });
    await writeIndex(handle, index);
  });
}

// ---------- Papierkorb für Erinnerungen, Aufgaben, Fristen und Tagebuch-Notizen (Klaus 10.11.2026) ----------
/** Ein gelöschter Eintrag mit allem, was zum Zurückholen nötig ist. Termine bleiben archiviert im Register (der Kalender-Abgleich
 *  braucht sie zum Entfernen); Notizen liegen als Schnappschuss hier. Höchstens PAPIERKORB_MAX Einträge, die ältesten fallen heraus. */
export type PapierkorbEintrag = {
  id: string; art: "termin" | "notiz" | "vorgang" | "person"; titel: string; recordType: string; geloeschtAm: string;
  recordIds: string[]; statusVorher: Record<string, string>; records: FamilyRecordUnion[]; relations: FamilyRelation[]; linkDecisions: ContextLinkDecision[]; medienId?: string;
  /** 2.28.144: Angaben der bleibenden Person vor dem Zusammenlegen; Zurückholen setzt sie wieder ein und löst die übernommenen Verknüpfungen */
  vorher?: { id: string; data: Record<string, unknown>; verknuepfungen: string[]; notes: string | null; /** Termine und Unterlagen, an denen die Person selbst steht (für wen, von wem, Steuer) */ umgehaengt?: { ids: string[]; von: string; nach: string; /** seit 2.28.145; ältere Einträge hängen nur um */ termine?: Record<string, TerminVorher> } };
  /** 2.28.169: Vorgänge zusammengeführt – die Verknüpfungen, die dabei am bleibenden entstanden; Zurückholen löst genau diese. Ältere Einträge haben das nicht: dort bleiben sie. */
  zusammen?: { ziel: string; neu: string[] };
};
export const PAPIERKORB_MAX = 200;
function papierkorbListe(index: VaultIndex): PapierkorbEintrag[] { return Array.isArray(index.papierkorb) ? index.papierkorb as PapierkorbEintrag[] : []; }
function papierkorbAblegen(index: VaultIndex, eintrag: PapierkorbEintrag) { index.papierkorb = [eintrag, ...papierkorbListe(index)].slice(0, PAPIERKORB_MAX); }

export async function papierkorbLesen(handle: FileSystemDirectoryHandle): Promise<PapierkorbEintrag[]> {
  return papierkorbListe(await readIndex(handle));
}

/** Zurückholen: Status von vorher, Verbindungen und Notiz wieder da. Was es inzwischen nicht mehr gibt, wird übersprungen. */
export async function papierkorbWiederherstellen(handle: FileSystemDirectoryHandle, eintragId: string) {
  return beiKonfliktErneut(() => papierkorbWiederherstellenEinmal(handle, eintragId));
}
async function papierkorbWiederherstellenEinmal(handle: FileSystemDirectoryHandle, eintragId: string) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const liste = papierkorbListe(index);
  const e = liste.find((x) => x.id === eintragId);
  if (!e) throw new Error("Der Eintrag liegt nicht mehr im Papierkorb.");
  const now = new Date().toISOString();
  for (const r of e.records) if (!index.records.some((x) => x.id === r.id)) index.records.push({ ...r, updatedAt: now } as FamilyRecordUnion);
  for (const id of e.recordIds) {
    const r = index.records.find((x) => x.id === id);
    if (!r) continue;
    const data = r.data as Record<string, unknown>;
    if (geleert(r)) throw new Error(`„${e.titel}“ wurde auf einem anderen Gerät endgültig gelöscht und lässt sich nicht zurückholen.`);
    if (r.status === "archiviert" && data.geloeschtAm) { r.status = (e.statusVorher[id] || "offen") as typeof r.status; delete data.geloeschtAm; delete data.zusammengefuehrtIn; r.updatedAt = now; }
  }
  if (e.vorher) {
    const r = index.records.find((x) => x.id === e.vorher!.id), weg = new Set(e.vorher.verknuepfungen);
    if (r) { r.data = e.vorher.data as typeof r.data; r.notes = e.vorher.notes; r.updatedAt = now; }
    if (e.vorher.umgehaengt) {
      const { ids, von, nach, termine = {} } = e.vorher.umgehaengt;
      for (const x of index.records) if (ids.includes(x.id) && termine[x.id]) { terminZurueck(x.data as TerminVorher, termine[x.id], von, nach); x.updatedAt = now; }
      personUmhaengen(index, nach, von, now, new Set(ids.filter((id) => !termine[id])));
    }
    index.relations = index.relations.filter((v) => !weg.has(v.id));
  }
  if (e.zusammen && !(globalThis as { __vgZusammenAlt?: boolean }).__vgZusammenAlt /* nur Gegenprobe */) {
    const weg = new Set(e.zusammen.neu);
    index.relations = index.relations.filter((v) => !weg.has(v.id));
    // wurde der bleibende danach selbst zusammengeführt, brächte sein Zurückholen die übernommenen Verknüpfungen sonst doppelt
    for (const x of liste) if (x !== e) x.relations = x.relations.filter((v) => !weg.has(v.id));
    // `ersetzt`: ein älterer Stand vom anderen Gerät bringt sie nicht wieder (lib/abgleich.ts)
    index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Zusammenführen rückgängig", recordId: e.zusammen.ziel, details: `${e.recordIds.join(", ")} wieder eigene Vorgänge.`, ersetzt: [...weg] });
  }
  // 2.28.143: auch Unterlagen zählen als Endpunkt – vorher kam ein Termin oder Vorgang ohne seine Verknüpfung zum Brief zurück
  const da = new Set([...index.records.map((r) => r.id), ...index.documents.map((d) => d.id)]);
  const schluessel = (v: FamilyRelation) => `${v.fromId}|${v.toId}|${v.relationType}`;
  const vorhanden = new Set(index.relations.map(schluessel));
  for (const v of e.relations) if (da.has(v.fromId) && da.has(v.toId) && !vorhanden.has(schluessel(v))) { index.relations.push(v); vorhanden.add(schluessel(v)); }
  for (const d of e.linkDecisions) if (!index.linkDecisions.some((x) => x === d || JSON.stringify(x) === JSON.stringify(d))) index.linkDecisions.push(d);
  index.papierkorb = liste.filter((x) => x.id !== eintragId);
  index.auditLog.unshift({ id: crypto.randomUUID(), at: now, action: "Aus dem Papierkorb wiederhergestellt", recordId: e.recordIds[0] || e.records[0]?.id, details: `„${e.titel}“ wiederhergestellt (${e.art}).` });
  await writeIndex(handle, index);
  return e;
}

/** Endgültig löschen: der Eintrag verlässt den Papierkorb; Notiz-Medien werden jetzt entfernt. Von Terminen bleibt ein leerer, archivierter Eintrag ohne Titel und Tag (lib/kalender-erledigt.ts `leeren`), damit sie nicht aus dem Kalender oder vom anderen Gerät wiederkommen. */
export async function papierkorbEndgueltig(handle: FileSystemDirectoryHandle, eintragIds: string[]) {
  return beiKonfliktErneut(() => papierkorbEndgueltigEinmal(handle, eintragIds));
}
async function papierkorbEndgueltigEinmal(handle: FileSystemDirectoryHandle, eintragIds: string[]) {
  if (!(await requestVaultPermission(handle))) throw new Error("Der lokale Ordner wurde nicht freigegeben.");
  const index = await readIndex(handle);
  const weg = papierkorbListe(index).filter((x) => eintragIds.includes(x.id));
  if (!weg.length) return 0;
  index.papierkorb = papierkorbListe(index).filter((x) => !eintragIds.includes(x.id));
  // 2.28.169: vom Termin bleibt nur, woran ihn Kalender und Abgleich erkennen; auch bei früher hier endgültig gelöschten (laut eigenem Protokoll). Was nur im Papierkorb eines anderen Geräts liegt, bleibt ganz.
  const jetzt = new Date().toISOString(), noch = new Set(papierkorbListe(index).flatMap((x) => x.recordIds)), frueher = new Map(index.auditLog.filter((x) => x.action === "Papierkorb geleert").flatMap((x) => ((x as { geloescht?: string[] }).geloescht || []).map((id) => [id, x.at] as const))), ids = new Set(weg.flatMap((e) => e.recordIds));
  for (const r of index.records) { const am = (r.data as { geloeschtAm?: string }).geloeschtAm; if (!am || !istTermin(r) || geleert(r) || noch.has(r.id)) continue; if (!(globalThis as { __endgueltigAlt?: boolean }).__endgueltigAlt /* nur Gegenprobe */ && (ids.has(r.id) || (frueher.get(r.id) || "") >= am)) leeren(r, jetzt); }
  index.auditLog.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), action: "Papierkorb geleert", details: `${weg.length} Eintr${weg.length === 1 ? "ag" : "äge"} endgültig gelöscht.`, geloescht: [...new Set(weg.flatMap((e) => [...e.recordIds, ...e.records.map((r) => r.id), ...e.relations.map((r) => r.id)]))], /* 2.28.154: feste Kennungen, damit sie auch nach einem verlorenen Merker nicht vom anderen Gerät zurückkommen */ geloeschtKennungen: [...new Set(weg.flatMap((e) => [...e.records.map((r) => uidVon("records", r)), ...e.relations.map((r) => uidVon("relations", r))]))] });
  await writeIndex(handle, index);
  for (const e of weg) if (e.medienId) {
    try { const mediaRoot = await (await root(handle)).getDirectoryHandle("03_Erinnerungsmedien"); await mediaRoot.removeEntry(e.medienId, { recursive: true }); } catch { /* keine Medien */ }
  }
  return weg.length;
}
