/** Die Familiengruppe auf dem Server (Klaus 01.01.2027: „bau es mit dem Haken Familie“): Schlüssel, Fach und Zettel der Familientermine. Ohne Oberfläche und ohne Speicher, für Familienakte, Private Akte und Notizblock gleich.
 *  Was gilt, rechnet lib/familientermine.ts; Regeln und Ablauf: docs/FAMILIENTERMINE.md. Server: derselbe Briefkasten wie beim Portemonnaie (Datei-Post), ein eigenes Fach.
 *  ⛔ Der Server sieht nur Verschlüsseltes. Der Schlüssel der Gruppe öffnet nur die Familientermine, nie Geld oder Briefe, und lässt sich aus keinem anderen Schlüssel rechnen (er ist gewürfelt). */
import { FORMAT, zettelLesen, type Zettel } from "./familientermine.ts";

const enc = new TextEncoder(), dec = new TextDecoder();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, "0")).join(""), zufall = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const hkdf = async (geheim: string, wozu: string, bytes = 32) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: enc.encode(FORMAT), info: enc.encode(wozu) }, await crypto.subtle.importKey("raw", Uint8Array.from(geheim.match(/../g)!, (x) => parseInt(x, 16)) as BufferSource, "HKDF", false, ["deriveBits"]), bytes * 8));
/** Zettel, die niemand mehr auffrischt, räumt der Server nach sieben Tagen weg; darum liegt jeder spätestens nach zwei Tagen neu dort. */
export const AUFFRISCHEN_MS = 2 * 864e5;
const LANG = 200_000;

export type Person = { pid: string; name: string };
/** Was ein Gerät von der Gruppe weiß. `geheim`: 64 Hex-Zeichen; `server` leer = Family-Projekt. `leute`: Namen und Kennungen für „Wer bist du?“, auch wenn gerade kein Zettel daliegt. */
export type Gruppe = { fach: string; geheim: string; server: string; leute: Person[] };
const leuteLesen = (x: unknown): Person[] => { const l = new Map<string, Person>(); for (const p of Array.isArray(x) ? x.slice(0, 40) : []) { const pid = String((p as Person)?.pid || ""), name = String((p as Person)?.name || "").replace(/\s+/g, " ").trim().slice(0, 60); if (/^[0-9a-f]{32}$/.test(pid) && name && !l.has(pid)) l.set(pid, { pid, name }); } return [...l.values()].sort((a, b) => (a.pid < b.pid ? -1 : 1)); };
const fachVon = async (geheim: string) => hex(await hkdf(geheim, "fach", 16));
export async function gruppeNeu(server = "", leute: Person[] = []): Promise<Gruppe> { const geheim = hex(zufall(32)); return { fach: await fachVon(geheim), geheim, server, leute: leuteLesen(leute) }; }
/** EIN Text für das gemeinsame Heft und die Übergabe per QR-Code. Dieselben Leute in derselben Gruppe geben immer denselben Text, sonst schriebe jedes Gerät ihn hin und her. */
export const gruppeText = (g: Gruppe) => JSON.stringify({ v: 1, g: g.geheim, ...(g.server ? { s: g.server } : {}), l: leuteLesen(g.leute).map((p) => [p.pid, p.name]) });
export async function gruppeLesen(text: unknown): Promise<Gruppe | null> {
  if (typeof text !== "string" || !text || text.length > 8000) return null;
  try { const x = JSON.parse(text) as { v?: number; g?: string; s?: string; l?: [string, string][] }; if (x.v !== 1 || !/^[0-9a-f]{64}$/.test(x.g || "")) return null; let server = ""; if (x.s) { const u = new URL(x.s); if (u.origin !== x.s || u.username || !(u.protocol === "https:" || /^(localhost|127\.0\.0\.1)$/.test(u.hostname))) return null; server = x.s; }
    return { fach: await fachVon(x.g!), geheim: x.g!, server, leute: leuteLesen((x.l || []).map((p) => ({ pid: p?.[0], name: p?.[1] }))) }; } catch { return null; }
}
/** Namen zusammennehmen: bei derselben Kennung gilt `zuerst`. */
export const leuteDazu = (zuerst: Person[], dazu: Person[]) => leuteLesen([...zuerst, ...dazu]);

