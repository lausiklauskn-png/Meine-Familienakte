/** „Stapel prüfen“ in der Akte: Anschluss an das gemeinsame Stapel-Werkzeug (stapel-werkzeug/, ohne App-Namen). Hier steht, was nur
 *  die Akte weiß – Namen und Texte, Speicher-Schlüssel, Trennblatt, Eingang (vorhandene PDFs, Teile einreihen, Text je Eingang),
 *  Einordnen (Bereiche, Termine aus der Fristen-Ankunft, Ablage, lesbare Kopie, KI). Die Props sind dieselben wie bis 2.28.115. */
import { lazy, Suspense, useMemo, useRef } from "react";
import { StapelWerkzeug } from "../stapel-werkzeug/stapel-pruefen";
import type { BriefEintrag, StapelAnschluss, StapelEinordnen, StapelHintergrund, StapelOrdner, StapelQuelle as WerkzeugQuelle, VorhandenesPdf } from "../stapel-werkzeug/anschluss";
import { InfoPopover } from "./ui-controls";
import { DatumFeld } from "./datum-feld";
import { dateiDrucken } from "./drucken";
import { pdfLibLaden } from "./stapel";
import { dateiTeilen } from "./teilen";
import { stapelDiensteAkte } from "./stapel-trennen";
import { KOPIE_HINWEIS, kopieOrdnerOeffnen, kopieOrdnerWaehlen, kopienSchreiben, kopieWahlLesen, kopieWahlSchreiben } from "./lesbare-kopie";
import { stapelOrdnerGemerkt, stapelOrdnerNativ, stapelOrdnerWaehlen, stapelOrdnerWieder } from "./stapel-ordner";
import { hintergrundFenster, hintergrundHoeren, hintergrundStand, hintergrundStarten, hintergrundUebernehmen } from "./stapel-hintergrund";
import { standMerken, standVergessen, type AkteStand } from "./stapel-stand";
import { STAPEL_HILFE, STAPEL_SPEICHER, STAPEL_TEXTE } from "./stapel-namen";
export { STAPEL_HILFE, STAPEL_SPEICHER, STAPEL_TEXTE };
import { FAMILY_CATEGORIES } from "../lib/family-categories";
import { fristPruefungVon } from "../lib/fristen-sicher";
import type { CentralIntakeQueueItem } from "../lib/central-intake";
import type { DocumentIntakeSource } from "../lib/document-intake";
import type { FamilyRecordUnion } from "../lib/family-data-model";
import type { MaskeProfil } from "../lib/maske";
import type { KiAblage } from "../lib/ki-sortieren-eingang";
import type { BriefVorgabe, StapelKi } from "../stapel-werkzeug/anschluss";
import { claudeTor } from "../lib/claude-tor";
import type { Pseudonymisierer } from "../lib/ki-auftrag";
import { stapelLernenLesen, stapelLernenSchreiben } from "./stapel-namen";
const KiSortierenEingang = lazy(() => import("./ki-sortieren-eingang").then((m) => ({ default: m.KiSortierenEingang })));

export type StapelQuelle = WerkzeugQuelle & { source: DocumentIntakeSource };
export type { BriefVorgabe };

const HINTERGRUND: StapelHintergrund = { fenster: hintergrundFenster, hoeren: hintergrundHoeren, stand: hintergrundStand, starten: (q) => hintergrundStarten(q as StapelQuelle[]), uebernehmen: hintergrundUebernehmen };
const ORDNER: StapelOrdner = { nativ: stapelOrdnerNativ, gemerkt: stapelOrdnerGemerkt, waehlen: stapelOrdnerWaehlen, wieder: stapelOrdnerWieder };
const KOPIE: NonNullable<StapelEinordnen["kopie"]> = { hinweis: KOPIE_HINWEIS, lesen: kopieWahlLesen, schreiben: kopieWahlSchreiben, ordnerWaehlen: kopieOrdnerWaehlen, ordnerOeffnen: kopieOrdnerOeffnen, kopienSchreiben };
const UI: StapelAnschluss["ui"] = { Info: InfoPopover, Datum: DatumFeld };

