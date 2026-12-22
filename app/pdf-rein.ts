/** PDFs ohne Reste (2.28.136, Datenschutz; Baustein aus Workflow PDF Pro, public/apps/wfpdf-pro/pro-pdf-rein.js, byte-gleich mit Pin).
 *  Eine PDF konnte gelöschte Seiten, alte Feldinhalte oder Notizen unsichtbar weitertragen. Zwei Stellen:
 *   • `reinBinden()` nach jedem Laden von pdf-lib: was die Akte ab jetzt schreibt, wird ohne Reste gespeichert.
 *   • `ohneReste(datei)` vor jedem Weg nach draußen (Teilen, Mail, Pro-Apps, Speichern, Drucken, Mappen): die Kopie, die hinausgeht, ist
 *     bereinigt. In der Akte selbst wird nichts umgeschrieben – Originale bleiben Byte für Byte, unterschriebene PDFs bleiben auch draußen gleich. */
type PdfLib = { PDFDocument: unknown };
type Rein = {
  speichernUmhuellen(lib: PdfLib | undefined): boolean;
  verdacht(b: Uint8Array): { unterschrieben?: boolean; ja?: boolean; gepackt?: boolean };
  bytes(b: Uint8Array, lib: PdfLib, o?: { seiten?: number; gepackt?: boolean }): Promise<{ bytes: Uint8Array; geaendert: boolean; grund?: string }>;
  beiFehler: ((e: unknown) => void) | null;
};
type Fenster = Window & { WFPPdfRein?: Rein; PDFLib?: PdfLib; __pdfReinAlt?: boolean };
const w = () => globalThis as unknown as Fenster;
/** Meldung, wenn eine PDF sich nicht aufräumen ließ – gespeichert ist trotzdem alles. */
export const PDF_REIN_WARNUNG = "familienakte:pdf-nicht-rein";
export const PDF_REIN_TEXT = "Diese PDF ließ sich nicht aufräumen. Gelöschte Seiten oder alte Feldinhalte könnten noch darin stecken – vor dem Weitergeben bitte prüfen.";
const warnen = (e: unknown) => { console.error("PDF aufräumen", e); window.dispatchEvent(new CustomEvent(PDF_REIN_WARNUNG)); };

let laden: Promise<void> | null = null;
function baustein(): Promise<void> {
  if (w().WFPPdfRein) return Promise.resolve();
  laden ??= new Promise<void>((ok, nein) => {
    const s = document.createElement("script"); s.src = new URL("apps/wfpdf-pro/pro-pdf-rein.js", document.baseURI).href; s.async = false;
    s.onload = () => ok(); s.onerror = () => { laden = null; nein(new Error("Der Baustein „PDF ohne Reste“ fehlt.")); };
    document.head.appendChild(s);
  });
  return laden;
}
/** Nach dem Laden von pdf-lib: jedes Speichern schreibt ohne Reste. Ohne den Baustein wird keine PDF geschrieben (Fehler statt Reste). */
export async function reinBinden(): Promise<void> {
  if (w().__pdfReinAlt) return; // Gegenprobe: Stand bis 2.28.135
  await baustein(); const r = w().WFPPdfRein!;
  r.beiFehler = warnen; r.speichernUmhuellen(w().PDFLib);
}

/** PDFs, die eine unserer Apps geschrieben hat (Hersteller/Ersteller) – nur die werden beim Ablegen bereinigt, fremde Originale nie. */
const EIGENE_APP = /Familienakte|Private Akte|Datei-Organizer|Workf(?:low|loh) PDF|lesbare Kopie/i;
/** Beim Ablegen: ein von unseren Apps geschriebenes PDF mit Resten kommt bereinigt in die Akte; alles andere bleibt Byte für Byte. */
export async function eigeneOhneReste(datei: File): Promise<File> {
  if (typeof document === "undefined" || w().__pdfReinAlt || !istPdf(datei) || !datei.size) return datei;
  try {
    await baustein();
    const roh = new Uint8Array(await datei.arrayBuffer()), v = w().WFPPdfRein!.verdacht(roh);
    if (v.unterschrieben || !(v.ja || v.gepackt)) return datei;
    const { pdfLibLaden } = await import("./stapel"), lib = (await pdfLibLaden()) as unknown as PdfLib & { PDFDocument: { load(b: Uint8Array, o: object): Promise<{ getProducer(): string | undefined; getCreator(): string | undefined }> } };
    const d = await lib.PDFDocument.load(roh, { ignoreEncryption: true, updateMetadata: false });
    if (!EIGENE_APP.test(`${d.getProducer() || ""} ${d.getCreator() || ""}`)) return datei;
    const r = await w().WFPPdfRein!.bytes(roh, lib, { gepackt: true });
    return r.geaendert ? new File([r.bytes as Uint8Array<ArrayBuffer>], datei.name, { type: "application/pdf", lastModified: datei.lastModified }) : datei;
  } catch (e) { console.error("PDF aufräumen", e); return datei; } // abgelegt wird immer; beim Weitergeben prüft ohneReste noch einmal
}

const istPdf = (f: Blob & { name?: string }) => f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
/** Dieselbe Datei, wenn nichts zu tun ist; sonst eine bereinigte Kopie mit gleichem Namen. Hält das Weitergeben nie auf. */
export async function ohneReste<T extends Blob & { name?: string }>(datei: T): Promise<T | File> {
  if (typeof document === "undefined" || w().__pdfReinAlt || !istPdf(datei) || !datei.size) return datei;
  let verdacht = false;
  try {
    await baustein();
    const roh = new Uint8Array(await datei.arrayBuffer()), v = w().WFPPdfRein!.verdacht(roh); verdacht = !!v.ja;
    if (v.unterschrieben || !(v.ja || v.gepackt)) return datei;
    const { pdfLibLaden } = await import("./stapel");
    const r = await w().WFPPdfRein!.bytes(roh, (await pdfLibLaden()) as unknown as PdfLib, { gepackt: true });
    return r.geaendert ? new File([r.bytes as Uint8Array<ArrayBuffer>], datei.name || "Dokument.pdf", { type: "application/pdf" }) : datei;
  } catch (e) { if (verdacht) warnen(e); return datei; }
}
