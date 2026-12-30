/**
 * Briefe und Dokumente über den Server von Gerät zu Gerät (2.28.154). Rechnung: lib/server-abgleich.ts. Server: derselbe Briefkasten wie beim Portemonnaie (Repo Datei-Post), derselbe Name und Code.
 * Das Fach für die Briefe ist ein eigenes, neben dem des Portemonnaies (`/<fach>/tuer`, dann `/tuer/<fach>/…`); sein Schlüssel leitet sich aus dem langen Schlüssel ab, den die Geräte beim Verbinden
 * bekommen haben. Der Zweck nennt die App: Private Akte und Familienakte mischen sich nie, auch wenn sie sich ein Portemonnaie teilen.
 * Der Server sieht nur Verschlüsseltes, Größen und Zeiten und behält jeden Teil höchstens sieben Tage. Er ist Brücke, nie Ablage: alles liegt auf den Geräten.
 */
import { akteFuerAbgleich, akteNachAbgleichSchreiben, dokumentDateiAblegen, dokumentDateiOderNull, dokumentVolltext, fileChecksum, getVaultSummary, originalDatei, originalNachAbgleich, rettungAbwarten, volltextNachAbgleich, type LocalDocument } from "./local-vault";
import { geraetKennung } from "./laufwerk";
import { mitDienst } from "./arbeit-dienst";
import { beispielIdsVon } from "./sample-family";
import type { Akte, Basis, Seite } from "../lib/abgleich";
import { akteAus, faecher, hinaus, nachZurueckholen, spurVon, summen, vorbereiten, zurueckgeholt, zusammenfuehren, type Fachinhalt, type Spur, type Zettel } from "../lib/server-abgleich";
import { volltextLesen, type VolltextDatei } from "../lib/volltext";

const SERVER = "https://dateien.family-projekt.de", FORMAT = "familienakte-dokumente-1", ZWECK = "akte-dokumente|familienakte", TEIL = 3_500_000, TAG = 864e5, enc = new TextEncoder(), dec = new TextDecoder();
/** Mehr als das geht über mobile Daten nur auf ausdrücklichen Tipp. */
export const MOBIL_FREI = 2_000_000;
/** So viel liegt höchstens gleichzeitig auf dem Server (Grenze dort: 600 MB je Fach); der Rest folgt, sobald das andere Gerät geholt hat. */
const FENSTER = 450_000_000, GERAET_ALT = 30 * TAG, TEXTFAECHER = 48;
export const INTERNET_AUS = "Das Internet für die App ist aus.", GEAENDERT = "familienakte:server-abgleich";

// ---------- Ablage auf diesem Gerät ----------
type Merk = { kennt: Record<string, Basis>; entschieden: Record<string, string[]>; /** Teil → Prüfsumme und Stand dessen, was von hier dort liegt */ gelegt: Record<string, { summe: string; stand: number; am: number }>;
  /** Datei → wie viele Teile, wann hingelegt */ dateien: Record<string, { teile: number; bytes: number; am: number }>; fern: Record<string, { stand: number; zettel: Zettel }>; zuletzt: number; fehler: string; offen: Unterschied[]; /** eigener Stand nach der letzten Runde */ spur?: Spur; /** Zurückholen erkannt, noch nicht mit allen abgeglichen */ zurueck?: { spur: Spur; offen: string[] }; /** Fach auf dem Server; ein anderes nach neuem Verbinden */ fach?: string; anfang?: number; anfaenge?: Record<string, number>; textStand?: Record<string, { stand: string; summe: string }> };
