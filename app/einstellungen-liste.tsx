/** Einstellungen als EINE Liste (2.28.136 Stufe 3, HS5; Vorbild Workflow PDF Pro native/native-einstellungen.js, dort aus der Akte entstanden):
 *  je Zeile Symbol · Titel · kurzer Zustand rechts, ein Tipp klappt den Abschnitt auf, es ist immer nur einer offen (gemerkt). Die Karten darin sind
 *  unverändert. <details>, weil der gemeinsame Sprungweg (app/sprung.ts) sie von selbst öffnet: jedes „… einrichten“ landet weiter an seiner Stelle. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { stufenName } from "../lib/sprachkern/spracherkennung.mjs";
import { EREIGNIS, wahl, windowsSapi } from "./spracherkennung";
import { genauAusgefallen, leserWahl } from "./lesekern";
import { useMaskeProfile } from "./maske-profil-speicher";
import { proTresor, proTresorVerfuegbar, type ProTresorZustand } from "./pro-tresor";
import { activeMeaningModel } from "./private-meaning-index";
import { aufbauAbonnieren } from "./bedeutung-aufbau";
import { getVaultSummary } from "./local-vault";

/** Merker: Kennung des offenen Abschnitts. „alle“ setzen nur die Proben (tests/ui/_harness.mjs). */
export const EINST_OFFEN = "familienakte-einst-offen-v1";
const merker = () => { try { return localStorage.getItem(EINST_OFFEN) || ""; } catch { return ""; } };
/** gut = erledigt (grün ✓), sonst eine schlichte Angabe. Grün nie für etwas Unerledigtes. */
export type Zustand = { text: string; gut?: boolean } | null;

export function EinstAbschnitt({ id, titel, symbol, zustand = null, children, ...marken }: { id: string; titel: string; symbol: ReactNode; zustand?: Zustand; children: ReactNode; [marke: `data-${string}`]: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [offenAnfangs] = useState(() => [id, "alle"].includes(merker())), stand = useRef(offenAnfangs);
  const umgeschaltet = () => {
    const d = ref.current; if (!d || d.open === stand.current) return; // <details open> meldet sich auch beim Zeichnen: das ist kein Tipp und schlösse den Abschnitt, zu dem gerade gesprungen wird
    stand.current = d.open; if (merker() === "alle") return;
    if (!d.open) { if (merker() === id) try { localStorage.removeItem(EINST_OFFEN); } catch { /* nur Komfort */ } return; }
    try { localStorage.setItem(EINST_OFFEN, id); } catch { /* nur Komfort */ }
    d.parentElement?.querySelectorAll<HTMLDetailsElement>(":scope > details[data-einst]").forEach((x) => { if (x !== d) x.open = false; });
    // Klappt darüber etwas zu, rutscht der Abschnitt hoch: seine Zeile bleibt im Bild.
    requestAnimationFrame(() => { const r = d.getBoundingClientRect(); if (r.top < 60) window.scrollBy({ top: r.top - 100, behavior: "instant" as ScrollBehavior }); });
  };
  return <details ref={ref} className="einst" data-einst={id} open={offenAnfangs} onToggle={umgeschaltet} {...marken}>
    <summary className="einst-zeile"><span className="einst-symbol" aria-hidden="true">{symbol}</span><h2>{titel}</h2>
      {zustand && <span className={`einst-zustand${zustand.gut ? " gut" : ""}`} data-einst-zustand data-stand={zustand.gut ? "gruen" : undefined} title={zustand.text}>{zustand.gut ? "✓ " : ""}{zustand.text}</span>}
      <ChevronRight className="einst-pfeil" size={16} aria-hidden="true"/></summary>
    <div className="einst-rumpf">{children}</div>
  </details>;
}

function useEreignis(namen: string[]) { const [, neu] = useState(0); useEffect(() => { const f = () => neu((n) => n + 1); namen.forEach((n) => window.addEventListener(n, f)); return () => namen.forEach((n) => window.removeEventListener(n, f)); }, []); }

export function useSpracheZustand(): Zustand { useEreignis([EREIGNIS]); const w = wahl(); return { text: w.weg === "geraet" ? `Auf dem Gerät · ${stufenName(w.stufe)}` : windowsSapi() ? "Windows" : "Google" }; }
export function useTexterkennungZustand(): Zustand { useEreignis(["familienakte:texterkennung"]); return { text: leserWahl() !== "genau" ? "Schnell" : genauAusgefallen() ? "Genau · zurzeit Schnell" : "Genau" }; }
export function useMaskeZustand(basic: boolean): Zustand {
  const s = useMaskeProfile(basic), n = s.eigene?.eintraege.length || 0;
  return s.ort === "laedt" ? null : { text: s.ort === "basic" ? "nur in Pro" : s.ort === "demo" ? "in der Demo aus" : s.ort === "gesperrt" ? "Tresor gesperrt" : n ? `${n} ${n === 1 ? "Profil" : "Profile"}` : "keine" };
}
export function useProAppsZustand(): Zustand {
  const da = proTresorVerfuegbar(), [s, setS] = useState<ProTresorZustand | null>(null);
  useEffect(() => { if (!da) return; let lebt = true; const lesen = () => { void proTresor.zustand().then((x) => { if (lebt) setS(x); }).catch(() => { if (lebt) setS({ status: "nicht_erreichbar" }); }); }; lesen(); window.addEventListener("familienakte:pro-tresor", lesen); return () => { lebt = false; window.removeEventListener("familienakte:pro-tresor", lesen); }; }, [da]);
  if (!da) return { text: "nur in der App" };
  return s && (s.status === "offen" ? { text: "Tresor verbunden", gut: true } : { text: { gesperrt: "Tresor gesperrt", nicht_erreichbar: "Tresor nicht erreichbar", getrennt: "kein Pro-Tresor" }[s.status] });
}
export function useBedeutungZustand(handle: FileSystemDirectoryHandle | null): Zustand {
  const [z, setZ] = useState<Zustand>(null);
  useEffect(() => {
    let lebt = true, lief = false;
    const lesen = async () => { try { const m = handle && await activeMeaningModel((await getVaultSummary(handle)).vaultId); if (lebt) setZ(m ? { text: "Suchindex", gut: true } : { text: "nicht eingerichtet" }); } catch { if (lebt) setZ(null); } };
    const weg = aufbauAbonnieren((s) => { if (s.laeuft) { lief = true; setZ({ text: "wird aufgebaut" }); } else if (lief) { lief = false; void lesen(); } }); void lesen();
    const h = () => { void lesen(); }; window.addEventListener("familienakte:bedeutung-index", h);
    return () => { lebt = false; weg(); window.removeEventListener("familienakte:bedeutung-index", h); };
  }, [handle]);
  return z;
}
