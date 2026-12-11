// Seite „Datei-Organizer (in der Familienakte)“ (B3, HS2 10.12.2026). Zeigt den Klon unter public/apps/organizer/ (byte-gleich,
// Pin public/apps/organizer.herkunft.json, tools/organizer-app-nachziehen.mjs) in einem Rahmen. Speicher, Ordnerzugriff und
// Übergabe stellt die Brücke public/apps/fa-organizer-bruecke.js. Was der Organizer übergibt, geht in den Eingang der Akte – mit
// seiner Sortierung als Vorschlag; von dir Bestätigtes legt der Eingang danach selbst ab (alle Prüfungen wie sonst auch).
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft } from "lucide-react";
import { NotizKnopf } from "./notiz-knopf";
import { ORGANIZER_RAHMEN_MAX, organizerRahmenAntwort, organizerRahmenPlan } from "../lib/organizer-rahmen";
import { ORGANIZER_INDEX } from "../lib/organizer-uebernahme";

export const ORGANIZER_ADRESSE = "apps/organizer/index.html";
export type OrganizerUebergabe = { dateien: File[]; index: File | null };

/** dateien (B5): gerade gezogene Blätter aus „Ablegen › Fotografieren › Mehrere Seiten“ – gehen in den Organizer wie hineingezogen. */
/** Klaus 10.12.2026 (Tablet, Vergleich mit der Privaten Akte): der Organizer ist ein Werkzeug im Vollbild – oben nur eine flache Zeile
 *  „Datei-Organizer · ‹ Akte“, keine Kopfleiste, kein Menü, keine Suche, kein Pfad, kein Seitentitel der Akte darüber. „‹ Akte“ (auch Esc
 *  und das Zurück des Geräts) führt zur Startseite der Akte (HS2 10.12.); die Arbeit im Organizer bleibt in seinem Speicher. Hülle wie in der
 *  Privaten Akte (app.js `fRahmen`: Name + Unterzeile, Meldung, Glocke, „‹ Akte“); die Akte darunter ist unsichtbar (`organizer-offen`),
 *  nur ihre Fenster (z. B. die Glocke „Erinnerung“) dürfen darüber. */
export function OrganizerSeite({ onZurueck, onUebergabe, dateien = null, onDateienGenommen }: { onZurueck: () => void; onUebergabe: (u: OrganizerUebergabe) => Promise<boolean>; dateien?: File[] | null; onDateienGenommen?: () => void }) {
  const rahmen = useRef<HTMLIFrameElement>(null);
  const uebergabe = useRef(onUebergabe); uebergabe.current = onUebergabe;
  const [bereit, setBereit] = useState(false);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const zurueck = useRef(onZurueck); zurueck.current = onZurueck;
  const knopf = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const an = async (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== rahmen.current?.contentWindow) return;
      const d = (e.data || {}) as { typ?: string; id?: unknown; index?: unknown; dateien?: unknown; fehlen?: unknown };
      if (d.typ === "fa-organizer-bereit") { setBereit(true); return; }
      if (d.typ !== "fa-organizer-uebergabe" || typeof d.id !== "string" || d.id.length > 160) return;
      const antwort = (ok: boolean, text: string) => { setMeldung({ ok, text }); rahmen.current?.contentWindow?.postMessage({ typ: "fa-organizer-angenommen", id: d.id, ok, text }, location.origin); };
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
  useEffect(() => {
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") zurueck.current(); };
    const geraet = () => zurueck.current();
    window.addEventListener("keydown", taste);
    window.addEventListener("familienakte:zurueck", geraet);
    const vorher = document.body.style.overflow; document.body.style.overflow = "hidden";
    document.documentElement.classList.add("organizer-offen");
    // HS2: die Akte darunter ist für Tab-Taste und Screenreader weg (inert + aria-hidden) – außer solange eines ihrer Fenster offen ist
    // (z. B. die Glocke „Erinnerung“ aus der Leiste), das liegt in der Akte und muss bedienbar sein.
    const akte = document.getElementById("root");
    const sperren = () => { if (!akte) return; const fenster = !!akte.querySelector(".modal-backdrop"); akte.toggleAttribute("inert", !fenster); if (fenster) akte.removeAttribute("aria-hidden"); else akte.setAttribute("aria-hidden", "true"); };
    sperren();
    const wache = akte ? new MutationObserver(sperren) : null;
    wache?.observe(akte!, { childList: true, subtree: true });
    knopf.current?.focus();
    return () => { window.removeEventListener("keydown", taste); window.removeEventListener("familienakte:zurueck", geraet); document.body.style.overflow = vorher; document.documentElement.classList.remove("organizer-offen"); wache?.disconnect(); akte?.removeAttribute("inert"); akte?.removeAttribute("aria-hidden"); };
  }, []);
  return createPortal(<div className="pro-verbund-rahmen organizer-vollbild" data-organizer-seite={bereit ? "bereit" : "laedt"} role="dialog" aria-modal="true" aria-label="Datei-Organizer">
    <div className="pro-verbund-kopf organizer-kopf" data-organizer-kopf>
      <h2>Datei-Organizer<small>Dateien sortieren, dann an die Akte übergeben</small></h2>
      {meldung && <span className={`organizer-meldung${meldung.ok ? "" : " schlecht"}`} role="status" aria-live="polite" title={meldung.text} data-organizer-meldung>{meldung.text}</span>}
      <span className="organizer-glocke"><NotizKnopf/></span>
      <button ref={knopf} type="button" className="button secondary klein organizer-zurueck" onClick={() => zurueck.current()} aria-label="Datei-Organizer schließen, zurück zur Familienakte" data-organizer-zurueck><ChevronLeft size={16}/> Akte</button>
    </div>
    <iframe ref={rahmen} className="organizer-rahmen" src={ORGANIZER_ADRESSE} title="Datei-Organizer" data-organizer-rahmen/>
  </div>, document.body);
}
