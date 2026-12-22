// Aufnahme mit sicherem Ende (HS5 22.12.2026, Fund Workflow PDF Pro): der gepinnte Sprachkern verschluckt einen Stopp, der kommt, bevor das Mikrofon offen ist –
// es ging danach auf und blieb an. Hier beendet ein früher Stopp sofort (leerer Ton = nichts gehört); ein Mikrofon, das dann noch aufgeht, wird gleich wieder
// geschlossen. Fällt weg, sobald der Kern aus Mein Rezeptbuch das selbst kann.
import { aufnehmen, type Aufnahme } from "../lib/sprachkern/spracherkennung.mjs";

type Wunsch = NonNullable<Parameters<typeof aufnehmen>[0]>;
export function aufnehmenSicher(o: Wunsch = {}): Aufnahme {
  if ((globalThis as { __aufnahmeAlt?: boolean }).__aufnahmeAlt) return aufnehmen(o); // Gegenprobe: Stand bis 2.28.138
  const medien = navigator.mediaDevices; let zu = false, offen = false, leer = () => {};
  const vorher = new Promise<Awaited<Aufnahme["fertig"]>>((gut) => { leer = () => gut({ audio: new Float32Array(0), rate: 16000, sek: 0 }); });
  const kern = aufnehmen({ ...o, medien: medien && { getUserMedia: async (c: MediaStreamConstraints) => {
    const strom = await medien.getUserMedia(c);
    if (zu) { strom.getTracks().forEach((t) => t.stop()); throw new DOMException("beendet", "AbortError"); }
    offen = true; return strom;
  } } });
  kern.fertig.catch(() => {}); // nach einem frühen Stopp wartet niemand mehr darauf
  return { fertig: Promise.race([kern.fertig, vorher]), stopp: () => { zu = true; if (offen) kern.stopp(); else leer(); } };
}
