/**
 * 2.28.131 (Klaus 20.12.2026 über HS5): Zahlendreher-Warnung beim Eintragen im Steckbrief. Steuer-ID, Sozialversicherungs-/Rentenversicherungsnummer
 * und IBAN haben eine Prüfziffer – passt sie nicht, ist meist eine Ziffer vertauscht oder vertippt. Nur Hinweis, gespeichert wird trotzdem.
 * Die Prüfungen selbst kommen aus `stapel-werkzeug/kern/stammdaten.ts` (dieselben wie beim Lesen). Rein, ohne Oberfläche. Nennt nie die Nummer.
 */
import { nummerGueltig, type StammArt } from "../stapel-werkzeug/kern/stammdaten.ts";

const WORT: Record<StammArt, string> = { iban: "IBAN", steuerid: "Steuer-ID", svnr: "Sozialversicherungsnummer" };

/** Welche Prüfung passt zu Bezeichnung + Wert? IBAN auch am Wert erkannt (zwei Buchstaben, zwei Ziffern). */
export function nummerArt(bezeichnung: string, wert: string): StammArt | null {
  const b = bezeichnung.toLocaleLowerCase("de"), w = wert.replace(/[\s.-]/g, "").toUpperCase();
  if (/steuer-?id|identifikationsnummer|\bidnr\b|\btin\b/.test(b)) return "steuerid";
  if (/sozialversicherung|rentenversicherung|sv-?nr|\brvnr\b/.test(b)) return "svnr";
  if (/\biban\b|konto/.test(b) || /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(w)) return "iban";
  return null;
}

/** Warnsatz oder null. Erst ab einer vollständig wirkenden Länge (sonst warnt es mitten im Tippen). */
export function zahlendreherWarnung(bezeichnung: string, wert: string): string | null {
  const art = nummerArt(bezeichnung, wert); if (!art) return null;
  const w = wert.replace(/[\s.-]/g, "");
  const voll = art === "steuerid" ? w.length >= 11 : art === "svnr" ? w.length >= 12 : w.length >= 15;
  if (!voll || nummerGueltig(art, w)) return null;
  return `${WORT[art]}: Prüfziffer passt nicht – Zahlendreher? Bitte mit dem Ausweis bzw. Schreiben vergleichen.`;
}
