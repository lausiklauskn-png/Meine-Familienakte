/** 0.4.59 (HS5/Klaus 23.12.2026: „wenn ich in Absender eintrage, bedeutet das noch nicht, dass der Dateiname entsprechend passt“): EIN Namensschema.
 *  Der Name eines Dokuments entsteht nur aus seinen Feldern, nie aus zufälligem Text – Akte und Private Akte übernehmen diese Datei byte-gleich.
 *    Kontoauszug       · Bank · …4711 · Person · 01.–31.03.2015        (Konto: nur die letzten vier Stellen)
 *    Gehaltsabrechnung · Arbeitgeber · Person · November 2002
 *    alles andere      Art · Absender · TT.MM.JJJJ
 *  Ein unsicheres Datum steht nie im Namen. Was für die Art fehlt, nennt `namensFehlt` – die Datei gilt dann als „ungenau benannt“.
 *  Ohne Oberfläche, ohne Netz. */
import { istRolle, istTabellenkopf, istWerbespruch } from "./erkennen.ts";
import { gehaltLesen, istGehaltsabrechnung } from "./gehalt.ts";
import { empfaengerImText, ichJetzt } from "./ich.ts";
import { anzeigeName } from "./personen.ts";
import { kontoKennung, zeitraumImKontoauszug } from "./konto.ts";
import type { Datei, Wert } from "./typen.ts";

const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const LEER = /^(?:unbekannt|unklar|allgemein|keine?|ohne|n\/a|-+|—|–|\?+)$/i;
const leer = (w?: string) => !w?.trim() || LEER.test(w.trim());

