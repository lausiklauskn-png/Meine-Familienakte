/** „Genau im Hintergrund“ (2.28.122, HS4 Punkt 5c; Klaus' Wahl: nach der Übergabe genau nachlesen, Original bleibt unverändert).
 *
 *  Nach dem Ablegen gescannter Unterlagen (aus dem Datei-Organizer oder aus „Stapel prüfen“) liest die Akte sie im Hintergrund noch einmal
 *  mit „Genau“ (PaddleOCR). Warteliste mit Laufzeile oben in der Hülle („Genau lesen“, Anhalten/Weiter), wach gehalten (Android),
 *  Fortsetzen nach einem Neustart (je Unterlage von vorn). Ergebnis: Textauszug (Suche) und kleiner Zeilen-Stand je Seite im Register
 *  (`dokumentGenauSetzen`); bestätigte Berichtigungen (Lernpaare) gehen vor. Die Bedeutungssuche wird danach neu berechnet (Ereignis).
 *  Das Original bleibt unverändert – die Textschicht entsteht beim Teilen/Weitergeben/„lesbare Kopie“ aus diesem Stand (`mitTextschicht`). */
import { vorgangEnde, vorgangMelden, VORGANG_STEUERN } from "../lib/hintergrund";
import { laufText } from "../stapel-werkzeug/aktiv-text.ts";

const SCHLUESSEL = "familienakte-genau-warteliste-v1";
export const GENAU_ID = "genau-lesen";
export const BEDEUTUNG_NEU = "familienakte:bedeutung-neu";
/** `fristen`: der ganze Text wurde beim Ankommen nicht gelesen (alte oder lange Unterlage) – danach auf kommende Fristen durchsehen. */
export type GenauStand = { liste: Array<{ id: string; name: string; fristen?: boolean }>; angehalten: boolean; fertig: number; /** gelesen, aber kein Text darin */ ohne?: number };
const alt = () => !!(globalThis as { __textLesenAlt?: boolean }).__textLesenAlt; // Gegenprobe: Stand bis 2.28.138

function lesen(): GenauStand {
  try { const j = JSON.parse(localStorage.getItem(SCHLUESSEL) || "null"); if (j && Array.isArray(j.liste)) return { liste: j.liste.filter((x: { id?: unknown }) => typeof x?.id === "string"), angehalten: !!j.angehalten, fertig: Number(j.fertig) || 0, ohne: Number(j.ohne) || 0 }; } catch { /* leer */ }
  return { liste: [], angehalten: false, fertig: 0 };
}
function schreiben(s: GenauStand) { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(s)); } catch { /* nur in dieser Sitzung */ } }
export const genauStand = () => lesen();

/** Lässt sich darin Text lesen? PDF und Fotos. */
export const textLesbar = (d: { name: string; mime?: string }) => /^(application\/pdf|image\/(jpeg|png|webp))/.test(d.mime || "") || /\.(pdf|jpe?g|png|webp)$/i.test(d.name);
/** Gescannte Unterlagen (PDF/Bild) vormerken; schon vorgemerkte nicht doppelt. `fristen`: danach auch auf kommende Fristen durchsehen;
 *  `weiter`: ausdrücklich gestartet („Text lesen“) – ein angehaltener Lauf geht weiter. */
export function genauVormerken(docs: Array<{ id: string; name: string; mime?: string }>, o: { fristen?: boolean; weiter?: boolean } = {}) {
  const s = lesen(); const da = new Set(s.liste.map((x) => x.id));
  for (const d of docs) if (!da.has(d.id) && textLesbar(d)) { s.liste.push({ id: d.id, name: d.name, ...(o.fristen ? { fristen: true } : {}) }); da.add(d.id); }
  if (o.weiter) s.angehalten = false;
  schreiben(s);
  return s.liste.length;
}

