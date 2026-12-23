// Lädt den Kern von Workflow PDF (public/wfpdf/, byte-1:1, Pins in public/wfpdf/HERKUNFT.json) erst, wenn er gebraucht wird.
// Familienakte-eigener Klebstoff (Sitzung F): Pfade, Rückrufe des Scanners, Texterkennung für Scans.
// Alles liegt im Paket — keine Verbindung nach außen, geht offline und bei ausgeschaltetem Internetschalter.

import { herzschlag } from "../stapel-werkzeug/herzschlag";
import { seitenWoerter, unsicherMarkieren, zeichenBerichtigen } from "../stapel-werkzeug/kern/unsicher.ts";
import { stammZeile, type Stamm } from "../stapel-werkzeug/kern/stammdaten.ts";
import { stammGemerkt } from "./stammdaten";
import { reinBinden } from "./pdf-rein";

type PdfLibNs = { PDFDocument: { load: (b: Uint8Array, o?: unknown) => Promise<unknown> } };
export type WfpExport = { exportieren: (doc: unknown, bytes: Uint8Array, modus: "fest" | "ausfuellbar" | "vorlage", opt?: { schrift?: Uint8Array; unicodeFelder?: boolean }) => Promise<{ bytes: Uint8Array; hinweise: string[] }> };
export type WfpKandidat = { type: "text" | "check"; x: number; y: number; w: number; h: number; label?: string; quelle?: string };
export type WfpErkennung = {
  schonBelegt: (feld: WfpKandidat, items: Array<{ str: string; x: number; y: number; w: number; h: number }>, img: ImageData, inhalt?: string) => string;
  linienErkennung: (img: ImageData) => WfpKandidat[];
  beschrifte: (felder: WfpKandidat[], items: Array<{ str: string; x: number; y: number; w: number; h: number }>) => void;
};
export type WfpReinigung = { versteckt: (st: { s: string; x: number; y: number; w: number; fh: number }, img: ImageData, scale: number) => string | null; grundSatz: (g: string) => string };
export type WfpSchloss = { zu: (passwort: string, klartext: string) => Promise<unknown>; auf: (passwort: string, paket: unknown) => Promise<string>; istPaket: (d: unknown) => boolean };
type WfpScanner = { oeffnen: (opt: Record<string, unknown>) => unknown; pfade: (p: Record<string, string>) => unknown; zustand: () => Record<string, unknown> | null; hinzu: (f: File[]) => Promise<void> };
type Fenster = Window & { WFP?: { Export?: WfpExport; Erkennung?: WfpErkennung; Reinigung?: WfpReinigung; Scanner?: WfpScanner; wegeAus?: string[] }; PDFLib?: PdfLibNs; WERKSTATT_SCHLUESSEL?: WfpSchloss; fontkit?: unknown;
  Tesseract?: { createWorker: (sprache: string, oem: number, opt: Record<string, unknown>) => Promise<TessWorker> } };
type TessWorker = { recognize: (bild: HTMLCanvasElement, o?: unknown, a?: unknown) => Promise<{ data: { leser?: string; unsicherSchwelle?: number; blocks?: Array<{ paragraphs?: Array<{ lines?: Array<{ text?: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } }> }> }> } }>; terminate: () => Promise<void>; setParameters?: (p: Record<string, string>) => Promise<unknown> };
const w = () => window as Fenster;

export const basis = () => new URL("wfpdf/", document.baseURI).href;
// Scanic und Tesseract liegen nur einmal im Paket: im Klon von Workflow PDF (public/apps/workflow-pdf/vendor/, byte-1:1).
export const vendorBasis = () => new URL("apps/workflow-pdf/vendor/", document.baseURI).href;
const geladen = new Map<string, Promise<void>>();
function skript(datei: string) {
  // Einzeldatei (scripts/build-single-file.mjs): dort steht ein Teil des Kerns schon eingebettet in der Seite.
  if ((window as Window & { __FA_KERN_EINGEBETTET?: string[] }).__FA_KERN_EINGEBETTET?.includes(datei)) return Promise.resolve();
  const url = new URL(datei, basis()).href;
  let p = geladen.get(url);
  if (!p) {
    p = new Promise<void>((ok, nein) => {
      const s = document.createElement("script"); s.src = url; s.async = false;
      s.onload = () => ok(); s.onerror = () => nein(new Error(`Baustein von Workflow PDF fehlt (${datei}).`));
      document.head.appendChild(s);
    });
    p.catch(() => geladen.delete(url));
    geladen.set(url, p);
  }
  return p;
}
function stil(href: string) {
  if (document.querySelector(`link[data-wfpdf-stil="${href}"]`)) return Promise.resolve();
  return new Promise<void>((ok, nein) => {
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = new URL(href, document.baseURI).href; l.setAttribute("data-wfpdf-stil", href);
    l.onload = () => ok(); l.onerror = () => nein(new Error("Stil des Scanners fehlt.")); document.head.appendChild(l);
  });
}

