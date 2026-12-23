/** Gemeinsamer Lesekern aus Workflow PDF Pro (public/lesekern/, byte-gleich, Pin public/lesekern/PIN.json; nur über
 *  tools/lesekern-nachziehen.mjs). Vor jeder Texterkennung der Akte: Seite putzen (Farbmuster, Papier, Schräglage – das gespeicherte
 *  Bild bleibt unverändert), dann lesen mit „Genau“ (PaddleOCR) oder „Schnell“ (Tesseract); klappt Paddle nicht, liest Tesseract.
 *  Jede Erkennung liefert dazu die Wortebene (data.woerter, data.unsicher, data.unsicherSchwelle) – Grundlage der rot unterstrichenen
 *  unsicheren Wörter im PDF-Leser. Wahl in Einstellungen › Texterkennung (ab Werk überall „Schnell“, „Genau“ wählbar).
 *  Ausgenommen: der Prüfkern (pruefer-anhang.js) – Schutzfunktionen lesen ungeputzt, wie in Workflow PDF Pro. */
import { rechnet } from "../stapel-werkzeug/herzschlag";
import { lernZaehlen } from "./lern-zaehler";

export type Leser = "schnell" | "genau";
const SCHLUESSEL = "familienakte-texterkennung-v1";
type Kern = { FASSUNG: number; fensterAnbinden: (w: Window, o: Record<string, unknown>) => boolean };
type Fenster = Window & { WFPSeitePutzen?: Kern; WFPPaddleLeser?: { mehrfaden?: () => boolean } };
const fw = () => window as Fenster;

/** Ab Werk überall „Schnell“ (Hauptsitzung 09.12.: ohne COOP/COEP rechnet PaddleOCR mit einem Faden, ≈ 4× so lang – Regel wie in
 *  Workflow PDF Pro). „Genau“ ist wählbar. Umstellen nach Klaus' Entscheidung: nur diese Zeile. */
export const leserVorgabe = (): Leser => "schnell";
export function leserWahl(): Leser { try { const w = localStorage.getItem(SCHLUESSEL); return w === "schnell" || w === "genau" ? w : leserVorgabe(); } catch { return leserVorgabe(); } }
export function leserWaehlen(w: Leser) { try { localStorage.setItem(SCHLUESSEL, w); } catch { /* nur für diese Sitzung */ } window.dispatchEvent(new Event("familienakte:texterkennung")); }

/** 2.28.120 (HS2): eine Erkennung erzwungen mit „Genau“ (automatischer Lauf: schlecht gelesene Seite einmal nachlesen), Wahl bleibt. */
let genauZwang = 0;
export async function mitGenau<T>(f: () => Promise<T>): Promise<T> { genauZwang++; try { return await f(); } finally { genauZwang--; } }

/** 2.28.139 (Funde Windows/Datei-Organizer über HS5): „Genau“ kann hängen (Rechenfäden kommen nicht an die Dateien) – der Leser gibt dann erst nach
 *  seiner eigenen Frist von 120 s auf, und das bei jeder Seite neu. Läuft die Zeit ab, stirbt sein Worker oder scheitert er zweimal hintereinander,
 *  liest die Akte bis zum Neustart „Schnell“. Die Wahl „Genau“ bleibt gespeichert, die Einstellungen sagen es. **Regel:** keine eigene Frist um
 *  `recognize` legen, die kürzer ist – sie gäbe vor dem Leser auf, „Schnell“ spränge nicht ein und die Seite bliebe ohne Text. */
let ausfall = false, fehlerFolge = 0;
const schutzAus = () => !!(globalThis as { __genauAusfallAlt?: boolean }).__genauAusfallAlt; // Gegenprobe: jede Seite versucht „Genau“ neu
export const genauAusgefallen = () => ausfall && !schutzAus();
function genauFehler(e: unknown) {
  fehlerFolge++;
  if (ausfall || !(fehlerFolge >= 2 || /Zeit abgelaufen|Worker/i.test(String((e as Error)?.message || e)))) return;
  ausfall = true; lernZaehlen("texterkennung", "genau.ausfall"); window.dispatchEvent(new Event("familienakte:texterkennung"));
}
/** Merkt sich, wie „Genau“ ausging; das Ergebnis bleibt unverändert (bei einem Fehler liest der Lesekern die Seite „Schnell“). */
export function genauBeobachten<T>(p: Promise<T>): Promise<T> { p.then(() => { fehlerFolge = 0; }, genauFehler); return p; }

export const lesekernStand = { geputzt: 0, paddle: 0, ersatz: 0, ausgelassen: 0, ungeputzt: 0, ersatzGrund: "" as string, fassung: 0 };
(globalThis as { __lesekern?: typeof lesekernStand }).__lesekern = lesekernStand; // für die Probe tests/ui/lesekern.test.mjs
const skript = (src: string) => new Promise<void>((ok, nein) => {
  if (document.querySelector(`script[data-lesekern="${src}"]`)) return ok();
  const s = document.createElement("script"); s.src = new URL(src, document.baseURI).href; s.async = false; s.dataset.lesekern = src;
  s.onload = () => ok(); s.onerror = () => nein(new Error(`Lesekern fehlt (${src}).`)); document.head.appendChild(s);
});
let bereit: Promise<boolean> | null = null;
type TessLike = { createWorker: (...a: unknown[]) => Promise<{ recognize: (...a: unknown[]) => Promise<unknown> }> };
/** Den Rückfall um JEDE Erkennung legen, die die Akte über window.Tesseract anlegt (eigener Worker, Workflow-PDF-Kern, Prüfkern):
 *  der Lesekern hat window.Tesseract schon umhüllt; darüber kommt eine Hülle, deren Worker leer geputzte Seiten ungeputzt nachlesen. */
