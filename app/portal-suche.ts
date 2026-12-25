import healthData from "./health-data.json";
import { alleNamen } from "../lib/person-namen";
import type { SectionId, UploadedDocument } from "./portal-types";
import type { LocalDocument } from "./local-vault";
import { fmtDate } from "./portal-format";
import { hasFamilySearchContent, interpretFamilySearchQuery, normalizeFamilySearch, scoreFamilySearchText, type FamilySearchInterpretation } from "../lib/family-search";
import type { FamilyRecordUnion, FamilyRelation } from "../lib/family-data-model";
import { papierArten } from "../lib/alltagswoerter";
import { textauszugVon } from "../lib/document-library";
import { readIntakeMetadata } from "../lib/document-intake-metadata";
import { cockpitRecordLabel } from "../lib/family-cockpit";
import { vorgangSuchZusatz } from "../lib/versicherungsfall";
import { memoryData } from "../lib/family-memory";
import { buildScheduleItems, scheduleStatusLabels } from "../lib/family-reminders";
import { zielFuerDatensatz } from "../lib/menu-optimization";
import { istStammArt, stammLesen } from "../lib/familie-stamm";
import { familyDocumentSearchText, familyRecordKindLabel, familyRecordSearchText } from "../lib/family-search-text";
import { KALENDER_SEITE_NAME, VORGAENGE_NAME } from "../lib/vorgaenge-name";

export type SearchNavigation = Array<{ id: string; label: string; landing?: SectionId; groups: Array<{ title: string; items: Array<{ id: SectionId; label: string; detail: string }> }> }>;
/** library: Treffer öffnet die Dokumentenbibliothek mit diesem Filter (z. B. zusammengefasste Gesundheitsunterlagen). */
export type SearchResult = { id: string; section: SectionId; targetId?: string; contextCaseId?: string; title: string; detail: string; kind: string; group: string; reason: string; score: number; date?: string | null; /** kurze Angabe für die Trefferzeile (Bereich oder Art), 2.28.39 */ bereich?: string; library?: { area?: string; query?: string }; /** Stelle auf der Zielseite (Selektor), angesprungen und markiert */ ziel?: string; /** 2.28.144, nur Unterlagen: 3 = Titel oder Art, 2 = Anfang des Textes, 1 = das Papier ist genannt, 0 = nur beiläufig im Text */ stufe?: number };
export type SearchResultGroup = { name: string; items: SearchResult[] };
/** beispiele: nur in der Demo bzw. bei vorhandener Beispielfamilie werden die festen Beispielangaben (health-data.json) durchsucht. */
export type PortalSearchOptions = { beispiele?: boolean; now?: Date };

export const SEARCH_AREA_GROUP = "Bereiche der App";
export const BEDEUTUNG_GRUPPE = "Nach Bedeutung";

/** Gerätetest 02.12.2026 (Klaus: „wo ist der Ordner für die Krankenakten?“, „Arbeit und Anträge – da würde ich ewig suchen“):
 * die Suche findet auch Orte in der Familienakte, zuerst vor den Unterlagen. Gesucht wird in Menüpunkt, Gruppe und
 * Alltagswörtern je Ort; Fragewörter („wo ist der Ordner für …“) zählen nicht. Nur Hülle, die Wortsuche bleibt unverändert. */