export type Unterschied = { schluessel: string; titel: string; geraet: string; hierZeit: string | null; dortZeit: string | null };
export type Stand = { /** Portemonnaie-Abgleich ist eingerichtet */ verbunden: boolean; an: boolean; laeuft: boolean; text: string; geraete: string[]; zuletzt: number; fehler: string; offen: Unterschied[]; /** noch nicht angekommen bzw. noch hinzulegen */ holen: number; geben: number; /** wartet auf WLAN: so viele Bytes */ wartetWlan: number };
const db = (name: string, version: number | undefined, faecherNamen: string[]) => new Promise<IDBDatabase | null>((ja, nein) => { const r = indexedDB.open(name, version); let neu = false; r.onupgradeneeded = () => { if (!faecherNamen.length) { neu = true; r.transaction!.abort(); return; } for (const f of faecherNamen) if (!r.result.objectStoreNames.contains(f)) r.result.createObjectStore(f); }; r.onsuccess = () => ja(r.result); r.onerror = (e) => { if (neu) { e.preventDefault(); ja(null); } else nein(r.error); }; });
async function tx<T>(store: "merk" | "fern", art: IDBTransactionMode, tun: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const d = (await db("FamilienakteServer1", 1, ["merk", "fern"]))!; try { return await new Promise<T>((ja, nein) => { const t = d.transaction(store, art), r = tun(t.objectStore(store)); t.oncomplete = () => ja(r.result); t.onerror = t.onabort = () => nein(t.error); }); } finally { d.close(); } }
const leer = (): Merk => ({ kennt: {}, entschieden: {}, gelegt: {}, dateien: {}, fern: {}, zuletzt: 0, fehler: "", offen: [] });
const merkLesen = async (k: string): Promise<Merk> => ({ ...leer(), ...(await tx<Merk | undefined>("merk", "readonly", (s) => s.get(k))) }), merken = (k: string, m: Merk) => tx("merk", "readwrite", (s) => s.put(m, k));
const fernLesen = (k: string, g: string, f: string) => tx<{ summe: string; inhalt: string } | undefined>("fern", "readonly", (s) => s.get(`${k}|${g}|${f}`)), fernMerken = (k: string, g: string, f: string, x: { summe: string; inhalt: string }) => tx("fern", "readwrite", (s) => s.put(x, `${k}|${g}|${f}`));

// ---------- Schlüssel ----------
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, "0")).join(""), sha = async (b: Uint8Array | string) => hex(await crypto.subtle.digest("SHA-256", (typeof b === "string" ? enc.encode(b) : b) as BufferSource));
const hkdf = async (geheim: Uint8Array, salz: string, wozu: string, bytes = 32) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: enc.encode(salz), info: enc.encode(wozu) }, await crypto.subtle.importKey("raw", geheim as BufferSource, "HKDF", false, ["deriveBits"]), bytes * 8));
type Bund = { fach: string; token: string; inhalt: CryptoKey; namen: CryptoKey; server: string };
type Kopplung = { geheim: Uint8Array; server: string };
/** Der lange Schlüssel aus dem Portemonnaie-Abgleich dieses Geräts (portemonnaie/src/abgleich.ts), oder null: nicht verbunden. */
async function kopplung(kennung: string): Promise<Kopplung | null> {
  const d = await db("FamilienakteAbgleich1", undefined, []); if (!d) return null;
  try { if (!d.objectStoreNames.contains("a")) return null; const a = await new Promise<{ schluessel: { iv: Uint8Array; ct: ArrayBuffer }; riegel: CryptoKey; server?: string } | undefined>((ja, nein) => { const r = d.transaction("a").objectStore("a").get(kennung); r.onsuccess = () => ja(r.result); r.onerror = () => nein(r.error); });
    if (!a) return null; return { geheim: new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: a.schluessel.iv as BufferSource }, a.riegel, a.schluessel.ct)), server: (globalThis as { __paAbgleichServer?: string }).__paAbgleichServer || a.server || SERVER }; } finally { d.close(); }
}
async function bund(k: Kopplung): Promise<Bund> { const g = await hkdf(k.geheim, FORMAT, ZWECK), t = (w: string, n = 32) => hkdf(g, FORMAT, w, n);
  return { fach: hex(await t("fach", 16)), token: hex(await t("token")), server: k.server, inhalt: await crypto.subtle.importKey("raw", await t("inhalt") as BufferSource, "AES-GCM", false, ["encrypt", "decrypt"]), namen: await crypto.subtle.importKey("raw", await t("namen") as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]) }; }
const teilName = async (b: Bund, teil: string) => hex(await crypto.subtle.sign("HMAC", b.namen, enc.encode(teil))).slice(0, 32);
const strom = async (b: Uint8Array, s: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(s as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
async function zu(b: Bund, name: string, roh: Uint8Array): Promise<Uint8Array> { const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(`${FORMAT}|${b.fach}|${name}`) }, b.inhalt, roh as BufferSource)), aus = new Uint8Array(12 + ct.length); aus.set(iv); aus.set(ct, 12); return aus; }
const auf = async (b: Bund, name: string, roh: Uint8Array) => new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: roh.slice(0, 12), additionalData: enc.encode(`${FORMAT}|${b.fach}|${name}`) }, b.inhalt, roh.slice(12)));

