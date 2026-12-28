import type { FamilyRecordType, FamilyRecordUnion, FamilyRelation } from "./family-data-model.ts";
import { buildMemoryOpenPoints, isMemoryRecord, memoryData } from "./family-memory.ts";
import { connectedFamilyIds, nachbarIds } from "./family-relations.ts";
import { beschriftete, begriffe, betreffAus, gleicheNummer, gleicheWoerter, nameTaugt, nameWoerter, normal as normalize, nummerSatz, ohneStandard, stuecke, type Nummer, type Nummern } from "./zusammenhang-merkmale.ts";

export const FAMILY_CONTEXT_LINKING_VERSION = 1 as const;

export type ContextLinkConfidence = "sicher" | "wahrscheinlich" | "unklar";
export type ContextSourceType = "document" | "event";

export type ContextDocument = {
  id: string;
  originalName: string;
  category?: string;
  documentDate?: string | null;
  addedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  notes?: string | null;
  /** gelesener Text (Auszug): daraus Nummern, Absender und Betreff */ textAuszug?: string | null;
};

export type ContextLinkDecision = {
  id: string;
  sourceType: ContextSourceType;
  sourceId: string;
  caseId: string;
  decision: "nicht_verknuepfen";
  contextHash: string;
  decidedAt: string;
};

export type ContextLinkSuggestion = {
  id: string;
  sourceType: ContextSourceType;
  sourceId: string;
  sourceLabel: string;
  caseId: string;
  caseLabel: string;
  confidence: ContextLinkConfidence;
  score: number;
  reasons: string[];
  contextHash: string;
  relatedMemoryIds: string[];
  relatedDocumentIds: string[];
  openPointEventIds: string[];
  sensitive: boolean;
  requiresConfirmation: true;
};

export type CaseTimelineItem = {
  id: string;
  sourceId: string;
  type: "Memory" | "Dokument" | "Foto" | "Termin" | "Aufgabe" | "Frist";
  title: string;
  at: string;
  /** 2.28.143: nur ein Tag bekannt – keine Uhrzeit zeigen (eine Frist ohne Uhrzeit stand als „14:00“ da). */
  nurTag?: boolean;
  recordType: FamilyRecordType | "document";
  sensitive: boolean;
};

type ContextInput = {
  documents: ContextDocument[];
  records: FamilyRecordUnion[];
  relations: FamilyRelation[];
  decisions?: ContextLinkDecision[];
};

type SourceDescriptor = {
  sourceType: ContextSourceType;
  sourceId: string;
  label: string;
  text: string;
  /** Datum der Sache (Brief, Termin), "" = unbekannt; nie der Tag der Ablage */ date: string;
  sensitive: boolean;
  merkmale: () => Merkmale;
};

const stopWords = new Set(["aber", "dann", "dass", "diese", "dieser", "einem", "einen", "eine", "heute", "jetzt", "mein", "meine", "noch", "oder", "seine", "sowie", "ueber", "unter", "wurde", "wird"]);
const wordTokens = (value: string) => [...new Set(normalize(value).split(" ").filter((word) => word.length >= 4 && !stopWords.has(word)))];
const openPointKeyTerms = new Set(["rechnung", "termin", "antwort", "lieferung", "zahlung", "reparatur", "garantie", "vertrag", "unterlagen", "bescheid", "rueckmeldung", "ruckmeldung"]);

export function matchingOpenPointEventIds(sourceText: string, openPoints: Array<{ eventId: string; question: string; reason: string }>, linkedIds: Set<string>) {
  const sourceWords = wordTokens(sourceText);
  return openPoints.filter((point) => {
    const pointWords = wordTokens(`${point.question} ${point.reason}`);
    const shared = pointWords.filter((word) => sourceWords.includes(word));
    const keyMatch = shared.some((word) => openPointKeyTerms.has(word));
    if (linkedIds.has(point.eventId)) return keyMatch || shared.length >= 2;
    return keyMatch && shared.length >= 1;
  }).map((point) => point.eventId);
}
const phoneTokens = (value: string) => [...new Set((value.match(/(?:\+49|0)[\d\s()\-/]{7,}/g) || []).map((item) => item.replace(/\D/g, "")).filter((item) => item.length >= 8))];
const dateValue = (value?: string | null) => {
  if (!value) return "";
  const parsed = new Date(value.length === 10 ? `${value}T12:00:00Z` : value);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString();
};

function recordLabel(record: FamilyRecordUnion) {
  const data = record.data as Record<string, unknown>;
  const value = data.title || data.name || data.displayName || data.originalName || data.fileName;
  return typeof value === "string" && value.trim() ? value.trim() : record.id;
}

function recordText(record: FamilyRecordUnion) {
  const data = record.data as Record<string, unknown>;
  return [recordLabel(record), record.notes || "", record.source || "", ...Object.values(data).filter((value): value is string => typeof value === "string")].join(" ");
}

function recordDate(record: FamilyRecordUnion) {
  const data = record.data as Record<string, unknown>;
  const value = data.eventAt || data.dueAt || data.remindAt || record.updatedAt || record.createdAt;
  return dateValue(typeof value === "string" ? value : record.updatedAt);
}

