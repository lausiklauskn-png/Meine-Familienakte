// Spracherkennung auf dem Gerät (Whisper) neben dem heutigen Mikrofon (Google bzw. Androids Sprachfenster) – Nachtsitzung 01.12.2026.
// Die Rechnungen, das Laden und die gemeinsame Ablage stehen im gepinnten Sprachkern (lib/sprachkern/, aus Mein Rezeptbuch, nie von
// Hand ändern). Hier: die Wahl (ab Werk Google), der Stand der Stufen, die Ablage in der APK und die Erkennung fürs Diktat.
// Vorbild: Mein Mixarium neu/spracherkennung.mjs; Bauregel Sage docs/components/21_spracheingabe.md § „Dritter Weg“ und
// docs/BAUREGEL_WHISPER_ABLAGE.md.
import {
  ABLAGE, STUFEN_FOLGE, belegt, freigeben, freigebenImHintergrund, geladeneStufe, geraetErkennung, stufeDa, wegFuer, type Stufe,
} from "../lib/sprachkern/spracherkennung.mjs";
import {
  BEDEUTUNG_ORDNER, WHISPER_ORDNER, andereApps, eintragen, entfernen, geladenVon, holen, mikroErlaubnis, nativAndroid, paket, paketGroesse, umziehen, vorhanden, type Nativ,
} from "../lib/sprachkern/modellablage.mjs";
import { BEDEUTUNG_FOLGE, bedeutungPaket, type BedeutungStufe } from "./bedeutung-pakete";
import { mikrofonVorschalten } from "../lib/sprache/mikrofon";
import { aufnehmenSicher } from "./aufnahme-sicher";

/** Windows-App: das Mikrofon der Felder ist die Windows-Spracherkennung (SAPI) – sie hört nur das Standardmikrofon
 *  (Klaus 02.12.2026: schlecht, angeschlossene Mikrofone wurden nicht angesprochen). */
export const windowsSapi = () => typeof window !== "undefined" && (window as unknown as { FamilienakteDiktat?: { art?: string } }).FamilienakteDiktat?.art === "windows-sapi";

/** Name der App in LIESMICH.txt (jede App trägt sich ein). */
export const APP_NAME = "Familienakte";
const SCHLUESSEL = "familienakte-spracherkennung-v1";
/** „Weiter nach der Mikrofon-Erlaubnis“: baut Android die App bei der Erlaubnis neu auf, öffnet sie das Testfeld wieder. */
export const WEITER_SCHLUESSEL = "familienakte-sr-weiter-v1";
export const EREIGNIS = "familienakte:spracherkennung";

/** In welcher Sprache gesprochen wird (Klaus 29.12.2026), gewählt unter Einstellungen › Spracherkennung, gilt für jedes Mikrofon der App. */
export const SPRECH_SPRACHEN: Array<[string, string]> = [["de-DE", "Deutsch"], ["en-GB", "English"], ["ru-RU", "Русский"], ["tr-TR", "Türkçe"], ["pl-PL", "Polski"], ["uk-UA", "Українська"], ["ar-SA", "العربية"], ["fr-FR", "Français"], ["es-ES", "Español"], ["it-IT", "Italiano"], ["pt-PT", "Português"]];
const SPRECH_SCHLUESSEL = "familienakte-sprech-sprache-v1";
export const sprechSprache = (): string => { try { const w = localStorage.getItem(SPRECH_SCHLUESSEL) || ""; return SPRECH_SPRACHEN.some(([x]) => x === w) ? w : "de-DE"; } catch { return "de-DE"; } };
export const sprechSpracheSetzen = (w: string) => { try { localStorage.setItem(SPRECH_SCHLUESSEL, w); } catch { /* privat */ } melden(); };

export type Wahl = { weg: "google" | "geraet"; stufe: Stufe; jeSprache: Record<string, "google" | "geraet"> };
export type SrStand = { da: Record<Stufe, boolean>; platz: Record<Stufe, number>; ablage: { moeglich: boolean; gewaehlt: boolean; ort: string; von: Partial<Record<Stufe, string>> } };

