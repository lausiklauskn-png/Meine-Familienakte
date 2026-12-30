// Zeigt Dokumente direkt in der Seite an, wenn neue Fenster nicht erlaubt sind
// (z. B. wenn die Familienakte eingebettet als Link auf claude.ai läuft).
// Bilder und Text werden direkt gezeigt, PDFs Seite für Seite gezeichnet.

import { useEffect, useRef, useState } from "react";
import { ExternalLink, FileDown, Highlighter, LoaderCircle, Paperclip, Printer, X } from "lucide-react";
import { dateiDrucken, druckbar } from "./drucken";
import { htmlText, istHtml } from "../lib/sortierkern/htmltext.ts";
import { deutschesDatum, emailAngaben, extractEmlAttachments } from "../lib/central-intake.ts";
import { textAlsPdf } from "../lib/text-pdf.ts";
import { herkunftSatz, rueckwegMoeglich, type MailHerkunft } from "../lib/akte-annahme.ts";
import { mailOeffnen, postfachDa } from "./postfach";
import { istAbgebrochen, ohneReste } from "./pdf-rein";

type ViewRequest = { id: number; file: File; title: string; dokumentId?: string; druckName?: string };
const istEml = (file: File) => file.type === "message/rfc822" || /\.eml$/i.test(file.name);

/** „Als PDF ablegen“ an einer Mail (Klaus 30.11.2026): die Akte stellt den Speicherweg (PDF neben die Mail, verknüpft). */
type PdfAblage = (mailId: string, pdf: File) => Promise<void>;
let pdfAblage: PdfAblage | null = null;
export function pdfAblageSetzen(fn: PdfAblage | null) { pdfAblage = fn; }
/** 2.28.136: aus der Vorschau einer PDF der Akte direkt in die Dokumentansicht (markieren, Notizen, Seiten, ausfüllen). Das Original der
 *  Unterlage bleibt; die Vorschau eines Originals und einer Datei außerhalb der Akte bietet den Knopf nicht an (keine Kennung). */
let pdfBearbeiten: ((dokumentId: string) => void) | null = null;
export function pdfBearbeitenSetzen(fn: typeof pdfBearbeiten) { pdfBearbeiten = fn; }
/** S12: Herkunft aus einer Mail je Unterlage (die Akte stellt sie bereit) – für „Mail öffnen ›“ in der Vorschau. */
let herkunftVon: ((dokumentId: string) => MailHerkunft | null) | null = null;
export function vorschauHerkunftSetzen(fn: typeof herkunftVon) { herkunftVon = fn; }
/** 2.28.153: Schild der Mappe im Kopf der Vorschau (app/mappen-seite.tsx) */
let mappeVon: ((dokumentId: string) => React.ReactNode) | null = null;
export function vorschauMappeSetzen(fn: typeof mappeVon) { mappeVon = fn; if (current) notify(); }
let nextId = 1;
let current: ViewRequest | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** Was die Vorschau gerade zeigt (für „Direkt mit Claude“, Zeile „Offen: …“). Nur Unterlagen der Akte tragen eine Kennung. */
export const offeneVorschau = (): { dokumentId: string; titel: string } | null => (current?.dokumentId ? { dokumentId: current.dokumentId, titel: current.title } : null);
export function vorschauBeobachten(fn: () => void): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }

const embedded = () => { try { return window.self !== window.top; } catch { return true; } };

/** Öffnet eine Datei: normal in einem neuen Fenster, eingebettet in einer Vorschau innerhalb der Seite. */
export function openFile(file: File, title = file.name, dokumentId?: string, /** Name beim Drucken (2.28.141: aus dem Titel) */ druckName?: string) {
  // Eine E-Mail zeigt die Akte selbst (Kopf, Text, Anhänge) – ein Browserfenster könnte eine .eml nicht lesen.
  if (!embedded() && !istEml(file)) {
    const url = URL.createObjectURL(file);
    const opened = window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    if (opened !== null || !isPreviewable(file)) return;
  }
  current = { id: nextId++, file, title, dokumentId, druckName };
  notify();
}

function isPreviewable(file: File) {
  return istEml(file) || file.type.startsWith("image/") || file.type === "application/pdf" || file.type.startsWith("text/") || /\.(pdf|txt|json|csv|png|jpe?g|webp|gif)$/i.test(file.name);
}

