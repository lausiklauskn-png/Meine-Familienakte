// Eigene Lebensbereiche und Unterpunkte (Plan HS 07.12.2026, S1 Teil B). HS-Entscheidung 07.12.: sie gehören zur Akte, nicht zum
// Gerät – sie liegen im Register (Feld `aktenBereiche`, lib/akten-bereiche.ts) und reisen mit Backup, Auto-Backup, Einlesen und
// Geräteabgleich (dort wird nur ergänzt). Die Akte meldet ihren Stand über akteAnbinden() an; geändert wird über den dort
// übergebenen Schreibweg. Ohne offene Akte (Basic ohne Tresor) gilt der Speicher der App wie bisher.
// Eigene Bereiche sind dieselbe Liste wie die im Prüf-Fenster eingetippten Lebensbereiche (app/eigene-wahl.ts, Feld lifeArea):
// ein neuer Bereich aus dem Datei-Organizer oder der KI bleibt ein eigener Lebensbereich wie bisher.
import { useEffect, useState } from "react";
import { notizTeil } from "../lib/notiz-teil.ts";
import { unterpunktEntfernen, unterpunktSetzen } from "../lib/bibliothek-regal";
import { aktenBereicheLesen, aktenBereicheZusammenfuehren, aktenBereichUmbenennen, LEERE_AKTEN_BEREICHE, type AktenBereiche, type Unterpunkt } from "../lib/akten-bereiche";

export const BEREICHE_EREIGNIS = "familienakte:bereiche-eigen";
const EIGENE_WAHL_EREIGNIS = "familienakte:eigene-wahl";
// Geräte-Merker von früher (und Speicher ohne offene Akte).
const GERAET_WAHL = "familienakte-eigene-wahl-v1";
const GERAET_UNTERPUNKTE = "familienakte-unterpunkte-v1";

type Schreiber = (aendern: (alt: AktenBereiche) => AktenBereiche) => Promise<AktenBereiche>;
/** Umbenennen in der Akte: Liste, Unterpunkte und die Unterlagen des Bereichs in einem Schreiben; gibt den neuen Stand zurück. */
type Umbenenner = (alt: string, neu: string) => Promise<AktenBereiche>;
let akte: { stand: AktenBereiche; schreiben: Schreiber; umbenennen: Umbenenner } | null = null;

function melden() {
  try { window.dispatchEvent(new CustomEvent(BEREICHE_EREIGNIS)); window.dispatchEvent(new CustomEvent(EIGENE_WAHL_EREIGNIS)); } catch { /* ohne Fenster */ }
}
function geraetLesen(): AktenBereiche {
  try {
    const wahl = JSON.parse(localStorage.getItem(GERAET_WAHL) || "{}") as { lifeArea?: unknown };
    return aktenBereicheLesen({ eigene: wahl.lifeArea, unterpunkte: JSON.parse(localStorage.getItem(GERAET_UNTERPUNKTE) || "{}") });
  } catch { return LEERE_AKTEN_BEREICHE; }
}
function geraetSchreiben(s: AktenBereiche) {
  try {
    const wahl = JSON.parse(localStorage.getItem(GERAET_WAHL) || "{}") as Record<string, unknown>;
    localStorage.setItem(GERAET_WAHL, JSON.stringify({ ...wahl, lifeArea: s.eigene }));
    localStorage.setItem(GERAET_UNTERPUNKTE, JSON.stringify(s.unterpunkte));
  } catch { /* nur in dieser Sitzung */ }
}
/** Nach dem Umzug in die Akte: die Geräte-Merker leeren, damit Entferntes nicht von dort zurückkommt. */
function geraetLeeren() {
  try {
    const wahl = JSON.parse(localStorage.getItem(GERAET_WAHL) || "{}") as Record<string, unknown>;
    delete wahl.lifeArea; localStorage.setItem(GERAET_WAHL, JSON.stringify(wahl)); localStorage.removeItem(GERAET_UNTERPUNKTE);
  } catch { /* egal */ }
}

/** Aktueller Stand: aus der Akte, sonst aus dem Speicher der App. */
export function aktuelleBereiche(): AktenBereiche { return akte ? akte.stand : geraetLesen(); }

/**
 * Die geöffnete Akte meldet ihren Stand und Schreibweg an (null = keine Akte offen). Liegen auf dem Gerät noch eigene Bereiche
 * oder Unterpunkte von früher, die in der Akte fehlen, werden sie einmal in die Akte ergänzt und auf dem Gerät gelöscht.
 */
export async function akteAnbinden(stand: AktenBereiche | null, schreiben: Schreiber | null, umbenennen: Umbenenner | null = null, /** nur für den einmaligen Umzug vom Gerät: fehlt der Akte gerade etwas, wartet er bis zum nächsten Laden */ darf?: () => Promise<boolean>) {
  if (!stand || !schreiben) { if (akte) { akte = null; melden(); } return; }
  akte = { stand: aktenBereicheLesen(stand), schreiben, umbenennen: umbenennen || (async (alt, neu) => schreiben((s) => { const r = aktenBereichUmbenennen(s, alt, neu); return typeof r === "string" ? s : r; })) };
  const geraet = geraetLesen();
  if (geraet.eigene.length || Object.keys(geraet.unterpunkte).length) {
    const zusammen = aktenBereicheZusammenfuehren(akte.stand, geraet)!;
    if (JSON.stringify(zusammen) !== JSON.stringify(akte.stand)) {
      if (darf && !(await darf().catch(() => false))) return melden(); // bleibt auf dem Gerät
      try { akte.stand = await schreiben((alt) => aktenBereicheZusammenfuehren(alt, geraet)!); geraetLeeren(); }
      catch { /* bleibt auf dem Gerät, nächster Versuch beim nächsten Öffnen */ }
    } else geraetLeeren();
  }
  melden();
}

