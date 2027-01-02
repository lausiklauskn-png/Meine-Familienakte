// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/abgleich.ts (bis auf die benannten Ersetzungen gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
// Handy und Tablet abgleichen (0.9.75, Klaus 29.12.2026): das Haushaltsbuch über den Briefkasten auf dem eigenen Server (Repo Datei-Post, `briefkasten.mjs`).
//  - Der Server sieht nur Verschlüsseltes, Größen, Zeiten und Adressen. Der lange Schlüssel entsteht auf dem ersten Gerät und verlässt es nur verschlüsselt an das zweite.
//  - Verbinden: vier Ziffern führen die Geräte zusammen, eine Prüfzahl auf beiden zeigt, dass niemand dazwischen sitzt (Schlüsseltausch P-256; das erste Gerät legt seinen Schlüssel vorher fest).
//  - Eigener Code (0.9.77, Klaus 29.12.2026: „dann kann er sich einen eigenen PIN erstellen … mit dem Windows-Rechner dasselbe“): aus Name und Code entsteht der Schlüssel zu einer „Tür“ auf dem Server,
//    dahinter liegt nur der verschlüsselte lange Schlüssel. Auch er verfällt nach sieben Tagen; jedes verbundene Gerät legt ihn alle zwei Tage neu hin. Falsche Versuche zählt der Server.
//  - Einfach verbinden (0.9.84, Klaus 30.12.2026: „dann kommt ein Code, ein 4-stelliger … und dann komme ich auf die vorausgefüllte Seite“): vier Ziffern schalten den Server frei (statt Adresse und Einladung), sie öffnen nie
//    etwas Gespeichertes. Danach verbindet EIN Code der App alle eigenen Geräte (`lib/geraete-code.ts` im Klon, dieselbe Art wie für die Briefe). Er ist eine zweite Tür mit fester Person; die alte Tür mit Name und
//    selbst gewähltem Code bleibt daneben offen. Den Code selbst bekommt der Server nie, auch nicht verschlossen.
//  - Der Server ist wählbar (`server` in der Ablage); ohne Angabe der von Family-Projekt.
//  - Jedes Gerät hat immer das ganze Buch. Es liegt in Teilen (je Monat einer) auf dem Server; geschrieben wird ein Teil nur auf den Stand, den man gelesen hat.
//  - Zusammengeführt wird in src/haushalt/gleich.ts, ins Register geschrieben in src/haushalt.ts (`abgleichen`).
import { istFrei, RUHE, wennFrei } from "./rettung.ts";
import { fest, mischen, wert, type Heft } from "./haushalt/gleich.ts";
import { teilVonDing } from "./haushalt/gleich-akte.ts";
import { akteKennung } from "../anschluss.ts";
import { codeKennzeichen, codeLesen, codeNeu, codeZeigen } from "../klone/familienakte/lib/geraete-code.ts";

export const SERVER = "https://dateien.family-projekt.de";
const DB = "FamilienakteAbgleich1", FORMAT = "private-akte-abgleich-1", enc = new TextEncoder(), dec = new TextDecoder();
type Ablage = { fach: string; schluessel: { iv: Uint8Array; ct: ArrayBuffer }; riegel: CryptoKey; geraet: string; name: string; heft: Heft; teile: Record<string, { stand: number; inhalt: string }>; erst: boolean; zuletzt: number; fehler: string;
  /** Gerade verbunden: das Buch des anderen Geräts, schon geholt. Es ersetzt das eigene in einem einzigen Schreiben. */ vorrat?: Heft[]; leeren?: boolean; /** Stand des Registers beim letzten Mal: Nummer und jüngster Eintrag im Protokoll */ register?: number; spur?: string;
  /** Eigener Server */ server?: string; /** Die Tür mit dem eigenen Code: ihr Schlüssel (hinter dem Riegel) und wann zuletzt hingelegt */ tuer?: Tuer;
  /** Der Code der App für die eigenen Geräte, hinter dem Riegel, und seine Tür */ appCode?: { iv: Uint8Array; ct: ArrayBuffer }; appTuer?: Tuer;
  /** Andere, noch verbundene Geräte, die schon einen Code haben (auch nur für die Briefe), mit dessen Kennzeichen */ codes?: { name: string; kennzeichen: string }[] };
type Tuer = { iv: Uint8Array; ct: ArrayBuffer; am: number };
type Haushalt = { abgleichen: (heft: Heft, geraet: string, fern: Heft[], erst?: boolean, leeren?: boolean, stand?: number, spur?: string) => Promise<{ heft: Heft; neu: number; anders: boolean; stand: number; spur: string }> };
export type Lage = { an: boolean; geraete: string[]; name: string; zuletzt: number; fehler: string; laeuft: boolean; tuer?: boolean; server?: string };

const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, "0")).join(""), unhex = (s: string) => Uint8Array.from(s.match(/../g) || [], (h) => parseInt(h, 16));
const b64 = (b: ArrayBuffer | Uint8Array) => { let s = ""; for (const x of new Uint8Array(b as ArrayBuffer)) s += String.fromCharCode(x); return btoa(s); }, unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const zufall = (n: number) => crypto.getRandomValues(new Uint8Array(n)), sha = async (t: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(t)));
class Satz extends Error { constructor(text: string, readonly art = "") { super(text); } }

// ---------- Ablage auf dem Gerät ----------
const db = () => new Promise<IDBDatabase>((ja, nein) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore("a"); r.onsuccess = () => ja(r.result); r.onerror = () => nein(r.error); });
async function tx<T>(art: IDBTransactionMode, tun: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const d = await db(); try { return await new Promise<T>((ja, nein) => { const t = d.transaction("a", art), r = tun(t.objectStore("a")); t.oncomplete = () => ja(r.result); t.onerror = t.onabort = () => nein(t.error); }); } finally { d.close(); } }
let ort = ""; // eigener Server der jetzigen Verbindung; leer = der von Family-Projekt
const laden = async () => { const a = await tx<Ablage | undefined>("readonly", (s) => s.get(akteKennung())); if (a) ort = a.server || ""; return a; }, sichern = (a: Ablage) => tx("readwrite", (s) => s.put(a, akteKennung())), vergessen = () => tx("readwrite", (s) => s.delete(akteKennung()));

