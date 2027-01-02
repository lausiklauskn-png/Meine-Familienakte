/** Geräte verbinden mit einem QR-Code (2.28.164, Klaus 01.01.2027: „egal, welches zeigt und welches scannt“). Ein Gerät zeigt das Bild, das andere liest es; wer schon verbunden ist, gibt dem anderen den Zugang.
 *  Reine Rechnung und Ablauf, ohne Oberfläche und Speicher: für alle Apps gleich. Serverteil: Datei-Post `treffen.mjs`.
 *
 *  ⛔ Regeln: Im Bild steht nur ein gewürfelter Schlüssel, nie ein Zugang, Code oder Name. Es gilt einmal und drei Minuten, danach ist für das Treffen zehn Minuten Zeit. Wer das Bild nur abfotografiert, bekommt nichts: übergeben wird erst nach dem Ja am GEBENDEN Gerät, auf
 *  beiden steht dieselbe Prüfzahl (am gebenden wird sie ABGETIPPT, am nehmenden bestätigt: wer keine Zahl sieht, darf nicht zufällig richtig liegen; und wer schneller war als das eigene Gerät, fällt am nehmenden auf), und das Übergebene ist zusätzlich mit einem Schlüssel verschlossen, den nur diese beiden Geräte rechnen können. Sind beide verbunden, aber nicht miteinander, wird nie etwas ersetzt. */
const FORMAT = "fp-verbinden-1", enc = new TextEncoder(), dec = new TextDecoder();
/** Wofür das Bild gilt. Akten, eigene Koch-Geräte und die gemeinsame Bibliothek vermischen sich nie. */ export type Art = "akten" | "kueche" | "buecher" | "notizblock";
const ARTEN: Art[] = ["akten", "kueche", "buecher", "notizblock"];
export type Bild = { art: Art; /** leer = Family-Projekt */ server: string; k: Uint8Array };
export type Hallo = { /** So heißt das Gerät */ name: string; app: string; verbunden: boolean; /** Kennzeichen der Verbindung, nur zum Vergleichen */ buch: string; /** Kennzeichen des Codes für die Briefe, leer = aus */ briefe?: string; /** Nach der Regel bei zwei Codes (`andererCodeVon`) gibt dieses Gerät den anderen ein */ andererGilt?: boolean; /** kann zu einer Familiengruppe dazuholen (lib/familiengruppe.ts) */ familie?: boolean; /** Fach seiner Familiengruppe, leer = keine; fehlt bei älteren Fassungen */ gruppe?: string; /** Kennzeichen seines Abgleichs der Akte (Briefe, Termine, Notizen), leer = aus; fehlt bei Fassungen vor 2.28.170: dann gilt nur `rolle` */ akte?: string; /** Die Akte hat hier eine eigene Verbindung, neben dem Portemonnaie (docs/AKTE-OHNE-PORTEMONNAIE.md) */ eigen?: boolean };
export type Rolle = "geben" | "nehmen" | "schon" | "beide-neu" | "verschieden";
export class Abbruch extends Error { art: string; constructor(art: string, text: string) { super(text); this.art = art; } }
const SAETZE: Record<string, string> = {
  vorbei: "Der QR-Code ist abgelaufen. Bitte einen neuen zeigen.", benutzt: "Diesen QR-Code hat schon ein anderes Gerät benutzt. Warst du das nicht selbst, tippe dort auf „Nein“ und zeig einen neuen.", viele: "Gerade verbinden sich zu viele Geräte. Bitte in ein paar Minuten noch einmal.",
  gesperrt: "Zu viele Versuche. Bitte in ein paar Minuten noch einmal.", netz: "Der Server ist gerade nicht zu erreichen.", weg: "Dieser Server kann das noch nicht. Er braucht zuerst ein Update.", sicher: "Die Verbindung war nicht sicher und wurde abgebrochen.", ende: "Auf dem anderen Gerät wurde abgebrochen.",
};
const abbruch = (art: string) => new Abbruch(art, SAETZE[art] || "Das hat nicht geklappt. Bitte noch einmal.");

const b64 = (b: Uint8Array) => { let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s); }, unb64 = (t: string) => Uint8Array.from(atob(t), (z) => z.charCodeAt(0));
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, "0")).join(""), zufall = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const sha = async (t: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(t)));
const hkdf = async (geheim: Uint8Array, wozu: string, bytes = 32) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: enc.encode(FORMAT), info: enc.encode(wozu) }, await crypto.subtle.importKey("raw", geheim as BufferSource, "HKDF", false, ["deriveBits"]), bytes * 8));
const aes = async (roh: Uint8Array) => crypto.subtle.importKey("raw", roh as BufferSource, "AES-GCM", false, ["encrypt", "decrypt"]);

