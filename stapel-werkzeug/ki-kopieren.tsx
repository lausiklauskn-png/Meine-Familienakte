/** Kopier-Weg für „Mit KI bearbeiten“, wenn kein direkter Weg (Schlüssel) da ist: der PSEUDONYMISIERTE Auftrag zum Kopieren in eine
 *  KI nach Wahl, die Antwort hier einfügen – übersetzt wird nur auf dem Gerät zurück. Sagt immer, warum dieser Weg (nie still). */
import { useState } from "react";
import { X } from "lucide-react";

export function KiKopierFenster({ titel, grund, auftrag, lesen, onClose }: { titel: string; grund: string; auftrag: string; lesen: (antwort: string) => number; onClose: () => void }) {
  const [antwort, setAntwort] = useState("");
  const [stand, setStand] = useState("");
  const kopieren = async () => { try { await navigator.clipboard.writeText(auftrag); setStand("Kopiert – jetzt in die KI einfügen."); } catch { setStand("Kopieren ging nicht – bitte den Text markieren und kopieren."); } };
  return <div className="modal-backdrop" role="presentation">
    <div className="modal stapel-ki-kopieren" role="dialog" aria-modal="true" aria-label={titel} data-ki-kopieren>
      <div className="modal-head"><h2>{titel}</h2><button className="icon-button" onClick={onClose} aria-label="Schließen" data-ki-kopieren-zu><X/></button></div>
      <p className="stapel-unterzeile" data-ki-kopieren-grund>{grund}</p>
      <label className="stapel-ki-feld"><span>1 Auftrag (Namen und Anschriften sind ersetzt, z. B. ⟦NAME-1⟧)</span>
        <textarea readOnly value={auftrag} rows={6} data-ki-kopier-auftrag/></label>
      <div className="button-row"><button type="button" className="button secondary" onClick={() => void kopieren()} data-ki-kopier-knopf>Kopieren</button></div>
      <label className="stapel-ki-feld"><span>2 Antwort der KI hier einfügen</span>
        <textarea value={antwort} onChange={(e) => setAntwort(e.target.value)} rows={5} data-ki-kopier-antwort/></label>
      {stand && <p className="stapel-unterzeile" role="status" data-ki-kopieren-stand>{stand}</p>}
      <div className="modal-actions"><button type="button" className="button primary" disabled={!antwort.trim()} onClick={() => { const n = lesen(antwort); if (n) onClose(); else setStand("In der Antwort war nichts Lesbares – bitte die ganze Antwort (mit [ … ]) einfügen."); }} data-ki-kopier-uebernehmen>Übernehmen</button></div>
    </div>
  </div>;
}
