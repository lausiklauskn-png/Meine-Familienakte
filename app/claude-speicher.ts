"use client";
// Wo „Direkt mit Claude“ etwas ablegt (Stufe K1). Alles bleibt auf dem Gerät, nichts davon kommt in ein Repo oder ins Netz.
// - API-Schlüssel: nie im Klartext. In der Pro-App verschlüsselt im Speicher der App, mit einem Geheimnis dieses Geräts
//   (Klaus 01.12.2026, Gerätetest: der Schlüssel war nach jedem Update weg, weil er am offenen Pro-Tresor hing; „hier ist
//   es gar nicht nötig“). Er bleibt damit über Neustart und Update, auch bei gesperrtem Tresor. Schutz = der eigene Speicher
//   der App auf dem Gerät. Früher mit dem Geheimnis der Profile Abgelegtes wird beim ersten Lesen umgezogen.
//   Basic und Demo: nur bis zum Schließen der App.
// - Protokoll „Was hat Claude gesehen und getan“: ebenso verschlüsselt, ohne den hinausgegangenen Text; sonst nur für die Sitzung.
// - Tagessumme und Einstellungen (Modell, Grenzen): nur Zahlen und Namen, im Speicher der App.
import { neueProfile } from "../lib/maske-profil.ts";
import { auf, istPaket, schluesselForm, zu } from "../lib/claudekern/schluessel.ts";
import { GRENZEN_VORGABE, MODELL_VORGABE, grenzenLesen, istModell, tagVon, tagesStandLesen, tagesStandPlus, type Grenzen, type ModellId, type TagesStand } from "../lib/claudekern/kosten.ts";
import { protokollZumSpeichern, type ProtokollEintrag } from "../lib/claudekern/lauf.ts";
import { profilStand, profileSpeichern, type ProfilOrt } from "./maske-profil-speicher";

const SCHLUESSEL_KEY = "familienakte_claude_schluessel_v1";
const PROTOKOLL_KEY = "familienakte_claude_protokoll_v1";
const TAG_KEY = "familienakte_claude_tag_v1";
const EINSTELLUNG_KEY = "familienakte_claude_einstellungen_v1";

export type SchluesselOrt = "tresor" | "geraet" | "sitzung" | "gesperrt";
export type SchluesselStand = { schluessel: string | null; ort: SchluesselOrt; dauerhaft: boolean; fehler?: string };

let sitzungSchluessel: string | null = null;
let sitzungProtokoll: ProtokollEintrag[] = [];
let sitzungGespraeche: GespeichertesGespraech[] = [];

const dauerhaftOrt = (o: ProfilOrt) => o === "tresor" || o === "geraet";
const lesen = (key: string): unknown => { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; } };
const schreiben = (key: string, wert: unknown) => { try { localStorage.setItem(key, JSON.stringify(wert)); return true; } catch { return false; } };

/** Geheimnis der eigenen Profile; legt Profile an, wenn es noch keine gibt (wie beim Merken eines Pseudo-Auftrags). */
async function geheimnis(anlegen: boolean): Promise<{ k: string; hex: string } | null> {
  const p = profilStand();
  if (!dauerhaftOrt(p.ort)) return null;
  let profile = p.eigene;
  if (!profile) { if (!anlegen) return null; profile = await neueProfile(); await profileSpeichern(profile); }
  const k = profile.eigenerSchluessel, hex = profile.schluessel[k];
  return hex ? { k, hex } : null;
}
const geheimnisFuer = (k: string) => profilStand().eigene?.schluessel[k] || null;

// Geheimnis dieses Geräts, nur für den API-Schlüssel (32 zufällige Bytes, im Speicher der App).
const GERAET_GEHEIMNIS_KEY = "familienakte_claude_geraet_v1";
const GERAET_K = "geraet";
const proApp = (o: ProfilOrt) => o === "tresor" || o === "geraet" || o === "gesperrt";
function geraetGeheimnis(anlegen: boolean): string | null {
  const v = lesen(GERAET_GEHEIMNIS_KEY);
  if (typeof v === "string" && /^[0-9a-f]{64}$/.test(v)) return v;
  if (!anlegen || typeof crypto === "undefined" || !crypto.getRandomValues) return null;
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");
  return schreiben(GERAET_GEHEIMNIS_KEY, hex) ? hex : null;
}

