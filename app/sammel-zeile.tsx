/**
 * 2.28.143: ruhige Zeile „12 … · Ansehen · <Handlung>“ für etwas, das der Nutzer auf einmal erledigen kann (fehlende Zuordnungen, Vorgänge aus einer Übergabe, erkannte
 * Fristen aus alten Briefen). Nur da, wenn es etwas gibt; nichts ändert sich ohne Tipp. „Ansehen“ zeigt die Einträge mit Haken, die Handlung schreibt alles auf
 * einmal, danach „Rückgängig“. Schließen gilt für genau diese Einträge.
 */
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { sperrKnopf } from "./gesperrt";
import { useSeiten, WeitereAnzeigen } from "./seiten";
import { InfoPopover } from "./ui-controls";
import { workspaceStorage } from "../lib/demo-workspace.ts";

export type SammelEintrag = { id: string; titel: string; zusatz?: string; /** Gruppe in „Ansehen“; ohne = eine flache Liste */ gruppe?: string; /** ab Werk nicht angehakt */ ab?: boolean; /** 2.28.145: nur zeigen, kein Haken, wird nie übernommen */ nurHinweis?: boolean };
const MERKER = (marke: string) => marke === "nachtrag" ? "familienakte-nachtrag-zu-v1" : `familienakte-sammelzeile-${marke}-zu-v1`;
const zuLesen = (marke: string): string[] => { try { const l = JSON.parse(workspaceStorage.getItem(MERKER(marke)) || "[]"); return Array.isArray(l) ? l.map(String) : []; } catch { return []; } };

function Haken({ ids, wahl, setWahl, children, marke }: { ids: string[]; wahl: Set<string>; setWahl: (w: Set<string>) => void; children: React.ReactNode; marke: string }) {
  const an = ids.filter((i) => wahl.has(i)).length, teil = an > 0 && an < ids.length;
  return <label className="vorbild-alle-haken"><input type="checkbox" checked={an === ids.length} aria-checked={teil ? "mixed" : an ? "true" : "false"} ref={(el) => { if (el) el.indeterminate = teil; }}
    onChange={() => { const w = new Set(wahl); for (const i of ids) { if (an === ids.length) w.delete(i); else w.add(i); } setWahl(w); }} data-sz-haken={marke}/>{children}</label>;
}