// ---------- Netz ----------
class Satz extends Error { constructor(text: string, readonly art = "") { super(text); } }
const SAETZE: Record<string, string> = { voll: "Auf dem Server ist gerade kein Platz.", zu_viele: "Mit diesem Zugang sind schon zu viele Abgleiche eingerichtet.", beendet: "Der Abgleich wurde beendet.", fach: "Der Abgleich wurde beendet. Bitte die Geräte neu verbinden." };
const internetAus = () => { const p = (globalThis as unknown as { PBNetwork?: { ready: boolean; offline: boolean } }).PBNetwork; return !!p && (!p.ready || p.offline); };
/** Mobile Daten (oder „Datensparen“)? Unbekannt zählt als WLAN, z. B. am PC. */
export const mobileDaten = () => { const c = (navigator as unknown as { connection?: { type?: string; saveData?: boolean } }).connection; return !!c && !(globalThis as { __mobilAlt?: boolean }).__mobilAlt /* nur Gegenprobe */ && (c.type === "cellular" || c.saveData === true); };
async function ruf(b: { server: string }, pfad: string, o: { method?: string; json?: unknown; bytes?: Uint8Array; token: string; stand?: number }): Promise<Response> {
  const ende = new AbortController(), uhr = setTimeout(() => ende.abort(), 90000);
  try { const r = await fetch(`${b.server}/api/briefkasten${pfad}`, { method: o.method || "GET", signal: ende.signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", headers: { "x-fach-token": o.token, ...(o.json ? { "content-type": "application/json" } : o.bytes ? { "content-type": "application/octet-stream" } : {}), ...(o.stand !== undefined ? { "x-stand": String(o.stand) } : {}) }, body: o.bytes ? (o.bytes as BodyInit) : o.json ? JSON.stringify(o.json) : undefined });
    const inhalt = await r.arrayBuffer(); return new Response(r.status === 204 ? null : inhalt, { status: r.status, headers: r.headers }); }
  catch { throw new Satz("Der Server ist gerade nicht zu erreichen.", "netz"); } finally { clearTimeout(uhr); }
}
async function gut<T>(r: Response): Promise<T> { const d = await r.json().catch(() => ({})) as { fehler?: string }; if (!r.ok) throw new Satz(SAETZE[d.fehler || ""] || "Der Server hat das nicht angenommen.", d.fehler || String(r.status)); return d as T; }
const pfad = (b: Bund, name = "") => `/tuer/${b.fach}${name ? `/teil/${name}` : ""}`;
/** Was auf dem Server liegt. Gibt es das Fach noch nicht, wird es neben dem des Portemonnaies angelegt. */
async function liste(b: Bund, k: Kopplung): Promise<Map<string, number>> {
  const lies = async () => new Map(Object.entries((await gut<{ teile: Record<string, number> }>(await ruf(b, pfad(b), { token: b.token }))).teile));
  try { return await lies(); } catch (e) { if (!(e instanceof Satz && e.art === "fach")) throw e; }
  const p = "private-akte-abgleich-1", haupt = { fach: hex(await hkdf(k.geheim, p, "fach", 16)), token: hex(await hkdf(k.geheim, p, "token")) }, r = await ruf(b, `/${haupt.fach}/tuer`, { method: "POST", json: { fach: b.fach, token: b.token }, token: haupt.token }); if (r.status !== 409) await gut(r); return lies();
}
async function holeTeil(b: Bund, name: string): Promise<{ roh: Uint8Array; stand: number } | null> { const r = await ruf(b, pfad(b, name), { token: b.token }); if (r.status === 404) return null; if (!r.ok) await gut(r); const stand = Number(r.headers.get("x-stand")); try { return { roh: await auf(b, name, new Uint8Array(await r.arrayBuffer())), stand }; } catch { return null; /* unlesbar = fehlt, das andere Gerät legt es neu hin */ } }
/** Legt einen Teil hin; liegt dort schon etwas anderes als erwartet, wird dessen Stand genommen (jeder schreibt nur seine eigenen Teile, außer der Geräteliste). */
async function legeTeil(b: Bund, name: string, roh: Uint8Array, stand: number): Promise<number> { const bytes = await zu(b, name, roh); for (let i = 0; ; i++) { const r = await ruf(b, pfad(b, name), { method: "PUT", bytes, token: b.token, stand }); if (r.status === 409 && i < 4) { stand = Number((await r.json().catch(() => ({})) as { stand?: number }).stand) || 0; continue; } return (await gut<{ stand: number }>(r)).stand; } }
const packen = async (x: unknown) => strom(enc.encode(JSON.stringify(x)), new CompressionStream("gzip")), auspacken = async <T>(b: Uint8Array) => JSON.parse(dec.decode(await strom(b, new DecompressionStream("gzip")))) as T;

// ---------- Texte (der ganze gelesene Text je Brief liegt neben dem Verzeichnis) ----------
type Textfach = { texte: VolltextDatei[] };
const textFach = (id: string) => { let h = 0; for (let i = 0; i < id.length; i++) h = (Math.imul(h, 31) + id.charCodeAt(i)) >>> 0; return `t${h % TEXTFAECHER}`; };

// ---------- Ablauf ----------
let laeuft: Promise<void> | null = null, nochmal = false, fortschritt = { text: "", holen: 0, geben: 0, wartetWlan: 0 }; const hoerer = new Set<() => void>();
const melden = () => { for (const h of hoerer) h(); }; export const beiAenderung = (h: () => void) => { hoerer.add(h); return () => { hoerer.delete(h); }; };
const kennungVon = async (h: FileSystemDirectoryHandle) => (await getVaultSummary(h)).vaultId;
const akteVon = (a: unknown) => a as Akte;
/** Beispieldaten legt jedes Gerät selbst an: sie gehen nie hinaus. */
function ohneBeispiele(a: Akte): Akte { const ids = beispielIdsVon(a as never); return ids.size ? { ...a, documents: a.documents.filter((x) => !ids.has(x.id)), records: a.records.filter((x) => !ids.has(x.id)), relations: a.relations.filter((x) => !ids.has(x.id) && !ids.has(String(x.fromId)) && !ids.has(String(x.toId))) } : a; }
/* Schalter und Antworten liegen neben dem Merker der Runde: ein Tipp wartet nie auf eine laufende Runde, und die Runde überschreibt ihn nicht. */
const tippLesen = async <T>(k: string, sonst: T): Promise<T> => (await tx<T | undefined>("merk", "readonly", (s) => s.get(k))) ?? sonst, tippen = (k: string, x: unknown) => tx("merk", "readwrite", (s) => s.put(x, k));
const anKey = (id: string) => `${id}|an`, antwortKey = (id: string) => `${id}|antwort`, istAn = (id: string) => tippLesen(anKey(id), false);
async function antwortenWeg(id: string, weg: string[]) { if (!weg.length) return; const a = await tippLesen<Record<string, Seite>>(antwortKey(id), {}); for (const s of weg) delete a[s]; await tippen(antwortKey(id), a); }
export async function stand(handle: FileSystemDirectoryHandle): Promise<Stand> { const id = await kennungVon(handle), [k, m, an, antwort] = await Promise.all([kopplung(id).catch(() => null), merkLesen(id), istAn(id), tippLesen<Record<string, Seite>>(antwortKey(id), {})]), ich = geraetKennung().id; return { verbunden: !!k, an: !!k && an, laeuft: !!laeuft, geraete: Object.entries(m.fern).filter(([g]) => g !== ich).map(([, x]) => x.zettel.name), zuletzt: m.zuletzt, fehler: m.fehler, offen: m.offen.filter((o) => !antwort[o.schluessel]), ...fortschritt }; }
export async function einschalten(handle: FileSystemDirectoryHandle, an: boolean): Promise<void> { await tippen(anKey(await kennungVon(handle)), an); melden(); if (an) void abgleichen(handle); }
export async function entscheiden(handle: FileSystemDirectoryHandle, wahl: Record<string, Seite>): Promise<void> { const k = antwortKey(await kennungVon(handle)); await tippen(k, { ...(await tippLesen<Record<string, Seite>>(k, {})), ...wahl }); melden(); await abgleichen(handle); }
/** Alle offenen Unterschiede auf einmal: jeweils die zuletzt geänderte Fassung. */
export const neuereNehmen = (handle: FileSystemDirectoryHandle, offen: Unterschied[]) => entscheiden(handle, Object.fromEntries(offen.map((o) => [o.schluessel, (Date.parse(o.dortZeit || "") || 0) > (Date.parse(o.hierZeit || "") || 0) ? "dort" : "hier"])));
const allein = <T>(tun: () => Promise<T>): Promise<T> => { const l = (navigator as Navigator | undefined)?.locks; return l ? l.request("fa-server-abgleich", tun) as Promise<T> : tun(); };
/** Eine Runde; läuft schon eine, folgt danach noch eine. `mobil` = der Mensch hat „trotzdem“ getippt. */
export function abgleichen(handle: FileSystemDirectoryHandle, o: { mobil?: boolean } = {}): Promise<void> {
  if (laeuft) { nochmal = true; return laeuft; }
  laeuft = allein(() => runde(handle, !!o.mobil)).catch(() => undefined).finally(() => { laeuft = null; fortschritt = { ...fortschritt, text: "" }; melden(); if (nochmal) { nochmal = false; void abgleichen(handle, o); } }); melden(); return laeuft;
}

async function runde(handle: FileSystemDirectoryHandle, mobilErlaubt: boolean): Promise<void> {
  const id = await kennungVon(handle), m = await merkLesen(id); if (!(await istAn(id))) return; const k = await kopplung(id); if (!k) return;
  try {
    if (internetAus()) throw new Satz(INTERNET_AUS, "aus"); await rettungAbwarten(handle);
    const b = await bund(k), ich = geraetKennung(), sparen = mobileDaten() && !mobilErlaubt; const da = await liste(b, k); if (m.fach !== b.fach) { m.fach = b.fach; m.fern = {}; m.gelegt = {}; m.dateien = {}; }
    const sagen = (text: string, x: Partial<typeof fortschritt> = {}) => { fortschritt = { ...fortschritt, ...x, text }; melden(); };
    sagen("Sieht nach, was neu ist …", { holen: 0, geben: 0, wartetWlan: 0 });
    // 1. Wer macht mit?
    const kernName = await teilName(b, "kern"); type Kern = { v: 1; geraete: Record<string, { name: string; zeit: number }> }; let kern: Kern = { v: 1, geraete: {} };
    for (let i = 0; i < 6; i++) { const t = da.has(kernName) || i ? await holeTeil(b, kernName) : null; kern = t ? await auspacken<Kern>(t.roh) : { v: 1, geraete: {} }; const e = kern.geraete[ich.id]; if (e && e.name === ich.name && Date.now() - e.zeit < TAG) break;
      kern.geraete[ich.id] = { name: ich.name, zeit: Date.now() }; const r = await ruf(b, pfad(b, kernName), { method: "PUT", bytes: await zu(b, kernName, await packen(kern)), token: b.token, stand: t?.stand || 0 }); if (r.status !== 409) { await gut(r); break; } await new Promise((x) => setTimeout(x, 100 + Math.random() * 400)); }
    // 2. Stände der anderen: Zettel, dann nur die Fächer, die sich geändert haben
    for (const g of Object.keys(m.fern)) if (g === ich.id) delete m.fern[g];
    for (const [g, e] of Object.entries(kern.geraete)) { if (g === ich.id || Date.now() - e.zeit > GERAET_ALT) continue; const zn = await teilName(b, `z|${g}`), s = da.get(zn); if (s === undefined || m.fern[g]?.stand === s) continue; const t = await holeTeil(b, zn); if (!t) continue; const zettel = await auspacken<Zettel>(t.roh); if (zettel.v !== 1) throw new Satz("Das andere Gerät hat eine neuere Fassung. Bitte beide Geräte aktualisieren.");
      let ganz = true; for (const [f, summe] of Object.entries(zettel.faecher)) { if ((await fernLesen(id, g, f))?.summe === summe) continue; const x = await holeTeil(b, await teilName(b, `f|${g}|${f}`)); const inhalt = x && dec.decode(await strom(x.roh, new DecompressionStream("gzip"))); if (!inhalt || await sha(inhalt) !== summe) { ganz = false; continue; } await fernMerken(id, g, f, { summe, inhalt }); }
      if (ganz) { m.fern[g] = { stand: t.stand, zettel }; await merken(id, m); } } // halb hingelegt: beim nächsten Mal
    // 3. Zusammenführen: erst die Dateien, dann die Einträge dazu, in kleinen Schritten
    const lade = async (g: string, z: Zettel, art: (f: string) => boolean) => { const aus: string[] = []; for (const [f, summe] of Object.entries(z.faecher)) if (art(f)) { const x = await fernLesen(id, g, f); if (x?.summe !== summe) return null; aus.push(x.inhalt); } return aus; };
    const andere: Array<{ g: string; name: string; akte: Akte; zettel: Zettel }> = []; let geaendert = 0; m.offen = [];
    if (zurueckgeholt(akteVon((await akteFuerAbgleich(handle)).akte), m.spur)) { m.zurueck = { spur: m.spur!, offen: Object.keys(m.fern) }; m.anfang = Date.now(); m.kennt = {}; delete m.spur; await merken(id, m); }
    for (const [g, { zettel }] of Object.entries(m.fern)) if ((zettel.anfang || 0) !== (m.anfaenge?.[g] || 0)) { delete m.kennt[g]; (m.anfaenge ||= {})[g] = zettel.anfang || 0; }
    for (const [g, { zettel: gelesen }] of Object.entries(m.fern)) {
      let zettel = gelesen; const roh = await lade(g, zettel, (f) => !f.startsWith("t")); if (!roh) continue; const inhalte = roh.map((x) => JSON.parse(x) as Fachinhalt);
      for (;;) {
        if (!(await istAn(id))) return; const antworten = await tippLesen<Record<string, Seite>>(antwortKey(id), {});
        const { akte, revision } = await akteFuerAbgleich(handle), hier = akteVon(akte), dort = akteAus(structuredClone(inhalte), hier); if (m.zurueck?.offen.includes(g)) zettel = nachZurueckholen(hier, m.zurueck.spur, gelesen, ich.id); const meine = summen(hier), fehlt = [...summen(dort)].filter(([s]) => !meine.has(s)), geholt = new Map<string, File>(); let bytes = 0, rest = 0;
        const namen0 = new Map<string, string>(); for (const [s] of fehlt) namen0.set(s, await teilName(b, `d|${s}|0`)); const dortDa = fehlt.filter(([s]) => da.has(namen0.get(s)!)), menge = dortDa.reduce((n, [, d]) => n + Number(d.sizeBytes || 0), 0);
        if (sparen && menge > MOBIL_FREI) fortschritt.wartetWlan += menge;
        else for (const [i, [s, d]] of dortDa.entries()) { if (geholt.size >= 25 || bytes > 30_000_000) { rest = dortDa.length - i; break; } sagen(`Holt Brief ${geaendert + geholt.size + 1} …`, { holen: dortDa.length - i }); const f = await holeDatei(b, s, String(d.originalName || "Datei"), String(d.mimeType || "")); if (f) { geholt.set(s, f); bytes += f.size; } }
        const v = vorbereiten(hier, dort, m.kennt[g] || {}, zettel, ich.id, (s) => meine.has(s) || geholt.has(s)), r = zusammenfuehren(v, dort, m.kennt[g] || {}, zettel, ich.id, antworten);
        if (r.anders) {
          const eigene = new Map(hier.documents.map((d) => [d.id, d as unknown as LocalDocument])), docs = r.akte.documents as unknown as LocalDocument[], texte = await textLader(async (f) => { const summe = zettel.faecher[f]; return summe ? (await fernLesen(id, g, f))?.inhalt || null : null; });
          for (let i = 0; i < docs.length; i++) { const d = docs[i], mein = eigene.get(d.id); if (mein && d.checksum === mein.checksum && (d.original as { checksum?: string } | null | undefined)?.checksum === (mein.original as { checksum?: string } | null | undefined)?.checksum && d.volltext?.am === mein.volltext?.am) continue;
            if (d.checksum && (!mein || d.checksum !== mein.checksum)) { const f = geholt.get(d.checksum) || await dokumentDateiOderNull(handle, d); if (!f) throw new Satz("Eine Datei fehlt noch.", "fehlt"); if (geholt.has(d.checksum)) docs[i] = await dokumentDateiAblegen(handle, { ...d, storedPath: mein?.storedPath || "" } as LocalDocument, f); }
            if (docs[i].original) { const o = docs[i].original!; docs[i] = (await originalNachAbgleich(handle, docs[i], mein, async () => geholt.get(o.checksum) || null)).dokument; }
            if (d.volltext && (!mein?.volltext || mein.volltext.am < d.volltext.am)) { const t = await texte(d.id); if (t && t.am >= d.volltext.am) docs[i] = { ...docs[i], volltext: await volltextNachAbgleich(handle, docs[i], t) }; else if (mein?.volltext) docs[i] = { ...docs[i], volltext: mein.volltext }; else { const { volltext: _ohne, ...ohneText } = docs[i]; docs[i] = ohneText as LocalDocument; } } }
          try { await akteNachAbgleichSchreiben(handle, r.akte as never, revision, "Abgleich über den Server", `„${zettel.name}“: ${r.plan.zaehlung.neu} neu, ${r.plan.zaehlung.uebernommen} übernommen. Nichts wurde gelöscht.`); }
          catch (e) { if (/während des Abgleichs verändert|zwischenzeitlich/i.test(e instanceof Error ? e.message : "")) continue; throw e; } // inzwischen hier geändert: neu lesen und noch einmal
          geaendert += geholt.size || 1; window.dispatchEvent(new CustomEvent(GEAENDERT));
        }
        m.kennt[g] = r.gemerkt; for (const [s, l] of Object.entries(r.entschieden)) { m.entschieden[s] = [...new Set([...(m.entschieden[s] || []), ...l])].slice(-10); } await merken(id, m); await antwortenWeg(id, Object.keys(r.entschieden));
        if (rest && geholt.size) continue; // nächster Schwung
        if (m.zurueck && !v.warten.length) { m.zurueck.offen = m.zurueck.offen.filter((x) => x !== g); if (!m.zurueck.offen.length) delete m.zurueck; }
        m.offen.push(...r.offen.map((o) => ({ schluessel: o.schluessel, titel: o.titel.replace(/^[A-Za-zÄÖÜäöü_-]+: /, ""), geraet: zettel.name, hierZeit: o.hierZeit, dortZeit: o.dortZeit }))); fortschritt.holen = v.warten.length; andere.push({ g, name: zettel.name, akte: dort, zettel }); break;
      }
    }
    // 4. Eigenen Stand hinlegen: nur geänderte Fächer; nach vier Tagen alles neu, damit es nicht verfällt
    sagen("Legt den eigenen Stand hin …"); const { akte: jetzt } = await akteFuerAbgleich(handle), hier = ohneBeispiele(akteVon(jetzt)), inhalte: Record<string, () => Promise<string>> = {}, summe: Record<string, string> = {};
    for (const [f, x] of Object.entries(faecher(hier))) { const t = JSON.stringify(x); inhalte[f] = async () => t; summe[f] = await sha(t); }
    const jeText = new Map<string, LocalDocument[]>(); for (const d of hier.documents as unknown as LocalDocument[]) if (d.volltext) { const f = textFach(d.id); jeText.set(f, [...(jeText.get(f) || []), d]); }
    const alteTexte = m.textStand || {}, neueTexte: typeof alteTexte = {};
    for (const [f, l] of jeText) { const s = l.map((d) => `${d.id}:${d.volltext!.am}`).sort().join("|"), alt = alteTexte[f], lies = async () => { const texte: VolltextDatei[] = []; for (const d of l.sort((x, y) => (x.id < y.id ? -1 : 1))) { const t = await dokumentVolltext(handle, d).catch(() => null); if (t) texte.push(t); } return JSON.stringify({ texte } satisfies Textfach); }; if (alt?.stand === s) { summe[f] = alt.summe; inhalte[f] = lies; } else { const t = await lies(); summe[f] = await sha(t); inhalte[f] = async () => t; } neueTexte[f] = { stand: s, summe: summe[f] }; }
    m.textStand = neueTexte;
    const legen = async (teil: string, s: string, roh: () => Promise<Uint8Array>) => { const n = await teilName(b, teil), alt = m.gelegt[teil]; if (alt && alt.summe === s && da.get(n) === alt.stand && Date.now() - alt.am < 4 * TAG) return false; m.gelegt[teil] = { summe: s, stand: await legeTeil(b, n, await roh(), da.get(n) || 0), am: Date.now() }; return true; };
    let neu = false; for (const f of Object.keys(summe)) { if (await legen(`f|${ich.id}|${f}`, summe[f], async () => strom(enc.encode(await inhalte[f]()), new CompressionStream("gzip")))) neu = true; }
    const zettel: Zettel = { v: 1, geraet: ich.id, name: ich.name, zeit: 0, faecher: summe, kennt: m.kennt, entschieden: m.entschieden, ...(m.anfang ? { anfang: m.anfang } : {}) }, zs = await sha(JSON.stringify(zettel)); if (neu || m.gelegt[`z|${ich.id}`]?.summe !== zs || !da.has(await teilName(b, `z|${ich.id}`)) || Date.now() - m.gelegt[`z|${ich.id}`].am > 4 * TAG) await legen(`z|${ich.id}`, zs, () => packen({ ...zettel, zeit: Date.now() }));
    m.spur = spurVon(akteVon(jetzt), Date.now()); await merken(id, m);
    // 5. Dateien, die einem anderen Gerät fehlen
    const soll = hinaus(hier, andere, ich.id), docVon = summen(hier), offen: string[] = []; for (const s of soll) { const e = m.dateien[s]; if (e && da.has(await teilName(b, `d|${s}|0`)) && da.has(await teilName(b, `d|${s}|${e.teile - 1}`)) && Date.now() - e.am < 5 * TAG) continue; if (!e && da.has(await teilName(b, `d|${s}|0`))) { const g = Number((docVon.get(s) as { sizeBytes?: number } | undefined)?.sizeBytes || 0); m.dateien[s] = { teile: Math.max(1, Math.ceil(g / TEIL)), bytes: g, am: Date.now() }; continue; } /* liegt schon da: von einem dritten Gerät oder aus einem abgebrochenen Lauf – wegräumen darf jeder, sobald alle sie haben */ offen.push(s); }
    for (const [s, e] of Object.entries(m.dateien)) if (!soll.includes(s)) { for (let i = 0; i < e.teile; i++) { const n = await teilName(b, `d|${s}|${i}`), st = da.get(n); if (st !== undefined) await ruf(b, pfad(b, n), { method: "DELETE", token: b.token, stand: st }); } delete m.dateien[s]; } // alle haben sie: Platz machen
    const menge = offen.reduce((n, s) => n + Number((docVon.get(s) as { sizeBytes?: number } | undefined)?.sizeBytes || 0), 0);
    if (offen.length && sparen && menge > MOBIL_FREI) sagen("", { geben: offen.length, wartetWlan: fortschritt.wartetWlan + menge });
    else if (offen.length) await (offen.length > 3 || menge > 5_000_000 ? mitDienst : async (_o: unknown, f: (a: { stand: (t: string, n?: number, g?: number) => void; signal: AbortSignal }) => Promise<void>) => f({ stand: () => undefined, signal: new AbortController().signal }))({ art: "abgleich", titel: "Briefe gehen zum anderen Gerät" }, async (a) => {
      let blieb = 0, liegt = Object.values(m.dateien).reduce((n, e) => n + e.bytes, 0);
      for (const [i, s] of offen.entries()) { if (a.signal.aborted || liegt > FENSTER || !(await istAn(id))) { blieb += offen.length - i; break; } const text = `Schickt Brief ${i + 1} von ${offen.length} …`; sagen(text, { geben: offen.length - i }); a.stand(text, i, offen.length);
        const d = docVon.get(s) as unknown as LocalDocument, f = d.checksum === s ? await dokumentDateiOderNull(handle, d) : await originalDatei(handle, d.original!).catch(() => null); if (!f || await fileChecksum(f) !== s) { blieb++; continue; /* z. B. Pro-Tresor zu: beim nächsten Mal */ } const teile = await legeDatei(b, s, f, da); m.dateien[s] = { teile, bytes: f.size, am: Date.now() }; liegt += f.size; await merken(id, m); /* sonst räumte sie nach einem Abbruch niemand weg */ }
      sagen("", { geben: blieb }); });
    m.zuletzt = Date.now(); m.fehler = ""; await merken(id, m);
  } catch (e) { const s = e instanceof Satz ? e : new Satz(e instanceof Error && e.message.length < 200 ? e.message : "Der Abgleich ist gestört.", "unbekannt"); await merken(id, { ...m, fehler: s.message }); throw s; }
}
/** Datei in Teilen; im ersten stehen Größe und Zahl der Teile. */
async function legeDatei(b: Bund, s: string, f: File, da: Map<string, number>): Promise<number> { const n = Math.max(1, Math.ceil(f.size / TEIL)); for (let i = n - 1; i >= 0; i--) { const roh = new Uint8Array(await f.slice(i * TEIL, (i + 1) * TEIL).arrayBuffer()), kopf = enc.encode(JSON.stringify({ n, bytes: f.size })), x = new Uint8Array(2 + kopf.length + roh.length); new DataView(x.buffer).setUint16(0, kopf.length); x.set(kopf, 2); x.set(roh, 2 + kopf.length); const name = await teilName(b, `d|${s}|${i}`); await legeTeil(b, name, x, da.get(name) || 0); } return n; } // der erste Teil zuletzt: liegt er da, ist die Datei ganz
async function holeDatei(b: Bund, s: string, name: string, typ: string): Promise<File | null> { const teile: Uint8Array[] = []; let n = 1; for (let i = 0; i < n; i++) { const t = await holeTeil(b, await teilName(b, `d|${s}|${i}`)); if (!t) return null; const l = new DataView(t.roh.buffer, t.roh.byteOffset).getUint16(0); n = (JSON.parse(dec.decode(t.roh.slice(2, 2 + l))) as { n: number }).n; teile.push(t.roh.slice(2 + l)); } const f = new File(teile as BlobPart[], name, { type: typ || "application/octet-stream" }); return await fileChecksum(f) === s ? f : null; }
/** Texte eines anderen Geräts, je Fach einmal gelesen. */
async function textLader(lies: (f: string) => Promise<string | null>) { const da = new Map<string, Map<string, VolltextDatei>>(); return async (id: string): Promise<VolltextDatei | null> => { const f = textFach(id); if (!da.has(f)) { const t = await lies(f), m = new Map<string, VolltextDatei>(); if (t) for (const x of (JSON.parse(t) as Textfach).texte) { const g = volltextLesen(JSON.stringify(x), x.dokument); if (g) m.set(x.dokument, g); } da.set(f, m); } return da.get(f)!.get(id) || null; }; }
