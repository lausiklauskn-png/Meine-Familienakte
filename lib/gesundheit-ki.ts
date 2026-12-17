// 2.28.123 (unabhängige Prüfung, HS4): Gesundheitsunterlagen gehen nicht an eine KI, solange „Gesundheit verdecken“ an ist – auch bei
// „Mit KI bearbeiten“ (Eingang, Bibliothek, Stapel prüfen) und im KI-Fenster. Entschieden wird nach Bereich und Art der Unterlage, NICHT
// nach Wörtern im Text (sonst träfe es jede Lohnabrechnung mit „Krankenversicherung“). Ohne Importe (Probe run-gesundheit-ki-tests).

export const GESUNDHEIT_BEREICH = "Gesundheit & Pflege";
/** Arten, die immer Gesundheit sind – geprüft an der Art bzw. am ersten Teil des Titels („Befund · Praxis … · 12.03.2026“). */
const GESUNDHEIT_ARTEN = /^(?:Befund|Laborbefund|Arztbrief|Entlass(?:ungs)?bericht|Rezept|E-?Rezept|(?:Heilmittel)?verordnung|Verordnung\s+\S+|Überweisung(?:sschein)?\s+(?:zum|zur)\s+\S+|Arbeitsunfähigkeitsbescheinigung|AU(?:-Bescheinigung)?|Krankmeldung|Attest|Impfpass|Impfnachweis|Diagnose|Therapiebericht|Pflegegutachten|Reha-?Bericht|Krankenhausbericht|Röntgenbefund|MRT-?Befund|Heil-\s*und\s*Kostenplan)$/i;

/** Enger Textriegel (Prüfung Runde 2, M4): nur ganze Fachwörter der Behandlung oder ein ICD-Fund – kein „Krankenversicherung“. */
const TEXT_RIEGEL = /(?<![\p{L}])(?:Diagnosen?|Anamnese|Therapie(?:plan|bericht)?|Patient(?:in|en)?|Medikation|arbeitsunfähig\p{L}*|Arbeitsunfähigkeit\p{L}*)(?![\p{L}])|(?:ICD(?:-10)?(?:-GM)?|Diagnosen?|Dg\.)\s*:?\s*[A-TV-Z]\d{2}(?:\.\d{1,2})?/u;
/** Nie Gesundheit, auch wenn ein Wort passt: Werkstatt/Fahrzeug („Fehlerdiagnose“, „Befund“ am Fahrzeug), Steuer („Krankheitskosten“), Tierarzt. */
const NICHT_GESUND = /(?<![\p{L}])(?:Tierarzt\p{L}*|Tierärztin|Tierklinik|Tierpraxis|Werkstatt|Autohaus|Kfz|Fahrzeug\p{L}*|Hauptuntersuchung|TÜV|Steuerbescheid|Einkommensteuer\p{L}*|Finanzamt)(?![\p{L}])/iu;

export type GesundheitMerkmal = { bereich?: string | null; art?: string | null; titel?: string | null; text?: string | null };
export function istGesundheitsUnterlage(u: GesundheitMerkmal): boolean {
  const alt = (globalThis as { __gesundheitKi2Alt?: boolean }).__gesundheitKi2Alt;
  const kopf = `${u.titel || ""}\n${(u.text || "").slice(0, 600)}`;
  if (!alt && NICHT_GESUND.test(kopf)) return false;
  const b = (u.bereich || "").trim();
  if (b === GESUNDHEIT_BEREICH || /^Gesundheit\b/i.test(b)) return true;
  const art = (u.art || (u.titel || "").split(/\s+[·–|]\s+|\s+-\s+/)[0] || "").trim();
  if (art && GESUNDHEIT_ARTEN.test(art)) return true;
  return !alt && !!u.text && TEXT_RIEGEL.test(u.text);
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
/** Prüfung Runde 2 (M5): „mitsenden“ gilt nur für diesen Lauf – nach Rückfrage. Den dauerhaften Schalter gibt es nur im ✦-Fenster. */
export const mitsendenText = (n: number) => `Diese ${n} jetzt mitsenden`;
export const mitsendenFrage = (n: number) => `${n === 1 ? "Diese Gesundheitsunterlage" : `Diese ${n} Gesundheitsunterlagen`} jetzt mitsenden?\n\nSie gehen pseudonymisiert an die KI – nur bei diesem Lauf. Dauerhaft ändern lässt es sich im ✦-Fenster („Gesundheit verdeckt / frei“).`;
