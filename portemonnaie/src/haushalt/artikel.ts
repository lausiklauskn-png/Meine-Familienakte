// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/artikel.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Haushaltsbuch: was steht auf dem Bon? Gelesen wird mit dem Bon-Leser aus Mein Rezeptbuch (Klon, unverändert), hier nur auf Cent gerechnet und gegen die Endsumme
 *  geprüft. Geht es nicht auf, steht der Rest als „nicht gelesen“ da – nie wird etwas dazuerfunden. Rein, ohne KI. */
import { leseBon } from "../../klone/rezeptbuch/kern/import/bon.mjs";
/** n Name, a Anzahl, c Betrag der Zeile in Cent, m/e Menge und Einheit je Stück (oder das Gewicht), x kein Artikel (Pfand, Tüte, Rabatt) */
export type Artikel = { n: string; a: number; c: number; m?: number; e?: string; x?: 1 };
const MAX = 200;
export function artikelLesen(text: string): Artikel[] {
  const { posten } = leseBon(String(text || "").slice(0, 20000)) as { posten: Array<{ name: string; menge: number | null; einheit: string | null; preis: number; anzahl: number; nebenbei?: boolean }> };
  return posten.filter((p) => p.preis != null && Number.isFinite(p.preis)).slice(0, MAX).map((p) => ({ n: String(p.name || "Ohne Namen").slice(0, 80), a: p.anzahl > 0 && p.anzahl < 1000 ? p.anzahl : 1, c: Math.round(p.preis * 100),
    ...(p.menge ? { m: p.menge, e: p.einheit || "" } : {}), ...(p.nebenbei ? { x: 1 as const } : {}) }));
}
/** Was von der Endsumme (positiv) keine Zeile erklärt. 0 = alles gelesen. */
export const artikelRest = (l: Artikel[], cent: number) => Math.abs(cent) - l.reduce((s, x) => s + x.c, 0);
/** Gleiche Ware, andere Schreibweise: „MILCH 3,5%“ und „Milch 3,5 %“. */
export const artikelSchluessel = (n: string) => n.toLocaleLowerCase("de").normalize("NFC").replace(/[^\p{L}\p{N}%]+/gu, " ").replace(/\s+%/g, "%").trim();
/** So heißt es in der Liste: der Name, den der Nutzer vergeben hat, sonst der vom Bon. */
export const artikelName = (n: string, namen: Record<string, string>) => { const k = artikelSchluessel(n); return Object.prototype.hasOwnProperty.call(namen, k) ? namen[k] : n; };
export type Kauf = { buchung: string; nr: number; am: string; laden: string; a: number; c: number; m?: number; e?: string };
export type Ware = { k: string; name: string; a: number; c: number; kaeufe: Kauf[] };
type Quelle = { id: string; am: string; cent: number; titel: string; gegen: string; artikel?: Artikel[] };
/** Einkäufe zusammengezählt, je Ware einmal. `drin` wählt die Buchungen (Monat). Pfand und Tüten stehen extra. */
export function waren(buchungen: Quelle[], namen: Record<string, string>, drin: (b: Quelle) => boolean) {
  const je = new Map<string, Ware>(); let ohne = 0, rest = 0, neben = 0, bons = 0;
  for (const b of buchungen) { if (b.cent >= 0 || !drin(b)) continue;
    if (!b.artikel?.length) { ohne += -b.cent; continue; }
    bons++; rest += artikelRest(b.artikel, b.cent);
    b.artikel.forEach((x, nr) => { if (x.x) { neben += x.c; return; }
      const name = artikelName(x.n, namen), k = artikelSchluessel(name) || name, w = je.get(k) || { k, name, a: 0, c: 0, kaeufe: [] }; je.set(k, w);
      w.a += x.e === "g" && x.a === 1 ? 1 : x.a; w.c += x.c; w.kaeufe.push({ buchung: b.id, nr, am: b.am, laden: b.gegen || b.titel, a: x.a, c: x.c, m: x.m, e: x.e }); });
  }
  for (const w of je.values()) w.kaeufe.sort((p, q) => q.am.localeCompare(p.am));
  return { waren: [...je.values()], bons, /** Ausgaben ganz ohne Artikel */ ohne, /** auf Bons nicht gelesen */ rest, neben };
}
/** „1,19 €“ je Stück, „2,99 €“ je Kilo: damit lassen sich Einkäufe vergleichen. */
export function stueckpreis(x: Pick<Kauf, "a" | "c" | "m" | "e">): { cent: number; je: string } | null {
  if (x.e === "g" && x.m && x.a === 1 && x.m >= 20) return { cent: Math.round(x.c / x.m * 1000), je: "kg" };
  return x.a > 0 ? { cent: Math.round(x.c / x.a), je: "Stück" } : null;
}