// ---------- Absender ----------
const RECHTSFORM = /\b(gmbh|mbh|ag|kg|ohg|gbr|ug|e\.?\s?v\.?|se|co\.?|& co\.?|kgaa|haftungsbeschränkt)\b\.?/gi;
/** Kennung statt Wort („99010190X999“, „47 172 00107“) */
const ISTKENNUNG = (t: string) => (!/\s/.test(t.trim()) && (t.match(/\d/g) || []).length >= 4) || /^[\d\s/.-]+$/.test(t.trim()) && (t.match(/\d/g) || []).length >= 6;
/** Absender kurz: ohne Rechtsform, höchstens zwei Wörter und 24 Zeichen. */
export function absenderKurz(a?: string): string {
  if (!a || a === "unbekannt") return "";
  // 2.28.124 (HS5): eine Kennung oder eine Überschrift („Meldung zur Sozialversicherung“) ist kein Absender – nie zu „Meldung zur“ kappen
  if (ISTKENNUNG(a) || /^(meldung|bescheinigung|abrechnung|mitteilung|bescheid|nachweis)\s+(zur|zum|der|über|für|des)\b/i.test(a.trim())) return "";
  // 0.4.57 (Klaus' Titel „… Arbeitgeber (Betriebsnr. · 01.01.2007“): ohne Namen steht die Betriebsnummer ganz da, sonst fällt eine angefangene Klammer weg
  const bn = /^arbeitgeber\b[^\d]{0,20}betriebs[ -]{0,2}(?:nr\.?|nummer)[^\d]{0,4}(\d{8})/i.exec(a.trim()); if (bn) return `Arbeitgeber ${bn[1]}`;
  a = a.replace(/\s*\([^)]*(?:\)|$)/g, " ").trim() || a;
  // 2.28.124 („B&R …“ wurde „B R“): „&“ bleibt im Namen; ein freistehendes „&“ zählt nicht als Wort („Müller & Söhne“ = zwei Wörter)
  const toks = a.replace(RECHTSFORM, " ").replace(/,+/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const aus: string[] = []; let woerter = 0;
  for (const t of toks) { if (t === "&") { if (woerter && woerter < 2) aus.push(t); continue; } if (woerter >= 2) break; aus.push(t); woerter++; }
  while (aus[aus.length - 1] === "&") aus.pop();
  const w = aus.join(" ");
  return w.length > 24 ? `${w.slice(0, 23)}…` : w;
}
/** Gattungswörter: benennen eine Sache oder Rolle, keinen Absender */
const GATTUNG = /^(?:sv-?versicherung|sozialversicherung|krankenversicherung|rentenversicherung|pflegeversicherung|arbeitslosenversicherung|versicherung|versicherer|versicherungsnehmer(?: und)?|(?:gehalts|lohn|entgelt)?abrechnung|bescheinigung|meldebescheinigung|mitteilung|bescheid|rechnung|vertrag|kontoauszug|arbeitgeber(?:in)?|arbeitnehmer(?:in)?|darlehensnehmer(?:in)?|kreditnehmer(?:in)?|firma|absender|empfänger|kunde|kundin|bank|behörde|amt|finanzamt|krankenkasse|beschäftigung|unterlage|dokument|schreiben|brief)$/i;
/** Sagt der Absender nichts? Leer, Gattungswort, Tabellenkopf, „Arbeitgeber (Betriebsnr. …“ ohne Namen, Feldbeschriftung („Vorname: …“), Bruchstück mit Klammer. */
export function absenderUngenau(wert?: string): boolean {
  const t = (wert || "").replace(/\s+/g, " ").trim();
  if (leer(t) || istTabellenkopf(t) || GATTUNG.test(t.replace(/[.,:;]+$/, ""))) return true;
  if (/^arbeitgeber\b.{0,20}betriebs[ -]{0,2}(?:nr|nummer)/i.test(t) || /^arbeitgeber \d{8}$/i.test(t)) return true;
  return /^(?:vor|nach)?name\s*:/i.test(t) || /^[[({<|]/.test(t) || (t.match(/\p{L}/gu) || []).length < 2;
}
const nurBuchstaben = (x: string) => x.toLowerCase().replace(/[^a-zäöüß]/g, "");
/** Ist der Absender du selbst? (Name bzw. Namensteile aus der Akte) – nur bei ausgehenden Briefen gehört er in den Namen */
const istIch = (a: string | undefined, ich: string[]) => { const k = nurBuchstaben(a || ""); return k.length >= 4 && ich.map(nurBuchstaben).filter((x) => x.length >= 4).some((p) => p === k || (k.includes(p) && p.length >= 5)); };
function absenderTeil(d: Datei, ich: string[]): string {
  const w = d.felder.absender?.wert, kurz = absenderKurz(w);
  if (d.richtung === "aus") { const an = empfaengerImText(d.volltext || d.kopfText || "")[0]; return [kurz, an ? `an ${an.replace(/\s+/g, " ").trim().slice(0, 40)}` : ""].filter(Boolean).join(" "); }
  if (istIch(w, ich)) return "";
  return (absenderUngenau(w) || (d.felder.absender?.quelle !== "du" && !!w && istWerbespruch(w))) && !/^Arbeitgeber \d{8}$/.test(kurz) ? "" : kurz;
}

// ---------- Datum, Monat, Zeitraum ----------
/** Ohne Datum im Text setzen die Siebe das Änderungsdatum der Datei (unsicher) – bei getrennten Briefen der Moment des Trennens. Nur ein Datum aus dem Brief zählt. */
export const briefDatum = (d: Datei): string | undefined => { const w = d.felder.datum; return w && !(w.quelle === "regel" && !w.sicher && /kein Datum im Text|Änderungsdatum/.test(w.grund)) ? w.wert : undefined; };
const fest = (w?: Wert) => !!w && !leer(w.wert) && (w.sicher || ((w.quelle === "du" || w.quelle === "ki") && !/^bitte prüfen|bitte prüfen$/.test(w.grund || "")));
/** Das Datum für den Namen: aus dem Brief und sicher (oder von dir) – sonst keines. */
export const sicheresDatum = (d: Datei): string | undefined => { const iso = briefDatum(d); return iso && /^\d{4}-\d{2}-\d{2}/.test(iso) && fest(d.felder.datum) ? iso.slice(0, 10) : undefined; };
const tag = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const monat = (iso: string) => `${MONATE[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
/** „01.–31.03.2015“, „01.03.–30.04.2015“, „15.12.2014–14.01.2015“ */
export function zeitraumText(z?: { von: string; bis: string }): string {
  if (!z || !/^\d{4}-\d{2}-\d{2}$/.test(z.von) || !/^\d{4}-\d{2}-\d{2}$/.test(z.bis)) return "";
  if (z.von === z.bis) return tag(z.von);
  if (z.von.slice(0, 7) === z.bis.slice(0, 7)) return `${z.von.slice(8)}.–${tag(z.bis)}`;
  return z.von.slice(0, 4) === z.bis.slice(0, 4) ? `${tag(z.von).slice(0, 6)}–${tag(z.bis)}` : `${tag(z.von)}–${tag(z.bis)}`;
}
/** Zeitraum aus einer Eingabe: „01.03.2015 – 31.03.2015“, „01.–31.03.2015“, „03/2015“, „März 2015“, „2015“; sonst null. */
export function zeitraumLesen(t: string): { von: string; bis: string } | null {
  const s = t.trim().replace(/\s+/g, " "), p = (n: string | number) => String(n).padStart(2, "0");
  const gueltig = (von: string, bis: string) => { const ok = (x: string) => { const d = new Date(`${x}T00:00:00Z`); return !isNaN(+d) && d.toISOString().slice(0, 10) === x; }; return ok(von) && ok(bis) && von <= bis ? { von, bis } : null; };
  let m = /^(\d{1,2})\.(?:(\d{1,2})\.(\d{4})?)? ?(?:bis|–|-|—) ?(\d{1,2})\.(\d{1,2})\.(\d{4})$/i.exec(s);
  if (m) return gueltig(`${m[3] || m[6]}-${p(m[2] || m[5])}-${p(m[1])}`, `${m[6]}-${p(m[5])}-${p(m[4])}`);
  const ganz = (j: number, mo: number) => gueltig(`${j}-${p(mo)}-01`, `${j}-${p(mo)}-${p(new Date(Date.UTC(j, mo, 0)).getUTCDate())}`);
  if ((m = /^(\d{1,2})[/. -](\d{4})$/.exec(s))) return Number(m[1]) >= 1 && Number(m[1]) <= 12 ? ganz(Number(m[2]), Number(m[1])) : null;
  if ((m = /^(\p{L}+) (\d{4})$/u.exec(s))) { const i = MONATE.findIndex((x) => x.toLowerCase() === m![1].toLowerCase()); return i >= 0 ? ganz(Number(m[2]), i + 1) : null; }
  return /^\d{4}$/.test(s) ? gueltig(`${s}-01-01`, `${s}-12-31`) : null;
}

// ---------- Konto ----------
/** Konto und Zeitraum eines Kontoauszugs aus dem Text ergänzen; von dir Gesetztes bleibt. Kein Kontoauszug → beides weg (außer von dir). */
export function kontoErgaenzen(d: Datei): Datei {
  const n = { ...d }, voll = d.volltext || d.kopfText || "", auszug = istKontoauszug(d);
  if (n.konto?.quelle !== "du") { const k = auszug ? kontoKennung(voll) : null; if (k) n.konto = { wert: kontoSchreibweise(k.wert), sicher: true, grund: "Konto im Kopf des Auszugs", quelle: "regel" }; else delete n.konto; }
  if (n.zeitraum?.quelle !== "du") { const zr = auszug ? zeitraumImKontoauszug(voll) : null; if (zr) n.zeitraum = zr; else delete n.zeitraum; }
  return n;
}
/** „DE|37050198|1234567“ → „1234567 (BLZ 37050198)“ */
const kontoSchreibweise = (k: string) => { const t = k.split("|"); return t[0] === "DE" && t.length === 3 ? `${t[2]} (BLZ ${t[1]})` : t[0] === "NR" ? t[1] : k; };
/** „…4711“ – im Namen stehen nie mehr als die letzten vier Stellen; weniger als vier Ziffern sind kein Konto */
export function kontoEnde(wert?: string): string {
  const z = (wert || "").replace(/\(?\s*(?:BLZ|BIC|SWIFT|IBAN\s*$).*$/i, "").replace(/[^0-9A-Za-z]/g, "");
  return (z.match(/\d/g) || []).length >= 4 ? `…${z.slice(-4)}` : "";
}

// ---------- Art ----------
export const istKontoauszug = (d: Datei) => /kontoauszug/i.test(d.felder.schriftstueck?.wert || "");
const monatsGrund = (d: Datei) => /^Abrechnungsmonat /.test(d.felder.datum?.grund || "");
/** Abrechnungsmonat aus dem Text („JJJJ-MM“), "" = Gehaltsabrechnung ohne lesbaren Monat, null = keine. Nur für die Art „Abrechnung“; gemerkt je Datei. */
const LOHN_TEXT = new WeakMap<Datei, string | null>();
function lohnText(d: Datei): string | null {
  let v = LOHN_TEXT.get(d); if (v !== undefined) return v;
  const t = d.volltext || d.kopfText || ""; v = d.gehalt ? d.gehalt.zeitraum || "" : istGehaltsabrechnung(t) ? gehaltLesen(t)?.zeitraum || "" : null;
  LOHN_TEXT.set(d, v); return v;
}
const ABRECHNUNG = /(?:gehalts|lohn|entgelt|verdienst|bezüge)[- ]?abrechnung/i;
export const istGehaltDatei = (d: Datei) => { const a = d.felder.schriftstueck?.wert || ""; return ABRECHNUNG.test(a) || ((leer(a) || /abrechnung/i.test(a)) && (monatsGrund(d) || lohnText(d) !== null)); };
function lohnsteuerArt(d: Datei): string {
  const a = d.felder.schriftstueck?.wert || ""; if (!leer(a) && !/bescheinigung|lohnsteuer|karte/i.test(a)) return "";
  const m = /lohnsteuer\s*-?\s*(bescheinigung|karte)\b[^\n]{0,40}?\b((?:19|20)\d{2})\b/i.exec((d.volltext || d.kopfText || "").split("\n", 8).join("\n"));
  return m ? `Lohnsteuer${m[1].toLowerCase()} ${m[2]}` : "";
}
/** Der Abrechnungsmonat: von dir gesetztes Datum, sonst der Monat der Überschrift. Ein Druck- oder Eintrittsdatum ist kein Abrechnungsmonat. */
function abrechnungsMonat(d: Datei): string {
  const w = d.felder.datum, iso = sicheresDatum(d);
  if (iso && (w!.quelle === "du" || monatsGrund(d))) return monat(iso);
  const z = lohnText(d); return z && /^\d{4}-\d{2}/.test(z) ? monat(`${z.slice(0, 7)}-01`) : "";
}
/** Ohne Anrede, wenn Vor- und Nachname da sind („Herr Erik Beispiel“ → „Erik Beispiel“; „Frau Testfeld“ bleibt). */
const personTeil = (d: Datei) => (fest(d.felder.betrifft) && (d.felder.betrifft!.quelle === "du" || !istRolle(d.felder.betrifft!.wert)) ? anzeigeName(d.felder.betrifft!.wert).replace(/\s+/g, " ").trim().replace(/^(?:Herrn?|Frau)\s+(?=\S+\s+\S)/, "").slice(0, 40) : "");

// ---------- Name ----------
const ichNamen = (): string[] => { const n = ichJetzt()?.name; return n ? [n, ...n.split(/\s+/)] : []; };
/** Der Name aus den Feldern (ohne Endung). Fehlt etwas, bleibt es weg; sind weder Art noch Absender bekannt, steht „Unterlage“ vorn. `ich` = dein Name aus der Akte. */
export function nameAusFeldern(d: Datei, ich: string[] = ichNamen()): string {
  const absender = absenderTeil(d, ich), iso = sicheresDatum(d);
  let teile: string[];
  if (istKontoauszug(d)) teile = ["Kontoauszug", absender, kontoEnde(d.konto?.wert), personTeil(d), zeitraumText(d.zeitraum) || (iso ? tag(iso) : "")];
  else if (istGehaltDatei(d)) teile = ["Gehaltsabrechnung", absender, personTeil(d), abrechnungsMonat(d) || (iso ? tag(iso) : "")];
  else {
    const a = d.felder.schriftstueck?.wert, art = lohnsteuerArt(d) || (leer(a) ? "" : a!.replace(/\s+/g, " ").trim().slice(0, 60));
    teile = [art || (absender ? "" : "Unterlage"), absender, iso ? tag(iso) : ""];
  }
  return teile.filter(Boolean).join(" · ").replace(/[/\\:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
}
/** Was dem Namen für diese Art fehlt (ohne Absender und Person, die prüft `ungenau`): Konto, Zeitraum, Abrechnungsmonat, Datum. */
export function namensFehlt(d: Datei): string[] {
  if (istKontoauszug(d)) return [kontoEnde(d.konto?.wert) ? "" : "ohne Konto", zeitraumText(d.zeitraum) ? "" : "ohne Zeitraum"].filter(Boolean);
  if (istGehaltDatei(d)) return abrechnungsMonat(d) ? [] : ["ohne Abrechnungsmonat"];
  if (d.felder.schriftstueck?.wert === "Foto" || sicheresDatum(d)) return [];
  return [briefDatum(d) ? "Datum unsicher" : "ohne Datum"];
}
/** Kommt ein Name schon vor (`belegt`, klein geschrieben), bekommt er „ (2)“, „ (3)“ … – zwei Dokumente heißen nie gleich. Trägt den Namen ein. */
export function eindeutigerName(name: string, endung: string, belegt: Set<string>): string {
  let n = name + endung; for (let i = 2; belegt.has(n.toLocaleLowerCase("de")); i++) n = `${name} (${i})${endung}`;
  belegt.add(n.toLocaleLowerCase("de")); return n;
}
export const namensEndung = (name: string) => /\.[a-z][a-z0-9]{1,4}$/i.exec(name)?.[0] || "";
/** Trägt die Datei schon diesen Namen (auch mit Zähler „ (2)“)? */
export const heisstSchon = (alt: string, name: string) => { const o = alt.slice(0, alt.length - namensEndung(alt).length); return o === name || (o.startsWith(name) && /^ \(\d+\)$/.test(o.slice(name.length))); };
