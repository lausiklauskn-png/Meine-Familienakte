/**
 * 2.28.131 (Klaus 20.12.2026 über HS5): EINE Zeile nach einer Korrektur in der Bibliothek –
 * „Auch 11 weitere Unterlagen mit derselben Kontonummer …3000 ändern? [Alle ändern] [Einzeln ansehen]“. Nie still: nichts ändert sich ohne Tipp.
 * Danach „✓ n geändert · Rückgängig“. Rechnen tut `lib/akte-vorbild.ts` (Regeln des Sortier-Kerns), speichern die Akte (`dokumenteFelderSetzen`).
 */
import { useState } from "react";
import { X } from "lucide-react";
import { sperrKnopf } from "./gesperrt";
import { FELD_WORT, planSatz, type AkteFeld, type VorbildPlan } from "../lib/akte-vorbild.ts";

export type VorbildZeileProps<R> = {
  plan: VorbildPlan;
  /** Anzeige eines Werts (Person: Name statt Kennung) */
  wertText?: (feld: AkteFeld | "titel", wert: string) => string;
  uebernehmen: (ids: string[]) => Promise<{ n: number; rueck: R }>;
  zurueck: (rueck: R) => Promise<number>;
  onFertig: () => void;
  /** eigener Satz und Knopftext (Steckbrief: „n Unterlagen könnten zu … gehören – prüfen?“) */
  satz?: string; alleText?: string;
};

export function VorbildZeile<R>({ plan, wertText = (_f, w) => w, uebernehmen, zurueck, onFertig, satz, alleText = "Alle ändern" }: VorbildZeileProps<R>) {
  const [stand, setStand] = useState<"frage" | "einzeln" | "fertig" | "zurueck">("frage");
  const [wahl, setWahl] = useState<Set<string>>(() => new Set(plan.vorschlaege.map((v) => v.id)));
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [ergebnis, setErgebnis] = useState<{ n: number; rueck: R } | null>(null);
  const neu = wertText(plan.feld, plan.wert);
  const titel = `${FELD_WORT[plan.feld]} → „${neu}“`;
  const los = async (ids: string[]) => {
    setLaeuft(true); setFehler(null);
    try { setErgebnis(await uebernehmen(ids)); setStand("fertig"); }
    catch (e) { setFehler(e instanceof Error ? e.message : "Nicht gespeichert."); }
    finally { setLaeuft(false); }
  };
  const rueckgaengig = async () => {
    if (!ergebnis) return; setLaeuft(true); setFehler(null);
    try { await zurueck(ergebnis.rueck); setStand("zurueck"); }
    catch (e) { setFehler(e instanceof Error ? e.message : "Nicht zurückgenommen."); }
    finally { setLaeuft(false); }
  };
  const schliessen = <button type="button" className="icon-button" aria-label="Schließen" title="Schließen" onClick={onFertig} data-vorbild-schliessen><X size={16}/></button>;
  return <div className="vorbild-zeile" data-vorbild-zeile data-stand={stand} data-feld={plan.feld}>
    {stand === "frage" && <div className="vorbild-reihe">
      <span className="vorbild-satz frage" title={titel} data-vorbild-satz>{satz || planSatz(plan)}</span>
      <button type="button" className="button primary" aria-busy={laeuft || undefined} onClick={() => { if (!laeuft) void los(plan.vorschlaege.map((v) => v.id)); }} data-vorbild-alle>{alleText}</button>
      <button type="button" className="button secondary" onClick={() => { if (!laeuft) setStand("einzeln"); }} data-vorbild-einzeln>Einzeln ansehen</button>
      <button type="button" className="icon-button" aria-label="Nicht ändern" title="Nicht ändern" onClick={onFertig} data-vorbild-nein><X size={16}/></button>
    </div>}
    {stand === "einzeln" && <>
      {/* Feste Regel „Alle-Haken“: EIN Haken oben – Tipp alle an, noch einmal alle aus, Teilauswahl = Strich */}
      <div className="vorbild-reihe">
        <label className="vorbild-alle-haken"><input type="checkbox" checked={wahl.size === plan.vorschlaege.length} aria-checked={wahl.size && wahl.size < plan.vorschlaege.length ? "mixed" : wahl.size ? "true" : "false"}
          ref={(el) => { if (el) el.indeterminate = wahl.size > 0 && wahl.size < plan.vorschlaege.length; }}
          onChange={() => setWahl(wahl.size === plan.vorschlaege.length ? new Set() : new Set(plan.vorschlaege.map((v) => v.id)))} data-vorbild-alle-haken/>Alle ({wahl.size} gewählt)</label>
        <span className="vorbild-satz" title={titel}>{titel}</span></div>
      <ul className="vorbild-liste" data-vorbild-liste>{plan.vorschlaege.map((v) => <li key={v.id} data-vorbild-eintrag={v.id}>
        <label><input type="checkbox" checked={wahl.has(v.id)} onChange={() => setWahl((w) => { const n = new Set(w); if (n.has(v.id)) n.delete(v.id); else n.add(v.id); return n; })} data-vorbild-haken/>
          <span className="vorbild-titel" title={v.titel}>{v.titel}</span>
          <span className="vorbild-alt" title={`${v.alt ? wertText(plan.feld, v.alt) : "–"} → ${wertText(plan.feld, v.neu)} · ${v.grund}`}>{plan.feld === "titel" ? wertText(plan.feld, v.neu) : <>{v.alt ? wertText(plan.feld, v.alt) : "–"} → {neu}</>}</span></label>
      </li>)}</ul>
      <div className="vorbild-reihe">
        <button type="button" className="button secondary" onClick={() => { if (!laeuft) setStand("frage"); }}>Zurück</button>
        <button type="button" className="button primary" aria-busy={laeuft || undefined}
          {...sperrKnopf(!wahl.size ? { grund: "Erst mindestens eine Unterlage anhaken – dann übernehmen.", ziel: "[data-vorbild-haken]" } : null, () => { if (!laeuft) void los([...wahl]); })} data-vorbild-uebernehmen>Übernehmen ({wahl.size})</button>
      </div>
    </>}
    {stand === "fertig" && ergebnis && <div className="vorbild-reihe">
      <span className="notiz-gespeichert" role="status" data-erledigt data-vorbild-fertig>✓ {ergebnis.n} {ergebnis.n === 1 ? "Unterlage" : "Unterlagen"} geändert</span>
      <button type="button" className="button secondary" aria-busy={laeuft || undefined} onClick={() => { if (!laeuft) void rueckgaengig(); }} data-vorbild-zurueck>Rückgängig</button>
      {schliessen}
    </div>}
    {stand === "zurueck" && <div className="vorbild-reihe"><span role="status" data-vorbild-zurueckgenommen>Wie vorher – nichts mitgeändert.</span>{schliessen}</div>}
    {fehler && <p className="form-error" role="alert">{fehler}</p>}
  </div>;
}