const leer = (): SrStand => ({ da: { klein: false, mittel: false, gross: false }, platz: { klein: 0, mittel: 0, gross: 0 }, ablage: { moeglich: false, gewaehlt: false, ort: "", von: {} } });
let stand: SrStand = leer();
let nativ: Nativ | null | undefined;
/** Die Android-Seite der Ablage (Plugin „ModellAblage“) – nur in der APK, sonst null (PWA, Windows: benannte Grenze). */
export const ablageNativ = () => { if (nativ === undefined) nativ = typeof window === "undefined" ? null : nativAndroid(window); return nativ; };

export function wahl(): Wahl {
  try { const w = JSON.parse(localStorage.getItem(SCHLUESSEL) || "null"); if (w && (w.weg === "google" || w.weg === "geraet")) return { weg: w.weg, stufe: STUFEN_FOLGE.includes(w.stufe) ? w.stufe : "mittel", jeSprache: w.jeSprache || {} }; } catch { /* privat */ }
  return { weg: "google", stufe: "mittel", jeSprache: {} };
}
export function wahlSetzen(w: Wahl) { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(w)); } catch { /* privat */ } melden(); }
const melden = () => { try { window.dispatchEvent(new Event(EREIGNIS)); } catch { /* ohne Fenster */ } };
export const aktuellerStand = () => stand;

/** Stand aus dem Speicher lesen: Ablage (APK), welche Stufen da sind, Platz. Stimmt die Wahl nicht mehr, fällt sie zurück. */
export async function srStand(): Promise<SrStand> {
  const s = leer(), n = ablageNativ();
  if (n) { s.ablage.moeglich = true; try { const r = await n.stand(); s.ablage.gewaehlt = !!r.gewaehlt; s.ablage.ort = r.ort || ""; } catch { s.ablage.gewaehlt = false; } }
  ABLAGE.basis = s.ablage.gewaehlt && n ? n.url(WHISPER_ORDNER) + "/" : ""; ABLAGE.unter = {}; ABLAGE.groesse = {};
  if (s.ablage.gewaehlt && n) for (const x of STUFEN_FOLGE) {
    const p = paket(x);
    try { if ((await vorhanden(n, p)) === "ja") { ABLAGE.unter[x] = p.unter; ABLAGE.groesse[x] = paketGroesse(p); s.ablage.von[x] = await geladenVon(n, p); } } catch { /* Ordner nicht lesbar */ }
  }
  for (const x of STUFEN_FOLGE) { try { s.da[x] = await stufeDa(x); s.platz[x] = s.da[x] ? await belegt(x) : 0; } catch { s.da[x] = false; } }
  stand = s;
  const w = wahl();
  if (w.weg === "geraet" && !s.da[w.stufe]) { const ers = STUFEN_FOLGE.find((x) => s.da[x]); if (ers) w.stufe = ers; else w.weg = "google"; wahlSetzen(w); }
  else melden();
  return s;
}
let erstStand: Promise<SrStand> | null = null;
/** Einmal beim ersten Mikrofon lesen (danach hält die Karte den Stand frisch). */
export const srStandEinmal = () => { if (!erstStand) { erstStand = srStand().catch(() => stand); if (typeof document !== "undefined") freigebenImHintergrund(document); } return erstStand; };

/** Gilt für diese Sprache „auf dem Gerät“ (und ist die Stufe da)? */
// ⚠ Benannte Grenze (Internetschalter der Akte, Standard aus): die Rechen-Bibliothek (transformers.js 4.3.2) kommt von jsDelivr. Ist das
// Internet der App aus und das Modell in dieser Sitzung noch nicht geladen, bleibt das Mikrofon beim heutigen Weg (fail-soft zu Google).
const appOffline = () => { const b = typeof window === "undefined" ? null : (window as unknown as { PBNetwork?: { ready: boolean; offline: boolean } }).PBNetwork; return Boolean(b && b.ready && b.offline); };
export const geraetAktiv = (sprache = "de-DE") => { const w = wahl(); return wegFuer(sprache, w, stand.da[w.stufe]) === "geraet" && (!appOffline() || geladeneStufe() === w.stufe); };

/** Erkennung fürs Diktat: bei „Auf dem Gerät“ eine Klasse mit der Schnittstelle der Browser-Erkennung (Whisper), sonst null
 *  (dann bleibt das heutige Mikrofon). Einmal-Erkennung (oneShot): ein Satz je Tipp, wie das Sprachfenster der App. */
