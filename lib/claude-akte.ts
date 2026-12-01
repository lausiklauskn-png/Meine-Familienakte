// Was die Werkzeuge suchen und uebersicht aus der Akte zusammenstellen (Stufe K1). Reine Rechnung auf dem Register und der Liste
// der Unterlagen: kein Lesen von Dateien, kein DOM, kein Netz (Probe scripts/run-claude-akte-tests.mjs).
// Gesundheit (Klaus 01.12.2026, F1): bleibt gesperrt – in Treffern und im Überblick steht davon nur, dass es etwas gibt.
// Gelesen wird eine solche Unterlage erst nach dem Ja des Nutzers für diesen einen Auftrag (app/claude-werkzeuge.ts).
import type { FamilyRecordUnion } from "./family-data-model.ts";
import { interpretFamilySearchQuery, normalizeFamilySearch, scoreFamilySearchText } from "./family-search.ts";
import { familyDocumentSearchText, familyRecordKindLabel, familyRecordSearchText } from "./family-search-text.ts";
import { cockpitRecordLabel } from "./family-cockpit.ts";
import { isSensitiveHealthText } from "./family-privacy.ts";
import type { Sperre, Stueck, Vorschlag, WerkzeugErgebnis } from "./claudekern/lauf.ts";

export type AkteDokument = { id: string; originalName: string; titel?: string | null; category?: string | null; documentDate?: string | null; addedAt?: string | null; notes?: string | null; textAuszug?: string | null; aussortiert?: unknown };

export const GESUNDHEIT_BEREICH = "Gesundheit & Pflege";
export const GESUNDHEIT_GRUND = "Gesundheit: gesperrt, bis die Person es für diesen Auftrag freigibt";
export const dokumentTitel = (d: AkteDokument) => (d.titel && d.titel.trim()) || d.originalName;
export const istGesundheit = (d: AkteDokument) => d.category === GESUNDHEIT_BEREICH || isSensitiveHealthText(d.originalName, d.titel, d.category, d.notes);
const eintragGesundheit = (r: FamilyRecordUnion) => isSensitiveHealthText(cockpitRecordLabel(r), r.notes, r.source) || (r.recordType === "event" && Boolean((r.data as { sensitive?: boolean }).sensitive));

/** Schleuse beim Lesen einer Unterlage: nur was der Prüfkern als „sauber“ meldet, darf hinaus. Rückgabe: Grund der Sperre oder null.
 *  Alles Unbekannte gilt als ungeprüft (im Zweifel bleibt die Unterlage hier). */
export function pruefSperre(p: { stand?: string; funde?: Array<{ name?: string }>; hinweise?: string[] } | null | undefined): string | null {
  if (p?.stand === "sauber") return null;
  if (p?.stand === "warnung") return `Warnung der Prüfung: ${(p.funde || []).map((f) => f.name).filter(Boolean).join(", ") || "Auffälligkeit"}`;
  return `ungeprüft${p?.hinweise?.[0] ? ` (${p.hinweise[0]})` : ""}`;
}

/** Kurze Kennungen für ein Gespräch (U1, U2 …): Claude sieht nie die inneren Nummern der Akte. */
export class Kennungen {
  private nachId = new Map<string, string>();
  private nachKennung = new Map<string, string>();
  fuer(id: string): string {
    let k = this.nachId.get(id);
    if (!k) { k = `U${this.nachId.size + 1}`; this.nachId.set(id, k); this.nachKennung.set(k, id); }
    return k;
  }
  id(kennung: string): string | null { return this.nachKennung.get(kennung) || null; }
}

const datum = (iso?: string | null) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); return m ? `${m[3]}.${m[2]}.${m[1]}` : ""; };
const kurz = (t: string, n: number) => { const s = t.replace(/\s+/g, " ").trim(); return s.length > n ? `${s.slice(0, n)} …` : s; };