export async function kernExport() { await skript("pdf-lib.min.js"); await reinBinden(); await skript("export.js"); return w().WFP!.Export!; }
export async function kernErkennung() { await skript("erkennung.js"); return w().WFP!.Erkennung!; }
export async function kernReinigung() { await skript("reinigung.js"); return w().WFP!.Reinigung!; }
export async function kernSchloss() { await skript("schluesseltresor.js"); return w().WERKSTATT_SCHLUESSEL!; }

/** Noto Sans (ganz eingebettet, nie als Teilmenge — Befund aus Workflow PDF) für Einträge, die Helvetica nicht kann. */
let schriftBytes: Promise<Uint8Array> | null = null;
export async function unicodeSchrift() {
  await skript("fontkit.umd.min.js");
  if (!schriftBytes) schriftBytes = fetch(new URL("fonts/NotoSans-Regular.ttf", basis()).href).then(async (r) => { if (!r.ok) throw new Error("Schrift fehlt"); return new Uint8Array(await r.arrayBuffer()); });
  schriftBytes.catch(() => { schriftBytes = null; });
  return schriftBytes;
}
export const brauchtUnicode = (texte: string[]) => texte.some((t) => /[^\u0000-ÿ€„“”‚‘’–—…•]/.test(t));

// ---------- Rückrufe des Scanners (dieselben wie in Workflow PDF, BookLedgerPro und den WorkFlohs) ----------
const h = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]!));
let toastUhr = 0;
export function wfpToast(text: string, ms = 4200) {
  let t = document.getElementById("wfpdf-toasts");
  if (!t) { t = document.createElement("div"); t.id = "wfpdf-toasts"; t.setAttribute("aria-live", "polite"); document.body.appendChild(t); }
  const e = document.createElement("div"); e.className = "wfpdf-toast"; e.textContent = String(text);
  t.replaceChildren(e); window.clearTimeout(toastUhr); toastUhr = window.setTimeout(() => e.remove(), ms);
}
function scanDialog(html: string, onMount?: (d: HTMLElement, zu: () => void) => void) {
  const g = document.createElement("div"); g.className = "scan-dlg-grund";
  g.innerHTML = `<div class="scan-dlg" role="dialog" aria-modal="true">${html}</div>`;
  const zu = () => { g.remove(); document.removeEventListener("keydown", esc); };
  const esc = (e: KeyboardEvent) => { if (e.key === "Escape") zu(); };
  g.addEventListener("click", (e) => { if (e.target === g) zu(); });
  document.addEventListener("keydown", esc); document.body.appendChild(g);
  if (onMount) onMount(g.querySelector(".scan-dlg") as HTMLElement, zu);
  return zu;
}
function scanFrage(titel: string, text: string, ja?: string, nein?: string) {
  return new Promise<boolean>((res) => scanDialog(`<h2>${h(titel)}</h2><div>${text}</div><div class="zeile"><button class="knopf" data-n>${h(nein || "Abbrechen")}</button><button class="knopf rot" data-j>${h(ja || "OK")}</button></div>`,
    (d, zu) => { (d.querySelector("[data-j]") as HTMLButtonElement).onclick = () => { zu(); res(true); }; (d.querySelector("[data-n]") as HTMLButtonElement).onclick = () => { zu(); res(false); }; }));
}
function scanFortschritt(titel: string) {
  let el: HTMLElement | null = null, tx: HTMLElement | null = null;
  const zu = scanDialog(`<h2>${h(titel)}</h2><div class="fortschritt"><i></i></div><p class="hinweis" data-t>…</p>`, (d) => { el = d.querySelector(".fortschritt i"); tx = d.querySelector("[data-t]"); });
  return { setze(anteil: number, text?: string) { if (el) el.style.width = `${Math.round(Math.min(1, Math.max(0, anteil)) * 100)}%`; if (tx && text) tx.textContent = text; }, zu };
}
function laden(name: string, bytes: Uint8Array, typ?: string) {
  const blob = new Blob([bytes as BlobPart], { type: typ || "application/pdf" }); const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000); return blob;
}