export async function schluesselLaden(): Promise<SchluesselStand> {
  const ort = profilStand().ort;
  if (!proApp(ort)) return { schluessel: sitzungSchluessel, ort: "sitzung", dauerhaft: false };
  const paket = lesen(SCHLUESSEL_KEY);
  if (!istPaket(paket)) return { schluessel: sitzungSchluessel, ort: "geraet", dauerhaft: true };
  if (paket.k === GERAET_K) {
    const hex = geraetGeheimnis(false);
    if (!hex) return { schluessel: sitzungSchluessel, ort: "geraet", dauerhaft: true, fehler: "Der gespeicherte Schlüssel ließ sich nicht öffnen. Bitte neu eintragen." };
    try { return { schluessel: await auf(hex, "schluessel", paket), ort: "geraet", dauerhaft: true }; }
    catch { return { schluessel: sitzungSchluessel, ort: "geraet", dauerhaft: true, fehler: "Der gespeicherte Schlüssel ließ sich nicht öffnen. Bitte neu eintragen." }; }
  }
  // Ablage von vor 2.28.91: mit dem Geheimnis der Profile verschlossen (liegt im Pro-Tresor oder im App-Speicher).
  if (ort === "gesperrt") return { schluessel: sitzungSchluessel, ort: "gesperrt", dauerhaft: true };
  const hex = geheimnisFuer(paket.k);
  if (!hex) return { schluessel: sitzungSchluessel, ort: "geraet", dauerhaft: true, fehler: "Der gespeicherte Schlüssel gehört zu einem anderen Profil und ist hier nicht lesbar. Bitte neu eintragen." };
  try {
    const klar = await auf(hex, "schluessel", paket);
    const neu = geraetGeheimnis(true); // umziehen: ab jetzt ohne offenen Tresor lesbar
    if (neu) schreiben(SCHLUESSEL_KEY, await zu(neu, GERAET_K, "schluessel", klar));
    return { schluessel: klar, ort: "geraet", dauerhaft: true };
  } catch { return { schluessel: sitzungSchluessel, ort: "geraet", dauerhaft: true, fehler: "Der gespeicherte Schlüssel ließ sich nicht öffnen. Bitte neu eintragen." }; }
}

/** Prüft die Form und legt den Schlüssel ab. Die Rückgabe nennt den Schlüssel nicht. */
export async function schluesselSpeichern(roh: string): Promise<{ ok: true; dauerhaft: boolean } | { ok: false; grund: string }> {
  const f = schluesselForm(roh);
  if (!f.ok) return f;
  sitzungSchluessel = f.wert;
  try {
    if (!proApp(profilStand().ort)) return { ok: true, dauerhaft: false };
    const hex = geraetGeheimnis(true);
    if (!hex) return { ok: true, dauerhaft: false };
    if (!schreiben(SCHLUESSEL_KEY, await zu(hex, GERAET_K, "schluessel", f.wert))) return { ok: true, dauerhaft: false };
    return { ok: true, dauerhaft: true };
  } catch { return { ok: true, dauerhaft: false }; }
}

export function schluesselLoeschen() {
  sitzungSchluessel = null;
  try { localStorage.removeItem(SCHLUESSEL_KEY); } catch { /* nichts gespeichert */ }
}

// ── Einstellungen ───────────────────────────────────────────────────────────────────────────────────────────────────
export type Einstellungen = { modell: ModellId; grenzen: Grenzen };
export function einstellungenLesen(): Einstellungen {
  const r = (lesen(EINSTELLUNG_KEY) || {}) as { modell?: unknown; grenzen?: unknown };
  return { modell: istModell(r.modell) ? r.modell : MODELL_VORGABE, grenzen: r.grenzen ? grenzenLesen(r.grenzen) : { ...GRENZEN_VORGABE } };
}
export const einstellungenSchreiben = (e: Einstellungen) => { schreiben(EINSTELLUNG_KEY, { modell: e.modell, grenzen: grenzenLesen(e.grenzen) }); };

