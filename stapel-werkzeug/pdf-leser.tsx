/** PDF-Leser (Klaus 09.12.2026 über die Hauptsitzung: „wie ein PDF-Reader … durchscrollen … nichts Überflüssiges, sehr praktisch und
 *  einfach“). EIN senkrechtes Scrollband, Seiten groß (Tablet ≈ halbe Breite, Handy volle Breite), gezeichnet werden nur Seiten nahe der
 *  Sicht (flüssig bei 100+ Seiten). Kopf in EINER Zeile: Miniaturen · Wortsuche („3 von 17“, Enter = nächster, Treffer gelb auf der Seite) ·
 *  „Seite [37] von 120“ · Sprungmarken (z. B. „Brief 9“) · Zoom − / + / Breite. Doppeltipp und Spreizen zoomen; Drehen je Seite um 90°.
 *  Wiederverwendbar: was eine Anwendung braucht (Schnitte, Weglassen …), kommt über `vorSeite`, `seitenZusatz`, `kopfZusatz`, `fuss`. */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import "./pdf-leser.css";
import { ChevronDown, ChevronUp, MoveHorizontal, PanelLeft, RotateCw, Search, ZoomIn, ZoomOut } from "lucide-react";

export type LeserZeile = { text: string; y: number; x?: number; w?: number; h?: number; /** unsichere Wörter der Texterkennung (Anfang, Länge; `b` = Wort-Box in %, sonst geschätzt) */ unsicher?: Array<{ s: number; l: number; b?: { x: number; y: number; w: number; h: number }; /** Berichtigung der KI (Weg „Texterkennung prüfen“) */ ki?: string; /** nie vorausgewählt (Kennzeichen, IBAN, Aktenzeichen) */ schutz?: boolean }> };
export type UnsicheresWort = { seite: number; zeile: number; s: number; l: number };
/** Alle unsicheren Wörter der Reihe nach (Seite, Zeile, Lage). */
export const unsichereWoerter = (seiten: Array<Pick<LeserSeite, "zeilen">>): UnsicheresWort[] => seiten.flatMap((x, seite) => (x.zeilen || []).flatMap((z, zeile) => (z.unsicher || []).map((u) => ({ seite, zeile, s: u.s, l: u.l }))));
export type LeserSeite = { /** Höhe ÷ Breite (ungedreht) */ verhaeltnis: number; miniatur?: string; zeilen?: LeserZeile[] | null };
export type Treffer = { seite: number; zeile: number; start: number; laenge: number };
export type LeserSteuerung = { zuSeite: (i: number, versatz?: number) => void };

const ZOOM_MIN = 0.25, ZOOM_MAX = 3;
const klein = (t: string) => t.toLocaleLowerCase("de").normalize("NFC");

/** Wortsuche über die erkannten Zeilen aller Seiten (ohne Groß/Klein). */
export function suchen(seiten: Array<Pick<LeserSeite, "zeilen">>, wort: string): Treffer[] {
  const w = klein(wort.trim()); if (w.length < 2) return [];
  const out: Treffer[] = [];
  seiten.forEach((s, i) => (s.zeilen || []).forEach((z, j) => { const t = klein(z.text); let k = t.indexOf(w); while (k >= 0) { out.push({ seite: i, zeile: j, start: k, laenge: w.length }); k = t.indexOf(w, k + w.length); } }));
  return out;
}
/** Rahmen eines Treffers in % der (ungedrehten) Seite – aus der Lage der Zeile, das Wort anteilig nach Zeichen. */
export function trefferRahmen(z: LeserZeile, start: number, laenge: number) {
  const x = z.x ?? 4, w = z.w ?? 92, h = z.h ?? 2.4, n = Math.max(1, z.text.length);
  return { x: x + w * start / n, y: z.y, w: Math.max(1.2, w * laenge / n), h };
}
/** Lage eines unsicheren Worts: Wort-Box der Erkennung, wenn vorhanden, sonst aus dem Buchstabenanteil der Zeile geschätzt. */
export function wortRahmen(z: LeserZeile, start: number, laenge: number) { return z.unsicher?.find((u) => u.s === start && u.l === laenge)?.b ?? trefferRahmen(z, start, laenge); }
/** Rahmen in % auf eine um `grad` (im Uhrzeigersinn) gedrehte Seite umrechnen. */
export function gedreht(r: { x: number; y: number; w: number; h: number }, grad: number) {
  const d = ((grad % 360) + 360) % 360;
  if (d === 90) return { x: 100 - r.y - r.h, y: r.x, w: r.h, h: r.w };
  if (d === 180) return { x: 100 - r.x - r.w, y: 100 - r.y - r.h, w: r.w, h: r.h };
  if (d === 270) return { x: r.y, y: 100 - r.x - r.w, w: r.h, h: r.w };
  return r;
}

