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
import { speechConstructor, type SpeechBrowser, type SpeechConstructor, type SpeechRecognitionLike, type SpeechResultLike } from "../lib/browser-dictation";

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
/** 2.28.139 (Fund Workflow PDF Pro, Android 12): der Dienst nimmt den Auftrag an und meldet dann gar nichts – weder „hört“ noch Text noch Fehler. Kommt nach dem Start so lange kein
 *  Lebenszeichen, oder kann der Dienst nicht bzw. nicht diese Sprache, übernimmt Androids Sprachfenster (derselbe Weg wie „Google“); fehlt es, steht der Grund da. Stumm gebliebene Geräte
 *  gehen bis zum Schließen der App gleich dorthin. Hört der Dienst zu, versteht aber nichts, kommt nach `NICHTS_AB` ein Hinweis; er hört weiter. */
const STUMM_AB = () => (window as { __androidStummAb?: number }).__androidStummAb || 6000;
const NICHTS_AB = () => (window as { __androidNichtsAb?: number }).__androidNichtsAb || 20000;
const STUMM_ALT = () => !!(window as { __androidStummAlt?: boolean }).__androidStummAlt;
let stummesGeraet = false;
/** Hülle in der Form der Browser-Erkennung. Endet erst, wenn stop() kommt oder das Plugin aufgibt (oneShot: die Sitzung startet
 *  danach nicht von selbst neu – die Pausen trägt das Plugin). */
export function androidKonstruktor(): SpeechConstructor {
  return class implements SpeechRecognitionLike {
    lang = "de-DE"; interimResults = true; continuous = true; oneShot = true;
    onstart: (() => void) | null = null; onend: (() => void) | null = null;
    onresult: SpeechRecognitionLike["onresult"] = null; onerror: SpeechRecognitionLike["onerror"] = null; onhint: ((text: string) => void) | null = null;
    private fertig: string[] = []; private griff: { stopp(): void } | null = null; private aus = false;
    private ersatz: SpeechRecognitionLike | null = null; private gewechselt = false; private uhren: Array<ReturnType<typeof setTimeout>> = []; private abo: Promise<{ remove?(): unknown }> | null = null;
    private melden(teil?: string) {
      const r: SpeechResultLike[] = this.fertig.map((t) => ({ isFinal: true, 0: { transcript: t }, length: 1 }));
      if (teil) r.push({ isFinal: false, 0: { transcript: teil }, length: 1 });
      this.onresult?.({ resultIndex: 0, results: r });
    }
    private ruhe() { this.uhren.forEach(clearTimeout); this.uhren = []; void this.abo?.then((x) => x?.remove?.()); this.abo = null; }
    /** Androids Sprachfenster statt des stummen Dienstes; wurde schon etwas erkannt oder „Fertig“ getippt, nicht. */
    private fenster(): boolean {
      const K = this.aus || this.fertig.length || STUMM_ALT() ? undefined : speechConstructor(window as unknown as SpeechBrowser); if (!K) return false;
      this.ruhe(); const e = this.ersatz = new K(); e.lang = this.lang; e.interimResults = true; e.continuous = true;
      e.onresult = (x) => this.onresult?.(x); e.onerror = (x) => this.onerror?.(x); e.onend = () => this.onend?.();
      try { e.start(); } catch { this.ersatz = null; return false; }
      return true;
    }
    private stumm() {
      if (this.aus || this.gewechselt) return; stummesGeraet = true; this.gewechselt = true; this.ruhe();
      this.griff?.stopp(); this.griff = null; // erst gibt der Dienst das Mikrofon frei; sein „Ende“ zählt nicht mehr
      if (!this.fenster()) { this.aus = true; this.onerror?.({ error: "stumm" }); this.onend?.(); }
    }
    start() {
      if (stummesGeraet && this.fenster()) { this.onstart?.(); return; }
      const P = androidDiktat(window), wach = () => { this.uhren.forEach(clearTimeout); this.uhren = []; }; let nichts = false, da = false;
      const versteht = () => { wach(); if (nichts) { nichts = false; this.onhint?.(""); } };
      const hoert = () => { wach(); this.uhren.push(setTimeout(() => { nichts = true; this.onhint?.("Noch nichts verstanden – lauter sprechen oder unter Einstellungen › Spracherkennung einen anderen Weg wählen."); }, NICHTS_AB())); };
      const fenster = fensterMitStopp(() => this.aus), innen = androidDiktat(fenster);
      if (P && innen && fenster !== window && !STUMM_ALT()) {
        this.abo = Promise.resolve(P.addListener("zustand", (d) => { if (!d?.hoert || this.gewechselt || this.aus) return; if (!da) { da = true; hoert(); } }));
        const start = innen.start.bind(innen); // die Uhr läuft erst nach Androids Erlaubnis-Frage
        innen.start = async (o) => { const r = await start(o); if (!da && !this.aus && !this.gewechselt && !this.fertig.length) this.uhren.push(setTimeout(() => this.stumm(), STUMM_AB())); return r; };
      }
      this.griff = androidHoeren(this.lang, {
        beiText: (t) => { if (this.gewechselt) return; da = true; versteht(); this.fertig.push(t); this.melden(); },
        beiTeil: (t) => { if (this.gewechselt) return; da = true; versteht(); this.melden(t); },
        beiEnde: (fehler) => {
          if (this.gewechselt) return; this.ruhe();
          if ((fehler === "nicht-da" || fehler === "language-not-supported") && !this.aus && this.fenster()) { this.gewechselt = true; return; }
          if (fehler) this.onerror?.({ error: fehler === "nicht-da" ? "audio-capture" : fehler }); this.onend?.();
        },
      }, fenster, androidMikrofon());
      this.onstart?.();
    }
    stop() { this.aus = true; this.ruhe(); if (this.ersatz) this.ersatz.stop(); else this.griff?.stopp(); }
    abort() { this.stop(); }
  } as unknown as SpeechConstructor;
}
