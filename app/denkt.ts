// „Modell arbeitet“: drei drehende Punkte mit laufender Zeit an einem Feld (Bauplan Sage 21 § „Dritter Weg“, Punkt 8; Vorbild
// Mein Mixarium denkt() in neu/app.mjs). Läuft am DOM vorbei, ohne React neu zu zeichnen – ein Neuzeichnen während des Diktats
// schrieb im Mixarium in ein ersetztes Feld.
const DENK = new Map<Element, { text: string; seit: number; el: HTMLElement }>();
let uhr: ReturnType<typeof setInterval> | null = null;

function takt() {
  for (const [anker, d] of DENK) {
    if (!anker.isConnected) { d.el.remove(); DENK.delete(anker); continue; }
    if (d.el.previousElementSibling !== anker) anker.after(d.el);
    (d.el.lastChild as HTMLElement).textContent = `${d.text} ${Math.floor((Date.now() - d.seit) / 1000)} s`;
  }
  if (!DENK.size && uhr) { clearInterval(uhr); uhr = null; }
}

/** Zeigt (text) oder entfernt ("") den Hinweis direkt hinter `anker`. Die Zeit läuft ab dem ersten Hinweis an diesem Feld. */
export function denkt(anker: Element | null | undefined, text: string) {
  if (!anker) return;
  const alt = DENK.get(anker);
  if (!text) { alt?.el.remove(); DENK.delete(anker); takt(); return; }
  let el = alt?.el;
  if (!el) {
    el = document.createElement("span"); el.className = "denkt"; el.setAttribute("role", "status"); el.setAttribute("data-denkt", "");
    el.innerHTML = '<i class="punkte" aria-hidden="true"><b></b><b></b><b></b></i><span></span>';
  }
  DENK.set(anker, { text, seit: alt?.seit || Date.now(), el });
  takt(); if (!uhr) uhr = setInterval(takt, 500);
}
