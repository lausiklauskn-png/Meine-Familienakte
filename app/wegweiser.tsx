/** Wegweiser im ✦-Fenster (Gerätetest 02.12.2026, Entwurf Punkt 6; Klaus: „Habe ich eine Frage, muss ich sie an jeder Stelle
 *  stellen können, und die KI lenkt mich dahin“). Beim Tippen oder Sprechen stehen bis zu drei passende Orte der Familienakte
 *  darunter, mit „Dorthin“. Ohne KI und ohne Netz: dieselbe Ortssuche wie das Suchfeld (orteSuchen in app/portal-suche.ts).
 *  Ein Tipp führt nur hin; gehandelt wird dort. */
import { ChevronRight } from "lucide-react";
import { useMemo } from "react";
import type { SearchResult } from "./portal-suche";

export type Wegweiser = { finden: (text: string) => SearchResult[]; gehen: (ort: SearchResult) => void };

export function WegweiserZeile({ text, wegweiser }: { text: string; wegweiser?: Wegweiser }) {
  const orte = useMemo(() => (wegweiser && text.trim().length >= 3 ? wegweiser.finden(text).slice(0, 3) : []), [text, wegweiser]);
  if (!wegweiser || !orte.length) return null;
  return <div className="wegweiser" data-wegweiser aria-label="Orte in der Familienakte">
    <span className="wegweiser-titel">Dorthin:</span>
    {orte.map((o) => <button type="button" key={o.id} className="wegweiser-knopf" onClick={() => wegweiser.gehen(o)} title={o.bereich ? `${o.bereich} › ${o.title}` : o.title} data-wegweiser-ort={o.title}>{o.title} <ChevronRight size={14}/></button>)}
  </div>;
}
