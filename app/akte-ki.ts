// „Mit KI bearbeiten“ in der Akte (P3, B10): EIN Anschluss für Stapel, Eingang und Bibliothek. Klein gehalten, damit Eingang und
// Bibliothek ihn laden können, ohne das ganze Stapel-Werkzeug mitzuziehen.
import type { MaskeProfil } from "../lib/maske";
import type { StapelKi } from "../stapel-werkzeug/anschluss";
import { claudeTor } from "../lib/claude-tor";
import type { Pseudonymisierer } from "../lib/ki-auftrag";
import { eurVon, kostenAusAntwort } from "../lib/claudekern/kosten.ts";
import { direktAntwortText, direktMaxTokens, leckVorDemSenden, tagesgrenzeErreicht } from "./claude-direkt.ts";
import { akteProfil } from "./akte-profil.ts";
import { FREMD_NEIN } from "../lib/fremdsprache.ts";
import { fremdFrage } from "./fremd-frage.ts";
import { gesundheitAufteilen, gesundheitVerdecktLesen } from "../lib/gesundheit-ki.ts";
import { stapelLernenLesen, stapelLernenSchreiben, stapelLernpaareLesen, stapelLernpaareSchreiben } from "./stapel-namen";

/** Direkt mit Claude über den eigenen Schlüssel (claude-bote, Internetschalter gilt) – oder der Grund, warum nicht (dann Kopier-Weg).
 *  Nimmt nur schon pseudonymisierten Text; die Maske legt der Aufrufer davor (Stapel: claudeTor; Organizer: seine Maske, 2.28.123). */
export const claudeDirekt: StapelKi["direkt"] = async () => {
  // 2.28.124 (HS5): auch ein Fehler beim Vorbereiten (Modul lädt nicht, Schlüssel unlesbar) kommt als Grund zurück, nicht als stilles Ende
  try { return await direktVorbereiten(); }
  catch (e) { return { grund: `Direkt mit Claude ist gerade nicht bereit: ${e instanceof Error && e.message ? e.message : "unbekannter Fehler"}. Bitte die App neu laden oder den Kopier-Weg nehmen.` }; }
};
const direktVorbereiten: StapelKi["direkt"] = async () => {
  const { schluesselLaden, einstellungenLesen, tagLesen, tagBuchen } = await import("./claude-speicher");
  const st = await schluesselLaden();
  if (!st.schluessel) return { grund: st.ort === "gesperrt" ? "Der Claude-Schlüssel liegt im gesperrten Tresor – Tresor entsperren, dann geht es direkt." : "Kein Claude-Schlüssel eingetragen (✦ › Direkt mit Claude)." };
  const { claudeBote } = await import("./claude-bote");
  const bote = claudeBote(st.schluessel); const { modell, grenzen } = einstellungenLesen();
  return { fragen: async (auftrag, signal) => {
    const halt = tagesgrenzeErreicht(tagLesen(), grenzen); if (halt) throw new Error(halt);
    // Organizer-Text kommt mit eigener Maske herein – vor dem Senden gegen das Profil der Akte prüfen (2.28.123, HS4 3c)
    const l = leckVorDemSenden(auftrag, akteProfil()); if (l.leck) throw new Error(l.grund);
    const grenze = direktMaxTokens(modell, tagLesen(), grenzen);
    const a = await bote.sende({ model: modell, max_tokens: grenze, messages: [{ role: "user", content: auftrag }] } as never, signal) as { content?: Array<{ type: string; text?: string }>; model?: string; stop_reason?: string | null; usage?: Parameters<typeof kostenAusAntwort>[0]["usage"] };
    try { tagBuchen(eurVon(kostenAusAntwort(a).usd)); } catch { /* Buchen ist Beiwerk – die Antwort zählt */ } // gebucht wird auch eine abgeschnittene Antwort (sie kostet)
    return direktAntwortText(a, grenze);
  } };
};

/** „Mit KI bearbeiten“ in der Akte: dieselbe umkehrbare Maske wie KI-E-Mail und Copilot (claudeTor, Modul 25), direkt über den
 *  eigenen Claude-Schlüssel (claude-bote, Internetschalter gilt), sonst Kopier-Weg mit Grund. */
export function akteKi(profil: MaskeProfil): StapelKi {
  return {
    tor: () => { const p = (window as unknown as { SbkimPseudonym?: Pseudonymisierer }).SbkimPseudonym; return p ? claudeTor(p, profil) : null; },
    torFehlt: "Die Maske der Akte ist nicht geladen – bitte die App neu laden. Ohne Pseudonymisierung geht nichts an eine KI.",
    direkt: claudeDirekt,
    darfHinaus: async (auftrag) => await fremdFrage(auftrag) ? null : FREMD_NEIN,
    arten: ["Rechnung", "Bescheid", "Vertrag", "Mahnung", "Kündigung", "Abrechnung", "Befund", "Versicherungsschein", "Kontoauszug", "Brief"],
    lernen: { lesen: stapelLernenLesen, schreiben: stapelLernenSchreiben },
    lernpaare: { lesen: stapelLernpaareLesen, schreiben: stapelLernpaareSchreiben },
    // 2.28.123 (HS4): Gesundheit bleibt hier, solange „Gesundheit verdecken“ an ist (Bereich/Art, nicht Wörter)
    gesundheit: (u) => gesundheitAufteilen([u], (x) => x, gesundheitVerdecktLesen()).zurueck.length > 0,
  };
}

