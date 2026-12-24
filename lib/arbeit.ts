// 2.28.143 (Klaus' Wunsch: man sieht, dass die App rechnet): wer länger arbeitet, meldet es hier; app/arbeitszeichen.tsx zeigt es ab 0,3 s. Ohne Oberfläche.
type Arbeit = { id: number; text: string };
let liste: Arbeit[] = [], naechste = 1;
const hoerer = new Set<(l: Arbeit[]) => void>();
const sagen = () => { for (const h of hoerer) { try { h(liste); } catch { /* ein Hörer stört die anderen nicht */ } } };
/** Beginnt eine Arbeit; der Rückgabewert beendet sie (mehrfach aufrufen schadet nicht). */
export function arbeitBeginnt(text: string): () => void { const id = naechste++; liste = [...liste, { id, text }]; sagen(); return () => { if (!liste.some((a) => a.id === id)) return; liste = liste.filter((a) => a.id !== id); sagen(); }; }
/** Zeigt die Arbeit, solange das Versprechen läuft. */
export async function mitArbeit<T>(text: string, was: () => Promise<T>): Promise<T> { const ende = arbeitBeginnt(text); try { return await was(); } finally { ende(); } }
const LEER: Arbeit[] = []; let still = 0;
export const arbeiten = () => (still ? LEER : liste);
/** Was selbst sagt, dass es läuft (Hinweis „Beispieldaten werden vorbereitet …“), zeigt kein zweites Zeichen. */
export async function ohneZeichen<T>(was: () => Promise<T>): Promise<T> { still++; sagen(); try { return await was(); } finally { still--; sagen(); } }
export function arbeitAbonnieren(fn: (l: Arbeit[]) => void) { hoerer.add(fn); return () => { hoerer.delete(fn); }; }
/** Gibt den Bildschirm frei: der Browser zeichnet und nimmt Tipps an, dann geht es weiter. */
export const luft = () => new Promise<void>((r) => { const s = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler; if (s?.yield) void s.yield().then(r, r); else setTimeout(r, 0); });
/** Letzter Tipp oder Tastendruck – was nebenbei läuft, macht dann Pause. */
let letzteEingabe = 0;
if (typeof document !== "undefined") for (const n of ["pointerdown", "keydown", "wheel", "touchmove"]) document.addEventListener?.(n, () => { letzteEingabe = performance.now(); }, { capture: true, passive: true });
/** Hat der Nutzer gerade eben (letzte 5 s) etwas angetippt? */
export const ebenGetippt = () => !!letzteEingabe && performance.now() - letzteEingabe < 5000;
/** Arbeitet eine Liste nebenbei ab: höchstens 8 ms am Stück, und eine Sekunde nach jedem Tipp gar nicht. */
export async function nebenbei<T>(liste: readonly T[], was: (x: T) => unknown, abgebrochen: () => boolean) {
  let seit = performance.now();
  for (const x of liste) {
    if (abgebrochen()) return;
    if (performance.now() - seit > 8) { do { await new Promise((f) => setTimeout(f, 16)); if (abgebrochen()) return; } while (performance.now() - letzteEingabe < 1000 && letzteEingabe); seit = performance.now(); }
    was(x);
  }
}
