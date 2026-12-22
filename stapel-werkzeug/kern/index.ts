/**
 * Stapel-Kern (Bausitzung L, 09.12.2026) – EINE Stelle für „Stapel prüfen“ in jeder App und das eigenständige Prüf-Werkzeug.
 * Ohne React, ohne App-Zustand; was der Browser liefert (pdf.js, pdf-lib, Texterkennung, Leinwand), wird hineingegeben.
 *
 *   stapelAnalysieren(pdfBytes, werkzeuge)  → { seiten, schnitte[{ vorSeite, nachSeite, sicher, grund }], weg, teile, gelesen }
 *   stapelZerlegen(pdfBytes, teile, pdfLib, drehung?) → Uint8Array[]  (je Brief ein PDF, Seiten gedreht wie angezeigt; Original unverändert)
 *   wegVorschlagen(seiten)                 → { weg: Map<Seite, Grund>, beilage }  (Trennblatt, leer, fast leer, doppelt eingezogen)
 *   TeilVorschlag (Form)                   → { datum, absender, titel, bereich, termine[…] } – gerechnet von der App (ihre Regeln für Bereich und Fristen)
 *
 * Erkennung (Trennblatt-QR, leere Seite, Briefanfang) in ./erkennung.ts, ganz ohne Importe.
 */
import { nurEigeneSeiten } from "./eigene-seiten.ts";
import { unsichtbarerText } from "./lesbar.ts";
import { dunkelAnteil, istTrennblattText, kopfzeileVon, leerSeite, schnitteVorschlagen, seiteMerkmale, seitenAbdruck, teileAusSchnitten, trennblattImBild, wegVorschlagen, type Vorschlag, type WegGrund, type Zeile } from "./erkennung.ts";
import { textschichtTaugt, textschichtUnsicher, unsicherVerdichten } from "./unsicher.ts";

export * from "./erkennung.ts";
export * from "./lesbar.ts";
export * from "./stand.ts";
export * from "./unsicher.ts";
export * from "./zusammen.ts";
export * from "./benennen.ts";

// ---------- Werkzeuge, die der Aufrufer mitgibt ----------
type PdfSeite = {
  getViewport: (o: { scale: number }) => { width: number; height: number };
  render: (o: { canvasContext: CanvasRenderingContext2D; viewport: unknown; intent?: "display" | "print" }) => { promise: Promise<void> };
  getTextContent: () => Promise<{ items: Array<{ str?: string; transform?: number[]; width?: number }> }>;
};
type PdfDok = { numPages: number; getPage: (n: number) => Promise<PdfSeite>; destroy?: () => Promise<void> };
export type PdfJs = { getDocument: (o: { data: Uint8Array }) => { promise: Promise<PdfDok> } };
type PdfLibSeite = { getRotation: () => { angle: number }; setRotation: (d: unknown) => void };
type PdfLibDok = { copyPages: (von: PdfLibDok, idx: number[]) => Promise<PdfLibSeite[]>; addPage: (s: PdfLibSeite) => unknown; save: () => Promise<Uint8Array>; setProducer: (s: string) => void; setCreator: (s: string) => void };
export type PdfLib = { PDFDocument: { create: () => Promise<PdfLibDok>; load: (b: Uint8Array, o?: unknown) => Promise<PdfLibDok> }; degrees?: (d: number) => unknown; /** 2.28.122: für die Textschicht der Teile */ StandardFonts?: { Helvetica: unknown } };
export type Leinwand = HTMLCanvasElement;
export type StapelWerkzeuge = {
  pdfjs: PdfJs;
  /** Texterkennung einer gezeichneten Seite: Zeilen mit Lage in % (Tesseract aus Workflow PDF). Fehlt sie, wird nur die Textebene gelesen. */
  ocr?: (c: Leinwand) => Promise<Zeile[]>;
  /** Wörter der App auf ihrem Trennblatt (z. B. ihr Name) – zusätzlich zur festen Aufschrift, falls der QR-Code nicht lesbar ist. */
  trennblattWorte?: readonly string[];
  /** Leinwand anlegen (Vorgabe: document.createElement("canvas")). */
  leinwand?: () => Leinwand;
  /** Fortschritt „Seite 37 von 120 · Brief 9“ (Text) und als Zahlen. 2.28.121 (DO über HS3, Live-Liste): `teile` = Briefe bisher
   *  (Seiten 0-basiert; alle außer dem letzten sind fertig gelesen), `seiten` = die schon gelesenen Seiten (nicht kopieren – nur lesen). */
  fortschritt?: (text: string, stand?: LeseStand) => void;
  /** Seiten darüber werden nur auf das Trennblatt geprüft (Vorgabe: keine Grenze – alle Seiten werden gelesen). */
  lesenBis?: number;
  /** true = anhalten (vor der nächsten Seite); wirft StapelAbgebrochen. */
  abbrechen?: () => boolean;
  /** Dasselbe als AbortSignal (Prüf-Werkzeug): geprüft vor jeder Seite und vor der Texterkennung einer Seite. */
  signal?: AbortSignal;
  /** Fortsetzen: schon gelesene Seiten (Index 0-basiert), z. B. aus dem Gerätespeicher. */
  vorher?: Array<StapelSeite | undefined>;
  /** 2.28.124 (große Scans): `vorher` erst laden, wenn die Seitenzahl feststeht – dann öffnet nur EIN getDocument die Datei
   *  (vorher: einmal zum Zählen, einmal zum Lesen). Gilt nur, wenn `vorher` fehlt. */
  vorherLaden?: (seiten: number) => Promise<Array<StapelSeite | undefined>>;
  /** 2.28.124 (große Scans): true = `pdfBytes` gehen ohne Kopie an pdf.js (dürfen danach abgelöst/leer sein) – spart eine volle Kopie
   *  der Datei im Speicher. Vorgabe false (Kopie, die Bytes des Aufrufers bleiben heil). */
  bytesAbgeben?: boolean;
  /** Jede fertige Seite (zum Merken für das Fortsetzen). */
  seiteFertig?: (i: number, seite: StapelSeite) => void | Promise<void>;
  /** 2.28.120: vorhandene Textschicht nutzen, wenn sie taugt (Vorgabe true); false = „Immer selbst lesen“ (jede Seite mit Texterkennung). */
  textNutzen?: boolean;
  /** 2.28.120 (HS2): eine schlecht gelesene Seite EINMAL mit „Genau“ nachlesen, bevor sie als schlecht gilt (automatischer Lauf).
   *  null = nicht nötig (die Seite wurde schon mit „Genau“ gelesen). */
  nachlesen?: (c: Leinwand) => Promise<Zeile[] | null>;
};

