// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/monat.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Monat übergeben (0.9.80, Klaus 29.12.2026: „bis Monatsende wird es dann übergeben an die Familienakte oder an BookLedgerPro“). Rein: was in den Dateien steht. Format mit HS-NEU abgestimmt.
 *  Trennung an: `portemonnaie-firma` (nur der Firmenteil, keine Kontostände). Trennung aus: die Monatsdatei Fassung 1, dazu je Posten `gid` und `belegDatei`. */
import type { Artikel } from "./artikel.ts";
export const FIRMA_ART = "portemonnaie-firma";
export type BelegDatei = { sha256: string; name: string };
export type SteuerTeil = { satz: number; bruttoCent: number };
export type FirmaPosten = { gid: string; datum: string; cent: number; gesamtCent: number; text: string; wo: "bargeld" | "bank"; beleg?: BelegDatei; steuer?: SteuerTeil[] };
export const firmaDateiName = (monat: string) => `portemonnaie-firma-${monat}.json`;
export const firmaDatei = (monat: string, posten: FirmaPosten[], erstellt = new Date().toISOString()) => ({ art: FIRMA_ART, fassung: 1, quelle: "private-akte", monat, erstellt, summeCent: posten.reduce((s, p) => s + p.cent, 0), posten: [...posten].sort((a, b) => a.datum.localeCompare(b.datum)) });

const BETRAG = /-?\d{1,3}(?:\.\d{3})+,\d{2}(?!\d)|-?\d+[.,]\d{2}(?!\d)/g, cent = (t: string) => Math.round(parseFloat(/,\d{2}$/.test(t) ? t.replace(/\./g, "").replace(",", ".") : t) * 100);
const SATZ = /(?:(?:^|\s)([A-D1-4])\s*[=:)]?\s*)?(?:^|[^\d.,])(\d{1,2})(?:[.,]\d{1,2})?\s*%(?:\s*=?\s*([A-D])(?=\s))?/;
type Block = { satz: number; zeichen: string; brutto: number };
/** Steuerblock des Bons: eine Zeile gilt nur, wenn Steuer und Brutto (oder Netto und Steuer) zum Satz passen, und alle Zeilen zusammen müssen die Endsumme ergeben. Sonst null. */
function block(zeilen: string[], gesamt: number): Block[] | null {
  const aus: Block[] = [], nurSteuer: Array<{ satz: number; zeichen: string }> = [];
  for (const z of zeilen) { const m = SATZ.exec(z); if (!m) continue; const satz = Number(m[2]); if (![5, 7, 16, 19].includes(satz)) continue;
    const zahlen = (z.slice(m.index + m[0].length).match(BETRAG) || []).map(cent).filter((c) => c > 0), zeichen = m[1] || m[3] || "", steuer = (g: number) => g * satz / (100 + satz);
    let g: number | null = null; for (const t of zahlen) for (const x of zahlen) { if (x === t) continue; for (const k of [x, x + t]) if (Math.abs(t - steuer(k)) <= 1 && zahlen.includes(k - t) && (g === null || k > g)) g = k; if (g === null && Math.abs(t - steuer(x)) <= 1) g = x; }
    if (g !== null) { if (!aus.some((b) => b.satz === satz && b.brutto === g)) aus.push({ satz, zeichen, brutto: g }); }
    else if (zahlen.some((t) => Math.abs(t - steuer(gesamt)) <= 1)) nurSteuer.push({ satz, zeichen }); }
  if (!aus.length && nurSteuer.length === 1) return [{ ...nurSteuer[0], brutto: gesamt }];
  return aus.length && new Set(aus.map((b) => b.satz)).size === aus.length && aus.reduce((s, b) => s + b.brutto, 0) === gesamt ? aus : null;
}
/** Steuer im Firmenteil, nur soweit sie auf dem Bon steht. Nie geschätzt: lässt sich ein Artikel keinem Satz sicher zuordnen, gibt es keine Angabe. */
export function steuerVomBon(text: string, gesamt: number, artikel: Artikel[], firma: number): SteuerTeil[] | null {
  const zeilen = String(text || "").split(/\r?\n/), b = gesamt > 0 && firma > 0 ? block(zeilen, gesamt) : null; if (!b) return null;
  if (firma === gesamt) return b.map((x) => ({ satz: x.satz, bruttoCent: x.brutto }));
  if (b.length === 1) return [{ satz: b[0].satz, bruttoCent: firma }];
  if (b.some((x) => !x.zeichen) || !artikel.length) return null;
  // Zeichen hinter dem Betrag (A, B …): jede Zeile gehört zu genau einem Artikel, und je Zeichen muss die Summe zum Steuerblock passen
  const mit = zeilen.flatMap((z) => { const m = /(-?\d+[.,]\d{2})\s*-?\s*[*]?\s*([A-D1-4])\s*\S?\s*$/.exec(z); return m && !SATZ.test(z) ? [{ z: z.toLocaleLowerCase("de"), c: Math.abs(cent(m[1])), k: m[2], frei: true }] : []; });
  const zu = artikel.map((a) => { const kann = mit.filter((x) => x.frei && x.c === Math.abs(a.c)), wort = (a.n.toLocaleLowerCase("de").match(/\p{L}{3,}/u) || [""])[0], x = new Set(kann.map((k) => k.k)).size === 1 ? kann[0] : kann.find((k) => wort && k.z.includes(wort)); if (x) x.frei = false; return x ? x.k : null; });
  if (zu.includes(null) || b.some((x) => artikel.reduce((s, a, i) => s + (zu[i] === x.zeichen ? a.c : 0), 0) !== x.brutto)) return null;
  const teile = b.map((x) => ({ satz: x.satz, bruttoCent: artikel.reduce((s, a, i) => s + (a.f && zu[i] === x.zeichen ? a.c : 0), 0) })).filter((x) => x.bruttoCent > 0);
  return teile.reduce((s, x) => s + x.bruttoCent, 0) === firma ? teile : null;
}

