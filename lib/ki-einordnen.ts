/**
 * Mit KI einordnen / besser benennen (2.28.115 C/C2, Klaus 10.12.2026) – Logik ohne Oberfläche.
 *
 * Gebraucht von „Stapel prüfen“ (Karten im Schritt Einordnen) und vom Eingang („Mit KI besser benennen“ für schon Abgelegtes); gedacht auch
 * für das spätere gemeinsame Werkzeug aus Datei-Organizer und Stapeltrennung (Hauptsitzung 10.12.: „Einordnen wandert ins Sortieren“).
 * Eingabe ist immer die Antwort der KI mit echten Angaben (`KiAblage` aus lib/ki-sortieren-eingang.ts nach dem Rückweg); die Regeln:
 *  • Bereich und Absender kommen als Vorschlag; was die KI nicht sagt, bleibt wie es war.
 *  • Der Titel wird nur ersetzt, wenn er nichtssagend ist (`titelSchlecht`) – dann „Absender – Art – TT.MM.JJJJ“ (`kiTitel`).
 *  • Bestätigt wird immer von Hand (Karte: „Stimmt“ bleibt aus; Bestand: Fenster „Besser benennen“).
 * Ohne Importe außer Typen und dem Stapel-Kern (rein).
 */
import { kiTitel, titelSchlecht } from "./stapel-kern/lesbar.ts";

/** Was von der KI-Antwort hier zählt (Teil von KiAblage). */
export type KiEinordnung = { bereich?: string | null; art?: string | null; absender?: string | null };
export type EinordnenKarte = { titel: string; bereich: string; absender: string; datum: string | null };

/** Karte vor dem Ablegen: neue Angaben als Vorschlag (Titel nur bei nichtssagendem). */
export function karteEinordnen<K extends EinordnenKarte>(karte: K, ki: KiEinordnung, dateiname = ""): K {
  const absender = ki.absender?.trim() || karte.absender;
  const kiSagt = !!(ki.art?.trim() || ki.absender?.trim()); // nur mit Angaben der KI – sonst würde der bloße alte Absender zum Titel
  const titel = kiSagt && titelSchlecht(karte.titel, dateiname) ? (kiTitel({ absender, art: ki.art, datum: karte.datum }) || karte.titel) : karte.titel;
  return { ...karte, bereich: ki.bereich?.trim() || karte.bereich, absender, titel };
}

export type BenennenVorschlag = { docId: string; alt: string; neu: string; absender: string | null; datum: string | null };

/** Schon abgelegtes Dokument: Vorschlag nur, wenn der alte Titel nichtssagend ist und die KI genug für einen neuen sagt. */
export function benennenVorschlag(dok: { docId: string; alt: string; dateiname?: string; datum?: string | null }, ki: KiEinordnung): BenennenVorschlag | null {
  if (!titelSchlecht(dok.alt, dok.dateiname || "")) return null;
  const datum = /^\d{4}-\d{2}-\d{2}/.test(String(dok.datum || "")) ? String(dok.datum).slice(0, 10) : null;
  const absender = ki.absender?.trim() || null;
  const neu = kiTitel({ absender, art: ki.art, datum });
  return neu && neu !== dok.alt ? { docId: dok.docId, alt: dok.alt, neu, absender, datum } : null;
}

/** Welche Titel „Mit KI besser benennen“ anbietet (Eingang: übernommen, Dokument noch da, Text gelesen). */
export { titelSchlecht };
