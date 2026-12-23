import { workspaceStorage } from "../lib/demo-workspace.ts";
import { FREMD_NEIN } from "../lib/fremdsprache";
import { fremdFrage } from "./fremd-frage";
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Download, FileText, Maximize2, Minimize2, Minus, Square, Undo2, Upload, X } from "lucide-react";
import { useFensterGroesse, useVerschiebbar } from "./fliegend";
import { DictationButton, InfoPopover, SuchFeld } from "./ui-controls";
import { loadPdfJs, pdfText } from "./file-viewer";
import { ocrZeilen } from "./wfpdf-kern";
import { inventoryTextHint, type LocalDocument } from "./local-vault";
import type { Pseudonymisierer } from "../lib/ki-auftrag";
import type { MaskeProfil } from "../lib/maske";
import { sicherKuerzen } from "../stapel-werkzeug/kern/kuerzen.ts";
import { AppVorschlaege } from "./app-vorschlaege";
import { grossesKiFenster } from "./pseudo-knopf";
import { WegweiserZeile, type Wegweiser } from "./wegweiser";
import { kiWegAuftrag, kiWegZurueck, fragenKlar, KI_ZWECKE, type KiZweck } from "../lib/ki-weg";
import type { FamilyRecordUnion } from "../lib/family-data-model.ts";

// „Direkt mit Claude“ (Stufe K1) wird erst geladen, wenn der Weg gewählt ist: der Baustein von Anthropic bleibt aus dem Startpaket.
const ClaudeChat = lazy(() => import("./claude-chat"));

type Notice = { kind: "success" | "error" | "info"; text: string } | null;
type ActionState = "pending" | "success" | "failed";
type Gewaehlt = { key: string; titel: string; text: string; lesbar: boolean; ocr?: boolean };

const WAHL_KEY = "familienakte_ki_zweck_v1";
const WEG_KEY = "familienakte_ki_weg_v1";
type KiWeg = "kopieren" | "claude";
const RUECK = "fa-ki-rueckfragen";
const MAX_DOKUMENTE = 12;
const ZIELE = [
  { name: "Claude", url: "https://claude.ai/new" },
  { name: "ChatGPT", url: "https://chatgpt.com/" },
  { name: "Gemini", url: "https://gemini.google.com/app" },
];
const ZWECK_REIHE: KiZweck[] = ["brief", "email", "sortieren", "doku", "app"];
/** Ergebnis zurück in das Feld, aus dem ✦ geöffnet wurde (React-gesteuert: über den Setter des Elements und ein input-Ereignis). */
function insFeld(el: HTMLTextAreaElement | HTMLInputElement, text: string) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")?.set?.call(el, text);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

function lesen<T>(key: string, vorgabe: T): T { try { return { ...vorgabe, ...JSON.parse(workspaceStorage.getItem(key) || "{}") }; } catch { return vorgabe; } }
function schreiben(key: string, wert: unknown) { try { workspaceStorage.setItem(key, JSON.stringify(wert)); } catch { /* ohne Speicher geht es weiter */ } }
const pseudo = () => (window as unknown as { SbkimPseudonym?: Pseudonymisierer }).SbkimPseudonym;

