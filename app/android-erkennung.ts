/** Spracheingabe „Android“ (Gerätetest 02.12.2026; Bausteine aus dem Familienbüro, byte-gleich mit Pin in lib/sprache/,
 *  Bauanleitung Familienbuero-Pro/docs/BAUANLEITUNG_SPRACHEINGABE.md). Androids Erkennung ohne Fenster: hört, bis „Fertig“ getippt
 *  wird, Pausen sind erlaubt, das gewählte Mikrofon (auch Bluetooth) wird genommen. Nur in der Android-App.
 *
 *  Eigener Klebstoff der Familienakte: eine Hülle in der Form der Browser-Spracherkennung, damit alle Mikrofon-Knöpfe
 *  (createDictationSession in lib/browser-dictation.ts) unverändert bleiben. Gewählt wird in der Karte „Spracherkennung“:
 *  Google · Android · Auf dem Gerät. Die Wahl „Android“ steht in einem eigenen Schlüssel neben der Wahl des Sprachkerns
 *  (der kennt nur google/geraet); ab Werk an, sobald die App sie kann. */
import { androidDiktat, androidHoeren, androidMoeglich, type AndroidDiktatPlugin } from "../lib/sprache/android-diktat";
import { androidMikrofon } from "../lib/sprache/mikrofon";
import type { SpeechConstructor, SpeechRecognitionLike, SpeechResultLike } from "../lib/browser-dictation";

export const ANDROID_SCHLUESSEL = "familienakte-android-diktat-v1";
export const ANDROID_EREIGNIS = "familienakte:android-diktat";

/** Ob „Android“ gewählt ist (ab Werk ja, wo die App es kann). */
export function androidGewaehlt(): boolean {
  try { return localStorage.getItem(ANDROID_SCHLUESSEL) !== "aus"; } catch { return true; }
}
export function androidWaehlen(an: boolean) {
  try { localStorage.setItem(ANDROID_SCHLUESSEL, an ? "an" : "aus"); } catch { /* nur Sitzung */ }
  window.dispatchEvent(new Event(ANDROID_EREIGNIS));
}
/** Hört gerade „Android“ zu (App kann es, und es ist gewählt)? Whisper („Auf dem Gerät“) geht vor. */
export const androidAktiv = (whisper: boolean) => !whisper && androidGewaehlt() && androidMoeglich(window);

/** Ein Stopp während der Erlaubnis-Frage kommt beim Plugin an, bevor es zuhört, und ging verloren – danach hörte es weiter (22.12.2026). Hier wird nach dem
 *  späten Start noch einmal gestoppt. Der Baustein in lib/sprache bleibt unverändert. */
let lauf = 0; // ein später Halt darf ein inzwischen neu begonnenes Diktat nicht beenden
function fensterMitStopp(gestoppt: () => boolean): Window {
  const P = androidDiktat(window); if (!P || (window as { __aufnahmeAlt?: boolean }).__aufnahmeAlt) return window;
  const nr = ++lauf, sicher = { start: async (o: Parameters<AndroidDiktatPlugin["start"]>[0]) => { const r = await P.start(o); if (gestoppt() && nr === lauf) await P.stop(); return r; }, stop: () => P.stop(), addListener: (n: "ende", f: (d: { fehler?: string }) => void) => P.addListener(n, f) };
  return { Capacitor: { isNativePlatform: () => true, Plugins: { AndroidDiktat: sicher } } } as unknown as Window;
}
/** Hülle in der Form der Browser-Erkennung. Endet erst, wenn stop() kommt oder das Plugin aufgibt (oneShot: die Sitzung startet
 *  danach nicht von selbst neu – die Pausen trägt das Plugin). */
export function androidKonstruktor(): SpeechConstructor {
  return class implements SpeechRecognitionLike {
    lang = "de-DE"; interimResults = true; continuous = true; oneShot = true;
    onstart: (() => void) | null = null; onend: (() => void) | null = null;
    onresult: SpeechRecognitionLike["onresult"] = null; onerror: SpeechRecognitionLike["onerror"] = null;
    private fertig: string[] = []; private griff: { stopp(): void } | null = null; private aus = false;
    private melden(teil?: string) {
      const r: SpeechResultLike[] = this.fertig.map((t) => ({ isFinal: true, 0: { transcript: t }, length: 1 }));
      if (teil) r.push({ isFinal: false, 0: { transcript: teil }, length: 1 });
      this.onresult?.({ resultIndex: 0, results: r });
    }
    start() {
      this.griff = androidHoeren(this.lang, {
        beiText: (t) => { this.fertig.push(t); this.melden(); },
        beiTeil: (t) => this.melden(t),
        beiEnde: (fehler) => { if (fehler) this.onerror?.({ error: fehler === "nicht-da" ? "audio-capture" : fehler }); this.onend?.(); },
      }, fensterMitStopp(() => this.aus), androidMikrofon());
      this.onstart?.();
    }
    stop() { this.aus = true; this.griff?.stopp(); }
    abort() { this.stop(); }
  } as unknown as SpeechConstructor;
}