/** Öffnet den Scanner von Workflow PDF über der App. `fertig` bekommt das PDF (mit Textebene, „Durchsuchbar“ an). */
export async function scannen(opt: { titel?: string; fertigText?: string; name?: string; fertig: (file: File) => void | Promise<void> }) {
  await stil("wfpdf-fa/scanner.css");
  for (const d of ["pdf-lib.min.js", "scan-bild.js", "blatt.js", "zip.js", "scanner.js"]) await skript(d);
  await reinBinden();
  const SC = w().WFP!.Scanner!;
  w().WFP!.wegeAus = ["chrome", "kiErkennen", "chatgpt"]; // 2.28.139: ChatGPT bekäme das Seitenbild unverdeckt – gibt es in der Akte nicht (Kern ab 1.2.15; bis dahin wfpdf-fa/scanner.css)
  const b = basis();
  const vb = vendorBasis();
  SC.pfade({ vendor: b, scanic: `${vb}scanic/`, ocr: vb });
  SC.oeffnen({
    titel: opt.titel || "Unterlage scannen", fertigText: opt.fertigText || "Weiter zum Ausfüllen", name: opt.name,
    ort: "in der Familienakte", ortKurz: "in der Familienakte",
    toast: wfpToast, dialog: scanDialog, frage: scanFrage, fortschritt: scanFortschritt, laden, ablegen: null,
    fertig: async (bytes: Uint8Array, info: { name?: string }) => {
      const name = `${String(info?.name || "Scan").replace(/[\\/:*?"<>|]+/g, "_").trim() || "Scan"}.pdf`;
      await opt.fertig(new File([bytes as BlobPart], name, { type: "application/pdf" }));
    },
  });
  const st = SC.zustand(); if (st) st.durchsuchbar = true;   // Textebene: damit gehen Scans unkenntlich an die KI und die Felder bekommen Beschriftungen
  (await import("./scan-hinweis")).scanHinweisAnbinden();   // B2: ⓘ an gesperrten Knöpfen
}

