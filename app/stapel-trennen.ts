/** Stapel prüfen – Anschluss der Akte an den Stapel-Kern (lib/stapel-kern). Hier nur: pdf.js, pdf-lib und Texterkennung der Akte
 *  hineingeben, Ergebnis je Datei merken, gelesenen Text an die Fristen-Lesung weiterreichen (keine zweite Texterkennung). */
import { loadPdfJs } from "./file-viewer";
import { pdfLibLaden } from "./stapel";
import type { LeserSeite } from "./pdf-leser";
import { stapelAnalysieren, stapelZerlegen, teilText, teilVorschlag, wortKorrigieren, type PdfJs, type PdfLib, type StapelAnalyse, type StapelSeite, type TeilVorschlag } from "../lib/stapel-kern/index.ts";
export { StapelAbgebrochen } from "../lib/stapel-kern/index.ts";
import { briefkopfAusText } from "./sammel-ablage";

export type { StapelAnalyse };
export const stapelSchluessel = (f: Pick<File, "name" | "size">) => `${f.name}|${f.size}`;
const analysen = new Map<string, Promise<StapelAnalyse>>();
const texte = new Map<string, string>();

// ---------- Fortsetzen nach Unterbrechung: jede gelesene Seite liegt im Gerätespeicher (IndexedDB), bis der Stapel fertig ist ----------
const DB = "FamilienakteStapelLesen1", FACH = "seiten";
function db(): Promise<IDBDatabase | null> {
  return new Promise((ok) => {
    try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(FACH); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); }
  });
}
/** 2.28.114: vor dieser Fassung gemerkte Seiten tragen unsichere Wörter ohne Wort-Box (Lage nur geschätzt, Klaus 10.12.2026: Strich weit
 *  neben dem Wort) – solche Seiten werden einmal neu gelesen, damit die Markierung am Wort sitzt. */
const veraltet = (s: StapelSeite | undefined) => !!s && !(s as { wb?: number }).wb && !!(s as { zeilen?: Array<{ unsicher?: Array<{ b?: unknown }> }> }).zeilen?.some((z) => z.unsicher?.some((u) => !u.b));
async function gemerkteSeiten(k: string, n: number): Promise<Array<StapelSeite | undefined>> {
  const d = await db(); if (!d) return [];
  try {
    return await new Promise((ok) => {
      const t = d.transaction(FACH, "readonly"), f = t.objectStore(FACH), out: Array<StapelSeite | undefined> = [];
      for (let i = 0; i < n; i++) { const r = f.get(`${k}#${i}`); r.onsuccess = () => { out[i] = veraltet(r.result as StapelSeite | undefined) ? undefined : r.result as StapelSeite | undefined; }; }
      t.oncomplete = () => ok(out); t.onerror = () => ok([]);
    });
  } finally { d.close(); }
}
async function seiteMerken(k: string, i: number, s: StapelSeite) {
  const d = await db(); if (!d) return;
  try { await new Promise<void>((ok) => { const t = d.transaction(FACH, "readwrite"); t.objectStore(FACH).put({ ...s, wb: 1 }, `${k}#${i}`); t.oncomplete = () => ok(); t.onerror = () => ok(); }); } finally { d.close(); }
}
/** Nach dem Ablegen: gemerkte Seiten eines Stapels freigeben. */
export async function stapelVergessen(file: Pick<File, "name" | "size">) {
  const k = stapelSchluessel(file); const d = await db(); if (!d) return;
  try { await new Promise<void>((ok) => { const t = d.transaction(FACH, "readwrite"); t.objectStore(FACH).delete(IDBKeyRange.bound(`${k}#`, `${k}#\uffff`)); t.oncomplete = () => ok(); t.onerror = () => ok(); }); } finally { d.close(); }
}
/** Wie viele Seiten eines Stapels schon gelesen und gemerkt sind (für „fortsetzen“). */
export async function stapelGemerkt(file: Pick<File, "name" | "size">, n: number) { return (await gemerkteSeiten(stapelSchluessel(file), n)).filter(Boolean).length; }

const halt = new Set<string>();
type Hoerer = (t: string, stand?: { seite: number; n: number; briefe: number }) => void;
const zuhoerer = new Map<string, Set<Hoerer>>();
const letzterStand = new Map<string, [string, { seite: number; n: number; briefe: number } | undefined]>();
/** „Abbrechen“: das Lesen hält vor der nächsten Seite an; Gelesenes bleibt gemerkt. */
export function stapelAbbrechen(file: Pick<File, "name" | "size">) { halt.add(stapelSchluessel(file)); }

/** Einmal je Datei (Name+Größe); weitere Aufrufe bekommen dasselbe Ergebnis. Seite für Seite, mit Fortsetzen, Abbrechen und
 *  (Android) Dauer-Meldung, damit das Lesen bei ausgeschaltetem Bildschirm weiterläuft. */
