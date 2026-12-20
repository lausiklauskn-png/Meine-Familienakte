/** 0.4.48 (HS5/Klaus 20.12.2026: nach dem Update stehen in der Briefe-Liste noch Werte aus dem alten Lesen – falsche Auszahlung, Absender, Person):
 *  „Neu auswerten“ wendet die heutigen Kern-Regeln auf den GESPEICHERTEN Text an (keine neue Texterkennung) und zeigt je Feld alt → neu.
 *  Der Mensch wählt je Feld, was übernommen wird; Felder „von dir“ sind ab Werk abgewählt, aber wählbar. Auch für bestätigte Briefe:
 *  unveränderte Felder bleiben bestätigt, geänderte Felder stehen danach wieder zum Prüfen. Kern ohne Oberfläche (FA kann ihn ziehen). */
import type { Datei, Wert, Nummer } from "./typen.ts";
import type { Lernregel } from "./typen.ts";
import { siebe } from "./siebe.ts";

/** Felder, die „Neu auswerten“ vergleicht (Reihenfolge der Anzeige). */
export const NEU_FELDER = ["schriftstueck", "kategorie", "absender", "betrifft", "datum", "frist", "betrag", "nummern"] as const;
export type NeuFeld = (typeof NEU_FELDER)[number];
export const NEU_FELD_NAME: Record<NeuFeld, string> = { schriftstueck: "Art", kategorie: "Bereich", absender: "Absender", betrifft: "Person", datum: "Datum", frist: "Frist", betrag: "Betrag", nummern: "Nummern" };

export type NeuUnterschied = {
  feld: NeuFeld;
  alt: string;
  neu: string;
  /** neu ist sicher (sonst „bitte prüfen“) */
  neuSicher: boolean;
  /** der alte Wert stammt von dir (Stift, „Stimmt“, Haken) – ab Werk nicht übernehmen */
  vonDir: boolean;
  /** ab Werk angehakt */
  vorgabe: boolean;
};

const nummernText = (n?: Nummer[]) => (n || []).map((x) => `${x.art}: ${x.wert}`).join(" · ");
const wertText = (d: Datei, k: NeuFeld) => (k === "nummern" ? nummernText(d.felder.nummern) : ((d.felder as Record<string, Wert | undefined>)[k]?.wert || ""));

/** Die Datei frisch durch die Siebe (gleiche Stufe, ohne alte Felder) – nur gespeicherter Text. */
export function neuAuswertenFrisch(d: Datei, regeln: Lernregel[] = []): Datei {
  return siebe({ ...d, felder: {}, bestaetigt: {}, gehalt: undefined, fahrzeug: undefined, betraege: undefined, stufe: 1 }, Math.max(2, d.stufe), regeln);
}

/** Alt → neu je Feld; leer, wenn sich nichts ändert oder die Datei keinen Text hat. */
export function neuAuswertenVorschau(d: Datei, regeln: Lernregel[] = [], frisch?: Datei): NeuUnterschied[] {
  if (!(d.volltext || d.kopfText) || d.stufe < 2) return [];
  const f = frisch || neuAuswertenFrisch(d, regeln);
  const aus: NeuUnterschied[] = [];
  for (const k of NEU_FELDER) {
    const alt = wertText(d, k), neu = wertText(f, k);
    if (alt === neu || (!neu && k !== "nummern")) continue; // ein leerer neuer Wert löscht nie (außer falschen Nummern)
    const a = k === "nummern" ? undefined : (d.felder as Record<string, Wert | undefined>)[k];
    const vonDir = !!a && (a.quelle === "du" || (!!d.bestaetigt?.[k as "kategorie"] && a.quelle !== "ki"));
    const neuSicher = k === "nummern" ? true : (f.felder as Record<string, Wert | undefined>)[k]?.sicher !== false;
    aus.push({ feld: k, alt, neu, neuSicher, vonDir, vorgabe: !vonDir });
  }
  return aus;
}

/** Übernimmt die gewählten Felder aus der frischen Auswertung. Geänderte Felder verlieren ihre Bestätigung (wieder prüfen); der Rest bleibt. */
export function neuAuswertenAnwenden(d: Datei, felder: NeuFeld[], regeln: Lernregel[] = [], frisch?: Datei): Datei {
  if (!felder.length) return d;
  const f = frisch || neuAuswertenFrisch(d, regeln);
  const neuFelder = { ...d.felder } as Record<string, unknown>;
  let bestaetigt = d.bestaetigt ? { ...d.bestaetigt } : undefined;
  const geaendert: Array<{ feld: string; von: string; zu: string }> = [];
  for (const k of felder) {
    const von = wertText(d, k), zu = wertText(f, k);
    if (von === zu) continue;
    if (k === "nummern") { if (f.felder.nummern?.length) neuFelder.nummern = f.felder.nummern; else delete neuFelder.nummern; }
    else { const w = (f.felder as Record<string, Wert | undefined>)[k]; if (!w) continue; neuFelder[k] = { ...w, grund: `${w.grund || ""} (neu ausgewertet, vorher „${von || "leer"}“)`.trim() }; }
    if (bestaetigt && k in bestaetigt) { delete (bestaetigt as Record<string, unknown>)[k]; }
    geaendert.push({ feld: k, von, zu });
  }
  if (!geaendert.length) return d;
  if (bestaetigt && !Object.keys(bestaetigt).length) bestaetigt = undefined;
  const betragNeu = felder.includes("betrag");
  const eigen = (d.betraege || []).filter((b) => b.quelle !== "regel");
  const betraege = betragNeu ? [...eigen, ...(f.betraege || []).filter((b) => !eigen.some((e) => e.rolle === b.rolle))] : d.betraege;
  return { ...d, felder: neuFelder as Datei["felder"], bestaetigt, ...(betragNeu ? { gehalt: f.gehalt ?? d.gehalt, betraege } : {}), neuEingeordnet: geaendert };
}
