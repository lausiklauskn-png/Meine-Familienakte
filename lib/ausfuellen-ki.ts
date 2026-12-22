/** Formularfelder mit einer KI benennen: was hinausgeht, läuft durch dieselbe Maske wie alle anderen KI-Wege (lib/maske.ts).
 *  2.28.136: vorher die ältere Fassung (`anonymisieren`) – Name in Großbuchstaben, Steuer-ID und Geburtsdatum konnten lesbar bleiben.
 *  Verdeckt werden Seitentexte und Beschriftungen; der feste Rahmen des Auftrags bleibt lesbar. Kein Netz, kein DOM. */
import { kiFelderAuftrag, type KiKandidat } from "./ausfuellen.ts";
import { anonymisieren, type Pseudonymisierer } from "./ki-auftrag.ts";
import { sicherKuerzen } from "../stapel-werkzeug/kern/kuerzen.ts";
import { leckSuchen, maskieren, unverdecktZeichen, type MaskeProfil } from "./maske.ts";

const ohneMarke = (t: string) => t.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, "");

export function kiFelderVerdeckt(p: Pseudonymisierer, kandidaten: KiKandidat[], seiten: string[], profil: MaskeProfil): { text: string; map: Record<string, string>; leck: string | null } {
  if ((globalThis as { __ausfuellenMaskeAlt?: boolean }).__ausfuellenMaskeAlt) return anonymisieren(p, kiFelderAuftrag(kandidaten, seiten), profil.personen, {}, true); // Gegenprobe
  let map: Record<string, string> = {}, leck: string | null = null;
  const teil = (t: string) => { if (!t.trim()) return t; const r = maskieren(p, t, profil, map); map = r.map; leck ??= r.leck ?? (r.schonPseudonymisiert ? "nicht verdeckt" : null); return ohneMarke(r.text); };
  let texte = seiten.map((t) => teil(sicherKuerzen(t, 4000))), kand = kandidaten.map((k) => (k.text ? { ...k, text: teil(k.text) } : k));
  // Was eine spätere Stelle als Namen zeigt, gilt auch für die früheren.
  texte = texte.map((t, i) => (leckSuchen(t, map) ? teil(sicherKuerzen(seiten[i], 4000)) : t));
  kand = kand.map((k, i) => (k.text && leckSuchen(k.text, map) ? { ...k, text: teil(kandidaten[i].text!) } : k));
  const text = kiFelderAuftrag(kand, texte);
  return { text, map, leck: leck ?? unverdecktZeichen(text) };
}
