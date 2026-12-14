"use client";
// Aktionszeile einer Karte (Knopfmaß-Zusatz „Handy“, Klaus 10.12.2026 über HS2; Vorbild: Bibliothekszeile).
// ≤ 600 px: bekannte Handlungen nur als quadratischer Symbolknopf (`icon-button`, 32×32, aria-label + title), der Hauptknopf mit Wort,
// weniger bekannte Handlungen im Menü „⋯ Mehr“ mit Text – alles in EINER Zeile. Ab 601 px: alle als Symbol + Text in einer Reihe.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { sperrKnopf, type Sperre } from "./gesperrt";
import { MoreHorizontal } from "lucide-react";

export type Aktion = {
  id: string;
  /** Wort der Handlung (ab 601 px sichtbar; am Handy Name im Symbolknopf bzw. Text im Menü). */
  text: string;
  /** Kürzeres Wort für den Hauptknopf am Handy. */
  kurz?: string;
  symbol?: ReactNode;
  /** symbol = bekannte Handlung (Teilen, Drucken, Löschen, Ansehen …), haupt = Hauptknopf mit Wort, mehr = am Handy im Menü „⋯ Mehr“. */
  art: "symbol" | "haupt" | "mehr";
  onClick: () => void;
  disabled?: boolean;
  /** Gesperrt mit Grund und offenem Schritt (Regel „Zustände“): der Knopf bleibt antippbar und führt dorthin. */
  sperre?: Sperre | null | false;
  gefahr?: boolean;
  titel?: string;
  /** data-Attribute für Proben und Wegemessung (bleiben an genau einem Knopf). */
  data?: Record<string, string>;
};

/** Schmale Ansicht (≤ 600 px) – dieselbe Grenze wie das Knopfmaß. */
export function useSchmal(): boolean {
  const abfrage = "(max-width: 600px)";
  const [schmal, setSchmal] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.(abfrage).matches);
  useEffect(() => {
    const m = window.matchMedia?.(abfrage); if (!m) return;
    const neu = () => setSchmal(m.matches); neu();
    m.addEventListener("change", neu); return () => m.removeEventListener("change", neu);
  }, []);
  return schmal;
}

/** Menü „⋯ Mehr“ – auch für die Auswahl-Leiste (dort sind die Beschriftungen Knoten, z. B. mit Zähler). */
export function MehrMenue({ aktionen }: { aktionen: Array<Omit<Aktion, "text" | "art"> & { text: ReactNode }> }) {
  const [offen, setOffen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!offen) return;
    const weg = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOffen(false); };
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") setOffen(false); };
    document.addEventListener("pointerdown", weg); document.addEventListener("keydown", taste);
    return () => { document.removeEventListener("pointerdown", weg); document.removeEventListener("keydown", taste); };
  }, [offen]);
  return <span className="mehr-menue" ref={ref}>
    <button type="button" className="icon-button" aria-label="Mehr" title="Mehr" aria-haspopup="menu" aria-expanded={offen} onClick={() => setOffen((o) => !o)} data-aktion-mehr><MoreHorizontal size={16} aria-hidden="true"/></button>
    {offen && <span className="mehr-liste" role="menu">
      {aktionen.map((a) => <button key={a.id} type="button" role="menuitem" className={a.gefahr ? "gefahr" : undefined} disabled={a.disabled} title={a.titel} onClick={() => { setOffen(false); a.onClick(); }} {...a.data}>{a.symbol}<span>{a.text}</span></button>)}
    </span>}
  </span>;
}

export function AktionsLeiste({ aktionen, klein = false, zusatz, className = "" }: { aktionen: Aktion[]; /** Knöpfe der Eingangszeile (`klein`). */ klein?: boolean; zusatz?: ReactNode; className?: string }) {
  const schmal = useSchmal();
  const groesse = klein ? "klein" : "compact-button";
  const mehr = schmal ? aktionen.filter((a) => a.art === "mehr") : [];
  return <div className={`aktionszeile ${className}`.trim()} data-aktionszeile>
    {aktionen.filter((a) => !(schmal && a.art === "mehr")).map((a) => {
      if (schmal && a.art === "symbol") return <button key={a.id} type="button" className={`icon-button${a.gefahr ? " aktion-gefahr" : ""}`} aria-label={a.text} disabled={a.disabled} {...sperrKnopf(a.sperre, a.onClick, a.titel || a.text)} {...a.data}>{a.symbol}</button>;
      const primaer = a.art === "haupt";
      return <button key={a.id} type="button" className={`button ${primaer ? "primary" : "secondary"} ${groesse}${a.gefahr ? " gefahr" : ""}`} disabled={a.disabled} {...sperrKnopf(a.sperre, a.onClick, a.titel)} {...a.data}>{a.symbol}{a.kurz ? <><span className="nur-breit">{a.text}</span><span className="nur-schmal">{a.kurz}</span></> : <span>{a.text}</span>}</button>;
    })}
    {mehr.length > 0 && <MehrMenue aktionen={mehr}/>}
    {zusatz}
  </div>;
}
