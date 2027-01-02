// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/text-lesen.ts (bis auf die benannten Ersetzungen gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
// Text einer Datei beim Ablegen lesen (Klaus 17.11.: Fotos von Belegen sollen über ihren Inhalt gefunden werden, ohne Umweg über
// Workflow PDF). PDF: je Seite die Textebene, eine Seite ohne Text (Scan) als Bild (höchstens 60; seit 0.9.64 auch, wenn andere Seiten Text haben). Foto: Texterkennung. Alles auf dem Gerät.
// Die Texterkennung ist Tesseract aus dem Klon der Familienakte (klone/familienakte/public/apps/workflow-pdf/vendor/tesseract,
// unverändert, deutsches Sprachpaket) mit denselben Einstellungen wie dort (app/wfpdf-kern.ts); dessen Lader selbst hängt an den
// Pfaden der Familienakte und kann hier nicht benutzt werden.
import { auszugZeilen, type AuszugWort } from "./haushalt/auszug-zeilen.ts";
import { merkOeffnen, merkZugriff } from "./merk-db.ts";
import { loadPdfJs } from "./pdf-ersatz.ts";
import { bonSeite, geputzt, geradeZiehen, kopie, ohneRand, randWeiss } from "./bon-bild.ts";
import { zeilenAus } from "./haushalt/blatt.ts";
import { fuegen } from "./haushalt/naht.ts";

type TessWort = { text?: string; confidence?: number; bbox: { x0: number; y0: number; x1: number; y1: number } };
type TessBloecke = Array<{ paragraphs?: Array<{ lines?: Array<{ words?: TessWort[] }> }> }>;
type TessWorker = { recognize: (bild: HTMLCanvasElement, wie?: object, aus?: object) => Promise<{ data: { text?: string; blocks?: TessBloecke | null } }>; terminate?: () => Promise<unknown> };
/** Schrift je Seite (0.9.64): Baustein `vendor/dokument/native-ocr-schrift.js`, byte-gleich aus Workflow PDF Pro. Gelesen wird mit Deutsch; traut Tesseract seinen Zeilen nicht, versucht der
 *  Baustein einen Streifen mit Russisch und Deutsch und liest bei sicherem Kyrillisch die ganze Seite so. Deutsche und englische Seiten kosten nichts zusätzlich. */
type Schrift = { umhuellen: (w: TessWorker, erzeugen: (sprachen: string, beiFehler: (e: unknown) => void) => Promise<TessWorker>) => TessWorker };
type Fenster = Window & { WPPOcrSchrift?: Schrift; Tesseract?: { createWorker: (sprache: string, oem: number, opt: Record<string, unknown>) => Promise<TessWorker> } };
/** Sprache der Texterkennung, von Hand gewählt („Text lesen“). Beim Ablegen bleibt es Deutsch. Die Sprachpakete liegen alle im Klon, nichts wird geladen. */
export const LESE_SPRACHEN = { deu: "Deutsch", eng: "Englisch", rus: "Russisch" } as const;
export type LeseSprache = keyof typeof LESE_SPRACHEN;
let ocr: { sprache: LeseSprache; worker: Promise<TessWorker> } | null = null, tess: Promise<void> | null = null;
const skript = (src: string) => new Promise<void>((ja, nein) => { const s = document.createElement("script"); s.src = src; s.onload = () => ja(); s.onerror = () => nein(new Error("SKRIPT_FEHLT")); document.head.appendChild(s); });
const uhren = new WeakMap<HTMLCanvasElement, { an: () => void; aus: () => void }>();
function ocrWorker(sprache: LeseSprache = "deu") {
  if (ocr?.sprache === sprache) return ocr.worker;
  const t = new URL("apps/workflow-pdf/vendor/tesseract/", document.baseURI).href, vorher = ocr;
  tess ||= skript(`${t}tesseract.min.js`).catch(() => { tess = null; throw new Error("OCR_FEHLT"); });
  const machen = (sprachen: string, beiFehler?: (e: unknown) => void) => (window as Fenster).Tesseract!.createWorker(sprachen, 1, { workerPath: `${t}worker.min.js`, corePath: t, langPath: `${t}lang`, gzip: false, cacheMethod: "none", ...(beiFehler ? { errorHandler: beiFehler } : {}) });
  const worker = tess.then(async () => {
    const w = await machen(sprache); if (sprache !== "deu") return w; // von Hand gewählt: genau diese Sprache
    const f = window as Fenster; if (!f.WPPOcrSchrift) await skript(new URL("vendor/ocr-schrift/native-ocr-schrift.js", document.baseURI).href).catch(() => undefined); if (!f.WPPOcrSchrift) return w;
    // Unsere Grenze gilt für die Lesung mit Deutsch; der zweite Versuch hat seine eigenen Fristen im Baustein und scheitert still
    const lesen = w.recognize.bind(w); w.recognize = async (c, wie, aus) => { const r = await lesen(c, wie, aus); uhren.get(c)?.aus(); return r; };
    return f.WPPOcrSchrift.umhuellen(w, async (sprachen, beiFehler) => { const z = await machen(sprachen, beiFehler), les = z.recognize.bind(z); z.recognize = async (c, wie, aus) => { const u = uhren.get(c); u?.aus(); try { return await les(c, wie, aus); } finally { u?.an(); } }; return z; });
  });
  const meiner = ocr = { sprache, worker }; worker.catch(() => { if (ocr === meiner) ocr = null; });
  // Der Worker der vorigen Sprache endet erst, wenn seine laufende Seite fertig ist (Tesseract arbeitet Aufträge der Reihe nach ab)
  if (vorher) void vorher.worker.then((w) => w.recognize(leer()).then(() => w.terminate?.())).catch(() => undefined);
  return worker;
}
const leer = () => { const c = document.createElement("canvas"); c.width = c.height = 32; return c; };
const sauber = (text: string) => text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
// Die Texterkennung darf die Suche nie aufhalten: nach 90 Sekunden je Bild gilt sie als gescheitert (Klaus 17.11.: am Tablet stand
// die Suche minutenlang; ob es die Texterkennung war, ist nicht gesichert).
const OCR_GRENZE_MS = 90000;
/** Eine Seite lesen, höchstens OCR_GRENZE_MS. Danach wird die Arbeitskraft beendet (sonst rechnete sie im Hintergrund weiter und hielte jede weitere Seite auf);
 *  die nächste Seite bekommt eine neue. Gilt für das Ablegen, „Text lesen“ und das Markieren auf Scans (dort gab es bis 0.9.63 keine Grenze). */
