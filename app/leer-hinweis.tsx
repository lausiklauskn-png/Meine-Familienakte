import { useCallback, useEffect, useRef, useState } from "react";
import { BESTAND_EREIGNIS, dateienWort, geholtSatz, LEER_ERKLAERUNG, leerSatz, unterlagenWort } from "../lib/bestand";
import { bestandBestaetigen, registerZurueckholen } from "./local-vault";
import { speicherLeerPruefen, type GeraeteKopie, type LeerStand } from "./zweiter-ort";
import { InfoPopover } from "./ui-controls";

/** Leerer Speicher (29.12.2026): sagt ruhig, was fehlt, statt „0“ zu zeigen, und holt es zurück – aus dem Ordner der Akte selbst, aus der Sicherung auf dem
 *  Gerät oder aus einer anderen. Nachgesehen wird nur lesend; geschrieben wird erst nach einem Tipp. */
export function useLeerStand(akte: FileSystemDirectoryHandle | null) {
  const [stand, setStand] = useState<LeerStand | null>(null); const lauf = useRef(0);
  const neu = useCallback(async () => { const l = ++lauf.current; const s = akte ? await speicherLeerPruefen(akte).catch(() => null) : null; if (l === lauf.current) setStand(s); }, [akte]);
  useEffect(() => { void neu(); const h = () => void neu(); window.addEventListener(BESTAND_EREIGNIS, h); return () => { lauf.current++; window.removeEventListener(BESTAND_EREIGNIS, h); }; }, [neu]);
  return { stand, neu };
}
const wann = (iso: string) => new Date(iso).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" });
export function LeerHinweis({ stand, akte, busy, onFertig, onKopie, onAndere, onFehler }: { stand: LeerStand; akte: FileSystemDirectoryHandle; busy: boolean; onFertig: (text: string) => void | Promise<void>; onKopie: (k: GeraeteKopie) => void; onAndere: () => void; onFehler: (text: string) => void }) {
  const [laeuft, setLaeuft] = useState(false), r = stand.rettung, k = stand.kopien[0], aus = busy || laeuft;
  const tun = async (was: () => Promise<string>) => { setLaeuft(true); try { await onFertig(await was()); } catch (e) { onFehler(e instanceof Error ? e.message : "Das ging gerade nicht."); } finally { setLaeuft(false); } };
  const holen = () => tun(async () => { return geholtSatz(await registerZurueckholen(akte)); });
  const stimmt = () => tun(async () => { await bestandBestaetigen(akte); return "Gemerkt: So ist die Akte richtig."; });
  const inhalt = r && [r.stand && `${unterlagenWort(r.stand.unterlagen)} vom ${wann(r.stand.am)}`, r.dateien && `${dateienWort(r.dateien)} ohne Eintrag`].filter(Boolean).join(" und ");
  return <section className="card leer-hinweis" role="status" data-leer-hinweis={r ? "rettung" : "leer"}>
    <p className="ui-heading-help"><strong>{leerSatz(stand.vorher, stand.jetzt)}</strong><InfoPopover label="Leeren Speicher erklären" text={LEER_ERKLAERUNG}/></p>
    {r && <p data-leer-da>Auf dem Gerät liegen noch: {inhalt}.</p>}
    <div className="button-row">
      {r && <button type="button" className="button primary" disabled={aus} onClick={() => void holen()} data-leer-holen>{laeuft ? "Holt zurück …" : "Zurückholen"}</button>}
      {k && <button type="button" className={`button ${r ? "secondary" : "primary"}`} disabled={aus} onClick={() => onKopie(k)} data-leer-kopie>Sicherung auf diesem Gerät vom {wann(k.erstellt)}{k.unterlagen !== null ? ` · ${unterlagenWort(k.unterlagen)}` : k.dateien !== null ? ` · ${dateienWort(k.dateien)}` : ""}</button>}
      <button type="button" className={`button ${r || k ? "secondary" : "primary"}`} disabled={aus} onClick={onAndere} data-leer-andere>{k ? "Andere Sicherung" : "Sicherung einlesen"}</button>
      <button type="button" className="text-button" disabled={aus} onClick={() => void stimmt()} data-leer-stimmt>Das stimmt so</button>
    </div>
  </section>;
}
