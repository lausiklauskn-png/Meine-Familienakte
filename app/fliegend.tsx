"use client";
// Verschiebbare Teile der Oberfläche (Klaus 01.12.2026: das ✦-Fenster „zu einem Flying Widget“, damit man es beiseite räumen
// und sehen kann, was dahinter ist; ebenso der ✦-Knopf). Ein Teil wird an seinem Griff gezogen, bleibt, wo man es absetzt,
// und merkt sich den Platz je Gerät. Doppeltipp auf den Griff setzt es an seinen Platz ab Werk zurück.
// Gemerkt wird nur die Verschiebung in Pixeln (keine Daten aus der Akte).
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { Sparkles } from "lucide-react";

type Lage = { x: number; y: number };
const NULL: Lage = { x: 0, y: 0 };
const SCHWELLE = 6; // ab so vielen Pixeln ist es ein Ziehen, darunter ein Tipp
const STEUER = "button, a, input, textarea, select, summary, label, [role=radio], [role=button]";

function lesen(key: string): Lage {
  try { const l = JSON.parse(localStorage.getItem(key) || "null") as Lage | null; return l && Number.isFinite(l.x) && Number.isFinite(l.y) ? { x: l.x, y: l.y } : NULL; } catch { return NULL; }
}
function merken(key: string, l: Lage) { try { if (l.x || l.y) localStorage.setItem(key, JSON.stringify(l)); else localStorage.removeItem(key); } catch { /* ohne Speicher gilt der Platz bis zum Neuladen */ } }

/** Hält die Verschiebung so, dass das Teil erreichbar bleibt. `ganz`: es bleibt ganz im Fenster. Sonst bleiben mindestens
 *  `sichtbar` Pixel seiner Breite im Fenster und sein oberer Rand (der Griff) verlässt das Fenster nicht. `sichtbarLinks` gilt,
 *  wenn es nach links hinausgeschoben wird: dort stehen rechts im Kopf die Knöpfe, an denen sich nicht ziehen lässt – es muss
 *  so viel mehr im Fenster bleiben, dass links davon noch Griff zu fassen ist. */
export function einpassen(l: Lage, platz: { left: number; top: number; width: number; height: number }, fenster: { w: number; h: number }, o: { ganz?: boolean; sichtbar?: number; sichtbarLinks?: number }): Lage {
  const s = o.sichtbar ?? 64, sl = Math.min(o.sichtbarLinks ?? s, platz.width), rand = 4;
  const zw = (v: number, min: number, max: number) => Math.min(Math.max(v, Math.min(min, max)), Math.max(min, max));
  const links = o.ganz ? zw(platz.left + l.x, rand, fenster.w - platz.width - rand) : zw(platz.left + l.x, sl - platz.width, fenster.w - s);
  const oben = o.ganz ? zw(platz.top + l.y, rand, fenster.h - platz.height - rand) : zw(platz.top + l.y, 0, fenster.h - s);
  return { x: Math.round(links - platz.left), y: Math.round(oben - platz.top) };
}