function Seitenbild({ i, nah, breitePx, drehung, zeichne }: { i: number; nah: boolean; breitePx: number; drehung: number; zeichne: (i: number, c: HTMLCanvasElement, breite: number, drehung: number) => Promise<void> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fertig, setFertig] = useState(false);
  // Paket 119 Punkt 5 (Klaus: Seite blieb leer): ein Fehler beim Zeichnen wird einmal wiederholt; bleibt die Seite leer, steht es da –
  // mit „Seite neu zeichnen“, statt einer stillen weißen Fläche.
  const [fehler, setFehler] = useState(false);
  const [versuch, setVersuch] = useState(0);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    if (!nah) { c.width = c.height = 0; setFertig(false); return; }
    let aus = false;
    const los = (rest: number) => zeichne(i, c, breitePx, drehung).then(() => { if (!aus) { setFertig(true); setFehler(false); } }, () => { if (aus) return; if (rest > 0) window.setTimeout(() => { if (!aus) void los(rest - 1); }, 300); else setFehler(true); });
    const t = window.setTimeout(() => { void los(1); }, 60);
    return () => { aus = true; window.clearTimeout(t); };
  }, [nah, breitePx, drehung, i, zeichne, versuch]);
  return <>
    <canvas ref={ref} className={fertig ? "fertig" : ""} aria-hidden="true"/>
    {fehler && !fertig && <button type="button" className="pl-neu-zeichnen text-link" onClick={() => { setFehler(false); setVersuch((v) => v + 1); }} data-leser-neu-zeichnen={i}>Seite neu zeichnen</button>}
  </>;
}

