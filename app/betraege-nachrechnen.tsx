/**
 * 2.28.145: „Beträge nachrechnen“ – alle Unterlagen gegen ihren gespeicherten erkannten Text (Regeln: lib/betraege-nachrechnen.ts). Rechnet in kleinen Stücken, damit die App
 * auch bei 600 Unterlagen weiter reagiert. Zwei Wege, dieselbe Zeile: einmal nach dem Update von selbst (nur, wenn es etwas zu berichtigen gibt) und jederzeit über
 * Bibliothek › Filter › „Beträge nachrechnen“. Geändert wird nur Angehaktes nach „Übernehmen“, danach „Rückgängig“.
 */
import { useEffect, useRef, useState } from "react";
import { ChevronRight, X } from "lucide-react";
import { SammelZeile } from "./sammel-zeile";
import { dokumentBetraegeText, dokumenteBetraegeNachrechnen, dokumenteBetraegeZurueck, readLocalVaultData } from "./local-vault";
import { dokumentTitel } from "../lib/claude-akte";
import { workspaceStorage } from "../lib/demo-workspace";
import { ebenGetippt } from "../lib/arbeit";
import { euro, rolleWort } from "../lib/betraege";
import { betraegeVonHand, braucheVollenText, unterlagePruefen, type BetragVorschlag, type PruefUnterlage } from "../lib/betraege-nachrechnen";

const MERKER = "familienakte-betraege-nachgerechnet-v1";
export const nachrechnenErledigt = () => { try { return workspaceStorage.getItem(MERKER) === "1"; } catch { return true; } };
const erledigt = () => { try { workspaceStorage.setItem(MERKER, "1"); } catch { /* dann fragt sie beim nächsten Öffnen noch einmal */ } };
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Prüft alle Unterlagen; höchstens 8 ms am Stück. `nebenbei`: wartet, solange der Nutzer tippt. Rückgabe null = abgebrochen. */
export async function betraegePruefen(handle: FileSystemDirectoryHandle, o: { abbruch?: () => boolean; nebenbei?: boolean; fortschritt?: (n: number, gesamt: number) => void } = {}): Promise<{ liste: BetragVorschlag[]; geprueft: number } | null> {
  const data = await readLocalVaultData(handle), hand = betraegeVonHand(data.auditLog), docs = data.documents.filter((d) => !d.aussortiert), liste: BetragVorschlag[] = [];
  let seit = performance.now(), geprueft = 0, gesagt = 0;
  for (const [i, d] of docs.entries()) {
    if (o.abbruch?.()) return null;
    if (performance.now() - seit > 8) { if (performance.now() - gesagt > 200) { o.fortschritt?.(i, docs.length); gesagt = performance.now(); } do { await pause(o.nebenbei && ebenGetippt() ? 250 : 0); if (o.abbruch?.()) return null; } while (o.nebenbei && ebenGetippt()); seit = performance.now(); }
    const u: PruefUnterlage = { id: d.id, titel: dokumentTitel(d), notes: d.notes, betraege: d.betraege, text: d.textAuszug, steuer: d.steuer, vonHand: hand.has(d.id) };
    if (d.volltext && braucheVollenText(u)) u.text = await dokumentBetraegeText(handle, d);
    if (u.text) geprueft++;
    liste.push(...unterlagePruefen(u));
  }
  return { liste, geprueft };
}

type Eintrag = { id: string; titel: string; ab?: boolean; nurHinweis?: boolean; v: BetragVorschlag };
const eintrag = (v: BetragVorschlag): Eintrag => ({ id: v.schluessel, titel: v.titel, ab: !v.sicher, ...(v.nurHinweis ? { nurHinweis: true } : {}), v });
const rang = (v: BetragVorschlag) => v.neu === null ? 3 : v.nurHinweis ? 2 : v.sicher ? 0 : 1;
function satz(l: Eintrag[]): string {
  const n = l.filter((e) => !e.nurHinweis).length, s = l.filter((e) => e.v.jahr).length, p = l.length - n - s;
  return [n && `${n} ${n === 1 ? "Betrag passt" : "Beträge passen"} nicht zum erkannten Text`, s && `${s} in der Steuermappe`, p && `${p} bitte selbst vergleichen`].filter(Boolean).join(" · ");
}
const HILFE = "Die App vergleicht gespeicherte Beträge mit dem Text, den sie aus dem Brief gelesen hat. Früher fehlte bei Zahlen ohne Punkt manchmal vorn ein Stück, aus 2150,00 wurde 150,00.\nAngehakt ist nur, wo vorn sicher ein Stück fehlt. Alles andere vergleichst du selbst, auch „Alle“ hakt es nicht an. Geändert wird erst mit „Übernehmen“, danach geht „Rückgängig“.\nWas du selbst geändert hast, bleibt. Beträge in der Steuermappe zeigt die App nur, dort änderst du sie selbst.\nSpäter findest du es in der Bibliothek unter „Filter“.";

