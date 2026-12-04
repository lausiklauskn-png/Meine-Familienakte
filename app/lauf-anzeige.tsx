/** Laufanzeige beim Einlesen (Klaus 03.12.2026: „drehende Punkte sofort nach dem Tipp, dazu ‚Datei n von N‘ und ein Balken“).
 *  Die Punkte stehen sofort da, auch bevor etwas gezählt ist; Zahl und Balken kommen dazu, sobald die Menge bekannt ist. */
export type Lauf = { text: string; n?: number; gesamt?: number };

export function LaufAnzeige({ lauf }: { lauf: Lauf | null }) {
  if (!lauf) return null;
  const mitZahl = typeof lauf.gesamt === "number" && lauf.gesamt > 0;
  const n = Math.min(lauf.n || 0, lauf.gesamt || 0);
  return <div className="lauf-anzeige denkt" role="status" aria-live="polite" data-lauf-anzeige={mitZahl ? `${n}/${lauf.gesamt}` : "start"}>
    <i className="punkte" aria-hidden="true"><b></b><b></b><b></b></i>
    <span>{lauf.text}{mitZahl ? ` ${n} von ${lauf.gesamt}` : " …"}</span>
    {mitZahl && <progress max={lauf.gesamt} value={n} aria-label={lauf.text}/>}
  </div>;
}