const terminRoh = (record: FamilyRecordUnion) => { const d = record.data as { eventAt?: unknown; dueAt?: unknown; remindAt?: unknown; dueTime?: unknown }; const v = d.eventAt || d.dueAt || d.remindAt; return { tag: typeof v === "string" ? v : "", zeit: !d.eventAt && typeof d.dueTime === "string" && /^\d{2}:\d{2}$/.test(d.dueTime) ? d.dueTime : "" }; };
const ohneUhrzeit = (record: FamilyRecordUnion) => { const t = terminRoh(record); return t.tag.length === 10 && !t.zeit; };
const zeitpunktVon = (record: FamilyRecordUnion) => { const t = terminRoh(record); return t.tag.length === 10 && t.zeit ? dateValue(`${t.tag}T${t.zeit}`) : recordDate(record); };

function documentText(document: ContextDocument) {
  return [document.originalName, document.category || "", document.notes || ""].join(" ");
}

function documentDate(document: ContextDocument) {
  return dateValue(document.documentDate || document.updatedAt || document.addedAt || document.createdAt);
}
/** Datum der Sache eines Eintrags: Termin, Fälligkeit, Ereignis – nie, wann er angelegt oder geändert wurde. */
const sachDatum = (record: FamilyRecordUnion) => dateValue(terminRoh(record).tag);

function isSensitiveText(value: string) {
  return /(gesund|arzt|klinik|diagnos|krank|pflege|therap|physio|erkält|heuschnupfen|heuschnupfen|krankenkasse|leistung|rente)/i.test(value);
}

const relatedIds = (id: string, relations: FamilyRelation[]) => nachbarIds(id, relations);

// ---------- Merkmale aus dem Inhalt (2.28.147, lib/zusammenhang-merkmale.ts) ----------
type Name = { name: string; w: string[] };
type Merkmale = Nummern & { /** Kopf des Briefs ohne Fußzeilen und Bankdaten, mit Leerzeichen am Rand */ kopf: string; worte: Set<string>; absender: Name | null; betreff: string; betreffText?: string; begriffe: Map<string, string>; telefone: string[] };
const TEXT_KOPF = 4_000, ANGABE = /^\s*[\p{L}][\p{L} -]{1,40}:\s/u, ABSENDER = /(?:^|[·\n])\s*(?:Briefkopf:\s*)?Absender:?\s+([^·\n]{3,80})/i;
const SATZ_DER_APP = /^(?:Intelligenter Vorschlag|Zuordnung vom Benutzer|Von dir |Stapel prüfen|kontrolliert bestätigt|PDF-Fassung|FaWoGa-Bestand)/i;
/** Was jemand selbst in die Notiz geschrieben hat, ohne „Bereich: …“, „Dokumentart: …“ und die Sätze der App. */
const freieNotiz = (notes: string) => notes.split(/ · |\n/).filter((t) => !ANGABE.test(t) && !SATZ_DER_APP.test(t.trim())).join("\n");
const alsName = (name: string | null | undefined): Name | null => { const w = nameWoerter(name || ""); return nameTaugt(w) ? { name: name!.trim(), w } : null; };
function merkmaleBauen(o: { titel: string; notiz: string; text: string; absender?: string | null }): Merkmale {
  const kopf = ohneStandard(o.text.slice(0, TEXT_KOPF)), alles = `${o.titel}\n${o.notiz}\n${kopf}`, betreff = betreffAus(kopf), frei = freieNotiz(o.notiz), n = normalize(`${o.titel} ${frei} ${kopf}`);
  return { beschriftet: beschriftete(alles), stuecke: stuecke(alles), kopf: ` ${n} `, worte: new Set(n.split(" ")), absender: alsName(o.absender || ABSENDER.exec(o.notiz)?.[1]), betreff: normalize(betreff), betreffText: betreff, begriffe: begriffe(`${o.titel.replace(/\.[a-z0-9]{2,4}$/i, "").replace(/_/g, " ")}\n${frei}\n${betreff}`), telefone: phoneTokens(`${o.titel} ${o.notiz}`) };
}
/** Je Unterlage gemerkt, solange Name, Notiz und Text dieselben sind (600 Unterlagen: einmal rechnen, danach nur nachsehen). */
const GEMERKT = new Map<string, { n: string; o: string; t: string; m: Merkmale }>();
function dokumentMerkmale(d: ContextDocument): Merkmale {
  const n = d.originalName, o = d.notes || "", t = d.textAuszug || "", da = GEMERKT.get(d.id); if (da && da.n === n && da.o === o && da.t === t) return da.m;
  const m = merkmaleBauen({ titel: n, notiz: o, text: t }); if (GEMERKT.size > 5_000) GEMERKT.clear(); GEMERKT.set(d.id, { n, o, t, m }); return m;
}
/** Merkmale einer Unterlage vorab lesen (nebenbei, `lib/arbeit.ts`), damit das Prüf-Fenster auch mit 600 Unterlagen sofort aufgeht. */
export const zusammenhangVorwaermen = (d: ContextDocument) => { dokumentMerkmale(d); };
/** Angaben, die nur die Art eines Eintrags nennen, sagen nichts über die Sache. */
const NUR_ART = /type$|^(?:lifeArea|confidence|status|role|rolle|source|sourceId|id|category|kategorie|media|fileName)$/i;
const recordInhalt = (record: FamilyRecordUnion) => [recordLabel(record), record.notes || "", ...Object.entries(record.data as Record<string, unknown>).filter(([k, v]) => typeof v === "string" && !NUR_ART.test(k)).map(([, v]) => v as string)].join("\n");
const eintragMerkmale = (record: FamilyRecordUnion): Merkmale => { const text = recordInhalt(record); return { ...merkmaleBauen({ titel: recordLabel(record), notiz: "", text }), begriffe: begriffe(text), telefone: phoneTokens(text), betreff: "" }; };

