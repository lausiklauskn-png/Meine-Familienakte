/**
 * „Mit KI bearbeiten“ (Block P3) – Logik ohne Oberfläche, ohne Netz, ohne App-Namen.
 *  Weg 1 „Sortieren und benennen“: je Teil Absender, Art, Datum, Bereich, Frist als Vorschlag (Titel „Absender – Art – TT.MM.JJJJ“).
 *  Weg 2 „Texterkennung prüfen“: die KI liest den Text je Seite gegen und schlägt Berichtigungen vor (O/0, T/1, VV/W, B/3, Datum, Betrag);
 *        jede Berichtigung wird ein markiertes Wort im PDF-Leser (annehmen/ablehnen). Kennzeichen, IBAN, Aktenzeichen nie vorausgewählt.
 * Was hinausgeht, ist immer PSEUDONYMISIERT: die App gibt ihre umkehrbare Maske (`KiTor`: verdecken schreibt die Zuordnung fort, die nur
 * auf dem Gerät bleibt; zurueck übersetzt die Antwort lokal zurück). Ohne Maske geht nichts hinaus.
 * Lernen: jede Entscheidung nur als ZÄHLWERT (Weg, Art, Entscheidung, Stufe) – keine Texte, Namen, Dateinamen; begrenzt.
 */
import { kiTitel } from "./kern/lesbar.ts";

export type KiTor = {
  verdecken: (text: string, map: Record<string, string>) => { text: string; map: Record<string, string>; leck: string | null };
  zurueck: (text: string, map: Record<string, string>) => { text: string; offen: string[] };
};
const PLATZHALTER = /⟦[A-Z][A-Z0-9_]*-\d+⟧/;

// ---------- Weg 1: Sortieren und benennen ----------
export type KiTeil = { id: string; text: string };
export type KiSortVorschlag = { absender: string; art: string; datum: string | null; bereich: string; frist: { datum: string; was: string } | null; titel: string };

/** Auftrag für ALLE gewählten Teile (pseudonymisiert, eine Zuordnung). `null` = ein Teil hätte noch Klartext enthalten → nichts geht hinaus. */
export function sortierAuftrag(tor: KiTor, teile: KiTeil[], bereiche: readonly string[], arten: readonly string[]): { auftrag: string; map: Record<string, string>; leck: string | null } {
  let map: Record<string, string> = {};
  const stuecke: string[] = [];
  for (const [i, t] of teile.entries()) {
    const v = tor.verdecken(t.text.slice(0, 6000), map); map = v.map;
    if (v.leck) return { auftrag: "", map, leck: v.leck };
    stuecke.push(`### T${i + 1}\n${v.text}`);
  }
  const auftrag = [
    "Ordne jeden Brief ein. Namen und Anschriften sind durch Platzhalter wie ⟦NAME-1⟧ ersetzt – übernimm Platzhalter unverändert, erfinde keine.",
    `Bereich: genau einer aus dieser Liste: ${bereiche.join(" | ")}.`,
    arten.length ? `Art: möglichst eine aus: ${arten.join(" | ")}.` : "Art: kurzes Wort (z. B. Rechnung, Bescheid, Vertrag).",
    "Antworte NUR mit JSON: [{\"nr\":1,\"absender\":\"…\",\"art\":\"…\",\"datum\":\"JJJJ-MM-TT oder null\",\"bereich\":\"…\",\"frist\":\"JJJJ-MM-TT oder null\",\"fristWas\":\"…\"}]",
    "",
    ...stuecke,
  ].join("\n");
  return { auftrag, map, leck: null };
}

