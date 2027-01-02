/**
 * „Mappen“ (2.28.153, Klaus 30.12.2026): jede Unterlage in genau einer Mappe – Seite mit Baum und Liste, Schild am Brief, Blatt zum Ändern, Umbenennen mit Doppeltipp.
 * Gerechnet wird in lib/mappen.ts, abgelegt über `MappenTun` (health-portal.tsx); Ziehen, Menü und „Verschieben nach …“ sind dieselben Teile wie bei „Akten“.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, FolderHeart, Plus, Search, X } from "lucide-react";
import { knotenFinden, unterlagenZahl, type AktenBaum, type AktenKnoten } from "../lib/akten-ordnung";
import { filterDocumentLibraryItems, type DocumentLibraryItem } from "../lib/document-library";
import type { FamilyRecordUnion } from "../lib/family-data-model";
import { artAusNotiz } from "../lib/akte-vorbild";
import { MAPPEN_GRUPPEN, OHNE_ABSENDER, OHNE_FAHRZEUG, OHNE_GRUPPE, absenderVon, mappenBaum, neueMitFrage, type Mappe, type MappenStand, type MappenZiel } from "../lib/mappen";
import { workspaceStorage } from "../lib/demo-workspace";
import { AktenDateien, type OrdnenTun } from "./akten-ansicht";
import { vorschauMappeSetzen } from "./file-viewer";
import { BaumListe, useOffen } from "./unterlagen-ordnen";
import { fmtDate } from "./portal-format";
import { NameMitZusatz } from "./name-zusatz";
import { VORGAENGE_NAME } from "../lib/vorgaenge-name";

export type MappenAenderung = { mappe?: MappenZiel; person?: string; art?: string };
export type MappenTun = { /** ändert die Unterlagen in einem Schreiben; Meldung mit „Rückgängig“ kommt von dort */ setzen: (ids: string[], a: MappenAenderung) => Promise<void>; umbenennen: (m: Mappe, name: string) => Promise<void> };
export type MappenKontextWert = { stand: MappenStand; items: Map<string, DocumentLibraryItem>; personen: Array<{ id: string; name: string }>; tun: MappenTun | null; /** nur eigene Unterlagen lassen sich ändern */ darf: (id: string) => boolean };
const Kontext = createContext<{ wert: MappenKontextWert | null; auf: (ids: string[]) => void }>({ wert: null, auf: () => undefined });
export const useMappen = () => useContext(Kontext);

/** Umschließt die App: das Schild geht an jeder Stelle, das Blatt liegt darüber. */
export function MappenRahmen({ wert, children }: { wert: MappenKontextWert | null; children: ReactNode }) {
  const [ids, setIds] = useState<string[] | null>(null), auf = useCallback((l: string[]) => setIds(l), []), kontext = useMemo(() => ({ wert, auf }), [wert, auf]);
  useEffect(() => { vorschauMappeSetzen(wert ? (id) => <Kontext.Provider value={kontext}><MappeSchild id={id}/></Kontext.Provider> : null); return () => vorschauMappeSetzen(null); }, [wert, kontext]);
  return <Kontext.Provider value={kontext}>{children}{ids && wert?.tun && <MappeBlatt ids={ids} wert={wert} tun={wert.tun} onZu={() => setIds(null)}/>}</Kontext.Provider>;
}

/** Die Mappe als kleines Schild; „?“ = die App ist nicht sicher. Tipp öffnet das Blatt. */
export function MappeSchild({ id, hier }: { id: string; /** Mappe, die schon in der Überschrift steht: dann nur das Zeichen */ hier?: string }) {
  const { wert, auf } = useMappen(), p = wert?.stand.platz.get(id); if (!wert || !p) return null;
  const name = p.name === OHNE_ABSENDER || p.name === OHNE_FAHRZEUG ? p.gruppe : p.name, text = `${p.gruppe}${name === p.gruppe ? "" : ` › ${name}`}${p.frage ? ` · ${p.frage}` : ""}`;
  if (!wert.tun || !wert.darf(id)) return <span className="mappe-schild" title={text} data-mappe-schild={id}><span>{name}</span></span>;
  return <button type="button" className={`mappe-schild${p.frage ? " unsicher" : ""}`} title={`${text} – antippen und ändern`} aria-label={`Mappe ${text}. Ändern`} onClick={(e) => { e.stopPropagation(); auf([id]); }} data-kein-ziehen data-mappe-schild={id} {...(p.frage ? { "data-unsicher": "" } : {})}>{hier === p.mappe ? <FolderHeart size={14} aria-hidden="true"/> : <span>{name}</span>}{p.frage && <b aria-hidden="true">?</b>}</button>;
}