export function whisperKonstruktor(beiPhase: (p: "hoert" | "laedt" | "erkennt" | "") => void, merken: (e: { stop: () => void } | null) => void = () => {}, sprache = "de-DE") {
  if (!geraetAktiv(sprache)) return null;
  // Das gewählte Mikrofon (auch USB/Bluetooth unter Windows) gilt in jedem Feld, nicht nur nach dem Besuch der Karte (02.12.2026).
  mikrofonVorschalten(window);
  const Basis = geraetErkennung({ stufe: wahl().stufe, beiPhase, aufnahme: aufnehmenSicher });
  // merken: der Knopf beendet bei Whisper nur die AUFNAHME (stop), das Ergebnis kommt danach noch. Die Sitzung selbst zu beenden
  // hängte vorher die Rückrufe ab – der gesprochene Satz ging verloren (gefunden von der Probe).
  return class extends Basis { oneShot = true; constructor() { super(); merken(this); } };
}

/** Vor dem Mikrofon: Erlaubnis über die APK holen (Plugin), ohne dass die Seite dabei verloren geht. */
export const mikro = (wo: string) => mikroErlaubnis({ wo, schluessel: WEITER_SCHLUESSEL, vorher: freigeben });

/* ---------- Gemeinsame Ablage (APK) ---------- */
const cache = async () => { try { return await caches.open("transformers-cache"); } catch { return null; } };
export type Fortschritt = (text: string, anteil: number) => void;
const MB = (n: number) => Math.round(n / 1e6);

/** Ordner wählen; danach ziehen schon geladene Stufen aus dem Speicher der App um (kopieren, Prüfsumme, erst dann dort löschen),
 *  und ein im App-Speicher liegendes Bedeutungsmodell (Sinn-Suche, Stufe klein = e5-small) wird in die Ablage gelegt. */
export async function ablageWaehlen(fort: Fortschritt): Promise<string> {
  const n = ablageNativ(); if (!n) return "";
  try { await n.wahl(); } catch (f) { const m = String((f as Error)?.message || f); return /abgebrochen|cancel/i.test(m) ? "" : m; }
  try { await eintragen(n, WHISPER_ORDNER, APP_NAME); await eintragen(n, BEDEUTUNG_ORDNER, APP_NAME); } catch { return "In den Ordner lässt sich nicht schreiben."; }
  const c = await cache(); let um = 0, fehler = "";
  for (const x of STUFEN_FOLGE) {
    try { const e = await umziehen(n, paket(x), { app: APP_NAME, cache: c, fortschritt: (a, g, t) => fort(`${x}: ${MB(g)} von ${MB(t)} MB`, a) }); if (e !== "nichts") um++; }
    catch (f) { fehler = (f as Error)?.name === "PinFehler" ? "Eine Datei im Speicher der App stimmt nicht mit der Prüfsumme überein; sie bleibt dort." : "Umzug hat nicht geklappt."; }
  }
  /* Bedeutungsmodelle (Klein/Mittel/Groß, Brief 02.12.2026): jede Stufe im Speicher der App zieht um (kopieren, prüfen, dann dort löschen). */
  let b = 0;
  for (const st of BEDEUTUNG_FOLGE) { try { if ((await bedeutungUmziehen(st, fort)) !== "nichts") b++; } catch (f) { fehler = String((f as Error)?.message || "Umzug des Bedeutungsmodells hat nicht geklappt."); } }
  freigeben(); await srStand();
  if (fehler) return fehler;
  return um || b ? `Ablage gewählt. ${um + b} Modell(e) liegen jetzt dort.` : "Ablage gewählt. Im Speicher dieser App lag kein Modell zum Umziehen; was du ab jetzt herunterlädst, kommt in den Ordner.";
}

type ModelleZustand = { models?: Record<string, { installed?: boolean; revision?: string; id?: string; ort?: string; ablage?: string }> };
type FamilyModelsPlugin = { getState: () => Promise<ModelleZustand>; nurAblage?: (o: { stage: string }) => Promise<ModelleZustand> };
const familyModels = () => (window as unknown as { Capacitor?: { Plugins?: { FamilyModels?: FamilyModelsPlugin } } }).Capacitor?.Plugins?.FamilyModels;

