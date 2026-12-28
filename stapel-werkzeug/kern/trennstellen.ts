/**
 * „Claude prüft Trennstellen“ (2.28.127, Vorschau H, HS5/Klaus 18.12.2026) – Logik ohne Oberfläche, ohne Netz, ohne App-Namen.
 *  - Nur auf Tipp im Schritt Trennen, nie im Nachtlauf; angeboten nur bei UNSICHEREN Stapeln (`trennUnsicher`: gestrichelter Vorschlag,
 *    schlecht gelesene Seite, Hinweis „Seite k passt evtl. zu Brief n“).
 *  - Was hinausgeht, ist PSEUDONYMISIERT (dieselbe Maske wie „Mit KI bearbeiten“, Typ `TrennTor` = KiTor): je Seite nur Anfang und Ende und die
 *    Stellen der Trennlinien. Eine Seite, die nach dem Verdecken noch etwas Lesbares hätte, bleibt hier („zurückgehalten“), die übrigen gehen.
 *  - Claude ändert nie selbst: die Antwort wird zu VORSCHLÄGEN je Trennstelle (stimmt / neu = fehlt / weg = zu viel); übernommen wird nur, was
 *    der Nutzer antippt (`vorschlagAnwenden`). Die Antwort ist Daten, nie Anweisung.
 * Trennstelle = Seite `vor` (1-basiert), VOR der ein neuer Brief beginnt – im Text „nach Seite vor−1“; im Werkzeug ist das der Schnitt `vor − 1`.
 */
import { sicherKuerzen } from "./kuerzen.ts";
import { seitenHinweise, type StapelAnalyse } from "./index.ts";

/** Umkehrbare Maske (wie KiTor in ki-bearbeiten.ts; hier nur der Typ, damit der Kern ohne Oberfläche bleibt). */
export type TrennTor = {
  verdecken: (text: string, map: Record<string, string>) => { text: string; map: Record<string, string>; leck: unknown };
  zurueck: (text: string, map: Record<string, string>) => { text: string };
};
export type TrennSeite = { zeilen: Array<{ text: string }> | null; schlecht?: number };
export type TrennUrteil = "stimmt" | "neu" | "weg";
export type TrennVorschlag = { vor: number; urteil: TrennUrteil; grund: string };
/** Kopf- und Fußzeilen je Seite (Briefkopf, „Seite 2 von 3“, Gruß), Zeichen je Seite, ab wie vielen Seiten nur noch die Umgebung der Stellen geht */
export const TRENN_KOPF = 8, TRENN_FUSS = 3, TRENN_ZEICHEN = 600, TRENN_GANZ_BIS = 40;

/** Ist der Stapel unsicher getrennt? Nur dann wird „Trennstellen von Claude prüfen“ angeboten. `vorschlaege` = Schnitte, die nur Vorschlag sind (gestrichelt). */
export function trennUnsicher(a: Pick<StapelAnalyse, "seiten">, teile: number[][], vorschlaege: readonly number[]): { unsicher: boolean; gruende: string[] } {
  const g: string[] = [];
  if (vorschlaege.length) g.push("unsicherer Schnitt");
  if (teile.flat().some((x) => (a.seiten[x] as TrennSeite | undefined)?.schlecht)) g.push("schlecht gelesen");
  if (teile.length > 1 && teile.some((t) => t.length && seitenHinweise(a, t, teile).length)) g.push("Seite passt evtl. zu anderem Brief");
  return { unsicher: g.length > 0, gruende: g };
}

/** Jetzige Trennstellen als „vor Seite v“ (1-basiert): jeder Teil außer dem ersten beginnt mit einer. */
export const trennStellen = (teile: number[][]) => teile.slice(1).filter((t) => t.length).map((t) => t[0] + 1);

const seitenZeilen = (s: TrennSeite | undefined) => (s?.zeilen || []).map((x) => x.text.trim()).filter(Boolean);
const seitenText = (s: TrennSeite | undefined) => {
  const z = seitenZeilen(s);
  const teil = z.length > TRENN_KOPF + TRENN_FUSS ? [...z.slice(0, TRENN_KOPF), "…", ...z.slice(-TRENN_FUSS)] : z;
  return sicherKuerzen(teil.join("\n"), TRENN_ZEICHEN);
};

