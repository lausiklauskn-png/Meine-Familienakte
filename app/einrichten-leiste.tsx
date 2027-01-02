import { useTresorUmzug } from "./tresor-umzug";
import { useEffect, useRef, useState } from "react";
import { BACKUP_TAGE, backupNoetig as backupRegel, beimSchliessenFragen, schritte, zeigen, type SchrittId, type TresorStand } from "../lib/einrichten";
import { schluesselLaden } from "./claude-speicher";
import { abgleichEingerichtet } from "./laufwerk-karte";
import { geraetAktiv } from "./spracherkennung";
import { zurueckgelegtLesen, zweiterOrtLesen } from "./zweiter-ort";
import { abstandVon, HAND_ERINNERN_TAGE, rotNachTagen, sicherungsAmpel } from "../lib/zweiter-ort";
import { ampelMitGeraeten } from "../lib/sicherung-geraete";
import { dortJetzt, useDort } from "./sicherung-geraete";

/**
 * Einrichten-Leiste (Plan 02.12.2026 Punkt 9, Vorbild Private Akte): flache Pillen oben auf der Startseite statt des Kastens
 * „Tresor & Sicherung“. Rot = fehlt, grün = läuft, grau = nicht nötig; lange drücken = grau (nicht bei Pflicht). Jede Pille springt
 * direkt an ihre Stelle. Alles grün: „✓ Alles bereit“, dann weg; später kommt nur zurück, was als Pflicht wieder fehlt.
 */
const MERKER = "familienakte-einrichten-v1";
const NEIN = "familienakte-backup-nein";
type Merker = { fertig?: boolean; weg?: Partial<Record<SchrittId, boolean>> };
const lesen = (): Merker => { try { return JSON.parse(localStorage.getItem(MERKER) || "{}") || {}; } catch { return {}; } };
const schreiben = (m: Merker) => { try { localStorage.setItem(MERKER, JSON.stringify(m)); } catch { /* gilt bis zum Neuladen */ } };
export const backupHeuteNicht = () => { try { return sessionStorage.getItem(NEIN) === "1"; } catch { return false; } };
export const backupHeuteNichtSetzen = () => { try { sessionStorage.setItem(NEIN, "1"); } catch { /* nur jetzt */ } window.dispatchEvent(new Event(EINRICHTEN_NEU)); };
export const EINRICHTEN_NEU = "familienakte:einrichten-neu";
/** ⋯ › Einrichten: Leiste wieder ganz zeigen. */
export const einrichtenZeigen = () => { const m = lesen(); delete m.fertig; schreiben(m); window.dispatchEvent(new Event(EINRICHTEN_NEU)); };

const spracheDa = () => { const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown; FamilienakteDiktat?: unknown }; return !!(w.SpeechRecognition || w.webkitSpeechRecognition || w.FamilienakteDiktat) || geraetAktiv(); };

/** Zuletzt geändert: jüngster Zeitstempel aus Einträgen und Unterlagen (für „seit dem Backup geändert“). */
export function zuletztGeaendert(listen: Array<Array<{ updatedAt?: string; createdAt?: string; addedAt?: string }>>): string | null {
  let m = ""; for (const l of listen) for (const x of l) { const t = String(x.updatedAt || x.addedAt || x.createdAt || ""); if (t > m) m = t; } return m || null;
}

