import { useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { portemonnaie, type PortemonnaieHuelle } from "./portemonnaie";

/**
 * Portemonnaie als ganze Seite (Klaus 29.12.2026: „X schließt wieder und nimmt die gesamte Seite ein“). `offen`: das Fenster steht über allem außer Vorschau und Rückfragen.
 * Ist es zu, zählt es nur neue Bons – und das auch nur, wenn in der Akte schon ein Haushaltsbuch liegt (dann rendert die Hülle diesen Baustein).
 */
export default function PortemonnaieSeite({ offen, ...huelle }: PortemonnaieHuelle & { offen: boolean }) {
  const ort = useRef<HTMLDivElement>(null), pm = portemonnaie(huelle), zu = useRef(huelle.schliessen); zu.current = huelle.schliessen;
  useLayoutEffect(() => {
    if (!offen || !huelle.handle) return;
    ort.current!.append(pm.wirt); document.documentElement.classList.add("portemonnaie-offen"); pm.auf();
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector(".modal-backdrop")) zu.current(); };
    document.addEventListener("keydown", taste);
    return () => { document.removeEventListener("keydown", taste); pm.zu(); pm.wirt.remove(); document.documentElement.classList.remove("portemonnaie-offen"); };
  }, [offen, huelle.handle, pm]);
  // Bons, die auf irgendeinem Weg in die Akte kamen
  const zahl = huelle.dokumente?.length ?? -1;
  useEffect(() => { if (zahl >= 0 && huelle.handle) void pm.bons(); }, [zahl, huelle.handle, pm]);
  return offen ? createPortal(<div ref={ort} className="pm-ort" data-pm-ort/>, document.body) : null;
}
