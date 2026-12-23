// 2.28.123: Grenzen für „Direkt mit Claude“ der Akte (Mit KI bearbeiten, Organizer im Rahmen) – ohne Importe außer dem Kosten-Kern,
// damit Node-Proben sie laden können.
import { PREISE, eurText, eurVon, type Grenzen, type TagesStand } from "../lib/claudekern/kosten.ts";
import { leckAusProfil, unverdecktZeichen, type MaskeProfil } from "../lib/maske.ts";

/** 2.28.123 (HS4): auch auf dem direkten Weg gilt die Tagesgrenze der Akte (✦ › Einstellungen) – vor jeder Anfrage geprüft, nach jeder
 *  Antwort gebucht (dieselbe Tagessumme wie der Chat). Rückgabe: der Grund, warum nicht gefragt wird, sonst null. */
export function tagesgrenzeErreicht(tag: TagesStand, g: Grenzen): string | null {
  return tag.eur >= g.jeTagEur ? `Die Tagesgrenze für Claude ist erreicht (${eurText(tag.eur)} von ${eurText(g.jeTagEur)} heute). Morgen geht es weiter – oder die Grenze unter ✦ › Direkt mit Claude › Einstellungen anheben.` : null;
}
/** Antwortlänge je Anfrage: ein Teil des Organizers hat bis zu 50 Dateien (Plan-Antwort 2500–3000 Token und mehr, DO 17.12.).
 *  2.28.124 (HS5): 8000 schnitt Teile von ~25 Briefen ab. Alle drei wählbaren Modelle (Opus 5.5, Sonnet 5.5, Haiku 5.5) tragen bis 128K
 *  Ausgabe; claude-bote sendet gestreamt (finalMessage), also ohne HTTP-Zeitgrenze. 64 000 lässt reichlich Luft; bezahlt wird nur, was kommt.
 *  Damit eine einzelne Antwort die Tagesgrenze nicht weit überzieht, deckelt `direktMaxTokens` auf das, was heute noch frei ist. */
export const DIREKT_MAX_TOKENS = 64000;
/** Untergrenze, damit kurz vor der Tagesgrenze überhaupt noch eine brauchbare Antwort möglich ist. */
export const DIREKT_MIN_TOKENS = 4000;
/** Antwortlänge für diese Anfrage: höchstens DIREKT_MAX_TOKENS, aber nicht mehr, als der Rest der Tagesgrenze zum Ausgabepreis des Modells
 *  bezahlt (teuerster Ausgabepreis des Modells), mindestens DIREKT_MIN_TOKENS. Unbekanntes Modell → DIREKT_MAX_TOKENS. */
export function direktMaxTokens(modell: string, tag: TagesStand, g: Grenzen): number {
  const p = PREISE[modell]; if (!p) return DIREKT_MAX_TOKENS;
  const eurJeToken = eurVon(Math.max(p.aus, p.ausLang ?? 0) / 1e6);
  const frei = Math.floor(Math.max(0, g.jeTagEur - tag.eur) / eurJeToken + 1e-6); // Rundung (5 − 4,9 = 0,0999…)
  return Math.max(DIREKT_MIN_TOKENS, Math.min(DIREKT_MAX_TOKENS, frei));
}

/** 2.28.123 (unabhängige Prüfung, HS4 3c): Text, der an Claude geht, wird vorher gegen das Profil der Akte geprüft (lib/maske.ts
 *  `leckAusProfil`: Namensteile groß, Anschriften, Nummern). Steht etwas lesbar da, geht nichts hinaus. Der Grund nennt keinen Namen. */
export const LECK_GRUND = "Nicht gesendet: eine Angabe aus deiner Akte (Name, Anschrift oder Nummer) stünde lesbar im Auftrag – bitte erst verdecken.";
export const PROFIL_FEHLT_GRUND = "Nicht gesendet: die Akte ist nicht geladen – ohne ihr Profil lässt sich nicht prüfen, ob Namen lesbar wären.";
/** Kennungen der Schriftstücke, in denen ein Leck steht (D07, T7 …) – so bleiben nur diese zurück, nicht der ganze Auftrag.
 *  Runde 3 (HS4 17.12.): die Markenzeile ganz prüfen – „### T3“ der Akte und „=== D07 ===“ des Organizers. */
/** 2.28.136: neben dem Profil der Akte zählt auch, was nach der Maske nie mehr dastehen kann (Platzhalter fremder Art, Nummer mit
 *  stimmender Prüfziffer) – dann hat der Aufrufer den Text nicht selbst verdeckt. */
