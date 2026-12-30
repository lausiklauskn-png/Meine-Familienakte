/**
 * Unterlagen ordnen wie im Explorer (2.28.146, Klaus): mehrere markieren (Strg/Umschalt, Haken mit dem Finger), ziehen (Maus sofort, Finger nach langem Drücken), rechte
 * Maustaste bzw. langes Drücken = Menü. Dieselben Teile für „Familie & Personen“ und die Bibliothek; Regeln stehen in lib/akten-ordnung.ts, das Ziehen in app/ziehen-pro.ts.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Briefcase, FolderHeart, ChevronDown, ChevronRight, FileText, Folder, UserRound, Users, X } from "lucide-react";
import { unterlagenZahl, type AktenBaum, type AktenKnoten, type Ziel } from "../lib/akten-ordnung";
import { ziehenAnfangen, ziehtGerade, ZIEL_AUFKLAPPEN } from "./ziehen-pro";
import { InfoPopover } from "./ui-controls";
import { BspEcke } from "./bsp-ecke";

const SYMBOL = { person: UserRound, ohne: Users, bereich: Folder, art: FileText, vorgang: Briefcase, mappe: FolderHeart } as const;
/** So viele Vorgänge stehen auf einmal da (Klaus: 175 auf einen Schlag). */
const VORGAENGE_AUF_EINMAL = 40;

/** Aufgeklappte Knoten; über einem zugeklappten Ziel stehen bleiben klappt es auf. */
export function useOffen(anfang: string[] = []) {
  const [offen, setOffen] = useState<Set<string>>(() => new Set(anfang));
  useEffect(() => { const h = (e: Event) => { const k = (e as CustomEvent<string>).detail; setOffen((a) => a.has(k) ? a : new Set([...a, k])); }; window.addEventListener(ZIEL_AUFKLAPPEN, h); return () => window.removeEventListener(ZIEL_AUFKLAPPEN, h); }, []);
  const umschalten = useCallback((k: string, an?: boolean) => setOffen((a) => { const n = new Set(a), soll = an ?? !a.has(k); if (soll) n.add(k); else n.delete(k); return n; }), []);
  return [offen, umschalten] as const;
}

/** Eine Reihe des Baums mit allem darunter. `ziel` = beim Ziehen lässt sich hier ablegen. */
export function KnotenZeile({ k, tiefe = 0, offen, umschalten, gewaehlt, onWahl, wort = "" }: { k: AktenKnoten; tiefe?: number; offen: Set<string>; umschalten: (k: string, an?: boolean) => void; gewaehlt?: string; onWahl: (k: AktenKnoten) => void; /** Vorsatz der Kennung (zwei Bäume auf einer Seite) */ wort?: string }) {
  const auf = offen.has(k.key), Symbol = SYMBOL[k.art];
  return <li role="none">
    <div className={`akten-knoten${gewaehlt === k.key ? " gewaehlt" : ""}`} style={{ ["--tiefe" as string]: tiefe }} data-zf-id={`${wort}${k.key}`} {...(k.ziel || k.kinder.length ? { "data-zf-ziel": k.ziel ? k.key : "" } : {})} {...(k.kinder.length && !auf ? { "data-zf-auf": k.key } : {})} data-akten-knoten={k.key}>{k.id && <BspEcke id={k.id}/>}
      {k.kinder.length ? <button type="button" className="akten-klapp" tabIndex={-1} aria-label={`${k.name} ${auf ? "zuklappen" : "aufklappen"}`} aria-expanded={auf} onClick={() => umschalten(k.key)} data-akten-klapp={k.key}>{auf ? <ChevronDown size={15}/> : <ChevronRight size={15}/>}</button> : <span className="akten-klapp"/>}
      <button type="button" role="treeitem" className="akten-name" aria-selected={gewaehlt === k.key} aria-expanded={k.kinder.length ? auf : undefined} title={k.name} onClick={() => { if (!ziehtGerade()) onWahl(k); }}
        onKeyDown={(e) => { if (e.key === "ArrowRight" && k.kinder.length && !auf) { e.preventDefault(); umschalten(k.key, true); } else if (e.key === "ArrowLeft" && auf) { e.preventDefault(); umschalten(k.key, false); } else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); nachbar(e.currentTarget, e.key === "ArrowDown" ? 1 : -1); } }}
        {...(k.art === "person" ? { "data-person-zeile": k.name } : k.art === "ohne" ? { "data-person-zeile": k.name } : {})}><Symbol size={15} aria-hidden="true"/><span>{k.name}</span></button>
      <span className="klapp-zahl" data-akten-zahl={k.key}>{k.ids.length}</span>
    </div>
    {auf && k.kinder.length > 0 && <ul role="group">{k.kinder.map((x) => <KnotenZeile key={x.key} k={x} tiefe={tiefe + 1} offen={offen} umschalten={umschalten} gewaehlt={gewaehlt} onWahl={onWahl} wort={wort}/>)}</ul>}
  </li>;
}
function nachbar(el: HTMLElement, schritt: 1 | -1) { const l = [...(el.closest("[data-akten-baum]")?.querySelectorAll<HTMLElement>(".akten-name") || [])]; l[l.indexOf(el) + schritt]?.focus(); }

