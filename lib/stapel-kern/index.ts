/**
 * Stapel-Kern (Bausitzung L, 09.12.2026) – EINE Stelle für „Stapel prüfen“ in der Akte UND das eigenständige Prüf-Werkzeug (Sitzung N).
 * Ohne React, ohne Akte-Zustand; was der Browser liefert (pdf.js, pdf-lib, Texterkennung, Leinwand), wird hineingegeben.
 *
 *   stapelAnalysieren(pdfBytes, werkzeuge)  → { seiten, schnitte[{ vorSeite, nachSeite, sicher, grund }], weg, teile, gelesen }
 *   stapelZerlegen(pdfBytes, teile, pdfLib) → Uint8Array[]  (je Brief ein PDF; Original unverändert)
 *   teilVorschlag(text, optionen)          → { datum, absender, titel, bereich, termine[{ datum, titel, zitat, stand }] }
 *
 * Erkennung (Trennblatt-QR, leere Seite, Briefanfang) in ./erkennung.ts, ganz ohne Importe.
 */
import { istTrennblattText, leerSeite, schnitteVorschlagen, teileAusSchnitten, trennblattImBild, type Vorschlag, type Zeile } from "./erkennung.ts";
import { buildDocumentIntakePlan } from "../document-intake.ts";
import { erkenneDokumentDatum } from "../central-intake.ts";
import { ankunftsFristen } from "../fristen-ankunft.ts";
import { heuteOrt } from "../fristen-sicher.ts";
import type { BriefAngaben } from "../briefkopf-titel.ts";

export * from "./erkennung.ts";

// ---------- Werkzeuge, die der Aufrufer mitgibt ----------
type PdfSeite = {
  getViewport: (o: { scale: number }) => { width: number; height: number };
  render: (o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void> };
  getTextContent: () => Promise<{ items: Array<{ str?: string; transform?: number[] }> }>;
};
type PdfDok = { numPages: number; getPage: (n: number) => Promise<PdfSeite>; destroy?: () => Promise<void> };
export type PdfJs = { getDocument: (o: { data: Uint8Array }) => { promise: Promise<PdfDok> } };
type PdfLibDok = { copyPages: (von: PdfLibDok, idx: number[]) => Promise<unknown[]>; addPage: (s: unknown) => unknown; save: () => Promise<Uint8Array>; setProducer: (s: string) => void; setCreator: (s: string) => void };
export type PdfLib = { PDFDocument: { create: () => Promise<PdfLibDok>; load: (b: Uint8Array, o?: unknown) => Promise<PdfLibDok> } };
export type Leinwand = HTMLCanvasElement;
export type StapelWerkzeuge = {
  pdfjs: PdfJs;
  /** Texterkennung einer gezeichneten Seite: Zeilen mit Lage in % (Tesseract aus Workflow PDF). Fehlt sie, wird nur die Textebene gelesen. */
  ocr?: (c: Leinwand) => Promise<Zeile[]>;
  /** Leinwand anlegen (Vorgabe: document.createElement("canvas")). */
  leinwand?: () => Leinwand;
  fortschritt?: (text: string) => void;
  /** Seiten darüber werden nur auf das Trennblatt geprüft (Vorgabe 60). */
  lesenBis?: number;
};

export type StapelSeite = { bild: string; trennblatt: boolean; leer: boolean; zeilen: Zeile[] | null; qr: number };
export type Schnitt = { /** Schnitt vor dieser Seite (0-basiert) */ vorSeite: number; /** = vorSeite − 1: der Brief davor endet nach dieser Seite */ nachSeite: number; sicher: boolean; grund: string[] };
export type StapelAnalyse = { seiten: StapelSeite[]; schnitte: Schnitt[]; weg: number[]; teile: number[][]; vorschlag: Vorschlag; gelesen: "text" | "ocr" | "nur-trennblatt" };

const QR_BREITE = 1000, OCR_BREITE = 1800, BILD_BREITE = 150;

