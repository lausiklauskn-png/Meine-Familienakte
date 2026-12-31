"use client";
/** Der laufende Umzug der Originale in den Tresor (2.28.158). Er gehört keiner Seite: wer sie verlässt und wiederkommt, sieht denselben Stand, und ein zweiter Start ist nicht möglich
 *  (Gerätetest 31.12.2026: nach dem Seitenwechsel war die Anzeige weg, der Umzug lief weiter und ließ sich noch einmal starten). */
import { useEffect, useState } from "react";
import { arbeitDienst, mitDienst } from "./arbeit-dienst";
import { ausserhalbDesTresors, originaleInTresorUmziehen, readLocalVaultData, readProDocumentVault, type LocalDocument } from "./local-vault";
import { demoActive } from "../lib/demo-workspace";
import { proTresor } from "./pro-tresor";
import { beispielIdsVon } from "./sample-family";

/** So viele Originale kämen beim Umzug in den Tresor. Liegen nur die mitgelieferten Beispiele außerhalb, ist es keins: eine frische App hat nichts umzuziehen. */
export const eigeneAusserhalb = (akte: { documents: LocalDocument[] }) => { const bsp = beispielIdsVon({ documents: akte.documents, records: [], relations: [] }), l = ausserhalbDesTresors(akte.documents); return l.some((d) => !bsp.has(d.id)) ? l.length : 0; };
export type UmzugStand = { laeuft: boolean; text: string; fehler?: boolean; n?: number; gesamt?: number };
let stand: UmzugStand | null = null, laeuft: Promise<void> | null = null;
export const UMZUG_EREIGNIS = "familienakte:tresor-umzug";
const setzen = (s: UmzugStand | null) => { stand = s; window.dispatchEvent(new Event(UMZUG_EREIGNIS)); };
export const umzugStand = () => stand;
/** Ein Ergebnis wegnehmen, sobald es gelesen ist (nicht, solange er läuft). */
export const umzugGelesen = () => { if (stand && !stand.laeuft) setzen(null); };
export function useTresorUmzug(): UmzugStand | null {
  const [s, setS] = useState(stand); useEffect(() => { const h = () => setS(stand); h(); window.addEventListener(UMZUG_EREIGNIS, h); return () => window.removeEventListener(UMZUG_EREIGNIS, h); }, []); return s;
}
const originale = (n: number) => `${n} ${n === 1 ? "Original" : "Originale"}`;
/** Ein begonnener, nicht fertiger Umzug (App beendet, Tresor gesperrt): gemerkt auf diesem Gerät, nur Kennung des Tresors und Name des Aktenordners. „Anhalten“ und ein Ende nehmen ihn weg. */
const OFFEN = "familienakte-umzug-offen-v1";
const merken = (v: string | null) => { try { if (v) localStorage.setItem(OFFEN, v); else localStorage.removeItem(OFFEN); } catch { /* ohne Merker setzt nur ein Tipp fort */ } };
const merker = (akte: FileSystemDirectoryHandle, tresorId: string) => `${tresorId}|${akte.name}`;
/** Beim Start und nach jedem Entsperren: einen begonnenen Umzug von selbst zu Ende bringen – nur für dieselbe Akte, denselben offenen Tresor und solange er ihr Ziel ist. */
export async function umzugFortsetzen(akte: FileSystemDirectoryHandle): Promise<void> {
  if (laeuft || demoActive() || (globalThis as { __umzugOhneFortsetzen?: boolean }).__umzugOhneFortsetzen) return; let m: string | null = null; try { m = localStorage.getItem(OFFEN); } catch { /* s. o. */ } if (!m) return;
  try {
    const s = await proTresor.zustand(); if (s.status !== "offen" || !s.id || m !== merker(akte, s.id) || await readProDocumentVault(akte) !== s.id) return;
    if (!eigeneAusserhalb(await readLocalVaultData(akte))) { merken(null); return; }
    await umzugStarten(akte, s.id);
  } catch { /* Akte oder Tresor gerade nicht lesbar: beim nächsten Entsperren */ }
}
/** Startet den Umzug; läuft schon einer, gilt der. */
export function umzugStarten(akte: FileSystemDirectoryHandle, tresorId: string): Promise<void> {
  if (laeuft) return laeuft; merken(merker(akte, tresorId)); setzen({ laeuft: true, text: "Originale kopiert und geprüft" });
  laeuft = (async () => {
    try {
      const r = await mitDienst({ art: "umzug", titel: "Originale kommen in den Tresor" }, (dienst) => originaleInTresorUmziehen(akte, tresorId, (n, gesamt) => { setzen({ laeuft: true, text: "Originale kopiert und geprüft", n, gesamt }); dienst.stand(`${n} von ${gesamt}`, n, gesamt); }, dienst.signal));
      merken(null); setzen({ laeuft: false, fehler: r.fehler.length > 0, text: r.fehler.length ? `${originale(r.kopiert)} im Tresor, ${r.fehler.length} am alten Ort geblieben: ${r.fehler.slice(0, 2).join(" · ")}` : `✓ ${originale(r.kopiert)} im Tresor, geprüft. Der bisherige Aktenordner bleibt, wie er ist – bitte so liegen lassen.` });
      if (r.kopiert > 3) await arbeitDienst.fertig("Umzug in den Tresor fertig", `${originale(r.kopiert)} im Tresor.`);
    } catch (e) {
      const { kopiert = 0, uebrig = 0, tresorZu = false } = e as { kopiert?: number; uebrig?: number; tresorZu?: boolean }, grund = e instanceof Error ? e.message : "Der Umzug hat nicht geklappt.", halt = (e as { name?: string })?.name === "AbortError"; if (halt) merken(null);
      setzen({ laeuft: false, fehler: true, text: kopiert ? `${grund} ${originale(kopiert)} ${kopiert === 1 ? "ist" : "sind"} schon im Tresor, ${uebrig} noch nicht. ${tresorZu ? "Sobald der Tresor wieder offen ist, geht es von selbst weiter." : "Tippst du noch einmal, geht es dort weiter."}` : `${grund} Es wurde nichts umgestellt.` });
    } finally { laeuft = null; window.dispatchEvent(new Event("familienakte:pro-tresor")); window.dispatchEvent(new Event("familienakte:dateien")); }
  })(); return laeuft;
}