// ---------- Texterkennung für Scans und Bilder (Tesseract aus Workflow PDF, auf dem Gerät) ----------
export type OcrZeile = { text: string; x: number; y: number; w: number; h: number; /** unsichere Wörter (Tesseract-Sicherheit < 70): Lage im Text */ unsicher?: Array<{ s: number; l: number; /** Lage des Worts auf der Seite in % (aus der Wort-Box der Erkennung) */ b?: { x: number; y: number; w: number; h: number } }> };
let ocr: Promise<TessWorker> | null = null;
async function ocrWorker() {
  if (!ocr) ocr = (async () => {
    const t = `${vendorBasis()}tesseract/`;
    // Lesekern (Seiten putzen, PaddleOCR „Genau“, Wortebene) bindet sich an Tesseract, bevor es geladen ist
    await (await import("./lesekern")).lesekernAnbinden();
    await skript(`${t}tesseract.min.js`);
    // 2.28.122: jeder Fortschritt der Erkennung ist ein Herzschlag – eine lange Seite zählt nicht als Stillstand (Laufzeile des Stapel-Pakets)
    const worker = await w().Tesseract!.createWorker("deu", 1, { workerPath: `${t}worker.min.js`, corePath: t, langPath: `${t}lang`, gzip: false, cacheMethod: "none", logger: () => herzschlag() });
    // Leinwände tragen keine Auflösung; ohne Angabe schätzt Tesseract sie und meldet das auf der Konsole („Estimating resolution …“)
    await worker.setParameters?.({ user_defined_dpi: "300" }).catch(() => undefined);
    // Rückfall „geputzt leer → ungeputzt“ hängt der Lesekern-Anschluss an jeden Worker (app/lesekern.ts rueckfallAnbinden)
    return worker;
  })();
  ocr.catch(() => { ocr = null; });
  return ocr;
}
/** Zeilen einer gezeichneten Seite, Lage in Prozent (wie die Felder). Zeilen unter 30 % Sicherheit fallen weg. */
/** Wörter mit geringerer Sicherheit der Texterkennung gelten als unsicher (rot unterstrichen im PDF-Leser). */
export const UNSICHER_UNTER = 70;
export async function ocrZeilen(c: HTMLCanvasElement): Promise<OcrZeile[]> {
  const worker = await ocrWorker();
  const r = await worker.recognize(c, {}, { blocks: true, text: false });
  const out: OcrZeile[] = [];
  // 2.28.115 Block G: Seiten-Wörterbuch (sicher erkannte Wörter dieser Seite) – bekannte Wörter bei mittlerer Sicherheit nicht markieren
  type Wort = { text?: string; confidence?: number; bbox?: { x0: number; y0: number; x1: number; y1: number } };
  const alleWoerter: Wort[] = [];
  for (const bl of r.data.blocks || []) for (const pa of bl.paragraphs || []) for (const li of pa.lines || []) alleWoerter.push(...((li as { words?: Wort[] }).words || []));
  const bekannt = seitenWoerter(alleWoerter);
  for (const w of (globalThis as { __faStamm?: Stamm }).__faStamm?.woerter || []) bekannt.add(w.toLocaleLowerCase("de")); // Namen/Anschrift der Personen: bekannt
  const g = globalThis as { __faStamm?: Stamm; __unsicherFilterAus?: boolean; __unsicherMessen?: Array<{ wort: string; sicherheit: number; vorher: boolean; nachher: boolean }> };
  for (const bl of r.data.blocks || []) for (const pa of bl.paragraphs || []) for (const li of pa.lines || []) {
    let t = String(li.text || "").replace(/\s+/g, " ").trim();
    if (!t || li.confidence < 30 || !/[\p{L}\p{N}]/u.test(t)) continue;
    const b = li.bbox;
    // unsichere Wörter (Klaus 09.12.: „markieren, damit er sie selbst korrigieren kann“): Lage im Zeilentext, der Reihe nach gesucht
    const unsicher: NonNullable<OcrZeile["unsicher"]> = []; let ab = 0;
    // Grenze des Lesekerns (Tesseract 0,63 · PaddleOCR 0,52), sonst 70 %; Proben dürfen sie anheben
    const grenze = (globalThis as { __unsicherUnter?: number }).__unsicherUnter ?? (typeof r.data.unsicherSchwelle === "number" ? r.data.unsicherSchwelle * 100 : UNSICHER_UNTER);
    for (const wo of (li as { words?: Wort[] }).words || []) {
      const wt = String(wo.text || "").trim(); if (!wt) continue;
      const k = t.indexOf(wt, ab); if (k < 0) continue;
      // Klaus 10.12.2026: die Markierung saß neben dem Wort (Lage aus Buchstabenanteil der Zeile geschätzt) – jetzt die Wort-Box der Erkennung
      const vorher = (wo.confidence ?? 100) < grenze && /[\p{L}\p{N}]/u.test(wt);
      // Klaus 10.12.2026: O/0 und T/1 verwechselt – im Zahl-/Wort-Zusammenhang berichtigen (gleiche Länge), B/3/8 nie raten; beides markieren
      const zb = g.__unsicherFilterAus ? { wort: wt, geaendert: false, zweifel: false } : zeichenBerichtigen(wt, bekannt);
      if (zb.geaendert) t = t.slice(0, k) + zb.wort + t.slice(k + wt.length); // „VV“ → „W“ ist kürzer: die folgenden Wörter werden im neuen Text gesucht
      ab = k + zb.wort.length;
      const nachher = g.__unsicherFilterAus ? vorher : zb.geaendert || zb.zweifel || unsicherMarkieren(zb.wort, wo.confidence ?? 100, grenze, bekannt);
      g.__unsicherMessen?.push({ wort: zb.wort, roh: wt, sicherheit: wo.confidence ?? 100, vorher, nachher } as never);
      if (nachher) { const wb = wo.bbox; unsicher.push({ s: k, l: zb.wort.length, ...(wb && wb.x1 > wb.x0 && wb.y1 > wb.y0 ? { b: { x: wb.x0 / c.width * 100, y: wb.y0 / c.height * 100, w: (wb.x1 - wb.x0) / c.width * 100, h: (wb.y1 - wb.y0) / c.height * 100 } } : {}) }); }
    }
    // 2.28.121 B Punkt 12: Stammdaten der Personen (Steuer-ID, Versicherungsnummer, IBAN) per Prüfziffer – automatisch nur bei eindeutigem
    // Treffer und gleich lang (die Lage der Markierungen bleibt), immer markiert; ein fremdes Zeichen = nur markiert (Vorschlag). Nie ins Netz.
    const st = g.__faStamm;
    if (st && !g.__unsicherFilterAus) {
      const sz = stammZeile(t, st);
      for (const tr of sz.treffer) { if (!unsicher.some((u) => u.s === tr.s && u.l === tr.l)) unsicher.push({ s: tr.s, l: tr.l }); if (tr.auto) stammGemerkt(tr.alt, tr.neu); }
      t = sz.text;
    }
    out.push({ text: t, x: b.x0 / c.width * 100, y: b.y0 / c.height * 100, w: (b.x1 - b.x0) / c.width * 100, h: (b.y1 - b.y0) / c.height * 100, ...(unsicher.length ? { unsicher } : {}) });
  }
  return out;
}