async function zeichnen(seite: PdfSeite, breite: number, neu: () => Leinwand) {
  const v1 = seite.getViewport({ scale: 1 }); const vp = seite.getViewport({ scale: breite / v1.width });
  const c = neu(); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  const x = c.getContext("2d", { willReadFrequently: true })!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  await seite.render({ canvasContext: x, viewport: vp }).promise;
  return c;
}
function grau(c: Leinwand) {
  const d = c.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data;
  const g = new Uint8Array(c.width * c.height);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
  return g;
}
function bildchen(c: Leinwand, neu: () => Leinwand) {
  const k = neu(); k.width = BILD_BREITE; k.height = Math.round(c.height * BILD_BREITE / c.width);
  k.getContext("2d")!.drawImage(c, 0, 0, k.width, k.height);
  const url = k.toDataURL("image/jpeg", 0.7); k.width = k.height = 0; return url;
}
/** Zeilen der Textebene (digitale PDFs), Lage oben = 0 %. */
async function textZeilen(seite: PdfSeite): Promise<Zeile[]> {
  const t = await seite.getTextContent(); const h = seite.getViewport({ scale: 1 }).height;
  const reihen = new Map<number, string[]>();
  for (const it of t.items) {
    const s = String(it.str || "").trim(); if (!s || !it.transform) continue;
    const y = Math.round((1 - it.transform[5] / h) * 200) / 2;
    reihen.set(y, [...(reihen.get(y) || []), s]);
  }
  return [...reihen.entries()].sort((a, b) => a[0] - b[0]).map(([y, teile]) => ({ text: teile.join(" "), y }));
}

/** Schnitte als Liste mit Grund (für Anzeige und Prüf-Werkzeug). */
export function schnittListe(v: Vorschlag): Schnitt[] {
  return [...v.schnitte.entries()].sort((a, b) => a[0] - b[0]).map(([i, art]) => ({ vorSeite: i, nachSeite: i - 1, sicher: art === "sicher", grund: v.gruende.get(i) || [] }));
}

/** Liest einen Stapel: je Seite Bildchen, Trennblatt (QR-Code), leer, Zeilen (Textebene, sonst Texterkennung, alle Seiten bis `lesenBis`). */
export async function stapelAnalysieren(pdfBytes: Uint8Array, w: StapelWerkzeuge): Promise<StapelAnalyse> {
  const neu = w.leinwand || (() => document.createElement("canvas"));
  const melden = w.fortschritt || (() => undefined);
  const pdf = await w.pdfjs.getDocument({ data: pdfBytes.slice() }).promise;
  try {
    const n = pdf.numPages, seiten: StapelSeite[] = [];
    let mitText = 0;
    for (let i = 1; i <= n; i++) {
      melden(`Seite ${i} von ${n} ansehen …`);
      const s = await pdf.getPage(i); const c = await zeichnen(s, QR_BREITE, neu); const g = grau(c);
      const qr = trennblattImBild(g, c.width, c.height);
      const zeilen = await textZeilen(s).catch(() => [] as Zeile[]);
      if (zeilen.map((z) => z.text).join(" ").length > 40) mitText++;
      seiten.push({ bild: bildchen(c, neu), trennblatt: qr.gefunden, leer: leerSeite(g, c.width, c.height), zeilen: zeilen.length ? zeilen : null, qr: qr.treffer });
      c.width = c.height = 0;
    }
    // Gescannt (ohne Textebene): jede Seite lesen – auch mit Trennblatt, damit je Brief Datum, Absender und Termine da sind
    // (eine Texterkennung für Trennen UND Einordnen). Ohne Texterkennung: nur das Trennblatt zählt.
    let gelesen: StapelAnalyse["gelesen"] = "text";
    const mitTrennblatt = seiten.some((s) => s.trennblatt);
    if (mitText < Math.ceil(n / 2) && !w.ocr) gelesen = mitTrennblatt ? "nur-trennblatt" : "text";
    else if (mitText < Math.ceil(n / 2) && w.ocr) {
      gelesen = "ocr";
      for (let i = 1; i <= Math.min(n, w.lesenBis ?? 60); i++) {
        const seite = seiten[i - 1]; if (seite.leer || seite.trennblatt || (seite.zeilen && seite.zeilen.length > 3)) continue;
        melden(`Seite ${i} von ${n} lesen …`);
        const c = await zeichnen(await pdf.getPage(i), OCR_BREITE, neu);
        try { seite.zeilen = await w.ocr(c); } catch { seite.zeilen = null; }
        c.width = c.height = 0;
        if (seite.zeilen && istTrennblattText(seite.zeilen.map((z) => z.text).join(" "))) seite.trennblatt = true;
      }
    }
    const vorschlag = schnitteVorschlagen(seiten);
    return { seiten, schnitte: schnittListe(vorschlag), weg: [...vorschlag.weg].sort((a, b) => a - b), teile: teileAusSchnitten(n, vorschlag.schnitte.keys(), vorschlag.weg), vorschlag, gelesen };
  } finally { await pdf.destroy?.().catch(() => undefined); }
}

