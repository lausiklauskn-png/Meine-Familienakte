// 2.28.124 (Klaus, Tablet 2.28.123: Startkasten „Unterlagen“ blieb nach der Organizer-Übergabe auf „0 in der Akte“, erst ein weiterer Tipp
// zeigte 27): mehrere Lesungen der Akte laufen gleichzeitig (Sammel-Ablegen je Block, stilles Öffnen der Akte, Fokus). Kam eine früher
// gestartete Lesung (alter Stand) zuletzt an, überschrieb sie den neuen Stand. Jetzt gilt nur das Ergebnis der zuletzt gestarteten Lesung.
// Gegenprobe-Schalter `__neuesteGewinntAlt`: jede Lesung gilt (alter Stand).
export function neuesteGewinnt() {
  let nr = 0;
  return <T,>(p: Promise<T>): Promise<{ aktuell: boolean; wert: T }> => {
    const mein = ++nr;
    return p.then((wert) => ({ aktuell: mein === nr || !!(globalThis as { __neuesteGewinntAlt?: boolean }).__neuesteGewinntAlt, wert }));
  };
}
