// Gerätetest 2.28.107 (Klaus 08.12.2026, Punkt 8): „Zuordnung prüfen“ an einem Vorgang war ein Sprung zur ersten Verknüpfung mit Kasten daneben –
// „man wird völlig durcheinander geführt“. Jetzt ein Fenster: alle Verknüpfungen dieses Vorgangs als Zeilen (stimmt · entfernen · anderem Vorgang),
// darunter passende Unterlagen zum Hinzufügen. Schließen lässt die Seite an derselben Stelle. Gelöst/umgehängt wird nur der Vorgangsbezug einer
// Unterlage oder eines Tagebucheintrags (wie bisher in der Bibliothek); Personen/Objekte/Organisationen bleiben, nur „stimmt“.
import { useMemo, useState } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import type { CockpitReference } from "../lib/family-cockpit";
import type { FamilyRecordUnion, FamilyRelation } from "../lib/family-data-model";
import type { ContextLinkSuggestion, ContextSourceType } from "../lib/family-context-linking";
import { InfoPopover } from "./ui-controls";

type Vorschlag = { sourceType: ContextSourceType; sourceId: string; label: string; grund: string; vorschlag?: ContextLinkSuggestion };

export function ZuordnungFenster({ fallId, titel, referenzen, art, records, relations, vorschlaege, onLoesen, onUmhaengen, onHinzu, onZu }: {
  fallId: string; titel: string; referenzen: CockpitReference[]; art: Record<string, string>;
  records: FamilyRecordUnion[]; relations: FamilyRelation[]; vorschlaege: Vorschlag[];
  onLoesen: (relationId: string) => Promise<void> | void;
  onUmhaengen: (sourceType: ContextSourceType, sourceId: string, relationId: string, caseId: string) => Promise<void> | void;
  onHinzu: (v: Vorschlag) => Promise<void> | void;
  onZu: () => void;
}) {
  const [geprueft, setGeprueft] = useState<string[]>([]);
  const [fertig, setFertig] = useState<string[]>([]);
  const [arbeit, setArbeit] = useState(false);
  const andere = useMemo(() => records.filter((r) => r.recordType === "case" && r.id !== fallId && r.status !== "archiviert")
    .map((r) => ({ id: r.id, name: String((r.data as { title?: string }).title || r.id) })).sort((a, b) => a.name.localeCompare(b.name, "de")), [records, fallId]);
  /** Vorgangsbezug einer Unterlage/eines Tagebucheintrags zu diesem Vorgang (nur der lässt sich hier lösen oder umhängen). */
  const bezug = (id: string) => relations.find((r) => r.fromId === id && r.toId === fallId && (r.fromType === "document" || r.fromType === "event"));
  const tun = async (f: () => Promise<void> | void) => { setArbeit(true); try { await f(); } finally { setArbeit(false); } };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !arbeit) onZu(); }}>
    <section className="modal zuordnung-fenster" role="dialog" aria-modal="true" aria-labelledby="zuordnung-titel" data-zuordnung-fenster>
      <div className="modal-head"><div><span className="eyebrow dark">Zuordnung prüfen</span><h2 id="zuordnung-titel" className="flach-e">{titel}</h2></div>
        <span className="zuordnung-kopf-rechts"><InfoPopover label="Zuordnung prüfen erklären" text="Alles, was mit diesem Vorgang verknüpft ist. „Stimmt“ hakt ab, der Mülleimer löst nur die Verbindung (nichts wird gelöscht), die Auswahl hängt eine Unterlage an einen anderen Vorgang. Darunter Unterlagen, die passen könnten."/>
          <button type="button" className="icon-button" onClick={onZu} aria-label="Schließen" data-zuordnung-zu><X size={18}/></button></span></div>
      <div className="zuordnung-liste" data-zuordnung-liste>
        {referenzen.length ? referenzen.map((ref) => { const rel = bezug(ref.id); const ok = geprueft.includes(ref.id); return <div className={`zuordnung-zeile${ok ? " ok" : ""}`} key={`${ref.type}-${ref.id}`} data-zuordnung-zeile={ref.id}>
          <small className="zuordnung-art">{art[ref.type] || "Eintrag"}</small><strong className="flach-e">{ref.label}</strong>
          <span className="zuordnung-knoepfe">
            <button type="button" className="icon-button" aria-pressed={ok} onClick={() => setGeprueft((g) => ok ? g.filter((x) => x !== ref.id) : [...g, ref.id])} aria-label={`„${ref.label}“ stimmt`} title="Stimmt" data-zuordnung-stimmt={ref.id}><Check size={16}/></button>
            {rel && andere.length > 0 && <select aria-label={`„${ref.label}“ anderem Vorgang zuordnen`} value="" disabled={arbeit} onChange={(e) => { const ziel = e.target.value; if (ziel) void tun(() => onUmhaengen(rel.fromType as ContextSourceType, ref.id, rel.id, ziel)); }} data-zuordnung-umhaengen={ref.id}><option value="">Anderer Vorgang …</option>{andere.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
            {rel && <button type="button" className="icon-button" disabled={arbeit} onClick={() => void tun(() => onLoesen(rel.id))} aria-label={`Verbindung zu „${ref.label}“ lösen`} title="Verbindung lösen" data-zuordnung-loesen={ref.id}><Trash2 size={16}/></button>}
          </span></div>; }) : <p className="stamm-leer">Noch nichts verknüpft.</p>}
      </div>
      {vorschlaege.length > 0 && <div className="zuordnung-vorschlaege" data-zuordnung-vorschlaege><h3>Könnte dazugehören</h3>
        {vorschlaege.map((v) => { const da = fertig.includes(v.sourceId); return <div className="zuordnung-zeile" key={v.sourceId} data-zuordnung-vorschlag={v.sourceId}>
          <small className="zuordnung-art">{v.grund}</small><strong className="flach-e">{v.label}</strong>
          <span className="zuordnung-knoepfe"><button type="button" className="button secondary compact-button" disabled={arbeit || da} onClick={() => void tun(async () => { await onHinzu(v); setFertig((f) => [...f, v.sourceId]); })} data-zuordnung-hinzu={v.sourceId}>{da ? <><Check size={15}/> dabei</> : <><Plus size={15}/> hinzufügen</>}</button></span></div>; })}
      </div>}
      <div className="modal-actions"><button type="button" className="button primary" onClick={onZu} data-zuordnung-fertig>Fertig</button></div>
    </section>
  </div>;
}

/** Unterlagen, die zum Vorgang passen könnten: gleicher Absender/Gegenseite (Organisation oder Person, die schon am Vorgang hängt), noch nicht verknüpft. */
export function passendeUnterlagen(fallId: string, relations: FamilyRelation[], dokumente: Array<{ id: string; label: string }>, schon: Set<string>): Array<{ sourceId: string; label: string; grund: string }> {
  const nachbarn = (id: string) => relations.flatMap((r) => r.fromId === id ? [{ id: r.toId, typ: r.toType }] : r.toId === id ? [{ id: r.fromId, typ: r.fromType }] : []);
  const stellen = nachbarn(fallId).filter((n) => n.typ === "organisation" || n.typ === "person").map((n) => n.id);
  const aus: Array<{ sourceId: string; label: string; grund: string }> = [];
  for (const d of dokumente) {
    if (schon.has(d.id) || aus.some((a) => a.sourceId === d.id)) continue;
    if (nachbarn(d.id).some((n) => stellen.includes(n.id))) aus.push({ sourceId: d.id, label: d.label, grund: "Gleicher Absender" });
  }
  return aus.slice(0, 12);
}
