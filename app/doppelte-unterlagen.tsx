/** „Doppelte suchen“ (2.28.146): derselbe Brief liegt zweimal in der Akte, die Dateien sind verschieden. Die App zeigt nur, was sie für gleich hält; nichts ist vorausgewählt,
 *  nichts wird zusammengelegt. Weg geht nur, was der Nutzer anhakt – nach „Aussortiert“, von dort lässt es sich zurückholen. Regeln: lib/doppelte-unterlagen.ts. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, X } from "lucide-react";
import { doppelteUnterlagen, paarSchluessel, type DoppelErgebnis } from "../lib/doppelte-unterlagen";
import type { DoppelEintrag } from "./local-vault";
import { Fortschritt } from "./fortschritt";
import { sperrKnopf } from "./gesperrt";
import { InfoPopover } from "./ui-controls";

const GETRENNT = "familienakte-unterlagen-getrennt-v1";
const getrenntLesen = (): string[] => { try { const x = JSON.parse(localStorage.getItem(GETRENNT) || "[]"); return Array.isArray(x) ? x.filter((y) => typeof y === "string") : []; } catch { return []; } };
const getrenntMerken = (ids: string[]) => { const neu = ids.flatMap((a, i) => ids.slice(i + 1).map((b) => paarSchluessel(a, b))); try { localStorage.setItem(GETRENNT, JSON.stringify([...new Set([...getrenntLesen(), ...neu])].slice(-4000))); } catch { /* dann nur jetzt */ } };
const tag = (d: string | null | undefined) => d ? new Date(`${d.slice(0, 10)}T00:00`).toLocaleDateString("de-DE") : "ohne Datum";

