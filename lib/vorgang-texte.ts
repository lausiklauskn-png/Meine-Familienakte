/**
 * 2.28.169 (Klaus, Gerätetest mit 175 alten Vorgängen): die Hinweise zu Vorgängen an einer Stelle. Ein Vorgang ist nur ein Eintrag, an dem Dokumente hängen – darum steht
 * zuerst immer, was mit den Dokumenten ist. Der Wortlaut ist von Klaus bestätigt; stimmt einer nicht mehr, wird der Code angepasst, nicht der Satz.
 * Das Wort „Papierkorb“ steht hier nirgends: es klang, als lägen dort Dokumente (Probe scripts/run-vorgang-tests.mjs).
 */
import { VORGAENGE_NAME, VORGAENGE_ZUSATZ } from "./vorgaenge-name.ts";

export const zusammenText = (bleibt: string) => `Alle Dokumente bleiben erhalten. Sie liegen danach gemeinsam unter ‚${bleibt}‘. Die anderen gewählten Namen verschwinden aus der Liste. Mit ‚Rückgängig‘ holst du sie zurück.`;
export const zusammenFertigText = (bleibt: string) => `Alle Dokumente bleiben erhalten. Sie liegen jetzt gemeinsam unter ‚${bleibt}‘.`;
export const WEGRAEUMEN_TEXT = "Alle Dokumente bleiben in ihren Mappen. Nur die Einträge in dieser Liste verschwinden.";
export const erledigtText = (n: number) => n === 1 ? `Alle Dokumente bleiben erhalten. Der Vorgang gilt als fertig und steht nicht mehr unter ‚${VORGAENGE_ZUSATZ}‘.`
  : `Alle Dokumente bleiben erhalten. Die ${n} Vorgänge gelten als fertig und stehen nicht mehr unter ‚${VORGAENGE_ZUSATZ}‘.`;
/** „Rückgängig“ nach „Erledigt“: wie viele zurück sind und wie viele stehen blieben, weil ihr Stand inzwischen geändert wurde. */
export const erledigtZurueckText = (n: number, geaendert: number) => !geaendert ? "Rückgängig gemacht – alles wie vorher."
  : `${n === 1 ? "1 Vorgang ist" : `${n} Vorgänge sind`} wie vorher. ${geaendert === 1 ? "1 blieb, wie er ist: Er wurde" : `${geaendert} blieben, wie sie sind: Sie wurden`} inzwischen geändert.`;
/** Die Zeile über alte Einträge aus einer früheren Sortierung (Überschriften ohne eigene Dateien). Gilt auf „Mappen“ und auf „Vorgänge“, darum steht der Ort dabei. */
export const alteEintraegeText = (n: number) => `Deine Dokumente liegen schon in ihren Mappen. Unter „${VORGAENGE_NAME}“ ${n === 1 ? "steht noch 1 alte Überschrift" : `stehen noch ${n} alte Überschriften`} dazu, keine Dateien.`;
export const ALTE_EINTRAEGE_HILFE = `${WEGRAEUMEN_TEXT} Mit „Rückgängig“ holst du sie zurück.\nEine frühere Sortierung im Datei-Organizer hat aus Überschriften von Briefen solche Einträge gemacht. Du brauchst sie nicht mehr: Jeder Brief liegt in seiner Mappe.\nWoran du selbst etwas geändert hast, ist nicht angehakt.`;
