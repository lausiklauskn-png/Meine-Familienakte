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
/** Kennungen der Schriftstücke, in denen ein Leck steht (D07, T7 …) – so bleiben nur diese zurück, nicht der ganze Auftrag.
 *  Runde 3 (HS4 17.12.): die Markenzeile ganz prüfen – „### T3“ der Akte und „=== D07 ===“ des Organizers. */
const MARKE_RE = /^(?:###|===)?[ \t]*([TD]\d+)[ \t]*(?:===)?[ \t]*$/;
function kennungenVon(text: string, profil: MaskeProfil): string[] {
  if ((globalThis as { __kennungAlt?: boolean }).__kennungAlt) { // Gegenprobe: Stand 65279e1
    const teile = text.split(/^(?=(?:###\s*)?(?:T\d+|D\d{2,3})\b)/m);
    for (const t of teile) { const k = t.match(/^(?:###\s*)?(T\d+|D\d{2,3})\b/)?.[1]; if (k && leckAusProfil(t, profil)) return [k]; }
    return [];
  }
  const out: string[] = []; let k = "", blk: string[] = [];
  const fertig = () => { if (k && leckAusProfil(blk.join("\n"), profil) && !out.includes(k)) out.push(k); };
  for (const z of text.split("\n")) { const m = z.trim().match(MARKE_RE); if (m) { fertig(); k = m[1]; blk = []; } else blk.push(z); }
  fertig();
  return out;
}
export function leckVorDemSenden(text: string, profil: MaskeProfil | null): { leck: boolean; grund: string; kennung?: string; kennungen: string[] } {
  if ((globalThis as { __leckPruefenAlt?: boolean }).__leckPruefenAlt) return { leck: false, grund: "", kennungen: [] };
  if (!profil) return { leck: true, grund: PROFIL_FEHLT_GRUND, kennungen: [] };
  if (!leckAusProfil(String(text || ""), profil)) return { leck: false, grund: "", kennungen: [] };
  const kennungen = kennungenVon(String(text || ""), profil);
  const liste = kennungen.join(", ");
  return { leck: true, grund: kennungen.length ? `${LECK_GRUND.replace("im Auftrag", `in ${liste}`)} Nur ${liste} zurückhalten, der Rest kann gehen.` : LECK_GRUND, ...(kennungen.length ? { kennung: kennungen[0] } : {}), kennungen };
}

/** 2.28.124 (HS5, Klaus „Direkt mit Claude (alle 27)“ endete still): keine Antwort kommt mehr still leer oder abgeschnitten zurück.
 *  Abgeschnitten (stop_reason „max_tokens“), abgelehnt („refusal“) oder ohne Text → Fehler mit lesbarem Grund (der Organizer zeigt ihn).
 *  Gegenprobe-Schalter `__direktAntwortAlt`: alter Stand (Text, wie er kommt, auch leer oder halb). */
export const DIREKT_ABGESCHNITTEN = `Die Antwort von Claude war zu lang und wurde abgeschnitten (Grenze ${DIREKT_MAX_TOKENS} Token) – nichts übernommen. Bitte weniger Dateien je Teil schicken.`;
export const DIREKT_ABGELEHNT = "Claude hat diese Anfrage abgelehnt – nichts übernommen. Bitte die Auswahl prüfen oder den Kopier-Weg nehmen.";
export const DIREKT_LEER = "Claude hat eine leere Antwort geschickt – nichts übernommen. Bitte noch einmal senden.";
export function direktAntwortText(a: { content?: Array<{ type: string; text?: string }>; stop_reason?: string | null } | null | undefined): string {
  const text = ((a && a.content) || []).filter((b) => b && b.type === "text").map((b) => b.text || "").join("\n");
  if ((globalThis as { __direktAntwortAlt?: boolean }).__direktAntwortAlt) return text;
  if (a?.stop_reason === "max_tokens") throw new Error(DIREKT_ABGESCHNITTEN);
  if (a?.stop_reason === "refusal") throw new Error(DIREKT_ABGELEHNT);
  if (!text.trim()) throw new Error(DIREKT_LEER);
  return text;
}