// pdf.js 3.11.174, siehe public/vendor/pdfjs/HERKUNFT.md
type PdfJs = {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (input: { data: Uint8Array }) => { promise: Promise<{ numPages: number; getPage: (n: number) => Promise<{ getViewport: (o: { scale: number }) => { width: number; height: number }; render: (o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void> } }> }> };
};
let pdfJsPromise: Promise<PdfJs> | null = null;
function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src; script.async = true;
    script.onload = () => resolve(); script.onerror = () => reject(new Error(`${src} konnte nicht geladen werden.`));
    document.head.appendChild(script);
  });
}
export function loadPdfJs(): Promise<PdfJs> {
  if (!pdfJsPromise) {
    // pdf.js liegt im Paket (public/vendor/pdfjs, A8): keine Verbindung nach außen, geht offline und bei ausgeschaltetem
    // Internetschalter. In der Einzeldatei ist die Bibliothek schon eingebettet (window.pdfjsLib vorhanden).
    const base = new URL("vendor/pdfjs", document.baseURI).href;
    const preloaded = (window as unknown as { pdfjsLib?: PdfJs }).pdfjsLib;
    // Der Worker wird im Hauptfenster geladen; pdf.js nutzt ihn dann ohne eigenen Hintergrundprozess.
    pdfJsPromise = (preloaded ? Promise.resolve() : loadScript(`${base}/pdf.min.js`).then(() => loadScript(`${base}/pdf.worker.min.js`))).then(() => {
      const lib = (window as unknown as { pdfjsLib?: PdfJs }).pdfjsLib;
      if (!lib) throw new Error("Die PDF-Anzeige ist nicht verfügbar.");
      lib.GlobalWorkerOptions.workerSrc = `${base}/pdf.worker.min.js`;
      return lib;
    }).catch((error) => { pdfJsPromise = null; throw error; });
  }
  return pdfJsPromise;
}

/** Text aus der Textebene eines PDF (für den KI-Auftrag), höchstens `maxSeiten` Seiten. Gescannte Seiten ohne Textebene liefern nichts. */
export const PDFTEXT_SEITEN = 30;
export async function pdfText(file: File, maxSeiten = PDFTEXT_SEITEN): Promise<string> {
  const lib = await loadPdfJs();
  type TextSeite = { getTextContent: () => Promise<{ items: Array<{ str?: string; hasEOL?: boolean }> }> };
  const doc = await (lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise as unknown as Promise<{ numPages: number; getPage: (n: number) => Promise<TextSeite> }>);
  const teile: string[] = [];
  for (let n = 1; n <= Math.min(doc.numPages, maxSeiten); n++) {
    const inhalt = await (await doc.getPage(n)).getTextContent();
    teile.push(inhalt.items.map((i) => (i.str || "") + (i.hasEOL ? "\n" : " ")).join("").replace(/[ \t]+/g, " ").trim());
  }
  return teile.filter(Boolean).join("\n\n");
}

function PdfPages({ file }: { file: File }) {
  const holder = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"laden" | "fertig" | "fehler">("laden");
  const [pages, setPages] = useState(0);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const lib = await loadPdfJs();
        const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
        if (cancelled || !holder.current) return;
        setPages(pdf.numPages);
        holder.current.innerHTML = "";
        const width = Math.min(holder.current.clientWidth || 640, 900);
        for (let number = 1; number <= Math.min(pdf.numPages, 30); number++) {
          const page = await pdf.getPage(number);
          const base = page.getViewport({ scale: 1 });
          const ratio = window.devicePixelRatio || 1;
          const viewport = page.getViewport({ scale: (width / base.width) * ratio });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width; canvas.height = viewport.height;
          canvas.style.width = `${viewport.width / ratio}px`; canvas.style.height = `${viewport.height / ratio}px`;
          canvas.setAttribute("aria-label", `Seite ${number}`);
          if (cancelled || !holder.current) return;
          holder.current.appendChild(canvas);
          await page.render({ canvasContext: canvas.getContext("2d")!, viewport }).promise;
        }
        if (!cancelled) setState("fertig");
      } catch { if (!cancelled) setState("fehler"); }
    })();
    return () => { cancelled = true; };
  }, [file]);
  return <>
    {state === "laden" && <div className="empty-state"><LoaderCircle className="file-viewer-spin" size={28}/><strong>PDF wird angezeigt …</strong></div>}
    {state === "fehler" && <div className="empty-state"><strong>Die PDF-Vorschau ist hier nicht verfügbar.</strong><span>Die Datei liegt unverändert im Tresor.</span></div>}
    {state === "fertig" && pages > 30 && <p className="fine-print">Es werden die ersten 30 von {pages} Seiten angezeigt.</p>}
    <div className="file-viewer-pages" ref={holder}/>
  </>;
}

