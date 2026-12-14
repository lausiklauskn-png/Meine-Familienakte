/** Lernpaare des Stapel-Werkzeugs im Gerätespeicher der App (Schlüssel aus dem Anschluss, ohne Schlüssel: nichts gemerkt).
 *  Paket 119 Punkt 10: Rückseite mit Kleingedrucktem → „anhaengen“ oder „weglassen“, je Art. */
import type { KleinArt, KleinWahl } from "./kern/index.ts";

export type KleinLern = Partial<Record<KleinArt, { wahl: KleinWahl; n: number }>>;
export function kleinLesen(schluessel?: string): KleinLern {
  if (!schluessel) return {};
  try { return JSON.parse(localStorage.getItem(schluessel) || "{}") as KleinLern; } catch { return {}; }
}
export function kleinMerken(schluessel: string | undefined, art: KleinArt, wahl: KleinWahl) {
  if (!schluessel) return;
  const l = kleinLesen(schluessel); l[art] = { wahl, n: (l[art]?.wahl === wahl ? l[art]!.n : 0) + 1 };
  try { localStorage.setItem(schluessel, JSON.stringify(l)); } catch { /* nur für diese Sitzung */ }
}