export function useVerschiebbar<T extends HTMLElement>(key: string, o: { ganz?: boolean; sichtbar?: number; sichtbarLinks?: number; aus?: boolean; auchAufSteuer?: boolean; ref?: { current: T | null } } = {}) {
  const eigen = useRef<T | null>(null);
  const ref = o.ref ?? eigen;
  const [lage, setLage] = useState<Lage>(NULL);
  const lageRef = useRef(lage); lageRef.current = lage;
  const zug = useRef<{ id: number; sx: number; sy: number; start: Lage; platz: { left: number; top: number; width: number; height: number }; gezogen: boolean } | null>(null);
  const eben = useRef(false); // gerade gezogen: der Tipp danach zählt nicht
  const { ganz, sichtbar, sichtbarLinks, aus, auchAufSteuer } = o;

  const platzVon = useCallback((l: Lage) => { const r = ref.current!.getBoundingClientRect(); return { left: r.left - l.x, top: r.top - l.y, width: r.width, height: r.height }; }, [ref]);
  const passen = useCallback((l: Lage) => (ref.current ? einpassen(l, platzVon(lageRef.current), { w: window.innerWidth, h: window.innerHeight }, { ganz, sichtbar, sichtbarLinks }) : l), [ref, ganz, sichtbar, sichtbarLinks, platzVon]);

  // Gemerkten Platz erst nach dem ersten Zeichnen setzen (dann sind die Maße bekannt) und bei jeder Fenstergröße neu einpassen.
  useLayoutEffect(() => { if (aus) return; const l = passen(lesen(key)); if (l.x !== lageRef.current.x || l.y !== lageRef.current.y) setLage(l); }, [key, aus, passen]);
  useEffect(() => {
    if (aus) return;
    const neu = () => { const l = passen(lageRef.current); if (l.x !== lageRef.current.x || l.y !== lageRef.current.y) setLage(l); };
    window.addEventListener("resize", neu); return () => window.removeEventListener("resize", neu);
  }, [aus, passen]);

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (aus || !ref.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (!auchAufSteuer && (e.target as HTMLElement).closest(STEUER)) return;
    zug.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, start: lageRef.current, platz: platzVon(lageRef.current), gezogen: false };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ohne Fang folgt das Teil, solange der Zeiger darüber bleibt */ }
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const z = zug.current; if (!z || z.id !== e.pointerId) return;
    const dx = e.clientX - z.sx, dy = e.clientY - z.sy;
    if (!z.gezogen && Math.hypot(dx, dy) < SCHWELLE) return;
    z.gezogen = true;
    setLage(einpassen({ x: z.start.x + dx, y: z.start.y + dy }, z.platz, { w: window.innerWidth, h: window.innerHeight }, { ganz, sichtbar, sichtbarLinks }));
  };
  const ende = (e: ReactPointerEvent<HTMLElement>) => {
    const z = zug.current; if (!z || z.id !== e.pointerId) return;
    zug.current = null;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* war nicht gefangen */ }
    if (z.gezogen) { merken(key, lageRef.current); eben.current = true; window.setTimeout(() => { eben.current = false; }, 0); }
  };
  const zurueck = () => { setLage(NULL); merken(key, NULL); };
  /** Holt das Teil ganz ins Fenster (zum Beispiel, wenn es an seinem Platz größer geworden ist). */
  const einholen = useCallback(() => {
    if (!ref.current) return;
    const l = einpassen(lageRef.current, platzVon(lageRef.current), { w: window.innerWidth, h: window.innerHeight }, { ganz: true });
    if (l.x !== lageRef.current.x || l.y !== lageRef.current.y) { setLage(l); merken(key, l); }
  }, [ref, key, platzVon]);

  return {
    ref, lage, verschoben: Boolean(lage.x || lage.y), zurueck, einholen,
    style: (aus ? {} : { transform: `translate(${lage.x}px, ${lage.y}px)` }) as CSSProperties,
    griff: { onPointerDown, onPointerMove, onPointerUp: ende, onPointerCancel: ende, onDoubleClick: (e: { target: EventTarget }) => { if (!(e.target as HTMLElement).closest(STEUER)) zurueck(); } },
    /** Für den Klick auf ein verschiebbares Bedienelement: wahr, wenn es ein Tipp war und kein Ziehen. */
    warTipp: () => !eben.current,
  };
}

/**
 * 2.28.131 (Gerätefund Klaus, Tablet geteilt und Handy): kleine Griffe (✦-Knopf, Griff der Seitenleiste) waren kaum zu fassen. Kommt Maus oder Stift
 * auf ≈ 40 px heran oder berührt ein Finger das Teil, trägt es `data-nah` bzw. `data-fasst` – das CSS macht es dann sichtbar größer (≈ 1,5×), solange
 * gezogen wird. Die unsichtbare Tippfläche (≥ 44 px) steht im CSS. Gegenprobe-Schalter `__griffNahAlt` (alter Stand: nie größer).
 */
