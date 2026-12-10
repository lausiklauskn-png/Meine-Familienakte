// Seite „Datei-Organizer (in der Familienakte)“ (B3, HS2 10.12.2026). Zeigt den Klon unter public/apps/organizer/ (byte-gleich,
// Pin public/apps/organizer.herkunft.json, tools/organizer-app-nachziehen.mjs) in einem Rahmen. Speicher, Ordnerzugriff und
// Übergabe stellt die Brücke public/apps/fa-organizer-bruecke.js. Was der Organizer übergibt, geht in den Eingang der Akte – mit
// seiner Sortierung als Vorschlag; von dir Bestätigtes legt der Eingang danach selbst ab (alle Prüfungen wie sonst auch).
import { useEffect, useRef, useState } from "react";
import { ORGANIZER_RAHMEN_MAX, organizerRahmenAntwort, organizerRahmenPlan } from "../lib/organizer-rahmen";
import { ORGANIZER_INDEX } from "../lib/organizer-uebernahme";

export const ORGANIZER_ADRESSE = "apps/organizer/index.html";
export type OrganizerUebergabe = { dateien: File[]; index: File | null };

/** dateien (B5): gerade gezogene Blätter aus „Ablegen › Fotografieren › Mehrere Seiten“ – gehen in den Organizer wie hineingezogen. */
export function OrganizerSeite({ kopf, onUebergabe, dateien = null, onDateienGenommen }: { kopf: React.ReactNode; onUebergabe: (u: OrganizerUebergabe) => Promise<boolean>; dateien?: File[] | null; onDateienGenommen?: () => void }) {
  const rahmen = useRef<HTMLIFrameElement>(null);
  const uebergabe = useRef(onUebergabe); uebergabe.current = onUebergabe;
  const [bereit, setBereit] = useState(false);
  useEffect(() => {
    const an = async (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== rahmen.current?.contentWindow) return;
      const d = (e.data || {}) as { typ?: string; id?: unknown; index?: unknown; dateien?: unknown; fehlen?: unknown };
      if (d.typ === "fa-organizer-bereit") { setBereit(true); return; }
      if (d.typ !== "fa-organizer-uebergabe" || typeof d.id !== "string" || d.id.length > 160) return;
      const antwort = (ok: boolean, text: string) => rahmen.current?.contentWindow?.postMessage({ typ: "fa-organizer-angenommen", id: d.id, ok, text }, location.origin);
      const roh = Array.isArray(d.dateien) ? d.dateien : [];
      const liste = roh.filter((x): x is { pfad: string; datei: File } => !!x && typeof (x as { pfad?: unknown }).pfad === "string" && (x as { datei?: unknown }).datei instanceof Blob);
      if (!liste.length || liste.length !== roh.length || liste.length > ORGANIZER_RAHMEN_MAX) { antwort(false, liste.length > ORGANIZER_RAHMEN_MAX ? `Höchstens ${ORGANIZER_RAHMEN_MAX} Dateien auf einmal.` : "Keine Dateien angekommen."); return; }
      const dateien = liste.map((x) => { const name = x.pfad.split(/[\\/]/).filter(Boolean).pop() || "Datei"; return x.datei instanceof File && x.datei.name === name ? x.datei : new File([x.datei], name, { type: x.datei.type, lastModified: (x.datei as File).lastModified || Date.now() }); });
      const plan = typeof d.index === "string" ? organizerRahmenPlan(d.index, liste.map((x, i) => ({ pfad: x.pfad, name: dateien[i].name, size: dateien[i].size }))) : { index: null, mehrdeutig: [], grund: "" };
      const index = plan.index ? new File([plan.index], ORGANIZER_INDEX, { type: "application/json" }) : null;
      let ok = false;
      try { ok = await uebergabe.current({ dateien, index }); } catch { ok = false; }
      const mehrdeutig = dateien.filter((f) => plan.mehrdeutig.includes(f.name.toLocaleLowerCase("de"))).length;
      antwort(ok, ok ? organizerRahmenAntwort({ genommen: dateien.length, mehrdeutig, fehlen: Array.isArray(d.fehlen) ? d.fehlen.length : 0, ohneIndex: !index })
        : "Die Familienakte konnte die Dateien nicht in den Eingang nehmen. Ist der Tresor offen?");
    };
    const hoer = (e: MessageEvent) => { void an(e); };
    window.addEventListener("message", hoer);
    return () => window.removeEventListener("message", hoer);
  }, []);
  const genommen = useRef(onDateienGenommen); genommen.current = onDateienGenommen;
  useEffect(() => {
    if (!bereit || !dateien?.length) return;
    rahmen.current?.contentWindow?.postMessage({ typ: "fa-organizer-dateien", id: crypto.randomUUID(), dateien }, location.origin);
    genommen.current?.();
  }, [bereit, dateien]);
  return <div className="organizer-seite" data-organizer-seite={bereit ? "bereit" : "laedt"}>
    {kopf}
    <iframe ref={rahmen} className="organizer-rahmen" src={ORGANIZER_ADRESSE} title="Datei-Organizer" data-organizer-rahmen/>
  </div>;
}
