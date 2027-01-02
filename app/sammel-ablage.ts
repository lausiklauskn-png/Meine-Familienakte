// Sammelbestätigung im Eingang (2.28.39, Punkt 6): viele Eingänge mit einem Knopf ablegen, ohne für jeden den
// Prüfdialog zu öffnen. Abgelegt wird nur, was angehakt ist. Die Angaben entstehen genau wie im Einzel-Prüfdialog
// (Titel aus dem Briefkopf, Dokumentdatum, Bereich, Textauszug, Gesundheitsschutz); nur von Hand Geändertes fehlt.
import type { VolltextQuelle } from "../lib/volltext";
import { briefAngaben, briefTitel, briefZeile, type BriefAngaben, type BriefkopfRoh } from "../lib/briefkopf-titel";
import { erkenneDokumentDatum, erkenneFristen, type CentralIntakeQueueItem } from "../lib/central-intake";
import { mitLohnKopf } from "../lib/lohn-datum";
import { buildDocumentIntakePlan, type DocumentIntakeSource, type IntakeDocumentReference } from "../lib/document-intake";
import type { FamilyRecordUnion } from "../lib/family-data-model";
import { notizTeil } from "../lib/notiz-teil.ts";
import { TEXTAUSZUG_MAX } from "./local-vault";
import { fristenLesen, fristenOhneBlick, heuteOrt, type FristBefund, type FristPruefung } from "../lib/fristen-sicher";
export { heuteOrt };

export const quelleName = (source: DocumentIntakeSource) => source === "camera-scan" ? "Foto oder Scan" : source === "onedrive-inbox" ? "OneDrive-Familienordner" : source === "local-inbox" ? "Lokaler Eingangsordner" : source === "drag-drop" ? "Hineingezogen" : "Dateiauswahl";

export type SammelLage = {
  /** Darf mit „✓ N ausgewählte ablegen“ abgelegt werden. */
  ablegbar: boolean;
  /** Sicherer Vorschlag: steht von selbst angehakt. */
  sicher: boolean;
  /** Warum nicht sicher bzw. nicht ablegbar – steht in der Zeile. */
  grund: string | null;
};

/** Ob ein Eingang in die Sammelbestätigung darf. Dubletten, zu große Dateien und Unbekanntes nur einzeln (✎). */
export function sammelLage(item: CentralIntakeQueueItem, grenzeBytes: number): SammelLage {
  const a = item.analysis;
  if (item.status === "Übernommen" || item.status === "Nicht übernommen") return { ablegbar: false, sicher: false, grund: null };
  if (!a || item.status === "Analyse läuft") return { ablegbar: false, sicher: false, grund: "wird noch gelesen" };
  if (a.plan.duplicateIds.length) return { ablegbar: false, sicher: false, grund: "mögliche Dublette – bitte einzeln prüfen (✎)" };
  if (item.error) return { ablegbar: false, sicher: false, grund: "bitte einzeln prüfen (✎)" };
  if (item.file.size > grenzeBytes) return { ablegbar: false, sicher: false, grund: "zu groß für dieses Gerät – einzeln prüfen und verkleinern (✎)" };
  if (a.fileKind === "Unbekannter Dateityp") return { ablegbar: false, sicher: false, grund: "unbekannter Dateityp – bitte einzeln prüfen (✎)" };
  if (a.plan.privacyClass === "besonders geschützt") return { ablegbar: true, sicher: false, grund: "geschützt – bitte ansehen" };
  if (!a.contentReadable) return { ablegbar: true, sicher: false, grund: "Text noch nicht gelesen – Titel ist der Dateiname" };
  // Sicher: als „Bereit zur Übernahme“ eingestuft, oder Text gelesen und Bereich wahrscheinlich (nicht „Archiv“, kein
  // Kamerafoto). „wahrscheinlich“ heißt nur, dass keine Person/Organisation aus dem Bestand passte – verknüpft wird ohnehin nichts.
  const wahrscheinlich = a.plan.confidence === "wahrscheinlich" && a.plan.lifeArea !== "Archiv" && item.source !== "camera-scan";
  if (item.status === "Zurückgestellt" || !(item.status === "Bereit zur Übernahme" || wahrscheinlich)) return { ablegbar: true, sicher: false, grund: "unsicher – bitte ansehen" };
  return { ablegbar: true, sicher: true, grund: null };
}

/**
 * Erkannte Frist (für das Kästchen „Frist anlegen“ in der Zeile) mit zweiter Lesung (Bausitzung S4). Bei Abweichung steht der
 * frühere Tag da und `rot` ist gesetzt – angehakt wird sie dann nur als „erkannt – bitte bestätigen“ angelegt.
 */
