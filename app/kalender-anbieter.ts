// Anbieter für den Kalender (Klaus 2026-11-05). Gerät (Android, CalendarContract), Google- und Microsoft-Konto (Browser und
// Windows), Kalenderdatei (.ics, überall). Zugänge liegen nur im Speicher dieser Sitzung (Windows: Erneuerungsschlüssel im
// Speicher des Programms), nie im Register, in der Sicherung oder im localStorage. Ohne Client-ID: „noch nicht eingerichtet“.
import { KALENDER_KONTEN } from "../lib/kalender-konten";
import { geraetEreignis, googleEreignis, graphEreignis, type KalenderAnbieter, type KalenderEintrag } from "../lib/kalender";
import type { FremdTermin } from "../lib/kalender-einlesen";
import type { ImKalender } from "../lib/kalender-nummern";
import { FARBEN } from "../lib/kalender-ansicht";
import { dieseKalenderApp, unserEintrag } from "../lib/kalender-geraet";

export type KalenderInfo = { id: string; name: string; konto?: string; haupt?: boolean };
export type AnbieterZustand = { bereit: true } | { bereit: false; grund: string; art: "einrichtung" | "plattform" | "internet" };

type Cap = { isNativePlatform?: () => boolean; getPlatform?: () => string; Plugins?: Record<string, Record<string, (a?: unknown) => Promise<unknown>>> };
const cap = () => (window as unknown as { Capacitor?: Cap }).Capacitor;
export function plattform(): "android" | "windows" | "web" {
  const c = cap();
  if (c?.isNativePlatform?.() && c.getPlatform?.() === "android") return "android";
  if ("__TAURI__" in window || c?.getPlatform?.() === "windows") return "windows";
  return "web";
}
const internetAus = () => { const b = (window as unknown as { PBNetwork?: { ready: boolean; offline: boolean } }).PBNetwork; return !!b && (!b.ready || b.offline); };

/** Öffentliche Kennungen; eine Seite kann sie zum Vorführen oder Prüfen ergänzen (window.FamilienakteKalenderKonten). */
function konten() {
  const extra = (window as unknown as { FamilienakteKalenderKonten?: Partial<{ googleWeb: string; googleDesktop: string; microsoft: string }> }).FamilienakteKalenderKonten || {};
  return {
    googleWeb: extra.googleWeb ?? KALENDER_KONTEN.google.webClientId,
    googleDesktop: extra.googleDesktop ?? KALENDER_KONTEN.google.desktopClientId,
    microsoft: extra.microsoft ?? KALENDER_KONTEN.microsoft.clientId,
  };
}

export class KalenderFehler extends Error {
  constructor(public code: string, text: string) { super(text); }
}
const fehlerText: Record<string, string> = {
  get FA_KALENDER_KEIN_RECHT() { return `${dieseKalenderApp()} darf den Kalender nicht benutzen. In den Android-Einstellungen bei der App „Kalender“ erlauben.`; },
  FA_KALENDER_LESEN: "Die Kalender auf dem Gerät konnten nicht gelesen werden.",
  FA_KALENDER_SERIE: "Dieser Termin gehört zu einer Serie. Bitte die einzelne Folge in der Kalender-App ändern.",
  FA_KALENDER_WEG: "Im Kalender gibt es den Termin nicht mehr. Deine Änderung gilt nur hier, im Kalender wurde nichts geändert.",
  FA_KALENDER_SCHREIBEN: "Der Termin konnte nicht in den Kalender geschrieben werden.",
  KALENDER_ZEIT_ABGELAUFEN: "Die Anmeldung wurde nicht innerhalb von 5 Minuten abgeschlossen.",
  KALENDER_ABGELEHNT: "Die Anmeldung wurde abgelehnt oder abgebrochen.",
  KALENDER_STATE_FALSCH: "Die Anmeldung kam nicht von diesem Vorgang zurück und wurde verworfen.",
  KALENDER_TAUSCH_ABGELEHNT: "Das Konto hat die Anmeldung nicht bestätigt (Einrichtung prüfen).",
  KALENDER_NICHT_ERREICHBAR: "Der Anmeldedienst ist nicht erreichbar.",
  KALENDER_NEU_ANMELDEN: "Bitte neu anmelden.",
  KALENDER_BROWSER: "Der Browser für die Anmeldung konnte nicht geöffnet werden.",
};
function alsFehler(grund: unknown, ersatz = "Der Kalender hat nicht geantwortet."): KalenderFehler {
  if (grund instanceof KalenderFehler) return grund;
  const code = typeof grund === "string" ? grund : (grund as { message?: string; code?: string })?.code || (grund as Error)?.message || "";
  return new KalenderFehler(code, fehlerText[code] || ersatz);
}