export const NAH_PX = 40;
export function useNahGross<T extends HTMLElement>(ref: { current: T | null }) {
  useEffect(() => {
    if ((globalThis as { __griffNahAlt?: boolean }).__griffNahAlt) return;
    const nah = (e: PointerEvent) => {
      const el = ref.current; if (!el || e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
      const jetzt = Math.hypot(dx, dy) <= NAH_PX;
      if (jetzt !== (el.dataset.nah === "ja")) { if (jetzt) el.dataset.nah = "ja"; else delete el.dataset.nah; }
    };
    const fasst = (e: PointerEvent) => { const el = ref.current; if (el && el.contains(e.target as Node)) el.dataset.fasst = "ja"; };
    const los = () => { const el = ref.current; if (el) delete el.dataset.fasst; };
    document.addEventListener("pointermove", nah, { passive: true });
    document.addEventListener("pointerdown", fasst, { capture: true, passive: true });
    document.addEventListener("pointerup", los, true); document.addEventListener("pointercancel", los, true);
    return () => { document.removeEventListener("pointermove", nah); document.removeEventListener("pointerdown", fasst, true); document.removeEventListener("pointerup", los, true); document.removeEventListener("pointercancel", los, true); };
  }, [ref]);
}

const GROESSE_MIN = { w: 360, h: 260 };
/** Drei Größen des ✦-Fensters (Klaus 01.12.2026): „klein“ = nur die Eingabezeile, als Kästchen zum Hinschieben (wie der kleine
 *  Copilot in anderen Programmen); „normal“; „voll“ = ganzer Bildschirm zum Arbeiten. */
export type Stufe = "klein" | "normal" | "voll";
const STUFEN: Stufe[] = ["klein", "normal", "voll"];
/** Größe des ✦-Fensters. Am Desktop lässt es sich in „normal“ an der Ecke größer und kleiner ziehen (CSS `resize`); Stufe und
 *  Maß werden je Gerät gemerkt. Die Höhe steht zusätzlich als `--ki-h` am Fenster, damit das Gespräch darin mitwächst. */
export function useFensterGroesse<T extends HTMLElement>(ref: { current: T | null }, key: string) {
  const [stufe, setStufeRoh] = useState<Stufe>(() => { try { const v = localStorage.getItem(`${key}_stufe`) as Stufe | null; return v && STUFEN.includes(v) ? v : "normal"; } catch { return "normal"; } });
  const [groesse] = useState<{ w: number; h: number } | null>(() => { try { const g = JSON.parse(localStorage.getItem(key) || "null") as { w: number; h: number } | null; return g && g.w >= GROESSE_MIN.w && g.h >= GROESSE_MIN.h ? g : null; } catch { return null; } });
  const stufeRef = useRef(stufe); stufeRef.current = stufe;
  const setStufe = (v: Stufe) => {
    // Das an der Ecke gezogene Maß gehört zu „normal“; in den anderen Stufen darf es nicht am Fenster hängen bleiben.
    const el = ref.current;
    if (el && stufeRef.current === "normal" && v !== "normal" && el.style.width && el.style.height) gemerkt.current = { w: el.offsetWidth, h: el.offsetHeight };
    setStufeRoh(v);
    try { if (v === "normal") localStorage.removeItem(`${key}_stufe`); else localStorage.setItem(`${key}_stufe`, v); } catch { /* gilt bis zum Neuladen */ }
  };
  const gemerkt = useRef<{ w: number; h: number } | null>(groesse);
  useEffect(() => {
    const el = ref.current; if (!el || typeof ResizeObserver === "undefined") return;
    let erste = true, t = 0;
    const ro = new ResizeObserver(() => {
      el.style.setProperty("--ki-h", `${el.clientHeight}px`);
      if (erste) { erste = false; return; }
      // Nur was der Nutzer in „normal“ an der Ecke gezogen hat, steht als Maß am Element selbst.
      if (stufeRef.current !== "normal" || !el.style.width || !el.style.height) return;
      window.clearTimeout(t);
      t = window.setTimeout(() => { const g = { w: Math.round(el.offsetWidth), h: Math.round(el.offsetHeight) }; if (g.w < GROESSE_MIN.w || g.h < GROESSE_MIN.h) return; gemerkt.current = g; try { localStorage.setItem(key, JSON.stringify(g)); } catch { /* gilt bis zum Neuladen */ } }, 250);
    });
    ro.observe(el); return () => { ro.disconnect(); window.clearTimeout(t); };
  }, [ref, key]);
  const desktop = typeof window !== "undefined" && window.matchMedia?.("(min-width: 900px) and (pointer: fine)").matches;
  const g = gemerkt.current;
  // In „klein“ und „voll“ bestimmt die Stufe das Maß (leere Angabe räumt ein gezogenes Maß vom Element).
  const style: CSSProperties = stufe === "normal" ? (desktop && g ? { width: Math.min(g.w, window.innerWidth - 16), height: Math.min(g.h, window.innerHeight - 16) } : {}) : { width: "", height: "" };
  return { stufe, setStufe, style };
}

/** Der ✦-Knopf: ein Tipp öffnet „Mit KI arbeiten“, Ziehen setzt ihn an einen anderen Platz (bleibt ganz im Fenster). */
export function KiKnopf({ titel, onOeffnen }: { titel: string; onOeffnen: () => void }) {
  const flug = useVerschiebbar<HTMLButtonElement>("familienakte_ki_knopf_lage_v1", { ganz: true, auchAufSteuer: true });
  useNahGross(flug.ref);
  const [da, setDa] = useState(false);
  useEffect(() => { setDa(true); }, []);
  // Am <body>, damit der Knopf auch über Vollbild-Rahmen (Postfach, Discovery) und Dialogen bleibt (Klaus 01.12.2026: „immer oben“).
  const knopf = <button type="button" ref={flug.ref} className="ki-fab" style={flug.style} {...flug.griff} onDoubleClick={undefined}
    onClick={() => { if (flug.warTipp()) onOeffnen(); }} aria-label="Mit KI arbeiten" title={titel} data-ki-knopf-verschoben={flug.verschoben ? "ja" : undefined}><Sparkles size={20}/></button>;
  return da ? createPortal(knopf, document.body) : null;
}