export class Hindernis extends Error { art: string; constructor(text: string, art: string) { super(text); this.art = art; } }
/** Ein Ruf an `/api/briefkasten…`; wirft nur, wenn der Server nicht zu erreichen ist. */
export type Ruf = (server: string, pfad: string, o: { method?: string; bytes?: Uint8Array; json?: unknown; kopf: Record<string, string> }) => Promise<Response>;
const SAETZE: Record<string, string> = { voll: "Auf dem Server ist gerade kein Platz.", zu_viele: "Mit diesem Zugang sind schon zu viele Abgleiche eingerichtet.", beendet: "Diese Familiengruppe wurde beendet.", fach: "Die Familiengruppe ist auf dem Server noch nicht da." };
async function gut(r: Response): Promise<Response> { if (r.ok) return r; const d = await r.json().catch(() => ({})) as { fehler?: string }; throw new Hindernis(SAETZE[d.fehler || ""] || "Der Server hat das nicht angenommen.", d.fehler || String(r.status)); }

type Bund = { g: Gruppe; token: string; inhalt: CryptoKey; namen: CryptoKey };
async function bund(g: Gruppe): Promise<Bund> { return { g, token: hex(await hkdf(g.geheim, "token")), inhalt: await crypto.subtle.importKey("raw", await hkdf(g.geheim, "inhalt") as BufferSource, "AES-GCM", false, ["encrypt", "decrypt"]), namen: await crypto.subtle.importKey("raw", await hkdf(g.geheim, "namen") as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]) }; }
const teilName = async (b: Bund, teil: string) => hex(await crypto.subtle.sign("HMAC", b.namen, enc.encode(teil))).slice(0, 32);
const strom = async (b: Uint8Array, s: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(s as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
const marke = (b: Bund, name: string) => enc.encode(`${FORMAT}|${b.g.fach}|${name}`) as BufferSource;
/** Auf volle Kilobyte aufgefüllt: aus der Größe soll niemand Zahl oder Länge der Termine ablesen. */
async function zu(b: Bund, name: string, x: unknown): Promise<Uint8Array> { const roh = await strom(enc.encode(JSON.stringify(x)), new CompressionStream("gzip")), voll = new Uint8Array(Math.ceil((roh.length + 4) / 1024) * 1024), iv = zufall(12); new DataView(voll.buffer).setUint32(0, roh.length); voll.set(roh, 4); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource, additionalData: marke(b, name) }, b.inhalt, voll)), aus = new Uint8Array(12 + ct.length); aus.set(iv); aus.set(ct, 12); return aus; }
async function auf(b: Bund, name: string, roh: Uint8Array): Promise<unknown> { const voll = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: roh.slice(0, 12) as BufferSource, additionalData: marke(b, name) }, b.inhalt, roh.slice(12) as BufferSource)), n = new DataView(voll.buffer).getUint32(0); return JSON.parse(dec.decode(await strom(voll.slice(4, 4 + n), new DecompressionStream("gzip")))); }

/** Was ein Gerät sich zu dieser Gruppe merkt: je Teil auf dem Server den gelesenen Stand, und wann der eigene Zettel zuletzt hinging. */
export type Merk = { fach: string; staende: Record<string, number>; gelegt: number; /** `z` des zuletzt hingelegten Zettels */ z: number };
export const merkNeu = (g: Gruppe): Merk => ({ fach: g.fach, staende: {}, gelegt: 0, z: 0 });
export type Geholt = { zettel: Zettel[]; merk: Merk; /** Diese Gruppe ist umgezogen: dorthin */ weiter: Gruppe | null };