const istPdf = (f: Pick<File, "name" | "type">) => /\.pdf$/i.test(f.name) || f.type === "application/pdf";
const erledigt = (i: CentralIntakeQueueItem) => i.status === "Übernommen" || i.status === "Nicht übernommen";

type Props = {
  queue: CentralIntakeQueueItem[]; records: FamilyRecordUnion[]; bereit: boolean;
  dateiVon: (itemId: string) => Promise<File>;
  /** Text eines Eingangs wie im Prüf-Fenster (Teile: schon gelesen, keine zweite Texterkennung). */
  textVon: (itemId: string) => Promise<string>;
  /** Teile (oder die ganze Datei) als Eingänge anlegen; ist es ein Eingang, gilt er danach als aufgeteilt. Gibt die Kennungen zurück. */
  einreihen: (q: StapelQuelle, dateien: File[], aufgeteilt: boolean) => Promise<string[]>;
  ablegen: (ids: string[], vorgaben: Map<string, BriefVorgabe>, fortschritt: (n: number) => void) => Promise<{ docIds: Record<string, string>; fehler: string[] }>;
  /** Termine: angehakte bestätigen (in den Kalender), abgewählte verwerfen (Papierkorb). Gibt die Zahl der eingetragenen zurück. */
  fristen: (bestaetigen: Array<{ id: string; datum: string }>, verwerfen: string[]) => Promise<number>;
  onDokument: (docId: string) => void; onFristen: () => void; onClose: () => void;
  /** Maske der Akte für „Mit KI einordnen“ (derselbe Weg wie „Mit großer KI sortieren“ im Eingang). */
  profil?: MaskeProfil;
  /** Angefangener Stapel („Später weitermachen“). */
  fortsetzen?: AkteStand | null;
  /** „Nur lesbare Kopien“: diese Briefe nicht in die Akte – im Eingang als erledigt vermerken. */
  nurKopieErledigt?: (ids: string[]) => Promise<void>;
  /** Frist aus „Mit KI bearbeiten“ nach dem Ablegen eintragen (mit Verknüpfung zur Unterlage) */
  fristAnlegen?: (docId: string, frist: { datum: string; was: string }) => Promise<void>;
};

/** „Mit KI bearbeiten“ in der Akte: dieselbe umkehrbare Maske wie KI-E-Mail und Copilot (claudeTor, Modul 25), direkt über den
 *  eigenen Claude-Schlüssel (claude-bote, Internetschalter gilt), sonst Kopier-Weg mit Grund. */
function akteKi(profil: MaskeProfil): StapelKi {
  return {
    tor: () => { const p = (window as unknown as { SbkimPseudonym?: Pseudonymisierer }).SbkimPseudonym; return p ? claudeTor(p, profil) : null; },
    torFehlt: "Die Maske der Akte ist nicht geladen – bitte die App neu laden. Ohne Pseudonymisierung geht nichts an eine KI.",
    direkt: async () => {
      const { schluesselLaden, einstellungenLesen } = await import("./claude-speicher");
      const st = await schluesselLaden();
      if (!st.schluessel) return { grund: st.ort === "gesperrt" ? "Der Claude-Schlüssel liegt im gesperrten Tresor – Tresor entsperren, dann geht es direkt." : "Kein Claude-Schlüssel eingetragen (✦ › Direkt mit Claude)." };
      const { claudeBote } = await import("./claude-bote");
      const bote = claudeBote(st.schluessel); const modell = einstellungenLesen().modell;
      return { fragen: async (auftrag, signal) => {
        const a = await bote.sende({ model: modell, max_tokens: 4000, messages: [{ role: "user", content: auftrag }] } as never, signal) as { content?: Array<{ type: string; text?: string }> };
        return (a.content || []).filter((b) => b.type === "text").map((b) => b.text || "").join("\n");
      } };
    },
    arten: ["Rechnung", "Bescheid", "Vertrag", "Mahnung", "Kündigung", "Abrechnung", "Befund", "Versicherungsschein", "Kontoauszug", "Brief"],
    lernen: { lesen: stapelLernenLesen, schreiben: stapelLernenSchreiben },
  };
}

