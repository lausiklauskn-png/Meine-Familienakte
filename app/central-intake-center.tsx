import { BetraegeFeld, betraegeAusZeilen, betraegeGeaendert, betragZeilen, type BetragZeile } from "./betraege-feld";
import { betraegeGleich, type Betrag } from "../lib/betraege";
import { datumFormat } from "@/lib/datum-format";
import { UI_HELP } from "../lib/ui-help";
import { eingangTitel } from "../lib/eingang-titel";
import { InfoPopover, InfoZeile } from "./ui-controls";
import { AuswahlKaestchen, AuswahlLeiste } from "./auswahl-leiste";
import { sammelFristBefund, sammelLage } from "./sammel-ablage";
import { fristBestaetigenOeffnen } from "./fristen-bestaetigen";

import { Camera, CheckCircle2, ChevronDown, ChevronRight, Eye, Info, Trash2, Cloud, FileText, Folder, FolderSearch, Mail, PenLine, RefreshCw, Undo2, Upload, FolderInput, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { EingangKacheln, type EingangKachel } from "./eingang-kacheln";
import { AktionsLeiste } from "./aktions-leiste";
import {
  centralIntakeDisplayTitle,
  type CentralIntakeQueueItem,
  type CentralIntakeStatus,
} from "@/lib/central-intake";
import type { DocumentIntakeSource } from "@/lib/document-intake";
import { gleichZumZiel } from "./sprung";
import { KlappLeiste } from "./klapp";
import { ORGANIZER_QUELLE } from "../lib/organizer-uebernahme";
import { ANNAHME_QUELLE, herkunftSatz, rueckwegMoeglich } from "../lib/akte-annahme";
import { mailOeffnen, postfachDa } from "./postfach";
import { aehnlichInAkte, type AktenEintrag, type Aehnlich } from "../lib/aehnlich-in-akte";
import { eingangDokument, type BestandsDokument } from "../lib/eingang-bestand";
import { befundOffen, type EingangBefund } from "../lib/eingang-befund";
import { titelSchlecht } from "../stapel-werkzeug/ki-einordnen";
const ZEILEN_SCHLUESSEL = "familienakte-eingang-zeilen-v1";
/** Gerätetest 03.12.2026 Punkt 7: alle Kästen der Eingangszentrale einklappbar; ab Werk offen nur „Eingänge prüfen“. Ein Sprung öffnet sein Ziel (umgebungOeffnen). */
const EINGANG_ZU = ["neu", "email", "cloud"];

type QueueFilter = "alle" | "bereit" | "pruefen" | "zurueck";
const FILTER_STATUS: Record<Exclude<QueueFilter, "alle">, CentralIntakeStatus> = { bereit: "Bereit zur Übernahme", pruefen: "Prüfung erforderlich", zurueck: "Zurückgestellt" };
const istErledigt = (item: CentralIntakeQueueItem) => item.status === "Übernommen" || item.status === "Nicht übernommen";
/** Alte Einträge tragen das Datum noch als JJJJ-MM-TT; angezeigt wird TT.MM.JJJJ. */
const deutsch = (text: string) => text.replace(/\b(20\d{2})-(\d{2})-(\d{2})\b/g, "$3.$2.$1");

const statusClass: Record<CentralIntakeStatus, string> = {
  "Neu": "neutral",
  "Analyse läuft": "warning",
  "Prüfung erforderlich": "warning",
  "Bereit zur Übernahme": "success",
  "Übernommen": "success",
  "Zurückgestellt": "neutral",
  "Nicht übernommen": "neutral",
};

const fmtBytes = (value: number) => value < 1024 * 1024
  ? `${Math.max(1, Math.round(value / 1024))} KB`
  : `${(value / 1024 / 1024).toFixed(1)} MB`;

const BEFUND_WORT: Record<EingangBefund["art"], string> = { verwechselt: "Anderer Brief?", fehlt: "Fehlt?", gleich: "unter neuem Eintrag in der Akte", geloescht: "endgültig gelöscht", fremd: "aus einer anderen Akte" };
const tagVon = (iso: string) => /^\d{4}-\d{2}-\d{2}/.test(iso) ? new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }) : "";
const NOCHMAL = "Bitte im Datei-Organizer noch einmal übergeben – er wird dann als eigene Unterlage abgelegt.";
function befundSatz(b: EingangBefund, holbar: boolean) {
  switch (b.art) {
    case "verwechselt": return <><b>Vermutlich nicht abgelegt.</b> Die Akte hielt diesen Brief für „{b.titel}“. {b.unklar ? "Die Zahlen darin sind nicht alle gleich oder fehlen – bitte vergleichen." : "Datum, Kennzeichen oder Nummern sind aber andere."}{b.jetzt ? ` Sie heißt seitdem „${b.jetzt}“.` : ""} {holbar ? "„Diesen Brief jetzt ablegen“ holt ihn aus deiner Übergabe im Pro-Tresor." : NOCHMAL}{b.quelle ? ` Er stammt aus „${b.quelle}“.` : ""}</>;
    case "fehlt": return <><b>Fehlt in der Akte.</b> {tagVon(b.am) ? `Am ${tagVon(b.am)} abgelegt, ` : "Hier abgelegt, "}jetzt nicht mehr da, und im Protokoll steht keine Löschung. {holbar ? "„Diesen Brief jetzt ablegen“ holt ihn aus deiner Übergabe im Pro-Tresor." : NOCHMAL}</>;
    case "gleich": return <>Aus einer früheren Übergabe. {b.sicher ? "Dieselbe Datei" : "Vermutlich derselbe Brief"} liegt als „{b.titel}“ in der Akte.</>;
    case "geloescht": return <>{tagVon(b.am) ? `Am ${tagVon(b.am)}` : "Früher"} endgültig gelöscht (Papierkorb geleert). Soll sie wieder in die Akte, gib die Datei noch einmal in den Eingang. „Löschen“ nimmt nur diese Zeile weg.</>;
    default: return <>Aus einer früheren oder anderen Akte auf diesem Gerät. In dieser Akte war die Unterlage nie. Soll sie hinein, gib die Datei noch einmal in den Eingang. „Löschen“ nimmt nur diese Zeile weg.</>;
  }
}