export const OCR_SEITEN = 5;
type OcrPdf = { numPages: number; getPage: (n: number) => Promise<{ getViewport: (o: { scale: number }) => { width: number; height: number }; render: (o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void> } }> };
/** Texterkennung auf dem Gerät (Tesseract aus Workflow PDF, Sitzung F): gescannte PDF-Seiten ohne Textebene und Fotos. */
export async function dokumentTextOcr(file: File): Promise<string> {
  (globalThis as { __ocrLaeufe?: number }).__ocrLaeufe = ((globalThis as { __ocrLaeufe?: number }).__ocrLaeufe || 0) + 1; // nur Zähler für Proben (2.28.122)
  const leinwaende: HTMLCanvasElement[] = [];
  if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
    const lib = await loadPdfJs() as unknown as { getDocument: (o: { data: Uint8Array }) => { promise: Promise<OcrPdf> } };
    const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    for (let n = 1; n <= Math.min(pdf.numPages, OCR_SEITEN); n++) {
      const page = await pdf.getPage(n); const v1 = page.getViewport({ scale: 1 }); const vp = page.getViewport({ scale: 1800 / v1.width });
      const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: x, viewport: vp }).promise; leinwaende.push(c);
    }
  } else if (file.type.startsWith("image/")) {
    const bmp = await createImageBitmap(file); const f = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * f); c.height = Math.round(bmp.height * f);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height); leinwaende.push(c);
  }
  const teile: string[] = [];
  for (const c of leinwaende) { teile.push((await ocrZeilen(c)).map((z) => z.text).join("\n")); c.width = c.height = 0; }
  return teile.filter(Boolean).join("\n\n");
}

export async function dokumentText(file: File): Promise<string> {
  if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
    // Klaus 10.12.2026: ein gescanntes PDF ohne Textebene ging als rohe PDF-Bytes („%PDF-1.7 … stream …“) an die KI – der einfache Weg
    // unten liest Zeichenfolgen aus der Datei. Bei PDF nur pdf.js; leer = Texterkennung (textVon/dokumentTextOcr).
    try { return await pdfText(file); } catch { return ""; }
  }
  return (await inventoryTextHint(file)).textHint;
}

/** Fenster „Mit KI arbeiten“ (✦): derselbe Weg zur KI wie „Mit großer KI sortieren“ und das Pseudo-Fenster (Klaus 28.11.2026).
 *  Ein Feld (wofür: Brief, E-Mail, Sortieren, Dokumentation, App), Unterlagen D01, D02 … in einem Auftrag, pseudonymisiert über
 *  die Maske (Firmen lesbar), Klick zur KI oder „Als Datei“, Antwort einfügen → Rückweg-Prüfung → echte Angaben zurück ins Feld,
 *  aus dem ✦ geöffnet wurde, sonst kopieren oder als Entwurf. */
