/**
 * „Akten“ (2.28.146): rechts die Unterlagen des gewählten Knotens – Person › Bereich › Art, eigener Bereich, Vorgang – zum Markieren, Ziehen und mit Menü.
 * Der Baum links und die Regeln: app/unterlagen-ordnen.tsx, lib/akten-ordnung.ts. Alle Zeilen stehen da (auch 600): leicht gebaut, was nicht zu sehen ist, zeichnet der Browser nicht.
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpDown, FolderInput, FolderOpen, MoreHorizontal, PenLine, Trash2, X } from "lucide-react";
import type { DocumentLibraryItem } from "../lib/document-library";
import { filterDocumentLibraryItems } from "../lib/document-library";
import { knotenFinden, unterlagenZahl, zielBaum, type AktenBaum, type Ziel } from "../lib/akten-ordnung";
import type { FamilyRecordUnion } from "../lib/family-data-model";
import { AuswahlKaestchen, AuswahlLeiste } from "./auswahl-leiste";
import { fmtDate } from "./portal-format";
import { KontextMenue, useOrdnen, VerschiebenFenster, ZielTafel, type Menuepunkt } from "./unterlagen-ordnen";
import { BspEcke } from "./bsp-ecke";

/** Was die Ansichten mit Unterlagen tun können (health-portal.tsx). */
export type OrdnenTun = {
  /** ändert genau die Angabe des Ziels; Meldung mit „Rückgängig“ kommt von dort */ verschieben: (ids: string[], ziel: Ziel) => Promise<void>;
  loeschen: (ids: string[]) => Promise<void>; bearbeiten: (ids: string[]) => void; oeffnen: (id: string) => void;
  /** Seiten ordnen (eine) bzw. umkehren (mehrere); `istPdf` = nur dort steht der Punkt im Menü */ seiten?: (ids: string[]) => void; istPdf?: (id: string) => boolean;
};

export type OrdnenMeldungStand = { art: "success" | "info" | "error"; text: string; rueck?: () => void; /** 2.28.153: ruhiges Angebot darunter („Auch die 6 anderen Briefe …?“) */ mehr?: { text: string; knopf: string; los: () => void } } | null;
/** „3 Unterlagen: Bereich Auto & Mobilität · Rückgängig“ – bleibt unten im Bild stehen, auch wenn die Liste weit gerollt ist; weg mit ×, der nächsten Handlung oder der nächsten Seite. */
export function OrdnenMeldung({ stand, onZu }: { stand: NonNullable<OrdnenMeldungStand>; onZu: () => void }) {
  const [ohneMehr, setOhneMehr] = useState<unknown>(null), mehr = stand.mehr && ohneMehr !== stand ? stand.mehr : null;
  return <div className={`toast ordnen-meldung ${stand.art}${mehr ? " mit-mehr" : ""}${stand.text.length > 60 ? " lang" : ""}`} role="status" data-ordnen-meldung={stand.art}><span>{stand.text}</span>
    {stand.rueck && <button type="button" className="button secondary" onClick={stand.rueck} data-ordnen-zurueck>Rückgängig</button>}
    <button type="button" className="icon-button" onClick={onZu} aria-label="Hinweis schließen" title="Schließen"><X size={16}/></button>
    {mehr && <div className="ordnen-mehr" data-ordnen-mehr><span>{mehr.text}</span><button type="button" className="button secondary" onClick={mehr.los} data-ordnen-mehr-los>{mehr.knopf}</button><button type="button" className="icon-button" onClick={() => setOhneMehr(stand)} aria-label="Nein, nur dieser" title="Nein, nur dieser"><X size={16}/></button></div>}</div>;
}

