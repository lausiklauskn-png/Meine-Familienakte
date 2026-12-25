// Dateiort einer Unterlage (2.28.61): reine Rechnung, ohne DOM. Siehe app/datei-ort.tsx.
import { HAUPTSPEICHER, ortAnzeige, type TraegerNamen } from "./datentraeger.ts";
const istProOriginal = (pfad: string) => pfad.startsWith("pro-tresor:");
const istWindowsPfad = (p: string) => /^[A-Za-z]:\\/.test(p);

export type DateiOrtAngabe = { anzeige: string; kopie: string; explorer: string | null };
/** Aus gespeichertem Pfad, Akten-Ordner und Tresor-Ort: Anzeige, Text zum Kopieren und (nur bei einem Windows-Pfad) der Ordner für den Explorer. */
export function dateiOrtAngabe(storedPath: string, akte: string, tresorOrt: string | null, ohneDateiname = false, namen: TraegerNamen = {}, android = false): DateiOrtAngabe {
  if (istProOriginal(storedPath)) {
    const ort = (tresorOrt || "").replace(/^content:\/\/[^/]+\/(tree\/)?/, "");
    const teile = [ortAnzeige(tresorOrt, namen) || "Pro-Tresor"]; // 2.28.144: Datenträger zuerst, wie überall (lib/datentraeger.ts)
    return { anzeige: `${teile.join(" › ")} › Tresorordner (verschlüsselt)`, kopie: ort || "Pro-Tresor", explorer: tresorOrt && istWindowsPfad(tresorOrt) ? tresorOrt : null };
  }
  const teile = storedPath.split("/").filter(Boolean);
  if (ohneDateiname) teile.pop();
  const wurzel = akte || (android ? `${HAUPTSPEICHER} › App Familienakte` : "Speicher der App");
  return { anzeige: [wurzel, ...teile].join(" › "), kopie: [akte, ...teile].filter(Boolean).join("/"), explorer: null };
}
