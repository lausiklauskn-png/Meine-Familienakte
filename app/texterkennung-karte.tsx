/** Einstellungen › Texterkennung (Hauptsitzung 09.12.2026, Lesekern aus Workflow PDF Pro): „Genau“ (PaddleOCR) oder „Schnell“ (Tesseract).
 *  Ab Werk überall „Schnell“ (ohne Seiten-Isolation rechnet Genau mit einem Faden, ≈ 4× so lang). Erklärung nur hinter ⓘ. */
import { useEffect, useState } from "react";
import { ScanText } from "lucide-react";
import { InfoPopover } from "./ui-controls";
import { leserVorgabe, leserWaehlen, leserWahl, type Leser } from "./lesekern";

export const TEXTERKENNUNG_HILFE = "Texterkennung\n• Genau liest fast fehlerfrei, braucht aber etwa viermal so lange.\n• Schnell ist der bisherige Leser – ab Werk.\n• Vorher wird jede Seite geputzt; dein gespeichertes Bild bleibt unverändert. Alles auf dem Gerät, ohne Netz.\n• Lizenzen: PaddleOCR-Modelle (Apache-2.0), ONNX Runtime Web (MIT), Tesseract (Apache-2.0); Texte im Ordner lesekern/ der App.";

export function TexterkennungKarte() {
  const [w, setW] = useState<Leser>(() => leserWahl());
  useEffect(() => { const neu = () => setW(leserWahl()); window.addEventListener("familienakte:texterkennung", neu); return () => window.removeEventListener("familienakte:texterkennung", neu); }, []);
  const vorgabe = leserVorgabe();
  return <section className="card texterkennung-karte" data-texterkennung-karte>
    <span className="ui-heading-help"><h2><ScanText size={18} aria-hidden="true"/> Texterkennung</h2><InfoPopover label="Texterkennung erklären" text={TEXTERKENNUNG_HILFE}/></span>
    <div className="texterkennung-wahl" role="radiogroup" aria-label="Texterkennung">
      {([["genau", "Genau (PaddleOCR)"], ["schnell", "Schnell (Tesseract)"]] as const).map(([wert, text]) =>
        <label key={wert} className="check-row"><input type="radio" name="texterkennung" value={wert} checked={w === wert} onChange={() => { leserWaehlen(wert); setW(wert); }} data-texterkennung={wert}/>
          <span>{text}{wert === vorgabe && <small className="fine-print"> · ab Werk</small>}</span></label>)}
    </div>
  </section>;
}
