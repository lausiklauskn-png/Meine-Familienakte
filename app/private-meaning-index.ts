import { workspaceName } from "../lib/demo-workspace.ts";
import { bedeutungRang, naechste, type RangAbschnitt } from "../lib/bedeutung-rang.ts";
// Private, rebuildable search data. This module has no network or Mycel access.
export type MeaningModel = { id: string; revision: string; dim: number };
/** `stand` + `laden` (2.28.144): der Text wird nur gelesen, wenn sich die Unterlage geändert hat oder ein Abschnitt fehlt – vorher las jeder Lauf und jede Suche alle Dateien.
 *  `bereich`: naheliegende Bereiche rechnen zuerst. */
export type MeaningDocument = { id: string; text: string; bereich?: string } | { id: string; stand: string; laden: () => Promise<string>; bereich?: string };
type Section = { id: string; textHash: string; key: string; nr: number };
type Merk = Record<string, { stand: string; textHash: string; n: number; limited: boolean }>;
type VectorRow = { key: string; scope: string; id: string; textHash: string; model: MeaningModel; vector: Float32Array };
type Generation = { scope: string; model: MeaningModel; signature: string; rows: Array<Omit<Section, "nr">>; documents: number; limited: string[] };
export type MeaningHit = { id: string; score: number };
const DB = "FamilienakteBedeutung1";
const digest = async (text: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map(x => x.toString(16).padStart(2, "0")).join("");
const sameModel = (a: MeaningModel, b: MeaningModel) => Boolean(a && b && a.id === b.id && a.revision === b.revision && a.dim === b.dim);
const modelKey = (model: MeaningModel) => {
  if (!/^[A-Za-z0-9._/-]{1,150}$/.test(model.id) || !/^[a-f0-9]{40}$/.test(model.revision) || ![384, 768, 1024].includes(model.dim)) throw Error("INDEX_MODEL_INVALID");
  return [model.id, model.revision, model.dim];
};
function checkScope(scope: string) { if (!scope || scope.length > 160) throw Error("INDEX_SCOPE_INVALID"); }
function vectorValid(vector: unknown, dim: number): vector is Float32Array {
  if (!(vector instanceof Float32Array) || vector.length !== dim) return false;
  let norm = 0; for (const n of vector) { if (!Number.isFinite(n)) return false; norm += n * n; }
  return norm > 0 && Number.isFinite(norm);
}

// e5 has a bounded context. Long texts retain their beginning and end; the caller
// receives the affected document IDs and must identify the partial coverage.
// 2.28.122 (HS4: „Bedeutungs-Index aus allen Seiten“): bis 240 Abschnitte je Dokument (≈ 330.000 Zeichen, also auch ein voller Text von
// 100 Seiten ganz); vorher 60 (≈ 84.000). Darüber bleiben Anfang und Ende, dazwischen gleichmäßig verteilt.
export const MEANING_SECTIONS_MAX = 240;
export function meaningSections(text: string) {
  const normalized = text.normalize("NFC").replace(/\s+/g, " ").trim();
  if (!normalized) return { texts: [] as string[], limited: false };
  const count = Math.max(1, Math.ceil((normalized.length - 200) / 1400)), max = MEANING_SECTIONS_MAX;
  const selected = Math.min(max, count), starts = Array.from({ length: selected }, (_, i) => count <= max ? i * 1400 : Math.round(i * (normalized.length - 1600) / (selected - 1)));
  return { texts: starts.map(start => normalized.slice(start, start + 1600)), limited: count > max };
}
const merkSchluessel = (scope: string) => "stand|" + scope;
/** Was von den Unterlagen gemerkt ist: nur Prüfwerte und Zahl der Abschnitte, nie Text. */
async function merkLesen(scope: string): Promise<Merk> { return ((await get<unknown>("active", merkSchluessel(scope))) as { merk?: Merk } | undefined)?.merk || {}; }
const merkSchreiben = (scope: string, merk: Merk) => put("active", { scope: merkSchluessel(scope), merk } as unknown as Generation);
type Plan = { scope: string; model: MeaningModel; signature: string; sections: Section[]; documents: number; limited: string[]; text: (id: string) => Promise<string[]>; bereich: Map<string, string> };
async function corpus(scope: string, model: MeaningModel, documents: MeaningDocument[], gelesen?: (n: number, von: number) => void, check?: () => void): Promise<Plan> {
  checkScope(scope); const mk = modelKey(model), ids = new Set<string>(), sections: Section[] = [], limited: string[] = [], texts: Array<[string, string]> = [];
  const faul = documents.some((d) => "stand" in d), alt = faul ? await merkLesen(scope) : {}, merk: Merk = {}, da = new Map(documents.map((d) => [d.id, d])), bereich = new Map<string, string>();
  let neu = 0; const offen = faul ? documents.filter((d) => "stand" in d && alt[d.id]?.stand !== d.stand).length : 0;
  let zuletzt: { id: string; texte: string[] } | null = null;
  for (const document of [...documents].sort((a, b) => a.id.localeCompare(b.id))) {
    if (!document.id || document.id.length > 160 || ids.has(document.id) || !("stand" in document) && typeof document.text !== "string") throw Error("INDEX_DOCUMENT_INVALID");
    ids.add(document.id); if (document.bereich) bereich.set(document.id, document.bereich);
    let textHash: string, n: number, lang: boolean; const m = "stand" in document ? alt[document.id] : undefined;
    if (m && "stand" in document && m.stand === document.stand) ({ textHash, n, limited: lang } = m);
    else {
      const text = "stand" in document ? await document.laden() : document.text; check?.(); textHash = await digest(text); const split = meaningSections(text); n = split.texts.length; lang = split.limited;
      if ("stand" in document) { gelesen?.(++neu, offen); }
    }
    if ("stand" in document) { merk[document.id] = { stand: document.stand, textHash, n, limited: lang }; if (neu && neu % 25 === 0 && m?.stand !== document.stand) await merkSchreiben(scope, { ...alt, ...merk }); }
    texts.push([document.id, textHash]); if (lang) limited.push(document.id);
    for (let i = 0; i < n; i++) sections.push({ id: document.id, textHash, key: await digest(JSON.stringify([scope, mk, document.id, textHash, i])), nr: i });
  }
  if (faul && (neu || Object.keys(alt).length !== Object.keys(merk).length)) await merkSchreiben(scope, merk);
  const signature = await digest(JSON.stringify([scope, mk, texts, sections.map(({ key }) => key)]));
  const text = async (id: string) => { if (zuletzt?.id === id) return zuletzt.texte; const d = da.get(id)!, t = "stand" in d ? await d.laden() : d.text;
    if ("stand" in d && await digest(t) !== merk[id]?.textHash) { const rest = { ...merk }; delete rest[id]; await merkSchreiben(scope, rest); throw Error("INDEX_TEXT_CHANGED"); }
    zuletzt = { id, texte: meaningSections(t).texts }; return zuletzt.texte; };
  return { scope, model: { ...model }, signature, sections, documents: ids.size, limited, text, bereich };
}
let opened: Promise<IDBDatabase> | null = null;
function database() {
  if (!opened) opened = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(workspaceName(DB), 1);
    request.onupgradeneeded = () => { request.result.createObjectStore("vectors", { keyPath: "key" }); request.result.createObjectStore("active", { keyPath: "scope" }); };
    request.onerror = () => { opened = null; reject(request.error); };
    request.onblocked = () => { opened = null; reject(Error("INDEX_DATABASE_BLOCKED")); };
    request.onsuccess = () => { const db = request.result; db.onversionchange = () => { db.close(); opened = null; }; resolve(db); };
  });
  return opened;
}
async function get<T>(table: "vectors" | "active", key: string): Promise<T | undefined> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(table, "readonly"), request = tx.objectStore(table).get(key); let value: T | undefined;
    request.onsuccess = () => { value = request.result as T | undefined; };
    tx.oncomplete = () => resolve(value); tx.onabort = () => reject(tx.error || Error("INDEX_READ_ABORTED")); tx.onerror = () => {};
  });
}
async function put(table: "vectors" | "active", value: VectorRow | Generation) {
  const db = await database();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(table, "readwrite"); tx.objectStore(table).put(value);
    tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error || Error("INDEX_WRITE_ABORTED")); tx.onerror = () => {};
  });
}
function rowValid(row: VectorRow | undefined, section: Omit<Section, "nr">, generation: Pick<Generation, "scope" | "model">): row is VectorRow {
  return Boolean(row && row.key === section.key && row.scope === generation.scope && row.id === section.id && row.textHash === section.textHash
    && sameModel(row.model, generation.model) && vectorValid(row.vector, generation.model.dim));
}
async function alleZeilen(scope: string): Promise<VectorRow[]> {
  const db = await database();
  return new Promise((resolve, reject) => { const tx = db.transaction("vectors", "readonly"), r = tx.objectStore("vectors").getAll(); tx.oncomplete = () => resolve((r.result as VectorRow[]).filter((x) => x?.scope === scope)); tx.onabort = () => reject(tx.error || Error("INDEX_READ_ABORTED")); });
}
/** Schlüssel der brauchbaren Vektoren einer Akte (beschädigte zählen nicht, sie werden neu gerechnet). */
const schluesselDa = async (scope: string) => new Set((await alleZeilen(scope)).filter((r) => r.model && r.textHash && vectorValid(r.vector, r.model.dim)).map((r) => r.key));
/** Nach einem fertigen Lauf: überholte Vektoren desselben Modells (alter Text, gelöschte Unterlage) entfernen. */
async function altesWeg(g: Generation, gebraucht: ReadonlyArray<{ key: string }>) {
  const gueltig = new Set(gebraucht.map((r) => r.key)), db = await database(), weg = (await alleZeilen(g.scope)).filter((r) => sameModel(r.model, g.model) && !gueltig.has(r.key)); if (!weg.length) return;
  await new Promise<void>((resolve, reject) => { const tx = db.transaction("vectors", "readwrite"); for (const r of weg) tx.objectStore("vectors").delete(r.key); tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error); }); ram = null;
}
/** 2.28.144: Vektoren der offenen Akte im Arbeitsspeicher – die zweite Frage liest nichts mehr von der Platte. */
type Ram = { scope: string; model: MeaningModel; zeilen: Map<string, { id: string; v: Float32Array; h: string }> };
let ram: Ram | null = null;
function ramDazu(row: VectorRow) { if (ram && ram.scope === row.scope && sameModel(ram.model, row.model)) ram.zeilen.set(row.key, { id: row.id, v: row.vector, h: row.textHash }); }
async function ramLaden(scope: string, model: MeaningModel | null): Promise<Ram | null> {
  if (ram && ram.scope === scope && (!model || sameModel(ram.model, model))) return ram;
  const zeilen = (await alleZeilen(scope)).filter((r) => r.model && vectorValid(r.vector, r.model.dim)); if (!zeilen.length) return null;
  const aktiv = model || (await get<Generation>("active", scope))?.model || null, je = new Map<string, number>(); for (const r of zeilen) je.set(JSON.stringify(modelKey(r.model)), (je.get(JSON.stringify(modelKey(r.model))) || 0) + 1);
  const meist = [...je].sort((a, b) => b[1] - a[1])[0][0], m = aktiv && zeilen.some((r) => sameModel(r.model, aktiv)) ? aktiv : zeilen.find((r) => JSON.stringify(modelKey(r.model)) === meist)!.model;
  ram = { scope, model: m, zeilen: new Map(zeilen.filter((r) => sameModel(r.model, m)).map((r) => [r.key, { id: r.id, v: r.vector, h: r.textHash }])) }; return ram;
}
export type SchnellTreffer = { id: string; naehe: number };
let frageMerk: { schluessel: string; v: Float32Array } | null = null;
/** 2.28.144: Suche nur über schon gerechnete Vektoren, auch mitten im Aufbau. Kein Text, keine Datei – die Wörter sucht die Wortsuche. null = noch nichts gerechnet.
 *  2.28.145: `unterlagen` von `soll` sind mit ihrem heutigen Text ganz gerechnet – fehlt etwas, sagt die Oberfläche „n von m“ und nie „fertig“. */