type Monatsdatei = { monat: string; faecher: Array<{ fach: string; name: string; anfangCent: number; endeCent: number; posten: Array<Record<string, unknown> & { id: string; datum: string; cent: number; richtung: string; text: string }> }> };
/** Monatsdatei Fassung 1 mit den zwei zusätzlichen Angaben. `beleg` bleibt Text, sonst läse ein älteres BookLedgerPro „[object Object]“. */
export function mitBelegen<T>(datei: T, gid: Record<string, string>, beleg: Record<string, BelegDatei>): T {
  const d = structuredClone(datei) as unknown as Monatsdatei;
  for (const f of d.faecher) for (const p of f.posten) { p.gid = gid[p.id] || `${f.name}:${p.id}`; if (beleg[p.id]) p.belegDatei = beleg[p.id]; }
  return d as unknown as T;
}
const eur = (c: number) => `${c < 0 ? "-" : ""}${Math.floor(Math.abs(c) / 100).toString().replace(/\B(?=(\d{3})+$)/g, ".")},${String(Math.abs(c) % 100).padStart(2, "0")} €`, tag = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.`;
/** Der Monat zum Lesen: Einnahmen, Ausgaben, Stände, wofür, jede Buchung. Geschätztes steht nicht darin. */
export function monatsText(titel: string, datei: unknown, wofuer: Array<{ name: string; cent: number }>, firma: number | null): string {
  const d = datei as Monatsdatei, alle: Array<Monatsdatei["faecher"][number]["posten"][number] & { wo: string }> = d.faecher.flatMap((f) => f.posten.map((p) => ({ ...p, wo: f.name }))), echt = alle.filter((p) => !p.vomKonto && !p.zurKasse), summe = (r: string) => echt.filter((p) => p.richtung === r).reduce((s, p) => s + p.cent, 0), ein = summe("ein"), aus = summe("aus");
  return [`Portemonnaie ${titel}`, "", `Eingenommen: ${eur(ein)}`, `Ausgegeben: ${eur(aus)}`, `Übrig: ${eur(ein - aus)}`, ...(firma === null ? [] : [`Davon Firma: ${eur(firma)}`]), "", ...d.faecher.map((f) => `${f.name}: am Anfang ${eur(f.anfangCent)}, am Ende ${eur(f.endeCent)}`),
    ...(wofuer.length ? ["", "Wofür", ...wofuer.map((w) => `${w.name}: ${eur(w.cent)}`)] : []), "", "Buchungen", ...alle.sort((a, b) => a.datum.localeCompare(b.datum)).map((p) => `${tag(p.datum)}  ${p.text}, ${p.wo}: ${p.richtung === "aus" ? "-" : ""}${eur(p.cent)}`)].join("\n");
}