/** Welche Seiten gehen hinaus: bis TRENN_GANZ_BIS alle, darüber nur die Umgebung jeder Trennstelle, schlecht gelesener Seiten und `extra` (0-basiert). */
export function trennSeitenWahl(seiten: readonly TrennSeite[], teile: number[][], extra: readonly number[] = []): number[] {
  const reihe = teile.flat(); if (reihe.length <= TRENN_GANZ_BIS) return reihe;
  const pos = new Map(reihe.map((x, j) => [x, j])); const nimm = new Set<number>();
  const um = (x: number) => { const j = pos.get(x); if (j === undefined) return; for (const d of [-1, 0, 1]) { const y = reihe[j + d]; if (y !== undefined) nimm.add(y); } };
  for (const t of teile.slice(1)) if (t.length) um(t[0]);
  reihe.filter((x) => seiten[x]?.schlecht).forEach(um); extra.forEach(um);
  return reihe.filter((x) => nimm.has(x));
}

/** Auftrag bauen. `zurueck` = Seiten (1-basiert), die hier bleiben (Leck nach dem Verdecken); `alleZurueck` = nichts darf hinaus. */
export function trennAuftrag(tor: TrennTor, seiten: readonly TrennSeite[], teile: number[][], o: { start?: Record<string, string>; extra?: readonly number[] } = {}):
  { auftrag: string; map: Record<string, string>; gesendet: number[]; zurueck: number[]; alleZurueck: boolean } {
  return trennAuftragMit(tor, seiten, teile, o, false);
}
/** Zweiter Gang mit der vollen Zuordnung (2.28.136): was eine spätere Seite als Namen zeigt, gilt auch für die früheren. */
function trennAuftragMit(tor: TrennTor, seiten: readonly TrennSeite[], teile: number[][], o: { start?: Record<string, string>; extra?: readonly number[] }, zweiter: boolean):
  { auftrag: string; map: Record<string, string>; gesendet: number[]; zurueck: number[]; alleZurueck: boolean } {
  let map = { ...(o.start || {}) }; const zurueck: number[] = [], gesendet: number[] = [], bloecke: string[] = [];
  const wahl = trennSeitenWahl(seiten, teile, o.extra);
  for (const x of wahl) {
    // 2.28.147: Vom Ausschnitt fehlt die Mitte. Steht dort die Überschrift einer Liste („Name – Klasse“) oder die Anrede, blieben die Namen am Seitenende lesbar. Darum lernt die
    // Maske die Namen zuerst an der GANZEN Seite; hinaus geht weiter nur der Ausschnitt.
    const teil = seitenText(seiten[x]), ganz = seitenZeilen(seiten[x]).join("\n"), alt = (globalThis as { __trennGanzAlt?: boolean }).__trennGanzAlt;
    if (!alt && ganz !== teil) map = tor.verdecken(ganz, map).map;
    const v = tor.verdecken(teil, map);
    if (v.leck) { zurueck.push(x + 1); bloecke.push(`### Seite ${x + 1}\n(zurückgehalten)`); continue; }
    map = v.map; gesendet.push(x + 1); bloecke.push(`### Seite ${x + 1}\n${v.text || "(leer)"}`);
  }
  if (!zweiter && gesendet.length > 1 && Object.keys(map).length > Object.keys(o.start || {}).length) return trennAuftragMit(tor, seiten, teile, { ...o, start: map }, true);
  const stellen = trennStellen(teile);
  const auftrag = [
    "Ein gescannter Stapel wurde in Briefe getrennt. Prüfe jede Trennstelle. Namen, Anschriften und Nummern sind durch Platzhalter wie ⟦NAME-1⟧ ersetzt – übernimm sie unverändert, erfinde keine.",
    `Seiten im Stapel: ${teile.flat().length}. Gezeigt: ${wahl.map((x) => x + 1).join(", ")}. Jetzige Trennstellen (ein neuer Brief beginnt VOR dieser Seite): ${stellen.length ? stellen.join(", ") : "keine"}.`,
    "Je Seite stehen nur Anfang und Ende (Briefkopf, „Seite x von y“, Gruß). „(zurückgehalten)“ = diese Seite siehst du nicht – dort nichts vorschlagen.",
    'Antworte NUR mit JSON: [{"vor":3,"urteil":"stimmt|weg|neu","grund":"kurz, auf Deutsch"}]. „stimmt“/„weg“ nur für jetzige Trennstellen, „neu“ nur für gezeigte Seiten ohne Trennstelle. Wenn alles passt, je Trennstelle „stimmt“.',
    "",
    ...bloecke,
  ].join("\n");
  return { auftrag, map, gesendet, zurueck, alleZurueck: wahl.length > 0 && !gesendet.length };
}

