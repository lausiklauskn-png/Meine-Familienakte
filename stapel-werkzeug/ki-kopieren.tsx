/** Kopier-Weg für „Mit KI bearbeiten“, wenn kein direkter Weg (Schlüssel) da ist: der PSEUDONYMISIERTE Auftrag zum Kopieren in eine
 *  KI nach Wahl, die Antwort hier einfügen – übersetzt wird nur auf dem Gerät zurück. Sagt immer, warum dieser Weg (nie still).
 *  Große Mengen (Paket 119 Punkt 7): mehrere Aufträge nacheinander mit Zählung „Auftrag 3 von 8“; jede eingefügte Antwort gilt sofort
 *  (schließen mittendrin verliert die fertigen nicht). */
import { useState } from "react";
import { X } from "lucide-react";

/** `kennungen`: „T1 = Dateiname“ – nur auf dem Gerät gezeigt, damit Rückfragen der KI („Was ist T4?“) zuzuordnen sind. */
export type KopierSchritt = { auftrag: string; lesen: (antwort: string) => number; kennungen?: Array<{ k: string; name: string }> };

export function KiKopierFenster({ titel, grund, auftraege: alleAuftraege, onClose, darfHinaus }: { titel: string; grund: string; auftraege: KopierSchritt[]; onClose: () => void; /** Rückfrage der App, bevor ein Auftrag kopiert wird (z. B. Text in einer anderen Sprache); ein Text = Grund, warum nicht */ darfHinaus?: (auftrag: string) => Promise<string | null> }) {
  // F4 (Runde 7): nie einen leeren Auftrag zum Kopieren anbieten
  const auftraege = (globalThis as { __leerAuftragAlt?: boolean }).__leerAuftragAlt ? alleAuftraege : alleAuftraege.filter((x) => x.auftrag.trim());
  const [k, setK] = useState(0);
  const [antwort, setAntwort] = useState("");
  const [stand, setStand] = useState("");
  const jetzt = auftraege[k];
  const n = auftraege.length;
  const kopieren = async () => { const nein = await darfHinaus?.(jetzt.auftrag); if (nein) { setStand(nein); return; } try { await navigator.clipboard.writeText(jetzt.auftrag); setStand("Kopiert – jetzt in die KI einfügen."); } catch { setStand("Kopieren ging nicht – bitte den Text markieren und kopieren."); } };
  const uebernehmen = () => {
    const z = jetzt.lesen(antwort);
    if (!z) { setStand("In der Antwort war nichts Lesbares – bitte die ganze Antwort (mit [ … ]) einfügen."); return; }
    if (k + 1 >= n) { onClose(); return; }
    setK(k + 1); setAntwort(""); setStand(`Auftrag ${k + 1} übernommen – weiter mit Auftrag ${k + 2} von ${n}.`);
  };
  if (!jetzt) return null;
  return <div className="modal-backdrop" role="presentation">
    <div className="modal stapel-ki-kopieren" role="dialog" aria-modal="true" aria-label={titel} data-ki-kopieren>
      <div className="modal-head"><h2>{titel}{n > 1 && <small data-ki-kopieren-zaehler={`${k + 1}/${n}`}> · Auftrag {k + 1} von {n}</small>}</h2><button className="icon-button" onClick={onClose} aria-label="Schließen" data-ki-kopieren-zu><X/></button></div>
      <p className="stapel-unterzeile" data-ki-kopieren-grund>{grund}</p>
      <label className="stapel-ki-feld"><span>1 Auftrag (Namen und Anschriften sind ersetzt, z. B. ⟦NAME-1⟧)</span>
        <textarea readOnly value={jetzt.auftrag} rows={6} data-ki-kopier-auftrag/></label>
      <div className="button-row"><button type="button" className="button secondary" onClick={() => void kopieren()} data-ki-kopier-knopf>Kopieren</button></div>
      {jetzt.kennungen && jetzt.kennungen.length > 0 && !(globalThis as { __kennungenAlt?: boolean }).__kennungenAlt && <details className="stapel-ki-kennungen" data-ki-kennungen={jetzt.kennungen.length}>
        <summary>Kennungen ({jetzt.kennungen.length})</summary>
        <ul>{jetzt.kennungen.map((x) => <li key={x.k} data-ki-kennung={x.k}><strong>{x.k}</strong> <span title={x.name}>{x.name}</span></li>)}</ul>
        <small>Nur hier auf dem Gerät – die KI sieht nur die Kennungen.</small>
      </details>}
      <label className="stapel-ki-feld"><span>2 Antwort der KI hier einfügen</span>
        <textarea value={antwort} onChange={(e) => setAntwort(e.target.value)} rows={5} data-ki-kopier-antwort/></label>
      {stand && <p className="stapel-unterzeile" role="status" data-ki-kopieren-stand>{stand}</p>}
      <div className="modal-actions"><button type="button" className="button primary knopf-haupt" disabled={!antwort.trim()} onClick={uebernehmen} data-ki-kopier-uebernehmen>{k + 1 < n ? "Übernehmen – weiter" : "Übernehmen"}</button></div>
    </div>
  </div>;
}
