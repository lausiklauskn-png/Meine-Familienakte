// 2.28.125 (Klaus 18.12. über HS5): eine erneute Übergabe aus dem Datei-Organizer aktualisiert das vorhandene Dokument, statt eine Dublette
// anzulegen (vorher: „Mögliche Dublette …“ – die Datei ging mit Fehler an den Organizer zurück, nichts änderte sich). Erkannt wird das Dokument
// über die Prüfsumme der Datei (sonst Name + Größe). Überschrieben werden Titel, Bereich, Datum und die Organizer-Angaben in der Notiz
// (Art, Absender, Betrag, Archivnummer …) – außer Feldern, die in der Akte von Hand geändert wurden (Protokoll „Titel geändert“, „Bereich
// geändert“). Gegenprobe-Schalter `__organizerAktualisierenAlt` (alter Stand: Dublette → Fehler). Ohne Oberfläche, ohne Speicher.

import { betraegeGleich, betragText, type Betrag } from "./betraege.ts";

export type AktualisierungsStand = { titel?: string | null; category: string; documentDate: string | null; notes: string | null; betraege?: Betrag[] | null };
export type AktualisierungsNeu = { titel?: string | null; category: string; documentDate: string | null; notes: string | null; betraege?: Betrag[] | null };
export type VonHand = { titel: boolean; bereich: boolean; datum: boolean };
export const ORGANIZER_AKTUALISIERT = "aus dem Organizer aktualisiert";
export const organizerAktualisierenAlt = () => !!(globalThis as { __organizerAktualisierenAlt?: boolean }).__organizerAktualisierenAlt;

/** Notizteile, die der Organizer liefert (werden ersetzt); alles andere in der Notiz bleibt. */
const ORGANIZER_TEIL = /^(Im Datei-Organizer eingeordnet|Art|Dokumentart|Absender|Betrag|Beträge|Frist war|Archivnummer|FaWoGa|Im Organizer|Dort noch unsicher|Vorgang):?\s/;

/** Was sich ändert: neue Felder (nur die geänderten) und eine Zeile je Änderung „Feld: alt → neu“. Leer = nichts zu tun. */
export function organizerAktualisierung(alt: AktualisierungsStand, neu: AktualisierungsNeu, vonHand: VonHand): { felder: Partial<AktualisierungsNeu>; aenderungen: string[] } {
  const felder: Partial<AktualisierungsNeu> = {}; const aenderungen: string[] = [];
  const setze = <K extends keyof AktualisierungsNeu>(k: K, wort: string, a: AktualisierungsNeu[K] | undefined, n: AktualisierungsNeu[K] | undefined) => {
    if (n === undefined || n === null || n === "" || n === a) return;
    felder[k] = n; aenderungen.push(`${wort}: „${a || "–"}“ → „${n}“`);
  };
  if (!vonHand.titel) setze("titel", "Titel", alt.titel ?? null, neu.titel ?? null);
  if (!vonHand.bereich) setze("category", "Bereich", alt.category, neu.category);
  if (!vonHand.datum) setze("documentDate", "Datum", alt.documentDate, neu.documentDate);
  // 2.28.125 (2): Beträge mit Rolle – liefert der Organizer welche und unterscheiden sie sich, gelten seine
  if (neu.betraege?.length && !betraegeGleich(alt.betraege, neu.betraege)) {
    felder.betraege = neu.betraege; const liste = (b?: Betrag[] | null) => b?.length ? b.map(betragText).join("; ") : "–";
    aenderungen.push(`Beträge: „${liste(alt.betraege)}“ → „${liste(neu.betraege)}“`);
  }
  // Notiz: die Organizer-Teile werden ersetzt, eigene Teile (von Hand, Herkunft, Steuer …) bleiben stehen
  const teile = (s: string | null) => String(s || "").split(" · ").map((t) => t.trim()).filter(Boolean);
  const eigene = teile(alt.notes).filter((t) => !ORGANIZER_TEIL.test(t));
  const vomOrganizer = teile(neu.notes).filter((t) => ORGANIZER_TEIL.test(t));
  const notiz = [...vomOrganizer, ...eigene].join(" · ") || null;
  if (vomOrganizer.length && notiz !== (alt.notes || null)) { felder.notes = notiz; aenderungen.push("Angaben aus dem Organizer (Art, Absender, Betrag …)"); }
  return { felder, aenderungen };
}
