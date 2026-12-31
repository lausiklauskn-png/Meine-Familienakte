/** Sicherung bei mehreren abgeglichenen Geräten (2.28.159, Klaus 31.12.2026: er sichert nur am Tablet, das Handy mahnte weiter): beim Abgleich der Briefe reist mit, wann ein Gerät zuletzt vollständig
 *  gesichert hat – nur das Datum, der Gerätename steht ohnehin da. Solange das frisch ist UND dieses Gerät abgeglichen ist, wird hier nicht gemahnt. Reine Rechnung. */
import type { Ampel } from "./zweiter-ort";
export const DORT_TAGE = 14;
export type Dort = { name: string; am: string };
/** `abgeglichen`: wann dieses Gerät zuletzt nichts mehr hinzulegen hatte. Steht der Abgleich, ist die Sicherung dort nicht mehr die dieser Akte. */
export type DortStand = { liste: Dort[]; abgeglichen: number };
const FRISCH = DORT_TAGE * 864e5, UHR = 864e5; // ein Gerät mit falsch gehender Uhr: höchstens ein Tag voraus
export function dortGesichert(s: DortStand | null | undefined, jetzt = Date.now()): Dort | null {
  if (!s || !(jetzt - s.abgeglichen < FRISCH) || s.abgeglichen > jetzt + UHR) return null;
  return s.liste.filter((d) => { const t = Date.parse(d.am); return jetzt - t < FRISCH && t <= jetzt + UHR; }).sort((a, b) => Date.parse(b.am) - Date.parse(a.am))[0] || null;
}
export const dortSatz = (d: Dort) => `Gesichert auf „${d.name}“, ${new Date(d.am).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}`;
/** Rot und „noch kein Speicher“ werden ruhig. Fehlen Dateien, bleibt es rot: das ist kein altes Datum, sondern ein Schaden. */
export function ampelMitGeraeten(a: Ampel, dort: Dort | null): Ampel {
  if (!dort || a.ziel === "fehlen" || (a.stufe !== "rot" && a.stufe !== "leer")) return a;
  return a.stufe === "leer" ? { ...a, satz: `${dortSatz(dort)} Hier musst du nicht auch sichern.` } : { ...a, stufe: "hinweis", satz: `${dortSatz(dort)} Hier: ${a.satz}` };
}