export function CentralIntakeCenter({
  queue,
  storageReady,
  oneDriveConnected,
  inboxFolderName,
  busy,
  checkedAt,
  onFiles,
  onStartDocumentScan,
  onScanQueued,
  onScanForm,
  onOrganizer,
  onSelectInbox,
  onScanInbox,
  onScanOneDrive,
  onReview,
  onExtractAttachments,
  onToggle,
  onAlleSetzen,
  onSetStatus,
  onSammelAblegen,
  onLoeschen, akte = [], onAnsehen, onBeideBehalten,
  onKi,
  onKiMehrere,
  onKiSortieren, onBesserBenennen, angefangen = [], onWeitermachen, onVerwerfen,
  grenzeBytes = Infinity,
  onGo,
  bestand = null, befunde, befundZeigen = 0, onNachholen, onDerselbe, onAngabenZurueck, onNeuAblegen, onUebernommeneWeg, onStapelZurueck, onAngaben, angabenWahl,
}: {
  /** 2.28.121 B Punkt 10: Titel/Bereich/Person/Vorgang in einem schmalen Feld an der Zeile (wartende Eingänge). */
  onAngaben?: (id: string, a: { titel: string; bereich: string; personId: string; vorgangId: string; betraege?: Betrag[] }) => void;
  angabenWahl?: { bereiche: string[]; personen: Array<{ id: string; name: string }>; vorgaenge: Array<{ id: string; name: string }> };
  queue: CentralIntakeQueueItem[];
  storageReady: boolean;
  oneDriveConnected: boolean;
  inboxFolderName: string;
  busy: boolean;
  checkedAt: string | null;
  onFiles: (files: File[], source: DocumentIntakeSource) => void;
  onStartDocumentScan: (files: File[]) => void;
  onScanQueued: (ids: string[]) => void;
  onSelectInbox: () => void;
  onScanInbox: () => void;
  /** Formular scannen und gleich ausfüllen (Klaus 2026-10-31, Frage 1 aus Sitzung F). */
  onScanForm?: () => void;
  /** Stapel direkt übernehmen (Klaus 2026-11-01): viele Fotos/Scans, Blatt finden und gerade ziehen, später einordnen. */
  /** B5 (10.12.2026): Kachel „Datei-Organizer / Stapel prüfen“ öffnet den Organizer in der Akte. */
  onOrganizer?: () => void;
  onScanOneDrive: () => void;
  /** Prüfdialog öffnen; mit frist = true ist die erkannte Frist darin schon angehakt („Als Frist übernehmen“). */
  onReview: (id: string, frist?: boolean) => void;
  onExtractAttachments: (id: string) => void;
  onToggle: (id: string) => void;
  /** 2.28.122: „Alle“ setzt fest (an/aus) statt umzuschalten – zwei schnelle Tipps hoben sich vorher gegenseitig auf. */
  onAlleSetzen?: (ids: string[], wert: boolean) => void;
  onSetStatus: (ids: string[], status: CentralIntakeStatus) => void;
  /** Sammelbestätigung (2.28.39): angehakte Eingänge so ablegen wie „Geprüft lokal speichern“; fristIds = „Frist anlegen“ angehakt. */
  onSammelAblegen?: (ids: string[], fristIds: string[], fortschritt: (fertig: number) => void) => Promise<{ abgelegt: number; fehler: string[] }>;
  /** Noch nicht abgelegte Eingänge aus der Warteschlange entfernen (nach Rückfrage beim Aufrufer). */
  onLoeschen?: (ids: string[]) => Promise<boolean>;
  /** Punkt 12 (03.12.2026): Unterlagen der Akte für „ähnlich wie … in der Akte“, ansehen und „Beide behalten“. */
  akte?: AktenEintrag[]; onAnsehen?: (docId: string) => void; onBeideBehalten?: (itemId: string, docId: string) => void;
  /** „An KI“: Eingänge (Mail mit allen Anlagen) pseudonymisiert ins Pseudo-Fenster. */
  onKi?: (ids: string[]) => void;
  /** B10: mehrere Eingänge mit KI einordnen (Vorschläge, nichts ohne „Übernehmen“). */
  onKiMehrere?: (ids: string[]) => void;
  onKiSortieren?: (ids: string[]) => void;
  /** 2.28.115 C2: übernommene Briefe mit nichtssagendem Titel pseudonymisiert an die KI, zurück kommt „Absender – Art – Datum“ zum Bestätigen. */
  onBesserBenennen?: (ids: string[]) => void;
  /** 2.28.115 Block D: angefangene Stapel („Später weitermachen“), bleiben über einen Neustart. */
  angefangen?: Array<{ id: string; titel: string; stand: string }>;
  onWeitermachen?: (id: string) => void;
  /** Nur den gemerkten Stand verwerfen – Briefe im Eingang bleiben. */
  onVerwerfen?: (id: string) => void;
  /** Sichere Dateigröße dieses Geräts; darüber nur einzeln (Verkleinern). */
  grenzeBytes?: number;
  onGo: (id: "help" | "documents" | "security" | "reminders", targetId?: string) => void;
  /** Brief 2026-12-08: Bestand der Akte (null = nicht geladen); ein „Übernommen“ zeigt den echten Bereich, Titel und ob das Dokument noch da ist. */
  bestand?: Map<string, BestandsDokument> | null;
  /** 2.28.144: was hinter „Übernommen“ wirklich steht (lib/eingang-befund.ts); befundZeigen zählt hoch, wenn die Meldung „Ansehen“ hierher springt. */
  befunde?: { je: Map<string, EingangBefund>; wieder: number }; befundZeigen?: number;
  /** Den nicht abgelegten Brief aus der eigenen Übergabe im Pro-Tresor holen und ablegen (fehlt, wo es keinen Pro-Tresor gibt). */
  onNachholen?: (id: string) => Promise<void>;
  /** Der Nutzer hat verglichen: es ist derselbe Brief – der Hinweis geht weg. */
  onDerselbe?: (id: string) => void;
  /** Titel, Bereich und Datum der verwechselten Unterlage auf vorher. */
  onAngabenZurueck?: (docId: string) => void;
  /** „Neu ablegen“: ein Übernommen, dessen Dokument fehlt, wird wieder ein offener Eingang. */
  onNeuAblegen?: (id: string) => void;
  /** „Übernommene aus der Liste nehmen“: nur die Zeilen, nie die Dokumente. */
  onUebernommeneWeg?: (ids: string[]) => void;
  /** Werkzeug „Stapel prüfen“ (Bausitzung L, 09.12.2026): Stapel trennen, Briefe einordnen und ablegen. */
  /** „Zurückholen“ an einem aufgeteilten Stapel. */
  onStapelZurueck?: (id: string) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const [offen, setOffen] = useState<Set<string>>(() => new Set());
  const [alleAuf, setAlleAuf] = useState(() => { try { return localStorage.getItem(ZEILEN_SCHLUESSEL) === "offen"; } catch { return false; } });
  const umschalten = (id: string) => setOffen((alt) => { const n = new Set(alt); if (n.has(id) || alleAuf) { n.delete(id); if (alleAuf) { setAlleAuf(false); try { localStorage.setItem(ZEILEN_SCHLUESSEL, "zu"); } catch { /* nur jetzt */ } queue.forEach((q) => q.id !== id && n.add(q.id)); } } else n.add(id); return n; });
  const alleUmschalten = () => { const n = !alleAuf; setAlleAuf(n); setOffen(new Set()); try { localStorage.setItem(ZEILEN_SCHLUESSEL, n ? "offen" : "zu"); } catch { /* nur jetzt */ } };
  // U8 (2.28.39): Zähler filtern die Liste nach Status; ein zweiter Tipp zeigt wieder alle.
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const activeQueue = queue.filter((item) => !istErledigt(item));
  // Prüfbericht K1: die Zählerkästen filtern die Liste (vorher rollten alle drei nur zur selben Liste).
  const [filter, setFilter] = useState<QueueFilter>("alle");
  // Annahme aus Private Brain Pro (04.12.2026): was von dort kommt, lässt sich für sich zeigen, sortieren und ablegen.
  const [nurBrain, setNurBrain] = useState(false);
  const ausBrain = (item: CentralIntakeQueueItem) => item.uebergabeVorschlag?.quelle === ANNAHME_QUELLE || item.proUebergabe?.quelle === "private-brain";
  const brainZahl = activeQueue.filter(ausBrain).length;
  // 2.28.144: Zeilen, die der Nutzer ansehen muss (Brief nicht abgelegt oder Unterlage verschwunden)
  const befund = (id: string) => befunde?.je.get(id) || null;
  const befundIds = queue.filter((item) => befundOffen(befund(item.id))).map((item) => item.id), verwechselt = befundIds.filter((id) => befund(id)?.art === "verwechselt").length;
  const [nurBefund, setNurBefund] = useState(false), [holt, setHolt] = useState<string | null>(null);
  const befundAn = () => { setNurBefund(true); setFilter("alle"); setNurBrain(false); gleichZumZiel("#intake-queue-list"); };
  useEffect(() => { if (befundZeigen) befundAn(); }, [befundZeigen]);
  const befundText = verwechselt && verwechselt === befundIds.length ? `${verwechselt} von ${Math.max(verwechselt, befunde?.wieder || 0)} wiedererkannten Briefen bitte ansehen?` : `${befundIds.length} ${befundIds.length === 1 ? "Zeile" : "Zeilen"} im Eingang bitte ansehen?`;
  const erledigtWeg = (item: CentralIntakeQueueItem) => istErledigt(item) && !befundOffen(befund(item.id)); // was noch anzusehen ist, bleibt stehen
  const nachStatus = nurBefund && befundIds.length ? queue.filter((item) => befundOffen(befund(item.id))) : filter === "alle" ? queue : queue.filter((item) => item.status === FILTER_STATUS[filter]);
  const sichtbar = nurBrain && brainZahl ? nachStatus.filter(ausBrain) : nachStatus;
  const zeigeFilter = (f: QueueFilter) => { setFilter((alt) => alt === f ? "alle" : f); gleichZumZiel("#intake-queue-list", { nurWennNoetig: true }); };
  // U8 (2.28.39): ein Zähler mit 0 ist kein Knopf (er hätte nichts zu zeigen); sonst filtert er die Liste, zweiter Tipp zeigt alle.
  const zaehler = (f: Exclude<QueueFilter, "alle">, anzahl: number, wort: string) => anzahl
    ? <button aria-pressed={filter === f} className={filter === f ? "active" : ""} data-queue-filter={f} onClick={() => zeigeFilter(f)}><strong>{anzahl}</strong><span>{wort}</span></button>
    : <div className="queue-summary-leer" data-eingang-filter-leer={f}><strong>0</strong><span>{wort}</span></div>;
  const selectedIds = activeQueue.filter((item) => item.selected).map((item) => item.id);
  // C2: nur übernommene, deren Dokument noch in der Akte ist, mit gelesenem Text und schlechtem Titel
  const schlechtBenannt = useMemo(() => !bestand ? [] : queue.filter((item) => { const d = eingangDokument(item, bestand); return d?.stand === "da" && !!item.analysis?.contentHint?.trim() && titelSchlecht(d.titel, item.file.name); }).map((item) => item.id), [queue, bestand]);
  const lage = useMemo(() => new Map(queue.map((item) => [item.id, sammelLage(item, grenzeBytes)])), [queue, grenzeBytes]);
  const aehnlich = useMemo(() => new Map(queue.map((item): [string, Aehnlich | null] => {
    if (istErledigt(item) || !item.analysis) return [item.id, null];
    const a = aehnlichInAkte({ sha256: item.analysis.checksum, pdfKennung: item.pdfKennung, absender: item.analysis.email?.sender, datum: item.analysis.date, titel: centralIntakeDisplayTitle(item.analysis) }, akte);
    return [item.id, a && !(item.aehnlichBehalten || []).includes(a.id) ? a : null];
  })), [queue, akte]);
  const ablegbarIds = selectedIds.filter((id) => lage.get(id)?.ablegbar);
  const [fristAn, setFristAn] = useState<Set<string>>(() => new Set());
  const [erklaert, setErklaert] = useState<Set<string>>(() => new Set());
  const [sammel, setSammel] = useState<{ laeuft: boolean; fertig: number; gesamt: number; text: string; fehler: string[] }>({ laeuft: false, fertig: 0, gesamt: 0, text: "", fehler: [] });
  const sammelAblegen = async () => {
    if (!onSammelAblegen || !ablegbarIds.length || sammel.laeuft) return;
    const ids = [...ablegbarIds];
    setSammel({ laeuft: true, fertig: 0, gesamt: ids.length, text: "", fehler: [] });
    try {
      const r = await onSammelAblegen(ids, ids.filter((id) => fristAn.has(id)), (fertig) => setSammel((s) => ({ ...s, fertig })));
      setSammel({ laeuft: false, fertig: r.abgelegt, gesamt: ids.length, text: r.abgelegt ? `Gespeichert ✓ ${r.abgelegt} ${r.abgelegt === 1 ? "Dokument" : "Dokumente"} abgelegt.` : "Nichts abgelegt.", fehler: r.fehler });
    } catch (error) { setSammel({ laeuft: false, fertig: 0, gesamt: ids.length, text: "", fehler: [error instanceof Error ? error.message : "Ablegen nicht möglich."] }); }
  };
  const selectedImages = activeQueue.filter((item) => item.selected && item.analysis?.fileKind === "Foto / Bild");
  const counts = useMemo(() => ({
    total: queue.length,
    review: activeQueue.filter((item) => item.status === "Prüfung erforderlich").length,
    ready: activeQueue.filter((item) => item.status === "Bereit zur Übernahme").length,
    deferred: activeQueue.filter((item) => item.status === "Zurückgestellt").length,
  }), [queue, activeQueue]);
  const lastChecked = checkedAt ? datumFormat("de-DE", { dateStyle: "short", timeStyle: "short" }).format(new Date(checkedAt)) : "noch nicht geprüft";
  const add = (files: FileList | null, source: DocumentIntakeSource) => {
    if (files?.length) onFiles(Array.from(files), source);
  };

  return <>
    {/* Klaus 10.12.2026 (Foto Handy): der alte Kopf (Symbol, Überzeile, großer Titel, Absatz, „alle“) nahm die halbe Handyhöhe.
        Jetzt wie die übrigen Seiten: eine Zeile, Erklärung hinter ⓘ. */}
    <header className="page-title kopf-flach central-intake-title" data-eingang-kopf>
      <div><Upload/></div>
      <h1><span className="kopf-text">Eingang</span><span className="kopf-frage"><InfoPopover label="Eingang erklären" text="Neue Unterlagen einfach hineinziehen, prüfen, verstehen und kontrolliert der Familienakte zuordnen."/></span></h1>
      <span className="page-title-rechts"><KlappLeiste seite="eingang" vorgabeZu={EINGANG_ZU}/></span>
    </header>

    {befundIds.length > 0 && <div className="eingang-befund" data-eingang-befund={befundIds.length}>
      <button type="button" className="button knopf-roter-faden" data-roter-faden={befundText} aria-pressed={nurBefund} onClick={() => nurBefund ? setNurBefund(false) : befundAn()} data-eingang-befund-zeigen>{nurBefund ? "Alle Zeilen zeigen" : befundText}</button>
      <InfoPopover label="Warum ansehen?" text="Manche Briefe sehen fast gleich aus, etwa Prüfbescheinigungen für zwei Autos. Die Akte hielt einen solchen Brief für einen, der schon da war, und legte ihn nicht ab. Seit 2.28.144 passiert das nicht mehr. Hier stehen die Zeilen, bei denen Datum, Kennzeichen oder Nummern nicht zusammenpassen oder fehlen. Beim Ablegen bekommt die verwechselte Unterlage ihren alten Titel zurück. Es wird nichts von selbst geändert."/>
    </div>}
    {angefangen.length > 0 && onWeitermachen && <section className="card angefangene-stapel" aria-labelledby="angefangen-titel" data-angefangene-stapel={angefangen.length}>
      <div className="card-heading"><span className="ui-heading-help"><h2 id="angefangen-titel">Angefangene Stapel</h2><InfoPopover label="Angefangene Stapel erklären" text="Mit „Später weitermachen“ in „Stapel prüfen“ gemerkt – auch nach einem Neustart. „Weitermachen“ öffnet den Stapel dort, wo du aufgehört hast. „Verwerfen“ löscht nur den gemerkten Stand; Briefe, die schon im Eingang stehen, bleiben."/></span></div>
      <ul className="angefangen-liste">{angefangen.map((a) => <li key={a.id} data-angefangen={a.id}>
        <span className="angefangen-text"><strong title={a.titel}>{a.titel}</strong><small>{a.stand}</small></span>
        <button type="button" className="button primary klein" onClick={() => onWeitermachen(a.id)} data-angefangen-weiter>Weitermachen</button>
        {onVerwerfen && <button type="button" className="text-link" onClick={() => onVerwerfen(a.id)} data-angefangen-verwerfen>Verwerfen</button>}
      </li>)}</ul>
    </section>}

    <section className="card central-intake" data-klapp="neu" aria-labelledby="central-intake-drop-title">
      <div className="card-heading"><div><span className="ui-heading-help"><h2 id="central-intake-drop-title">Neue Unterlagen erfassen</h2><InfoPopover label="Neue Unterlagen erfassen erklären" text={UI_HELP["Neue Unterlagen erfassen"]}/></span></div><button className="text-link eingang-hilfe-link" onClick={() => onGo("help")}>Hilfe <ChevronRight size={16}/></button></div>
      <input ref={inputRef} className="sr-only" type="file" multiple onChange={(event) => { add(event.target.files, "file-picker"); event.currentTarget.value = ""; }}/>
      <input ref={cameraRef} className="sr-only" type="file" accept="image/*" capture="environment" multiple onChange={(event) => { const files = event.target.files ? Array.from(event.target.files) : []; if (files.length) onStartDocumentScan(files); event.currentTarget.value = ""; }}/>
      <div className={`central-drop ${dragging ? "dragging" : ""}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); add(event.dataTransfer.files, "drag-drop"); }}>
        <Upload size={42}/><strong>Dateien hier hineinziehen</strong><span>PDF, Word, Foto, Scan, E-Mail oder mehrere Dateien gleichzeitig</span><button type="button" className="button primary" onClick={() => inputRef.current?.click()}>Datei auswählen</button>
      </div>
      <EingangKacheln kacheln={[
        { key: "foto", symbol: <Camera/>, lang: "Dokument fotografieren", kurz: "Fotografieren", klein: storageReady ? "Einen Brief fotografieren, gleich prüfen" : "Zuerst lokalen Tresor verbinden", onClick: () => storageReady ? onStartDocumentScan([]) : onGo("security"), daten: { "data-dokument-scannen": "" } },
        ...(onOrganizer ? [{ key: "organizer", symbol: <FolderSearch/>, lang: "Datei-Organizer / Stapel prüfen", kurz: "Organizer / Stapel", klein: "Ganzen Ordner oder Stapel sortieren, Bestätigtes kommt hierher", onClick: onOrganizer, disabled: busy, daten: { "data-organizer-start": "" } }] : []),
        ...(onScanForm ? [{ key: "formular", symbol: <PenLine/>, lang: "Formular scannen und ausfüllen", kurz: "Formular ausfüllen", klein: storageReady ? "Formular scannen und am Bildschirm ausfüllen" : "Zuerst lokalen Tresor verbinden", onClick: () => storageReady ? onScanForm() : onGo("security"), disabled: busy, daten: { "data-formular-scannen": "" } }] : []),
        { key: "ordner", symbol: <Folder/>, lang: inboxFolderName ? "Eingangsordner jetzt prüfen" : "Eingangsordner auswählen", kurz: inboxFolderName ? "Ordner prüfen" : "Ordner wählen", klein: inboxFolderName ? `Freigegeben: ${inboxFolderName}` : "Ordner, aus dem die Akte auf Tipp holt", onClick: inboxFolderName ? onScanInbox : onSelectInbox, disabled: busy, daten: { "data-eingangsordner": "" } },
        { key: "onedrive", symbol: <Cloud/>, lang: "OneDrive-Familienordner prüfen", kurz: "OneDrive", klein: oneDriveConnected ? `Verbunden · letzte Prüfung: ${lastChecked}` : "Noch nicht verbunden", onClick: onScanOneDrive, disabled: busy, daten: { "data-onedrive": "" } },
      ] satisfies EingangKachel[]}/>
      {busy && <div className="intake-progress" role="status"><RefreshCw className="spin"/><span>Die ausgewählten Unterlagen werden nur lesend geprüft. Originaldateien bleiben unverändert.</span></div>}
      <InfoZeile title="Keine Überwachung im Hintergrund" className="intake-info"><p>Die Familienakte überwacht weder Ordner noch Outlook dauerhaft. Eine Prüfung beginnt nur nach deinem Klick. Unbekannte Dateitypen bleiben erhalten und werden zur manuellen Prüfung vorgemerkt.</p></InfoZeile>
    </section>

    <section className="card intake-queue" data-klapp="eingaenge" aria-labelledby="intake-queue-title">
      <div className="card-heading"><div><span className="ui-heading-help"><h2 id="intake-queue-title">Eingänge prüfen</h2><InfoPopover label="Eingänge prüfen erklären" text={`${UI_HELP["Eingänge prüfen"]} Kontrollierte Übernahme: Originale werden nicht verschoben, umbenannt, überschrieben oder gelöscht. Aufgaben und Fristen entstehen erst nach deiner Bestätigung.`}/></span></div><span className="queue-total-reihe"><span className="badge neutral queue-total" data-queue-zahl>{counts.total} Eingänge · {activeQueue.length} offen</span></span></div>
      <div className="queue-summary">
        {zaehler("bereit", counts.ready, "bereit")}
        {zaehler("pruefen", counts.review, "prüfen")}
        {zaehler("zurueck", counts.deferred, "zurückgestellt")}
      </div>
      {onBesserBenennen && schlechtBenannt.length > 0 && <button type="button" className="button secondary klein queue-besser-benennen" onClick={() => onBesserBenennen(schlechtBenannt)} title="Abgelegte Briefe mit nichtssagendem Titel (z. B. „20261209 1449“, „Brief 2 von 5“): pseudonymisiert an die KI, zurück kommt „Absender – Art – Datum“ zum Bestätigen" data-eingang-besser-benennen={schlechtBenannt.length}>✦ Mit KI besser benennen ({schlechtBenannt.length})</button>}
      {brainZahl > 0 && <button type="button" className={`text-link queue-brain-filter${nurBrain ? " active" : ""}`} aria-pressed={nurBrain} onClick={() => setNurBrain((v) => !v)} data-queue-brain={nurBrain ? "an" : "aus"}>{nurBrain ? "Alle Eingänge zeigen" : `Nur aus Private Brain Pro (${brainZahl})`}</button>}
      {/* „Zeilen zuklappen“ steht als Symbol in der Auswahlzeile; nur ohne offene Eingänge (keine Auswahlzeile) als kleiner Link. */}
      {queue.length > 0 && activeQueue.length === 0 && <button type="button" className="text-link queue-alle-auf" onClick={alleUmschalten} data-eingang-alle-auf={alleAuf ? "ja" : "nein"}>{alleAuf ? "Zeilen zuklappen" : "Alle Zeilen aufklappen"}</button>}
      {filter !== "alle" && <p className="queue-filter-hinweis" data-queue-filter-an>Gezeigt: nur „{FILTER_STATUS[filter]}“ ({sichtbar.length}). <button type="button" className="text-link" onClick={() => setFilter("alle")}>Alle zeigen</button></p>}
      <AuswahlLeiste name="Eingänge" gesamt={activeQueue.length} gewaehlt={selectedIds.length}
        zusatz={<button type="button" className="icon-button queue-alle-auf" onClick={alleUmschalten} aria-label={alleAuf ? "Zeilen zuklappen" : "Alle Zeilen aufklappen"} title={alleAuf ? "Zeilen zuklappen" : "Alle Zeilen aufklappen"} aria-expanded={alleAuf} data-eingang-alle-auf={alleAuf ? "ja" : "nein"}>{alleAuf ? <ChevronsDownUp size={16} aria-hidden="true"/> : <ChevronsUpDown size={16} aria-hidden="true"/>}</button>}
        onAlle={(alle) => onAlleSetzen && !(globalThis as { __sammelAlleAlt?: boolean }).__sammelAlleAlt ? onAlleSetzen(activeQueue.map((item) => item.id), alle) : activeQueue.forEach((item) => item.selected !== alle && onToggle(item.id))}
        onErste={onAlleSetzen && !(globalThis as { __auswahlStufenAlt?: boolean }).__auswahlStufenAlt ? (n) => { const erste = sichtbar.filter((item) => !istErledigt(item)).slice(0, n).map((item) => item.id); onAlleSetzen(activeQueue.map((item) => item.id).filter((id) => !erste.includes(id)), false); onAlleSetzen(erste, true); } : undefined}
        hinweis={selectedIds.length > ablegbarIds.length ? `${selectedIds.length - ablegbarIds.length} davon bitte einzeln prüfen (✎) – sie bleiben liegen.` : "Abgelegt wird so, wie es in der Zeile steht. Unsichere sind abgewählt und werden einzeln geprüft (✎)."}
        aktionen={[
          ...(onSammelAblegen ? [{ key: "ablegen", haupt: true, kurz: sammel.laeuft ? `… ${sammel.fertig}/${sammel.gesamt}` : <><FolderInput size={16} aria-hidden="true"/> {ablegbarIds.length}</>, kurzName: sammel.laeuft ? `Wird abgelegt … ${sammel.fertig} von ${sammel.gesamt}` : `Ablegen (${ablegbarIds.length})`, disabled: sammel.laeuft,
            // Regel „Zustände“: gesperrt führt zum offenen Schritt – ohne Speicher zur Tresor-Pille, sonst zum ersten Eingang mit „Prüfen?“.
            sperre: sammel.laeuft ? null : !storageReady ? { grund: "Zuerst den Tresor einrichten – dann lässt sich ablegen.", ziel: "[data-einrichten-pille=tresor], [data-einrichten]" } : !ablegbarIds.length ? { grund: "Die angehakten Eingänge brauchen erst „Prüfen?“ – dort die Zuordnung bestätigen.", ziel: ".intake-queue-item [data-einzeln-pruefen]" } : null,
            title: "Legt die angehakten Eingänge mit den Angaben aus der Zeile ab", label: sammel.laeuft ? `Wird abgelegt … ${sammel.fertig} von ${sammel.gesamt}` : <><FolderInput size={16} aria-hidden="true"/> {ablegbarIds.length} ausgewählte ablegen</>, onClick: () => void sammelAblegen() }] : []),
          ...(selectedImages.length > 1 && selectedImages.length === selectedIds.length ? [{ key: "scan", label: "Als gemeinsames Scan-Dokument prüfen", onClick: () => onScanQueued(selectedImages.map((item) => item.id)) }] : []),
          ...(onKiSortieren ? [{ key: "kisort", label: "Mit großer KI sortieren", title: "Pseudonymisiert mit den Bereichen der Akte an eine große KI; zurück kommen Vorschläge, die du bestätigst", onClick: () => onKiSortieren(selectedIds) }] : []),
          ...(onKiMehrere ? [{ key: "kimehr", vorn: true, kurz: `✦ KI (${selectedIds.length})`, label: `✦ Mit KI bearbeiten (${selectedIds.length})`, title: "Pseudonymisiert an die KI: Bereich, Titel, Absender, Frist als Vorschlag – nichts ohne Haken und „Übernehmen“", onClick: () => onKiMehrere(selectedIds) }] : []),
          ...(onKi ? [{ key: "ki", label: "An KI", title: "Pseudonymisiert ins Pseudo-Fenster (Mails mit allen Anlagen)", onClick: () => onKi(selectedIds) }] : []),
          { key: "zurueck", label: "Zurückstellen", onClick: () => onSetStatus(selectedIds, "Zurückgestellt") },
          { key: "nicht", label: "Nicht übernehmen", onClick: () => onSetStatus(selectedIds, "Nicht übernommen") },
          ...(onLoeschen ? [{ key: "loeschen", gefahr: true, label: "Löschen", title: "Nur aus der Warteschlange; nichts Abgelegtes und kein Original wird gelöscht", onClick: () => void onLoeschen(selectedIds) }] : []),
        ]}/>
      {(sammel.text || sammel.fehler.length > 0) && <div className="sammel-meldung" role="status" data-sammel-meldung>{sammel.text && <strong data-sammel-gespeichert>{sammel.text}</strong>}{sammel.fehler.map((f) => <p className="form-error" key={f}>{f}</p>)}</div>}
      {!queue.length ? <div className="empty-state"><FileText size={34}/><strong>Noch keine neuen Eingänge</strong><span>Ziehe oben Dateien hinein oder prüfe einen bewusst ausgewählten Ordner.</span></div> : <div className="intake-queue-list" id="intake-queue-list">
        {sichtbar.map((item) => {
          const analysis = item.analysis;
          const erledigt = istErledigt(item);
          const l = lage.get(item.id);
          const fristBefund = !erledigt && l?.ablegbar ? sammelFristBefund(item) : null; const fristTag = fristBefund ? fristBefund.vorschlag || fristBefund.frueherer : null;
          const auf = alleAuf || offen.has(item.id);
          // 2.28.124: Vorschlag „Art · Absender · Datum“ statt Dateiname (lib/eingang-titel.ts); der Dateiname steht dann im Tooltip
          const eTitel = eingangTitel(item); const titelEingang = eTitel.titel || (analysis ? centralIntakeDisplayTitle(analysis) : item.file.name);
          const vomOrganizer = item.uebergabeVorschlag?.quelle === ORGANIZER_QUELLE;
          // Punkt 9: was der Datei-Organizer eingeordnet hat, heißt ehrlich so – mit seinem Vorschlag in der Zeile, damit ein Blick reicht.
          const stand = vomOrganizer && !erledigt && item.status !== "Analyse läuft" && item.status !== "Zurückgestellt" ? "vom Organizer eingeordnet" : item.status;
          // Punkt 15/16: ein „Übernommen“ zeigt Bereich und Titel des Dokuments in der Akte – oder dass es nicht mehr da ist.
          const dok = eingangDokument(item, bestand), bef = befund(item.id);
          const bereich = dok?.stand === "da" ? dok.bereich : item.angaben?.bereich ? item.angaben.bereich : vomOrganizer && item.uebergabeVorschlag?.lebensbereich ? item.uebergabeVorschlag.lebensbereich : analysis?.plan.lifeArea;
          const titel = dok && dok.stand !== "fehlt" ? dok.titel : titelEingang;
          const teilImTitel = !!item.stapelTeil && titel.includes(`Brief ${item.stapelTeil.nr} von ${item.stapelTeil.anzahl}`);
          return <article className={`intake-queue-item status-${statusClass[item.status]}${erledigt ? " erledigt" : ""}${auf ? " auf" : " zu"}${vomOrganizer ? " vom-organizer" : ""}${befundOffen(bef) ? " ansehen" : ""}`} key={item.id} id={`eingang-${item.id}`} data-eingang-auf={auf ? "ja" : "nein"}>
            <span className="queue-select">{!erledigt && <AuswahlKaestchen an={item.selected} titel={titel} onWechsel={() => onToggle(item.id)} data-queue-wahl={item.id}/>}</span>
            <div className="queue-icon">{analysis?.email ? <Mail/> : <FileText/>}</div>
            <div className="queue-copy">
              {/* Punkt 8 (03.12.2026): eine Zeile je Eingang – Titel, Art, Bereich, Größe, Stand; ein Tipp klappt auf. */}
              <button type="button" className="queue-zeile" aria-expanded={auf} onClick={() => umschalten(item.id)} data-eingang-zeile={item.id}>
                <strong className="queue-zeile-titel" data-stapel-teil={teilImTitel ? "" : undefined} title={eTitel.datei && titel === titelEingang ? `${titel} · Datei: ${eTitel.datei}` : undefined} data-eingang-datei={eTitel.datei && titel === titelEingang ? eTitel.datei : undefined}>{titel}</strong>
                {/* B8 (HS2 10.12.2026, Klaus 10.12. „Handy: kein Leerraum“): der Titel hat die Zeile für sich; Stand, Angaben und Zusatzschilder stehen in der Unterzeile. „Brief n von m“ nur, wenn es nicht schon im Titel steht. */}
                <span className="queue-zeile-unter" data-eingang-unterzeile>
                  {/* Block F + B8: Stand vorn in der Unterzeile, Schilder nie übereinander */}
                  <span className="queue-zeile-schilder" data-eingang-schilder><span data-stand={bef && befundOffen(bef) ? "rot" : undefined} data-befund={bef?.art} className={`badge ${bef ? befundOffen(bef) ? "warning" : "neutral" : dok?.stand === "fehlt" ? "warning" : vomOrganizer && stand !== item.status ? "success" : statusClass[item.status]}`} data-eingang-stand title={!item.aufgeteilt && !dok?.stand && stand === "Prüfung erforderlich" ? "Prüfung erforderlich – antippen und prüfen" : undefined}>{item.aufgeteilt ? `in ${item.aufgeteilt.teile.length} Briefe aufgeteilt` : bef ? BEFUND_WORT[bef.art] : dok?.stand === "fehlt" ? "nicht mehr in der Akte" : dok?.stand === "aussortiert" ? "aus der Akte genommen" : stand === "Prüfung erforderlich" ? "Prüfen?" : stand}</span></span>
                  <small className="queue-zeile-angaben">{analysis ? `${analysis.fileKind} · ${bereich} · ${fmtBytes(item.file.size)}` : `${fmtBytes(item.file.size)} · Analyse läuft`}{vomOrganizer && item.uebergabeVorschlag?.dokumentart ? ` · ${item.uebergabeVorschlag.dokumentart}` : ""}</small>
                  {aehnlich.get(item.id) && <span className="badge warning queue-aehnlich" data-aehnlich={item.id} title={`ähnlich wie „${aehnlich.get(item.id)!.titel}“ in der Akte`}>ähnlich wie „{aehnlich.get(item.id)!.titel}“ in der Akte</span>}
                  {!bef && item.aehnlichWie && !item.aehnlichWie.widerspruch && bestand?.has(item.aehnlichWie.id) && <span className="badge queue-aehnlich" data-aehnlich-wie={item.aehnlichWie.id} title={`ähnlich wie „${item.aehnlichWie.titel}“ in der Akte`}>ähnlich wie „{item.aehnlichWie.titel}“</span>}
                  {ausBrain(item) && <span className="badge" data-eingang-brain>aus Private Brain</span>}
                  {item.stapelTeil && !teilImTitel && <span className="badge" data-stapel-teil>Brief {item.stapelTeil.nr} von {item.stapelTeil.anzahl}</span>}
                </span>
                <ChevronDown size={16} className="queue-zeile-pfeil" aria-hidden="true"/>
              </button>
              {/* Klaus 10.12.2026 über HS2 (Eingangskarte am Handy ≤ 40 % der Höhe): sichtbar bleibt nur, was man tun muss oder was fehlt;
                  Erklärungen (sicherer Vorschlag, „Inhalt wurde gelesen“, ähnlich …, Vorschläge anderer Apps) stehen hinter ⓘ. */}
              {auf && <div className="queue-details" data-eingang-details>
                {!erledigt && onAngaben && angabenWahl && analysis && <EingangAngaben item={item} titel={titel} bereich={bereich || ""} wahl={angabenWahl} onSpeichern={(a) => onAngaben(item.id, a)}/>}
                {item.fristLesung && item.fristLesung.ids.length > 0 && item.status !== "Übernommen" && <button type="button" className="text-button frist-ankunft" onClick={() => { onGo("reminders"); fristBestaetigenOeffnen(item.fristLesung!.ids[0]); }} data-frist-ankunft={item.fristLesung.ids.length}>{item.fristLesung.ids.length === 1 ? "1 Frist erkannt" : `${item.fristLesung.ids.length} Fristen erkannt`} – bitte bestätigen ›</button>}
                {item.fristLesung && item.fristLesung.nichtPruefbar.length > 0 && <p className="frist-nicht-pruefbar" data-frist-nicht-pruefbar>Frist nicht prüfbar – bitte ansehen: kein lesbarer Text in {item.fristLesung.nichtPruefbar.join(", ")}</p>}
                {fristTag && <label className="check-row queue-frist-an" data-sammel-frist={item.id}><input type="checkbox" checked={fristAn.has(item.id)} onChange={(e) => setFristAn((alt) => { const n = new Set(alt); if (e.target.checked) n.add(item.id); else n.delete(item.id); return n; })}/><span>Frist {deutsch(fristTag)} beim Ablegen mit anlegen{fristBefund?.rot && <small className="frist-gegenlesen" data-sammel-frist-rot> · bitte gegenlesen – die zwei Lesungen stimmen nicht überein (✎ zeigt die Textstelle)</small>}</span></label>}
                {item.uebergabeVorschlag?.mail && <p className="queue-herkunft" data-eingang-herkunft={item.id}>{herkunftSatz(item.uebergabeVorschlag.mail)}{item.uebergabeVorschlag.mail.betreff ? ` · „${item.uebergabeVorschlag.mail.betreff}“` : ""}{rueckwegMoeglich(item.uebergabeVorschlag.mail) && postfachDa() && <> · <button type="button" className="text-link" onClick={() => mailOeffnen(item.uebergabeVorschlag!.mail!)} data-mail-oeffnen={item.id}>Mail öffnen ›</button></>}</p>}
                {item.error && <p className="form-error">{item.error}</p>}
                {!bef && item.aehnlichWie && bestand?.has(item.aehnlichWie.id) && <p className="queue-sammel" data-aehnlich-wie-text>{item.aehnlichWie.widerspruch ? `Ähnlicher Brief mit anderen Zahlen: „${item.aehnlichWie.titel}“. Beide liegen in der Akte.` : `Vermutlich derselbe Brief wie „${item.aehnlichWie.titel}“, nur neu getrennt. Beide liegen in der Akte, nichts wurde überschrieben.`}</p>}
                {bef && <p className={befundOffen(bef) ? "queue-warning" : "queue-sammel"} data-befund-text={bef.art}>{befundSatz(bef, !!onNachholen)}</p>}
                {!bef && dok?.stand === "fehlt" && <p className="queue-warning" data-dokument-fehlt={item.id}><b>Dokument nicht mehr in der Akte.</b> Es wurde hier übernommen, steht aber nicht (mehr) in der Bibliothek – etwa nach einem Wechsel des Arbeitsplatzes oder nach endgültigem Löschen. {item.ordnerDatei || item.file instanceof File ? "„Neu ablegen“ legt die Datei noch einmal ab" : "Die Datei selbst hebt der Eingang nach dem Ablegen nicht auf – bitte neu in den Eingang ziehen"}, „Löschen“ nimmt nur diese Zeile weg.</p>}
                {dok?.stand === "aussortiert" && <p className="queue-sammel" data-dokument-aussortiert={item.id}>Aus der Akte genommen – steht in der Bibliothek unter „Aussortiert“ und lässt sich dort zurückholen.</p>}
                {analysis && <>{!erledigt && analysis.possibleTask && <p><b>Aufgabe:</b> {analysis.possibleTask}</p>}{!erledigt && analysis.possibleDeadline && <p><b>Frist:</b> {deutsch(analysis.possibleDeadline)} <button type="button" className="text-link" data-frist-uebernehmen disabled={item.status === "Analyse läuft"} onClick={() => onReview(item.id, true)} title="Öffnet die Prüfung mit angehakter Frist; Dokument und Frist werden zusammen gespeichert und verknüpft">Als Frist übernehmen</button></p>}{!erledigt && analysis.plan.duplicateIds.length > 0 && <p className="queue-warning"><b>Mögliche Dublette:</b> vorhandenes Dokument zuerst ansehen.</p>}</>}
                <div className="queue-erklaerung" id={`eingang-erklaerung-${item.id}`} hidden={!erklaert.has(item.id)} data-eingang-erklaerung={item.id}>
                  <p className="queue-voller-titel"><b>Name:</b> {titel}</p>
                  {!erledigt && l?.grund && <p className={`queue-sammel${l.ablegbar ? "" : " einzeln"}`} data-sammel-grund={l.ablegbar ? "unsicher" : "einzeln"}>{l.grund}</p>}
                  {!erledigt && l?.sicher && <p className="queue-sammel sicher" data-sammel-grund="sicher">sicherer Vorschlag – wird mit „ablegen“ so gespeichert</p>}
                  {analysis && <><p>{analysis.contentMessage}</p>{analysis.groupHint && <p><b>Zusammenhang:</b> {analysis.groupHint}</p>}{analysis.email && <p><b>E-Mail:</b> {`${analysis.email.sender || "Absender unbekannt"}${analysis.email.sentAt && !Number.isNaN(new Date(analysis.email.sentAt).getTime()) ? ` · ${new Date(analysis.email.sentAt).toLocaleDateString("de-DE")}` : ""} · ${analysis.email.attachmentNames.length} Anlage${analysis.email.attachmentNames.length === 1 ? "" : "n"}`}</p>}</>}
                  {item.uebergabeVorschlag && <p>{item.uebergabeVorschlag.quelle === "große KI" ? "Vorschläge von KI" : `Fremde Einordnungsvorschläge aus „${item.uebergabeVorschlag.quelle}“`} sind in „Zuordnung prüfen“ verfügbar.</p>}
                  {item.uebergabeHinweis && <p>{item.uebergabeHinweis}</p>}
                  {aehnlich.get(item.id) && <p className="queue-aehnlich-block" data-aehnlich-block={item.id}>Ähnlich wie „{aehnlich.get(item.id)!.titel}“ in der Akte – {aehnlich.get(item.id)!.grund === "fassung" ? "dieselbe PDF in anderer Fassung" : "gleicher Absender, gleiches Datum, ähnlicher Titel"}.</p>}
                  {vomOrganizer && !erledigt && <p className="queue-organizer" data-organizer-zeile>Der Organizer schlägt vor: {[item.uebergabeVorschlag?.lebensbereich, item.uebergabeVorschlag?.dokumentart].filter(Boolean).join(" · ") || "ohne Angaben"}. Stimmt es, reicht „✓ ablegen“; sonst „Zuordnung prüfen“.</p>}
                </div>
              </div>}
            </div>
            {auf && <AktionsLeiste klein className="queue-actions" aktionen={[
              ...(bef && befundOffen(bef) && onNachholen ? [{ id: "nachholen", text: holt === item.id ? "Wird geholt …" : "Diesen Brief jetzt ablegen", kurz: holt === item.id ? "Holt …" : "Jetzt ablegen", art: "haupt" as const, disabled: holt === item.id, titel: "Holt den Brief aus deiner Übergabe im Pro-Tresor und legt ihn als eigene Unterlage ab", onClick: () => { setHolt(item.id); void onNachholen(item.id).finally(() => setHolt(null)); }, data: { "data-nachholen": item.id } }] : []),
              ...(bef?.art === "verwechselt" && onDerselbe ? [{ id: "derselbe", text: "Ist derselbe Brief", titel: "Verglichen: es ist derselbe Brief. Der Hinweis geht weg, abgelegt wird nichts.", art: "mehr" as const, onClick: () => onDerselbe(item.id), data: { "data-befund-derselbe": item.id } }] : []),
              ...(bef?.art === "verwechselt" && bef.jetzt && onAngabenZurueck ? [{ id: "angaben-zurueck", text: "Alten Titel zurückgeben", titel: `Die andere Unterlage heißt dann wieder „${bef.titel}“, mit altem Bereich und Datum`, art: "mehr" as const, onClick: () => onAngabenZurueck(bef.docId), data: { "data-befund-angaben": bef.docId } }] : []),
              ...(!bef && item.aehnlichWie && bestand?.has(item.aehnlichWie.id) && onAnsehen ? [{ id: "aehnlich-wie", text: "Ähnliche ansehen", titel: `„${item.aehnlichWie.titel}“ in der Akte ansehen`, symbol: <Eye size={16} aria-hidden="true"/>, art: "symbol" as const, onClick: () => onAnsehen(item.aehnlichWie!.id), data: { "data-aehnlich-wie-auge": item.aehnlichWie.id } }] : []),
              ...(bef && "docId" in bef ? [{ id: "befund-dok", text: bef.art === "verwechselt" ? "Ähnlichen Brief ansehen" : "Zur Unterlage", symbol: <ChevronRight size={16} aria-hidden="true"/>, art: "symbol" as const, onClick: () => onGo("documents", bef.docId), data: { "data-befund-dokument": bef.docId } }] : []),
              ...(dok?.stand === "fehlt" && onNeuAblegen && (item.ordnerDatei || item.file instanceof File) ? [{ id: "neu-ablegen", text: "Neu ablegen", art: "haupt" as const, onClick: () => onNeuAblegen(item.id), data: { "data-neu-ablegen": item.id } }] : []),
              ...(!erledigt ? [{ id: "pruefen", text: "Zuordnung prüfen", kurz: "Prüfen", symbol: <PenLine size={15} aria-hidden="true"/>, art: "haupt" as const, sperre: item.status === "Analyse läuft" ? { grund: "Die Datei wird noch gelesen – gleich lässt sie sich prüfen." } : null, titel: "Einzeln prüfen: alle Angaben ansehen und ändern", onClick: () => onReview(item.id), data: { "data-einzeln-pruefen": item.id } }] : []),
              ...(aehnlich.get(item.id) && onAnsehen ? [{ id: "ansehen", text: "Ähnliche ansehen", titel: `„${aehnlich.get(item.id)!.titel}“ in der Akte ansehen`, symbol: <Eye size={16} aria-hidden="true"/>, art: "symbol" as const, onClick: () => onAnsehen(aehnlich.get(item.id)!.id), data: { "data-aehnlich-auge": "" } }] : []),
              ...(aehnlich.get(item.id) && onBeideBehalten ? [{ id: "behalten", text: "Beide behalten", titel: "Beide in der Akte behalten – der Hinweis „ähnlich“ verschwindet", art: "mehr" as const, onClick: () => onBeideBehalten(item.id, aehnlich.get(item.id)!.id), data: { "data-aehnlich-behalten": "" } }] : []),
              ...(!erledigt ? [{ id: "zurueckstellen", text: "Zurückstellen", art: "mehr" as const, onClick: () => onSetStatus([item.id], "Zurückgestellt"), data: { "data-eingang-zurueckstellen": item.id } }] : []),
              ...(item.status === "Zurückgestellt" ? [{ id: "weiter", text: "Weiterbearbeiten", art: "mehr" as const, onClick: () => onSetStatus([item.id], analysis?.plan.requiresReview ? "Prüfung erforderlich" : "Bereit zur Übernahme") }] : []),
              ...(onKi ? [{ id: "ki", text: "An KI", titel: analysis?.email ? "Mail mit Text und allen Anlagen pseudonymisiert ins Pseudo-Fenster" : "Pseudonymisiert ins Pseudo-Fenster", art: "mehr" as const, onClick: () => onKi([item.id]), data: { "data-eingang-ki": item.id } }] : []),
              ...(item.aufgeteilt && onStapelZurueck ? [{ id: "zurueckholen", text: "Zurückholen", symbol: <Undo2 size={14} aria-hidden="true"/>, titel: "Aufteilen rückgängig machen: der Stapel wartet wieder als ein Eingang", art: "mehr" as const, onClick: () => onStapelZurueck(item.id), data: { "data-stapel-zurueck": item.id } }] : []),
              ...(!erledigt && analysis?.email?.attachmentNames.length ? [{ id: "anlagen", text: "Anlagen in Warteschlange prüfen", art: "mehr" as const, onClick: () => onExtractAttachments(item.id) }] : []),
              ...(item.status === "Übernommen" && item.savedDocumentId && dok?.stand !== "fehlt" && bef?.art !== "verwechselt" ? [{ id: "zum-dokument", text: "Zum Dokument", symbol: <ChevronRight size={16} aria-hidden="true"/>, art: "symbol" as const, onClick: () => onGo("documents", item.savedDocumentId!), data: { "data-zum-dokument": "" } }] : []),
              ...(onLoeschen ? [{ id: "loeschen", text: "Löschen", symbol: <Trash2 size={15} aria-hidden="true"/>, art: "symbol" as const, gefahr: true, titel: erledigt ? "Nur die Zeile aus dem Eingang nehmen; die Unterlage bleibt in der Akte" : "Löschen", onClick: () => void onLoeschen([item.id]), data: { "data-eingang-loeschen": item.id } }] : []),
            ]} zusatz={<>
              {item.status === "Übernommen" && dok?.stand !== "fehlt" && bef?.art !== "verwechselt" && <span className="queue-gespeichert nur-breit" data-gespeichert>{item.dasselbe ? "War schon in der Akte ✓" : "Gespeichert ✓"}</span>}
              <button type="button" className="start-info-trigger queue-erklaer-knopf" aria-label="Erklärung" title="Erklärung" aria-expanded={erklaert.has(item.id)} aria-controls={`eingang-erklaerung-${item.id}`} onClick={() => setErklaert((alt) => { const n = new Set(alt); if (n.has(item.id)) n.delete(item.id); else n.add(item.id); return n; })} data-eingang-erklaer-knopf={item.id}><Info size={14} aria-hidden="true"/></button>
            </>}/>}
          </article>;
        })}
      </div>}
      {onUebernommeneWeg && queue.some(erledigtWeg) && <button type="button" className="text-link queue-erledigte-weg" onClick={() => onUebernommeneWeg(queue.filter(erledigtWeg).map((item) => item.id))} data-erledigte-weg>Erledigte aus der Liste nehmen ({queue.filter(erledigtWeg).length})<span className="nur-breit"> – die Unterlagen bleiben in der Akte</span></button>}
      {queue.some((item) => item.status === "Übernommen") && <button className="intake-receipt" onClick={() => onGo("documents")}><CheckCircle2/><span><strong>Übernommene Dokumente anzeigen</strong><small>Bibliothek, Suche und Vorgänge verwenden denselben Dokumentdatensatz.</small></span><ChevronRight/></button>}
    </section>
  </>;
}

/** 2.28.121 B Punkt 10 (Klaus 15.12.2026): Titel, Bereich, Person, Vorgang in EINEM schmalen Feld an der Zeile – kein Fenster.
 *  Gespeichert am Eingang (`angaben`); das Prüf-Fenster und „ablegen“ nehmen es vor dem Vorschlag. */
function EingangAngaben({ item, titel, bereich, wahl, onSpeichern }: { item: CentralIntakeQueueItem; titel: string; bereich: string;
  wahl: { bereiche: string[]; personen: Array<{ id: string; name: string }>; vorgaenge: Array<{ id: string; name: string }> }; onSpeichern: (a: { titel: string; bereich: string; personId: string; vorgangId: string; betraege?: Betrag[] }) => void }) {
  const bStart = item.angaben?.betraege || item.organizerFertig?.betraege || [];
  const [bz, setBz] = useState<BetragZeile[]>(() => betragZeilen(bStart)), [bFehler, setBFehler] = useState("");
  const [t, setT] = useState(item.angaben?.titel || titel), [b, setB] = useState(item.angaben?.bereich || bereich);
  const [p, setP] = useState(item.angaben?.personId || ""), [v, setV] = useState(item.angaben?.vorgangId || item.uebergabeVorschlag?.vorgangId || "");
  const geaendert = t.trim() !== (item.angaben?.titel || titel) || b !== (item.angaben?.bereich || bereich) || p !== (item.angaben?.personId || "") || v !== (item.angaben?.vorgangId || item.uebergabeVorschlag?.vorgangId || "") || !betraegeGleich(bStart, betraegeAusZeilen(bz).liste);
  const speichern = () => { try { const betraege = betraegeGeaendert(bStart, bz); setBFehler(""); onSpeichern({ titel: t.trim(), bereich: b, personId: p, vorgangId: v, ...(betraege ? { betraege } : {}) }); } catch (e) { setBFehler(e instanceof Error ? e.message : "Betrag bitte als Zahl eintragen."); } };
  return <form className="eingang-angaben" data-eingang-angaben={item.id} onSubmit={(e) => { e.preventDefault(); speichern(); }}>
    <input value={t} onChange={(e) => setT(e.target.value)} maxLength={200} aria-label="Titel" placeholder="Titel" data-angabe="titel"/>
    <select value={b} onChange={(e) => setB(e.target.value)} aria-label="Bereich" data-angabe="bereich">{[...new Set([bereich, ...wahl.bereiche].filter(Boolean))].map((x) => <option key={x} value={x}>{x}</option>)}</select>
    {wahl.personen.length > 0 && <select value={p} onChange={(e) => setP(e.target.value)} aria-label="Person" data-angabe="person"><option value="">Person …</option>{wahl.personen.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}
    {wahl.vorgaenge.length > 0 && <select value={v} onChange={(e) => setV(e.target.value)} aria-label="Vorgang" data-angabe="vorgang"><option value="">Vorgang …</option>{wahl.vorgaenge.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}
    <BetraegeFeld knapp zeilen={bz} onZeilen={setBz} textLaden={() => item.analysis?.contentHint || ""}/>
    {bFehler && <p className="form-error" role="alert">{bFehler}</p>}
    <button type="submit" className={`button ${geaendert ? "primary" : "secondary"}`} data-angaben-speichern>Übernehmen</button>
  </form>;
}
