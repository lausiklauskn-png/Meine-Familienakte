// Bank zur Bankleitzahl aus dem Verzeichnis der Deutschen Bundesbank (lib/blz-daten.ts, erzeugt von tools/blz-nachziehen.mjs; Herkunft lib/blz-herkunft.json).
// Kern (FA/PA ziehen nach). Nur BLZ, Bezeichnung, BIC – keine Adressen.
import { BLZ_DATEN } from "./blz-daten.ts";

export type BankEintrag = { blz: string; name: string; bic: string; eindeutig: boolean };
let tabelle: Map<string, BankEintrag> | null = null;

/** Bank zur BLZ (8 Ziffern, Leerzeichen erlaubt); `eindeutig` = die BLZ gehört zu genau einer Bezeichnung. null = unbekannt. */
export function bankAusBlz(blz: string): BankEintrag | null {
  const b = (blz || "").replace(/\s/g, "");
  if (!/^\d{8}$/.test(b)) return null;
  if (!tabelle) {
    tabelle = new Map();
    for (const z of BLZ_DATEN.split("\n")) { const [k, name, bic] = z.split("|"); tabelle.set(k, { blz: k, name, bic, eindeutig: !!name }); }
  }
  return tabelle.get(b) || null;
}
/** „37050198“ → „370 501 98“ (Schreibweise der Bundesbank). */
export const blzSchreibweise = (b: string) => `${b.slice(0, 3)} ${b.slice(3, 6)} ${b.slice(6)}`;
