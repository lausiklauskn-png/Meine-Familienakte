"use client";
// 2.28.143 (Klaus: man soll sehen, dass die App rechnet): dauert etwas länger als 0,3 s, dreht sich am Logo ein Ring mit kurzem Wort („Speichert …“, „Lädt …“) und der
// Mauszeiger wird zum Arbeitszeiger. Fester Platz im Kopf – es verdeckt nur Logo und Versionszeile und nimmt keinen Tipp an. Ein- und Ausblenden und das Drehen
// sind reine CSS-Animationen: sie laufen auch weiter, während die Seite selbst rechnet. Gemeldet wird über lib/arbeit.ts (arbeitBeginnt/mitArbeit).
import { useEffect, useSyncExternalStore } from "react";
import { arbeitAbonnieren, arbeiten } from "../lib/arbeit";

export const ZEICHEN_AB_MS = 300;
export function Arbeitszeichen() {
  const liste = useSyncExternalStore(arbeitAbonnieren, arbeiten, arbeiten), text = liste.length ? liste[liste.length - 1].text : "";
  useEffect(() => {
    if (!text) return;
    const t = window.setTimeout(() => { document.documentElement.dataset.arbeitet = ""; }, ZEICHEN_AB_MS);
    return () => { window.clearTimeout(t); delete document.documentElement.dataset.arbeitet; };
  }, [text]);
  return text ? <span className="arbeitszeichen" data-arbeitszeichen aria-hidden="true"><i/><b>{text}</b></span> : null;
}
