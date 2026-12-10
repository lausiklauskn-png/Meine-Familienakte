// Kacheln „Neue Unterlagen erfassen“ im Eingang (B5, HS2 10.12.2026). Vorher sechs Kacheln je 90 px untereinander = 81 % der
// Handyhöhe. Jetzt: alle Kacheln gleich groß (Raster mit gleichen Spalten und gleichen Zeilen), am Handy drei nebeneinander ohne
// Untertext; die Schrift wird für ALLE Kacheln gemeinsam kleiner, bis jedes Wort in seine Kachel passt (nicht unter 11 px).
// Umbrochen wird nur an Leerzeichen und „/“ – nie mitten im Wort, auch nicht am Bindestrich („Datei-Organizer“).
import { useLayoutEffect, useRef } from "react";

export type EingangKachel = { key: string; symbol: React.ReactNode; lang: string; kurz: string; klein: string; onClick: () => void; disabled?: boolean; daten?: Record<string, string> };

/** Wörter einzeln, jedes ohne Umbruch; zwischen ihnen ein normales Leerzeichen (dort darf umbrochen werden). */
const woerter = (t: string) => t.split(" ").map((w, i) => <span key={i}>{i ? " " : ""}<span className="ek-wort">{w}</span></span>);

export const KACHEL_SCHRIFT = { gross: 14, klein: 11, schritt: 0.5 } as const;

/** Setzt die gemeinsame Schriftgröße: die größte, bei der jedes sichtbare Wort in seine Kachel passt. Rein im DOM. */
export function kachelnPassen(raster: HTMLElement) {
  const worte = () => Array.from(raster.querySelectorAll<HTMLElement>(".ek-titel .ek-wort")).filter((w) => w.offsetParent !== null);
  const passt = () => worte().every((w) => { const t = w.closest<HTMLElement>(".ek-titel")!; return w.getBoundingClientRect().width <= t.clientWidth + 0.5; });
  let f: number = KACHEL_SCHRIFT.gross;
  raster.style.setProperty("--ek-schrift", `${f}px`);
  delete raster.dataset.eng;
  while (f > KACHEL_SCHRIFT.klein && !passt()) { f -= KACHEL_SCHRIFT.schritt; raster.style.setProperty("--ek-schrift", `${f}px`); }
  // Sehr schmal (unter 360 px): reicht selbst 11 px nicht, rückt der Rand der Kacheln zusammen (wie die Startseite, „dicht“).
  if (!passt()) raster.dataset.eng = "";
  raster.dataset.schrift = String(f);
}

export function EingangKacheln({ kacheln }: { kacheln: EingangKachel[] }) {
  const raster = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const r = raster.current; if (!r) return;
    kachelnPassen(r);
    const ro = new ResizeObserver(() => kachelnPassen(r)); ro.observe(r);
    return () => ro.disconnect();
  }, [kacheln.map((k) => k.lang + k.kurz).join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="central-source-grid eingang-kacheln" ref={raster} data-eingang-kacheln={kacheln.length}>
    {kacheln.map((k) => <button key={k.key} type="button" className="intake-source eingang-kachel" onClick={k.onClick} disabled={k.disabled} title={`${k.lang} – ${k.klein}`} aria-label={k.lang} data-kachel={k.key} {...k.daten}>
      <span className="ek-symbol" aria-hidden="true">{k.symbol}</span>
      <span className="ek-text"><strong className="ek-titel"><span className="ek-lang">{woerter(k.lang)}</span><span className="ek-kurz" aria-hidden="true">{woerter(k.kurz)}</span></strong><small>{k.klein}</small></span>
    </button>)}
  </div>;
}