export interface Anbieter {
  art: KalenderAnbieter;
  zustand(): AnbieterZustand;
  verbunden(): boolean;
  verbinden(): Promise<{ konto?: string }>;
  kalender(): Promise<KalenderInfo[]>;
  schreiben(kalenderId: string, eintrag: KalenderEintrag, eintragId?: string): Promise<string>;
  /** `kennungen` (Gerätekalender): trägt der Eintrag die Kennung einer anderen Frist oder App, bleibt er stehen. */
  entfernen(kalenderId: string, eintragId: string, kennungen?: string[]): Promise<void>;
  trennen(): Promise<void>;
  /** Gerätekalender: was steht dort unter diesen Nummern? Ändert nichts. Fehlende Nummern fehlen in der Antwort. */
  nachsehen?(nummern: string[]): Promise<Map<string, ImKalender>>;
  /** Gerätekalender: hat ein anderes Gerät am selben Konto genau DIESE Frist schon eingetragen? Erkannt nur an ihrer Kennung, nie an Titel und Zeit. `gleich` = Titel und Beginn stimmen. */
  /** Einträge mit der Kennung dieser Frist. `gleich` = Titel und Beginn stimmen; ohne das kann es eine Kopie des Nutzers sein (app/kalender-abgleich.ts `eigenerEintrag`) */
  finden?(kalenderId: string, eintrag: KalenderEintrag): Promise<Array<{ eintragId: string; gleich: boolean }>>;
  /** Stehen an diesem eigenen Eintrag noch genau die Erinnerungen, die die App zuletzt schrieb? Ist es nicht zu sehen: nein, dann bleiben sie, wie sie sind. */
  erinnerungenSind?(kalenderId: string, eintragId: string, minuten: number[]): Promise<boolean>;
  /** Nach dem Neustart: ohne Rückfrage feststellen, ob der Zugang noch gilt (Gerät: Recht noch erteilt). */
  wiederaufnehmen?(): Promise<boolean>;
  /** Stufe D: Termine eines Kalenders lesen. `stand` ist der Merker des letzten Lesens (Google syncToken, Microsoft deltaLink);
   *  ohne Merker oder wenn er abgelaufen ist, kommt das ganze Fenster (30 Tage zurück, 365 voraus) und `voll: true`. */
  lesen?(kalenderId: string, stand?: string | null): Promise<{ termine: FremdTermin[]; stand: string | null; voll: boolean; /** bis wohin wirklich gelesen wurde (sonst leseFenster) */ fenster?: { von: Date; bis: Date } }>;
}
export const LESE_FENSTER = { zurueckTage: 30, vorausTage: 365 };
export function leseFenster(jetzt = Date.now()) {
  return { von: new Date(jetzt - LESE_FENSTER.zurueckTage * 86400000), bis: new Date(jetzt + LESE_FENSTER.vorausTage * 86400000) };
}

// ---------- Gerät (Android) ----------

