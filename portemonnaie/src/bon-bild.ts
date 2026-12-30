// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/bon-bild.ts (bis auf die benannten Ersetzungen gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Bon lesen wie im Datei-Organizer: Papier finden, gerade ziehen, Seite putzen, dann Texterkennung (Klaus 29.12.2026: „derselbe gute OCR-Scan“, „gerade richten automatisch … ohne Fragen“).
 *  Nichts davon ist hier neu gebaut: Ecken und Entzerren kommen aus dem Scanner von Workflow PDF (klone/workflow-pdf: blatt.js, scan-bild.js, Scanic), das Putzen aus dem Lesekern
 *  (klone/familienakte/public/lesekern/seite-putzen.js). Beide werden erst beim ersten Bon geladen, alles rechnet auf dem Gerät. Das Foto in der Akte bleibt, wie es ist.
 *  Anders als bei Briefen liest Tesseract hier die Seite als EINEN Block (Vorgabe von tesseract.js): mit automatischer Aufteilung hält es die Preise für eine eigene Spalte und lässt sie weg. */
export type Punkt4 = Array<[number, number]>;
type Bild = { data: Uint8ClampedArray; width: number; height: number };
type Ecken = { ecken: Punkt4; quelle: string; sicher: boolean };
type Fenster = Window & { WFP?: { Blatt?: { finden: (c: HTMLCanvasElement) => unknown }; ScanBild?: { ausScanic: (c: unknown) => Punkt4 | null; entscheiden: (e: object, w: number, h: number) => Ecken; entzerren: (b: Bild, e: Punkt4, w: number, h: number) => Bild } };
  WFPSeitePutzen?: { putzenImHintergrund: (c: HTMLCanvasElement, o: object) => Promise<{ leinwand: HTMLCanvasElement }> } };
