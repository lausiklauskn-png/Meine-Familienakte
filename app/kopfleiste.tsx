import { ChevronDown, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { KOPF_ZUG, ordnenEinrichten, type KopfZug } from "./ordnen";

/**
 * Kopfleiste selbst einrichten (Plan Punkt 10; Entwurf docs/vorschau/kopfleiste-2026-12-03.html, Klaus 02.12.2026: „abgesegnet“).
 * Oben, was man oft braucht; alles andere hinter ⋯. Lange drücken und ziehen: in der Leiste verschieben, aus ⋯ nach oben holen, nach unten
 * ins Menü zurück; Kästen der Startseite lassen sich ebenfalls nach oben ziehen und bleiben dort liegen. Was nicht in die Breite passt,
 * steht vorn im Menü auf grauem Feld (= aktiviert). Das Menü öffnet ein Pfeil (Klaus 02.12.: „⋯“ sah am Handy aus wie das Menü der Navigation). Je Gerät gemerkt; „Leiste zurücksetzen“ erst nach einer eigenen Änderung. Farben (Klaus 02.12.): nicht
 * bunt – in der Leiste alle gleich wie bisher, im Menü grau; nur ein eingeschalteter Zustand behält seine Farbe.
 */
export type KopfEintrag = { id: string; wort: string; knoten: ReactNode; nurMenue?: boolean };
const MERKER = "familienakte-kopfleiste-v1";
/** Kästen der Startseite → Eintrag der Leiste. */
const AUS_KASTEN: Record<string, string> = { kal: "fristen", mail: "post", eingang: "eingang", unt: "unterlagen" };

/** Neu dazugekommene Knöpfe, die ab Werk oben stehen: wer die Leiste schon selbst eingerichtet hat, bekommt sie EINMAL hinten dazu (Klaus 29.12.2026: Portemonnaie „oben in der Menüleiste“).
 *  Zieht man sie ins Menü, bleiben sie dort – jede eigene Änderung merkt sich `neu`. */
const NEU = ["portemonnaie"];
const lesen = (): string[] | null => { try { const v = JSON.parse(localStorage.getItem(MERKER) || "null"); if (!v || !Array.isArray(v.reihe)) return null; const r = v.reihe.map(String) as string[]; return [...r, ...NEU.filter((id) => !r.includes(id) && !(Array.isArray(v.neu) && v.neu.includes(id)))]; } catch { return null; } };
const schreiben = (r: string[] | null) => { try { if (r) localStorage.setItem(MERKER, JSON.stringify({ reihe: r, neu: NEU })); else localStorage.removeItem(MERKER); } catch { /* gilt bis zum Neuladen */ } };

export function Kopfleiste({ eintraege, abWerk, fest, schmal, meldung }: { eintraege: KopfEintrag[]; abWerk: string[]; /** Bleibt immer in der Leiste (vor ⋯). */ fest?: ReactNode; /** Video-Kamera fürs Menü: am schmalen Handy geht „Ablegen“ oben vor, dann steht die Kamera hier. */ schmal?: ReactNode; meldung?: (text: string) => void }) {
  const bekannt = new Map(eintraege.map((e) => [e.id, e]));
  const [eigen, setEigen] = useState<string[] | null>(lesen);
  const reihe = (eigen || abWerk).filter((id) => bekannt.has(id) && !bekannt.get(id)!.nurMenue);
  const [offen, setOffen] = useState(false);
  const [ueber, setUeber] = useState<string[]>([]);
  const [kameraUnten, setKameraUnten] = useState(false);
  const [messen, setMessen] = useState(0);
  const leiste = useRef<HTMLDivElement>(null);
  const setzen = (r: string[] | null) => { setEigen(r); schreiben(r); setUeber([]); setKameraUnten(false); setMessen((n) => n + 1); };

  useEffect(() => { ordnenEinrichten(); }, []);
  // Ziehen (app/ordnen.ts): Leiste ↔ Menü, Kasten der Startseite → Leiste.
  useEffect(() => {
    const zug = (ev: Event) => { const { art, key, nach, vor } = (ev as CustomEvent<KopfZug>).detail; const id = art === "ak" ? AUS_KASTEN[key] : key; const e = bekannt.get(id); if (!e || e.nurMenue) return;
      const r = reihe.filter((x) => x !== id);
      if (nach === "kopf") { let i = vor ? r.indexOf(vor.key) : -1; if (i < 0) i = r.length; else if (vor!.nachher) i++; r.splice(i, 0, id); meldung?.(`„${e.wort}“ liegt jetzt oben in der Leiste.`); }
      else meldung?.(`„${e.wort}“ ist wieder im Menü ⋯.`);
      setzen(r); };
    window.addEventListener(KOPF_ZUG, zug); return () => window.removeEventListener(KOPF_ZUG, zug); });
  // Menü schließen: daneben tippen oder Esc (nicht während eines Zugs).
  useEffect(() => { if (!offen) return;
    const daneben = (e: PointerEvent) => { if (!document.body.classList.contains("ordnet") && !(e.target as Element | null)?.closest?.(".header-actions, .modal-backdrop, .modal, [role=dialog]")) setOffen(false); };
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") setOffen(false); };
    document.addEventListener("pointerdown", daneben); document.addEventListener("keydown", taste);
    return () => { document.removeEventListener("pointerdown", daneben); document.removeEventListener("keydown", taste); }; }, [offen]);
  // Passt die Leiste nicht in die Breite: die hintersten Knöpfe stehen vorn im Menü.
  useEffect(() => { let t = 0; const neu = () => { window.clearTimeout(t); t = window.setTimeout(() => { setUeber([]); setKameraUnten(false); setMessen((n) => n + 1); }, 150); }; window.addEventListener("resize", neu); return () => { window.removeEventListener("resize", neu); window.clearTimeout(t); }; }, []);
  useLayoutEffect(() => {
    const l = leiste.current, kopf = l?.parentElement; if (!l || !kopf || ueber.length) return;
    // Name und Versionszeile müssen ganz sichtbar bleiben (Tipp auf die Version = Update): ihre volle Breite zählt, nicht die gestauchte.
    const andere = [...kopf.children].filter((c) => c !== l).reduce((s, c) => s + Math.max((c as HTMLElement).offsetWidth, (c as HTMLElement).scrollWidth), 0);
    const platz = kopf.clientWidth - andere - 28;
    const knoepfe = [...l.querySelectorAll<HTMLElement>(".kl-reihe > .kl-k[data-kl-oben]")];
    const weg: string[] = []; const breite = () => l.scrollWidth;
    // Handy (bis 600 px, Klaus 02.12.): höchstens drei Knöpfe oben.
    const hoechstens = window.matchMedia("(max-width: 600px)").matches ? 3 : Infinity;
    const name = kopf.querySelector<HTMLElement>(".site-brand strong"); const gestaucht = () => !!name && name.scrollWidth > name.clientWidth + 1;
    for (let i = knoepfe.length - 1; i >= hoechstens; i--) { knoepfe[i].style.display = "none"; weg.unshift(knoepfe[i].dataset.klId!); }
    // Am Handy macht erst die Video-Kamera Platz (steht dann im Menü), dann die Knöpfe: „Ablegen“ war sonst bei 360 px weg.
    const kamera = l.querySelector<HTMLElement>(":scope > .video-kamera"); const kameraWeg = hoechstens < Infinity && !!kamera && !!kamera.offsetWidth && (breite() > platz || gestaucht()); if (kameraWeg) kamera.style.display = "none";
    for (let i = Math.min(knoepfe.length, hoechstens) - 1; i >= 0 && (breite() > platz || gestaucht()); i--) { knoepfe[i].style.display = "none"; weg.unshift(knoepfe[i].dataset.klId!); }
    knoepfe.forEach((k) => { k.style.display = ""; });
    if (kamera) kamera.style.display = "";
    if (kameraWeg) setKameraUnten(true);
    if (weg.length) setUeber(weg);
  }, [messen, eigen]); // eslint-disable-line react-hooks/exhaustive-deps

  const oben = reihe.filter((id) => !ueber.includes(id));
  const menue = [...ueber, ...eintraege.map((e) => e.id).filter((id) => !reihe.includes(id))];
  const knopf = (id: string, ort: "oben" | "menue") => { const e = bekannt.get(id)!; const zieh = !e.nurMenue;
    return <span key={id} className={`kl-k${ort === "menue" && ueber.includes(id) ? " kl-ueber" : ""}`} data-kl-id={id} {...(ort === "oben" ? { "data-kl-oben": "" } : {})} {...(zieh ? { "data-zieh": id } : {})} title={ort === "menue" && ueber.includes(id) ? "Passt oben gerade nicht hin" : undefined}>{e.knoten}</span>; };
  return <div className="header-actions kopfleiste" ref={leiste} data-kopf-leiste={offen ? "auf" : "zu"} data-kamera-unten={kameraUnten ? "" : undefined}>
    <div className="kl-reihe" data-zieh-gruppe="kopf" aria-label="Kopfleiste">{oben.map((id) => knopf(id, "oben"))}</div>
    {fest}
    <button type="button" className="icon-button kl-mehr" onClick={() => setOffen((x) => !x)} aria-expanded={offen} aria-label="Weitere Knöpfe" title="Weitere Knöpfe – lange drücken und nach oben ziehen" data-kopf-auf><ChevronDown size={18} className="kl-pfeil"/></button>
    {offen && <div className="kl-menue" role="menu" aria-label="Weitere Knöpfe" data-kl-menue>
      <div className="kl-menue-kopf"><small>Lange drücken und nach oben ziehen</small>{kameraUnten && schmal}<button type="button" className="icon-button" onClick={() => setOffen(false)} aria-label="Schließen" data-kopf-zu><X size={16}/></button></div>
      <div className="kl-menue-liste" data-zieh-gruppe="kopfmenue">{menue.map((id) => knopf(id, "menue"))}</div>
      {eigen && <button type="button" className="text-link kl-zurueck" onClick={() => { setzen(null); meldung?.("Die Leiste steht wieder wie ab Werk."); }} data-kl-zuruecksetzen>Leiste zurücksetzen</button>}
    </div>}
  </div>;
}

/** Ein einfacher Knopf für die Leiste (Zeichen + Wort darunter). */
export function KopfKnopf({ icon, wort, titel, onClick, ...rest }: { icon: ReactNode; wort: string; titel: string; onClick: () => void } & Record<`data-${string}`, string | boolean>) {
  return <button type="button" className="icon-button kl-knopf" onClick={onClick} title={titel} aria-label={titel} {...rest}>{icon}<span className="kopf-wort" aria-hidden="true">{wort}</span></button>;
}