const geraetPlugin = () => cap()?.Plugins?.FamilienakteKalender;
let geraetErlaubt = false;
const dieselben = (a: number[], b: number[]) => JSON.stringify([...a].sort((x, y) => x - y)) === JSON.stringify([...b].sort((x, y) => x - y));
const geraet: Anbieter = {
  art: "geraet",
  zustand: () => plattform() === "android" && geraetPlugin() ? { bereit: true } : { bereit: false, art: "plattform", grund: "Nur in der Android-App. Unter Windows und im Browser Google, Microsoft oder die Kalenderdatei wählen." },
  verbunden: () => geraetErlaubt,
  async verbinden() {
    const p = geraetPlugin(); if (!p) throw new KalenderFehler("plattform", "Nur in der Android-App.");
    const r = await p.erlauben().catch((g) => { throw alsFehler(g); }) as { erlaubt?: boolean };
    geraetErlaubt = Boolean(r?.erlaubt);
    if (!geraetErlaubt) throw new KalenderFehler("FA_KALENDER_KEIN_RECHT", fehlerText.FA_KALENDER_KEIN_RECHT);
    return {};
  },
  async kalender() {
    const p = geraetPlugin(); if (!p) return [];
    const r = await p.kalender().catch((g) => { throw alsFehler(g); }) as { kalender?: KalenderInfo[] };
    geraetErlaubt = true;
    return (r?.kalender || []).map((k) => ({ id: String(k.id), name: k.name || "Kalender", konto: k.konto, haupt: k.haupt }));
  },
  async schreiben(kalenderId, eintrag, eintragId) {
    const p = geraetPlugin(); if (!p) throw new KalenderFehler("plattform", "Nur in der Android-App.");
    const zeitzone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Berlin";
    const ruf = (e: KalenderEintrag) => p.schreiben({ kalenderId, eintragId, ...geraetEreignis(e, zeitzone) }).catch((g) => { throw alsFehler(g); }) as Promise<{ eintragId?: string }>;
    // Gehört die gemerkte Nummer nicht mehr zu unserem Eintrag (Kalender geleert, Nummer neu vergeben), wird er ganz neu angelegt; Fremdes bleibt unberührt
    const r = await ruf(eintrag).catch((g: KalenderFehler) => { if (eintrag.teil && g.code === "FA_KALENDER_WEG" && !(globalThis as { __teilOhneRueckfall?: boolean }).__teilOhneRueckfall /* nur Gegenprobe */) return ruf({ ...eintrag, teil: undefined }); throw g; });
    if (!r?.eintragId) throw new KalenderFehler("FA_KALENDER_SCHREIBEN", fehlerText.FA_KALENDER_SCHREIBEN);
    return r.eintragId;
  },
  async entfernen(_kalenderId, eintragId, kennungen) { await geraetPlugin()?.entfernen({ eintragId, ...(kennungen ? { kennungen } : {}) }).catch((g) => { throw alsFehler(g); }); },
  async trennen() { geraetErlaubt = false; },
  async nachsehen(nummern) {
    const p = geraetPlugin(); if (!p?.nachsehen) throw new KalenderFehler("plattform", "Diese Android-App kann den Gerätekalender noch nicht prüfen (Fassung aktualisieren).");
    const aus = new Map<string, ImKalender>();
    for (let i = 0; i < nummern.length; i += 200) {
      const r = await p.nachsehen({ nummern: nummern.slice(i, i + 200) }).catch((g) => { throw alsFehler(g, fehlerText.FA_KALENDER_LESEN); }) as { termine?: Array<{ nummer: string; kalenderId: string; titel?: string; beginn: number; ende?: number; ganztags?: boolean; beschreibung?: string; uid?: string; erinnerungen?: number[] }> };
      if (!Array.isArray(r?.termine)) throw new KalenderFehler("FA_KALENDER_LESEN", fehlerText.FA_KALENDER_LESEN);
      const wann = (ms: number, ganz?: boolean) => { const s = new Date(ms).toISOString(); return ganz ? s.slice(0, 10) : s; };
      for (const t of r.termine) aus.set(String(t.nummer), { kalenderId: String(t.kalenderId), titel: t.titel || "", beginn: wann(t.beginn, t.ganztags), ende: t.ende ? wann(t.ende, t.ganztags) : null, ganztags: !!t.ganztags, beschreibung: t.beschreibung || "", uid: t.uid || "", ...(Array.isArray(t.erinnerungen) ? { erinnerungen: t.erinnerungen } : {}) });
    }
    return aus;
  },
  async erinnerungenSind(_kalenderId, eintragId, minuten) { const t = (await this.nachsehen!([eintragId])).get(eintragId); return !!t?.erinnerungen && dieselben(t.erinnerungen, minuten); },
  async finden(kalenderId, eintrag) {
    const p = geraetPlugin(); if (!p?.finden || !eintrag.kennungen?.length) return [];
    const r = await p.finden({ kalenderId, kennungen: eintrag.kennungen, beginn: Date.parse(eintrag.beginn) }).catch((g) => { throw alsFehler(g, fehlerText.FA_KALENDER_LESEN); }) as { termine?: Array<{ eintragId: string; titel?: string; beginn?: number }> } | null;
    return (r?.termine || []).map((t) => ({ eintragId: String(t.eintragId), gleich: (t.titel || "").trim() === eintrag.titel.trim() && t.beginn === Date.parse(eintrag.beginn) }));
  },
  async wiederaufnehmen() {
    const r = await geraetPlugin()?.zustand().catch(() => null) as { erlaubt?: boolean } | null;
    geraetErlaubt = Boolean(r?.erlaubt);
    return geraetErlaubt;
  },
  async lesen(kalenderId) {
    const p = geraetPlugin() as { lesen?: (a: { kalenderId: string; von: number; bis: number }) => Promise<{ termine?: Array<{ eintragId: string; titel?: string; beginn: number; ende?: number; ganztags?: boolean; beschreibung?: string; uid?: string; geaendert?: number; farbe?: string }> }> } | null;
    if (!p?.lesen) throw new KalenderFehler("plattform", "Diese Android-App kann den Gerätekalender noch nicht lesen (Fassung aktualisieren).");
    const f = leseFenster();
    const r = await p.lesen({ kalenderId, von: f.von.getTime(), bis: f.bis.getTime() }).catch((g) => { throw alsFehler(g, fehlerText.FA_KALENDER_LESEN); });
    // Jede Folge einer Serie braucht ihre eigene Kennung (lib/kalender-einlesen.ts folgeBasis); die Hülle liefert „EVENT_ID#Beginn“, eine ältere nur die EVENT_ID.
    const roh = r?.termine || [], oft = new Map<string, number>(); for (const t of roh) oft.set(String(t.eintragId), (oft.get(String(t.eintragId)) || 0) + 1);
    const serieAlt = (globalThis as { __kalenderSerieAlt?: boolean }).__kalenderSerieAlt, kennung = (t: { eintragId: string; beginn: number }) => serieAlt ? String(t.eintragId).split("#")[0] : (oft.get(String(t.eintragId)) || 0) > 1 ? `${t.eintragId}#${t.beginn}` : String(t.eintragId);
    const termine: FremdTermin[] = roh.map((t) => ({
      eintragId: kennung(t), kalenderId, titel: t.titel || "", ganztags: Boolean(t.ganztags),
      beginn: t.ganztags ? new Date(t.beginn).toISOString().slice(0, 10) : new Date(t.beginn).toISOString(),
      ende: t.ende ? (t.ganztags ? new Date(t.ende).toISOString().slice(0, 10) : new Date(t.ende).toISOString()) : null,
      beschreibung: t.beschreibung || null, uid: t.uid || null, geaendert: t.geaendert ? new Date(t.geaendert).toISOString() : null,
      farbe: naechsteFarbe(t.farbe),
    }));
    // Die Hülle liefert höchstens 2000 Termine (nach Beginn): was danach käme, gilt nicht als gelöscht.
    return { termine, stand: null, voll: true, fenster: { von: f.von, bis: roh.length >= 2000 ? new Date(roh[roh.length - 1].beginn) : f.bis } };
  },
};

// ---------- Konten: Anmeldung ----------

type Zugang = { token: string; bis: number; konto?: string };
const zugaenge: Partial<Record<"google" | "microsoft", Zugang>> = {};

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const zufall = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));
async function pkce() { const verifier = zufall(48); const challenge = b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)))); return { verifier, challenge }; }
export function rueckkehrAdresse() { return `${location.origin}${location.pathname.replace(/[^/]*$/, "")}`; }

export const KALENDER_KANAL = "familienakte-kalender-anmeldung";