/** Lesbare Mail-Ansicht: Kopf, Text, Anhänge; „Als PDF ablegen“ legt eine PDF-Fassung neben die Mail (die .eml bleibt das Original). */
function MailAnsicht({ file, dokumentId }: { file: File; dokumentId?: string }) {
  const [mail, setMail] = useState<ReturnType<typeof emailAngaben> | null>(null);
  const [anlagen, setAnlagen] = useState<File[]>([]);
  const [lage, setLage] = useState("");
  useEffect(() => {
    let aus = false;
    void file.text().then((roh) => { if (!aus) setMail(emailAngaben(roh)); });
    void extractEmlAttachments(file).then((a) => { if (!aus) setAnlagen(a); }, () => undefined);
    return () => { aus = true; };
  }, [file]);
  if (!mail) return <div className="empty-state"><LoaderCircle className="file-viewer-spin" size={28}/><strong>E-Mail wird gelesen …</strong></div>;
  const [kopf, ...rest] = mail.text.split("\n\n");
  const text = rest.join("\n\n");
  const ablegen = async () => {
    if (!pdfAblage || !dokumentId) return;
    setLage("PDF wird abgelegt …");
    try {
      const pdf = textAlsPdf(`${kopf}\n\n${text}${anlagen.length ? `\n\nAnhänge: ${anlagen.map((a) => a.name).join(", ")}` : ""}`, mail.titel || "E-Mail");
      const name = `${(mail.titel || file.name.replace(/\.eml$/i, "")).replace(/[\\/:*?"<>|]/g, "_").slice(0, 100)}.pdf`;
      await pdfAblage(dokumentId, new File([new Uint8Array(pdf)], name, { type: "application/pdf" }));
      setLage("Als PDF abgelegt und mit der Mail verknüpft.");
    } catch (e) { setLage(e instanceof Error ? e.message : "Das PDF konnte nicht abgelegt werden."); }
  };
  return <div className="mail-ansicht" data-mail-ansicht>
    <dl className="mail-ansicht-kopf">
      <div><dt>Von</dt><dd>{mail.brief.absender || "unbekannt"}</dd></div>
      {mail.brief.empfaenger && <div><dt>An</dt><dd>{mail.brief.empfaenger}</dd></div>}
      <div><dt>Betreff</dt><dd>{mail.titel || "(ohne Betreff)"}</dd></div>
      {mail.brief.datum && <div><dt>Datum</dt><dd>{deutschesDatum(mail.brief.datum)}</dd></div>}
    </dl>
    {anlagen.length > 0 && <ul className="mail-ansicht-anlagen" aria-label="Anhänge">{anlagen.map((a, i) => <li key={i}><button type="button" className="text-link" onClick={() => openFile(a, a.name)}><Paperclip size={14}/> {a.name}</button></li>)}</ul>}
    <pre className="file-viewer-text mail-ansicht-text">{text || "(kein Text)"}</pre>
    {pdfAblage && dokumentId && <p className="mail-ansicht-pdf"><button type="button" className="button secondary" data-mail-als-pdf onClick={() => void ablegen()} disabled={lage === "PDF wird abgelegt …"}><FileDown size={16}/> Als PDF ablegen</button> {lage && <span role="status">{lage}</span>}</p>}
  </div>;
}