// Gerätetest 03.12. (Klaus: „zurück auf die Startseite – oben kurz alles rot, auch der Tresor“): der zuletzt gelesene Stand bleibt über
// den Seitenwechsel erhalten, und „Tresor nicht offen“ gilt erst, wenn es 1,5 s so bleibt (beim Laden ist der Pro-Tresor kurz unbekannt).
let zusatzZuletzt = { ki: false, auto: false, geraete: false, sprache: false, fehler: false, gesichert: null as string | null, hand: false, tage: HAND_ERINNERN_TAGE, n: 0 };
let tresorZuletzt: TresorStand | null = null;
function useTresorStabil(t: TresorStand) {
  const [s, setS] = useState<typeof t | null>(() => tresorZuletzt ?? (t === "offen" ? t : null));
  useEffect(() => { if (t === "offen") { tresorZuletzt = t; setS(t); return; }
    const z = window.setTimeout(() => { tresorZuletzt = t; setS(t); }, 1500); return () => window.clearTimeout(z); }, [t]);
  return s;
}
function useZusatz() {
  const [z, setZ] = useState(zusatzZuletzt);
  useEffect(() => { let lebt = true;
    // Jede Abfrage höchstens 1,5 s – ein hängender Speicher darf die Leiste nicht verschlucken.
    const bald = <T,>(p: Promise<T>, sonst: T) => Promise.race([p.catch(() => sonst), new Promise<T>((r) => window.setTimeout(() => r(sonst), 1500))]);
    const holen = () => void Promise.all([bald(schluesselLaden().then((s) => !!s.schluessel), false), bald(zweiterOrtLesen(), null), bald(abgleichEingerichtet(), false)])
      .then(([ki, o, geraete]) => { if (!lebt) return;
        const fehler = !!o && ampelMitGeraeten(sicherungsAmpel({ eingerichtet: true, name: o.name, letzte: o.letzte, letzteGelungen: o.letzteGelungen, angelegt: o.angelegt, zurueckgelegt: zurueckgelegtLesen(), abstand: abstandVon(o), jetzt: Date.now() }), dortJetzt()).stufe === "rot";
        setZ((v) => { zusatzZuletzt = { ki, auto: !!o, geraete, sprache: spracheDa(), fehler, gesichert: o?.letzteGelungen?.zeit || null, hand: !!o && abstandVon(o) === "hand", tage: o ? Math.max(BACKUP_TAGE, rotNachTagen(abstandVon(o)) ?? HAND_ERINNERN_TAGE) : BACKUP_TAGE, n: v.n + 1 }; return zusatzZuletzt; }); });
    holen(); const t = window.setInterval(holen, 5000); const neu = () => holen();
    window.addEventListener(EINRICHTEN_NEU, neu); window.addEventListener("focus", neu);
    return () => { lebt = false; window.clearInterval(t); window.removeEventListener(EINRICHTEN_NEU, neu); window.removeEventListener("focus", neu); }; }, []);
  return z;
}

