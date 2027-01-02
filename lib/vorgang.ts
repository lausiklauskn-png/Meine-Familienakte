// Bausitzung G (Klaus 08.12.2026: „Ja, genau so machen.“): Vorgang als eigener Arbeitsplatz – reine Regeln ohne Browser.
// Weitergeben (Liste mit Haken, sprechende Namen, Deckblatt), Auge in der Liste, Zusammen ansehen / Zusammenführen,
// Vorschlag „Gehört zum Vorgang …?“ für alle Vorgänge (Versicherungsfall aus lib/versicherungsfall.ts zuerst), Suchbegriffe für Mails.
import { absenderKern, absenderVon as absenderDerNotiz } from "./mappen.ts";
import type { FamilyRecordUnion, FamilyRelation } from "./family-data-model.ts";
import { aelterAls, briefTag, dokJeFrist, fristBrief } from "./fristen-sicher.ts";
import { ohneStandard } from "./zusammenhang-merkmale.ts";
import { eintragName, versicherungsfallVorschlag } from "./versicherungsfall.ts";

/** Was die Regeln von einer Unterlage brauchen (LocalDocument passt dazu). */
export type VorgangDok = {
  id: string; originalName: string; titel?: string | null; documentDate?: string | null; addedAt?: string | null;
  mimeType?: string | null; notes?: string | null; textAuszug?: string | null; aussortiert?: unknown;
  mailHerkunft?: { von?: string; betreff?: string; datum?: string; messageId?: string } | null;
};
export type BuendelEintrag = { id: string; art: "unterlage" | "mail"; titel: string; datum: string | null; dateiname: string };

const klein = (s: string) => s.toLocaleLowerCase("de").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss");
const falte = (s: string) => klein(s).replace(/[^a-z0-9]/g, "");
const daten = (r: FamilyRecordUnion) => (r.data || {}) as Record<string, unknown>;
const offen = (r: FamilyRecordUnion) => !["erledigt", "archiviert"].includes(r.status);
const tag = (v?: string | null) => (v && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);

export const istMail = (d: VorgangDok) => /\.eml$/i.test(d.originalName) || d.mimeType === "message/rfc822";
export const dokTitel = (d: VorgangDok) => (d.titel || "").trim() || (istMail(d) && d.mailHerkunft?.betreff) || d.originalName;
export const dokDatum = (d: VorgangDok) => tag(d.documentDate) || tag(d.mailHerkunft?.datum) || tag(d.addedAt);

/** Direkt mit dem Vorgang verknüpfte Kennungen (in beide Richtungen). */
export function vorgangNachbarn(caseId: string, relations: FamilyRelation[]): Set<string> {
  const ids = new Set<string>();
  for (const r of relations) { if (r.fromId === caseId) ids.add(r.toId); else if (r.toId === caseId) ids.add(r.fromId); }
  ids.delete(caseId);
  return ids;
}

/** Dateiname ohne Zeichen, die ein Dateisystem nicht nimmt; Leerzeichen → „_“, höchstens 60 Zeichen. */
export function nameSauber(s: string, max = 60): string {
  return s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\.+$/, "").trim().replace(/\s+/g, "_").slice(0, max).replace(/_+$/, "") || "Unterlage";
}
const endung = (name: string) => { const m = /\.([a-z0-9]{1,5})$/i.exec(name); return m ? `.${m[1].toLowerCase()}` : ""; };
/** „03_2026-11-04_Brief_der_Versicherung.pdf“ – Nummer, Tag, Titel, Endung des Originals. */
export function sprechenderName(nr: number, e: { titel: string; datum: string | null }, original: string): string {
  const titel = nameSauber(e.titel.replace(new RegExp(`${endung(original).replace(".", "\\.")}$`, "i"), ""));
  return `${String(nr).padStart(2, "0")}_${e.datum || "ohne_Datum"}_${titel}${endung(original)}`;
}

