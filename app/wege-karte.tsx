import { useState } from "react";
import { dateiTeilen } from "./teilen";
import { auswerten, berichteLesen, berichtDatei, berichtStand, SCHWELLEN, expertenAn, expertenSetzen, messungBis, messungEin, messungAus, puffer, pufferLeeren, TAGE_MESSUNG } from "./wege-messung";

/** Ganz unten in den Einstellungen: Expertenmodus (mit Rückfrage), darunter nur dort „Wege mitmessen“ und der Wege-Bericht. */
export function WegeKarte() {
  const [, neu] = useState(0); const nochmal = () => neu((n) => n + 1);
  const [frage, setFrage] = useState(false); const [meldung, setMeldung] = useState("");
  const experte = expertenAn(); const bis = messungBis();
  const umschalten = (an: boolean) => { expertenSetzen(an); window.location.reload(); };
  return <section className="card" data-experten-karte>
    <h2 className="einstellungen-gruppe">Für Fortgeschrittene</h2>
    <label className="schalter-zeile"><input type="checkbox" checked={experte} data-experten-schalter onChange={(e) => { if (e.target.checked) setFrage(true); else umschalten(false); }}/> <span>Expertenmodus</span></label>
    {frage && !experte && <p role="alertdialog" data-experten-frage>Der Expertenmodus zeigt Werkzeuge für die Entwicklung (z. B. „Bestand prüfen“). Die App lädt dabei neu. Einschalten?
      <span className="knopf-reihe"> <button type="button" className="button" data-experten-ja onClick={() => umschalten(true)}>Ja, einschalten</button> <button type="button" className="button secondary" onClick={() => setFrage(false)}>Abbrechen</button></span></p>}
    {experte && <div data-wege-karte>
      <label className="schalter-zeile"><input type="checkbox" checked={!!bis} data-wege-schalter onChange={(e) => { if (e.target.checked) messungEin(); else messungAus(); nochmal(); }}/> <span>Wege mitmessen</span></label>
      <p><small>Zählt auf diesem Gerät nur Seiten, Knöpfe und Zeiten – nie Inhalte, Namen oder Dateinamen. Nichts geht ins Netz. {bis ? `Endet von selbst am ${new Date(bis).toLocaleDateString("de-DE")}.` : `Ab Werk aus; endet nach ${TAGE_MESSUNG} Tagen von selbst.`}</small></p>
      <WegeBericht onMeldung={setMeldung} neu={nochmal}/>
      {meldung && <p role="status" data-wege-meldung>{meldung}</p>}
    </div>}
  </section>;
}

function WegeBericht({ onMeldung, neu }: { onMeldung: (t: string) => void; neu: () => void }) {
  const a = auswerten(puffer());
  const liste = (titel: string, zeilen: string[], leer: string) => <><h3>{titel}</h3>{zeilen.length ? <ul>{zeilen.map((z, i) => <li key={i}>{z}</li>)}</ul> : <p><small>{leer}</small></p>}</>;
  return <div data-wege-bericht>
    <h3>Wege-Bericht</h3>
    <Stand/>
    <p><small>{a.anzahl} Einträge in den letzten 30 Tagen.</small></p>
    {liste("Häufigste Wege", a.haeufig.map((h) => `${h.k} (${h.s}): ${h.n}×`), "Noch nichts gemessen.")}
    {liste("Wege mit vielen Schritten", a.lange.map((l) => `${l.von} → ${l.zu}: bis ${l.maxSchritte} Schritte, im Mittel ${l.mittel} (${l.n}×)`), "Keine langen Wege.")}
    {liste("Hin und her zwischen Seiten", a.hinUndHer.map((h) => `${h.a} ⇄ ${h.b}: ${h.n}×`), "Kein Hin und Her.")}
    {liste("Wiederholte Fehlschläge", a.fehlschlaege.map((f) => `${f.art === "fehler" ? "Fehler" : f.art === "abbruch" ? "Abbruch" : "Wiederholung"} ${f.k}: ${f.n}×`), "Keine.")}
    <span className="knopf-reihe">
      <button type="button" className="button secondary" data-wege-teilen disabled={!a.anzahl} onClick={async () => { try { const r = await dateiTeilen(berichtDatei()); onMeldung(r === "abgebrochen" ? "" : r === "geteilt" ? "Bericht wurde an die gewählte App gegeben." : "Bericht wurde heruntergeladen."); } catch { onMeldung("Der Bericht konnte nicht geteilt werden."); } }}>Bericht teilen</button>
      <button type="button" className="button secondary" data-wege-leeren disabled={!a.anzahl} onClick={() => { pufferLeeren(); onMeldung("Gemessene Wege gelöscht."); neu(); }}>Messdaten löschen</button>
    </span>
  </div>;
}

function Stand() {
  const bis = messungBis(); const st = berichtStand(puffer(), bis ? bis - TAGE_MESSUNG * 86400000 : null); const b = berichteLesen().slice(-1)[0];
  return <div data-wege-stand>
    <p><small>{st.bereit || b ? "Genug Daten für einen aussagekräftigen Bericht." : `Noch nicht aussagekräftig: ${st.tage}/${SCHWELLEN.tageSeitStart} Tage · ${st.benutzteTage}/${SCHWELLEN.benutzteTage} Tage benutzt · ${st.klicks}/${SCHWELLEN.klicks} Klicks · ${st.ziele}/${SCHWELLEN.ziele} Ziele.`}</small></p>
    {b && <><p data-wege-ampel={b.ampel}><strong>{b.ampel === "gruen" ? "Unauffällig" : "Verbesserungsvorschläge"}</strong> <small>(Bericht {b.nr}, {new Date(b.t).toLocaleDateString("de-DE")})</small></p>{b.vorschlaege.length > 0 && <ul>{b.vorschlaege.map((x, i) => <li key={i}>{x}</li>)}</ul>}</>}
  </div>;
}
