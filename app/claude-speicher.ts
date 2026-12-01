"use client";
// Wo „Direkt mit Claude“ etwas ablegt (Stufe K1). Alles bleibt auf dem Gerät, nichts davon kommt in ein Repo oder ins Netz.
// - API-Schlüssel: nie im Klartext. Pro wie die Profile der Maske – verschlüsselt mit dem Geheimnis der eigenen Profile
//   (Pro-Tresor oder App-Speicher). Tresor gesperrt: nicht lesbar. Basic und Demo: nur bis zum Schließen der App.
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

export async function schluesselLaden(): Promise<SchluesselStand> {
  const ort = profilStand().ort;
  if (ort === "gesperrt") return { schluessel: sitzungSchluessel, ort: "gesperrt", dauerhaft: false };
  if (!dauerhaftOrt(ort)) return { schluessel: sitzungSchluessel, ort: "sitzung", dauerhaft: false };
  const paket = lesen(SCHLUESSEL_KEY);
  if (!istPaket(paket)) return { schluessel: sitzungSchluessel, ort: ort as SchluesselOrt, dauerhaft: true };
  const hex = geheimnisFuer(paket.k);
  if (!hex) return { schluessel: sitzungSchluessel, ort: ort as SchluesselOrt, dauerhaft: true, fehler: "Der gespeicherte Schlüssel gehört zu einem anderen Profil und ist hier nicht lesbar." };
  try { return { schluessel: await auf(hex, "schluessel", paket), ort: ort as SchluesselOrt, dauerhaft: true }; }
  catch { return { schluessel: sitzungSchluessel, ort: ort as SchluesselOrt, dauerhaft: true, fehler: "Der gespeicherte Schlüssel ließ sich nicht öffnen." }; }
}

/** Prüft die Form und legt den Schlüssel ab. Die Rückgabe nennt den Schlüssel nicht. */
export async function schluesselSpeichern(roh: string): Promise<{ ok: true; dauerhaft: boolean } | { ok: false; grund: string }> {
  const f = schluesselForm(roh);
  if (!f.ok) return f;
  sitzungSchluessel = f.wert;
  try {
    const g = await geheimnis(true);
    if (!g) return { ok: true, dauerhaft: false };
    if (!schreiben(SCHLUESSEL_KEY, await zu(g.hex, g.k, "schluessel", f.wert))) return { ok: true, dauerhaft: false };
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