const leckIn = (t: string, profil: MaskeProfil) => leckAusProfil(t, profil) ?? unverdecktZeichen(t);
const MARKE_RE = /^(?:###|===)?[ \t]*([TD]\d+)[ \t]*(?:===)?[ \t]*$/;
function kennungenVon(text: string, profil: MaskeProfil): string[] {
  if ((globalThis as { __kennungAlt?: boolean }).__kennungAlt) { // Gegenprobe: Stand 65279e1
    const teile = text.split(/^(?=(?:###\s*)?(?:T\d+|D\d{2,3})\b)/m);
    for (const t of teile) { const k = t.match(/^(?:###\s*)?(T\d+|D\d{2,3})\b/)?.[1]; if (k && leckAusProfil(t, profil)) return [k]; }
    return [];
  }
  return kennungenMit(text, (blk) => !!leckIn(blk, profil));
}
/** Kennungen der Schriftstücke, deren Text `trifft` erfüllt. */
export function kennungenMit(text: string, trifft: (blk: string) => boolean): string[] {
  const out: string[] = []; let k = "", blk: string[] = [];
  const fertig = () => { if (k && trifft(blk.join("\n")) && !out.includes(k)) out.push(k); };
  for (const z of text.split("\n")) { const m = z.trim().match(MARKE_RE); if (m) { fertig(); k = m[1]; blk = []; } else blk.push(z); }
  fertig();
  return out;
}
export function leckVorDemSenden(text: string, profil: MaskeProfil | null): { leck: boolean; grund: string; kennung?: string; kennungen: string[] } {
  if ((globalThis as { __leckPruefenAlt?: boolean }).__leckPruefenAlt) return { leck: false, grund: "", kennungen: [] };
  if (!profil) return { leck: true, grund: PROFIL_FEHLT_GRUND, kennungen: [] };
  if (!leckIn(String(text || ""), profil)) return { leck: false, grund: "", kennungen: [] };
  const kennungen = kennungenVon(String(text || ""), profil);
  const liste = kennungen.join(", ");
  return { leck: true, grund: kennungen.length ? `${LECK_GRUND.replace("im Auftrag", `in ${liste}`)} Nur ${liste} zurückhalten, der Rest kann gehen.` : LECK_GRUND, ...(kennungen.length ? { kennung: kennungen[0] } : {}), kennungen };
}

/** 2.28.124 (HS5, Klaus „Direkt mit Claude (alle 27)“ endete still): keine Antwort kommt mehr still leer oder abgeschnitten zurück.
 *  Abgeschnitten (stop_reason „max_tokens“), abgelehnt („refusal“) oder ohne Text → Fehler mit lesbarem Grund (der Organizer zeigt ihn).
 *  Gegenprobe-Schalter `__direktAntwortAlt`: alter Stand (Text, wie er kommt, auch leer oder halb). */
export const abgeschnittenText = (grenze: number) => `Die Antwort von Claude war zu lang und wurde abgeschnitten (Grenze ${grenze.toLocaleString("de-DE")} Token${grenze < DIREKT_MAX_TOKENS ? ", gedeckelt durch den Rest der Tagesgrenze" : ""}) – nichts übernommen. Bitte weniger Dateien je Teil schicken.`;
export const DIREKT_ABGESCHNITTEN = abgeschnittenText(DIREKT_MAX_TOKENS);
export const DIREKT_ABGELEHNT = "Claude hat diese Anfrage abgelehnt – nichts übernommen. Bitte die Auswahl prüfen oder den Kopier-Weg nehmen.";
export const DIREKT_LEER = "Claude hat eine leere Antwort geschickt – nichts übernommen. Bitte noch einmal senden.";
export function direktAntwortText(a: { content?: Array<{ type: string; text?: string }>; stop_reason?: string | null } | null | undefined, grenze = DIREKT_MAX_TOKENS): string {
  const text = ((a && a.content) || []).filter((b) => b && b.type === "text").map((b) => b.text || "").join("\n");
  if ((globalThis as { __direktAntwortAlt?: boolean }).__direktAntwortAlt) return text;
  if (a?.stop_reason === "max_tokens") throw new Error(abgeschnittenText(grenze));
  if (a?.stop_reason === "refusal") throw new Error(DIREKT_ABGELEHNT);
  if (!text.trim()) throw new Error(DIREKT_LEER);
  return text;
}
