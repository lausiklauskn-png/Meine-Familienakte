import { useCallback, useEffect, useRef, useState } from "react";
import { BESTAND_EREIGNIS, dateienWort, geholtSatz, NACHTRAG_ERKLAERUNG, nachtragGeholtSatz, nachtragSatz, LEER_ERKLAERUNG, leerSatz, speicherFehltSatz, unterlagenWort } from "../lib/bestand";
import { bestandBestaetigen, nachtragAufnehmen, nachtragLassen, nachtragPruefen, registerZurueckholen, type Nachtrag } from "./local-vault";
import { platzHinweisHeute, speicherLeerPruefen, type GeraeteKopie, type LeerStand } from "./zweiter-ort";
import { InfoPopover } from "./ui-controls";
import { sperrKnopf } from "./gesperrt";

/** Leerer Speicher (29.12.2026): sagt ruhig, was fehlt, statt „0“ zu zeigen, und holt es zurück – aus dem Ordner der Akte selbst, aus der Sicherung auf dem
 *  Gerät oder aus einer anderen. Nachgesehen wird nur lesend; geschrieben wird erst nach einem Tipp. */
export function useLeerStand(akte: FileSystemDirectoryHandle | null, /** ist nichts mehr offen: erst neu lesen, dann den Hinweis wegnehmen – sonst stünde dazwischen „0 Unterlagen“ da */ neuLesen?: () => Promise<unknown>) {
  const [stand, setStand] = useState<LeerStand | null>(null); const lauf = useRef(0), da = useRef(false), lesen = useRef(neuLesen); lesen.current = neuLesen;
  const neu = useCallback(async () => { const l = ++lauf.current; const s = akte ? await speicherLeerPruefen(akte).catch(() => null) : null; if (l !== lauf.current) return; if (!s && da.current) await lesen.current?.().catch(() => undefined); if (l !== lauf.current) return; da.current = !!s; setStand(s); }, [akte]);
  useEffect(() => { void neu(); const h = () => void neu(); window.addEventListener(BESTAND_EREIGNIS, h); return () => { lauf.current++; window.removeEventListener(BESTAND_EREIGNIS, h); }; }, [neu]);
  // Speicher inzwischen angesteckt: beim Zurückkehren in die App noch einmal nachsehen
  const fehlt = stand?.speicherFehlt; useEffect(() => { if (!fehlt) return; const h = () => { if (document.visibilityState === "visible") void neu(); }; document.addEventListener("visibilitychange", h); return () => document.removeEventListener("visibilitychange", h); }, [fehlt, neu]);
  return { stand, neu };
}
const WARTE = { grund: "Einen Moment, es läuft noch etwas an der Akte." };
const wann = (iso: string) => new Date(iso).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" });
export function LeerHinweis({ stand, akte, busy, onFertig, onKopie, onAndere, onFehler }: { stand: LeerStand; akte: FileSystemDirectoryHandle; busy: boolean; onFertig: (text: string) => void | Promise<void>; onKopie: (k: GeraeteKopie) => void; onAndere: () => void; onFehler: (text: string) => void }) {
  const [laeuft, setLaeuft] = useState(false), r = stand.rettung && (stand.rettung.stand || stand.rettung.dateien) ? stand.rettung : null, k = stand.kopien[0], warte = (busy || laeuft) && WARTE;
  const tun = async (was: () => Promise<string>) => { setLaeuft(true); try { await onFertig(await was()); } catch (e) { onFehler(e instanceof Error ? e.message : "Das ging gerade nicht."); } finally { setLaeuft(false); } };
  const holen = () => tun(async () => { return geholtSatz(await registerZurueckholen(akte)); });
  const stimmt = () => tun(async () => { await bestandBestaetigen(akte); return "Gemerkt: So ist die Akte richtig."; });
  const inhalt = r && [r.stand && `${unterlagenWort(r.stand.unterlagen)} vom ${wann(r.stand.am)}`, r.dateien && `${dateienWort(r.dateien)} ohne Eintrag`].filter(Boolean).join(" und ");
  return <section className="card leer-hinweis" role="status" data-leer-hinweis={r ? "rettung" : "leer"}>
    <p className="ui-heading-help"><strong>{leerSatz(stand.vorher, stand.jetzt)}</strong><InfoPopover label="Leeren Speicher erklären" text={LEER_ERKLAERUNG}/></p>
    {r && <p data-leer-da>Auf dem Gerät liegen noch: {inhalt}.</p>}
    {stand.speicherFehlt && <p data-leer-speicher>{speicherFehltSatz(stand.speicherFehlt)}</p>}
    <div className="button-row">
      {r && <button type="button" className="button primary" {...sperrKnopf(warte, () => void holen())} data-leer-holen>{laeuft ? "Holt zurück …" : "Zurückholen"}</button>}
      {k && <button type="button" className={`button ${r ? "secondary" : "primary"}`} {...sperrKnopf(warte, () => onKopie(k))} data-leer-kopie>{k.wo ? `Sicherung auf „${k.wo}“` : "Sicherung auf diesem Gerät"} vom {wann(k.erstellt)}{k.unterlagen !== null ? ` · ${unterlagenWort(k.unterlagen)}` : k.dateien !== null ? ` · ${dateienWort(k.dateien)}` : ""}</button>}
      <button type="button" className={`button ${r || k ? "secondary" : "primary"}`} {...sperrKnopf(warte, onAndere)} data-leer-andere>{k ? "Andere Sicherung" : "Sicherung einlesen"}</button>
      <button type="button" className="text-button" {...sperrKnopf(warte, () => void stimmt())} data-leer-stimmt>Das stimmt so</button>
    </div>
  </section>;
}
/** Einzelne Dateien ohne Eintrag: sieht ein paar Sekunden nach dem Öffnen im Hintergrund nach und sperrt nichts. */
export function NachtragHinweis({ akte, busy, onFertig, onFehler }: { akte: FileSystemDirectoryHandle; busy: boolean; onFertig: (text: string) => void | Promise<void>; onFehler: (text: string) => void }) {
  const [n, setN] = useState<Nachtrag | null>(null), [laeuft, setLaeuft] = useState(false);
  useEffect(() => { let lebt = true; const uhr = window.setTimeout(() => void nachtragPruefen(akte).then((x) => { if (lebt) setN(x); }).catch(() => undefined), 5000); return () => { lebt = false; window.clearTimeout(uhr); }; }, [akte]);
  if (!n) return null;
  const nehmen = async () => { setLaeuft(true); try { const z = await nachtragAufnehmen(akte); setN(null); await onFertig(nachtragGeholtSatz(z)); } catch (e) { onFehler(e instanceof Error ? e.message : "Das ging gerade nicht."); } finally { setLaeuft(false); } };
  return <section className="card leer-hinweis" role="status" data-nachtrag-hinweis>
    <p className="ui-heading-help"><strong>{nachtragSatz(n)}</strong><InfoPopover label="Dateien ohne Eintrag erklären" text={NACHTRAG_ERKLAERUNG}/></p>
    <div className="button-row"><button type="button" className="button primary" {...sperrKnopf((busy || laeuft) && WARTE, () => void nehmen())} data-nachtrag-nehmen>Aufnehmen</button><button type="button" className="text-button" {...sperrKnopf(laeuft && WARTE, () => { setN(null); void nachtragLassen(akte); })} data-nachtrag-lassen>So lassen</button></div>
  </section>;
}
/** Wenig Platz auf dem Gerät: ein ruhiger Satz, einmal am Tag. */
export function PlatzHinweis() {
  const [satz, setSatz] = useState<string | null>(null);
  useEffect(() => { let lebt = true; void platzHinweisHeute().then((s) => { if (lebt && s) setSatz(s); }).catch(() => undefined); return () => { lebt = false; }; }, []);
  return satz && <section className="card leer-hinweis platz-hinweis" role="status" data-platz-hinweis><p>{satz}</p><button type="button" className="icon-button" aria-label="Ausblenden" title="Ausblenden" onClick={() => setSatz(null)} data-platz-zu>×</button></section>;
}
