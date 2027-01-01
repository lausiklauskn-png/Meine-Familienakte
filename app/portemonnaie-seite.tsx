import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { istHaushaltsbuch } from "../lib/portemonnaie-saetze";
import { akteWechseln } from "../portemonnaie/anschluss.ts";
import { readLocalVaultData } from "./local-vault";
import { PORTEMONNAIE_NOETIG, portemonnaieZiel as ziel } from "./portemonnaie-ziel";
import { stand as abgleichStand } from "./server-abgleich";
import { portemonnaieFuer, type Portemonnaie, type PortemonnaieHuelle } from "./portemonnaie";

/**
 * Portemonnaie als ganze Seite (Klaus 29.12.2026: „X schließt wieder und nimmt die gesamte Seite ein“). `offen`: das Fenster steht über allem außer Vorschau und Rückfragen.
 * Ist es zu, zählt es nur neue Bons und gleicht ab – und das auch nur, wenn in DIESER Akte ein Haushaltsbuch liegt oder sie mit anderen Geräten verbunden ist.
 * Je Akte ein eigenes Exemplar: wechselt `handle`, wird das alte stillgelegt, bevor das neue entsteht.
 */
export default function PortemonnaieSeite({ offen, handle, geladen, zumTresor, ...huelle }: PortemonnaieHuelle & { offen: boolean; handle: FileSystemDirectoryHandle | null; /** Akte gelesen */ geladen: boolean; zumTresor: () => void }) {
  const ort = useRef<HTMLDivElement>(null), [pm, setPm] = useState<Portemonnaie | null>(null), [fehler, setFehler] = useState(""), jetzt = useRef(huelle); jetzt.current = huelle; pm?.huelle(huelle);
  const [noetig, setNoetig] = useState(false); useEffect(() => { const h = () => setNoetig(true); window.addEventListener(PORTEMONNAIE_NOETIG, h); return () => window.removeEventListener(PORTEMONNAIE_NOETIG, h); }, []);
  const demo = huelle.demo, eins = useRef<Portemonnaie | null>(null);
  // Andere Akte oder keine mehr: stilllegen. Aufräumarbeiten laufen in React alle vor den neuen Effekten, das alte ist also still, bevor das neue entsteht.
  useEffect(() => () => { eins.current?.stilllegen(); eins.current = null; setPm(null); void akteWechseln(null); }, [handle, demo]);
  useEffect(() => {
    if (!handle || eins.current) return; let lebt = true; setFehler("");
    void (async () => {
      // Bei geschlossenem Fenster gilt, was in dieser Akte steht – der Stand der Hülle kann noch von der vorigen sein
      // Mit anderen Geräten verbunden, aber noch nichts gebucht: auch dann entsteht es, sonst glich es sich nach dem Öffnen der App nie ab und wusste nichts von den Codes der anderen (2.28.162)
      if (!offen && !noetig && !(await readLocalVaultData(handle)).records.some(istHaushaltsbuch) && !(!huelle.demo && (await abgleichStand(handle).catch(() => null))?.verbunden)) return;
      const neu = lebt ? await portemonnaieFuer(handle, jetzt.current) : null; if (!lebt) { neu?.stilllegen(); return; } eins.current = neu; setPm(neu);
    })().catch((e) => { if (lebt) setFehler(e instanceof Error ? e.message : "Das Portemonnaie ließ sich nicht öffnen."); });
    return () => { lebt = false; };
  }, [handle, demo, offen, noetig]);
  useLayoutEffect(() => {
    if (!offen) return; document.documentElement.classList.add("portemonnaie-offen"); const vorher = document.activeElement as HTMLElement | null, verdeckt = () => !!document.querySelector(".modal-backdrop");
    // Vor den Fenstern der App (capture): ist eine Vorschau offen, schließt Esc nur sie
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape" && !verdeckt()) { e.preventDefault(); if (!eins.current?.vollbildZu()) jetzt.current.schliessen(); } };
    const fokus = (e: FocusEvent) => { if (!verdeckt() && !(e.target as Element).closest?.(".pm-ort")) ort.current?.querySelector<HTMLElement>("[data-pm-warten] button")?.focus(); };
    document.addEventListener("keydown", taste, true); document.addEventListener("focusin", fokus);
    return () => { document.removeEventListener("keydown", taste, true); document.removeEventListener("focusin", fokus); document.documentElement.classList.remove("portemonnaie-offen"); vorher?.focus?.({ preventScroll: true }); };
  }, [offen]);
  useLayoutEffect(() => {
    if (!offen || !pm) return; ort.current!.append(pm.wirt); pm.auf(); if (ziel.geraete) { ziel.geraete = false; void pm.zeigeGeraete(); void pm.weiterZuBriefen(); }
    const fokus = (e: FocusEvent) => { if (!document.querySelector(".modal-backdrop") && !(e.target as Element).closest?.(".pm-ort")) pm.fokus(); }; document.addEventListener("focusin", fokus);
    return () => { document.removeEventListener("focusin", fokus); pm.zu(); pm.wirt.remove(); };
  }, [offen, pm]);
  // Bons, die auf irgendeinem Weg in die Akte kamen
  const zahl = geladen ? huelle.dokumente?.length ?? -1 : -1;
  useEffect(() => { if (pm && zahl >= 0) void pm.bons(); }, [zahl, pm]);
  return offen ? createPortal(<div ref={ort} className="pm-ort" data-pm-ort>
    {!pm && <div className="pm-warten" role="dialog" aria-label="Portemonnaie" data-pm-warten><button type="button" className="icon-button" onClick={huelle.schliessen} aria-label="Portemonnaie schließen"><X size={16}/></button>
      <p role="status">{fehler || (handle ? "Wird geöffnet …" : "Die Akte ist noch nicht geöffnet.")}</p>{!handle && <button type="button" className="button secondary" onClick={zumTresor}>Tresor & Backup</button>}</div>}
  </div>, document.body) : null;
}