const ORT_WOERTER: Record<string, string> = {
  "Diagnosen, AU & ICD-Codes": "krankenakte gesundheitsakte gesundheit krank krankheit arzt aerzte arztbrief befund befunde",
  "Krankenkasse & Leistungen": "krankengeld kasse zuschuss",
  "Arbeit & Arbeitgeber": "job beruf urlaub krankmeldung gehalt lohn",
  "Anträge & Bescheide": "antrag antraege amt aemter behoerde rente teilzeit widerspruch",
  "Anfragen & Antworten": "brief briefe schreiben schriftverkehr korrespondenz",
  "Personen": "familie person kinder steckbrief ausweis",
  [KALENDER_SEITE_NAME]: "frist fristen termin termine aufgabe aufgaben erledigen kalender",
  "Tagebuch": "notiz notizen erinnerung tagebucheintrag",
  [VORGAENGE_NAME]: "cockpit uebersicht vorgang vorgaenge objektakte",
  "Eingang": "post eingang posteingang ablegen scannen",
  "Dokumentenbibliothek": "dokument dokumente unterlage unterlagen datei dateien ablage",
  "Tresor & Backup": "sicherung backup sichern tresor passwort",
  "Workflow PDF": "scannen scan formular ausfuellen pdf",
  "Käufe & Rechnungen": "quittung kassenbon kassenzettel beleg belege",
  "Garantie & Reparatur": "garantie garantien defekt",
  "Miet- & Vermieterunterlagen": "mietvertrag miete",
  "Fahrzeugpapiere": "auto kfz zulassung fahrzeugschein fuehrerschein",
};
/** Orte, die kein eigener Menüpunkt sind. */
const WEITERE_ORTE: Array<{ id: string; section: SectionId; title: string; pfad: string; ziel: string; woerter: string }> = [
  { id: "ort-postfach", section: "inbox", title: "Postfach (E-Mail)", pfad: "Dokumente › Eingang", ziel: "[data-email-wege]", woerter: "postfach email mail mails nachricht nachrichten posteingang schreiben senden" },
  { id: "ort-vollsicherung", section: "security", title: "Backup", pfad: "Dokumente › Tresor & Backup", ziel: '[data-hilfe-ziel="vollsicherung"]', woerter: "sicherung backup sichern vollsicherung wiederherstellen einlesen" },
];
const ORT_FUELLWOERTER = new Set("wo ist sind der die das den dem des ein eine einen ich mein meine meinen meiner meines mir finde finden suche such suchen zeig zeige ordner bereich bereiche fur fuer und oder mit von zu zum zur in im am an auf bitte gibt es wie komme kommt hin akte akten liegt liegen alle was dort da".split(" "));
const ortWoerter = (text: string) => normalizeFamilySearch(text).split(/\s+/).filter((w) => w.length >= 2);
function ortPasst(token: string, wort: string): number {
  if (token === wort) return 3;
  return Math.min(token.length, wort.length) >= 4 && (wort.startsWith(token) || token.startsWith(wort)) ? 2 : 0;
}
/** Orte in der Familienakte zu einer Frage; zuerst die, auf die alle Wörter passen, sonst die mit den meisten. */
export function orteSuchen(topNavigation: SearchNavigation, query: string): SearchResult[] {
  const tokens = [...new Set(ortWoerter(query).filter((t) => !ORT_FUELLWOERTER.has(t) && t.length >= 2))];
  if (!tokens.length) return [];
  const kandidaten: Array<{ r: SearchResult; treffer: number; punkte: number }> = [];
  const pruefen = (r: SearchResult, genau: string[], allgemein: string[]) => {
    let treffer = 0, punkte = 0;
    for (const t of tokens) {
      const g = Math.max(0, ...genau.map((w) => ortPasst(t, w))), a = Math.max(0, ...allgemein.map((w) => ortPasst(t, w)));
      if (g || a) { treffer += 1; punkte += Math.max(g * 2, a); }
    }
    if (treffer) kandidaten.push({ r, treffer, punkte });
  };
  // Der Hauptbereich selbst („Gesundheit & Arbeit“, „Käufe & Garantien“) ist auch ein Ort: seine Übersichtsseite.
  topNavigation.forEach((area) => { const landing = area.landing; if (landing) pruefen(
    { id: `bereich-${area.id}`, section: landing, title: area.label, detail: "Übersicht des Bereichs", kind: "Ort", group: SEARCH_AREA_GROUP, reason: `Übersicht „${area.label}“`, score: 0, bereich: "Hauptbereich" },
    ortWoerter(area.label), [],
  ); });
  topNavigation.forEach((area) => area.groups.forEach((group) => group.items.forEach((item) => pruefen(
    { id: `nav-${area.id}-${item.label}`, section: item.id, title: item.label, detail: `${area.label} › ${group.title} · ${item.detail}`, kind: "Ort", group: SEARCH_AREA_GROUP, reason: item.detail, score: 0, bereich: group.title === area.label || group.title === item.label ? area.label : `${area.label} › ${group.title}` },
    ortWoerter(`${item.label} ${ORT_WOERTER[item.label] || ""}`), ortWoerter(`${area.label} ${group.title}`),
  ))));
  WEITERE_ORTE.forEach((ort) => pruefen({ id: ort.id, section: ort.section, title: ort.title, detail: ort.pfad, kind: "Ort", group: SEARCH_AREA_GROUP, reason: ort.pfad, score: 0, bereich: ort.pfad, ziel: ort.ziel }, ortWoerter(`${ort.title} ${ort.woerter}`), ortWoerter(ort.pfad)));
  // Ein Menüpunkt kann zweimal stehen (z. B. auch unter „Hilfe“): der erste Ort gilt.
  const gesehen = new Set<string>();
  const einmal = kandidaten.filter((k) => { const key = `${k.r.section}-${k.r.title}`; if (gesehen.has(key)) return false; gesehen.add(key); return true; });
  kandidaten.length = 0; kandidaten.push(...einmal);
  const beste = Math.max(0, ...kandidaten.map((k) => k.treffer));
  const alle = kandidaten.filter((k) => k.treffer === tokens.length);
  return (alle.length ? alle : kandidaten.filter((k) => k.treffer === beste))
    .sort((a, b) => b.punkte - a.punkte || a.r.title.localeCompare(b.r.title, "de")).slice(0, 6)
    .map((k, i) => ({ ...k.r, score: 300 - i }));
}

