// 2.28.123 (unabhängige Prüfung, HS4): Gesundheitsunterlagen gehen nicht an eine KI, solange „Gesundheit verdecken“ an ist – auch bei
// „Mit KI bearbeiten“ (Eingang, Bibliothek, Stapel prüfen) und im KI-Fenster. Entschieden wird nach Bereich und Art der Unterlage, NICHT
// nach Wörtern im Text (sonst träfe es jede Lohnabrechnung mit „Krankenversicherung“). Ohne Importe (Probe run-gesundheit-ki-tests).

export const GESUNDHEIT_BEREICH = "Gesundheit & Pflege";
/** Arten, die immer Gesundheit sind – geprüft an der Art bzw. am ersten Teil des Titels („Befund · Praxis … · 12.03.2026“). */
const GESUNDHEIT_ARTEN = /^(?:Befund|Laborbefund|Arztbrief|Entlass(?:ungs)?bericht|Rezept|E-?Rezept|(?:Heilmittel)?verordnung|Verordnung\s+\S+|Überweisung(?:sschein)?\s+(?:zum|zur)\s+\S+|Arbeitsunfähigkeitsbescheinigung|AU(?:-Bescheinigung)?|Krankmeldung|Attest|Impfpass|Impfnachweis|Diagnose|Therapiebericht|Pflegegutachten|Reha-?Bericht|Krankenhausbericht|Röntgenbefund|MRT-?Befund|Heil-\s*und\s*Kostenplan)$/i;

export type GesundheitMerkmal = { bereich?: string | null; art?: string | null; titel?: string | null };
export function istGesundheitsUnterlage(u: GesundheitMerkmal): boolean {
  const b = (u.bereich || "").trim();
  if (b === GESUNDHEIT_BEREICH || /^Gesundheit\b/i.test(b)) return true;
  const art = (u.art || (u.titel || "").split(/\s+[·–|]\s+|\s+-\s+/)[0] || "").trim();
  return !!art && GESUNDHEIT_ARTEN.test(art);
}
/** Teilt eine Auswahl: was hinaus darf und was (bei verdeckter Gesundheit) hier bleibt. */
export function gesundheitAufteilen<T>(liste: readonly T[], merkmal: (t: T) => GesundheitMerkmal, verdeckt: boolean): { senden: T[]; zurueck: T[] } {
  if (!verdeckt || (globalThis as { __gesundheitKiAlt?: boolean }).__gesundheitKiAlt) return { senden: [...liste], zurueck: [] };
  const senden: T[] = [], zurueck: T[] = [];
  for (const t of liste) (istGesundheitsUnterlage(merkmal(t)) ? zurueck : senden).push(t);
  return { senden, zurueck };
}
export const gesundheitHinweis = (n: number) => `${n} ${n === 1 ? "Gesundheitsunterlage" : "Gesundheitsunterlagen"} nicht gesendet`;

/** Derselbe Schalter wie lib/claude-akte.ts `gesundheitVerdecken()` (✦-Fenster „Gesundheit verdeckt / frei“) – hier ohne dessen Importe. */
export const GESUNDHEIT_SCHALTER_KI = "familienakte-ki-gesundheit-v1";
export function gesundheitVerdecktLesen(): boolean {
  try { return (globalThis as { localStorage?: Storage }).localStorage?.getItem(GESUNDHEIT_SCHALTER_KI) !== "frei"; } catch { return true; }
}
export function gesundheitFreigeben() {
  try { (globalThis as { localStorage?: Storage }).localStorage?.setItem(GESUNDHEIT_SCHALTER_KI, "frei"); } catch { /* nur Sitzung */ }
}
