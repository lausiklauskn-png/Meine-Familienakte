/** PDFs ohne Reste (Datenschutz; Baustein aus Workflow PDF Pro, public/apps/wfpdf-pro/pro-pdf-rein.js, byte-gleich mit Pin, dort docs/PDF-REIN.md).
 *  Eine PDF konnte gelöschte Seiten, alte Feldinhalte oder Notizen unsichtbar weitertragen. Zwei Stellen:
 *   • `reinBinden()` nach jedem Laden von pdf-lib: was die Akte ab jetzt schreibt, wird ohne Reste gespeichert.
 *   • `ohneReste(datei)` vor jedem Weg nach draußen (Teilen, Mail, Pro-Apps, Speichern, Drucken, Mappen): die Kopie, die hinausgeht, ist bereinigt.
 *  **Regel (2.28.138): In der Akte wird nie eine Datei umgeschrieben** – auch beim Ablegen nicht; Originale und Backup bleiben Byte für Byte. Eine Datei,
 *  die seit dem Einlesen nie geändert wurde, geht auch genau so hinaus, solange keine weggelassene Seite, Notiz oder loser Feldwert darin steckt
 *  (`unberuehrt`). Ob sie geändert wurde, weiß das Register (`pdfStandMerken`). Lässt sich etwas nicht bereinigen, fragt die Akte vor dem Weitergeben. */
type PdfLib = { PDFDocument: unknown };
type Wahl = { unberuehrt?: boolean; geaendert?: boolean; vorher?: string };
type Rein = {
  speichernUmhuellen(lib: PdfLib | undefined): boolean;
  anzeichen(b: Uint8Array): { seiten?: boolean; notiz?: boolean; gepackt?: boolean; eigen?: boolean; kennung?: boolean; angehaengt?: boolean };
  bytes(b: Uint8Array, lib: PdfLib, o?: Wahl): Promise<{ bytes: Uint8Array; geaendert: boolean; grund: string; verdacht: boolean }>;
  melden: ((grund: string, info?: unknown) => void) | null;
};
type Fenster = Window & { WFPPdfRein?: Rein; PDFLib?: PdfLib; __pdfReinAlt?: boolean; __pdfUnberuehrtAlt?: boolean };
const w = () => globalThis as unknown as Fenster;
/** Meldung beim SPEICHERN, wenn eine PDF sich nicht ganz aufräumen ließ – gespeichert ist trotzdem alles. `detail` = Grund. */
export const PDF_REIN_WARNUNG = "familienakte:pdf-nicht-rein";
export const PDF_REIN_TEXT = "Diese PDF ließ sich nicht aufräumen. Gelöschte Seiten oder alte Feldinhalte könnten noch darin stecken – vor dem Weitergeben bitte prüfen.";
const GRUND_TEXT: Record<string, string> = {
  gemeinsam: "In dieser PDF könnte noch ein Bild einer gelöschten Seite stecken.",
  angehaengt: "Ein anderes Programm hat diese PDF geändert. Darin stecken noch frühere Seiten oder Inhalte.",
  unterschrieben: "Diese PDF ist unterschrieben und trägt noch Gelöschtes. Bereinigen würde die Unterschrift ungültig machen.",
  verschluesselt: "Diese PDF ist mit einem Passwort geschützt. Ob noch Gelöschtes darin steckt, lässt sich nicht prüfen.",
};
export const pdfReinText = (grund?: string | null) => GRUND_TEXT[grund || ""] || PDF_REIN_TEXT;
const melden = (grund: string) => { console.error("PDF aufräumen", grund); window.dispatchEvent(new CustomEvent(PDF_REIN_WARNUNG, { detail: grund })); };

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
  r.melden = melden; r.speichernUmhuellen(w().PDFLib);
}

/** Was das Register über eine Datei weiß, je Prüfsumme (gilt auch, wenn der Aufrufer sie umbenannt oder neu verpackt hat). */
const STAND = new Map<string, Wahl>();
export function pdfStandMerken(summe: string | null | undefined, stand: { geaendert?: boolean; rest?: string | null }): void {
  if (!summe) return;
  if (stand.geaendert || stand.rest) STAND.set(summe, { ...(stand.geaendert ? { geaendert: true } : {}), ...(stand.rest ? { vorher: stand.rest } : {}) }); else STAND.delete(summe);
}
const summeVon = async (b: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b as Uint8Array<ArrayBuffer>))].map((x) => x.toString(16).padStart(2, "0")).join("");

/** Der Nutzer hat vor dem Weitergeben „Abbrechen“ gewählt: nichts geht hinaus. */
export class WeitergabeAbgebrochen extends Error { constructor() { super("Abgebrochen – nichts weitergegeben."); this.name = "AbortError"; } }
export const istAbgebrochen = (e: unknown): boolean => e instanceof WeitergabeAbgebrochen;
let jaBis = 0; // ein Ja gilt zwei Minuten (Mappe oder Mail mit mehreren PDFs fragt nur einmal)
async function fragen(grund: string, name?: string): Promise<void> {
  if (Date.now() < jaBis) return;
  const { askChoice } = await import("./page-dialogs");
  const a = await askChoice(`Trotzdem weitergeben?\n${name ? `„${name}“: ` : ""}${pdfReinText(grund)}`, [{ id: "ja", label: "Trotzdem weitergeben" }], "Abbrechen");
  if (a !== "ja") throw new WeitergabeAbgebrochen();
  jaBis = Date.now() + 120000;
}

const istPdf = (f: Blob & { name?: string }) => f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
/** Dieselbe Datei, wenn nichts zu tun ist; sonst eine bereinigte Kopie mit gleichem Namen. Bleibt ein Rest, fragt die Akte (Abbrechen → WeitergabeAbgebrochen). */
export async function ohneReste<T extends Blob & { name?: string }>(datei: T): Promise<T | File> {
  if (typeof document === "undefined" || w().__pdfReinAlt || !istPdf(datei) || !datei.size) return datei;
  let grund = "", aus: T | File = datei, verdacht = false;
  try {
    await baustein();
    const roh = new Uint8Array(await datei.arrayBuffer()), rein = w().WFPPdfRein!, a = rein.anzeichen(roh), stand = STAND.size ? STAND.get(await summeVon(roh)) : undefined;
    verdacht = !!a.seiten || !!stand?.vorher;
    if (!stand && !(a.seiten || a.notiz || a.gepackt || a.eigen || a.kennung || a.angehaengt)) return datei;
    const { pdfLibLaden } = await import("./stapel");
    const r = await rein.bytes(roh, (await pdfLibLaden()) as unknown as PdfLib, { ...stand, unberuehrt: !stand?.geaendert && !w().__pdfUnberuehrtAlt });
    if (r.geaendert) aus = new File([r.bytes as Uint8Array<ArrayBuffer>], datei.name || "Dokument.pdf", { type: "application/pdf" });
    if (r.verdacht) grund = r.grund;
  } catch (e) { console.error("PDF aufräumen", e); if (verdacht) grund = "rest"; }
  if (grund) await fragen(grund, datei.name);
  return aus;
}