// ---------- Schlüssel ----------
const hkdf = async (geheim: Uint8Array, wozu: string, bytes = 32) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: enc.encode(FORMAT), info: enc.encode(wozu) }, await crypto.subtle.importKey("raw", geheim as BufferSource, "HKDF", false, ["deriveBits"]), bytes * 8));
type Bund = { fach: string; token: string; inhalt: CryptoKey; namen: CryptoKey };
async function bund(geheim: Uint8Array): Promise<Bund> {
  return { fach: hex(await hkdf(geheim, "fach", 16)), token: hex(await hkdf(geheim, "token")), inhalt: await crypto.subtle.importKey("raw", await hkdf(geheim, "inhalt") as BufferSource, "AES-GCM", false, ["encrypt", "decrypt"]), namen: await crypto.subtle.importKey("raw", await hkdf(geheim, "namen") as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]) };
}
/** Auf dem Gerät liegt der lange Schlüssel hinter einem zweiten, den der Browser nie herausgibt. */
async function einschliessen(geheim: Uint8Array): Promise<Pick<Ablage, "schluessel" | "riegel">> { const riegel = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]), iv = zufall(12); return { riegel, schluessel: { iv, ct: await crypto.subtle.encrypt({ name: "AES-GCM", iv }, riegel, geheim as BufferSource) } }; }
const aufschliessen = async (a: Ablage) => new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: a.schluessel.iv as BufferSource }, a.riegel, a.schluessel.ct));
/** Woran zwei Geräte erkennen, dass sie im selben Portemonnaie sind; verrät den Schlüssel nicht. */
const buchVon = async (a: Ablage) => (await sha(`${FORMAT}|buch|${hex(await aufschliessen(a))}`)).slice(0, 24);
const teilName = async (b: Bund, teil: string) => hex(await crypto.subtle.sign("HMAC", b.namen, enc.encode(teil))).slice(0, 32);
const strom = async (b: Uint8Array, s: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(s as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
async function verpacken(b: Bund, name: string, inhalt: string): Promise<Uint8Array> { const iv = zufall(12), ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource, additionalData: enc.encode(`${FORMAT}|${b.fach}|${name}`) }, b.inhalt, await strom(enc.encode(inhalt), new CompressionStream("gzip")) as BufferSource), aus = new Uint8Array(12 + ct.byteLength); aus.set(iv); aus.set(new Uint8Array(ct), 12); return aus; }
async function auspacken(b: Bund, name: string, roh: Uint8Array): Promise<string> { return dec.decode(await strom(new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: roh.slice(0, 12) as BufferSource, additionalData: enc.encode(`${FORMAT}|${b.fach}|${name}`) }, b.inhalt, roh.slice(12) as BufferSource)), new DecompressionStream("gzip"))); }