export async function schnellSuchen(o: { scope: string; frage: string; model?: MeaningModel | null; gueltig: (id: string) => boolean; embed: (text: string, model: MeaningModel) => Promise<Float32Array>; max?: number }): Promise<{ treffer: SchnellTreffer[]; unterlagen: number; soll: number; abschnitte: number } | null> {
  checkScope(o.scope); const r = await ramLaden(o.scope, o.model || null); if (!o.frage.trim()) return null;
  const merk = Object.entries(await merkLesen(o.scope)).filter(([id, m]) => m.n > 0 && o.gueltig(id)), je = new Map<string, number>(); for (const z of r?.zeilen.values() || []) je.set(`${z.id}|${z.h}`, (je.get(`${z.id}|${z.h}`) || 0) + 1);
  const ganz = merk.filter(([id, m]) => (je.get(`${id}|${m.textHash}`) || 0) >= m.n).length;
  if (!r) return merk.length ? { treffer: [], unterlagen: 0, soll: merk.length, abschnitte: 0 } : null;
  const schluessel = JSON.stringify([modelKey(r.model), o.frage.trim()]);
  if (frageMerk?.schluessel !== schluessel) { const v = await o.embed("query: " + o.frage.trim(), r.model); if (!vectorValid(v, r.model.dim)) throw Error("INDEX_QUERY_INVALID"); frageMerk = { schluessel, v }; }
  const zeilen = [...r.zeilen.values()].filter((z) => o.gueltig(z.id)); return { treffer: naechste(frageMerk.v, zeilen, o.max), ...(merk.length ? { unterlagen: ganz, soll: merk.length } : { unterlagen: new Set(zeilen.map((z) => z.id)).size, soll: new Set(zeilen.map((z) => z.id)).size }), abschnitte: zeilen.length };
}
/** So viele Unterlagen hintereinander dürfen scheitern, dann liegt es am Modell: der Rest wird nicht erst versucht. */
const AUSFALL_REIHE = 5;
let tail: Promise<unknown> = Promise.resolve();
function exclusive<T>(work: () => Promise<T>) {
  const locked = async (): Promise<T> => navigator.locks ? await navigator.locks.request("familienakte-private-meaning", { mode: "exclusive" }, work) : await work();
  const run = tail.then(locked, locked); tail = run.catch(() => {}); return run;
}
export async function buildMeaningIndex(options: {
  scope: string; model: MeaningModel; read: () => Promise<MeaningDocument[]>; currentScope: () => string | null;
  embed: (text: string, model: MeaningModel) => Promise<Float32Array>; signal?: AbortSignal;
  progress?: (done: number, total: number, dokument?: { nr: number; von: number }) => void;
  /** 2.28.122: Rechenzeit je neu berechnetem Abschnitt (Lernbericht) */
  gemessen?: (ms: number) => void;
  /** 2.28.144: Unterlagen, deren Text dafür gelesen werden muss */
  gelesen?: (n: number, von: number) => void;
  /** naheliegende Bereiche zuerst; wird vor jedem Abschnitt neu gefragt (die letzte Suchfrage bestimmt sie) */
  vorrang?: () => readonly string[];
  /** Vor jedem Abschnitt, der gerechnet wird (z. B. warten, solange getippt wird) */
  vorher?: () => Promise<void>;
  /** Einmal, wenn feststeht, wie viele Abschnitte fehlen (0 = alles da, es wird nichts gerechnet) */
  fehlen?: (n: number, von: number) => void;
}) {
  const build = async () => {
    const check = () => { options.signal?.throwIfAborted(); if (options.currentScope() !== options.scope) throw Error("INDEX_SCOPE_CHANGED"); };
    check(); const plan = await corpus(options.scope, options.model, await options.read(), options.gelesen, check); check();
    let done = 0, nr = 0, reihe = 0; const ausgefallen = new Set<string>();
    // Erst nachsehen, was fehlt; dann die fehlenden rechnen – naheliegende Bereiche zuerst, innerhalb Unterlage für Unterlage.
    const vorhanden = await schluesselDa(plan.scope), fehlt = plan.sections.filter((x) => !vorhanden.has(x.key)), dokNr = new Set<string>(plan.sections.filter((x) => vorhanden.has(x.key)).map((x) => x.id));
    const doks = new Set(plan.sections.map((x) => x.id)).size; for (const x of fehlt) dokNr.delete(x.id);
    done = plan.sections.length - fehlt.length; nr = dokNr.size; options.fehlen?.(fehlt.length, plan.sections.length); if (done && !fehlt.length) options.progress?.(done, plan.sections.length, { nr, von: doks });
    const jeDok = new Map<string, Section[]>(); for (const x of fehlt) jeDok.set(x.id, [...(jeDok.get(x.id) || []), x]);
    const naechstes = () => { const v = options.vorrang?.() || []; let best: string | null = null, rang = Infinity; for (const id of jeDok.keys()) { const b = plan.bereich.get(id), i = b ? v.indexOf(b) : -1, x = i < 0 ? v.length : i; if (x < rang) { best = id; rang = x; if (!x) break; } } return best; };
    for (let id = naechstes(); id; id = naechstes()) {
      nr++; const teile = jeDok.get(id)!; jeDok.delete(id);
      for (const section of teile) {
        check(); await options.vorher?.(); check(); const text = (await plan.text(id))[section.nr]; check();
        const t0 = performance.now(); let vector: Float32Array;
        // 2.28.145: scheitert eine Unterlage, geht es mit der nächsten weiter; sie bleibt offen und zählt nie als gelesen.
        try { vector = await options.embed("passage: " + text, plan.model); if (!vectorValid(vector, plan.model.dim)) throw Error("INDEX_VECTOR_INVALID"); }
        catch (e) { check(); if ((e instanceof DOMException && e.name === "AbortError") || /INDEX_VECTOR_INVALID|MODEL_(?:IDENTITY|NOT_INSTALLED|NATIVE)/.test(String(e))) throw e; /* falsches oder fehlendes Modell: nicht die Unterlage */ ausgefallen.add(id); if (++reihe >= AUSFALL_REIHE) { for (const x of jeDok.keys()) ausgefallen.add(x); jeDok.clear(); } break; }
        reihe = 0; options.gemessen?.(performance.now() - t0); check();
        const row = { key: section.key, scope: plan.scope, id: section.id, textHash: section.textHash, model: plan.model, vector };
        await put("vectors", row); check();
        if (!rowValid(await get<VectorRow>("vectors", section.key), section, plan)) throw Error("INDEX_VERIFY_FAILED");
        ramDazu(row); options.progress?.(++done, plan.sections.length, { nr, von: doks });
      }
    }
    // The previous active generation survives cancellation, model failure, a full
    // disk and a changed corpus. Only this final committed pointer switches it.
    const latest = await corpus(options.scope, options.model, await options.read(), undefined, check); check();
    if (latest.signature !== plan.signature) throw Error("INDEX_TEXT_CHANGED");
    const gelesen = { documents: plan.documents, sections: plan.sections.filter((x) => !ausgefallen.has(x.id)).length, limited: plan.limited, fehlend: ausgefallen.size };
    // Mit Lücken löst ein Lauf nie einen Index eines anderen Modells ab, und ein leerer gilt nie als Index.
    if (ausgefallen.size) { const vorher = await get<Generation>("active", options.scope); if (!gelesen.sections || (vorher && !sameModel(vorher.model, plan.model))) return gelesen; }
    const generation: Generation = { scope: plan.scope, model: plan.model, signature: plan.signature,
      rows: plan.sections.filter((x) => !ausgefallen.has(x.id)).map(({ id, key, textHash }) => ({ id, key, textHash })), documents: plan.documents, limited: plan.limited };
    const db = await database(); check();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(["vectors", "active"], "readwrite"), rows = tx.objectStore("vectors");
      const abort = () => { try { tx.abort(); } catch { /* A completed commit remains valid. */ } };
      const cleanup = () => options.signal?.removeEventListener("abort", abort);
      options.signal?.addEventListener("abort", abort, { once: true });
      for (const section of generation.rows) {
        const r = rows.get(section.key); r.onsuccess = () => { if (options.signal?.aborted || options.currentScope() !== options.scope || !rowValid(r.result, section, generation)) tx.abort(); };
      }
      const activation = tx.objectStore("active").put(generation);
      activation.onsuccess = () => { if (options.signal?.aborted || options.currentScope() !== options.scope) abort(); };
      tx.oncomplete = () => { cleanup(); resolve(); }; tx.onabort = () => { cleanup(); reject(tx.error || Error("INDEX_ACTIVATION_ABORTED")); }; tx.onerror = () => {};
    });
    // Once committed, a later cancellation must not report that the old index
    // survived. The new generation is already valid and durably active.
    await altesWeg(generation, plan.sections).catch(() => undefined);
    return gelesen;
  };
  return exclusive(build);
}
export const activeMeaningModel = async (scope: string) => { checkScope(scope); return (await get<Generation>("active", scope))?.model || null; };
export async function searchMeaningIndex(options: {
  scope: string; documents: MeaningDocument[]; query: string; currentScope: () => string | null;
  embed: (text: string, model: MeaningModel) => Promise<Float32Array>;
}) {
  checkScope(options.scope); if (!options.query.trim()) return { hits: [] as MeaningHit[], indexed: 0, total: options.documents.length, model: null, limited: [] as string[] };
  const check = () => { if (options.currentScope() !== options.scope) throw Error("INDEX_SCOPE_CHANGED"); };
  check(); const active = await get<Generation>("active", options.scope); check();
  if (!active) return { hits: [] as MeaningHit[], indexed: 0, total: options.documents.length, model: null, limited: [] as string[] };
  if (active.scope !== options.scope) throw Error("INDEX_SCOPE_INVALID"); modelKey(active.model);
  const current = await corpus(options.scope, active.model, options.documents), valid = new Map<string, Section & { text: string }>(); for (const section of current.sections) valid.set(section.key, { ...section, text: (await current.text(section.id))[section.nr] });
  const query = await options.embed("query: " + options.query.trim(), active.model); check();
  if (!vectorValid(query, active.model.dim)) throw Error("INDEX_QUERY_INVALID");
  // Rangfolge wie die Private Akte (lib/bedeutung-rang.ts): Wörter und Bedeutung verschmolzen (Sage Modul 04, BM25 + Vektor, RRF),
  // zentrierter Cosinus filtert Fremdes. Vorher: roher Cosinus allein, die besten 20.
  const abschnitte: RangAbschnitt[] = [], indexiert = new Set<string>();
  for (const section of active.rows) {
    check(); const now = valid.get(section.key); if (!now) continue;
    const row = await get<VectorRow>("vectors", section.key); if (!rowValid(row, now, active)) continue;
    abschnitte.push({ id: row.id, text: now.text, vektor: row.vector }); indexiert.add(row.id);
  }
  const rang = bedeutungRang(options.query.trim(), query, abschnitte, 20);
  check(); return { hits: rang.map(({ id, fused }) => ({ id, score: fused })),
    indexed: indexiert.size, total: options.documents.length, model: active.model, limited: active.limited.filter(id => indexiert.has(id)) };
}
export async function clearMeaningIndex(scope: string) {
  checkScope(scope); ram = null; return exclusive(async () => { const db = await database();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(["vectors", "active"], "readwrite"); tx.objectStore("active").delete(scope); tx.objectStore("active").delete(merkSchluessel(scope));
    const cursor = tx.objectStore("vectors").openCursor(); cursor.onsuccess = () => { const row = cursor.result; if (row) { if (row.value.scope === scope) row.delete(); row.continue(); } };
    tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error || Error("INDEX_CLEAR_ABORTED")); tx.onerror = () => {};
  });
  });
}
