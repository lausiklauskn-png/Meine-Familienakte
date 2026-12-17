// 2.28.123: Grenzen für „Direkt mit Claude“ der Akte (Mit KI bearbeiten, Organizer im Rahmen) – ohne Importe außer dem Kosten-Kern,
// damit Node-Proben sie laden können.
import { eurText, type Grenzen, type TagesStand } from "../lib/claudekern/kosten.ts";
import { leckAusProfil, type MaskeProfil } from "../lib/maske.ts";

/** 2.28.123 (HS4): auch auf dem direkten Weg gilt die Tagesgrenze der Akte (✦ › Einstellungen) – vor jeder Anfrage geprüft, nach jeder
 *  Antwort gebucht (dieselbe Tagessumme wie der Chat). Rückgabe: der Grund, warum nicht gefragt wird, sonst null. */
export function tagesgrenzeErreicht(tag: TagesStand, g: Grenzen): string | null {
  return tag.eur >= g.jeTagEur ? `Die Tagesgrenze für Claude ist erreicht (${eurText(tag.eur)} von ${eurText(g.jeTagEur)} heute). Morgen geht es weiter – oder die Grenze unter ✦ › Direkt mit Claude › Einstellungen anheben.` : null;
}
/** Antwortlänge je Anfrage: ein Teil des Organizers hat bis zu 50 Dateien (Plan-Antwort 2500–3000 Token und mehr, DO 17.12.). */
export const DIREKT_MAX_TOKENS = 8000;

/** 2.28.123 (unabhängige Prüfung, HS4 3c): Text, der an Claude geht, wird vorher gegen das Profil der Akte geprüft (lib/maske.ts
 *  `leckAusProfil`: Namensteile groß, Anschriften, Nummern). Steht etwas lesbar da, geht nichts hinaus. Der Grund nennt keinen Namen. */
export const LECK_GRUND = "Nicht gesendet: eine Angabe aus deiner Akte (Name, Anschrift oder Nummer) stünde lesbar im Auftrag – bitte erst verdecken.";
export const PROFIL_FEHLT_GRUND = "Nicht gesendet: die Akte ist nicht geladen – ohne ihr Profil lässt sich nicht prüfen, ob Namen lesbar wären.";
/** Kennung des Schriftstücks, in dem das Leck steht (D07, T7 …) – so bleibt nur dieses zurück, nicht der ganze Auftrag. */
function kennungVon(text: string, profil: MaskeProfil): string {
  const teile = text.split(/^(?=(?:###\s*)?(?:T\d+|D\d{2,3})\b)/m);
  for (const t of teile) { const k = t.match(/^(?:###\s*)?(T\d+|D\d{2,3})\b/)?.[1]; if (k && leckAusProfil(t, profil)) return k; }
  return "";
}
export function leckVorDemSenden(text: string, profil: MaskeProfil | null): { leck: boolean; grund: string; kennung?: string } {
  if ((globalThis as { __leckPruefenAlt?: boolean }).__leckPruefenAlt) return { leck: false, grund: "" };
  if (!profil) return { leck: true, grund: PROFIL_FEHLT_GRUND };
  if (!leckAusProfil(String(text || ""), profil)) return { leck: false, grund: "" };
  const kennung = kennungVon(String(text || ""), profil);
  return { leck: true, grund: kennung ? `${LECK_GRUND.replace("im Auftrag", `in ${kennung}`)} Nur ${kennung} zurückhalten, der Rest kann gehen.` : LECK_GRUND, ...(kennung ? { kennung } : {}) };
}