async function mitFrist(c: HTMLCanvasElement, sprache: LeseSprache, wie?: object, aus?: object) {
  const meiner = ocrWorker(sprache); let uhr = 0, vorbei = false; const frist = (globalThis as { __ocrGrenze?: number }).__ocrGrenze || OCR_GRENZE_MS; // Schalter: Probe
  try { return await Promise.race([meiner.then((w) => w.recognize(c, wie, aus)), new Promise<never>((_, nein) => {
    const u = { aus: () => window.clearTimeout(uhr), an: () => { u.aus(); if (!vorbei) uhr = window.setTimeout(() => nein(new Error("OCR_ZU_LANGE")), frist); } }; uhren.set(c, u); u.an(); })]); }
  catch (fehler) { if (ocr?.worker === meiner) ocr = null; void meiner.then((w) => w.terminate?.()).catch(() => undefined); throw fehler; } finally { vorbei = true; window.clearTimeout(uhr); uhren.delete(c); }
}
async function erkennen(c: HTMLCanvasElement, sprache: LeseSprache = "deu") {
  try { return sauber((await mitFrist(c, sprache)).data.text || ""); } finally { c.width = c.height = 0; }
}
/** Wörter mit Lage in Prozent der Seite [Text, x, y, Breite, Höhe] – zum Markieren auf Scans (Form wie der Seitentext von Workflow PDF). */
export async function woerterLesen(c: HTMLCanvasElement): Promise<Array<[string, number, number, number, number]>> {
  const r = await mitFrist(c, "deu", {}, { blocks: true, text: false }), aus: Array<[string, number, number, number, number]> = [], b = c.width, h = c.height;
  for (const bl of r.data.blocks || []) for (const pa of bl.paragraphs || []) for (const li of pa.lines || []) for (const w of li.words || []) {
    const t = String(w.text || "").trim(); if (!t || (w.confidence != null && w.confidence < 30) || !/[\p{L}\p{N}]/u.test(t)) continue;
    aus.push([t, w.bbox.x0 / b * 100, w.bbox.y0 / h * 100, (w.bbox.x1 - w.bbox.x0) / b * 100, (w.bbox.y1 - w.bbox.y0) / h * 100]);
  }
  c.width = c.height = 0; return aus;
}
const KANTE = 2400, OCR_SEITEN = 60, TEXT_SEITEN = 60;
// Was gerade geschieht, für die Anzeige (die Texterkennung braucht je Seite einige Sekunden).
let lage = "";
export const leseLage = () => lage;
export const leseLageSetzen = (text: string) => { lage = text; };
async function bildLeinwand(datei: File, kante = KANTE) {
  const bild = await createImageBitmap(datei), f = Math.min(1, kante / Math.max(bild.width, bild.height));
  const c = document.createElement("canvas"); c.width = Math.round(bild.width * f); c.height = Math.round(bild.height * f);
  c.getContext("2d")!.drawImage(bild, 0, 0, c.width, c.height); bild.close(); return c;
}
type Stueck = { str?: string; transform?: number[]; width?: number };
/** Text einer Seite: Stücke mit Leerzeichen verbinden – außer eines beginnt genau dort, wo das vorige endet. Dann ist es dasselbe Wort in zwei Schriften
 *  („N“ + „achzahlung“ nach „Text ändern“, fette Anfänge, Initialen), und die Suche fände es sonst nicht (0.9.64). */
function zeileFuegen(items: Stueck[]): string {
  let aus = "", v: Stueck | null = null;
  for (const i of items) { const t = i.str || ""; if (!t) continue; aus += (v && direktDahinter(v, i) ? "" : aus ? " " : "") + t; v = i; }
  return aus;
}
export function direktDahinter(v: Stueck, i: Stueck): boolean {
  const a = v.transform, b = i.transform; if (!a || !b || !v.width || /\s$/.test(v.str || "") || /^\s/.test(i.str || "")) return false;
  const h = Math.hypot(a[2], a[3]) || 1, l = Math.hypot(a[0], a[1]) || 1, ux = a[0] / l, uy = a[1] / l, dx = b[4] - a[4], dy = b[5] - a[5], weg = dx * ux + dy * uy - v.width;
  return Math.abs(dy * ux - dx * uy) < h * 0.1 && Math.abs(weg) < h * 0.12 && Math.abs(a[1] * b[0] - a[0] * b[1]) < 0.01 * l * (Math.hypot(b[0], b[1]) || 1);
}
type Seite = { getOperatorList: () => Promise<{ fnArray: number[] }>; getTextContent: () => Promise<{ items: Stueck[] }>; getViewport: (o: { scale: number }) => { width: number; height: number };
  render: (o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void> } };
