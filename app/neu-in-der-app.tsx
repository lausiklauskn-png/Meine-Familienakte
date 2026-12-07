import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { version as APP_FASSUNG } from "../package.json";
import { FASSUNGEN, grundlegendSeit } from "../lib/fassungen";
import { KastenReihe } from "./hilfe-bilder";

/**
 * Plan HS 07.12.2026 (S1, Klaus): Versionshistorie und „Was gibt’s Neues?“ im Menü entfallen. Neues der App steht in der Hilfe unter
 * „Neu in der App“; ein Fähnchen „Neu“ an der Versionszeile erscheint nach einem Update nur, wenn eine der neuen Fassungen in
 * lib/fassungen.ts als `grundlegend` markiert ist. Ein Tipp öffnet das Hilfe-Thema und das Fähnchen geht weg.
 * Merker je Gerät: zuletzt gesehene Fassung. Beim ersten Start mit diesem Stand wird nur gemerkt, kein Fähnchen.
 */
export const FASSUNG_GESEHEN = "familienakte-fassung-gesehen-v1";
export const NEU_IN_DER_APP_ZIEL = '[data-hilfe-thema="neu-in-der-app"]';

function gesehenLesen(): string | null { try { return localStorage.getItem(FASSUNG_GESEHEN); } catch { return APP_FASSUNG; } }
function gesehenMerken() { try { localStorage.setItem(FASSUNG_GESEHEN, APP_FASSUNG); } catch { /* ohne Speicher kein Fähnchen */ } }

/** Fähnchen „Neu“ an der Versionszeile (neben „Update verfügbar“). */
export function NeuFahne({ onOeffnen }: { onOeffnen: () => void }) {
  const [neu, setNeu] = useState(0);
  useEffect(() => {
    const gesehen = gesehenLesen();
    if (!gesehen) { gesehenMerken(); return; }
    if (gesehen === APP_FASSUNG) return;
    const grundlegend = grundlegendSeit(gesehen, APP_FASSUNG);
    if (grundlegend.length) setNeu(grundlegend.length); else gesehenMerken();
  }, []);
  if (!neu) return null;
  const titel = "Neu in der App – antippen zum Ansehen";
  const tippen = (event: React.SyntheticEvent) => { event.preventDefault(); event.stopPropagation(); gesehenMerken(); setNeu(0); onOeffnen(); };
  // Liegt im Markenknopf (wie das Update-Fähnchen): Element mit Rolle statt verschachteltem <button>.
  return <span className="update-fahne neu-fahne" role="button" tabIndex={0} title={titel} aria-label={titel} data-neu-fahne
    onClick={tippen} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") tippen(event); }}>Neu</span>;
}

/** Hilfe-Thema „Neu in der App“: die ausgegebenen Fassungen, grundlegend Neues hervorgehoben. */
export function NeuInDerApp() {
  const [alle, setAlle] = useState(false);
  const liste = alle ? FASSUNGEN : FASSUNGEN.slice(0, 6);
  return <details className="hilfe-thema" data-hilfe-thema="neu-in-der-app">
    <summary><Sparkles/> Neu in der App</summary>
    <div>
      <p className="hilfe-weg">Diese Fassung: {APP_FASSUNG}. Neueste oben.</p>
      <KastenReihe label="Die letzten Fassungen" knoten={FASSUNGEN.slice(0, 3).map((f) => ({ titel: f.fassung, unter: `${f.datum}${f.grundlegend ? " · grundlegend neu" : ""}`, art: f.grundlegend ? "hervor" as const : undefined }))}/>
      <ul className="fassungen-liste neu-in-der-app" data-neu-in-der-app>
        {liste.map((f) => <li key={f.fassung} data-fassung={f.fassung} data-grundlegend={f.grundlegend ? "ja" : undefined}>
          <strong>{f.fassung}</strong> <small>{f.datum}{f.grundlegend ? " · grundlegend neu" : ""}</small><span>{f.inhalt}</span>
        </li>)}
      </ul>
      {FASSUNGEN.length > liste.length && <button type="button" className="button secondary" onClick={() => setAlle(true)}>Alle {FASSUNGEN.length} Fassungen zeigen</button>}
    </div>
  </details>;
}
