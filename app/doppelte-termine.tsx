/** „Doppelte zusammenführen“ (Klaus 03.12.2026: „den du vorher bestätigst“). Erst die Liste der Gruppen, je Gruppe ein Haken und die Wahl,
 *  welcher bleibt (ab Werk der ältere), „Beide behalten“ wird gemerkt und kommt nicht wieder; dann eine Bestätigung mit der Zahl.
 *  Was weggeht, liegt im Papierkorb (wiederherstellbar). */
import { useMemo, useState } from "react";
import { Copy, X } from "lucide-react";
import type { FamilyRecordUnion } from "../lib/family-data-model";
import { doppelteTermine, type DoppelGruppe } from "../lib/kalender-doppelte";
import { kalenderDoppelteZusammenfuehren } from "./local-vault";
import { LaufAnzeige } from "./lauf-anzeige";

export const DOPPELTE_OEFFNEN = "familienakte:doppelte-termine";
const BEIDE = "familienakte-doppelt-beide-v1";
export function beideGemerkt(): string[] { try { const x = JSON.parse(localStorage.getItem(BEIDE) || "[]"); return Array.isArray(x) ? x.filter((y) => typeof y === "string") : []; } catch { return []; } }
function beideMerken(s: string) { try { localStorage.setItem(BEIDE, JSON.stringify([...new Set([...beideGemerkt(), s])].slice(-500))); } catch { /* nur jetzt */ } }

/** Gruppen doppelter Termine ohne die mit „Beide behalten“ gemerkten. */
export function useDoppelte(records: FamilyRecordUnion[], takt = 0): DoppelGruppe[] {
  return useMemo(() => doppelteTermine(records, beideGemerkt()), [records, takt]);
}

const wann = (r: FamilyRecordUnion | undefined) => r?.createdAt ? new Date(r.createdAt).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" }) : "";
const tagText = (g: DoppelGruppe) => `${new Date(`${g.tag}T00:00`).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" })}${g.zeit ? ` ${g.zeit}` : ""}`;

export function DoppelteTermine({ vaultHandle, records, onZu, onFertig }: { vaultHandle: FileSystemDirectoryHandle; records: FamilyRecordUnion[]; onZu: () => void; onFertig: (text: string) => Promise<void> }) {
  const [takt, setTakt] = useState(0);
  const gruppen = useDoppelte(records, takt);
  const byId = useMemo(() => new Map(records.map((r) => [r.id, r])), [records]);
  const [aus, setAus] = useState<Set<string>>(new Set());
  const [bleibt, setBleibt] = useState<Record<string, string>>({});
  const [frage, setFrage] = useState(false);
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState("");
  const gewaehlt = gruppen.filter((g) => !aus.has(g.schluessel));
  const wegZahl = gewaehlt.reduce((n, g) => n + g.ids.length - 1, 0);
  const alleBehalten = (welche: "aelter" | "neuer") => setBleibt(Object.fromEntries(gruppen.map((g) => [g.schluessel, welche === "aelter" ? g.ids[0] : g.ids[g.ids.length - 1]])));
  const los = async () => {
    setLaeuft(true); setFehler("");
    try {
      const plan = gewaehlt.map((g) => { const b = bleibt[g.schluessel] || g.ids[0]; return { behalten: b, weg: g.ids.filter((x) => x !== b) }; });
      const r = await kalenderDoppelteZusammenfuehren(vaultHandle, plan);
      await onFertig(`${r.zusammen} doppelte Termine zusammengeführt – sie liegen im Papierkorb und lassen sich wiederherstellen.`);
    } catch (e) { setFehler(e instanceof Error ? e.message : String(e)); setLaeuft(false); setFrage(false); }
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && !laeuft && onZu()}>
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="doppelte-titel" data-doppelte-termine>
      <div className="modal-head"><div><span className="badge warning">Kalender</span><h2 id="doppelte-titel"><Copy size={18}/> Doppelte Termine ({gruppen.length})</h2></div><button className="icon-button" onClick={onZu} disabled={laeuft} aria-label="Fenster schließen"><X/></button></div>
      {!gruppen.length ? <p className="muted" data-doppelte-leer>Keine doppelten Termine.</p> : <>
        <div className="button-row" role="group" aria-label="Für alle">
          <button type="button" className="chip-knopf" onClick={() => alleBehalten("aelter")} data-doppelte-alle="aelter">Ältere behalten</button>
          <button type="button" className="chip-knopf" onClick={() => alleBehalten("neuer")} data-doppelte-alle="neuer">Neuere behalten</button>
        </div>
        <ul className="doppelte-liste" data-doppelte-liste>{gruppen.map((g) => { const b = bleibt[g.schluessel] || g.ids[0]; const an = !aus.has(g.schluessel);
          return <li key={g.schluessel} data-doppelt-gruppe={g.schluessel}>
            <label className="checkbox-row"><input type="checkbox" checked={an} disabled={laeuft} onChange={(e) => { const n = new Set(aus); if (e.target.checked) n.delete(g.schluessel); else n.add(g.schluessel); setAus(n); }} data-doppelt-haken/> <strong>{g.titel}</strong> · {tagText(g)} <small className="muted">({g.ids.length}×, {g.grund})</small></label>
            <span className="doppelte-wahl" role="radiogroup" aria-label="Welcher bleibt">{g.ids.map((id, i) => { const r = byId.get(id); const f = (r?.data as { farbe?: string } | undefined)?.farbe;
              return <label key={id} className="checkbox-row"><input type="radio" name={`bleibt-${g.schluessel}`} checked={b === id} disabled={laeuft || !an} onChange={() => setBleibt({ ...bleibt, [g.schluessel]: id })} data-doppelt-bleibt={id}/> {i === 0 ? "älter" : i === g.ids.length - 1 ? "neuer" : "dazwischen"}<small className="muted"> · angelegt {wann(r)}{r?.source ? ` · ${r.source}` : ""}{f ? ` · Farbe ${f}` : ""}{r?.notes ? " · mit Notiz" : ""}</small></label>; })}</span>
            <button type="button" className="text-link" disabled={laeuft} onClick={() => { beideMerken(g.schluessel); setTakt((x) => x + 1); }} data-doppelt-beide>Beide behalten</button>
          </li>; })}</ul>
        <p className="fine-print">Der behaltene Termin bekommt Notiz, Farbe und Erinnerungen der anderen, wenn er selbst keine hat. Die anderen gehen in den Papierkorb.</p>
      </>}
      {fehler && <p className="form-error" role="alert">{fehler}</p>}
      {laeuft && <LaufAnzeige lauf={{ text: "Termine werden zusammengeführt" }}/>}
      {frage && !laeuft && <p className="sync-message warning" data-doppelte-frage>Wirklich {wegZahl} doppelte Termine zusammenführen? Sie gehen in den Papierkorb.</p>}
      <div className="modal-actions"><button className="button secondary" onClick={frage ? () => setFrage(false) : onZu} disabled={laeuft}>{frage ? "Nein" : "Schließen"}</button>
        {wegZahl > 0 && (frage ? <button className="button primary" disabled={laeuft} onClick={() => void los()} data-doppelte-ja>Ja, zusammenführen</button>
          : <button className="button primary" disabled={laeuft} onClick={() => setFrage(true)} data-doppelte-los>{wegZahl} zusammenführen</button>)}</div>
    </div>
  </div>;
}