function rueckfallAnbinden() {
  const d = Object.getOwnPropertyDescriptor(window, "Tesseract");
  if (!d?.get || !d.set) return;
  const huellen = new WeakMap<object, TessLike>();
  Object.defineProperty(window, "Tesseract", {
    configurable: true, enumerable: true,
    get() {
      const T = d.get!.call(window) as TessLike | undefined; if (!T) return T;
      let h = huellen.get(T);
      if (!h) {
        h = Object.assign(Object.create(T), {
          createWorker: async (...a: unknown[]) => { const w = await T.createWorker(...a); const roh = w.recognize.bind(w); w.recognize = (...x: unknown[]) => mitRueckfall(() => roh(...x) as Promise<{ data?: { text?: string; blocks?: unknown[] } }>); return w; },
        }) as TessLike;
        huellen.set(T, h);
      }
      return h;
    },
    set(v) { d.set!.call(window, v); },
  });
}
/** 2.28.122: PaddleOCR meldet keinen Fortschritt; solange eine Seite innerhalb ihrer EIGENEN Frist rechnet (danach beendet der Leser sich
 *  selbst), gilt die Arbeit als lebendig – die Laufzeile zeigt „liest Seite … (seit 2 min)“ statt eines Stillstands. */
type PaddleLeser = { lesen?: (q: unknown, opt?: { frist?: number }) => Promise<unknown>; vorbereiten?: (opt?: { frist?: number }) => Promise<unknown> };
const paddleHuellen = new WeakMap<object, PaddleLeser>();
function paddleMitHerz(p: unknown): unknown {
  if (!p || typeof p !== "object") return p || null;
  let h = paddleHuellen.get(p);
  if (!h) {
    const roh = p as PaddleLeser;
    h = Object.assign(Object.create(roh), {
      ...(roh.lesen ? { lesen: (q: unknown, opt?: { frist?: number }) => rechnet(genauBeobachten(roh.lesen!(q, opt)), (opt?.frist || 120000) + 5000) } : {}),
      ...(roh.vorbereiten ? { vorbereiten: (opt?: { frist?: number }) => rechnet(roh.vorbereiten!(opt), (opt?.frist || 120000) + 5000) } : {}),
    }) as PaddleLeser;
    paddleHuellen.set(p, h);
  }
  return h;
}
let ungeputzt = false;
/** Rückfall (Befund 09.12.: eine fast leere Seite – drei Wörter – ergab geputzt KEINEN Text, ungeputzt „Milch Brot Tomaten“):
 *  findet die Erkennung auf der geputzten Seite nichts, liest sie dieselbe Leinwand einmal ungeputzt. Gemeldet an Workflow PDF Pro (P). */
export async function mitRueckfall<T extends { data?: { text?: string; blocks?: unknown[] } }>(lesen: () => Promise<T>): Promise<T> {
  const r = await lesen();
  // leer = weder Text noch eine Zeile mit Text in den Blöcken (die geputzte Antwort kann leere Blöcke tragen)
  // brauchbar wie in ocrZeilen: Zeile mit Buchstabe/Ziffer und Sicherheit ab 30
  type Bl = { paragraphs?: Array<{ lines?: Array<{ text?: string; confidence?: number }> }> };
  const zeilen = ((r?.data?.blocks || []) as Bl[]).flatMap((b) => (b.paragraphs || []).flatMap((p) => p.lines || [])).filter((l) => /[\p{L}\p{N}]/u.test(String(l.text || "")) && (l.confidence ?? 100) >= 30).length;
  const leer = !zeilen && !/[\p{L}\p{N}]{2,}/u.test(String(r?.data?.text ?? ""));
  if (!leer || ungeputzt) return r;
  ungeputzt = true;
  try { const z = await lesen(); lesekernStand.ungeputzt++; lernZaehlen("texterkennung", "seiten.leer-ungeputzt-nachgelesen"); return z; } finally { ungeputzt = false; }
}
/** Einmal je Seite, VOR dem Laden von tesseract.min.js. Fehlt der Lesekern, liest Tesseract wie bisher (ungeputzt). */
export function lesekernAnbinden(): Promise<boolean> {
  if (!bereit) bereit = (async () => {
    try {
      await skript("lesekern/seite-putzen.js");
      await skript("lesekern/paddle-leser.js").catch(() => undefined); // ohne Paddle bleibt „Schnell“
      const K = fw().WFPSeitePutzen; if (!K) return false;
      lesekernStand.fassung = K.FASSUNG;
      const ok = K.fensterAnbinden(window, {
        an: () => { if (ungeputzt) return false; try { return localStorage.getItem("familienakte-seite-putzen-v1") !== "aus"; } catch { return true; } },
        leser: () => !genauAusgefallen() && (genauZwang > 0 || leserWahl() === "genau") && fw().WFPPaddleLeser ? "paddle" : "tesseract",
        paddle: () => paddleMitHerz(fw().WFPPaddleLeser),
        auslassen: () => { const j = /pruefer-anhang\.js/.test(String(new Error().stack || "")); if (j) lesekernStand.ausgelassen++; return j; },
        melde: (m: { leser?: string; ersatz?: string }) => { lernZaehlen("texterkennung", m.leser === "paddle" ? "seiten.genau" : "seiten.schnell"); if (m.ersatz) lernZaehlen("texterkennung", "genau.ersatz-schnell"); lesekernStand.geputzt++; if (m.leser === "paddle") lesekernStand.paddle++; if (m.ersatz) { lesekernStand.ersatz++; lesekernStand.ersatzGrund = String(m.ersatz); } },
      });
      if (ok) rueckfallAnbinden();
      return ok;
    } catch (e) { console.warn("Lesekern nicht geladen – Tesseract liest ungeputzt", e); return false; }
  })();
  return bereit;
}