export function DoppelteUnterlagenFenster({ laden, onOeffnen, onAussortieren, onZu }: { laden: () => Promise<DoppelEintrag[]>; onOeffnen: (id: string) => void; onAussortieren: (ids: string[]) => Promise<string>; onZu: () => void }) {
  const [liste, setListe] = useState<DoppelEintrag[]>([]), [erg, setErg] = useState<DoppelErgebnis | null>(null), [stand, setStand] = useState<[number, number]>([0, 0]);
  const [weg, setWeg] = useState<Set<string>>(new Set()), [zu, setZu] = useState<Set<string>>(new Set()), [laeuft, setLaeuft] = useState(false), [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null), [runde, setRunde] = useState(0);
  const ladenRef = useRef(laden); useEffect(() => { ladenRef.current = laden; });
  useEffect(() => {
    const c = new AbortController();
    void (async () => { const l = await ladenRef.current(); if (c.signal.aborted) return; setListe(l);
      const r = await doppelteUnterlagen(l, { getrennt: new Set(getrenntLesen()), abbruch: c.signal, stand: (n, g) => { if (!c.signal.aborted) setStand([n, g]); }, pause: () => new Promise((ok) => setTimeout(ok)) }); if (!c.signal.aborted) setErg(r);
    })().catch((e) => { if (!c.signal.aborted) setMeldung({ ok: false, text: e instanceof Error ? e.message : "Der Vergleich hat nicht geklappt." }); });
    return () => c.abort();
  }, [runde]);
  const je = useMemo(() => new Map(liste.map((d) => [d.id, d])), [liste]), gruppen = (erg?.gruppen || []).filter((g) => !zu.has(g.schluessel)), wahl = gruppen.flatMap((g) => g.ids.filter((id) => weg.has(id))), ganz = gruppen.find((g) => g.ids.every((id) => weg.has(id)));
  const los = async () => { setLaeuft(true); setMeldung(null); try { const text = await onAussortieren(wahl); setMeldung({ ok: true, text }); setWeg(new Set()); setErg(null); setRunde((n) => n + 1); } catch (e) { setMeldung({ ok: false, text: e instanceof Error ? e.message : "Es wurde nichts geändert." }); } finally { setLaeuft(false); } };
  return <div className="modal-backdrop doppelte-unterlagen" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && !laeuft && onZu()}>
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="doppelte-u-titel" data-doppelte-unterlagen>
      <div className="modal-head"><div className="ui-heading-help"><h2 id="doppelte-u-titel"><Copy size={18}/> Doppelte Unterlagen{erg ? ` (${gruppen.length})` : ""}</h2><InfoPopover label="Doppelte Unterlagen erklären" text={"Verglichen wird der gelesene Text, nur auf diesem Gerät.\n• Nennen zwei Briefe verschiedene Tage oder Nummern, gelten sie nie als doppelt – auch wenn sie sonst gleich aussehen.\n• Die App entscheidet nichts: Schau beide an und hake an, was weg soll.\n• Es kommt nach „Aussortiert“ und lässt sich zurückholen."}/></div><button className="icon-button" {...sperrKnopf(laeuft ? { grund: "Es läuft noch – einen Moment." } : null, onZu)} aria-label="Fenster schließen"><X/></button></div>
      {!erg && !meldung && <Fortschritt name="Unterlagen vergleichen" n={stand[0]} gesamt={stand[1] || undefined}/>}
      {erg && !gruppen.length && <p data-doppelte-leer>Keine doppelten Unterlagen gefunden.</p>}
      {erg && gruppen.length > 0 && <ul className="doppelte-liste" data-doppelte-liste>{gruppen.map((g) => <li key={g.schluessel} data-doppelt-gruppe={g.ids.length}>
        <small className="muted">{g.art === "datei" ? "Dieselbe Datei" : "Fast gleicher Text"}{g.unterschied.length > 0 && <span className="frage" data-doppelt-unterschied> · verschieden: {g.unterschied.join(", ")}?</span>}</small>
        {g.ids.map((id) => { const d = je.get(id)!; return <div key={id} className="doppelte-zeile">
          <label className="check-row"><input type="checkbox" checked={weg.has(id)} aria-label={`„${d.titel}“ aus der Akte nehmen`} onChange={(e) => { if (laeuft) return; const n = new Set(weg); if (e.target.checked) n.add(id); else n.delete(id); setWeg(n); }} data-doppelt-weg={id}/></label>
          <span><button type="button" className="text-link" title={d.titel} onClick={() => onOeffnen(id)} data-doppelt-ansehen={id}>{d.titel}</button><small className="muted">{[tag(d.datum), d.bereich, `abgelegt ${tag(d.abgelegt)}`, d.verknuepft ? `${d.verknuepft} ${d.verknuepft === 1 ? "Verknüpfung" : "Verknüpfungen"}` : ""].filter(Boolean).join(" · ")}</small></span>
        </div>; })}
        <button type="button" className="text-link" onClick={() => { if (laeuft) return; getrenntMerken(g.ids); setZu(new Set([...zu, g.schluessel])); setWeg(new Set([...weg].filter((id) => !g.ids.includes(id)))); }} data-doppelt-getrennt>Sind verschiedene Briefe</button>
      </li>)}</ul>}
      {erg && erg.ohneText > 0 && <p className="fine-print" data-doppelte-ohne-text>{erg.ohneText === 1 ? "1 Unterlage hat" : `${erg.ohneText} Unterlagen haben`} keinen oder zu wenig gelesenen Text und {erg.ohneText === 1 ? "wurde" : "wurden"} nur als Datei verglichen.</p>}
      {meldung && <p className={meldung.ok ? "notiz-gespeichert" : "form-error"} role="status" data-doppelte-meldung>{meldung.text}</p>}
      <div className="modal-actions"><button type="button" className="button secondary" {...sperrKnopf(laeuft ? { grund: "Es läuft noch – einen Moment." } : null, onZu)}>Schließen</button>
        {gruppen.length > 0 && <button type="button" className="button primary" aria-busy={laeuft || undefined} {...sperrKnopf(laeuft ? { grund: "Es läuft noch – einen Moment." } : !wahl.length ? { grund: "Erst anhaken, was weg soll." } : ganz ? { grund: "Eine davon muss bleiben." } : null, () => void los())} data-doppelte-los>Aus der Akte nehmen{wahl.length ? ` (${wahl.length})` : ""}</button>}</div>
    </div>
  </div>;
}
