/** Stapel prüfen – Anschluss der Akte an den Stapel-Kern (lib/stapel-kern). Hier nur: pdf.js, pdf-lib und Texterkennung der Akte
 *  hineingeben, Ergebnis je Datei merken, gelesenen Text an die Fristen-Lesung weiterreichen (keine zweite Texterkennung). */
import { loadPdfJs } from "./file-viewer";
import { pdfLibLaden } from "./stapel";
import { stapelAnalysieren, stapelZerlegen, teilText, teilVorschlag, type PdfJs, type PdfLib, type StapelAnalyse, type TeilVorschlag } from "../lib/stapel-kern/index.ts";
import { briefkopfAusText } from "./sammel-ablage";

export type { StapelAnalyse };
export const stapelSchluessel = (f: Pick<File, "name" | "size">) => `${f.name}|${f.size}`;
const analysen = new Map<string, Promise<StapelAnalyse>>();
const texte = new Map<string, string>();

/** Einmal je Datei (Name+Größe); weitere Aufrufe bekommen dasselbe Ergebnis. */
export function stapelLesen(file: File, fortschritt?: (t: string) => void): Promise<StapelAnalyse> {
  const k = stapelSchluessel(file);
  let p = analysen.get(k);
  if (!p) {
    p = (async () => {
      const pdfjs = await loadPdfJs() as unknown as PdfJs;
      const { ocrZeilen } = await import("./wfpdf-kern");
      const a = await stapelAnalysieren(new Uint8Array(await file.arrayBuffer()), { pdfjs, fortschritt, ocr: async (c) => (await ocrZeilen(c)).map((z) => ({ text: z.text, y: z.y })) });
      // Für die Proben (tests/ui/stapel-trennen.test.mjs): was der Kern je Seite gesehen hat – ohne Bilder.
      (globalThis as { __stapelProbe?: unknown }).__stapelProbe = { name: file.name, gelesen: a.gelesen, seiten: a.seiten.map((s) => ({ trennblatt: s.trennblatt, leer: s.leer, qr: s.qr, zeilen: s.zeilen })), schnitte: a.schnitte };
      return a;
    })();
    analysen.set(k, p); p.catch(() => analysen.delete(k));
  }
  return p;
}

/** Zerlegt und merkt den Text je Teil (für Fristen und Vorschlag). Namen: „… – Brief 2 von 3.pdf“. */
export async function stapelTeilen(file: File, analyse: StapelAnalyse, teile: number[][], name: (nr: number, anzahl: number) => string): Promise<File[]> {
  const bytes = await stapelZerlegen(new Uint8Array(await file.arrayBuffer()), teile, await pdfLibLaden() as unknown as PdfLib);
  return bytes.map((b, i) => {
    const f = new File([b as BlobPart], name(i + 1, teile.length), { type: "application/pdf", lastModified: Date.now() });
    const t = teilText(analyse, teile[i]); if (t.trim()) texte.set(stapelSchluessel(f), t);
    return f;
  });
}

/** Schon gelesener Text eines Teils oder ganzen Stapels; null = nicht gelesen (dann liest die Akte wie bisher). */
export async function stapelText(file: Pick<File, "name" | "size">): Promise<string | null> {
  const k = stapelSchluessel(file);
  if (texte.has(k)) return texte.get(k)!;
  const a = await analysen.get(k)?.catch(() => null); if (!a || a.gelesen === "nur-trennblatt") return null;
  const t = teilText(a, a.seiten.map((_, i) => i)); return t.trim() ? t : null;
}

/** Vorschlag je Brief aus dem Kern, mit dem Briefkopf-Leser der Akte. */
export const briefVorschlag = (text: string, name: string): Promise<TeilVorschlag> => teilVorschlag(text, { name, briefkopf: briefkopfAusText });