type Pdf = { numPages: number; getPage: (n: number) => Promise<Seite>; destroy: () => Promise<void> };
export const istBild = (datei: File) => /^image\/(png|jpeg|webp)$/.test(datei.type) || /\.(png|jpe?g|webp)$/i.test(datei.name);
export const istPdf = (datei: File) => datei.type === "application/pdf" || /\.pdf$/i.test(datei.name);
/** Eine Seite gilt als „ohne Text“ unter 20 Zeichen; unter 120, wenn ein Bild darauf liegt (Scan mit Stempel wie „Gescannt mit …“ oder Seitenzahl). */
const SEITE_LEER = 20, SEITE_KNAPP = 120, BILD_OPS = [83, 84, 85, 86, 87, 88, 89]; // pdf.js OPS: paintImageMaskXObject … paintImageMaskXObjectRepeat
async function brauchtErkennung(seite: Seite, text: string) {
  const n = text.replace(/\s/g, "").length;
  if (n < SEITE_LEER) return true;
  if (n >= SEITE_KNAPP) return false;
  try { return (await seite.getOperatorList()).fnArray.some((f) => BILD_OPS.includes(f)); } catch { return false; }
}
/** Weiße Seite: nichts zu erkennen (spart je Leerseite einige Sekunden). */
function istLeer(c: HTMLCanvasElement) {
  const k = document.createElement("canvas"); k.width = Math.min(300, c.width); k.height = Math.max(1, Math.round(c.height * k.width / c.width));
  const x = k.getContext("2d", { willReadFrequently: true })!; x.drawImage(c, 0, 0, k.width, k.height); const d = x.getImageData(0, 0, k.width, k.height).data; k.width = k.height = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 20 && d[i] + d[i + 1] + d[i + 2] < 690) return false;
  return true;
}
/** Zwischen zwei Seiten steht ein Seitenvorschub (0.9.72, wie im vollen Text der Familienakte): so weiß die Akte später, welcher Text zu welcher Seite gehört. Er zählt als Leerraum. */
export const SEITENWECHSEL = "\n\f\n";
export type Gelesen = { text: string; art: "textebene" | "erkannt" | "gemischt" | ""; /** Seiten, die sich nicht lesen ließen */ offen: number; /** Text je Seite (0.9.72), für das Ordnen der Seiten */ seiten?: string[] };
/** `sprache` nur für die Texterkennung; `signal` hält zwischen zwei Seiten an (dann Fehler „LESEN_ANGEHALTEN“, nichts Halbes); `schritt` meldet die Seite. */
export type LeseWahl = { sprache?: LeseSprache; signal?: AbortSignal; schritt?: (seite: number, von: number) => void };
/** Gelesener Text und woher er kommt: „textebene“ (PDF mit Text), „erkannt“ (Texterkennung), „gemischt“ (beides, je Seite), „“ (nichts gelesen). */
export async function textLesen(datei: File, wahl: LeseWahl = {}): Promise<Gelesen> {
  const halt = () => { if (wahl.signal?.aborted) throw new Error("LESEN_ANGEHALTEN"); };
  if (istBild(datei)) { lage = `Texterkennung: ${datei.name}`; wahl.schritt?.(1, 1); const text = await erkennen(await bildLeinwand(datei), wahl.sprache); halt(); return { text, art: text ? "erkannt" : "", offen: 0 }; }
  if (!istPdf(datei)) return { text: "", art: "", offen: 0 };
  const lib = await loadPdfJs(), pdf = await lib.getDocument({ data: new Uint8Array(await datei.arrayBuffer()) }).promise as Pdf;
  try {
    const von = Math.min(pdf.numPages, TEXT_SEITEN), ebene: string[] = [], erkannt: string[] = [];
    for (let n = 1; n <= von; n++) { halt(); ebene.push(sauber(zeileFuegen((await (await pdf.getPage(n)).getTextContent()).items))); }
    const alt = (globalThis as { __leseGanzAlt?: boolean }).__leseGanzAlt; // Gegenprobe: bis 0.9.63 galt die Textebene für das ganze PDF
    let gelesen = 0, offen = 0, fehler: unknown = null;
    for (let n = 1; n <= Math.min(von, OCR_SEITEN); n++) {
      halt(); if (alt && ebene.join("\n").length >= SEITE_LEER) break;
      const seite = await pdf.getPage(n); if (!await brauchtErkennung(seite, ebene[n - 1])) continue;
      lage = `Texterkennung: ${datei.name}, Seite ${n} von ${von}`; wahl.schritt?.(n, von);
      const grund = seite.getViewport({ scale: 1 }), viewport = seite.getViewport({ scale: KANTE / Math.max(grund.width, grund.height) });
      const c = document.createElement("canvas"); c.width = Math.round(viewport.width); c.height = Math.round(viewport.height);
      await seite.render({ canvasContext: c.getContext("2d")!, viewport }).promise;
      if (istLeer(c)) { c.width = c.height = 0; continue; }
      // Eine Seite, die sich nicht erkennen lässt, nimmt den übrigen den Text nicht weg
      try { const text = await erkennen(c, wahl.sprache); if (text) { erkannt[n - 1] = text; gelesen++; } }
      catch (f) { offen++; fehler = f; if (/OCR_FEHLT/.test(String(f))) { offen = 0; for (let k = n; k <= von; k++) if (ebene[k - 1].length < SEITE_LEER) offen++; break; } }
    }
    halt();
    const kern = (x: string) => x.toLocaleLowerCase("de").replace(/[^\p{L}\p{N}]/gu, "");
    // Erkanntes und die kurze Textzeile derselben Seite (Stempel, Seitenzahl) gehören beide dazu – die Zeile nur, wenn sie nicht schon miterkannt ist
    const seiten = ebene.map((e, i) => !erkannt[i] ? e : !e || kern(erkannt[i]).includes(kern(e)) ? erkannt[i] : `${erkannt[i]}\n${e}`), text = sauber(seiten.length > 1 && !(globalThis as { __seitenOhneWechsel?: boolean }).__seitenOhneWechsel ? seiten.join(SEITENWECHSEL) : seiten.filter(Boolean).join(gelesen ? "\n\n" : "\n"));
    if (!text && fehler) throw fehler;
    const ausEbene = ebene.some((e, i) => e.length >= SEITE_LEER && !erkannt[i]);
    return { text, art: !text ? "" : gelesen ? ausEbene ? "gemischt" : "erkannt" : "textebene", offen, seiten };
  } finally { await pdf.destroy(); }
}
/** Textebene in Zeilen, wie sie auf dem Papier stehen (0.9.69, Kassenbons vom Dokumentenscanner): Stücke auf gleicher Höhe gehören zusammen, von links nach
 *  rechts. `textLesen` fügt die Textebene ohne Zeilen zusammen – für die Suche genug, auf einem Bon gehört der Betrag aber zu SEINER Zeile. */
