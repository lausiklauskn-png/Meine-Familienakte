// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/firma.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Privat oder Firma (0.9.80, Klaus 29.12.2026: „Wer das nicht einschaltet in den Einstellungen, bekommt es gar nicht zu sehen“). Am Artikel steht `f`: 1 von Hand, 2 weil es beim letzten Mal so war. Ohne `f` ist er privat.
 *  Hat eine Ausgabe keine Artikel, trägt sie `firma` selbst. Rein; der Betrag der Buchung ändert sich dadurch nie. */
import { artikelName, artikelSchluessel, type Artikel } from "./artikel.ts";
type Ausgabe = { cent: number; artikel?: Artikel[]; firma?: boolean };
/** Firmenteil einer Ausgabe in Cent (positiv). Sind alle Artikel Firma, ist es der ganze Betrag; sonst zählt nur, was angehakt ist – nicht Gelesenes bleibt privat. */
export function firmaCent(b: Ausgabe): number {
  const ganz = -b.cent, l = b.artikel || []; if (ganz <= 0) return 0; if (!l.length) return b.firma ? ganz : 0;
  if (l.every((x) => x.f)) return ganz; return Math.max(0, Math.min(ganz, l.reduce((s, x) => s + (x.f ? x.c : 0), 0)));
}
export const AN = "an", ware = (n: string) => `w:${artikelSchluessel(n)}`;
/** Neue Artikel so setzen wie beim letzten Mal. Schon Entschiedenes bleibt. */
export const gelernteFirma = (l: Artikel[], firma: Record<string, string>, namen: Record<string, string>): Artikel[] => (firma[AN] === "1" ? l.map((x) => (x.f === undefined && firma[ware(artikelName(x.n, namen))] === "1" ? { ...x, f: 2 as const } : x)) : l);