/** Unterlagen und Mails des Vorgangs nach Datum (ohne Datum zuletzt), mit sprechendem Namen – die Haken-Liste fürs Weitergeben. */
export function buendelListe(caseId: string, relations: FamilyRelation[], dokumente: VorgangDok[]): BuendelEintrag[] {
  const ids = vorgangNachbarn(caseId, relations);
  const liste = dokumente.filter((d) => ids.has(d.id) && !d.aussortiert)
    .map((d) => ({ d, titel: dokTitel(d), datum: dokDatum(d) }))
    .sort((a, b) => (a.datum || "9999").localeCompare(b.datum || "9999") || a.titel.localeCompare(b.titel, "de"));
  return liste.map(({ d, titel, datum }, i) => ({ id: d.id, art: istMail(d) ? "mail" : "unterlage", titel, datum, dateiname: sprechenderName(i + 1, { titel, datum }, d.originalName) }));
}

const deDatum = (v: string | null) => (v ? `${v.slice(8, 10)}.${v.slice(5, 7)}.${v.slice(0, 4)}` : "ohne Datum");
/** Deckblatt als Text (für lib/text-pdf): Übersicht, offene Fristen und Aufgaben, Zeitleiste der gewählten Einträge. */
export function deckblattText(fall: FamilyRecordUnion, records: FamilyRecordUnion[], relations: FamilyRelation[], dokumente: VorgangDok[], gewaehlt: BuendelEintrag[], heute = new Date()): string {
  const d = daten(fall); const ids = vorgangNachbarn(fall.id, relations);
  const auge = vorgangAuge(fall.id, records, relations, dokumente);
  const termine = records.filter((r) => ids.has(r.id) && ["deadline", "task"].includes(r.recordType) && r.status !== "archiviert")
    .map((r) => ({ art: r.recordType === "deadline" ? "Frist" : "Aufgabe", titel: eintragName(r), datum: tag(String(daten(r).dueAt || "")), erledigt: r.status === "erledigt" }))
    .sort((a, b) => (a.datum || "9999").localeCompare(b.datum || "9999"));
  const zeilen = [
    `Vorgang: ${eintragName(fall)}`,
    d.caseType ? `Art: ${String(d.caseType)}` : "",
    `Stand: ${fall.status}`,
    auge.absender.length ? `Beteiligt: ${auge.absender.join(", ")}` : "",
    auge.aktenzeichen.length ? `Zeichen: ${auge.aktenzeichen.join(", ")}` : "",
    fall.notes ? `Notiz: ${fall.notes}` : "",
    `Zusammengestellt am ${deDatum(heute.toISOString().slice(0, 10))} · ${gewaehlt.length} ${gewaehlt.length === 1 ? "Eintrag" : "Einträge"}`,
    "",
    "Fristen und Aufgaben",
    ...(termine.length ? termine.map((t) => `- ${deDatum(t.datum)} · ${t.art}: ${t.titel}${t.erledigt ? " (erledigt)" : ""}`) : ["- keine"]),
    "",
    "Zeitleiste",
    ...(gewaehlt.length ? gewaehlt.map((e, i) => `${String(i + 1).padStart(2, "0")}. ${deDatum(e.datum)} · ${e.art === "mail" ? "Mail" : "Unterlage"}: ${e.titel}`) : ["- nichts gewählt"]),
  ];
  return zeilen.filter((z, i, a) => z !== "" || (i > 0 && a[i - 1] !== "")).join("\n");
}

