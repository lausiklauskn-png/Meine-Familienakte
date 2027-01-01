/**
 * Briefe und Dokumente über den Server von Gerät zu Gerät (2.28.154). Rechnung: lib/server-abgleich.ts. Server: derselbe Briefkasten wie beim Portemonnaie (Repo Datei-Post), derselbe Name und Code.
 * Das Fach für die Briefe ist ein eigenes, neben dem des Portemonnaies (`/<fach>/tuer`, dann `/tuer/<fach>/…`); sein Schlüssel entsteht aus dem langen Schlüssel, den die Geräte beim Verbinden
 * bekommen haben, UND einem eigenen Code, den die App vergibt und der nie auf den Server geht (lib/geraete-code.ts): ein leichter Code am Portemonnaie öffnet die Briefe nicht. Der Zweck nennt die App: Private Akte und Familienakte mischen sich nie, auch wenn sie sich ein Portemonnaie teilen.
 * Der Server sieht nur Verschlüsseltes, Größen und Zeiten und behält jeden Teil höchstens sieben Tage. Er ist Brücke, nie Ablage: alles liegt auf den Geräten.
 */
import { akteFuerAbgleich, akteNachAbgleichSchreiben, dokumentDateiAblegen, dokumentDateiOderNull, dokumentVolltext, fileChecksum, getVaultSummary, offenerTresor, originalDatei, originalNachAbgleich, rettungAbwarten, volltextNachAbgleich, type LocalDocument } from "./local-vault";
import { geraetKennung } from "./laufwerk";
import { arbeitDienst, dienstOffen } from "./arbeit-dienst";
import { beispielIdsVon } from "./sample-family";
import type { Akte, Seite } from "../lib/abgleich";
import { andererCodeVon, buchNeu, faecher, fernAus, geloeschtesVermerken, gesehen, hinaus, lageVon, nachtragen, neueKennung, spurVon, summenVon, textPasst, zurueckgeholt, zusammenfuehren, KEIN_ANDERER, type AndererCode, type Antwort, type Buch, type Fachinhalt, type Fern, type Unterschied, type Zettel } from "../lib/server-abgleich";
import { codeKennzeichen, codeLesen, codeNeu, codeSchluessel, codeZeigen } from "../lib/geraete-code";
import { volltextLesen, type VolltextDatei } from "../lib/volltext";

import { workspaceStorage } from "../lib/demo-workspace";
import type { DortStand } from "../lib/sicherung-geraete";

const SERVER = "https://dateien.family-projekt.de", FORMAT = "familienakte-dokumente-1", TEIL = 3_500_000, TAG = 864e5, enc = new TextEncoder(), dec = new TextDecoder();
/** Namen je App. Beide Web-Apps liegen unter derselben Adresse und teilen sich Datenbanken und Sperren; der Zweck trennt die Schlüssel. Ohne Aufruf gelten die der Familienakte. */
export type AbgleichNamen = { /** geht in den Schlüssel ein */ zweck: string; /** Datenbank dieses Abgleichs */ merk: string; /** Datenbank der Portemonnaie-Verbindung */ verbindung: string; /** Eintrag darin; ohne Angabe die Kennung der Akte */ eintrag?: string; sperre: string; /** Anfang der Merker im Browser-Speicher; ohne Angabe „familienakte“ */ merker?: string };
let NAMEN: AbgleichNamen = { zweck: "akte-dokumente|familienakte", merk: "FamilienakteServer1", verbindung: "FamilienakteAbgleich1", sperre: "fa-server-abgleich" };
/** Nur eine App, die diesen Baustein mitnimmt, ruft es, einmal beim Start und vor dem ersten Abgleich. */
export function abgleichFuer(namen: AbgleichNamen): void { for (const k of ["zweck", "merk", "verbindung", "sperre"] as const) if (!namen[k]) throw new Error(`Name „${k}“ fehlt.`); NAMEN = { ...namen }; }
/** Wann hat dieses Gerät zuletzt vollständig gesichert? Die App sagt es hier an (Familienakte: app/sicherung-geraete.ts). */
let gesichertVon: (handle: FileSystemDirectoryHandle) => Promise<string | null> = async () => null; export const sicherungszeitAus = (f: typeof gesichertVon) => { gesichertVon = f; };
/** Was die anderen Geräte über ihre Sicherung sagten, für Anzeigen ohne Datenbank. Nur Name und Datum. */
const merkerName = (x: string) => `${NAMEN.merker || "familienakte"}-${x}`, DORT_MERKER = () => merkerName("gesichert-dort-v1"); export const DORT_NEU = "familienakte:gesichert-dort";
export const dortStandLesen = (): DortStand | null => { try { const s = JSON.parse(workspaceStorage.getItem(DORT_MERKER()) || "null") as DortStand | null; return s && Array.isArray(s.liste) && Number.isFinite(s.abgeglichen) ? s : null; } catch { return null; } };
function dortMerken(s: DortStand | null) { try { const alt = workspaceStorage.getItem(DORT_MERKER()), neu = s && JSON.stringify(s); if (neu) workspaceStorage.setItem(DORT_MERKER(), neu); else workspaceStorage.removeItem(DORT_MERKER()); if ((alt && JSON.stringify(JSON.parse(alt).liste)) !== (s && JSON.stringify(s.liste))) window.dispatchEvent(new Event(DORT_NEU)); } catch { /* dann mahnt es wie bisher */ } }
/** Mehr als das geht über mobile Daten nur auf ausdrücklichen Tipp. */
export const MOBIL_FREI = 2_000_000;
/** Je Gerät gemerkt: Briefe auch über mobile Daten. Ab Werk aus; mit WLAN geht es immer über WLAN. */
const MOBIL_MERKER = () => merkerName("server-mobil-v1");
export const mobilGemerkt = () => { try { return localStorage.getItem(MOBIL_MERKER()) === "an"; } catch { return false; } };
export function mobilMerken(an: boolean) { try { if (an) localStorage.setItem(MOBIL_MERKER(), "an"); else localStorage.removeItem(MOBIL_MERKER()); } catch { /* dann gilt es nur für diese Runde */ } melden(); }
/** So viel liegt höchstens gleichzeitig auf dem Server (Grenze dort: 600 MB je Fach); der Rest folgt, sobald das andere Gerät geholt hat. */
const FENSTER = 450_000_000, TEXTFAECHER = 48;
export const INTERNET_AUS = "Das Internet für die App ist aus.", GEAENDERT = "familienakte:server-abgleich";

// ---------- Ablage auf diesem Gerät ----------
type Merk = { /** was dieses Gerät über jeden Eintrag weiß (lib/server-abgleich.ts) */ buch: Buch | null; /** Zählerstand beim letzten Hinlegen: höher kann ihn niemand kennen */ gelegtBis: number; /** Teil → Prüfsumme und Stand dessen, was von hier dort liegt */ gelegt: Record<string, { summe: string; stand: number; am: number; aus?: string }>; /** Kennzeichen der eigenen Zettel: der gültige und der nächste */ marken: string[];
  /** Datei → wie viele Teile, wann hingelegt */ dateien: Record<string, { teile: number; bytes: number; am: number }>; fern: Record<string, { stand: number; zettel: Zettel }>; /** gerät|fach → übernommene Texte */ texte: Record<string, string>; /** Fach auf dem Server; ein anderes nach neuem Verbinden */ fach: string; zuletzt: number; fehler: string; offen: Unterschied[] };
