/** Lesbare Kopie (Klaus 09.12.2026): je abgelegtem Brief zusätzlich eine normale PDF in einem Ordner seiner Wahl (z. B. Archiv auf SSD/SD).
 *  Ab Werk aus; Ordner wird gemerkt (Android/Windows: dauerhafte Freigabe, Browser: Ordner-Handle, dazu für die Sitzung im Speicher).
 *  Kern (Name, Metadaten, Textschicht): lib/stapel-kern/lesbar.ts. */
import { chooseExportDestination } from "./local-vault";
import { gemerktenOrdnerOeffnen, ortMerken } from "./laufwerk";
import { NativerOrdner, ordnerPlugin } from "./nativer-ordner";
import { pdfLibLaden } from "./stapel";
import { eindeutigerName, kopieNeuerName, lesbareKopie, type LesbarAngaben, type LesbarPdfLib } from "../lib/stapel-kern/index.ts";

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
export async function kopienSchreiben(ordner: FileSystemDirectoryHandle, briefe: Array<{ file: File; name: string; angaben: LesbarAngaben; zeilen: Array<Array<{ text: string; y: number; x?: number; w?: number; h?: number }> | null>; /** Dokument der Akte – Name wird gemerkt (Umbenennen) */ docId?: string }>,
  fortschritt?: (n: number) => void): Promise<{ namen: string[]; fehler: string[]; /** je Brief: geschrieben? (gleiche Reihenfolge wie `briefe`) */ geschrieben: boolean[] }> {
  const lib = await pdfLibLaden() as unknown as LesbarPdfLib;
  const belegt = await vorhanden(ordner); const namen: string[] = [], fehler: string[] = [], geschrieben: boolean[] = [];
  for (const [i, b] of briefe.entries()) {
    try {
      const bytes = await lesbareKopie(new Uint8Array(await b.file.arrayBuffer()), b.angaben, b.zeilen, lib);
      const name = eindeutigerName(b.name, belegt); belegt.add(name);
      const h = await ordner.getFileHandle(name, { create: true }); const w = await h.createWritable();
      await w.write(bytes as BlobPart); await w.close();
      namen.push(name); geschrieben[i] = true; if (b.docId) kopieNameMerken(b.docId, name);
    } catch (e) { geschrieben[i] = false; fehler.push(`Lesbare Kopie „${b.name}“: ${e instanceof Error ? e.message : "nicht gespeichert"}`); }
    fortschritt?.(i + 1);
  }
  (globalThis as { __lesbareKopien?: string[] }).__lesbareKopien = namen; // für die Probe
  return { namen, fehler, geschrieben };
}

// ---------- Umbenennen (2.28.115 C2 „Mit KI besser benennen“) ----------
// Welche Kopie zu welchem Dokument gehört, weiß nur dieses Gerät (der Ordner ist auch nur hier gewählt).
const NAMEN = "familienakte-lesbare-kopie-namen-v1";
function namenLesen(): Record<string, string> { try { return JSON.parse(localStorage.getItem(NAMEN) || "{}") as Record<string, string>; } catch { return {}; } }
function namenSchreiben(m: Record<string, string>) { try { localStorage.setItem(NAMEN, JSON.stringify(m)); } catch { /* nur für diese Sitzung */ } }
export function kopieNameMerken(docId: string, name: string) { const m = namenLesen(); m[docId] = name; namenSchreiben(m); }
export function kopieNameVon(docId: string): string | null { return namenLesen()[docId] || null; }

/** Kopie eines Dokuments umbenennen: neuer Titel auch in den Metadaten der PDF; der alte Name bleibt nicht liegen.
 *  „fehlt“ = keine gemerkte Kopie oder Datei nicht mehr im Ordner (dann bleibt alles, wie es ist). */
export async function kopieUmbenennen(ordner: FileSystemDirectoryHandle, docId: string, neu: { titel: string; absender?: string; datum?: string | null }): Promise<{ stand: "umbenannt"; alt: string; neu: string } | { stand: "fehlt" }> {
  const alt = kopieNameVon(docId); if (!alt) return { stand: "fehlt" };
  let datei: File;
  try { datei = await (await ordner.getFileHandle(alt)).getFile(); } catch { return { stand: "fehlt" }; }
  const lib = await pdfLibLaden() as unknown as LesbarPdfLib & { PDFDocument: { load: (b: Uint8Array, o?: unknown) => Promise<{ setTitle: (t: string) => void; save: () => Promise<Uint8Array> }> } };
  const dok = await lib.PDFDocument.load(new Uint8Array(await datei.arrayBuffer()), { ignoreEncryption: true });
  dok.setTitle(neu.titel);
  const bytes = await dok.save();
  const belegt = await vorhanden(ordner); belegt.delete(alt);
  const name = eindeutigerName(kopieNeuerName(alt, neu), belegt);
  if (name !== alt) {
    const h = await ordner.getFileHandle(name, { create: true }); const w = await h.createWritable(); await w.write(bytes as BlobPart); await w.close();
    await ordner.removeEntry(alt);
  } else { const h = await ordner.getFileHandle(alt); const w = await h.createWritable(); await w.write(bytes as BlobPart); await w.close(); }
  kopieNameMerken(docId, name);
  return { stand: "umbenannt", alt, neu: name };
}
