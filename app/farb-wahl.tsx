import { useEffect, useRef, useState } from "react";
import { FARBEN, farbReihen } from "../lib/kalender-ansicht";

/** 20 Farben als kleine Punkte in zwei gleich langen Reihen über die ganze Breite (Klaus 02.12.: „immer eine glatte Zahl“). */
export function FarbWahl({ wert, onChange }: { wert: string | null; onChange: (f: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [breite, setBreite] = useState(300);
  useEffect(() => { const el = ref.current; if (!el) return; const mess = () => setBreite(el.clientWidth || 300); mess(); const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(mess) : null; ro?.observe(el); return () => ro?.disconnect(); }, []);
  const { jeReihe, zeigen } = farbReihen(breite);
  const liste = FARBEN.slice(0, zeigen); if (wert && !liste.some((f) => f.id === wert)) { const f = FARBEN.find((x) => x.id === wert); if (f) liste[liste.length - 1] = f; }
  return <div className="mk-farben" role="radiogroup" aria-label="Farbe" ref={ref} style={{ gridTemplateColumns: `repeat(${jeReihe}, 1fr)` }} data-mk-farben>
    {liste.map((f) => <button type="button" key={f.id} role="radio" aria-checked={f.id === wert} className={`mk-fpunkt${f.id === wert ? " an" : ""}`} style={{ background: f.wert }} onClick={() => onChange(f.id)} aria-label={f.name} title={f.name} data-mk-farbe={f.id}/>)}
  </div>;
}