/** Läuft im Anmeldefenster nach dem Rücksprung (src/main.tsx): Ergebnis an das Hauptfenster, dann schließen. */
export function anmeldeRueckkehr(): boolean {
  const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
  const such = new URLSearchParams(location.search);
  const state = hash.get("state") || such.get("state");
  if (!state || !state.startsWith("fa-kal-")) return false;
  const nachricht = { state, accessToken: hash.get("access_token"), expiresIn: hash.get("expires_in"), code: such.get("code"), error: hash.get("error") || such.get("error") };
  try { const kanal = new BroadcastChannel(KALENDER_KANAL); kanal.postMessage(nachricht); kanal.close(); } catch { /* ohne BroadcastChannel unten */ }
  try { (window.opener as Window | null)?.postMessage({ familienakteKalender: nachricht }, location.origin); } catch { /* Fenster ohne Opener */ }
  history.replaceState(null, "", location.pathname);
  document.body.textContent = "Anmeldung abgeschlossen. Dieses Fenster kann geschlossen werden.";
  setTimeout(() => window.close(), 300);
  return true;
}

type Rueckmeldung = { state: string; accessToken: string | null; expiresIn: string | null; code: string | null; error: string | null };
function warteAufRueckkehr(state: string, fenster: Window | null, ms = 300000) {
  return new Promise<Rueckmeldung>((resolve, reject) => {
    let kanal: BroadcastChannel | null = null;
    const fertig = (n: Rueckmeldung) => { if (n?.state !== state) return; aufraeumen(); if (n.error) reject(new KalenderFehler("KALENDER_ABGELEHNT", fehlerText.KALENDER_ABGELEHNT)); else resolve(n); };
    const nachricht = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.familienakteKalender) fertig(e.data.familienakteKalender); };
    const uhr = setTimeout(() => { aufraeumen(); reject(new KalenderFehler("KALENDER_ZEIT_ABGELAUFEN", fehlerText.KALENDER_ZEIT_ABGELAUFEN)); }, ms);
    const aufraeumen = () => { clearTimeout(uhr); kanal?.close(); window.removeEventListener("message", nachricht); try { fenster?.close(); } catch { /* fremd */ } };
    try { kanal = new BroadcastChannel(KALENDER_KANAL); kanal.onmessage = (e) => fertig(e.data); } catch { /* nur postMessage */ }
    window.addEventListener("message", nachricht);
  });
}

const fensterOeffnen = (url: string) => window.open(url, "familienakte-anmeldung", "popup,width=520,height=680");

async function windowsAufruf(anfrage: Record<string, unknown>) {
  const invoke = (window as unknown as { __TAURI__?: { core?: { invoke: (c: string, a: unknown) => Promise<unknown> } } }).__TAURI__?.core?.invoke;
  if (!invoke) throw new KalenderFehler("plattform", "Nur in der Windows-App.");
  try { return await invoke("fa_kalender", { anfrage }) as { zugang?: string; gueltigSek?: number }; } catch (g) { throw alsFehler(g); }
}

/** Erneut anmelden (Klaus 2026-11-05: „1 Tipp“): ohne Kontoauswahl; Google/Microsoft nehmen das angemeldete Konto. */
export async function kalenderNeuAnmelden(art: "google" | "microsoft") { zugaenge[art] = await anmelden(art, true); }

async function anmelden(art: "google" | "microsoft", erneut = false, scopeUeber?: string): Promise<Zugang> {
  const k = konten();
  const scope = scopeUeber || (art === "google" ? KALENDER_KONTEN.google.scope : KALENDER_KONTEN.microsoft.scope);
  const state = `fa-kal-${zufall(16)}`;
  if (plattform() === "windows") {
    const { verifier, challenge } = await pkce();
    const r = await windowsAufruf({ aktion: "anmelden", anbieter: art, clientId: art === "google" ? k.googleDesktop : k.microsoft, scope, state, challenge, verifier });
    if (!r.zugang) throw new KalenderFehler("KALENDER_TAUSCH", "Die Anmeldung hat keinen Zugang geliefert.");
    return { token: r.zugang, bis: Date.now() + (Number(r.gueltigSek) || 3600) * 1000 - 60000 };
  }
  const ziel = rueckkehrAdresse();
  if (art === "google") {
    const url = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: k.googleWeb, redirect_uri: ziel, response_type: "token", scope, state, include_granted_scopes: "true", ...(erneut ? {} : { prompt: "select_account" }) })}`;
    const fenster = fensterOeffnen(url);
    if (!fenster) throw new KalenderFehler("popup", "Das Anmeldefenster wurde blockiert. Bitte Pop-ups für diese App erlauben.");
    const n = await warteAufRueckkehr(state, fenster);
    if (!n.accessToken) throw new KalenderFehler("KALENDER_ABGELEHNT", fehlerText.KALENDER_ABGELEHNT);
    return { token: n.accessToken, bis: Date.now() + (Number(n.expiresIn) || 3600) * 1000 - 60000 };
  }
  const { verifier, challenge } = await pkce();
  const url = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?${new URLSearchParams({ client_id: k.microsoft, redirect_uri: ziel, response_type: "code", response_mode: "query", scope, state, code_challenge: challenge, code_challenge_method: "S256", ...(erneut ? {} : { prompt: "select_account" }) })}`;
  const fenster = fensterOeffnen(url);
  if (!fenster) throw new KalenderFehler("popup", "Das Anmeldefenster wurde blockiert. Bitte Pop-ups für diese App erlauben.");
  const n = await warteAufRueckkehr(state, fenster);
  if (!n.code) throw new KalenderFehler("KALENDER_ABGELEHNT", fehlerText.KALENDER_ABGELEHNT);
  const antwort = await fetch("https://login.microsoftonline.com/common/oauth2/v2.0/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: k.microsoft, grant_type: "authorization_code", code: n.code, redirect_uri: ziel, code_verifier: verifier, scope }) });
  const daten = await antwort.json().catch(() => ({})) as { access_token?: string; expires_in?: number };
  if (!antwort.ok || !daten.access_token) throw new KalenderFehler("KALENDER_TAUSCH_ABGELEHNT", fehlerText.KALENDER_TAUSCH_ABGELEHNT);
  return { token: daten.access_token, bis: Date.now() + (daten.expires_in || 3600) * 1000 - 60000 };
}

