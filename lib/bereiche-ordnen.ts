// Lebensbereiche der Startseite ordnen (Plan 02.12.2026 Punkt 5, Vorbild Private Akte `bereicheOrdnen`, P20b). Rein, ohne DOM.
export type BereichSort = "az" | "frist" | "meiste" | "zuletzt" | "eigene";
export const BEREICHE_SORT: Array<[BereichSort, string]> = [["az", "A–Z"], ["frist", "Nächste Frist"], ["meiste", "Meiste Unterlagen"], ["zuletzt", "Zuletzt abgelegt"], ["eigene", "Eigene Reihenfolge"]];
export const istBereichSort = (x: unknown): x is BereichSort => BEREICHE_SORT.some(([k]) => k === x);
export type Bereich = { key: string; titel: string; zahl: number | null; frist?: string | null; zuletzt?: string | null };
export function bereicheOrdnen<T extends Bereich>(liste: T[], art: BereichSort, eigene: string[] = []): T[] {
  const name = (a: T, b: T) => a.titel.localeCompare(b.titel, "de");
  const l = liste.slice();
  if (art === "meiste") return l.sort((a, b) => (b.zahl ?? 0) - (a.zahl ?? 0) || name(a, b));
  if (art === "zuletzt") return l.sort((a, b) => String(b.zuletzt || "").localeCompare(String(a.zuletzt || "")) || name(a, b));
  if (art === "frist") return l.sort((a, b) => String(a.frist || "9999").localeCompare(String(b.frist || "9999")) || name(a, b));
  if (art === "eigene") { const pos = (b: T) => { const i = eigene.indexOf(b.key); return i < 0 ? 1e6 : i; }; return l.sort((a, b) => pos(a) - pos(b) || name(a, b)); }
  return l.sort(name);
}