// ---------- Briefkopf (Klaus 2026-11-01, Antwort 4): briefkopf.js aus Workflow PDF, byte-1:1 im Klon ----------
type Briefkopf = { lesen: (zeilen: string[], opt?: Record<string, unknown>) => { datum?: { wert?: string } | null; absender?: { wert?: string } | null } };
/** Liest Absender, Datum … aus Textzeilen. Lädt den Baustein erst beim ersten Gebrauch. */
export async function briefkopfLesen(zeilen: string[]) {
  const fw = window as Window & { WFP?: { Briefkopf?: Briefkopf } };
  if (!fw.WFP?.Briefkopf) await skript(new URL("apps/workflow-pdf/assets/briefkopf.js", document.baseURI).href);
  return fw.WFP!.Briefkopf!.lesen(zeilen.slice(0, 400));
}

// ---------- Prüfbericht auf Wahl (Klaus 2026-11-01, Antwort 3: „Ja, auf manuelle Wahl … Amtspost braucht das nicht“) ----------
// Der Prüfkern von Workflow PDF (pruefer-formate/-mail/-anhang.js) und die Namen der Befunde (eingang.js) liegen byte-1:1 im Klon.
// eingang.js lädt den Kern relativ zur Seite — das passt in der Akte nicht; deshalb lädt dieser Klebstoff ihn selbst und rechnet
// den Stand nach derselben Regel: ein Befund aus WARN = Warnung, sonst sauber, und was nicht lief, heißt „ungeprüft“ mit Grund.
type PruefKern = { pruefe: (name: string, b: Uint8Array) => Promise<{ befunde: Array<{ kennung: string; satz: string }>; hinweise: string[]; art: string; bildUngeprueft?: boolean }>;
  pfade: (p: Record<string, string>) => unknown };
/** Prüfliste für Texte (pruefer-mail.js im Klon von Workflow PDF, byte-1:1): findet Anweisungen an eine KI und unsichtbare
 *  Zeichen. „Direkt mit Claude“ prüft damit jedes Stück, bevor es hinausgeht (lib/claude-tor.ts). Fehlt sie: null. */
export async function prueflisteLaden(): Promise<{ pruefeMail: (roh: string) => { stellen?: Array<{ kennung: string }> } } | null> {
  try {
    await skript(new URL("apps/workflow-pdf/assets/pruefer-mail.js", document.baseURI).href);
    return (window as Window & { PrueferMail?: { pruefeMail: (roh: string) => { stellen?: Array<{ kennung: string }> } } }).PrueferMail || null;
  } catch { return null; }
}

export type PruefErgebnis = { stand: "warnung" | "sauber" | "ungeprueft"; funde: Array<{ kennung: string; name: string; satz: string }>; hinweise: string[]; zeit: string };
export async function dateiPruefen(name: string, daten: Blob): Promise<PruefErgebnis> {
  const zeit = new Date().toISOString();
  try {
    const k = new URL("apps/workflow-pdf/", document.baseURI).href;
    const fw = window as Window & { PrueferAnhang?: PruefKern; WFP?: { Eingang?: { WARN: string[]; NAME: Record<string, string> } } };
    for (const d of ["assets/pruefer-formate.js", "assets/pruefer-mail.js", "assets/pruefer-anhang.js", "assets/eingang.js"]) await skript(k + d);
    const A = fw.PrueferAnhang, E = fw.WFP?.Eingang;
    if (!A?.pruefe || !E) throw new Error("der Prüfkern meldet sich nicht");
    A.pfade({ pdfjs: `${k}vendor/pdfjs/`, tesseract: `${k}vendor/tesseract/` });
    const r = await A.pruefe(name, new Uint8Array(await daten.arrayBuffer()));
    const funde = r.befunde.filter((x) => E.WARN.includes(x.kennung)).map((x) => ({ kennung: x.kennung, name: E.NAME[x.kennung] || x.kennung, satz: x.satz }));
    return { stand: funde.length ? "warnung" : r.bildUngeprueft ? "ungeprueft" : "sauber", funde, hinweise: r.hinweise || [], zeit };
  } catch (e) {
    return { stand: "ungeprueft", funde: [], hinweise: [`Die Prüfung lief nicht: ${e instanceof Error ? e.message : String(e)}`], zeit };
  }
}
