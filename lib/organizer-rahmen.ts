// Übergabe aus dem Organizer-Klon an die Akte (B3, HS2 10.12.2026). Rein, ohne Oberfläche.
// Der Organizer schickt seinen Index (organizer-index.json als Text) und die Originale mit ihrem Pfad im gewählten Ordner. Die Akte
// nimmt Sortierungen nur für Dateien „direkt im Ordner“ an (lib/organizer-uebernahme.ts: Name + Größe). Hier wird der Index darum
// flach gemacht: jede Datei unter ihrem Dateinamen. Kommt ein Name mehrfach vor (gleicher Name in zwei Unterordnern), bekommt keine
// dieser Dateien eine Sortierung – sie kommen ohne Vorschlag in den Eingang (nichts wird geraten).

export const ORGANIZER_RAHMEN_MAX = 2000;
export type RahmenDatei = { pfad: string; name: string; size: number };
export type RahmenPlan = { index: string | null; mehrdeutig: string[]; grund: string };

const basis = (pfad: string) => pfad.split(/[\\/]/).filter(Boolean).pop() || pfad;

export function organizerRahmenPlan(indexText: string, dateien: RahmenDatei[]): RahmenPlan {
  const zahl = new Map<string, number>();
  for (const d of dateien) { const k = basis(d.pfad).toLocaleLowerCase("de"); zahl.set(k, (zahl.get(k) || 0) + 1); }
  const mehrdeutig = [...zahl].filter(([, n]) => n > 1).map(([k]) => k);
  let roh: unknown;
  try { roh = JSON.parse(indexText); } catch { return { index: null, mehrdeutig, grund: "Der Index des Organizers ist nicht lesbar." }; }
  const o = roh as { format?: unknown; dateien?: unknown };
  if (!o || typeof o !== "object" || o.format !== "datei-organizer-index" || !Array.isArray(o.dateien)) return { index: null, mehrdeutig, grund: "Kein Index des Datei-Organizers." };
  const flach = o.dateien.filter((e): e is Record<string, unknown> => !!e && typeof e === "object" && typeof (e as Record<string, unknown>).pfad === "string")
    .map((e) => {
      const n = basis(String(e.pfad)), k = n.toLocaleLowerCase("de");
      if ((zahl.get(k) || 0) !== 1) return null;
      // „doppeltVon“ zeigt auf einen Pfad: ebenfalls auf den Dateinamen, sonst findet die Akte das Gegenstück nicht.
      return { ...e, pfad: n, ...(typeof e.doppeltVon === "string" ? { doppeltVon: basis(e.doppeltVon) } : {}) };
    }).filter(Boolean);
  return { index: JSON.stringify({ ...o, dateien: flach }), mehrdeutig, grund: "" };
}

/** Antwort an den Organizer: was in den Eingang ging, was nicht. */
export function organizerRahmenAntwort(r: { genommen: number; mehrdeutig: number; fehlen: number; ohneIndex: boolean }): string {
  const teile = [`${r.genommen} ${r.genommen === 1 ? "Datei ist" : "Dateien sind"} im Eingang der Familienakte.`,
    r.ohneIndex ? "Ohne Sortierung (der Index war nicht lesbar) – bitte dort einordnen." : "Von dir Bestätigtes wird abgelegt, sobald es gelesen ist; Unsicheres bleibt im Eingang zum Prüfen.",
    r.mehrdeutig ? `${r.mehrdeutig} ${r.mehrdeutig === 1 ? "Datei" : "Dateien"} mit gleichem Namen in mehreren Unterordnern: ohne Sortierung.` : "",
    r.fehlen ? `${r.fehlen} ${r.fehlen === 1 ? "Datei fehlte" : "Dateien fehlten"} im Ordner.` : ""];
  return teile.filter(Boolean).join(" ");
}