export type StapelSeite = { bild: string; trennblatt: boolean; leer: boolean; zeilen: Zeile[] | null; qr: number; /** Zeilen aus der Texterkennung (nicht aus der Textebene) */ ocr?: boolean;
  /** 2.28.120: Zeilen aus der vorhandenen Textschicht übernommen (geprüft: taugt) */ textschicht?: boolean;
  /** 2.28.120: schlecht gelesen – so viele Wörter waren unsicher; markiert bleiben nur wichtige Angaben (Hinweis: neu lesen mit „Genau“) */ schlecht?: number;
  /** 2.28.120: einmal mit „Genau“ nachgelesen (automatischer Lauf) */ nachgelesen?: boolean;
  /** 2.28.130: gleich mit „Genau“ gelesen (nach schlecht gelesenen Seiten in Folge, ohne „Schnell“ vorher) */ direktGenau?: boolean;
  /** dunkle Punkte 0 … 1 und Abdruck (Weglass-Vorschläge „fast leer“, „doppelt eingezogen“) */ dunkel?: number; abdruck?: string };
export type Schnitt = { /** Schnitt vor dieser Seite (0-basiert) */ vorSeite: number; /** = vorSeite − 1: der Brief davor endet nach dieser Seite */ nachSeite: number; sicher: boolean; grund: string[] };
export type StapelAnalyse = { seiten: StapelSeite[]; schnitte: Schnitt[];
  /** vorgeschlagen weggelassen (Trennblatt, leer, fast leer, doppelt) – mit Grund in `wegGrund` */ weg: number[]; wegGrund: Record<number, WegGrund>;
  /** Seiten, die nach Beilage/Werbung aussehen (nur Hinweis, nicht weg) */ beilage: number[];
  teile: number[][]; vorschlag: Vorschlag; gelesen: "text" | "ocr" | "nur-trennblatt" };

const QR_BREITE = 1000, OCR_BREITE = 1800, BILD_BREITE = 150;

