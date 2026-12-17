/**
 * Aktivitätszeichen (2.28.120, HS2 nach Klaus' Tablet-Test der 119): 3–4 kleine Punkte in der Farbe der App, die sich bewegen – beim Lesen
 * (Seite holen) ein Lauf von links nach rechts, beim Erkennen (Texterkennung) ein Hüpfen. Steht auf derselben Zeile vor dem Balken.
 * Bei „weniger Bewegung“ (prefers-reduced-motion) pulsieren sie ruhig. 2.28.122 (Klaus über HS4): dauert ein Schritt länger als LANG_AB,
 * steht dahinter, WAS gerade passiert („liest Seite 43 … (seit 2 min)“). Erst wenn über HAENGT_AB weder eine neue Seite (`bewegt`) noch ein
 * Herzschlag der Arbeit kam (herzschlag.ts: Fortschritt der Texterkennung, Rechnung innerhalb ihrer Frist), stehen die Punkte und es kommt
 * „Keine Bewegung seit … · Neu starten“ – das Wort „hängt“ gibt es nicht mehr. Ohne App-Namen; Farbe aus `--green` (Ersatz Grün).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import "./aktiv.css";
import { aufwachenAnbinden, herzschlag, letzterHerzschlag } from "./herzschlag.ts";
import { HAENGT_AB, kurzAus, phaseText, stillText } from "./aktiv-text.ts";
export { HAENGT_AB } from "./aktiv-text.ts";
export { kurzAus, laufKurz, laufText, phaseVon } from "./aktiv-text.ts";

/** Zwei Takte der Uhr weiter auseinander als das: die Seite war gedrosselt (Bildschirm aus) – das zählt als Bewegung, neu messen. */
export const GEDROSSELT_AB = 5000;
/** Nur die Gegenprobe: alter Stand von 2.28.122 (60 s, kein Neu-Messen nach Bildschirm-an). */
const lauf122 = () => !!(globalThis as { __stapelLauf122?: boolean }).__stapelLauf122;
/** Ab hier steht dahinter, was gerade passiert (lange Seite, Genau-Lesen). */
export const LANG_AB = 15000;
/** Größe der Punkte in px – EIN Wert für alle Apps, die das Stapel-Werkzeug nutzen (HS2 15.12.: „etwa 6 px, App-Grün“). */
export const AKTIV_PUNKT = 6;

/** Zustand der Bewegung (eine Uhr, tickt jede Sekunde): `dauert` = Schritt läuft länger als LANG_AB, lebt aber (Seite oder Herzschlag);
 *  `steht` = über HAENGT_AB weder neue Seite noch Herzschlag. Gegenprobe `__stapelHerzAlt`: alter Stand (nur die neue Seite zählt, „hängt?“). */
export function useBewegung(bewegt?: number): { steht: boolean; dauert: boolean; seit: number; still: number; alt: boolean } {
  const [, tick] = useState(0);
  const takt = useRef(0);
  useEffect(() => {
    if (!bewegt) return;
    if (!lauf122()) aufwachenAnbinden();
    takt.current = Date.now();
    // 2.28.123: kam der nächste Takt viel zu spät, war die Seite gedrosselt (Bildschirm aus) – das ist keine Ruhe der Arbeit: neu messen
    const t = setInterval(() => { const j = Date.now(); if (!lauf122() && j - takt.current > GEDROSSELT_AB) herzschlag(); takt.current = j; tick((x) => x + 1); }, 1000);
    return () => clearInterval(t);
  }, [bewegt]);
  const g = globalThis as { __stapelHaengtAb?: number; __stapelLangAb?: number; __stapelHerzAlt?: boolean };
  const ab = g.__stapelHaengtAb ?? (lauf122() ? 60000 : HAENGT_AB), lang = g.__stapelLangAb ?? LANG_AB; // Proben dürfen die Grenzen senken
  const alt = !!g.__stapelHerzAlt, jetzt = Date.now();
  if (!bewegt) return { steht: false, dauert: false, seit: 0, still: 0, alt };
  const zuletzt = alt ? bewegt : Math.max(bewegt, letzterHerzschlag());
  const steht = jetzt - zuletzt > ab;
  return { steht, dauert: !steht && !alt && jetzt - bewegt > lang, seit: jetzt - bewegt, still: jetzt - zuletzt, alt };
}

/** Punkte; bei echtem Stillstand stehen sie, dahinter „Keine Bewegung seit …“ und „Neu starten“ (je einmal).
 *  „Anhalten“ steht einmal in der Zeile des Aufrufers, die Phase bei langem Schritt im Text der Laufzeile. */
