"use client";
// 2.28.143 (Klaus: man soll sehen, dass die App rechnet): dauert etwas länger als 0,3 s, dreht sich am Logo ein Ring mit kurzem Wort („Speichert …“, „Lädt …“) und der
// Mauszeiger wird zum Arbeitszeiger. Fester Platz im Kopf – es verdeckt nur Logo und Versionszeile und nimmt keinen Tipp an. Ein- und Ausblenden und das Drehen
// sind reine CSS-Animationen: sie laufen auch weiter, während die Seite selbst rechnet. Gemeldet wird über lib/arbeit.ts (arbeitBeginnt/mitArbeit).
import { useEffect, useState, useSyncExternalStore } from "react";
import { arbeitAbonnieren, arbeiten, ebenGetippt } from "../lib/arbeit";
import { vorgaenge } from "../lib/hintergrund";

export const ZEICHEN_AB_MS = 300;
/** Viele kurze Arbeiten hintereinander (Ablegen, Demo) gelten als eine: das Zeichen bleibt so lange noch stehen. Sonst ginge der Arbeitszeiger hundertfach an und aus,
 *  und jedes Mal rechnet der Browser die ganze Seite neu – auf langsamen Geräten doppelt so lang (Fund der Android-Probe). */
const NACHLAUF_MS = 240; // kürzer als ZEICHEN_AB_MS: eine einzelne kurze Arbeit blitzt nicht auf
export function Arbeitszeichen() {
  const liste = useSyncExternalStore(arbeitAbonnieren, arbeiten, arbeiten);
  // Regel „Fortschritt“: nie zwei Anzeigen für denselben Vorgang – steht schon eine Fortschrittszeile da (Übergabe, Demo, Sicherung), schweigt das Zeichen, außer der
  // Nutzer hat gerade selbst etwas angetippt. Spart auch das Drehen: ohne Grafikbeschleunigung kostete es bei Hunderten Schreibvorgängen ein Viertel der Zeit.
  const jetzt = liste.length && (ebenGetippt() || !vorgaenge().some((v) => !v.fertig && v.steuern !== "weiter")) ? liste[liste.length - 1].text : "";
  const [text, setText] = useState(jetzt), an = !!text;
  useEffect(() => { if (jetzt) { setText(jetzt); return; } const t = window.setTimeout(() => setText(""), NACHLAUF_MS); return () => window.clearTimeout(t); }, [jetzt]);
  useEffect(() => {
    if (!an) return;
    const t = window.setTimeout(() => { document.documentElement.dataset.arbeitet = ""; }, ZEICHEN_AB_MS);
    return () => { window.clearTimeout(t); delete document.documentElement.dataset.arbeitet; };
  }, [an]);
  return an ? <span className="arbeitszeichen" data-arbeitszeichen aria-hidden="true"><i/><b>{text}</b></span> : null;
}