export function SammelZeile<E extends SammelEintrag, R>({ marke, laden, stand, satz, hilfe, knopf, wort, fertig, uebernehmen, zurueck, fest, startAuf = false, darunter, onZu, hinweis }: {
  /** Kennung der Zeile (Proben, Merker „geschlossen“) */
  marke: string;
  laden: () => Promise<E[]>;
  /** ändert sich, sobald neu gerechnet werden soll */
  stand: unknown;
  satz: (l: E[]) => string; hilfe: string; knopf: string;
  /** 2.28.169: was die Handlung tut und was bleibt – über der aufgeklappten Liste, am Knopf (title) und nach getaner Handlung */ hinweis?: string;
  /** Wort der Einträge: [Einzahl, Mehrzahl], z. B. ["Brief", "Briefe"] */
  wort: [string, string];
  /** Partizip im Ergebnis: „✓ 12 Briefe zugeordnet“ */
  fertig: string;
  uebernehmen: (liste: E[]) => Promise<{ n: number; rueck: R }>; /** Rückgabe: ein eigener Satz danach, wenn nicht alles zurückging */ zurueck: (rueck: R) => Promise<void | string>;
  /** 2.28.145 „Beträge nachrechnen“: die Liste ist schon gerechnet und ändert sich nicht mehr */ fest?: E[];
  startAuf?: boolean; /** eigene Zeilen unter jedem Eintrag (vorher → nachher, Textstelle) */ darunter?: (e: E) => React.ReactNode;
  /** Schließen meldet sich hier, statt je Eintrag gemerkt zu werden */ onZu?: () => void;
}) {
  const [liste, setListe] = useState<E[]>(() => fest || []);
  const [zu, setZu] = useState<string[]>(() => onZu ? [] : zuLesen(marke));
  const [auf, setAuf] = useState(startAuf), [offen, setOffen] = useState<string[]>([]);
  /** vom Nutzer umgestellte Haken; sonst gilt die Vorwahl des Eintrags */
  const [anders, setAnders] = useState<Map<string, boolean>>(() => new Map());
  const [laeuft, setLaeuft] = useState(false), [fehler, setFehler] = useState<string | null>(null);
  const [ergebnis, setErgebnis] = useState<{ n: number; rueck: R } | null>(null), [genommen, setGenommen] = useState<boolean | string>(false);
  useEffect(() => { if (fest) return; let aus = false; const t = window.setTimeout(() => { void laden().then((l) => { if (!aus) setListe(l); }).catch(() => undefined); }, 400); return () => { aus = true; window.clearTimeout(t); };
    // `laden` entsteht bei jedem Zeichnen neu – gerechnet wird, wenn sich der Stand ändert
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stand]);
  const da = useMemo(() => { const weg = new Set(zu); return liste.filter((e) => !weg.has(e.id)); }, [liste, zu]);
  const gruppen = useMemo(() => { const m = new Map<string, E[]>(); for (const e of da) { const g = e.gruppe || ""; m.set(g, [...(m.get(g) || []), e]); } return [...m]; }, [da]);
  const waehlbar = useMemo(() => da.filter((e) => !e.nurHinweis), [da]);
  /** 2.28.152: was nicht vorgewählt ist (von dir geändert, nicht eindeutig), hakt auch „Alle“ nicht an – nur ein Tipp auf den Eintrag selbst */
  const klar = useMemo(() => waehlbar.filter((e) => !e.ab), [waehlbar]), einzeln = waehlbar.length - klar.length;
  const wahl = useMemo(() => new Set(waehlbar.filter((e) => anders.get(e.id) ?? !e.ab).map((e) => e.id)), [waehlbar, anders]);
  const [gezeigt, mehrZeigen] = useSeiten(da.length, marke);
  const setWahl = (w: Set<string>) => setAnders(new Map(da.map((e) => [e.id, w.has(e.id)])));
  const tun = async (was: () => Promise<void>, text: string) => { if (laeuft) return; setLaeuft(true); setFehler(null); try { await was(); } catch (e) { setFehler(e instanceof Error ? e.message : text); } finally { setLaeuft(false); } };
  const los = () => void tun(async () => { const r = await uebernehmen(da.filter((e) => wahl.has(e.id))); setErgebnis(r); setGenommen(false); setAuf(false); }, "Nicht gespeichert.");
  const menge = (n: number) => `${n} ${n === 1 ? wort[0] : wort[1]}`;
  if (ergebnis) return <div className="vorbild-zeile" data-sammelzeile={marke} data-stand={genommen ? "zurueck" : "fertig"}><div className="vorbild-reihe">
    {genommen ? <span role="status" data-sz-zurueckgenommen>{typeof genommen === "string" ? genommen : `Wie vorher – nichts ${fertig}.`}</span>
      : <><span className="notiz-gespeichert" role="status" data-erledigt data-sz-fertig>✓ {menge(ergebnis.n)} {fertig}{hinweis && <small className="sz-hinweis" data-sz-hinweistext>{hinweis}</small>}</span>
        <button type="button" className="button secondary" aria-busy={laeuft || undefined} onClick={() => void tun(async () => { setGenommen((await zurueck(ergebnis.rueck)) || true); }, "Nicht zurückgenommen.")} data-sz-zurueck>Rückgängig</button></>}
    <button type="button" className="icon-button" aria-label="Schließen" title="Schließen" onClick={() => { if (onZu) return onZu(); setErgebnis(null); setAnders(new Map()); }} data-sz-schliessen><X size={16}/></button></div>
    {fehler && <p className="form-error" role="alert">{fehler}</p>}</div>;
  if (!da.length) return null;
  const schliessen = () => { if (onZu) return onZu(); const l = [...new Set([...zu, ...da.map((e) => e.id)])].slice(-5000); setZu(l); try { workspaceStorage.setItem(MERKER(marke), JSON.stringify(l)); } catch { /* nur bis zum nächsten Öffnen */ } };
  const zeile = (e: E) => e.nurHinweis ? <li key={e.id} data-sz-eintrag={e.id} data-sz-hinweis><span className="vorbild-titel" title={e.titel}>{e.titel}</span>{darunter?.(e)}</li> : <li key={e.id} data-sz-eintrag={e.id}><label><input type="checkbox" checked={wahl.has(e.id)} onChange={() => { const w = new Set(wahl); if (w.has(e.id)) w.delete(e.id); else w.add(e.id); setWahl(w); }} data-sz-haken="eintrag"/><span className="vorbild-titel" title={e.titel}>{e.titel}</span>{e.zusatz && <span className="vorbild-alt" title={e.zusatz}>{e.zusatz}</span>}</label>{darunter?.(e)}</li>;
  return <div className="vorbild-zeile" data-sammelzeile={marke} data-stand={auf ? "liste" : "frage"}>
    <div className="vorbild-reihe">
      <span className="vorbild-satz" data-sz-satz>{satz(da)}<InfoPopover label="Was heißt das?" text={hilfe}/></span>
      <button type="button" className="button secondary" aria-expanded={auf} onClick={() => setAuf(!auf)} data-sz-ansehen>{auf ? "Zuklappen" : "Ansehen"}</button>
      {waehlbar.length > 0 && <button type="button" className="button primary" aria-busy={laeuft || undefined} {...sperrKnopf(!wahl.size ? { grund: `Erst auf „Ansehen“ tippen und mindestens ${wort[0] === "Frist" || wort[0] === "Unterlage" ? `eine ${wort[0]}` : `einen ${wort[0]}`} anhaken.`, ziel: () => setAuf(true) } : null, los)} data-sz-los>{knopf}{wahl.size < waehlbar.length || onZu ? ` (${wahl.size})` : ""}</button>}
      <button type="button" className="icon-button" aria-label="Zeile schließen" title="Zeile schließen – für diese Einträge erscheint sie nicht mehr" onClick={schliessen} data-sz-schliessen><X size={16}/></button>
    </div>
    {auf && <>{hinweis && <p className="fine-print sz-hinweis" data-sz-hinweistext>{hinweis}</p>}{waehlbar.length > 0 && <div className="vorbild-reihe">{klar.length > 0 && <Haken ids={klar.map((e) => e.id)} wahl={wahl} setWahl={setWahl} marke="alle">Alle ({wahl.size} gewählt)</Haken>}{einzeln > 0 && <small data-sz-einzeln>{klar.length ? `${einzeln} nicht dabei, bitte einzeln anhaken` : "Bitte einzeln anhaken"}</small>}</div>}
      <ul className="vorbild-liste" data-sz-liste>{gruppen.map(([g, l]) => { if (!g) return (darunter ? l.slice(0, gezeigt) : l).map(zeile); const ist = offen.includes(g); return <li key={g} data-sz-gruppe={g}>
        <div className="nachtrag-gruppe"><Haken ids={(l.some((e) => !e.ab) ? l.filter((e) => !e.ab) : l).map((e) => e.id)} wahl={wahl} setWahl={setWahl} marke="gruppe"><span className="vorbild-titel" title={g}>{g}</span></Haken>
          <button type="button" className="text-link" aria-expanded={ist} aria-label={`${ist ? "Zuklappen" : "Aufklappen"}: ${g}`} onClick={() => setOffen(ist ? offen.filter((x) => x !== g) : [...offen, g])} data-sz-auf>{menge(l.length)} {ist ? <ChevronDown size={16} aria-hidden="true"/> : <ChevronRight size={16} aria-hidden="true"/>}</button></div>
        {ist && <ul className="nachtrag-briefe">{l.map(zeile)}</ul>}
      </li>; })}{darunter && gezeigt < da.length && <li><WeitereAnzeigen gezeigt={gezeigt} gesamt={da.length} onMehr={mehrZeigen}/></li>}</ul></>}
    {fehler && <p className="form-error" role="alert">{fehler}</p>}
  </div>;
}