// je Liste der Verknüpfungen einmal vorbereitet (600 Unterlagen × 3.000 Verknüpfungen je Suche)
const FALL_JE = new WeakMap<FamilyRelation[], { n: number; m: Map<string, string> }>();
function linkedCaseId(sourceId: string, relations: FamilyRelation[]) {
  let da = FALL_JE.get(relations);
  if (!da || da.n !== relations.length) {
    const m = new Map<string, string>();
    for (const r of relations) { const fall = r.fromType === "case" ? r.fromId : r.toType === "case" ? r.toId : ""; if (!fall) continue;
      if (r.toType === "case" && !m.has(r.fromId)) m.set(r.fromId, fall);
      if (r.fromType === "case" && !m.has(r.toId)) m.set(r.toId, fall); }
    FALL_JE.set(relations, da = { n: relations.length, m });
  }
  return da.m.get(sourceId);
}
/** Durchsuchbarer Text einer Unterlage, mit dem Titel aus dem Prüf-Fenster. */
export function dokumentSuchtext(item: LocalDocument | UploadedDocument) {
  const titel = (item as Partial<LocalDocument>).titel || item.originalName;
  return familyDocumentSearchText({ ...item, originalName: titel === item.originalName ? item.originalName : `${titel} ${item.originalName}` });
}


/** 2.28.144 (Klaus: „ich suche meine Krankschreibungen“ zeigte eine Gehaltsabrechnung): wo steht das Gesuchte? Titel und Art wiegen mehr als eine beiläufige
 *  Stelle im Text. Nennt der Titel selbst ein ANDERES Papier (Gehaltsabrechnung mit dem Wort „krankgeschrieben“ darin), bleibt es beiläufig. */
export function dokumentStufe(item: LocalDocument | UploadedDocument, frage: FamilySearchInterpretation): number {
  const titel = `${(item as Partial<LocalDocument>).titel || ""} ${item.originalName} ${readIntakeMetadata(item.notes).documentType || ""}`, daten = [item.documentDate];
  if (scoreFamilySearchText(titel, frage, daten)) return 3;
  const gefragt = new Set([frage, ...frage.alternatives].flatMap((f) => f.groups.map((g) => g.alltag).filter(Boolean)));
  if (gefragt.size && papierArten(normalizeFamilySearch(titel)).some((a) => !gefragt.has(a))) return 0;
  const text = textauszugVon(item);
  if (scoreFamilySearchText(`${titel} ${text.slice(0, 400)}`, frage, daten)) return 2;
  return gefragt.size && papierArten(normalizeFamilySearch(text)).some((a) => gefragt.has(a)) ? 1 : 0;
}

/** 2.28.75 (Klaus 19.11.: „Fahrzeuggarantie“ → alles zur Garantie des Fahrzeugs): findet ein zusammengesetztes Wort nichts,
 * wird es einmal in zwei Teile zerlegt („Fahrzeug Garantie“, Fugen-s fällt weg) und damit gesucht. Nur die Hülle der Suche;
 * die Wortsuche selbst (lib/family-search) bleibt unverändert. */
