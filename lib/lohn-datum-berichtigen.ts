/**
 * 2.28.169: schon abgelegte Abrechnungen mit falschem Datum (Eintritt statt Abrechnungsmonat). Nur Vorschläge „bisher → neu“ mit der Textstelle, geändert wird erst nach „Übernehmen“
 * (app/datum-berichtigen.tsx). Nie vorgeschlagen: was von Hand gesetzt ist, und ein Datum, das nirgends im Text steht – das kann nur von dir kommen. Ohne Oberfläche, ohne Speicher.
 */
import { artAusNotiz } from "./akte-vorbild.ts";
import { lohnDatum, nurNieDatum, tagImText, titelMitDatum } from "./lohn-datum.ts";
export { titelMitDatum };

export const DATUM_BERICHTIGT = "Datum geändert (Abrechnungsmonat)", DATUM_TITEL = "Titel geändert (Abrechnungsmonat)", DATUM_ZURUECK = "Datum geändert (wie vorher)";
/** Protokolleinträge, die ein Datum von Hand bedeuten; ein bestätigter Vorschlag der KI („Datum „…“ → „…““) zählt auch. */
export const datumVonHand = (protokoll: readonly { id?: string; action?: string; recordId?: string | null; details?: string; zurueckIds?: string[] }[]): Set<string> => {
  const weg = new Set(protokoll.flatMap((e) => e.zurueckIds || []));
  return new Set(protokoll.filter((e) => e.recordId && !(e.id && weg.has(e.id)) && (e.action === "Datum geändert" || (e.action === "Von KI gegengelesen" && /(?:^| · )Datum „/.test(e.details || "")))).map((e) => e.recordId!));
};
export type DatumUnterlage = { id: string; titel?: string | null; notes?: string | null; documentDate?: string | null; text?: string | null; hand?: { datum?: boolean; titel?: boolean } };
export type DatumVorschlag = { id: string; alt: string | null; neu: string; /** neuer Titel, wenn der alte das alte Datum trug */ titelNeu: string | null; stelle: string; /** das alte Datum steht nur hinter „Eintritt“, „geboren“, „gültig ab“ … */ sicher: boolean };
export function datumVorschlaege(liste: readonly DatumUnterlage[]): DatumVorschlag[] {
  return liste.flatMap((u) => {
    const text = u.text || "", alt = u.documentDate?.slice(0, 10) || null; if (u.hand?.datum || !text.trim()) return [];
    const l = lohnDatum(text, { art: artAusNotiz(u.notes || null) }); if (!l?.monat || !l.datum || alt?.slice(0, 7) === l.monat) return []; // derselbe Monat stimmt, nur der Tag ist anders
    if (alt && !tagImText(text, alt)) return [];
    return [{ id: u.id, alt, neu: l.datum, titelNeu: alt && u.titel && !u.hand?.titel ? titelMitDatum(u.titel, alt, l.datum) : null, stelle: l.stelle, sicher: !!alt && nurNieDatum(text, alt) }];
  });
}
