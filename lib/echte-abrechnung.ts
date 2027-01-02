/**
 * Ist der Text selbst eine Gehalts-, Lohn-, Bezüge- oder Rentenabrechnung – oder nennt er nur eine (Bankbrief zu einem Darlehen: „reichen Sie die letzten Gehaltsabrechnungen ein“)?
 * Die Regel gehört in den gemeinsamen Sortier-Kern (`istEchteAbrechnung` in lib/sortierkern/gehalt.ts, Quelle Datei-Organizer). ÜBERGANG, bis er sie mitbringt: dann gilt sie hier von selbst, und
 * diese Datei darf zu einer Zeile werden: `export { istEchteAbrechnung } from "./sortierkern/gehalt.ts";`
 */
import * as gehalt from "./sortierkern/gehalt.ts";
import { lohnDatum } from "./lohn-datum.ts";

const NAME: string = "istEchteAbrechnung", kern = (gehalt as Record<string, unknown>)[NAME] as ((text: string) => boolean) | undefined; // über den Namen: sonst warnt der Bau, solange es sie nicht gibt
export const istEchteAbrechnung: (text: string) => boolean = kern ?? ((text) => lohnDatum(text) !== null);
