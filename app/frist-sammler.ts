"use client";
// 2.28.143 (Gerätetest, 601 Unterlagen: nach jedem „Ist keine Frist“ stand die App rund fünf Sekunden): die Karte verschwindet beim Tipp sofort, die
// Entscheidungen sammeln sich und gehen zusammen in EINEM Schreiben in die Akte. Jede steht im selben Augenblick im Speicher der App (localStorage, je
// Akte) – wird die App gleich danach geschlossen, trägt sie der nächste Start nach. Gemerkt sind nur Kennung, Titel und Tag; nach dem Schreiben ist es weg.
import { useSyncExternalStore } from "react";
import { aktenKennung, fristenEntscheiden, readLocalVaultData, updateLocalScheduleStatus, type FristEntscheidung } from "./local-vault";

const KEY = "familienakte-frist-entscheidungen-v1:", RUHE_MS = 700;
type Akte = { handle: FileSystemDirectoryHandle; kennung: string; fertig: (r: { weg: number; stimmt: number }, nachtrag: boolean) => Promise<void>; fehler: (e: unknown) => void };
let akte: Akte | null = null, wartend: FristEntscheidung[] = [], uhr = 0, laeuft: Promise<void> | null = null;
let weg: ReadonlySet<string> = new Set();
const hoerer = new Set<() => void>();
const sagen = () => { weg = new Set(wartend.map((e) => e.id)); for (const h of hoerer) h(); };
const lesen = (k: string): FristEntscheidung[] => { try { const l = JSON.parse(localStorage.getItem(KEY + k) || "[]"); return Array.isArray(l) ? l.filter((e) => e && typeof e.id === "string" && ["weg", "stimmt"].includes(e.was)) : []; } catch { return []; } };
/** nur für die Gegenprobe: ohne das sofortige Merken gingen die Tipps beim schnellen Schließen verloren */
const ohneMerken = () => !!(globalThis as { __fristMerkenAlt?: boolean }).__fristMerkenAlt;
const merken = () => { if (!akte || ohneMerken()) return; try { if (wartend.length) localStorage.setItem(KEY + akte.kennung, JSON.stringify(wartend)); else localStorage.removeItem(KEY + akte.kennung); } catch { /* Speicher voll: dann schreibt gleich der normale Weg */ } };

/** Beim Öffnen der Akte: Anschluss setzen und nachtragen, was beim letzten Schließen noch nicht geschrieben war. */
export async function fristSammlerAnbinden(handle: FileSystemDirectoryHandle, fertig: Akte["fertig"], fehler: Akte["fehler"]) {
  if (akte && akte.handle === handle) { akte = { ...akte, fertig, fehler }; return; }
  const kennung = await aktenKennung(handle);
  const vorher = akte; if (vorher && vorher.kennung !== kennung) await fristenJetztSchreiben();
  akte = { handle, kennung, fertig, fehler };
  const frueh = vorher ? [] : wartend, gemerkt = lesen(kennung);
  wartend = [...gemerkt.filter((e) => !frueh.some((x) => x.id === e.id)), ...frueh]; merken(); sagen();
  await standNachtragen(akte);
  if (wartend.length) await schreiben(!frueh.length);
}
export function fristEntscheiden(e: FristEntscheidung) {
  // gleich nach dem Start kann der Anschluss noch fehlen: der Tipp gilt trotzdem und wird beim Anbinden gemerkt und geschrieben
  wartend = [...wartend.filter((x) => x.id !== e.id), e]; merken(); sagen();
  window.clearTimeout(uhr); uhr = window.setTimeout(() => void schreiben(false), RUHE_MS);
}
/** Ohne zu warten schreiben (App geht in den Hintergrund, andere Akte). */
export function fristenJetztSchreiben() { window.clearTimeout(uhr); return wartend.length ? schreiben(false) : laeuft || Promise.resolve(); }
async function schreiben(nachtrag: boolean): Promise<void> {
  if (laeuft) { await laeuft; if (!wartend.length) return; }
  const a = akte, satz = wartend; if (!a || !satz.length) return;
  laeuft = (async () => {
    try {
      const r = await fristenEntscheiden(a.handle, satz);
      await a.fertig(r, nachtrag);
      wartend = wartend.filter((e) => !satz.includes(e));
      merken(); sagen();
    } catch (e) {
      // nicht geschrieben: die Karten kommen zurück, die Meldung sagt es – gemerkt bleibt nichts Halbes
      wartend = wartend.filter((x) => !satz.includes(x)); merken(); sagen(); a.fehler(e);
    } finally { laeuft = null; }
  })();
  await laeuft;
  if (wartend.length) { window.clearTimeout(uhr); uhr = window.setTimeout(() => void schreiben(false), RUHE_MS); }
}
// Abhaken eines Termins: der Tipp steht im App-Speicher, solange geschrieben wird – endet die App mittendrin, holt der nächste Start ihn nach (Fund der Privaten Akte).
const STAND_KEY = "familienakte-termin-stand-v1:";
type StandMerker = { id: string; status: Parameters<typeof updateLocalScheduleStatus>[2]; am: string };
const standLesen = (k: string): StandMerker[] => { try { const l = JSON.parse(localStorage.getItem(STAND_KEY + k) || "[]"); return Array.isArray(l) ? l.filter((e) => e && typeof e.id === "string" && ["offen", "erledigt", "zurückgestellt"].includes(e.status)) : []; } catch { return []; } };
const standSchreiben = (k: string, l: StandMerker[]) => { if (ohneMerken()) return; try { if (l.length) localStorage.setItem(STAND_KEY + k, JSON.stringify(l)); else localStorage.removeItem(STAND_KEY + k); } catch { /* Speicher voll: es zählt das Schreiben selbst */ } };
export async function terminStandSetzen(handle: FileSystemDirectoryHandle, id: string, status: StandMerker["status"]) {
  const k = akte?.handle === handle ? akte.kennung : await aktenKennung(handle), am = new Date().toISOString();
  standSchreiben(k, [...standLesen(k).filter((e) => e.id !== id), { id, status, am }]);
  try { return await updateLocalScheduleStatus(handle, id, status); }
  finally { standSchreiben(k, standLesen(k).filter((e) => !(e.id === id && e.am === am))); }
}
async function standNachtragen(a: Akte) {
  const l = standLesen(a.kennung); if (!l.length) return;
  const records = new Map((await readLocalVaultData(a.handle)).records.map((r) => [r.id, r])); let n = 0;
  // nur, was seither niemand geändert hat
  for (const e of l) { const r = records.get(e.id); if (r && r.status !== e.status && r.status !== "archiviert" && (r.updatedAt || "") < e.am) { await updateLocalScheduleStatus(a.handle, e.id, e.status).catch(() => undefined); n++; } }
  standSchreiben(a.kennung, []); if (n) await a.fertig({ weg: 0, stimmt: 0 }, true);
}
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && !ohneMerken()) void fristenJetztSchreiben(); });
  window.addEventListener("pagehide", () => { if (!ohneMerken()) void fristenJetztSchreiben(); });
}
/** Kennungen, die schon entschieden, aber noch nicht geschrieben sind – die Liste blendet sie sofort aus. */
export function useEntschiedeneFristen(): ReadonlySet<string> { return useSyncExternalStore((h) => { hoerer.add(h); return () => { hoerer.delete(h); }; }, () => weg, () => weg); }