export function EinrichtenLeiste({ tresor, backupMoeglich, letzteSicherung, geaendert, ziele }: {
  tresor: TresorStand; backupMoeglich: boolean; letzteSicherung: string | null; geaendert: string | null;
  ziele: Record<SchrittId, () => void>;
}) {
  const z = useZusatz();
  const tresorStabil = useTresorStabil(tresor), umzug = useTresorUmzug(), dort = useDort();
  const [m, setM] = useState<Merker>(lesen);
  const [, neu] = useState(0);
  const [bereit, setBereit] = useState(false);
  useEffect(() => { const h = () => { setM(lesen()); neu((x) => x + 1); }; window.addEventListener(EINRICHTEN_NEU, h); return () => window.removeEventListener(EINRICHTEN_NEU, h); }, []);
  const druck = useRef<number | null>(null); const lang = useRef(false);
  const liste = schritte({ tresor: tresorStabil ?? "offen", umzug: umzug?.laeuft ? umzug : null, backupMoeglich, gesichertDort: !!dort, backupNoetig: !dort && backupRegel([letzteSicherung, z.gesichert].filter(Boolean).sort().pop() || null, geaendert, undefined, z.tage), backupVonHand: z.hand, backupFehler: z.fehler, sprache: z.sprache, ki: z.ki, auto: z.auto, geraete: z.geraete, weg: m.weg || {} });
  const { pillen, alleBereit } = zeigen(liste, !!m.fertig, backupHeuteNicht());
  useEffect(() => { if (!z.n || tresorStabil === null || m.fertig || !alleBereit) return; const n = { ...m, fertig: true }; schreiben(n); setM(n); setBereit(true); const t = window.setTimeout(() => setBereit(false), 1800); return () => window.clearTimeout(t); }, [alleBereit, m, z.n, tresorStabil]);
  if (!z.n || tresorStabil === null) return null;
  if (bereit) return <div className="einr-bereit" role="status" data-einrichten-bereit>✓ Alles bereit</div>;
  if (!pillen.length) return null;
  const langDruck = (id: SchrittId) => { const s = liste.find((x) => x.id === id); if (!s || s.pflicht || s.stand === "gruen") return; const n = { ...m, weg: { ...(m.weg || {}) } }; if (n.weg![id]) delete n.weg![id]; else n.weg![id] = true; schreiben(n); setM(n); };
  return <div className="einr" role="group" aria-label="Einrichten" data-einrichten>
    {pillen.map((s) => <button type="button" key={s.id} className="einr-k" data-stand={s.stand} data-einrichten-pille={s.id}
      onPointerDown={() => { lang.current = false; if (druck.current) window.clearTimeout(druck.current); druck.current = window.setTimeout(() => { lang.current = true; langDruck(s.id); }, 550); }}
      onPointerUp={() => { if (druck.current) window.clearTimeout(druck.current); }} onPointerLeave={() => { if (druck.current) window.clearTimeout(druck.current); }}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => { if (lang.current) { lang.current = false; return; } ziele[s.id](); }}>{s.stand === "gruen" ? "✓ " : ""}{s.wort}{s.stand === "rot" ? "?" : ""}</button>)}
  </div>;
}

/** Beim Schließen nach dem Backup fragen (Android: Zurück am Anfang; Windows: Fenster schließen) – nur bei Änderung und ohne Auto-Backup. */
export function useSchliessenFrage(noetig: boolean, onFrage: () => void) {
  const auto = useRef(false); const stand = useRef({ noetig, onFrage }); stand.current = { noetig, onFrage };
  const dort = useDort(); stand.current.noetig = noetig && !dort; // ein anderes Gerät hat frisch gesichert: beim Schließen nicht fragen
  useEffect(() => { void zweiterOrtLesen().then((o) => { auto.current = !!o && abstandVon(o) !== "hand"; /* nur von Hand: wie ohne Auto-Backup – nach 30 Tagen mit Änderungen einmal beim Schließen fragen */ }).catch(() => undefined); }, [noetig]);
  useEffect(() => {
    const fragen = () => beimSchliessenFragen({ backupNoetig: stand.current.noetig, auto: auto.current, heuteNicht: backupHeuteNicht() });
    const anfang = (e: Event) => { if (fragen()) { e.preventDefault(); stand.current.onFrage(); } };
    window.addEventListener("familienakte:am-anfang", anfang);
    let weg: (() => void) | undefined;
    const fenster = (window as unknown as { __TAURI__?: { window?: { getCurrentWindow?: () => { onCloseRequested?: (h: (e: { preventDefault: () => void }) => void) => Promise<() => void> } } } }).__TAURI__?.window?.getCurrentWindow?.();
    void fenster?.onCloseRequested?.((e) => { if (fragen()) { e.preventDefault(); stand.current.onFrage(); } }).then((f) => { weg = f; }).catch(() => undefined);
    return () => { window.removeEventListener("familienakte:am-anfang", anfang); weg?.(); };
  }, []);
}
/** Nach „Nein, heute nicht“ beim Schließen: Windows-Fenster wirklich schließen. */
export function fensterSchliessen() { const f = (window as unknown as { __TAURI__?: { window?: { getCurrentWindow?: () => { destroy?: () => Promise<void> } } } }).__TAURI__?.window?.getCurrentWindow?.(); void f?.destroy?.().catch(() => undefined); }
export const istWindowsHuelle = () => typeof window !== "undefined" && "__TAURI__" in window;