export async function pdfZeilen(datei: File, seiten = 3): Promise<string> {
  const lib = await loadPdfJs(), pdf = await lib.getDocument({ data: new Uint8Array(await datei.arrayBuffer()) }).promise as Pdf, aus: string[] = [];
  try {
    for (let n = 1; n <= Math.min(pdf.numPages, seiten); n++) {
      const zeilen: Array<{ y: number; h: number; s: Array<{ x: number; t: string }> }> = [];
      for (const i of (await (await pdf.getPage(n)).getTextContent()).items) {
        const m = i.transform; if (!i.str?.trim() || !m) continue; const l = Math.hypot(m[0], m[1]) || 1, ux = m[0] / l, uy = m[1] / l, h = Math.hypot(m[2], m[3]) || 1;
        const x = m[4] * ux + m[5] * uy, y = m[5] * ux - m[4] * uy; // auch bei gedreht gescannten Seiten entlang der Schrift gemessen
        const z = zeilen.find((q) => Math.abs(q.y - y) < Math.min(q.h, h) * 0.5); if (z) z.s.push({ x, t: i.str }); else zeilen.push({ y, h, s: [{ x, t: i.str }] });
      }
      aus.push(...zeilen.sort((a, b) => b.y - a.y).map((z) => z.s.sort((a, b) => a.x - b.x).map((q) => q.t).join(" ").replace(/\s+/g, " ").trim()));
    }
    return aus.join("\n");
  } finally { await pdf.destroy(); }
}
/** Kontoauszug mit Zeilen, Spalten und Zeichen (0.9.92): Textebene, sonst Texterkennung, auch als Foto. Anders als `woerterLesen` bleibt ein einzelner Strich erhalten: hinter dem Betrag ist er das Minus. */
export async function auszugText(datei: File, schritt?: (seite: number, von: number) => void): Promise<string> {
  const aus: string[] = [], dazu = (w: AuszugWort[]) => { const z = auszugZeilen(w); if (z.text) aus.push(z.text); };
  const erkannt = async (c: HTMLCanvasElement) => { const r = await mitFrist(c, "deu", {}, { blocks: true, text: false }), w: AuszugWort[] = [];
    for (const bl of r.data.blocks || []) for (const pa of bl.paragraphs || []) for (const li of pa.lines || []) for (const x of li.words || []) { const t = String(x.text || "").trim(); if (t) w.push({ t, x: x.bbox.x0, y: (x.bbox.y0 + x.bbox.y1) / 2, b: x.bbox.x1 - x.bbox.x0, h: x.bbox.y1 - x.bbox.y0 }); } c.width = c.height = 0; return w; };
  if (istBild(datei)) { dazu(await erkannt(await bildLeinwand(datei))); return aus.join("\n"); } if (!istPdf(datei)) return "";
  const lib = await loadPdfJs(), pdf = await lib.getDocument({ data: new Uint8Array(await datei.arrayBuffer()) }).promise as Pdf;
  try { const von = Math.min(pdf.numPages, OCR_SEITEN);
    for (let n = 1; n <= von; n++) { schritt?.(n, von); const seite = await pdf.getPage(n), items = (await seite.getTextContent()).items;
      if (await brauchtErkennung(seite, zeileFuegen(items))) { const c = await seiteMalen(seite, KANTE); if (!istLeer(c)) dazu(await erkannt(c)); continue; }
      dazu(items.flatMap((i) => { const m = i.transform; if (!i.str?.trim() || !m) return []; const l = Math.hypot(m[0], m[1]) || 1, ux = m[0] / l, uy = m[1] / l, h = Math.hypot(m[2], m[3]) || 1; return [{ t: i.str.trim(), x: m[4] * ux + m[5] * uy, y: -(m[5] * ux - m[4] * uy) - h * 0.35, b: i.width || h * 0.5 * i.str.length, h }]; })); }
    return aus.join("\n"); } finally { await pdf.destroy(); }
}
export type LageWort = { t: string; x: number; y: number; b: number; h: number };
async function seiteMalen(seite: Seite, kante: number) {
  const grund = seite.getViewport({ scale: 1 }), viewport = seite.getViewport({ scale: kante / Math.max(grund.width, grund.height) }), c = document.createElement("canvas"); c.width = Math.round(viewport.width); c.height = Math.round(viewport.height);
  await seite.render({ canvasContext: c.getContext("2d", { willReadFrequently: true })!, viewport }).promise; return c;
}
/** Wörter mit ihrer Lage, je Seite (0.9.70): nur damit lassen sich mehrere Bons auf einem Blatt trennen. Textebene, sonst Texterkennung. Eine Seite, die sich nicht lesen lässt, ist leer. */
export async function seitenWorte(datei: File, schritt?: (seite: number, von: number) => void): Promise<Array<{ breite: number; worte: LageWort[] }>> {
  const erkannt = async (c: HTMLCanvasElement) => { const b = c.width, h = c.height; if (istLeer(c)) return { breite: b, worte: [] }; const p = (globalThis as { __bonNurRoh?: boolean }).__bonNurRoh ? null : await geputzt(c).catch(() => null), erst = p && p !== c ? await woerterLesen(p).catch(() => []) : []; return { breite: b, worte: (erst.length ? erst : await woerterLesen(c).catch(() => [])).map(([t, x, y, w, k]) => ({ t, x: x * b / 100, y: y * h / 100, b: w * b / 100, h: k * h / 100 })) }; };
  if (istBild(datei)) { schritt?.(1, 1); return [await erkannt(await bildLeinwand(datei))]; } if (!istPdf(datei)) return [];
  const lib = await loadPdfJs(), pdf = await lib.getDocument({ data: new Uint8Array(await datei.arrayBuffer()) }).promise as Pdf, aus: Array<{ breite: number; worte: LageWort[] }> = [];
  try { const von = Math.min(pdf.numPages, OCR_SEITEN);
    for (let n = 1; n <= von; n++) { schritt?.(n, von); const seite = await pdf.getPage(n), items = (await seite.getTextContent()).items;
      if (await brauchtErkennung(seite, sauber(zeileFuegen(items)))) { aus.push(await erkannt(await seiteMalen(seite, KANTE))); continue; }
      const worte: LageWort[] = []; for (const i of items) { const m = i.transform, t = i.str || ""; if (!t.trim() || !m) continue; const l = Math.hypot(m[0], m[1]) || 1, ux = m[0] / l, uy = m[1] / l, h = Math.hypot(m[2], m[3]) || 1, x = m[4] * ux + m[5] * uy, y = -(m[5] * ux - m[4] * uy) - h, je = (i.width || t.length * h * 0.5) / t.length;
        for (const w of t.matchAll(/\S+/g)) worte.push({ t: w[0], x: x + w.index! * je, y, b: w[0].length * je, h }); }
      const links = Math.min(0, ...worte.map((w) => w.x)); aus.push({ breite: Math.max(seite.getViewport({ scale: 1 }).width, ...worte.map((w) => w.x + w.b - links)), worte }); }
    return aus; } finally { await pdf.destroy(); }
}
/** Ein Bildschirmfoto (0.9.92): groß genug gezeichnet, dunkle Ansichten umgekehrt, auch hellgraue Schrift schwarz. Nicht geputzt wie ein Blatt Papier. Ein „-“ für sich allein bleibt dabei: es ist das Vorzeichen. */
export async function schirmWorte(datei: File): Promise<{ breite: number; worte: LageWort[]; /** die rechte Spalte noch einmal, größer: ein verlorenes Komma oder Minus fällt so auf */ rechts: LageWort[] }> {
  const bild = await createImageBitmap(datei), f = Math.min(3, Math.max(1, 1700 / bild.width), 9000 / bild.height), c = document.createElement("canvas"); c.width = Math.round(bild.width * f); c.height = Math.round(bild.height * f);
  const t = c.getContext("2d", { willReadFrequently: true })!; t.imageSmoothingQuality = "high"; t.drawImage(bild, 0, 0, c.width, c.height); bild.close();
  const d = t.getImageData(0, 0, c.width, c.height), p = d.data, grau = new Uint8Array(c.width * c.height); for (let i = 0; i < grau.length; i++) grau[i] = (p[i * 4] * 299 + p[i * 4 + 1] * 587 + p[i * 4 + 2] * 114) / 1000;
  // Je Streifen für sich: eine App kann oben dunkel und darunter hell sein. Der häufigste Ton ist der Grund, alles andere wird dunkel
  const H = Math.max(40, Math.round(c.width / 24)); for (let y0 = 0; y0 < c.height; y0 += H) { const y1 = Math.min(c.height, y0 + H), z = new Uint32Array(32); for (let i = y0 * c.width; i < y1 * c.width; i++) z[grau[i] >> 3]++; const grund = z.indexOf(Math.max(...z)) * 8 + 4;
    for (let i = y0 * c.width; i < y1 * c.width; i++) { const v = 255 - Math.min(255, Math.max(0, Math.abs(grau[i] - grund) - 14) * (grund < 110 ? 2 : 2.2)); p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = v; p[i * 4 + 3] = 255; } }
  t.putImageData(d, 0, 0); const breite = c.width, ab = Math.round(breite * 0.6), g = Math.min(1.5, 9000 / c.height), k = document.createElement("canvas"); k.width = Math.round((breite - ab) * g); k.height = Math.round(c.height * g); const kt = k.getContext("2d")!; kt.imageSmoothingQuality = "high"; kt.drawImage(c, ab, 0, breite - ab, c.height, 0, 0, k.width, k.height);
  const lies = async (von: HTMLCanvasElement, f2: number, dx: number) => { const r = await mitFrist(von, "deu", {}, { blocks: true, text: false }), worte: LageWort[] = [];
    for (const bl of r.data.blocks || []) for (const pa of bl.paragraphs || []) for (const li of pa.lines || []) for (const w of li.words || []) { const s = String(w.text || "").trim(); if (!s || (!/^[+\-−–€]+$/.test(s) && (!/[\p{L}\p{N}]/u.test(s) || (w.confidence != null && w.confidence < 20)))) continue; worte.push({ t: s, x: w.bbox.x0 / f2 + dx, y: w.bbox.y0 / f2, b: (w.bbox.x1 - w.bbox.x0) / f2, h: (w.bbox.y1 - w.bbox.y0) / f2 }); }
    von.width = von.height = 0; return worte; };
  const worte = await lies(c, 1, 0), rechts = (globalThis as { __schirmEinmalAlt?: boolean }).__schirmEinmalAlt /* nur Gegenprobe */ ? [] : await lies(k, g, ab).catch(() => []); return { breite, worte, rechts };
}
const BON_SEITEN = 3, BON_KANTE = 4000;
/** Ein Bon als Foto oder Scan: gerade gezogen und geputzt gelesen (src/bon-bild.ts). Mehrere Lesungen derselben Seite, wenn die erste nicht aufging; bei mehreren Seiten eine Lesung aus allen. */
export async function bonTexte(datei: File, fertig: (t: string) => boolean): Promise<string[]> {
  const lesen = (c: HTMLCanvasElement) => erkennen(c); if (istBild(datei)) return bonSeite(await bildLeinwand(datei, BON_KANTE), lesen, fertig); if (!istPdf(datei)) return [];
  const lib = await loadPdfJs(), pdf = await lib.getDocument({ data: new Uint8Array(await datei.arrayBuffer()) }).promise as Pdf;
  try { if (pdf.numPages > BON_SEITEN) return []; const je: Stueck2[] = [];
    if (pdf.numPages > 1) { for (let n = 1; n <= pdf.numPages; n++) { const c = await seiteMalen(await pdf.getPage(n), KANTE); if (istLeer(c)) c.width = c.height = 0; else je.push(await bonStueck(c, false, -1, await vonHier(pdf))); } return je.length ? [(await bonFertig(je, fertig)).text] : []; } // langer Bon auf mehreren Seiten: an der doppelten Stelle zusammengesetzt
    const c = await seiteMalen(await pdf.getPage(1), KANTE); if (istLeer(c)) { c.width = c.height = 0; return []; } return await bonSeite(c, lesen, fertig);
  } finally { await pdf.destroy(); }
}
type BonWort = LageWort & { s: number; /** Foto und Platz darauf, für die Textebene */ o?: [number, number, number, number, number] }; type Stueck2 = { bild: HTMLCanvasElement; worte: BonWort[]; foto?: { bild: HTMLCanvasElement; text: boolean } };
export type BonAnsicht = { bild: Blob; breite: number; hoehe: number; worte: BonWort[]; text: string; /** mehrere Fotos: die Nahtstelle ist gefunden */ passt: boolean };
const bonZeile = (worte: BonWort[]) => zeilenAus(worte).map((z) => ({ w: z.w as BonWort[], t: z.w.map((q) => q.t).join(" ") }));
/** Ein Foto oder eine Seite zum Prüfen: dasselbe gerade gezogene, geputzte Bild, das gelesen wurde, dazu jedes Wort mit Lage und Sicherheit. Weißer Rand fällt weg. `ganz`: nicht schneiden (mehrere Bons auf einer Seite). `gerade`: ist schon geschnitten – ein zweites Mal ginge es mitten durch die Schrift. */
async function bonStueck(c: HTMLCanvasElement, ganz = false, nr = -1, gerade = false): Promise<Stueck2> {
  const lies = async (b: HTMLCanvasElement) => { const r = await mitFrist(b, "deu", {}, { blocks: true, text: false }), aus: BonWort[] = [];
    for (const bl of r.data.blocks || []) for (const pa of bl.paragraphs || []) for (const li of pa.lines || []) for (const w of li.words || []) { const t = String(w.text || "").trim(); if (!t || !/[\p{L}\p{N}\-–−]/u.test(t) || (w.confidence != null && w.confidence < 25)) continue; aus.push({ t, x: w.bbox.x0, y: w.bbox.y0, b: w.bbox.x1 - w.bbox.x0, h: w.bbox.y1 - w.bbox.y0, s: (w.confidence ?? 100) / 100 }); }
    return aus; };
  const g = ganz || gerade ? null : await geradeZiehen(c, false).catch(() => null), gr = g && randWeiss(kopie(g.leinwand)); let b = g?.leinwand || c, p = await geputzt(gr || c).catch(() => null) || gr, worte = await lies(p || b);
  const gut = (l: BonWort[]) => l.filter((w) => /\d[.,]\d{2}/.test(w.t)).length; if (g && gut(worte) < 2) { const q = await geputzt(c).catch(() => null), w2 = await lies(q || c); if (gut(w2) > gut(worte)) { b = c; p = q; worte = w2; } }
  const bild = p || b, rand = Math.round(bild.width * 0.02), x0 = Math.max(0, Math.min(bild.width, ...worte.map((w) => w.x)) - rand), y0 = Math.max(0, Math.min(bild.height, ...worte.map((w) => w.y)) - rand), x1 = Math.min(bild.width, Math.max(0, ...worte.map((w) => w.x + w.b)) + rand), y1 = Math.min(bild.height, Math.max(0, ...worte.map((w) => w.y + w.h)) + rand), voll = !worte.length;
  const k = document.createElement("canvas"); k.width = voll ? bild.width : x1 - x0; k.height = voll ? bild.height : y1 - y0; k.getContext("2d")!.drawImage(bild, voll ? 0 : -x0, voll ? 0 : -y0);
  // Für das PDF: das gerade gezogene Papier in seinen Farben, wenn die Ecken sicher sind und etwas darauf steht; sonst das ganze Foto. Abgeschnitten wird nie auf Verdacht.
  const schnitt = b !== c && !!g?.sicher && gut(worte) >= 2, foto = nr < 0 ? undefined : { bild: schnitt ? b : c, text: schnitt || b === c }; for (const l of [c, b, p, gr, g?.leinwand]) if (l && l !== foto?.bild) l.width = l.height = 0;
  return { bild: k, foto, worte: voll ? [] : worte.map((w) => ({ ...w, x: w.x - x0, y: w.y - y0, ...(foto?.text ? { o: [nr, w.x, w.y, w.b, w.h] as [number, number, number, number, number] } : {}) })) };
}
const mitte = (l: number[]) => [...l].sort((x, y) => x - y)[l.length >> 1];
/** Zwei Stücke eines Bons aneinandersetzen, dort, wo dieselben Zeilen stehen (Rechnung in src/haushalt/naht.ts). Das untere wird auf die Größe des oberen gebracht. */
function naehen(a: Stueck2, b: Stueck2, rund: (t: string) => boolean): Stueck2 & { passt: boolean } {
  const f = fuegen(bonZeile(a.worte).map((z) => z.t), bonZeile(b.worte).map((z) => z.t), rund), [o, u] = f?.gedreht ? [b, a] : [a, b], lo = bonZeile(o.worte), lu = bonZeile(u.worte), n = f?.naht || null, links = (z: { w: BonWort[] }) => Math.min(...z.w.map((q) => q.x)), rechts = (z: { w: BonWort[] }) => Math.max(...z.w.map((q) => q.x + q.b)), unten = (z: { w: BonWort[] }) => Math.max(...z.w.map((q) => q.y + q.h)), oben = (z: { w: BonWort[] }) => Math.min(...z.w.map((q) => q.y));
  const breit = (l: typeof lo) => (l.length ? Math.max(...l.map(rechts)) - Math.min(...l.map(links)) : 1), paare = n ? n.paare.filter(([i, j]) => lo[i].t.length > 5 && rechts(lu[j]) - links(lu[j]) > 40) : [], roh = paare.length ? mitte(paare.map(([i, j]) => (rechts(lo[i]) - links(lo[i])) / (rechts(lu[j]) - links(lu[j])))) : breit(lo) / breit(lu), m = Math.max(0.4, Math.min(2.5, roh || 1)), dx = paare.length ? mitte(paare.map(([i, j]) => links(lo[i]) - links(lu[j]) * m)) : 0;
  const bisO = n ? Math.round(n.a + 1 < lo.length ? (unten(lo[n.a]) + oben(lo[n.a + 1])) / 2 : Math.min(o.bild.height, unten(lo[n.a]) + 4)) : o.bild.height, abU = n ? Math.round(n.b + 1 < lu.length ? (unten(lu[n.b]) + oben(lu[n.b + 1])) / 2 : unten(lu[n.b])) : 0;
  const x0 = Math.min(0, dx), k = document.createElement("canvas"); k.width = Math.ceil(Math.max(o.bild.width, dx + u.bild.width * m) - x0); k.height = Math.max(1, Math.ceil(bisO + (u.bild.height - abU) * m)); const t = k.getContext("2d")!; t.fillStyle = "#fff"; t.fillRect(0, 0, k.width, k.height);
  t.drawImage(o.bild, 0, 0, o.bild.width, bisO, -x0, 0, o.bild.width, bisO); if (u.bild.height > abU) t.drawImage(u.bild, 0, abU, u.bild.width, u.bild.height - abU, dx - x0, bisO, u.bild.width * m, (u.bild.height - abU) * m); for (const c of [a.bild, b.bild]) c.width = c.height = 0;
  const wo = (n ? lo.slice(0, n.a + 1) : lo).flatMap((z) => z.w), wu = (n ? lu.slice(n.b + 1) : lu).flatMap((z) => z.w);
  return { bild: k, passt: !!f, worte: [...wo.map((w) => ({ ...w, x: w.x - x0 })), ...wu.map((w) => ({ ...w, x: w.x * m + dx - x0, y: (w.y - abU) * m + bisO, b: w.b * m, h: w.h * m }))] };
}
async function bonFertig(l: Stueck2[], rund: (t: string) => boolean): Promise<BonAnsicht> {
  let s: Stueck2 & { passt: boolean } = { ...l[0], passt: true }; for (const u of l.slice(1)) { const p = s.passt; s = naehen(s, u, rund); s.passt &&= p; }
  const blob = await new Promise<Blob>((ja, nein) => s.bild.toBlob((q) => (q ? ja(q) : nein(new Error("KEIN_BILD"))), "image/jpeg", 0.85)), aus = { bild: blob, breite: s.bild.width, hoehe: s.bild.height, worte: s.worte, text: ohneRand(bonZeile(s.worte).map((z) => z.t).join("\n")), passt: s.passt }; s.bild.width = s.bild.height = 0; return aus;
}
const MARKE = "Bon, gerade gezogen (Private Akte)";
/** Hat die Akte dieses PDF selbst aus Fotos gemacht? Dann ist das Papier schon ausgeschnitten. */
const vonHier = async (pdf: Pdf) => { try { return String((await (pdf as unknown as { getMetadata: () => Promise<{ info?: { Subject?: string } }> }).getMetadata()).info?.Subject || "") === MARKE; } catch { return false; } };
/** Mehr Seiten sind ein Stapel oder ein Dokument, kein langer Bon. */
const BON_STUECKE = 6;
export async function bonAnsicht(datei: File, seite = 1, ganz = false, rund: (t: string) => boolean = () => false): Promise<BonAnsicht> {
  if (istBild(datei)) return bonFertig([await bonStueck(await bildLeinwand(datei, BON_KANTE), ganz)], rund); if (!istPdf(datei)) throw new Error("KEIN_BILD");
  const lib = await loadPdfJs(), pdf = await lib.getDocument({ data: new Uint8Array(await datei.arrayBuffer()) }).promise as Pdf;
  try { const eigen = await vonHier(pdf), alle = !ganz && seite <= 1 && pdf.numPages > 1 && pdf.numPages <= BON_STUECKE, l: Stueck2[] = []; for (let n = alle ? 1 : Math.min(seite, pdf.numPages), bis = alle ? pdf.numPages : n; n <= bis; n++) { const c = await seiteMalen(await pdf.getPage(n), 3300); if (alle && istLeer(c)) { c.width = c.height = 0; continue; } l.push(await bonStueck(c, ganz, -1, eigen)); } if (!l.length) throw new Error("KEIN_BILD"); return bonFertig(l, rund); } finally { await pdf.destroy(); }
}
type PdfLib = () => Promise<{ PDFDocument: { create: () => Promise<any> } } | null>;
/** So hoch sind die Buchstaben eines Kassenbons bei 300 dpi, in Bildpunkten. Gemessen an 12-Megapixel-Fotos (29.12.2026): bis 200 dpi wurde alles richtig gelesen, bei 150 dpi kamen Fehler. */
const SCHRIFT_300 = 32;
/** Aus Fotos wird gleich ein PDF (0.9.80, Klaus 29.12.2026: „JPEG in PDF, 300 dpi, Texterkennung“, „muss es automatisch runtergerechnet werden“): gerade gezogen, höchstens 300 dpi, mit unsichtbarem Text. Mehrere Fotos
 *  eines langen Bons sind mehrere Seiten; doppelt Fotografiertes steht nur einmal in der Textebene, sonst zählte es beim nächsten Lesen zweimal. Aufnahmeort und Gerät stehen nicht mehr darin. */