export type Stand = { /** Portemonnaie-Abgleich ist eingerichtet */ verbunden: boolean; /** Wann der Server zuletzt geantwortet hat (Portemonnaie oder Briefe) und was beim letzten Versuch schiefging (2.28.162) */ netz: { zuletzt: number; fehler: string }; an: boolean; /** Code, der hier gilt oder beim Einschalten gelten wird, wie er angezeigt wird: der, mit dem die Geräte verbunden sind (2.28.156). Leer = noch keiner */ code: string; /** Hier fehlt noch ein Code, aber dieses Gerät hat laut Heft schon einen (2.28.162): dort steht er, hier wird er eingetippt */ codeBei: string; /** Ein anderes Gerät benutzt für die Briefe einen anderen Code: sein Name (Regel: `andererCodeVon`) */ andererCode: string; /** Bei zwei Codes gibt genau EIN Gerät den anderen ein (2.28.163): dieses hier? Sonst zeigt es seinen Code */ codeHier: boolean; /** Ein anderes Gerät hat denselben Code wie dieses: nur ein leiser Hinweis */ andererLeise: boolean; andererKennzeichen: string; laeuft: boolean; text: string; geraete: string[]; zuletzt: number; fehler: string; /** in der Mitteilung angehalten */ angehalten: boolean; /** läuft weiter, auch wenn der Bildschirm ausgeht */ dranbleiben: boolean; offen: Unterschied[]; /** noch nicht angekommen bzw. noch hinzulegen */ holen: number; geben: number; /** liegt auf dem Server, ein anderes Gerät hat es noch nicht geholt (2.28.161) */ liegt: number; /** wartet auf WLAN: so viele Bytes */ wartetWlan: number; /** Gerät, dessen Stand noch nicht ganz da ist */ unvollstaendig: string };
const db = (name: string, version: number | undefined, faecherNamen: string[]) => new Promise<IDBDatabase | null>((ja, nein) => { const r = indexedDB.open(name, version); let neu = false; r.onupgradeneeded = () => { if (!faecherNamen.length) { neu = true; r.transaction!.abort(); return; } for (const f of faecherNamen) if (!r.result.objectStoreNames.contains(f)) r.result.createObjectStore(f); }; r.onsuccess = () => ja(r.result); r.onerror = (e) => { if (neu) { e.preventDefault(); ja(null); } else nein(r.error); }; });
async function tx<T>(store: "merk" | "fern", art: IDBTransactionMode, tun: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const d = (await db(NAMEN.merk, 1, ["merk", "fern"]))!; try { return await new Promise<T>((ja, nein) => { const t = d.transaction(store, art), r = tun(t.objectStore(store)); t.oncomplete = () => ja(r.result); t.onerror = t.onabort = () => nein(t.error); }); } finally { d.close(); } }
const leer = (): Merk => ({ buch: null, gelegtBis: 0, gelegt: {}, marken: [], dateien: {}, fern: {}, texte: {}, fach: "", zuletzt: 0, fehler: "", offen: [] });
const merkLesen = async (k: string): Promise<Merk> => ({ ...leer(), ...(await tx<Merk | undefined>("merk", "readonly", (s) => s.get(k))) }), merken = (k: string, m: Merk) => tx("merk", "readwrite", (s) => s.put(m, k));
const fernLesen = (k: string, g: string, f: string) => tx<{ summe: string; inhalt: string } | undefined>("fern", "readonly", (s) => s.get(`${k}|${g}|${f}`)), fernMerken = (k: string, g: string, f: string, x: { summe: string; inhalt: string }) => tx("fern", "readwrite", (s) => s.put(x, `${k}|${g}|${f}`));

// ---------- Schlüssel ----------
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, "0")).join(""), sha = async (b: Uint8Array | string) => hex(await crypto.subtle.digest("SHA-256", (typeof b === "string" ? enc.encode(b) : b) as BufferSource));
const hkdf = async (geheim: Uint8Array, salz: string, wozu: string, bytes = 32) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: enc.encode(salz), info: enc.encode(wozu) }, await crypto.subtle.importKey("raw", geheim as BufferSource, "HKDF", false, ["deriveBits"]), bytes * 8));
type Bund = { fach: string; token: string; inhalt: CryptoKey; namen: CryptoKey; server: string; /** Wer über die vier Ziffern kam, hat weniger Platz (Bytes); der Server nennt ihn */ platz?: number };
type Kopplung = { /** So heißt dieses Gerät im Portemonnaie, vom Menschen beim Verbinden eingetragen */ name: string; geheim: Uint8Array; /** Kennzeichen genau dieser Verbindung: jedes neue Verbinden gibt einen anderen Wert, auch die Rückkehr zum selben Portemonnaie */ bindung: string; server: string; /** Code der App, mit dem die Geräte verbunden sind; leer bei Name und eigenem Code */ appCode: string; /** Welche anderen Geräte einen Code haben, nur als Kennzeichen */ codes: Array<{ id: string; name: string; kennzeichen: string; /** letztes Lebenszeichen im Heft: die jüngste Änderung von diesem Gerät */ am: number }>; zuletzt: number; fehler: string };
/** Andere, nicht abgemeldete Geräte, die einen Code haben, samt ihrem letzten Lebenszeichen. */
function codesAus(heft: Record<string, Record<string, [unknown, number, string]>>, ich: string): Kopplung["codes"] { const l = Object.entries(heft).filter(([id, d]) => id.startsWith("g:") && id !== `g:${ich}` && !d._weg?.[0] && d.k?.[0]).map(([id, d]) => ({ id: id.slice(2), name: String(d.name?.[0] || "Gerät"), kennzeichen: String(d.k![0]), am: 0 })); if (!l.length) return l;
  const am = new Map<string, number>(); for (const d of Object.values(heft)) for (const f of Object.values(d)) if (Array.isArray(f) && f[1] > (am.get(f[2]) || 0)) am.set(f[2], f[1]); return l.map((x) => ({ ...x, am: am.get(x.id) || 0 })).sort((a, b) => b.am - a.am || (a.id < b.id ? -1 : 1)); }
/** Der lange Schlüssel aus dem Portemonnaie-Abgleich dieses Geräts (portemonnaie/src/abgleich.ts), oder null: nicht verbunden. */
async function kopplung(kennung: string): Promise<Kopplung | null> {
  const d = await db(NAMEN.verbindung, undefined, []); if (!d) return null;
  try { if (!d.objectStoreNames.contains("a")) return null; const a = await new Promise<{ schluessel: { iv: Uint8Array; ct: ArrayBuffer }; riegel: CryptoKey; /** beim Verbinden gewürfelt */ geraet?: string; name?: string; server?: string; appCode?: { iv: Uint8Array; ct: ArrayBuffer }; heft?: Record<string, Record<string, [unknown, number, string]>>; zuletzt?: number; fehler?: string } | undefined>((ja, nein) => { const r = d.transaction("a").objectStore("a").get(NAMEN.eintrag || kennung); r.onsuccess = () => ja(r.result); r.onerror = () => nein(r.error); });
    if (!a) return null; const geheim = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: a.schluessel.iv as BufferSource }, a.riegel, a.schluessel.ct)); return { name: String(a.name || "").trim(), codes: codesAus(a.heft || {}, a.geraet || ""), zuletzt: a.zuletzt || 0, fehler: a.fehler || "", geheim, bindung: hex(await hkdf(geheim, FORMAT, `bindung|${a.geraet || ""}`, 16)), server: (globalThis as { __paAbgleichServer?: string }).__paAbgleichServer || a.server || SERVER, appCode: a.appCode ? await crypto.subtle.decrypt({ name: "AES-GCM", iv: a.appCode.iv as BufferSource }, a.riegel, a.appCode.ct).then((x) => dec.decode(x), () => "") : "" }; } finally { d.close(); }
}
async function bund(k: Kopplung, code: Uint8Array): Promise<Bund> { const beide = new Uint8Array(k.geheim.length + code.length); beide.set(k.geheim); beide.set(code, k.geheim.length); const g = await hkdf(beide, FORMAT, NAMEN.zweck), t = (w: string, n = 32) => hkdf(g, FORMAT, w, n);
  return { fach: hex(await t("fach", 16)), token: hex(await t("token")), server: k.server, inhalt: await crypto.subtle.importKey("raw", await t("inhalt") as BufferSource, "AES-GCM", false, ["encrypt", "decrypt"]), namen: await crypto.subtle.importKey("raw", await t("namen") as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]) }; }
const teilName = async (b: Bund, teil: string) => hex(await crypto.subtle.sign("HMAC", b.namen, enc.encode(teil))).slice(0, 32);
const strom = async (b: Uint8Array, s: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(s as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
async function zu(b: Bund, name: string, roh: Uint8Array): Promise<Uint8Array> { const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(`${FORMAT}|${b.fach}|${name}`) }, b.inhalt, roh as BufferSource)), aus = new Uint8Array(12 + ct.length); aus.set(iv); aus.set(ct, 12); return aus; }
const auf = async (b: Bund, name: string, roh: Uint8Array) => new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: roh.slice(0, 12), additionalData: enc.encode(`${FORMAT}|${b.fach}|${name}`) }, b.inhalt, roh.slice(12)));