const alsZiel = (m: Mappe): MappenZiel => ({ art: "mappe", key: m.key, gruppe: m.gruppe, name: m.name, mappenArt: m.art });
const klein = (s: string) => s.toLocaleLowerCase("de");

function MappeBlatt({ ids, wert, tun, onZu }: { ids: string[]; wert: MappenKontextWert; tun: MappenTun; onZu: () => void }) {
  const { stand, items, personen } = wert, erste = items.get(ids[0]), platz = stand.platz.get(ids[0]), [suche, setSuche] = useState(""), [gruppe, setGruppe] = useState(platz && platz.gruppe !== OHNE_GRUPPE ? platz.gruppe : MAPPEN_GRUPPEN[0].name), [neu, setNeu] = useState(false), [laeuft, setLaeuft] = useState(false);
  const ref = useRef<HTMLDivElement>(null); useEffect(() => { const vorher = document.activeElement as HTMLElement | null; ref.current?.focus({ preventScroll: true }); return () => vorher?.focus?.({ preventScroll: true }); }, []);
  const alle = useMemo(() => [...stand.mappe.values()].filter((m) => m.art !== "ohne"), [stand]), w = klein(suche.trim());
  const treffer = useMemo(() => w ? alle.filter((m) => klein(`${m.name} ${m.gruppe}`).includes(w)).sort((a, b) => b.ids.length - a.ids.length).slice(0, 12) : [], [alle, w]);
  const jetzt = platz && stand.mappe.get(platz.mappe), vor = useMemo(() => { const l = [...(platz?.auch || [])]; for (const m of [...alle].sort((a, b) => Number(b.gruppe === platz?.gruppe) - Number(a.gruppe === platz?.gruppe) || b.ids.length - a.ids.length)) { if (l.length >= 5) break; if (m.key !== platz?.mappe && !l.includes(m.key)) l.push(m.key); } return l.map((k) => stand.mappe.get(k)!).filter(Boolean); }, [alle, platz, stand]);
  const los = (a: MappenAenderung) => { if (laeuft) return; setLaeuft(true); void tun.setzen(ids, a).finally(onZu); };
  const person = erste?.references.filter((r) => r.type === "person").map((r) => r.id) || [], art = artAusNotiz(erste?.source.notes) || "";
  const arten = useMemo(() => { const z = new Map<string, number>(); for (const i of items.values()) { const a = artAusNotiz(i.source.notes)?.trim(); if (a) z.set(a, (z.get(a) || 0) + 1); } return [...z].sort((a, b) => b[1] - a[1]).map(([a]) => a).slice(0, 60); }, [items]);
  const gruppen = [...new Set([...MAPPEN_GRUPPEN.map((g) => g.name), ...stand.gruppen.map((g) => g.name)])].filter((g) => g !== OHNE_GRUPPE);
  const chip = (m: Mappe) => <button type="button" key={m.key} className="mappe-wahl" onClick={() => los({ mappe: alsZiel(m) })} data-mappe-wahl={m.key} title={`${m.gruppe} › ${m.name}`}><span>{m.name}</span><small>{m.gruppe}</small></button>;
  return <div className="modal-backdrop mappe-hinten" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onZu()} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onZu(); } }}>
    <div className="modal mappe-blatt" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="mappe-blatt-titel" data-mappe-blatt>
      <div className="modal-head"><h2 id="mappe-blatt-titel" className="flach-e">{ids.length === 1 ? erste?.title || "Unterlage" : unterlagenZahl(ids.length)}</h2><button type="button" className="icon-button" onClick={onZu} aria-label="Schließen" data-mappe-zu><X size={18}/></button></div>
      {platz?.frage && ids.length === 1 && <p className="mappe-frage" data-mappe-frage>{platz.frage}</p>}
      <div className="mappe-teil"><span className="mappe-wort">Mappe</span>
        <label className="mappe-suche"><Search size={15} aria-hidden="true"/><input value={suche} onChange={(e) => { setSuche(e.target.value); setNeu(false); }} placeholder="Mappe suchen oder neu benennen" aria-label="Mappe suchen" data-mappe-suche/></label>
        <div className="mappe-reihe">{!w && jetzt && ids.length === 1 && <span className="mappe-wahl an" data-mappe-jetzt><span>{jetzt.name}</span><small>{jetzt.gruppe}</small></span>}{(w ? treffer : vor).map(chip)}
          {w && !treffer.some((m) => klein(m.name) === w) && <button type="button" className="mappe-wahl neu" onClick={() => setNeu(true)} data-mappe-neu><Plus size={14}/><span>Neue Mappe „{suche.trim()}“</span></button>}</div>
        {neu && w && <div className="mappe-neu"><label><span>unter</span><select value={gruppe} onChange={(e) => setGruppe(e.target.value)} aria-label="Bereich der neuen Mappe" data-mappe-neu-gruppe>{gruppen.map((g) => <option key={g}>{g}</option>)}</select></label><button type="button" className="button primary compact-button" onClick={() => los({ mappe: { art: "mappe", key: "", gruppe, name: suche.replace(/\s+/g, " ").replace(/·/g, "-").trim().slice(0, 60), mappenArt: "eigen" } })} data-mappe-neu-los>Anlegen</button></div>}
      </div>
      {personen.length > 0 && <div className="mappe-teil"><span className="mappe-wort">Person</span><div className="mappe-reihe">{personen.map((p) => { const an = ids.length === 1 && person.includes(p.id); return <button type="button" key={p.id} className={`mappe-wahl${an ? " an" : ""}`} aria-pressed={an} onClick={() => { if (!an) los({ person: p.id }); }} data-mappe-person={p.id}><span>{p.name}</span></button>; })}</div></div>}
      <div className="mappe-teil"><span className="mappe-wort">Art</span><select value={ids.length === 1 ? art : ""} onChange={(e) => e.target.value && los({ art: e.target.value })} aria-label="Art des Briefs" data-mappe-art><option value="">{ids.length === 1 && !art ? "nicht bekannt" : "ändern …"}</option>{art && !arten.includes(art) && <option>{art}</option>}{arten.map((a) => <option key={a}>{a}</option>)}</select></div>
    </div>
  </div>;
}

