// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/nachsehen.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** „Ist das gespeichert?“ beantwortet die App, nicht der Mensch (0.9.91, Messung HS-WPP 2, 02.01.2027).
 *  Kann der Kern der Familienakte nach dem Speichern nicht nachsehen (REGISTER_UNGEWISS), stand nur da „Bitte sieh nach“, das Portemonnaie zeigte aber noch den alten Stand. Wer nachsah, trug dieselbe Buchung noch einmal ein.
 *  Jetzt sieht die Hülle selbst nach, sobald es geht: gespeichert → fertig wie immer; nicht gespeichert → sie darf es noch einmal versuchen. Geht es länger nicht, sagt sie das und bleibt dran (`klar`).
 *  ⛔ Solange es ungewiss ist, wird nichts wiederholt. Geschrieben wird in der Hülle nur über diese Datei. */
import { akteFuerAbgleich, akteNachAbgleichSchreiben as schreiben } from "../klone/familienakte/app/local-vault.ts";

type Eintrag = { id: string; at: string; action: string; details?: string | null };
type Satz = { id: string; data?: { gid?: unknown } | null };
type Kern = { auditLog?: Eintrag[]; records: Satz[] };
const WARTEN = 12_000, BLEIBEN = 10 * 60_000;
export const NICHT_GESPEICHERT = "NICHT_GESPEICHERT";
/** `klar`: true = es steht da, false = es steht nicht da, null = auch nach langer Zeit nicht zu klären */
export class Ungewiss extends Error { readonly art = "ungewiss"; readonly klar: Promise<boolean | null>; constructor(klar: Promise<boolean | null>) { super("Es ist noch nicht sicher, ob das gespeichert wurde. Die App sieht von selbst nach. Bitte gib es nicht noch einmal ein."); this.klar = klar; } }

/** Steht dieses Schreiben in `dort`? Der Kern setzt seine Protokollzeile genau über die, die er vorgefunden hat. */
export function angekommen(dort: Kern, gewollt: Kern, was: string, satz: string, ab: string): boolean {
  const log = dort.auditLog || [], kopf = gewollt.auditLog?.[0]?.id, stelle = kopf === undefined ? log.length : log.findIndex((x) => x.id === kopf), z = stelle > 0 ? log[stelle - 1] : undefined;
  if (!z || z.action !== was || (z.details ?? "") !== satz || z.at < ab) return false;
  // dieselbe Zeile könnte von einem zweiten Fenster stammen: die Einträge müssen die eigenen sein
  const da = new Map(dort.records.map((r) => [r.id, r])); return gewollt.records.every((r) => { const x = da.get(r.id); return !!x && (x.data?.gid ?? null) === (r.data?.gid ?? null); });
}

export async function akteNachAbgleichSchreiben(h: FileSystemDirectoryHandle, akte: Parameters<typeof schreiben>[1], revision: number, was: string, satz: string): Promise<number> {
  const ab = new Date().toISOString();
  try { return await schreiben(h, akte, revision, was, satz); }
  catch (e) {
    if ((e as { code?: unknown } | null)?.code !== "REGISTER_UNGEWISS" || (globalThis as { __paUngewissAlt?: boolean }).__paUngewissAlt /* nur Gegenprobe */) throw e;
    let stand = revision;
    const klaeren = async (bis: number): Promise<boolean | null> => { for (;;) { try { const dort = await akteFuerAbgleich(h); stand = dort.revision; return dort.revision > revision && angekommen(dort.akte as unknown as Kern, akte as unknown as Kern, was, satz, ab); } catch { if (Date.now() >= bis) return null; await new Promise((r) => setTimeout(r, 700)); } } };
    const da = await klaeren(Date.now() + WARTEN); if (da) return stand;
    if (da === false) throw Object.assign(new Error("Das wurde nicht gespeichert. Bitte noch einmal."), { code: NICHT_GESPEICHERT });
    throw new Ungewiss(klaeren(Date.now() + BLEIBEN));
  }
}