// ── Wahl „durch die Maske“ / „offen“ ───────────────────────────────────────────────────────────────────────
// Klaus 01.12.2026 (Gerätetest 2.28.89): die Wahl bleibt, bis man sie selbst umstellt – auch nach dem Abschicken und nach dem Schließen
// des Fensters. Ersetzt „jeder Auftrag beginnt mit Maske“. Gemerkt je Gerät; ohne gemerkte Wahl gilt die Maske.
const MODUS_KEY = "familienakte-claude-modus-v1";
export const modusLesen = (): "maske" | "offen" => (lesen(MODUS_KEY) === "offen" ? "offen" : "maske");
export const modusSchreiben = (m: "maske" | "offen") => { schreiben(MODUS_KEY, m); };

// ── Werkzeugliste zum Abhaken (Klaus 01.12.2026) ─────────────────────────────────────────────────────────────────────
// Die Haken je Gerät. Gemerkt wird nur, was die Person selbst gesetzt hat; alles andere gilt wie ab Werk (Kern: WERKZEUG_LISTE) –
// ein neues Werkzeug einer späteren Fassung kommt deshalb ausgeschaltet dazu.
const WERKZEUG_KEY = "familienakte-claude-werkzeuge-v1";
export function werkzeugWahlLesen(): Record<string, boolean> {
  const r = lesen(WERKZEUG_KEY), aus: Record<string, boolean> = {};
  if (r && typeof r === "object" && !Array.isArray(r)) for (const [k, v] of Object.entries(r as Record<string, unknown>)) if (typeof v === "boolean" && /^[a-z_]{3,40}$/.test(k)) aus[k] = v;
  return aus;
}
export const werkzeugWahlSchreiben = (w: Record<string, boolean>) => { schreiben(WERKZEUG_KEY, w); };

// ── „Darf Claude sehen“ (Klaus 01.12.2026) ─────────────────────────────────────────────────────────────────────────────
// Angaben, die die Person für „Direkt mit Claude“ dauerhaft freigegeben hat (zum Beispiel den eigenen Namen und das eigene Konto zum
// Ausfüllen). Sie bleiben auf dem Gerät im Speicher der App und gelten nur für diesen Weg, nicht für den Kopierweg zu anderen KIs.
const FREIGABE_KEY = "familienakte-claude-freigaben-v1";
export const FREIGABEN_MAX = 200;
export function freigabenLesen(): string[] {
  const r = lesen(FREIGABE_KEY);
  return Array.isArray(r) ? [...new Set(r.filter((x): x is string => typeof x === "string" && x.trim().length >= 2 && x.length <= 200).map((x) => x.trim()))].slice(0, FREIGABEN_MAX) : [];
}
export const freigabenSchreiben = (liste: string[]) => { schreiben(FREIGABE_KEY, [...new Set(liste.map((x) => x.trim()).filter((x) => x.length >= 2))].slice(0, FREIGABEN_MAX)); };

// ── Tagessumme ──────────────────────────────────────────────────────────────────────────────────────────────────────
export const tagLesen = (jetzt = new Date()): TagesStand => tagesStandLesen(lesen(TAG_KEY), tagVon(jetzt));
export function tagBuchen(eur: number, jetzt = new Date()): TagesStand { const s = tagesStandPlus(tagLesen(jetzt), eur); schreiben(TAG_KEY, s); return s; }

// ── Protokoll ───────────────────────────────────────────────────────────────────────────────────────────────────────
export async function protokollLaden(): Promise<ProtokollEintrag[]> {
  const ids = new Set(sitzungProtokoll.map((e) => e.id));
  let alt: ProtokollEintrag[] = [];
  const paket = lesen(PROTOKOLL_KEY);
  if (istPaket(paket)) {
    const hex = geheimnisFuer(paket.k);
    if (hex) try { const l = JSON.parse(await auf(hex, "protokoll", paket)) as unknown; if (Array.isArray(l)) alt = (l as ProtokollEintrag[]).filter((e) => e && typeof e.id === "string" && typeof e.zeit === "number" && Array.isArray(e.schritte) && Array.isArray(e.platzhalter) && Boolean(e.kosten)); } catch { /* nicht lesbar: nur die Sitzung */ }
  }
  return [...sitzungProtokoll, ...alt.filter((e) => e && !ids.has(e.id))].sort((a, b) => b.zeit - a.zeit);
}

