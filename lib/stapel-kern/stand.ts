/**
 * Angefangene Stapel (2.28.115 Block D, Klaus 10.12.2026: „Später weitermachen“ in jedem Schritt, nach einem Neustart weiter).
 * Nur die Form des gemerkten Stands und reine Regeln – kein DOM, keine Speicherung (die liegt beim Anschluss, in der Akte
 * app/stapel-stand.ts). Gedacht auch für das spätere gemeinsame Werkzeug (Datei-Organizer, Private Akte): die Oberfläche liest und
 * schreibt nur diesen Stand. Ohne Importe.
 */

/** Ein gewählter Stapel. `datei` ist das Original (Blob/File), wenn es nicht schon als Eingang (`itemId`) vorliegt. */
export type StandQuelle<D = unknown> = { key: string; name: string; itemId?: string; datei?: D; source?: string };
/** Je Brief, was zum Weitermachen nötig ist: Zeilen der Texterkennung (lesbare Kopie), Scan-Zeit, Seiten im Stapel, kleines Vorschaubild. */
export type StandHerkunft = { zeilen: Array<Array<{ text: string; y: number; x?: number; w?: number; h?: number }> | null>; scan: number; seiten: number[]; bild?: string };
export type StandKarte = { titel: string; bereich: string; datum: string | null; absender: string; stimmt: boolean; geladen: boolean; vonKi?: boolean; termine: Record<string, { an: boolean; datum: string }>; dateiname?: string };

export type StapelStand<D = unknown> = {
  id: string; angelegt: string; geaendert: string;
  /** 0 Wählen · 1 Trennen · 2 Einordnen */
  schritt: 0 | 1 | 2;
  quellen: StandQuelle<D>[];
  /** Schritt Trennen: Nummer des gezeigten Stapels; fertig geplante davor mit ihren Teilen */
  k: number;
  plaene: Array<{ qKey: string; teile: number[][]; drehung?: Record<number, number> }>;
  /** Schnitte/Weglassen/Drehen am gerade gezeigten Stapel (von Hand geändert) */
  trennen?: { qKey: string; schnitte: Array<[number, string]>; weg: Array<[number, string]>; drehung: Record<number, number> } | null;
  /** Schritt Einordnen: die Briefe (Eingänge) und ihre Karten */
  ids: string[]; karten: Record<string, StandKarte>; sicherIds: string[];
  herkunft: Record<string, StandHerkunft>;
  ablage?: "akte" | "kopien";
};

/** Wie lange ein angefangener Stapel ohne Änderung bleibt (danach räumt der Anschluss ihn weg; die Briefe im Eingang bleiben). */
export const STAND_TAGE = 60;
const SCHRITT = ["Wählen", "Trennen", "Einordnen"] as const;

/** Eine Zeile für die Karte „Angefangene Stapel“: Titel (Name des ersten Stapels, +n) und Stand („3 Einordnen · 4 Briefe, 2 bestätigt“). */
export function standZeile(s: StapelStand): { titel: string; stand: string } {
  const erster = s.quellen[0]?.name?.replace(/\.pdf$/i, "") || "Stapel";
  const titel = s.quellen.length > 1 ? `${erster} +${s.quellen.length - 1}` : erster;
  const nr = `${s.schritt + 1} ${SCHRITT[s.schritt]}`;
  if (s.schritt === 2) { const n = s.ids.length, b = s.ids.filter((id) => s.karten[id]?.stimmt).length; return { titel, stand: `${nr} · ${n} ${n === 1 ? "Brief" : "Briefe"}, ${b} bestätigt` }; }
  if (s.schritt === 1) return { titel, stand: s.quellen.length > 1 ? `${nr} · Stapel ${Math.min(s.k + 1, s.quellen.length)} von ${s.quellen.length}` : nr };
  return { titel, stand: `${nr} · ${s.quellen.length} ${s.quellen.length === 1 ? "Stapel" : "Stapel"} gewählt` };
}

/** Zu alt (STAND_TAGE ohne Änderung) – nur das darf der Anschluss von selbst löschen. */
export function standAbgelaufen(s: Pick<StapelStand, "geaendert">, jetzt = new Date()): boolean { return +jetzt - +new Date(s.geaendert) > STAND_TAGE * 864e5; }

/** Zum Anzeigen: Briefe, die nicht (mehr) offen im Eingang stehen (abgelegt, gelöscht), fallen aus dem Stand; bleibt im Schritt
 *  Einordnen keiner übrig, wird er nicht gezeigt (null). Nur filtern, nie löschen: beim Start ist der Eingang evtl. noch nicht geladen. */
export function standAufraeumen<D>(s: StapelStand<D>, offen: ReadonlySet<string>): StapelStand<D> | null {
  if (s.schritt !== 2) return s.quellen.length ? s : null;
  const ids = s.ids.filter((id) => offen.has(id));
  if (!ids.length) return null;
  if (ids.length === s.ids.length) return s;
  const behalten = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([id]) => ids.includes(id)));
  return { ...s, ids, karten: behalten(s.karten), herkunft: behalten(s.herkunft), sicherIds: s.sicherIds.filter((id) => ids.includes(id)) };
}

/** Neueste zuerst. */
export function standeOrdnen<D>(liste: StapelStand<D>[]): StapelStand<D>[] { return [...liste].sort((a, b) => b.geaendert.localeCompare(a.geaendert)); }
