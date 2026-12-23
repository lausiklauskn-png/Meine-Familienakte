// Was die Werkzeuge suchen und uebersicht aus der Akte zusammenstellen (Stufe K1). Reine Rechnung auf dem Register und der Liste
// der Unterlagen: kein Lesen von Dateien, kein DOM, kein Netz (Probe scripts/run-claude-akte-tests.mjs).
// Gesundheit (Klaus 01.12.2026, F1): bleibt gesperrt – in Treffern und im Überblick steht davon nur, dass es etwas gibt.
// Gelesen wird eine solche Unterlage erst nach dem Ja des Nutzers für diesen einen Auftrag (app/claude-werkzeuge.ts).
import type { FamilyRecordUnion } from "./family-data-model.ts";
import { interpretFamilySearchQuery, normalizeFamilySearch, scoreFamilySearchText } from "./family-search.ts";
import { familyDocumentSearchText, familyRecordKindLabel, familyRecordSearchText } from "./family-search-text.ts";
import { cockpitRecordLabel } from "./family-cockpit.ts";
import { isSensitiveHealthText } from "./family-privacy.ts";
import type { Offen, Sperre, Stueck, Vorschlag, WerkzeugErgebnis } from "./claudekern/lauf.ts";
import { anfangSichern, endeSichern, sicherKuerzen } from "../stapel-werkzeug/kern/kuerzen.ts";
import { istAdressen } from "./claudekern/werkzeuge.ts";
import type { CentralIntakeQueueItem } from "./central-intake.ts";

export type AkteDokument = { id: string; originalName: string; titel?: string | null; category?: string | null; documentDate?: string | null; addedAt?: string | null; notes?: string | null; textAuszug?: string | null; aussortiert?: unknown };

export const GESUNDHEIT_BEREICH = "Gesundheit & Pflege";
export const GESUNDHEIT_GRUND = "Gesundheit: gesperrt – „Gesundheit verdecken“ ist an; die Person kann es im Fenster ausschalten";
export const dokumentTitel = (d: AkteDokument) => (d.titel && d.titel.trim()) || d.originalName;
/** Klaus 02.12.2026: keine Rückfrage mehr je Auftrag („Die Sperre ergibt keinen Sinn“), sondern ein Schalter im ✦-Fenster:
 *  „Gesundheit verdecken“ – ab Werk an (Gesundheit geht nicht an die KI), ein Tipp schaltet ihn aus (dann geht sie wie alles andere nur
 *  durch die Maske). Gemerkt je Gerät. Ohne Speicher (Proben in Node) gilt „an“. */
export const GESUNDHEIT_SCHALTER = "familienakte-ki-gesundheit-v1";
export function gesundheitVerdecken(): boolean {
  try { return (globalThis as { localStorage?: Storage }).localStorage?.getItem(GESUNDHEIT_SCHALTER) !== "frei"; } catch { return true; }
}
export function gesundheitVerdeckenSetzen(an: boolean) {
  try { (globalThis as { localStorage?: Storage }).localStorage?.setItem(GESUNDHEIT_SCHALTER, an ? "an" : "frei"); } catch { /* nur Sitzung */ }
}
export const istGesundheit = (d: AkteDokument) => gesundheitVerdecken() && (d.category === GESUNDHEIT_BEREICH || isSensitiveHealthText(d.originalName, d.titel, d.category, d.notes));
const eintragGesundheit = (r: FamilyRecordUnion) => gesundheitVerdecken() && (isSensitiveHealthText(cockpitRecordLabel(r), r.notes, r.source) || (r.recordType === "event" && Boolean((r.data as { sensitive?: boolean }).sensitive)));

/** Schleuse beim Lesen einer Unterlage: nur was der Prüfkern als „sauber“ meldet, darf hinaus. Rückgabe: Grund der Sperre oder null.
 *  Alles Unbekannte gilt als ungeprüft (im Zweifel bleibt die Unterlage hier). */