async function aendern(f: (alt: AktenBereiche) => AktenBereiche) {
  if (akte) {
    akte.stand = f(akte.stand); melden(); // sofort sichtbar
    const a = akte;
    try { a.stand = await a.schreiben(f); }
    finally { melden(); }
    return;
  }
  geraetSchreiben(f(geraetLesen())); melden();
}

/** Gibt einen Fehlertext zurück oder null. */
export async function unterpunktSpeichern(bereich: string, u: Omit<Unterpunkt, "id"> & { id?: string }): Promise<string | null> {
  const id = u.id || `up-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const probe = unterpunktSetzen(aktuelleBereiche().unterpunkte, bereich, { ...u, id }, () => id);
  if (typeof probe === "string") return probe;
  try { await aendern((alt) => { const neu = unterpunktSetzen(alt.unterpunkte, bereich, { ...u, id }, () => id); return typeof neu === "string" ? alt : { ...alt, unterpunkte: neu }; }); return null; }
  catch (e) { return e instanceof Error ? e.message : "Nicht gespeichert."; }
}
export async function unterpunktLoeschen(bereich: string, id: string) { await aendern((alt) => ({ ...alt, unterpunkte: unterpunktEntfernen(alt.unterpunkte, bereich, id) })); }

export const eigeneBereiche = () => aktuelleBereiche().eigene;
/** Neuer eigener Lebensbereich (gleiche Liste wie im Prüf-Fenster). Gibt einen Fehlertext zurück oder null. */
export async function eigenenBereichAnlegen(name: string, vorhanden: string[]): Promise<string | null> {
  const clean = notizTeil(name).replace(/\s+/g, " ").slice(0, 100);
  if (!clean) return "Bitte einen Namen eingeben.";
  if ([...vorhanden, ...eigeneBereiche()].some((v) => v.toLocaleLowerCase("de") === clean.toLocaleLowerCase("de"))) return `„${clean}“ gibt es schon.`;
  try { await aendern((alt) => alt.eigene.some((v) => v.toLocaleLowerCase("de") === clean.toLocaleLowerCase("de")) ? alt : { ...alt, eigene: [...alt.eigene, clean] }); return null; }
  catch (e) { return e instanceof Error ? e.message : "Nicht gespeichert."; }
}
/** Für das Prüf-Fenster: still ergänzen (kein Fehlertext). */
export function eigenenBereichMerken(name: string) {
  const clean = notizTeil(name).replace(/\s+/g, " ").slice(0, 100);
  if (!clean || eigeneBereiche().some((v) => v.toLocaleLowerCase("de") === clean.toLocaleLowerCase("de"))) return;
  void aendern((alt) => alt.eigene.some((v) => v.toLocaleLowerCase("de") === clean.toLocaleLowerCase("de")) ? alt : { ...alt, eigene: [...alt.eigene, clean] }).catch(() => { /* Meldung kommt beim Speichern der Unterlage */ });
}
/** Eigenen Bereich entfernen: nur der Name und seine Unterpunkte gehen; die Unterlagen bleiben und stehen danach unter „Ohne Bereich“. */
export async function eigenenBereichEntfernen(name: string) {
  const k = name.toLocaleLowerCase("de");
  await aendern((alt) => { const unterpunkte = { ...alt.unterpunkte }; for (const b of Object.keys(unterpunkte)) if (b.toLocaleLowerCase("de") === k) delete unterpunkte[b]; return { eigene: alt.eigene.filter((v) => v.toLocaleLowerCase("de") !== k), unterpunkte }; });
}

/** Eigene Bereiche und Unterpunkte, neu gelesen bei jeder Änderung (auch aus dem Prüf-Fenster und nach dem Einlesen). */
export function useEigeneBereiche() {
  const [stand, setStand] = useState(aktuelleBereiche);
  useEffect(() => {
    const neu = () => setStand(aktuelleBereiche());
    neu();
    window.addEventListener(BEREICHE_EREIGNIS, neu); window.addEventListener("storage", neu);
    return () => { window.removeEventListener(BEREICHE_EREIGNIS, neu); window.removeEventListener("storage", neu); };
  }, []);
  return stand;
}

/** Eigenen Bereich umbenennen. In der Akte ziehen seine Unterlagen mit (Kategorie und „FaWoGa: …“ wie bei „Bereich ändern“).
 *  Gibt einen Fehlertext zurück oder null. */
export async function eigenenBereichUmbenennen(alt: string, neu: string, feste: string[] = []): Promise<string | null> {
  const probe = aktenBereichUmbenennen(aktuelleBereiche(), alt, neu, feste);
  if (typeof probe === "string") return probe;
  try {
    if (akte) { akte.stand = await akte.umbenennen(alt, neu); melden(); }
    else { geraetSchreiben(probe); melden(); }
    return null;
  } catch (e) { return e instanceof Error ? e.message : "Nicht umbenannt."; }
}
