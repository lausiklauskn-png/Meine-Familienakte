/**
 * Seiten im Dokument ordnen (2.28.146). Zwei Fenster:
 *  • eine Unterlage: kleine Seitenbilder ziehen (Maus, Finger, Alt+Pfeil), „Reihenfolge umkehren“, „Übernehmen“;
 *  • mehrere: „falsch herum liegende“ suchen (lib/seitenfolge.ts, ohne KI und ohne Netz) oder markierte umkehren – Liste mit Vorschau und Haken, dann „Übernehmen“.
 * Geschrieben wird über `dokumentSeitenOrdnen` (app/local-vault.ts): das Original bleibt am Eintrag, der gelesene Text zieht mit, „Rückgängig“ holt den alten Stand genau zurück.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpDown, X } from "lucide-react";
import { falschHerumFinden, folgeGrundText, folgeStapelText, umgekehrt, type FolgeErgebnis } from "../lib/seitenfolge";
import { pdfSeitenOrdnen, pdfZumOrdnen, SeitenFehler, type PdfLibSeiten } from "../lib/pdf-seiten";
import type { SeitenRueck } from "./local-vault";
import { mitDienst } from "./arbeit-dienst";
import { loadPdfJs } from "./file-viewer";
import { Fortschritt } from "./fortschritt";
import { sperrKnopf } from "./gesperrt";
import { pdfLibLaden } from "./stapel";
import { InfoPopover } from "./ui-controls";
import { zielVor, ziehenAnfangen, ziehtGerade } from "./ziehen-pro";

export type SeitenUnterlage = { id: string; titel: string; /** Datei im Organizer oder Dateiname „… – Brief 3 von 9.pdf“: daran erkennt die Suche denselben Scan */ stapel?: string | null; name?: string | null };
export type SeitenAnschluss = {
  datei: (id: string) => Promise<File>; /** gelesener Text je Seite, null = nicht nach Seiten bekannt */ seitenText: (id: string) => Promise<string[] | null>;
  ordnen: (id: string, ordnung: number[], rechne: (b: Uint8Array) => Promise<Uint8Array>, texte: string[] | null) => Promise<SeitenRueck>;
  /** Akte neu lesen und „… · Rückgängig“ zeigen */ fertig: (text: string, rueck: SeitenRueck[]) => Promise<void>; oeffnen: (id: string) => void;
};
type PdfBild = { numPages: number; getPage: (n: number) => Promise<{ getViewport: (o: { scale: number }) => { width: number; height: number }; render: (o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void> }; getTextContent: () => Promise<{ items: Array<{ str?: string; hasEOL?: boolean }> }> }>; destroy?: () => unknown };
const oeffnePdf = async (file: File) => (await loadPdfJs()).getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise as unknown as Promise<PdfBild>;
const lib = async () => await pdfLibLaden() as unknown as PdfLibSeiten;
async function textSchicht(pdf: PdfBild): Promise<string[]> {
  const aus: string[] = []; for (let n = 1; n <= pdf.numPages; n++) aus.push((await (await pdf.getPage(n)).getTextContent()).items.map((i) => (i.str || "") + (i.hasEOL ? "\n" : " ")).join("").replace(/[ \t]+/g, " ").trim()); return aus;
}
/** Text je Seite: was die Akte schon gelesen hat, sonst die Textschicht der PDF. */
async function seitenTexte(a: SeitenAnschluss, id: string, pdf?: PdfBild): Promise<string[] | null> {
  const t = await a.seitenText(id); if (t && (!pdf || t.length === pdf.numPages)) return t;
  const p = pdf || await oeffnePdf(await a.datei(id)); try { const s = await textSchicht(p); return s.some((x) => x) ? s : null; } finally { if (!pdf) p.destroy?.(); }
}
const ordnen = async (a: SeitenAnschluss, id: string, ordnung: number[]) => { const L = await lib(), texte = await seitenTexte(a, id).catch(() => null); return a.ordnen(id, ordnung, (b) => pdfSeitenOrdnen(b, ordnung, L), texte); };