/** Abschnitt des Baums („Eigene Bereiche“, „Vorgänge“) – auf- und zuklappbar, mit Zahl. */
function Abschnitt({ kennung, titel, hilfe, liste, offen, umschalten, ...rest }: { kennung: string; titel: string; hilfe: string; liste: AktenKnoten[]; offen: Set<string>; umschalten: (k: string, an?: boolean) => void; gewaehlt?: string; onWahl: (k: AktenKnoten) => void; wort?: string }) {
  const [mehr, setMehr] = useState(VORGAENGE_AUF_EINMAL); if (!liste.length) return null; const auf = offen.has(kennung);
  return <li role="none" className="akten-abschnitt" data-akten-abschnitt={kennung}><div className="akten-abschnitt-kopf" {...(!auf ? { "data-zf-auf": kennung, "data-zf-ziel": "" } : {})}>
    <button type="button" className="akten-abschnitt-knopf" aria-expanded={auf} onClick={() => umschalten(kennung)} data-akten-abschnitt-klapp={kennung}>{auf ? <ChevronDown size={15}/> : <ChevronRight size={15}/>}<span>{titel}</span></button><InfoPopover label={`${titel} erklären`} text={hilfe}/><span className="klapp-zahl">{liste.length}</span></div>
    {auf && <ul role="group">{liste.slice(0, mehr).map((k) => <KnotenZeile key={k.key} k={k} tiefe={1} offen={offen} umschalten={umschalten} {...rest}/>)}
      {liste.length > mehr && <li role="none"><button type="button" className="text-link" onClick={() => setMehr(mehr + 100)} data-akten-mehr>Weitere anzeigen ({liste.length - mehr})</button></li>}</ul>}
  </li>;
}

/** Der ganze Baum. `bereiche` = Tafel beim Ziehen und „Verschieben nach …“: Personen flach, darunter alle Lebensbereiche. */
export function BaumListe({ baum, offen, umschalten, gewaehlt, onWahl, wort = "", name }: { baum: AktenBaum; offen: Set<string>; umschalten: (k: string, an?: boolean) => void; gewaehlt?: string; onWahl: (k: AktenKnoten) => void; wort?: string; name: string }) {
  const rest = { offen, umschalten, gewaehlt, onWahl, wort }, ziele = baum.ohne?.key === "z";
  return <ul className="akten-baum" role="tree" aria-label={name} data-akten-baum>
    {baum.personen.map((k) => <KnotenZeile key={k.key} k={k} {...rest}/>)}
    {baum.ohne && !ziele && <KnotenZeile k={baum.ohne} {...rest}/>}
    {ziele && baum.ohne!.kinder.map((k) => <KnotenZeile key={k.key} k={k} {...rest}/>)}
    <Abschnitt kennung="eigene" titel="Eigene Bereiche" hilfe="Bereiche, die du selbst angelegt hast. Ihre Unterlagen stehen auch bei der Person, zu der sie gehören." liste={baum.eigene} {...rest}/>
    <Abschnitt kennung="vorgaenge" titel="Vorgänge" hilfe={"Ein Vorgang sammelt, was zu einer Sache gehört, zum Beispiel ein Antrag mit seinen Briefen.\nZiehst du eine Unterlage hierher, gehört sie zusätzlich zu diesem Vorgang. Person und Bereich bleiben, wie sie sind."} liste={baum.vorgaenge} {...rest}/>
  </ul>;
}