type Zeile = { text: string; x?: number; y: number; w?: number; h?: number };
type Dienste = {
  datei: (id: string) => Promise<File>;
  /** Text aller Seiten, durch Seitenvorschub getrennt (eigene Textebene und Erkanntes); `seiten` nur Erkanntes, null = eigene Textebene */
  setzen: (id: string, text: string, seiten: Array<Zeile[] | null>) => Promise<unknown>;
  fristen?: (id: string, text: string, name: string) => Promise<unknown>;
  /** Proben dürfen die Erkennung stellen; sonst Lesekern „Genau“ */
  ocr?: (c: HTMLCanvasElement) => Promise<Zeile[]>;
  nachher?: () => void | Promise<void>;
};

let laeuft = false, haltWunsch = false;
const OCR_BREITE = 1800;

type Seite = { zeilen: Zeile[] | null; text: string };
const gelesen = (zeilen: Zeile[]): Seite => ({ zeilen, text: zeilen.map((z) => z.text).join("\n") });
async function seitenLesen(file: File, ocr: (c: HTMLCanvasElement) => Promise<Zeile[]>, je: (i: number, n: number) => boolean): Promise<Array<Seite> | null> {
  const out: Seite[] = [];
  if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
    const { loadPdfJs } = await import("./file-viewer");
    const lib = await loadPdfJs() as unknown as { getDocument: (o: { data: Uint8Array }) => { promise: Promise<{ numPages: number; getPage: (n: number) => Promise<{ getViewport: (o: { scale: number }) => { width: number; height: number }; getTextContent: () => Promise<{ items: Array<{ str?: string; hasEOL?: boolean }> }>; render: (o: unknown) => { promise: Promise<void> } }>; destroy?: () => Promise<void> }> } };
    const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    try {
      for (let i = 1; i <= pdf.numPages; i++) {
        if (!je(i, pdf.numPages)) return null;
        const page = await pdf.getPage(i);
        const eigen = (await page.getTextContent().catch(() => ({ items: [] }))).items.map((x) => (x.str || "") + (x.hasEOL ? "\n" : " ")).join("").replace(/[ \t]+/g, " ").trim();
        if (eigen.length > 40) { out.push({ zeilen: null, text: alt() ? "" : eigen }); continue; } // eigene Textebene: nichts zu lesen
        const v1 = page.getViewport({ scale: 1 }); const vp = page.getViewport({ scale: OCR_BREITE / v1.width });
        const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: x, viewport: vp, intent: "print" }).promise; // ohne requestAnimationFrame (auch bei dunklem Bildschirm)
        try { out.push(gelesen(await ocr(c))); } finally { c.width = c.height = 0; }
      }
    } finally { await pdf.destroy?.().catch(() => undefined); }
  } else {
    if (!je(1, 1)) return null;
    const bmp = await createImageBitmap(file); const f = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * f); c.height = Math.round(bmp.height * f);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
    try { out.push(gelesen(await ocr(c))); } finally { c.width = c.height = 0; }
  }
  return out;
}

async function genauOcr(c: HTMLCanvasElement): Promise<Zeile[]> {
  const lk = await import("./lesekern");
  const roh = await lk.mitGenau(async () => (await (await import("./wfpdf-kern")).ocrZeilen(c)).map((z) => ({ text: z.text, y: z.y, x: z.x, w: z.w, h: z.h })));
  // bestätigte Berichtigungen (Lernpaare) gehen vor
  const [{ lernpaareAnwenden }, { stapelLernpaareLesen }] = await Promise.all([import("../stapel-werkzeug/kern/index.ts"), import("./stapel-namen")]);
  return lernpaareAnwenden(roh, stapelLernpaareLesen() || []) as Zeile[];
}

const melden = (m: Parameters<typeof vorgangMelden>[0] extends infer T ? Omit<T & object, "id" | "name"> : never) => vorgangMelden({ id: GENAU_ID, name: "Genau lesen", ...m });