/** Kleines Seitenbild; gezeichnet, sobald es in die Nähe des Bildausschnitts kommt. */
function SeitenBild({ pdf, seite, breite, className = "" }: { pdf: PdfBild; seite: number; breite: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!; let aus = false;
    const zeichnen = async () => { try { const s = await pdf.getPage(seite + 1), v0 = s.getViewport({ scale: 1 }), v = s.getViewport({ scale: breite / Math.max(v0.width, v0.height * 0.707) * Math.min(2, devicePixelRatio || 1) }); if (aus) return; c.width = Math.round(v.width); c.height = Math.round(v.height); await s.render({ canvasContext: c.getContext("2d")!, viewport: v }).promise; if (!aus) c.dataset.fertig = ""; } catch { /* die Seite bleibt leer, die Nummer steht da */ } };
    const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); void zeichnen(); } }, { rootMargin: "300px" }); o.observe(c); return () => { aus = true; o.disconnect(); };
  }, [pdf, seite, breite]);
  return <canvas ref={ref} className={`seiten-bild ${className}`} aria-hidden="true"/>;
}
export function Fenster({ titel, hilfe, onZu, zu, children, marke }: { titel: React.ReactNode; hilfe: string; onZu: () => void; /** gerade nicht schließen */ zu?: boolean; children: React.ReactNode; marke: string }) {
  const ref = useRef<HTMLDivElement>(null); useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []); // sonst käme „Esc“ hier nicht an
  return <div className="modal-backdrop seiten-fenster" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && !zu && !ziehtGerade() && onZu()} onKeyDown={(e) => { if (e.key === "Escape" && !zu) { e.stopPropagation(); onZu(); } }}>
    <div className="modal" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={`${marke}-titel`} data-seiten-fenster={marke}>
      <div className="modal-head"><div className="ui-heading-help"><h2 id={`${marke}-titel`}>{titel}</h2><InfoPopover label="Seiten ordnen erklären" text={hilfe}/></div><button type="button" className="icon-button" {...sperrKnopf(zu ? { grund: "Es läuft noch – einen Moment." } : null, onZu)} aria-label="Fenster schließen"><X/></button></div>
      {children}
    </div></div>;
}
const HILFE = "Der gelesene Text zieht mit seiner Seite mit, die Suche stimmt danach.\nDas unveränderte Original bleibt am Eintrag. „Rückgängig“ holt den alten Stand genau zurück.\nUnterschriebene und geschützte PDF ändert die App nicht.";