/** Der Text im QR-Code: kurz, nur Großbuchstaben, Ziffern und wenige Zeichen, damit das Bild grob und gut lesbar bleibt. */
export const bildNeu = (art: Art, server = ""): Bild => ({ art, server: server.replace(/\/+$/, ""), k: zufall(32) });
export const bildText = (b: Bild) => `FPV1:${b.art.toUpperCase()}:${hex(b.k).toUpperCase()}${b.server ? `:${b.server}` : ""}`;
export function bildLesen(text: string): Bild | null {
  const m = /^FPV1:([A-Z]+):([0-9A-F]{64})(?::((?:https:\/\/|http:\/\/(?:localhost|127\.0\.0\.1)[:/])[^\s#?]{3,120}))?$/i.exec(String(text || "").trim()), art = m?.[1]!.toLowerCase() as Art; if (!m || !ARTEN.includes(art)) return null;
  const server = (m[3] || "").replace(/\/+$/, ""); if (server) try { const u = new URL(server); if (u.username || u.password || u.origin.toLowerCase() !== server.toLowerCase()) return null; } catch { return null; } // „https://bekannt@fremd“ und Pfade gelten nicht
  return { art, server, k: Uint8Array.from(m[2]!.match(/../g)!, (x) => parseInt(x, 16)) };
}
/** Was beide Seiten aus dem Bild rechnen: Name des Treffpunkts und der erste Schlüssel. Die Art steckt mit darin: ein Bild der Küche öffnet nie ein Treffen der Akten. */
export async function ausBild(b: Bild): Promise<{ name: string; schluessel: CryptoKey }> { return { name: hex(await hkdf(b.k, `${b.art}|name`, 16)), schluessel: await aes(await hkdf(b.k, `${b.art}|inhalt`)) }; }
/** Schon miteinander verbunden, es geht nur noch um die Briefe: gibt dieses Gerät seinen Code? Beide rechnen dasselbe, und dasselbe wie die Karte. */
export function gibtBriefe(ich: Hallo, du: Hallo): boolean { if (!ich.briefe || ich.app !== du.app || ich.briefe === du.briefe) return false; if (!du.briefe) return true; return !!ich.andererGilt === !!du.andererGilt ? ich.briefe < du.briefe : !ich.andererGilt; }
/** Beide Portemonnaies sind verschieden, aber eines kann zu seiner Familiengruppe dazuholen: gibt dieses Gerät? Können es beide, gibt das Gerät, das den QR-Code zeigt (Klaus 01.01.2027: „wo ich den Code generiere, das ist das Ausgangsgerät“); null = nichts zu geben: dieselbe Gruppe, keine oder eine ältere Fassung. */
export const gibtFamilie = (ich: Hallo, du: Hallo, zeigt: boolean): boolean | null => du.gruppe === undefined || (ich.gruppe || "") === du.gruppe ? null : ich.familie ? !du.familie || zeigt : du.familie ? false : null;
/** Wer gibt, wer nimmt? Beide Seiten rechnen dasselbe, jede aus ihrer Sicht. */
export function rolle(ich: Hallo, du: Hallo): Rolle { return ich.verbunden && du.verbunden ? ich.buch && ich.buch === du.buch ? "schon" : "verschieden" : ich.verbunden ? "geben" : du.verbunden ? "nehmen" : "beide-neu"; }

/** Was der Mensch am gebenden Gerät wählen kann. `briefe`: dasselbe Portemonnaie, die Akte kommt dazu; `akte`: die Akte ohne Portemonnaie. */ export type Was = "alles" | "geld" | "briefe" | "akte";
export type Plan = { /** null = nichts zu geben */ gebe: boolean | null; wahl: Was[]; /** Beide gleichen ihre Akte schon ab, aber nicht miteinander: wird nie gemischt */ streit: boolean; /** Auch das andere hätte etwas: dafür zeigt es den QR-Code („zeigen“), oder erst nach den Familienterminen („familie“) */ andersherum: "" | "zeigen" | "familie" };
/** Ab 2.28.170: Portemonnaie und Akte sind zwei Verbindungen, jede mit eigener Richtung. Beide Seiten rechnen dasselbe. Zeigen sie in verschiedene Richtungen, gibt das Gerät, das den QR-Code zeigt. Nur die Familiengruppe geht vor, wenn bloß eines dazuholen kann: dann ist das andere oft das eines anderen Menschen, und seine Akte wird dort gar nicht erst angeboten. ⛔ null = das andere Gerät ist älter oder eine andere App: dann gilt alles wie bisher. */
export function plan(ich: Hallo, du: Hallo, zeigt: boolean): Plan | null {
  if (ich.akte === undefined || du.akte === undefined || ich.app !== du.app) return null;
  const selbes = ich.verbunden && du.verbunden && !!ich.buch && ich.buch === du.buch, familie = selbes || !ich.verbunden || !du.verbunden ? null : gibtFamilie(ich, du, zeigt), geld = ich.verbunden === du.verbunden ? null : ich.verbunden;
  const gleich = ich.akte === du.akte, akte = gleich ? (ich.akte || selbes || (!ich.verbunden && !du.verbunden) ? null : geld ?? familie ?? zeigt) : !ich.akte || !du.akte ? !!ich.akte : selbes && ich.briefe && du.briefe && !(ich.eigen && du.eigen) ? (!!ich.eigen !== !!du.eigen ? !!ich.eigen : gibtBriefe(ich, du)) : null;
  const richtungen = [familie, geld, akte].filter((x) => x !== null), gebe = !richtungen.length ? null : richtungen.every((x) => x === richtungen[0]) ? richtungen[0]! : familie ?? zeigt;
  const wahl: Was[] = [...(geld === gebe && geld !== null && akte === gebe ? ["alles" as const] : []), ...(akte !== null && akte === gebe ? [selbes ? "briefe" as const : "akte" as const] : []), ...(geld !== null && geld === gebe ? ["geld" as const] : [])];
  return { gebe, wahl, streit: !gleich && akte === null, andersherum: !richtungen.some((x) => x !== gebe) ? "" : familie !== null && familie === gebe && !(ich.familie && du.familie) ? "familie" : "zeigen" };
}

export type Ruf = (pfad: string, o: { method?: string; json?: unknown; ausweis?: string }) => Promise<Response>;
export type Gespraech = { du: Hallo; rolle: Rolle; /** steht auf beiden Geräten */ zahl: string; sagen: (x: unknown) => Promise<void>; hoeren: <T>(frist?: number) => Promise<T>; /** ⛔ Beenden darf nur, wer zuletzt gehört hat: sonst ist der Treffpunkt weg, bevor das andere Gerät die letzte Nachricht las */ ende: () => Promise<void>; /** Dieses Gerät hat nach der Begrüßung zuletzt gehört (das scannende) */ zuletzt: boolean };
/** Trifft das andere Gerät. `zeigt`: dieses hier zeigt das Bild (`gezeigt` meldet, wie lange es gilt), sonst hat es gescannt. Danach sind beide allein und kennen sich; übergeben wird in der App, nach dem Ja. */
export async function treffen(b: Bild, ich: Hallo, zeigt: boolean, ruf: Ruf, o: { gezeigt?: (sekunden: number) => void; ende?: AbortSignal; pause?: number } = {}): Promise<Gespraech> {
  const { name, schluessel } = await ausBild(b), w = `/treffen/${name}`, pause = o.pause ?? 1200; let ausweis = "", nr = 0, gelesen = 0, bis = Date.now() + 600_000, riegel = schluessel;
  const frage = async <T>(pfad: string, x: { method?: string; json?: unknown } = {}): Promise<T> => {
    for (let i = 0; ; i++) { if (o.ende?.aborted) throw new Abbruch("selbst", ""); let r: Response; try { r = await ruf(pfad, { ...x, ausweis }); } catch (e) { if ((e as { art?: string })?.art === "aus") throw new Abbruch("aus", (e as Error).message); if (i < 4) { await new Promise((f) => setTimeout(f, pause)); continue; } throw abbruch("netz"); }
      if (r.ok) return await r.json() as T; const d = await r.json().catch(() => ({})) as { fehler?: string }; throw abbruch(d.fehler || (r.status === 404 ? "weg" : "")); } };
  const ende = async () => { if (ausweis) await ruf(w, { method: "DELETE", ausweis }).catch(() => undefined); };
  o.ende?.addEventListener("abort", () => void ende(), { once: true }); // zu heißt zu: das Bild gilt sofort nicht mehr
  /* Name und Lage gehören zum Geheimtext: niemand kann eine Nachricht an eine andere Stelle setzen oder der anderen Seite zurückspielen */
  const marke = (vonZeigend: boolean, n: number) => enc.encode(`${FORMAT}|${name}|${vonZeigend ? "a" : "b"}|${n}`);
  const sagen = async (x: unknown) => { const iv = zufall(12), ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource, additionalData: marke(zeigt, nr) as BufferSource }, riegel, enc.encode(JSON.stringify(x)))), paket = b64(new Uint8Array([...iv, ...ct])); await frage(`${w}/sagen`, { method: "POST", json: { nr, paket } }); nr++; };
  const hoeren = async <T>(frist = 600_000): Promise<T> => { const spaet = Math.min(bis, Date.now() + frist); for (;;) {
    const d = await frage<{ da: boolean; sagt: string[] }>(w).catch((e) => { throw e instanceof Abbruch && e.art === "vorbei" && Date.now() < bis - 2000 ? abbruch("ende") : e; }); if (d.sagt.length > gelesen) { const roh = unb64(d.sagt[gelesen]!); let t: string;
      try { t = dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: roh.slice(0, 12) as BufferSource, additionalData: marke(!zeigt, gelesen) as BufferSource }, riegel, roh.slice(12) as BufferSource)); } catch { throw abbruch("sicher"); } gelesen++; return JSON.parse(t) as T; }
    if (Date.now() > spaet) throw abbruch("vorbei"); await new Promise((f) => setTimeout(f, pause)); } };
  try {
    const t = await frage<{ ausweis: string; sekunden: number }>(zeigt ? w : `${w}/dazu`, { method: "POST", json: {} }); ausweis = t.ausweis; bis = Date.now() + t.sekunden * 1000; if (zeigt) o.gezeigt?.(t.sekunden);
    // Erst die Zusage, dann die Schlüssel: auch wer Bild UND Server hätte, kann sich keine passende Prüfzahl ausrechnen
    const paar = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]), pk = b64(new Uint8Array(await crypto.subtle.exportKey("raw", paar.publicKey))), zusage = (p: string, z: string) => sha(`${FORMAT}|zusage|${p}|${z}`);
    let a: string, z: string, bPk: string;
    if (zeigt) { z = hex(zufall(32)); a = pk; for (;;) { const d = await frage<{ da: boolean }>(w); if (d.da) { bis = Date.now() + 600_000; break; } if (Date.now() > bis) throw abbruch("vorbei"); await new Promise((f) => setTimeout(f, pause)); } await sagen({ zusage: await zusage(pk, z) }); bPk = (await hoeren<{ pk: string }>()).pk; await sagen({ pk, z }); }
    else { const v = (await hoeren<{ zusage: string }>()).zusage; await sagen({ pk }); const d = await hoeren<{ pk: string; z: string }>(); if (await zusage(d.pk, d.z) !== v) throw abbruch("sicher"); a = d.pk; z = d.z; bPk = pk; }
    const s = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", unb64(zeigt ? bPk : a) as BufferSource, { name: "ECDH", namedCurve: "P-256" }, false, []) }, paar.privateKey, 256)), beide = new Uint8Array([...s, ...b.k]);
    riegel = await aes(await hkdf(beide, `${b.art}|uebergabe|${a}|${bPk}`)); /* aus dem ganzen Ablauf: Art, Treffpunkt, beide Schlüssel in ihrer Rolle, das gemeinsame Geheimnis */ const zahl = String(parseInt(hex(await hkdf(beide, `${b.art}|pruefzahl|${name}|a:${a}|${z}|b:${bPk}`, 6)), 16) % 10000).padStart(4, "0");
    // Erst grüßt das scannende Gerät, dann das zeigende: so ist klar, wer zuletzt hört
    let du: Hallo; if (zeigt) { du = await hoeren<Hallo>(); await sagen(ich); } else { await sagen(ich); du = await hoeren<Hallo>(); } return { du: { name: String(du.name || "Gerät").slice(0, 40), app: String(du.app || ""), verbunden: !!du.verbunden, buch: String(du.buch || ""), briefe: String(du.briefe || ""), andererGilt: du.andererGilt === true, familie: du.familie === true, ...(typeof du.gruppe === "string" ? { gruppe: du.gruppe.slice(0, 40) } : {}), ...(typeof du.akte === "string" ? { akte: du.akte.slice(0, 40), eigen: du.eigen === true } : {}) }, rolle: rolle(ich, du), zahl, sagen, hoeren, ende, zuletzt: !zeigt };
  } catch (e) { await ende(); throw e; }
}