export function buildPortalSearchResults(topNavigation: SearchNavigation, query: string, documents: UploadedDocument[], localDocuments: LocalDocument[], records: FamilyRecordUnion[] = [], relations: FamilyRelation[] = [], options: PortalSearchOptions = {}): SearchResult[] {
  const direkt = suchenEinmal(topNavigation, query, documents, localDocuments, records, relations, options);
  if (direkt.some((r) => r.group !== SEARCH_AREA_GROUP)) return direkt;
  // 2.28.144: „wann war ich krankgeschrieben und ausgefallen“ – passt nicht jedes Wort, zählt das Alltagswort allein
  const deutung = interpretFamilySearchQuery(query, options.now), alltag = deutung.groups.filter((g) => g.alltag);
  if (alltag.length && deutung.groups.some((g) => !g.alltag && !g.optional)) { const nur = suchenEinmal(topNavigation, alltag.map((g) => g.word).join(" "), documents, localDocuments, records, relations, options); if (nur.some((r) => r.group === "Dokumente")) return nur; }
  const woerter = query.trim().split(/\s+/);
  for (let w = 0; w < woerter.length; w++) {
    const wort = woerter[w]; if (wort.length < 9) continue;
    for (let i = 4; i <= wort.length - 4; i++) {
      const links = wort.slice(0, i).replace(/s$/i, ""); const rechts = wort.slice(i);
      if (links.length < 4) continue;
      const neu = [...woerter.slice(0, w), links, rechts, ...woerter.slice(w + 1)].join(" ");
      const treffer = suchenEinmal(topNavigation, neu, documents, localDocuments, records, relations, options);
      if (treffer.some((r) => r.group !== SEARCH_AREA_GROUP)) return treffer;
    }
  }
  return direkt;
}

