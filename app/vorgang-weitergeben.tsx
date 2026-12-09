// Bausitzung G (08.12.2026, Punkt 1): Fenster „Vorgang weitergeben“ – Liste mit Haken (alles an, einzeln abwählen), Form (ein PDF oder
// ZIP mit Einzeldateien), dann Drucken · Teilen · Speichern. Erklärungen nur hinter ⓘ, jede Zeile einzeilig mit „…“.
import { useMemo, useState } from "react";
import { Download, Printer, Share2, X } from "lucide-react";
import type { FamilyRecordUnion, FamilyRelation } from "../lib/family-data-model";
import { buendelListe, type VorgangDok } from "../lib/vorgang";
import { eintragName } from "../lib/versicherungsfall";
import { InfoPopover } from "./ui-controls";
import type { BuendelFormat, BuendelWeg } from "./vorgang-ausgabe";

const deDatum = (v: string | null) => (v ? `${v.slice(8, 10)}.${v.slice(5, 7)}.${v.slice(0, 4)}` : "ohne Datum");

export function VorgangWeitergeben({ fall, records, relations, dokumente, vaultHandle, onZu, onNotice }: {
  fall: FamilyRecordUnion; records: FamilyRecordUnion[]; relations: FamilyRelation[]; dokumente: VorgangDok[];
  vaultHandle: FileSystemDirectoryHandle; onZu: () => void; onNotice: (n: { kind: "success" | "error" | "info"; text: string }) => void;
}) {
  const liste = useMemo(() => buendelListe(fall.id, relations, dokumente), [fall.id, relations, dokumente]);
  const [aus, setAus] = useState<string[]>([]);
  const [format, setFormat] = useState<BuendelFormat>("pdf");
  const [laeuft, setLaeuft] = useState<BuendelWeg | null>(null);
  const gewaehlt = liste.filter((e) => !aus.includes(e.id));
  const los = async (weg: BuendelWeg) => {
    setLaeuft(weg);
    try {
      const { vorgangWeitergeben } = await import("./vorgang-ausgabe");
      const text = await vorgangWeitergeben(vaultHandle, fall, records, relations, dokumente, gewaehlt, format, weg);
      onNotice({ kind: /^Nicht /.test(text) ? "info" : "success", text });
    } catch (e) { onNotice({ kind: "error", text: e instanceof Error ? e.message : "Weitergeben ging nicht." }); }
    finally { setLaeuft(null); }
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !laeuft) onZu(); }}>
    <section className="modal zuordnung-fenster vg-weitergeben" role="dialog" aria-modal="true" aria-labelledby="vg-weiter-titel" data-vorgang-weitergeben>
      <div className="modal-head"><div><span className="eyebrow dark">Vorgang weitergeben</span><h2 id="vg-weiter-titel" className="flach-e">{eintragName(fall)}</h2></div>
        <span className="zuordnung-kopf-rechts"><InfoPopover label="Vorgang weitergeben erklären" text={"Vorn ein Deckblatt mit Übersicht, Fristen und Zeitleiste, danach Unterlagen und Mails nach Datum.\n„Ein PDF“: alles in einer Datei (Mails als Text, Fotos als Seite).\n„ZIP“: Deckblatt und jede Datei einzeln mit sprechendem Namen – für Anwalt oder Helfer.\nDrucken nimmt immer das PDF. Die Akte verschickt nichts selbst."}/>
          <button type="button" className="icon-button" onClick={onZu} disabled={!!laeuft} aria-label="Schließen" data-vorgang-weitergeben-zu><X size={18}/></button></span></div>
      <div className="vg-weiter-kopf"><label className="check-row"><input type="checkbox" checked={aus.length === 0} onChange={(e) => setAus(e.target.checked ? [] : liste.map((x) => x.id))} data-vorgang-weitergeben-alle/><span className="flach-e">{gewaehlt.length} von {liste.length} gewählt</span></label>
        <span className="vg-weiter-form" role="radiogroup" aria-label="Form"><button type="button" className={`chip${format === "pdf" ? " aktiv" : ""}`} aria-pressed={format === "pdf"} onClick={() => setFormat("pdf")} data-vorgang-format="pdf">Ein PDF</button><button type="button" className={`chip${format === "zip" ? " aktiv" : ""}`} aria-pressed={format === "zip"} onClick={() => setFormat("zip")} data-vorgang-format="zip">ZIP</button></span></div>
      <div className="zuordnung-liste" data-vorgang-weitergeben-liste>
        {liste.length ? liste.map((e) => { const an = !aus.includes(e.id); return <label className={`zuordnung-zeile vg-weiter-zeile${an ? " ok" : ""}`} key={e.id} data-vorgang-weitergeben-zeile={e.id}>
          <input type="checkbox" checked={an} onChange={() => setAus((a) => an ? [...a, e.id] : a.filter((x) => x !== e.id))} aria-label={`„${e.titel}“ mitgeben`}/>
          <span className="vg-weiter-text"><strong className="flach-e">{e.titel}</strong><small className="flach-e">{e.art === "mail" ? "Mail" : "Unterlage"} · {deDatum(e.datum)}</small></span>
        </label>; }) : <p className="stamm-leer">Noch keine Unterlage oder Mail in diesem Vorgang – das Deckblatt geht trotzdem.</p>}
      </div>
      <div className="modal-actions vg-weiter-knoepfe">
        <button type="button" className="button secondary" disabled={!!laeuft} onClick={() => void los("drucken")} data-vorgang-weg="drucken"><Printer size={16}/> {laeuft === "drucken" ? "…" : "Drucken"}</button>
        <button type="button" className="button secondary" disabled={!!laeuft} onClick={() => void los("teilen")} data-vorgang-weg="teilen"><Share2 size={16}/> {laeuft === "teilen" ? "…" : "Teilen"}</button>
        <button type="button" className="button primary" disabled={!!laeuft} onClick={() => void los("speichern")} data-vorgang-weg="speichern"><Download size={16}/> {laeuft === "speichern" ? "…" : "Speichern"}</button>
      </div>
    </section>
  </div>;
}