/** Ausschnitt um das erste Suchwort herum, sonst der Anfang. */
function ausschnitt(text: string, woerter: string[], breite = 220): string {
  const flach = text.replace(/\s+/g, " ").trim();
  if (!flach) return "";
  const klein = flach.toLocaleLowerCase("de");
  let ab = -1;
  for (const w of woerter) { const i = klein.indexOf(w); if (i >= 0 && (ab < 0 || i < ab)) ab = i; }
  if (ab < 0) return kurz(flach, breite);
  const start = Math.max(0, ab - 60);
  return `${start ? "… " : ""}${kurz(flach.slice(start), breite)}`;
}

export const TREFFER_UNTERLAGEN = 8, TREFFER_EINTRAEGE = 5;

/** Werkzeug suchen: dieselbe Wortsuche wie die Akte (Alltagswörter, Monate, Datum). Findet sie mit allen Wörtern nichts,
 *  zählen Treffer mit möglichst vielen der Wörter – und das steht dabei. */
export function akteSuchen(frage: string, dokumente: AkteDokument[], records: FamilyRecordUnion[], kennungen: Kennungen, jetzt?: Date): WerkzeugErgebnis {
  const deutung = interpretFamilySearchQuery(frage, jetzt);
  const woerter = normalizeFamilySearch(frage).split(/\s+/).filter((w) => w.length >= 3);
  const offen = dokumente.filter((d) => !d.aussortiert);
  const docText = (d: AkteDokument) => familyDocumentSearchText({ ...d, originalName: `${dokumentTitel(d)} ${d.originalName}` });
  const zaehlen = (text: string) => { const t = normalizeFamilySearch(text); return woerter.filter((w) => t.includes(w)).length; };

  let ungefaehr = false;
  let docs = offen.map((d) => ({ d, punkte: scoreFamilySearchText(docText(d), deutung, [d.documentDate, d.addedAt]) })).filter((x) => x.punkte > 0);
  let eintraege = records.filter((r) => r.recordType !== "document" && r.status !== "archiviert").map((r) => ({ r, punkte: scoreFamilySearchText(familyRecordSearchText(r), deutung) })).filter((x) => x.punkte > 0);
  if (!docs.length && !eintraege.length && woerter.length > 1) {
    ungefaehr = true;
    docs = offen.map((d) => ({ d, punkte: zaehlen(docText(d)) })).filter((x) => x.punkte > 0);
    eintraege = records.filter((r) => r.recordType !== "document" && r.status !== "archiviert").map((r) => ({ r, punkte: zaehlen(familyRecordSearchText(r)) })).filter((x) => x.punkte > 0);
  }
  const neuer = (a?: string | null, b?: string | null) => (b || "").localeCompare(a || "");
  docs.sort((a, b) => b.punkte - a.punkte || neuer(a.d.documentDate || a.d.addedAt, b.d.documentDate || b.d.addedAt));
  eintraege.sort((a, b) => b.punkte - a.punkte);

  const stuecke: Stueck[] = [], gesperrt: Sperre[] = [];
  for (const { d } of docs.slice(0, TREFFER_UNTERLAGEN)) {
    const kennung = kennungen.fuer(d.id);
    if (istGesundheit(d)) { gesperrt.push({ kennung, titel: dokumentTitel(d), grund: GESUNDHEIT_GRUND }); continue; }
    const zeile = [d.category ? `Bereich: ${d.category}` : "", datum(d.documentDate) ? `Datum: ${datum(d.documentDate)}` : "", d.notes ? `Notiz: ${kurz(d.notes, 160)}` : ""].filter(Boolean).join(" · ");
    const aus = ausschnitt(d.textAuszug || "", woerter);
    stuecke.push({ kennung, art: "treffer", titel: dokumentTitel(d), text: [zeile, aus ? `Ausschnitt: ${aus}` : ""].filter(Boolean).join("\n") });
  }
  let nr = 0, verborgen = 0;
  for (const { r } of eintraege.slice(0, TREFFER_EINTRAEGE)) {
    if (eintragGesundheit(r)) { verborgen++; continue; }
    stuecke.push({ kennung: `E${++nr}`, art: "eintrag", titel: `${familyRecordKindLabel(r)}: ${cockpitRecordLabel(r)}`, text: eintragZeile(r) });
  }
  const mehr = Math.max(0, docs.length - TREFFER_UNTERLAGEN);
  const zusatz = [ungefaehr ? "Mit allen Suchwörtern gab es nichts; das sind Treffer mit einem Teil der Wörter." : "", mehr ? `${mehr} weitere Unterlagen passen; enger suchen zeigt sie.` : "", verborgen ? `${verborgen} Einträge aus dem Bereich Gesundheit sind nicht gezeigt.` : ""].filter(Boolean).join(" ");
  if (zusatz && stuecke.length) stuecke[stuecke.length - 1] = { ...stuecke[stuecke.length - 1], hinweis: zusatz };
  return { stuecke, gesperrt, leer: verborgen ? "Nichts gefunden außer Einträgen aus dem Bereich Gesundheit, die gesperrt sind." : "Nichts gefunden. Andere oder weniger Suchwörter versuchen." };
}