/** Text der Seiten eines Teils (für Fristen und Vorschlag, ohne zweite Texterkennung). */
export const teilText = (a: Pick<StapelAnalyse, "seiten">, seiten: number[]) => seiten.map((i) => (a.seiten[i]?.zeilen || []).map((z) => z.text).join("\n")).filter(Boolean).join("\n\n");

/** Je Teil ein PDF aus den Seiten des Originals (0-basiert). Das Original bleibt unverändert. */
export async function stapelZerlegen(pdfBytes: Uint8Array, teile: number[][], pdfLib: PdfLib): Promise<Uint8Array[]> {
  const P = pdfLib.PDFDocument; const quelle = await P.load(pdfBytes, { ignoreEncryption: true });
  const out: Uint8Array[] = [];
  for (const seiten of teile) {
    const ziel = await P.create(); ziel.setProducer("Familienakte"); ziel.setCreator("Familienakte · Stapel getrennt");
    for (const s of await ziel.copyPages(quelle, seiten)) ziel.addPage(s);
    out.push(await ziel.save());
  }
  return out;
}

export type Termin = { datum: string; titel: string; zitat: string; stand: "erkannt" | "bestaetigt" };
export type TeilVorschlag = { datum: string | null; absender: string; titel: string; bereich: string; art: string; termine: Termin[] };
/** Vorschlag für einen Brief aus seinem Text – dieselben Regeln wie der Eingang (Bereich: buildDocumentIntakePlan; Datum: Briefkopf, sonst
 *  erkenneDokumentDatum; Termine: ankunftsFristen = was die Akte bei Ankunft als „erkannt“ anlegt). `briefkopf` = Briefkopf-Leser der
 *  Akte (briefkopf.js aus Workflow PDF); ohne ihn bleibt der Absender leer. */
export async function teilVorschlag(text: string, o: { name?: string; briefkopf?: (text: string) => Promise<{ titel: string; brief: BriefAngaben | null }>; heute?: string } = {}): Promise<TeilVorschlag> {
  const name = o.name || "Brief.pdf";
  const kopf = o.briefkopf && text.trim() ? await o.briefkopf(text).catch(() => ({ titel: "", brief: null })) : { titel: "", brief: null };
  const plan = buildDocumentIntakePlan({ file: { name, size: text.length, type: "application/pdf", textHint: text, titleHint: kopf.titel || undefined, brief: kopf.brief }, source: "file-picker", documents: [], records: [] });
  const heute = o.heute || heuteOrt();
  const f = ankunftsFristen([{ name, text }], [], plan.title || name, { heute, jetzt: new Date().toISOString() });
  return {
    datum: kopf.brief?.datum || erkenneDokumentDatum(text) || null,
    absender: kopf.brief?.absender || "",
    titel: plan.title.trim() || name.replace(/\.pdf$/i, ""),
    bereich: plan.lifeArea, art: plan.documentType,
    termine: f.fristen.map((x) => ({ datum: x.dueAt, titel: x.title, zitat: x.fristPruefung.zitat, stand: x.fristPruefung.stand })),
  };
}
