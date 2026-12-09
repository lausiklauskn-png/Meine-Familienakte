/** Gemeinsamer Lesekern aus Workflow PDF Pro (public/lesekern/, byte-gleich, Pin public/lesekern/PIN.json; nur über
 *  tools/lesekern-nachziehen.mjs). Vor jeder Texterkennung der Akte: Seite putzen (Farbmuster, Papier, Schräglage – das gespeicherte
 *  Bild bleibt unverändert), dann lesen mit „Genau“ (PaddleOCR) oder „Schnell“ (Tesseract); klappt Paddle nicht, liest Tesseract.
 *  Jede Erkennung liefert dazu die Wortebene (data.woerter, data.unsicher, data.unsicherSchwelle) – Grundlage der gelb markierten
 *  unsicheren Wörter im PDF-Leser. Wahl in Einstellungen › Texterkennung (ab Werk überall „Schnell“, „Genau“ wählbar).
 *  Ausgenommen: der Prüfkern (pruefer-anhang.js) – Schutzfunktionen lesen ungeputzt, wie in Workflow PDF Pro. */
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

export const lesekernStand = { geputzt: 0, paddle: 0, ersatz: 0, ausgelassen: 0, ungeputzt: 0, ersatzGrund: "" as string, fassung: 0 };
(globalThis as { __lesekern?: typeof lesekernStand }).__lesekern = lesekernStand; // für die Probe tests/ui/lesekern.test.mjs
const skript = (src: string) => new Promise<void>((ok, nein) => {
  if (document.querySelector(`script[data-lesekern="${src}"]`)) return ok();
  const s = document.createElement("script"); s.src = new URL(src, document.baseURI).href; s.async = false; s.dataset.lesekern = src;
  s.onload = () => ok(); s.onerror = () => nein(new Error(`Lesekern fehlt (${src}).`)); document.head.appendChild(s);
});
let bereit: Promise<boolean> | null = null;
let ungeputzt = false;
/** Rückfall (Befund 09.12.: eine fast leere Seite – drei Wörter – ergab geputzt KEINEN Text, ungeputzt „Milch Brot Tomaten“):
 *  findet die Erkennung auf der geputzten Seite nichts, liest sie dieselbe Leinwand einmal ungeputzt. Gemeldet an Workflow PDF Pro (P). */
export async function mitRueckfall<T extends { data?: { text?: string; blocks?: unknown[] } }>(lesen: () => Promise<T>): Promise<T> {
  const r = await lesen();
  const leer = !String(r?.data?.text ?? "").trim() && !(r?.data?.blocks || []).length;
  if (!leer || ungeputzt) return r;
  ungeputzt = true;
  try { const z = await lesen(); lesekernStand.ungeputzt++; return z; } finally { ungeputzt = false; }
}
/** Einmal je Seite, VOR dem Laden von tesseract.min.js. Fehlt der Lesekern, liest Tesseract wie bisher (ungeputzt). */
export function lesekernAnbinden(): Promise<boolean> {
  if (!bereit) bereit = (async () => {
    try {
      await skript("lesekern/seite-putzen.js");
      await skript("lesekern/paddle-leser.js").catch(() => undefined); // ohne Paddle bleibt „Schnell“
      const K = fw().WFPSeitePutzen; if (!K) return false;
      lesekernStand.fassung = K.FASSUNG;
      return K.fensterAnbinden(window, {
        an: () => { if (ungeputzt) return false; try { return localStorage.getItem("familienakte-seite-putzen-v1") !== "aus"; } catch { return true; } },
        leser: () => leserWahl() === "genau" && fw().WFPPaddleLeser ? "paddle" : "tesseract",
        paddle: () => fw().WFPPaddleLeser || null,
        auslassen: () => { const j = /pruefer-anhang\.js/.test(String(new Error().stack || "")); if (j) lesekernStand.ausgelassen++; return j; },
        melde: (m: { leser?: string; ersatz?: string }) => { lesekernStand.geputzt++; if (m.leser === "paddle") lesekernStand.paddle++; if (m.ersatz) { lesekernStand.ersatz++; lesekernStand.ersatzGrund = String(m.ersatz); } },
      });
    } catch (e) { console.warn("Lesekern nicht geladen – Tesseract liest ungeputzt", e); return false; }
  })();
  return bereit;
}
