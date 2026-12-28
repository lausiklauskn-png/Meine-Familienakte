/**
 * 2.28.147 (Klaus' Gerätetest: „Nicht verknüpfen“ zeigte nicht, dass etwas passiert ist): die eine Rückmeldung für „Verknüpfen“ und „Nicht verknüpfen“ – im Prüf-Fenster des Eingangs,
 * bei „Erinnerung strukturieren“ und in „Mögliche Zusammenhänge prüfen“. Der Kasten klappt auf eine Zeile zusammen, mit Weg zurück. Vorleser: der Satz ist role=status,
 * die Tastatur steht danach auf dem ersten Knopf der Zeile (der getippte ist ja weg).
 */
import { useEffect, useRef } from "react";

export type KontextStand = "verknuepft" | "abgelehnt";
export function KontextZeile({ stand, name, was = "diese Unterlage", schon = false, fokus = true, laeuft = false, onZurueck, onAnders }: { stand: KontextStand; /** Name des Vorgangs */ name: string; /** wofür die Ablehnung gilt */ was?: string; /** schon gespeichert (nicht erst beim Speichern) */ schon?: boolean; /** Tastatur hierher holen */ fokus?: boolean; laeuft?: boolean; onZurueck: () => void; onAnders?: () => void }) {
  const knopf = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (fokus) knopf.current?.focus({ preventScroll: true }); }, [stand, fokus]);
  return <div className="vorbild-reihe kontext-zeile" data-kontext-zeile={stand}>
    <span className="vorbild-satz" role="status" data-kontext-stand={stand}>{stand === "verknuepft" ? <>{schon ? "Verknüpft" : "Wird verknüpft"} mit „{name}“.</> : <>Nicht verknüpft. Dieser Vorschlag kommt für {was} nicht wieder.</>}</span>
    <button ref={knopf} type="button" className="button secondary compact-button" aria-busy={laeuft || undefined} onClick={onZurueck} data-kontext-zurueck>{stand === "verknuepft" ? "Lösen" : "Rückgängig"}</button>
    {onAnders && <button type="button" className="text-link" onClick={onAnders} data-kontext-anders>Anderen Vorgang wählen</button>}
  </div>;
}
