import { useEffect, useState } from "react";

/**
 * Ordnen durch Ziehen (Plan 02.12.2026 Punkt 5, Vorbild Private Akte P16a/P19b/P20b): in einer Gruppe [data-zieh-gruppe] ein Element
 * [data-zieh] lange drücken (0,45 s, Finger still) – es hebt sich ab; über einem anderen zeigt eine Markierung, wohin es kommt; Loslassen
 * merkt die Reihenfolge (localStorage). Bei Blöcken der Startseite (Gruppe „start“) greift man den Kopf (.zieh-kopf). Kurzer Tipp,
 * Rollen und Rechtsklick bleiben.
 */
const EREIGNIS = "familienakte:ordnen";
const merker = (art: string) => `familienakte-reihe-${art}-v1`;
export function reiheLesen(art: string): string[] { try { const r = JSON.parse(localStorage.getItem(merker(art)) || "[]"); return Array.isArray(r) ? r.map(String) : []; } catch { return []; } }
function reiheSchreiben(art: string, r: string[]) { try { localStorage.setItem(merker(art), JSON.stringify(r)); } catch { /* gilt nur jetzt */ } window.dispatchEvent(new CustomEvent(EREIGNIS, { detail: art })); }
/** Gemerkte Reihenfolge auf die vorhandenen Schlüssel anwenden: Gemerktes zuerst, Neues hinten in der Vorgabe-Reihenfolge. */
export const ordne = (alle: string[], r: string[]) => [...r.filter((x) => alle.includes(x)), ...alle.filter((x) => !r.includes(x))];
export function useReihe(art: string, alle: string[]): string[] {
  const [r, setR] = useState(() => reiheLesen(art));
  useEffect(() => { const h = (e: Event) => { if ((e as CustomEvent).detail === art) setR(reiheLesen(art)); }; window.addEventListener(EREIGNIS, h); return () => window.removeEventListener(EREIGNIS, h); }, [art]);
  return ordne(alle, r);
}
/** Für einzelne Gruppen: nach dem Ziehen ausgelöst (z. B. Bereiche → Sortierung „Eigene“). */
export const NACH_ORDNEN = EREIGNIS;

let eingerichtet = false;
export function ordnenEinrichten() {
  if (eingerichtet || typeof document === "undefined") return; eingerichtet = true;
  type Teil = { art: string; key: string };
  let warte: number | null = null, zug: (Teil & { ziel: { key: string; nachher: boolean } | null }) | null = null, schluck = false, x0 = 0, y0 = 0;
  const teil = (t: EventTarget | null): Teil | null => { const el0 = t as Element | null; const g = el0?.closest?.("[data-zieh-gruppe]") as HTMLElement | null; if (!g) return null; const art = g.dataset.ziehGruppe!;
    if (art === "start") { const kopf = el0!.closest(".zieh-kopf"); if (!kopf || el0!.closest("button,select,input,a")) return null; const b = kopf.closest("[data-block]") as HTMLElement | null; return b ? { art, key: b.dataset.block! } : null; }
    const el = el0!.closest("[data-zieh]") as HTMLElement | null; return el && g.contains(el) ? { art, key: el.dataset.zieh! } : null; };
  const gruppe = (art: string) => document.querySelector<HTMLElement>(`[data-zieh-gruppe="${art}"]`);
  const elVon = (art: string, key: string) => { const g = gruppe(art); if (!g) return null; return art === "start" ? g.querySelector<HTMLElement>(`:scope > [data-block="${CSS.escape(key)}"]`) : g.querySelector<HTMLElement>(`[data-zieh="${CSS.escape(key)}"]`); };
  const reiheVon = (art: string) => { const g = gruppe(art); if (!g) return []; return art === "start" ? [...g.querySelectorAll<HTMLElement>(":scope > [data-block]")].map((e) => e.dataset.block!) : [...g.querySelectorAll<HTMLElement>("[data-zieh]")].map((e) => e.dataset.zieh!); };
  const markieren = () => { document.querySelectorAll(".gezogen-ord,.ziel-ord-vor,.ziel-ord-nach").forEach((e) => e.classList.remove("gezogen-ord", "ziel-ord-vor", "ziel-ord-nach")); if (!zug) return;
    elVon(zug.art, zug.key)?.classList.add("gezogen-ord"); if (zug.ziel) elVon(zug.art, zug.ziel.key)?.classList.add(zug.ziel.nachher ? "ziel-ord-nach" : "ziel-ord-vor"); };
  const ende = () => { if (warte) window.clearTimeout(warte); warte = null; zug = null; markieren(); document.body.classList.remove("ordnet"); };
  document.addEventListener("pointerdown", (ev) => { if (ev.button > 0) return; const t = teil(ev.target); if (!t) return; x0 = ev.clientX; y0 = ev.clientY;
    if (warte) window.clearTimeout(warte); warte = window.setTimeout(() => { warte = null; zug = { ...t, ziel: null }; markieren(); document.body.classList.add("ordnet"); try { navigator.vibrate?.(20); } catch { /* ohne */ } }, 450); });
  const bewegen = (x: number, y: number) => { if (!zug) return; const ziel = teil(document.elementFromPoint(x, y)); if (!ziel || ziel.art !== zug.art || ziel.key === zug.key) { if (!ziel) return; zug.ziel = null; markieren(); return; }
    const r = elVon(ziel.art, ziel.key)!.getBoundingClientRect(); const reihe = reiheVon(zug.art);
    zug.ziel = { key: ziel.key, nachher: zug.art === "start" ? reihe.indexOf(ziel.key) > reihe.indexOf(zug.key) : (x > r.left + r.width / 2 || y > r.bottom - 4) }; markieren(); };
  document.addEventListener("pointermove", (ev) => { if (warte && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) { window.clearTimeout(warte); warte = null; return; } if (zug) { ev.preventDefault(); bewegen(ev.clientX, ev.clientY); } }, { passive: false });
  document.addEventListener("touchmove", (ev) => { if (!zug) return; ev.preventDefault(); const t = ev.touches[0]; if (t) bewegen(t.clientX, t.clientY); }, { passive: false });
  const loslassen = () => { if (!zug) return ende(); const { art, key, ziel } = zug; schluck = true; window.setTimeout(() => { schluck = false; }, 400); ende(); if (!ziel) return;
    const r = reiheVon(art).filter((k) => k !== key), i = r.indexOf(ziel.key); if (i < 0) return; r.splice(ziel.nachher ? i + 1 : i, 0, key); reiheSchreiben(art, r); };
  document.addEventListener("pointerup", loslassen); document.addEventListener("touchend", () => { if (zug) loslassen(); });
  document.addEventListener("pointercancel", () => { if (warte) ende(); });
  document.addEventListener("contextmenu", (ev) => { if (zug || warte) ev.preventDefault(); });
  document.addEventListener("click", (ev) => { if (schluck) { schluck = false; ev.stopPropagation(); ev.preventDefault(); } }, true);
}
