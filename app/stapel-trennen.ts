/** Stapel prüfen – Anschluss der Akte an die Lese-Dienste des Stapel-Werkzeugs (stapel-werkzeug/dienste.ts). Hier nur, was die Akte
 *  weiß: Name ihres Seitenspeichers, pdf.js, pdf-lib, Texterkennung (mit Lesekern), Wachhalten (Android), Vorschlag je Brief nach den
 *  Regeln des Eingangs, Name des Programms. Die Funktionen heißen wie vorher – die übrige Akte ruft sie unverändert. */
import { loadPdfJs } from "./file-viewer";
import { pdfLibLaden } from "./stapel";
import { stapelDienste } from "../stapel-werkzeug/dienste";
import type { PdfJs, PdfLib } from "../stapel-werkzeug/kern/index.ts";
export { StapelAbgebrochen } from "../stapel-werkzeug/kern/index.ts";
export { bildVerhaeltnis, type StapelAnalyse } from "../stapel-werkzeug/dienste";
import { briefkopfAusText } from "./sammel-ablage";
import { teilVorschlag } from "../lib/stapel-vorschlag.ts";
import { STAPEL_PROGRAMM, stapelLernpaareLesen, stapelTextNutzen, stapelWoerterLesen, stapelWoerterMerken } from "./stapel-namen";

const dienste = stapelDienste({
  speicherName: "FamilienakteStapelLesen1",
  programm: STAPEL_PROGRAMM,
  trennblattWorte: [STAPEL_PROGRAMM], // „– Familienakte –“ auf dem Trennblatt
  pdfjs: async () => await loadPdfJs() as unknown as PdfJs,
  pdfLib: async () => await pdfLibLaden() as unknown as PdfLib,
  ocr: async (c) => (await (await import("./wfpdf-kern")).ocrZeilen(c)).map((z) => ({ text: z.text, y: z.y, x: z.x, w: z.w, h: z.h, ...(z.unsicher ? { unsicher: z.unsicher } : {}) })),
  wach: async () => (await import("./arbeit-dienst")).arbeitDienst,
  // 2.28.120 (HS2): automatischer Lauf – eine schlecht gelesene Seite einmal mit „Genau“ nachlesen (schon „Genau“ gelesen: nicht nötig)
  ocrGenau: async (c) => { const lk = await import("./lesekern"); if (lk.leserWahl() === "genau" || lk.genauAusgefallen()) return null; return lk.mitGenau(async () => (await (await import("./wfpdf-kern")).ocrZeilen(c)).map((z) => ({ text: z.text, y: z.y, x: z.x, w: z.w, h: z.h, ...(z.unsicher ? { unsicher: z.unsicher } : {}) }))); },
  vorschlag: (text, name) => teilVorschlag(text, { name, briefkopf: briefkopfAusText }),
  lernpaare: stapelLernpaareLesen, // Paket 119 Punkt 7: übernommene KI-Berichtigungen beim nächsten Lesen von selbst
  textNutzen: stapelTextNutzen, // 2.28.120: vorhandene Textschicht nutzen, wenn sie taugt
  woerter: { lesen: stapelWoerterLesen, merken: stapelWoerterMerken }, // 2.28.120: bestätigte Wörter nicht wieder unsicher
});
export { dienste as stapelDiensteAkte };
export const { stapelTextSetzen, stapelSchluessel, stapelLesen, stapelAbbrechen, stapelVergessen, stapelGemerkt, stapelTeilen, stapelText, briefVorschlag, stapelSeiteZeichnen, stapelKorrigieren, stapelAlleRichtig, stapelAlleRichtigZurueck, leserSeiten } = dienste;