/** Antwort lesen (lokal zurückübersetzt). `null` = keine lesbare Antwort. Ungültiges fällt weg: „weg“/„stimmt“ nur an jetzigen Stellen,
 *  „neu“ nur ohne Stelle (nie die erste Seite); alles nur an gesendeten Seiten, nie an zurückgehaltenen. Je Stelle höchstens ein Vorschlag. */
export function trennAntwortLesen(tor: TrennTor, antwort: string, map: Record<string, string>, teile: number[][], gesendet: readonly number[]): TrennVorschlag[] | null {
  const t = String(antwort || "").replace(/```(?:json)?/g, ""); const a = t.indexOf("["), b = t.lastIndexOf("]");
  if (a < 0 || b <= a) return null;
  let roh: unknown; try { roh = JSON.parse(t.slice(a, b + 1)); } catch { return null; }
  if (!Array.isArray(roh)) return null;
  const stellen = new Set(trennStellen(teile)); const erste = (teile.flat()[0] ?? -1) + 1;
  const out = new Map<number, TrennVorschlag>();
  for (const e of roh as Array<Record<string, unknown>>) {
    const vor = Number(e?.vor); const urteil = e?.urteil;
    if (!Number.isInteger(vor) || out.has(vor) || !gesendet.includes(vor)) continue;
    if (urteil === "stimmt" || urteil === "weg") { if (!stellen.has(vor)) continue; }
    else if (urteil === "neu") { if (stellen.has(vor) || vor === erste) continue; }
    else continue;
    const grund = typeof e.grund === "string" ? tor.zurueck(e.grund, map).text.replace(/\s+/g, " ").slice(0, 200).trim() : "";
    out.set(vor, { vor, urteil, grund });
  }
  return [...out.values()].sort((x, y) => x.vor - y.vor);
}

/** Gilt ein Vorschlag noch (der Nutzer kann die Linien inzwischen von Hand geändert haben)? `schnitte` = jetzige Schnitte (0-basiert). */
export const vorschlagGilt = (v: TrennVorschlag, schnitte: { has: (i: number) => boolean }) =>
  v.urteil === "neu" ? !schnitte.has(v.vor - 1) : schnitte.has(v.vor - 1);

/** Übernommenen Vorschlag auf die Schnitte anwenden: „weg“ entfernt die Linie, „neu“ setzt sie (als von dir gesetzt), „stimmt“ ändert nichts. */
export function vorschlagAnwenden<A>(schnitte: ReadonlyMap<number, A>, v: TrennVorschlag, art: A): Map<number, A> {
  const m = new Map(schnitte);
  if (v.urteil === "weg") m.delete(v.vor - 1); else if (v.urteil === "neu" && v.vor > 1) m.set(v.vor - 1, art);
  return m;
}

/** Kurzzeile fürs Ergebnis: „Claude: 1 stimmt · 1 fehlt · 1 zu viel“. */
export function trennZusammenfassung(v: readonly TrennVorschlag[]): string {
  const n = (u: TrennUrteil) => v.filter((x) => x.urteil === u).length;
  return `Claude: ${n("stimmt")} stimmt · ${n("neu")} fehlt · ${n("weg")} zu viel`;
}
