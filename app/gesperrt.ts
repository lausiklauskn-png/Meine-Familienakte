// Gesperrter Knopf, der nicht stumm ist (Regel „Zustände“, Klaus 14.12.2026 über HS2): Ein gesperrter Knopf sieht gesperrt aus, nennt
// den Grund (title + aria-describedby) und führt beim Antippen zum offenen Schritt – statt nichts zu tun.
//   <button {...sperrKnopf(sperre, onClick, title)}>…</button>
// `sperre` leer = normaler Knopf. Mit Sperre bleibt der Knopf antippbar (`aria-disabled`, nicht `disabled` – ein echter gesperrter
// Knopf schluckt den Tipp): der Tipp zeigt den Grund in einer kleinen Blase am Knopf und springt zum Ziel (Stelle auf der Seite
// oder Funktion, die dorthin führt). Echtes `disabled` bleibt für „läuft gerade“ (Zähler im Knopf).
import type { MouseEvent } from "react";
import { hierZumZiel } from "./sprung";

export type Sperre = {
  /** Was fehlt, in einem kurzen Satz („Erst eine Unterlage anhaken.“). */
  grund: string;
  /** Der offene Schritt: Stelle auf der Seite (CSS-Auswahl) oder eine Funktion, die dorthin führt. */
  ziel?: string | (() => void);
};

let blase: HTMLElement | null = null, weg = 0;
/** Zeigt den Grund am Knopf (4 s) und führt zum offenen Schritt. */
export function zumOffenenSchritt(sperre: Sperre, am?: HTMLElement | null) {
  if (typeof document !== "undefined") {
    blase?.remove(); window.clearTimeout(weg);
    const b = blase = document.createElement("div");
    b.className = "gesperrt-grund"; b.setAttribute("role", "status"); b.dataset.gesperrtGrund = ""; b.textContent = sperre.grund;
    document.body.appendChild(b);
    const r = am?.getBoundingClientRect();
    const breite = Math.min(280, window.innerWidth - 16); b.style.maxWidth = `${breite}px`;
    const links = r ? Math.max(8, Math.min(window.innerWidth - b.offsetWidth - 8, r.left)) : 8;
    const oben = r ? (r.bottom + 6 + b.offsetHeight < window.innerHeight ? r.bottom + 6 : Math.max(8, r.top - b.offsetHeight - 6)) : 8;
    b.style.left = `${links}px`; b.style.top = `${oben}px`;
    weg = window.setTimeout(() => { b.remove(); if (blase === b) blase = null; }, 4000);
  }
  if (typeof sperre.ziel === "function") sperre.ziel();
  else if (sperre.ziel) hierZumZiel(sperre.ziel, { nurWennNoetig: true });
}

/** Eigenschaften für einen Knopf, der gesperrt sein kann. */
export function sperrKnopf(sperre: Sperre | null | undefined | false, onClick: () => void, title?: string) {
  if (!sperre) return { onClick, title };
  return {
    "aria-disabled": true as const, "data-gesperrt": sperre.grund, title: sperre.grund,
    onClick: (e: MouseEvent<HTMLElement>) => { e.preventDefault(); zumOffenenSchritt(sperre, e.currentTarget); },
  };
}
