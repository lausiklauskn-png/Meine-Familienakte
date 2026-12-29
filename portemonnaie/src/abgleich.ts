// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/abgleich.ts (bis auf die benannten Ersetzungen gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
// Handy und Tablet abgleichen (0.9.75, Klaus 29.12.2026): das Haushaltsbuch über den Briefkasten auf dem eigenen Server (Repo Datei-Post, `briefkasten.mjs`).
//  - Der Server sieht nur Verschlüsseltes, Größen, Zeiten und Adressen. Der lange Schlüssel entsteht auf dem ersten Gerät und verlässt es nur verschlüsselt an das zweite.
//  - Verbinden: vier Ziffern führen die Geräte zusammen, eine Prüfzahl auf beiden zeigt, dass niemand dazwischen sitzt (Schlüsseltausch P-256; das erste Gerät legt seinen Schlüssel vorher fest).
//  - Jedes Gerät hat immer das ganze Buch. Es liegt in Teilen (je Monat einer) auf dem Server; geschrieben wird ein Teil nur auf den Stand, den man gelesen hat.
//  - Zusammengeführt wird in src/haushalt/gleich.ts, ins Register geschrieben in src/haushalt.ts (`abgleichen`).
import { fest, mischen, wert, type Heft } from "./haushalt/gleich.ts";
import { teilVonDing } from "./haushalt/gleich-akte.ts";
import { akteKennung } from "../anschluss.ts";

export const SERVER = "https://dateien.family-projekt.de";
const DB = "FamilienakteAbgleich1", FORMAT = "private-akte-abgleich-1", enc = new TextEncoder(), dec = new TextDecoder();
type Ablage = { fach: string; schluessel: { iv: Uint8Array; ct: ArrayBuffer }; riegel: CryptoKey; geraet: string; name: string; heft: Heft; teile: Record<string, { stand: number; inhalt: string }>; erst: boolean; zuletzt: number; fehler: string;
  /** Gerade verbunden: das Buch des anderen Geräts, schon geholt. Es ersetzt das eigene in einem einzigen Schreiben. */ vorrat?: Heft[]; leeren?: boolean; /** Stand des Registers beim letzten Mal */ register?: number };
type Haushalt = { abgleichen: (heft: Heft, geraet: string, fern: Heft[], erst?: boolean, leeren?: boolean, stand?: number) => Promise<{ heft: Heft; neu: number; anders: boolean; stand: number }> };
export type Lage = { an: boolean; geraete: string[]; name: string; zuletzt: number; fehler: string; laeuft: boolean };

const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, "0")).join(""), unhex = (s: string) => Uint8Array.from(s.match(/../g) || [], (h) => parseInt(h, 16));
const b64 = (b: ArrayBuffer | Uint8Array) => { let s = ""; for (const x of new Uint8Array(b as ArrayBuffer)) s += String.fromCharCode(x); return btoa(s); }, unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const zufall = (n: number) => crypto.getRandomValues(new Uint8Array(n)), sha = async (t: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(t)));
class Satz extends Error { constructor(text: string, readonly art = "") { super(text); } }

// ---------- Ablage auf dem Gerät ----------
const db = () => new Promise<IDBDatabase>((ja, nein) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore("a"); r.onsuccess = () => ja(r.result); r.onerror = () => nein(r.error); });
async function tx<T>(art: IDBTransactionMode, tun: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const d = await db(); try { return await new Promise<T>((ja, nein) => { const t = d.transaction("a", art), r = tun(t.objectStore("a")); t.oncomplete = () => ja(r.result); t.onerror = t.onabort = () => nein(t.error); }); } finally { d.close(); } }
const laden = () => tx<Ablage | undefined>("readonly", (s) => s.get(akteKennung())), sichern = (a: Ablage) => tx("readwrite", (s) => s.put(a, akteKennung())), vergessen = () => tx("readwrite", (s) => s.delete(akteKennung()));