function eintragZeile(r: FamilyRecordUnion): string {
  const d = r.data as Record<string, unknown>;
  const s = (k: string) => (typeof d[k] === "string" ? String(d[k]) : "");
  const teile = [
    r.status ? `Stand: ${r.status}` : "",
    datum(s("dueAt")) ? `fällig ${datum(s("dueAt"))}` : "", datum(s("remindAt")) ? `Erinnerung ${datum(s("remindAt"))}` : "", datum(s("eventAt")) ? `am ${datum(s("eventAt"))}` : "",
    datum(s("startsOn")) ? `ab ${datum(s("startsOn"))}` : "", datum(s("endsOn")) ? `bis ${datum(s("endsOn"))}` : "", datum(s("expiresOn")) ? `bis ${datum(s("expiresOn"))}` : "",
    s("rolle"), s("contactType"), s("objectType"), s("caseType"),
    typeof d.amountCents === "number" ? `${(d.amountCents / 100).toLocaleString("de-DE", { minimumFractionDigits: 2 })} ${s("currency") || "EUR"}` : "",
    r.notes ? `Notiz: ${kurz(r.notes, 160)}` : "",
  ];
  return teile.filter(Boolean).join(" · ") || "ohne weitere Angaben";
}

export const UEBERSICHT_FRISTEN = 15;

/** Werkzeug uebersicht: Personen, Bereiche mit Zahl der Unterlagen, laufende Vorgänge, Verträge, offene Fristen und Aufgaben. */
export function akteUebersicht(dokumente: AkteDokument[], records: FamilyRecordUnion[]): WerkzeugErgebnis {
  const offen = dokumente.filter((d) => !d.aussortiert);
  const lebend = records.filter((r) => r.status !== "archiviert");
  const von = (art: FamilyRecordUnion["recordType"]) => lebend.filter((r) => r.recordType === art);
  const namen = (art: FamilyRecordUnion["recordType"], n = 30) => { const l = von(art).filter((r) => !eintragGesundheit(r)).map((r) => cockpitRecordLabel(r)); return l.length ? `${l.slice(0, n).join(", ")}${l.length > n ? ` und ${l.length - n} weitere` : ""}` : "keine"; };
  const bereiche = new Map<string, number>();
  for (const d of offen) bereiche.set(d.category || "ohne Bereich", (bereiche.get(d.category || "ohne Bereich") || 0) + 1);
  const termine = lebend.filter((r) => (r.recordType === "deadline" || r.recordType === "task") && r.status !== "erledigt" && !(r.data as { completedAt?: string }).completedAt)
    .map((r) => ({ r, am: String((r.data as { dueAt?: string }).dueAt || "") })).sort((a, b) => (a.am || "9999").localeCompare(b.am || "9999"));
  const sichtbar = termine.filter((t) => !eintragGesundheit(t.r));
  const zeilen = [
    `Unterlagen: ${offen.length}`,
    `Bereiche: ${[...bereiche.entries()].sort((a, b) => b[1] - a[1]).map(([b, n]) => `${b} (${n}${b === GESUNDHEIT_BEREICH ? ", gesperrt" : ""})`).join(", ") || "keine"}`,
    `Personen: ${namen("person")}`,
    `Stellen und Firmen: ${namen("organisation")}`,
    `Laufende Vorgänge: ${von("case").filter((r) => r.status !== "erledigt" && !eintragGesundheit(r)).map((r) => cockpitRecordLabel(r)).slice(0, 30).join(", ") || "keine"}`,
    `Verträge: ${namen("contract")}`,
    `Offene Fristen und Aufgaben (${sichtbar.length}):`,
    ...sichtbar.slice(0, UEBERSICHT_FRISTEN).map((t) => `- ${datum(t.am) || "ohne Datum"}: ${cockpitRecordLabel(t.r)} (${familyRecordKindLabel(t.r)})`),
    sichtbar.length > UEBERSICHT_FRISTEN ? `- und ${sichtbar.length - UEBERSICHT_FRISTEN} weitere` : "",
    termine.length > sichtbar.length ? `${termine.length - sichtbar.length} Fristen aus dem Bereich Gesundheit sind nicht gezeigt.` : "",
  ];
  return { stuecke: [{ kennung: "Akte", art: "uebersicht", titel: "Überblick über die Akte", text: zeilen.filter(Boolean).join("\n") }], gesperrt: [] };
}

