/**
 * „Mit KI bearbeiten“ (Block P3) – Logik ohne Oberfläche, ohne Netz, ohne App-Namen.
 *  Weg 1 „Sortieren und benennen“: je Teil Absender, Art, Datum, Bereich, Frist als Vorschlag (Titel „Absender – Art – TT.MM.JJJJ“).
 *  Weg 2 „Texterkennung prüfen“: die KI liest den Text je Seite gegen und schlägt Berichtigungen vor (O/0, T/1, VV/W, B/3, Datum, Betrag);
 *        jede Berichtigung wird ein markiertes Wort im PDF-Leser (annehmen/ablehnen). Kennzeichen, IBAN, Aktenzeichen nie vorausgewählt.
 * Was hinausgeht, ist immer PSEUDONYMISIERT: die App gibt ihre umkehrbare Maske (`KiTor`: verdecken schreibt die Zuordnung fort, die nur
 * auf dem Gerät bleibt; zurueck übersetzt die Antwort lokal zurück). Ohne Maske geht nichts hinaus.
 * Lernen: jede Entscheidung nur als ZÄHLWERT (Weg, Art, Entscheidung, Stufe) – keine Texte, Namen, Dateinamen; begrenzt.
 */
import { sicherKuerzen } from "./kern/kuerzen.ts";
import { kiTitel } from "./kern/lesbar.ts";

export type KiTor = {
  verdecken: (text: string, map: Record<string, string>) => { text: string; map: Record<string, string>; leck: string | null };
  zurueck: (text: string, map: Record<string, string>) => { text: string; offen: string[] };
};
const PLATZHALTER = /⟦[A-Z][A-Z0-9_]*-\d+⟧/;

// ---------- Weg 1: Sortieren und benennen ----------
export type KiTeil = { id: string; text: string };

/** 2.28.123 (Klaus, Wortlaut wie im Organizer): erst ausschließen, dann fragen. */
export const AUSSCHLUSS_SATZ = "Bevor du fragst: prüfe, ob die Antwort aus den übrigen Unterlagen folgt (Zeiträume, Eintritt/Kündigung, Absender, Aktenzeichen). Bleibt nur EINE Möglichkeit, ordne zu und nenne kurz den Grund; frage nur bei zwei oder mehr.";
/** Nummer eines Teils in der Übersicht aller gewählten Teile (T1 … über alle Stücke hinweg). */
const nummerIn = (alle: readonly KiTeil[], t: KiTeil, ersatz: number) => { const i = alle.findIndex((x) => x.id === t.id); return i >= 0 ? i + 1 : ersatz; };
export type KiSortVorschlag = { absender: string; art: string; datum: string | null; bereich: string; frist: { datum: string; was: string } | null; titel: string };

/** Die verdeckte Übersicht aller gewählten Unterlagen – Runde 3 der Prüfung (M5): EINMAL je Lauf gerechnet, nicht je Stück
 *  (200 Unterlagen in Stücken zu 12 brauchten 112 s, die Seite stand). */
