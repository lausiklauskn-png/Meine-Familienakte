/**
 * Kern des einen Eingabefensters am Kalender (Klaus 04.12.2026): Erinnerung, Tagebuch und Notiz gehen durch DASSELBE Fenster.
 * Jeder Einstieg (Glocke, Buch, Notizen-Blatt) öffnet es mit der passenden Art vorgewählt; die Wahl-Chips im Fenster schalten
 * nur die Art, nie die Seite. Hineinsprechen geht ohne Schlüsselwort – das Wort „Tagebucheintrag …“ bleibt als Abkürzung.
 *
 * Quelle ist die Familienakte. Die Private Akte übernimmt diese Datei byte-gleich mit Pin (Nachzieh-Werkzeug dort, `--pruefen`
 * in ihrem `npm test`); Private Brain Pro soll sie ebenso nehmen können. Darum: keine Importe, kein DOM außer dem optionalen
 * Ereignis, keine Texte mit Namen der App. Nie in einer Kopie ändern.
 */

export type EingabeArt = "erinnerung" | "tagebuch" | "notiz";

export interface EingabeArtAngabe {
  art: EingabeArt;
  /** Wort auf dem Chip und Überschrift des Fensters. */
  wort: string;
  /** Platzhalter im leeren Feld, beim ersten Eintrag. */
  platzhalter: string;
  /** Platzhalter, wenn in diesem Fenster schon etwas gespeichert wurde. */
  platzhalterWeiter: string;
  /** Kurzer Hinweis für Bildschirmleser und Tooltip am Chip. */
  hinweis: string;
}

export const EINGABE_ARTEN: readonly EingabeArtAngabe[] = [
  { art: "erinnerung", wort: "Erinnerung", platzhalter: "Zum Beispiel: Erinnere mich morgen um 9 Uhr, Jens anzurufen", platzhalterWeiter: "Nächste Erinnerung …", hinweis: "Mit Tag und Uhrzeit – die Glocke meldet sich" },
  { art: "tagebuch", wort: "Tagebuch", platzhalter: "Was war heute?", platzhalterWeiter: "Was noch?", hinweis: "Ein Eintrag ins Tagebuch, mit Stimmung" },
  { art: "notiz", wort: "Notiz", platzhalter: "Was möchtest du festhalten?", platzhalterWeiter: "Nächste Notiz …", hinweis: "Kurz festhalten, ohne Erinnerung" },
];

export function eingabeArtAngabe(art: EingabeArt): EingabeArtAngabe {
  return EINGABE_ARTEN.find((a) => a.art === art) || EINGABE_ARTEN[0];
}

/** Nur bekannte Arten; alles andere wird „erinnerung“ (der alte Weg des Fensters). */
export function eingabeArt(x: unknown): EingabeArt {
  return x === "tagebuch" || x === "notiz" || x === "erinnerung" ? x : "erinnerung";
}

/** Ereignis, mit dem jeder Einstieg das eine Fenster öffnet (`detail.art`). */
export const EINGABE_OEFFNEN = "kalender-eingabe:oeffnen";

export function eingabeOeffnen(art: EingabeArt): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EINGABE_OEFFNEN, { detail: { art } }));
}

export interface SpeicherPlan {
  /** Als Tagebucheintrag speichern (mit Stimmung, ohne Erinnerung). */
  tagebuch: boolean;
  /** Der Text, der gespeichert wird (ein gesprochenes „Tagebucheintrag …“ fällt weg). */
  inhalt: string;
  /** Teil „Erinnern lassen“ zeigen. */
  erinnerungAnbieten: boolean;
  /** Stimmung zeigen. */
  stimmungAnbieten: boolean;
}

/**
 * Was mit dem Text geschieht, je nach gewählter Art.
 * - `schluessel`: ob der Text mit „Tagebucheintrag …“ beginnt (Erkennung der jeweiligen App) und der Rest danach.
 * - `erinnerungsWunsch`: ob der Text ausdrücklich erinnern will („erinnere mich …“).
 * Tagebuch: immer Tagebuch, ohne Schlüsselwort. Erinnerung: wie bisher, „Tagebucheintrag …“ wechselt zum Tagebuch.
 * Notiz: eine Notiz ohne Erinnerung – außer der Text will ausdrücklich erinnert werden.
 */
export function speicherPlan(art: EingabeArt, text: string, schluessel: { tagebuch: boolean; rest: string }, erinnerungsWunsch: boolean): SpeicherPlan {
  const roh = (text || "").trim();
  const ohneWort = schluessel.tagebuch ? (schluessel.rest || "").trim() : roh;
  if (art === "tagebuch" || (art === "erinnerung" && schluessel.tagebuch)) return { tagebuch: true, inhalt: ohneWort, erinnerungAnbieten: false, stimmungAnbieten: true };
  if (art === "notiz") return { tagebuch: false, inhalt: roh, erinnerungAnbieten: !!roh && erinnerungsWunsch, stimmungAnbieten: false };
  return { tagebuch: false, inhalt: roh, erinnerungAnbieten: !!roh, stimmungAnbieten: false };
}