export function stapelLesen(file: File, fortschritt?: (t: string, stand?: { seite: number; n: number; briefe: number }) => void, o: { signal?: AbortSignal } = {}): Promise<StapelAnalyse> {
  const k = stapelSchluessel(file);
  // Mehrere Zuhörer je Stapel (Hintergrund und offenes Werkzeug zugleich); wer später dazukommt, sieht gleich den letzten Stand.
  let h = zuhoerer.get(k); if (!h) { h = new Set(); zuhoerer.set(k, h); }
  if (fortschritt) { h.add(fortschritt); const l = letzterStand.get(k); if (l) fortschritt(l[0], l[1]); }
  let p = analysen.get(k);
  if (!p) {
    const alle = h;
    halt.delete(k);
    p = (async () => {
      const pdfjs = await loadPdfJs() as unknown as PdfJs;
      const { ocrZeilen } = await import("./wfpdf-kern");
      const { arbeitDienst } = await import("./arbeit-dienst");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const n = await pdfjs.getDocument({ data: bytes.slice() }).promise.then(async (d) => { const z = d.numPages; await d.destroy?.().catch(() => undefined); return z; }).catch(() => 0);
      const vorher = n ? await gemerkteSeiten(k, n) : [];
      await arbeitDienst.start(`Stapel „${file.name}“ wird gelesen`);
      try {
        const a = await stapelAnalysieren(bytes, {
          pdfjs, vorher, abbrechen: () => halt.has(k), signal: o.signal,
          seiteFertig: (i, s) => seiteMerken(k, i, s),
          fortschritt: (t, st) => { letzterStand.set(k, [t, st]); alle.forEach((f) => f(t, st)); if (st) void arbeitDienst.update(t, st.seite, st.n); },
          ocr: async (c) => (await ocrZeilen(c)).map((z) => ({ text: z.text, y: z.y, x: z.x, w: z.w, h: z.h, ...(z.unsicher ? { unsicher: z.unsicher } : {}) })),
        });
        // Für die Proben (tests/ui/stapel-trennen.test.mjs): was der Kern je Seite gesehen hat – ohne Bilder.
        (globalThis as { __stapelProbe?: unknown }).__stapelProbe = { name: file.name, gelesen: a.gelesen, seiten: a.seiten.map((s) => ({ trennblatt: s.trennblatt, leer: s.leer, qr: s.qr, zeilen: s.zeilen })), schnitte: a.schnitte };
        return a;
      } finally { halt.delete(k); letzterStand.delete(k); zuhoerer.delete(k); await arbeitDienst.stop(); }
    })();
    analysen.set(k, p); p.catch(() => analysen.delete(k));
  }
  return p;
}

/** Zerlegt und merkt den Text je Teil (für Fristen und Vorschlag). Namen: „… – Brief 2 von 3.pdf“. */
export async function stapelTeilen(file: File, analyse: StapelAnalyse, teile: number[][], name: (nr: number, anzahl: number) => string, drehung: Record<number, number> = {}): Promise<File[]> {
  const bytes = await stapelZerlegen(new Uint8Array(await file.arrayBuffer()), teile, await pdfLibLaden() as unknown as PdfLib, drehung);
  (globalThis as { __stapelTeile?: unknown }).__stapelTeile = teile.map((t) => ({ seiten: t, drehung: t.map((x) => drehung[x] || 0) })); // für die Probe pdf-leser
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

// ---------- Zeichnen für den PDF-Leser (app/pdf-leser.tsx): nur sichtbare Seiten, ein geöffnetes Dokument je Datei ----------
type LeserDok = { numPages: number; getPage: (n: number) => Promise<{ getViewport: (o: { scale: number; rotation?: number }) => { width: number; height: number }; render: (o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void>; cancel?: () => void } }>; destroy?: () => Promise<void> };
const offen = new Map<string, Promise<LeserDok>>();
function leserDok(file: File): Promise<LeserDok> {
  const k = stapelSchluessel(file);
  let p = offen.get(k);
  if (!p) {
    p = (async () => { const pdfjs = await loadPdfJs() as unknown as { getDocument: (o: { data: Uint8Array }) => { promise: Promise<LeserDok> } }; return pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; })();
    offen.set(k, p); p.catch(() => offen.delete(k));
    // höchstens zwei Dokumente offen halten (Speicher bei 100+ Seiten)
    while (offen.size > 2) { const [alt, ap] = offen.entries().next().value!; offen.delete(alt); void ap.then((d) => d.destroy?.()).catch(() => undefined); }
  }
  return p;
}
/** Seite i (0-basiert) in `breite` Bildpunkten, gedreht um `drehung` Grad, auf die Leinwand zeichnen. */
export async function stapelSeiteZeichnen(file: File, i: number, c: HTMLCanvasElement, breite: number, drehung = 0) {
  const d = await leserDok(file); const s = await d.getPage(i + 1);
  const v1 = s.getViewport({ scale: 1, rotation: drehung }); const vp = s.getViewport({ scale: breite / v1.width, rotation: drehung });
  const neu = document.createElement("canvas"); neu.width = Math.round(vp.width); neu.height = Math.round(vp.height);
  const x = neu.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, neu.width, neu.height);
  await s.render({ canvasContext: x, viewport: vp }).promise;
  c.width = neu.width; c.height = neu.height; c.getContext("2d")!.drawImage(neu, 0, 0); neu.width = neu.height = 0;
}

