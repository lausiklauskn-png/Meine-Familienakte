/** Lesbare Kopie (Klaus 09.12.2026): je abgelegtem Brief zusätzlich eine normale PDF in einem Ordner seiner Wahl (z. B. Archiv auf SSD/SD).
 *  Ab Werk aus; Ordner wird gemerkt (Android/Windows: dauerhafte Freigabe, Browser: Ordner-Handle, dazu für die Sitzung im Speicher).
 *  Kern (Name, Metadaten, Textschicht): lib/stapel-kern/lesbar.ts. */
import { chooseExportDestination } from "./local-vault";
import { gemerktenOrdnerOeffnen, ortMerken } from "./laufwerk";
import { NativerOrdner, ordnerPlugin } from "./nativer-ordner";
import { pdfLibLaden } from "./stapel";
import { eindeutigerName, lesbareKopie, type LesbarAngaben, type LesbarPdfLib } from "../lib/stapel-kern/index.ts";

const KENNUNG = "lesbare-kopie";
const SCHLUESSEL = "familienakte-lesbare-kopie-v1";
export type KopieWahl = { an: boolean; uhrzeit: boolean; ordner: string | null; ort: string | null; hinweisGesehen?: boolean };
export const KOPIE_HINWEIS = "Diese Kopien sind nicht verschlüsselt – Ordner nur auf eigenem Speicher wählen (z. B. SD-Karte, SSD, USB-Stick), nicht in einer fremden Cloud. Die verschlüsselte Ablage in der Akte bleibt davon unberührt.";

export function kopieWahlLesen(): KopieWahl {
  try { return { an: false, uhrzeit: false, ordner: null, ort: null, ...JSON.parse(localStorage.getItem(SCHLUESSEL) || "{}") }; } catch { return { an: false, uhrzeit: false, ordner: null, ort: null }; }
}
export function kopieWahlSchreiben(w: KopieWahl) { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(w)); } catch { /* nur für diese Sitzung */ } }

let sitzung: FileSystemDirectoryHandle | null = null;
/** Ordner wählen und merken. */
export async function kopieOrdnerWaehlen(): Promise<KopieWahl> {
  const h = await chooseExportDestination("Ordner für lesbare Kopien wählen");
  sitzung = h;
  const ort = await ortMerken(h, KENNUNG).catch(() => null);
  const w = { ...kopieWahlLesen(), ordner: h.name, ort }; kopieWahlSchreiben(w); return w;
}
/** Gemerkten Ordner öffnen; null = nicht erreichbar (SD-Karte heraus, Freigabe weg). */
export async function kopieOrdnerOeffnen(): Promise<FileSystemDirectoryHandle | null> {
  if (sitzung) return sitzung;
  const w = kopieWahlLesen(); if (!w.ordner) return null;
  const p = ordnerPlugin() as (ReturnType<typeof ordnerPlugin> & { ordnerOeffnen?: (a: { ort: string }) => Promise<{ erreichbar: boolean; token?: string; name?: string }> }) | null;
  if (p) {
    if (!w.ort || !p.ordnerOeffnen) return null;
    const r = await p.ordnerOeffnen({ ort: w.ort }).catch(() => ({ erreichbar: false } as { erreichbar: boolean; token?: string; name?: string }));
    return r.erreichbar && r.token ? (sitzung = new NativerOrdner(p, r.token, "", r.name || w.ordner) as unknown as FileSystemDirectoryHandle) : null;
  }
  return (sitzung = await gemerktenOrdnerOeffnen(KENNUNG).catch(() => null));
}

async function vorhanden(ordner: FileSystemDirectoryHandle): Promise<Set<string>> {
  const s = new Set<string>();
  try { for await (const [name] of (ordner as unknown as { entries: () => AsyncIterable<[string, unknown]> }).entries()) s.add(name); } catch { /* Liste nicht lesbar: dann nur innerhalb dieses Laufs eindeutig */ }
  return s;
}

/** Kopien schreiben. `briefe`: Datei, Name (aus der Karte, schon gesäubert), Angaben und je Seite die erkannten Zeilen (null = Textebene da). */
export async function kopienSchreiben(ordner: FileSystemDirectoryHandle, briefe: Array<{ file: File; name: string; angaben: LesbarAngaben; zeilen: Array<Array<{ text: string; y: number; x?: number; w?: number; h?: number }> | null> }>,
  fortschritt?: (n: number) => void): Promise<{ namen: string[]; fehler: string[] }> {
  const lib = await pdfLibLaden() as unknown as LesbarPdfLib;
  const belegt = await vorhanden(ordner); const namen: string[] = [], fehler: string[] = [];
  for (const [i, b] of briefe.entries()) {
    try {
      const bytes = await lesbareKopie(new Uint8Array(await b.file.arrayBuffer()), b.angaben, b.zeilen, lib);
      const name = eindeutigerName(b.name, belegt); belegt.add(name);
      const h = await ordner.getFileHandle(name, { create: true }); const w = await h.createWritable();
      await w.write(bytes as BlobPart); await w.close();
      namen.push(name);
    } catch (e) { fehler.push(`Lesbare Kopie „${b.name}“: ${e instanceof Error ? e.message : "nicht gespeichert"}`); }
    fortschritt?.(i + 1);
  }
  (globalThis as { __lesbareKopien?: string[] }).__lesbareKopien = namen; // für die Probe
  return { namen, fehler };
}