export function uebersichtZeilen(tor: KiTor, alle: readonly KiTeil[], start: Record<string, string>): { zeilen: string[]; map: Record<string, string> } {
  let map = { ...start };
  const uebersicht: string[] = [];
  const ohneMarke = (x: string) => x.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, "");
  const glatt = (x: string) => x.replace(/\s+/g, " ").trim();
  const ohne = (i: number) => `T${i + 1}: (ohne Angaben)`;
  for (const [i, t] of alle.entries()) {
    if ((globalThis as { __uebersichtAlt?: boolean }).__uebersichtAlt) { // Gegenprobe: Stand #415 – zwei Zeilen einzeln verdeckt, ohne Zusammenhang
      const zeile = t.text.split("\n").map((z) => z.trim()).filter(Boolean).slice(0, 2).join(" · ").slice(0, 140);
      const v = tor.verdecken(zeile, map);
      if (v.leck) { uebersicht.push(ohne(i)); continue; }
      map = v.map; uebersicht.push(`T${i + 1}: ${glatt(ohneMarke(v.text))}`); continue;
    }
    // HS4 17.12.: die Unterlage EINMAL ganz verdecken (mit ihrem Zusammenhang: „Herrn“ ⏎ Name, „Name, Vorname“ ⏎ Wert …) und die Zeile aus den
    // ersten zwei Zeilen DIESES verdeckten Textes nehmen – nie Titel oder Dateiname. Leck → „(ohne Angaben)“.
    const v = tor.verdecken(sicherKuerzen(t.text, 6000), map);
    if (v.leck) { uebersicht.push(ohne(i)); continue; }
    const zwei = ohneMarke(v.text).split("\n").map((z) => z.trim()).filter(Boolean).slice(0, 2);
    let zeile = zwei.join(" · ");
    if (zeile.length > 140) { zeile = zeile.slice(0, 140); const k = zeile.lastIndexOf("⟦"); if (k > zeile.lastIndexOf("⟧")) zeile = zeile.slice(0, k); zeile = zeile.trim(); }
    // Wächter wie beim Auftrag: die fertige Zeile noch einmal durch die Maske – findet sie etwas Neues oder ein Leck, geht sie nicht hinaus.
    // (die zwei Zeilen als Zeilen, damit „Herrn“ ⏎ Name zusammen geprüft wird)
    const w = tor.verdecken(zwei.join("\n"), v.map);
    if (w.leck || glatt(ohneMarke(w.text)) !== glatt(zwei.join("\n"))) { uebersicht.push(ohne(i)); continue; }
    map = v.map; uebersicht.push(`T${i + 1}: ${glatt(zeile)}`);
  }
  return { zeilen: uebersicht, map };
}

