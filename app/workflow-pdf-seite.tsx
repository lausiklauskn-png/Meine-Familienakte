// Seite „Workflow PDF“ (Klaus 2026-11-01, Weg B: „einen Klon von WF PDF integrieren in den Farben von Familienakte“).
// Zeigt die ganze App Workflow PDF als Klon (public/apps/workflow-pdf/, byte-1:1, Pins public/apps/HERKUNFT.json) in einem
// Rahmen. Der Klon hat eine eigene Bibliothek (FamilienakteWFPDF1, public/apps/fa-wfpdf-bruecke.js), keinen eigenen Service
// Worker und keinen Mycel-Knoten. Der Rahmen wird erst auf dieser Seite geladen.
// Stück 2: „📤 Teilen“ im Klon und ein Scan, den die Akte gestartet hat, kommen über die Brücke zurück (onAblegen);
// Bestandsunterlagen werden quellgebunden geöffnet und kehren nach bestätigtem Speichern zur Akte zurück; bis dahin sichert die Brücke
// Eingetragenes als Entwurf auf diesem Gerät (2.28.135, app/wfpdf-entwurf.ts), die Akte fragt vor dem Verlassen.
import type { PdfQuelle } from "../lib/pdf-bearbeitung";
import type { UebersetzenInfo } from "../lib/uebersetzen-maske";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { InfoPopover } from "./ui-controls";

// 2.28.138 (Datenschutz): Maske für „Mit KI übersetzen“ im Rahmen – erst beim Gebrauch geladen; lädt sie nicht, sperrt die Brücke.
(window as unknown as { FamilienakteUebersetzen?: unknown }).FamilienakteUebersetzen = {
  verdecken: async (texte: string[], info: UebersetzenInfo, dokText: string) => (await import("./uebersetzen-maske")).maske.verdecken(texte, info, dokText),
};

export const KLON_ADRESSE = "apps/workflow-pdf/index.html";
/** Griff der Akte auf den Arbeitsraum (2.28.135): Rückfrage beim Verlassen, Entwurf. */
export type WfpdfRaum = { offen: () => boolean; zurueck: () => void; verwerfen: () => Promise<void> };
type Entwurf = { offen: () => boolean; sichern: () => Promise<void>; weg: () => Promise<void> };
export type WfpdfAblage = { quelle: "teilen" | "scan"; dateien: File[]; vertraege: unknown[]; bearbeitung?: string | null; /** Grund, warum in der Rückgabe noch Gelöschtes stecken kann */ rest?: string };