const NUMMER = /\b(Aktenzeichen|Az\.?|Gesch(?:ä|ae)ftszeichen|Schadensnummer|Schadennummer|Vertragsnummer|Versicherungsnummer|Kundennummer|Mitgliedsnummer|Rechnungsnummer|Zeichen)\s*[:.]?\s*([A-Z0-9][A-Z0-9\-/.]*\d[A-Z0-9\-/.]*)/gi;
/** Ein Tag, ein Monat oder ein Jahr hinter „Ihr Zeichen“ ist kein Zeichen; ein Zeichen hat mindestens drei Ziffern. */
const KEIN_ZEICHEN = /^(?:\d{1,2}\.\d{1,2}\.(?:\d{2}|\d{4})?|(?:19|20)\d\d(?:-\d\d(?:-\d\d)?)?|(?:\D*\d){0,2}\D*)$/;
/** Aktenzeichen und ähnliche Nummern aus einem Text („Aktenzeichen: 4-B-77/26“). Mindestens 4 Zeichen. */
export function nummernIn(text: string): string[] {
  const aus: string[] = [];
  for (const m of String(text || "").matchAll(NUMMER)) { const w = m[2].replace(/[.\-/]+$/, ""); if (w.length >= 4 && !KEIN_ZEICHEN.test(w) && !aus.includes(w)) aus.push(w); }
  return aus;
}
const ABSENDER = /\bAbsender\s*:\s*([^\n·;|]{3,80})/i;
const absenderVon = (d: VorgangDok) => (d.mailHerkunft?.von || "").replace(/<[^>]*>/g, "").replace(/"/g, "").trim() || (ABSENDER.exec(d.notes || "")?.[1] || "").trim();

/** Für das Auge: wer beteiligt ist, Zeichen, nächste offene Frist, Zahl der Unterlagen und Mails. */
export function vorgangAuge(caseId: string, records: FamilyRecordUnion[], relations: FamilyRelation[], dokumente: VorgangDok[]) {
  const ids = vorgangNachbarn(caseId, relations);
  const fall = records.find((r) => r.id === caseId);
  const absender: string[] = []; const aktenzeichen: string[] = [];
  const dazu = (liste: string[], v: string) => { const t = v.trim(); if (t && !liste.some((x) => falte(x) === falte(t))) liste.push(t); };
  for (const r of records) if (ids.has(r.id) && ["organisation", "person"].includes(r.recordType) && r.status !== "archiviert") dazu(absender, eintragName(r));
  const docs = dokumente.filter((d) => ids.has(d.id) && !d.aussortiert);
  for (const d of docs) { const a = absenderVon(d); if (a) dazu(absender, a); }
  if (fall) { const z = daten(fall).aktenzeichen; if (typeof z === "string") dazu(aktenzeichen, z); for (const n of nummernIn(`${eintragName(fall)} ${fall.notes || ""}`)) dazu(aktenzeichen, n); }
  for (const d of docs) for (const n of nummernIn(`${d.notes || ""} ${d.mailHerkunft?.betreff || ""} ${(d.textAuszug || "").slice(0, 3000)}`)) dazu(aktenzeichen, n);
  const jeFrist = dokJeFrist(relations, dokumente);
  const frist = records.filter((r) => ids.has(r.id) && r.recordType === "deadline" && offen(r) && !fristBrief(r, jeFrist.get(r.id))?.alt)
    .map((r) => ({ titel: eintragName(r), datum: tag(String(daten(r).dueAt || "")) })).sort((a, b) => (a.datum || "9999").localeCompare(b.datum || "9999"))[0] || null;
  return { absender: absender.slice(0, 4), aktenzeichen: aktenzeichen.slice(0, 4), naechsteFrist: frist, unterlagen: docs.filter((d) => !istMail(d)).length, mails: docs.filter(istMail).length };
}

/** Andere Vorgänge, die mit diesem zusammenhängen: direkt verknüpft oder über dieselbe Unterlage. */
export function verwandteVorgaenge(caseId: string, records: FamilyRecordUnion[], relations: FamilyRelation[]): FamilyRecordUnion[] {
  const ids = vorgangNachbarn(caseId, relations);
  const faelle = new Set<string>();
  for (const r of records) if (r.recordType === "case" && r.id !== caseId && r.status !== "archiviert") {
    if (ids.has(r.id)) { faelle.add(r.id); continue; }
    for (const n of vorgangNachbarn(r.id, relations)) if (ids.has(n) && !records.some((x) => x.id === n && x.recordType === "case")) { faelle.add(r.id); break; }
  }
  return records.filter((r) => faelle.has(r.id));
}

/** Vorschlag beim Ablegen: „Gehört zum Vorgang …?“ für alle offenen Vorgänge. Versicherungsfall zuerst (eigene Regeln). Punkte:
 *  Zeichen des Vorgangs im Text (4), gleicher Absender (3), Name des Vorgangs im Text (3); ab 3 Punkten, bei Gleichstand keiner. */
export function vorgangVorschlag(eingabe: { text: string; absender?: string; dokumentart?: string }, records: FamilyRecordUnion[], relations: FamilyRelation[], dokumente: VorgangDok[]): { fall: FamilyRecordUnion; gruende: string[]; versicherungsfall: boolean } | null {
  const vf = versicherungsfallVorschlag(eingabe, records, relations);
  if (vf) return { ...vf, versicherungsfall: true };
  const t = falte(eingabe.text || ""); const abs = falte(eingabe.absender || "");
  let best: { fall: FamilyRecordUnion; gruende: string[]; punkte: number } | null = null; let gleich = false;
  // 2.28.147: der eigene Name steht auf jedem Brief und ist kein Absender; nur wer als Gegenseite am Vorgang hängt, zählt
  const gegen = new Set(relations.filter((r) => /gegenseite|absender/i.test(r.relationType)).flatMap((r) => [r.fromId, r.toId])), eigene = new Set(records.filter((r) => r.recordType === "person" && !gegen.has(r.id)).map((r) => falte(eintragName(r))));
  const brief = ohneStandard(eingabe.text || ""); // die Bank und das Registergericht der Fußzeile sind auch keine Absender
  for (const fall of records) {
    if (fall.recordType !== "case" || !offen(fall)) continue;
    const auge = vorgangAuge(fall.id, records, relations, dokumente);
    const gruende: string[] = []; let punkte = 0;
    const nr = auge.aktenzeichen.find((n) => falte(n).length >= 5 && t.includes(falte(n)));
    if (nr) { punkte += 4; gruende.push(`Zeichen ${nr}`); }
    const a = auge.absender.find((n) => !eigene.has(falte(n)) && ((abs.length >= 4 && (nameIn(n, eingabe.absender || "") || nameIn(eingabe.absender || "", n))) || nameIn(n, brief)));
    if (a) { punkte += 3; gruende.push(`Gleicher Absender: ${a}`); }
    const titel = falte(eintragName(fall));
    if (titel.length >= 6 && t.includes(titel)) { punkte += 3; gruende.push("Name des Vorgangs im Text"); }
    if (punkte < 3) continue;
    if (!best || punkte > best.punkte) { best = { fall, gruende, punkte }; gleich = false; } else if (punkte === best.punkte) gleich = true;
  }
  return best && !gleich ? { fall: best.fall, gruende: best.gruende, versicherungsfall: false } : null;
}

/** Suchbegriffe für „Passende Mails suchen“: Beteiligte und Zeichen des Vorgangs. */
export function mailSuchbegriffe(caseId: string, records: FamilyRecordUnion[], relations: FamilyRelation[], dokumente: VorgangDok[]): { namen: string[]; nummern: string[] } {
  const auge = vorgangAuge(caseId, records, relations, dokumente);
  return { namen: auge.absender.filter((n) => falte(n).length >= 4), nummern: auge.aktenzeichen.filter((n) => falte(n).length >= 5) };
}
const RECHTSFORM = /\b(gmbh|mbh|ag|kg|ohg|e\.?\s?v\.?|ug|se|co\.?|inc\.?|ltd\.?|haftungsbeschr\S*)\b|&/gi;
/** Wörter eines Namens ohne Klammerzusatz und Rechtsform („Reparaturdienst Schraubenglück (erfunden) GmbH“ → reparaturdienst, schraubengluck). */
export const namensWoerter = (name: string) => klein(name.replace(/\([^)]*\)/g, " ").replace(RECHTSFORM, " ")).split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
/** Steht der Name in diesem Text? Alle Wörter des Namens müssen vorkommen (mindestens 4 Zeichen insgesamt). */
export function nameIn(name: string, text: string): boolean {
  const w = namensWoerter(name); const t = falte(text);
  return w.join("").length >= 4 && w.every((x) => t.includes(x));
}
/** Passt eine Mail (Kopfzeile) zum Vorgang? Gibt den Grund oder null. Absender: Name oder Adresse enthält den Namen; Zeichen im Betreff. */
export function mailPasst(zeile: { von?: string; betreff?: string }, begriffe: { namen: string[]; nummern: string[] }): string | null {
  const betreff = falte(zeile.betreff || "");
  const nr = begriffe.nummern.find((n) => betreff.includes(falte(n)));
  if (nr) return `Zeichen ${nr}`;
  const n = begriffe.namen.find((x) => nameIn(x, zeile.von || "") || nameIn(x, zeile.betreff || ""));
  return n ? `Absender ${n}` : null;
}