/** Arbeitet die Warteliste ab (eine Unterlage nach der anderen). Läuft schon einer oder ist angehalten: nichts. */
export async function genauLauf(d: Dienste): Promise<number> {
  const s0 = lesen(); if (laeuft || s0.angehalten || !s0.liste.length) { if (s0.angehalten && s0.liste.length) melden({ text: `Angehalten – ${s0.liste.length} ${s0.liste.length === 1 ? "Unterlage wartet" : "Unterlagen warten"}`, steuern: "weiter" }); return 0; }
  laeuft = true; haltWunsch = false; let n = 0;
  const { arbeitDienst } = await import("./arbeit-dienst");
  await arbeitDienst.start("Genau lesen", "Familienakte liest genau", () => { haltWunsch = true; }).catch(() => undefined);
  try {
    while (true) {
      const s = lesen(); const ein = s.liste[0]; if (!ein) break;
      if (haltWunsch) { schreiben({ ...s, angehalten: true }); melden({ text: `Angehalten – ${s.liste.length} ${s.liste.length === 1 ? "Unterlage wartet" : "Unterlagen warten"}`, steuern: "weiter" }); return n; } // auch zwischen zwei Unterlagen
      const gesamt = s.liste.length + s.fertig, nr = s.fertig + 1;
      let file: File | null = null;
      try { file = await d.datei(ein.id); } catch { file = null; }
      if (!file) { schreiben({ ...s, liste: s.liste.slice(1) }); continue; } // Unterlage nicht mehr da
      const seiten = await seitenLesen(file, d.ocr || genauOcr, (i, m) => {
        melden({ n: i - 1, gesamt: m, text: laufText({ pdf: nr, pdfs: gesamt, seite: i, seiten: m, name: ein.name }), steuern: "anhalten" });
        void arbeitDienst.update(`Genau lesen · ${laufText({ pdf: nr, pdfs: gesamt, seite: i, seiten: m })}`, i, m).catch(() => undefined);
        return !haltWunsch;
      }).catch(() => [] as Seite[]);
      if (seiten === null) { const a = lesen(); schreiben({ ...a, angehalten: true }); melden({ text: `Angehalten – ${a.liste.length} ${a.liste.length === 1 ? "Unterlage wartet" : "Unterlagen warten"}`, steuern: "weiter" }); return n; }
      // 2.28.139: auch Seiten mit eigener Textebene zählen – vorher fehlte ihr Text im Ergebnis, sobald eine Seite daneben gescannt war
      const text = seiten.map((x) => x.text).join("\f"), da = !!text.trim();
      if (da || seiten.some((x) => x.zeilen)) { await d.setzen(ein.id, text, seiten.map((x) => x.zeilen)).catch(() => undefined); n++; }
      if (da && ein.fristen && !alt()) await d.fristen?.(ein.id, text, ein.name).catch(() => undefined);
      const a = lesen(); schreiben({ ...a, liste: a.liste.filter((x) => x.id !== ein.id), fertig: a.fertig + 1, ohne: (a.ohne || 0) + (da ? 0 : 1) });
      await d.nachher?.();
    }
    const a = lesen(); schreiben({ liste: [], angehalten: false, fertig: 0, ohne: 0 });
    const schnell = !d.ocr && (await import("./lesekern")).genauAusgefallen(); // „Genau“ antwortet nicht: gelesen hat „Schnell“
    vorgangMelden({ id: GENAU_ID, name: "Genau lesen", fertig: true, text: `✓ ${a.fertig} ${a.fertig === 1 ? "Unterlage" : "Unterlagen"} ${schnell ? "„Schnell“" : "genau"} gelesen – Suche aktualisiert${a.ohne ? ` · ${a.ohne} ohne lesbaren Text` : ""}` });
    if (n) window.dispatchEvent(new Event(BEDEUTUNG_NEU));
    return n;
  } finally { laeuft = false; await arbeitDienst.stop().catch(() => undefined); }
}

