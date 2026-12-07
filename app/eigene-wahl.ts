// Gerätetest 03.12.2026 (Punkt 4): ein im Prüf-Fenster eingetippter neuer Lebensbereich, eine neue Dokumentenart oder ein neuer Bereich
// wird sofort angelegt – er steht in den Auswahllisten und (Lebensbereich) auf der Startseite, auch bevor eine Unterlage darin liegt.
// Gemerkt je Gerät im Speicher der App; die Zuordnung der Unterlage selbst steht wie bisher in ihrer Notiz („FaWoGa: …“).
import { eigeneBereiche, eigenenBereichMerken } from "./bereiche-eigen";
export type EigeneWahlFeld = "lifeArea" | "documentType" | "category";
const SCHLUESSEL = "familienakte-eigene-wahl-v1";
export const EIGENE_WAHL_EREIGNIS = "familienakte:eigene-wahl";
type Stand = Record<EigeneWahlFeld, string[]>;
function lesen(): Stand {
  try { const s = JSON.parse(localStorage.getItem(SCHLUESSEL) || "{}"); const l = (x: unknown) => Array.isArray(x) ? x.filter((v): v is string => typeof v === "string" && !!v.trim()).slice(0, 200) : [];
    return { lifeArea: l(s.lifeArea), documentType: l(s.documentType), category: l(s.category) }; } catch { return { lifeArea: [], documentType: [], category: [] }; }
}
// Lebensbereiche gehören seit S1 (HS 07.12.2026) zur Akte: dieselbe Liste wie die eigenen Bereiche in Bibliothek und Menü.
export function eigeneWahl(feld: EigeneWahlFeld): string[] { return feld === "lifeArea" ? eigeneBereiche() : lesen()[feld]; }
export function eigeneWahlMerken(feld: EigeneWahlFeld, name: string) {
  if (feld === "lifeArea") return eigenenBereichMerken(name);
  const clean = name.replace(/\s+/g, " ").trim().slice(0, 100); if (!clean) return;
  const s = lesen(); if (s[feld].some((v) => v.toLocaleLowerCase("de") === clean.toLocaleLowerCase("de"))) return;
  s[feld] = [...s[feld], clean];
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(s)); } catch { /* nur in dieser Sitzung */ }
  try { window.dispatchEvent(new CustomEvent(EIGENE_WAHL_EREIGNIS)); } catch { /* ohne Fenster */ }
}
/** Liste ergänzen, ohne Doppelte (Groß-/Kleinschreibung egal). */
export function mitEigenen(liste: string[], feld: EigeneWahlFeld): string[] {
  const seen = new Set(liste.map((v) => v.toLocaleLowerCase("de")));
  return [...liste, ...eigeneWahl(feld).filter((v) => { const k = v.toLocaleLowerCase("de"); if (seen.has(k)) return false; seen.add(k); return true; })];
}
