// Dialoge für eigene Bereiche und Unterpunkte der Dokumentenbibliothek (Plan HS 07.12.2026, S1 Teil B; seit dem Gerätetest 2.28.106 ohne Regal –
// Bereiche als Kacheln in app/health-portal.tsx, Vorschau docs/vorschau/bibliothek-2026-12-08.html). Früher (Vorschau
// docs/vorschau/bibliothek-regal-bereiche-s1.html, Klaus „passt“: Regal ab Werk offen · Menügruppe „Eigene Bereiche“ · Unterpunkt =
// gespeicherter Filter · Bereich entfernen → Unterlagen nach „Ohne Bereich“ · „Ohne Bereich“ nur, wenn es solche gibt · Neueste =
// wartender Eingang, Entwürfe, letzte 7 Tage). Die Logik steht in lib/bibliothek-regal.ts.
import { X } from "lucide-react";
import { useState } from "react";
import type { Unterpunkt } from "../lib/bibliothek-regal";
import { eigenenBereichAnlegen, eigenenBereichEntfernen, eigenenBereichUmbenennen, unterpunktLoeschen, unterpunktSpeichern } from "./bereiche-eigen";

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
        <p className="fine-print">{alt ? "Alle Unterlagen in diesem Bereich ziehen mit, seine Unterpunkte auch." : "Der Bereich steht danach im Menü unter „Eigene Bereiche“, bei den Dokumentbereichen und beim Ablegen zur Wahl."}</p>
        {fehler && <p className="form-error" role="alert">{fehler}</p>}
        <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Abbrechen</button><button type="submit" className="button primary" disabled={laeuft} data-bereich-anlegen>{alt ? "Umbenennen" : "Anlegen"}</button></div>
      </form>
    </div>
  </div>;
}

/** Nach Rückfrage: eigenen Bereich entfernen – die Unterlagen bleiben und stehen danach unter „Ohne Bereich“. */
export async function bereichEntfernenFragen(name: string, frage: (text: string) => Promise<boolean>) {
  if (await frage(`Eigenen Bereich „${name}“ entfernen?\n\nGelöscht wird nichts: seine Unterlagen bleiben in der Akte und stehen danach in der Bibliothek unter „Ohne Bereich“. Seine Unterpunkte gehen mit.`)) await eigenenBereichEntfernen(name);
}