function suchenEinmal(topNavigation: SearchNavigation, query: string, documents: UploadedDocument[], localDocuments: LocalDocument[], records: FamilyRecordUnion[] = [], relations: FamilyRelation[] = [], options: PortalSearchOptions = {}): SearchResult[] {
  const orte = orteSuchen(topNavigation, query);
  const interpretation = interpretFamilySearchQuery(query, options.now); if (!hasFamilySearchContent(interpretation) && !interpretation.intents.length) return orte;
  const candidates: SearchResult[] = [];
  const add = (result: Omit<SearchResult, "score" | "stufe"> & { stufe?: number }, searchable: string, dates: Array<string | null | undefined> = []) => { const score = scoreFamilySearchText(searchable, interpretation, dates); if (score) candidates.push({ ...result, score }); };
  interpretation.intents.forEach((intent, index) => candidates.push({
    id: `intent-${intent.id}`, section: intent.section as SectionId, title: intent.label, detail: intent.detail,
    kind: intent.kind, group: SEARCH_AREA_GROUP, reason: intent.reason, score: 100 - index,
  }));
  topNavigation.forEach((area) => area.groups.forEach((group) => group.items.forEach((item) => add(
    { id: `nav-${area.id}-${item.label}`, section: item.id, title: item.label, detail: `${area.label} · ${item.detail}`, kind: "Bereich", group: SEARCH_AREA_GROUP, reason: "Passender Bereich oder Hilfetext", bereich: area.label },
    [area.label, group.title, item.label, item.detail].join(" "),
  ))));
  if (options.beispiele) {
    healthData.currentDiagnoses.forEach((item) => add(
      { id: `diag-${item.area}-${item.codes}`, section: "medical", title: item.diagnosis || item.area, detail: [item.area, item.codes].filter(Boolean).join(" · "), kind: "Diagnose", group: "Diagnose", reason: "Passende Diagnose, ICD-Code oder ärztlicher Beleg" },
      [item.area, item.codes, item.diagnosis, item.evidence, item.status].join(" "),
    ));
    healthData.doctors.forEach((item) => add(
      { id: `doctor-${item.name}`, section: "medical", title: item.name, detail: item.field || "Behandelnde Praxis", kind: "Arzt/Praxis", group: "Arzt/Praxis", reason: "Passende behandelnde Stelle" },
      [item.name, item.field, item.confirmed, item.open].join(" "),
    ));
    healthData.correspondence.forEach((item) => add(
      { id: `letter-${item.date}-${item.subject}`, section: "correspondence", title: item.subject, detail: `${item.date} · ${item.answer}`, kind: "Schriftverkehr", group: "Schriftverkehr", reason: "Passendes Schreiben oder beantwortetes Anliegen" },
      [item.date, item.type, item.subject, item.request, item.answer, item.status].join(" "),
    ));
    healthData.sickPay.forEach((item) => add(
      { id: `pay-${item.period}`, section: "benefits", title: `Leistung ${item.period}`, detail: `${item.group} · ${item.clarification}`, kind: "Leistung", group: "Leistung", reason: "Passender Leistungszeitraum" },
      [item.period, item.group, item.amount, item.clarification, "Krankenkasse Leistung Zahlung"].join(" "),
    ));
    healthData.workHistory.forEach((item) => add(
      { id: `work-${item.period}-${item.entry}`, section: "work", title: `${item.period} · ${item.entry}`, detail: item.assessment, kind: "Arbeit", group: "Arbeit", reason: "Passender Arbeitszeit- oder Belastungseintrag" },
      [item.period, item.entry, item.assessment, "Arbeitgeber Arbeit Arbeitszeit"].join(" "),
    ));
  }
  // Gesundheitsunterlagen: ein zusammengefasster Treffer statt N gleich lautender Zeilen.
  // Keine Abdeckung in der App (Klaus 30.11.2026, „Gesundheitsschutz auch weg“; HS 08.12.2026): Gesundheitsunterlagen erscheinen wie
  // alle anderen Treffer, einzeln und mit Titel – keine Zusammenfassung „n geschützte …“ mehr. Der KI-Weg bleibt davon unberührt.
  [...localDocuments, ...documents].forEach((item) => {
    const lokal = item as Partial<LocalDocument>;
    // Titel aus dem Prüfdialog (2.28.39) mitsuchen und zeigen.
    const titel = lokal.titel ? lokal.titel : item.originalName;
    const searchable = dokumentSuchtext(item);
    add(
      { id: `doc-${item.id}`, section: "documents", targetId: item.id, contextCaseId: linkedCaseId(item.id, relations), title: titel, detail: `${item.category} · ${fmtDate(item.documentDate)}`, kind: "Dokument", group: "Dokumente", reason: "Dateiname, Kategorie, Datum, Beschreibung oder Textauszug passen", date: item.documentDate, bereich: item.category || undefined, stufe: dokumentStufe(item, interpretation) },
      searchable, [item.documentDate],
    );
  });
  const now = options.now || new Date();
  // Gelöschte und umgezogene (archivierte) Einträge erscheinen nicht: eine Zeile je Aufgabe (2.28.39).
  records.filter((record) => record.status !== "archiviert").forEach((record) => {
    const title = cockpitRecordLabel(record);
    const memory = memoryData(record);
    // Gerätetest 2.28.107 (Punkt 5): ein Vorgang findet sich auch über das, was mit ihm verknüpft ist („Kfz-Versicherung“ → Versicherungsfall).
    const searchable = `${familyRecordSearchText(record)} ${vorgangSuchZusatz(record, records, relations)}`;
    const schedule = ["deadline", "task", "reminder"].includes(record.recordType) ? buildScheduleItems([record], [], now)[0] : null;
    const kind = familyRecordKindLabel(record);
    const date = schedule?.date ? schedule.date.slice(0, 10) : memory?.eventAt ? memory.eventAt.slice(0, 10) : null;
    const detail = memory ? `${memory.lifeArea} · ${memory.eventType}${date ? ` · ${fmtDate(date)}` : ""}` : schedule ? `${scheduleStatusLabels[schedule.displayStatus]} · ${schedule.date ? fmtDate(schedule.date.slice(0, 10)) : "ohne Datum"}` : record.status;
    const bereich = memory ? memory.lifeArea : schedule ? scheduleStatusLabels[schedule.displayStatus] : istStammArt(record.recordType) ? stammLesen(record).art || kind : kind;
    // U6: dieselbe Zuordnung wie Startseite, Cockpit und Verknüpfungen (lib/menu-optimization.ts zielFuerDatensatz).
    const ziel = zielFuerDatensatz(record.recordType, record.id, { tagebuch: Boolean(memory) });
    add(
      { id: `record-${record.id}`, section: ziel.section as SectionId, targetId: ziel.targetId, contextCaseId: record.recordType === "case" ? record.id : linkedCaseId(record.id, relations), title, detail, kind, group: kind, reason: memory ? "Passender Tagebucheintrag" : "Passender Eintrag aus der Familienakte", date, bereich },
      searchable,
    );
  });
  // 2.28.75 (Klaus 19.11.: „‚Klaus‘ eingeben → alles zu der Person“): passt der Name einer Person, steht oben „Alles zu …“
  // (öffnet ihren Steckbrief unter Familie & Personen), und was mit ihr verknüpft ist, kommt mit in die Treffer –
  // auch wenn der Name in der Unterlage selbst nicht vorkommt (Gesundheit eingeschlossen, keine Abdeckung).
  records.filter((r) => r.recordType === "person" && r.status !== "archiviert").forEach((person) => {
    const name = stammLesen(person).name; if (!name) return;
    const punkte = Math.max(...alleNamen(person.data as Record<string, unknown>).map((n) => scoreFamilySearchText(n, interpretation)), scoreFamilySearchText(name, interpretation)); if (!punkte) return;
    const alt = candidates.findIndex((c) => c.id === `record-${person.id}`); if (alt >= 0) candidates.splice(alt, 1);
    candidates.push({ id: `person-${person.id}`, section: "family", targetId: person.id, title: `Alles zu ${name}`, detail: "Steckbrief, Akten, Unterlagen, Termine und Tagebuch", kind: "Person", group: "Personen", reason: "Passende Person", score: punkte + 60, bereich: "Person" });
    const verknuepft = new Set(relations.flatMap((rel) => rel.fromId === person.id ? [rel.toId] : rel.toId === person.id ? [rel.fromId] : []));
    verknuepft.forEach((id) => {
      const vorhanden = candidates.find((c) => c.targetId === id && c.section !== "family");
      if (vorhanden) { vorhanden.score = Math.max(vorhanden.score, punkte + 1); vorhanden.reason = `Gehört zu ${name}`; return; }
      const doc = [...localDocuments, ...documents].find((d) => d.id === id);
      if (doc) {
        const titel = (doc as Partial<LocalDocument>).titel || doc.originalName;
        candidates.push({ id: `doc-${doc.id}`, section: "documents", targetId: doc.id, contextCaseId: linkedCaseId(doc.id, relations), title: titel, detail: `${doc.category} · ${fmtDate(doc.documentDate)}`, kind: "Dokument", group: "Dokumente", reason: `Gehört zu ${name}`, score: punkte + 1, date: doc.documentDate, bereich: doc.category });
        return;
      }
      const rec = records.find((r) => r.id === id && r.status !== "archiviert");
      if (!rec || rec.recordType === "person") return;
      const titel = cockpitRecordLabel(rec); const memory = memoryData(rec);
      const ziel = zielFuerDatensatz(rec.recordType, rec.id, { tagebuch: Boolean(memory) });
      const kind = familyRecordKindLabel(rec);
      candidates.push({ id: `record-${rec.id}`, section: ziel.section as SectionId, targetId: ziel.targetId, contextCaseId: rec.recordType === "case" ? rec.id : linkedCaseId(rec.id, relations), title: titel, detail: kind, kind, group: kind, reason: `Gehört zu ${name}`, score: punkte + 1, bereich: kind });
    });
  });
  // „Erinnerung: X“ neben der Frist/Aufgabe „X“ verdoppelt nur die Liste; die Erinnerung steht bei ihrer Frist.
  const terminTitel = new Set(candidates.filter((item) => item.kind === "Frist" || item.kind === "Aufgabe").map((item) => item.title));
  candidates.push(...orte);
  const ohneDoppel = candidates.filter((item) => !(item.kind === "Erinnerung" && terminTitel.has(item.title.replace(/^Erinnerung:\s*/, ""))));
  const unique = [...new Map(ohneDoppel.map((item) => [`${item.section}-${item.targetId || ""}-${item.title}`, item])).values()];
  // Neueste zuerst bei gleicher Punktzahl; alle Treffer bleiben erreichbar (keine Kappung).
  return unique.sort((a, b) => b.score - a.score || (b.date || "").localeCompare(a.date || "") || a.title.localeCompare(b.title, "de"));
}

