/**
 * 2.28.169 (Klaus, Gerätetest mit 175 alten Vorgängen): die Liste der Vorgänge mit Mehrfachauswahl. Eine Leiste (dieselbe wie in Eingang und Bibliothek) steht über der Liste
 * und bleibt beim Rollen unter dem Pfad stehen, solange etwas gewählt ist – unten lägen dort ✦ und die Meldung mit „Rückgängig“. Ziehen über die Haken-Spalte (Maus oder Finger)
 * wählt mehrere, am Rand rollt es mit; überall sonst rollt die Seite wie immer. Umschalt+Klick wählt den Bereich, die Leertaste den einen Haken.
 * Die Auswahl liegt hier und nicht in der Seite: beim Ziehen zeichnet sich so nur die Liste neu, nicht das ganze Cockpit.
 */
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ChevronRight, Eye, EyeOff } from "lucide-react";
import type { CockpitCaseItem } from "../lib/family-cockpit";
import { erledigtText, zusammenText } from "../lib/vorgang-texte";
import type { vorgangAuge } from "../lib/vorgang";
import { AuswahlLeiste } from "./auswahl-leiste";
import { datumFormat } from "../lib/datum-format";
import { fmtDate } from "./portal-format";
import { WeitereAnzeigen } from "./seiten";
import { InfoPopover } from "./ui-controls";

type Auge = ReturnType<typeof vorgangAuge>;
const alt = (name: "__vgZiehenAlt" | "__vgLeisteAlt") => !!(globalThis as Record<string, unknown>)[name]; /* nur Gegenprobe */
export const vorgangStatusWort = (s: string) => /^(aktiv|offen)$/i.test(s) ? "" : `${({ in_bearbeitung: "in Bearbeitung", wartet_auf_antwort: "wartet auf Antwort" } as Record<string, string>)[s] || s} · `;
const zuletzt = (iso: string) => datumFormat("de-DE").format(new Date(iso));

const Zeile = memo(function Zeile({ item, an, auge, onHaken, onOeffnen, onAuge }: { item: CockpitCaseItem; an: boolean; auge: Auge | null; onHaken: (id: string, an: boolean, bereich: boolean) => void; onOeffnen: (item: CockpitCaseItem) => void; onAuge: (id: string) => void }) {
  return <div className={`vg-zeile${an ? " gewaehlt" : ""}`} data-vorgang-zeile={item.id}>
    {/* die ganze Spalte ist Tippfläche und Ziehfläche */}
    {!item.sensitive && <label className="vg-haken-spalte" data-vorgang-spalte={item.id}><input type="checkbox" className="vg-haken" checked={an} onChange={(e) => onHaken(item.id, e.target.checked, !!(e.nativeEvent as MouseEvent).shiftKey)} aria-label={`„${item.title}“ wählen`} data-vorgang-haken={item.id}/></label>}
    <button onClick={() => onOeffnen(item)} data-cockpit-eintrag={item.id}><span><strong className="flach-e">{item.title}</strong><small className="flach-e">{item.nextTask ? `Nächste Aufgabe: ${item.nextTask.title}` : item.nextDeadline ? `Nächste Frist: ${item.nextDeadline.title}` : `${vorgangStatusWort(item.status)}zuletzt ${zuletzt(item.updatedAt)}`}</small></span><ChevronRight/></button>
    {!item.sensitive && <button type="button" className="icon-button vg-auge-knopf" aria-expanded={!!auge} onClick={() => onAuge(item.id)} aria-label={`„${item.title}“ kurz ansehen`} title="Kurz ansehen" data-vorgang-auge={item.id}>{auge ? <EyeOff size={16}/> : <Eye size={16}/>}</button>}
    {auge && <div className="vg-auge" data-vorgang-auge-inhalt={item.id}><small className="flach-e">{vorgangStatusWort(item.status)}zuletzt {zuletzt(item.updatedAt)}</small><small className="flach-e">Absender: {auge.absender.join(", ") || "–"}</small><small className="flach-e">Zeichen: {auge.aktenzeichen.join(", ") || "–"}</small><small className="flach-e">Nächste Frist: {auge.naechsteFrist ? `${auge.naechsteFrist.titel}${auge.naechsteFrist.datum ? ` · ${fmtDate(auge.naechsteFrist.datum)}` : ""}` : "–"}</small><small className="flach-e" data-vorgang-auge-zahl>{auge.unterlagen} {auge.unterlagen === 1 ? "Unterlage" : "Unterlagen"} · {auge.mails} {auge.mails === 1 ? "Mail" : "Mails"}</small></div>}
  </div>;
});

