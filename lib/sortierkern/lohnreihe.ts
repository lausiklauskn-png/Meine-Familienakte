/**
 * 0.4.48 (HS5/Klaus 20.12., Gehaltsabrechnungen 2004): die „Auszahlung“ stieg Monat für Monat (März 4.661,10 · Mai 7.536,54 · Juni 8.980,55 · Aug 11.781,89 €) –
 * gelesen war die Jahres-/kumulierte Spalte statt des Monatswerts. Plausibilität über die Abrechnungen eines Arbeitgebers: wächst der Betrag in mindestens
 * drei Abrechnungen hintereinander stetig wie eine Summe (je Monat Abstand mindestens 20 % des ersten Werts dazu, am Ende mindestens das 1,5-Fache), ist er unsicher
 * („bitte prüfen“). Von dir oder der KI gesetzte Beträge bleiben. Ohne Oberfläche, ohne Speicher. Gegenprobe-Schalter `__lohnReiheAlt`.
 */
import { centAus } from "./betraege.ts";
import { istGehaltsabrechnung } from "./gehalt.ts";
import type { Datei } from "./typen.ts";

export const LOHN_REIHE_GRUND = "Auszahlung steigt Monat für Monat wie eine Jahressumme – bitte prüfen (Jahresspalte statt Monatswert?)";
const ART = /gehalt|lohn|bez(?:ü|ue)ge|entgelt|abrechnung/i;

const monateZwischen = (a: string, b: string) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
/** Die Abrechnungen, deren Betrag wie eine Summe wächst (Pfade). */
export function lohnReiheKumuliert(dateien: readonly Datei[]): Set<string> {
  const aus = new Set<string>();
  if ((globalThis as { __lohnReiheAlt?: boolean }).__lohnReiheAlt) return aus;
  const gruppen = new Map<string, Array<{ pfad: string; datum: string; cent: number }>>();
  for (const d of dateien) {
    const f = d.felder, abs = f.absender?.wert, datum = f.datum?.wert, b = f.betrag;
    if (!abs || abs === "unbekannt" || !datum || !/^\d{4}-\d{2}/.test(datum) || !b?.wert) continue;
    if (!ART.test(f.schriftstueck?.wert || "") || !istGehaltsabrechnung(d.volltext || d.kopfText || "")) continue;
    const cent = centAus(b.wert); if (cent === null || cent <= 0) continue;
    const k = abs.toLocaleLowerCase("de").replace(/[^\p{L}\d]+/gu, " ").trim();
    gruppen.set(k, [...(gruppen.get(k) || []), { pfad: d.pfad, datum, cent }]);
  }
  for (const g of gruppen.values()) {
    if (g.length < 3) continue;
    g.sort((a, b) => a.datum.localeCompare(b.datum));
    // längste Folge, in der jeder Wert je Monat Abstand um mindestens 20 % des Anfangswerts über dem vorigen liegt (eine Jahressumme wächst um ein Monatsgehalt)
    let start = 0;
    for (let i = 1; i <= g.length; i++) {
      const monate = i < g.length ? monateZwischen(g[i - 1].datum, g[i].datum) : 0;
      const weiter = monate > 0 && (g[i].cent - g[i - 1].cent) / monate >= 0.2 * g[start].cent;
      if (weiter) continue;
      const lauf = g.slice(start, i);
      if (lauf.length >= 3 && lauf[lauf.length - 1].cent >= 1.5 * lauf[0].cent) lauf.forEach((x) => aus.add(x.pfad));
      start = i;
    }
  }
  return aus;
}

/** Markiert die Beträge solcher Abrechnungen als unsicher (nie von dir/der KI gesetzte, nie doppelt). */
export function lohnReihePruefen(dateien: Datei[]): { dateien: Datei[]; geaendert: boolean } {
  const treffer = lohnReiheKumuliert(dateien); if (!treffer.size) return { dateien, geaendert: false };
  let geaendert = false;
  const neu = dateien.map((d) => {
    const b = d.felder.betrag;
    if (!treffer.has(d.pfad) || !b || b.quelle === "du" || b.quelle === "ki" || (!b.sicher && b.grund === LOHN_REIHE_GRUND)) return d;
    geaendert = true;
    return { ...d, felder: { ...d.felder, betrag: { ...b, sicher: false, grund: LOHN_REIHE_GRUND } } };
  });
  return { dateien: neu, geaendert };
}
