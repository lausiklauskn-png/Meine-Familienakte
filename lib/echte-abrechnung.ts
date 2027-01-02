/** Ist das Blatt selbst eine Gehaltsabrechnung, oder erwähnt es sie nur? Entscheidet der Sortierkern (Quelle Datei-Organizer 0.4.69). */
import * as gehalt from "./sortierkern/gehalt.ts";
import { eigeneUeberschrift, titelZeile } from "./lohn-datum.ts";

export { istEchteAbrechnung } from "./sortierkern/gehalt.ts";
/**
 * Trägt das Blatt eine Lohnabrechnung als eigene Überschrift, auch wenn kaum Beträge lesbar sind? Dann ist es vielleicht doch eine, und nichts wird vorab angehakt. ÜBERGANG, bis der Sortierkern
 * `traegtLohnUeberschrift` mitbringt (gilt dann von selbst). Die Datei darf danach zu einer Zeile werden: `export { istEchteAbrechnung, traegtLohnUeberschrift } from "./sortierkern/gehalt.ts";`
 */
const NAME: string = "traegtLohnUeberschrift", kern = (gehalt as Record<string, unknown>)[NAME] as ((text: string) => boolean) | undefined;
export const traegtLohnUeberschrift: (text: string) => boolean = kern ?? ((text) => eigeneUeberschrift(text) || (text.split("\n").filter((z) => z.trim()).slice(0, 25).some((z) => titelZeile(z) && !/\b(?:ihre[rnms]?|deine[rnms]?|dank)\b/i.test(z)) && gehalt.lohnErwaehnungWeg(text) === text));
