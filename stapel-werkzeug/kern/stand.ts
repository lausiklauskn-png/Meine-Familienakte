/**
 * Angefangene Stapel („Später weitermachen“ in jedem Schritt, nach einem Neustart weiter).
 * Nur die Form des gemerkten Stands und reine Regeln – kein DOM, keine Speicherung (die liegt beim Anschluss der App).
 * Die Oberfläche liest und schreibt nur diesen Stand. Ohne Importe.
 *
 * Fassungen: 1 = Form bis zum eigenen Paket (Kennungen und Karten oben); 2 = Teile in `briefe`, alles nur fürs Einordnen unter
 * `einordnen` (fehlt im Modus „organizer“); 3 = dazu der Zusammenführen-Container (`zusammen`). `standLesen` hebt jeden gemerkten
 * Stand auf die aktuelle Fassung – ohne diese Weiche gingen Briefe und Karten eines alten Stands verloren.
 */

/** Ein gewählter Stapel. `datei` ist das Original (Blob/File), wenn es nicht schon bei der App liegt (`itemId`). */
export type StandQuelle<D = unknown> = { key: string; name: string; itemId?: string; datei?: D; source?: string };
/** Je Brief, was zum Weitermachen nötig ist: Zeilen der Texterkennung (lesbare Kopie), Scan-Zeit, Seiten im Stapel, kleines Vorschaubild. */
export type StandHerkunft = { zeilen: Array<Array<{ text: string; y: number; x?: number; w?: number; h?: number }> | null>; scan: number; seiten: number[]; bild?: string };
export type StandKarte = { titel: string; bereich: string; datum: string | null; absender: string; stimmt: boolean; geladen: boolean; vonKi?: boolean; termine: Record<string, { an: boolean; datum: string }>; dateiname?: string };
export type StandEinordnen = { karten: Record<string, StandKarte>; sicher: string[]; ablage?: "akte" | "kopien" };

/** Zusammenführen-Container: Seiten in Reihenfolge, und was schon zusammengeführt aus Stapeln entnommen ist (fällt dort weg). */
export type StandZusammen = { eintraege: Array<{ id: string; qKey: string; seite: number; name: string; drehung?: number }>; entnommen: Record<string, number[]> };

export const STAND_FASSUNG = 3;
export type StapelStand<D = unknown> = {
  fassung: typeof STAND_FASSUNG;
  id: string; angelegt: string; geaendert: string;
  /** 0 Wählen · 1 Trennen · 2 Einordnen */
  schritt: 0 | 1 | 2;
  quellen: StandQuelle<D>[];
  /** Schritt Trennen: Nummer des gezeigten Stapels; fertig geplante davor mit ihren Teilen */
  k: number;
  plaene: Array<{ qKey: string; teile: number[][]; drehung?: Record<number, number> }>;
  /** Schnitte/Weglassen/Drehen am gerade gezeigten Stapel (von Hand geändert) */
  trennen?: { qKey: string; schnitte: Array<[number, string]>; weg: Array<[number, string]>; drehung: Record<number, number> } | null;
  /** Die an die App übergebenen Teile (ihre Kennungen) */
  briefe: string[];
  herkunft: Record<string, StandHerkunft>;
  /** Nur Modus „akte“: Karten, mit Trennblatt getrennte Teile, Ablage */
  einordnen?: StandEinordnen;
  /** Zusammenführen-Container (ab Fassung 3) */
  zusammen?: StandZusammen;
};
/** Fassung 1 (bis 2.28.115): wie sie noch in den Speichern liegt. */
export type StapelStandF1<D = unknown> = Omit<StapelStand<D>, "fassung" | "briefe" | "einordnen" | "zusammen"> & { fassung?: undefined | 1; ids: string[]; karten: Record<string, StandKarte>; sicherIds: string[]; ablage?: "akte" | "kopien" };