/** Anhalten (nach der aktuellen Seite) / Weiter – über die Laufzeile oben. */
export function genauSteuernAnbinden(weiter: () => void) {
  const h = (e: Event) => {
    const d = (e as CustomEvent<{ id: string; was: string }>).detail; if (!d || d.id !== GENAU_ID) return;
    if (d.was === "anhalten") { haltWunsch = true; melden({ text: "Hält an …" }); }
    if (d.was === "weiter") { const s = lesen(); schreiben({ ...s, angehalten: false }); vorgangEnde(GENAU_ID); weiter(); }
  };
  window.addEventListener(VORGANG_STEUERN, h);
  return () => window.removeEventListener(VORGANG_STEUERN, h);
}

/** 2.28.139: Beim Einlesen einer einzelnen Datei liest das Prüf-Fenster nur den Anfang (Texterkennung 5, Textebene 30 Seiten) und bei
 *  gemischten PDF nur die Textebene, damit das Ablegen nicht wartet. Steht dahinter noch Ungelesenes, liest die Akte die ganze Unterlage nach dem Ablegen im Hintergrund. */
export async function restUngelesen(file: File): Promise<boolean> {
  if (alt() || !(/\.pdf$/i.test(file.name) || file.type === "application/pdf")) return false;
  try {
    const { loadPdfJs, PDFTEXT_SEITEN } = await import("./file-viewer"), { OCR_SEITEN } = await import("./ki-auftrag-dialog");
    const pdf = await (await loadPdfJs() as unknown as { getDocument: (o: { data: Uint8Array }) => { promise: Promise<{ numPages: number; getPage: (n: number) => Promise<{ getTextContent: () => Promise<{ items: Array<{ str?: string }> }> }>; destroy?: () => Promise<void> }> } }).getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    try {
      if (pdf.numPages > PDFTEXT_SEITEN) return true;
      let mit = 0, ohne = 0;
      for (let i = 1; i <= pdf.numPages; i++) if ((await (await pdf.getPage(i)).getTextContent()).items.map((x) => x.str || "").join(" ").trim().length > 40) mit++; else ohne++;
      return ohne > OCR_SEITEN || (mit > 0 && ohne > 0); // gemischt: das Prüf-Fenster nimmt die Textebene und lässt die gescannten Seiten aus
    } finally { await pdf.destroy?.().catch(() => undefined); }
  } catch { return false; }
}

/** Beim Teilen/Weitergeben/„lesbare Kopie“: aus dem gemerkten Zeilen-Stand eine unsichtbare Textschicht auf eine Kopie legen (das Original
 *  bleibt unverändert). Ohne Stand oder kein PDF: die Datei unverändert. */
export async function mitTextschicht(file: File, genau: { s: Array<Array<[string, number, number, number, number]> | null> } | null | undefined): Promise<File> {
  if (!genau?.s?.some((x) => x?.length) || !(/\.pdf$/i.test(file.name) || file.type === "application/pdf")) return file;
  try {
    const [{ pdfLibLaden }, { unsichtbarerText }] = await Promise.all([import("./stapel"), import("../stapel-werkzeug/kern/lesbar.ts")]);
    const L = await pdfLibLaden() as unknown as { PDFDocument: { load: (b: Uint8Array, o?: unknown) => Promise<{ getPages: () => Array<{ getRotation: () => { angle: number } }>; embedFont: (f: unknown) => Promise<unknown>; save: (o?: unknown) => Promise<Uint8Array> }> }; StandardFonts: { Helvetica: unknown } };
    const dok = await L.PDFDocument.load(new Uint8Array(await file.arrayBuffer()), { ignoreEncryption: true });
    const seiten = dok.getPages(); let schrift: unknown = null;
    for (const [i, p] of seiten.entries()) {
      const z = genau.s[i]; if (!z?.length || p.getRotation().angle % 360) continue;
      schrift = schrift || await dok.embedFont(L.StandardFonts.Helvetica);
      unsichtbarerText(p as unknown as Parameters<typeof unsichtbarerText>[0], z.map(([text, x, y, w, h]) => ({ text, x, y, w, h })), schrift as Parameters<typeof unsichtbarerText>[2]);
    }
    return new File([await dok.save({ useObjectStreams: false }) as BlobPart], file.name, { type: "application/pdf", lastModified: file.lastModified });
  } catch { return file; }
}
