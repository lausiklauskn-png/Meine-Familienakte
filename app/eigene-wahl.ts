// Gerätetest 03.12.2026 (Punkt 4): ein im Prüf-Fenster eingetippter neuer Lebensbereich, eine neue Dokumentenart oder ein neuer Bereich
// wird sofort angelegt – er steht in den Auswahllisten und (Lebensbereich) auf der Startseite, auch bevor eine Unterlage darin liegt.
// Gemerkt je Gerät im Speicher der App; die Zuordnung der Unterlage selbst steht wie bisher in ihrer Notiz („FaWoGa: …“).
export type EigeneWahlFeld = "lifeArea" | "documentType" | "category";
const SCHLUESSEL = "familienakte-eigene-wahl-v1";
export const EIGENE_WAHL_EREIGNIS = "familienakte:eigene-wahl";
type Stand = Record<EigeneWahlFeld, string[]>;
function lesen(): Stand {
  try { const s = JSON.parse(localStorage.getItem(SCHLUESSEL) || "{}"); const l = (x: unknown) => Array.isArray(x) ? x.filter((v): v is string => typeof v === "string" && !!v.trim()).slice(0, 200) : [];
    return { lifeArea: l(s.lifeArea), documentType: l(s.documentType), category: l(s.category) }; } catch { return { lifeArea: [], documentType: [], category: [] }; }
}
export function eigeneWahl(feld: EigeneWahlFeld): string[] { return lesen()[feld]; }
export function eigeneWahlMerken(feld: EigeneWahlFeld, name: string) {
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
/** Eigenen Eintrag wieder entfernen (Plan HS 07.12.2026, S1 Teil B: eigener Bereich entfernt – die Unterlagen bleiben). */
export function eigeneWahlEntfernen(feld: EigeneWahlFeld, name: string) {
  const s = lesen(); const k = name.toLocaleLowerCase("de");
  s[feld] = s[feld].filter((v) => v.toLocaleLowerCase("de") !== k);
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(s)); } catch { /* nur in dieser Sitzung */ }
  try { window.dispatchEvent(new CustomEvent(EIGENE_WAHL_EREIGNIS)); } catch { /* ohne Fenster */ }
}