export function PdfLeser({ seiten, zeichne, drehung = {}, onDrehen, sprungmarken, vorSeite, seitenKlasse, seitenZusatz, kopfZusatz, fuss, onSeite, steuerung, beschriftung = "Seite", onWort, onAlleRichtig, onAlleKi }: {
  seiten: LeserSeite[];
  zeichne: (i: number, c: HTMLCanvasElement, breite: number, drehung: number) => Promise<void>;
  drehung?: Record<number, number>; onDrehen?: (i: number, grad: number) => void;
  sprungmarken?: Array<{ text: string; seite: number }>;
  /** Zwischen Seite i−1 und i (für i = 0: über der ersten Seite) */ vorSeite?: (i: number) => ReactNode;
  seitenKlasse?: (i: number) => string; seitenZusatz?: (i: number) => ReactNode;
  kopfZusatz?: ReactNode; fuss?: ReactNode;
  onSeite?: (i: number) => void; steuerung?: React.MutableRefObject<LeserSteuerung | null>;
  beschriftung?: string;
  /** Unsicheres Wort ändern (`neu`) oder als richtig bestätigen (null). Ohne: keine Markierung unsicherer Wörter. */ onWort?: (w: UnsicheresWort, neu: string | null) => void;
  onAlleRichtig?: () => void;
  /** KI-Berichtigungen einer Seite alle annehmen (ohne geschützte) */ onAlleKi?: (seite: number) => void;
}) {
  const n = seiten.length;
  const band = useRef<HTMLDivElement>(null);
  const seitenRef = useRef<Array<HTMLElement | null>>([]);
  const [bandBreite, setBandBreite] = useState(800);
  const [zoom, setZoom] = useState<number | null>(null); // null = Vorgabe nach Bildschirm
  const vorgabe = bandBreite >= 900 ? 0.55 : 1;
  const z = zoom ?? vorgabe;
  const [zGesetzt, setZGesetzt] = useState(z); // erst nach kurzer Ruhe neu zeichnen
  useEffect(() => { const t = window.setTimeout(() => setZGesetzt(z), 180); return () => window.clearTimeout(t); }, [z]);
  const [leisteAuf, setLeisteAuf] = useState(() => typeof window === "undefined" || window.innerWidth > 700);
  const [nah, setNah] = useState<Set<number>>(new Set([0, 1, 2]));
  const [jetzt, setJetzt] = useState(0);
  const [wort, setWort] = useState("");
  const [aktiv, setAktiv] = useState(0);
  const [seiteFeld, setSeiteFeld] = useState<string | null>(null);
  // unsichere Wörter (Klaus 09.12.: „markieren, damit er sie selbst korrigieren kann“)
  const unsichere = useMemo(() => onWort ? unsichereWoerter(seiten) : [], [seiten, onWort]);
  const [offen, setOffen] = useState<UnsicheresWort | null>(null);
  const [wortFeld, setWortFeld] = useState("");
  const kiVon = (w: UnsicheresWort | null) => w ? seiten[w.seite]?.zeilen?.[w.zeile]?.unsicher?.find((u) => u.s === w.s && u.l === w.l) : undefined;
  // KI-Berichtigung: im Feld steht der Vorschlag (geschützte Angaben nie vorausgewählt: dort das Original)
  const wortOeffnen = (w: UnsicheresWort) => { setOffen(w); const u = kiVon(w); const alt = seiten[w.seite].zeilen?.[w.zeile]?.text.slice(w.s, w.s + w.l) || ""; setWortFeld(u?.ki && !u.schutz ? u.ki : alt); };
  const gleich = (a: UnsicheresWort | null, b: UnsicheresWort) => !!a && a.seite === b.seite && a.zeile === b.zeile && a.s === b.s;

  useEffect(() => {
    const b = band.current; if (!b) return;
    const ro = new ResizeObserver(() => setBandBreite(b.clientWidth)); ro.observe(b); setBandBreite(b.clientWidth);
    return () => ro.disconnect();
  }, []);
  // nur Seiten nahe der Sicht zeichnen
  useEffect(() => {
    const b = band.current; if (!b) return;
    const io = new IntersectionObserver((eintraege) => setNah((alt) => {
      const m = new Set(alt); for (const e of eintraege) { const i = Number((e.target as HTMLElement).dataset.leserSeite); if (e.isIntersecting) m.add(i); else m.delete(i); } return m;
    }), { root: b, rootMargin: "150% 0px" });
    seitenRef.current.slice(0, n).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [n, seiten]);
  // aktuelle Seite = oberste sichtbare
  const rechne = useRef(0);
  const beimScrollen = useCallback(() => {
    if (rechne.current) return;
    rechne.current = requestAnimationFrame(() => {
      rechne.current = 0; const b = band.current; if (!b) return;
      const oben = b.scrollTop + b.clientHeight * 0.3; let i = 0;
      for (let k = 0; k < n; k++) { const el = seitenRef.current[k]; if (el && el.offsetTop <= oben) i = k; else if (el && el.offsetTop > oben) break; }
      setJetzt((alt) => alt === i ? alt : i);
    });
  }, [n]);
  useEffect(() => { onSeite?.(jetzt); }, [jetzt]);  

  const zuSeite = useCallback((i: number, versatz = 0) => {
    const b = band.current, el = seitenRef.current[Math.max(0, Math.min(n - 1, i))]; if (!b || !el) return;
    const ziel = Math.max(0, Math.min(n - 1, i));
    b.scrollTo({ top: Math.max(0, el.offsetTop - 8 + versatz), behavior: "auto" }); setJetzt(ziel);
    // Paket 119 Punkt 5: die Zielseite (und ihre Nachbarn) sicher zeichnen, auch wenn der Beobachter den Sprung verpasst.
    setNah((alt) => { if ([ziel - 1, ziel, ziel + 1].every((k) => k < 0 || k >= n || alt.has(k))) return alt; const m = new Set(alt); for (const k of [ziel - 1, ziel, ziel + 1]) if (k >= 0 && k < n) m.add(k); return m; });
  }, [n]);
  useEffect(() => { if (steuerung) steuerung.current = { zuSeite }; }, [steuerung, zuSeite]);

  const naechstesUnsicheres = () => {
    if (!unsichere.length) return;
    const k = offen ? unsichere.findIndex((w) => gleich(offen, w)) : -1;
    const w = k >= 0 ? unsichere[(k + 1) % unsichere.length] : unsichere.find((x) => x.seite >= jetzt) || unsichere[0];
    const el = seitenRef.current[w.seite], z0 = seiten[w.seite].zeilen?.[w.zeile];
    if (el && z0) { const r = gedreht(wortRahmen(z0, w.s, w.l), drehung[w.seite] || 0); zuSeite(w.seite, el.clientHeight * r.y / 100 - (band.current?.clientHeight || 0) * 0.3); }
    wortOeffnen(w);
  };
  // Paket 119 Punkt 3: Fokus ins Feld ohne die Seite zu verschieben (autoFocus scrollte zum Feld – die Seite „sprang“).
  const wortEingabe = useRef<HTMLInputElement>(null);
  useEffect(() => { if (offen) wortEingabe.current?.focus({ preventScroll: true }); }, [offen]);
  const wortFertig = (neu: string | null) => { if (offen && onWort) onWort(offen, neu); setOffen(null); };
  // Suche
  const treffer = useMemo(() => suchen(seiten, wort), [seiten, wort]);
  useEffect(() => { setAktiv(0); }, [wort]);
  const zeigeTreffer = useCallback((k: number) => {
    const t = treffer[k]; if (!t) return;
    const el = seitenRef.current[t.seite], z0 = seiten[t.seite].zeilen?.[t.zeile]; if (!el || !z0) return;
    const r = gedreht(trefferRahmen(z0, t.start, t.laenge), drehung[t.seite] || 0);
    zuSeite(t.seite, el.clientHeight * r.y / 100 - (band.current?.clientHeight || 0) * 0.3);
    const b = band.current; if (b && el.clientWidth > b.clientWidth) b.scrollLeft = Math.max(0, el.clientWidth * r.x / 100 - b.clientWidth * 0.3);
  }, [treffer, seiten, drehung, zuSeite]);
  // Nur bei neuem Suchwort oder „nächster/voriger“ springen – nicht bei jeder Änderung der Seiten (Klaus 10.12.2026: nach dem Bestätigen eines
  // unsicheren Worts sprang die Ansicht bei aktiver Suche zurück zum ersten Treffer, z. B. Seite 1).
  const zeigeTrefferRef = useRef(zeigeTreffer); zeigeTrefferRef.current = zeigeTreffer;
  useEffect(() => { if (treffer.length) zeigeTrefferRef.current(aktiv); }, [aktiv, wort]); // eslint-disable-line react-hooks/exhaustive-deps  
  const naechster = (r: 1 | -1) => treffer.length && setAktiv((a) => (a + r + treffer.length) % treffer.length);

  // Zoom: + / −, Breite, Doppeltipp, Spreizen (zwei Finger)
  const zoomSetzen = useCallback((neu: number) => setZoom(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(neu * 100) / 100))), []);
  const finger = useRef(new Map<number, { x: number; y: number }>());
  const spreiz = useRef<{ d: number; z: number } | null>(null);
  const tipp = useRef(0);
  const abstand = () => { const p = [...finger.current.values()]; return p.length < 2 ? 0 : Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
  const doppel = () => zoomSetzen(z > vorgabe * 1.3 ? vorgabe : Math.min(ZOOM_MAX, vorgabe * 2));

  const breiteCss = Math.round(bandBreite * z);
  const breitePx = Math.min(2400, Math.round(bandBreite * zGesetzt * Math.min(2, window.devicePixelRatio || 1)));

  return <div className="pdf-leser" data-pdf-leser>
    <div className="pl-kopf" role="toolbar" aria-label="Seiten">
      <button type="button" className="icon-button" aria-pressed={leisteAuf} onClick={() => setLeisteAuf((v) => !v)} aria-label="Miniaturen" title="Miniaturen" data-leser-leiste><PanelLeft size={17}/></button>
      <label className="pl-suche"><Search size={15} aria-hidden="true"/><input type="search" value={wort} placeholder="Suchen" aria-label="Wort suchen" enterKeyHint="search"
        onChange={(e) => setWort(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); naechster(e.shiftKey ? -1 : 1); } }} data-leser-suche/></label>
      {wort.trim().length >= 2 && <button type="button" className="pl-trefferzahl" onClick={() => naechster(1)} title="Nächster Treffer" data-leser-treffer={treffer.length}>{treffer.length ? `${aktiv + 1} von ${treffer.length}` : "0 Treffer"}</button>}
      {treffer.length > 1 && <><button type="button" className="icon-button" onClick={() => naechster(-1)} aria-label="Voriger Treffer" data-leser-voriger><ChevronUp size={16}/></button><button type="button" className="icon-button" onClick={() => naechster(1)} aria-label="Nächster Treffer" data-leser-naechster><ChevronDown size={16}/></button></>}
      <label className="pl-seitenfeld"><span className="pl-wort">{beschriftung}</span> <input inputMode="numeric" value={seiteFeld ?? String(jetzt + 1)} aria-label={`${beschriftung} springen`} onFocus={(e) => { setSeiteFeld(String(jetzt + 1)); e.currentTarget.select(); }}
        onChange={(e) => setSeiteFeld(e.target.value.replace(/\D/g, ""))} onBlur={() => setSeiteFeld(null)}
        onKeyDown={(e) => { if (e.key === "Enter") { const k = Number(seiteFeld); if (k >= 1) zuSeite(k - 1); setSeiteFeld(null); e.currentTarget.blur(); } }} data-leser-seite/> <span className="pl-wort">von&nbsp;</span><span className="pl-schraeg">/</span>{n}</label>
      {!!sprungmarken?.length && sprungmarken.length > 1 && <select className="pl-marken" value="" aria-label="Springen zu" onChange={(e) => { if (e.target.value) zuSeite(Number(e.target.value)); }} data-leser-marke>
        <option value="">Springen …</option>{sprungmarken.map((m) => <option key={`${m.text}-${m.seite}`} value={m.seite}>{m.text}</option>)}</select>}
      <span className="pl-zoom">
        <button type="button" className="icon-button" onClick={() => zoomSetzen(z / 1.25)} aria-label="Kleiner" data-leser-kleiner><ZoomOut size={16}/></button>
        <button type="button" className="icon-button" onClick={() => zoomSetzen(z * 1.25)} aria-label="Größer" data-leser-groesser><ZoomIn size={16}/></button>
        <button type="button" className="icon-button" onClick={() => zoomSetzen(1)} aria-label="An Breite anpassen" title="An Breite anpassen" data-leser-breite><MoveHorizontal size={16}/></button>
      </span>
    </div>
    {kopfZusatz && <div className="pl-zusatz">{kopfZusatz}</div>}
    {unsichere.length > 0 && <div className="pl-zusatz pl-pruefen" data-leser-unsicher-zeile><span data-leser-unsicher-zahl={unsichere.length}>{unsichere.length} {unsichere.length === 1 ? "unsicheres Wort" : "unsichere Wörter"}</span>
      <button type="button" className="text-link" onClick={naechstesUnsicheres} data-leser-unsicher-naechstes>nächstes</button>
      {onAlleRichtig && <button type="button" className="text-link" onClick={() => { setOffen(null); onAlleRichtig(); }} data-leser-alle-richtig>Alle als richtig</button>}</div>}
    <div className="pl-koerper">
      {leisteAuf && <nav className="pl-leiste" aria-label="Miniaturen" data-leser-miniaturen>{seiten.map((s, i) => <button type="button" key={i} className={`${i === jetzt ? "jetzt " : ""}${seitenKlasse?.(i) || ""}`} onClick={() => zuSeite(i)} aria-label={`${beschriftung} ${i + 1}`} data-leser-miniatur={i}>
        {s.miniatur ? <img src={s.miniatur} alt="" loading="lazy" style={{ transform: drehung[i] ? `rotate(${drehung[i]}deg)` : undefined }}/> : <span/>}<small>{i + 1}</small></button>)}</nav>}
      <div className="pl-band" ref={band} onScroll={beimScrollen} onDoubleClick={(e) => { if ((e.target as HTMLElement).closest("button,input,select,a,label")) return; doppel(); }}
        onPointerDown={(e) => { if (e.pointerType !== "touch") return; finger.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (finger.current.size === 2) spreiz.current = { d: abstand(), z }; }}
        onPointerMove={(e) => { if (!finger.current.has(e.pointerId)) return; finger.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (spreiz.current && spreiz.current.d > 0) zoomSetzen(spreiz.current.z * abstand() / spreiz.current.d); }}
        onPointerUp={(e) => { if (e.pointerType !== "touch") return; finger.current.delete(e.pointerId); if (finger.current.size < 2) { if (!spreiz.current && !(e.target as HTMLElement).closest("button,input,select,a,label")) { const t = Date.now(); if (t - tipp.current < 320) { doppel(); tipp.current = 0; } else tipp.current = t; } if (!finger.current.size) spreiz.current = null; } }}
        onPointerCancel={(e) => { finger.current.delete(e.pointerId); if (!finger.current.size) spreiz.current = null; }}
        data-leser-band>
        {seiten.map((s, i) => {
          const d = ((drehung[i] || 0) % 360 + 360) % 360; const v = d % 180 ? 1 / s.verhaeltnis : s.verhaeltnis;
          const hier = treffer.filter((t) => t.seite === i);
          return <div key={i} className="pl-platz">
            {vorSeite?.(i)}
            <section ref={(el) => { seitenRef.current[i] = el; }} className={`pl-seite ${seitenKlasse?.(i) || ""}`} style={{ width: breiteCss, height: Math.round(breiteCss * v) }} data-leser-seite={i} aria-label={`${beschriftung} ${i + 1} von ${n}`}>
              <Seitenbild i={i} nah={nah.has(i)} breitePx={breitePx} drehung={d} zeichne={zeichne}/>
              {s.miniatur && !nah.has(i) && <img className="pl-vorbild" src={s.miniatur} alt="" style={{ transform: d ? `rotate(${d}deg) scale(${d % 180 ? s.verhaeltnis : 1})` : undefined }}/>}
              {hier.map((t) => { const zl = s.zeilen?.[t.zeile]; if (!zl) return null; const r = gedreht(trefferRahmen(zl, t.start, t.laenge), d); const k = treffer.indexOf(t);
                return <mark key={`${t.zeile}-${t.start}`} className={`pl-treffer${k === aktiv ? " aktiv" : ""}`} style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` }} data-leser-markierung={k === aktiv ? "aktiv" : "treffer"}/>; })}
              {onWort && (s.zeilen || []).flatMap((zl, j) => (zl.unsicher || []).map((u) => { const r = gedreht(u.b ?? trefferRahmen(zl, u.s, u.l), d); const w = { seite: i, zeile: j, s: u.s, l: u.l };
                return <button type="button" key={`u${j}-${u.s}`} className={`pl-unsicher${u.ki ? " pl-ki" : ""}${gleich(offen, w) ? " offen" : ""}`} style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` }}
                  onClick={() => wortOeffnen(w)} data-ohne-hinweis aria-label={u.ki ? `KI schlägt vor: ${zl.text.slice(u.s, u.s + u.l)} → ${u.ki}` : `Unsicher erkannt: ${zl.text.slice(u.s, u.s + u.l)} – prüfen`} data-leser-unsicher={`${i}-${j}-${u.s}`} data-leser-ki={u.ki ? (u.schutz ? "schutz" : "ja") : undefined}/>; }))}
              {offen && offen.seite === i && (() => { const zl = s.zeilen?.[offen.zeile]; if (!zl) return null;
                // Paket 119 Punkt 3: das Feld schwebt direkt am markierten Wort – an derselben Wort-Box wie die Markierung (nicht geschätzt),
                // darunter; ganz unten auf der Seite darüber.
                const ub = (zl.unsicher || []).find((u) => u.s === offen.s && u.l === offen.l)?.b;
                const r = gedreht(ub ?? trefferRahmen(zl, offen.s, offen.l), d);
                const unten = r.y + r.h > 86;
                return <form className={`pl-wortfeld${unten ? " pl-wortfeld-oben" : ""}`} style={{ left: `${Math.max(0, Math.min(r.x, 60))}%`, maxWidth: `calc(${100 - Math.max(0, Math.min(r.x, 60))}% - 6px)`, top: unten ? `${Math.max(0, r.y - 0.5)}%` : `${r.y + r.h + 0.5}%` }} onSubmit={(e) => { e.preventDefault(); wortFertig(wortFeld.trim() && wortFeld !== zl.text.slice(offen.s, offen.s + offen.l) ? wortFeld.trim() : null); }} data-leser-wortfeld>
                  <input ref={wortEingabe} value={wortFeld} onChange={(e) => setWortFeld(e.target.value)} aria-label="Erkanntes Wort" data-leser-wort/>
                  <button type="submit" className="button secondary klein pl-wort-stimmt" title="Stimmt (mit Änderung übernehmen)" data-leser-wort-stimmt>Stimmt</button>
                  {(() => { const u = kiVon(offen); return u?.ki ? <>
                    {u.schutz && <button type="button" className="text-link pl-ki-vorschlag" onClick={() => setWortFeld(u.ki!)} title="Geschützte Angabe – nur bewusst übernehmen" data-leser-ki-vorschlag>Vorschlag: {u.ki}</button>}
                    <button type="button" className="text-link" onClick={() => wortFertig(null)} title="Vorschlag ablehnen – das Erkannte stimmt" data-leser-wort-ablehnen>Ablehnen</button></> : null; })()}
                  <button type="button" className="icon-button" onClick={() => setOffen(null)} aria-label="Schließen" data-leser-wort-zu>×</button>
                </form>; })()}
              <span className="pl-nr" aria-hidden="true">{i + 1}</span>
              <div className="pl-knoepfe">
                {onDrehen && <button type="button" className="icon-button" onClick={() => onDrehen(i, (d + 90) % 360)} aria-label={`${beschriftung} ${i + 1} drehen`} title="Um 90° drehen" data-leser-drehen={i}><RotateCw size={16}/></button>}
                {onAlleKi && s.zeilen?.some((z) => z.unsicher?.some((u) => u.ki && !u.schutz)) && <button type="button" className="text-link" onClick={() => { setOffen(null); onAlleKi(i); }} data-leser-alle-ki={i}>Alle annehmen</button>}
                {seitenZusatz?.(i)}
              </div>
            </section>
          </div>;
        })}
        {fuss && <div className="pl-fuss">{fuss}</div>}
      </div>
    </div>
  </div>;
}