type Scanic = { scanDocument: (c: HTMLCanvasElement, o?: object) => Promise<{ success?: boolean; corners?: unknown; score?: number } | null> };
const f = () => window as unknown as Fenster, ort = (p: string) => new URL(p, document.baseURI).href;
const geladen = new Map<string, Promise<void>>();
function skript(p: string) {
  let v = geladen.get(p); if (v) return v;
  v = new Promise<void>((ja, nein) => { const s = document.createElement("script"); s.src = ort(p); s.onload = () => ja(); s.onerror = () => { geladen.delete(p); s.remove(); nein(new Error("SKRIPT_FEHLT")); }; document.head.appendChild(s); });
  geladen.set(p, v); return v;
}
const WP = "apps/workflow-pdf/"; let scanic: Promise<Scanic | null> | null = null;
/** Hängt ein Schritt, geht es ohne ihn weiter. */
const hoechstens = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<null>((ja) => window.setTimeout(() => ja(null), ms))]).catch(() => null);
/** Die vier Ecken des Papiers; null, wenn keins zu finden ist (Scan auf Weiß, Bon füllt das Bild). */
async function papier(gross: HTMLCanvasElement): Promise<Ecken | null> {
  // gesucht wird im kleinen Bild (ein Foto mit 12 Megapixeln hielte die Seite sonst sekundenlang auf), geschnitten im großen
  const kl = Math.min(1, 1600 / Math.max(gross.width, gross.height)); let c = gross; if (kl < 1) { c = document.createElement("canvas"); c.width = Math.round(gross.width * kl); c.height = Math.round(gross.height * kl); const x = c.getContext("2d", { willReadFrequently: true })!; x.imageSmoothingQuality = "high"; x.drawImage(gross, 0, 0, c.width, c.height); }
  await Promise.all([skript(`${WP}assets/blatt.js`), skript(`${WP}assets/scan-bild.js`)]); const W = f().WFP!, S = W.ScanBild!, ein: Record<string, unknown> = {};
  try { ein.blatt = W.Blatt!.finden(c); } catch { /* die anderen Verfahren */ }
  const sc = await hoechstens(scanic ||= (import(ort(`${WP}vendor/scanic/scanic.js`)) as Promise<Scanic>).catch(() => { scanic = null; return null; }), 20000);
  if (sc) {
    const k = await hoechstens(sc.scanDocument(c), 10000); if (k?.success) ein.klassisch = { ecken: S.ausScanic(k.corners) };
    const m = await hoechstens(sc.scanDocument(c, { detector: "ml", ml: { assetBaseUrl: ort(`${WP}vendor/scanic/`) } }), 15000); if (m?.corners) ein.ml = { ecken: S.ausScanic(m.corners), score: m.score };
  }
  const e = S.entscheiden(ein, c.width, c.height); if (c !== gross) c.width = c.height = 0; return e.quelle === "ganz" ? null : { ...e, ecken: e.ecken.map(([x, y]) => [Math.min(gross.width, x / kl), Math.min(gross.height, y / kl)]) as Punkt4 };
}
/** Der äußerste Rand gehört oft noch zum Tisch und würde als Zeichen gelesen. Nur zum Lesen, nie im abgelegten PDF. */
export function randWeiss(c: HTMLCanvasElement) { const w = c.width, h = c.height, t = c.getContext("2d")!, r = Math.max(3, Math.round(Math.min(w, h) * 0.015)); t.fillStyle = "#fff"; t.fillRect(0, 0, w, r); t.fillRect(0, h - r, w, r); t.fillRect(0, 0, r, h); t.fillRect(w - r, 0, r, h); return c; }
const LANG = 4800;
/** Papier ausschneiden und gerade ziehen, in der Größe, in der es im Foto liegt (ein schmaler Bon bleibt schmal). */
export async function geradeZiehen(c: HTMLCanvasElement, rahmen = true): Promise<{ leinwand: HTMLCanvasElement; sicher: boolean } | null> {
  const e = await papier(c); if (!e) return null; const [a, b, d, g] = e.ecken, l = (p: [number, number], q: [number, number]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  let w = Math.max(l(a, b), l(g, d)), h = Math.max(l(a, g), l(b, d)); const schmal = h > w * 1.7, m = Math.min(LANG / Math.max(w, h), Math.max(Math.min(1, (schmal ? 1100 : 2480) / w), Math.min(2, 900 / w))); w = Math.round(w * m); h = Math.round(h * m); if (w < 80 || h < 80) return null;
  const x = c.getContext("2d", { willReadFrequently: true })!, z = f().WFP!.ScanBild!.entzerren(x.getImageData(0, 0, c.width, c.height), e.ecken, w, h), aus = document.createElement("canvas"); aus.width = w; aus.height = h;
  const t = aus.getContext("2d")!; t.putImageData(new ImageData(z.data as unknown as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0);
  if (rahmen) randWeiss(aus);
  return { leinwand: aus, sicher: e.sicher };
}
/** Papier weiß, Schrift kräftig, Schräglage heraus. Geht es nicht, kommt null. */
export async function geputzt(c: HTMLCanvasElement): Promise<HTMLCanvasElement | null> {
  await skript("lesekern/seite-putzen.js"); const p = await hoechstens(f().WFPSeitePutzen!.putzenImHintergrund(c, {}), 20000); return p?.leinwand || null;
}
/** Papierkanten und Schatten am Rand liest Tesseract als „|“, „:“ oder „=“; vor oder hinter einer Zeile sagen sie nichts, verdecken aber den Betrag am Zeilenende. */
export const ohneRand = (t: string) => t.split("\n").map((z) => z.replace(/^[^\p{L}\p{N}*#+\-–−€("„]+/u, "").replace(/(?:\s+[^\p{L}\p{N}\s€%*+\-–−]{1,3})+\s*$/u, "").replace(/^(?:\S{1,3}\s+){1,2}(?=(?:summe|gesamt|zu zahlen|geg\.|gegeben|girocard|karte)(?:\s|$))/i, "").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
export const kopie = (c: HTMLCanvasElement) => { const k = document.createElement("canvas"); k.width = c.width; k.height = c.height; k.getContext("2d")!.drawImage(c, 0, 0); return k; };
/** Eine Seite lesen, bis `fertig` zufrieden ist: gerade gezogen und geputzt, ganz und geputzt, zuletzt wie sie ist. Welche Lesung gilt, entscheidet der Aufrufer. `lesen` verbraucht die Leinwand. */
export async function bonSeite(c: HTMLCanvasElement, lesen: (c: HTMLCanvasElement) => Promise<string>, fertig: (t: string) => boolean): Promise<string[]> {
  const aus: string[] = [], schalter = globalThis as { __bonNurRoh?: boolean; __bonOhneGerade?: boolean }; let letzter: unknown = null; // Schalter: Gegenproben
  const nimm = async (b: HTMLCanvasElement | null) => { if (!b) return false; try { const t = ohneRand(await lesen(b)); if (t) aus.push(t); return !!t && fertig(t); } catch (e) { letzter = e; return false; } };
  try {
    if (!schalter.__bonNurRoh) {
      if (!schalter.__bonOhneGerade) { const g = await geradeZiehen(c).catch(() => null); if (g) { const p = await geputzt(g.leinwand).catch(() => null); if (p !== g.leinwand && p) g.leinwand.width = 0; if (await nimm(p || g.leinwand)) return aus; } }
      const p = await geputzt(c).catch(() => null); if (p && await nimm(p === c ? kopie(c) : p)) return aus;
    }
    await nimm(kopie(c)); if (!aus.length && letzter) throw letzter; return aus;
  } finally { c.width = c.height = 0; }
}