/** Markieren, Ziehen, Menü und „Verschieben nach …“ für eine Liste – benutzt von „Familie & Personen“ und der Bibliothek. `aufbau` gehört einmal in die Seite. */
export function useUnterlagenOrdnen({ items, sichtbar, records, eigene, wahl, setWahl, tun, erlaubt, zeileWaehlt, baum, tafelImmer, zielListe }: {
  items: DocumentLibraryItem[]; sichtbar: string[] | (() => string[]); records: FamilyRecordUnion[]; eigene: string[]; wahl: Set<string>; setWahl: (w: Set<string>) => void; tun: OrdnenTun | null;
  erlaubt?: (id: string) => boolean; zeileWaehlt?: boolean; /** Baum daneben, dessen Knoten auch Ziele sind */ baum?: AktenBaum; tafelImmer?: boolean; /** 2.28.153: eigene Ziele statt Person/Bereich/Vorgang (Mappen) */ zielListe?: AktenBaum;
}) {
  const ziele = useMemo(() => zielListe || zielBaum(items, records, eigene), [items, records, eigene, zielListe]);
  const titel = useMemo(() => new Map(items.map((i) => [i.id, i.title])), [items]);
  const [menue, setMenue] = useState<{ ids: string[]; x: number; y: number } | null>(null), [nach, setNach] = useState<string[] | null>(null);
  const verschieben = async (ids: string[], z: Ziel) => { if (!tun) return; await tun.verschieben(ids, z); setWahl(new Set()); };
  const zeile = useOrdnen({ ids: sichtbar, wahl, setWahl, titel: (id) => titel.get(id) || "Unterlage", zeileWaehlt, erlaubt: (id) => !!tun && (erlaubt?.(id) ?? true), onMenue: (ids, x, y) => setMenue({ ids, x, y }),
    onAblegen: (ids, key) => { const z = (baum && knotenFinden(baum, key)?.ziel) || knotenFinden(ziele, key)?.ziel; if (z) void verschieben(ids, z); } });
  const punkte = (ids: string[]): Menuepunkt[] => tun ? [
    ...(ids.length === 1 ? [{ key: "oeffnen", text: "Öffnen", symbol: <FolderOpen size={16}/>, onClick: () => tun.oeffnen(ids[0]) }] : []),
    { key: "bearbeiten", text: "Bearbeiten", symbol: <PenLine size={16}/>, onClick: () => tun.bearbeiten(ids) },
    { key: "verschieben", text: "Verschieben nach …", symbol: <FolderInput size={16}/>, onClick: () => setNach(ids) },
    ...(tun.seiten && ids.some((id) => tun.istPdf?.(id)) ? [{ key: "seiten", text: ids.length === 1 ? "Seiten ordnen …" : "Seiten umkehren …", symbol: <ArrowUpDown size={16}/>, onClick: () => tun.seiten!(ids.filter((id) => tun.istPdf?.(id))) }] : []),
    { key: "loeschen", text: "Löschen (Papierkorb)", symbol: <Trash2 size={16}/>, gefahr: true, onClick: () => void tun.loeschen(ids).then(() => setWahl(new Set())) },
  ] : [];
  const aufbau = tun ? <>
    <ZielTafel baum={ziele} immer={tafelImmer}/>
    {menue && <KontextMenue x={menue.x} y={menue.y} kopf={menue.ids.length === 1 ? titel.get(menue.ids[0]) || "Unterlage" : unterlagenZahl(menue.ids.length)} punkte={punkte(menue.ids)} onZu={() => setMenue(null)}/>}
    {nach && <VerschiebenFenster anzahl={nach.length} baum={ziele} onZu={() => setNach(null)} onZiel={(z) => { const ids = nach; setNach(null); void verschieben(ids, z); }}/>}
  </> : null;
  return { zeile, aufbau, menueAuf: (ids: string[], x: number, y: number) => setMenue({ ids, x, y }), verschiebenNach: setNach };
}

type Griffe = ReturnType<ReturnType<typeof useOrdnen>>;
const Datei = memo(function Datei({ schild, item, mitBereich, an, zeile, onOeffnen, onWechsel, onMenue }: { schild?: (id: string) => React.ReactNode; item: DocumentLibraryItem; mitBereich: boolean; an: boolean; zeile: (id: string) => Griffe; onOeffnen: (id: string) => void; onWechsel: (id: string) => void; onMenue: (id: string, x: number, y: number) => void }) {
  const griffe = useMemo(() => zeile(item.id), [zeile, item.id]);
  return <li className={`akten-datei${an ? " gewaehlt" : ""}${schild ? " mit-schild" : ""}`} data-akten-datei={item.id} data-zf-id={item.id} {...griffe}><BspEcke id={item.id}/>
    <AuswahlKaestchen an={an} onWechsel={() => onWechsel(item.id)} titel={item.title} data-akten-wahl={item.id}/>
    <button type="button" className="akten-datei-titel" onClick={() => onOeffnen(item.id)} title={item.title} data-akten-oeffnen={item.id}>{item.title}</button>
    <small>{item.date ? fmtDate(item.date) : "ohne Datum"}{mitBereich && ` · ${item.area}`}</small>{schild?.(item.id)}
    <button type="button" className="icon-button" aria-label={`Mehr zu „${item.title}“`} title="Mehr" aria-haspopup="menu" data-kein-ziehen data-akten-mehr-menue={item.id} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onMenue(item.id, r.right - 200, r.bottom + 2); }}><MoreHorizontal size={16} aria-hidden="true"/></button>
  </li>;
});