export function pruefSperre(p: { stand?: string; funde?: Array<{ name?: string }>; hinweise?: string[] } | null | undefined): string | null {
  if (p?.stand === "sauber") return null;
  if (p?.stand === "warnung") return `Warnung der Prüfung: ${(p.funde || []).map((f) => f.name).filter(Boolean).join(", ") || "Auffälligkeit"}`;
  return `ungeprüft${p?.hinweise?.[0] ? ` (${p.hinweise[0]})` : ""}`;
}

/** Kurze Kennungen für ein Gespräch (U1, U2 … für Unterlagen, P1 … für Eingänge): Claude sieht nie die inneren Nummern der Akte. */
export class Kennungen {
  private nachId = new Map<string, string>();
  private nachKennung = new Map<string, string>();
  private vor: "U" | "P";
  constructor(vor: "U" | "P" = "U") { this.vor = vor; }
  fuer(id: string): string {
    let k = this.nachId.get(id);
    if (!k) { k = `${this.vor}${this.nachId.size + 1}`; this.nachId.set(id, k); this.nachKennung.set(k, id); }
    return k;
  }
  id(kennung: string): string | null { return this.nachKennung.get(kennung) || null; }
  /** Ids in der Reihenfolge ihrer Kennungen (zum Speichern eines Gesprächs; `ausListe` stellt sie wieder her). */
  liste(): string[] { return [...this.nachId.keys()]; }
  static ausListe(vor: "U" | "P", ids: unknown): Kennungen { const k = new Kennungen(vor); if (Array.isArray(ids)) for (const id of ids) if (typeof id === "string") k.fuer(id); return k; }
}

const datum = (iso?: string | null) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); return m ? `${m[3]}.${m[2]}.${m[1]}` : ""; };
/** Wie `kurz`, behält aber die Zeilen: die Maske erkennt einen Namen in der Empfängerzeile („An …“) nur am Zeilenanfang. */
const kurzZeilen = (t: string, n: number) => { const s = t.replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim(); return s.length > n ? `${sicherKuerzen(s, n)} …` : s; };
const kurz = (t: string, n: number) => { const s = t.replace(/\s+/g, " ").trim(); return s.length > n ? `${sicherKuerzen(s, n)} …` : s; };

