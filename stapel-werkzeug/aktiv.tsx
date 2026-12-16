/**
 * Aktivitätszeichen (2.28.120, HS2 nach Klaus' Tablet-Test der 119): 3–4 kleine Punkte in der Farbe der App, die sich bewegen – beim Lesen
 * (Seite holen) ein Lauf von links nach rechts, beim Erkennen (Texterkennung) ein Hüpfen. Steht auf derselben Zeile vor dem Balken.
 * Bei „weniger Bewegung“ (prefers-reduced-motion) pulsieren sie ruhig. Bewegt sich über 60 s nichts (`bewegt` = Zeit der letzten Seite),
 * stehen die Punkte und es kommt „hängt? Anhalten / Neu starten“. Ohne App-Namen; Farbe aus `--green` (Ersatz Grün).
 */
import { useEffect, useState, type ReactNode } from "react";
import "./aktiv.css";
export { laufText } from "./aktiv-text.ts";

export const HAENGT_AB = 60000;
/** Größe der Punkte in px – EIN Wert für alle Apps, die das Stapel-Werkzeug nutzen (HS2 15.12.: „etwa 6 px, App-Grün“). */
export const AKTIV_PUNKT = 6;

/** Punkte; bei Stillstand stehen sie, dahinter „hängt?“ und „Neu starten“ (je einmal). „Anhalten“ steht einmal in der Zeile des Aufrufers. */
export function Aktiv({ art = "lesen", bewegt, onNeu }: { art?: "lesen" | "erkennen"; bewegt?: number; onNeu?: () => void }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 2000); return () => clearInterval(t); }, []);
  const ab = (globalThis as { __stapelHaengtAb?: number }).__stapelHaengtAb ?? HAENGT_AB; // Proben dürfen die Grenze senken
  const steht = !!bewegt && Date.now() - bewegt > ab;
  const punkt = { width: AKTIV_PUNKT, height: AKTIV_PUNKT };
  return <span className="stapel-aktiv-zeile">
    <span className={`stapel-aktiv ${art}${steht ? " steht" : ""}`} aria-hidden="true" data-stapel-aktiv={steht ? "steht" : art}><i style={punkt}/><i style={punkt}/><i style={punkt}/><i style={punkt}/></span>
    {steht && <span className="stapel-haengt" role="status" data-stapel-haengt>hängt?{onNeu && <> <button type="button" className="text-link" onClick={onNeu} data-stapel-neu-starten>Neu starten</button></>}</span>}
  </span>;
}

/** Ein benannter Balken (Regel „Fortschritt“): Seite n von N; ohne bekannte Menge ein laufender Streifen.
 *  `rolle={false}`: nur das Bild (der Aufrufer trägt die Rolle progressbar selbst, z. B. die Fortschrittszeile der App). */
export function Balken({ n, gesamt, name, rolle = true, klasse }: { n?: number; gesamt?: number; name: string; rolle?: boolean; klasse?: string }) {
  const bekannt = !!gesamt && gesamt > 0 && n !== undefined;
  const aria = rolle ? { role: "progressbar", "aria-label": name, ...(bekannt ? { "aria-valuenow": n, "aria-valuemin": 0, "aria-valuemax": gesamt } : {}) } : { "aria-hidden": true as const };
  return <span className={`stapel-balken${bekannt ? "" : " streifen"}${klasse ? ` ${klasse}` : ""}`} {...aria} data-stapel-balken={bekannt ? `${n}/${gesamt}` : "streifen"}>
    <i style={bekannt ? { width: `${Math.min(100, Math.round((n! / gesamt!) * 100))}%` } : undefined}/>
  </span>;
}

/**
 * Laufzeile (2.28.122, HS4): EIN Baustein für jeden laufenden Vorgang – vier Punkte als Welle (ab Werk „erkennen“), Name, Text
 * („PDF k von N · Seite i von n · Name“), benannter Balken (ohne bekannte Menge ein Streifen), „Anhalten“ bzw. „Hält an …“,
 * bei Stillstand „hängt? Neu starten“, dahinter ein Platz `aktion`. Die Akte nutzt sie in `app/fortschritt.tsx` und im Stapel-Fenster,
 * der Organizer per Pin.
 *  • `balken`: "zeile" (schmal in derselben Zeile, Stapel-Fenster) · "unten" (ganze Breite darunter, Hintergrund-Zeilen) · false
 *  • `haelt`: true → „Hält an …“ statt des Textes, dazu (wenn gegeben) der Satz `haeltSatz` statt „Anhalten“
 */
export function LaufZeile({ name, zeigeName = true, text, n, gesamt, art = "erkennen", bewegt, onNeu, onAnhalten, haelt, haeltSatz, aktion, balken = "zeile", balkenRolle = true, balkenKlasse }: {
  name: string; zeigeName?: boolean; text?: ReactNode; n?: number; gesamt?: number; art?: "lesen" | "erkennen";
  bewegt?: number; onNeu?: () => void; onAnhalten?: () => void; haelt?: boolean; haeltSatz?: string; aktion?: ReactNode;
  balken?: "zeile" | "unten" | false; balkenRolle?: boolean; balkenKlasse?: string;
}) {
  const b = balken ? <Balken n={n} gesamt={gesamt} name={name} rolle={balkenRolle} klasse={`${balken === "unten" ? "unten" : ""}${balkenKlasse ? ` ${balkenKlasse}` : ""}`.trim() || undefined}/> : null;
  return <span className={`laufzeile${balken === "unten" ? " mit-balken-unten" : ""}`} data-laufzeile={name}>
    <span className="laufzeile-reihe">
      <Aktiv art={art} bewegt={haelt ? undefined : bewegt} onNeu={onNeu}/>
      {zeigeName && <strong className="laufzeile-name">{name}</strong>}
      {balken === "zeile" && b}
      <span className="laufzeile-text stapel-stand-text" data-stapel-stand-text>{haelt ? "Hält an …" : text}</span>
      {onAnhalten && (haelt
        ? (haeltSatz && <span className="stapel-haelt" data-stapel-haelt>{haeltSatz}</span>)
        : <button type="button" className="text-link" onClick={onAnhalten} data-stapel-abbrechen>Anhalten</button>)}
      {aktion}
    </span>
    {balken === "unten" && b}
  </span>;
}