/** Liste rechts. `ids` = Unterlagen des Knotens. */
export function AktenDateien({ ids, mitBereich = false, items, records, eigene, baum, tun, zielListe, schild }: { /** 2.28.153: Mappen */ zielListe?: AktenBaum; /** Schild statt Bereich */ schild?: (id: string) => React.ReactNode; ids: string[]; /** der Bereich steht nicht schon in der Überschrift */ mitBereich?: boolean; items: DocumentLibraryItem[]; records: FamilyRecordUnion[]; eigene: string[]; baum: AktenBaum; tun: OrdnenTun | null }) {
  const [wahl, setWahl] = useState<Set<string>>(() => new Set());
  const liste = useMemo(() => { const da = new Set(ids); return filterDocumentLibraryItems(items.filter((i) => da.has(i.id)), { sort: "newest" }); }, [ids, items]), sichtbar = useMemo(() => liste.map((i) => i.id), [liste]);
  const gewaehlt = useMemo(() => sichtbar.filter((id) => wahl.has(id)), [sichtbar, wahl]);
  const { zeile, aufbau, menueAuf, verschiebenNach } = useUnterlagenOrdnen({ items, sichtbar, records, eigene, wahl, setWahl, tun, zeileWaehlt: true, baum, zielListe });
  const wechsel = useCallback((id: string) => setWahl((a) => { const n = new Set(a); if (n.has(id)) n.delete(id); else n.add(id); return n; }), []);
  const ref = useRef({ tun, gewaehlt, menueAuf }); useEffect(() => { ref.current = { tun, gewaehlt, menueAuf }; });
  const oeffnen = useCallback((id: string) => ref.current.tun?.oeffnen(id), []);
  const menue = useCallback((id: string, x: number, y: number) => ref.current.menueAuf(ref.current.gewaehlt.includes(id) ? ref.current.gewaehlt : [id], x, y), []);
  if (!liste.length) return <>{aufbau}<p className="muted" data-akten-leer>Hier liegt noch keine Unterlage. Du kannst welche hierher ziehen.</p></>;
  return <>{aufbau}
    {tun && <AuswahlLeiste name="Unterlagen" gesamt={liste.length} gewaehlt={gewaehlt.length} onAlle={(alle) => setWahl(alle ? new Set(sichtbar) : new Set())}
      hinweis={"Mehrere markieren: Haken antippen, mit der Maus Strg oder Umschalt halten.\nZiehen: mit der Maus einfach losziehen, mit dem Finger erst lange drücken.\nRechte Maustaste oder lange drücken: Menü."}
      aktionen={[{ key: "verschieben", label: "Verschieben nach …", vorn: true, kurz: "Verschieben …", onClick: () => verschiebenNach(gewaehlt) }, { key: "bearbeiten", label: "Bearbeiten", onClick: () => tun.bearbeiten(gewaehlt) }, ...(tun.seiten && gewaehlt.some((id) => tun.istPdf?.(id)) ? [{ key: "seiten", label: gewaehlt.length === 1 ? "Seiten ordnen …" : "Seiten umkehren …", onClick: () => tun.seiten!(gewaehlt.filter((id) => tun.istPdf?.(id))) }] : []), { key: "loeschen", label: "Löschen (Papierkorb)", gefahr: true, onClick: () => void tun.loeschen(gewaehlt).then(() => setWahl(new Set())) }]}/>}
    <ul className="akten-dateien" data-akten-dateien={liste.length}>{liste.map((i) => <Datei key={i.id} schild={schild} item={i} mitBereich={mitBereich} an={wahl.has(i.id)} zeile={zeile} onOeffnen={oeffnen} onWechsel={wechsel} onMenue={menue}/>)}</ul>
  </>;
}