/** Legt das Fach an, neben einem bestehenden (Portemonnaie oder Briefe). Gibt es das schon, ist es gut. */
export async function fachAnlegen(g: Gruppe, ruf: Ruf, haupt: { fach: string; token: string }): Promise<void> { const b = await bund(g), r = await ruf(g.server, `/${haupt.fach}/tuer`, { method: "POST", json: { fach: g.fach, token: b.token }, kopf: { "x-fach-token": haupt.token } }); if (r.status !== 409) await gut(r); }

/** Schritt 1 einer Runde: die Zettel der Gruppe holen, nur was neu ist. Unlesbares gilt als fehlend. Fehlt das Fach, steht `art` „fach“ am Fehler. */
export async function holen(g: Gruppe, ruf: Ruf, alt: Merk): Promise<Geholt> {
  const b = await bund(g), kopf = { "x-fach-token": b.token }, da = ((await (await gut(await ruf(g.server, `/tuer/${g.fach}`, { kopf }))).json()) as { teile: Record<string, number> }).teile, m = alt.fach === g.fach ? alt : merkNeu(g), staende: Record<string, number> = {}, zettel: Zettel[] = [], wegName = await teilName(b, "weg"); let weiter: Gruppe | null = null;
  for (const [name, stand] of Object.entries(da).slice(0, 200)) {
    if (m.staende[name] === stand) { staende[name] = stand; continue; } const r = await ruf(g.server, `/tuer/${g.fach}/teil/${name}`, { kopf }); if (r.status === 404) continue; await gut(r); const jetzt = Number(r.headers.get("x-stand")) || stand, roh = new Uint8Array(await r.arrayBuffer()); staende[name] = jetzt; if (roh.length > LANG) continue;
    try { const x = await auf(b, name, roh); if (name === wegName) { const n = await gruppeLesen((x as { weg?: string })?.weg); if (n && n.fach < g.fach) weiter = n; /* nur zur kleineren: im Kreis geht es nie */ continue; }
      const geraet = String((x as { geraet?: string })?.geraet || ""), z = zettelLesen(x, geraet); if (z && await teilName(b, `g:${geraet}`) === name) zettel.push(z); /* ein Zettel an fremder Stelle gilt nicht */ } catch { /* unlesbar */ }
  }
  if (weiter) delete staende[wegName]; /* der Weg gilt, bis das Gerät dort ist */ return { zettel, weiter, merk: { ...m, staende } };
}
async function legeTeil(b: Bund, ruf: Ruf, name: string, x: unknown, stand: number): Promise<number> { const bytes = await zu(b, name, x); for (let i = 0; ; i++) { const r = await ruf(b.g.server, `/tuer/${b.g.fach}/teil/${name}`, { method: "PUT", bytes, kopf: { "x-fach-token": b.token, "x-stand": String(stand), "content-type": "application/octet-stream" } }); if (r.status === 409 && i < 4) { stand = Number((await r.json().catch(() => ({})) as { stand?: number }).stand) || 0; continue; } return ((await (await gut(r)).json()) as { stand: number }).stand; } }
/** Schritt 4: den eigenen Zettel hinlegen, wenn er neuer ist oder zum Auffrischen. */
export async function hinlegen(g: Gruppe, ruf: Ruf, m: Merk, ich: Zettel, jetzt = Date.now()): Promise<Merk> {
  const b = await bund(g), name = await teilName(b, `g:${ich.geraet}`); if (m.fach === g.fach && m.z === ich.z && name in m.staende && jetzt - m.gelegt < AUFFRISCHEN_MS && jetzt >= m.gelegt) return m;
  const stand = await legeTeil(b, ruf, name, ich, m.staende[name] || 0); return { ...m, fach: g.fach, staende: { ...m.staende, [name]: stand }, gelegt: jetzt, z: ich.z };
}
/** Umzug: im alten Fach bleibt der Weg zur geltenden Gruppe, für alle, die nur die alte kennen. */
export async function wegHinterlassen(alt: Gruppe, neu: Gruppe, ruf: Ruf): Promise<void> { const b = await bund(alt); await legeTeil(b, ruf, await teilName(b, "weg"), { weg: gruppeText(neu) }, 0); }
