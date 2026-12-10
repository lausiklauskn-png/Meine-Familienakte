// Stapel-Labor: Seitenansicht = der PDF-Leser der Akte (app/pdf-leser.tsx, Sitzung L) – nichts Eigenes daneben.
// Das Labor gibt nur hinein, was es prüfen will: Schnitte (an/aus, Grund, „Stimmt nicht“ mit Notiz) über `vorSeite`,
// weggelassene Seiten über `seitenKlasse`. Gezeichnet, gesucht, gedreht, gezoomt wird wie in „Stapel prüfen“.
import { createRoot, type Root } from "react-dom/client";
import { PdfLeser } from "../stapel-werkzeug/pdf-leser";
import { leserSeiten, stapelAlleRichtig, stapelKorrigieren, stapelSeiteZeichnen, type StapelAnalyse } from "../app/stapel-trennen.ts";

export type LaborSchnitt = { vorSeite: number; vomKern: "sicher" | "vorschlag" | null; grund: string[]; aktiv: boolean; fehler: { notiz: string } | null };
export type LeserDaten = {
  datei: File; analyse: StapelAnalyse; schnitte: Map<number, LaborSchnitt>; teilVon: Map<number, number>; drehung: Record<number, number>;
  korrekturen: number;
  umschalten: (i: number) => void; fehler: (i: number) => void; notiz: (i: number, text: string) => void;
  drehen: (i: number, grad: number) => void; korrigiert: () => void;
};

function Fuge({ i, sc, d }: { i: number; sc: LaborSchnitt | undefined; d: LeserDaten }) {
  const art = sc?.aktiv ? (sc.vomKern || "hand") : "aus";
  const text = { sicher: "✂ sicher", vorschlag: "✂ Vorschlag", hand: "✂ von Hand", aus: sc?.vomKern ? "✂ abgewählt" : "+ hier trennen" }[art];
  const t = d.teilVon.get(i);
  return <div className={`lb-fuge lb-${art}`} data-labor-fuge={i + 1} data-art={art}>
    <button type="button" className="lb-schnitt" aria-pressed={!!sc?.aktiv} onClick={() => d.umschalten(i)} data-labor-schnitt={i} title={`Schnitt vor Seite ${i + 1}`}>{text}</button>
    {t !== undefined && sc?.aktiv && <span className="lb-brief">Brief {t + 1}</span>}
    {!!sc?.grund.length && <small className="lb-grund" data-labor-grund>{sc.grund.join(" · ")}</small>}
    {sc?.vomKern && <button type="button" className={`lb-stimmt${sc.fehler ? " lb-an" : ""}`} aria-pressed={!!sc.fehler} onClick={() => d.fehler(i)} data-labor-schnitt-fehler={i}>{sc.fehler ? "Stimmt nicht ✓" : "Stimmt nicht"}</button>}
    {sc?.fehler && <input className="lb-notiz" type="text" placeholder="Was ist falsch? (freiwillig)" defaultValue={sc.fehler.notiz} autoFocus={!sc.fehler.notiz}
      onChange={(e) => d.notiz(i, e.target.value)} data-labor-schnitt-notiz={i} aria-label={`Notiz zum Schnitt vor Seite ${i + 1}`}/>}
  </div>;
}

function Leser({ d }: { d: LeserDaten }) {
  const weg = new Set(d.analyse.weg);
  return <PdfLeser seiten={leserSeiten(d.analyse)} drehung={d.drehung} onDrehen={d.drehen}
    zeichne={(i, c, breite, grad) => stapelSeiteZeichnen(d.datei, i, c, breite, grad)}
    onWort={(w, neu) => { void stapelKorrigieren(d.datei, d.analyse, w.seite, w.zeile, w.s, w.l, neu).then(d.korrigiert); }}
    onAlleRichtig={() => { void stapelAlleRichtig(d.datei, d.analyse).then(d.korrigiert); }}
    sprungmarken={[...new Set(d.teilVon.values())].map((t) => ({ text: `Brief ${t + 1}`, seite: [...d.teilVon.entries()].find(([, x]) => x === t)![0] }))}
    seitenKlasse={(i) => weg.has(i) ? "weg" : ""}
    seitenZusatz={(i) => weg.has(i) || d.analyse.seiten[i]?.trennblatt ? <span className="lb-merk" data-labor-weg={i + 1}>{[d.analyse.seiten[i]?.trennblatt ? "Trennblatt" : "", weg.has(i) ? `fällt weg${d.analyse.wegGrund?.[i] ? ` · ${d.analyse.wegGrund[i]}` : ""}` : ""].filter(Boolean).join(" · ")}</span> : null}
    vorSeite={(i) => i === 0 ? null : <Fuge i={i} sc={d.schnitte.get(i)} d={d}/>}/>;
}

/** Ein Leser je Stapel; der Behälter bleibt erhalten, wenn das Labor die Karte neu zeichnet (Zoom und Lage bleiben). */
const wurzeln = new Map<number, { el: HTMLElement; root: Root }>();
export function leserZeigen(nr: number, platz: HTMLElement, d: LeserDaten) {
  let w = wurzeln.get(nr);
  if (!w) { const el = document.createElement("div"); el.className = "lb-leser"; w = { el, root: createRoot(el) }; wurzeln.set(nr, w); }
  if (w.el.parentElement !== platz) platz.replaceChildren(w.el);
  w.root.render(<Leser d={d}/>);
}
