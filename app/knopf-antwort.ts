/**
 * Feste Regel „Knopf antwortet sofort“ (Klaus 17.12.2026 über HS5, gilt für alle Apps): jeder Knopf reagiert beim Tippen sofort
 * (unter 100 ms) – er drückt sich sichtbar ein; dauert die Handlung länger, stehen am Knopf die laufenden Punkte, bis Ergebnis oder
 * Fehlermeldung da ist. Nie eine Pause ohne Zeichen.
 *
 * Gemeinsamer Baustein, ohne dass jeder Knopf etwas tun muss:
 *  - Eindrücken: `:active` in globals.css, dazu `.knopf-gedrueckt` ab pointerdown (Touch-Geräte zeigen `:active` nicht verlässlich).
 *  - Arbeitet: wird der angetippte Knopf binnen BESCHAEFTIGT_FENSTER „beschäftigt“ (Knopf `disabled`, `aria-busy="true"`, Link-Knopf
 *    `aria-disabled="true"` – so sperren die Hauptwege ihren Knopf, solange sie laufen), bekommt GENAU dieser Knopf `data-arbeitet` (CSS:
 *    die laufenden Punkte), bis er wieder frei ist. `aria-disabled` an einem echten Knopf ist die Sperre (app/gesperrt.ts), kein Arbeiten.
 *  - `arbeitet(knopf, p)`: für Wege, die ihren Knopf nicht sperren – Punkte, bis das Versprechen erfüllt oder gescheitert ist.
 * Gegenprobe-Schalter `__knopfAntwortAlt` (alter Stand: kein Eindrücken über die Klasse, keine Punkte).
 */
export const BESCHAEFTIGT_FENSTER = 1000;
/** Nur `disabled` (ohne aria-busy) ist mehrdeutig – nach dieser Zeit gehen die Punkte in jedem Fall weg. */
export const DISABLED_HOECHSTENS = 15 * 60000;
const KNOPF = "button, a.icon-button, [role='button']";
const alt = () => !!(window as unknown as { __knopfAntwortAlt?: boolean }).__knopfAntwortAlt;

function beschaeftigt(el: Element): "busy" | "disabled" | null {
  if (el.getAttribute("aria-busy") === "true") return "busy";
  if (el instanceof HTMLButtonElement) return el.disabled ? "disabled" : null;
  return el.getAttribute("aria-disabled") === "true" ? "disabled" : null;
}

/** Beobachtet einen gerade angetippten Knopf: wird er beschäftigt, zeigt er die Punkte, bis er wieder frei (oder weg) ist. */
function beobachten(el: HTMLElement) {
  const vorher = beschaeftigt(el); if (vorher) return; // war schon gesperrt – kein Arbeiten, das dieser Tipp ausgelöst hat
  const start = Date.now(); let an = 0;
  const pruefen = () => {
    const b = el.isConnected ? beschaeftigt(el) : null;
    if (b && !an && Date.now() - start <= BESCHAEFTIGT_FENSTER) { an = Date.now(); el.setAttribute("data-arbeitet", ""); }
    const zuLange = an && b === "disabled" && Date.now() - an > DISABLED_HOECHSTENS;
    if ((an && !b) || zuLange || (!an && Date.now() - start > BESCHAEFTIGT_FENSTER) || !el.isConnected) { el.removeAttribute("data-arbeitet"); mo.disconnect(); clearInterval(uhr); }
  };
  const mo = new MutationObserver(pruefen);
  mo.observe(el, { attributes: true, attributeFilter: ["disabled", "aria-busy", "aria-disabled"] });
  const uhr = setInterval(pruefen, 500); // Fenster schließen, Knopf entfernt, Höchstdauer
  queueMicrotask(pruefen);
}

/** Punkte am Knopf, bis `p` fertig ist (für Wege, die ihren Knopf nicht sperren). Erst nach 100 ms – Schnelles blinkt nicht. */
export function arbeitet<T>(knopf: Element | null | undefined, p: Promise<T>): Promise<T> {
  if (!knopf || alt()) return p;
  const t = setTimeout(() => knopf.setAttribute("data-arbeitet", ""), 100);
  const ende = () => { clearTimeout(t); knopf.removeAttribute("data-arbeitet"); };
  p.then(ende, ende);
  return p;
}

let angebunden = false;
export function knopfAntwortAnbinden(doc: Document = document) {
  if (angebunden) return; angebunden = true;
  doc.addEventListener("pointerdown", (e) => {
    if (alt()) return;
    const el = (e.target as Element | null)?.closest?.(KNOPF) as HTMLElement | null; if (!el) return;
    el.classList.add("knopf-gedrueckt");
    // genau so lange, wie der Finger liegt (eine Haltezeit danach verschob den Knopf noch beim Messen – CI-Fund lernbericht)
    const los = () => { el.classList.remove("knopf-gedrueckt"); doc.removeEventListener("pointerup", los, true); doc.removeEventListener("pointercancel", los, true); };
    doc.addEventListener("pointerup", los, true); doc.addEventListener("pointercancel", los, true);
  }, true);
  // Erfassen VOR dem Klick-Handler der App: so ist der Stand „vorher“ gemerkt, bevor der Handler den Knopf sperrt.
  doc.addEventListener("click", (e) => {
    if (alt()) return;
    const el = (e.target as Element | null)?.closest?.(KNOPF) as HTMLElement | null;
    if (el && !el.hasAttribute("data-arbeitet")) beobachten(el);
  }, true);
}