/** 2.28.143 (600 Unterlagen × 175 Vorgänge: Minuten je Tipp): alles, was nur vom Vorgang abhängt, wird einmal gerechnet statt für jede Unterlage neu. */
type Fall = { record: FamilyRecordUnion; text: string; label: string; name: Name | null; nameNormal: string; telefone: Set<string>; beschriftet: Map<string, Nummer>; stuecke: Map<string, string>; absender: Name[]; objekte: Name[]; personen: string[]; betreffe: Set<string>; begriffe: Set<string>; titel: Set<string>; zeiten: number[]; nachbarn: Set<string> };
type Lage = { faelle: Fall[]; /** Begriff → Vorgänge (Platz) */ wort: Map<string, number[]>; /** wie viele Vorgänge tragen es? */ haeufig: Map<string, number>; eigen: Set<string>; offen: ReturnType<typeof buildMemoryOpenPoints>; platzR: Map<string, number>; platzD: Map<string, number> };
const zeitVon = (iso: string) => (iso ? new Date(iso).getTime() : Number.NaN);
/** So viele Vorgänge dürfen dasselbe Merkmal tragen, bevor es nichts mehr unterscheidet. */
const SELTEN_NAME = 3, seltenWort = (faelle: number) => Math.max(1, Math.floor(faelle * 0.03));
const JAHR_MS = 365 * 86_400_000;

function lageBauen(input: ContextInput): Lage {
  const platzR = new Map<string, number>(), platzD = new Map<string, number>();
  input.records.forEach((r, i) => { if (!platzR.has(r.id)) platzR.set(r.id, i); }); input.documents.forEach((d, i) => { if (!platzD.has(d.id)) platzD.set(d.id, i); });
  // Der eigene Name, die eigene Anschrift und das eigene Telefon stehen auf jedem Brief: sie zählen nie. Wer als Gegenseite an einem Vorgang hängt, ist nicht „eigen“.
  const gegen = new Set(input.relations.filter((r) => /gegenseite|absender/i.test(r.relationType)).flatMap((r) => [r.fromId, r.toId])), eigen = new Set<string>();
  for (const r of input.records) if (r.recordType === "person" && !gegen.has(r.id)) { const t = [recordLabel(r), ...Object.values(r.data as Record<string, unknown>).flatMap((v) => (Array.isArray(v) ? v : [v])).filter((v): v is string => typeof v === "string")].join(" "); for (const w of normalize(t).split(" ")) if (w.length >= 3) eigen.add(w); for (const p of phoneTokens(t)) eigen.add(p); }
  const fremd = (n: Name | null): n is Name => !!n && !n.w.every((w) => eigen.has(w) || w.length < 3), wort = new Map<string, number[]>(), haeufig = new Map<string, number>(), zaehlen = (k: string) => haeufig.set(k, (haeufig.get(k) || 0) + 1);
  const faelle = input.records.filter((record) => record.recordType === "case").map((caseRecord, platz): Fall => {
    const nachbarn = new Set(relatedIds(caseRecord.id, input.relations)), plaetze = (m: Map<string, number>) => [...nachbarn].map((id) => m.get(id)).filter((x): x is number => x !== undefined).sort((a, b) => a - b);
    const records = plaetze(platzR).map((i) => input.records[i]), documents = plaetze(platzD).map((i) => input.documents[i]), label = recordLabel(caseRecord);
    const text = [recordText(caseRecord), ...records.map(recordText), ...documents.map(documentText)].join(" ");
    const teile = [eintragMerkmale(caseRecord), ...records.filter((r) => r.recordType !== "person" || gegen.has(r.id)).map(eintragMerkmale), ...documents.map(dokumentMerkmale)];
    const f: Fall = { record: caseRecord, text, label, name: alsName(label), nameNormal: normalize(label), telefone: new Set(), beschriftet: new Map(), stuecke: new Map(), absender: [], objekte: [], personen: [], betreffe: new Set(), begriffe: new Set(), titel: new Set(begriffe(label).keys()), zeiten: [], nachbarn };
    const nameDazu = (l: Name[], n: Name | null) => { if (fremd(n) && !l.some((x) => x.w.join() === n.w.join())) l.push(n); };
    for (const t of teile) { for (const n of t.beschriftet) if (!f.beschriftet.has(n.key)) f.beschriftet.set(n.key, n); for (const [k, v] of t.stuecke) f.stuecke.set(k, v); for (const p of t.telefone) if (!eigen.has(p)) f.telefone.add(p); for (const k of t.begriffe.keys()) if (!eigen.has(k)) f.begriffe.add(k); if (t.betreff) f.betreffe.add(t.betreff); nameDazu(f.absender, t.absender); }
    for (const r of records) { if (r.recordType === "organisation" || (r.recordType === "person" && gegen.has(r.id))) nameDazu(f.absender, alsName(recordLabel(r))); if (r.recordType === "object") nameDazu(f.objekte, alsName(recordLabel(r))); if (r.recordType === "person") f.personen.push(normalize(recordLabel(r))); }
    f.zeiten = [sachDatum(caseRecord), ...records.map(sachDatum), ...documents.map((d) => dateValue(d.documentDate))].filter(Boolean).map(zeitVon);
    for (const k of f.begriffe) { const l = wort.get(k); if (l) l.push(platz); else wort.set(k, [platz]); }
    for (const n of [...f.absender, ...f.objekte]) zaehlen(`n:${n.w.join(" ")}`); for (const k of new Set([...f.beschriftet.keys(), ...f.stuecke.keys()])) zaehlen(`k:${k}`); for (const p of f.telefone) zaehlen(`t:${p}`); for (const b of f.betreffe) zaehlen(`b:${b}`);
    return f;
  });
  return { faelle, wort, haeufig, eigen, offen: buildMemoryOpenPoints(input.records), platzR, platzD };
}

