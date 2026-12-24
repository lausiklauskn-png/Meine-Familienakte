/**
 * 2.28.131 (Klaus 20.12.2026 über HS5): Bibliothek › Auswahl › „Neu einordnen“. Sortier-Kern + Vorbilder aus den übrigen Unterlagen der Akte + Personen
 * der Akte (Rechnen: `neuEinordnenPlan` in lib/akte-vorbild.ts). Vorschläge je Unterlage und Feld mit Haken wie bei „✦ Mit KI bearbeiten“ (B10);
 * nichts ändert sich ohne „Übernehmen“. Danach „✓ n geändert · Rückgängig“.
 */
import { useMemo, useState } from "react";
import { sperrKnopf } from "./gesperrt";
import { FELD_WORT, type AkteFeld, type EinordnenVorschlag } from "../lib/akte-vorbild";

/** Fenstertitel für „Titel an das Schema anpassen“ (2.28.141) */
export const SCHEMA_FENSTER = "Titel an das Schema anpassen";
const schluessel = (v: EinordnenVorschlag) => `${v.id}|${v.feld}`;

export function NeuEinordnen<R>({ vorschlaege, anzahl, titel = "Neu einordnen", wertText = (_f, w) => w, uebernehmen, zurueck, onClose }: {
  vorschlaege: EinordnenVorschlag[]; anzahl: number; titel?: string;
  wertText?: (feld: AkteFeld | "titel", wert: string) => string;
  uebernehmen: (liste: EinordnenVorschlag[]) => Promise<{ n: number; rueck: R }>;
  zurueck: (rueck: R) => Promise<number>;
  onClose: () => void;
}) {
  const [wahl, setWahl] = useState<Set<string>>(() => new Set(vorschlaege.filter((v) => v.vorausgewaehlt).map(schluessel)));
  const [arbeit, setArbeit] = useState(false);
  const [ergebnis, setErgebnis] = useState<{ n: number; rueck: R } | null>(null);
  const [zurueckGenommen, setZurueckGenommen] = useState(false);
  const [fehler, setFehler] = useState("");
  const gruppen = useMemo(() => {
    const m = new Map<string, { titel: string; liste: EinordnenVorschlag[] }>();
    for (const v of vorschlaege) (m.get(v.id) || m.set(v.id, { titel: v.titel, liste: [] }).get(v.id)!).liste.push(v);
    return [...m.entries()];
  }, [vorschlaege]);
  const gewaehlt = vorschlaege.filter((v) => wahl.has(schluessel(v)));
  const alle = wahl.size === vorschlaege.length && vorschlaege.length > 0, teil = wahl.size > 0 && !alle;
  const los = async () => {
    setArbeit(true); setFehler("");
    try { setErgebnis(await uebernehmen(gewaehlt)); }
    catch (e) { setFehler(e instanceof Error ? e.message : "Nicht übernommen."); }
    finally { setArbeit(false); }
  };
  const rueck = async () => {
    if (!ergebnis) return; setArbeit(true); setFehler("");
    try { await zurueck(ergebnis.rueck); setZurueckGenommen(true); }
    catch (e) { setFehler(e instanceof Error ? e.message : "Nicht zurückgenommen."); }
    finally { setArbeit(false); }
  };
  return <div className="modal-backdrop" role="presentation">
    <section className="modal ki-mehrere neu-einordnen" role="dialog" aria-modal="true" aria-label={titel} data-neu-einordnen={titel}>
      <h2>{titel} <small>({anzahl} {anzahl === 1 ? "Unterlage" : "Unterlagen"})</small></h2>
      {!vorschlaege.length && !ergebnis && <p data-neu-einordnen-leer>{titel === "Neu einordnen" ? "Nichts zu ändern – Sortier-Kern und Vorbilder sagen dasselbe wie die Akte (ohne gelesenen Text bleibt eine Unterlage, wie sie ist)." : titel === SCHEMA_FENSTER ? "Nichts zu ändern – die Titel passen schon, oder Art, Absender und Datum fehlen noch." : "Nichts zu ändern – die gewählten Unterlagen haben diese Angaben schon."}</p>}
      {vorschlaege.length > 0 && !ergebnis && <>
        {/* Feste Regel „Alle-Haken“ */}
        <label className="vorbild-alle-haken"><input type="checkbox" checked={alle} aria-checked={teil ? "mixed" : alle ? "true" : "false"} ref={(el) => { if (el) el.indeterminate = teil; }}
          onChange={() => setWahl(alle ? new Set() : new Set(vorschlaege.map(schluessel)))} data-neu-einordnen-alle/>Alle ({wahl.size} gewählt)</label>
        {titel === SCHEMA_FENSTER && vorschlaege.some((v) => !v.vorausgewaehlt) && <p className="fine-print" data-schema-hinweis>Nicht angehakt: Titel, die du vielleicht selbst vergeben hast.</p>}
        <ul className="ki-mehrere-liste" data-neu-einordnen-liste>{gruppen.map(([id, g]) => <li key={id} data-neu-einordnen-zeile={id}>
          {titel !== SCHEMA_FENSTER && <strong title={g.titel}>{g.titel}</strong>}
          {g.liste.map((v) => <label key={v.feld} title={v.grund}><input type="checkbox" checked={wahl.has(schluessel(v))} onChange={() => setWahl((w) => { const n = new Set(w), k = schluessel(v); if (n.has(k)) n.delete(k); else n.add(k); return n; })} data-feld={v.feld}/>
            <span>{titel !== SCHEMA_FENSTER && `${FELD_WORT[v.feld]}: `}{v.alt && <><s>{wertText(v.feld, v.alt)}</s> → </>}{wertText(v.feld, v.neu)}{/^wie bestätigtes Dokument/.test(v.grund) && <span className="ki-marke" data-neu-einordnen-vorbild>Vorbild</span>}</span></label>)}
        </li>)}</ul>
      </>}
      {ergebnis && !zurueckGenommen && <p className="notiz-gespeichert" role="status" data-erledigt data-neu-einordnen-ergebnis>✓ {ergebnis.n} {ergebnis.n === 1 ? "Unterlage" : "Unterlagen"} geändert</p>}
      {zurueckGenommen && <p role="status" data-neu-einordnen-zurueck-fertig>Wie vorher – nichts geändert.</p>}
      {fehler && <p className="form-error" role="alert">{fehler}</p>}
      <div className="modal-actions">
        <button type="button" className="button secondary" onClick={onClose}>{ergebnis ? "Schließen" : "Abbrechen"}</button>
        {ergebnis && !zurueckGenommen && <button type="button" className="button secondary" aria-busy={arbeit || undefined} onClick={() => { if (!arbeit) void rueck(); }} data-neu-einordnen-rueckgaengig>Rückgängig</button>}
        {!ergebnis && vorschlaege.length > 0 && <button type="button" className="button primary" aria-busy={arbeit || undefined}
          {...sperrKnopf(!arbeit && !gewaehlt.length ? { grund: "Erst mindestens einen Vorschlag anhaken – dann übernehmen.", ziel: "[data-neu-einordnen] input[type=checkbox]" } : null, () => { if (!arbeit) void los(); })} data-neu-einordnen-uebernehmen>{arbeit ? "Wird übernommen …" : `Übernehmen (${gewaehlt.length})`}</button>}
      </div>
    </section>
  </div>;
}