// ---------- Netz ----------
class Satz extends Error { constructor(text: string, readonly art = "") { super(text); } }
const SAETZE: Record<string, string> = { voll: "Auf dem Server ist gerade kein Platz.", zu_viele: "Mit diesem Zugang sind schon zu viele Abgleiche eingerichtet.", beendet: "Dieser Abgleich wurde beendet. Tippe auf „Code“ und lass dir einen neuen geben.", fach: "Der Abgleich wurde beendet. Bitte die Geräte neu verbinden." };
const internetAus = () => { const p = (globalThis as unknown as { PBNetwork?: { ready: boolean; offline: boolean } }).PBNetwork; return !!p && (!p.ready || p.offline); };
/** Mobile Daten (oder „Datensparen“)? Unbekannt zählt als WLAN, z. B. am PC. */
export const mobileDaten = () => { const c = (navigator as unknown as { connection?: { type?: string; saveData?: boolean } }).connection; return !!c && !(globalThis as { __mobilAlt?: boolean }).__mobilAlt /* nur Gegenprobe */ && (c.type === "cellular" || c.saveData === true); };
/** Der Treffpunkt zweier Geräte (QR-Code, lib/verbinden-qr.ts): derselbe Server, ohne Fach. */
export async function treffpunktRuf(server: string, pfad: string, o: { method?: string; json?: unknown; ausweis?: string }): Promise<Response> {
  if (internetAus()) throw new Satz("Das Internet ist in der App ausgeschaltet. Schalte es oben im Kopf ein, dann noch einmal.", "aus"); const ort = (globalThis as { __paAbgleichServer?: string }).__paAbgleichServer || server || SERVER;
  return fetch(`${ort}/api/briefkasten${pfad}`, { method: o.method || "GET", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(30_000), headers: { ...(o.ausweis ? { "x-gast": o.ausweis } : {}), ...(o.json ? { "content-type": "application/json" } : {}) }, body: o.json ? JSON.stringify(o.json) : undefined });
}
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
  const lies = async () => { const d = await gut<{ teile: Record<string, number>; platz?: number }>(await ruf(b, pfad(b), { token: b.token })); b.platz = d.platz; return new Map(Object.entries(d.teile)); };
  try { return await lies(); } catch (e) { if (!(e instanceof Satz && e.art === "fach")) throw e; }
  const p = "private-akte-abgleich-1", haupt = { fach: hex(await hkdf(k.geheim, p, "fach", 16)), token: hex(await hkdf(k.geheim, p, "token")) }, r = await ruf(b, `/${haupt.fach}/tuer`, { method: "POST", json: { fach: b.fach, token: b.token }, token: haupt.token }); if (r.status !== 409) await gut(r); return lies();
}
async function holeTeil(b: Bund, name: string): Promise<{ roh: Uint8Array; stand: number } | null> { const r = await ruf(b, pfad(b, name), { token: b.token }); if (r.status === 404) return null; if (!r.ok) await gut(r); const stand = Number(r.headers.get("x-stand")); try { return { roh: await auf(b, name, new Uint8Array(await r.arrayBuffer())), stand }; } catch { return null; /* unlesbar = fehlt, das andere Gerät legt es neu hin */ } }
/** Legt einen Teil hin; liegt dort schon etwas anderes als erwartet, wird dessen Stand genommen (jeder schreibt nur seine eigenen Teile, außer der Geräteliste). */
async function legeTeil(b: Bund, name: string, roh: Uint8Array, stand: number, eigen = false): Promise<number> { const bytes = await zu(b, name, roh); for (let i = 0; ; i++) { const r = await ruf(b, pfad(b, name), { method: "PUT", bytes, token: b.token, stand }); if (r.status === 409 && eigen) throw new Satz("Ein zweites Gerät hat gerade unter derselben Kennung geschrieben.", "doppelt"); if (r.status === 409 && i < 4) { stand = Number((await r.json().catch(() => ({})) as { stand?: number }).stand) || 0; continue; } return (await gut<{ stand: number }>(r)).stand; } }
const packen = async (x: unknown) => strom(enc.encode(JSON.stringify(x)), new CompressionStream("gzip")), auspacken = async <T>(b: Uint8Array) => JSON.parse(dec.decode(await strom(b, new DecompressionStream("gzip")))) as T;

// ---------- Texte (der ganze gelesene Text je Brief liegt neben dem Verzeichnis; `dokument` ist hier die gemeinsame Kennung) ----------
type Textfach = { texte: Array<VolltextDatei & { /** Datei, aus der er gelesen wurde */ summe: string }> };
const textFach = (uid: string) => { let h = 0; for (let i = 0; i < uid.length; i++) h = (Math.imul(h, 31) + uid.charCodeAt(i)) >>> 0; return `text${h % TEXTFAECHER}`; };

// ---------- Schalter und Antworten ----------
let laeuft: Promise<void> | null = null, nochmal = false, fortschritt = { text: "", holen: 0, geben: 0, liegt: 0, wartetWlan: 0, unvollstaendig: "" }; const hoerer = new Set<() => void>();
const melden = () => { for (const h of hoerer) h(); }; export const beiAenderung = (h: () => void) => { hoerer.add(h); return () => { hoerer.delete(h); }; };
const kennungVon = async (h: FileSystemDirectoryHandle) => (await getVaultSummary(h)).vaultId;
/* Schalter und Antworten liegen neben dem Merker der Runde: ein Tipp wartet nie auf eine laufende Runde, und die Runde überschreibt ihn nicht. */
const tippLesen = async <T>(k: string, sonst: T): Promise<T> => (await tx<T | undefined>("merk", "readonly", (s) => s.get(k))) ?? sonst, tippen = (k: string, x: unknown) => tx("merk", "readwrite", (s) => s.put(x, k));
type Antworten = Record<string, Antwort>; const anKey = (id: string) => `${id}|an`, antwortKey = (id: string) => `${id}|antwort`, antwortenLesen = (id: string) => tippLesen<Antworten>(antwortKey(id), {});
/** Der Code dieses Geräts samt daraus gedehntem Schlüssel, hinter einem Riegel, den der Browser nie herausgibt. */
const codeKey = (id: string) => `${id}|code`; type Verwahrt = { riegel: CryptoKey; iv: Uint8Array; ct: ArrayBuffer };
type Eigen = { code: string; schluessel: Uint8Array; /** Die Verbindung, für die er eingegeben oder bestätigt wurde */ bindung?: string };
async function codeVon(id: string): Promise<Eigen | null> { const v = await tippLesen<Verwahrt | null>(codeKey(id), null); if (!v) return null; const d = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: v.iv as BufferSource }, v.riegel, v.ct))) as { code: string; schluessel: number[]; bindung?: string }; return { code: d.code, schluessel: Uint8Array.from(d.schluessel), bindung: d.bindung }; }
async function codeMerken(id: string, code: string, bindung: string, alt: Eigen | null): Promise<void> { const schluessel = alt?.code === code ? alt.schluessel : await codeSchluessel(code, NAMEN.zweck), riegel = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]), iv = crypto.getRandomValues(new Uint8Array(12));
  await tippen(codeKey(id), { riegel, iv, ct: await crypto.subtle.encrypt({ name: "AES-GCM", iv }, riegel, enc.encode(JSON.stringify({ code, schluessel: [...schluessel], bindung }))) } satisfies Verwahrt); }
