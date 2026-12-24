/**
 * 2.28.143: ruhige Zeile „12 Briefe sind noch keinem Vorgang zugeordnet · Ansehen · Zuordnen“ (Bibliothek und Vorgänge). Nur da, wenn etwas fehlt; nichts ändert sich
 * ohne Tipp. „Ansehen“ zeigt je Vorgang die Briefe mit Haken, „Zuordnen“ schreibt alles auf einmal, danach „Rückgängig“. Regeln: lib/verknuepfung-nachtrag.ts.
 */
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { sperrKnopf } from "./gesperrt";
import { InfoPopover } from "./ui-controls";
import { workspaceStorage } from "../lib/demo-workspace.ts";
import { nachtragGruppen, nachtragSatz, type NachtragEintrag } from "../lib/verknuepfung-nachtrag.ts";

const ZU = "familienakte-nachtrag-zu-v1";
const zuLesen = (): string[] => { try { const l = JSON.parse(workspaceStorage.getItem(ZU) || "[]"); return Array.isArray(l) ? l.map(String) : []; } catch { return []; } };

function Haken({ ids, wahl, setWahl, children, marke }: { ids: string[]; wahl: Set<string>; setWahl: (w: Set<string>) => void; children: React.ReactNode; marke: string }) {
  const an = ids.filter((i) => wahl.has(i)).length, teil = an > 0 && an < ids.length;
  return <label className="vorbild-alle-haken"><input type="checkbox" checked={an === ids.length} aria-checked={teil ? "mixed" : an ? "true" : "false"} ref={(el) => { if (el) el.indeterminate = teil; }}
    onChange={() => { const w = new Set(wahl); for (const i of ids) { if (an === ids.length) w.delete(i); else w.add(i); } setWahl(w); }} data-nachtrag-haken={marke}/>{children}</label>;
}