/** Treffer nach Art gruppieren; zuerst die Orte in der Familienakte (Gerätetest 02.12.2026), dann Datengruppen nach bestem Treffer.
 * Innerhalb einer Datengruppe neueste zuerst (Punkt 9, 2.28.39); Einträge ohne Datum danach, nach Treffergüte. */
/** 2.28.144: Fragt jemand nach einem Ort in der App („wo ist der Ordner für …“), stehen die Orte vorn. Sonst kommen zuerst die eigenen Unterlagen, sobald
 *  eine davon das Gesuchte im Titel, in der Art oder am Anfang trägt. */
/** „Arbeit und Anträge“ heißt genau so im Menü: dann ist der Ort gemeint (Klaus 02.12.2026). */
const heisstWieOrt = (results: SearchResult[], frage: string) => { const n = (t: string) => normalizeFamilySearch(t).replace(/\bund\b/g, " ").replace(/\s+/g, " ").trim(), q = n(frage); return results.some((r) => r.group === SEARCH_AREA_GROUP && [r.title, ...(r.bereich || "").split("›")].some((t) => n(t) === q)); };
const ORT_FRAGE = /\b(ordner|bereich|bereiche|seite|menu|menue|einstellung|einstellungen)\b/;
export function groupSearchResults(results: SearchResult[], frage = ""): SearchResultGroup[] {
  const akteZuerst = !(globalThis as { __orteZuerstAlt?: boolean }).__orteZuerstAlt && !ORT_FRAGE.test(normalizeFamilySearch(frage)) && !heisstWieOrt(results, frage) && results.some((r) => (r.stufe || 0) >= 2);
  const groups = new Map<string, SearchResult[]>();
  results.forEach((item) => { const list = groups.get(item.group) || []; list.push(item); groups.set(item.group, list); });
  groups.forEach((items, name) => { if (name !== SEARCH_AREA_GROUP) items.sort((a, b) => (b.stufe || 0) - (a.stufe || 0) || Number(!a.date) - Number(!b.date) || (b.date || "").localeCompare(a.date || "") || b.score - a.score || a.title.localeCompare(b.title, "de")); });
  // „Alles zu Ella“ bleibt ganz oben (Klaus 19.11.2026), danach die Unterlagen
  const vorn = (g: SearchResultGroup) => g.items.some((i) => i.id.startsWith("person-")) ? 2 : Number(g.name === "Dokumente");
  const best = (items: SearchResult[]) => Math.max(...items.map((item) => item.score));
  return [...groups.entries()].map(([name, items]) => ({ name, items }))
    .sort((a, b) => (Number(b.name === SEARCH_AREA_GROUP) - Number(a.name === SEARCH_AREA_GROUP)) * (akteZuerst ? -1 : 1) || (akteZuerst ? vorn(b) - vorn(a) : 0) || best(b.items) - best(a.items) || a.name.localeCompare(b.name, "de"));
}