async function zeichnen(seite: PdfSeite, breite: number, neu: () => Leinwand) {
  const v1 = seite.getViewport({ scale: 1 }); const vp = seite.getViewport({ scale: breite / v1.width });
  const c = neu(); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  const x = c.getContext("2d", { willReadFrequently: true })!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  // 2.28.122 (Klaus' Nachttest 16.12.: Lauf stand bei ausgeschaltetem Bildschirm still): „display“ zeichnet pdf.js schrittweise über
  // requestAnimationFrame – im unsichtbaren Fenster (Bildschirm aus) feuert das nicht, das Zeichnen hing bis zum Einschalten.
  // „print“ zeichnet ohne requestAnimationFrame; für die Erkennung gleichwertig. Der sichtbare PDF-Leser bleibt bei „display“.
  // Nur für die Gegenprobe (UI-Probe nachtlauf-122): alter Stand mit „display“ erzwingen.
  const intent = (globalThis as { __zeichnenDisplay?: boolean }).__zeichnenDisplay ? "display" : "print";
  await seite.render({ canvasContext: x, viewport: vp, intent }).promise;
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
  const t = await seite.getTextContent(); const v = seite.getViewport({ scale: 1 }); const h = v.height, b = v.width;
  const reihen = new Map<number, { teile: string[]; x0: number; x1: number; gr: number }>();
  for (const it of t.items) {
    const s = String(it.str || "").trim(); if (!s || !it.transform) continue;
    const gr = Math.abs(it.transform[3]) || 10;
    const y = Math.round((1 - (it.transform[5] + gr * 0.8) / h) * 200) / 2;
    const x0 = it.transform[4], x1 = x0 + (it.width ?? s.length * gr * 0.5);
    const r = reihen.get(y); if (r) { r.teile.push(s); r.x0 = Math.min(r.x0, x0); r.x1 = Math.max(r.x1, x1); r.gr = Math.max(r.gr, gr); } else reihen.set(y, { teile: [s], x0, x1, gr });
  }
  const pz = (z: number) => Math.round(z * 100) / 100;
  return [...reihen.entries()].sort((a, c) => a[0] - c[0]).map(([y, r]) => ({ text: r.teile.join(" "), y, x: pz(r.x0 / b * 100), w: pz((r.x1 - r.x0) / b * 100), h: pz(r.gr * 1.15 / h * 100) }));
}

/** Schnitte als Liste mit Grund (für Anzeige und Prüf-Werkzeug). */
export function schnittListe(v: Vorschlag): Schnitt[] {
  return [...v.schnitte.entries()].sort((a, b) => a[0] - b[0]).map(([i, art]) => ({ vorSeite: i, nachSeite: i - 1, sicher: art === "sicher", grund: v.gruende.get(i) || [] }));
}

/** 2.28.130 (Tempo): Hybrid passt sich an. Nach `GENAU_AB` schlecht gelesenen Seiten in Folge liest der Lauf gleich „Genau“ (sonst läse er jede
 *  Seite zweimal: 1,25× langsamer als nur Genau); jede `PROBE_ALLE`-te Seite versucht er wieder „Schnell“ – ist sie gut, gilt wieder Hybrid. */
export const GENAU_AB = 2, PROBE_ALLE = 4;
export function direktGenau(schlechtFolge: number, seitGenau: number): boolean {
  if ((globalThis as { __stapelGenauFolgeAlt?: boolean }).__stapelGenauFolgeAlt) return false; // nur die Gegenprobe: alter Hybrid ohne Anpassung
  return schlechtFolge >= GENAU_AB && (seitGenau + 1) % PROBE_ALLE !== 0;
}

/** Stand während des Lesens (siehe `fortschritt`). */
export type LeseStand = { seite: number; n: number; briefe: number; erkennen?: boolean; teile?: number[][]; seiten?: readonly StapelSeite[] };

/** 2.28.121 (DO über HS3): die schon fertig gelesenen Briefe eines laufenden Stands – alle außer dem letzten (der kann noch wachsen). */
export const fertigeBriefe = (st: Pick<LeseStand, "teile"> | null | undefined): number[][] => (st?.teile || []).slice(0, -1).filter((t) => t.length > 0);

/** Abbruch durch den Nutzer (`werkzeuge.abbrechen`): schon gelesene Seiten sind über `seiteFertig` gemerkt. */
export class StapelAbgebrochen extends Error { seite: number; constructor(seite: number) { super("Lesen angehalten"); this.name = "StapelAbgebrochen"; this.seite = seite; } }

/** Liest einen Stapel EINMAL Seite für Seite (Masse: 100 Seiten und mehr, keine Seitengrenze): je Seite Bildchen, Trennblatt (QR-Code),
 *  leer, Zeilen – aus der Textebene, sonst Texterkennung, sofort für diese Seite. Leinwände werden nach jeder Seite freigegeben.
 *  `vorher[i]` = schon gemerkte Seite (Fortsetzen nach Unterbrechung), `seiteFertig(i, seite)` merkt jede fertige Seite. */
