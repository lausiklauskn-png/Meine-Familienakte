import { useMemo } from "react";
import { Archive, CalendarDays, ChevronRight, Plus } from "lucide-react";
import { termineDerSeite, unterlagenDerSeite } from "../lib/bereich-seiten";
import { dokumentBereich, textauszugVon } from "../lib/document-library";
import { readIntakeMetadata } from "../lib/document-intake-metadata";
import type { FamilyCockpitDocument } from "../lib/family-cockpit";
import type { FamilyRecordUnion } from "../lib/family-data-model";
import type { SectionId } from "./portal-types";
import { fmtDate } from "./portal-format";

/** Unterlagen und Termine einer Bereichsseite aus der eigenen Akte (2.28.144): neueste fünf, „Alle ansehen“ mit demselben Filter. */
export function BereichUnterlagen({ seite, docs, records, onGo, onDocuments }: { seite: string; docs: FamilyCockpitDocument[]; records: FamilyRecordUnion[]; onGo: (s: SectionId, id?: string) => void; onDocuments: (r?: { area?: string; query?: string; focusId?: string }) => void }) {
  const { liste, filter } = useMemo(() => unterlagenDerSeite(seite, docs.map((d) => ({ id: d.id, titel: d.originalName, datum: d.documentDate || null, am: d.updatedAt || d.createdAt || "", bereich: dokumentBereich(d), art: readIntakeMetadata(d.notes).documentType || "", anfang: textauszugVon(d).slice(0, 400) }))), [seite, docs]);
  const termine = useMemo(() => termineDerSeite(seite, records), [seite, records]);
  return <section className="card bereich-unterlagen" data-bereich-unterlagen={seite} data-anzahl={liste.length}>
    <h3 className="eyebrow dark">Deine Unterlagen dazu{liste.length ? ` (${liste.length})` : ""}</h3>
    {liste.length ? <>{liste.slice(0, 5).map((d) => <article key={d.id} className="such-zeile"><button type="button" className="such-zeile-knopf" onClick={() => onDocuments({ focusId: d.id })} title={d.titel}><span className="such-datum">{d.datum ? fmtDate(d.datum.slice(0, 10)) : ""}</span><strong>{d.titel}</strong><small>{d.art || d.bereich}</small><ChevronRight size={16}/></button></article>)}
      {liste.length > 5 && <div className="button-row search-more"><button type="button" className="text-link" data-bereich-alle onClick={() => onDocuments(filter)}>Alle ansehen <ChevronRight size={15}/></button></div>}</>
      : <div className="button-row search-more" data-bereich-leer><span>Noch keine Unterlage dazu in der Akte.</span><button type="button" className="button secondary" onClick={() => onGo("inbox")}><Plus size={16}/> Unterlage ablegen</button><button type="button" className="button secondary" onClick={() => onDocuments()}><Archive size={16}/> Bibliothek</button></div>}
    {termine.length > 0 && <><h3 className="eyebrow dark">Termine und Fristen dazu</h3>{termine.map((t) => <article key={t.id} className="such-zeile" data-bereich-termin><button type="button" className="such-zeile-knopf" onClick={() => onGo("reminders", t.id)} title={t.title}><span className="such-datum">{fmtDate(t.date!.slice(0, 10))}</span><strong>{t.title}</strong><small><CalendarDays size={13} aria-hidden="true"/></small><ChevronRight size={16}/></button></article>)}</>}
  </section>;
}
