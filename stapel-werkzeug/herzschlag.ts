/**
 * Herzschlag der Arbeit (2.28.122, Klaus über HS4: „hängt?“ ist falsch, wenn das Programm in Wahrheit rechnet – lange Seite, Genau-Lesen).
 * Die Laufzeile zählt Stillstand nicht mehr ab der letzten neuen Seite, sondern ab dem letzten Lebenszeichen:
 *  • `herzschlag()` – die Texterkennung meldet Fortschritt (Tesseract-Logger), ein Teil wurde gespeichert …
 *  • `rechnet(p, frist)` – eine Rechnung ohne eigene Meldungen (PaddleOCR im Worker) läuft und ist noch innerhalb ihrer EIGENEN Frist
 *    (danach beendet der Leser sich selbst) – solange gilt sie als lebendig.
 * Eine Erkennung, die nie zurückkommt und nichts meldet, schlägt nicht – dann „Keine Bewegung seit …“. Ohne React, ohne App-Namen;
 * der Stand liegt an `globalThis`, damit jede Kopie des Pakets im selben Fenster dieselbe Uhr sieht.
 */
type Herz = { letzter: number; laufend: Map<number, number>; nr: number };
const herz = (): Herz => { const g = globalThis as { __stapelHerz?: Herz }; return (g.__stapelHerz ||= { letzter: 0, laufend: new Map(), nr: 0 }); };

/** Nur Proben: die Arbeit gilt als stumm (kein Herzschlag zählt) – für Proben, die das Bild des Stillstands bei laufender Erkennung prüfen. */
const stumm = () => !!(globalThis as { __stapelHerzStumm?: boolean }).__stapelHerzStumm;
/** Lebenszeichen der laufenden Arbeit. */
export function herzschlag(): void { if (!stumm()) herz().letzter = Date.now(); }

/** Zeit des letzten Lebenszeichens; läuft gerade eine Rechnung innerhalb ihrer Frist, ist das „jetzt“. */
export function letzterHerzschlag(): number {
  const h = herz(), t = Date.now();
  if (stumm()) return 0;
  for (const bis of h.laufend.values()) if (bis > t) return t;
  return h.letzter;
}

/** Rechnung ohne eigene Meldungen: lebendig, solange sie läuft und ihre eigene Frist nicht überschritten hat. */
export function rechnet<T>(p: Promise<T>, frist: number): Promise<T> {
  const h = herz(), id = ++h.nr;
  h.laufend.set(id, Date.now() + frist); herzschlag();
  const fertig = () => { h.laufend.delete(id); herzschlag(); };
  p.then(fertig, fertig);
  return p;
}
