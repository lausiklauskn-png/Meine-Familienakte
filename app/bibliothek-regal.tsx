// Regal und Neueste der Dokumentenbibliothek, Dialoge für eigene Bereiche und Unterpunkte (Plan HS 07.12.2026, S1 Teil B; Vorschau
// docs/vorschau/bibliothek-regal-bereiche-s1.html, Klaus „passt“: Regal ab Werk offen · Menügruppe „Eigene Bereiche“ · Unterpunkt =
// gespeicherter Filter · Bereich entfernen → Unterlagen nach „Ohne Bereich“ · „Ohne Bereich“ nur, wenn es solche gibt · Neueste =
// wartender Eingang, Entwürfe, letzte 7 Tage). Die Logik steht in lib/bibliothek-regal.ts.
import { ChevronRight, Pencil, Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { regalKaesten, regalPfadName, type RegalFilter, type RegalKasten, type Unterpunkt, type Unterpunkte } from "../lib/bibliothek-regal";
import type { DocumentLibraryItem } from "../lib/document-library";
import type { FamilyRecordUnion, FamilyRelation } from "../lib/family-data-model";
import { eigenenBereichAnlegen, eigenenBereichEntfernen, eigenenBereichUmbenennen, unterpunktLoeschen, unterpunktSpeichern } from "./bereiche-eigen";

const datumKurz = (iso: string | null) => { if (!iso) return ""; const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso); return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }); };

export type InArbeit = { id: string; titel: string; marke: string; art: "eingang" | "entwurf" | "neu"; onOpen: () => void };

/** „Neueste / gerade in Arbeit“: wartender Eingang, Entwürfe, Unterlagen der letzten 7 Tage. */
export function NeuesteInArbeit({ eintraege, onAlle }: { eintraege: InArbeit[]; onAlle: () => void }) {
  return <section className="bibliothek-neueste" data-bibliothek-neueste>
    <div className="section-heading"><div><span className="eyebrow dark">Eingang, Entwürfe, letzte 7 Tage</span><h2>Neueste / gerade in Arbeit</h2></div><button className="text-link" onClick={onAlle}>Alle ansehen <ChevronRight size={17}/></button></div>
    {eintraege.length ? <div className="neueste-leiste">{eintraege.slice(0, 12).map((e) => <button type="button" key={`${e.art}-${e.id}`} className="neueste-karte" onClick={e.onOpen} data-neueste={e.art}>
      <strong>{e.titel}</strong><span className={`neueste-marke ${e.art}`}>{e.marke}</span></button>)}</div>
      : <p className="fine-print">Gerade nichts in Arbeit und nichts Neues aus den letzten 7 Tagen.</p>}
  </section>;
}

export type RegalAktionen = {
  onFilter: (f: RegalFilter) => void;
  onOeffnen: (id: string) => void;
  onTermine: () => void;
  onUnterpunkt: (bereich: string, u?: Unterpunkt) => void;
  onBereichNeu: () => void;
  onBereichEntfernen: (name: string) => void;
  onBereichUmbenennen: (name: string) => void;
};