const PASST = "familienakte-mappen-passt-v1";
const passtLesen = (): string[] => { try { const l = JSON.parse(workspaceStorage.getItem(PASST) || "[]"); return Array.isArray(l) ? l.map(String) : []; } catch { return []; } };

export const MAPPEN_HILFE = "Jeder Brief liegt in genau einer Mappe. Die App sortiert selbst: nach Bereich, dann nach Firma, Bank oder Kennzeichen.\nStimmt etwas nicht: auf das Schild am Brief tippen und die richtige Mappe wählen, oder den Brief auf eine Mappe ziehen (mit dem Finger erst lange drücken). Danach geht „Rückgängig“.\nDoppeltipp auf den Namen einer Mappe benennt sie um. Ein „?“ heißt: Die App ist sich nicht sicher.";

export function MappenSeite({ kopf, wert, itemsListe, records, eigene, ordnen, laeuftNoch, onLaeuftNoch, umstellung }: { kopf: ReactNode; wert: MappenKontextWert; itemsListe: DocumentLibraryItem[]; records: FamilyRecordUnion[]; eigene: string[]; ordnen: OrdnenTun | null; laeuftNoch: number; onLaeuftNoch: () => void; umstellung?: ReactNode }) {
  const { stand, personen, tun } = wert, [suche, setSuche] = useState(""), [person, setPerson] = useState(""), [knoten, setKnoten] = useState(""), [offen, umschalten] = useOffen(), [passt, setPasst] = useState(passtLesen), [neueAuf, setNeueAuf] = useState(false), [name, setName] = useState<{ key: string; text: string } | null>(null);
  const zeigen = useMemo(() => { if (!person && !suche.trim()) return null; let l = itemsListe; if (person) l = l.filter((i) => i.references.some((r) => r.type === "person" && r.id === person)); if (suche.trim()) l = filterDocumentLibraryItems(l, { query: suche }); return new Set(l.map((i) => i.id)); }, [itemsListe, person, suche]);
  const w = klein(suche.trim()), baum = useMemo(() => mappenBaum(stand, zeigen, w && !person ? (m) => klein(m.name).includes(w) : undefined), [stand, zeigen, w, person]), ziele = useMemo((): AktenBaum => ({ ...mappenBaum(stand), personen: personen.map((p): AktenKnoten => ({ key: `p:${p.id}`, art: "person", name: p.name, id: p.id, ids: [], ziel: { art: "person", id: p.id, name: p.name }, kinder: [] })) }), [stand, personen]);
  // eine Mappe kann nach dem Verschieben anders heißen oder leer sein – dann bleibt man bei der Gruppe
  const hier = knotenFinden(baum, knoten) || (knoten ? knotenFinden(baum, knoten.split("/")[0]) : null), mappe = hier?.art === "mappe" ? stand.mappe.get(hier.id!) : undefined, gruppe = hier && hier.key.split("/")[0].slice(2);
  const auf = useMemo(() => w ? new Set([...offen, ...(baum.ohne?.kinder || []).map((k) => k.key)]) : offen, [w, offen, baum]);
  const [jetzt] = useState(() => Date.now()), neue = useMemo(() => tun ? neueMitFrage(itemsListe, stand, jetzt, new Set(passt)).filter((i) => wert.darf(i)) : [], [itemsListe, stand, jetzt, passt, tun, wert]);
  const passtSo = (id: string) => { const l = [...passt, id].slice(-500); setPasst(l); try { workspaceStorage.setItem(PASST, JSON.stringify(l)); } catch { /* gilt bis zum Schließen */ } };
  const nameFertig = (speichern: boolean) => { const n = name, m = n && stand.mappe.get(n.key), neu = n?.text.replace(/\s+/g, " ").replace(/·/g, "-").trim().slice(0, 60); setName(null); if (speichern && m && neu && neu !== m.name) void tun?.umbenennen(m, neu); };
  const waehlen = (k: AktenKnoten) => { setKnoten(k.key); if (k.kinder.length) umschalten(k.key, true); };
  const umbenennbar = (m: Mappe | undefined) => !!tun && !!m && m.art !== "ohne";
  return <>{kopf}
    <div className="mappen" data-mappen data-hier={hier ? "" : undefined}>
      <div className="mappen-oben"><label className="mappe-suche"><Search size={16} aria-hidden="true"/><input type="search" value={suche} onChange={(e) => { setSuche(e.target.value); setKnoten(""); }} placeholder="Brief, Firma, Betrag …" aria-label="In den Mappen suchen" data-mappen-suche/></label>
        <button type="button" className="mappe-wahl" onClick={onLaeuftNoch} data-mappen-laeuft><NameMitZusatz text={VORGAENGE_NAME}/>{laeuftNoch > 0 && <small>{laeuftNoch}</small>}</button></div>
      {personen.length > 1 && <div className="mappe-reihe mappen-personen" role="group" aria-label="Nur eine Person">{[{ id: "", name: "Alle" }, ...personen].map((p) => <button type="button" key={p.id} className={`mappe-wahl${person === p.id ? " an" : ""}`} aria-pressed={person === p.id} onClick={() => { setPerson(p.id); setKnoten(""); }} data-mappen-person={p.id || "alle"}><span>{p.name}</span></button>)}</div>}
      {umstellung}
      {neue.length > 0 && <div className="mappen-neue" data-mappen-neue={neue.length}><button type="button" className="mappen-neue-kopf" aria-expanded={neueAuf} onClick={() => setNeueAuf(!neueAuf)}><span><b>{neue.length === 1 ? "1 neuer Brief" : `${neue.length} neue Briefe`}</b> {neue.length === 1 ? "braucht" : "brauchen"} dich</span><span className="mappen-knopf">{neueAuf ? "Zu" : "Ansehen"}</span></button>
        {neueAuf && <ul>{neue.slice(0, 20).map((id) => { const i = wert.items.get(id)!; return <li key={id} data-mappen-neu={id}><button type="button" className="akten-datei-titel" onClick={() => ordnen?.oeffnen(id)}>{i.title}</button><small>{stand.platz.get(id)!.frage}</small><span className="mappen-neu-tun"><MappeSchild id={id}/><button type="button" className="mappe-wahl" onClick={() => passtSo(id)} data-mappen-passt={id}>Passt so</button></span></li>; })}</ul>}</div>}
      <div className="mappen-zwei">
        <section className="card mappen-links" aria-label="Alle Mappen" data-mappen-links>
          {baum.ohne!.kinder.length ? <div onDoubleClick={(e) => { const k = (e.target as HTMLElement).closest<HTMLElement>(".akten-name")?.closest<HTMLElement>("[data-akten-knoten]")?.dataset.aktenKnoten, m = k && stand.mappe.get(k.slice(2)); if (m && umbenennbar(m)) { setKnoten(k); setName({ key: m.key, text: m.name }); } }}><BaumListe name="Mappen" baum={baum} offen={auf} umschalten={umschalten} gewaehlt={hier?.key} onWahl={waehlen}/></div>
            : <p className="muted" data-mappen-leer>{itemsListe.length ? "Nichts gefunden." : "Noch keine Briefe. Sobald welche in der Akte liegen, stehen hier ihre Mappen."}</p>}
        </section>
        <section className="card mappen-rechts" data-mappen-rechts>
          {!hier ? <p className="muted mappen-waehlen">Wähle eine Mappe.</p> : <>
            <div className="mappen-kopf"><button type="button" className="icon-button mappen-zurueck" onClick={() => setKnoten("")} aria-label="Zu allen Mappen" data-mappen-zurueck><ChevronLeft size={18}/></button>
              {name && mappe?.key === name.key ? <input className="mappen-name-feld" value={name.text} maxLength={60} aria-label="Name der Mappe" ref={(el) => { if (el && document.activeElement !== el && !el.dataset.da) { el.dataset.da = "1"; el.focus(); el.select(); } }} onChange={(e) => setName({ ...name, text: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); nameFertig(true); } else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); nameFertig(false); } }} onBlur={() => nameFertig(true)} data-mappen-name-feld/>
                : <h2 className={umbenennbar(mappe) ? "mappen-name" : undefined} title={umbenennbar(mappe) ? "Doppeltipp: umbenennen" : undefined} onDoubleClick={() => { if (mappe && umbenennbar(mappe)) setName({ key: mappe.key, text: mappe.name }); }} data-mappen-name><small>{hier.key.includes("/") ? gruppe : ""}</small><span>{hier.name}</span></h2>}
              <span className="klapp-zahl">{hier.ids.length}</span></div>
            <AktenDateien key={hier.key} ids={hier.ids} items={itemsListe} records={records} eigene={eigene} baum={baum} zielListe={ziele} tun={ordnen} schild={(id) => <MappeSchild id={id} hier={mappe?.key}/>}/>
          </>}
        </section>
      </div>
    </div></>;
}