export async function bonTeile(dateien: File[], rund: (t: string) => boolean, pdfLib: PdfLib): Promise<BonAnsicht & { datei: File }> {
  const lib = await pdfLib(); if (!lib) throw new Error("SKRIPT_FEHLT"); const l: Stueck2[] = [];
  for (const f of dateien) { if (istBild(f)) { l.push(await bonStueck(await bildLeinwand(f, BON_KANTE), false, l.length)); continue; } if (!istPdf(f)) throw new Error("KEIN_BILD"); const js = await loadPdfJs(), pdf = await js.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise as Pdf; try { for (let n = 1; n <= Math.min(pdf.numPages, BON_STUECKE); n++) l.push(await bonStueck(await seiteMalen(await pdf.getPage(n), 3300), false, l.length, await vonHier(pdf))); } finally { await pdf.destroy(); } }
  const fotos = l.map((x) => x.foto!), hoch = l.map((x) => mitte(x.worte.filter((w) => /[A-ZÄÖÜ0-9]{2}/.test(w.t)).map((w) => w.h)) || 0), a = await bonFertig(l, rund), d = await lib.PDFDocument.create(), schrift = await d.embedFont("Helvetica");
  d.setSubject(MARKE); const reihe = [...new Set([...a.worte.flatMap((w) => (w.o ? [w.o[0]] : [])), ...fotos.keys()])]; // von oben nach unten, egal in welcher Folge fotografiert wurde
  for (const nr of reihe) { const f = fotos[nr], lang = Math.max(f.bild.width, f.bild.height), m = Math.min(1, hoch[nr] ? Math.max(SCHRIFT_300 / hoch[nr], 600 / f.bild.width) : 3300 / lang), k = document.createElement("canvas"); k.width = Math.round(f.bild.width * m); k.height = Math.round(f.bild.height * m); const x = k.getContext("2d")!; x.imageSmoothingQuality = "high"; x.drawImage(f.bild, 0, 0, k.width, k.height);
    const j = await new Promise<Blob>((ja, nein) => k.toBlob((q) => (q ? ja(q) : nein(new Error("KEIN_BILD"))), "image/jpeg", 0.8)), i = await d.embedJpg(new Uint8Array(await j.arrayBuffer())), p = 72 / 300, w = k.width * p, h = k.height * p, seite = d.addPage([w, h]); seite.drawImage(i, { x: 0, y: 0, width: w, height: h });
    for (const q of a.worte) if (q.o && q.o[0] === nr) { const [, qx, qy, qb, qh] = q.o; try { const t = q.t, g = Math.max(3, Math.min(qh * m * p * 1.25, 100)), breit = schrift.widthOfTextAtSize(t, g); seite.drawText(t, { x: qx * m * p, y: h - (qy + qh) * m * p, size: Math.max(2, Math.min(g, g * (qb * m * p) / breit * 1.05)), font: schrift, opacity: 0 }); } catch { /* Zeichen, die es in der Schrift nicht gibt */ } }
    f.bild.width = f.bild.height = k.width = k.height = 0; }
  return { ...a, datei: new File([await d.save()], `${(dateien[0].name || "Bon").replace(/\.[a-z0-9]{2,5}$/i, "")}.pdf`, { type: "application/pdf" }) };
}
/** Ein großes Foto, das kein einzelner Bon ist (mehrere Bons auf dem Tisch): höchstens A4 mit 300 dpi. */
export async function fotoKleiner(datei: File): Promise<File> {
  if (!istBild(datei) || datei.size < 1200000) return datei; const c = await bildLeinwand(datei, 3500), b = await new Promise<Blob | null>((ja) => c.toBlob(ja, "image/jpeg", 0.82)); c.width = c.height = 0; return b && b.size < datei.size ? new File([b], datei.name.replace(/\.[a-z0-9]{2,5}$/i, "") + ".jpg", { type: "image/jpeg" }) : datei;
}
type QrFenster = Window & { jsQR?: (d: Uint8ClampedArray, b: number, h: number, o?: object) => { data: string; location: { topLeftCorner: Punkt; topRightCorner: Punkt; bottomLeftCorner: Punkt; bottomRightCorner: Punkt } } | null }; type Punkt = { x: number; y: number };
let qr: Promise<void> | null = null;
/** QR-Codes einer Seite (Prüfcode auf Kassenbons). `vendor/jsqr` (Apache-2.0) wird erst hier geladen, gelesen wird auf dem Gerät. Findet sich nichts, ist die Liste leer. */
export async function qrCodes(datei: File, seite = 1, hoechstens = 2): Promise<string[]> {
  const f = window as QrFenster; if (!f.jsQR) await (qr ||= skript(new URL("vendor/jsqr/jsQR.js", document.baseURI).href).catch(() => { qr = null; })); if (!f.jsQR) return [];
  let c: HTMLCanvasElement | null = null; const aus: string[] = [];
  if (istBild(datei)) c = await bildLeinwand(datei); else if (istPdf(datei)) { const lib = await loadPdfJs(), pdf = await lib.getDocument({ data: new Uint8Array(await datei.arrayBuffer()) }).promise as Pdf; try { if (seite <= pdf.numPages) c = await seiteMalen(await pdf.getPage(seite), 3300); } finally { await pdf.destroy(); } }
  if (!c) return aus; const x = c.getContext("2d", { willReadFrequently: true })!;
  for (let i = 0; i < hoechstens; i++) { const r = f.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "dontInvert" }); if (!r) break; if (r.data) aus.push(r.data);
    const p = [r.location.topLeftCorner, r.location.topRightCorner, r.location.bottomLeftCorner, r.location.bottomRightCorner], l = Math.min(...p.map((q) => q.x)) - 8, o = Math.min(...p.map((q) => q.y)) - 8; x.fillStyle = "#fff"; x.fillRect(l, o, Math.max(...p.map((q) => q.x)) - l + 8, Math.max(...p.map((q) => q.y)) - o + 8); }
  c.width = c.height = 0; return aus;
}
/** Text der Textebene je Seite (höchstens 60 Seiten), für das Finden der Seite einer Fundstelle. */
export async function pdfSeitenText(datei: File) {
  const lib = await loadPdfJs(), pdf = await lib.getDocument({ data: new Uint8Array(await datei.arrayBuffer()) }).promise as Pdf;
  try { const aus: string[] = []; for (let n = 1; n <= Math.min(pdf.numPages, TEXT_SEITEN); n++) aus.push(zeileFuegen((await (await pdf.getPage(n)).getTextContent()).items)); return aus; }
  finally { await pdf.destroy(); }
}
// Für schon abgelegte Fotos und Scans ohne gespeicherten Text: einmal erkennen und im Browser merken (eigene kleine Datenbank,
// Schlüssel Name und Größe der Datei), damit die Suche nicht bei jedem Start neu liest.
const TEXT_DB = "FamilienakteText1", gemerkt = new Map<string, string>(); // gilt für die Sitzung, auch wenn der Speicher voll ist (0.9.71)
const gescheitert = new Set<string>();   // in dieser Sitzung nicht noch einmal versuchen
/** Merken ist nur Zeitersparnis: geht es nicht, bleibt der Text im Arbeitsspeicher und gilt trotzdem. */
async function textAblegen(key: string, text: string) {
  gemerkt.set(key, text); let db: IDBDatabase | null = null;
  try { db = await merkOeffnen(TEXT_DB, "text"); await merkZugriff(db, "text", "readwrite", (o) => o.put(text, key)); } catch { /* beim nächsten Start noch einmal erkennen */ } finally { db?.close(); }
}
/** Neu Gelesenes gilt auch hier, sonst fände die Bedeutungssuche weiter den alten Text. */
export async function textMerken(datei: File, text: string) { const key = `${datei.name}:${datei.size}`; gescheitert.delete(key); await textAblegen(key, text); }
export async function textGemerkt(datei: File) {
  const key = `${datei.name}:${datei.size}`, hier = gemerkt.get(key); if (hier !== undefined) return hier; if (gescheitert.has(key)) return "";
  let db: IDBDatabase | null = null; try { db = await merkOeffnen(TEXT_DB, "text"); const da = await merkZugriff<unknown>(db, "text", "readonly", (o) => o.get(key)); if (typeof da === "string") return da; } catch { /* nicht lesbar: neu erkennen */ } finally { db?.close(); }
  let text = ""; try { text = (await textLesen(datei)).text; } catch { gescheitert.add(key); return ""; }
  await textAblegen(key, text); return text;
}
