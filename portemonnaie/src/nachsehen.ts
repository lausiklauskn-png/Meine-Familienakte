// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/nachsehen.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** „Ist das gespeichert?“ beantwortet die App, nicht der Mensch (0.9.91, Messung HS-WPP 2, 02.01.2027).
 *  Kann der Kern der Familienakte nach dem Speichern nicht nachsehen (REGISTER_UNGEWISS), stand nur da „Bitte sieh nach“, das Portemonnaie zeigte aber noch den alten Stand. Wer nachsah, trug dieselbe Buchung noch einmal ein.
 *  Jetzt sieht die Hülle selbst nach, sobald es geht: gespeichert → fertig wie immer; nicht gespeichert → sie darf es noch einmal versuchen. Geht es länger nicht, sagt sie das und bleibt dran (`klar`).
 *  ⛔ Solange es ungewiss ist, wird nichts wiederholt. Geschrieben wird in der Hülle nur über diese Datei. */
import { akteFuerAbgleich, akteNachAbgleichSchreiben as schreiben } from "../klone/familienakte/app/local-vault.ts";

const WARTEN = 12_000, BLEIBEN = 10 * 60_000;
export const NICHT_GESPEICHERT = "NICHT_GESPEICHERT";
/** `klar`: true = es steht da, false = es steht nicht da, null = auch nach langer Zeit nicht zu klären */
export class Ungewiss extends Error { readonly art = "ungewiss"; readonly klar: Promise<boolean | null>; constructor(klar: Promise<boolean | null>) { super("Es ist noch nicht sicher, ob das gespeichert wurde. Die App sieht von selbst nach. Bitte gib es nicht noch einmal ein."); this.klar = klar; } }

export async function akteNachAbgleichSchreiben(h: FileSystemDirectoryHandle, akte: Parameters<typeof schreiben>[1], revision: number, was: string, satz: string): Promise<number> {
  /* Die Kennung der eigenen Protokollzeile, vorher vergeben: nur an ihr erkennt die App ihr Schreiben wieder. ⛔ Nie an Uhrzeit, Wortlaut oder Platz im Protokoll: ein Abgleich sortiert fremde Zeilen dazwischen
     (Fund HS-WPP 2, 02.01.2027: „nicht gespeichert“, obwohl die Buchung drin war, und die Wiederholung legte sie ein zweites Mal an). tools/bau.mjs prüft, dass der Kern sie annimmt. */
  const kennung = crypto.randomUUID();
  try { return await schreiben(h, akte, revision, was, satz, kennung); }
  catch (e) {
    if ((e as { code?: unknown } | null)?.code !== "REGISTER_UNGEWISS" || (globalThis as { __paUngewissAlt?: boolean }).__paUngewissAlt /* nur Gegenprobe */) throw e;
    let stand = revision;
    const klaeren = async (bis: number): Promise<boolean | null> => { for (;;) { try { const dort = await akteFuerAbgleich(h);
      // ⛔ Ein älterer Stand als der, von dem geschrieben wurde, ist keine Antwort: taucht das Verzeichnis genau zwischen zwei Blicken wieder auf, kommt kurz eine leere Akte (Fund HS-WPP 2, 02.01.2027: „nicht gespeichert“, obwohl es drin war)
      if (dort.revision < revision && !(globalThis as { __paAelterAlt?: boolean }).__paAelterAlt /* nur Gegenprobe */) throw new Error("zu früh"); stand = dort.revision; return ((dort.akte as unknown as { auditLog?: Array<{ id: string }> }).auditLog || []).some((z) => z.id === kennung) && !(globalThis as { __paKennungAlt?: boolean }).__paKennungAlt /* nur Gegenprobe */; } catch { if (Date.now() >= bis) return null; await new Promise((r) => setTimeout(r, 700)); } } };
    const da = await klaeren(Date.now() + WARTEN); if (da) return stand;
    if (da === false) throw Object.assign(new Error("Das wurde nicht gespeichert. Bitte noch einmal."), { code: NICHT_GESPEICHERT });
    throw new Ungewiss(klaeren(Date.now() + BLEIBEN));
  }
}