/** Ziehen über die Haken-Spalte: `reihe` = wählbare Einträge in der gezeigten Reihenfolge. Gerechnet wird höchstens einmal je Bild, auch das Mitrollen am Rand. */
function useHakenZiehen(reihe: string[], wahl: Set<string>, setzen: (w: Set<string>) => void, anfang: (id: string) => void) {
  const liste = useRef<HTMLDivElement>(null), stand = useRef({ reihe, wahl, setzen, anfang }), ende = useRef<(() => void) | null>(null), gezogen = useRef(0);
  useLayoutEffect(() => { stand.current = { reihe, wahl, setzen, anfang }; });
  useEffect(() => () => ende.current?.(), []);
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    gezogen.current = 0;
    const spalte = (e.target as HTMLElement).closest<HTMLElement>("[data-vorgang-spalte]");
    if (!spalte || e.button !== 0 || e.shiftKey || !e.isPrimary || alt("__vgZiehenAlt")) return;
    ende.current?.();
    const ab = spalte.dataset.vorgangSpalte!, feld = spalte, pid = e.pointerId, y0 = e.clientY, basis = new Set(stand.current.wahl), an = !basis.has(ab);
    let y = y0, aktiv = false, zuletztBis = "", bild = 0, zeit = 0;
    const takt = (jetzt: number) => {
      bild = requestAnimationFrame(takt);
      const box = liste.current; if (!box) return;
      // Mitrollen: oben beginnt der Rand unter der stehenden Leiste, unten über dem Fensterrand; je näher, desto schneller (höchstens etwa 900 px je Sekunde)
      const oben = (box.parentElement?.querySelector(".vg-leiste")?.getBoundingClientRect().bottom ?? 0), rand = 56, tief = y < oben + rand ? (y - oben - rand) / rand : y > innerHeight - rand ? (y - innerHeight + rand) / rand : 0;
      if (tief) window.scrollBy({ top: Math.max(-1, Math.min(1, tief)) * 0.9 * Math.min(40, jetzt - (zeit || jetzt)), behavior: "instant" as ScrollBehavior });
      zeit = jetzt;
      const { reihe: r } = stand.current, zeilen = [...box.querySelectorAll<HTMLElement>("[data-vorgang-zeile]")].filter((z) => z.querySelector("[data-vorgang-spalte]"));
      let bis = zeilen[0]?.dataset.vorgangZeile || ab; for (const z of zeilen) { if (z.getBoundingClientRect().top <= y) bis = z.dataset.vorgangZeile!; else break; }
      if (bis === zuletztBis) return; zuletztBis = bis;
      const i = r.indexOf(ab), j = r.indexOf(bis); if (i < 0 || j < 0) return;
      // wie im Mail-Programm: zurückziehen nimmt das Überstrichene wieder heraus
      const w = new Set(basis); for (const id of r.slice(Math.min(i, j), Math.max(i, j) + 1)) { if (an) w.add(id); else w.delete(id); }
      stand.current.setzen(w);
    };
    const bewegt = (ev: PointerEvent) => { if (ev.pointerId !== pid) return; y = ev.clientY; if (aktiv || Math.abs(y - y0) < 6) return; aktiv = true; try { feld.setPointerCapture(pid); } catch { /* Zeiger schon weg */ } stand.current.anfang(ab); bild = requestAnimationFrame(takt); };
    const fertig = (ev?: PointerEvent) => { if (ev && ev.pointerId !== pid) return; cancelAnimationFrame(bild); window.removeEventListener("pointermove", bewegt); window.removeEventListener("pointerup", fertig); window.removeEventListener("pointercancel", fertig); if (aktiv) gezogen.current = performance.now(); ende.current = null; };
    window.addEventListener("pointermove", bewegt); window.addEventListener("pointerup", fertig); window.addEventListener("pointercancel", fertig); ende.current = () => fertig();
  };
  // Der Klick, der auf das Ziehen folgt, stellte den ersten Haken wieder um. Die Leertaste (detail 0) gilt immer.
  const onClickCapture = (e: React.MouseEvent) => { if (gezogen.current && e.detail > 0 && performance.now() - gezogen.current < 400) { e.preventDefault(); e.stopPropagation(); } gezogen.current = 0; };
  /** Umschalt+Klick markierte sonst den Text dazwischen */
  const onMouseDown = (e: React.MouseEvent) => { if (e.shiftKey && (e.target as HTMLElement).closest("[data-vorgang-spalte]")) e.preventDefault(); };
  return { ref: liste, onPointerDown, onMouseDown, onClickCapture };
}