/** Nach einer Korrektur: die anderen Briefe desselben Absenders, alle angehakt, nichts ohne Tipp. */
export function WeitereFenster({ ids, wert, ziel, onLos, onZu }: { ids: string[]; wert: MappenKontextWert; ziel: MappenZiel; onLos: (ids: string[]) => void; onZu: () => void }) {
  const [wahl, setWahl] = useState(() => new Set(ids)), ref = useRef<HTMLDivElement>(null); useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return <div className="modal-backdrop mappe-hinten" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onZu()} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onZu(); } }}>
    <div className="modal mappe-blatt" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="mappe-weitere-titel" data-mappe-weitere>
      <div className="modal-head"><h2 id="mappe-weitere-titel">Auch in „{ziel.name}“?</h2><button type="button" className="icon-button" onClick={onZu} aria-label="Schließen"><X size={18}/></button></div>
      <ul className="mappe-weitere-liste">{ids.map((id) => { const i = wert.items.get(id); return i && <li key={id}><label><input type="checkbox" checked={wahl.has(id)} onChange={() => setWahl((a) => { const n = new Set(a); if (n.has(id)) n.delete(id); else n.add(id); return n; })} data-mappe-weitere-haken={id}/><span>{i.title}</span><small>{[absenderVon(i.source.notes), i.date && fmtDate(i.date), wert.stand.platz.get(id)?.name].filter(Boolean).join(" · ")}</small></label></li>; })}</ul>
      <div className="modal-actions"><button type="button" className="button secondary" onClick={onZu}>Nein</button><button type="button" className="button primary" onClick={() => wahl.size ? onLos(ids.filter((i) => wahl.has(i))) : onZu()} data-mappe-weitere-los>{wahl.size ? `${unterlagenZahl(wahl.size)} dorthin` : "Keine"}</button></div>
    </div>
  </div>;
}