export function sammelFristBefund(item: CentralIntakeQueueItem): FristBefund | null {
  const a = item.analysis; if (!a) return null;
  const text = `${a.title} ${a.contentHint}`;
  const erste = erkenneFristen(text).find((f) => f.art === "frist" && f.datum);
  return fristenLesen(text, erste?.datum ? { datum: erste.datum, zitat: erste.ausschnitt } : null, "kern", heuteOrt(), null, a.title);
}
/** Tag der erkannten Frist; ohne Datum wird nichts geraten. */
export function sammelFrist(item: CentralIntakeQueueItem): string | null {
  const b = sammelFristBefund(item);
  return b ? b.vorschlag || b.frueherer : null;
}

export type SammelDaten = {
  category: string; documentDate: string | null; notes: string | null; assignmentLinks: [];
  titel: string | null; textAuszug: string | null;
  /** 2.28.122: der ganze gelesene Text (eigene Datei beim Dokument, wenn länger als der Auszug) */
  volltext: { text: string; quelle: VolltextQuelle } | null;
  fristen: Array<{ recordType: "deadline"; title: string; dueAt: string; reminderAt?: string; fristPruefung?: FristPruefung }>;
};

/** Briefkopf lesen wie der Prüfdialog (briefkopf.js aus Workflow PDF); Fehler ändern nichts, es wird nichts geraten. */
export async function briefkopfAusText(text: string): Promise<{ titel: string; brief: BriefAngaben | null }> {
  if (!text.trim()) return { titel: "", brief: null };
  try {
    const { briefkopfLesen } = await import("./wfpdf-kern");
    const { mitKernAbsender } = await import("../lib/sortier-vorschlag");
    const kopfRoh = mitLohnKopf(await briefkopfLesen(text.split(/\r?\n/)), text); // 2.28.169: bei Abrechnungen der Abrechnungsmonat
    const kopf = mitKernAbsender(kopfRoh, text);
    // Titel nur aus dem Briefkopf-Baustein (wie bis 2.28.66); der Absender kommt aus dem Sortier-Kern.
    return { titel: briefTitel(kopfRoh) || "", brief: briefAngaben(kopf as BriefkopfRoh) };
  } catch { return { titel: "", brief: null }; }
}

/** Dieselben Felder wie „Geprüft lokal speichern“ im Prüfdialog, ohne Änderungen von Hand. */
export function sammelDaten(input: {
  item: CentralIntakeQueueItem; text: string; briefTitel: string; brief: BriefAngaben | null; fristAnlegen: boolean;
  documents: IntakeDocumentReference[]; records: FamilyRecordUnion[];
}): SammelDaten {
  const { item, text, brief } = input;
  const plan = buildDocumentIntakePlan({ file: { name: item.file.name, size: item.file.size, type: item.file.type, lastModified: item.file.lastModified, textHint: text, titleHint: input.briefTitel || (item.analysis?.email ? item.analysis.title : undefined), brief }, source: item.source, documents: input.documents, records: input.records });
  const category = plan.category || "Sonstiges";
  const notes = [`FaWoGa: ${notizTeil(plan.lifeArea)}`, `Dokumentart: ${notizTeil(plan.documentType)}`, `Datenschutz: ${plan.privacyClass}`, `Eingang: ${quelleName(item.source)}`, "Intelligenter Vorschlag übernommen (Sammelbestätigung)", briefZeile(brief)].filter(Boolean).join(" · ");
  const datum = brief?.datum || erkenneDokumentDatum(text) || null;
  // Angehakt = gewollt; bestätigt gilt sie nur, wenn beide Lesungen übereinstimmen, sonst „erkannt – bitte bestätigen“ (S4).
  const erste = input.fristAnlegen ? erkenneFristen(text).find((f) => f.art === "frist" && f.datum) : undefined;
  const titelFrist = `Frist: ${plan.title.trim() || item.file.name}`;
  const fristen = input.fristAnlegen
    ? fristenOhneBlick(text, erste?.datum ? [{ title: titelFrist, dueAt: erste.datum, zitat: erste.ausschnitt }] : [], "kern", plan.title.trim() || item.file.name, { heute: heuteOrt(), jetzt: new Date().toISOString(), angehakt: true })
      .map((f) => ({ recordType: "deadline" as const, ...f }))
    : [];
  return {
    category, documentDate: datum, notes, assignmentLinks: [],
    // Brief 2026-12-08 Punkt 17: keine Abdeckung in der App (Klaus 30.11.) – auch Gesundheit trägt Titel und Auszug, sonst zeigt die Bibliothek den Dateinamen.
    titel: plan.title.trim() || null,
    textAuszug: text.slice(0, TEXTAUSZUG_MAX) || null,
    volltext: text.trim() ? { text, quelle: item.organizerText ? "organizer" : item.stapelTeil ? "stapel" : "eingang" } : null,
    fristen,
  };
}