export function NachtragZeile<R>({ laden, stand, uebernehmen, zurueck }: {
  laden: () => Promise<NachtragEintrag[]>;
  /** ändert sich, sobald neu gerechnet werden soll (Unterlagen, Verknüpfungen, Eingangsliste) */
  stand: unknown;
  uebernehmen: (liste: NachtragEintrag[]) => Promise<{ n: number; rueck: R }>; zurueck: (rueck: R) => Promise<void>;
}) {
  const [liste, setListe] = useState<NachtragEintrag[]>([]);
  const [zu, setZu] = useState<string[]>(zuLesen);
  const [auf, setAuf] = useState(false), [offen, setOffen] = useState<string[]>([]);
  const [ab, setAb] = useState<Set<string>>(() => new Set());
  const [laeuft, setLaeuft] = useState(false), [fehler, setFehler] = useState<string | null>(null);
  const [ergebnis, setErgebnis] = useState<{ n: number; rueck: R } | null>(null), [genommen, setGenommen] = useState(false);
  useEffect(() => { let aus = false; const t = window.setTimeout(() => { void laden().then((l) => { if (!aus) setListe(l); }).catch(() => undefined); }, 400); return () => { aus = true; window.clearTimeout(t); };
    // `laden` entsteht bei jedem Zeichnen neu – gerechnet wird, wenn sich der Stand ändert
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stand]);
  const da = useMemo(() => liste.filter((e) => !zu.includes(e.id)), [liste, zu]);
  const gruppen = useMemo(() => nachtragGruppen(da), [da]);
  const wahl = useMemo(() => new Set(da.filter((e) => !ab.has(e.id)).map((e) => e.id)), [da, ab]);
  const setWahl = (w: Set<string>) => setAb(new Set(da.filter((e) => !w.has(e.id)).map((e) => e.id)));
  const tun = async (was: () => Promise<void>, text: string) => { if (laeuft) return; setLaeuft(true); setFehler(null); try { await was(); } catch (e) { setFehler(e instanceof Error ? e.message : text); } finally { setLaeuft(false); } };
  const zuordnen = () => void tun(async () => { const r = await uebernehmen(da.filter((e) => wahl.has(e.id))); setErgebnis(r); setGenommen(false); setAuf(false); }, "Nicht gespeichert.");
  if (ergebnis) return <div className="vorbild-zeile" data-nachtrag-zeile data-stand={genommen ? "zurueck" : "fertig"}><div className="vorbild-reihe">
    {genommen ? <span role="status" data-nachtrag-zurueckgenommen>Wie vorher – nichts zugeordnet.</span>
      : <><span className="notiz-gespeichert" role="status" data-erledigt data-nachtrag-fertig>✓ {ergebnis.n} {ergebnis.n === 1 ? "Brief" : "Briefe"} zugeordnet</span>
        <button type="button" className="button secondary" aria-busy={laeuft || undefined} onClick={() => void tun(async () => { await zurueck(ergebnis.rueck); setGenommen(true); }, "Nicht zurückgenommen.")} data-nachtrag-zurueck>Rückgängig</button></>}
    <button type="button" className="icon-button" aria-label="Schließen" title="Schließen" onClick={() => { setErgebnis(null); setAb(new Set()); }} data-nachtrag-schliessen><X size={16}/></button></div>
    {fehler && <p className="form-error" role="alert">{fehler}</p>}</div>;
  if (!da.length) return null;
  const schliessen = () => { const l = [...new Set([...zu, ...da.map((e) => e.id)])].slice(-5000); setZu(l); try { workspaceStorage.setItem(ZU, JSON.stringify(l)); } catch { /* nur bis zum nächsten Öffnen */ } };
  return <div className="vorbild-zeile" data-nachtrag-zeile data-stand={auf ? "liste" : "frage"}>
    <div className="vorbild-reihe">
      <span className="vorbild-satz" data-nachtrag-satz>{nachtragSatz(da)}<InfoPopover label="Fehlende Zuordnung erklären" text="Der Datei-Organizer hatte für diese Briefe einen Vorgang oder Absender genannt, die Verknüpfung fehlt aber noch – zum Beispiel, weil die App beim Ablegen geschlossen wurde. Die Briefe selbst liegen sicher in der Akte. „Zuordnen“ trägt nur Fehlendes ein und benutzt einen offenen Vorgang gleichen Namens; was du selbst gelöst hast, bleibt gelöst."/></span>
      <button type="button" className="button secondary" aria-expanded={auf} onClick={() => setAuf(!auf)} data-nachtrag-ansehen>{auf ? "Zuklappen" : "Ansehen"}</button>
      <button type="button" className="button primary" aria-busy={laeuft || undefined} {...sperrKnopf(!wahl.size ? { grund: "Erst mindestens einen Brief anhaken – dann zuordnen.", ziel: "[data-nachtrag-haken]" } : null, zuordnen)} data-nachtrag-zuordnen>Zuordnen{wahl.size < da.length ? ` (${wahl.size})` : ""}</button>
      <button type="button" className="icon-button" aria-label="Zeile schließen" title="Zeile schließen – für diese Briefe erscheint sie nicht mehr" onClick={schliessen} data-nachtrag-schliessen><X size={16}/></button>
    </div>
    {auf && <><div className="vorbild-reihe"><Haken ids={da.map((e) => e.id)} wahl={wahl} setWahl={setWahl} marke="alle">Alle ({wahl.size} gewählt)</Haken></div>
      <ul className="vorbild-liste" data-nachtrag-liste>{gruppen.map((g) => { const ist = offen.includes(g.name), ids = g.eintraege.map((e) => e.id); return <li key={g.name} data-nachtrag-gruppe={g.name}>
        <div className="nachtrag-gruppe"><Haken ids={ids} wahl={wahl} setWahl={setWahl} marke="gruppe"><span className="vorbild-titel" title={g.name}>{g.name}</span></Haken>
          <button type="button" className="text-link" aria-expanded={ist} aria-label={`${ist ? "Zuklappen" : "Aufklappen"}: ${g.name}`} onClick={() => setOffen(ist ? offen.filter((x) => x !== g.name) : [...offen, g.name])} data-nachtrag-auf>{ids.length} {ids.length === 1 ? "Brief" : "Briefe"} {ist ? <ChevronDown size={16} aria-hidden="true"/> : <ChevronRight size={16} aria-hidden="true"/>}</button></div>
        {ist && <ul className="nachtrag-briefe">{g.eintraege.map((e) => <li key={e.id} data-nachtrag-brief={e.id}><label><input type="checkbox" checked={wahl.has(e.id)} onChange={() => { const w = new Set(wahl); if (w.has(e.id)) w.delete(e.id); else w.add(e.id); setWahl(w); }} data-nachtrag-haken="brief"/><span className="vorbild-titel" title={e.titel}>{e.titel}</span>{e.absender && <span className="vorbild-alt" title={`Absender: ${e.absender}`}>Absender: {e.absender}</span>}</label></li>)}</ul>}
      </li>; })}</ul></>}
    {fehler && <p className="form-error" role="alert">{fehler}</p>}
  </div>;
}
