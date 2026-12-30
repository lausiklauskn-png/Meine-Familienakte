// Fragen ans Portemonnaie (2.28.155): wie nah liegen kurze Namen („Gemüse“, „Werkstatt Muster“) dem Sinn nach an der Frage? Benutzt das Sprachmodell der Bedeutungssuche, wenn es schon auf dem Gerät liegt.
// ⛔ Hier wird nie etwas geladen (Klaus: „Automatisch will ich nicht jedes Mal 130 Megabyte laden“): ohne Modell kommt null, und das Portemonnaie sucht mit Fächern, Warengruppen und Wörtern.
import { bedeutungLaeuft, bedeutungRuntime, modelleAnschliessen, nutzbareStufe } from "./bedeutung-aufbau";
import { mitteVon, zentriert } from "../lib/bedeutung-rang";
import { MEANING_MODELS } from "./private-meaning-runtime";

/** Gerechnetes bleibt, solange die Akte offen ist; es sind nur Zahlen. */
export function naeheAnschliessen(kennung: string) {
  const merk = new Map<string, Float32Array>(); let ruhe = 0;
  return async (frage: string, texte: string[]): Promise<Array<number | null> | null> => {
    if (texte.length < 3 || !modelleAnschliessen()) return null; const stufe = await nutzbareStufe(kennung); if (!stufe) return null;
    const modell = MEANING_MODELS[stufe], zu = async (text: string) => { const k = `${modell.id}|${modell.revision}|${text}`; let v = merk.get(k); if (!v) { v = await bedeutungRuntime().embed(text, modell, 30_000); if (merk.size > 2000) merk.clear(); merk.set(k, v); } return v; };
    const f = await zu(`query: ${frage}`), l: Float32Array[] = []; for (const t of texte) l.push(await zu(`passage: ${t}`));
    // Das Modell braucht viel Arbeitsspeicher: fünf Minuten nach der letzten Frage wieder frei (wie in der Suche)
    window.clearTimeout(ruhe); ruhe = window.setTimeout(() => { if (!bedeutungLaeuft()) bedeutungRuntime().stop(); }, 5 * 60_000);
    const mitte = mitteVon(l); return mitte && l.map((v) => zentriert(f, v, mitte));
  };
}
