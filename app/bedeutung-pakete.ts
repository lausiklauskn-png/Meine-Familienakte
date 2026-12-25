// 2.28.144: die drei Stufen der Bedeutungssuche als Pakete für die gemeinsame Ablage „KI-Modelle“ aller Pro-Apps. Klein kommt aus dem gepinnten Sprachkern (dort nur
// diese Stufe), Mittel und Groß aus den Pins der Akte (public/native/meaning-models.json, gleicher Stand wie Private Brain Pro). Ordnername = Kennung bei Hugging Face.
import { BEDEUTUNG_ORDNER, paket, type Paket } from "../lib/sprachkern/modellablage.mjs";
import { MEANING_MODELS } from "./private-meaning-runtime";
export type BedeutungStufe = "klein" | "mittel" | "gross";
export const BEDEUTUNG_FOLGE: BedeutungStufe[] = ["klein", "mittel", "gross"];
const MODELLDATEI = "onnx/model_quantized.onnx";
export function bedeutungPaket(stufe: BedeutungStufe): Paket {
  if (stufe === "klein") return paket("bedeutung");
  const m = MEANING_MODELS[stufe] as { id: string; revision: string; files: Record<string, string>; sizes: Record<string, number> };
  return { art: `bedeutung-${stufe}`, ordner: BEDEUTUNG_ORDNER, unter: m.id, name: m.id.slice(m.id.indexOf("/") + 1), modell: m.id, revision: m.revision,
    gross: { [MODELLDATEI]: [m.files[MODELLDATEI], m.sizes[MODELLDATEI]] }, klein: Object.keys(m.files).filter((d) => d !== MODELLDATEI) };
}
