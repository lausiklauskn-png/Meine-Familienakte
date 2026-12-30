/**
 * 2.28.154 (Klaus 30.12.2026: „Ja, ich habe den falschen Vorschlag gesehen. Den änderst du natürlich automatisch“): Darlehensverträge und Bescheide, die ein früherer Kern als „Gehaltsabrechnung“ abgelegt hat,
 * bekommen still ihre richtige Art. Nur wo der Text eindeutig ist und nichts davon von Hand gewählt wurde; der Kern dazu ist `nieLohn` (Datei-Organizer 0.4.68).
 */
import { artAusNotiz, notizWert } from "./akte-vorbild.ts";
import { schemaTitel } from "./schema-name.ts";
import { erkenneSchriftstueck } from "./sortierkern/erkennen.ts";
import { darlehenTitel, nieLohn } from "./sortierkern/gehalt.ts";

export type ArtUnterlage = { id: string; titel: string | null; notes: string | null; category: string; documentDate: string | null; person: string | null; text: string; /** von Hand gesetzt */ hand: { art?: boolean; bereich?: boolean; titel?: boolean } };
export type ArtBerichtigung = { id: string; art: string; bereich: string | null; titel: string | null; grund: string };
const LOHN = /^(?:gehalts|lohn|entgelt|verdienst)?abrechnung$/i, LOHN_TITEL = /^(?:gehalts|lohn|entgelt|verdienst)?abrechnung\b/i;
export function artBerichtigungen(liste: ArtUnterlage[]): ArtBerichtigung[] {
  return liste.flatMap((u) => {
    const alt = artAusNotiz(u.notes) || ""; if (!LOHN.test(alt) || u.hand.art || !u.text.trim() || !nieLohn(u.text)) return [];
    const e = erkenneSchriftstueck(u.text.slice(0, 1500)); if (!e.sicher || (e.wert !== "Vertrag" && e.wert !== "Bescheid")) return [];
    const darlehen = /darlehen|kredit/i.test(darlehenTitel(u.text) || ""), bereich = darlehen && !u.hand.bereich && u.category !== "Finanzen & Konten" ? "Finanzen & Konten" : null;
    const titel = !u.hand.titel && u.titel && LOHN_TITEL.test(u.titel) ? schemaTitel({ art: e.wert, absender: notizWert(u.notes, "Absender"), datum: u.documentDate, person: u.person, text: u.text }) : null;
    return [{ id: u.id, art: e.wert, bereich, titel: titel && titel !== u.titel ? titel : null, grund: e.grund }];
  });
}