export type VorgaengeVorwahl = { ids: string[]; n: number } | null;
export const VorgaengeListe = memo(function VorgaengeListe({ faelle, gezeigt, onMehr, augeVon, onOeffnen, onErledigen, onZusammenAnsehen, onZusammenfuehren, vorwahl }: {
  /** alle Vorgänge des gezeigten Filters */ faelle: CockpitCaseItem[]; gezeigt: number; onMehr: () => void; augeVon: (id: string) => Auge; onOeffnen: (item: CockpitCaseItem) => void;
  /** true = geschrieben, die Auswahl wird leer */ onErledigen?: (ids: string[]) => Promise<boolean>; onZusammenAnsehen: (ids: string[]) => void; onZusammenfuehren?: (ziel: string, quellen: string[]) => Promise<boolean>;
  /** „Zusammenführen …“ unter „Zusammen ansehen“: diese wählen und nach dem bleibenden fragen */ vorwahl: VorgaengeVorwahl;
}) {
  const [roh, setRoh] = useState<Set<string>>(() => new Set()), [ziel, setZiel] = useState<string | null>(null), [auge, setAuge] = useState<string | null>(null), [laeuft, setLaeuft] = useState(false), [eng, setEng] = useState(false), anker = useRef<string | null>(null), rahmen = useRef<HTMLDivElement>(null);
  const waehlbar = useMemo(() => faelle.filter((f) => !f.sensitive).map((f) => f.id), [faelle]), sichtbar = useMemo(() => faelle.slice(0, gezeigt), [faelle, gezeigt]), reihe = useMemo(() => sichtbar.filter((f) => !f.sensitive).map((f) => f.id), [sichtbar]);
  // nur, was es hier noch gibt: nach „Erledigt“, Zusammenführen, Abgleich oder einem anderen Filter zählt Verschwundenes nicht mehr mit
  const gewaehlt = useMemo(() => waehlbar.filter((id) => roh.has(id)), [waehlbar, roh]), wahl = useMemo(() => new Set(gewaehlt), [gewaehlt]);
  const bleibt = ziel && wahl.has(ziel) && gewaehlt.length >= 2 ? ziel : null, name = (id: string) => faelle.find((f) => f.id === id)?.title || id;
  useEffect(() => { if (!vorwahl) return; setRoh(new Set(vorwahl.ids)); setZiel(vorwahl.ids[0] || null); }, [vorwahl]);
  // Die Leiste steht unter dem Kopf UND dem Pfad, der darunter stehen bleibt; dessen Höhe hängt von Schriftgröße und Zeilen ab.
  // Sie bleibt immer EINE Reihe (neben den Objektakten ist die Spalte schmal): eine zweite schöbe die Liste unter dem ziehenden Finger weg.
  useLayoutEffect(() => { const pfad = document.querySelector<HTMLElement>(".breadcrumb"), el = rahmen.current; if (!pfad || !el || typeof ResizeObserver === "undefined") return; const messen = () => { el.style.setProperty("--vg-pfad", `${Math.round(pfad.getBoundingClientRect().height)}px`); setEng(el.clientWidth < 620); }; const o = new ResizeObserver(messen); o.observe(pfad); o.observe(el); messen(); return () => o.disconnect(); }, []);
  const standJetzt = useRef({ reihe, wahl }); useLayoutEffect(() => { standJetzt.current = { reihe, wahl }; });
  const onHaken = useCallback((id: string, an: boolean, bereich: boolean) => {
    const { reihe: r, wahl: w0 } = standJetzt.current, w = new Set(w0), i = bereich && anker.current ? r.indexOf(anker.current) : -1, j = r.indexOf(id);
    for (const x of i >= 0 && j >= 0 ? r.slice(Math.min(i, j), Math.max(i, j) + 1) : [id]) { if (an) w.add(x); else w.delete(x); }
    anker.current = id; setRoh(w);
  }, []);
  const ziehen = useHakenZiehen(reihe, wahl, setRoh, (id) => { anker.current = id; });
  const onAuge = useCallback((id: string) => setAuge((a) => a === id ? null : id), []);
  const leeren = () => { setRoh(new Set()); setZiel(null); anker.current = null; };
  const tun = async (was: () => Promise<boolean | undefined>) => { if (laeuft) return; setLaeuft(true); try { if (await was()) leeren(); } finally { setLaeuft(false); } };
  const n = gewaehlt.length;
  return <div ref={rahmen}>
    <div className={`vg-leiste${n && !alt("__vgLeisteAlt") ? " fest" : ""}`} {...(n >= 2 ? { "data-vorgang-auswahl": n } : {})} data-vorgang-leiste={n}>
      <AuswahlLeiste name="Vorgänge" alleWort="Alle anhaken" eng={eng} gesamt={waehlbar.length} gewaehlt={n} onAlle={(alle) => { if (alle) setRoh(new Set(waehlbar)); else leeren(); }} hinweis={`Erledigt: ${erledigtText(Math.max(1, n))}\n${n >= 2 ? `Zusammenführen: ${zusammenText("…")}\n` : ""}Mehrere wählen: mit Finger oder Maus über die Kästchen ziehen.`} aktionen={[
        ...(onErledigen ? [{ key: "erledigt", label: "Erledigt", haupt: true, disabled: laeuft, title: erledigtText(Math.max(1, n)), data: { "data-vorgaenge-erledigt": "" }, onClick: () => void tun(() => onErledigen(gewaehlt)) }] : []),
        ...(n >= 2 ? [{ key: "zusammen-ansehen", label: "Zusammen ansehen", data: { "data-vorgang-zusammen-ansehen": "" }, onClick: () => onZusammenAnsehen(gewaehlt) }] : []),
        ...(n >= 2 && onZusammenfuehren ? [{ key: "zusammenfuehren", label: "Zusammenführen …", disabled: laeuft, data: { "data-vorgang-zusammenfuehren": "" }, onClick: () => setZiel(gewaehlt[0]) }] : []),
      ]}/>
      {bleibt && onZusammenfuehren && <div className="vg-auswahl" data-vorgang-ziel><label className="flach-e"><span>Bleibt:</span> <select value={bleibt} onChange={(e) => setZiel(e.target.value)} data-vorgang-ziel-wahl>{gewaehlt.map((id) => <option key={id} value={id}>{name(id)}</option>)}</select></label><button type="button" className="button primary compact-button" aria-busy={laeuft || undefined} onClick={() => laeuft ? undefined : void tun(() => onZusammenfuehren(bleibt, gewaehlt.filter((x) => x !== bleibt)))} data-vorgang-zusammenfuehren-los>Zusammenführen</button><InfoPopover label="Zusammenführen erklären" text={zusammenText(name(bleibt))}/></div>}
    </div>
    <div className="cockpit-case-list" {...ziehen} data-vorgaenge-liste>{sichtbar.map((item) => <Zeile key={item.id} item={item} an={wahl.has(item.id)} auge={auge === item.id ? augeVon(item.id) : null} onHaken={onHaken} onOeffnen={onOeffnen} onAuge={onAuge}/>)}</div>
    <WeitereAnzeigen gezeigt={gezeigt} gesamt={faelle.length} onMehr={onMehr}/>
  </div>;
});
