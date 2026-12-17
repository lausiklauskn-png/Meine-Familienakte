// 2.28.123: Grenzen für „Direkt mit Claude“ der Akte (Mit KI bearbeiten, Organizer im Rahmen) – ohne Importe außer dem Kosten-Kern,
// damit Node-Proben sie laden können.
import { eurText, type Grenzen, type TagesStand } from "../lib/claudekern/kosten.ts";

/** 2.28.123 (HS4): auch auf dem direkten Weg gilt die Tagesgrenze der Akte (✦ › Einstellungen) – vor jeder Anfrage geprüft, nach jeder
 *  Antwort gebucht (dieselbe Tagessumme wie der Chat). Rückgabe: der Grund, warum nicht gefragt wird, sonst null. */
export function tagesgrenzeErreicht(tag: TagesStand, g: Grenzen): string | null {
  return tag.eur >= g.jeTagEur ? `Die Tagesgrenze für Claude ist erreicht (${eurText(tag.eur)} von ${eurText(g.jeTagEur)} heute). Morgen geht es weiter – oder die Grenze unter ✦ › Direkt mit Claude › Einstellungen anheben.` : null;
}
/** Antwortlänge je Anfrage: ein Teil des Organizers hat bis zu 50 Dateien (Plan-Antwort 2500–3000 Token und mehr, DO 17.12.). */
export const DIREKT_MAX_TOKENS = 8000;