/** Fassungs-Weiche: jeden gemerkten Stand (Fassung 1 oder 2) in die aktuelle Form; Unbrauchbares → null. Nichts geht verloren. */
export function standLesen<D>(roh: unknown): StapelStand<D> | null {
  if (!roh || typeof roh !== "object") return null;
  const s = roh as Partial<StapelStand<D>> & Partial<StapelStandF1<D>>;
  if (typeof s.id !== "string" || !Array.isArray(s.quellen)) return null;
  const zusammen = (z: unknown): StandZusammen => { const x = (z || {}) as Partial<StandZusammen>; return { eintraege: Array.isArray(x.eintraege) ? x.eintraege : [], entnommen: x.entnommen || {} }; };
  // Fassung 2 → 3: nur der Container kommt dazu (leer)
  if (s.fassung === STAND_FASSUNG || (s.fassung as unknown) === 2) return { ...(s as StapelStand<D>), fassung: STAND_FASSUNG, briefe: Array.isArray(s.briefe) ? s.briefe : [], herkunft: s.herkunft || {}, zusammen: zusammen(s.zusammen) };
  if (s.fassung !== undefined && s.fassung !== 1) return null; // neuere Fassung als dieses Werkzeug: nicht anfassen
  const { ids, karten, sicherIds, ablage, fassung: _f, ...rest } = s as StapelStandF1<D>; void _f;
  return { ...rest, fassung: STAND_FASSUNG, plaene: rest.plaene || [], k: rest.k || 0, briefe: ids || [], herkunft: rest.herkunft || {},
    einordnen: { karten: karten || {}, sicher: sicherIds || [], ...(ablage ? { ablage } : {}) }, zusammen: zusammen(null) } as StapelStand<D>;
}

/** Wie lange ein angefangener Stapel ohne Änderung bleibt (danach räumt der Anschluss ihn weg; die übergebenen Teile bleiben bei der App). */
export const STAND_TAGE = 60;
const SCHRITT = ["Wählen", "Trennen", "Einordnen"] as const;

/** Eine Zeile für die Karte „Angefangene Stapel“: Titel (Name des ersten Stapels, +n) und Stand („3 Einordnen · 4 Briefe, 2 bestätigt“). */
export function standZeile(s: StapelStand): { titel: string; stand: string } {
  const erster = s.quellen[0]?.name?.replace(/\.pdf$/i, "") || "Stapel";
  const titel = s.quellen.length > 1 ? `${erster} +${s.quellen.length - 1}` : erster;
  const nr = `${s.schritt + 1} ${SCHRITT[s.schritt]}`;
  if (s.schritt === 2) { const n = s.briefe.length, b = s.briefe.filter((id) => s.einordnen?.karten[id]?.stimmt).length; return { titel, stand: `${nr} · ${n} ${n === 1 ? "Brief" : "Briefe"}, ${b} bestätigt` }; }
  if (s.schritt === 1) return { titel, stand: s.quellen.length > 1 ? `${nr} · Stapel ${Math.min(s.k + 1, s.quellen.length)} von ${s.quellen.length}` : nr };
  return { titel, stand: `${nr} · ${s.quellen.length} ${s.quellen.length === 1 ? "Stapel" : "Stapel"} gewählt` };
}

/** Zu alt (STAND_TAGE ohne Änderung) – nur das darf der Anschluss von selbst löschen. */
export function standAbgelaufen(s: Pick<StapelStand, "geaendert">, jetzt = new Date()): boolean { return +jetzt - +new Date(s.geaendert) > STAND_TAGE * 864e5; }

/** Zum Anzeigen: Briefe, die bei der App nicht (mehr) offen sind (abgelegt, gelöscht), fallen aus dem Stand; bleibt im Schritt
 *  Einordnen keiner übrig, wird er nicht gezeigt (null). Nur filtern, nie löschen: beim Start hat die App ihre Liste evtl. noch nicht geladen. */
export function standAufraeumen<D>(s: StapelStand<D>, offen: ReadonlySet<string>): StapelStand<D> | null {
  if (s.schritt !== 2) return s.quellen.length ? s : null;
  const ids = s.briefe.filter((id) => offen.has(id));
  if (!ids.length) return null;
  if (ids.length === s.briefe.length) return s;
  const behalten = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([id]) => ids.includes(id)));
  return { ...s, briefe: ids, herkunft: behalten(s.herkunft), ...(s.einordnen ? { einordnen: { ...s.einordnen, karten: behalten(s.einordnen.karten), sicher: s.einordnen.sicher.filter((id) => ids.includes(id)) } } : {}) };
}

/** Neueste zuerst. */
export function standeOrdnen<D>(liste: StapelStand<D>[]): StapelStand<D>[] { return [...liste].sort((a, b) => b.geaendert.localeCompare(a.geaendert)); }