/** Eine Unterlage: Seitenbilder ziehen. */
export function SeitenOrdnenFenster({ unterlage, anschluss, onZu }: { unterlage: SeitenUnterlage; anschluss: SeitenAnschluss; onZu: () => void }) {
  const [pdf, setPdf] = useState<PdfBild | null>(null), [ordnung, setOrdnung] = useState<number[]>([]), [grund, setGrund] = useState(""), [fehler, setFehler] = useState(""), [laeuft, setLaeuft] = useState(false);
  const a = useRef(anschluss); useEffect(() => { a.current = anschluss; });
  useEffect(() => {
    let aus = false, offen: PdfBild | null = null;
    void (async () => {
      const file = await a.current.datei(unterlage.id), p = await oeffnePdf(file).catch(() => null); offen = p; if (aus) return;
      try { await pdfZumOrdnen(new Uint8Array(await file.arrayBuffer()), await lib()); } catch (e) { if (!aus) setGrund(e instanceof SeitenFehler ? e.message : "Diese PDF lässt sich nicht lesen und bleibt, wie sie ist."); }
      if (!aus && p) { setPdf(p); setOrdnung(Array.from({ length: p.numPages }, (_, i) => i)); }
    })().catch((e) => { if (!aus) setFehler(e instanceof Error ? e.message : "Die Datei ließ sich nicht öffnen."); });
    return () => { aus = true; offen?.destroy?.(); };
  }, [unterlage.id]);
  const anders = ordnung.some((x, i) => x !== i);
  const setzen = useCallback((seite: number, vor: number | null) => setOrdnung((o) => { if (seite === vor) return o; const n = o.filter((x) => x !== seite), i = vor === null ? n.length : n.indexOf(vor); n.splice(i < 0 ? n.length : i, 0, seite); return n; }), []);
  const los = async () => {
    setLaeuft(true); setFehler("");
    try { const r = await mitDienst({ art: "seiten", titel: "Seiten ordnen" }, () => ordnen(a.current, unterlage.id, ordnung)); await a.current.fertig(`Seiten geordnet: ${unterlage.titel}`, [r]); onZu(); }
    catch (e) { setFehler(e instanceof Error ? e.message : "Es wurde nichts geändert."); setLaeuft(false); }
  };
  return <Fenster marke="ordnen" titel={<>Seiten ordnen: {unterlage.titel}</>} zu={laeuft} onZu={onZu} hilfe={`Seite mit der Maus ziehen, mit dem Finger erst lange drücken. Mit der Tastatur: Seite anwählen, dann Alt und Pfeiltaste.\n${HILFE}`}>
    {grund && <p className="form-error" role="alert" data-seiten-grund>{grund}</p>}
    {!pdf && !fehler && !grund && <Fortschritt name="Seiten werden gezeigt" n={0}/>}
    {pdf && <ul className={`seiten-raster${grund ? " fest" : ""}`} data-seiten-raster data-zf-ziel="raster">{ordnung.map((s, i) => <li key={s} data-zf-id={String(s)} data-seite={s + 1}>
      <button type="button" className="seiten-karte" aria-label={`Seite ${s + 1}, jetzt Platz ${i + 1} von ${ordnung.length}`} {...sperrKnopf(grund ? { grund } : null, () => undefined)}
        onPointerDown={(e) => { if (grund || laeuft) return; ziehenAnfangen(e.nativeEvent, `Seite ${s + 1}`, (ziel, unter, x, y) => { if (!ziel) return; const v = zielVor(unter, y, x, true); if (v === null && unter?.closest("[data-zf-id]") === null && !unter?.closest("[data-seiten-raster]")) return; setzen(s, v === null ? null : Number(v)); }, { quer: true }); }}
        onKeyDown={(e) => { if (grund || laeuft) return; const d = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : 0; if (!d || !e.altKey) return; e.preventDefault(); const z = i + d; if (z < 0 || z >= ordnung.length) return; const n = ordnung.slice(); [n[i], n[z]] = [n[z], n[i]]; setOrdnung(n); const k = e.currentTarget; requestAnimationFrame(() => k.focus()); }}>
        <SeitenBild pdf={pdf} seite={s} breite={120}/><span>{i + 1}{s !== i && <small> war {s + 1}</small>}</span></button></li>)}</ul>}
    {fehler && <p className="form-error" role="alert">{fehler}</p>}
    <div className="modal-actions"><button type="button" className="button secondary" {...sperrKnopf(grund ? { grund } : !pdf || laeuft ? { grund: "Es läuft noch – einen Moment." } : null, () => setOrdnung(ordnung.slice().reverse()))} data-seiten-umkehren><ArrowUpDown size={16}/> Reihenfolge umkehren</button>
      {anders && <button type="button" className="button secondary" onClick={() => { if (!laeuft) setOrdnung(ordnung.map((_, i) => i)); }} data-seiten-zuruecksetzen>Wie vorher</button>}
      <button type="button" className="button primary" aria-busy={laeuft || undefined} {...sperrKnopf(laeuft ? { grund: "Es läuft noch – einen Moment." } : grund ? { grund } : !anders ? { grund: "Erst eine Seite ziehen oder die Reihenfolge umkehren.", ziel: "[data-seiten-umkehren]" } : null, () => void los())} data-seiten-uebernehmen>{laeuft ? "Wird geordnet …" : "Übernehmen"}</button></div>
  </Fenster>;
}

type Zeile = { u: SeitenUnterlage; ordnung: number[]; an: boolean; text: string; /** nicht änderbar: Grund */ fest?: string };
/** Vorschau einer Zeile: die ersten Seiten in der neuen Reihenfolge, je mit der heutigen Nummer. */
function Vorschau({ id, ordnung, datei }: { id: string; ordnung: number[]; datei: (id: string) => Promise<File> }) {
  const ref = useRef<HTMLSpanElement>(null), [pdf, setPdf] = useState<PdfBild | null>(null), ladenRef = useRef(datei);
  useEffect(() => { let aus = false, p: PdfBild | null = null; const o = new IntersectionObserver((e) => { if (!e.some((x) => x.isIntersecting)) return; o.disconnect(); void ladenRef.current(id).then(oeffnePdf).then((x) => { p = x; if (aus) x.destroy?.(); else setPdf(x); }).catch(() => undefined); }, { rootMargin: "100px" }); o.observe(ref.current!); return () => { aus = true; o.disconnect(); p?.destroy?.(); }; }, [id]);
  const zeigen = ordnung.slice(0, 4);
  return <span className="folge-vorschau" ref={ref} data-folge-vorschau={ordnung.map((x) => x + 1).join(",")}>{zeigen.map((s, i) => <span key={s}>{pdf ? <SeitenBild pdf={pdf} seite={s} breite={56}/> : <span className="seiten-bild leer"/>}<small>{i + 1}{s !== i ? ` (war ${s + 1})` : ""}</small></span>)}{ordnung.length > zeigen.length && <small className="muted">… {ordnung.length} Seiten</small>}</span>;
}

