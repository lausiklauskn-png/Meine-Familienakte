// Bausitzung G (08.12.2026, Punkt 4): kleine Fenster der Werkzeugleiste am Vorgang – Frist/Aufgabe anlegen (gleich mit dem Vorgang
// verknüpft) und „Ausfüllen“ (Unterlage des Vorgangs wählen: Ausfüllen oder Workflow PDF; das Ergebnis speichert an dieselbe Unterlage zurück).
import { useState } from "react";
import { FileText, PenLine, X } from "lucide-react";
import { createLocalScheduleBundle } from "./local-vault";
import { InfoPopover, VoiceInput } from "./ui-controls";

export function VorgangTerminFenster({ fallId, titel, vaultHandle, onZu, onGespeichert }: {
  fallId: string; titel: string; vaultHandle: FileSystemDirectoryHandle; onZu: () => void; onGespeichert: (text: string) => Promise<void> | void;
}) {
  const [art, setArt] = useState<"deadline" | "task">("deadline");
  const [name, setName] = useState("");
  const [tag, setTag] = useState("");
  const [fehler, setFehler] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const speichern = async () => {
    if (!name.trim() || !tag) { setFehler("Bitte Bezeichnung und Tag angeben."); return; }
    setLaeuft(true); setFehler("");
    try {
      await createLocalScheduleBundle(vaultHandle, { recordType: art, title: name.trim(), dueAt: tag, source: `Vorgang: ${titel}`, notes: null, references: [{ recordType: "case", id: fallId, relationType: "gehört zu" }] });
      await onGespeichert(`${art === "deadline" ? "Frist" : "Aufgabe"} „${name.trim()}“ gehört jetzt zum Vorgang.`); onZu();
    } catch (e) { setFehler(e instanceof Error ? e.message : "Speichern ging nicht."); }
    finally { setLaeuft(false); }
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !laeuft) onZu(); }}>
    <section className="modal zuordnung-fenster" role="dialog" aria-modal="true" aria-labelledby="vg-termin-titel" data-vorgang-termin>
      <div className="modal-head"><div><span className="eyebrow dark">Frist oder Aufgabe</span><h2 id="vg-termin-titel" className="flach-e">{titel}</h2></div>
        <span className="zuordnung-kopf-rechts"><InfoPopover label="Frist oder Aufgabe erklären" text="Wird gleich mit diesem Vorgang verknüpft und steht auch im Kalender. Erinnerungen stellst du dort am Stift ein."/>
          <button type="button" className="icon-button" onClick={onZu} aria-label="Schließen"><X size={18}/></button></span></div>
      <div className="chip-reihe"><button type="button" className={`chip${art === "deadline" ? " aktiv" : ""}`} aria-pressed={art === "deadline"} onClick={() => setArt("deadline")} data-vorgang-termin-art="deadline">Frist</button><button type="button" className={`chip${art === "task" ? " aktiv" : ""}`} aria-pressed={art === "task"} onClick={() => setArt("task")} data-vorgang-termin-art="task">Aufgabe</button></div>
      <label><span>Bezeichnung</span><VoiceInput value={name} onValueChange={setName} placeholder="z. B. Unterlagen nachreichen" speechLabel="Bezeichnung" data-vorgang-termin-name/></label>
      <label><span>Tag</span><input type="date" value={tag} onChange={(e) => setTag(e.target.value)} data-vorgang-termin-tag/></label>
      {fehler && <p className="form-error" role="alert">{fehler}</p>}
      <div className="modal-actions"><button type="button" className="button secondary" onClick={onZu} disabled={laeuft}>Abbrechen</button><button type="button" className="button primary" onClick={() => void speichern()} disabled={laeuft} data-vorgang-termin-speichern>{laeuft ? "…" : "Speichern"}</button></div>
    </section>
  </div>;
}

export function VorgangAusfuellenFenster({ titel, unterlagen, onAusfuellen, onWorkflow, onZu }: {
  titel: string; unterlagen: Array<{ id: string; titel: string }>; onAusfuellen: (id: string) => void; onWorkflow: (id: string) => void; onZu: () => void;
}) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onZu(); }}>
    <section className="modal zuordnung-fenster" role="dialog" aria-modal="true" aria-labelledby="vg-fill-titel" data-vorgang-ausfuellen>
      <div className="modal-head"><div><span className="eyebrow dark">Ausfüllen</span><h2 id="vg-fill-titel" className="flach-e">{titel}</h2></div>
        <span className="zuordnung-kopf-rechts"><InfoPopover label="Ausfüllen erklären" text={"„Ausfüllen“ öffnet die Felder der Unterlage, „Workflow PDF“ das ganze PDF-Werkzeug.\nDas Ergebnis speichert an dieselbe Unterlage zurück – sie bleibt in diesem Vorgang; „Zurück“ führt wieder hierher."}/>
          <button type="button" className="icon-button" onClick={onZu} aria-label="Schließen"><X size={18}/></button></span></div>
      <div className="zuordnung-liste">{unterlagen.length ? unterlagen.map((u) => <div className="zuordnung-zeile" key={u.id} data-vorgang-ausfuellen-zeile={u.id}>
        <small className="zuordnung-art">PDF</small><strong className="flach-e">{u.titel}</strong>
        <span className="zuordnung-knoepfe"><button type="button" className="button secondary compact-button" onClick={() => onAusfuellen(u.id)} data-vorgang-ausfuellen-felder={u.id}><PenLine size={15}/> Ausfüllen</button><button type="button" className="button secondary compact-button" onClick={() => onWorkflow(u.id)} data-vorgang-ausfuellen-wfpdf={u.id}><FileText size={15}/> Workflow PDF</button></span>
      </div>) : <p className="stamm-leer">In diesem Vorgang liegt noch keine PDF.</p>}</div>
    </section>
  </div>;
}
