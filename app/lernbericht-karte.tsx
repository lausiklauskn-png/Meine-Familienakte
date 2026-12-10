"use client";
// Hilfe › App verbessern (HS2 10.12.2026): ein schlanker Knopf „Lernbericht erstellen“; erst danach der Bericht mit „Kopieren“,
// „Als Datei teilen“ und „Zurücksetzen“. Nur Zählwerte (lib/lernbericht.ts säubert), Erklärung hinter ⓘ. Nichts geht von selbst hinaus.
import { useState } from "react";
import { Check, ClipboardCopy, FileText, Lightbulb, RotateCcw, Share2 } from "lucide-react";
import { lernberichtText } from "../lib/lernbericht.ts";
import { lernWerte, lernZuruecksetzen } from "./lern-zaehler";
import { dateiTeilen, teilenText } from "./teilen";
import { InfoPopover } from "./ui-controls";

export const LERNBERICHT_HILFE = "Was steht im Lernbericht?\n• Nur Zählwerte dieses Geräts: wie oft die Texterkennung lief, wie oft beim Stapeltrennen etwas korrigiert wurde, welche Seiten du öffnest.\n• Keine Texte, keine Namen, keine Dateinamen, nichts aus deinen Unterlagen.\n• Er geht nur hinaus, wenn du ihn kopierst oder teilst – zum Beispiel an die Entwicklung, damit die App besser erkennt und sortiert.\n• „Zurücksetzen“ setzt alle Zählwerte auf null; die Akte bleibt unverändert.";

const heute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

export function LernberichtKarte({ fassung }: { fassung: string }) {
  const [bericht, setBericht] = useState<string | null>(null);
  const [kopiert, setKopiert] = useState(false);
  const [meldung, setMeldung] = useState("");
  const erstellen = () => { setBericht(lernberichtText({ app: "Familienakte", fassung, erstellt: heute(), werte: lernWerte() })); setMeldung(""); setKopiert(false); };
  const kopieren = async () => {
    if (!bericht) return;
    try { await navigator.clipboard.writeText(bericht); setKopiert(true); setMeldung(""); window.setTimeout(() => setKopiert(false), 2500); }
    catch { setMeldung("Kopieren ging nicht – bitte den Bericht markieren und kopieren."); }
  };
  const teilen = async () => {
    if (!bericht) return;
    const name = `Lernbericht-Familienakte-${heute()}.txt`;
    try { const r = await dateiTeilen(new File([bericht], name, { type: "text/plain" })); setMeldung(r === "abgebrochen" ? "" : teilenText(r, name)); }
    catch { setMeldung("Teilen ging nicht."); }
  };
  const zuruecksetzen = () => { lernZuruecksetzen(); erstellen(); setMeldung("Alle Zählwerte stehen wieder auf null."); };
  return <details className="wo-liegt-was" data-app-verbessern><summary><Lightbulb/> App verbessern</summary><div className="lernbericht" data-lernbericht>
    <div className="lernbericht-kopf">
      <button type="button" className="button secondary" onClick={erstellen} data-lernbericht-erstellen><FileText size={16} aria-hidden="true"/>{bericht ? "Neu erstellen" : "Lernbericht erstellen"}</button>
      <InfoPopover label="Lernbericht erklären" text={LERNBERICHT_HILFE}/>
    </div>
    {bericht && <>
      <pre className="lernbericht-text" data-lernbericht-text>{bericht}</pre>
      <div className="button-row">
        <button type="button" className="button secondary symbol-handy" onClick={() => void kopieren()} data-lernbericht-kopieren aria-label={kopiert ? "Kopiert" : "Kopieren"} title={kopiert ? "Kopiert" : "Kopieren"}>{kopiert ? <Check size={16} aria-hidden="true"/> : <ClipboardCopy size={16} aria-hidden="true"/>}<span className="knopf-wort">{kopiert ? "Kopiert" : "Kopieren"}</span></button>
        <button type="button" className="button secondary symbol-handy" onClick={() => void teilen()} data-lernbericht-teilen aria-label="Als Datei teilen" title="Als Datei teilen"><Share2 size={16} aria-hidden="true"/><span className="knopf-wort">Als Datei teilen</span></button>
        <button type="button" className="button secondary symbol-handy" onClick={zuruecksetzen} data-lernbericht-zuruecksetzen aria-label="Zurücksetzen" title="Zurücksetzen"><RotateCcw size={16} aria-hidden="true"/><span className="knopf-wort">Zurücksetzen</span></button>
      </div>
    </>}
    {meldung && <small role="status" data-lernbericht-meldung>{meldung}</small>}
  </div></details>;
}