/** Der Code, der beim Einschalten gilt: der in dieser Verbindung schon bestätigte, sonst der, mit dem die Geräte verbunden sind (ein Code für alles). ⛔ Nie einer aus einer früheren Verbindung: den kann ein anderer Mensch kennen (Fund HS-GELD 30.12.2026). */
const geltend = (k: Kopplung | null, c: Eigen | null) => k && c?.bindung === k.bindung ? c.code : k?.appCode || "";
/* ⛔ Der Haken gehört zu genau EINER Verbindung (Fund HS-WPP 30.12.2026): wer sein Gerät abmeldet und sich mit dem Portemonnaie eines anderen Menschen verbindet, dessen Haken stand noch auf „an“, und mit dem Code des anderen gingen
   alle Briefe hinüber und herüber, ohne Frage. Darum: jede neue Verbindung ist aus, eingeschaltet wird nur nach der Frage, und in einer Runde wird nie ein Code übernommen. */
async function istAn(id: string, k: Kopplung | null): Promise<boolean> {
  const v = await tippLesen<boolean | string>(anKey(id), false), c = await codeVon(id);
  // Haken und Code aus 2.28.155 und früher tragen noch keine Verbindung: sie gelten für die von damals. Damals gab es noch keinen Code der Geräte; ist einer da oder gar keine Verbindung, ist sie nicht mehr dieselbe
  if (c && c.bindung === undefined) { const hier = k && !k.appCode ? k.bindung : ""; await codeMerken(id, c.code, hier, c); if (v === true) await tippen(anKey(id), hier || false); return v === true && !!hier; }
  // `true` bei schon umgeschriebenem Code: ein zweiter Aufruf kam zwischen die zwei Schritte oben, oder die App endete dort. Der Haken gilt (Fund HS-WPP 01.01.2027)
  return !!k && (v === k.bindung || (v === true && !!c && c.bindung === k.bindung && !(globalThis as { __hakenAlt?: boolean }).__hakenAlt /* nur Gegenprobe */));
}
const nochAn = async (id: string, b: { bindung: string }) => { const k = await kopplung(id); return k?.bindung === b.bindung && await istAn(id, k); };
/** `vor`: „Neuen geben“ bei einem bestehenden Code: der neue soll der gültige sein (kleinstes Kennzeichen), die anderen Geräte tippen ihn ein. Bis zu 25 Würfe (je vier zugleich, hört beim ersten passenden auf) reichen meistens; sonst fragt die App eben hier nach dem alten, es gibt trotzdem genau EIN Gerät ein. */
export async function codeVorschlagen(vor?: FileSystemDirectoryHandle): Promise<string> { let gut = await codeNeu(); if (!vor) return codeZeigen(gut);
  const id = await kennungVon(vor), k = await kopplung(id).catch(() => null), alt = geltend(k, await codeVon(id).catch(() => null)), da = [...(k?.codes || []).map((x) => x.kennzeichen), ...(alt ? [await codeKennzeichen(alt)] : [])].sort()[0]; if (!da) return codeZeigen(gut);
  let z = await codeKennzeichen(gut); for (let i = 0; i < 6 && z >= da; i++) for (const [n, y] of await Promise.all([0, 1, 2, 3].map(async () => { const n = await codeNeu(); return [n, await codeKennzeichen(n)] as const; }))) if (y < z) { gut = n; z = y; } return codeZeigen(gut); }
/* ⚠ Das Fach zum alten Code wird nie beendet: der Server merkt sich „beendet“ für immer. Geben zwei Geräte gleichzeitig den Code des anderen ein, wäre sonst keiner der beiden Codes mehr zu gebrauchen. Seine Teile verfallen nach sieben Tagen. */
/** Merkt den Code und schaltet ein. „falsch“: diesen Code hat keine App vergeben (oder vertippt), es ändert sich nichts. Wirft, wenn das Merken scheitert. */
export async function mitCodeEinschalten(handle: FileSystemDirectoryHandle, eingabe: string, /** von Hand neu gegeben, nicht eingegeben */ selbstNeu = false): Promise<"ok" | "falsch"> {
  const code = await codeLesen(eingabe); if (!code) return "falsch"; const id = await kennungVon(handle), alt = await codeVon(id).catch(() => null);
  const k = await kopplung(id); if (!k) throw new Error("Die Geräte sind nicht verbunden."); if (alt?.code !== code || alt.bindung !== k.bindung) await codeMerken(id, code, k.bindung, alt);
  await tippen(neuKey(id), selbstNeu ? await codeKennzeichen(code) : ""); await einschalten(handle, true); return "ok";
}
const kamKey = (id: string) => `${id}|kam`;
/** Kennungen der Unterlagen, die über den Server von einem anderen Gerät kamen. Das Portemonnaie zählt Bons darunter nicht noch einmal: das hat das Gerät getan, das sie eingelesen hat (Fund 30.12.2026). */
export const vomServer = async (handle: FileSystemDirectoryHandle): Promise<string[]> => tippLesen<string[]>(kamKey(await kennungVon(handle)), []);
export const schluesselVon = (o: Unterschied) => `${o.uid}|${o.geraet}`;
const beantwortet = (a: Antworten, o: Unterschied) => { const w = a[schluesselVon(o)]; return !!w && w.hier === o.hier && w.dort === o.dort; };
/** Antworten auf dieses Gerät, die verbraucht sind oder zu keiner heutigen Frage mehr passen, verschwinden – sonst entschiede eine alte Antwort später still etwas Neues. */
async function antwortenRaeumen(id: string, geraet: string, gelesen: Antworten, behalten: ReadonlySet<string>) { const a = await antwortenLesen(id); let n = 0; for (const [k, w] of Object.entries(gelesen)) if (k.endsWith(`|${geraet}`) && !behalten.has(k.slice(0, -geraet.length - 1)) && JSON.stringify(a[k]) === JSON.stringify(w)) { delete a[k]; n++; } if (n) await tippen(antwortKey(id), a); }
const fremdKey = (id: string) => `${id}|fremdcodes`, neuKey = (id: string) => `${id}|codeneu`;
async function andererCode(id: string, k: Kopplung | null, c: Eigen | null, an: boolean): Promise<AndererCode> { const l = k?.codes || []; if (!an || !c || !l.length) return KEIN_ANDERER; const mein = await codeKennzeichen(geltend(k, c)); return andererCodeVon(mein, l, { nichtMeine: await tippLesen<string[]>(fremdKey(id), []), selbstNeu: await tippLesen(neuKey(id), "") === mein, jetzt: Date.now() }); }
/** „Das ist nicht mein Gerät“: dieser Code zählt hier nicht mehr. */
export async function nichtMeinGeraet(handle: FileSystemDirectoryHandle, kennzeichen: string): Promise<void> { const id = await kennungVon(handle); await tippen(fremdKey(id), [...new Set([...await tippLesen<string[]>(fremdKey(id), []), kennzeichen])]); melden(); }
export async function stand(handle: FileSystemDirectoryHandle): Promise<Stand> { const id = await kennungVon(handle), [k, m, antworten] = await Promise.all([kopplung(id).catch(() => undefined), merkLesen(id), antwortenLesen(id)]), an = k !== undefined && await istAn(id, k), c = await codeVon(id).catch(() => null); return { verbunden: !!k, netz: { zuletzt: Math.max(k?.zuletzt || 0, k && an ? m.zuletzt : 0), fehler: k?.fehler || "" }, an: !!k && !!c && an, code: codeZeigen(geltend(k || null, c)), codeBei: k && !geltend(k, c) ? k.codes[0]?.name || "" : "", ...await andererCode(id, k || null, c, an).catch(() => KEIN_ANDERER).then((x) => ({ andererCode: x.name, codeHier: x.hier, andererLeise: x.leise, andererKennzeichen: x.kennzeichen })), laeuft: !!laeuft, geraete: [...new Set(Object.values(m.fern).map((x) => x.zettel.name))], zuletzt: m.zuletzt, fehler: m.fehler, angehalten, dranbleiben: dienst.aktiv() && arbeitDienst.moeglich(), offen: m.offen.filter((o) => !beantwortet(antworten, o)), ...fortschritt }; }
/** Einschalten nur nach der Frage, dass alle Geräte mit diesem Code alle Briefe bekommen (Karte). Gilt für die Verbindung von jetzt; ohne Code oder Verbindung bleibt es aus. */
export async function einschalten(handle: FileSystemDirectoryHandle, an: boolean): Promise<void> { const id = await kennungVon(handle); if (an) { const k = await kopplung(id), c = await codeVon(id), code = geltend(k, c); if (!k || !code) return; if (c?.code !== code || c.bindung !== k.bindung) await codeMerken(id, code, k.bindung, c); await tippen(anKey(id), k.bindung); } else { await tippen(anKey(id), false); dortMerken(null); } melden(); if (an) void abgleichen(handle); }
export async function entscheiden(handle: FileSystemDirectoryHandle, liste: Array<{ o: Unterschied; wahl: Seite }>): Promise<void> { const k = await kennungVon(handle); await tippen(antwortKey(k), { ...(await antwortenLesen(k)), ...Object.fromEntries(liste.map(({ o, wahl }) => [schluesselVon(o), { hier: o.hier, dort: o.dort, wahl }])) }); melden(); await abgleichen(handle); }
/** Alle offenen Unterschiede auf einmal: jeweils die zuletzt geänderte Fassung. Bei drei Geräten zählt je Eintrag nur eine Frage, die übrigen kommen danach. */
/** Überall die Fassung dieses Geräts. */
export const hiesigeNehmen = (handle: FileSystemDirectoryHandle, offen: Unterschied[]) => entscheiden(handle, offen.map((o) => ({ o, wahl: "hier" as const })));
export const neuereNehmen = (handle: FileSystemDirectoryHandle, offen: Unterschied[]) => entscheiden(handle, offen.filter((o, i) => offen.findIndex((x) => x.uid === o.uid) === i).map((o) => ({ o, wahl: (Date.parse(o.dortZeit || "") || 0) > (Date.parse(o.hierZeit || "") || 0) ? "dort" as const : "hier" as const })));

