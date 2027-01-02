"use client";
// Video-Handbuch (Klaus 01.01.2027: eine kleine Strich-Kamera oben, dahinter das Kapitel zur offenen Ansicht; in der Hilfe alle Kapitel). Baustein byte-gleich aus Workflow PDF Pro: public/vendor/video-handbuch.
// Ins Netz geht er erst nach einem Tipp. Fest stehen hier nur die Kennungen der Kapitel; Titel, Zeiten und Größen kommen aus der Liste der Videoseite.
import { useEffect, useRef } from "react";
import type { SectionId } from "./portal-types";
import { zumOffenenSchritt } from "./gesperrt";

type Handbuch = { kamera: () => HTMLElement; zeigen: () => void; liste: (ort: HTMLElement | null, vorher?: () => void) => HTMLElement; zu: () => boolean };
type Baustein = { einrichten: (o: { video: string; ansicht: () => string[]; coep?: () => boolean; rahmen?: () => boolean }) => Handbuch };
/** Ansicht → Kapitel, das wichtigste zuerst: ab Fassung 3 spielt ein Tipp gleich dieses. Ohne Kapitel keine Kamera. */
export const KAPITEL: Partial<Record<SectionId, string[]>> = { overview: ["ueberblick", "familie", "laeuft-noch", "suche"], family: ["personen"], inbox: ["ablegen"], organizer: ["ablegen"], stapel: ["ablegen"], documents: ["suche", "ablegen"], inventory: ["suche"], correspondence: ["zusammenhang"], mappen: ["zusammenhang"], home: ["lebensbereiche"], vehicles: ["lebensbereiche"], purchases: ["lebensbereiche"], health: ["lebensbereiche"], medical: ["lebensbereiche"], benefits: ["lebensbereiche"], work: ["lebensbereiche"], cockpit: ["laeuft-noch"], reminders: ["kalender"], security: ["sicher"], assistant: ["co-pilot"] };
let ansicht: SectionId = "overview", laedt: Promise<Handbuch | null> | null = null, da: Handbuch | null = null;
/** Skript und Aussehen liegen in der App; geladen werden sie erst nach dem Aufbau der Seite. */
const handbuch = () => laedt ||= new Promise<Handbuch | null>((ja) => {
  const w = window as unknown as { FPVideoHandbuch?: Baustein; PBNetwork?: { offline: boolean } }, adresse = (d: string) => new URL(`vendor/video-handbuch/${d}`, document.baseURI).href;
  const los = () => ja(da = w.FPVideoHandbuch ? w.FPVideoHandbuch.einrichten({ video: "familienakte-erklaervideo", ansicht: () => KAPITEL[ansicht] || [], coep: () => window.crossOriginIsolated === true, rahmen: () => !w.PBNetwork?.offline }) : null);
  const css = document.createElement("link"); css.rel = "stylesheet"; css.href = adresse("pro-video-handbuch.css"); document.head.append(css);
  const s = document.createElement("script"); s.src = adresse("pro-video-handbuch.js"); s.onload = los; s.onerror = () => { laedt = null; ja(null); }; document.head.append(s);
});
/** Ist das Internet in der App aus, sagt sie das, statt das Laden scheitern zu lassen. */
const internetAus = (e: MouseEvent) => { const k = (e.target as Element).closest<HTMLElement>("[data-fpv-kamera], [data-fpv-zeigen]"); if (!k || !(window as unknown as { PBNetwork?: { offline: boolean } }).PBNetwork?.offline || document.querySelector(".fpv-fenster")) return; e.preventDefault(); e.stopImmediatePropagation(); zumOffenenSchritt({ grund: "Das Internet ist in der App ausgeschaltet. Schalte es oben ein, dann noch einmal." }, k); };
/** Die Kamera im Kopf. */
export function VideoKamera({ seite }: { seite: SectionId }) {
  const ort = useRef<HTMLSpanElement>(null); ansicht = seite;
  useEffect(() => { let weg = false; const u = window.setTimeout(() => void handbuch().then((v) => { if (!weg && v && ort.current && !ort.current.firstChild) ort.current.append(v.kamera()); da?.zeigen(); }), da ? 0 : 800); const o = ort.current; o?.addEventListener("click", internetAus, true); const zurueck = (e: Event) => { if (da?.zu()) { e.preventDefault(); e.stopImmediatePropagation(); } }; window.addEventListener("familienakte:zurueck", zurueck, true); return () => { weg = true; window.clearTimeout(u); o?.removeEventListener("click", internetAus, true); window.removeEventListener("familienakte:zurueck", zurueck, true); }; }, []);
  useEffect(() => { da?.zeigen(); }, [seite]);
  return <span ref={ort} className="video-kamera" data-video-kamera={KAPITEL[seite] ? "da" : "keine"}/>;
}
/** Alle Kapitel, oben in der Hilfe. */
export function VideoKapitel() {
  const ort = useRef<HTMLDivElement>(null);
  useEffect(() => { let weg = false; const o = ort.current; o?.addEventListener("click", internetAus, true); void handbuch().then((v) => { if (!weg && v && ort.current && !ort.current.firstChild) v.liste(ort.current); }); return () => { weg = true; o?.removeEventListener("click", internetAus, true); }; }, []);
  return <section className="card video-kapitel" ref={ort} data-video-kapitel/>;
}