/** `lauf` > 0: vom Nutzer gestartet (zählt hoch); 0 = die eine stille Prüfung nach dem Update. */
export function BetraegeNachrechnen({ handle, lauf, onGeaendert, onOeffnen, onSteuer, onZu }: { handle: FileSystemDirectoryHandle; lauf: number; onGeaendert: () => Promise<void>; onOeffnen: (id: string) => void; onSteuer: () => void; onZu: () => void }) {
  const [stand, setStand] = useState<{ lauf: number; liste: Eintrag[]; geprueft: number } | null>(null), [weiter, setWeiter] = useState(""), [fehler, setFehler] = useState(""), [weg, setWeg] = useState(() => !lauf && nachrechnenErledigt());
  const kasten = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!lauf && nachrechnenErledigt()) return;
    let aus = false; setWeg(false); setStand(null); setFehler(""); setWeiter("");
    const t = window.setTimeout(() => { void betraegePruefen(handle, { abbruch: () => aus, nebenbei: !lauf, fortschritt: (n, g) => { if (!aus && lauf) setWeiter(`${n} von ${g}`); } }).then((r) => {
      if (aus || !r) return;
      if (!lauf) r.liste = r.liste.filter((v) => v.neu !== null); // „bitte vergleichen“ ohne Vorschlag kommt nur, wenn du selbst nachrechnen lässt
      if (!lauf && !r.liste.length) { if (r.geprueft) erledigt(); return; } // nichts zu berichtigen: kein Hinweis, auch später nicht
      setStand({ lauf, geprueft: r.geprueft, liste: [...r.liste].sort((a, b) => rang(a) - rang(b)).map(eintrag) });
    }).catch((e) => { if (!aus && lauf) setFehler(e instanceof Error ? e.message : "Die Beträge ließen sich nicht prüfen."); }); }, lauf ? 0 : 2500);
    if (lauf) window.setTimeout(() => kasten.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
    return () => { aus = true; window.clearTimeout(t); };
  }, [handle, lauf]);
  const zu = () => { erledigt(); setWeg(true); setStand(null); onZu(); };
  if (weg) return null;
  if (!stand || !stand.liste.length) return !lauf ? null : <div className="vorbild-zeile" ref={kasten} data-betraege-lauf={stand ? "leer" : fehler ? "fehler" : "laeuft"}><div className="vorbild-reihe">
    {fehler ? <span className="form-error" role="alert">{fehler}</span> : stand ? <span className="notiz-gespeichert" role="status" data-erledigt>✓ {stand.geprueft ? `${stand.geprueft} ${stand.geprueft === 1 ? "Unterlage" : "Unterlagen"} geprüft, alle Beträge passen` : "Noch keine Unterlage mit erkanntem Text"}</span> : <span className="vorbild-satz" role="status">Beträge werden geprüft …{weiter && ` ${weiter}`}</span>}
    <button type="button" className="icon-button" aria-label="Schließen" title="Schließen" onClick={zu} data-betraege-zu><X size={16}/></button></div></div>;
  return <div ref={kasten} data-betraege-nachrechnen={lauf ? "gestartet" : "hinweis"}><SammelZeile<Eintrag, Awaited<ReturnType<typeof dokumenteBetraegeNachrechnen>>["rueck"]> key={stand.lauf} marke="betraege" fest={stand.liste} startAuf={!!lauf} onZu={zu} stand={stand.lauf} laden={async () => stand.liste} satz={satz} hilfe={HILFE} knopf="Übernehmen" wort={["Betrag", "Beträge"]} fertig="berichtigt"
    darunter={(e) => <Zeile v={e.v} onOeffnen={onOeffnen} onSteuer={onSteuer}/>}
    uebernehmen={async (l) => { const r = await dokumenteBetraegeNachrechnen(handle, l.map((e) => e.v)); erledigt(); await onGeaendert().catch(() => undefined); return { n: r.n, rueck: r.rueck }; }}
    zurueck={async (rueck) => { await dokumenteBetraegeZurueck(handle, rueck); await onGeaendert().catch(() => undefined); }}/></div>;
}
function Zeile({ v, onOeffnen, onSteuer }: { v: BetragVorschlag; onOeffnen: (id: string) => void; onSteuer: () => void }) {
  return <div className="betraege-vergleich" data-betrag-vergleich={v.schluessel} data-sicher={v.sicher ? "ja" : "nein"}>
    <span data-betrag-vorher-nachher>{v.jahr ? <>Steuermappe {v.jahr}: dort steht {euro(v.alt)}, im Brief <strong>{euro(v.neu!)}</strong></> : <>{v.rolle === "betrag" ? "" : `${rolleWort(v.rolle)} `}{v.neu === null ? euro(v.alt) : <><s>{euro(v.alt)}</s> → <strong>{euro(v.neu)}</strong></>}</>}</span>
    {v.textstelle && <q data-betrag-stelle title={v.textstelle}>{v.textstelle}</q>}
    {!v.sicher && !v.jahr && <small>{v.grund}</small>}
    {v.jahr ? <button type="button" className="text-link" onClick={onSteuer} data-betrag-steuermappe>Zur Steuermappe <ChevronRight size={14} aria-hidden="true"/></button> : <button type="button" className="text-link" onClick={() => onOeffnen(v.id)} data-betrag-oeffnen>Brief ansehen <ChevronRight size={14} aria-hidden="true"/></button>}
  </div>;
}