const jsonAus = (antwort: string): unknown => {
  const t = antwort.replace(/```(?:json)?/g, "");
  const a = t.indexOf("["), b = t.lastIndexOf("]");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch { return null; }
};
const tag = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

/** Antwort lesen und LOKAL zurückübersetzen (echte Namen). Bereich nur aus der Liste; unbekannte Teile fallen weg. */
export function sortierAntwortLesen(tor: KiTor, antwort: string, map: Record<string, string>, teile: KiTeil[], bereiche: readonly string[]): Map<string, KiSortVorschlag> {
  const roh = jsonAus(antwort); const out = new Map<string, KiSortVorschlag>();
  if (!Array.isArray(roh)) return out;
  const echt = (v: unknown) => (typeof v === "string" ? tor.zurueck(v, map).text.replace(PLATZHALTER, "").trim() : "");
  for (const e of roh as Array<Record<string, unknown>>) {
    const nr = Number(e?.nr); const t = teile[nr - 1]; if (!t || out.has(t.id)) continue;
    const absender = echt(e.absender), art = echt(e.art), datum = tag(e.datum);
    const bereich = typeof e.bereich === "string" && bereiche.includes(e.bereich) ? e.bereich : "";
    const f = tag(e.frist);
    out.set(t.id, { absender, art, datum, bereich, frist: f ? { datum: f, was: echt(e.fristWas) || "Frist" } : null, titel: kiTitel({ absender, art, datum }) });
  }
  return out;
}

// ---------- Weg 2: Texterkennung prüfen ----------
export type KiSeite = { zeilen: Array<{ text: string }> };
export type BerichtigungsArt = "O0" | "T1" | "VVW" | "B3" | "datum" | "betrag" | "sonst";
export type KiBerichtigung = { seite: number; zeile: number; s: number; l: number; alt: string; neu: string; art: BerichtigungsArt; /** Kennzeichen/IBAN/Aktenzeichen: nie vorausgewählt */ schutz: boolean };

/** Auftrag für EINEN Teil: jede Zeile mit Nummer „S1Z3“, pseudonymisiert (Zuordnung `map` wird fortgeschrieben). */
export function ocrAuftrag(tor: KiTor, seiten: KiSeite[], map: Record<string, string> = {}, vorsilbe = ""): { auftrag: string; map: Record<string, string>; leck: string | null; zeilen: Map<string, string> } {
  const zeilen = new Map<string, string>(); const liste: string[] = [];
  for (const [s, seite] of seiten.entries()) for (const [z, zl] of seite.zeilen.entries()) {
    if (!zl.text.trim()) continue;
    const v = tor.verdecken(zl.text, map); map = v.map;
    if (v.leck) return { auftrag: "", map, leck: v.leck, zeilen };
    const k = `${vorsilbe}S${s + 1}Z${z + 1}`; zeilen.set(k, v.text); liste.push(`${k}: ${v.text}`);
  }
  const auftrag = [
    "Prüfe diesen Text aus einer Texterkennung auf Lesefehler (z. B. O statt 0, l/I/T statt 1, VV statt W, B statt 3 oder 8, falsch gelesene Daten und Beträge).",
    "Ändere nur eindeutige Lesefehler, keine Rechtschreibung, keinen Stil. Platzhalter wie ⟦NAME-1⟧ nie anfassen. Kennzeichen, IBAN und Aktenzeichen nur melden, wenn sicher.",
    "Antworte NUR mit JSON: [{\"zeile\":\"S1Z3\",\"alt\":\"genau so wie im Text\",\"neu\":\"berichtigt\"}] – leere Liste, wenn nichts zu berichtigen ist.",
    "",
    ...liste,
  ].join("\n");
  return { auftrag, map, leck: null, zeilen };
}

const SCHUTZ_WORT = /(Kennzeichen|amtl\.?|Kfz|IBAN|BIC|Konto|Aktenzeichen|Az\.?|Zeichen|Geschäftszeichen|Vorgang)/i;
const SCHUTZ_TOKEN = [/^[A-ZÄÖÜ]{1,3}[- ]?[A-Z]{1,2}[- ]?\d{1,4}[EH]?$/, /^[A-Z]{2}\d{2}[A-Z0-9 ]{8,}$/, /\d+\s*[/.-]\s*\d+.*[/.-]/, /^[A-Z]{1,4}[-/]?\d{2,}/];
export function istGeschuetzt(alt: string, zeile: string): boolean {
  const t = alt.trim();
  return SCHUTZ_WORT.test(zeile) || SCHUTZ_TOKEN.some((r) => r.test(t));
}
export function berichtigungsArt(alt: string, neu: string): BerichtigungsArt {
  if (/\d{1,2}\.\d{1,2}\.\d{2,4}/.test(neu) || /\d{4}-\d{2}-\d{2}/.test(neu)) return "datum";
  if (/€|\d,\d{2}\b/.test(neu)) return "betrag";
  if (/VV/.test(alt) && /W/.test(neu)) return "VVW";
  const paar = (a: string, b: string) => [...alt].some((c, i) => a.includes(c) && b.includes(neu[i] || ""));
  if (alt.length === neu.length) {
    if (paar("Oo", "0") || paar("0", "Oo")) return "O0";
    if (paar("TIl|", "1") || paar("1", "TIl")) return "T1";
    if (paar("B8", "3") || paar("3", "B8") || paar("B", "8") || paar("8", "B")) return "B3";
  }
  return "sonst";
}

/** Antwort lesen: nur Berichtigungen, deren `alt` in DIESER Zeile steht (verdeckt und echt), ohne Platzhalter; Lage im echten Text. */
export function ocrAntwortLesen(antwort: string, gesendet: Map<string, string>, seiten: KiSeite[], vorsilbe = ""): KiBerichtigung[] {
  const roh = jsonAus(antwort); if (!Array.isArray(roh)) return [];
  const out: KiBerichtigung[] = []; const da = new Set<string>();
  for (const e of roh as Array<Record<string, unknown>>) {
    const k = String(e?.zeile || ""); if (!k.startsWith(vorsilbe)) continue; const m = k.slice(vorsilbe.length).match(/^S(\d+)Z(\d+)$/); if (!m) continue;
    const alt = typeof e.alt === "string" ? e.alt : "", neu = typeof e.neu === "string" ? e.neu.trim() : "";
    if (!alt.trim() || !neu || alt.trim() === neu || PLATZHALTER.test(alt) || PLATZHALTER.test(neu) || alt.length > 60) continue;
    const verdeckt = gesendet.get(k); if (!verdeckt || !verdeckt.includes(alt)) continue;
    const seite = Number(m[1]) - 1, zeile = Number(m[2]) - 1; const echt = seiten[seite]?.zeilen[zeile]?.text || "";
    const s = echt.indexOf(alt); if (s < 0) continue;
    const key = `${seite}-${zeile}-${s}`; if (da.has(key)) continue; da.add(key);
    out.push({ seite, zeile, s, l: alt.length, alt, neu, art: berichtigungsArt(alt, neu), schutz: istGeschuetzt(alt, echt) });
  }
  return out;
}

// ---------- Lernen: nur Zählwerte ----------
export type LernEintrag = { weg: "sortieren" | "ocr"; art: string; entscheidung: "angenommen" | "abgelehnt" | "geaendert"; /** Sicherheitsstufe, z. B. „unsicher“/„sicher“/„geschuetzt“ */ stufe: string };
export type LernZaehler = Record<string, number>;
export const LERN_MAX_SCHLUESSEL = 200;
const ARTEN = new Set(["titel", "bereich", "absender", "art", "datum", "frist", "O0", "T1", "VVW", "B3", "betrag", "sonst"]);
const STUFEN = new Set(["unsicher", "sicher", "geschuetzt"]);
/** Zählwert erhöhen. Schlüssel nur aus einer festen Liste kurzer Wörter (nie Text, Name, Dateiname – Unbekanntes wird „sonst“);
 *  höchstens LERN_MAX_SCHLUESSEL Schlüssel, Werte ≤ 1e6. */
export function lernZaehlen(z: LernZaehler, e: LernEintrag): LernZaehler {
  const weg = e.weg === "ocr" ? "ocr" : "sortieren", ent = ["angenommen", "abgelehnt", "geaendert"].includes(e.entscheidung) ? e.entscheidung : "abgelehnt";
  const k = [weg, ARTEN.has(e.art) ? e.art : "sonst", ent, STUFEN.has(e.stufe) ? e.stufe : "sicher"].join("|");
  if (!(k in z) && Object.keys(z).length >= LERN_MAX_SCHLUESSEL) return z;
  return { ...z, [k]: Math.min((z[k] || 0) + 1, 1e6) };
}

// ---------- Ablauf: direkt (je Teil, mit Fortschritt) oder als EIN Auftrag zum Kopieren ----------
export type KiFrager = { fragen: (auftrag: string, signal?: AbortSignal) => Promise<string> };
export type KiOcrTeil = { id: string; seiten: KiSeite[] };
export type KopierAuftrag<E> = { auftrag: string; lesen: (antwort: string) => E };

/** Weg 1 für mehrere Teile: direkt Teil für Teil (`fortschritt(i, n)`), sonst ein Kopier-Auftrag. Fehler je Teil werden gesammelt. */
export async function kiSortieren(tor: KiTor, frager: KiFrager | null, teile: KiTeil[], bereiche: readonly string[], arten: readonly string[],
  o: { fortschritt?: (i: number, n: number) => void; signal?: AbortSignal } = {}): Promise<{ vorschlaege: Map<string, KiSortVorschlag>; fehler: string[] } | { kopieren: KopierAuftrag<Map<string, KiSortVorschlag>> } | { leck: string }> {
  if (!frager) {
    const a = sortierAuftrag(tor, teile, bereiche, arten); if (a.leck) return { leck: a.leck };
    return { kopieren: { auftrag: a.auftrag, lesen: (antwort) => sortierAntwortLesen(tor, antwort, a.map, teile, bereiche) } };
  }
  const vorschlaege = new Map<string, KiSortVorschlag>(); const fehler: string[] = [];
  for (const [i, t] of teile.entries()) {
    if (o.signal?.aborted) break;
    o.fortschritt?.(i + 1, teile.length);
    const a = sortierAuftrag(tor, [t], bereiche, arten); if (a.leck) { fehler.push(`Teil ${i + 1}: nicht gesendet – „${a.leck}“ wäre lesbar geblieben.`); continue; }
    try { const v = sortierAntwortLesen(tor, await frager.fragen(a.auftrag, o.signal), a.map, [t], bereiche).get(t.id); if (v) vorschlaege.set(t.id, v); else fehler.push(`Teil ${i + 1}: Antwort nicht lesbar.`); }
    catch (e) { fehler.push(`Teil ${i + 1}: ${e instanceof Error ? e.message : "KI nicht erreichbar"}`); if (/Schlüssel|Internet|angehalten/i.test(String((e as Error)?.message))) break; }
  }
  return { vorschlaege, fehler };
}

/** Weg 2 für mehrere Teile: direkt Teil für Teil, sonst ein Kopier-Auftrag (Zeilen mit Vorsilbe T1, T2 …). */
export async function kiTextPruefen(tor: KiTor, frager: KiFrager | null, teile: KiOcrTeil[], o: { fortschritt?: (i: number, n: number) => void; signal?: AbortSignal } = {}):
  Promise<{ berichtigungen: Map<string, KiBerichtigung[]>; fehler: string[] } | { kopieren: KopierAuftrag<Map<string, KiBerichtigung[]>> } | { leck: string }> {
  if (!frager) {
    let map: Record<string, string> = {}; const teileA: Array<{ t: KiOcrTeil; vorsilbe: string; zeilen: Map<string, string> }> = []; const auftraege: string[] = [];
    for (const [i, t] of teile.entries()) {
      const a = ocrAuftrag(tor, t.seiten, map, `T${i + 1}`); map = a.map; if (a.leck) return { leck: a.leck };
      teileA.push({ t, vorsilbe: `T${i + 1}`, zeilen: a.zeilen }); auftraege.push(i === 0 ? a.auftrag : a.auftrag.split("\n").filter((z) => /^T\d+S\d+Z\d+: /.test(z)).join("\n"));
    }
    return { kopieren: { auftrag: auftraege.join("\n"), lesen: (antwort) => new Map(teileA.map((x) => [x.t.id, ocrAntwortLesen(antwort, x.zeilen, x.t.seiten, x.vorsilbe)])) } };
  }
  const berichtigungen = new Map<string, KiBerichtigung[]>(); const fehler: string[] = [];
  for (const [i, t] of teile.entries()) {
    if (o.signal?.aborted) break;
    o.fortschritt?.(i + 1, teile.length);
    const a = ocrAuftrag(tor, t.seiten); if (a.leck) { fehler.push(`Teil ${i + 1}: nicht gesendet – „${a.leck}“ wäre lesbar geblieben.`); continue; }
    try { berichtigungen.set(t.id, ocrAntwortLesen(await frager.fragen(a.auftrag, o.signal), a.zeilen, t.seiten)); }
    catch (e) { fehler.push(`Teil ${i + 1}: ${e instanceof Error ? e.message : "KI nicht erreichbar"}`); if (/Schlüssel|Internet|angehalten/i.test(String((e as Error)?.message))) break; }
  }
  return { berichtigungen, fehler };
}