// ---------- Netz ----------
const adresse = () => (globalThis as { __paAbgleichServer?: string }).__paAbgleichServer || ort || SERVER;
const SAETZE: Record<string, string> = { bereich: "Diese Einladung gilt für Rezeptbuch und Mixarium. Für die Akte brauchst du eine eigene.", weg: "Dieser Server braucht zuerst ein Update.", gesperrt: "Zu viele Versuche. Bitte in einer Viertelstunde noch einmal.", code: "Dieser Zugangscode gilt nicht.", zu_viele: "Mit diesem Zugangscode sind schon zu viele Abgleiche eingerichtet.", kein_freischaltcode: "Auf diesem Server sind noch keine vier Ziffern festgelegt.", ziffern: "Die vier Ziffern stimmen nicht.", ruht: "Die vier Ziffern ruhen, es wurde zu oft falsch geraten. Wer sie vergeben hat, muss sie neu festlegen.", pass: "Das hat zu lange gedauert. Bitte die vier Ziffern noch einmal eingeben.", personen: "Gerade kann niemand Neues dazukommen. Bitte morgen noch einmal.", vier_ziffern: "Bitte genau vier Ziffern.", leicht: "Diese vier Ziffern sind zu leicht. Bitte andere.", besitzer: "Die vier Ziffern kann nur ändern, wer sie festgelegt hat.", voll: "Auf dem Server ist kein Platz mehr.", fach: "Auf dem Server liegt dieser Abgleich nicht mehr. Bitte hier beenden und neu verbinden.", token: "Der Server erkennt dieses Gerät nicht. Bitte später noch einmal.", raum: "Diese Zahl gilt nicht (mehr). Bitte auf dem anderen Gerät eine neue holen.", belegt: "Der Server ist gerade ausgelastet. Bitte gleich noch einmal." };
async function ruf(pfad: string, o: { method?: string; json?: unknown; bytes?: Uint8Array; kopf?: Record<string, string> } = {}): Promise<Response> {
  const ende = new AbortController(), uhr = setTimeout(() => ende.abort(), 30000);
  try { const r = await fetch(`${adresse()}/api/briefkasten${pfad}`, { method: o.method || "GET", signal: ende.signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", headers: { ...(o.json ? { "content-type": "application/json" } : {}), ...o.kopf }, body: o.bytes ? (o.bytes as BodyInit) : o.json ? JSON.stringify(o.json) : undefined });// Der Inhalt gehört mit in die Frist: bleibt er mittendrin stehen, hinge sonst alles
    const inhalt = await r.arrayBuffer(); return new Response(r.status === 204 || r.status === 304 ? null : inhalt, { status: r.status, headers: r.headers }); }
  catch { throw new Satz("Der Server ist gerade nicht zu erreichen.", "netz"); } finally { clearTimeout(uhr); }
}
async function antwort<T>(r: Response): Promise<T> { const d = await r.json().catch(() => ({})) as { fehler?: string }; if (!r.ok) throw new Satz(SAETZE[d.fehler || ""] || "Der Server hat das nicht angenommen.", d.fehler || String(r.status)); return d as T; }
const mitFach = (b: Bund) => ({ "x-fach-token": b.token });

// ---------- Zugangscode (wie `ableiten` in Datei-Post, Zweck „akte“) ----------
const CODE = /^[23456789A-HJKMNP-Z]{12}$/;
export function codeForm(t: string): string | null { const s = String(t || "").toUpperCase().replace(/[\s\-_.]/g, ""); return CODE.test(s) ? s : null; }
async function codeKennung(code: string): Promise<string> { const k = await crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveBits"]), b = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode("datei-post:akte"), iterations: 600000 }, k, 512)); return hex(b.slice(32)); }

/** Eingefügt wird ein Zugangscode oder eine ganze Einladung (`https://…/#einladung=CODE`, auch mitten in einer Nachricht); die nennt den Server gleich mit. */
export function zugangLesen(t: string): { code: string; server: string } | null { const m = /(https?:\/\/[^\s#]+)#einladung=([A-Za-z0-9-]+)/.exec(String(t || "")), c = codeForm(m ? m[2] : t); return c ? { code: c, server: (m && serverForm(m[1])) || "" } : null; }
/** Adresse eines eigenen Servers: nur https, ohne Pfad. */
export function serverForm(t: string): string | null { const s = String(t || "").trim(); if (!s) return null; try { const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`), hier = /^(?:localhost|127\.0\.0\.1)$/.test(u.hostname); return !u.username && (u.protocol === "https:" || (u.protocol === "http:" && hier)) && (hier || u.hostname.includes(".")) ? u.origin : null; } catch { return null; } }

// ---------- Eigener Code ----------
/** Groß und klein, Leerzeichen und Striche zählen nicht: am Handy schreibt die Tastatur sie von selbst. */
const personForm = (t: string) => String(t || "").normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
export function eigenerCode(t: string): string | null { const s = String(t || "").normalize("NFC").replace(/[\s\-_.]/g, "").toLowerCase(); return s.length >= 10 && new Set(s).size >= 5 && !"01234567890123456789 abcdefghijklmnopqrstuvwxyz qwertzuiopasdfghjklyxcvbnm qwertyuiopasdfghjklzxcvbnm".includes(s) ? s : null; }
export function codeVorschlag(): string { const z = "23456789abcdefghjkmnpqrstuvwxyz", aus: string[] = []; while (aus.length < 12) { const x = zufall(1)[0]!; if (x < 248) aus.push(z[x % 31]!); } return aus.join("").replace(/(.{4})(?=.)/g, "$1-"); }
/** Private Akte und Familienakte leiten die Tür verschieden ab, damit derselbe Name und Code in beiden Apps nie zwei Haushaltsbücher mischt. Wer dazukommt, sucht zuerst die eigene Tür, dann die der anderen App
 *  (Klaus 29.12.2026: das Portemonnaie läuft in beiden parallel). Die eigene steht vorn.
 *  Gehört das Buch der anderen App, fragt die Oberfläche vorher (`andere`): sonst käme Privates still in eine Akte, die der Familie offensteht. */
const TUEREN = ["familienakte|eigener-code", `${FORMAT}|eigener-code`];
async function tuerSchluessel(person: string, code: string, salz = TUEREN[0]!): Promise<Uint8Array> { const k = await crypto.subtle.importKey("raw", enc.encode(`${personForm(person)}\n${code}`), "PBKDF2", false, ["deriveBits"]); return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salz), iterations: 600000 }, k, 256)); }
/** Die Tür zum Code der App: in jeder Akte dieselbe feste „Person“, denn der Code ist gewürfelt und braucht keinen Namen dazu. */
const GERAETE = "geraete-code", BEREICH = "akten";
/** Woran zwei Geräte erkennen, dass sie denselben Code haben, ohne ihn zu nennen: aus dem gewürfelten Code gerechnet, nicht zurückzurechnen. Steht im Heft beim Gerät (Feld `k`).
 *  ⛔ Der Code selbst kommt nie ins Heft: das liegt auch hinter dem leichteren eigenen Code, und mit dem Code der App gingen auch die Briefe auf. „“ = kein Code. */
export async function kennzeichenVon(code: string): Promise<string> { const c = await codeLesen(code); return c ? codeKennzeichen(c) : ""; }
/** Den langen Schlüssel hinter die Tür legen (neu oder wieder). */
async function tuerLegen(t: Uint8Array, geheim: Uint8Array): Promise<void> { const b = await bund(t), n = await teilName(b, "schluessel"), { teile } = await antwort<{ teile: Record<string, number> }>(await ruf(`/tuer/${b.fach}`, { kopf: mitFach(b) })); const r = await ruf(`/tuer/${b.fach}/teil/${n}`, { method: "PUT", bytes: await verpacken(b, n, JSON.stringify({ v: 1, geheim: hex(geheim) })), kopf: { ...mitFach(b), "x-stand": String(teile[n] || 0), "content-type": "application/octet-stream" } }); if (r.status !== 409) await antwort(r); }
const hinterRiegel = async (a: Pick<Ablage, "riegel">, t: Uint8Array): Promise<Tuer> => { const iv = zufall(12); return { iv, ct: await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, a.riegel, t as BufferSource), am: Date.now() }; };
const ausRiegel = async (a: Pick<Ablage, "riegel">, x: { iv: Uint8Array; ct: ArrayBuffer }) => new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: x.iv as BufferSource }, a.riegel, x.ct));
/** Beide Türen, soweit es sie gibt */ const tueren = (a: Ablage) => (["tuer", "appTuer"] as const).filter((w) => a[w]);
const TUER_NEU = 2 * 86400000, SCHWACH = "Dein Code braucht mindestens zehn Zeichen, nicht nur eine Reihe wie 1234567890. Tippe auf „Vorschlag“, wenn dir keiner einfällt.", DOPPELT = "Diesen Namen mit diesem Code gibt es schon. Ist es dein anderes Gerät, dann wähle „Weiteres Gerät“. Sonst nimm bitte einen anderen Code.";

// ---------- Verbinden ----------
const paar = () => crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
const pkText = async (k: CryptoKeyPair) => b64(await crypto.subtle.exportKey("raw", k.publicKey));
const gemeinsam = async (meins: CryptoKeyPair, pk: string) => crypto.subtle.importKey("raw", await hkdf(new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", unb64(pk) as BufferSource, { name: "ECDH", namedCurve: "P-256" }, false, []) }, meins.privateKey, 256)), "verbinden") as BufferSource, "AES-GCM", false, ["encrypt", "decrypt"]);
const zusageVon = (pk: string, z: string) => sha(`${FORMAT}|zusage|${pk}|${z}`), pruefzahl = async (pkA: string, z: string, pkB: string) => String(parseInt((await sha(`${FORMAT}|pruefzahl|${pkA}|${z}|${pkB}`)).slice(0, 12), 16) % 10000).padStart(4, "0");
const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** `kennzeichen`: das Kennzeichen des Codes auf diesem Gerät (der App oder der Briefe), von der Hülle. */
export function abgleichBauen(haushalt: Haushalt, kennzeichen?: () => Promise<string>) {
  let laeuft: Promise<Lage> | null = null, nochmal = false, verbindung: { ende: boolean } | null = null;
  const lage = (a: Ablage | undefined): Lage => a ? { an: true, tuer: !!a.tuer, server: a.server || "", name: a.name, zuletzt: a.zuletzt, fehler: a.fehler, laeuft: !!laeuft, geraete: Object.keys(a.heft).filter((id) => id.startsWith("g:") && !wert(a.heft[id], "_weg")).map((id) => (id === `g:${a.geraet}` ? `${a.name} (dieses)` : String(wert(a.heft[id], "name") || "Gerät"))).sort() } : { an: false, name: "", zuletzt: 0, fehler: "", laeuft: false, geraete: [] };
  const andereCodes = (a: Ablage) => Object.entries(a.heft).filter(([id, d]) => id.startsWith("g:") && id !== `g:${a.geraet}` && !wert(d, "_weg") && wert(d, "k")).map(([, d]) => ({ name: String(wert(d, "name") || "Gerät"), kennzeichen: String(wert(d, "k")) }));
  const teileVon = (h: Heft) => { const aus: Record<string, Heft> = {}; for (const [id, d] of Object.entries(h)) (aus[teilVonDing(id)] = aus[teilVonDing(id)] || {})[id] = d; return aus; };

  /** Alle Teile vom Server, die hier noch nicht in diesem Stand bekannt sind. Unlesbares (leer, halb geschrieben) zählt als fehlend: dieses Gerät schreibt seinen Teil neu, das andere bringt seinen dazu. */
  async function holen(b: Bund, bekannt: Ablage["teile"]): Promise<{ fern: Heft[]; geholt: Ablage["teile"]; da: Set<string>; kaputt: string[] }> {
    const { teile } = await antwort<{ teile: Record<string, number> }>(await ruf(`/${b.fach}`, { kopf: mitFach(b) })), fern: Heft[] = [], geholt: Ablage["teile"] = {}, kaputt: string[] = [];
    await Promise.all(Object.entries(teile).filter(([n, s]) => bekannt[n]?.stand !== s).map(async ([n]) => { const r = await ruf(`/${b.fach}/teil/${n}`, { kopf: mitFach(b) }); if (r.status === 404) return; if (!r.ok) await antwort(r); const stand = Number(r.headers.get("x-stand"));
      try { const inhalt = await auspacken(b, n, new Uint8Array(await r.arrayBuffer())), h = JSON.parse(inhalt) as Heft; geholt[n] = { stand, inhalt: await sha(inhalt) }; fern.push(h); } catch { geholt[n] = { stand, inhalt: "" }; kaputt.push(n); } }));
    return { fern, geholt, da: new Set(Object.keys(teile)), kaputt };
  }

  async function runde(): Promise<Lage> {
    const a = await laden(); if (!a) return lage(undefined); const b = await bund(await aufschliessen(a));
    // Änderungen von hier bekommen ihre Zeit, auch ohne Netz
    const vor = await haushalt.abgleichen(a.heft, a.geraet, a.vorrat || [], a.erst, a.leeren, a.register, a.spur); a.heft = vor.heft; a.register = vor.stand; a.spur = vor.spur; if (a.vorrat) { delete a.vorrat; delete a.leeren; a.erst = false; } const ich = `g:${a.geraet}`; if (wert(a.heft[ich], "name") !== a.name || wert(a.heft[ich], "_weg")) mischen(a.heft, { [ich]: { name: [a.name, Date.now(), a.geraet], _weg: [null, Date.now(), a.geraet] } });
    if (kennzeichen) { const k = await kennzeichen().catch(() => null); if (k !== null && k !== (wert(a.heft[ich], "k") || "")) mischen(a.heft, { [ich]: { k: [k || null, Date.now(), a.geraet] } }); } { const tag = new Date().toISOString().slice(0, 10); if (wert(a.heft[ich], "da") !== tag) mischen(a.heft, { [ich]: { da: [tag, Date.now(), a.geraet] } }); } /* Lebenszeichen, höchstens eines am Tag (0.9.88): sonst gälte ein Gerät, an dem nur gelesen wird, den anderen nach sieben Tagen als altes */ a.codes = andereCodes(a); await sichern(a);
    let neu = 0, anders = vor.anders;
    try {
      for (let versuch = 0; ; versuch++) {
        const { fern, geholt, da, kaputt } = await holen(b, a.teile); for (const n of Object.keys(a.teile)) if (!da.has(n)) delete a.teile[n]; // fehlt dort etwas, geht es noch einmal hin
        if (fern.length) { const r = await haushalt.abgleichen(a.heft, a.geraet, fern, a.erst, false, a.register, a.spur); a.heft = r.heft; a.register = r.stand; a.spur = r.spur; neu += r.neu; anders = anders || r.anders; } a.erst = false; Object.assign(a.teile, geholt); a.codes = andereCodes(a); await sichern(a);
        // Hinaus geht nur, was dort anders ist
        let streit = false; const hinaus = await Promise.all(Object.entries(teileVon(a.heft)).map(async ([teil, h]) => [await teilName(b, teil), h] as [string, Heft])); for (const n of kaputt) if (!hinaus.some(([x]) => x === n)) hinaus.push([n, {}]);
        for (const [n, h] of hinaus) { const inhalt = fest(h), s = await sha(inhalt); if (a.teile[n]?.inhalt === s) continue;
          const r = await ruf(`/${b.fach}/teil/${n}`, { method: "PUT", bytes: await verpacken(b, n, inhalt), kopf: { ...mitFach(b), "x-stand": String(a.teile[n]?.stand || 0), "content-type": "application/octet-stream" } }); if (r.status === 409) { streit = true; if (a.teile[n]) a.teile[n].stand = -1; continue; }
          a.teile[n] = { stand: (await antwort<{ stand: number }>(r)).stand, inhalt: s }; }
        if (!streit) break; if (versuch > 5) throw new Satz("Das andere Gerät schreibt gerade.", "streit"); await warte(200 + Math.random() * 600);
      }
      a.zuletzt = Date.now(); a.fehler = ""; await sichern(a);
      for (const w of tueren(a)) if (Date.now() - a[w]!.am > TUER_NEU) try { await tuerLegen(await ausRiegel(a, a[w]!), await aufschliessen(a)); a[w]!.am = Date.now(); await sichern(a); } catch (e) { if (e instanceof Satz && (e.art === "fach" || e.art === "beendet")) { delete a[w]; if (w === "appTuer") delete a.appCode; await sichern(a); } } // der Code wurde woanders geändert; sonst beim nächsten Mal
    } catch (e) {
      const s = e instanceof Satz ? e : new Satz("Der Abgleich ist gestört.", "unbekannt");
      if (s.art === "beendet") { await vergessen(); gemeldet({ ...lage(undefined), fehler: "beendet" }, neu, anders); return { ...lage(undefined), fehler: "beendet" }; }
      a.fehler = s.message; await sichern(a); gemeldet(lage(a), neu, anders); return lage(a);
    }
    gemeldet(lage(a), neu, anders); return lage(a);
  }
  const gemeldet = (l: Lage, neu: number, anders: boolean) => { globalThis.dispatchEvent?.(new CustomEvent("privateakte:abgeglichen", { detail: { ...l, laeuft: false, neu, anders } })); };
  /** Nie zwei Runden zugleich, auch nicht aus zwei Fenstern. Kommt während einer Runde etwas dazu, folgt gleich noch eine. */
  const allein = <T>(tun: () => Promise<T>): Promise<T> => { const l = (globalThis.navigator as Navigator | undefined)?.locks; return l ? l.request("fa-abgleich", tun) as Promise<T> : tun(); };
  const jetzt = (): Promise<Lage> => { if (!istFrei()) { wennFrei("abgleich", jetzt); return laden().then((a) => (a ? { ...lage(a), fehler: RUHE } : lage(a))); } // ein leeres Register ist keine Änderung: erst muss geklärt sein, ob etwas fehlt
    if (laeuft) { nochmal = true; return laeuft; } laeuft = allein(runde).finally(() => { laeuft = null; if (nochmal) { nochmal = false; void jetzt(); } }); return laeuft; };
  const anlegen = async (geheim: Uint8Array, name: string, erst: boolean, dazu: Partial<Ablage> = {}) => { await sichern({ fach: (await bund(geheim)).fach, ...(await einschliessen(geheim)), geraet: hex(zufall(8)), name: name.trim().slice(0, 40) || "Gerät", heft: {}, teile: {}, erst, zuletzt: 0, fehler: "", ...dazu }); };

  const geklaert = () => { if (!istFrei()) throw new Satz(RUHE, "rettung"); };
  /** Eine Tür mit eigenem Code vor das Fach stellen. */
  const tuerBauen = async (b: Bund, geheim: Uint8Array, person: string, code: string): Promise<Uint8Array> => { const t = await tuerSchluessel(person, code), tb = await bund(t); try { await antwort(await ruf(`/${b.fach}/tuer`, { method: "POST", json: { fach: tb.fach, token: tb.token }, kopf: mitFach(b) })); } catch (e) { throw e instanceof Satz && e.art === "doppelt" ? new Satz(DOPPELT, "doppelt") : e; } await tuerLegen(t, geheim); return t; };
  const codePruefen = (person: string, code: string) => { geklaert(); if (!personForm(person)) throw new Satz("Bitte deinen Namen eingeben."); const c = eigenerCode(code); if (!c) throw new Satz(SCHWACH, "schwach"); return c; };

  /** Ein neues Fach mit dem Code der App: mit einer Einladung oder nach den vier Ziffern. ⛔ Immer mit einem frisch gewürfelten: einen aus einer früheren Verbindung kann eine andere Person kennen. */
  const einrichten = async (zugang: { kennung: string } | { pass: string }, name: string, wo: string): Promise<Lage> => {
    const geheim = zufall(32), b = await bund(geheim); if (await laden()) throw new Satz("Dieses Gerät ist schon verbunden."); ort = wo; const hier = ort === SERVER ? "" : ort;
    await antwort(await ruf("/faecher", { method: "POST", json: { ...zugang, bereich: BEREICH, fach: b.fach, token: b.token } }));
    let t!: Uint8Array, code!: string; try { ({ t, code } = await appTuerBauen(b, geheim, "")); } catch (e) { await ruf(`/${b.fach}`, { method: "DELETE", kopf: mitFach(b) }).catch(() => {}); throw e; }
    await anlegen(geheim, name, false, hier ? { server: hier } : {}); await appMerken(code, t, Date.now()); return jetzt();
  };
  /** Die Tür zum Code der App. Gibt es sie schon (das andere Gerät war schneller, mit demselben Code der Briefe), wird sie genommen, wenn wirklich dieses Buch dahinter liegt; sonst würfelt die App einen neuen. */
  const appTuerBauen = async (b: Bund, geheim: Uint8Array, vorhanden: string): Promise<{ t: Uint8Array; code: string }> => {
    const alt = await codeLesen(vorhanden); if (alt) try { return { t: await tuerBauen(b, geheim, GERAETE, alt), code: alt }; } catch (e) { if (!(e instanceof Satz && e.art === "doppelt")) throw e; const t = await tuerSchluessel(GERAETE, alt); if (await hinterTuer(await bund(t)).then((g) => g === hex(geheim), () => false)) return { t, code: alt }; }
    const code = await codeNeu(); return { t: await tuerBauen(b, geheim, GERAETE, code), code };
  };
  const appMerken = async (code: string, t: Uint8Array, am: number) => { const a = (await laden())!, { iv, ct } = await hinterRiegel(a, enc.encode(code)); a.appTuer = { ...(await hinterRiegel(a, t)), am }; a.appCode = { iv, ct }; await sichern(a); };
  /** Was hinter einer Tür liegt: der lange Schlüssel des Buchs (hex) */
  const hinterTuer = async (tb: Bund, teile?: Record<string, number>): Promise<string> => {
    const da = teile || (await antwort<{ teile: Record<string, number> }>(await ruf(`/tuer/${tb.fach}`, { kopf: mitFach(tb) }))).teile, n = await teilName(tb, "schluessel"); if (!da[n]) throw new Satz("Dein erstes Gerät war länger als eine Woche nicht da. Bitte dort das Portemonnaie öffnen, dann hier noch einmal.", "leer");
    const r = await ruf(`/tuer/${tb.fach}/teil/${n}`, { kopf: mitFach(tb) }); if (!r.ok) await antwort(r); const d = JSON.parse(await auspacken(tb, n, new Uint8Array(await r.arrayBuffer()))) as { v: number; geheim: string }; if (d.v !== 1 || !/^[0-9a-f]{64}$/.test(d.geheim)) throw new Satz("Das andere Gerät hat eine neuere Fassung. Bitte beide Geräte aktualisieren."); return d.geheim;
  };
  /** Weiteres Gerät: durch die Tür zum Buch. `app`: der Code kommt von der App, einen Namen gibt es dazu nicht. */
  const dazukommen = async (person: string, c: string, app: boolean, name: string, leeren: boolean, server: string, andere: boolean): Promise<Lage> => {
    if (await laden()) throw new Satz("Dieses Gerät ist schon verbunden."); ort = server; const hier = server === SERVER ? "" : server;
    let teile: Record<string, number> | null = null, t!: Uint8Array, tb!: Bund, tuer = "";
    for (const salz of TUEREN) { t = await tuerSchluessel(person, c, salz); tb = await bund(t); try { teile = (await antwort<{ teile: Record<string, number> }>(await ruf(`/tuer/${tb.fach}`, { kopf: mitFach(tb) }))).teile; tuer = salz; break; } catch (e) { if (!(e instanceof Satz && (e.art === "fach" || e.art === "beendet"))) throw e; } }
    if (!teile) throw new Satz(app ? "Zu diesem Code gibt es kein Portemonnaie. Du findest ihn auf deinem ersten Gerät unter „Gerät hinzufügen“." : "Name oder Code stimmt nicht. Beides muss genauso sein wie auf dem ersten Gerät.", "fach");
    const wessen = TUEREN.findIndex((x) => x === tuer); if (wessen > 0 && !andere) throw new Satz(`${app ? "Dieser Code gehört zu" : "Unter diesem Namen und Code gibt es"} ${TUEREN[wessen]!.startsWith("familienakte") ? `${app ? "einem" : "ein"} Portemonnaie aus der Familienakte` : `${app ? "einem" : "ein"} Portemonnaie aus der Privaten Akte`}. Damit verbinden? Dann sehen beide Apps dieselben Buchungen.`, "andere");
    const geheim = unhex(await hinterTuer(tb, teile)), mb = await bund(geheim), { fern, kaputt, da } = await holen(mb, {}); if (!da.has(await teilName(mb, "kern"))) throw new Satz("Dein erstes Gerät war länger als eine Woche nicht da. Bitte dort das Portemonnaie öffnen und „Jetzt abgleichen“ antippen, dann hier noch einmal.", "leer"); if (kaputt.length) throw new Satz("Das Buch vom anderen Gerät war nicht ganz zu holen. Hier ist nichts geändert, bitte noch einmal verbinden.");
    await anlegen(geheim, name, true, { vorrat: fern, leeren, ...(hier ? { server: hier } : {}) }); if (app) await appMerken(c, t, 0); else { const a = (await laden())!; a.tuer = { ...(await hinterRiegel(a, t)), am: 0 }; await sichern(a); } return jetzt();
  };
  /** Der Schein, den der Server nach den richtigen vier Ziffern gibt: eine Stunde, für ein Fach. Nur im Arbeitsspeicher. */ let schein: { pass: string; server: string } | null = null;
  const eigenesFach = async (): Promise<Bund> => { const a = await laden(); if (!a) throw new Satz("Der Abgleich ist nicht eingerichtet."); return bund(await aufschliessen(a)); };

  return {
    // ---------- Einfach verbinden (0.9.84) ----------
    /** Die vier Ziffern: richtig → der Server ist frei, und `neuNachZiffern` legt ein eigenes Buch an. Geöffnet wird damit nichts Vorhandenes. */
    async freischalten(ziffern: string, server = ""): Promise<void> { if (!/^\d{4}$/.test(ziffern)) throw new Satz(SAETZE.vier_ziffern!, "vier_ziffern"); if (await laden()) throw new Satz("Dieses Gerät ist schon verbunden."); schein = null; ort = server; schein = { pass: (await antwort<{ pass: string }>(await ruf(`/frei/${BEREICH}`, { method: "POST", json: { ziffern } }))).pass, server }; },
    /** Erstes Gerät nach den vier Ziffern */
    async neuNachZiffern(name: string): Promise<Lage> { geklaert(); if (!schein) throw new Satz(SAETZE.pass!, "pass"); const l = await einrichten({ pass: schein.pass }, name, schein.server); schein = null; return l; },
    /** Erstes Gerät mit einer Einladung, der Code kommt von der App */
    async neuMitEinladung(eingabe: string, name: string, server = ""): Promise<Lage> { geklaert(); const z = zugangLesen(eingabe); if (!z) throw new Satz("Die Einladung ist nicht vollständig. Der Zugangscode darin hat zwölf Zeichen, in drei Gruppen zu vier."); return einrichten({ kennung: await codeKennung(z.code) }, name, z.server || server); },
    /** Weiteres Gerät mit dem Code der App. „vertippt“ fällt hier auf, ohne den Server zu fragen. */
    async mitCode(eingabe: string, name: string, leeren = false, server = "", andere = false): Promise<Lage> { geklaert(); const c = await codeLesen(eingabe); if (!c) throw new Satz("Der Code ist vertippt. Er hat 16 Zeichen, in vier Gruppen zu vier.", "vertippt"); return dazukommen(GERAETE, c, true, name, leeren, server, andere); },
    istCode: async (t: string) => !!(await codeLesen(t)),
    /** Der Code für das nächste Gerät. Gibt es noch keinen, bekommt dieses Buch jetzt einen; alles Bisherige (Name und eigener Code) gilt weiter.
     *  Hat ein anderes Gerät schon einen, wird hier nie ein zweiter gewürfelt: Fehler `woanders` nennt es. `trotzdem`: dieses Gerät gibt es nicht mehr. */
    geraeteCode: (vorhanden = "", trotzdem = false) => allein(async (): Promise<string> => { geklaert(); let a = await laden(); if (!a) throw new Satz("Der Abgleich ist nicht eingerichtet."); if (a.appCode) return codeZeigen(dec.decode(await ausRiegel(a, a.appCode)));
      if (!(await codeLesen(vorhanden)) && !trotzdem) { const l = await runde(); if (l.fehler) throw new Satz(l.fehler === "beendet" ? "Der Abgleich wurde auf dem anderen Gerät beendet." : `${l.fehler} Der Code braucht kurz den Server.`); a = (await laden())!; const w = a.codes?.[0]; if (w) throw new Satz(`Den Code gibt es schon auf „${w.name}“. Tippe dort auf „Gerät hinzufügen“.`, "woanders"); }
      const geheim = await aufschliessen(a), { t, code } = await appTuerBauen(await bund(geheim), geheim, vorhanden); await appMerken(code, t, Date.now()); setTimeout(() => void jetzt(), 0); /* die anderen erfahren gleich, dass es ihn gibt */ return codeZeigen(code); }),
    /** Derselbe Code, nur wenn es ihn schon gibt (für die Briefe) */
    async codeDa(): Promise<string> { const a = await laden().catch(() => undefined); return a?.appCode ? codeZeigen(dec.decode(await ausRiegel(a, a.appCode))) : ""; },
    /** Die vier Ziffern vergeben: nur, wer sie zuerst festgelegt hat. Wer selbst über Ziffern kam, darf es nie. */
    async freiLage(): Promise<{ gesetzt: boolean; darf: boolean; ruht?: boolean; personen?: number }> { const b = await eigenesFach(); return antwort(await ruf(`/${b.fach}/frei/${BEREICH}`, { kopf: mitFach(b) })); },
    async freiSetzen(ziffern: string): Promise<void> { const b = await eigenesFach(); await antwort(await ruf(`/${b.fach}/frei/${BEREICH}`, { method: "PUT", json: { ziffern }, kopf: mitFach(b) })); },
    codeForm, zugangLesen, serverForm, eigenerCode, codeVorschlag, jetzt,
    async lage(): Promise<Lage> { return lage(await laden().catch(() => undefined)); },
    /** Erstes Gerät: mit der Einladung (oder dem Zugangscode) aus der Datei-Post ein Fach auf dem Server anlegen. `eigen`: Name und selbst gewählter Code für die weiteren Geräte. */
    async beginnen(eingabe: string, name: string, eigen?: { person: string; code: string }, server = ""): Promise<Lage> {
      geklaert();
      const z = zugangLesen(eingabe); if (!z) throw new Satz("Die Einladung ist nicht vollständig. Der Zugangscode darin hat zwölf Zeichen, in drei Gruppen zu vier."); const c = eigen && codePruefen(eigen.person, eigen.code), geheim = zufall(32), b = await bund(geheim); if (await laden()) throw new Satz("Dieses Gerät ist schon verbunden."); ort = z.server || server; const hier = ort === SERVER ? "" : ort;
      await antwort(await ruf("/faecher", { method: "POST", json: { kennung: await codeKennung(z.code), bereich: "akten", fach: b.fach, token: b.token } }));
      let t: Uint8Array | null = null; if (eigen && c) try { t = await tuerBauen(b, geheim, eigen.person, c); } catch (e) { await ruf(`/${b.fach}`, { method: "DELETE", kopf: mitFach(b) }).catch(() => {}); throw e; }
      await anlegen(geheim, name, false, hier ? { server: hier } : {}); if (t) { const a = (await laden())!; a.tuer = await hinterRiegel(a, t); await sichern(a); } return jetzt();
    },
    /** Weiteres Gerät: mit demselben Namen und demselben Code. `leeren` wie bei `beitreten`. */
    async verbinden(eigen: { person: string; code: string }, name: string, leeren = false, server = "", andere = false): Promise<Lage> { return dazukommen(eigen.person, codePruefen(eigen.person, eigen.code), false, name, leeren, server, andere); },
    /** Schon verbunden: einen eigenen Code festlegen oder ändern. Der alte gilt danach nicht mehr; verbundene Geräte bleiben verbunden. */
    codeSetzen: (eigen: { person: string; code: string }) => allein(async () => { const c = codePruefen(eigen.person, eigen.code), a = await laden(); if (!a) throw new Satz("Der Abgleich ist nicht eingerichtet."); const geheim = await aufschliessen(a), t = await tuerBauen(await bund(geheim), geheim, eigen.person, c);
      if (a.tuer) { const alt = await bund(await ausRiegel(a, a.tuer)); await ruf(`/tuer/${alt.fach}`, { method: "DELETE", kopf: mitFach(alt) }).catch(() => {}); } a.tuer = await hinterRiegel(a, t); await sichern(a); return lage(a); }),
    /** Erstes Gerät: Zahl zeigen, auf das zweite warten, Prüfzahl zeigen, nach „Ja“ den Schlüssel übergeben. */
    async einladen(zeige: (nummer: string) => void, frage: (zahl: string) => Promise<boolean>): Promise<boolean> {
      // Vorher einmal alles vom Server nachlesen: das neue Gerät holt gleich das ganze Buch, da darf nichts fehlen oder unlesbar sein
      await allein(async () => { const x = await laden(); if (x) { x.teile = {}; await sichern(x); } }); const vorher = await jetzt(); if (vorher.fehler) throw new Satz(vorher.fehler === "beendet" ? "Der Abgleich wurde auf dem anderen Gerät beendet." : vorher.fehler);
      const a = await laden(); if (!a) throw new Satz("Der Abgleich ist nicht eingerichtet."); const geheim = await aufschliessen(a), b = await bund(geheim), v = (verbindung = { ende: false }), ich = await paar(), pk = await pkText(ich), z = hex(zufall(32)), r = `/${b.fach}/raum`;
      const { nummer, sekunden } = await antwort<{ nummer: string; sekunden: number }>(await ruf(r, { method: "POST", json: { zusage: await zusageVon(pk, z) }, kopf: mitFach(b) })), bis = Date.now() + sekunden * 1000; zeige(nummer);
      try { let gast = ""; while (!gast) { if (v.ende) return false; if (Date.now() > bis) throw new Satz("Die Zahl ist abgelaufen. Bitte noch einmal.", "raum"); await warte(1500); if (v.ende) return false; gast = (await antwort<{ pk: string | null }>(await ruf(r, { kopf: mitFach(b) }))).pk || ""; }
        await antwort(await ruf(r, { method: "PUT", json: { pk, zufall: z }, kopf: mitFach(b) })); if (!(await frage(await pruefzahl(pk, z, gast))) || v.ende) { await ruf(r, { method: "DELETE", kopf: mitFach(b) }).catch(() => {}); return false; }
        const iv = zufall(12), ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, await gemeinsam(ich, gast), enc.encode(JSON.stringify({ v: 1, geheim: hex(geheim) })))); await antwort(await ruf(r, { method: "PUT", json: { paket: b64(new Uint8Array([...iv, ...ct])) }, kopf: mitFach(b) })); return true;
      } catch (e) { if (v.ende) return false; throw e; } finally { if (v.ende) await ruf(r, { method: "DELETE", kopf: mitFach(b) }).catch(() => {}); }
    },
    /** Zweites Gerät: Zahl eingeben, Prüfzahl vergleichen, Schlüssel empfangen. `leeren`: das eigene Buch wird ersetzt (nach der Frage in der Oberfläche), erst wenn das andere ganz da ist.
     *  Zwei Schritte: erst die Zusage holen, dann den eigenen Schlüssel schicken. Kennt der Server beides zugleich, könnte er sich eine passende Prüfzahl ausrechnen. */
    async beitreten(nummer: string, name: string, frage: (zahl: string) => Promise<boolean>, leeren = false, server = ""): Promise<Lage | null> {
      geklaert();
      if (await laden()) throw new Satz("Dieses Gerät ist schon verbunden."); ort = server === SERVER ? "" : server; const hier = ort;
      if (!/^\d{4}$/.test(nummer)) throw new Satz("Bitte die vier Ziffern vom anderen Gerät eingeben."); const v = (verbindung = { ende: false }), ich = await paar(), pk = await pkText(ich), r = `/raum/${nummer}`, { gast, zusage } = await antwort<{ gast: string; zusage: string }>(await ruf(r, { method: "POST", json: {} })), kopf = { "x-gast": gast }, bis = Date.now() + 300000;
      await antwort(await ruf(r, { method: "PUT", json: { pk }, kopf }));
      const hole = async <T>(was: (d: { pk: string | null; zufall: string | null; paket: string | null }) => T | null): Promise<T | null> => { for (;;) { if (v.ende) return null; if (Date.now() > bis) throw new Satz("Es kam keine Antwort. Bitte noch einmal.", "raum"); const x = was(await antwort(await ruf(r, { kopf }))); if (x) return x; await warte(1500); } };
      const weg = () => ruf(r, { method: "DELETE", kopf }).catch(() => {});
      try { const er = await hole((d) => (d.pk && d.zufall ? { pk: d.pk, z: d.zufall } : null)); if (!er) { await weg(); return null; } if (await zusageVon(er.pk, er.z) !== zusage) { await weg(); throw new Satz("Die Verbindung war nicht sicher und wurde abgebrochen."); }
        if (!(await frage(await pruefzahl(er.pk, er.z, pk)))) { await weg(); return null; } const paket = await hole((d) => d.paket); if (!paket) { await weg(); return null; }
        const roh = unb64(paket), d = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: roh.slice(0, 12) as BufferSource }, await gemeinsam(ich, er.pk), roh.slice(12) as BufferSource))) as { v: number; geheim: string }; await weg(); if (d.v !== 1 || !/^[0-9a-f]{64}$/.test(d.geheim)) throw new Satz("Das andere Gerät hat eine neuere Fassung. Bitte beide Geräte aktualisieren.");
        const { fern, kaputt } = await holen(await bund(unhex(d.geheim)), {}); if (!fern.length || kaputt.length) throw new Satz("Das Buch vom anderen Gerät war nicht ganz zu holen. Hier ist nichts geändert, bitte noch einmal verbinden.");
        await anlegen(unhex(d.geheim), name, true, { vorrat: fern, leeren, ...(hier ? { server: hier } : {}) }); return jetzt();
      } catch (e) { if (e instanceof Satz && e.art === "raum" && Date.now() < bis) throw new Satz("Auf dem anderen Gerät wurde abgebrochen."); throw e; }
    },
    abbrechen() { if (verbindung) verbindung.ende = true; },
    // ---------- Verbinden mit QR-Code: Treffpunkt, Prüfzahl und Verschlüsselung macht lib/verbinden-qr.ts ----------
    /** Welches Buch? Nur zum Vergleichen zweier Geräte, daraus ist nichts zurückzurechnen. Leer = nicht verbunden. */
    async buchKennzeichen(): Promise<string> { const a = await laden(); return a ? buchVon(a) : ""; },
    /** Gebendes Gerät, erst nach dem Ja des Menschen: vorher einmal alles nachlesen und hinlegen, das neue Gerät holt gleich das ganze Buch. */
    async zugangGeben(): Promise<{ geheim: string; server: string }> { geklaert(); await allein(async () => { const x = await laden(); if (x) { x.teile = {}; await sichern(x); } }); const l = await jetzt(); if (l.fehler) throw new Satz(l.fehler === "beendet" ? "Der Abgleich wurde auf dem anderen Gerät beendet." : l.fehler); const a = await laden(); if (!a) throw new Satz("Der Abgleich ist nicht eingerichtet."); return { geheim: hex(await aufschliessen(a)), server: a.server || "" }; },
    /** Nehmendes Gerät: erst wenn das Buch ganz da ist, ändert sich hier etwas. `leeren` wie bei `beitreten`. */
    async zugangNehmen(z: { geheim: string; server: string }, name: string, leeren = false): Promise<Lage> { geklaert(); if (await laden()) throw new Satz("Dieses Gerät ist schon verbunden."); if (!/^[0-9a-f]{64}$/.test(z.geheim)) throw new Satz("Das andere Gerät hat eine neuere Fassung. Bitte beide Geräte aktualisieren."); const s = z.server ? serverForm(z.server) : ""; if (s === null) throw new Satz("Die Adresse des Servers stimmt nicht."); const hier = s === SERVER ? "" : s; ort = hier;
      const { fern, kaputt } = await holen(await bund(unhex(z.geheim)), {}); if (!fern.length || kaputt.length) throw new Satz("Das Buch vom anderen Gerät war nicht ganz zu holen. Hier ist nichts geändert, bitte noch einmal verbinden."); await anlegen(unhex(z.geheim), name, true, { vorrat: fern, leeren, ...(hier ? { server: hier } : {}) }); return jetzt(); },
    // ---------- Familientermine: die Gruppe reist im Heft mit, wenn der Nutzer es ausdrücklich will (Familienakte docs/FAMILIENTERMINE.md) ----------
    /** ⛔ Genau EIN Feld: zwei würden beim Mischen aus zwei Gruppen eine machen. Das Heft bekommt jeder, der das Portemonnaie teilt; wer hier schreibt, hat vorher gefragt. Leer = keine Gruppe oder nicht verbunden. */
    async familieLesen(): Promise<string> { const a = await laden(); return a ? String(wert(a.heft["x:familie"], "g") ?? "") : ""; },
    /** Geht mit der nächsten Runde hinaus; "" nimmt die Gruppe auf allen Geräten weg (wer den Schlüssel schon gelesen hat, behält ihn).
     *  ⛔ `buch` ist das Kennzeichen (`buchKennzeichen`) des Portemonnaies, für das der Mensch „Ja“ gesagt hat; verglichen wird unter der Sperre. Ist inzwischen ein anderes oder keines verbunden: nichts geschrieben, false. */
    async familieSetzen(w: string, buch: string): Promise<boolean> { geklaert(); if (typeof w !== "string" || w.length > 4096) throw new Satz("Das ist zu lang."); const da = await allein(async () => { const a = await laden(); if (!a || !buch || await buchVon(a) !== buch) return false; const alt = a.heft["x:familie"]?.g; if (String(alt?.[0] ?? "") !== w) { a.heft["x:familie"] = { g: [w || null, Math.max(Date.now(), (alt?.[1] || 0) + 1), a.geraet] }; await sichern(a); } return true; }); if (da) void jetzt().catch(() => undefined); return da; },
    /** Nur dieses Gerät abmelden, oder den Abgleich für alle beenden (dann ist auf dem Server nichts mehr). Die Buchungen bleiben überall. */
    beenden: (alle: boolean) => allein(async () => { let a = await laden(); if (!a) return; const b = await bund(await aufschliessen(a));
      if (alle) for (const w of tueren(a)) { const t = await bund(await ausRiegel(a, a[w]!)); await ruf(`/tuer/${t.fach}`, { method: "DELETE", kopf: mitFach(t) }).catch(() => {}); }
      if (alle) { const r = await ruf(`/${b.fach}`, { method: "DELETE", kopf: mitFach(b) }); if (!r.ok && r.status !== 404 && r.status !== 410) await antwort(r); }
      else for (let i = 0; i < 4; i++) { if ((await runde()).fehler || !(a = await laden())) break; // was hier noch neu ist, geht vorher hinaus
        const n = await teilName(b, "kern"), h = teileVon(a.heft).kern || {}; h[`g:${a.geraet}`] = { ...h[`g:${a.geraet}`], _weg: [1, Date.now(), a.geraet] }; const r = await ruf(`/${b.fach}/teil/${n}`, { method: "PUT", bytes: await verpacken(b, n, fest(h)), kopf: { ...mitFach(b), "x-stand": String(a.teile[n]?.stand || 0), "content-type": "application/octet-stream" } }).catch(() => null); if (r?.status !== 409) break; }
      await vergessen(); }),
  };
}