/** Zusammenführen: Verknüpfungen der alten Vorgänge zeigen danach auf den bleibenden (ohne Doppelte, ohne Verknüpfung auf sich selbst). */
export function zusammenfuehrenPlan(zielId: string, quellIds: string[], relations: FamilyRelation[]) {
  const quellen = new Set(quellIds.filter((q) => q !== zielId));
  const alt = relations.filter((r) => quellen.has(r.fromId) || quellen.has(r.toId));
  const schluessel = (r: Pick<FamilyRelation, "fromId" | "toId" | "relationType">) => `${r.fromId}|${r.toId}|${r.relationType}`;
  const da = new Set(relations.filter((r) => !quellen.has(r.fromId) && !quellen.has(r.toId)).map(schluessel));
  const neu: FamilyRelation[] = [];
  for (const r of alt) {
    const n = { ...r, fromId: quellen.has(r.fromId) ? zielId : r.fromId, toId: quellen.has(r.toId) ? zielId : r.toId };
    if (n.fromId === n.toId || quellen.has(n.fromId) || quellen.has(n.toId) || da.has(schluessel(n))) continue;
    da.add(schluessel(n)); neu.push(n);
  }
  return { alt, neu, quellen: [...quellen] };
}

/** Kennzeichen je Vorgang beim gemeinsamen Ansehen: A, B, C … */
export const kennzeichen = (i: number) => String.fromCharCode(65 + (i % 26));
/** Gemeinsame Zeitleiste: Einträge aller Vorgänge nach Datum, derselbe Eintrag einmal mit allen Kennzeichen. */
export function zusammenZeitleiste<T extends { id: string; at?: string | null; title: string }>(listen: Array<{ zeichen: string; items: T[] }>): Array<T & { zeichen: string[] }> {
  const map = new Map<string, T & { zeichen: string[] }>();
  for (const l of listen) for (const it of l.items) { const v = map.get(it.id); if (v) { if (!v.zeichen.includes(l.zeichen)) v.zeichen.push(l.zeichen); } else map.set(it.id, { ...it, zeichen: [l.zeichen] }); }
  return [...map.values()].sort((a, b) => (a.at || "9999").localeCompare(b.at || "9999") || a.title.localeCompare(b.title, "de"));
}