// ── Vorschläge (Stufe K2) ─────────────────────────────────────────────────────────────────────────────────────────────────
/** Ein geprüfter Vorschlag, mit dem, was die Karte zeigt und was beim Bestätigen gebraucht wird. Geändert wird hier nichts. */
export type VorschlagBereit =
  | { art: "termin"; docId: string | null; docTitel: string | null }
  | { art: "notiz" }
  | { art: "einordnen"; docId: string; docTitel: string; bereich: string; alt: string };
const bereichKern = (b: string) => b.toLocaleLowerCase("de").replace(/&/g, " und ").replace(/[^a-z0-9äöüß]+/g, " ").trim();

/** Prüft einen Vorschlag gegen die Akte. Unbekannte Kennung, unbekannter Bereich, Gesundheit: nicht möglich, mit Grund. */
export function vorschlagAufloesen(v: Vorschlag, dokumente: AkteDokument[], kennungen: Kennungen, bereiche: string[]): { ok: true; bereit: VorschlagBereit } | { ok: false; grund: string; daten?: string } {
  const finde = (kennung: string) => { const id = kennungen.id(kennung); return id ? dokumente.find((d) => d.id === id && !d.aussortiert) || null : null; };
  const fehlt = (kennung: string) => ({ ok: false as const, grund: `Die Kennung ${kennung} gibt es in diesem Gespräch nicht. Erst mit suchen nachsehen.` });
  if (v.art === "notiz") return { ok: true, bereit: { art: "notiz" } };
  if (v.art === "termin") {
    if (!v.kennung) return { ok: true, bereit: { art: "termin", docId: null, docTitel: null } };
    const d = finde(v.kennung);
    return d ? { ok: true, bereit: { art: "termin", docId: d.id, docTitel: dokumentTitel(d) } } : fehlt(v.kennung);
  }
  const d = finde(v.kennung);
  if (!d) return fehlt(v.kennung);
  // Wer eine Unterlage aus „Gesundheit“ herausnimmt, nimmt ihr die Sperre. Das schlägt Claude nicht vor.
  if (istGesundheit(d)) return { ok: false, grund: "Gesundheit: solche Unterlagen ordnet die App auf Vorschlag nicht um." };
  const ziel = bereiche.find((b) => bereichKern(b) === bereichKern(v.bereich));
  if (!ziel) return { ok: false, grund: "Diesen Bereich gibt es nicht. Vorhanden sind:", daten: bereiche.join(", ") };
  if (bereichKern(ziel) === bereichKern(d.category || "")) return { ok: false, grund: "Die Unterlage liegt schon in diesem Bereich." };
  return { ok: true, bereit: { art: "einordnen", docId: d.id, docTitel: dokumentTitel(d), bereich: ziel, alt: d.category || "" } };
}
