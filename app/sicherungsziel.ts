/** Gerätetest 02.12.2026 (Klaus: „Gleich hin, ablegen, fertig“): der Ordner für das Backup wird beim ersten Mal
 *  gewählt und gemerkt (Android/Windows: dauerhafte Freigabe; Browser: Ordner-Handle). Danach gehen Sicherung und
 *  „Wiederherstellung testen“ ohne Ordnerwahl dorthin; „Anderen Ordner wählen“ wechselt ihn. */
import { gemerktenOrdnerOeffnen, ortMerken } from "./laufwerk";
import { NativerOrdner, ordnerPlugin } from "./nativer-ordner";

const KENNUNG = "vollsicherung-ziel";
const SCHLUESSEL = "familienakte-sicherungsziel-v1";
export type Sicherungsziel = { name: string; ort: string | null; seit: string };

export function sicherungszielLesen(): Sicherungsziel | null {
  try { return JSON.parse(localStorage.getItem(SCHLUESSEL) || "null") as Sicherungsziel | null; } catch { return null; }
}
export async function sicherungszielMerken(handle: FileSystemDirectoryHandle): Promise<Sicherungsziel> {
  const ort = await ortMerken(handle, KENNUNG).catch(() => null);
  const ziel: Sicherungsziel = { name: handle.name, ort, seit: new Date().toISOString() };
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(ziel)); } catch { /* nur für diese Sitzung */ }
  return ziel;
}
export function sicherungszielVergessen() { try { localStorage.removeItem(SCHLUESSEL); } catch { /* nichts gemerkt */ } }

/** Öffnet den gemerkten Ordner; null, wenn keiner gemerkt oder er gerade nicht erreichbar ist (SD-Karte entfernt, Freigabe weg). */
export async function sicherungszielOeffnen(): Promise<FileSystemDirectoryHandle | null> {
  const ziel = sicherungszielLesen(); if (!ziel) return null;
  const p = ordnerPlugin() as (ReturnType<typeof ordnerPlugin> & { ordnerOeffnen?: (a: { ort: string }) => Promise<{ erreichbar: boolean; token?: string; name?: string }> }) | null;
  if (p) {
    if (!ziel.ort || !p.ordnerOeffnen) return null;
    const r = await p.ordnerOeffnen({ ort: ziel.ort }).catch(() => ({ erreichbar: false } as { erreichbar: boolean; token?: string; name?: string }));
    return r.erreichbar && r.token ? new NativerOrdner(p, r.token, "", r.name || ziel.name) as unknown as FileSystemDirectoryHandle : null;
  }
  return gemerktenOrdnerOeffnen(KENNUNG).catch(() => null);
}

export { BACKUP_ORDNER, festerBackupOrdner, SPEICHER_HINWEIS, zielAnzeige } from "../lib/backup-ordner";