// ---------- Ablauf ----------
const allein = <T>(tun: () => Promise<T>): Promise<T> => { const l = (navigator as Navigator | undefined)?.locks; return l ? l.request(NAMEN.sperre, tun) as Promise<T> : tun(); };
/** EIN Dienst für den ganzen Umzug der Briefe, auf beiden Geräten (2.28.158, Gerätetest 31.12.2026: „dass nicht jeder dann an seinem Handy Stunden sitzt“). Er beginnt, wenn mehr als ein paar Briefe wirklich
 *  gehen oder kommen, und bleibt über die Runden stehen, auch wenn gerade auf das andere Gerät gewartet wird. Beim Warten sieht die App immer seltener nach (15 s, 1 min, 5 min), über mobile Daten nur mit dem Haken.
 *  Er endet, wenn nichts mehr offen ist, oder eine halbe Stunde, nachdem zuletzt ein Brief ging oder kam; Warten allein verlängert nichts. „Anhalten“ in der Mitteilung gilt, bis der Mensch weitermacht oder die App neu öffnet. */
export const DIENST_FRIST_MS = 30 * 60_000, HOLEN_AM_STUECK_MS = 5 * 60_000, NACHSEHEN_STUFEN = [15_000, 15_000, 15_000, 15_000, 60_000, 60_000, 60_000, 300_000];
const probe = () => (globalThis as { __dienstProbe?: { frist?: number; stufen?: number[]; schub?: number } }).__dienstProbe; // nur Proben: kurze Zeiten
const dienst = dienstOffen({ art: "abgleich", titel: "Briefe zwischen deinen Geräten", nurFortschritt: true, fristMs: () => probe()?.frist ?? DIENST_FRIST_MS, abgelaufen: () => { clearTimeout(naechste); melden(); } }); let angehalten = false, naechste: ReturnType<typeof setTimeout> | undefined, letzterText = "", ohneFortschritt = 0, zuletztOffen = 0;
/** Ein Brief ist wirklich gegangen, gekommen oder drüben angekommen. */
const bewegt = () => { ohneFortschritt = 0; dienst.bewegt(); };
const offenZahl = () => fortschritt.holen + fortschritt.geben;
/** in dieser Runde ließ sich ein eigener Brief nicht lesen (Pro-Tresor zu) */
let gesperrt = false; type Ausgang = "fertig" | "gestoert" | "aus";
async function nachDerRunde(handle: FileSystemDirectoryHandle, wie: Ausgang): Promise<void> {
  clearTimeout(naechste); if (!dienst.aktiv()) return; if (await dienst.angehalten()) { angehalten = true; dienst.ende(); melden(); return; }
  if (wie === "aus" || (wie === "fertig" && fortschritt.wartetWlan)) { dienst.ende(); melden(); return; } // ausgeschaltet, Internet aus oder wartet auf WLAN: nichts wachhalten
  // „Abgeglichen“ nur nach einer Runde ohne Störung, in der auch der Stand der anderen ganz da war
  if (wie === "fertig" && !offenZahl() && !fortschritt.unvollstaendig) { dienst.ende(); letzterText = ""; await (fortschritt.liegt ? arbeitDienst.fertig("Briefe sind hingelegt", "Alles hingelegt, das andere Gerät holt es noch.") : arbeitDienst.fertig("Briefe sind abgeglichen", "Auf diesem Gerät ist nichts mehr offen.")); melden(); return; }
  if (mobileDaten() && !mobilGemerkt()) { dienst.ende(); melden(); return; }
  if (wie === "fertig") zuletztOffen = offenZahl(); const n = zuletztOffen, text = `${n ? `${n === 1 ? "Noch 1 Brief" : `Noch ${n} Briefe`} · ` : ""}${wie === "gestoert" ? "versucht es gleich noch einmal" : gesperrt ? "nicht lesbar, ist der Tresor offen?" : "wartet auf das andere Gerät"}`;
  if (text !== letzterText || (globalThis as { __dienstOhneFrist?: boolean }).__dienstOhneFrist) { letzterText = text; dienst.stand(text); }
  const stufen = probe()?.stufen || NACHSEHEN_STUFEN; naechste = setTimeout(() => void abgleichen(handle), stufen[Math.min(ohneFortschritt++, stufen.length - 1)]);
}
/** Eine Runde; läuft schon eine, folgt danach noch eine. `hand` = der Mensch hat getippt. `mobil` = der Mensch hat „trotzdem“ getippt. */
export function abgleichen(handle: FileSystemDirectoryHandle, o: { mobil?: boolean; hand?: boolean } = {}): Promise<void> {
  if (o.hand || o.mobil) { angehalten = false; ohneFortschritt = 0; dienst.wecken(); } if (angehalten) return laeuft || Promise.resolve();
  if (laeuft) { nochmal = true; return laeuft; }
  let wie: Ausgang = "aus"; laeuft = allein(async () => { if (await runde(handle, !!o.mobil)) wie = "fertig"; }).catch((e) => { wie = e instanceof Satz && e.art === "aus" ? "aus" : "gestoert"; }).finally(() => { laeuft = null; fortschritt = { ...fortschritt, text: "" }; melden(); if (nochmal) { nochmal = false; void abgleichen(handle, o); } else void nachDerRunde(handle, wie); }); melden(); return laeuft;
}
const lesen = async (handle: FileSystemDirectoryHandle) => { const r = await akteFuerAbgleich(handle), akte = r.akte as unknown as Akte; return { akte, revision: r.revision, linie: r.linie, ohne: beispielIdsVon(akte as never), register: { linie: r.linie, revision: r.revision, auditLog: akte.auditLog } }; };
/** Trägt nach, was sich hier geändert hat. Braucht kein Netz: so fällt auch ohne Internet auf, wenn eine ältere Sicherung zurückgeholt wurde. */
async function buchFuehren(handle: FileSystemDirectoryHandle, m: Merk) { const r = await lesen(handle), buch = structuredClone(m.buch || buchNeu(crypto.randomUUID())); const l = lageVon(r.akte, r.ohne); nachtragen(buch, l, zurueckgeholt(r.register, buch.spur)); if (!m.buch) geloeschtesVermerken(buch, r.akte, l); buch.spur = spurVon(r.register); m.buch = buch; return { ...r, buch }; }

