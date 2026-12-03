// Herkunftskennung einer PDF (erste /ID) über die byte-gleiche Fassungs-Erkennung des Datei-Organizers (lib/pdfkennung, Pin).
import { pdfKennung } from "../lib/pdfkennung/pdfkennung.ts";
const FENSTER = 64 * 1024;
export async function pdfHerkunft(file: Blob & { name?: string; type?: string }): Promise<string | null> {
  if (!(file.type === "application/pdf" || /\.pdf$/i.test(file.name || ""))) return null;
  try {
    // Nur Anfang und Ende lesen (dort steht der Trailer) – auch große PDFs bleiben schnell.
    const kopf = new Uint8Array(await file.slice(0, Math.min(file.size, FENSTER)).arrayBuffer());
    if (file.size <= FENSTER) return pdfKennung(kopf)?.herkunft || null;
    const ende = new Uint8Array(await file.slice(file.size - FENSTER).arrayBuffer());
    // Zusammengesetzt: Ende hinten (pdfKennung liest die letzten 64 KiB zuerst), Anfang vorn.
    const b = new Uint8Array(kopf.length + ende.length); b.set(kopf); b.set(ende, kopf.length);
    return pdfKennung(b)?.herkunft || null;
  } catch { return null; }
}