/** E-Mail-Adresse der Gegenseite (verknüpfte Person/Organisation, Rolle „Gegenseite“ zuerst) für „Mail schreiben“. */
export function gegenseiteMail(caseId: string, records: FamilyRecordUnion[], relations: FamilyRelation[]): { an: string; name: string } | null {
  const adr = (r: FamilyRecordUnion) => { const d = daten(r); const k = (d.kontakt || {}) as Record<string, unknown>; const v = [d.email, k.email, d.mail].find((x) => typeof x === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)); return typeof v === "string" ? v : ""; };
  const rels = relations.filter((r) => r.fromId === caseId || r.toId === caseId).sort((a, b) => Number(b.relationType === "Gegenseite") - Number(a.relationType === "Gegenseite"));
  for (const rel of rels) { const id = rel.fromId === caseId ? rel.toId : rel.fromId; const r = records.find((x) => x.id === id && ["person", "organisation"].includes(x.recordType)); if (r && adr(r)) return { an: adr(r), name: eintragName(r) }; }
  return null;
}

export const vorgangSchluessel = (name: unknown) => String(name || "").toLocaleLowerCase("de").replace(/\s+/g, " ").trim();
/** 2.28.143 (Gerätetest: 28 → 175 Vorgänge nach einer Übergabe alter Briefe): einen NEUEN Vorgang legt die Akte zu einem Namen aus dem Datei-Organizer nur an, wenn
 *  mindestens zwei Briefe ihn tragen und der jüngste höchstens 12 Monate alt ist – oder der Nutzer ihn dort selbst vergeben hat
 *  („du“). Ohne Angabe, wer ihn vergeben hat (Organizer bis 0.4.60), entsteht keiner. Vorhandene offene werden immer benutzt. */
export function vorgangNeuErlaubt(eintraege: Array<{ vorgang?: string | null; datum?: string | null; von?: "ki" | "du" }>, heute: string): Set<string> {
  const je = new Map<string, { zahl: number; neu: boolean; vonDir: boolean }>();
  for (const e of eintraege) { const k = e.von ? vorgangSchluessel(e.vorgang) : ""; if (!k) continue; const x = je.get(k) || { zahl: 0, neu: false, vonDir: false }; x.zahl++; x.neu ||= !!tag(e.datum) && !aelterAls(tag(e.datum)!, heute); x.vonDir ||= e.von === "du"; je.set(k, x); }
  // 2.28.153: geordnet wird in Mappen – ein Vorgang entsteht nur noch, wenn ihn der Mensch selbst benannt hat
  return new Set([...je].filter(([, x]) => x.vonDir || ((globalThis as { __vorgangKiAlt?: boolean }).__vorgangKiAlt && x.zahl >= 2 && x.neu)).map(([k]) => k));
}