export function KiAuftragDialog({ seite, initialRequest, documents, records = [], basic = true, profil, zielFeld, readDocument, schreiber, eingang, postFach, mailEntwurf, offen, inWorkflowPdf, mailInAkte, onProfil, onSaveAnswer, onClose, onNotice, onStateChange, wegweiser }: {
  seiteId?: string; seite: string; initialRequest?: string;
  /** Orte der App zum Text (Entwurf Punkt 6), ohne KI und Netz. */
  wegweiser?: Wegweiser;
  documents: LocalDocument[]; records?: FamilyRecordUnion[]; basic?: boolean; profil: MaskeProfil; zielFeld?: HTMLTextAreaElement | HTMLInputElement | null;
  readDocument: (id: string) => Promise<File>;
  /** Schreibwege für bestätigte Vorschläge von Claude; ohne sie sind Vorschläge nicht möglich. */
  schreiber?: import("./claude-werkzeuge").Schreiber;
  /** Für „Direkt mit Claude“: der Eingang der Akte, die Zahl der wartenden Übergaben im Pro-Tresor, das Schreibfenster für einen E-Mail-Entwurf. */
  eingang?: import("../lib/claude-akte.ts").PostEingang[]; postFach?: () => Promise<number>; mailEntwurf?: import("./claude-werkzeuge").MailEntwurf;
  /** Für „Direkt mit Claude“ (2.28.92): was gerade offen ist, der Weg nach Workflow PDF, Mails in den Eingang, die Seite der Masken-Profile. */
  offen?: { docId: string; wo: string } | null; inWorkflowPdf?: (docId: string) => Promise<void> | void; mailInAkte?: (dateien: File[]) => Promise<boolean>; onProfil?: () => void;
  onSaveAnswer: (file: File) => void;
  onClose: () => void; onNotice: (n: Notice) => void; onStateChange: (s: ActionState) => void;
}) {
  const flugRef = useRef<HTMLDivElement | null>(null);
  const groesse = useFensterGroesse(flugRef, "familienakte_ki_fenster_groesse_v1");
  const flug = useVerschiebbar<HTMLDivElement>("familienakte_ki_fenster_lage_v1", { sichtbar: 72, sichtbarLinks: 240, aus: groesse.stufe === "voll", ref: flugRef });
  // Wird das Fenster an seinem Platz größer (klein → normal), kommt es ganz ins Bild; beiseite schiebt man es danach selbst.
  const { einholen } = flug, stufe = groesse.stufe, erstesMal = useRef(true);
  useLayoutEffect(() => { if (erstesMal.current) { erstesMal.current = false; return; } if (stufe === "normal") einholen(); }, [stufe, einholen]);
  const feldText = zielFeld?.isConnected ? zielFeld.value.trim() : "";
  const [zweck, setZweck] = useState<KiZweck>(() => { const z = lesen(WAHL_KEY, { zweck: "brief" as KiZweck }).zweck; return KI_ZWECKE[z] ? z : "brief"; });
  const [weg, setWeg] = useState<KiWeg>(() => { try { return localStorage.getItem(WEG_KEY) === "claude" ? "claude" : "kopieren"; } catch { return "kopieren"; } });
  const wegSetzen = (w: KiWeg) => { setWeg(w); try { localStorage.setItem(WEG_KEY, w); } catch { /* nur für dieses Fenster */ } };
  const [wunsch, setWunsch] = useState(initialRequest || "");
  const [suche, setSuche] = useState("");
  const [gewaehlt, setGewaehlt] = useState<Gewaehlt[]>(() => feldText ? [{ key: "feld", titel: "Text aus dem Feld", text: feldText, lesbar: true }] : []);
  const [lade, setLade] = useState(false);
  const [rueckfragen, setRueckfragen] = useState(() => { try { return localStorage.getItem(RUECK) !== "aus"; } catch { return true; } });
  const [fragen, setFragen] = useState("");
  const [antwort, setAntwort] = useState("");
  const [zurueck, setZurueck] = useState<{ text: string; meldungen: string[]; offen: string[] } | null>(null);
  const p = pseudo();

  useEffect(() => { schreiben(WAHL_KEY, { zweck }); }, [zweck]);
  const rueckfragenSetzen = (b: boolean) => { setRueckfragen(b); try { localStorage.setItem(RUECK, b ? "an" : "aus"); } catch { /* nur für diese Sitzung */ } };

  const stuecke = useMemo(() => gewaehlt.filter((g) => g.lesbar).map((g) => ({ titel: g.titel, text: g.text })), [gewaehlt]);
  const auftrag = useMemo(() => (p ? kiWegAuftrag(p, { zweck, wunsch, stuecke, profil, rueckfragen, seite }) : null), [p, zweck, wunsch, stuecke, profil, rueckfragen, seite]);

  const treffer = useMemo(() => {
    const q = suche.trim().toLocaleLowerCase("de");
    const liste = [...documents].sort((a, b) => (b.documentDate || b.addedAt || "").localeCompare(a.documentDate || a.addedAt || ""));
    return (q ? liste.filter((d) => `${d.originalName} ${d.category} ${d.documentDate || ""}`.toLocaleLowerCase("de").includes(q)) : liste).slice(0, 30);
  }, [documents, suche]);

  const hinzu = async (key: string, titel: string, file: () => Promise<File>) => {
    if (gewaehlt.some((g) => g.key === key)) { setGewaehlt((alt) => alt.filter((g) => g.key !== key)); return; }
    if (gewaehlt.length >= MAX_DOKUMENTE) { onNotice({ kind: "info", text: `Höchstens ${MAX_DOKUMENTE} Unterlagen auf einmal.` }); return; }
    setLade(true);
    try {
      const datei = await file();
      let text = sicherKuerzen(await dokumentText(datei), 40000), ocr = false;
      if (!text.trim() && (/\.pdf$/i.test(datei.name) || datei.type === "application/pdf" || datei.type.startsWith("image/"))) {
        onNotice({ kind: "info", text: `„${titel}“ hat keine Textebene — Texterkennung auf dem Gerät läuft …` });
        try { text = sicherKuerzen(await dokumentTextOcr(datei), 40000); ocr = Boolean(text.trim()); } catch (e) { onNotice({ kind: "error", text: `Texterkennung für „${titel}“ ging nicht: ${(e as Error).message}` }); }
      }
      setGewaehlt((alt) => [...alt, { key, titel, text, lesbar: Boolean(text.trim()), ocr }]);
    } catch (e) {
      onNotice({ kind: "error", text: `„${titel}“ konnte nicht gelesen werden: ${(e as Error).message}` });
    } finally { setLade(false); }
  };
  const dateienHinzu = async (files: File[]) => { for (const f of files) await hinzu(`datei:${f.name}:${f.size}`, f.name, async () => f); };

  // Gerätetest 02.12.2026: „Kopiert“ steht sichtbar am Knopf selbst (die Meldung oben lag am Tablet hinter dem Fenster).
  const [kopiertAn, setKopiertAn] = useState<string | null>(null);
  const kopieren = async (text: string, meldung: string, knopf = "auftrag") => {
    try { await navigator.clipboard.writeText(text); onStateChange("success"); onNotice({ kind: "success", text: meldung }); setKopiertAn(knopf); window.setTimeout(() => setKopiertAn((k) => (k === knopf ? null : k)), 2500); return true; }
    catch { onStateChange("failed"); onNotice({ kind: "error", text: "Der Auftrag konnte nicht automatisch kopiert werden. Bitte markiere den Text unter „Was sieht die KI?“ und kopiere ihn von Hand." }); return false; }
  };
  const bereit = Boolean(auftrag) && !auftrag?.leck && (zweck === "sortieren" ? stuecke.length > 0 : wunsch.trim().length > 0 || stuecke.length > 0);
  const darfHinaus = async (text: string) => { const ja = await fremdFrage(text); if (!ja) onNotice({ kind: "info", text: FREMD_NEIN }); return ja; };
  const zurKi = async (url?: string) => {
    if (!auftrag || !bereit || !await darfHinaus(auftrag.text)) return;
    await kopieren(auftrag.text, "Auftrag kopiert – bei der KI einfügen und senden, dann die Antwort hier einfügen.");
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  };
  const alsDatei = async () => {
    if (!auftrag || !bereit || !await darfHinaus(auftrag.text)) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([auftrag.text], { type: "text/markdown;charset=utf-8" }));
    a.download = `KI-Auftrag-${auftrag.id}.md`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const rueckweg = () => { if (p && auftrag) setZurueck(kiWegZurueck(p, antwort, auftrag)); };
  const insZiel = () => { if (zielFeld?.isConnected && zurueck) { insFeld(zielFeld, zurueck.text); onNotice({ kind: "success", text: "Ergebnis ins Feld übernommen." }); onClose(); } };
  const alsEntwurf = () => {
    if (!zurueck) return;
    onSaveAnswer(new File([zurueck.text], `KI-Ergebnis ${KI_ZWECKE[zweck].name} ${new Date().toISOString().slice(0, 10)}.txt`, { type: "text/plain" }));
    onClose();
  };
  const mitUnterlagen = zweck !== "app";
  const zahl = auftrag ? Object.keys(auftrag.map).length : 0;

  // Schwebendes Fenster (Klaus 01.12.2026): am Kopf ziehen, drei Größen. Die Seite dahinter bleibt sichtbar und bedienbar;
  // geschlossen wird mit ✕ (ein Tipp daneben schließt nicht mehr – sonst wäre das Fenster beim Nachsehen weg).
  // Immer oben (Klaus 01.12.2026, Gerätetest 2.28.89: das offene Postfach verdeckte Fenster und Knopf): das Fenster hängt direkt am
  // <body> und liegt über jedem Vollbild-Rahmen und jedem anderen Dialog der Akte.
  const fenster = <div className="modal-backdrop ki-schwebt" role="presentation"><div ref={flugRef} className={`modal edit-dialog ki-dialog ki-fliegend ki-${groesse.stufe}`} role="dialog" aria-modal="false" aria-labelledby="ki-title"
    style={groesse.stufe === "voll" ? groesse.style : { ...flug.style, ...groesse.style }} data-ki-weg data-ki-stufe={groesse.stufe}>
    <div className="modal-head ki-griff" {...flug.griff} title="Ziehen verschiebt das Fenster. Doppeltipp setzt es zurück."><div><span className="ui-heading-help"><h2 id="ki-title">Mit KI arbeiten</h2><InfoPopover label="Mit KI arbeiten erklären" text="Du schreibst oder sprichst deinen Wunsch und nimmst Unterlagen dazu. Namen, Anschriften und Nummern werden zu Platzhaltern, Firmen und Stellen bleiben lesbar. Ein Tipp auf die KI kopiert den Auftrag und öffnet die Seite. Die Antwort fügst du hier ein; die echten Angaben kommen nur auf diesem Gerät zurück. „KI fragt erst nach“: antworte dort mit den Platzhaltern, nicht mit Namen."/></span><span className="ki-seite">Seite: <strong>{seite}</strong></span></div><span className="ki-kopf-knoepfe">
      {groesse.stufe !== "klein" && <button type="button" className="icon-button" onClick={() => groesse.setStufe("klein")} aria-label="Klein: nur die Eingabe" title="Klein: nur die Eingabe" data-ki-stufe-knopf="klein"><Minus/></button>}
      {groesse.stufe !== "normal" && <button type="button" className="icon-button" onClick={() => groesse.setStufe("normal")} aria-label="Normale Größe" title="Normale Größe" data-ki-stufe-knopf="normal">{groesse.stufe === "voll" ? <Minimize2/> : <Square/>}</button>}
      {groesse.stufe !== "voll" && <button type="button" className="icon-button" onClick={() => groesse.setStufe("voll")} aria-label="Vollbild" title="Vollbild" data-ki-stufe-knopf="voll"><Maximize2/></button>}
      <button type="button" className="icon-button" onClick={onClose} aria-label="Fenster schließen"><X/></button></span></div>

    <div className="ki-weg-wahl" role="radiogroup" aria-label="Weg zur KI" data-ki-weg-wahl>
      <button type="button" role="radio" aria-checked={weg === "kopieren"} className={`ki-wahl ${weg === "kopieren" ? "aktiv" : ""}`} onClick={() => wegSetzen("kopieren")} data-ki-weg-knopf="kopieren">Kopieren und einfügen</button>
      <button type="button" role="radio" aria-checked={weg === "claude"} className={`ki-wahl ${weg === "claude" ? "aktiv" : ""}`} onClick={() => wegSetzen("claude")} data-ki-weg-knopf="claude">✦ Direkt mit Claude</button>
    </div>
    {weg === "claude" ? <Suspense fallback={<p className="fine-print">Wird geladen …</p>}><ClaudeChat seite={seite} documents={documents} records={records} profil={profil} basic={basic} zielFeld={zielFeld} readDocument={readDocument} schreiber={schreiber} eingang={eingang} postFach={postFach} mailEntwurf={mailEntwurf} offen={offen} inWorkflowPdf={inWorkflowPdf} mailInAkte={mailInAkte} onProfil={onProfil} klein={groesse.stufe === "klein"} onGross={() => groesse.setStufe("normal")} onNotice={onNotice} onClose={onClose} wegweiser={wegweiser} vorgabe={initialRequest}/></Suspense> : <>

    <div className="ki-zeile" role="radiogroup" aria-label="Wofür">{ZWECK_REIHE.map((z) => <button key={z} type="button" role="radio" aria-checked={zweck === z} className={`ki-wahl ${zweck === z ? "aktiv" : ""}`} onClick={() => setZweck(z)} data-ki-zweck={z}>{KI_ZWECKE[z].name}</button>)}</div>

    <label><span>{KI_ZWECKE[zweck].frage}</span><div className="dictation-field"><textarea rows={4} value={wunsch} onChange={(event) => setWunsch(event.target.value)} data-ki-wunsch/><DictationButton value={wunsch} onChange={setWunsch} label="Wunsch"/></div></label>
    <WegweiserZeile text={wunsch} wegweiser={wegweiser}/>

    {zweck === "app" && <AppVorschlaege seite={seite} wunsch={wunsch} setWunsch={setWunsch} profil={profil} onNotice={onNotice}/>}

    {mitUnterlagen && <div className="ki-dokumente">
      <div className="ki-zeile"><SuchFeld className="ki-suche-feld" lupe value={suche} onChange={setSuche} placeholder="Unterlage suchen …" ariaLabel="Unterlage suchen" speechLabel="Unterlagensuche" inputProps={{ className: "ki-suche" }}/>
        <label className="button secondary ki-datei"><Upload size={16}/> Dateien hinzufügen<input type="file" hidden multiple accept=".pdf,.txt,.eml,.docx,.doc,.msg,text/*,image/*" onChange={(event) => { const f = [...(event.target.files || [])]; event.target.value = ""; void dateienHinzu(f); }}/></label></div>
      {suche.trim() && <ul className="ki-liste" aria-label="Unterlagen der Akte">{treffer.map((d) => { const an = gewaehlt.some((g) => g.key === d.id); return <li key={d.id}><label><input type="checkbox" checked={an} disabled={lade} onChange={() => void hinzu(d.id, d.originalName, () => readDocument(d.id))}/> <span>{d.originalName}</span><small>{d.category}{d.documentDate ? ` · ${d.documentDate}` : ""}</small></label></li>; })}
        {!treffer.length && <li className="fine-print">Keine Unterlage gefunden.</li>}</ul>}
      {gewaehlt.length > 0 && <p className="fine-print" data-ki-stuecke>{gewaehlt.map((g, i) => `D${String(i + 1).padStart(2, "0")} ${g.titel}${g.lesbar ? g.ocr ? " (per Texterkennung gelesen — bitte prüfen)" : "" : " (kein lesbarer Text, geht nicht mit)"}`).join(" · ")}</p>}
    </div>}

    <label className="ki-haken"><input type="checkbox" checked={rueckfragen} onChange={(e) => rueckfragenSetzen(e.target.checked)} data-ki-rueckfragen/> KI fragt erst nach</label>
    {!p && <p className="fine-print">Der Baustein zum Unkenntlichmachen ist nicht geladen. Ohne ihn geht nichts hinaus.</p>}
    {auftrag?.leck && <p className="fine-print" data-ki-leck>Achtung: „{auftrag.leck}“ steht noch im Klartext, so geht nichts hinaus.</p>}
    {auftrag && auftrag.zurueckgehalten.length > 0 && <p className="fine-print">Zurückgehalten: {auftrag.zurueckgehalten.join(", ")}</p>}
    <div className="modal-actions" data-ki-wege style={{ justifyContent: "flex-start", flexWrap: "wrap" }}>
      {ZIELE.map((z) => <button key={z.name} type="button" className="button secondary" disabled={!bereit} onClick={() => void zurKi(z.url)} data-ki-ziel={z.name}><Copy size={15}/> {z.name}</button>)}
      <button type="button" className="button secondary" disabled={!auftrag || Boolean(auftrag.leck)} onClick={() => { if (auftrag) void darfHinaus(auftrag.text).then((ja) => ja && kopieren(auftrag.text, "Auftrag kopiert – bei der KI einfügen und senden.")); }} data-ki-kopieren>{kopiertAn === "auftrag" ? <><Check size={15}/> Kopiert</> : <><Copy size={15}/> Auftrag kopieren</>}</button>
      <button type="button" className="button secondary" disabled={!bereit} onClick={() => void alsDatei()} data-ki-datei><Download size={15}/> Als Datei</button>
      <button type="button" className="button secondary" onClick={() => { onClose(); grossesKiFenster(); }} title="Mehr Platz: ganze Ordner, Fotos, Wörter von Hand verdecken, Bildstellen abdecken, Mistral mit eigenem Schlüssel" data-ki-gross><Maximize2 size={15}/> Großes Fenster</button>
    </div>

    {auftrag && <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
      <details className="edit-prompt-preview" style={{ flex: "1 1 260px", minWidth: 0 }} data-ki-sieht>
        <summary>Was sieht die KI?</summary>
        <textarea readOnly rows={8} value={auftrag.text} onFocus={(event) => event.currentTarget.select()} aria-label="Das sieht die KI" style={{ width: "100%", fontFamily: "ui-monospace, monospace", fontSize: 12 }} data-ki-sieht-text/>
      </details>
      {zahl > 0 && <details style={{ flex: "1 1 260px", minWidth: 0 }} data-ki-wer>
        <summary>Wer ist wer? ({zahl})</summary>
        <ul style={{ margin: "6px 0", paddingLeft: 18 }}>{Object.entries(auftrag.map).sort(([a], [b]) => a.localeCompare(b, "de", { numeric: true })).map(([t, w]) => <li key={t}><code>{t}</code> = {w}</li>)}</ul>
        <label>Fragen der KI hier einfügen – sie erscheinen mit den echten Angaben<textarea rows={3} value={fragen} onChange={(e) => setFragen(e.target.value)} data-ki-fragen/></label>
        {fragen.trim() && p && <p style={{ whiteSpace: "pre-wrap" }} data-ki-fragen-klar>{fragenKlar(p, fragen, auftrag)}</p>}
        <p className="fine-print">Bei der KI antwortest du mit den Platzhaltern, nicht mit den Namen.</p>
      </details>}
    </div>}

    <div className="ki-rueckweg"><strong><Undo2 size={16}/> Antwort der KI</strong>
      <textarea rows={4} value={antwort} onChange={(event) => setAntwort(event.target.value)} placeholder="Antwort hier einfügen …" aria-label="Antwort der KI" data-ki-antwort/>
      <div className="modal-actions"><button type="button" className="button secondary" disabled={!antwort.trim() || !p || !auftrag} onClick={rueckweg} data-ki-zurueck>Echte Angaben einsetzen</button></div>
      {zurueck && <>
        {zurueck.meldungen.length > 0 && <ul className="fine-print" data-ki-meldungen>{zurueck.meldungen.slice(0, 8).map((m, i) => <li key={i}>{m}</li>)}</ul>}
        {zurueck.offen.length > 0 && <p className="fine-print">Unbekannte Platzhalter: {zurueck.offen.join(", ")}</p>}
        <textarea rows={6} value={zurueck.text} onChange={(e) => setZurueck({ ...zurueck, text: e.target.value })} aria-label="Ergebnis mit echten Angaben" data-ki-ergebnis/>
        <div className="modal-actions">
          {zielFeld?.isConnected && <button type="button" className="button primary" onClick={insZiel} data-ki-ins-feld>Ins Feld übernehmen</button>}
          <button type="button" className="button secondary" onClick={() => void kopieren(zurueck.text, "Ergebnis kopiert.", "ergebnis")} data-ki-ergebnis-kopieren>{kopiertAn === "ergebnis" ? <><Check size={17}/> Kopiert</> : <><Copy size={17}/> Kopieren</>}</button>
          <button type="button" className={zielFeld?.isConnected ? "button secondary" : "button primary"} onClick={alsEntwurf} data-ki-entwurf><FileText size={17}/> Als Entwurf ablegen</button></div></>}
    </div>
    </>}
  </div></div>;
  return typeof document !== "undefined" ? createPortal(fenster, document.body) : fenster;
}
