/** Laufanzeige beim Einlesen (Klaus 03.12.2026: „sofort nach dem Tipp, dazu ‚Datei n von N‘ und ein Balken“).
 *  B7 (HS2 10.12.2026): jetzt der gemeinsame Baustein `Fortschritt` – benannt, Balken statt drehender Punkte; solange die Menge
 *  nicht bekannt ist, läuft ein Streifen. */
import type { ReactNode } from "react";
import { Fortschritt } from "./fortschritt";

export type Lauf = { text: string; n?: number; gesamt?: number };

export function LaufAnzeige({ lauf, aktion }: { lauf: Lauf | null; /** z. B. „Anhalten“ */ aktion?: ReactNode }) {
  if (!lauf) return null;
  const mitZahl = typeof lauf.gesamt === "number" && lauf.gesamt > 0;
  const n = Math.min(lauf.n || 0, lauf.gesamt || 0);
  return <div className="lauf-anzeige" aria-live="polite" data-lauf-anzeige={mitZahl ? `${n}/${lauf.gesamt}` : "start"}>
    <Fortschritt name={lauf.text.replace(/[:\s…]+$/, "")} n={mitZahl ? n : undefined} gesamt={mitZahl ? lauf.gesamt : undefined} aktion={aktion}/>
  </div>;
}
