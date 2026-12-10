/**
 * Ziehen für den Zusammenführen-Container – ohne Bibliothek, mit Maus und Finger:
 *  • Maus/Stift: Ziehen beginnt nach 5 px Bewegung.
 *  • Finger: lange drücken (0,45 s, still halten) – dann hebt sich ein kleines Schild ab und folgt dem Finger. Bewegt sich der Finger
 *    vorher, ist es kein Ziehen (Rollen bleibt möglich).
 * Ziele tragen `data-zf-ziel`; über einem Ziel steht `data-zf-drueber`. Einträge im Container tragen `data-zf-id` (zum Einordnen davor/danach).
 */
type Ende = (ziel: HTMLElement | null, unter: HTMLElement | null, x: number, y: number) => void;
type Zeiger = { button?: number; pointerType: string; clientX: number; clientY: number; preventDefault?: () => void };

let gerade = false;
/** true, solange gezogen wird oder gerade beendet wurde (der folgende Klick soll nichts auslösen) */
export const ziehtGerade = () => gerade;

export function ziehenAnfangen(e: Zeiger, schild: string, ende: Ende): void {
  if ((e.button ?? 0) > 0) return;
  const finger = e.pointerType === "touch";
  const x0 = e.clientX, y0 = e.clientY;
  let an = false, timer = 0;
  let geist: HTMLElement | null = null, letzt: HTMLElement | null = null;
  const unter = (x: number, y: number) => document.elementFromPoint(x, y) as HTMLElement | null;
  const ziel = (x: number, y: number) => unter(x, y)?.closest<HTMLElement>("[data-zf-ziel]") || null;
  const markieren = (z: HTMLElement | null) => { if (letzt === z) return; letzt?.removeAttribute("data-zf-drueber"); z?.setAttribute("data-zf-drueber", ""); letzt = z; };
  const setzen = (x: number, y: number) => { if (geist) { geist.style.left = `${x + 10}px`; geist.style.top = `${y + 10}px`; } };
  const starten = () => {
    an = true; gerade = true;
    geist = document.createElement("div"); geist.className = "zf-geist"; geist.setAttribute("aria-hidden", "true"); geist.textContent = schild;
    document.body.appendChild(geist); setzen(x0, y0);
    document.body.setAttribute("data-zf-zieht", "");
    try { navigator.vibrate?.(15); } catch { /* ohne Rüttler */ }
  };
  const aufraeumen = () => {
    window.clearTimeout(timer);
    window.removeEventListener("pointermove", bewegt); window.removeEventListener("pointerup", los); window.removeEventListener("pointercancel", abbruch);
    geist?.remove(); geist = null; markieren(null); document.body.removeAttribute("data-zf-zieht");
  };
  const bewegt = (m: PointerEvent) => {
    const weit = Math.hypot(m.clientX - x0, m.clientY - y0);
    if (!an) { if (finger) { if (weit > 10) aufraeumen(); return; } if (weit <= 5) return; starten(); }
    m.preventDefault(); setzen(m.clientX, m.clientY); markieren(ziel(m.clientX, m.clientY));
  };
  const los = (u: PointerEvent) => {
    const war = an; const z = war ? ziel(u.clientX, u.clientY) : null, el = war ? unter(u.clientX, u.clientY) : null;
    aufraeumen();
    if (war) { ende(z, el, u.clientX, u.clientY); window.setTimeout(() => { gerade = false; }, 0); }
  };
  const abbruch = () => { aufraeumen(); gerade = false; };
  window.addEventListener("pointermove", bewegt, { passive: false });
  window.addEventListener("pointerup", los);
  window.addEventListener("pointercancel", abbruch);
  if (finger) timer = window.setTimeout(starten, 450);
}

/** Wohin im Container: vor dem Eintrag unter dem Zeiger (obere Hälfte) oder danach; außerhalb der Einträge ans Ende (null). */
export function zielVor(unter: HTMLElement | null, y: number): string | null {
  const eintrag = unter?.closest<HTMLElement>("[data-zf-id]"); if (!eintrag) return null;
  const r = eintrag.getBoundingClientRect();
  if (y < r.top + r.height / 2) return eintrag.dataset.zfId || null;
  return (eintrag.nextElementSibling as HTMLElement | null)?.dataset?.zfId || null;
}