export type AufraeumVorgang = { id: string; titel: string; zusatz: string; bearbeitet: boolean };
/** Offene Vorgänge, die nur aus einer Übergabe stammen und nach der Regel oben heute nicht mehr entstünden. `bearbeitet`: der Nutzer hat selbst etwas daran
 *  getan (Stand, Titel, Notiz, Aufgabe, eigene Verknüpfung) – dann ab Werk nicht angehakt. */
export function uebergabeVorgaenge(akte: { records: FamilyRecordUnion[]; relations: FamilyRelation[]; documents: VorgangDok[]; auditLog: Array<{ id?: string; action: string; recordId?: string | null; details?: string; zurueckIds?: string[] }> }, heute: string, quellen: readonly string[]): AufraeumVorgang[] {
  const faelle = new Map(akte.records.filter((r) => r.recordType === "case" && !["erledigt", "archiviert"].includes(String(r.status)) && quellen.includes(String(r.source || ""))).map((r) => [r.id, r]));
  if (!faelle.size) return [];
  const docs = new Map(akte.documents.filter((d) => !d.aussortiert).map((d) => [d.id, d])), an = new Map<string, VorgangDok[]>(), selbst = new Set<string>();
  for (const r of akte.relations) for (const [fall, typ, anderes] of [[r.toId, r.fromType, r.fromId], [r.fromId, r.toType, r.toId]] as const) {
    if (!faelle.has(fall)) continue;
    if (typ === "document" && docs.has(anderes)) an.set(fall, [...(an.get(fall) || []), docs.get(anderes)!]);
    if (typ !== "document" || !quellen.includes(String(r.source || ""))) selbst.add(fall);
  }
  // 2.28.169: „Erledigt“ für alle und gleich „Rückgängig“ ist keine Bearbeitung – sonst wäre danach nichts mehr angehakt
  const zurueck = new Set(akte.auditLog.flatMap((p) => p.zurueckIds || []));
  for (const p of akte.auditLog) if (!p.zurueckIds && !(p.id && zurueck.has(p.id)) && !/^(Datensatz angelegt|Verknüpfung angelegt)$/.test(p.action)) for (const id of [p.recordId || "", ...((p.details || "").match(/\b[A-ZÄÖÜ]+-\d+\b/g) || [])]) if (faelle.has(id)) selbst.add(id);
  const aus: AufraeumVorgang[] = [];
  for (const [id, r] of faelle) {
    const l = an.get(id) || [], tage = l.map((d) => briefTag(d, heute)).filter((x): x is string => !!x).sort(), neuester = tage[tage.length - 1];
    // 2.28.153: alle – die Briefe liegen in ihren Mappen. Mehrere Briefe verschiedener Absender hat jemand bewusst zusammengestellt: dann nicht angehakt.
    const gemischt = l.length >= 2 && new Set(l.map((d) => absenderKern(absenderDerNotiz((d as { notes?: string | null }).notes)))).size > 1;
    aus.push({ id, titel: eintragName(r), zusatz: `${l.length} ${l.length === 1 ? "Brief" : "Briefe"}${neuester ? ` · ${neuester.slice(0, 4)}` : ""}`, bearbeitet: gemischt || selbst.has(id) || !!r.notes || String(r.status) !== "aktiv" });
  }
  return aus.sort((a, b) => a.titel.localeCompare(b.titel, "de"));
}

/** 2.28.122: offener Vorgang mit diesem Namen (ohne Groß-/Kleinschreibung, Leerzeichen zusammengefasst) – der älteste, sonst null.
 *  Abgeschlossene (erledigt), archivierte und gelöschte zählen nicht: dann entsteht ein neuer. */
export function offenerVorgangNamens(records: FamilyRecordUnion[], name: string): FamilyRecordUnion | null {
  const n = (x: unknown) => String(x || "").toLocaleLowerCase("de").replace(/\s+/g, " ").trim();
  const ziel = n(name); if (!ziel) return null;
  return records.filter((r) => r.recordType === "case" && !["archiviert", "erledigt"].includes(String(r.status)) && !(r.data as { geloeschtAm?: string }).geloeschtAm && n((r.data as { title?: string }).title) === ziel)
    .sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")))[0] || null;
}