/** Unsicheres Wort korrigieren (`neu`) oder als richtig bestätigen (null) – im gelesenen Text des Stapels (Suche, Einordnung, Textschicht der
 *  lesbaren Kopie) und in den gemerkten Seiten. Das Seitenbild bleibt unverändert. */
export async function stapelKorrigieren(file: File, a: StapelAnalyse, seite: number, zeile: number, s: number, l: number, neu: string | null) {
  const x = a.seiten[seite]; const z = x?.zeilen?.[zeile]; if (!x || !z) return;
  x.zeilen = x.zeilen!.map((alt, j) => j === zeile ? wortKorrigieren(alt, s, l, neu) : alt);
  await seiteMerken(stapelSchluessel(file), seite, x).catch(() => undefined);
}
/** „Alle als richtig“: alle Markierungen unsicherer Wörter des Stapels weg, Text unverändert. */
export async function stapelAlleRichtig(file: File, a: StapelAnalyse): Promise<Map<number, StapelAnalyse["seiten"][number]["zeilen"]>> {
  const k = stapelSchluessel(file);
  const geaendert: number[] = [];
  const vorher = new Map<number, StapelAnalyse["seiten"][number]["zeilen"]>();
  for (const [i, x] of a.seiten.entries()) if (x.zeilen?.some((z) => z.unsicher?.length)) vorher.set(i, x.zeilen);
  for (const [i, x] of a.seiten.entries()) { if (!x.zeilen?.some((z) => z.unsicher?.length)) continue; x.zeilen = x.zeilen.map((z) => z.unsicher ? { ...z, unsicher: undefined } : z); geaendert.push(i); }
  for (const i of geaendert) await seiteMerken(k, i, a.seiten[i]).catch(() => undefined);
  return vorher;
}
/** „Alle als richtig“ zurücknehmen (Klaus 10.12.2026): die Markierungen von vorher wieder herstellen, auch in den gemerkten Seiten. */
export async function stapelAlleRichtigZurueck(file: File, a: StapelAnalyse, vorher: Map<number, StapelAnalyse["seiten"][number]["zeilen"]>) {
  const k = stapelSchluessel(file);
  for (const [i, zeilen] of vorher) { const x = a.seiten[i]; if (x) x.zeilen = zeilen; } // erst alles zurück (die Anzeige liest sofort), dann merken
  for (const i of vorher.keys()) if (a.seiten[i]) await seiteMerken(k, i, a.seiten[i]).catch(() => undefined);
}

// ---------- Für den PDF-Leser (Akte und Labor N) ----------
/** Seitenverhältnis (Höhe ÷ Breite) aus dem Bildchen des Kerns – ohne es zu laden (JPEG-Kopf), sonst A4. */
export function bildVerhaeltnis(url: string): number {
  try { const b = atob(url.slice(url.indexOf(",") + 1, url.indexOf(",") + 1 + 4000)); for (let i = 2; i < b.length - 9; i++) if (b.charCodeAt(i) === 0xff && (b.charCodeAt(i + 1) & 0xf0) === 0xc0 && b.charCodeAt(i + 1) !== 0xc4 && b.charCodeAt(i + 1) !== 0xc8 && b.charCodeAt(i + 1) !== 0xcc) { const h = (b.charCodeAt(i + 5) << 8) | b.charCodeAt(i + 6), w = (b.charCodeAt(i + 7) << 8) | b.charCodeAt(i + 8); if (w && h) return h / w; } } catch { /* A4 */ }
  return 1.414;
}
/** Seiten eines gelesenen Stapels für `PdfLeser` (app/pdf-leser.tsx): Verhältnis aus dem Bildchen, Bildchen als Miniatur, erkannte Zeilen. */
export const leserSeiten = (a: Pick<StapelAnalyse, "seiten">): LeserSeite[] => a.seiten.map((s) => ({ verhaeltnis: bildVerhaeltnis(s.bild), miniatur: s.bild, zeilen: s.zeilen }));