export type Menuepunkt = { key: string; text: ReactNode; symbol?: ReactNode; gefahr?: boolean; onClick: () => void };
/** Menü an der Stelle des Zeigers; Pfeiltasten, Enter, Esc. Der Fokus geht danach zurück. */
export function KontextMenue({ x, y, kopf, punkte, onZu }: { x: number; y: number; kopf: string; punkte: Menuepunkt[]; onZu: () => void }) {
  const ref = useRef<HTMLDivElement>(null), vorher = useRef<Element | null>(null), [ort, setOrt] = useState({ left: x, top: y });
  const zuRef = useRef(onZu); useEffect(() => { zuRef.current = onZu; });
  useLayoutEffect(() => { const r = ref.current!.getBoundingClientRect(); setOrt({ left: Math.max(6, Math.min(x, innerWidth - r.width - 6)), top: Math.max(6, y + r.height + 6 > innerHeight ? Math.max(6, y - r.height) : y) }); }, [x, y]);
  useEffect(() => {
    vorher.current = document.activeElement; ref.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true });
    const weg = (e: Event) => { if (!ref.current?.contains(e.target as Node)) zuRef.current(); }, rollen = () => zuRef.current();
    const t = window.setTimeout(() => { document.addEventListener("pointerdown", weg, true); document.addEventListener("contextmenu", weg, true); window.addEventListener("wheel", rollen, { passive: true }); }, 0);
    return () => { window.clearTimeout(t); document.removeEventListener("pointerdown", weg, true); document.removeEventListener("contextmenu", weg, true); window.removeEventListener("wheel", rollen); };
  }, []);
  const taste = (e: React.KeyboardEvent) => {
    const l = [...ref.current!.querySelectorAll<HTMLElement>("[role=menuitem]")], i = l.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); e.stopPropagation(); onZu(); (vorher.current as HTMLElement | null)?.focus?.({ preventScroll: true }); }
    else if (e.key === "ArrowDown") { e.preventDefault(); l[(i + 1) % l.length]?.focus(); } else if (e.key === "ArrowUp") { e.preventDefault(); l[(i - 1 + l.length) % l.length]?.focus(); }
  };
  return <div ref={ref} className="kontext-menue mehr-liste" role="menu" tabIndex={-1} aria-label={kopf} style={ort} onKeyDown={taste} onContextMenu={(e) => e.preventDefault()} data-kontext-menue>
    <small className="muted">{kopf}</small>
    {punkte.map((p) => <button key={p.key} type="button" role="menuitem" className={p.gefahr ? "gefahr" : undefined} onClick={() => { onZu(); p.onClick(); }} data-kontext={p.key}>{p.symbol}<span>{p.text}</span></button>)}
  </div>;
}