async function zugang(art: "google" | "microsoft") {
  const z = zugaenge[art];
  if (z && z.bis > Date.now()) return z.token;
  if (z && plattform() === "windows") {
    const k = konten();
    try {
      const r = await windowsAufruf({ aktion: "erneuern", anbieter: art, clientId: art === "google" ? k.googleDesktop : k.microsoft, scope: art === "google" ? KALENDER_KONTEN.google.scope : KALENDER_KONTEN.microsoft.scope });
      if (r.zugang) { zugaenge[art] = { ...z, token: r.zugang, bis: Date.now() + (Number(r.gueltigSek) || 3600) * 1000 - 60000 }; return r.zugang; }
    } catch { /* unten */ }
  }
  delete zugaenge[art];
  throw new KalenderFehler("KALENDER_NEU_ANMELDEN", "Die Anmeldung ist abgelaufen. Bitte „Neu anmelden“ tippen.");
}

async function api(art: "google" | "microsoft", url: string, init: RequestInit = {}) {
  const token = await zugang(art);
  let antwort: Response;
  try { antwort = await fetch(url, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.body ? { "Content-Type": "application/json" } : {}), ...(init.headers || {}) } }); }
  catch { throw new KalenderFehler("netz", internetAus() ? "Internet für die App ist aus. Oben im Kopf einschalten." : "Der Kalender ist gerade nicht erreichbar."); }
  if (antwort.status === 401) { delete zugaenge[art]; throw new KalenderFehler("KALENDER_NEU_ANMELDEN", "Die Anmeldung ist abgelaufen. Bitte „Neu anmelden“ tippen."); }
  return antwort;
}
async function apiJson<T>(art: "google" | "microsoft", url: string, init: RequestInit = {}): Promise<T> {
  const antwort = await api(art, url, init);
  if (!antwort.ok) throw new KalenderFehler(`http-${antwort.status}`, `Der Kalender hat abgelehnt (${antwort.status}).`);
  return antwort.status === 204 ? ({} as T) : antwort.json() as Promise<T>;
}

/** Den Eintrag gibt es dort nicht mehr: nichts zu vergleichen, das Schreiben legt ihn neu an. */
const endgueltigWeg = (g: unknown): null => { if (g instanceof KalenderFehler && (g.code === "http-404" || g.code === "http-410")) return null; throw g; };
const loeschtAlles = () => !!(globalThis as { __loeschtAlles?: boolean }).__loeschtAlles; // nur Gegenprobe
/**
 * Löschen antwortet mit 204 ohne Inhalt. Der Internetschalter (native-network.js, byte-gleich aus Private Brain Pro) baut
 * jede Antwort neu und scheitert an 204; der Aufruf meldet dann „nicht erreichbar“, obwohl gelöscht wurde. Darum wird nach
 * einem solchen Abbruch nachgefragt, ob der Termin noch da ist. null = bestätigt gelöscht.
 */
async function loeschen(art: "google" | "microsoft", url: string, weg: () => Promise<boolean>) {
  try { return await api(art, url, { method: "DELETE" }); }
  catch (g) {
    if (!(g instanceof KalenderFehler) || g.code !== "netz" || internetAus()) throw g;
    if (await weg().catch(() => false)) return null;
    throw g;
  }
}

function kontoZustand(art: "google" | "microsoft"): AnbieterZustand {
  const k = konten();
  const id = art === "google" ? (plattform() === "windows" ? k.googleDesktop : k.googleWeb) : k.microsoft;
  if (plattform() === "android") return { bereit: false, art: "plattform", grund: "In der Android-App über „Kalender auf diesem Gerät“: Google- und Outlook-Konten des Geräts stehen dort zur Wahl." };
  if (!id) return { bereit: false, art: "einrichtung", grund: "Noch nicht eingerichtet." };
  if (internetAus()) return { bereit: false, art: "internet", grund: "Internet für die App ist aus. Oben im Kopf einschalten." };
  return { bereit: true };
}