/** 2.28.144: Treffer der Bedeutungssuche als Zeilen derselben Liste. Schon klar Gefundenes (Titel, Art, Textanfang) steht nicht noch einmal da. */
export function bedeutungsZeilen(treffer: ReadonlyArray<{ id: string }>, worte: SearchResult[], documents: LocalDocument[], records: FamilyRecordUnion[]): SearchResult[] {
  const klar = new Set(worte.filter((w) => w.targetId && (w.group !== "Dokumente" || (w.stufe || 0) >= 1)).map((w) => w.targetId));
  return treffer.flatMap((t): SearchResult[] => {
    const id = t.id.slice(2); if (klar.has(id)) return [];
    if (t.id.startsWith("d:")) { const d = documents.find((x) => x.id === id); return d ? [{ id: `nah-${id}`, section: "documents", targetId: id, title: d.titel || d.originalName, detail: d.category, kind: "Dokument", group: BEDEUTUNG_GRUPPE, reason: "Passt dem Sinn nach zu deiner Frage", score: 0, date: d.documentDate, bereich: d.category || undefined }] : []; }
    const rec = records.find((x) => x.id === id && x.status !== "archiviert"); if (!rec) return [];
    const ziel = zielFuerDatensatz(rec.recordType, rec.id, { tagebuch: Boolean(memoryData(rec)) }), kind = familyRecordKindLabel(rec);
    return [{ id: `nah-${id}`, section: ziel.section as SectionId, targetId: ziel.targetId, title: cockpitRecordLabel(rec), detail: kind, kind, group: BEDEUTUNG_GRUPPE, reason: "Passt dem Sinn nach zu deiner Frage", score: 0, bereich: kind }];
  });
}
/** Trifft die Wortsuche das Gesuchte nur beiläufig (oder gar nicht), stehen die Bedeutungstreffer darüber. */
export const bedeutungZuerst = (worte: SearchResult[]) => !worte.some((w) => w.group !== SEARCH_AREA_GROUP && (w.group !== "Dokumente" || (w.stufe || 0) >= 2));
