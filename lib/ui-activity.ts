import { isSensitiveHealthText } from "./family-privacy.ts";

// Presentation only: no register, chronology, file access or durable event store.
export type ActivityKind = "success" | "error" | "info" | "warning";
/** knopf: ein Weg direkt aus der Meldung (Klaus 04.12.2026: „wie sollen andere drauf kommen?“) – der Tipp sendet `ereignis` an das Fenster. */
export type MeldungsKnopf = { text: string; ereignis: string };
/** 2.28.121 (HS3 15.12.2026): knoepfe – mehrere Wege („Organizer leeren“, „Neu versuchen“); info – Technik-Text nur hinter ⓘ;
 * ohneVorsatz – der Satz sagt selbst „… fehlgeschlagen: …“ (kein „Fehlgeschlagen: … fehlgeschlagen“). */
export type ActivityFeedback = { kind: ActivityKind; text: string; issue?: string; laeuft?: boolean; knopf?: MeldungsKnopf; knoepfe?: MeldungsKnopf[]; info?: string; ohneVorsatz?: boolean };
// info heißt „Hinweis“, nicht „Prüfung erforderlich“. vorlaeufig (laeuft: true): eine Zwischenmeldung („… läuft“), die der nächsten Meldung weicht
// (Gerätetest 10.11.: „Sicherung läuft“ stand nach dem Fehlschlag als „Prüfung erforderlich“ stehen und sah aus wie eine Aufgabe).
export type ActivityEntry = { id: number; kind: "success" | "error" | "warning"; text: string; issue?: string; vorlaeufig?: boolean; knoepfe?: MeldungsKnopf[]; info?: string };

/** Beim Speichern ließ sich nicht klären, ob es angekommen ist (app/local-vault.ts REGISTER_UNGEWISS). „Fehlgeschlagen“ davor widerspräche dem Satz und verleitete dazu, es gleich noch einmal zu machen. */
export const UNGEWISS = "Es ist nicht sicher, ob das gespeichert wurde. Bitte sieh nach, bevor du es noch einmal machst.";
export function activityEntry(feedback: ActivityFeedback, id: number): ActivityEntry | null {
  const message = feedback.text.trim();
  if (!message) return null;
  if (feedback.kind === "error" && message.includes(UNGEWISS)) feedback = { ...feedback, kind: "warning", ohneVorsatz: true };
  const kind = feedback.kind === "info" ? "warning" : feedback.kind;
  const prefix = kind === "success" ? "Erfolgreich" : kind === "error" ? "Fehlgeschlagen" : feedback.kind === "info" ? "Hinweis" : "Prüfung erforderlich";
  const safeMessage = isSensitiveHealthText(message)
    ? kind === "success"
      ? "Gesundheitsbezogene Aktion ausgeführt. Einzelheiten bleiben im Gesundheitsbereich."
      : "Gesundheitsbezogene Aktion erfordert Prüfung. Einzelheiten bleiben im Gesundheitsbereich."
    : message;
  const knoepfe = [...(feedback.knopf ? [feedback.knopf] : []), ...(feedback.knoepfe || [])];
  return { id, kind, text: feedback.ohneVorsatz ? safeMessage : `${prefix}: ${safeMessage}`, ...(feedback.issue ? { issue: feedback.issue } : {}), ...(feedback.laeuft ? { vorlaeufig: true } : {}), ...(knoepfe.length ? { knoepfe } : {}), ...(feedback.info ? { info: feedback.info } : {}) };
}

export function appendActivity(current: ActivityEntry[], entry: ActivityEntry | null): ActivityEntry[] {
  // Oberfläche 119 f / R4 (Klaus 14.12.2026: zweimal „Fehlgeschlagen: Die Arbeitsdatei des Eingangs ist nicht erreichbar.“):
  // dieselbe Meldung steht nur einmal da – die neue ersetzt die gleichlautende alte.
  return entry ? [entry, ...current.filter(old => !old.vorlaeufig && old.text !== entry.text && (!entry.issue || old.issue !== entry.issue))].slice(0, 2) : current;
}

export function resolveActivity(current: ActivityEntry[], issue: string): ActivityEntry[] {
  return current.filter(entry => entry.issue !== issue);
}

export async function copyActivityText(text: string, writeText: (text: string) => Promise<void>) {
  await writeText(text);
}

export function inventoryScanFeedback(result: { paused: boolean; processed: number; discovered: number; unchanged: number; newFiles: number; changed: number; skippedContentAnalysis: number; excludedPaths: string[]; accessIssues: Array<{ reason: string }> }): ActivityFeedback {
  const excluded = result.excludedPaths.length ? ` Tresor von der Analyse ausgeschlossen: ${result.excludedPaths.join(" · ")}.` : "";
  const issues = result.accessIssues.length ? ` ${result.accessIssues.length} Pfade nicht lesbar: ${result.accessIssues[0].reason}` : "";
  return { kind: result.paused || result.accessIssues.length ? "warning" : "success", text: result.paused
    ? `Analyse nach ${result.processed} von ${result.discovered} Dateien pausiert und gespeichert. Mit „Analyse fortsetzen“ weiterarbeiten.${excluded}${issues}`
    : `${result.processed} Dateien geprüft · ${result.unchanged} unverändert · ${result.newFiles} neu · ${result.changed} verändert. ${result.skippedContentAnalysis === result.processed ? "Keine erneute vollständige Inhaltsanalyse. " : `${result.skippedContentAnalysis} Dateien nicht erneut inhaltlich analysiert. `}Originaldateien unverändert.${excluded}${issues}` };
}

export function inventoryAssignmentFeedback(result: { item: { lifeArea: string }; createdRecords: number }): ActivityFeedback {
  return { kind: "success", text: `Zuordnung bestätigt · Lernsignal gespeichert · Kategorie „${result.item.lifeArea}“ · ${result.createdRecords} neue Datensätze nach Bestätigung. Vorhandene Einträge wiederverwendet; Originaldatei unverändert.` };
}

export function inventoryArchiveFeedback(result: { archived: number; alreadyArchived: number; failed: number }): ActivityFeedback {
  return { kind: result.failed ? "warning" : "success", text: `${result.archived} Datei${result.archived === 1 ? "" : "en"} mit Prüfsumme archiviert · ${result.alreadyArchived} bereits vorhanden · ${result.failed} offen. Originaldateien unverändert.${result.failed ? " Archivierung nicht vollständig; betroffene Dateien erneut prüfen." : ""}` };
}

export function inventoryReleaseFeedback(result: { released: number; reused: number }): ActivityFeedback {
  return { kind: result.released + result.reused > 0 ? "success" : "warning", text: `${result.released + result.reused} Dokument${result.released + result.reused === 1 ? "" : "e"} für die Assistenz und bestehende Ansichten freigegeben · ${result.released} neue Dokumentdatensätze · ${result.reused} vorhandene Datensätze wiederverwendet. Originaldateien unverändert.` };
}
