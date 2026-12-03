// Schreibt die Fingerabdruck-Liste (lib/fingerabdruecke.ts) verschlüsselt ins Fach `familienakte` des Pro-Tresors – nach Ablegen,
// Herausnehmen und „Geräte abgleichen“ (= jede Änderung am Bestand), gebündelt höchstens alle 30 s. Ohne offenen Tresor: nichts.
// Je Gerät eine Liste (Kennung aus app/laufwerk.ts, kein Name). Das Tresor-Paket hängt neue Einträge an und löscht nichts:
// eine neue Fassung steht unter demselben Dokumentpfad mit neuerem Datum; Leser nehmen je Gerät die neueste.
import { useEffect, useRef } from "react";
import { FINGERABDRUCK_DOKUMENT, FINGERABDRUCK_NAME, fingerabdruckEintraege, fingerabdruckListe, fingerabdruckSchluessel } from "../lib/fingerabdruecke";
import { proOriginalSpeichern, proTresor, proTresorVerfuegbar } from "./pro-tresor";
import { geraetKennung } from "./laufwerk";

export type FingerabdruckQuelle = Parameters<typeof fingerabdruckEintraege>[0][number];
const MERKER = "familienakte-fingerabdruecke-v1";
export const FINGERABDRUCK_TAKT = 30_000;

const sha = async (b: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b as Uint8Array<ArrayBuffer>))].map((x) => x.toString(16).padStart(2, "0")).join("");

/** Schreibt die Liste, wenn sich ihr Inhalt seit dem letzten Schreiben geändert hat. Ergebnis: "geschrieben" | "gleich" | "ohne-tresor". */
export async function fingerabdruckeSchreiben(vaultId: string | null, dokumente: FingerabdruckQuelle[]): Promise<"geschrieben" | "gleich" | "ohne-tresor"> {
  if (!vaultId || !proTresorVerfuegbar()) return "ohne-tresor";
  const z = await proTresor.zustand().catch(() => null);
  if (!z || z.status !== "offen" || z.id !== vaultId) return "ohne-tresor";
  const geraet = geraetKennung().id, eintraege = fingerabdruckEintraege(dokumente);
  const schluessel = `${vaultId}|${fingerabdruckSchluessel(geraet, eintraege)}`;
  const gemerkt = (() => { try { return localStorage.getItem(MERKER); } catch { return null; } })();
  const kurz = await sha(new TextEncoder().encode(schluessel));
  if (gemerkt === kurz) return "gleich";
  const bytes = new TextEncoder().encode(JSON.stringify(fingerabdruckListe(geraet, eintraege)));
  const datei = new File([bytes], FINGERABDRUCK_NAME, { type: "application/json" });
  // Je Gerät ein eigener Dokumentpfad (12c: je Gerät ein Tresor, je Gerät eine Liste).
  const dokument = `${FINGERABDRUCK_DOKUMENT}-${geraet.replace(/[^a-z0-9-]/gi, "").toLowerCase()}`.slice(0, 80);
  await proOriginalSpeichern(vaultId, datei, await sha(bytes), Date.now(), dokument);
  try { localStorage.setItem(MERKER, kurz); } catch { /* dann beim nächsten Mal noch einmal */ }
  return "geschrieben";
}

/** Hält die Liste aktuell: nach jeder Änderung am Bestand, gebündelt (höchstens alle 30 s). Fehler bleiben still (nächster Lauf). */
export function useFingerabdruckListe(vaultId: string | null, dokumente: FingerabdruckQuelle[]) {
  const letzter = useRef(0), zeit = useRef<number | null>(null), aktuell = useRef({ vaultId, dokumente });
  aktuell.current = { vaultId, dokumente };
  const schluessel = vaultId ? fingerabdruckSchluessel(vaultId, fingerabdruckEintraege(dokumente)) : "";
  useEffect(() => {
    if (!vaultId) return undefined;
    const lauf = () => { zeit.current = null; letzter.current = Date.now(); void fingerabdruckeSchreiben(aktuell.current.vaultId, aktuell.current.dokumente).catch(() => undefined); };
    if (zeit.current !== null) return undefined; // schon geplant – nimmt dann den neuesten Stand
    const warten = Math.max(1500, FINGERABDRUCK_TAKT - (Date.now() - letzter.current));
    zeit.current = window.setTimeout(lauf, warten);
    return undefined;
  }, [vaultId, schluessel]);
  useEffect(() => () => { if (zeit.current !== null) window.clearTimeout(zeit.current); }, []);
}
