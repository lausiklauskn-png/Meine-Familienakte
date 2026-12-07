/**
 * Startkasten „Neue Unterlagen“ (Plan HS „vereinfachen“ 07.12.2026, B2; Sitzung S2). Ohne Importe.
 *
 * Gezählt wird, was noch auf den Nutzer wartet:
 *  - Eingang: wartende Eingänge (nicht übernommen, nicht verworfen) und neue Dateien im Eingangsordner,
 *  - Pro-Tresor: noch nicht abgeholte Übergaben anderer Pro-Apps (Datei-Organizer, Private Brain Pro) – `null`, wenn der Tresor
 *    nicht offen ist (dann wird nichts geraten),
 *  - erkannte Fristen: aus Unterlagen gelesene Fristen, die noch nicht bestätigt sind.
 *
 * Anschluss für Sitzung S4 („Fristen sicher“, PR #317): eine aus einer Unterlage erkannte, noch nicht bestätigte Frist ist eine offene
 * deadline/task mit `data.fristPruefung.stand === "erkannt"` (S4: `fristenZuBestaetigen` in lib/fristen-sicher.ts). Diese Hilfsfunktion
 * liest dieselbe Regel, bis beim Zusammenführen auf S4s Funktion umgestellt wird.
 */

export type NeueUnterlagenZahl = { eingang: number; tresor: number | null; fristen: number; gesamt: number };

type EingangEintrag = { status?: string; savedDocumentId?: string | null; dasselbe?: boolean };
type Datensatz = { recordType: string; status: string; data: unknown };

/** Gleiche Regel wie `eingangPruefbar` (lib/pro-begleitdatei.ts): wartet, solange nicht übernommen oder verworfen. */
export function eingangWartet(item: EingangEintrag | null | undefined): boolean {
  return !!item && !!item.status && item.status !== "Übernommen" && item.status !== "Nicht übernommen" && !item.savedDocumentId && !item.dasselbe;
}

export function istUnbestaetigteFrist(r: Datensatz): boolean {
  if (!["deadline", "task"].includes(r.recordType) || ["erledigt", "archiviert", "zurückgestellt"].includes(r.status)) return false;
  return ((r.data || {}) as { fristPruefung?: { stand?: unknown } }).fristPruefung?.stand === "erkannt";
}

export function neueUnterlagenZaehlen(input: { eingang: EingangEintrag[]; ordnerDateien?: number; tresorUebergaben?: number | null; records?: Datensatz[] }): NeueUnterlagenZahl {
  const eingang = input.eingang.filter(eingangWartet).length + Math.max(0, input.ordnerDateien || 0);
  const tresor = typeof input.tresorUebergaben === "number" && input.tresorUebergaben >= 0 ? input.tresorUebergaben : null;
  const fristen = (input.records || []).filter(istUnbestaetigteFrist).length;
  return { eingang, tresor, fristen, gesamt: eingang + (tresor || 0) + fristen };
}

/** Kurze Zeile unter der Zahl, z. B. „3 im Eingang · 2 im Pro-Tresor · 1 Frist prüfen“. */
export function neueUnterlagenText(z: NeueUnterlagenZahl): string {
  const teile: string[] = [];
  if (z.eingang) teile.push(`${z.eingang} im Eingang`);
  if (z.tresor) teile.push(`${z.tresor} im Pro-Tresor`);
  if (z.fristen) teile.push(`${z.fristen} Frist${z.fristen === 1 ? "" : "en"} prüfen`);
  return teile.length ? teile.join(" · ") : "nichts wartet";
}

/**
 * „Neu seit dem letzten Besuch“ (ersetzt die Seite „Was gibt’s Neues?“, A4): Grenze = Zeitpunkt des vorigen Besuchs der App.
 * Beim ersten Besuch ohne Merker: die letzten 7 Tage.
 */
export function besuchGrenze(gemerkt: string | null, jetzt: Date): string {
  const t = gemerkt ? Date.parse(gemerkt) : NaN;
  if (Number.isFinite(t) && t <= jetzt.getTime()) return new Date(t).toISOString();
  return new Date(jetzt.getTime() - 7 * 86400000).toISOString();
}

export function neuSeit<T extends { occurredAt: string; sourceType: string }>(items: T[], grenze: string): T[] {
  return items.filter((i) => i.sourceType !== "version" && i.occurredAt > grenze).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
}