// ---------- Schlüssel ----------
const hkdf = async (geheim: Uint8Array, wozu: string, bytes = 32) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: enc.encode(FORMAT), info: enc.encode(wozu) }, await crypto.subtle.importKey("raw", geheim as BufferSource, "HKDF", false, ["deriveBits"]), bytes * 8));
type Bund = { fach: string; token: string; inhalt: CryptoKey; namen: CryptoKey };
async function bund(geheim: Uint8Array): Promise<Bund> {
  return { fach: hex(await hkdf(geheim, "fach", 16)), token: hex(await hkdf(geheim, "token")), inhalt: await crypto.subtle.importKey("raw", await hkdf(geheim, "inhalt") as BufferSource, "AES-GCM", false, ["encrypt", "decrypt"]), namen: await crypto.subtle.importKey("raw", await hkdf(geheim, "namen") as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]) };
}
/** Auf dem Gerät liegt der lange Schlüssel hinter einem zweiten, den der Browser nie herausgibt. */
async function einschliessen(geheim: Uint8Array): Promise<Pick<Ablage, "schluessel" | "riegel">> { const riegel = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]), iv = zufall(12); return { riegel, schluessel: { iv, ct: await crypto.subtle.encrypt({ name: "AES-GCM", iv }, riegel, geheim as BufferSource) } }; }
const aufschliessen = async (a: Ablage) => new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: a.schluessel.iv as BufferSource }, a.riegel, a.schluessel.ct));
const teilName = async (b: Bund, teil: string) => hex(await crypto.subtle.sign("HMAC", b.namen, enc.encode(teil))).slice(0, 32);
const strom = async (b: Uint8Array, s: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(s as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
async function verpacken(b: Bund, name: string, inhalt: string): Promise<Uint8Array> { const iv = zufall(12), ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource, additionalData: enc.encode(`${FORMAT}|${b.fach}|${name}`) }, b.inhalt, await strom(enc.encode(inhalt), new CompressionStream("gzip")) as BufferSource), aus = new Uint8Array(12 + ct.byteLength); aus.set(iv); aus.set(new Uint8Array(ct), 12); return aus; }
async function auspacken(b: Bund, name: string, roh: Uint8Array): Promise<string> { return dec.decode(await strom(new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: roh.slice(0, 12) as BufferSource, additionalData: enc.encode(`${FORMAT}|${b.fach}|${name}`) }, b.inhalt, roh.slice(12) as BufferSource)), new DecompressionStream("gzip"))); }

// ---------- Netz ----------
const adresse = () => (globalThis as { __paAbgleichServer?: string }).__paAbgleichServer || SERVER;
const SAETZE: Record<string, string> = { gesperrt: "Zu viele Versuche. Bitte in einer Viertelstunde noch einmal.", code: "Dieser Zugangscode gilt nicht.", zu_viele: "Mit diesem Zugangscode sind schon zu viele Abgleiche eingerichtet.", voll: "Auf dem Server ist kein Platz mehr.", fach: "Auf dem Server liegt dieser Abgleich nicht mehr. Bitte hier beenden und neu verbinden.", token: "Der Server erkennt dieses Gerät nicht. Bitte später noch einmal.", raum: "Diese Zahl gilt nicht (mehr). Bitte auf dem anderen Gerät eine neue holen.", belegt: "Der Server ist gerade ausgelastet. Bitte gleich noch einmal." };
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

