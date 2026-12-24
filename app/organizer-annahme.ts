// Annahme aus dem Datei-Organizer im Rahmen (HS2/Klaus 14.12.2026, E5/E6/R5 und P0 aus dem Gerätetest 2.28.118).
// · Die Akte kopiert jede übergebene Datei vollständig zu sich, BEVOR sie dem Organizer „angenommen“ sagt – ein File-Objekt aus dem
//   Rahmen ist am Tablet an die Dateiauswahl gebunden und später nicht mehr lesbar („Arbeitsdatei … nicht erreichbar“).
// · Nur im Organizer Bestätigtes geht in die Akte (sammelAblegen mit allen Prüfungen); Unbestätigtes bleibt im Organizer.
// · Jede Datei bekommt ihre eigene Antwort (Nachricht `fa-organizer-brief` an den Rahmen): abgelegt · unbestaetigt · fehlt · fehler.
//   Was sich nicht ablegen lässt, bleibt nicht im Eingang liegen, sondern geht mit dem Grund an die Zeile im Organizer zurück.
export type BriefStand = "angenommen" | "abgelegt" | "unbestaetigt" | "fehlt" | "fehler";
export type BriefAntwort = { uebergabe: string; pfad: string; name: string; stand: BriefStand; text: string; /** 2.28.143: Bereich, in dem die Unterlage liegt (für die Schlussmeldung) */ bereich?: string };
export const ORGANIZER_BRIEF = "familienakte:organizer-brief";

// Herkunft je Eingangskennung (das Datei-Objekt ersetzt der Eingang beim Speichern – darum nie am Objekt merken).
const HERKUNFT = new Map<string, { uebergabe: string; pfad: string }>();
export const herkunftMerken = (eingangId: string, h: { uebergabe: string; pfad: string }) => { HERKUNFT.set(eingangId, h); };
export const herkunftVon = (eingangId: string) => HERKUNFT.get(eingangId);
export const herkunftVergessen = (eingangId: string) => { HERKUNFT.delete(eingangId); };
export function briefMelden(a: BriefAntwort) { window.dispatchEvent(new CustomEvent<BriefAntwort>(ORGANIZER_BRIEF, { detail: a })); }

/** Datei vollständig lesen und als eigene Datei der Akte zurückgeben; null = nicht (ganz) lesbar. */
export async function dateiKopieren(quelle: Blob, name: string): Promise<File | null> {
  try {
    const bytes = await quelle.arrayBuffer();
    if (quelle.size && bytes.byteLength !== quelle.size) return null;
    return new File([bytes], name, { type: quelle.type, lastModified: (quelle as File).lastModified || Date.now() });
  } catch { return null; }
}

/** Grund für die Zeile im Organizer – ohne Verweise auf Knöpfe des Eingangs („✎“), die man im Organizer nicht sieht. */
export function grundFuerOrganizer(grund: string | null | undefined, fehlerText?: string | null): string {
  const g = (grund || "").toLowerCase();
  if (g.includes("dublette")) return "Liegt schon in der Familienakte (gleicher Inhalt) – nicht noch einmal abgelegt.";
  if (g.includes("zu groß")) return "Zu groß für dieses Gerät – bitte vorher verkleinern, dann erneut übergeben.";
  if (g.includes("unbekannter dateityp")) return "Unbekannter Dateityp – die Familienakte kann ihn nicht ablegen.";
  if (fehlerText) return fehlerText;
  if (g) return (grund || "").replace(/\s*[–-]?\s*(bitte )?einzeln prüfen( und verkleinern)?\s*\(✎\)\.?/i, "").replace(/\s*\(✎\)/g, "").trim() || "Ließ sich nicht ablegen.";
  return "Ließ sich nicht ablegen.";
}