export async function stapelAnalysieren(pdfBytes: Uint8Array, w: StapelWerkzeuge): Promise<StapelAnalyse> {
  const neu = w.leinwand || (() => document.createElement("canvas"));
  const melden = w.fortschritt || (() => undefined);
  const bis = w.lesenBis ?? Infinity;
  const pdf = await w.pdfjs.getDocument({ data: w.bytesAbgeben ? pdfBytes : pdfBytes.slice() }).promise;
  try {
    const n = pdf.numPages, seiten: StapelSeite[] = [];
    if (!w.vorher && w.vorherLaden) w = { ...w, vorher: await w.vorherLaden(n).catch(() => []) };
    let ocr = false, fortgesetzt = 0, schlechtFolge = 0, seitGenau = 0;
    for (let i = 1; i <= n; i++) {
      if (w.abbrechen?.() || w.signal?.aborted) throw new StapelAbgebrochen(i);
      const bisher = i > 1 ? schnitteVorschlagen(seiten) : null;
      const teileBisher = bisher ? teileAusSchnitten(seiten.length, bisher.schnitte.keys(), bisher.weg) : [];
      const briefe = teileBisher.length;
      const alt = w.vorher?.[i - 1];
      if (alt) { seiten.push(alt); fortgesetzt++; if (alt.zeilen && alt.zeilen.length && !alt.trennblatt) ocr = ocr || alt.ocr === true; continue; }
      melden(`Seite ${i} von ${n}${briefe ? ` · Brief ${briefe}` : ""}${fortgesetzt ? " (fortgesetzt)" : ""}`, { seite: i, n, briefe, teile: teileBisher, seiten });
      const s = await pdf.getPage(i); const c = await zeichnen(s, QR_BREITE, neu); const g = grau(c);
      const qr = trennblattImBild(g, c.width, c.height);
      const seite: StapelSeite = { bild: bildchen(c, neu), trennblatt: qr.gefunden, leer: leerSeite(g, c.width, c.height), zeilen: null, qr: qr.treffer, dunkel: dunkelAnteil(g, c.width, c.height), abdruck: seitenAbdruck(g, c.width, c.height) };
      c.width = c.height = 0;
      const text = await textZeilen(s).catch(() => [] as Zeile[]);
      // 2.28.120: eine vorhandene Textschicht (z. B. „durchsuchbare PDF“ des Scanners) nur übernehmen, wenn sie aus echten Wörtern besteht;
      // Müll oder leer → nur diese Seite selbst lesen. Unsicheres der Textschicht über das Wörterbuch.
      if (w.textNutzen !== false && textschichtTaugt(text.map((z) => z.text).join(" ")).taugt) {
        seite.zeilen = text.map((z) => { const u = textschichtUnsicher(z.text); return u.length ? { ...z, unsicher: u } : z; }); seite.textschicht = true;
      } else if (w.ocr && !seite.leer && !seite.trennblatt && i <= bis) {
        if (w.abbrechen?.() || w.signal?.aborted) throw new StapelAbgebrochen(i);
        // 2.28.122: „(fortgesetzt)“ auch hier – sonst überschrieb diese zweite Meldung derselben Seite den Zusatz sofort wieder
        melden(`Seite ${i} von ${n}${briefe ? ` · Brief ${briefe}` : ""}${fortgesetzt ? " (fortgesetzt)" : ""} · Texterkennung`, { seite: i, n, briefe, erkennen: true, teile: teileBisher, seiten }); // 2.28.120: Aktivitätszeichen „erkennt“
        // gescannt (ohne Textebene): diese Seite gleich lesen – auch mit Trennblatt, damit je Brief Datum, Absender und Termine da sind
        const gross = await zeichnen(s, OCR_BREITE, neu);
        try {
          // 2.28.130: nach schlecht gelesenen Seiten in Folge gleich „Genau“ (jede PROBE_ALLE-te Seite wieder erst „Schnell“)
          const direkt = w.nachlesen && direktGenau(schlechtFolge, seitGenau) ? await w.nachlesen(gross).catch(() => null) : null;
          let v: { zeilen: Zeile[]; schlecht: number };
          if (direkt) { v = unsicherVerdichten(direkt); seite.nachgelesen = true; seite.direktGenau = true; seitGenau++; }
          else {
            v = unsicherVerdichten(await w.ocr(gross));
            schlechtFolge = v.schlecht ? schlechtFolge + 1 : 0; seitGenau = 0;
            // HS2: im automatischen Lauf eine schlecht gelesene Seite zuerst EINMAL mit „Genau“ nachlesen
            if (v.schlecht && w.nachlesen) { const genau = await w.nachlesen(gross).catch(() => null); if (genau) { v = unsicherVerdichten(genau); seite.nachgelesen = true; } }
          }
          seite.ocr = true; ocr = true;
          seite.zeilen = v.zeilen; if (v.schlecht) seite.schlecht = v.schlecht;
        } catch { seite.zeilen = text.length ? text : null; }
        gross.width = gross.height = 0;
        if (seite.zeilen && istTrennblattText(seite.zeilen.map((z) => z.text).join(" "), w.trennblattWorte)) seite.trennblatt = true;
      } else if (text.length) seite.zeilen = text;
      seiten.push(seite);
      await w.seiteFertig?.(i - 1, seite);
    }
    const vorschlag = schnitteVorschlagen(seiten);
    const gelesen: StapelAnalyse["gelesen"] = ocr ? "ocr" : seiten.some((x) => x.trennblatt) && !seiten.some((x) => x.zeilen?.length) ? "nur-trennblatt" : "text";
    const wv = wegVorschlagen(seiten, vorschlag); const weg = [...wv.weg.keys()].sort((a, b) => a - b);
    return { seiten, schnitte: schnittListe(vorschlag), weg, wegGrund: Object.fromEntries(wv.weg), beilage: wv.beilage, teile: teileAusSchnitten(n, vorschlag.schnitte.keys(), weg), vorschlag, gelesen };
  } finally { await pdf.destroy?.().catch(() => undefined); }
}

