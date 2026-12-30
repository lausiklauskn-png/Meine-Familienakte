// Diktat ohne React (2.28.150, Klaus 29.12.2026: Einkaufsliste per Sprache; „die Auswahl des Sprachmodells oder der Sprache“ in den Einstellungen): dieselbe Erkennung wie an jedem Feld (app/ui-controls.tsx),
// für das Portemonnaie, das in seinem eigenen Schattenbaum lebt.
import { createDictationSession, microphoneBlockedReason, speechConstructor, type SpeechBrowser } from "../lib/browser-dictation";
import { androidAktiv, androidKonstruktor } from "./android-erkennung";
import { geraetAktiv, mikro, sprechSprache, srStandEinmal, whisperKonstruktor } from "./spracherkennung";


type Netz = Window & { PBNetwork?: { ready: boolean; offline: boolean }; FamilienakteDiktat?: { offlineFaehig?: boolean } };
const aufGeraet = () => geraetAktiv(sprechSprache()) || androidAktiv(false);
/** Internetschalter der App (Standard aus): Googles Diktat nur mit eingeschaltetem Internet, was auf dem Gerät erkennt, immer. */
const online = () => { if (aufGeraet()) return true; const w = window as Netz; if (w.FamilienakteDiktat?.offlineFaehig) return true; if (navigator.onLine === false) return false; return !w.PBNetwork || (w.PBNetwork.ready && !w.PBNetwork.offline); };
export const diktatMoeglich = () => !microphoneBlockedReason() && (aufGeraet() || !!speechConstructor(window as unknown as SpeechBrowser));

export type DiktatSitzung = { start: (text: string, anhaengen?: boolean) => void; stop: () => void; readonly active: boolean; /** Whisper hört noch zu: beendet nur die Aufnahme, der Text kommt danach */ readonly hoert: boolean; fertig: () => void };
export function diktatSitzung(o: { text: (t: string) => void; zustand: (an: boolean) => void; hinweis: (t: string, fehler: boolean) => void }): DiktatSitzung {
  void srStandEinmal(); let whisper: { stop: () => void } | null = null, frage: symbol | null = null;
  const phase = (p: string) => { if (p === "laedt") o.hinweis("Modell lädt …", false); };
  const sitzung = createDictationSession({ online, sprache: sprechSprache, onText: o.text, onHint: (t, fehler) => o.hinweis(!online() && navigator.onLine !== false && /^Offline/.test(t) ? "Internet für die App ist aus – oben einschalten oder tippen." : t, fehler), onState: (an) => { if (!an) whisper = null; o.zustand(an); },
    constructor: () => (whisperKonstruktor(phase, (e) => { whisper = e; }, sprechSprache()) as unknown as ReturnType<typeof speechConstructor>) || (androidAktiv(geraetAktiv(sprechSprache())) ? androidKonstruktor() : speechConstructor(window as unknown as SpeechBrowser)) });
  return {
    start(text, anhaengen) {
      whisper = null; window.dispatchEvent(new CustomEvent("family-dictation-start", { detail: "portemonnaie" }));
      if (!geraetAktiv(sprechSprache())) { sitzung.start(text, anhaengen); return; }
      // Whisper braucht die Aufnahme in der WebView: Erlaubnis vorher holen. Ein Tipp während der Frage bricht ab.
      const f = frage = Symbol("frage"); void mikro("diktat").then((ja) => { if (frage !== f) return; frage = null; if (ja) sitzung.start(text, anhaengen); else o.hinweis("Ohne Mikrofon-Erlaubnis geht es nicht – bitte tippen.", true); });
    },
    stop() { frage = null; sitzung.stop(); }, get active() { return !!frage || sitzung.active; }, get hoert() { return !!whisper; }, fertig() { whisper?.stop(); },
  };
}
