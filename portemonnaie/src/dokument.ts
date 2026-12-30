// Eigen (nicht aus der Quelle): eine Unterlage, die die Akte verlässt, geht hier über denselben Aufräumer wie jede Ausgabe der Familienakte (app/pdf-rein.ts).
import { ohneReste } from "../../app/pdf-rein.ts";
export const ausgabeArt = async (_id: string) => ({});
export const hinaus = async (f: File, _art?: object) => ohneReste(f);
