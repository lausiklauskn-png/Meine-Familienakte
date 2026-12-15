/**
 * Aktivitätszeichen (2.28.120, HS2 nach Klaus' Tablet-Test der 119): 3–4 kleine Punkte in der Farbe der App, die sich bewegen – beim Lesen
 * (Seite holen) ein Lauf von links nach rechts, beim Erkennen (Texterkennung) ein Hüpfen. Steht auf derselben Zeile vor dem Balken.
 * Bei „weniger Bewegung“ (prefers-reduced-motion) pulsieren sie ruhig. Bewegt sich über 60 s nichts (`bewegt` = Zeit der letzten Seite),
 * stehen die Punkte und es kommt „hängt? Anhalten / Neu starten“. Ohne App-Namen; Farbe aus `--green` (Ersatz Grün).
 */
import { useEffect, useState } from "react";

export const HAENGT_AB = 60000;

export function Aktiv({ art = "lesen", bewegt, onAnhalten, onNeu }: { art?: "lesen" | "erkennen"; bewegt?: number; onAnhalten?: () => void; onNeu?: () => void }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 2000); return () => clearInterval(t); }, []);
  const ab = (globalThis as { __stapelHaengtAb?: number }).__stapelHaengtAb ?? HAENGT_AB; // Proben dürfen die Grenze senken
  const steht = !!bewegt && Date.now() - bewegt > ab;
  return <span className="stapel-aktiv-zeile">
    <span className={`stapel-aktiv ${art}${steht ? " steht" : ""}`} aria-hidden="true" data-stapel-aktiv={steht ? "steht" : art}><i/><i/><i/><i/></span>
    {steht && <span className="stapel-haengt" role="status" data-stapel-haengt>hängt?{onAnhalten && <> <button type="button" className="text-link" onClick={onAnhalten}>Anhalten</button></>}{onNeu && <> / <button type="button" className="text-link" onClick={onNeu}>Neu starten</button></>}</span>}
  </span>;
}

/** Ein benannter Balken (Regel „Fortschritt“): Seite n von N; ohne bekannte Menge ein laufender Streifen. */
export function Balken({ n, gesamt, name }: { n?: number; gesamt?: number; name: string }) {
  const bekannt = !!gesamt && gesamt > 0 && n !== undefined;
  return <span className={`stapel-balken${bekannt ? "" : " streifen"}`} role="progressbar" aria-label={name} {...(bekannt ? { "aria-valuenow": n, "aria-valuemin": 0, "aria-valuemax": gesamt } : {})} data-stapel-balken={bekannt ? `${n}/${gesamt}` : "streifen"}>
    <i style={bekannt ? { width: `${Math.min(100, Math.round((n! / gesamt!) * 100))}%` } : undefined}/>
  </span>;
}
