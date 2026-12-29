// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/code.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Haushaltsbuch: der Prüfcode (QR) auf Kassenbons nach der Kassensicherungsverordnung (DSFinV-K, „V0;…“). Er nennt den bezahlten Betrag und ob bar oder unbar –
 *  genauer als jede Texterkennung. Gelesen werden nur Betrag, Zahlart und Tag; Kassennummer und Unterschrift werden nicht gemerkt. Rein. */
import type { Bon, Zahlart } from "./bon.ts";
export type Code = { cent: number; zahlart: Zahlart; tag: string | null };
export function codeLesen(t: string): Code | null {
  const f = String(t || "").split(";"); if (f[0] !== "V0" || f.length < 8 || !/^Kassenbeleg-V1$/i.test(f[2])) return null;
  const d = f[3].split("^"); if (d.length < 3 || !/^Beleg/i.test(d[0])) return null;
  let bar = 0, unbar = 0; for (const z of d[2].split("_")) { const m = /^(-?\d+(?:\.\d{1,2})?):(Bar|Unbar)(?::([A-Z]{3}))?$/i.exec(z); if (!m || (m[3] && m[3].toUpperCase() !== "EUR")) return null; const c = Math.round(Number(m[1]) * 100); if (/^bar$/i.test(m[2])) bar += c; else unbar += c; }
  if (!bar && !unbar) return null; const zeit = new Date(f[6]), gut = !Number.isNaN(zeit.getTime()) && zeit.getFullYear() >= 2020, zwei = (n: number) => String(n).padStart(2, "0");
  return { cent: bar + unbar, zahlart: bar && unbar ? "gemischt" : bar ? "bar" : "karte", tag: gut ? `${zeit.getFullYear()}-${zwei(zeit.getMonth() + 1)}-${zwei(zeit.getDate())}` : null };
}
/** Der Code sagt, was bezahlt wurde. Steht auf dem Bon lesbar etwas anderes, bleibt es eine Frage. */
export function bonMitCode(b: Bon, c: Code, heute: string): Bon {
  const tag = c.tag && c.tag <= heute ? c.tag : b.tag, anders = b.summeSicher && b.cent !== null && b.cent !== Math.abs(c.cent);
  return { ...b, istBon: true, cent: Math.abs(c.cent), summeSicher: !anders, zahlart: c.zahlart, tag, rueckgabe: b.rueckgabe || c.cent < 0, grund: anders ? "Bon und Prüfcode nennen verschiedene Beträge" : "" };
}