const GOOGLE = "https://www.googleapis.com/calendar/v3";
/** Google-Terminfarben (colorId 1–11) → nächste der 20 Farben der Akte. */
const GOOGLE_FARBEN: Record<string, string> = { "1": "flieder", "2": "mint", "3": "lila", "4": "koralle", "5": "bernstein", "6": "orange", "7": "tuerkis", "8": "grau", "9": "blau", "10": "gruen", "11": "rot" };
/** Hex-Farbe (#rrggbb) → nächste der 20 Farben der Akte (einfacher Abstand im RGB-Raum). */
export function naechsteFarbe(hex: unknown): string | null {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || "")); if (!m) return null;
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16));
  let best: string | null = null, abstand = Infinity;
  for (const f of FARBEN) { const [fr, fg, fb] = rgb(f.wert); const d = (r - fr) ** 2 + (g - fg) ** 2 + (b - fb) ** 2; if (d < abstand) { abstand = d; best = f.id; } }
  return best;
}
const google: Anbieter = {
  art: "google",
  zustand: () => kontoZustand("google"),
  verbunden: () => Boolean(zugaenge.google && zugaenge.google.bis > Date.now()),
  async verbinden() { zugaenge.google = await anmelden("google"); return {}; },
  async kalender() {
    try {
      const r = await apiJson<{ items?: Array<{ id: string; summary?: string; summaryOverride?: string; primary?: boolean }> }>("google", `${GOOGLE}/users/me/calendarList?minAccessRole=writer`);
      const liste = (r.items || []).map((k) => ({ id: k.id, name: k.summaryOverride || k.summary || k.id, haupt: Boolean(k.primary) }));
      if (liste.length) return liste;
    } catch (g) { if ((g as KalenderFehler).code === "KALENDER_NEU_ANMELDEN") throw g; }
    return [{ id: "primary", name: "Hauptkalender", haupt: true }];
  },
  async schreiben(kalenderId, eintrag, eintragId) {
    const basis = `${GOOGLE}/calendars/${encodeURIComponent(kalenderId)}/events`;
    if (eintragId) { // PATCH ändert nur die mitgeschickten Felder; PUT ersetzte den ganzen Termin – Ort, Beschreibung, Teilnehmer des Nutzers wären weg (2.28.137)
      const r = await api("google", `${basis}/${encodeURIComponent(eintragId)}`, { method: "PATCH", body: JSON.stringify(googleEreignis(eintrag, true)) });
      if (r.ok) return ((await r.json()) as { id: string }).id;
      if (r.status !== 404 && r.status !== 410) throw new KalenderFehler(`http-${r.status}`, `Der Kalender hat abgelehnt (${r.status}).`);
    }
    return (await apiJson<{ id: string }>("google", basis, { method: "POST", body: JSON.stringify(googleEreignis({ ...eintrag, teil: undefined })) })).id;
  },
  async erinnerungenSind(kalenderId, eintragId, minuten) {
    const r = await apiJson<{ reminders?: { useDefault?: boolean; overrides?: Array<{ method?: string; minutes?: number }> } }>("google", `${GOOGLE}/calendars/${encodeURIComponent(kalenderId)}/events/${encodeURIComponent(eintragId)}?fields=reminders`).catch(endgueltigWeg); if (!r) return false;
    return !!r.reminders && !r.reminders.useDefault && dieselben((r.reminders.overrides || []).map((o) => o.minutes ?? -1), minuten);
  },
  /** Steht der Eintrag schon dort, weil die App zwischen dem Eintragen und dem Vermerk in der Akte endete? Am Merkmal gesucht; es zählt nur der eigene, mit demselben Titel und Beginn (zwei Akten an einem Konto können dieselbe Nummer vergeben). */
  async finden(kalenderId, eintrag) {
    const r = await api("google", `${GOOGLE}/calendars/${encodeURIComponent(kalenderId)}/events?maxResults=20&privateExtendedProperty=${encodeURIComponent(`familienakte=${eintrag.uid}`)}`).catch(() => null); if (!r?.ok) return [];
    const l = ((await r.json().catch(() => ({}))) as { items?: Array<{ id: string; status?: string; summary?: string; description?: string; start?: { dateTime?: string } }> }).items || [];
    return l.filter((e) => e.status !== "cancelled" && unserEintrag(e.description, null) && e.summary === eintrag.titel && Date.parse(e.start?.dateTime || "") === Date.parse(eintrag.beginn)).map((e) => ({ eintragId: e.id, gleich: true }));
  },
  async entfernen(kalenderId, eintragId) {
    const url = `${GOOGLE}/calendars/${encodeURIComponent(kalenderId)}/events/${encodeURIComponent(eintragId)}`;
    // Erst nachsehen: gelöscht wird nur, was diese App selbst eingetragen hat (wie beim Gerätekalender). Ein Eintrag des Nutzers bleibt stehen, nur die Verbindung fällt weg.
    const da = await api("google", url); if (da.status === 404 || da.status === 410) return;
    if (!da.ok) throw new KalenderFehler(`http-${da.status}`, `Der Kalender hat abgelehnt (${da.status}).`);
    const e = (await da.json()) as { status?: string; description?: string; extendedProperties?: { private?: Record<string, string> } };
    if (e.status === "cancelled" || !(unserEintrag(e.description, e.extendedProperties?.private?.familienakte) || loeschtAlles())) return;
    const r = await loeschen("google", url, async () => { const g = await api("google", url); return g.status === 404 || g.status === 410 || (g.ok && ((await g.json()) as { status?: string }).status === "cancelled"); });
    if (r && !r.ok && r.status !== 404 && r.status !== 410) throw new KalenderFehler(`http-${r.status}`, `Der Kalender hat abgelehnt (${r.status}).`);
  },
  async lesen(kalenderId, stand) {
    const basis = `${GOOGLE}/calendars/${encodeURIComponent(kalenderId)}/events`;
    const f = leseFenster();
    // Farbe (Klaus 03.12.2026): Farbe des Termins, sonst die des Kalenders – sonst stünden alle geholten Termine als Frist rot da.
    let kalenderFarbe: string | null = null;
    try { const k = await api("google", `${GOOGLE}/users/me/calendarList/${encodeURIComponent(kalenderId)}`); if (k.ok) kalenderFarbe = naechsteFarbe(((await k.json()) as { backgroundColor?: string }).backgroundColor); } catch { /* ohne Kalenderfarbe */ }
    type Item = { colorId?: string; id: string; status?: string; summary?: string; description?: string; updated?: string; iCalUID?: string; start?: { date?: string; dateTime?: string }; end?: { date?: string; dateTime?: string }; extendedProperties?: { private?: Record<string, string> } };
    const lesen = async (mitStand: string | null) => {
      const termine: FremdTermin[] = []; let seite: string | null = null, neuerStand: string | null = null;
      do {
        const q = new URLSearchParams({ maxResults: "250", singleEvents: "true", showDeleted: "true" });
        if (mitStand) q.set("syncToken", mitStand); else { q.set("timeMin", f.von.toISOString()); q.set("timeMax", f.bis.toISOString()); }
        if (seite) q.set("pageToken", seite);
        const r = await api("google", `${basis}?${q}`);
        if (r.status === 410) return null; // Merker abgelaufen → ganz neu lesen
        if (!r.ok) throw new KalenderFehler(`http-${r.status}`, `Der Kalender hat abgelehnt (${r.status}).`);
        const j = (await r.json()) as { items?: Item[]; nextPageToken?: string; nextSyncToken?: string };
        for (const e of j.items || []) {
          const ganztags = Boolean(e.start?.date);
          termine.push({ eintragId: e.id, kalenderId, titel: e.summary || "", ganztags, beginn: e.start?.date || e.start?.dateTime || "", ende: e.end?.date || e.end?.dateTime || null,
            beschreibung: e.description || null, uid: e.iCalUID || null, geaendert: e.updated || null, geloescht: e.status === "cancelled", familienakte: e.extendedProperties?.private?.familienakte || null,
            farbe: (e.colorId && GOOGLE_FARBEN[e.colorId]) || kalenderFarbe });
        }
        seite = j.nextPageToken || null; neuerStand = j.nextSyncToken || neuerStand;
      } while (seite);
      return { termine, stand: neuerStand };
    };
    const erst = await lesen(stand || null);
    if (erst) return { ...erst, voll: !stand };
    const voll = await lesen(null);
    if (!voll) throw new KalenderFehler("http-410", "Der Kalender verlangt ein neues Lesen und hat es zugleich abgelehnt.");
    return { ...voll, voll: true };
  },
  async trennen() {
    const t = zugaenge.google?.token; delete zugaenge.google;
    if (plattform() === "windows") await windowsAufruf({ aktion: "abmelden", anbieter: "google" }).catch(() => undefined);
    if (t) await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(t)}`, { method: "POST" }).catch(() => undefined);
  },
};

const GRAPH = "https://graph.microsoft.com/v1.0";
const microsoft: Anbieter = {
  art: "microsoft",
  zustand: () => kontoZustand("microsoft"),
  verbunden: () => Boolean(zugaenge.microsoft && zugaenge.microsoft.bis > Date.now()),
  async verbinden() { zugaenge.microsoft = await anmelden("microsoft"); return {}; },
  async kalender() {
    const r = await apiJson<{ value?: Array<{ id: string; name?: string; canEdit?: boolean; isDefaultCalendar?: boolean }> }>("microsoft", `${GRAPH}/me/calendars?$select=id,name,canEdit,isDefaultCalendar`);
    return (r.value || []).filter((k) => k.canEdit !== false).map((k) => ({ id: k.id, name: k.name || "Kalender", haupt: Boolean(k.isDefaultCalendar) }));
  },
  async schreiben(kalenderId, eintrag, eintragId) {
    if (eintragId) {
      const r = await api("microsoft", `${GRAPH}/me/events/${encodeURIComponent(eintragId)}`, { method: "PATCH", body: JSON.stringify(graphEreignis(eintrag)) });
      if (r.ok) return ((await r.json()) as { id: string }).id;
      if (r.status !== 404) throw new KalenderFehler(`http-${r.status}`, `Der Kalender hat abgelehnt (${r.status}).`);
    }
    return (await apiJson<{ id: string }>("microsoft", `${GRAPH}/me/calendars/${encodeURIComponent(kalenderId)}/events`, { method: "POST", body: JSON.stringify(graphEreignis({ ...eintrag, teil: undefined })) })).id;
  },
  async erinnerungenSind(_kalenderId, eintragId, minuten) {
    const r = await apiJson<{ isReminderOn?: boolean; reminderMinutesBeforeStart?: number }>("microsoft", `${GRAPH}/me/events/${encodeURIComponent(eintragId)}?$select=isReminderOn,reminderMinutesBeforeStart`).catch(endgueltigWeg); if (!r) return false;
    return minuten.length ? r.isReminderOn === true && r.reminderMinutesBeforeStart === minuten[0] : r.isReminderOn === false;
  },
  async entfernen(_kalenderId, eintragId) {
    const url = `${GRAPH}/me/events/${encodeURIComponent(eintragId)}`;
    const da = await api("microsoft", `${url}?$select=id,body,transactionId`); if (da.status === 404) return;
    if (!da.ok) throw new KalenderFehler(`http-${da.status}`, `Der Kalender hat abgelehnt (${da.status}).`);
    const e = (await da.json()) as { body?: { content?: string }; transactionId?: string | null };
    if (!(unserEintrag(e.body?.content, e.transactionId) || loeschtAlles())) return;
    const r = await loeschen("microsoft", url, async () => (await api("microsoft", `${url}?$select=id`)).status === 404);
    if (r && !r.ok && r.status !== 404) throw new KalenderFehler(`http-${r.status}`, `Der Kalender hat abgelehnt (${r.status}).`);
  },
  async lesen(kalenderId, stand) {
    const f = leseFenster();
    type Item = { id: string; "@removed"?: unknown; subject?: string; bodyPreview?: string; lastModifiedDateTime?: string; iCalUId?: string; isAllDay?: boolean; start?: { dateTime?: string; timeZone?: string }; end?: { dateTime?: string; timeZone?: string } };
    const utc = (x?: { dateTime?: string }) => x?.dateTime ? new Date(x.dateTime.replace(/(\.\d{3})\d*$/, "$1") + (/Z$/.test(x.dateTime) ? "" : "Z")).toISOString() : "";
    const lesen = async (adresse: string) => {
      const termine: FremdTermin[] = []; let url: string | null = adresse, delta: string | null = null;
      while (url) {
        const r = await api("microsoft", url, { headers: { Prefer: 'outlook.timezone="UTC"' } });
        if (r.status === 410 || r.status === 400) return null;
        if (!r.ok) throw new KalenderFehler(`http-${r.status}`, `Der Kalender hat abgelehnt (${r.status}).`);
        const j = (await r.json()) as { value?: Item[]; "@odata.nextLink"?: string; "@odata.deltaLink"?: string };
        for (const e of j.value || []) {
          if (e["@removed"]) { termine.push({ eintragId: e.id, kalenderId, titel: "", beginn: "", ganztags: false, geloescht: true }); continue; }
          termine.push({ eintragId: e.id, kalenderId, titel: e.subject || "", ganztags: Boolean(e.isAllDay), beginn: e.isAllDay ? utc(e.start).slice(0, 10) : utc(e.start), ende: e.isAllDay ? utc(e.end).slice(0, 10) : utc(e.end) || null,
            beschreibung: e.bodyPreview || null, uid: e.iCalUId || null, geaendert: e.lastModifiedDateTime || null });
        }
        url = j["@odata.nextLink"] || null; delta = j["@odata.deltaLink"] || delta;
      }
      return { termine, stand: delta };
    };
    const voll = `${GRAPH}/me/calendars/${encodeURIComponent(kalenderId)}/calendarView/delta?startDateTime=${encodeURIComponent(f.von.toISOString())}&endDateTime=${encodeURIComponent(f.bis.toISOString())}`;
    const erst = await lesen(stand || voll);
    if (erst) return { ...erst, voll: !stand };
    const neu = await lesen(voll);
    if (!neu) throw new KalenderFehler("http-410", "Der Kalender verlangt ein neues Lesen und hat es zugleich abgelehnt.");
    return { ...neu, voll: true };
  },
  async trennen() { delete zugaenge.microsoft; if (plattform() === "windows") await windowsAufruf({ aktion: "abmelden", anbieter: "microsoft" }).catch(() => undefined); },
};

/** Kalenderdatei: kein Konto, kein Abgleich übers Netz; die Datei enthält alle angehakten offenen Fristen. */
const ics: Anbieter = {
  art: "ics",
  zustand: () => ({ bereit: true }),
  verbunden: () => true,
  async verbinden() { return {}; },
  async kalender() { return [{ id: "datei", name: "Kalenderdatei (.ics)" }]; },
  async schreiben(_k, eintrag) { return eintrag.uid; },
  async entfernen() { /* in der nächsten Datei als abgesagt */ },
  async trennen() { /* nichts gespeichert */ },
};

export const ANBIETER: Record<KalenderAnbieter, Anbieter> = { geraet, google, microsoft, ics };


// ---------- 2.28.65: Microsoft-Postfach (E-Mail Weg C) mit derselben Anmeldung wie der Kalender ----------
/** Kalender und Mail in einer Anmeldung: so überschreibt der Mail-Zugang den Kalender-Zugang unter Windows nicht. Nur für
 *  die laufende Sitzung (e6); kein Passwort in der App. Ohne die Rechte in Entra (e10) lehnt Microsoft ab – das wird gesagt. */
export const MAIL_SCOPE = `${KALENDER_KONTEN.microsoft.scope} https://graph.microsoft.com/Mail.Read https://graph.microsoft.com/Mail.Send`;
let mailZugang: Zugang | null = null;
export const microsoftMailAngemeldet = () => Boolean(mailZugang && mailZugang.bis > Date.now());
export async function microsoftMailAnmelden() {
  if (!konten().microsoft) throw new KalenderFehler("einrichtung", "Microsoft ist für diese App noch nicht eingerichtet.");
  mailZugang = await anmelden("microsoft", false, MAIL_SCOPE);
  zugaenge.microsoft = mailZugang;
}
export async function microsoftMailAbruf(url: string, init: RequestInit = {}): Promise<Response> {
  if (!mailZugang || mailZugang.bis <= Date.now()) {
    if (mailZugang && plattform() === "windows") {
      try { const r = await windowsAufruf({ aktion: "erneuern", anbieter: "microsoft", clientId: konten().microsoft, scope: MAIL_SCOPE }); if (r.zugang) mailZugang = { token: r.zugang, bis: Date.now() + (Number(r.gueltigSek) || 3600) * 1000 - 60000 }; }
      catch { mailZugang = null; }
    } else mailZugang = null;
    if (!mailZugang) throw new KalenderFehler("KALENDER_NEU_ANMELDEN", "Bitte zuerst beim Microsoft-Postfach anmelden.");
  }
  try { return await fetch(url, { ...init, headers: { Authorization: `Bearer ${mailZugang.token}`, ...(init.body && typeof init.body === "string" ? { "Content-Type": "application/json" } : {}), ...(init.headers || {}) } }); }
  catch { throw new KalenderFehler("netz", internetAus() ? "Internet für die App ist aus. Oben im Kopf einschalten." : "Microsoft ist gerade nicht erreichbar."); }
}
export const microsoftMailAbmelden = () => { mailZugang = null; };