/** Bedeutungsmodell einer Stufe in die gemeinsame Ablage legen (Brief 02.12.2026 „Bedeutungsmodell in der gemeinsamen Ablage“):
 *  liegt es dort schon geprüft, wird nichts kopiert; sonst kopiert der Sprachkern die Modelldateien aus dem Speicher der App
 *  (`/_fa_models/<stufe>/model/…`) und prüft die Prüfsumme. Erst danach räumt der Lader (FamilyModels.nurAblage) die Stufe im
 *  App-Speicher – er prüft selbst noch einmal alle vier Dateien und behält die Bibliothek. Kein Download. */
export async function bedeutungUmziehen(stufe: BedeutungStufe, fort: Fortschritt): Promise<"umgezogen" | "vorhanden" | "nichts"> {
  const n = ablageNativ(), fm = familyModels(); if (!n || !fm?.nurAblage) return "nichts";
  try { if (!(await n.stand()).gewaehlt) return "nichts"; } catch { return "nichts"; }
  const p = bedeutungPaket(stufe), m = (await fm.getState()).models?.[stufe];
  if (!m || m.ort !== "app" || m.id !== p.modell || m.revision !== p.revision) return "nichts";
  const r = await holen(n, p, { app: APP_NAME, fortschritt: (a, g, t) => fort(`Bedeutungsmodell ${p.name}: ${MB(g)} von ${MB(t)} MB`, a),
    quelle: (d) => fetch(`/_fa_models/${stufe}/model/${d}`, { cache: "no-store" }) });
  await fm.nurAblage({ stage: stufe });
  try { window.dispatchEvent(new Event("familienakte:modelle")); } catch { /* ohne Fenster */ }
  return r === "geladen" ? "umgezogen" : "vorhanden";
}
/** Andere Apps, die in LIESMICH der Bedeutungsmodelle stehen (für die Frage vor dem Löschen). */
export async function bedeutungAndereApps(): Promise<string[]> { const n = ablageNativ(); if (!n) return []; try { return await andereApps(n, BEDEUTUNG_ORDNER, APP_NAME); } catch { return []; } }
/** Löscht eine Stufe in der gemeinsamen Ablage (die Frage nach anderen Apps stellt die Karte vorher). */
export async function bedeutungAusAblage(stufe: BedeutungStufe): Promise<void> { const n = ablageNativ(); if (n) await entfernen(n, bedeutungPaket(stufe), APP_NAME); }
export const ablageGewaehlt = async () => { const n = ablageNativ(); if (!n) return false; try { return !!(await n.stand()).gewaehlt; } catch { return false; } };
/** Liegt das Bedeutungsmodell der Sinn-Suche (e5-small, Stand und Prüfsumme wie BEDEUTUNG im Kern) im Speicher der App? */
export async function bedeutungImApp(): Promise<boolean> {
  const p = paket("bedeutung"); const fm = familyModels(); if (!fm) return false;
  try { const k = (await fm.getState()).models?.klein; return !!(k?.installed && k.id === p.modell && k.revision === p.revision); } catch { return false; }
}
/** Legt das Bedeutungsmodell in die Ablage, damit andere Apps es finden. Erst nachsehen, ob es dort schon liegt (Prüfsumme).
 *  Seit 02.12.2026 liest der Lader der Familienakte (FamilyModels, eigene Datei) auch aus der Ablage; der Umzug mit Räumen des
 *  App-Speichers ist bedeutungUmziehen(). */
export async function bedeutungTeilen(fort: Fortschritt): Promise<"vorhanden" | "geladen" | "nichts"> {
  const n = ablageNativ(); if (!n) return "nichts";
  const p = paket("bedeutung");
  if ((await vorhanden(n, p)) === "ja") { await eintragen(n, BEDEUTUNG_ORDNER, APP_NAME); return "vorhanden"; }
  if (!(await bedeutungImApp())) return "nichts";
  return holen(n, p, { app: APP_NAME, fortschritt: (a, g, t) => fort(`Bedeutungsmodell: ${MB(g)} von ${MB(t)} MB`, a), quelle: (d) => fetch(`/_fa_models/klein/model/${d}`, { cache: "no-store" }) });
}
export async function bedeutungInAblage(): Promise<boolean> {
  const n = ablageNativ(); if (!n || !stand.ablage.gewaehlt) return false;
  try { return (await vorhanden(n, paket("bedeutung"))) === "ja"; } catch { return false; }
}