/** Mehrere Unterlagen: suchen (`modus: "suchen"`) oder die markierten umkehren. */
export function SeitenFolgeFenster({ modus, unterlagen, anschluss, onZu }: { modus: "suchen" | "umkehren"; unterlagen: SeitenUnterlage[]; anschluss: SeitenAnschluss; onZu: () => void }) {
  const [stand, setStand] = useState(0), [zeilen, setZeilen] = useState<Zeile[] | null>(null), [erg, setErg] = useState<FolgeErgebnis & { ohneText: number } | null>(null), [laeuft, setLaeuft] = useState(0), [fehler, setFehler] = useState<string[]>([]), [pruefen, setPruefen] = useState(0);
  const a = useRef(anschluss), l = useRef(unterlagen), halt = useRef<AbortController | null>(null); useEffect(() => { a.current = anschluss; });
  useEffect(() => {
    let aus = false; const pause = () => new Promise((r) => setTimeout(r)), je = new Map(l.current.map((u) => [u.id, u]));
    void (async () => {
      if (modus === "umkehren") {
        const L = await lib(), z: Zeile[] = [];
        for (const u of l.current) { if (aus) return; try { const n = (await pdfZumOrdnen(new Uint8Array(await (await a.current.datei(u.id)).arrayBuffer()), L)).getPageCount(); z.push({ u, ordnung: umgekehrt(n), an: true, text: `${n} Seiten, letzte zuerst` }); } catch (e) { z.push({ u, ordnung: [], an: false, text: "", fest: e instanceof SeitenFehler ? e.message : "Diese Datei ist keine lesbare PDF." }); } setStand((n) => n + 1); await pause(); }
        if (!aus) setZeilen(z); return;
      }
      const liste: Array<{ id: string; seiten: string[]; name?: string | null; stapel?: string | null }> = []; let ohneText = 0;
      for (const u of l.current) { if (aus) return; const t = await seitenTexte(a.current, u.id).catch(() => null); if (t) liste.push({ id: u.id, seiten: t, name: u.name, stapel: u.stapel }); else ohneText++; setStand((n) => n + 1); await pause(); }
      const r = falschHerumFinden(liste); if (aus) return; setErg({ ...r, ohneText });
      // Unterschriebenes und Geschütztes steht in der Liste, aber ohne Haken und mit dem Grund
      const L = r.vorschlaege.length ? await lib() : null, z: Zeile[] = []; setPruefen(r.vorschlaege.length); setStand(0);
      for (const v of r.vorschlaege) { if (aus) return; let fest: string | undefined; try { await pdfZumOrdnen(new Uint8Array(await (await a.current.datei(v.id)).arrayBuffer()), L!); } catch (e) { fest = e instanceof SeitenFehler ? e.message : "Diese Datei ließ sich nicht öffnen."; } z.push({ u: je.get(v.id)!, ordnung: v.ordnung, an: v.sicher && !fest, text: `${v.sicher ? "" : "unsicher: "}${folgeGrundText(v.gruende)}`, fest }); setStand((n) => n + 1); await pause(); }
      if (!aus) setZeilen(z);
    })().catch((e) => { if (!aus) setFehler([e instanceof Error ? e.message : "Die Suche hat nicht geklappt."]); });
    return () => { aus = true; };
  }, [modus]);
  const wahl = useMemo(() => (zeilen || []).filter((z) => z.an && !z.fest), [zeilen]), waehlbar = (zeilen || []).filter((z) => !z.fest), hinweise = (erg?.stapel || []).map(folgeStapelText).filter(Boolean);
  const setAn = (f: (z: Zeile) => boolean) => setZeilen((x) => x && x.map((z) => z.fest ? z : { ...z, an: f(z) }));
  const los = async () => {
    const rueck: SeitenRueck[] = [], schief: string[] = []; setFehler([]); setLaeuft(1); halt.current = new AbortController();
    try {
      await mitDienst({ art: "seiten", titel: "Seiten ordnen" }, async (dienst) => { for (const [i, z] of wahl.entries()) { if (dienst.signal.aborted || halt.current?.signal.aborted) break; setLaeuft(i + 1); dienst.stand(`${i + 1} von ${wahl.length}`); try { rueck.push(await ordnen(a.current, z.u.id, z.ordnung)); } catch (e) { schief.push(`${z.u.titel}: ${e instanceof Error ? e.message : "nicht geändert"}`); } } });
    } catch (e) { schief.push(e instanceof Error ? e.message : "Abgebrochen."); }
    if (rueck.length) await a.current.fertig(rueck.length === 1 ? `Seiten geordnet: ${wahl.find((z) => z.u.id === rueck[0].id)?.u.titel || "1 Unterlage"}` : `Seiten geordnet: ${rueck.length} Unterlagen`, rueck);
    setLaeuft(0); if (!schief.length) return onZu(); setFehler(schief); const da = new Set(rueck.map((r) => r.id)); setZeilen((x) => x && x.filter((z) => !da.has(z.u.id)));
  };
  return <Fenster marke="folge" titel={modus === "suchen" ? <>Liegen vermutlich falsch herum{zeilen ? ` (${zeilen.length})` : ""}</> : <>Reihenfolge der Seiten umkehren{zeilen ? ` (${zeilen.length})` : ""}</>} zu={laeuft > 0} onZu={onZu}
    hilfe={`${modus === "suchen" ? "Gesucht wird nur auf diesem Gerät, ohne KI: „Seite 2 von 3“, Briefkopf und Anrede gehören nach vorn, Gruß und Unterschrift nach hinten. Angehakt ist nur, was sicher ist.\n" : ""}Unter jedem Titel stehen die Seiten in der neuen Reihenfolge.\n${HILFE}`}>
    {!zeilen && !fehler.length && <Fortschritt name={pruefen ? "Gefundene werden geprüft" : modus === "suchen" ? "Seiten werden verglichen" : "Unterlagen werden geöffnet"} n={stand} gesamt={pruefen || unterlagen.length}/>}
    {hinweise.map((t) => <p key={t} className="folge-hinweis frage" role="note" data-folge-stapel>{t}</p>)}
    {zeilen && !zeilen.length && <p data-folge-leer>Nichts gefunden, was falsch herum liegt.</p>}
    {waehlbar.length > 1 && <label className="vorbild-alle-haken"><input type="checkbox" checked={wahl.length === waehlbar.length} ref={(el) => { if (el) el.indeterminate = wahl.length > 0 && wahl.length < waehlbar.length; }} onChange={() => { if (laeuft) return; const alle = wahl.length !== waehlbar.length; setAn(() => alle); }} data-folge-alle/>Alle ({wahl.length} gewählt)</label>}
    {zeilen && zeilen.length > 0 && <ul className="folge-liste" data-folge-liste>{zeilen.map((z) => <li key={z.u.id} data-folge-zeile={z.u.id}>
      {z.fest ? <span/> : <label className="check-row"><input type="checkbox" checked={z.an} aria-label={`Seiten von „${z.u.titel}“ ordnen`} onChange={(e) => { if (laeuft) return; const an = e.target.checked; setZeilen((x) => x && x.map((y) => y.u.id === z.u.id ? { ...y, an } : y)); }} data-folge-haken={z.u.id}/></label>}
      <span className="folge-text"><button type="button" className="text-link" title={z.u.titel} onClick={() => anschluss.oeffnen(z.u.id)}>{z.u.titel}</button><small className={z.fest ? "frage" : "muted"}>{z.fest || z.text}</small></span>
      {!z.fest && <Vorschau id={z.u.id} ordnung={z.ordnung} datei={anschluss.datei}/>}</li>)}</ul>}
    {erg && (erg.unklar > 0 || erg.ohneText > 0) && <p className="fine-print" data-folge-rest>{[erg.unklar ? `Bei ${erg.unklar} ${erg.unklar === 1 ? "Unterlage" : "Unterlagen"} ließ sich nichts sagen` : "", erg.ohneText ? `${erg.ohneText} ${erg.ohneText === 1 ? "hat" : "haben"} keinen gelesenen Text` : ""].filter(Boolean).join(", ")}.</p>}
    {fehler.length > 0 && <div className="form-error" role="alert" data-folge-fehler>{fehler.slice(0, 5).map((f) => <p key={f}>{f}</p>)}{fehler.length > 5 && <p>und {fehler.length - 5} weitere</p>}</div>}
    {laeuft > 0 && <Fortschritt name="Seiten werden geordnet" n={laeuft - 1} gesamt={wahl.length}/>}
    <div className="modal-actions">{laeuft > 0 ? <button type="button" className="button secondary" onClick={() => halt.current?.abort()} data-folge-anhalten>Anhalten</button> : <button type="button" className="button secondary" onClick={onZu}>Schließen</button>}
      {waehlbar.length > 0 && <button type="button" className="button primary" aria-busy={laeuft > 0 || undefined} {...sperrKnopf(laeuft ? { grund: "Es läuft noch – einen Moment." } : !wahl.length ? { grund: "Erst mindestens eine Unterlage anhaken.", ziel: "[data-folge-haken]" } : null, () => void los())} data-folge-uebernehmen>Übernehmen ({wahl.length})</button>}</div>
  </Fenster>;
}