/** Hängt einen Auftrag an. Dauerhaft nur verschlüsselt und ohne den hinausgegangenen Text; sonst bleibt er bis zum Schließen. */
export async function protokollMerken(eintrag: ProtokollEintrag): Promise<{ liste: ProtokollEintrag[]; dauerhaft: boolean }> {
  const bisher = await protokollLaden();
  sitzungProtokoll = [eintrag, ...sitzungProtokoll.filter((e) => e.id !== eintrag.id)];
  const liste = [eintrag, ...bisher.filter((e) => e.id !== eintrag.id)];
  try {
    const g = await geheimnis(false);
    if (g && schreiben(PROTOKOLL_KEY, await zu(g.hex, g.k, "protokoll", JSON.stringify(protokollZumSpeichern(liste))))) return { liste, dauerhaft: true };
  } catch { /* bleibt in der Sitzung */ }
  return { liste, dauerhaft: false };
}

/** Trägt an einem Auftrag nach, was der Nutzer bestätigt oder zurückgenommen hat. */
export async function protokollNachtragen(id: string, zeile: string): Promise<ProtokollEintrag[]> {
  const bisher = await protokollLaden();
  const e = bisher.find((x) => x.id === id);
  if (!e) return bisher;
  return (await protokollMerken({ ...e, geaendert: [...(e.geaendert || []), zeile].slice(-20) })).liste;
}

export function protokollLeeren() {
  sitzungProtokoll = [];
  try { localStorage.removeItem(PROTOKOLL_KEY); } catch { /* nichts gespeichert */ }
}

// ── Letzte Gespräche (Klaus 02.12.2026: „wenn ich oben auf X drücke … die ganze Arbeit umsonst“; die letzten 3) ─────────────
/** Ein Gespräch, wie es im Fenster stand, mit dem Stand für Claude (Verlauf mit Platzhaltern, Zuordnung, Kennungen).
 *  Enthält echte Angaben aus der Akte: dauerhaft nur verschlüsselt mit dem Geheimnis der Profile, sonst bis zum Schließen der App. */
export type GespeichertesGespraech = { id: string; zeit: number; titel: string; beitraege: unknown[]; verlauf: unknown[]; map: Record<string, string>; unterlagen: string[]; post: string[]; mail: unknown[]; vorschlaege: number };
export const GESPRAECHE_MAX = 3;
const GESPRAECH_KEY = "familienakte-claude-gespraeche-v1";
export async function gespraecheLaden(): Promise<GespeichertesGespraech[]> {
  const ids = new Set(sitzungGespraeche.map((g) => g.id));
  let alt: GespeichertesGespraech[] = [];
  const paket = lesen(GESPRAECH_KEY);
  if (istPaket(paket)) {
    const hex = geheimnisFuer(paket.k);
    if (hex) try { const l = JSON.parse(await auf(hex, "gespraeche", paket)) as unknown; if (Array.isArray(l)) alt = (l as GespeichertesGespraech[]).filter((g) => g && typeof g.id === "string" && Array.isArray(g.beitraege)); } catch { /* nicht lesbar: nur die Sitzung */ }
  }
  return [...sitzungGespraeche, ...alt.filter((g) => !ids.has(g.id))].sort((a, b) => b.zeit - a.zeit).slice(0, GESPRAECHE_MAX);
}
export async function gespraechMerken(g: GespeichertesGespraech): Promise<{ liste: GespeichertesGespraech[]; dauerhaft: boolean }> {
  const bisher = await gespraecheLaden();
  const liste = [g, ...bisher.filter((x) => x.id !== g.id)].slice(0, GESPRAECHE_MAX);
  sitzungGespraeche = liste;
  try {
    const gh = await geheimnis(false);
    if (gh && schreiben(GESPRAECH_KEY, await zu(gh.hex, gh.k, "gespraeche", JSON.stringify(liste)))) return { liste, dauerhaft: true };
  } catch { /* bleibt in der Sitzung */ }
  return { liste, dauerhaft: false };
}
export async function gespraechLoeschen(id: string): Promise<GespeichertesGespraech[]> {
  const liste = (await gespraecheLaden()).filter((g) => g.id !== id);
  sitzungGespraeche = liste;
  try { const gh = await geheimnis(false); if (gh) { if (liste.length) schreiben(GESPRAECH_KEY, await zu(gh.hex, gh.k, "gespraeche", JSON.stringify(liste))); else localStorage.removeItem(GESPRAECH_KEY); } } catch { /* nur Sitzung */ }
  return liste;
}