/** „Verschieben nach …“: derselbe Baum zum Antippen, mit Suchfeld. Ändert erst beim Tipp auf ein Ziel. */
export function VerschiebenFenster({ anzahl, baum, onZiel, onZu }: { anzahl: number; baum: AktenBaum; onZiel: (z: Ziel) => void; onZu: () => void }) {
  const [offen, umschalten] = useOffen(), [suche, setSuche] = useState(""), w = suche.trim().toLocaleLowerCase("de");
  const gefiltert = useMemo((): AktenBaum => {
    if (!w) return baum; const f = (l: AktenKnoten[]): AktenKnoten[] => l.flatMap((k) => k.name.toLocaleLowerCase("de").includes(w) ? [k] : f(k.kinder).length ? [{ ...k, kinder: f(k.kinder) }] : []);
    return { personen: f(baum.personen), ohne: baum.ohne && { ...baum.ohne, kinder: f(baum.ohne.kinder) }, eigene: f(baum.eigene), vorgaenge: f(baum.vorgaenge) };
  }, [baum, w]);
  const auf = useMemo(() => w ? new Set([...offen, "eigene", "vorgaenge", ...(gefiltert.ohne?.kinder || []).filter((k) => !k.name.toLocaleLowerCase("de").includes(w)).map((k) => k.key)]) : offen, [w, offen, gefiltert]);
  const ref = useRef<HTMLDivElement>(null); useEffect(() => { if (!ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true }); }, []);
  const leer = !gefiltert.personen.length && !gefiltert.ohne?.kinder.length && !gefiltert.eigene.length && !gefiltert.vorgaenge.length;
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onZu()} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onZu(); } }}>
    <div className="modal verschieben-fenster" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="verschieben-titel" data-verschieben-fenster>
      <div className="modal-head"><div className="ui-heading-help"><h2 id="verschieben-titel">{unterlagenZahl(anzahl)} verschieben nach …</h2><InfoPopover label="Verschieben erklären" text={"Geändert wird nur, was du antippst: Person, Bereich, Bereich und Art oder Vorgang. Der Absender bleibt.\nWas du so setzt, gilt als von dir gesetzt. KI, Datei-Organizer und „Neu einordnen“ ändern es nicht mehr.\nDie Datei selbst bleibt, wo sie liegt."}/></div><button type="button" className="icon-button" onClick={onZu} aria-label="Fenster schließen"><X/></button></div>
      {/* eslint-disable-next-line jsx-a11y/no-autofocus -- Fenster auf Tipp geöffnet: tippen und wählen, ohne erst ins Feld zu gehen (am Handy geht dabei die Tastatur nicht auf, siehe CSS) */}
      <input className="verschieben-suche" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Suchen …" aria-label="Ziel suchen" autoFocus={typeof matchMedia === "function" && matchMedia("(pointer: fine)").matches} data-verschieben-suche/>
      <div className="verschieben-liste" data-verschieben-liste>{leer ? <p className="muted">Nichts gefunden.</p> : <BaumListe name="Ziele" wort="f-" baum={gefiltert} offen={auf} umschalten={umschalten} onWahl={(k) => { if (k.ziel) onZiel(k.ziel); }}/>}</div>
    </div>
  </div>;
}

/** Tafel mit den Zielen: nur beim Ziehen zu sehen (CSS `body[data-zf-zieht]`), auf der Seite gegenüber vom Zeiger – so liegt nie die Hand darüber. */
export function ZielTafel({ baum, immer = false }: { baum: AktenBaum; /** auch am breiten Bildschirm (Bibliothek: dort steht kein Baum daneben) */ immer?: boolean }) {
  const [offen, umschalten] = useOffen();
  return <div className={`ziel-tafel${immer ? " immer" : ""}`} aria-hidden="true" data-ziel-tafel><strong>Hier ablegen</strong><BaumListe name="Ziele beim Ziehen" wort="t-" baum={baum} offen={offen} umschalten={umschalten} onWahl={() => undefined}/></div>;
}