/** Ausschnitt um das erste Suchwort herum, sonst der Anfang. */
function ausschnitt(text: string, woerter: string[], breite = 220): string {
  const ganz = text.replace(/\s+/g, " ").trim();
  if (!ganz) return "";
  // Der gespeicherte Auszug endet bei 20.000 Zeichen hart – dort kann eine halbe Nummer stehen.
  const flach = text.length >= 20000 ? endeSichern(ganz) : ganz;
  // Die Suchwörter kommen gefaltet („zahlerstand“), der Text trägt Umlaute – ohne Falten zeigte der Treffer nur den Anfang der Unterlage (2.28.139). `ort`: Stelle im echten Text.
  let klein = ""; const ort: number[] = [];
  for (let i = 0; i < flach.length; i++) for (const c of flach[i].toLocaleLowerCase("de").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss")) { klein += c; ort.push(i); }
  let ab = -1;
  for (const w of woerter) { const i = klein.indexOf(w); if (i >= 0 && (ab < 0 || ort[i] < ab)) ab = ort[i]; }
  if (ab < 0) return kurz(flach, breite);
  const start = Math.max(0, ab - 60);
  // Vorn nie mitten in einer Nummer oder einem Namen beginnen (höchstens 55 Zeichen fallen weg, das Suchwort bleibt).
  return `${start ? "… " : ""}${kurz(start ? anfangSichern(flach.slice(start)) : flach, breite)}`;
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
    stuecke.push({ kennung, art: "treffer", titel: dokumentTitel(d), text: [zeile, aus ? `Ausschnitt: ${aus}` : ""].filter(Boolean).join("\n"), ...(d.textAuszug || d.notes ? { kontext: [d.notes, d.textAuszug].filter(Boolean).join("\n") } : {}) });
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
    `Bereiche: ${[...bereiche.entries()].sort((a, b) => b[1] - a[1]).map(([b, n]) => `${b} (${n}${b === GESUNDHEIT_BEREICH && gesundheitVerdecken() ? ", gesperrt" : ""})`).join(", ") || "keine"}`,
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
  | { art: "einordnen"; docId: string; docTitel: string; bereich: string; alt: string }
  | { art: "post"; itemId: string; titel: string; was: "ablegen" | "aussortieren"; bereich: string; person: string; fristTitel: string; fristDatum: string; standVorher: string }
  | { art: "mail"; bezug: string | null; /** Konto und Ort der Mail, auf die geantwortet wird (für „Jetzt senden“). */ bezugOrt: MailZeile | null; anlageId: string | null; anlageTitel: string | null }
  | { art: "oeffnen"; docId: string; docTitel: string }
  | { art: "entfernen"; docId: string; docTitel: string }
  /** `ziele`: je Konto der Ordner beim Anbieter, in den verschoben wird (verschieben, Papierkorb). */
  | { art: "mails"; was: "verschieben" | "akte" | "markieren" | "papierkorb"; mails: Array<{ kennung: string; zeile: MailZeile }>; ordner: string; ziele: Record<string, string> };
const bereichKern = (b: string) => b.toLocaleLowerCase("de").replace(/&/g, " und ").replace(/[^a-z0-9äöüß]+/g, " ").trim();

/** Prüft einen Vorschlag gegen die Akte. Unbekannte Kennung, unbekannter Bereich, Gesundheit: nicht möglich, mit Grund. */
export function vorschlagAufloesen(v: Exclude<Vorschlag, { art: "post" | "mail" | "mails" }>, dokumente: AkteDokument[], kennungen: Kennungen, bereiche: string[]): { ok: true; bereit: VorschlagBereit } | { ok: false; grund: string; daten?: string } {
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
  if (v.art === "oeffnen") {
    if (!/\.pdf$/i.test(d.originalName)) return { ok: false, grund: "Workflow PDF öffnet nur PDF-Dateien. Diese Unterlage ist keine." };
    return { ok: true, bereit: { art: "oeffnen", docId: d.id, docTitel: dokumentTitel(d) } };
  }
  if (v.art === "entfernen") return { ok: true, bereit: { art: "entfernen", docId: d.id, docTitel: dokumentTitel(d) } };
  // Wer eine Unterlage aus „Gesundheit“ herausnimmt, nimmt ihr die Sperre. Das schlägt Claude nicht vor.
  if (istGesundheit(d)) return { ok: false, grund: "Gesundheit: solche Unterlagen ordnet die App auf Vorschlag nicht um." };
  const ziel = bereiche.find((b) => bereichKern(b) === bereichKern(v.bereich));
  if (!ziel) return { ok: false, grund: "Diesen Bereich gibt es nicht. Vorhanden sind:", daten: bereiche.join(", ") };
  if (bereichKern(ziel) === bereichKern(d.category || "")) return { ok: false, grund: "Die Unterlage liegt schon in diesem Bereich." };
  return { ok: true, bereit: { art: "einordnen", docId: d.id, docTitel: dokumentTitel(d), bereich: ziel, alt: d.category || "" } };
}

// ── „Gibt es Post?“ (Stufe V1) ────────────────────────────────────────────────────────────────────────────────────────────
// Der Eingang der Akte: was hereingekommen und noch nicht abgelegt ist. Claude bekommt je Eingang Kopf und einen kurzen Auszug
// (durch Prüfliste und Maske im Kern), nie die Datei. Gesundheit und „besonders geschützt“ werden nur gezählt.
// Die festen Beschriftungen sind mit Absicht einzelne, klein geschriebene Wörter: die Maske hält zwei großgeschriebene Wörter
// hintereinander für einen Namen („Mögliche Frist“, „Eingang der Akte“) – auch über ein Zeilenende hinweg („… Vermieter“ und
// darunter „Auszug:“) – und verdeckt sie; Claude sähe dann nur ⟦NAME-n⟧ statt der Beschriftung.
export type PostEingang = Pick<CentralIntakeQueueItem, "id" | "file" | "status" | "analysis" | "savedDocumentId">;
export const POST_ZEIGEN = 20, POST_AUSZUG = 300;
export const POST_GESPERRT = "Gesundheit oder besonders geschützt: wird hier nicht gezeigt";
export const postWartet = (e: PostEingang) => !e.savedDocumentId && e.status !== "Übernommen" && e.status !== "Nicht übernommen";
export const postTitel = (e: PostEingang) => (e.analysis?.title && e.analysis.title.trim()) || e.file.name;
export const postGeschuetzt = (e: PostEingang) => gesundheitVerdecken() && (e.analysis?.plan.privacyClass === "besonders geschützt" || e.analysis?.plan.lifeArea === GESUNDHEIT_BEREICH
  || isSensitiveHealthText(e.file.name, e.analysis?.title, e.analysis?.plan.category, e.analysis?.email?.subject));

/** Werkzeug post_nachsehen. `fach`: Zahl der Übergaben anderer Apps, die im Pro-Tresor noch nicht abgeholt sind; null = nicht lesbar. */
export function postNachsehen(eingang: PostEingang[], kennungen: Kennungen, bereiche: string[], fach: number | null): WerkzeugErgebnis {
  const wartend = eingang.filter(postWartet);
  const stuecke: Stueck[] = [], gesperrt: Sperre[] = [];
  const kopf = [
    `wartet im Eingang: ${wartend.length}`,
    fach === null ? "im Pro-Tresor (Übergaben anderer Apps, noch nicht abgeholt): nicht lesbar, kein Tresor offen" : `im Pro-Tresor (Übergaben anderer Apps, noch nicht abgeholt): ${fach}`,
    bereiche.length ? `bereiche: ${bereiche.join(", ")}` : "",
  ];
  stuecke.push({ kennung: "Eingang", art: "post", titel: "Eingang", text: kopf.filter(Boolean).join("\n") });
  for (const e of wartend.slice(0, POST_ZEIGEN)) {
    const kennung = kennungen.fuer(e.id), a = e.analysis;
    if (postGeschuetzt(e)) { gesperrt.push({ kennung, titel: postTitel(e), grund: POST_GESPERRT }); continue; }
    if (!a || e.status === "Analyse läuft") { stuecke.push({ kennung, art: "post", titel: postTitel(e), text: "wird noch gelesen, später noch einmal nachsehen" }); continue; }
    const m = a.email;
    // Von der vermuteten Frist nur der Tag: der Satz der App dazu („… erst nach Bestätigung anlegen“) sagt Claude nichts.
    const fristTag = /\b\d{1,2}\.\d{1,2}\.\d{2,4}\b/.exec(a.possibleDeadline || "")?.[0] || "";
    const zeilen = [
      `datei: ${a.fileKind}${e.status === "Zurückgestellt" ? " · stand: zurückgestellt" : ""}`,
      m ? [m.sender ? `von: ${m.sender}` : "", m.subject ? `betreff: ${m.subject}` : "", datum(m.sentAt) ? `gesendet: ${datum(m.sentAt)}` : "", m.attachmentNames.length ? `anhänge: ${m.attachmentNames.length}` : ""].filter(Boolean).join(" · ") : "",
      datum(a.date) ? `datum der Unterlage: ${datum(a.date)}` : "",
      a.plan.category ? `vermutet: ${a.plan.category}` : "",
      a.possibleDeadline ? `frist (vermutet): ${fristTag || kurz(a.possibleDeadline, 120)}` : "",
      a.contentReadable && a.contentHint.trim() ? `auszug: ${kurzZeilen(a.contentHint, POST_AUSZUG)}` : "text nicht gelesen (Scan, Foto oder unbekannte Datei)",
    ];
    stuecke.push({ kennung, art: "post", titel: postTitel(e), text: zeilen.filter(Boolean).join("\n"), ...(a.contentReadable && a.contentHint.trim() ? { kontext: a.contentHint } : {}) });
  }
  if (wartend.length > POST_ZEIGEN) stuecke[stuecke.length - 1] = { ...stuecke[stuecke.length - 1], hinweis: `${wartend.length - POST_ZEIGEN} weitere Eingänge sind nicht gezeigt.` };
  return { stuecke, gesperrt };
}

/** Prüft einen Vorschlag zu einem Eingang. Geändert wird hier nichts. Personen: nur Namen, die es in der Akte gibt. */
export function postVorschlagAufloesen(v: Extract<Vorschlag, { art: "post" }>, eingang: PostEingang[], kennungen: Kennungen, bereiche: string[], personen: string[]): { ok: true; bereit: Extract<VorschlagBereit, { art: "post" }> } | { ok: false; grund: string; daten?: string } {
  const id = kennungen.id(v.kennung), e = id ? eingang.find((x) => x.id === id) : undefined;
  if (!e) return { ok: false, grund: `Die Kennung ${v.kennung} gibt es in diesem Gespräch nicht. Erst mit post_nachsehen nachsehen.` };
  if (!postWartet(e)) return { ok: false, grund: "Dieser Eingang wartet nicht mehr (schon abgelegt oder aussortiert)." };
  if (postGeschuetzt(e)) return { ok: false, grund: "Gesundheit oder besonders geschützt: solche Eingänge prüft die Person selbst." };
  const grund = { itemId: e.id, titel: postTitel(e), standVorher: e.status };
  if (v.was === "aussortieren") return { ok: true, bereit: { art: "post", ...grund, was: "aussortieren", bereich: "", person: "", fristTitel: "", fristDatum: "" } };
  if (!e.analysis || e.status === "Analyse läuft") return { ok: false, grund: "Dieser Eingang wird noch gelesen. Später noch einmal vorschlagen." };
  // Erlaubt sind die Bereiche der Akte und der Bereich, den die App für diesen Eingang selbst vermutet (damit legt sie auch von Hand ab).
  const erlaubt = [...bereiche, ...(e.analysis.plan.category ? [e.analysis.plan.category] : [])];
  const ziel = erlaubt.find((b) => bereichKern(b) === bereichKern(v.bereich));
  if (!ziel) return { ok: false, grund: "Diesen Bereich gibt es nicht. Vorhanden sind:", daten: [...new Set(erlaubt)].join(", ") };
  let person = "";
  if (v.person) {
    const gleich = (a: string, b: string) => a.trim().toLocaleLowerCase("de") === b.trim().toLocaleLowerCase("de");
    person = personen.find((p) => gleich(p, v.person)) || "";
    if (!person) return { ok: false, grund: "Diese Person gibt es in der Akte nicht. Lass das Feld person leer oder nimm einen Namen aus uebersicht." };
  }
  return { ok: true, bereit: { art: "post", ...grund, was: "ablegen", bereich: ziel, person, fristTitel: v.fristTitel, fristDatum: v.fristDatum } };
}

// ── Mail (Stufe K3) ───────────────────────────────────────────────────────────────────────────────────────────────────────
// Reine Rechnung auf Kopfzeilen, die die App aus dem Postfach geholt hat (app/claude-mail.ts). Gesucht wird in Absender und Betreff.
export type MailZeile = { konto: string; kontoName: string; ordner: string; validity: string; uid: number; von: string; betreff: string; datum: number; /** Message-ID, wenn das Gerät sie nennt (zum Wiederfinden nach dem Verschieben). */ messageId?: string };
export const MAIL_TREFFER = 10, MAIL_ZEICHEN = 20_000;
/** Kennungen M1, M2 … für Mails eines Gesprächs. */
export class MailMerker {
  private nachOrt = new Map<string, string>();
  private zeilen = new Map<string, MailZeile>();
  fuer(z: MailZeile): string {
    const ort = `${z.konto}\n${z.ordner}\n${z.validity}\n${z.uid}`;
    let k = this.nachOrt.get(ort);
    if (!k) { k = `M${this.nachOrt.size + 1}`; this.nachOrt.set(ort, k); }
    this.zeilen.set(k, z);
    return k;
  }
  zeile(kennung: string): MailZeile | null { return this.zeilen.get(kennung) || null; }
  /** Gemerkte Mails in der Reihenfolge ihrer Kennungen (zum Speichern eines Gesprächs). */
  liste(): MailZeile[] { return [...this.zeilen.values()]; }
  static ausListe(zeilen: unknown): MailMerker { const m = new MailMerker(); if (Array.isArray(zeilen)) for (const z of zeilen) if (z && typeof z === "object") m.fuer(z as MailZeile); return m; }
}
const tagZeit = (ms: number) => { const d = new Date(ms); return Number.isFinite(ms) && ms > 0 ? `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}` : ""; };
export const mailAdresse = (von: string) => (/<([^<>\s]+@[^<>\s]+)>/.exec(von)?.[1] || /[^\s<>,;"]+@[^\s<>,;"]+/.exec(von)?.[0] || "").trim();
export const mailGesundheit = (z: MailZeile) => gesundheitVerdecken() && isSensitiveHealthText(z.betreff, z.von);

/** Werkzeug mail_suchen: alle Wörter müssen in Absender oder Betreff stehen; sonst zählen Mails mit einem Teil der Wörter. Neueste zuerst. */
export function mailTreffer(zeilen: MailZeile[], frage: string, merker: MailMerker): WerkzeugErgebnis {
  const woerter = normalizeFamilySearch(frage).split(/\s+/).filter((w) => w.length >= 2);
  const zahl = (z: MailZeile) => { const t = normalizeFamilySearch(`${z.von} ${z.betreff}`); return woerter.filter((w) => t.includes(w)).length; };
  const neu = [...zeilen].sort((a, b) => b.datum - a.datum);
  let treffer = woerter.length ? neu.filter((z) => zahl(z) === woerter.length) : neu, ungefaehr = false;
  if (!treffer.length && woerter.length > 1) { ungefaehr = true; treffer = neu.map((z) => ({ z, n: zahl(z) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || b.z.datum - a.z.datum).map((x) => x.z); }
  const stuecke: Stueck[] = [], gesperrt: Sperre[] = [];
  for (const z of treffer.slice(0, MAIL_TREFFER)) {
    const kennung = merker.fuer(z);
    if (mailGesundheit(z)) { gesperrt.push({ kennung, titel: z.betreff || "(ohne Betreff)", grund: GESUNDHEIT_GRUND }); continue; }
    stuecke.push({ kennung, art: "mail", titel: z.betreff || "(ohne Betreff)", text: [`von: ${z.von}`, tagZeit(z.datum) ? `datum: ${tagZeit(z.datum)}` : "", `postfach: ${z.kontoName}`].filter(Boolean).join(" · ") });
  }
  const mehr = Math.max(0, treffer.length - MAIL_TREFFER);
  const zusatz = [ungefaehr ? "Mit allen Suchwörtern gab es nichts; das sind Mails mit einem Teil der Wörter." : "", mehr ? `${mehr} weitere Mails passen; enger suchen zeigt sie.` : ""].filter(Boolean).join(" ");
  if (zusatz && stuecke.length) stuecke[stuecke.length - 1] = { ...stuecke[stuecke.length - 1], hinweis: zusatz };
  return { stuecke, gesperrt, leer: zeilen.length ? "Keine Mail mit diesen Wörtern in Absender oder Betreff. Andere Wörter oder mehr Tage versuchen." : "Im Posteingang liegt in diesem Zeitraum keine Mail." };
}

/** Der Text einer Mail als Stück für Claude (Kopf, Text, Namen der Anhänge). */
export function mailStueck(kennung: string, z: MailZeile, text: string, anhaenge: string[]): Stueck {
  const flach = text.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  const gekuerzt = flach.length > MAIL_ZEICHEN;
  const kopf = [`von: ${z.von}`, tagZeit(z.datum) ? `datum: ${tagZeit(z.datum)}` : "", `postfach: ${z.kontoName}`].filter(Boolean).join(" · ");
  return { kennung, art: "mail", titel: z.betreff || "(ohne Betreff)", text: [kopf, (gekuerzt ? sicherKuerzen(flach, MAIL_ZEICHEN) : flach) || "(kein lesbarer Text in dieser Mail)", anhaenge.length ? `anhänge: ${anhaenge.slice(0, 20).join(", ")}` : ""].filter(Boolean).join("\n\n"),
    ...(gekuerzt ? { hinweis: `gekürzt auf ${MAIL_ZEICHEN.toLocaleString("de-DE")} Zeichen` } : {}) };
}

/** Prüft den Entwurf einer E-Mail. Bei einer Antwort ohne Empfänger setzt die App den Absender der Mail ein. Eine Anlage muss eine
 *  Unterlage dieses Gesprächs sein. Gesendet wird hier nie; „senden“ braucht einen Empfänger, sonst gibt es nichts zu bestätigen. */
export function mailVorschlagAufloesen(v: Extract<Vorschlag, { art: "mail" }>, merker: MailMerker, dokumente: AkteDokument[] = [], kennungen: Kennungen | null = null): { ok: true; vorschlag: Extract<Vorschlag, { art: "mail" }>; bereit: Extract<VorschlagBereit, { art: "mail" }> } | { ok: false; grund: string } {
  let an = v.an, bezug: string | null = null, bezugOrt: MailZeile | null = null;
  if (v.kennung) {
    const z = merker.zeile(v.kennung);
    if (!z) return { ok: false, grund: `Die Kennung ${v.kennung} gibt es in diesem Gespräch nicht. Erst mit mail_suchen nachsehen.` };
    bezug = z.betreff || "(ohne Betreff)"; bezugOrt = z;
    if (!an) an = mailAdresse(z.von);
  }
  if (an && !istAdressen(an)) return { ok: false, grund: "Der Empfänger ist keine gültige E-Mail-Adresse. Lass das Feld leer, wenn du sie nicht kennst; die Person trägt sie dann selbst ein." };
  if (v.senden && !an) return { ok: false, grund: "Zum Senden fehlt der Empfänger. Frag die Person nach der Adresse." };
  let anlageId: string | null = null, anlageTitel: string | null = null;
  if (v.anlage) {
    const id = kennungen?.id(v.anlage), d = id ? dokumente.find((x) => x.id === id && !x.aussortiert) : null;
    if (!d) return { ok: false, grund: `Die Kennung ${v.anlage} gibt es in diesem Gespräch nicht. Erst mit suchen nachsehen.` };
    anlageId = d.id; anlageTitel = dokumentTitel(d);
  }
  return { ok: true, vorschlag: { ...v, an }, bereit: { art: "mail", bezug, bezugOrt, anlageId, anlageTitel } };
}

/** Ein Ordner des Postfachs, wie das Gerät ihn nennt. */
export type MailOrdner = { path: string; name?: string; specialUse?: string; collection?: boolean; noSelect?: boolean };
const ordnerKern = (t: string) => t.toLocaleLowerCase("de").replace(/^\[[^\]]*\]\//, "").replace(/[^a-z0-9äöüß]+/g, " ").trim();
const istPapierkorb = (f: MailOrdner) => f.specialUse === "\\Trash" || /^(papierkorb|trash|gelöscht(e elemente)?|deleted( items| messages)?|bin)$/.test(ordnerKern(f.name || f.path));
/** Sucht den Ordner eines Kontos nach seinem Namen (ohne Rücksicht auf Groß-/Kleinschreibung). Nie ein Sammelordner. */
export function ordnerFinden(ordner: MailOrdner[], name: string): MailOrdner | null {
  const k = ordnerKern(name), waehlbar = ordner.filter((f) => !f.collection && !f.noSelect);
  return waehlbar.find((f) => ordnerKern(f.name || "") === k || ordnerKern(f.path) === k) || null;
}
export const papierkorbFinden = (ordner: MailOrdner[]) => ordner.filter((f) => !f.collection && !f.noSelect).find(istPapierkorb) || null;

/** Prüft einen Vorschlag für mehrere Mails. `ordner`: die Ordner je Konto, wie das Gerät sie gerade nennt (nur für verschieben und
 *  Papierkorb nötig). `postfachOffen`: Haken setzen kann die App nur im geöffneten Postfach. Geändert wird hier nichts. */
export function mailsVorschlagAufloesen(v: Extract<Vorschlag, { art: "mails" }>, merker: MailMerker, lage: { postfachOffen: boolean; ordner: Record<string, MailOrdner[]> }): { ok: true; bereit: Extract<VorschlagBereit, { art: "mails" }> } | { ok: false; grund: string; daten?: string } {
  const mails: Array<{ kennung: string; zeile: MailZeile }> = [];
  for (const k of v.kennungen) {
    const z = merker.zeile(k);
    if (!z) return { ok: false, grund: `Die Kennung ${k} gibt es in diesem Gespräch nicht. Erst mit mail_suchen nachsehen.` };
    mails.push({ kennung: k, zeile: z });
  }
  if (v.was === "markieren" && !lage.postfachOffen) return { ok: false, grund: "Das Postfach ist nicht geöffnet. Haken setzt die App nur dort. Bitte die Person, das Postfach zu öffnen." };
  const ziele: Record<string, string> = {};
  if (v.was === "verschieben" || v.was === "papierkorb") {
    for (const konto of new Set(mails.map((m) => m.zeile.konto))) {
      const liste = lage.ordner[konto] || [];
      const ziel = v.was === "papierkorb" ? papierkorbFinden(liste) : ordnerFinden(liste, v.ordner);
      if (!ziel) return v.was === "papierkorb" ? { ok: false, grund: "Bei einem der Konten hat die App keinen Papierkorb gefunden." }
        : { ok: false, grund: "Diesen Ordner gibt es im Postfach nicht. Vorhanden sind:", daten: [...new Set(liste.filter((f) => !f.collection && !f.noSelect).map((f) => f.name || f.path))].slice(0, 40).join(", ") };
      if (mails.some((m) => m.zeile.konto === konto && m.zeile.ordner === ziel.path)) return { ok: false, grund: "Mindestens eine der Mails liegt schon in diesem Ordner." };
      ziele[konto] = ziel.path;
    }
  }
  return { ok: true, bereit: { art: "mails", was: v.was, mails, ordner: v.was === "verschieben" ? v.ordner : "", ziele } };
}

/** Was die Person gerade offen hat, für den Kern: Kennung dieses Gesprächs, Titel, Bereich und wo es gezeigt wird. Gesundheit
 *  bleibt gesperrt, bis sie für diesen Auftrag freigegeben ist (dann liest Claude sie ohnehin erst mit unterlage_lesen). */
export function offenFuerUnterlage(d: AkteDokument, kennungen: Kennungen, wo: string, freigegeben: boolean): Offen {
  const kennung = kennungen.fuer(d.id);
  const vorwissen = d.textAuszug ? { vorwissen: d.textAuszug } : {}; // nur für die Maske, geht nie hinaus
  if (istGesundheit(d) && !freigegeben) return { kennung, art: "unterlage", titel: dokumentTitel(d), gesperrt: GESUNDHEIT_GRUND, ...vorwissen };
  return { kennung, art: "unterlage", titel: dokumentTitel(d), ...vorwissen, mehr: `bereich: ${d.category || "ohne"} · gezeigt in: ${wo}` };
}
export function offenFuerMail(z: MailZeile, merker: MailMerker): Offen {
  const kennung = merker.fuer(z);
  if (mailGesundheit(z)) return { kennung, art: "mail", titel: z.betreff || "(ohne Betreff)", gesperrt: GESUNDHEIT_GRUND };
  return { kennung, art: "mail", titel: z.betreff || "(ohne Betreff)", mehr: `von: ${z.von} · gezeigt in: postfach` };
}
