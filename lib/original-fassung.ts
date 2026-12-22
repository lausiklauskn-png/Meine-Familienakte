/** „Original bleibt“ (HS5 22.12.2026): wird eine Unterlage zum ersten Mal bearbeitet zurückgespeichert, bleibt die bisherige Datei als
 *  Original am Eintrag. Gezeigt wird die bearbeitete Fassung; jede weitere Bearbeitung ersetzt nur diese, nie das Original. */
export type OriginalFassung = { /** Ort auf DIESEM Gerät (Aktenordner oder Pro-Tresor) */ pfad: string; name: string; mimeType: string; sizeBytes: number; checksum: string; /** erste Bearbeitung */ am: string };

type MitDatei = { storedPath: string; originalName: string; mimeType: string; sizeBytes: number; original?: OriginalFassung | null };

/** Original festhalten – nur beim ersten Mal; ein vorhandenes bleibt unangetastet. */
export function originalFesthalten(d: MitDatei, checksum: string, am: string): OriginalFassung {
  return d.original || { pfad: d.storedPath, name: d.originalName, mimeType: d.mimeType || "application/pdf", sizeBytes: d.sizeBytes, checksum, am };
}
/** Fürs Vergleichen zwischen Geräten: der Ort zählt nicht, nur welches Original es ist. */
export function originalOhneOrt(o: unknown): unknown {
  if (!o || typeof o !== "object") return o; const { pfad: _ort, ...rest } = o as OriginalFassung; void _ort; return rest;
}
/** Beim Übernehmen vom anderen Gerät: dasselbe Original behält seinen Ort hier. */
export function originalMitOrt(dort: unknown, hier: unknown): unknown {
  const a = dort as OriginalFassung | null | undefined, b = hier as OriginalFassung | null | undefined;
  return a && b && a.checksum === b.checksum ? { ...a, pfad: b.pfad } : dort;
}
