/** Einstellungen › Texterkennung (Hauptsitzung 09.12.2026, Lesekern aus Workflow PDF Pro): „Genau“ (PaddleOCR) oder „Schnell“ (Tesseract).
 *  Ab Werk überall „Schnell“ (ohne Seiten-Isolation rechnet Genau mit einem Faden, ≈ 4× so lang). Erklärung nur hinter ⓘ. */
import { useEffect, useState } from "react";
import { FileText, ScanText } from "lucide-react";
import { InfoPopover } from "./ui-controls";
import { genauAusgefallen, leserVorgabe, leserWaehlen, leserWahl, type Leser } from "./lesekern";
import { STAPEL_TEXT_NUTZEN_EREIGNIS, stapelTextNutzen, stapelTextNutzenWaehlen } from "./stapel-namen";

const TEXT_HILFE = "PDF mit Text\n• „Alles automatisch verarbeiten“ liest erst „Schnell“ und schlecht gelesene Seiten „Genau“ – unabhängig von „Genau/Schnell“ oben.\n• Viele Scanner speichern eine „durchsuchbare PDF“ mit eigener Texterkennung.\n• Vorhandenen Text nutzen (ab Werk): die Akte prüft je Seite, ob der Text aus echten Wörtern besteht – dann liest sie diese Seite nicht noch einmal.\n• Taugt der Text einer Seite nicht (oder fehlt er), liest die Akte nur diese Seite selbst.\n• Immer selbst lesen: jede Seite mit der eigenen Texterkennung (dauert länger).";

export const TEXTERKENNUNG_HILFE = "Texterkennung\n• „Alles automatisch verarbeiten“ liest erst „Schnell“ und schlecht gelesene Seiten „Genau“ – unabhängig von dieser Wahl.\n• Genau (PaddleOCR) liest fast fehlerfrei, braucht aber etwa viermal so lange.\n• Schnell (Tesseract) ist der bisherige Leser – ab Werk.\n• Vorher wird jede Seite geputzt; dein gespeichertes Bild bleibt unverändert. Alles auf dem Gerät, ohne Netz.\n• Lizenzen: PaddleOCR-Modelle (Apache-2.0), ONNX Runtime Web (MIT), Tesseract (Apache-2.0); Texte im Ordner lesekern/ der App.";

export function TexterkennungKarte() {
  const [w, setW] = useState<Leser>(() => leserWahl());
  const [aus, setAus] = useState(genauAusgefallen);
  useEffect(() => { const neu = () => { setW(leserWahl()); setAus(genauAusgefallen()); }; window.addEventListener("familienakte:texterkennung", neu); return () => window.removeEventListener("familienakte:texterkennung", neu); }, []);
  const vorgabe = leserVorgabe();
  const [text, setText] = useState(() => stapelTextNutzen());
  const textWaehlen = (an: boolean) => { stapelTextNutzenWaehlen(an); setText(an); };
  // 2.28.124: Wahl kann auch aus dem Organizer kommen (DO_RAHMEN.textNutzen.waehlen) – Karte folgt
  useEffect(() => { const neu = () => setText(stapelTextNutzen()); window.addEventListener(STAPEL_TEXT_NUTZEN_EREIGNIS, neu); return () => window.removeEventListener(STAPEL_TEXT_NUTZEN_EREIGNIS, neu); }, []);
  // Oberfläche 119 d (Klaus 14.12.2026): Titelzeile schlicht (Symbol links, ⓘ dahinter), die Wahl als kompakter Umschalter in derselben Zeile.
  // „PaddleOCR“/„Tesseract“ stehen im Tooltip und hinter ⓘ – der Knopf sagt, was er tut.
  return <><section className="card texterkennung-karte" data-texterkennung-karte>
    <div className="titel-mit-wahl">
      <span className="ui-heading-help"><h2><ScanText size={18} aria-hidden="true"/> Texterkennung</h2><InfoPopover label="Texterkennung erklären" text={TEXTERKENNUNG_HILFE}/></span>
      <div className="umschalter" role="radiogroup" aria-label="Texterkennung" data-texterkennung-wahl>
        {([["genau", "Genau", "PaddleOCR"], ["schnell", "Schnell", "Tesseract"]] as const).map(([wert, text, technik]) =>
          <label key={wert} className={w === wert ? "aktiv" : ""} title={`${text} (${technik})${wert === vorgabe ? " · ab Werk" : ""}`}>
            <input type="radio" name="texterkennung" value={wert} checked={w === wert} onChange={() => { leserWaehlen(wert); setW(wert); }} data-texterkennung={wert}/>
            <span>{text}</span></label>)}
      </div>
    </div>
    {aus && w === "genau" && <p className="texterkennung-ausfall" role="status" data-genau-ausfall>„Genau“ antwortet nicht. Bis zum Neustart der App liest „Schnell“.</p>}
  </section>
  {/* 2.28.120 Punkt 2: vorhandene Textschicht (z. B. „durchsuchbare PDF“ des Scanners) nutzen oder immer selbst lesen – eigene flache Karte
      (die Karte „Texterkennung“ bleibt eine Zeile, Oberfläche 119 d) */}
  <section className="card texterkennung-karte texterkennung-text-karte" data-texterkennung-text-karte>
    <div className="titel-mit-wahl">
      <span className="ui-heading-help"><h2><FileText size={18} aria-hidden="true"/> PDF mit Text</h2><InfoPopover label="PDF mit Text erklären" text={TEXT_HILFE}/></span>
      <div className="umschalter" role="radiogroup" aria-label="PDF mit Text" data-texterkennung-text>
        {([[true, "Vorhandenen Text nutzen", "Vorhandenen nutzen"], [false, "Immer selbst lesen", "Selbst lesen"]] as const).map(([wert, lang, kurz]) =>
          <label key={String(wert)} className={text === wert ? "aktiv" : ""} title={`${lang}${wert ? " · ab Werk" : ""}`}>
            <input type="radio" name="texterkennung-text" checked={text === wert} onChange={() => textWaehlen(wert)} data-texterkennung-text-wahl={wert ? "nutzen" : "selbst"}/>
            <span className="lang">{lang}</span><span className="kurz">{kurz}</span></label>)}
      </div>
    </div>
  </section></>;
}