export function WorkflowPdfSeite({ kopf, scan = false, oeffnen = null, onAblegen, onGeoeffnet, bindung = null, onZurueck, entwurf = false, raum, onVerlassen, onRueckFehler }: {
  kopf: React.ReactNode; scan?: boolean; oeffnen?: File[] | null; onAblegen?: (a: WfpdfAblage) => Promise<unknown>; onGeoeffnet?: () => void; bindung?: PdfQuelle | null; onZurueck?: () => void;
  entwurf?: boolean; raum?: React.RefObject<WfpdfRaum | null>; /** Seite weg, Eingaben nicht zurückgespeichert (als Entwurf gesichert) */ onVerlassen?: () => void; onRueckFehler?: () => void;
}) {
  const rahmen = useRef<HTMLIFrameElement>(null);
  const gesendet = useRef<string | null>(null);
  const quelle = useRef(bindung); quelle.current = bindung;
  const rueckweg = useRef(onZurueck); rueckweg.current = onZurueck;
  const bestaetigteRueckgabe = useRef<string | null>(null);
  const [rueckFehler, setRueckFehlerText] = useState("");
  const [entwurfFehler, setEntwurfFehler] = useState("");
  const fehlerMelden = useRef(onRueckFehler); fehlerMelden.current = onRueckFehler;
  const setRueckFehler = (t: string) => { setRueckFehlerText(t); if (t) fehlerMelden.current?.(); };
  const verlassen = useRef(onVerlassen); verlassen.current = onVerlassen;
  // Layout-Effekt: beim Verlassen muss der Rahmen noch da sein, wenn der Entwurf zuletzt gesichert wird.
  useLayoutEffect(() => {
    if (!raum) return;
    const e = () => (rahmen.current?.contentWindow as (Window & { FA_BRUECKE?: { entwurf?: Entwurf } }) | null)?.FA_BRUECKE?.entwurf;
    const griff: WfpdfRaum = {
      offen: () => !!quelle.current && !!e()?.offen(),
      zurueck: () => rahmen.current?.contentWindow?.postMessage({ typ: "fa-wfpdf-zurueck", sitzung: quelle.current?.sitzung }, location.origin),
      verwerfen: async () => { await e()?.weg(); },
    };
    raum.current = griff;
    return () => { if (raum.current === griff) raum.current = null; if (griff.offen()) { void e()?.sichern(); verlassen.current?.(); } };
  }, [raum]);
  // 2.28.136 „Erste Bildschirmseite“: der Rahmen endet am unteren Bildschirmrand, egal wie hoch Kopf, Suche und Titel darüber sind.
  useLayoutEffect(() => {
    const messen = () => { const r = rahmen.current; if (r) r.style.setProperty("--fa-wfpdf-oben", `${Math.round(r.getBoundingClientRect().top + window.scrollY)}px`); };
    messen(); const b = new ResizeObserver(messen); b.observe(document.body); window.addEventListener("resize", messen);
    return () => { b.disconnect(); window.removeEventListener("resize", messen); };
  }, []);
  const [imRaum, setImRaum] = useState(false);
  const [bereit, setBereit] = useState(false);
  const [fehler, setFehler] = useState(false);
  const [versuch, setVersuch] = useState(0);
  const ablegen = useRef(onAblegen); ablegen.current = onAblegen;
  useEffect(() => {
    const an = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== rahmen.current?.contentWindow) return;
      const d = (e.data || {}) as { typ?: string; quelle?: string; id?: string; ok?: boolean; dateien?: unknown[]; vertraege?: unknown[]; bearbeitung?: string; sitzung?: string; rest?: unknown };
      if (d.typ === "fa-wfpdf-rueckgabe-fertig" && d.id === bestaetigteRueckgabe.current && d.sitzung === quelle.current?.sitzung) { bestaetigteRueckgabe.current = null; rueckweg.current?.(); }
      if (d.typ === "fa-wfpdf-bereit") setBereit(true);
      if (d.typ === "fa-wfpdf-entwurf" && d.sitzung === quelle.current?.sitzung) setEntwurfFehler(d.ok === false ? "Der Entwurf lässt sich auf diesem Gerät nicht sichern (Speicher voll?). Bitte gleich „In Akte zurückspeichern“." : "");
      if (d.typ === "fa-wfpdf-geoeffnet" && d.id === gesendet.current) {
        if (d.ok === true) { gesendet.current = null; setFehler(false); setImRaum(true); fertig.current?.(); }
        else setFehler(true);
      }
      if (d.typ === "fa-wfpdf-ablegen" && typeof d.id === "string" && d.id.length <= 160 && Array.isArray(d.dateien) && Array.isArray(d.vertraege)) {
        const dateien = d.dateien.filter((f): f is File => f instanceof Blob && typeof (f as File).name === "string");
        const antwort = (ok: boolean) => rahmen.current?.contentWindow?.postMessage({ typ: "fa-wfpdf-abgelegt", id: d.id, ok }, location.origin);
        if (!dateien.length || dateien.length > 30 || dateien.length !== d.dateien.length || dateien.length !== d.vertraege.length || !ablegen.current) { antwort(false); return; }
        if (quelle.current && (d.bearbeitung !== quelle.current.sitzung || dateien.length !== 1)) { antwort(false); return; }
        if (!quelle.current && d.bearbeitung) { antwort(false); return; }
        void ablegen.current({ bearbeitung: d.bearbeitung || null, quelle: d.quelle === "scan" ? "scan" : "teilen", dateien, vertraege: d.vertraege, ...(typeof d.rest === "string" && /^[a-z]{2,20}$/.test(d.rest) ? { rest: d.rest } : {}) }).then(() => { bestaetigteRueckgabe.current = d.id!; setRueckFehler(""); antwort(true); }, (error) => { if (quelle.current) setRueckFehler(error instanceof Error ? error.message : "Die Rückgabe wurde nicht bestätigt. Der Arbeitsraum bleibt offen."); antwort(false); });
      }
    };
    window.addEventListener("message", an);
    return () => window.removeEventListener("message", an);
  }, []);
  const fertig = useRef(onGeoeffnet); fertig.current = onGeoeffnet;
  useEffect(() => {
    if (!bereit) return;
    if (oeffnen?.length) {
      setFehler(false);
      const id = gesendet.current || crypto.randomUUID(); gesendet.current = id;
      rahmen.current?.contentWindow?.postMessage({ typ: "fa-wfpdf-oeffnen", id, dateien: oeffnen, bindung: quelle.current, entwurf }, location.origin);
    } else if (scan) fertig.current?.();
  }, [bereit, oeffnen, scan, versuch, entwurf]);
  // Die Adresse gilt für die ganze Lebenszeit des Rahmens: ein späteres scan=false lädt ihn nicht neu.
  const [src] = useState(() => new URL(KLON_ADRESSE + (bindung ? "?akte=1" : scan ? "?scan=1&von=Familienakte" : ""), document.baseURI).href);
  return (
    <div className="fa-wfpdf-seite" data-wfpdf-seite data-wfpdf-oeffnen-offen={oeffnen?.length ? "1" : "0"} data-wfpdf-bereit={bereit ? "1" : "0"}>
      {/* 2.28.136: im Arbeitsraum eine schlanke Zeile statt Seitentitel und Karte – die Höhe gehört dem Dokument */}
      {!bindung ? kopf : <div className="fa-wfpdf-zeile" data-wfpdf-arbeitsraum>
        <h1>PDF bearbeiten</h1>
        <InfoPopover text="Hier füllst du die Unterlage aus, markierst, machst Notizen und ordnest Seiten. Erst „In Akte zurückspeichern“ ändert die Unterlage; bis dahin bleiben deine Eingaben als Entwurf auf diesem Gerät." label="Was passiert hier?"/>
        <button type="button" className="button primary" disabled={!imRaum} onClick={() => rahmen.current?.contentWindow?.postMessage({ typ: "fa-wfpdf-zurueck", sitzung: bindung.sitzung }, location.origin)} data-wfpdf-zurueck>In Akte zurückspeichern</button>
      </div>}
      {entwurfFehler && <div role="alert" data-wfpdf-entwurf-fehler>{entwurfFehler}</div>}
      {rueckFehler && <div role="alert" data-wfpdf-rueckfehler>{rueckFehler}</div>}
      {fehler && <div role="alert">Workflow PDF hat die Ablage noch nicht bestätigt. Die Quelle bleibt in der Familienakte. <button type="button" onClick={() => setVersuch(v => v + 1)}>Erneut übergeben</button></div>}
      <iframe ref={rahmen} className="fa-wfpdf-rahmen" title="Workflow PDF" src={src}
        allow="camera; microphone; clipboard-read; clipboard-write; web-share" data-wfpdf-rahmen/>
    </div>
  );
}
