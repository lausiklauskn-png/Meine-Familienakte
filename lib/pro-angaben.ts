/** 2.28.144: „An Pro-App geben › Private Brain Pro“ aus der Bibliothek – Art, Absender, Datum, Bereich und gelesener Text reisen mit (dasselbe Format wie beim Organizer,
 *  `organizer-index.json`, gleicher Bezug, Prüfsumme der gesendeten Datei). Vorher stand die Unterlage drüben nur mit ihrem Dateinamen („Brief 3 von 13.pdf“). */
import { bezugFuer } from "./organizer-ziel.ts";
import { artAusNotiz, notizWert } from "./akte-vorbild.ts";
export type AngabenQuelle = { id: string; titel?: string | null; originalName: string; category: string; documentDate: string | null; notes: string | null; textAuszug?: string | null };
export const angabenBezug = (dokumentId: string) => bezugFuer(`akte-${dokumentId}`);
export function angabenIndex(d: AngabenQuelle, bereich: string, gesendet: { name: string; groesse: number; sha256: string }): string {
  const mit = (k: string, v: string | null | undefined) => v && v.trim() && !/^unbekannt$/i.test(v.trim()) ? { [k]: v.trim() } : {};
  return JSON.stringify({ format: "datei-organizer-index", fassung: 1, app: "Familienakte", dateien: [{ pfad: gesendet.name, name: gesendet.name, groesse: gesendet.groesse, sha256: gesendet.sha256,
    ...mit("titel", d.titel), ...mit("schriftstueck", artAusNotiz(d.notes)), ...mit("absender", notizWert(d.notes, "Absender")), ...(d.documentDate && /^\d{4}-\d{2}-\d{2}/.test(d.documentDate) ? { datum: d.documentDate.slice(0, 10) } : {}), ...mit("kategorie", bereich), ...mit("text", d.textAuszug) }] });
}