/** Das Regal: je Bereich ein halb offener Kasten; Kopf = eine Ebene tiefer, „alle n ›“ = Liste gefiltert. */
export function Regal({ items, records, relations, eigene, unterpunkte, aktionen }: { items: DocumentLibraryItem[]; records: FamilyRecordUnion[]; relations: FamilyRelation[]; eigene: string[]; unterpunkte: Unterpunkte; aktionen: RegalAktionen }) {
  const [pfad, setPfad] = useState<string[]>([]);
  const kaesten = useMemo(() => regalKaesten({ items, records, relations, eigene, unterpunkte }, pfad), [items, records, relations, eigene, unterpunkte, pfad]);
  const oben = !pfad.length;
  const kasten = (k: RegalKasten) => <article key={k.id} className={`regal-kasten art-${k.art}${k.eigen ? " eigen" : ""}`} data-regal-kasten={k.name}>
    <div className="regal-kopf">
      {k.tiefer
        ? <button type="button" className="regal-kopf-knopf" onClick={() => setPfad((p) => [...p, k.id])} data-regal-tiefer={k.id}><strong>{k.name}</strong>{k.eigen && <small>eigener Bereich</small>}<span className="regal-anzahl">{k.anzahl}</span><ChevronRight size={16}/></button>
        : <span className="regal-kopf-knopf"><strong>{k.name}</strong>{k.eigen && <small>eigener Bereich</small>}<span className="regal-anzahl">{k.anzahl}</span></span>}
      {k.unterpunkt && k.bereich && <button type="button" className="icon-button regal-stift" onClick={() => aktionen.onUnterpunkt(k.bereich!, k.unterpunkt)} aria-label={`Unterpunkt „${k.name}“ ändern`} title="Unterpunkt ändern oder entfernen" data-unterpunkt-stift={k.name}><Pencil size={14}/></button>}
    </div>
    {oben && k.unterpunkte && k.unterpunkte.length > 0 && <div className="regal-unterpunkte">{k.unterpunkte.map((u) => <button type="button" key={u.id} onClick={() => aktionen.onFilter({ area: k.bereich || "", query: u.suche, art: u.art || "", person: u.person || "" })} data-regal-unterpunkt={u.name}>{u.name}</button>)}</div>}
    {k.neueste.length ? <ul>{k.neueste.map((e) => <li key={e.id}><button type="button" onClick={() => k.art === "termine" ? aktionen.onTermine() : aktionen.onOeffnen(e.id)}><span>{e.titel}</span><small>{datumKurz(e.datum)}</small></button></li>)}</ul>
      : <p className="fine-print regal-leer">Noch nichts darin.</p>}
    <div className="regal-fuss">
      {k.bereich && k.art === "bereich" && <button type="button" className="text-link regal-plus" onClick={() => aktionen.onUnterpunkt(k.bereich!)} data-regal-unterpunkt-neu={k.bereich}><Plus size={14}/> Unterpunkt</button>}
      {k.eigen && k.art === "bereich" && oben && <button type="button" className="text-link regal-umbenennen" onClick={() => aktionen.onBereichUmbenennen(k.name)} data-bereich-umbenennen={k.name}>Umbenennen</button>}
      {k.eigen && k.art === "bereich" && oben && <button type="button" className="text-link regal-entfernen" onClick={() => aktionen.onBereichEntfernen(k.name)} data-bereich-entfernen={k.name}>Bereich entfernen</button>}
      {k.art === "termine" ? <button type="button" className="text-link" onClick={aktionen.onTermine}>alle {k.anzahl} ›</button>
        : k.filter && k.anzahl > 0 && <button type="button" className="text-link regal-alle" onClick={() => aktionen.onFilter(k.filter!)} data-regal-alle={k.name}>alle {k.anzahl} ›</button>}
    </div>
  </article>;
  return <section className="bibliothek-regal" data-bibliothek-regal>
    <div className="section-heading"><div><span className="eyebrow dark">{oben ? "Alle Bereiche" : "Eine Ebene tiefer"}</span><h2>Regal</h2></div><button type="button" className="text-link" onClick={aktionen.onBereichNeu} data-bereich-neu><Plus size={15}/> Eigener Bereich</button></div>
    {!oben && <nav className="regal-pfad" aria-label="Regal-Pfad" data-regal-pfad><button type="button" onClick={() => setPfad([])}>Regal</button>{pfad.map((g, i) => <span key={g}> › <button type="button" onClick={() => setPfad(pfad.slice(0, i + 1))} disabled={i === pfad.length - 1}>{regalPfadName(g, records)}</button></span>)}</nav>}
    {kaesten.length ? <div className="regal-raster">{kaesten.map(kasten)}</div> : <p className="fine-print">Hier liegt noch nichts.</p>}
  </section>;
}