type Ordnen = {
  /** alle Zeilen in der gezeigten Reihenfolge (für Umschalt) */
  ids: string[] | (() => string[]); wahl: Set<string>; setWahl: (w: Set<string>) => void; titel: (id: string) => string;
  onAblegen: (ids: string[], zielKey: string) => void; onMenue: (ids: string[], x: number, y: number) => void;
  /** Klick auf die Zeile selbst (nicht auf einen Knopf) wählt wie im Explorer */ zeileWaehlt?: boolean;
  /** nur diese lassen sich ordnen */ erlaubt?: (id: string) => boolean;
};
/** Griffe für eine Zeile: `{...zeile(id)}` an das Element mit der Zeile. */
export function useOrdnen(o: Ordnen) {
  const ref = useRef(o), anker = useRef<string | null>(null); useEffect(() => { ref.current = o; });
  return useCallback((id: string) => {
    const reihe = () => { const { ids } = ref.current; return typeof ids === "function" ? ids() : ids; };
    const betrifft = () => { const { wahl } = ref.current, ids = reihe(); return wahl.has(id) ? ids.filter((x) => wahl.has(x)) : [id]; };
    const darf = () => ref.current.erlaubt?.(id) ?? true;
    const menue = (x: number, y: number) => ref.current.onMenue(betrifft(), x, y);
    const mitTaste = (e: { ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }) => {
      const { wahl, setWahl } = ref.current, ids = reihe();
      if (e.shiftKey) { const a = ids.indexOf(anker.current && ids.includes(anker.current) ? anker.current : id), b = ids.indexOf(id), n = new Set(e.ctrlKey || e.metaKey ? wahl : []); for (const x of ids.slice(Math.min(a, b), Math.max(a, b) + 1)) if (ref.current.erlaubt?.(x) ?? true) n.add(x); if (!anker.current) anker.current = id; setWahl(n); return; }
      const n = new Set(wahl); if (n.has(id)) n.delete(id); else n.add(id); anker.current = id; setWahl(n);
    };
    return {
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button !== 0 || !darf() || (e.target as HTMLElement).closest("input, label, select, textarea, [role=menu], [data-kein-ziehen]")) return;
        const { clientX: x0, clientY: y0, pointerType } = e.nativeEvent, ids = betrifft();
        ziehenAnfangen(e.nativeEvent, ids.length === 1 ? ref.current.titel(id) : unterlagenZahl(ids.length), (ziel, _unter, x, y) => {
          if (ziel?.dataset.zfZiel) ref.current.onAblegen(ids, ziel.dataset.zfZiel);
          else if (pointerType === "touch" && Math.hypot(x - x0, y - y0) < 10) menue(x, y); // lange gedrückt und nicht gezogen = Menü
        }, { tafel: `${x0 > innerWidth / 2 ? "links" : "rechts"} ${y0 > innerHeight / 2 ? "oben" : "unten"}` });
      },
      onClickCapture: (e: React.MouseEvent) => {
        if (ziehtGerade()) { e.preventDefault(); e.stopPropagation(); return; }
        if (!darf() || (e.target as HTMLElement).closest("[role=menu]")) return;
        if (e.ctrlKey || e.metaKey || e.shiftKey) { e.preventDefault(); e.stopPropagation(); mitTaste(e); return; }
        if ((e.target as HTMLElement).closest("input")) { anker.current = id; return; }
        if (ref.current.zeileWaehlt && !(e.target as HTMLElement).closest("button, a, label")) { anker.current = id; ref.current.setWahl(new Set([id])); }
      },
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault(); if (ziehtGerade() || !darf()) return;
        const { wahl, setWahl } = ref.current; if (!wahl.has(id) && ref.current.zeileWaehlt) { anker.current = id; setWahl(new Set([id])); }
        // Menü-Taste und Umschalt+F10 kommen ohne Zeigerstelle: dann an die Zeile
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); menue(e.clientX || r.left + 40, e.clientY || r.bottom);
      },
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === "ContextMenu" || e.key === "F10" && e.shiftKey) { e.preventDefault(); e.stopPropagation(); if (!darf()) return; const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); menue(r.left + 40, r.bottom); }
      },
    };
  }, []);
}
