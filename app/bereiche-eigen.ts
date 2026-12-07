// Eigene Lebensbereiche und Unterpunkte (Plan HS 07.12.2026, S1 Teil B, Klaus „passt“). Eigene Bereiche sind dieselbe Liste wie die
// im Prüf-Fenster eingetippten Lebensbereiche (app/eigene-wahl.ts, Feld lifeArea) – ein neuer Bereich aus dem Datei-Organizer oder der
// KI bleibt damit ein eigener Lebensbereich wie bisher, und ein hier angelegter steht dort zur Wahl. Unterpunkte sind gespeicherte
// Filter je Bereich. Beides je Gerät im Speicher der App; die Zuordnung einer Unterlage steht wie bisher in ihrer Notiz.
import { useEffect, useState } from "react";
import { EIGENE_WAHL_EREIGNIS, eigeneWahl, eigeneWahlEntfernen, eigeneWahlMerken } from "./eigene-wahl";
import { unterpunktEntfernen, unterpunktSetzen, type Unterpunkt, type Unterpunkte } from "../lib/bibliothek-regal";

const SCHLUESSEL = "familienakte-unterpunkte-v1";
export const BEREICHE_EREIGNIS = "familienakte:bereiche-eigen";

export function unterpunkteLesen(): Unterpunkte {
  try {
    const roh = JSON.parse(localStorage.getItem(SCHLUESSEL) || "{}") as Record<string, unknown>;
    const aus: Unterpunkte = {};
    for (const [bereich, liste] of Object.entries(roh)) if (Array.isArray(liste)) {
      const gut = liste.filter((u): u is Unterpunkt => !!u && typeof (u as Unterpunkt).id === "string" && typeof (u as Unterpunkt).name === "string" && typeof (u as Unterpunkt).suche === "string").slice(0, 50);
      if (gut.length) aus[bereich] = gut;
    }
    return aus;
  } catch { return {}; }
}
function schreiben(u: Unterpunkte) {
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(u)); } catch { /* nur in dieser Sitzung */ }
  try { window.dispatchEvent(new CustomEvent(BEREICHE_EREIGNIS)); } catch { /* ohne Fenster */ }
}
/** Gibt einen Fehlertext zurück oder null. */
export function unterpunktSpeichern(bereich: string, u: Omit<Unterpunkt, "id"> & { id?: string }): string | null {
  const neu = unterpunktSetzen(unterpunkteLesen(), bereich, u, () => `up-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`);
  if (typeof neu === "string") return neu;
  schreiben(neu); return null;
}
export function unterpunktLoeschen(bereich: string, id: string) { schreiben(unterpunktEntfernen(unterpunkteLesen(), bereich, id)); }

export const eigeneBereiche = () => eigeneWahl("lifeArea");
/** Neuer eigener Lebensbereich (gleiche Liste wie im Prüf-Fenster). Gibt einen Fehlertext zurück oder null. */
export function eigenenBereichAnlegen(name: string, vorhanden: string[]): string | null {
  const clean = name.replace(/\s+/g, " ").trim().slice(0, 100);
  if (!clean) return "Bitte einen Namen eingeben.";
  if (vorhanden.some((v) => v.toLocaleLowerCase("de") === clean.toLocaleLowerCase("de"))) return `„${clean}“ gibt es schon.`;
  eigeneWahlMerken("lifeArea", clean);
  try { window.dispatchEvent(new CustomEvent(BEREICHE_EREIGNIS)); } catch { /* ohne Fenster */ }
  return null;
}
/** Eigenen Bereich entfernen: nur der Name und seine Unterpunkte gehen; die Unterlagen bleiben und stehen danach unter „Ohne Bereich“. */
export function eigenenBereichEntfernen(name: string) {
  eigeneWahlEntfernen("lifeArea", name);
  const u = unterpunkteLesen(); delete u[name]; schreiben(u);
}

/** Eigene Bereiche und Unterpunkte, neu gelesen bei jeder Änderung (auch aus dem Prüf-Fenster). */
export function useEigeneBereiche() {
  const lies = () => ({ eigene: eigeneBereiche(), unterpunkte: unterpunkteLesen() });
  const [stand, setStand] = useState(lies);
  useEffect(() => {
    const neu = () => setStand(lies());
    window.addEventListener(BEREICHE_EREIGNIS, neu); window.addEventListener(EIGENE_WAHL_EREIGNIS, neu); window.addEventListener("storage", neu);
    return () => { window.removeEventListener(BEREICHE_EREIGNIS, neu); window.removeEventListener(EIGENE_WAHL_EREIGNIS, neu); window.removeEventListener("storage", neu); };
  }, []);
  return stand;
}
