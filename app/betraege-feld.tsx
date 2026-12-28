/**
 * 2.28.145 (Klaus 26.12.2026: „da möchte ich den Betrag jetzt ändern“): Beträge einer Unterlage von Hand – Hauptbetrag und weitere mit ihrer Rolle ändern, dazulegen, entfernen;
 * der erkannte Text klappt darunter auf, ein Tipp auf einen Betrag im Text übernimmt ihn. Benutzt im Stift der Bibliothek, im Prüf-Fenster und an der Eingangszeile.
 * Gelesen wird mit dem gemeinsamen Betragsleser (lib/betraege.ts); gespeichert erst mit dem Formular darum herum.
 */
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Euro, Plus, X } from "lucide-react";
import { InfoPopover } from "./ui-controls";
import { BETRAEGE_MAX, BETRAG_ROLLEN, betraegeGleich, betragText, centAusText, rolleWort, type Betrag } from "../lib/betraege";
import { notizBetrag, vonHandMarkieren } from "../lib/betraege-nachrechnen";
import { textFunde } from "../lib/sortierkern/betraege";

export type BetragZeile = { key: string; rolle: string; text: string; haupt: boolean };
let naechste = 0;
const zahl = (cent: number) => (cent / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const zeileAus = (b: Betrag): BetragZeile => ({ key: `b${naechste++}`, rolle: b.rolle, text: zahl(b.cent), haupt: !!b.haupt });
/** Gespeicherte Beträge; alte Unterlagen haben nur „Betrag: …“ in der Notiz. */
export function betraegeVon(d: { betraege?: Betrag[] | null; notes?: string | null } | null | undefined): Betrag[] {
  if (d?.betraege?.length) return d.betraege;
  const c = notizBetrag(d?.notes); return c ? [{ rolle: "betrag", cent: c, haupt: true }] : [];
}
export const betragZeilen = (l: readonly Betrag[]) => l.map(zeileAus);
/** Zeilen → Beträge. Leere Zeilen zählen nicht; Unlesbares ist ein Fehler, nie ein geratener Betrag. */
export function betraegeAusZeilen(zeilen: readonly BetragZeile[]): { liste: Betrag[]; fehler: string | null } {
  const liste: Betrag[] = [];
  for (const z of zeilen) { if (!z.text.trim()) continue; const cent = centAusText(z.text); if (cent === null) return { liste: [], fehler: `Betrag „${z.text.trim().slice(0, 30)}“ bitte als Zahl mit Komma eintragen, z. B. 1.250,00.` }; liste.push({ rolle: z.rolle, cent, ...(z.haupt ? { haupt: true } : {}) }); }
  if (liste.length && !liste.some((b) => b.haupt)) liste[0].haupt = true;
  return { liste: [...liste.filter((b) => b.haupt), ...liste.filter((b) => !b.haupt)], fehler: null };
}
/** Was gespeichert wird: null = nichts geändert; sonst die Liste, Geändertes mit `quelle: "du"`. Wirft bei Unlesbarem. */
export function betraegeGeaendert(start: readonly Betrag[], zeilen: readonly BetragZeile[]): Betrag[] | null {
  const { liste, fehler } = betraegeAusZeilen(zeilen); if (fehler) throw new Error(fehler);
  return betraegeGleich(start, liste) ? null : vonHandMarkieren(start, liste);
}

export function BetraegeFeld({ zeilen, onZeilen, textLaden, knapp = false }: { /** zuerst nur ein Knopf (Eingangszeile: die Karte bleibt am Handy kurz) */ knapp?: boolean; zeilen: BetragZeile[]; onZeilen: (z: BetragZeile[]) => void; /** der erkannte Text der Unterlage */ textLaden?: () => Promise<string> | string }) {
  const [text, setText] = useState<string | null>(null), [auf, setAuf] = useState(false), [offen, setOffen] = useState(!knapp);
  const aktiv = useRef<string | null>(null), fokus = useRef<string | null>(null), kasten = useRef<HTMLFieldSetElement>(null);
  const setze = (key: string, mehr: Partial<BetragZeile>) => onZeilen(zeilen.map((z) => z.key === key ? { ...z, ...mehr } : mehr.haupt ? { ...z, haupt: false } : z));
  const dazu = (wert = "") => { const z = { key: `b${naechste++}`, rolle: zeilen.length ? "sonstiges" : "zu-zahlen", text: wert, haupt: !zeilen.length }; aktiv.current = z.key; onZeilen([...zeilen, z]);
    if (!wert) fokus.current = z.key; };
  // gleich beim Erscheinen, nicht erst danach: sonst fehlt beim schnellen Tippen die erste Ziffer
  useLayoutEffect(() => { const key = fokus.current; if (!key) return; const e = kasten.current?.querySelector<HTMLInputElement>(`[data-betrag-zeile="${key}"] input[data-betrag-wert]`); if (e) { fokus.current = null; e.focus(); } }, [zeilen]);
  const weg = (key: string) => { const rest = zeilen.filter((z) => z.key !== key); if (rest.length && !rest.some((z) => z.haupt)) rest[0] = { ...rest[0], haupt: true }; onZeilen(rest); };
  const zeigen = async () => { if (auf) { setAuf(false); return; } setAuf(true); if (text === null && textLaden) try { setText((await textLaden()) || ""); } catch { setText(""); } };
  const nehmen = (wert: string) => { const ziel = zeilen.find((z) => z.key === aktiv.current) || zeilen.find((z) => !z.text.trim()) || (zeilen.length === 1 ? zeilen[0] : null); if (ziel) setze(ziel.key, { text: wert }); else dazu(wert); };
  const funde = useMemo(() => auf && text ? textFunde(text).slice() : [], [auf, text]), imText = useMemo(() => new Set(funde.map((f) => f.cent)), [funde]);
  const fehlt = (z: BetragZeile) => { if (!auf || !text) return false; const c = centAusText(z.text); return c !== null && !imText.has(c); };
  const rollen = (r: string) => [...new Set([r, ...Object.keys(BETRAG_ROLLEN)])];
  const h = zeilen.find((z) => z.haupt), hc = h ? centAusText(h.text) : null;
  const kurz = h ? `${hc ? betragText({ rolle: h.rolle, cent: hc }) : h.text}${zeilen.length > 1 ? ` + ${zeilen.length - 1}` : ""}` : "Betrag";
  if (!offen) return <button type="button" className="button secondary symbol-handy" onClick={() => { setOffen(true); if (!zeilen.length) dazu(); }} title={h ? `Beträge ändern: ${kurz}` : "Betrag eintragen"} aria-label={h ? `Beträge ändern: ${kurz}` : "Betrag eintragen"} data-betraege-oeffnen><Euro size={15} aria-hidden="true"/><span className="knopf-wort">{kurz}</span></button>;
  return <fieldset className="betraege-feld" ref={kasten} data-betraege-feld>
    <legend><span>Beträge</span><InfoPopover label="Beträge erklären" text={"Der Punkt vorn markiert den Hauptbetrag. Er steht in der Liste und gilt für die Steuermappe als Vorschlag.\nWas du hier änderst, bleibt: Weder KI noch Datei-Organizer noch „Beträge nachrechnen“ überschreiben es."}/></legend>
    {zeilen.map((z) => <div key={z.key} className="betraege-zeile" data-betrag-zeile={z.key}>
      <label className="betraege-haupt" title="Hauptbetrag"><input type="radio" name={`haupt-${zeilen[0].key}`} checked={z.haupt} onChange={() => setze(z.key, { haupt: true })} aria-label={`Hauptbetrag: ${rolleWort(z.rolle)}`} data-betrag-haupt/></label>
      <select value={z.rolle} onChange={(e) => setze(z.key, { rolle: e.target.value })} aria-label="Wofür ist der Betrag?" data-betrag-rolle>{rollen(z.rolle).map((r) => <option key={r} value={r}>{rolleWort(r)}</option>)}</select>
      <input type="text" value={z.text} onChange={(e) => setze(z.key, { text: e.target.value })} onFocus={() => { aktiv.current = z.key; }} inputMode="decimal" maxLength={40} placeholder="0,00" aria-label="Betrag in Euro" title={fehlt(z) ? "Dieser Betrag steht so nicht im erkannten Text" : undefined} data-betrag-wert data-nicht-im-text={fehlt(z) || undefined}/>
      <button type="button" className="icon-button" onClick={() => weg(z.key)} aria-label={`Betrag ${z.text || rolleWort(z.rolle)} entfernen`} title="Betrag entfernen" data-betrag-weg><X size={16}/></button>
    </div>)}
    <span className="betraege-knoepfe">
      {zeilen.length < BETRAEGE_MAX && <button type="button" className="button secondary" onClick={() => dazu()} data-betrag-dazu><Plus size={15} aria-hidden="true"/> Betrag</button>}
      {textLaden && <button type="button" className="button secondary" aria-expanded={auf} onClick={() => void zeigen()} data-betraege-text-knopf>{auf ? "Text zuklappen" : "Erkannter Text"}</button>}
    </span>
    {auf && textLaden && (text === null ? <p className="fine-print" role="status">Text wird geholt …</p> : !text.trim() ? <p className="fine-print" data-betraege-kein-text>Zu dieser Unterlage gibt es noch keinen erkannten Text.</p>
      : <><p className="fine-print">Tipp auf einen Betrag im Text, er kommt in die gewählte Zeile.</p><div className="betraege-text" role="region" aria-label="Erkannter Text" data-betraege-text><MitBetraegen text={text} funde={funde} onNehmen={nehmen}/></div></>)}
  </fieldset>;
}
function MitBetraegen({ text, funde, onNehmen }: { text: string; funde: ReturnType<typeof textFunde>; onNehmen: (wert: string) => void }) {
  const jeZeile = useMemo(() => { const m = new Map<number, typeof funde>(); for (const f of funde) m.set(f.zeile, [...(m.get(f.zeile) || []), f]); return m; }, [funde]);
  return <>{text.replace(/\r/g, "").split("\n").map((z, i) => { let bis = 0; const teile: React.ReactNode[] = [];
    for (const f of jeZeile.get(i) || []) { if (f.index < bis) continue; teile.push(z.slice(bis, f.index), <button key={f.index} type="button" onClick={() => onNehmen(zahl(f.cent))} title={f.sicher ? `${zahl(f.cent)} € übernehmen` : `Schwer zu lesen: ${f.grund || "bitte vergleichen"}`} data-betrag-im-text={f.cent} data-unsicher={f.sicher ? undefined : ""}>{z.slice(f.index, f.ende)}</button>); bis = f.ende; }
    return <div key={i}>{teile}{z.slice(bis) || (teile.length ? "" : " ")}</div>; })}</>;
}