function Body({ file, dokumentId }: { file: File; dokumentId?: string }) {
  const [text, setText] = useState<string | null>(null);
  const [url, setUrl] = useState<string>("");
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  const isImage = file.type.startsWith("image/");
  const isText = file.type.startsWith("text/") || /\.(txt|json|csv)$/i.test(file.name);
  useEffect(() => {
    if (!isImage) return;
    const objectUrl = URL.createObjectURL(file); setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file, isImage]);
  // HTML als lesbarer Text, nicht als Code (Klaus 21.11.2026; Baustein aus dem Datei-Organizer, lib/sortierkern/htmltext.ts)
  useEffect(() => { if (isText) void file.text().then((value) => setText((istHtml(file.name, value) ? htmlText(value) : value).slice(0, 200000))); }, [file, isText]);
  if (istEml(file)) return <MailAnsicht file={file} dokumentId={dokumentId}/>;
  if (isPdf) return <PdfPages file={file}/>;
  if (isImage) return url ? <img className="file-viewer-image" src={url} alt={file.name}/> : null;
  if (isText) return <pre className="file-viewer-text">{text ?? "Wird geladen …"}</pre>;
  return <div className="empty-state"><strong>Für diesen Dateityp gibt es hier keine Vorschau.</strong><span>{file.name} liegt unverändert im Tresor.</span></div>;
}

export function FileViewerHost() {
  const [, setVersion] = useState(0);
  const [druckMeldung, setDruckMeldung] = useState("");
  useEffect(() => {
    const listener = () => setVersion((value) => value + 1);
    const back = (event: Event) => {
      if (!current) return;
      event.preventDefault(); current = null; notify();
    };
    listeners.add(listener);
    window.addEventListener("familienakte:zurueck", back);
    return () => { listeners.delete(listener); window.removeEventListener("familienakte:zurueck", back); };
  }, []);
  if (!current) return null;
  const view = current;
  const close = () => { current = null; notify(); };
  const mail = view.dokumentId && herkunftVon ? herkunftVon(view.dokumentId) : null;
  const drucken = async () => { const r = await dateiDrucken(view.druckName ? new File([view.file], view.druckName, { type: view.file.type }) : view.file); setDruckMeldung(r === "fehler" ? "Drucken ging nicht. „Drucker einrichten“ steht unter Einstellungen." : r === "nicht-druckbar" ? "Diesen Dateityp kann die Akte nicht direkt drucken." : ""); };
  const openOutside = async () => { let raus: Blob; try { raus = await ohneReste(view.file); } catch (e) { if (istAbgebrochen(e)) return; throw e; } const url = URL.createObjectURL(raus); window.open(url, "_blank", "noopener,noreferrer"); window.setTimeout(() => URL.revokeObjectURL(url), 60000); };
  return <div className="modal-backdrop file-viewer-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && close()} onKeyDown={(event) => { if (event.key === "Escape") close(); }}>
    <div className="modal file-viewer" role="dialog" aria-modal="true" aria-labelledby={`file-viewer-${view.id}`}>
      <div className="modal-head"><div><span className="badge neutral">Dokumentvorschau</span><h2 id={`file-viewer-${view.id}`}>{view.title}</h2><p>{view.file.name} · {(view.file.size / 1024).toLocaleString("de-DE", { maximumFractionDigits: 0 })} KB</p>{view.dokumentId && mappeVon && <div className="vorschau-mappe">{mappeVon(view.dokumentId)}</div>}{mail && <p className="queue-herkunft" data-vorschau-herkunft>{herkunftSatz(mail)}{rueckwegMoeglich(mail) && postfachDa() && <> · <button type="button" className="text-link" onClick={() => { close(); mailOeffnen(mail); }} data-vorschau-mail-oeffnen>Mail öffnen ›</button></>}</p>}</div><button className="icon-button" onClick={close} aria-label="Vorschau schließen" autoFocus><X/></button></div>
      <div className="file-viewer-body"><Body key={view.id} file={view.file} dokumentId={view.dokumentId}/></div>
      <div className="modal-actions">{pdfBearbeiten && view.dokumentId && (view.file.type === "application/pdf" || /\.pdf$/i.test(view.file.name)) && <button type="button" className="button secondary" onClick={() => { const id = view.dokumentId!; close(); pdfBearbeiten?.(id); }} title="Markieren, Notizen, Seiten ordnen, ausfüllen – in Workflow PDF" data-vorschau-bearbeiten><Highlighter size={16}/> Bearbeiten</button>}{druckMeldung && <span className="fine-print" role="status" data-druck-meldung>{druckMeldung}</span>}{druckbar(view.file) && <button type="button" className="button secondary" onClick={() => void drucken()} data-datei-drucken><Printer size={16}/> Drucken</button>}<button type="button" className="button secondary" onClick={openOutside}><ExternalLink size={16}/> In neuem Fenster versuchen</button><button type="button" className="button primary" onClick={close}>Schließen</button></div>
    </div>
  </div>;
}