/** Eingang → Einträge für die Karten: Vorschlag des Eingangs und die Termine aus der Fristen-Ankunft. */
export function briefEintrag(i: CentralIntakeQueueItem, records: FamilyRecordUnion[]): BriefEintrag {
  const termine = (i.fristLesung?.ids || []).map((id) => records.find((r) => r.id === id)).filter((r): r is FamilyRecordUnion => !!r && r.status !== "archiviert").map((r) => {
    const p = fristPruefungVon(r.data); const data = r.data as { title?: string; dueAt?: string };
    return { id: r.id, titel: String(data.title || "Frist"), datum: String(data.dueAt || "").slice(0, 10), fest: p?.stand !== "erkannt", uneinig: p?.stand === "erkannt" && p.abgleich !== "gleich", zitat: p?.zitat || undefined };
  });
  return { id: i.id, name: i.file.name, zeit: i.file.lastModified, titel: i.analysis?.title, bereich: i.analysis?.plan.lifeArea || "Sonstiges", datum: i.analysis?.date || null,
    bereit: !!i.analysis && i.status !== "Analyse läuft", termineGelesen: !!i.fristLesung, termine };
}

export function StapelPruefen(props: Props) {
  const p = useRef(props); p.current = props;
  const mitKi = !!props.profil;
  const ki = useMemo(() => (props.profil ? akteKi(props.profil) : undefined), [props.profil]);
  const anschluss = useMemo<StapelAnschluss>(() => ({
    modus: "akte", texte: STAPEL_TEXTE, speicher: STAPEL_SPEICHER, ui: UI, dienste: stapelDiensteAkte,
    pdfLib: pdfLibLaden, drucken: dateiDrucken, teilen: dateiTeilen, ordner: ORDNER, hintergrund: HINTERGRUND,
    stand: { merken: (s) => standMerken(s), vergessen: standVergessen },
    dateiVon: (id) => p.current.dateiVon(id), textVon: (id) => p.current.textVon(id),
    // ganz und schon im Eingang: bleibt dieser Eingang; sonst die Teile (oder die gewählte Datei) neu einreihen
    uebergeben: async (q, teile, aufgeteilt) => (!aufgeteilt && q.itemId) ? [q.itemId] : p.current.einreihen(q as StapelQuelle, teile.map((t) => t.datei), aufgeteilt),
    einordnen: {
      bereiche: FAMILY_CATEGORIES, allgemein: ["Sonstiges", "Archiv", "Korrespondenz"],
      ablegen: (ids, vorgaben, f) => p.current.ablegen(ids, vorgaben, f),
      fristen: (an, aus) => p.current.fristen(an, aus),
      onDokument: (id) => p.current.onDokument(id), onFristen: () => p.current.onFristen(),
      nurKopieErledigt: async (ids) => { await p.current.nurKopieErledigt?.(ids); },
      kopie: KOPIE,
      bearbeiten: ki, bearbeitenFehlt: "Die Maske der Akte ist noch nicht bereit (Tresor öffnen) – ohne sie geht nichts an eine KI.",
      fristAnlegen: async (docId, f) => { await p.current.fristAnlegen?.(docId, f); },
      ki: mitKi ? (k) => p.current.profil ? <Suspense fallback={null}><KiSortierenEingang stuecke={k.stuecke} profil={p.current.profil} onVorschlaege={() => undefined} onEinordnen={(m: Map<string, KiAblage>) => k.onEinordnen(m)} onClose={k.onClose}/></Suspense> : null : undefined,
    },
  }), [mitKi, ki]);
  const vorhanden = useMemo<VorhandenesPdf[]>(() => props.queue.filter((i) => !erledigt(i) && !i.stapelTeil && istPdf(i.file) && i.status !== "Analyse läuft").map((i) => ({ id: i.id, name: i.file.name, titel: i.analysis?.title, source: i.source })), [props.queue]);
  const briefe = useMemo(() => Object.fromEntries(props.queue.map((i) => [i.id, briefEintrag(i, props.records)])), [props.queue, props.records]);
  return <StapelWerkzeug a={anschluss} vorhanden={vorhanden} briefe={briefe} bereit={props.bereit} fortsetzen={props.fortsetzen} onClose={props.onClose}/>;
}