// ---------- Verbinden ----------
const paar = () => crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
const pkText = async (k: CryptoKeyPair) => b64(await crypto.subtle.exportKey("raw", k.publicKey));
const gemeinsam = async (meins: CryptoKeyPair, pk: string) => crypto.subtle.importKey("raw", await hkdf(new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", unb64(pk) as BufferSource, { name: "ECDH", namedCurve: "P-256" }, false, []) }, meins.privateKey, 256)), "verbinden") as BufferSource, "AES-GCM", false, ["encrypt", "decrypt"]);
const zusageVon = (pk: string, z: string) => sha(`${FORMAT}|zusage|${pk}|${z}`), pruefzahl = async (pkA: string, z: string, pkB: string) => String(parseInt((await sha(`${FORMAT}|pruefzahl|${pkA}|${z}|${pkB}`)).slice(0, 12), 16) % 10000).padStart(4, "0");
const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function abgleichBauen(haushalt: Haushalt) {
  let laeuft: Promise<Lage> | null = null, nochmal = false, verbindung: { ende: boolean } | null = null;
  const lage = (a: Ablage | undefined): Lage => a ? { an: true, name: a.name, zuletzt: a.zuletzt, fehler: a.fehler, laeuft: !!laeuft, geraete: Object.keys(a.heft).filter((id) => id.startsWith("g:") && !wert(a.heft[id], "_weg")).map((id) => (id === `g:${a.geraet}` ? `${a.name} (dieses)` : String(wert(a.heft[id], "name") || "Gerät"))).sort() } : { an: false, name: "", zuletzt: 0, fehler: "", laeuft: false, geraete: [] };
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
    const vor = await haushalt.abgleichen(a.heft, a.geraet, a.vorrat || [], a.erst, a.leeren, a.register); a.heft = vor.heft; a.register = vor.stand; if (a.vorrat) { delete a.vorrat; delete a.leeren; a.erst = false; } const ich = `g:${a.geraet}`; if (wert(a.heft[ich], "name") !== a.name || wert(a.heft[ich], "_weg")) mischen(a.heft, { [ich]: { name: [a.name, Date.now(), a.geraet], _weg: [null, Date.now(), a.geraet] } }); await sichern(a);
    let neu = 0, anders = vor.anders;
    try {
      for (let versuch = 0; ; versuch++) {
        const { fern, geholt, da, kaputt } = await holen(b, a.teile); for (const n of Object.keys(a.teile)) if (!da.has(n)) delete a.teile[n]; // fehlt dort etwas, geht es noch einmal hin
        if (fern.length) { const r = await haushalt.abgleichen(a.heft, a.geraet, fern, a.erst, false, a.register); a.heft = r.heft; a.register = r.stand; neu += r.neu; anders = anders || r.anders; } a.erst = false; Object.assign(a.teile, geholt); await sichern(a);
        // Hinaus geht nur, was dort anders ist
        let streit = false; const hinaus = await Promise.all(Object.entries(teileVon(a.heft)).map(async ([teil, h]) => [await teilName(b, teil), h] as [string, Heft])); for (const n of kaputt) if (!hinaus.some(([x]) => x === n)) hinaus.push([n, {}]);
        for (const [n, h] of hinaus) { const inhalt = fest(h), s = await sha(inhalt); if (a.teile[n]?.inhalt === s) continue;
          const r = await ruf(`/${b.fach}/teil/${n}`, { method: "PUT", bytes: await verpacken(b, n, inhalt), kopf: { ...mitFach(b), "x-stand": String(a.teile[n]?.stand || 0), "content-type": "application/octet-stream" } }); if (r.status === 409) { streit = true; if (a.teile[n]) a.teile[n].stand = -1; continue; }
          a.teile[n] = { stand: (await antwort<{ stand: number }>(r)).stand, inhalt: s }; }
        if (!streit) break; if (versuch > 5) throw new Satz("Das andere Gerät schreibt gerade.", "streit"); await warte(200 + Math.random() * 600);
      }
      a.zuletzt = Date.now(); a.fehler = ""; await sichern(a);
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
  const jetzt = (): Promise<Lage> => { if (laeuft) { nochmal = true; return laeuft; } laeuft = allein(runde).finally(() => { laeuft = null; if (nochmal) { nochmal = false; void jetzt(); } }); return laeuft; };
  const anlegen = async (geheim: Uint8Array, name: string, erst: boolean, dazu: Partial<Ablage> = {}) => { await sichern({ fach: (await bund(geheim)).fach, ...(await einschliessen(geheim)), geraet: hex(zufall(8)), name: name.trim().slice(0, 40) || "Gerät", heft: {}, teile: {}, erst, zuletzt: 0, fehler: "", ...dazu }); };

  return {
    codeForm, jetzt,
    async lage(): Promise<Lage> { return lage(await laden().catch(() => undefined)); },
    /** Erstes Gerät: mit dem Zugangscode aus der Datei-Post ein Fach auf dem Server anlegen. */
    async beginnen(code: string, name: string): Promise<Lage> {
      const c = codeForm(code); if (!c) throw new Satz("Der Zugangscode hat zwölf Zeichen, zum Beispiel 7K4M-P2QX-9TRB."); const geheim = zufall(32), b = await bund(geheim);
      await antwort(await ruf("/faecher", { method: "POST", json: { kennung: await codeKennung(c), fach: b.fach, token: b.token } })); await anlegen(geheim, name, false); return jetzt();
    },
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
    async beitreten(nummer: string, name: string, frage: (zahl: string) => Promise<boolean>, leeren = false): Promise<Lage | null> {
      if (!/^\d{4}$/.test(nummer)) throw new Satz("Bitte die vier Ziffern vom anderen Gerät eingeben."); const v = (verbindung = { ende: false }), ich = await paar(), pk = await pkText(ich), r = `/raum/${nummer}`, { gast, zusage } = await antwort<{ gast: string; zusage: string }>(await ruf(r, { method: "POST", json: {} })), kopf = { "x-gast": gast }, bis = Date.now() + 300000;
      await antwort(await ruf(r, { method: "PUT", json: { pk }, kopf }));
      const hole = async <T>(was: (d: { pk: string | null; zufall: string | null; paket: string | null }) => T | null): Promise<T | null> => { for (;;) { if (v.ende) return null; if (Date.now() > bis) throw new Satz("Es kam keine Antwort. Bitte noch einmal.", "raum"); const x = was(await antwort(await ruf(r, { kopf }))); if (x) return x; await warte(1500); } };
      const weg = () => ruf(r, { method: "DELETE", kopf }).catch(() => {});
      try { const er = await hole((d) => (d.pk && d.zufall ? { pk: d.pk, z: d.zufall } : null)); if (!er) { await weg(); return null; } if (await zusageVon(er.pk, er.z) !== zusage) { await weg(); throw new Satz("Die Verbindung war nicht sicher und wurde abgebrochen."); }
        if (!(await frage(await pruefzahl(er.pk, er.z, pk)))) { await weg(); return null; } const paket = await hole((d) => d.paket); if (!paket) { await weg(); return null; }
        const roh = unb64(paket), d = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: roh.slice(0, 12) as BufferSource }, await gemeinsam(ich, er.pk), roh.slice(12) as BufferSource))) as { v: number; geheim: string }; await weg(); if (d.v !== 1 || !/^[0-9a-f]{64}$/.test(d.geheim)) throw new Satz("Das andere Gerät hat eine neuere Fassung. Bitte beide Geräte aktualisieren.");
        const { fern, kaputt } = await holen(await bund(unhex(d.geheim)), {}); if (!fern.length || kaputt.length) throw new Satz("Das Buch vom anderen Gerät war nicht ganz zu holen. Hier ist nichts geändert, bitte noch einmal verbinden.");
        await anlegen(unhex(d.geheim), name, true, { vorrat: fern, leeren }); return jetzt();
      } catch (e) { if (e instanceof Satz && e.art === "raum" && Date.now() < bis) throw new Satz("Auf dem anderen Gerät wurde abgebrochen."); throw e; }
    },
    abbrechen() { if (verbindung) verbindung.ende = true; },
    /** Nur dieses Gerät abmelden, oder den Abgleich für alle beenden (dann ist auf dem Server nichts mehr). Die Buchungen bleiben überall. */
    beenden: (alle: boolean) => allein(async () => { let a = await laden(); if (!a) return; const b = await bund(await aufschliessen(a));
      if (alle) { const r = await ruf(`/${b.fach}`, { method: "DELETE", kopf: mitFach(b) }); if (!r.ok && r.status !== 404 && r.status !== 410) await antwort(r); }
      else for (let i = 0; i < 4; i++) { if ((await runde()).fehler || !(a = await laden())) break; // was hier noch neu ist, geht vorher hinaus
        const n = await teilName(b, "kern"), h = teileVon(a.heft).kern || {}; h[`g:${a.geraet}`] = { ...h[`g:${a.geraet}`], _weg: [1, Date.now(), a.geraet] }; const r = await ruf(`/${b.fach}/teil/${n}`, { method: "PUT", bytes: await verpacken(b, n, fest(h)), kopf: { ...mitFach(b), "x-stand": String(a.teile[n]?.stand || 0), "content-type": "application/octet-stream" } }).catch(() => null); if (r?.status !== 409) break; }
      await vergessen(); }),
  };
}