/** true = ohne Störung zu Ende, false = ausgeschaltet; bei einer Störung wirft sie. */
async function runde(handle: FileSystemDirectoryHandle, mobilErlaubt: boolean): Promise<boolean> {
  const id = await kennungVon(handle), m = await merkLesen(id), k = await kopplung(id); if (!(await istAn(id, k)) || !k) { if (!(globalThis as { __dortBleibt?: boolean }).__dortBleibt /* nur Gegenprobe */) dortMerken(null); /* getrennt, neu verbunden oder aus: die Sicherung dort ist nicht mehr die dieser Akte (Fund HS-GELD 31.12.2026) */ return false; } const c = await codeVon(id); if (!c || c.bindung !== k.bindung) return false; // ohne Code der App geht kein Brief hinaus
  let halt = false; const beginn = Date.now(); gesperrt = false;
  try {
    await rettungAbwarten(handle); await buchFuehren(handle, m); await merken(id, m); if (internetAus()) throw new Satz(INTERNET_AUS, "aus");
    const b = await bund(k, c.schluessel), sparen = () => mobileDaten() && !mobilErlaubt && !mobilGemerkt(), /** Vor jedem Teil neu gefragt: fällt das WLAN mitten in der Runde weg, hält sie an, statt über mobile Daten weiterzugehen (Fund HS-WPP 31.12.2026) */ bremst = (rest: number) => rest > MOBIL_FREI && sparen() && !(globalThis as { __netzEinmal?: boolean }).__netzEinmal /* nur Gegenprobe */, da = await liste(b, k); if (m.fach !== b.fach) Object.assign(m, { fach: b.fach, fern: {}, gelegt: {}, dateien: {}, texte: {}, marken: [] });
    const sagen = (text: string, x: Partial<typeof fortschritt> = {}) => { fortschritt = { ...fortschritt, ...x, text }; melden(); };
    sagen("Sieht nach, was neu ist …", { holen: 0, geben: 0, liegt: 0, wartetWlan: 0, unvollstaendig: "" });
    // 1. Wer macht mit? Liegt unter der eigenen Kennung ein fremder Zettel, benutzt ein zweites Gerät dieselbe (App mitsamt Daten kopiert).
    const kernName = await teilName(b, "kern"); type Kern = { v: 1; geraete: Record<string, { name: string; zeit: number }> }; const kernLesen = async () => { const t = await holeTeil(b, kernName); return { kern: t ? await auspacken<Kern>(t.roh) : { v: 1, geraete: {} } as Kern, stand: t?.stand || 0 }; };
    let { kern, stand: kernStand } = da.has(kernName) ? await kernLesen() : { kern: { v: 1, geraete: {} } as Kern, stand: 0 }, doppelt = false; const altIch = m.buch!.ich;
    { const zn = await teilName(b, `z|${altIch}`), s = da.get(zn); if (s !== undefined && m.gelegt[`z|${altIch}`]?.stand !== s) { const t = await holeTeil(b, zn), z = t && await auspacken<Zettel>(t.roh).catch(() => null); doppelt = !!z && !m.marken.includes(z.marke); } }
    // 2. Stände der anderen: Zettel, dann nur die Fächer, die sich geändert haben. `wach` = sein Zettel liegt noch da; wer länger als sieben Tage fehlt, bekommt keine Dateien hingelegt, bis er sich wieder meldet.
    const wach = new Set<string>(), halb = new Set<string>(); if (!doppelt) delete m.fern[altIch];
    for (const g of Object.keys(kern.geraete)) { if (g === altIch && !doppelt) continue; const zn = await teilName(b, `z|${g}`), s = da.get(zn); if (s === undefined) continue; wach.add(g); if (m.fern[g]?.stand === s) continue; const t = await holeTeil(b, zn); if (!t) { halb.add(g); continue; } const zettel = await auspacken<Zettel>(t.roh); if (zettel.v !== 2) throw new Satz("Das andere Gerät hat eine andere Fassung der App. Bitte beide Geräte aktualisieren.");
      let ganz = true, texteDa = true; for (const [f, summe] of Object.entries(zettel.faecher)) { if ((await fernLesen(id, g, f))?.summe === summe) continue; const x = await holeTeil(b, await teilName(b, `f|${g}|${f}`)); const inhalt = x && dec.decode(await strom(x.roh, new DecompressionStream("gzip"))); if (!inhalt || await sha(inhalt) !== summe) { if (f.startsWith("text")) texteDa = false; else ganz = false; continue; } await fernMerken(id, g, f, { summe, inhalt }); }
      if (ganz) { m.fern[g] = { stand: texteDa ? t.stand : -1, zettel }; await merken(id, m); } else halb.add(g); } // wird gerade hingelegt: beim nächsten Mal
    const fernVon = async (g: string): Promise<Fern | null> => { const z = m.fern[g].zettel, l: Fachinhalt[] = []; for (const [f, summe] of Object.entries(z.faecher)) { if (f.startsWith("text")) continue; const x = await fernLesen(id, g, f); if (x?.summe !== summe) return null; l.push(JSON.parse(x.inhalt) as Fachinhalt); } return fernAus(g, z.name, l, z.will); };
    const staende = new Map<string, Fern>(); for (const g of Object.keys(m.fern)) { const f = await fernVon(g); if (f) staende.set(g, f); else { m.fern[g].stand = -1; halb.add(g); } }
    // 3. Kennt jemand unter dieser Kennung einen höheren Zähler, als von hier je hingelegt wurde, wurde sie doppelt benutzt (oder Akte und Merker zusammen zurückgespielt): neue Kennung, vor dem Zusammenführen.
    if (doppelt || gesehen(altIch, staende.values()) > m.gelegtBis) { neueKennung(m.buch!, m.gelegtBis, crypto.randomUUID(), staende.values()); Object.assign(m, { gelegt: {}, dateien: {}, marken: [], gelegtBis: 0 }); await merken(id, m); }
    const ich = m.buch!.ich, name = k.name || geraetKennung().name;
    for (let i = 0; i < 6; i++) { const e = kern.geraete[ich]; if (e && e.name === name && Math.abs(Date.now() - e.zeit) < TAG) break;
      kern.geraete[ich] = { name, zeit: Date.now() }; const r = await ruf(b, pfad(b, kernName), { method: "PUT", bytes: await zu(b, kernName, await packen(kern)), token: b.token, stand: kernStand }); if (r.status !== 409) { await gut(r); break; } await new Promise((x) => setTimeout(x, 100 + Math.random() * 400)); ({ kern, stand: kernStand } = await kernLesen()); }
    if (halb.size) fortschritt.unvollstaendig = [...halb].map((g) => kern.geraete[g]?.name || "").filter(Boolean).join(", ");
    // 4. Zusammenführen: erst die Dateien, dann die Einträge dazu, in kleinen Schritten
    // 2.28.157: auch das Holen läuft weiter, wenn der Bildschirm ausgeht; gespeichert wird alle zehn Briefe, die Anzeige zählt, was noch fehlt (Gerätebefund 31.12.2026: nach dem Standby begann sie wieder bei 1)
    const andere: Fern[] = [], will = new Set<string>(), kommt = new Set<string>(); m.offen = [];
    for (const [g, fern] of staende) {
      const nichtHier = new Set<string>();
      for (;;) {
        if (!(await nochAn(id, k))) return false; const antworten = await antwortenLesen(id), { akte, revision, ohne, buch } = await buchFuehren(handle, m), eigene = new Map((akte.documents as unknown as LocalDocument[]).map((d) => [d.id, d])), summenHier = new Set(akte.documents.flatMap((d) => summenVon(d)).filter((s) => !nichtHier.has(s))), geholt = new Map<string, File>(); let bytes = 0, rest = false;
        const rechne = () => zusammenfuehren(akte, buch, fern, { ohne, antworten, dateiDa: (s) => geholt.has(s) || summenHier.has(s) }); let r = rechne();
        const dort: string[] = []; for (const s of r.will) if (da.has(await teilName(b, `d|${s}|0`))) dort.push(s); const nachSumme = new Map([...fern.e.values()].filter((e) => e.b === "documents").flatMap((e) => summenVon(e.x).map((s) => [s, e.x] as const))), menge = dort.reduce((n, s) => n + Number(nachSumme.get(s)?.sizeBytes || 0), 0);
        let nochZuHolen = menge; if (dort.length && sparen() && menge > MOBIL_FREI) fortschritt.wartetWlan += menge;
        else for (const [i, s] of dort.entries()) { if (bremst(nochZuHolen)) { fortschritt.wartetWlan += nochZuHolen; break; } if (geholt.size >= 10 || bytes > 12_000_000) { rest = true; break; } const alle = Math.max(dort.length, [...fern.e.values()].filter((e) => e.b === "documents").length), text = `Holt Briefe: noch ${dort.length - i} von ${alle} …`; sagen(text, { holen: dort.length - i }); if (dort.length > 3) dienst.start(text); dienst.stand(text, alle - dort.length + i, alle); if (await dienst.angehalten()) { halt = true; break; } const x = nachSumme.get(s), f = await holeDatei(b, s, String(x?.originalName || "Datei"), String(x?.mimeType || ""), (schon) => !bremst(nochZuHolen - schon)); if (f === "netz") { fortschritt.wartetWlan += nochZuHolen; break; } nochZuHolen -= Number(x?.sizeBytes || 0); if (f) { geholt.set(s, f); bytes += f.size; bewegt(); } }
        if (geholt.size) r = rechne();
        const lokal = async (s: string): Promise<File | null> => { if (geholt.has(s)) return geholt.get(s)!; for (const d of eigene.values()) { if (d.checksum === s) { const f = await dokumentDateiOderNull(handle, d); if (f && await fileChecksum(f) === s) return f; } if (d.original?.checksum === s) { const f = await originalDatei(handle, d.original).catch(() => null); if (f && await fileChecksum(f) === s) return f; } } return null; };
        const docs = r.akte.documents as unknown as LocalDocument[]; let fehlt = ""; const tresor = r.anders ? await offenerTresor(handle) : null;
        if (r.anders) for (let i = 0; i < docs.length && !fehlt; i++) { const d = docs[i], mein = eigene.get(d.id); if (mein && d.checksum === mein.checksum && d.original?.checksum === mein.original?.checksum) continue;
          if (d.checksum && d.checksum !== mein?.checksum) { const f = await lokal(d.checksum); if (!f) { fehlt = d.checksum; break; } docs[i] = await dokumentDateiAblegen(handle, { ...d, storedPath: mein?.storedPath || "" } as LocalDocument, f, tresor); }
          if (docs[i].original && docs[i].original!.checksum !== mein?.original?.checksum) { const s = docs[i].original!.checksum, o = await originalNachAbgleich(handle, docs[i], mein, () => lokal(s)); if (o.fehlt) { fehlt = s; break; } docs[i] = o.dokument; } }
        if (fehlt) { if (nichtHier.has(fehlt)) throw new Satz("Eine Datei ließ sich nicht ablegen."); nichtHier.add(fehlt); continue; } // steht im Verzeichnis, liegt aber nicht da (z. B. Pro-Tresor zu): diesen Brief zurückstellen, die übrigen gehen weiter
        const texte = await texteNehmen(handle, id, m, g, r.buch, docs, new Set([...r.offen.map((o) => o.uid), ...r.warten]));
        if (r.anders || texte.n) {
          { const da = new Set(akte.documents.map((d) => d.id)), neu = r.akte.documents.map((d) => d.id).filter((x) => !da.has(x)); if (neu.length) await tippen(kamKey(id), [...new Set([...(await tippLesen<string[]>(kamKey(id), [])), ...neu])]); } // vor dem Schreiben: bricht es danach ab, gibt es zu einer Kennung zu viel keine Unterlage
          let spur = r.buch.spur; try { await akteNachAbgleichSchreiben(handle, r.akte as never, revision, "Abgleich über den Server", `„${fern.name}“: ${r.neu} neu, ${r.uebernommen} übernommen. Nichts wurde gelöscht.`); spur = spurVon((await lesen(handle)).register); }
          catch (e) { if (/während des Abgleichs verändert|zwischenzeitlich/i.test(e instanceof Error ? e.message : "")) continue; throw e; } // inzwischen hier geändert: neu lesen und noch einmal
          r.buch.spur = spur; window.dispatchEvent(new CustomEvent(GEAENDERT));
        }
        m.buch = r.buch; Object.assign(m.texte, texte.fertig); await merken(id, m); await antwortenRaeumen(id, g, antworten, new Set(r.warten));
        // nächster Schwung. Bei einem großen Fenster zwischendurch den eigenen Stand hinlegen: sonst hört das andere Gerät eine halbe Stunde lang nichts und legt sich schlafen
        if (rest && geholt.size && !halt) { if (Date.now() - beginn < (probe()?.schub ?? HOLEN_AM_STUECK_MS)) continue; nochmal = true; }
        m.offen.push(...r.offen); for (const u of r.warten) kommt.add(u); for (const s of r.will) will.add(s); break;
      }
      fortschritt.holen = kommt.size; andere.push(fern); if (halt) break;
    }
    if (halt) { m.zuletzt = Date.now(); m.fehler = ""; await merken(id, m); return true; } // in der Mitteilung angehalten: Geholtes ist gespeichert, der Rest kommt beim nächsten Mal
    // 5. Eigenen Stand hinlegen: nur geänderte Fächer; nach vier Tagen alles neu, damit es nicht verfällt
    sagen("Legt den eigenen Stand hin …"); const jetzt = await buchFuehren(handle, m), l = lageVon(jetzt.akte, jetzt.ohne), summen: Record<string, string> = {}; let neu = false; await merken(id, m);
    /** `aus` = woran man ohne Lesen erkennt, dass nichts neu ist. Angesagt wird immer die Prüfsumme dessen, was wirklich dort liegt. */
    const legen = async (f: string, inhalt: () => Promise<{ text: string; ganz: boolean }>, aus?: string) => { const teil = `f|${ich}|${f}`, n = await teilName(b, teil), alt = m.gelegt[teil], frisch = !!alt && da.get(n) === alt.stand && Date.now() - alt.am < 4 * TAG && Date.now() >= alt.am; if (frisch && aus && alt.aus === aus) { summen[f] = alt.summe; return; } const x = await inhalt(), s = await sha(x.text); summen[f] = s; if (frisch && alt.summe === s) { if (x.ganz) alt.aus = aus; return; }
      m.gelegt[teil] = { summe: s, stand: await legeTeil(b, n, await strom(enc.encode(x.text), new CompressionStream("gzip")), da.get(n) || 0, true), am: Date.now(), ...(x.ganz && aus ? { aus } : {}) }; neu = true; };
    for (const [f, x] of Object.entries(faecher(jetzt.akte, l, jetzt.buch))) await legen(f, async () => ({ text: JSON.stringify(x), ganz: true }));
    const jeText = new Map<string, Array<{ uid: string; d: LocalDocument }>>(); for (const d of jetzt.akte.documents as unknown as LocalDocument[]) { const uid = l.uid.get(d.id)!; if (textPasst(d) && l.e.has(uid)) { const f = textFach(uid); jeText.set(f, [...(jeText.get(f) || []), { uid, d }]); } }
    for (const [f, liste] of jeText) await legen(f, async () => { const texte: Textfach["texte"] = []; for (const { uid, d } of liste.sort((x, y) => (x.uid < y.uid ? -1 : 1))) { const t = await dokumentVolltext(handle, d).catch(() => null); if (t) texte.push({ ...t, dokument: uid, summe: d.checksum || "" }); } return { text: JSON.stringify({ texte } satisfies Textfach), ganz: texte.length === liste.length }; }, liste.map(({ uid, d }) => `${uid}:${d.volltext!.am}:${d.checksum}`).sort().join("|"));
    { const teil = `z|${ich}`, n = await teilName(b, teil), alt = m.gelegt[teil], gesichert = await gesichertVon(handle).catch(() => null), zettel: Zettel = { v: 2, geraet: ich, name, marke: "", faecher: summen, will: [...will].sort(), ...(gesichert ? { gesichert } : {}) }, s = await sha(JSON.stringify(zettel)); if (neu || !alt || alt.summe !== s || da.get(n) !== alt.stand || Date.now() - alt.am > 4 * TAG || Date.now() < alt.am) { zettel.marke = crypto.randomUUID(); m.marken = [zettel.marke, ...m.marken].slice(0, 2); await merken(id, m); m.gelegt[teil] = { summe: s, stand: await legeTeil(b, n, await packen(zettel), da.get(n) || 0, true), am: Date.now() }; } }
    m.gelegtBis = jetzt.buch.n; await merken(id, m); // erst jetzt kann jemand diese Zähler kennen
    // 6. Dateien, die einem anderen Gerät fehlen
    const soll = hinaus(l, jetzt.buch, andere.filter((a) => wach.has(a.geraet))), docVon = new Map((jetzt.akte.documents as unknown as LocalDocument[]).flatMap((d) => summenVon(d as never).map((s) => [s, d] as const))), groesse = (s: string) => { const d = docVon.get(s); return Number((d?.checksum === s ? d.sizeBytes : d?.original?.sizeBytes) || 0); }, offen: string[] = [];
    for (const s of soll) { const e = m.dateien[s], erster = da.has(await teilName(b, `d|${s}|0`)); if (e && erster && da.has(await teilName(b, `d|${s}|${e.teile - 1}`)) && Date.now() - e.am < 5 * TAG) continue; if (!e && erster) { const g = groesse(s); m.dateien[s] = { teile: Math.max(1, Math.ceil(g / TEIL)), bytes: g, am: Date.now() }; continue; } /* liegt schon da: von einem dritten Gerät oder aus einem abgebrochenen Lauf – wegräumen darf jeder, sobald alle sie haben */ offen.push(s); }
    if (!halb.size) for (const [s, e] of Object.entries(m.dateien)) if (!soll.includes(s)) { for (let i = 0; i < e.teile; i++) { const n = await teilName(b, `d|${s}|${i}`), st = da.get(n); if (st !== undefined) await ruf(b, pfad(b, n), { method: "DELETE", token: b.token, stand: st }); } delete m.dateien[s]; bewegt(); } // alle haben sie: Platz machen
    const menge = offen.reduce((n, s) => n + groesse(s), 0);
    let nochZuGeben = menge; if (offen.length && sparen() && menge > MOBIL_FREI) sagen("", { geben: offen.length, wartetWlan: fortschritt.wartetWlan + menge });
    else if (offen.length) { const viel = offen.length > 3 || menge > 5_000_000;
      // Höchstens die Hälfte des Platzes: das andere Gerät braucht ihn auch, sonst stünde der Abgleich
      const fenster = Math.min(FENSTER, (b.platz || Infinity) / 2); let blieb = 0, liegt = Object.values(m.dateien).reduce((n, e) => n + e.bytes, 0);
      for (const [i, s] of offen.entries()) { if (bremst(nochZuGeben)) { blieb += offen.length - i; fortschritt.wartetWlan += nochZuGeben; break; } if (await dienst.angehalten() || (liegt && liegt + groesse(s) > fenster) || !(await nochAn(id, k))) { blieb += offen.length - i; break; } const text = `Schickt Brief ${i + 1} von ${offen.length} …`; sagen(text, { geben: offen.length - i });
        const d = docVon.get(s)!, f = d.checksum === s ? await dokumentDateiOderNull(handle, d) : await originalDatei(handle, d.original!).catch(() => null); if (!f || await fileChecksum(f) !== s) { blieb++; gesperrt = true; nochZuGeben -= groesse(s); continue; /* z. B. Pro-Tresor zu: beim nächsten Mal */ } if (viel) dienst.start(text); dienst.stand(text, i, offen.length); const teile = await legeDatei(b, s, f, da, (schon) => !bremst(nochZuGeben - schon)); if (!teile) { blieb += offen.length - i; fortschritt.wartetWlan += nochZuGeben; break; } nochZuGeben -= groesse(s); m.dateien[s] = { teile, bytes: f.size, am: Date.now() }; liegt += f.size; bewegt(); await merken(id, m); /* sonst räumte sie nach einem Abbruch niemand weg */ }
      sagen("", { geben: blieb }); }
    fortschritt.liegt = soll.filter((s) => m.dateien[s]).length;
    dortMerken({ liste: Object.values(m.fern).flatMap((x) => x.zettel.gesichert ? [{ name: x.zettel.name, am: x.zettel.gesichert }] : []), abgeglichen: fortschritt.geben ? dortStandLesen()?.abgeglichen || 0 : Date.now() });
    m.zuletzt = Date.now(); m.fehler = ""; await merken(id, m); return true;
  } catch (e) { const s = e instanceof Satz ? e : new Satz(e instanceof Error && e.message.length < 200 ? e.message : "Der Abgleich ist gestört.", "unbekannt"); await merken(id, { ...m, fehler: s.message }); throw s; }
}
/** Übernimmt gelesene Texte, die dort neuer sind als hier. Fehlt einer (Pro-Tresor dort zu), bleibt der eigene. Ändert `docs` an Ort und Stelle. */
async function texteNehmen(handle: FileSystemDirectoryHandle, id: string, m: Merk, g: string, buch: Buch, docs: LocalDocument[], unklar: ReadonlySet<string>): Promise<{ n: number; fertig: Record<string, string> }> {
  const platz = new Map(docs.map((d, i) => [d.id, i])), fertig: Record<string, string> = {}; let n = 0;
  for (const [f, summe] of Object.entries(m.fern[g].zettel.faecher)) { if (!f.startsWith("text") || m.texte[`${g}|${f}`] === summe) continue; const x = await fernLesen(id, g, f); if (x?.summe !== summe) continue; let alle = true;
    for (const roh of (JSON.parse(x.inhalt) as Textfach).texte) { const uid = buch.gleich[roh.dokument] || roh.dokument, z = buch.zeilen[uid]; if (z?.tot) continue; const i = z ? platz.get(z.id) : undefined; if (i === undefined || unklar.has(uid)) { alle = false; continue; /* der Brief kommt noch oder wird gerade gefragt */ } const d = docs[i]; if (d.checksum !== roh.summe) { alle = false; continue; /* gehört zu einer anderen Fassung der Datei */ } if (textPasst(d) && d.volltext!.am >= roh.am) continue; const t = volltextLesen(JSON.stringify({ ...roh, summe: undefined, dokument: d.id }), d.id); if (!t) continue; docs[i] = { ...d, volltext: await volltextNachAbgleich(handle, d, t) }; n++; }
    if (alle) fertig[`${g}|${f}`] = summe; }
  return { n, fertig };
}
/** Datei in Teilen; im ersten stehen Größe und Zahl der Teile. 0 = angehalten, `darf` hat vor einem weiteren Teil nein gesagt (kein WLAN mehr): ohne den ersten Teil gilt sie als nicht da. */
async function legeDatei(b: Bund, s: string, f: File, da: Map<string, number>, darf: (schon: number) => boolean): Promise<number> { const n = Math.max(1, Math.ceil(f.size / TEIL)); for (let i = n - 1; i >= 0; i--) { if (i < n - 1 && !darf(f.size - (i + 1) * TEIL)) return 0; const roh = new Uint8Array(await f.slice(i * TEIL, (i + 1) * TEIL).arrayBuffer()), kopf = enc.encode(JSON.stringify({ n, bytes: f.size })), x = new Uint8Array(2 + kopf.length + roh.length); new DataView(x.buffer).setUint16(0, kopf.length); x.set(kopf, 2); x.set(roh, 2 + kopf.length); const name = await teilName(b, `d|${s}|${i}`); await legeTeil(b, name, x, da.get(name) || 0); } return n; } // der erste Teil zuletzt: liegt er da, ist die Datei ganz
async function holeDatei(b: Bund, s: string, name: string, typ: string, darf: (schon: number) => boolean): Promise<File | "netz" | null> { const teile: Uint8Array[] = []; let n = 1; for (let i = 0; i < n; i++) { if (i && !darf(i * TEIL)) return "netz"; const t = await holeTeil(b, await teilName(b, `d|${s}|${i}`)); if (!t) return null; const l = new DataView(t.roh.buffer, t.roh.byteOffset).getUint16(0); n = (JSON.parse(dec.decode(t.roh.slice(2, 2 + l))) as { n: number }).n; teile.push(t.roh.slice(2 + l)); } const f = new File(teile as BlobPart[], name, { type: typ || "application/octet-stream" }); return await fileChecksum(f) === s ? f : null; }
