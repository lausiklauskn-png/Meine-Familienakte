/** „Mit KI besser benennen“ (2.28.115 C2, Klaus 10.12.2026): schon abgelegte Briefe mit nichtssagendem Titel („20261209 1449“, „Brief 2 von 5“)
 *  bekommen „Absender – Art – Datum“ als Vorschlag. Nichts ändert sich ohne Tipp auf „Umbenennen“; je Zeile Haken und änderbarer Titel.
 *  Umbenannt werden der Eintrag in der Akte und – wenn dieses Gerät sie geschrieben hat – die lesbare Kopie (Name und Titel in der PDF). */
import { useState } from "react";
import { Sparkles, X } from "lucide-react";
import { kopieNameVon, kopieOrdnerOeffnen, kopieUmbenennen } from "./lesbare-kopie";
import type { BenennenVorschlag } from "../stapel-werkzeug/ki-einordnen";

export function BesserBenennen({ vorschlaege, umbenennen, onClose }: {
  vorschlaege: BenennenVorschlag[];
  /** Titel in der Akte setzen; gibt die Zahl der geänderten zurück. */
  umbenennen: (liste: Array<{ id: string; titel: string }>) => Promise<number>;
  onClose: () => void;
}) {
  const [zeilen, setZeilen] = useState(() => vorschlaege.map((v) => ({ ...v, an: true })));
  const [arbeit, setArbeit] = useState(false);
  const [ergebnis, setErgebnis] = useState<{ akte: number; kopien: number; fehlen: number; fehler: string[] } | null>(null);
  const gewaehlt = zeilen.filter((z) => z.an && z.neu.trim() && z.neu.trim() !== z.alt);
  const los = async () => {
    setArbeit(true);
    const fehler: string[] = []; let akte = 0, kopien = 0, fehlen = 0;
    try { akte = await umbenennen(gewaehlt.map((z) => ({ id: z.docId, titel: z.neu.trim() }))); } catch (e) { fehler.push(e instanceof Error ? e.message : "Umbenennen nicht möglich."); }
    const mitKopie = gewaehlt.filter((z) => kopieNameVon(z.docId));
    if (akte && mitKopie.length) {
      const ordner = await kopieOrdnerOeffnen().catch(() => null);
      if (!ordner) fehler.push("Lesbare Kopien: der Ordner ist gerade nicht erreichbar – die Kopien behalten ihren alten Namen. In der Akte ist alles umbenannt.");
      else for (const z of mitKopie) {
        try { const r = await kopieUmbenennen(ordner, z.docId, { titel: z.neu.trim(), absender: z.absender || undefined, datum: z.datum }); if (r.stand === "umbenannt") kopien++; else fehlen++; }
        catch (e) { fehler.push(`Lesbare Kopie „${z.alt}“: ${e instanceof Error ? e.message : "nicht umbenannt"}`); }
      }
    }
    setErgebnis({ akte, kopien, fehlen, fehler }); setArbeit(false);
  };
  return <div className="modal-backdrop" role="presentation">
    <div className="modal besser-benennen" role="dialog" aria-modal="true" aria-labelledby="besser-benennen-titel" data-besser-benennen>
      <div className="modal-head"><h2 id="besser-benennen-titel"><Sparkles size={18} aria-hidden="true"/> Besser benennen</h2>
        <button className="icon-button" onClick={onClose} disabled={arbeit} aria-label="Fenster schließen" data-besser-benennen-zu><X/></button></div>
      {ergebnis ? <div className="besser-benennen-ergebnis" data-besser-benennen-ergebnis>
        <p><strong>{ergebnis.akte} {ergebnis.akte === 1 ? "Brief" : "Briefe"} umbenannt.</strong>{ergebnis.kopien ? ` ${ergebnis.kopien} lesbare ${ergebnis.kopien === 1 ? "Kopie" : "Kopien"} ebenso.` : ""}{ergebnis.fehlen ? ` ${ergebnis.fehlen} Kopie(n) nicht mehr im Ordner.` : ""}</p>
        {ergebnis.fehler.map((f) => <p className="form-error" key={f}>{f}</p>)}
        <div className="modal-actions"><button className="button" onClick={onClose}>Fertig</button></div>
      </div> : <>
        <p className="fine-print">Vorschlag von KI. Nichts ändert sich, bevor du „Umbenennen“ tippst.</p>
        <ul className="besser-benennen-liste">{zeilen.map((z, i) => <li key={z.docId} data-benennen-zeile={z.docId}>
          <input type="checkbox" checked={z.an} onChange={(e) => setZeilen((a) => a.map((x, k) => k === i ? { ...x, an: e.target.checked } : x))} aria-label={`„${z.alt}“ umbenennen`} data-benennen-an/>
          <div><small className="besser-benennen-alt" title={z.alt}>{z.alt}</small>
            <input value={z.neu} onChange={(e) => setZeilen((a) => a.map((x, k) => k === i ? { ...x, neu: e.target.value } : x))} aria-label="Neuer Titel" data-benennen-neu/></div>
        </li>)}</ul>
        <div className="modal-actions">
          <button className="button secondary" onClick={onClose} disabled={arbeit}>Abbrechen</button>
          <button className="button" onClick={() => void los()} disabled={arbeit || !gewaehlt.length} data-benennen-los>{arbeit ? "Wird umbenannt …" : `Umbenennen (${gewaehlt.length})`}</button>
        </div>
      </>}
    </div>
  </div>;
}
