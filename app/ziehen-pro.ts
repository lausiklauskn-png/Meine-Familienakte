// Ziehen mit Maus und Finger für Akten, Bibliothek und Seiten (2.28.146). Der Baustein ist byte-gleich aus Workflow PDF Pro (Pin native/HERKUNFT.json) und wird nie hier
// geändert; hier steht nur, was die Akte dazu braucht: Typen, „Esc bricht ab“ und das Aufklappen eines Ziels, über dem man kurz stehen bleibt.
import "./bausteine/pro-ziehen.js";

type Ende = (ziel: HTMLElement | null, unter: HTMLElement | null, x: number, y: number) => void;
type Baustein = { anfangen: (e: PointerEvent, schild: string, ende: Ende, opt?: { quer?: boolean }) => void; ziehtGerade: () => boolean; zielVor: (unter: HTMLElement | null, y: number, x?: number, quer?: boolean) => string | null };
const baustein = () => (window as unknown as { WFPZiehen: Baustein }).WFPZiehen;
export const ziehtGerade = () => baustein().ziehtGerade();
export const zielVor: Baustein["zielVor"] = (unter, y, x, quer) => baustein().zielVor(unter, y, x, quer);
/** Stehen bleiben über einem zugeklappten Ziel (`data-zf-auf="<Kennung>"`) klappt es auf – wie im Explorer. */
export const ZIEL_AUFKLAPPEN = "familienakte:ziel-aufklappen";
const WARTEN = 650;

export function ziehenAnfangen(e: PointerEvent, schild: string, ende: Ende, opt?: { quer?: boolean; /** Unterlagen: die Tafel mit den Zielen erscheint auf dieser Seite („links oben“ …); ohne = keine Tafel */ tafel?: string }) {
  if (opt?.tafel) document.body.dataset.zfSeite = opt.tafel; else delete document.body.dataset.zfSeite;
  let uhr = 0, ueber: Element | null = null, seit = 0;
  const weg = () => { window.clearInterval(uhr); window.removeEventListener("keydown", taste, true); window.removeEventListener("pointerup", weg); window.removeEventListener("pointercancel", weg); };
  const taste = (k: KeyboardEvent) => { if (k.key !== "Escape" || !ziehtGerade()) return; k.preventDefault(); k.stopPropagation(); window.dispatchEvent(new PointerEvent("pointercancel")); };
  uhr = window.setInterval(() => {
    const z = document.querySelector("[data-zf-drueber]"); if (z !== ueber) { ueber = z; seit = Date.now(); return; }
    if (z instanceof HTMLElement && z.dataset.zfAuf && Date.now() - seit >= WARTEN) { seit = Infinity; window.dispatchEvent(new CustomEvent(ZIEL_AUFKLAPPEN, { detail: z.dataset.zfAuf })); }
  }, 60);
  window.addEventListener("keydown", taste, true); window.addEventListener("pointerup", weg); window.addEventListener("pointercancel", weg);
  baustein().anfangen(e, schild, ende, opt);
}