/** 2.28.120 (HS2): Gründe „bitte prüfen“ eines Teils – „Seite n schlecht gelesen“ (n = Seite im Brief, ab 1). Leer = nichts zu prüfen. */
export function teilPruefen(a: Pick<StapelAnalyse, "seiten">, seiten: number[], alle?: number[][]): string[] {
  const g = seiten.map((x, j) => a.seiten[x]?.schlecht ? `Seite ${j + 1} schlecht gelesen` : "").filter(Boolean);
  if (alle && alle.length > 1) g.push(...seitenHinweise(a, seiten, alle));
  return g;
}

/** 2.28.122 (HS4 Punkt 3): nur ein HINWEIS – eine Seite dieses Teils trägt die Kopfzeile mit Zeitraum oder die Vertrags-/Aktennummer eines
 *  ANDEREN Teils (z. B. vertauschte Seiten im Stapel): „Seite 3 passt evtl. zu Brief 2“. Verschoben wird nichts (erst in 2.28.123). */
export function seitenHinweise(a: Pick<StapelAnalyse, "seiten">, seiten: number[], alle: number[][]): string[] {
  const merk = (x: number) => { const z = a.seiten[x]?.zeilen; return z?.length ? { kz: kopfzeileVon(z), m: seiteMerkmale(z) } : null; };
  const anfang = alle.map((t) => (t.length ? merk(t[0]) : null));
  const eigen = alle.findIndex((t) => t[0] === seiten[0]); const ich = eigen >= 0 ? anfang[eigen] : merk(seiten[0]);
  const out: string[] = [];
  for (const [j, x] of seiten.entries()) {
    if (j === 0) continue;
    const s = merk(x); if (!s) continue;
    for (const [u, an] of anfang.entries()) {
      if (u === eigen || !an) continue;
      const kz = !!(s.kz?.zeit && an.kz && s.kz.norm === an.kz.norm && s.kz.zeit === an.kz.zeit && s.kz.zeit !== ich?.kz?.zeit);
      const nr = !!(s.m.vertragNr && an.m.vertragNr && s.m.vertragNr === an.m.vertragNr && s.m.vertragNr !== ich?.m.vertragNr);
      if (kz || nr) { out.push(`Seite ${j + 1} passt evtl. zu Brief ${u + 1}`); break; }
    }
  }
  return out;
}
/** 2.28.122: große Überschrift der ersten Seite eines Teils (für StapelTeil.kopfzeile). */
export const teilKopfzeile = (a: Pick<StapelAnalyse, "seiten">, seiten: number[]) => (seiten.length ? kopfzeileVon(a.seiten[seiten[0]]?.zeilen || null)?.text : undefined) || undefined;

/** Text der Seiten eines Teils (für Fristen und Vorschlag, ohne zweite Texterkennung). */
export const teilText = (a: Pick<StapelAnalyse, "seiten">, seiten: number[]) => seiten.map((i) => (a.seiten[i]?.zeilen || []).map((z) => z.text).join("\n")).filter(Boolean).join("\n\n");

/** 2.28.131 (Klaus' Tablet: „Briefe speichern 6 → 17 von 36“ in 3,5 h): viele Scanner legen EIN Ressourcen-Verzeichnis mit ALLEN Seitenbildern an,
 *  auf das jede Seite zeigt. `copyPages` nimmt dann in jeden Teil alle Bilder mit – jeder Brief so groß wie der ganze Stapel (gemessen: 35 Teile eines
 *  70-Seiten-Scans 1.470 MB statt 42 MB), und Brücke, Arbeitsordner und Einlesen schleppen das je Brief. Hier bekommt jede Seite der GELADENEN Quelle
 *  (nur im Speicher; das Original bleibt Byte für Byte) eigene Ressourcen mit nur den XObjects (Bilder, Formulare), die ihr Inhalt mit „Do“ nennt.
 *  2.28.136 (HS5, DO-Messung: ein sichtbares Bild fehlte im getrennten Brief): gekürzt wird eine Seite NUR, wenn sicher ist, was sie zeichnet.
 *  Mitgezählt wird auch, was Formulare (Form-XObjects), Anmerkungen und weiche Masken zeichnen; findet eines davon sein Bild nicht in den eigenen
 *  Ressourcen (dann gelten die der Seite), oder ist etwas unklar (Muster, Type3-Schrift, ungewöhnlicher Name, anderer Filter oder Predictor, Bild im
 *  Inhalt, Verschlüsselung, Lesefehler), bleibt die Seite, wie sie ist: lieber ein größerer Brief als ein fehlendes Bild.
 *  Rückgabe: Zahl der verschlankten Seiten. */