/** Dialog: Unterpunkt anlegen, umbenennen, Filter ändern, entfernen. */
export function UnterpunktDialog({ bereich, unterpunkt, arten, personen, onClose }: { bereich: string; unterpunkt?: Unterpunkt; arten: string[]; personen: Array<{ id: string; name: string }>; onClose: () => void }) {
  const [name, setName] = useState(unterpunkt?.name || "");
  const [suche, setSuche] = useState(unterpunkt?.suche || "");
  const [art, setArt] = useState(unterpunkt?.art || "");
  const [person, setPerson] = useState(unterpunkt?.person || "");
  const [fehler, setFehler] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const speichern = async () => { setLaeuft(true); const f = await unterpunktSpeichern(bereich, { id: unterpunkt?.id, name, suche, art, person }); setLaeuft(false); if (f) setFehler(f); else onClose(); };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="unterpunkt-titel" data-unterpunkt-dialog>
      <div className="modal-head"><div><span className="eyebrow dark">{bereich}</span><h2 id="unterpunkt-titel">{unterpunkt ? "Unterpunkt ändern" : "Neuer Unterpunkt"}</h2></div><button className="icon-button" onClick={onClose} aria-label="Fenster schließen"><X/></button></div>
      <form className="form-grid" onSubmit={(e) => { e.preventDefault(); void speichern(); }}>
        <label><span>Name</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Garten & Balkon" data-unterpunkt-name/></label>
        <label><span>Was gehört dazu (Suchwörter)</span><input value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="z. B. Garten oder Balkon" data-unterpunkt-suche/></label>
        <label><span>Art (freiwillig)</span><select value={art} onChange={(e) => setArt(e.target.value)} data-unterpunkt-art><option value="">alle Arten</option>{arten.map((a) => <option key={a} value={a}>{a}</option>)}</select></label>
        <label><span>Person (freiwillig)</span><select value={person} onChange={(e) => setPerson(e.target.value)} data-unterpunkt-person><option value="">alle</option>{personen.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <p className="fine-print">Nichts wird verschoben oder kopiert: der Unterpunkt zeigt nur, was passt.</p>
        {fehler && <p className="form-error" role="alert">{fehler}</p>}
        <div className="modal-actions">
          {unterpunkt && <button type="button" className="button secondary gefahr" onClick={() => { void unterpunktLoeschen(bereich, unterpunkt.id).finally(onClose); }} data-unterpunkt-entfernen>Entfernen</button>}
          <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
          <button type="submit" className="button primary" disabled={laeuft} data-unterpunkt-speichern>{unterpunkt ? "Speichern" : "Anlegen"}</button>
        </div>
      </form>
    </div>
  </div>;
}

/** Dialog: eigenen Lebensbereich anlegen oder umbenennen (dieselbe Liste wie im Prüf-Fenster). Beim Umbenennen ziehen seine Unterlagen mit. */
export function BereichDialog({ vorhanden, alt, onClose }: { vorhanden: string[]; alt?: string; onClose: () => void }) {
  const [name, setName] = useState(alt || "");
  const [fehler, setFehler] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const los = async () => {
    setLaeuft(true);
    const f = alt ? await eigenenBereichUmbenennen(alt, name, vorhanden.filter((v) => v.toLocaleLowerCase("de") !== alt.toLocaleLowerCase("de"))) : await eigenenBereichAnlegen(name, vorhanden);
    setLaeuft(false); if (f) setFehler(f); else onClose();
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="bereich-titel" data-bereich-dialog>
      <div className="modal-head"><div><h2 id="bereich-titel">{alt ? `„${alt}“ umbenennen` : "Eigener Bereich"}</h2></div><button className="icon-button" onClick={onClose} aria-label="Fenster schließen"><X/></button></div>
      <form className="form-grid" onSubmit={(e) => { e.preventDefault(); void los(); }}>
        <label><span>{alt ? "Neuer Name" : "Name"}</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Hobby oder Arbeit – Büro" data-bereich-name/></label>
        <p className="fine-print">{alt ? "Alle Unterlagen in diesem Bereich ziehen mit, seine Unterpunkte auch." : "Der Bereich steht danach im Menü unter „Eigene Bereiche“, im Regal und beim Ablegen zur Wahl."}</p>
        {fehler && <p className="form-error" role="alert">{fehler}</p>}
        <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Abbrechen</button><button type="submit" className="button primary" disabled={laeuft} data-bereich-anlegen>{alt ? "Umbenennen" : "Anlegen"}</button></div>
      </form>
    </div>
  </div>;
}

/** Nach Rückfrage: eigenen Bereich entfernen – die Unterlagen bleiben und stehen danach unter „Ohne Bereich“. */
export async function bereichEntfernenFragen(name: string, frage: (text: string) => Promise<boolean>) {
  if (await frage(`Eigenen Bereich „${name}“ entfernen?\n\nGelöscht wird nichts: seine Unterlagen bleiben in der Akte und stehen danach im Regal unter „Ohne Bereich“. Seine Unterpunkte gehen mit.`)) await eigenenBereichEntfernen(name);
}
