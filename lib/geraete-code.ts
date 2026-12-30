/** Code für den Abgleich der Briefe (2.28.154, Fund der unabhängigen Prüfung 30.12.2026).
 *  Name und eigener Code des Portemonnaies dürfen leicht sein, und hinter ihnen liegt dessen Schlüssel auf dem Server: wer die Daten des Servers hat, könnte ihn ohne Zeitgrenze erraten. Für Briefe,
 *  auch Gesundheitsunterlagen, reicht das nicht. Darum gehört in ihren Schlüssel zusätzlich dieser Code: die App würfelt ihn (14 Zeichen aus 31, dazu zwei Prüfzeichen), er steht nur auf den Geräten
 *  und geht nie auf den Server, auch nicht verschlossen. Selbst Ausgedachtes und Vertipptes fällt an den Prüfzeichen auf. Reine Rechnung, für alle Apps gleich. */
const ZEICHEN = "23456789abcdefghjkmnpqrstuvwxyz", LANG = 14, enc = new TextEncoder();
async function pruefzeichen(kern: string): Promise<string> { const b = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(`geraete-code|${kern}`))), n = ((b[0]! << 16) | (b[1]! << 8) | b[2]!) % 961; return ZEICHEN[Math.floor(n / 31)]! + ZEICHEN[n % 31]!; }
export async function codeNeu(): Promise<string> { let kern = ""; while (kern.length < LANG) { const x = crypto.getRandomValues(new Uint8Array(1))[0]!; if (x < 248) kern += ZEICHEN[x % 31]!; } return kern + await pruefzeichen(kern); }
/** Eingetipptes: Striche, Leerzeichen, Groß und Klein zählen nicht. `null` = nicht von der App vergeben oder vertippt. */
export async function codeLesen(t: string): Promise<string | null> { const s = String(t || "").toLowerCase().replace(/[^a-z0-9]/g, ""), kern = s.slice(0, LANG); return s.length === LANG + 2 && [...s].every((z) => ZEICHEN.includes(z)) && await pruefzeichen(kern) === s.slice(LANG) ? s : null; }
export const codeZeigen = (s: string) => s.replace(/(.{4})(?=.)/g, "$1-");
/** Dehnt den Code (600 000 Runden). Langsam, darum einmal beim Eingeben und danach gemerkt. */
export async function codeSchluessel(code: string, zweck: string): Promise<Uint8Array> { const k = await crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveBits"]); return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(`geraete-code|${zweck}`), iterations: 600000 }, k, 256)); }