type PdfObj = { constructor: unknown };
type PdfDictArt = PdfObj & { get: (k: unknown) => unknown; set: (k: unknown, v: unknown) => void; keys: () => Array<{ toString: () => string }>; clone: (c: unknown) => PdfDictArt };
class Unklar extends Error {}
/** Namen, die ein Inhaltsstrom mit „Do“ zeichnet (Namen mit „/“ davor). Richtig zerlegt: Texte, Kommentare und Hex-Texte zählen nicht. */
export function gezeichneteNamen(inhalt: string): Set<string> {
  const aus = new Set<string>(); let letzter = "", i = 0; const ENDE = /[\x00\t\n\f\r ()<>[\]{}/%]/;
  while (i < inhalt.length) {
    const c = inhalt[i];
    if (c === "(") { let tiefe = 1; for (i++; i < inhalt.length && tiefe; i++) { if (inhalt[i] === "\\") i++; else if (inhalt[i] === "(") tiefe++; else if (inhalt[i] === ")") tiefe--; } if (tiefe) throw new Unklar("Text ohne Ende"); letzter = ""; continue; }
    if (c === "%") { while (i < inhalt.length && !/[\r\n]/.test(inhalt[i])) i++; continue; }
    if (c === "<" && inhalt[i + 1] !== "<") { const e = inhalt.indexOf(">", i); if (e < 0) throw new Unklar("Hex-Text ohne Ende"); i = e + 1; letzter = ""; continue; }
    if (c !== "/" && ENDE.test(c)) { i++; continue; }
    let e = i + 1; while (e < inhalt.length && !ENDE.test(inhalt[e])) e++;
    const wort = inhalt.slice(i, e); i = e;
    if (wort === "BI") throw new Unklar("Bild im Inhalt"); // seine Rohdaten lassen sich nicht sicher überspringen
    if (wort === "Do") { if (!/^\/[A-Za-z0-9_.+-]+$/.test(letzter)) throw new Unklar("ungewöhnlicher Name"); aus.add(letzter); }
    letzter = wort;
  }
  return aus;
}
export function ressourcenSchlank(quelle: unknown, pdfLib: unknown): number {
  const L = pdfLib as { PDFName?: { of: (s: string) => unknown }; PDFDict?: new (...a: never[]) => unknown; PDFArray?: new (...a: never[]) => unknown; PDFRawStream?: new (...a: never[]) => unknown; decodePDFRawStream?: (s: unknown) => { decode: () => Uint8Array } };
  if (!L.PDFName || !L.PDFDict || !L.PDFArray || !L.PDFRawStream || !L.decodePDFRawStream) return 0;
  const dok = quelle as { isEncrypted?: boolean; context: { lookup: (x: unknown) => unknown; obj: (o: object) => PdfDictArt; trailerInfo?: { Encrypt?: unknown } }; getPages: () => Array<{ node: PdfDictArt & { getInheritableAttribute?: (k: unknown) => unknown } }> };
  if ((dok.isEncrypted || dok.context.trailerInfo?.Encrypt) && !(globalThis as { __ressourcenSchlankAlt?: boolean }).__ressourcenSchlankAlt) return 0;
  const ctx = dok.context; const N = (s: string) => L.PDFName!.of(s);
  const ist = (x: unknown, K: unknown) => !!x && ((x as PdfObj).constructor === K || x instanceof (K as new () => unknown));
  const dict = (x: unknown): PdfDictArt | null => { const o = ctx.lookup(x); return ist(o, L.PDFDict) ? o as PdfDictArt : null; };
  const liste = (x: unknown): unknown[] | null => { const o = ctx.lookup(x); return ist(o, L.PDFArray) ? (o as { asArray: () => unknown[] }).asArray() : null; };
  const strom = (x: unknown) => { const o = ctx.lookup(x); return ist(o, L.PDFRawStream) ? o as { dict: PdfDictArt } : null; };
  /** Inhalt eines Stroms als Zeichen (ein Byte = ein Zeichen); nur ungepackt oder schlicht Flate, sonst unklar. */
  const text = (st: { dict: PdfDictArt }): string => {
    const filter = ctx.lookup(st.dict.get(N("Filter"))), namen = (liste(st.dict.get(N("Filter"))) || (filter ? [filter] : [])).map((x) => String(ctx.lookup(x)));
    if (namen.some((x) => x !== "/FlateDecode" && x !== "/Fl") || namen.length > 1 || st.dict.get(N("F"))) throw new Unklar("Filter");
    const roh = st.dict.get(N("DecodeParms")) ?? st.dict.get(N("DP"));
    for (const x of liste(roh) || [roh]) { const p = dict(x); if (p && p.keys().length) throw new Unklar("Predictor"); }
    const b = L.decodePDFRawStream!(st).decode(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return t;
  };
  /** Ressourcen, bei denen ohne „Do“ im Inhalt gezeichnet werden kann: Muster und Type3-Schriften → unklar; weiche Masken werden mitgeprüft. */
  const nebenwege = (res: PdfDictArt | null, tiefe: number) => {
    if (!res) return;
    const muster = dict(res.get(N("Pattern"))); if (muster && muster.keys().length) throw new Unklar("Muster");
    const schriften = dict(res.get(N("Font"))); for (const k of schriften?.keys() || []) if (String(ctx.lookup(dict(schriften!.get(k))?.get(N("Subtype")))) === "/Type3") throw new Unklar("Type3-Schrift");
    const gs = dict(res.get(N("ExtGState"))); for (const k of gs?.keys() || []) { const maske = dict(dict(gs!.get(k))?.get(N("SMask"))); if (maske) formular(maske.get(N("G")), tiefe + 1); }
  };
  const geprueft = new Set<unknown>();
  /** Ein Formular (auch die Darstellung einer Anmerkung): jedes Bild, das es zeichnet, muss in seinen eigenen Ressourcen stehen. */
  const formular = (x: unknown, tiefe: number): void => {
    const st = strom(x); if (!st) throw new Unklar("Formular nicht lesbar"); if (geprueft.has(st)) return; if (tiefe > 12) throw new Unklar("zu tief");
    const res = dict(st.dict.get(N("Resources"))), xo = res && dict(res.get(N("XObject")));
    nebenwege(res, tiefe);
    for (const name of gezeichneteNamen(text(st))) { const k = xo?.keys().find((y) => y.toString() === name); if (!k) throw new Unklar("Bild steht nicht im Formular"); gezeichnet(xo!.get(k), tiefe); }
    geprueft.add(st); // erst nach bestandener Prüfung; ein unklares wird bei jeder Seite wieder unklar
  };
  const gezeichnet = (x: unknown, tiefe: number) => {
    const st = strom(x); if (!st) throw new Unklar("XObject nicht lesbar"); const art = String(ctx.lookup(st.dict.get(N("Subtype"))));
    if (art === "/Form") formular(x, tiefe + 1); else if (art !== "/Image") throw new Unklar("unbekanntes XObject");
  };
  const darstellung = (x: unknown) => { if (strom(x)) formular(x, 1); else for (const k of dict(x)?.keys() || []) if (strom(dict(x)!.get(k))) formular(dict(x)!.get(k), 1); };
  /** Nur für die Gegenprobe (`__ressourcenSchlankAlt`): Stand 2.28.131 bis 2.28.135 – zählt allein die „Do“ im Seiteninhalt, ohne jede Prüfung. */
  const alt = (p: { node: PdfDictArt }) => { const aus = new Set<string>(); for (const r of liste(p.node.get(N("Contents"))) || [p.node.get(N("Contents"))]) { const b = L.decodePDFRawStream!(strom(r)).decode(); for (const m of Array.from(b, (c) => String.fromCharCode(c)).join("").matchAll(/\/([^\s/[\]()<>{}%]+)\s*Do\b/g)) aus.add(`/${m[1]}`); } return aus; };
  const alterStand = !!(globalThis as { __ressourcenSchlankAlt?: boolean }).__ressourcenSchlankAlt;
  let n = 0;
  for (const p of dok.getPages()) {
    try {
      const res = dict(p.node.getInheritableAttribute?.(N("Resources")) ?? p.node.get(N("Resources"))); if (!res) continue;
      const xo = dict(res.get(N("XObject"))); if (!xo) continue;
      const alle = xo.keys(); if (alle.length < 2) continue;
      if (alterStand) { const g = alt(p), x = ctx.obj({}), neu = res.clone(ctx); if ([...g].some((y) => !alle.some((k) => k.toString() === y)) || g.size >= alle.length) continue; for (const k of alle) if (g.has(k.toString())) x.set(k, xo.get(k)); neu.set(N("XObject"), x); p.node.set(N("Resources"), neu); n++; continue; }
      const inhalt = (liste(p.node.get(N("Contents"))) || [p.node.get(N("Contents"))]).map((r) => { const st = strom(r); if (!st) throw new Unklar("Inhalt"); return text(st); }).join("\n");
      const genutzt = gezeichneteNamen(inhalt), da = new Map(alle.map((k) => [k.toString(), k]));
      if (genutzt.size >= alle.length) continue; // braucht alle
      nebenwege(res, 0);
      for (const g of genutzt) { const k = da.get(g); if (!k) throw new Unklar("Name fehlt"); gezeichnet(xo.get(k), 0); }
      for (const a of liste(p.node.get(N("Annots"))) || []) { const ap = dict(dict(a)?.get(N("AP"))); for (const k of ap?.keys() || []) darstellung(ap!.get(k)); }
      const neuXo = ctx.obj({}); for (const k of alle) if (genutzt.has(k.toString())) neuXo.set(k, xo.get(k));
      const neuRes = res.clone(ctx); neuRes.set(N("XObject"), neuXo); p.node.set(N("Resources"), neuRes); n++;
    } catch { /* unklar: Seite so lassen */ }
  }
  return n;
}

/** Je Teil ein PDF aus den Seiten des Originals (0-basiert). Das Original bleibt unverändert. */
/** `programm` = Name der App (Hersteller der Teile, aus dem Anschluss); leer = keine Angabe. */
/** 2.28.122 (große Dateien, Klaus: 72 Seiten in 41 Teile hingen zweimal): mit `jeTeil` wird jeder Teil sofort weitergegeben und nicht
 *  gesammelt – anlegen, schreiben, freigeben, dann der nächste (kein Schub im Speicher); die Rückgabe ist dann leer. */
/** 2.28.122 (HS4 Punkt 5b): `zeilen(seite)` = erkannte Zeilen einer gescannten Seite (Lage aus der Analyse) – sie kommen als unsichtbare
 *  Textschicht in den Teil (durchsuchbar). Seiten mit eigener Textebene (null) und gedrehte Seiten bleiben ohne. Das Original bleibt unverändert. */
export async function stapelZerlegen(pdfBytes: Uint8Array, teile: number[][], pdfLib: PdfLib, drehung: Record<number, number> = {}, programm = "", jeTeil?: (bytes: Uint8Array, i: number) => Promise<void> | void, zeilen?: (seite: number) => Zeile[] | null | undefined): Promise<Uint8Array[]> {
  const P = pdfLib.PDFDocument; const quelle = await P.load(pdfBytes, { ignoreEncryption: true });
  if (!(globalThis as { __ressourcenSchlankAus?: boolean }).__ressourcenSchlankAus) ressourcenSchlank(quelle, pdfLib); // Schalter nur für die Gegenprobe
  const out: Uint8Array[] = [];
  for (const [i, seiten] of teile.entries()) {
    const ziel = await P.create(); if (programm) { ziel.setProducer(programm); ziel.setCreator(`${programm} · Stapel getrennt`); }
    const kopien = await ziel.copyPages(quelle, seiten);
    let schrift: unknown = null;
    for (const [j, s] of kopien.entries()) {
      const d = ((drehung[seiten[j]] || 0) % 360 + 360) % 360;
      if (d && pdfLib.degrees) s.setRotation(pdfLib.degrees((s.getRotation().angle + d) % 360));
      ziel.addPage(s);
      const z = zeilen?.(seiten[j]);
      if (z?.length && !d && !(s.getRotation().angle % 360) && pdfLib.StandardFonts && (ziel as unknown as { embedFont?: unknown }).embedFont) {
        schrift = schrift || await (ziel as unknown as { embedFont: (f: unknown) => Promise<unknown> }).embedFont(pdfLib.StandardFonts.Helvetica);
        unsichtbarerText(s as unknown as Parameters<typeof unsichtbarerText>[0], z, schrift as Parameters<typeof unsichtbarerText>[2]);
      }
    }
    await nurEigeneSeiten(ziel, pdfLib);
    const bytes = await ziel.save();
    if (jeTeil) await jeTeil(bytes, i); else out.push(bytes);
  }
  return out;
}

export type Termin = { datum: string; titel: string; zitat: string; stand: "erkannt" | "bestaetigt" };
export type TeilVorschlag = { datum: string | null; absender: string; titel: string; bereich: string; art: string; termine: Termin[];
  /** 2.28.120: Name sicher („Art · Gegenpartei“)? false = „Mit KI benennen“ anbieten. Zusatz bei Verträgen: Nummer, Laufzeit, Kündigungsfrist. */
  nameSicher?: boolean; zusatz?: { nummer?: string; laufzeit?: string; kuendigungsfrist?: string } };