/** Auftrag für ALLE gewählten Teile (pseudonymisiert, eine Zuordnung). `null` = ein Teil hätte noch Klartext enthalten → nichts geht hinaus. */
export function sortierAuftrag(tor: KiTor, teile: KiTeil[], bereiche: readonly string[], arten: readonly string[], o: { alle?: readonly KiTeil[]; map?: Record<string, string>; uebersicht?: string[] } = {}): { auftrag: string; map: Record<string, string>; leck: string | null } {
  // HS4/Klaus 17.12.: EINE Zuordnung je Auftrag über alle Stücke und die Übersicht – dieselbe Kundennummer heißt überall gleich (⟦NUMMER-3⟧).
  let map: Record<string, string> = { ...(o.map || {}) };
  const stuecke: string[] = [];
  const alle = o.alle || teile;
  for (const [i, t] of teile.entries()) {
    const v = tor.verdecken(sicherKuerzen(t.text, 6000), map); map = v.map;
    if (v.leck) return { auftrag: "", map, leck: v.leck };
    stuecke.push(`### T${nummerIn(alle, t, i + 1)}\n${v.text}`);
  }
  // 2.28.123 Ausschlussverfahren: die verdeckte Übersicht ALLER gewählten Unterlagen (Kennung, Briefkopf und Betreff aus dem Text) steht vor jedem Teil,
  // damit die KI auch über die Stücke zu 12 hinweg ausschließen kann (Kopier-Weg und direkter Weg gleich). Eine Zeile mit Klartext entfällt.
  const ausschluss = !(globalThis as { __ausschlussAlt?: boolean }).__ausschlussAlt;
  const uebersicht: string[] = ausschluss && alle.length > 1 ? [...(o.uebersicht || (() => { const u = uebersichtZeilen(tor, alle, map); map = u.map; return u.zeilen; })())] : [];
  // 2.28.136: ein Name ohne Anrede in T1, den erst T5 als Namen zeigt („Herrn …“): betroffene Teile und Übersichtszeilen noch einmal mit
  // der vollen Zuordnung (nur die, in denen ein Wert noch lesbar ist – sonst rechnet jeder Lauf doppelt).
  for (const [i, t] of teile.entries()) if (wertLesbar(stuecke[i], map)) {
    const v = tor.verdecken(sicherKuerzen(t.text, 6000), map); map = v.map;
    if (v.leck) return { auftrag: "", map, leck: v.leck };
    stuecke[i] = `### T${nummerIn(alle, t, i + 1)}\n${v.text}`;
  }
  uebersicht.forEach((z, i) => { if (!wertLesbar(z, map)) return; const v = tor.verdecken(z.replace(/^T\d+: /, ""), map); map = v.map; uebersicht[i] = `T${i + 1}: ${v.leck ? "(ohne Angaben)" : v.text.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, "").replace(/\s+/g, " ").trim()}`; });
  const auftrag = [
    "Ordne jeden Brief ein. Namen und Anschriften sind durch Platzhalter wie ⟦NAME-1⟧ ersetzt – übernimm Platzhalter unverändert, erfinde keine.",
    `Bereich: genau einer aus dieser Liste: ${bereiche.join(" | ")}.`,
    arten.length ? `Art: möglichst eine aus: ${arten.join(" | ")}.` : "Art: kurzes Wort (z. B. Rechnung, Bescheid, Vertrag).",
    ...(ausschluss ? [AUSSCHLUSS_SATZ] : []),
    `Antworte NUR mit JSON: [{"nr":${nummerIn(alle, teile[0] || { id: "", text: "" }, 1)},"absender":"…","art":"…","datum":"JJJJ-MM-TT oder null","bereich":"…","frist":"JJJJ-MM-TT oder null","fristWas":"…"${ausschluss ? ',"grund":"kurz, wenn durch Ausschluss zugeordnet"' : ""}}]`,
    ...(uebersicht.length ? ["", `Übersicht aller ${alle.length} gewählten Unterlagen (zum Ausschließen; eingeordnet werden nur die Briefe unten):`, ...uebersicht] : []),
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
export function sortierAntwortLesen(tor: KiTor, antwort: string, map: Record<string, string>, teile: KiTeil[], bereiche: readonly string[], alle?: readonly KiTeil[]): Map<string, KiSortVorschlag> {
  const roh = jsonAus(antwort); const out = new Map<string, KiSortVorschlag>();
  if (!Array.isArray(roh)) return out;
  const echt = (v: unknown) => (typeof v === "string" ? tor.zurueck(v, map).text.replace(PLATZHALTER, "").trim() : "");
  for (const e of roh as Array<Record<string, unknown>>) {
    const nr = Number(e?.nr); const t = alle ? teile.find((x, i) => nummerIn(alle, x, i + 1) === nr) : teile[nr - 1]; if (!t || out.has(t.id)) continue;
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
/** Steht ein Wert der Zuordnung noch lesbar im Text (ganzes Wort, ohne Groß/Klein)? Gibt ihn zurück. */
function wertLesbar(text: string, map: Record<string, string>): string | null {
  for (const w of Object.values(map)) {
    const v = String(w || "").trim(); if (v.length < 3) continue;
    if (new RegExp(`(?<![\\p{L}\\p{N}])${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])(?![^⟦⟧]*⟧)`, "iu").test(text)) return v;
  }
  return null;
}
export function ocrAuftrag(tor: KiTor, seiten: KiSeite[], map: Record<string, string> = {}, vorsilbe = ""): { auftrag: string; map: Record<string, string>; leck: string | null; zeilen: Map<string, string> } {
  const zeilen = new Map<string, string>(); const liste: string[] = [];
  if ((globalThis as { __ocrZeilenAlt?: boolean }).__ocrZeilenAlt) { // Gegenprobe: Stand bis 65279e1 – Zeile für Zeile, ohne Zusammenhang
    for (const [s, seite] of seiten.entries()) for (const [z, zl] of seite.zeilen.entries()) {
      if (!zl.text.trim()) continue;
      const v = tor.verdecken(zl.text, map); map = v.map;
      if (v.leck) return { auftrag: "", map, leck: v.leck, zeilen };
      const k = `${vorsilbe}S${s + 1}Z${z + 1}`; zeilen.set(k, v.text); liste.push(`${k}: ${v.text}`);
    }
  } else for (const [s, seite] of seiten.entries()) {
    // HS4 17.12. (H4): die Seite erst als GANZES verdecken – „Name, Vorname“ ⏎ „Brinkholm, Jesper“, Straße allein, GROSS-Anschriftblock,
    // „Tag und Ort der Geburt“ ⏎ Werte brauchen den Zusammenhang. Dann die Zeilen aus dem verdeckten Text.
    const nr = seite.zeilen.map((zl, z) => ({ z, t: zl.text })).filter((x) => x.t.trim());
    if (!nr.length) continue;
    const ganz = tor.verdecken(nr.map((x) => x.t.replace(/\n/g, " ")).join("\n"), map);
    if (ganz.leck) return { auftrag: "", map: ganz.map, leck: ganz.leck, zeilen };
    map = ganz.map;
    let verdeckt = ganz.text.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, "").split("\n");
    if (verdeckt.length !== nr.length) {
      // Zeilenzahl stimmt nicht (die Maske hat Zeilen zusammengefasst): jede Zeile mit der gefüllten Zuordnung verdecken und gegen alle
      // Werte der Zuordnung prüfen – steht einer noch lesbar da, geht der Teil nicht hinaus.
      verdeckt = nr.map((x) => { const v = tor.verdecken(x.t, map); map = v.map; return v.text.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, ""); });
      const offen = wertLesbar(verdeckt.join("\n"), map);
      if (offen) return { auftrag: "", map, leck: offen, zeilen };
    }
    nr.forEach((x, i) => { const k = `${vorsilbe}S${s + 1}Z${x.z + 1}`; const t = verdeckt[i].trim(); zeilen.set(k, t); liste.push(`${k}: ${t}`); });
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

// ---------- Ablauf in Teilstücken (Paket 119 Punkt 7, Klaus 14.12.2026: „muss für 100 Teile taugen“) ----------
// Große Mengen laufen in Stücken zu KI_STUECK Teilen: mit Schlüssel automatisch nacheinander (EIN Balken „Teil 3 von 8“), ohne Schlüssel
// als Kopier-Aufträge mit Zählung („Auftrag 3 von 8“). Jedes fertige Stück kommt sofort zurück (`jeStueck`) – ein Abbruch mittendrin
// verliert die fertigen Stücke nicht. Ein Teil, der Klartext enthielte (`leck`), geht nicht hinaus; die übrigen schon.
export type KiFrager = { fragen: (auftrag: string, signal?: AbortSignal) => Promise<string> };
export type KiOcrTeil = { id: string; seiten: KiSeite[] };
/** `kennungen`: welche Kennung im Auftrag (T1, T2 …) zu welchem Teil gehört – nur für die Anzeige auf dem Gerät (2.28.123, Klaus: die
 *  Rückfragen der KI „T4 …“ ließen sich keiner Datei zuordnen). Die Namen der Dateien gehen nie in den Auftrag. */
export type KopierAuftrag<E> = { auftrag: string; lesen: (antwort: string) => E; kennungen?: Array<{ k: string; id: string }> };
export const KI_STUECK = 12;
export const inStuecken = <T,>(liste: readonly T[], groesse = KI_STUECK): T[][] => Array.from({ length: Math.ceil(liste.length / groesse) }, (_, i) => liste.slice(i * groesse, i * groesse + groesse));
type Lauf<E> = { fortschritt?: (i: number, n: number) => void; signal?: AbortSignal; jeStueck?: (e: E) => void; stueck?: number; /** alle gewählten Teile (Übersicht, Nummern) – ab Werk die übergebenen */ alle?: readonly KiTeil[]; /** gemeinsame Zuordnung über mehrere Aufrufe (In einem Zug) */ zuordnung?: { map: Record<string, string>; uebersicht?: string[] } };
/** Gegenprobe: Stand vor 17.12. – jedes Stück mit eigener Zuordnung. */
/** Gegenprobe M5: Stand 65279e1 – Übersicht in jedem Stück neu gerechnet. */
const uebersichtJeStueck = () => !!(globalThis as { __uebersichtJeStueck?: boolean }).__uebersichtJeStueck;
const gemeinsameAus = () => !!(globalThis as { __zuordnungJeStueck?: boolean }).__zuordnungJeStueck;
const harterFehler = (e: unknown) => /Schlüssel|Internet|angehalten|abort/i.test(String((e as Error)?.message || (e as Error)?.name));

/** Ein Stück Sortieren: Teile mit Klartext fallen heraus (Fehlertext), der Rest geht als EIN Auftrag. */
/** F4 (Runde 7): die Meldung nennt nie den Namen. Gegenprobe `__leerAuftragAlt` = Stand 0efcab7 (leerer Auftrag möglich, Name in der Meldung). */
const leerAlt = () => !!(globalThis as { __leerAuftragAlt?: boolean }).__leerAuftragAlt;
export const NICHT_GESENDET = (nr: number) => `Teil ${nr}: 1 Unterlage nicht gesendet (Name wäre lesbar geblieben).`;
function sortierStueck(tor: KiTor, stueck: KiTeil[], bereiche: readonly string[], arten: readonly string[], nr0: number, fehler: string[], alle: readonly KiTeil[], z: { map: Record<string, string>; uebersicht?: string[] } = { map: {} }) {
  let sauber = stueck.filter((t, j) => { const a = sortierAuftrag(tor, [t], bereiche, arten); if (a.leck) fehler.push(leerAlt() ? `Teil ${nr0 + j + 1}: nicht gesendet – „${a.leck}“ wäre lesbar geblieben.` : NICHT_GESENDET(nr0 + j + 1)); return !a.leck; });
  const bauen = (liste: KiTeil[]) => liste.length ? sortierAuftrag(tor, liste, bereiche, arten, { alle, map: gemeinsameAus() ? undefined : z.map, uebersicht: gemeinsameAus() || uebersichtJeStueck() ? undefined : z.uebersicht }) : null;
  let a = bauen(sauber);
  // F4: leckt erst das ganze Stück (gemeinsame Zuordnung), die betroffene Unterlage herausnehmen und den Rest neu bauen – nie ein leerer Auftrag
  if (a?.leck && !leerAlt()) {
    const behalten: KiTeil[] = [];
    for (const t of sauber) { const probe = bauen([...behalten, t]); if (probe?.leck) fehler.push(NICHT_GESENDET(nr0 + stueck.indexOf(t) + 1)); else behalten.push(t); }
    sauber = behalten; a = bauen(sauber);
  }
  if (a && !a.leck && !gemeinsameAus()) z.map = a.map;
  return { sauber, a: a && (a.leck || !a.auftrag.trim()) && !leerAlt() ? null : a };
}
/** Weg 1 (Sortieren und benennen) für beliebig viele Teile. */
export async function kiSortieren(tor: KiTor, frager: KiFrager | null, teile: KiTeil[], bereiche: readonly string[], arten: readonly string[],
  o: Lauf<Map<string, KiSortVorschlag>> = {}): Promise<{ vorschlaege: Map<string, KiSortVorschlag>; fehler: string[]; abgebrochen?: boolean } | { kopieren: Array<KopierAuftrag<Map<string, KiSortVorschlag>>>; fehler: string[] } | { leck: string }> {
  const st = inStuecken(teile, o.stueck); const fehler: string[] = []; const alle = o.alle || teile; const z = o.zuordnung || { map: {} };
  if (!z.uebersicht && !gemeinsameAus() && !uebersichtJeStueck() && alle.length > 1 && !(globalThis as { __ausschlussAlt?: boolean }).__ausschlussAlt) { const u = uebersichtZeilen(tor, alle, z.map); z.map = u.map; z.uebersicht = u.zeilen; }
  if (!frager) {
    const kopieren: Array<KopierAuftrag<Map<string, KiSortVorschlag>>> = [];
    for (const [i, x] of st.entries()) { const { sauber, a } = sortierStueck(tor, x, bereiche, arten, i * (o.stueck || KI_STUECK), fehler, alle, z); if (a) kopieren.push({ auftrag: a.auftrag, lesen: (antwort) => sortierAntwortLesen(tor, antwort, a.map, sauber, bereiche, alle), kennungen: sauber.map((t, j) => ({ k: `T${nummerIn(alle, t, j + 1)}`, id: t.id })) }); }
    if (!kopieren.length && fehler.length) return { leck: fehler[0] };
    return { kopieren, fehler };
  }
  const vorschlaege = new Map<string, KiSortVorschlag>();
  for (const [i, x] of st.entries()) {
    if (o.signal?.aborted) return { vorschlaege, fehler, abgebrochen: true };
    o.fortschritt?.(i + 1, st.length);
    const { sauber, a } = sortierStueck(tor, x, bereiche, arten, i * (o.stueck || KI_STUECK), fehler, alle, z); if (!a) continue;
    try {
      const m = sortierAntwortLesen(tor, await frager.fragen(a.auftrag, o.signal), a.map, sauber, bereiche, alle);
      for (const [k, v] of m) vorschlaege.set(k, v);
      if (m.size < sauber.length) fehler.push(`Teil ${i + 1} von ${st.length}: ${sauber.length - m.size} ohne lesbare Antwort.`);
      o.jeStueck?.(m);
    } catch (e) { if (o.signal?.aborted) return { vorschlaege, fehler, abgebrochen: true }; fehler.push(`Teil ${i + 1} von ${st.length}: ${e instanceof Error ? e.message : "KI nicht erreichbar"}`); if (harterFehler(e)) break; }
  }
  return { vorschlaege, fehler };
}

/** Ein Stück Texterkennung prüfen: Zeilen mit Vorsilbe T1, T2 … in EINEM Auftrag (eine Zuordnung). */
function ocrStueck(tor: KiTor, stueck: KiOcrTeil[], nr0: number, fehlerAlle: string[], start?: Record<string, string>): { auftrag: string; teileA: Array<{ t: KiOcrTeil; vorsilbe: string; zeilen: Map<string, string> }> } | null {
  let map: Record<string, string> = { ...start }; const fehler: string[] = []; const teileA: Array<{ t: KiOcrTeil; vorsilbe: string; zeilen: Map<string, string> }> = []; const zeilen: string[] = []; let kopf = "";
  for (const [j, t] of stueck.entries()) {
    const a = ocrAuftrag(tor, t.seiten, map, `T${j + 1}`);
    if (a.leck) { fehler.push(leerAlt() ? `Teil ${nr0 + j + 1}: nicht gesendet – „${a.leck}“ wäre lesbar geblieben.` : NICHT_GESENDET(nr0 + j + 1)); continue; }
    map = a.map; teileA.push({ t, vorsilbe: `T${j + 1}`, zeilen: a.zeilen });
    const z = a.auftrag.split("\n"); if (!kopf) kopf = z.filter((x) => !/^T\d+S\d+Z\d+: /.test(x)).join("\n").trim();
    zeilen.push(...z.filter((x) => /^T\d+S\d+Z\d+: /.test(x)));
  }
  // 2.28.136: was ein späterer Teil als Namen zeigt, gilt auch für die früheren – einmal neu mit der vollen Zuordnung
  if (!start && wertLesbar(zeilen.join("\n"), map)) return ocrStueck(tor, stueck, nr0, fehlerAlle, map);
  fehlerAlle.push(...fehler);
  return teileA.length ? { auftrag: `${kopf}\n\n${zeilen.join("\n")}`, teileA } : null;
}
const ocrLesen = (teileA: Array<{ t: KiOcrTeil; vorsilbe: string; zeilen: Map<string, string> }>, antwort: string) => new Map(teileA.map((x) => [x.t.id, ocrAntwortLesen(antwort, x.zeilen, x.t.seiten, x.vorsilbe)]));
/** Weg 2 (Texterkennung prüfen) für beliebig viele Teile. */
export async function kiTextPruefen(tor: KiTor, frager: KiFrager | null, teile: KiOcrTeil[], o: Lauf<Map<string, KiBerichtigung[]>> = {}):
  Promise<{ berichtigungen: Map<string, KiBerichtigung[]>; fehler: string[]; abgebrochen?: boolean } | { kopieren: Array<KopierAuftrag<Map<string, KiBerichtigung[]>>>; fehler: string[] } | { leck: string }> {
  const st = inStuecken(teile, o.stueck); const fehler: string[] = [];
  if (!frager) {
    const kopieren: Array<KopierAuftrag<Map<string, KiBerichtigung[]>>> = [];
    for (const [i, x] of st.entries()) { const a = ocrStueck(tor, x, i * (o.stueck || KI_STUECK), fehler); if (a) kopieren.push({ auftrag: a.auftrag, lesen: (antwort) => ocrLesen(a.teileA, antwort), kennungen: a.teileA.map((x) => ({ k: x.vorsilbe, id: x.t.id })) }); }
    if (!kopieren.length && fehler.length) return { leck: fehler[0] };
    return { kopieren, fehler };
  }
  const berichtigungen = new Map<string, KiBerichtigung[]>();
  for (const [i, x] of st.entries()) {
    if (o.signal?.aborted) return { berichtigungen, fehler, abgebrochen: true };
    o.fortschritt?.(i + 1, st.length);
    const a = ocrStueck(tor, x, i * (o.stueck || KI_STUECK), fehler); if (!a) continue;
    try { const m = ocrLesen(a.teileA, await frager.fragen(a.auftrag, o.signal)); for (const [k, v] of m) berichtigungen.set(k, v); o.jeStueck?.(m); }
    catch (e) { if (o.signal?.aborted) return { berichtigungen, fehler, abgebrochen: true }; fehler.push(`Teil ${i + 1} von ${st.length}: ${e instanceof Error ? e.message : "KI nicht erreichbar"}`); if (harterFehler(e)) break; }
  }
  return { berichtigungen, fehler };
}

/** „In einem Zug“ (Klaus 14.12.): je Stück erst Texterkennung prüfen, dann sortieren und benennen – ein Balken über alle Stücke. */
export async function kiAlles(tor: KiTor, frager: KiFrager, sortTeile: KiTeil[], ocrTeile: KiOcrTeil[], bereiche: readonly string[], arten: readonly string[],
  o: { fortschritt?: (i: number, n: number) => void; signal?: AbortSignal; jeStueck?: (e: { vorschlaege: Map<string, KiSortVorschlag>; berichtigungen: Map<string, KiBerichtigung[]> }) => void; stueck?: number } = {}) {
  const ids = [...new Set([...ocrTeile.map((t) => t.id), ...sortTeile.map((t) => t.id)])];
  const st = inStuecken(ids, o.stueck); const fehler: string[] = []; let abgebrochen = false;
  const vorschlaege = new Map<string, KiSortVorschlag>(), berichtigungen = new Map<string, KiBerichtigung[]>(); const zuordnung: { map: Record<string, string>; uebersicht?: string[] } = { map: {} };
  for (const [i, x] of st.entries()) {
    if (o.signal?.aborted) { abgebrochen = true; break; }
    o.fortschritt?.(i + 1, st.length);
    const set = new Set(x);
    const b = await kiTextPruefen(tor, frager, ocrTeile.filter((t) => set.has(t.id)), { signal: o.signal, stueck: x.length || 1 });
    const v = await kiSortieren(tor, frager, sortTeile.filter((t) => set.has(t.id)), bereiche, arten, { signal: o.signal, stueck: x.length || 1, alle: sortTeile, zuordnung });
    const bm = "berichtigungen" in b ? b.berichtigungen : new Map<string, KiBerichtigung[]>(), vm = "vorschlaege" in v ? v.vorschlaege : new Map<string, KiSortVorschlag>();
    for (const r of [b, v]) if ("fehler" in r) fehler.push(...r.fehler.map((f) => `Teil ${i + 1} von ${st.length}: ${f.replace(/^Teil \d+ von \d+: /, "")}`)); else if ("leck" in r) fehler.push(`Teil ${i + 1} von ${st.length}: ${r.leck}`);
    for (const [k, w] of bm) berichtigungen.set(k, w); for (const [k, w] of vm) vorschlaege.set(k, w);
    o.jeStueck?.({ vorschlaege: vm, berichtigungen: bm });
    if (("abgebrochen" in b && b.abgebrochen) || ("abgebrochen" in v && v.abgebrochen)) { abgebrochen = true; break; }
  }
  return { vorschlaege, berichtigungen, fehler, abgebrochen };
}
