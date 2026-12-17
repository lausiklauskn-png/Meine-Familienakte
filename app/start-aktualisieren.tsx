"use client";

import { RefreshCw } from "lucide-react";
import { useEffect, useLayoutEffect, useState, type RefObject } from "react";

/**
 * Gerätetest 2.28.106 (Klaus 08.12.2026), Vorlage `docs/vorschau/startseite-2026-12-08.html`:
 *  - `AkTitel`/`AkPassen`: Schrift der Startkästen passt immer. Alle Überschriften gleich groß, alle Zahlen gleich groß und auf einer
 *    Linie; passt ein Wort nicht, erst kleiner (nicht unter 11px), dann das kürzere Wort („Termine & Fristen“ → „Termine/Fristen“ →
 *    „Termine“). Nichts bricht im Wort um, nichts geht über die Kante – auch bei 320px und 5 Kästen.
 *  - `AktualisierenKnopf`: ⟳ „Aktualisieren“ (Fund 8) – dreht, solange es läuft. Das Zeichen ⟳ heißt in der App nur noch das;
 *    „neue Fassung laden“ der Web-App trägt ein eigenes Zeichen (`PwaAktualisieren`).
 */

/** Überschrift eines Kastens mit kürzeren Fassungen; gezeigt wird eine (data-w am <b>, von AkPassen gesetzt). */
export function AkTitel({ l }: { l: string[] }) {
  return <b data-l={l.length}>{l.map((t) => <span key={t}>{t}</span>)}</b>;
}

const passt = (el: HTMLElement) => el.scrollWidth <= el.clientWidth + 0.5;

/** Misst und setzt Schriftgröße und Wortfassung aller Kästen der Reihe. Rein im DOM (style, data-*), React bleibt unberührt. */
export function akPassen(reihe: HTMLElement) {
  const ks = Array.from(reihe.querySelectorAll<HTMLElement>(":scope > .ak-z"));
  if (!ks.length) return;
  const eng = reihe.clientWidth <= 480;
  if (eng) reihe.dataset.eng = ""; else delete reihe.dataset.eng;
  const bs = ks.map((k) => k.querySelector<HTMLElement>(":scope > b")).filter((b): b is HTMLElement => !!b);
  const zahl = bs.map((b) => Math.max(1, Number(b.dataset.l) || b.children.length || 1));
  const setzen = (w: number[], f: number) => bs.forEach((b, i) => { b.dataset.w = String(w[i]); b.style.fontSize = `${f}px`; });
  const waehle = (f: number): number[] | null => {
    const w: number[] = [];
    for (let i = 0; i < bs.length; i++) {
      const b = bs[i]; b.style.fontSize = `${f}px`; let n = -1;
      for (let s = 0; s < zahl[i]; s++) { b.dataset.w = String(s); if (passt(b)) { n = s; break; } }
      if (n < 0) return null; w.push(n);
    }
    return w;
  };
  const suchen = () => {
    let best: { f: number; w: number[]; st: number } | null = null;
    for (let f = eng ? 14 : 16; f >= 11; f -= 0.5) {
      const w = waehle(f); if (!w) continue;
      const st = w.reduce((a, b) => a + b, 0);
      if (!best || st < best.st) best = { f, w, st };
      if (st === 0) break;
    }
    return best;
  };
  const ems = ks.map((k) => k.querySelector<HTMLElement>(":scope > em")).filter((e): e is HTMLElement => !!e);
  let z = eng ? 16 : 24;
  const groesse = () => ems.forEach((e) => { e.style.fontSize = `${z}px`; });
  groesse(); // zuerst die Zahl: am Handy steht sie neben der Bezeichnung und nimmt ihr Platz
  // Nie unter 11px (Klaus 08.12.): passt selbst das kürzeste Wort nicht, rücken die Kästen dichter (wenig Rand, enge Lücke).
  delete reihe.dataset.dicht; delete reihe.dataset.hoch;
  let best = suchen();
  if (!best && eng) { reihe.dataset.dicht = ""; best = suchen(); }
  // Sehr schmal (um 320 px): passen Bezeichnung und Zahl nicht nebeneinander, steht die Bezeichnung über der Zahl (weiter kompakt).
  if (!best && eng) { reihe.dataset.hoch = ""; best = suchen(); }
  if (best) setzen(best.w, best.f);
  else setzen(zahl.map((n) => n - 1), 11);
  while (z > 13 && ems.some((e) => !passt(e))) { z -= 1; groesse(); }
}

/** Hängt die Messung an die Reihe: beim Zeichnen, bei jeder Größenänderung und wenn sich Inhalt ändert (schluessel). */
export function AkPassen({ reihe, schluessel }: { reihe: RefObject<HTMLElement | null>; schluessel: string }) {
  useLayoutEffect(() => { if (reihe.current) akPassen(reihe.current); }, [reihe, schluessel]);
  useEffect(() => {
    const el = reihe.current; if (!el || typeof ResizeObserver === "undefined") return undefined;
    let breite = el.clientWidth;
    const ro = new ResizeObserver(() => { if (el.clientWidth !== breite) { breite = el.clientWidth; akPassen(el); } });
    ro.observe(el);
    // Kasten dazu, weg oder verschoben (Ziehen, ein fünfter Kasten): neu messen.
    const mo = typeof MutationObserver === "undefined" ? null : new MutationObserver(() => akPassen(el));
    mo?.observe(el, { childList: true });
    // Schrift (Größe A+/A−) geladen oder geändert: neu messen.
    void document.fonts?.ready?.then(() => akPassen(el));
    return () => { ro.disconnect(); mo?.disconnect(); };
  }, [reihe]);
  return null;
}

/** Ein Weg für jedes ⟳: die Seite (health-portal) meldet, was „Aktualisieren“ tut; nurKalender = ⟳ am Kalender. */
let aktualisierer: ((nurKalender: boolean) => Promise<void>) | null = null;
export function aktualisiererSetzen(fn: ((nurKalender: boolean) => Promise<void>) | null) { aktualisierer = fn; }
export async function aktualisieren(nurKalender = false) { if (aktualisierer) await aktualisierer(nurKalender); }

/** Runder Knopf ⟳ „Aktualisieren“. `hell`: weiß auf dem blauen Feld der Startseite. */
export function AktualisierenKnopf({ onLos, hell = false, titel = "Aktualisieren: Tresor abholen, Kalender abgleichen, Postfach nachsehen" }: { onLos: () => Promise<void>; hell?: boolean; titel?: string }) {
  const [laeuft, setLaeuft] = useState(false);
  const los = async () => { if (laeuft) return; setLaeuft(true); try {
    const v = (window as unknown as { __aktualisierenVerzoegerung?: number }).__aktualisierenVerzoegerung; // nur Proben: langsames Gerät/Netz
    if (v) await new Promise((r) => setTimeout(r, v));
    await onLos(); } finally { setLaeuft(false); } };
  return <button type="button" className={`aktualisieren-knopf${hell ? " hell" : ""}${laeuft ? " dreht" : ""}`} onClick={() => void los()} aria-busy={laeuft}
    title={titel} aria-label={titel} data-aktualisieren={laeuft ? "laeuft" : "bereit"}><RefreshCw size={18}/></button>;
}
