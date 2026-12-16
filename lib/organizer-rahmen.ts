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

/** Antwort an den Organizer (E5/E6, HS2 14.12.2026): nur Bestätigtes geht in die Akte, alles andere bleibt im Organizer – mit Grund. */
export function organizerRahmenAntwort(r: { angenommen: number; unbestaetigt: number; fehlt: string[]; mehrdeutig: number; fehlen: number; ohneIndex: boolean }): string {
  const n = (z: number, ein: string, viele: string) => `${z} ${z === 1 ? ein : viele}`;
  const teile = [
    r.angenommen ? `${n(r.angenommen, "Datei wird", "Dateien werden")} in die Familienakte abgelegt – jede Zeile zeigt, wenn sie dort liegt.` : "Nichts in die Familienakte abgelegt.",
    r.ohneIndex ? "Die Sortierung war nicht lesbar – bitte hier erst sortieren und bestätigen." : "",
    r.unbestaetigt ? `${n(r.unbestaetigt, "Datei bleibt", "Dateien bleiben")} hier: noch nicht von dir bestätigt.` : "",
    r.mehrdeutig ? `${n(r.mehrdeutig, "Datei", "Dateien")} mit gleichem Namen in mehreren Unterordnern: bitte umbenennen, dann bestätigen.` : "",
    r.fehlt.length ? `Nicht lesbar: ${r.fehlt.slice(0, 5).map((x) => `„${x}“`).join(", ")}${r.fehlt.length > 5 ? ` und ${r.fehlt.length - 5} weitere` : ""} – bitte neu hinzufügen.` : "",
    r.fehlen ? `${n(r.fehlen, "Datei fehlte", "Dateien fehlten")} schon im Organizer.` : ""];
  return teile.filter(Boolean).join(" ");
}

/** 2.28.122: Text je Datei aus der Übergabe-Nachricht (DO_RAHMEN.uebergeben) in den Index legen, wo der Index keinen trägt –
 *  die Akte nimmt ihn dann wie den Index-`text` (keine zweite Texterkennung). Schlüssel: Dateiname ohne Groß-/Kleinschreibung. */
export function indexMitTexten(index: string, texte: Map<string, string>): string {
  if (!texte.size) return index;
  try {
    const j = JSON.parse(index) as { dateien?: Array<Record<string, unknown>> };
    let geaendert = false;
    for (const e of j.dateien || []) {
      const name = String(e.pfad || e.name || "").split(/[\\/]/).pop()!.toLocaleLowerCase("de");
      const t = texte.get(name);
      if (t && !(typeof e.text === "string" && e.text.trim())) { e.text = t; geaendert = true; }
    }
    return geaendert ? JSON.stringify(j) : index;
  } catch { return index; }
}