export function Aktiv({ art = "lesen", bewegt, onNeu }: { art?: "lesen" | "erkennen"; bewegt?: number; onNeu?: () => void }) {
  const { steht, still, alt } = useBewegung(bewegt);
  const punkt = { width: AKTIV_PUNKT, height: AKTIV_PUNKT };
  return <span className="stapel-aktiv-zeile">
    <span className={`stapel-aktiv ${art}${steht ? " steht" : ""}`} aria-hidden="true" data-stapel-aktiv={steht ? "steht" : art}><i style={punkt}/><i style={punkt}/><i style={punkt}/><i style={punkt}/></span>
    {/* 2.28.123: der Satz kürzt mit „…“ (ganzer Satz als Hinweis), „Neu starten“ bleibt immer ganz – eine Zeile, auch bei 280 px */}
    {steht && <span className="stapel-haengt" role="status" data-stapel-haengt><span className="stapel-haengt-text" title={alt ? undefined : stillText(still)}>{alt ? "hängt?" : stillText(still)}</span>{onNeu && <> <button type="button" className="text-link" onClick={onNeu} data-stapel-neu-starten>Neu starten</button></>}</span>}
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
 * bei langem Schritt die Phase („liest Seite 43 … (seit 2 min)“), bei echtem Stillstand „Keine Bewegung seit … · Neu starten“, dahinter ein Platz `aktion`. Die Akte nutzt sie in `app/fortschritt.tsx` und im Stapel-Fenster,
 * der Organizer per Pin.
 *  • `balken`: "zeile" (schmal in derselben Zeile, Stapel-Fenster) · "unten" (ganze Breite darunter, Hintergrund-Zeilen) · false
 *  • `haelt`: true → „Hält an …“ statt des Textes, dazu (wenn gegeben) der Satz `haeltSatz` statt „Anhalten“
 */
export function LaufZeile({ name, zeigeName = true, text, kurz, n, gesamt, art = "erkennen", bewegt, phase, onNeu, onAnhalten, haelt, haeltSatz, aktion, balken = "zeile", balkenRolle = true, balkenKlasse }: {
  name: string; zeigeName?: boolean; text?: ReactNode;
  /** 2.28.123 (Klaus 17.12.): kurze Zeile „PDF 70/93 · speichert 2/9“ – dann steht `text` (Name, „setzt bei Seite 23 fort“ …) samt Phase hinter ▾ (ab Werk zu) */
  kurz?: string; n?: number; gesamt?: number; art?: "lesen" | "erkennen";
  bewegt?: number; /** was gerade passiert („liest Seite 43“), erscheint erst bei langem Schritt */ phase?: string; onNeu?: () => void; onAnhalten?: () => void; haelt?: boolean; haeltSatz?: string; aktion?: ReactNode;
  balken?: "zeile" | "unten" | false; balkenRolle?: boolean; balkenKlasse?: string;
}) {
  const lauf = useBewegung(haelt ? undefined : bewegt);
  const [auf, setAuf] = useState(false);
  const b = balken ? <Balken n={n} gesamt={gesamt} name={name} rolle={balkenRolle} klasse={`${balken === "unten" ? "unten" : ""}${balkenKlasse ? ` ${balkenKlasse}` : ""}`.trim() || undefined}/> : null;
  const anhalten = onAnhalten && (haelt
    ? (haeltSatz && <span className="stapel-haelt" data-stapel-haelt>{haeltSatz}</span>)
    : <button type="button" className="text-link" onClick={onAnhalten} data-stapel-abbrechen>Anhalten</button>);
  // 2.28.123 (HS4, Klaus' Foto bei 280 px): ohne eigene Kurzform wird sie aus dem langen Wortlaut gebildet („PDF 71 von 93 · Briefe speichern 3 von 6“)
  const kk = kurz !== undefined ? kurz : lauf122() ? undefined : kurzAus(text);
  if (kk !== undefined) {
    // bei Stillstand braucht die Zeile den Platz für „Keine Bewegung seit … · Neu starten“ – „Anhalten“ steht dann hinter ▾
    const halt = lauf.steht && !!anhalten;
    const details = !!text || lauf.dauert || halt;
    return <span className={`laufzeile kurz${balken === "unten" ? " mit-balken-unten" : ""}`} data-laufzeile={name} data-laufzeile-kurz>
      <span className="laufzeile-reihe">
        <Aktiv art={art} bewegt={haelt ? undefined : bewegt} onNeu={onNeu}/>
        {zeigeName && <strong className="laufzeile-name">{name}</strong>}
        {/* die ganze Zeile („PDF 1 von 1 · Seite 2 von 3 · Name“) als Hinweis an der Maus; bei Stillstand verborgen (eine Zeile) */}
        <span className="laufzeile-text stapel-stand-text" data-stapel-stand-text title={typeof text === "string" ? text : undefined} hidden={lauf.steht}>{haelt ? "Hält an …" : kk}</span>
        {!lauf.steht && anhalten}
        {details && <button type="button" className="icon-button laufzeile-pfeil" aria-expanded={auf} aria-label={auf ? "Einzelheiten zuklappen" : "Einzelheiten zeigen"} title={auf ? "Einzelheiten zuklappen" : "Einzelheiten zeigen"} onClick={() => setAuf((v) => !v)} data-laufzeile-pfeil={auf ? "auf" : "zu"}>{auf ? "▴" : "▾"}</button>}
        {aktion}
      </span>
      {auf && details && <span className="laufzeile-details" data-laufzeile-details>
        {lauf.dauert && <span className="stapel-phase" data-stapel-phase>{phaseText(phase, lauf.seit)}</span>}
        {text && <span className="laufzeile-rest">{text}</span>}
        {halt && <span className="laufzeile-halt">{anhalten}</span>}
      </span>}
      {balken === "zeile" && b ? <span className="laufzeile-balken-kurz">{b}</span> : null}
      {balken === "unten" && b}
    </span>;
  }
  return <span className={`laufzeile${balken === "unten" ? " mit-balken-unten" : ""}`} data-laufzeile={name}>
    <span className="laufzeile-reihe">
      <Aktiv art={art} bewegt={haelt ? undefined : bewegt} onNeu={onNeu}/>
      {zeigeName && <strong className="laufzeile-name">{name}</strong>}
      {balken === "zeile" && b}
      <span className="laufzeile-text stapel-stand-text" data-stapel-stand-text>{haelt ? "Hält an …" : lauf.dauert
        ? <><span className="stapel-phase" data-stapel-phase>{phaseText(phase, lauf.seit)}</span>{text ? <span className="laufzeile-rest"> · {text}</span> : null}</> : text}</span>
      {anhalten}
      {aktion}
    </span>
    {balken === "unten" && b}
  </span>;
}