function contextHash(source: SourceDescriptor, caseId: string, caseText: string) {
  const compact = normalize(`${source.text}|${source.date}|${caseId}|${caseText}`).slice(0, 480);
  let hash = 2166136261;
  for (let index = 0; index < compact.length; index += 1) {
    hash ^= compact.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `ctx-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

type Quelle = { source: SourceDescriptor; m: Merkmale; /** seltene Begriffe je Vorgang */ worte: Map<number, string[]>; stamm: Map<number, string[]>; zeit: number };
function quelleBauen(source: SourceDescriptor, lage: Lage): Quelle {
  const m = source.merkmale(), worte = new Map<number, string[]>(), stamm = new Map<number, string[]>(), grenze = seltenWort(lage.faelle.length);
  for (const [k, w] of m.begriffe) { const l = lage.wort.get(k); if (!l || l.length > grenze || lage.eigen.has(k) || lage.eigen.has(normalize(w))) continue; for (const p of l) { worte.set(p, [...(worte.get(p) || []), w]); stamm.set(p, [...(stamm.get(p) || []), k]); } }
  return { source, m, worte, stamm, zeit: zeitVon(source.date) };
}
/** Steht der Name im Brief (als Folge seiner Wörter, nicht nur in der Fußzeile)? */
const nenntNamen = (m: Merkmale, n: Name) => n.w.every((w) => m.worte.has(w)) && m.kopf.includes(` ${n.w.join(" ")} `);

function scoreAgainstCase(q: Quelle, fall: Fall, platz: number, lage: Lage) {
  const reasons: string[] = [], leer = { score: 0, confidence: "unklar" as ContextLinkConfidence, reasons, fest: false }, { m } = q;
  let score = 0, strongReasons = 0, /** ein Grund, der genau diesen Vorgang meint, nicht nur denselben Absender */ fest = false;
  const stark = (punkte: number, satz: string, genau: boolean) => { score += punkte; strongReasons += 1; fest ||= genau; reasons.push(satz); }, selten = (k: string, grenze = SELTEN_NAME) => (lage.haeufig.get(k) || 0) <= grenze;

  const nummer = gleicheNummer({ beschriftet: m.beschriftet.filter((n) => selten(`k:${n.key}`)), stuecke: new Map([...m.stuecke].filter(([k]) => fall.beschriftet.has(k) || fall.stuecke.has(k)).filter(([k]) => selten(`k:${k}`))) }, fall);
  if (nummer) stark(75, nummerSatz(nummer), true);
  if (fall.name && fall.titel.size && fall.nameNormal.length >= 5 && m.kopf.includes(` ${fall.nameNormal} `)) stark(70, `Bezeichnung des Vorgangs „${fall.label}“ im Text`, true);
  const telefon = m.telefone.find((p) => fall.telefone.has(p) && !lage.eigen.has(p) && selten(`t:${p}`)); if (telefon) stark(55, `gleiche Telefonnummer ${telefon}`, true);
  if (m.betreff.length >= 10 && fall.betreffe.has(m.betreff) && selten(`b:${m.betreff}`)) stark(50, `gleicher Betreff „${m.betreffText || m.betreff}“`, true);
  const absender = fall.absender.find((n) => selten(`n:${n.w.join(" ")}`) && ((m.absender && gleicheWoerter(m.absender.w, n.w)) || nenntNamen(m, n))); if (absender) stark(48, `gleicher Absender: ${absender.name}`, false);
  const objekt = fall.objekte.find((n) => selten(`n:${n.w.join(" ")}`) && nenntNamen(m, n)); if (objekt) stark(48, `gleiches Objekt: ${objekt.name}`, false);

  const worte = q.worte.get(platz) || [], zitat = worte.slice(0, 3).map((w) => `„${w}“`).join(", ");
  if (worte.length >= 2) { score += worte.length >= 3 ? 55 : 45; fest = true; reasons.push(`seltene Begriffe ${zitat}`); }
  let abstand = Number.POSITIVE_INFINITY; for (const z of fall.zeiten) { const delta = Math.abs(z - q.zeit); if (delta < abstand) abstand = delta; }
  if (worte.length === 1) { // ein einziger seltener Begriff genügt nur, wenn er den Vorgang bezeichnet und die Zeit nicht dagegen spricht
    if ((q.stamm.get(platz) || []).some((k) => fall.titel.has(k)) && !(Number.isFinite(abstand) && abstand > JAHR_MS)) { score += 40; reasons.push(`Begriff ${zitat} aus der Bezeichnung`); } else if (strongReasons) { score += 10; reasons.push(`Begriff ${zitat}`); }
  }
  if (!reasons.length) return leer; // Zeit, Person und Allerweltswörter allein zählen nie
  if (!fest && strongReasons && Number.isFinite(abstand) && abstand > 3 * JAHR_MS) return { ...leer, reasons: [] }; // derselbe Absender, aber Jahre auseinander
  if (fall.personen.some((p) => p.length >= 4 && m.kopf.includes(` ${p} `))) { score += 8; reasons.push("gleiche Person"); }
  if (abstand <= 7 * 86_400_000) { score += 12; reasons.push("zeitliche Nähe"); }
  else if (abstand <= 30 * 86_400_000) { score += 6; reasons.push("naher Zeitraum"); }

  const confidence: ContextLinkConfidence = score >= 100 && strongReasons >= 2 ? "sicher" : score >= 55 ? "wahrscheinlich" : "unklar";
  return { score, confidence, reasons, fest };
}

function sourceFromRecord(record: FamilyRecordUnion): SourceDescriptor | null {
  if (!isMemoryRecord(record)) return null;
  const data = memoryData(record)!;
  return {
    sourceType: "event",
    sourceId: record.id,
    label: data.title,
    text: [data.title, data.originalText, data.followUpAnswer || "", data.lifeArea, data.eventType, ...(data.tags || [])].join(" "),
    date: dateValue(data.eventAt),
    sensitive: data.sensitive,
    merkmale: () => eintragMerkmale(record),
  };
}

function sourceFromDocument(document: ContextDocument): SourceDescriptor {
  const text = documentText(document);
  return { sourceType: "document", sourceId: document.id, label: document.originalName, text, date: dateValue(document.documentDate), sensitive: isSensitiveText(text), merkmale: () => dokumentMerkmale(document) };
}

function proposalsForSource(source: SourceDescriptor, input: ContextInput, lage: Lage = lageBauen(input)): ContextLinkSuggestion[] {
  const q = quelleBauen(source, lage);
  const scored = lage.faelle
    .map((fall, platz) => (fall.nachbarn.has(source.sourceId) ? null : { fall, ...scoreAgainstCase(q, fall, platz, lage) }))
    .filter((item): item is NonNullable<typeof item> => !!item && item.score >= 24)
    .sort((a, b) => b.score - a.score || a.fall.label.localeCompare(b.fall.label, "de"));

  // Nur derselbe Absender oder dasselbe Objekt, und mehrere Vorgänge passen gleich gut: lieber kein Vorschlag als ein geratener.
  if (scored[1] && scored[0].score === scored[1].score && !scored[0].fest && !scored[1].fest) return [];
  return scored.slice(0, 4).flatMap((item, index) => {
    const contextHashValue = contextHash(source, item.fall.record.id, item.fall.text);
    const rejected = (input.decisions || []).some((decision) => decision.sourceType === source.sourceType && decision.sourceId === source.sourceId && decision.caseId === item.fall.record.id); // abgelehnt ist abgelehnt, auch wenn sich seitdem etwas an der Notiz geändert hat
    if (rejected) return [];
    const closeCompetitor = index === 0 && scored[1] && Math.abs(item.score - scored[1].score) <= 10;
    const confidence: ContextLinkConfidence = closeCompetitor ? "unklar" : item.confidence;
    const linkedIds = item.fall.nachbarn, plaetze = (m: Map<string, number>) => [...linkedIds].map((id) => m.get(id)).filter((x): x is number => x !== undefined).sort((a, b) => a - b);
    const relatedMemoryIds = plaetze(lage.platzR).map((i) => input.records[i]).filter(isMemoryRecord).map((record) => record.id);
    const relatedDocumentIds = plaetze(lage.platzD).map((i) => input.documents[i].id);
    const openPointEventIds = matchingOpenPointEventIds(source.text, lage.offen, linkedIds);
    return [{
      id: `${source.sourceType}:${source.sourceId}:${item.fall.record.id}`,
      sourceType: source.sourceType,
      sourceId: source.sourceId,
      sourceLabel: source.label,
      caseId: item.fall.record.id,
      caseLabel: item.fall.label,
      confidence,
      score: item.score,
      reasons: item.reasons,
      contextHash: contextHashValue,
      relatedMemoryIds,
      relatedDocumentIds,
      openPointEventIds,
      sensitive: source.sensitive || isSensitiveText(item.fall.text),
      requiresConfirmation: true as const,
    }];
  });
}

const alleQuellen = (input: ContextInput): SourceDescriptor[] => [
  ...input.documents.map(sourceFromDocument),
  ...input.records.map(sourceFromRecord).filter((source): source is SourceDescriptor => !!source),
];
const nachPunkten = (a: ContextLinkSuggestion, b: ContextLinkSuggestion) => b.score - a.score || a.sourceLabel.localeCompare(b.sourceLabel, "de");

export function buildContextLinkSuggestions(input: ContextInput): ContextLinkSuggestion[] {
  const lage = lageBauen(input);
  return alleQuellen(input).flatMap((source) => proposalsForSource(source, input, lage)).sort(nachPunkten);
}

/** Dasselbe Ergebnis in kleinen Stücken: nach `stueckMs` gibt die Rechnung den Bildschirm frei (`pause`). Abgebrochen → null. */
export async function zusammenhaengeInStuecken(input: ContextInput, pause: () => Promise<void>, abgebrochen: () => boolean, stueckMs = 12): Promise<ContextLinkSuggestion[] | null> {
  await pause(); if (abgebrochen()) return null;
  const aus: ContextLinkSuggestion[] = []; let seit = performance.now();
  for (const d of input.documents) { if (performance.now() - seit > stueckMs) { await pause(); if (abgebrochen()) return null; seit = performance.now(); } dokumentMerkmale(d); } // danach ist die Lage schnell gebaut
  await pause(); if (abgebrochen()) return null; const lage = lageBauen(input); await pause(); if (abgebrochen()) return null; seit = performance.now();
  for (const source of alleQuellen(input)) {
    if (performance.now() - seit > stueckMs) { await pause(); if (abgebrochen()) return null; seit = performance.now(); }
    aus.push(...proposalsForSource(source, input, lage));
  }
  await pause(); return abgebrochen() ? null : aus.sort(nachPunkten);
}

export function suggestIncomingDocumentContext(input: ContextInput & { fileName: string; notes?: string; date?: string; /** gelesener Text */ text?: string; absender?: string | null }) {
  const source: SourceDescriptor = { sourceType: "document", sourceId: `incoming-document:${normalize(input.fileName)}`, label: input.fileName, text: `${input.fileName} ${input.notes || ""}`, date: dateValue(input.date), sensitive: isSensitiveText(`${input.fileName} ${input.notes || ""}`), merkmale: () => merkmaleBauen({ titel: input.fileName, notiz: input.notes || "", text: input.text || "", absender: input.absender }) };
  return proposalsForSource(source, input);
}

export function suggestIncomingMemoryContext(input: ContextInput & { text: string; eventAt?: string }) {
  const source: SourceDescriptor = { sourceType: "event", sourceId: `incoming-event:${normalize(input.text).slice(0, 80)}`, label: input.text.slice(0, 90) || "Neue Erinnerung", text: input.text, date: dateValue(input.eventAt), sensitive: isSensitiveText(input.text), merkmale: () => ({ ...merkmaleBauen({ titel: "", notiz: "", text: input.text }), begriffe: begriffe(input.text), telefone: phoneTokens(input.text) }) };
  return proposalsForSource(source, input);
}

export function buildCaseTimeline(caseId: string, input: ContextInput): CaseTimelineItem[] {
  const linked = connectedFamilyIds(caseId, input.relations, 3);
  const records = input.records.filter((record) => linked.has(record.id) && ["event", "task", "deadline"].includes(record.recordType));
  const documents = input.documents.filter((document) => linked.has(document.id));
  const recordItems = records.flatMap<CaseTimelineItem>((record) => {
    const memory = memoryData(record);
    const type: CaseTimelineItem["type"] = record.recordType === "task" ? "Aufgabe" : record.recordType === "deadline" ? "Frist" : memory?.eventType === "Termin" ? "Termin" : "Memory";
    const sensitive = memory?.sensitive || isSensitiveText(recordText(record));
    const base: CaseTimelineItem = { id: record.id, sourceId: record.id, type, title: sensitive ? "Gesundheitseintrag" : recordLabel(record), at: zeitpunktVon(record), ...(ohneUhrzeit(record) ? { nurTag: true } : {}), recordType: record.recordType, sensitive };
    const media = memory?.media.map((item) => ({ id: `${record.id}:${item.id}`, sourceId: record.id, type: "Foto" as const, title: sensitive ? "Geschütztes Medium" : item.name, at: dateValue(memory.eventAt), recordType: "event" as const, sensitive })) || [];
    return [base, ...media];
  });
  // 2.28.124 (Klaus: Vorgangschronologie zeigte „Geschütztes Dokument“ mit der Uhrzeit des Ablegens): seit 2.28.86 keine Abdeckung in der
  // App – der echte Titel; als Datum nur das Briefdatum (ohne Briefdatum „Ohne Datum“, ans Ende), nie die Ablagezeit. Gegenprobe `__chronologieAlt`.
  const alt = !!(globalThis as { __chronologieAlt?: boolean }).__chronologieAlt;
  const documentItems: CaseTimelineItem[] = documents.map((document) => alt
    ? { id: document.id, sourceId: document.id, type: "Dokument", title: isSensitiveText(documentText(document)) ? "Geschütztes Dokument" : document.originalName, at: documentDate(document), recordType: "document", sensitive: isSensitiveText(documentText(document)) }
    : { id: document.id, sourceId: document.id, type: "Dokument", title: document.originalName, at: dateValue(document.documentDate), recordType: "document", sensitive: false });
  return [...recordItems, ...documentItems].sort((a, b) => (a.at || "9999").localeCompare(b.at || "9999") || a.title.localeCompare(b.title, "de"));
}

export function buildCaseOpenSummary(caseId: string, input: ContextInput) {
  const linked = connectedFamilyIds(caseId, input.relations, 3);
  const openMemory = buildMemoryOpenPoints(input.records).filter((point) => linked.has(point.eventId));
  const tasks = input.records.filter((record) => linked.has(record.id) && record.recordType === "task" && !["erledigt", "zurückgestellt"].includes(record.status));
  const deadlines = input.records.filter((record) => linked.has(record.id) && record.recordType === "deadline" && !["erledigt", "zurückgestellt"].includes(record.status));
  // U3 (2.28.39): die offenen Punkte selbst, damit „5 Aufgaben“ eine Liste zeigt statt nur die Zahl zu wiederholen.
  const eintraege = [
    ...openMemory.map((point) => ({ id: point.eventId, art: "memory" as const, titel: point.title, geschuetzt: point.sensitive })),
    ...tasks.map((record) => ({ id: record.id, art: "task" as const, titel: recordLabel(record), geschuetzt: isSensitiveText(recordText(record)) })),
    ...deadlines.map((record) => ({ id: record.id, art: "deadline" as const, titel: recordLabel(record), geschuetzt: isSensitiveText(recordText(record)) })),
  ];
  return { memoryQuestions: openMemory.length, tasks: tasks.length, deadlines: deadlines.length, total: openMemory.length + tasks.length + deadlines.length, eintraege };
}

export function buildRelatedContext(sourceId: string, input: ContextInput) {
  const direct = relatedIds(sourceId, input.relations);
  const recordMap = new Map(input.records.map((record) => [record.id, record]));
  const documentMap = new Map(input.documents.map((document) => [document.id, document]));
  return direct.flatMap((id) => {
    const record = recordMap.get(id);
    if (record) return [{ id, type: record.recordType, label: recordLabel(record), sensitive: isMemoryRecord(record) ? !!memoryData(record)?.sensitive : isSensitiveText(recordText(record)) }];
    const document = documentMap.get(id);
    if (document) return [{ id, type: "document" as const, label: document.originalName, sensitive: isSensitiveText(documentText(document)) }];
    return [];
  });
}

export function runContextLinkingSelfTests() {
  const now = "2026-10-13T10:00:00Z";
  const caseA: FamilyRecordUnion = { id: "VORG-000001", recordType: "case", createdAt: now, updatedAt: now, status: "offen", source: "Test", notes: null, data: { title: "Wandleuchte / Elektroarbeiten", caseType: "Reparatur" } };
  const caseB: FamilyRecordUnion = { id: "VORG-000002", recordType: "case", createdAt: now, updatedAt: now, status: "offen", source: "Test", notes: null, data: { title: "Küchenlicht / Elektroarbeiten", caseType: "Reparatur" } };
  const organisation: FamilyRecordUnion = { id: "ORG-000001", recordType: "organisation", createdAt: now, updatedAt: now, status: "aktiv", source: "Test", notes: "Telefon 040 12345678", data: { name: "Elektro Funkel" } };
  const memory: FamilyRecordUnion = { id: "EVENT-000001", recordType: "event", createdAt: "2026-10-08T10:00:00Z", updatedAt: "2026-10-08T10:00:00Z", status: "offen", source: "Memory", notes: null, data: { title: "Elektriker vereinbart Termin für Wandleuchte", eventAt: "2026-10-08T10:00:00Z", memoryVersion: 1, captureType: "text", originalText: "Elektro Funkel 040 12345678 vereinbart einen Termin für die Wandleuchte.", lifeArea: "Haus & Wohnung", eventType: "Telefonat", sensitive: false, confidence: "bestätigt", statements: [], openPoint: { question: "Ist die Rechnung inzwischen eingegangen?", reason: "Rechnung noch ausstehend", status: "offen" }, tags: ["offen"], media: [{ id: "M-1", name: "Montagezustand.jpg", mimeType: "image/jpeg", sizeBytes: 10, kind: "foto", role: "nachher", order: 0, storedPath: "lokal" }], assistantSummary: "Termin vereinbart" } } as FamilyRecordUnion;
  const partial: FamilyRecordUnion = { id: "EVENT-000002", recordType: "event", createdAt: "2026-10-10T10:00:00Z", updatedAt: "2026-10-10T10:00:00Z", status: "offen", source: "Memory", notes: null, data: { title: "Elektriker war da", eventAt: "2026-10-10T10:00:00Z", memoryVersion: 1, captureType: "text", originalText: "Elektro Funkel war da, eine Lampe funktioniert weiterhin nicht.", lifeArea: "Haus & Wohnung", eventType: "Handwerkerbesuch", sensitive: false, confidence: "bestätigt", statements: [], openPoint: { question: "Ist die Reparatur vollständig abgeschlossen?", reason: "Lampe funktioniert weiterhin nicht", status: "teilweise_erledigt" }, tags: ["offen"], media: [], assistantSummary: "Teilweise erledigt" } } as FamilyRecordUnion;
  const document: ContextDocument = { id: "DOC-000001", originalName: "Rechnung Elektro Funkel Wandleuchte.pdf", category: "Haus & Wohnung", documentDate: "2026-10-13", notes: "Telefon 040 12345678" };
  const baseRelations: FamilyRelation[] = [
    { id: "REL-1", fromType: "event", fromId: memory.id, toType: "case", toId: caseA.id, relationType: "ergänzt Chronologie", createdAt: now, source: "Test", notes: null },
    { id: "REL-2", fromType: "event", fromId: partial.id, toType: "case", toId: caseA.id, relationType: "ergänzt Chronologie", createdAt: now, source: "Test", notes: null },
    { id: "REL-3", fromType: "organisation", fromId: organisation.id, toType: "case", toId: caseA.id, relationType: "beteiligt", createdAt: now, source: "Test", notes: null },
  ];
  const input = { documents: [document], records: [caseA, organisation, memory, partial], relations: baseRelations };
  const documentSuggestion = buildContextLinkSuggestions(input).find((item) => item.sourceId === document.id);
  const memoryAfterDocument = suggestIncomingMemoryContext({ ...input, text: "Der Handwerker war heute wegen der Wandleuchte da.", eventAt: "2026-10-10" })[0];
  const ambiguous = suggestIncomingMemoryContext({ documents: [], records: [caseA, caseB], relations: [], text: "Der Elektriker war da.", eventAt: now });
  const openSummary = buildCaseOpenSummary(caseA.id, input);
  const timeline = buildCaseTimeline(caseA.id, { ...input, relations: [...baseRelations, { id: "REL-4", fromType: "document", fromId: document.id, toType: "case", toId: caseA.id, relationType: "gehört zu", createdAt: now, source: "Test", notes: null }] });
  const rejected = buildContextLinkSuggestions({ ...input, decisions: documentSuggestion ? [{ id: "DEC-1", sourceType: "document", sourceId: document.id, caseId: caseA.id, decision: "nicht_verknuepfen", contextHash: documentSuggestion.contextHash, decidedAt: now }] : [] });
  return [
    { id: "context-memory-before-document", label: "Memory vor Dokument", passed: documentSuggestion?.caseId === caseA.id && documentSuggestion.relatedMemoryIds.includes(memory.id), summary: "Eine spätere Rechnung schlägt den vorhandenen Memory-Vorgang vor." },
    { id: "context-document-before-memory", label: "Dokument vor Memory", passed: memoryAfterDocument?.caseId === caseA.id, summary: "Ein späteres Memory erkennt den bereits dokumentierten Vorgang." },
    { id: "context-ambiguous", label: "Falscher Zusammenhang", passed: ambiguous.length === 0 || ambiguous[0].confidence === "unklar", summary: "Zeitliche oder allgemeine Nähe allein führt nicht zu einer automatischen Zuordnung." },
    { id: "context-open-point", label: "Offene Memory-Frage", passed: !!documentSuggestion?.openPointEventIds.includes(memory.id), summary: "Eine passende Rechnung kann die Klärung eines offenen Memory-Punkts vorschlagen." },
    { id: "context-partial", label: "Teilweise erledigt", passed: openSummary.memoryQuestions === 2 && memoryData(partial)?.openPoint?.status === "teilweise_erledigt", summary: "Rechnung und Besuch schließen einen teilweise offenen Vorgang nicht automatisch." },
    { id: "context-unlink", label: "Verbindung lösen", passed: rejected.every((item) => item.sourceId !== document.id || item.caseId !== caseA.id), summary: "Eine ausdrücklich abgelehnte Verbindung wird bei unverändertem Kontext nicht erneut vorgeschlagen." },
    { id: "context-timeline", label: "Gemeinsamer Verlauf", passed: timeline.some((item) => item.type === "Dokument") && timeline.filter((item) => item.type === "Memory").length === 2 && timeline.some((item) => item.type === "Foto"), summary: "Dokumente, Memories und Fotos bleiben getrennte Datensätze und erscheinen gemeinsam chronologisch." },
  ];
}
