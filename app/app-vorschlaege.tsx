import { sperrKnopf } from "./gesperrt";
import { FREMD_NEIN } from "../lib/fremdsprache";
import { fremdFrage } from "./fremd-frage";
import { useEffect, useMemo, useState } from "react";
import { Copy, Download, Pencil, Plus, Share2, Sparkles, Trash2 } from "lucide-react";
import { workspaceStorage } from "../lib/demo-workspace.ts";
import { version as FASSUNG } from "../package.json";
import type { MaskeProfil } from "../lib/maske";
import type { Pseudonymisierer } from "../lib/ki-auftrag";
import { VORSCHLAEGE_KEY, alsGeteilt, buendeln, kurzZeit, vorschlaegeLesen, vorschlagAendern, vorschlagNeu, vorschlagWeg, zumTeilen, type AppVorschlag } from "../lib/app-vorschlaege";
import { dateiTeilen, teilenText } from "./teilen";

type Notice = { kind: "success" | "error" | "info"; text: string } | null;

/** „App ändern“ im ✦-Fenster: Vorschläge einzeln merken, bündeln, teilen (Klaus 30.11.2026, Vorschau „genau so“). */
export function AppVorschlaege({ seite, wunsch, setWunsch, profil, onNotice }: {
  seite: string; wunsch: string; setWunsch: (t: string) => void; profil: MaskeProfil; onNotice: (n: Notice) => void;
}) {
  const [liste, setListe] = useState<AppVorschlag[]>(() => { try { return vorschlaegeLesen(workspaceStorage.getItem(VORSCHLAEGE_KEY)); } catch { return []; } });
  const [wahl, setWahl] = useState<Set<string>>(() => new Set(liste.filter((v) => !v.geteilt).map((v) => v.id)));
  const [stift, setStift] = useState<{ id: string; text: string } | null>(null);
  const [block, setBlock] = useState<string | null>(null);
  useEffect(() => { try { workspaceStorage.setItem(VORSCHLAEGE_KEY, JSON.stringify(liste)); } catch { /* ohne Speicher nur für diese Sitzung */ } }, [liste]);
  const gewaehlt = useMemo(() => liste.filter((v) => wahl.has(v.id)), [liste, wahl]);
  const p = (window as unknown as { SbkimPseudonym?: Pseudonymisierer }).SbkimPseudonym;

  const merken = () => {
    const neu = vorschlagNeu(liste, wunsch, seite); if (neu === liste) return;
    setListe(neu); setWahl((w) => new Set([...w, neu[neu.length - 1].id])); setWunsch("");
    onNotice({ kind: "success", text: "Vorschlag gemerkt." });
  };
  const umschalten = (id: string) => setWahl((w) => { const n = new Set(w); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const alle = gewaehlt.length === liste.length && liste.length > 0;
  const raus = async (): Promise<string | null> => {
    const r = zumTeilen(p, block || "", profil);
    if (!r) { onNotice({ kind: "error", text: "Der Baustein zum Verdecken ist nicht geladen. Ohne ihn geht nichts hinaus." }); return null; }
    if (r.leck) { onNotice({ kind: "error", text: `„${r.leck}“ steht noch im Klartext – bitte im Block ändern.` }); return null; }
    if (!await fremdFrage(r.text)) { onNotice({ kind: "info", text: FREMD_NEIN }); return null; }
    return r.text;
  };
  const fertig = (text: string) => { setListe((l) => alsGeteilt(l, gewaehlt.map((v) => v.id))); setWahl(new Set()); setBlock(null); onNotice({ kind: "success", text }); };
  const datei = (text: string) => new File([text], `Verbesserungsvorschlaege-Familienakte-${new Date().toISOString().slice(0, 10)}.txt`, { type: "text/plain" });
  const teilen = async () => { const t = await raus(); if (t == null) return; const f = datei(t); const r = await dateiTeilen(f); if (r !== "abgebrochen") fertig(teilenText(r, f.name)); };
  const kopieren = async () => { const t = await raus(); if (t == null) return; try { await navigator.clipboard.writeText(t); fertig("Vorschläge kopiert."); } catch { onNotice({ kind: "error", text: "Kopieren ging nicht – bitte den Block markieren und von Hand kopieren." }); } };
  const alsDatei = async () => { const t = await raus(); if (t == null) return; const f = datei(t); const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); fertig("Datei gespeichert."); };
  const anKi = () => { if (!block) return; setWunsch(block); fertig("Block steht im Feld – jetzt die KI wählen."); };

  return <div className="app-vorschlaege" data-app-vorschlaege>
    <div className="modal-actions" style={{ justifyContent: "flex-start" }}><button type="button" className="button secondary" {...sperrKnopf(!wunsch.trim() && { grund: "Erst oben aufschreiben, was sich ändern soll.", ziel: "[data-ki-wunsch]" }, merken)} data-vorschlag-merken><Plus size={15}/> Als Vorschlag merken</button></div>
    {liste.length > 0 && <div className="vorschlag-liste">
      <div className="vorschlag-kopf"><label><input type="checkbox" checked={alle} onChange={() => setWahl(alle ? new Set() : new Set(liste.map((v) => v.id)))} data-vorschlag-alle/> Meine Vorschläge ({liste.length})</label><small>{gewaehlt.length} gewählt</small></div>
      {liste.map((v) => <div key={v.id} className={`vorschlag-zeile${v.geteilt ? " geteilt" : ""}`} data-vorschlag={v.id}>
        <input type="checkbox" checked={wahl.has(v.id)} onChange={() => umschalten(v.id)} aria-label="Vorschlag wählen"/>
        <div className="vorschlag-text">{stift?.id === v.id
          ? <><textarea rows={2} value={stift.text} onChange={(e) => setStift({ id: v.id, text: e.target.value })} data-vorschlag-stift-text/><button type="button" className="button secondary" onClick={() => { setListe((l) => vorschlagAendern(l, v.id, stift.text)); setStift(null); }} data-vorschlag-speichern>Übernehmen</button></>
          : <>{v.text}<small>{kurzZeit(v.zeit)}{v.seite ? ` · Seite ${v.seite}` : ""}{v.geteilt ? ` · geteilt am ${kurzZeit(v.geteilt).split(" ")[0]}` : ""}</small></>}</div>
        <button type="button" className="icon-button" aria-label="Vorschlag ändern" onClick={() => setStift({ id: v.id, text: v.text })}><Pencil size={15}/></button>
        <button type="button" className="icon-button" aria-label="Vorschlag löschen" onClick={() => { setListe((l) => vorschlagWeg(l, v.id)); setWahl((w) => { const n = new Set(w); n.delete(v.id); return n; }); }} data-vorschlag-weg><Trash2 size={15}/></button>
      </div>)}
    </div>}
    {liste.length > 0 && <div className="modal-actions" style={{ justifyContent: "flex-start" }}><button type="button" className="button primary" {...sperrKnopf(!gewaehlt.length && { grund: "Erst mindestens einen Vorschlag anhaken." }, () => setBlock(buendeln(gewaehlt, FASSUNG)))} data-vorschlag-buendeln>Bündeln ({gewaehlt.length})</button></div>}
    {block != null && <>
      <textarea className="vorschlag-block" rows={Math.min(10, block.split("\n").length + 1)} value={block} onChange={(e) => setBlock(e.target.value)} aria-label="Gebündelte Vorschläge" data-vorschlag-block/>
      <div className="modal-actions" style={{ justifyContent: "flex-start", flexWrap: "wrap" }}>
        <button type="button" className="button primary" onClick={() => void teilen()} data-vorschlag-teilen><Share2 size={15}/> Teilen …</button>
        <button type="button" className="button secondary" onClick={() => void kopieren()} data-vorschlag-kopieren><Copy size={15}/> Kopieren</button>
        <button type="button" className="button secondary" onClick={() => void alsDatei()} data-vorschlag-datei><Download size={15}/> Als Datei</button>
        <button type="button" className="button secondary" onClick={anKi} data-vorschlag-ki><Sparkles size={15}/> An KI</button>
      </div></>}
  </div>;
}
