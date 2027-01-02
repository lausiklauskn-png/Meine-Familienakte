/**
 * 2.28.169: schon abgelegte Gehalts-, Lohn- und Rentenabrechnungen, die das Eintrittsdatum statt des Abrechnungsmonats tragen (Regeln: lib/lohn-datum-berichtigen.ts). Dieselbe Zeile und
 * dieselben zwei Wege wie „Beträge nachrechnen“: einmal nach dem Update von selbst (nur, wenn es etwas gibt) und jederzeit über Bibliothek › Filter › „Abrechnungsmonat prüfen“.
 * Geändert wird nur Angehaktes nach „Übernehmen“, danach „Rückgängig“.
 */
import { useEffect, useRef, useState } from "react";
import { ChevronRight, X } from "lucide-react";
import { SammelZeile } from "./sammel-zeile";
import { dokumenteDatumBerichtigen, dokumenteDatumZurueck, readLocalVaultData } from "./local-vault";
import { dokumentTitel } from "../lib/claude-akte";
import { workspaceStorage } from "../lib/demo-workspace";
import { ebenGetippt } from "../lib/arbeit";
import { datumVonHand, datumVorschlaege, type DatumVorschlag } from "../lib/lohn-datum-berichtigen";

const MERKER = "familienakte-abrechnungsmonat-geprueft-v1";
const istErledigt = () => { try { return workspaceStorage.getItem(MERKER) === "1"; } catch { return true; } };
const erledigt = () => { try { workspaceStorage.setItem(MERKER, "1"); } catch { /* dann fragt sie beim nächsten Öffnen noch einmal */ } };
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const tag = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
type Eintrag = { id: string; titel: string; ab?: boolean; v: DatumVorschlag };

/** Alle Unterlagen in Stücken von höchstens 8 ms; `nebenbei` wartet, solange du tippst. null = abgebrochen. */
async function pruefen(handle: FileSystemDirectoryHandle, abbruch: () => boolean, nebenbei: boolean): Promise<Eintrag[] | null> {
  const data = await readLocalVaultData(handle), datum = datumVonHand(data.auditLog), titel = new Set(data.auditLog.filter((e) => e.action === "Titel geändert").map((e) => e.recordId)), aus: Eintrag[] = []; let seit = performance.now();
  for (const d of data.documents) {
    if (d.aussortiert || !d.textAuszug) continue; if (abbruch()) return null;
    if (performance.now() - seit > 8) { do { await pause(nebenbei && ebenGetippt() ? 250 : 0); if (abbruch()) return null; } while (nebenbei && ebenGetippt()); seit = performance.now(); }
    for (const v of datumVorschlaege([{ id: d.id, titel: d.titel, notes: d.notes, documentDate: d.documentDate, text: d.textAuszug, hand: { datum: datum.has(d.id), titel: titel.has(d.id) } }])) aus.push({ id: d.id, titel: dokumentTitel(d), ab: !v.sicher, v });
  }
  return aus.sort((a, b) => Number(a.ab) - Number(b.ab) || a.v.neu.localeCompare(b.v.neu));
}
const satz = (l: Eintrag[]) => `${l.length === 1 ? "1 Abrechnung hat" : `${l.length} Abrechnungen haben`} vielleicht ein falsches Datum`;
const HILFE = "Auf Gehalts- und Rentenabrechnungen stehen viele Daten. Früher nahm die App manchmal den Eintritt oder den Geburtstag. Richtig ist der Monat, für den abgerechnet wird.\nAngehakt ist nur, wo das bisherige Datum sicher der Eintritt, die Geburt oder ein „gültig ab“ ist. Alles andere vergleichst du selbst.\nGeändert wird erst mit „Übernehmen“, auch im Titel, wenn das alte Datum dort steht. Danach geht „Rückgängig“.\nWas du selbst geändert hast, bleibt.\nSpäter findest du es in der Bibliothek unter „Filter“.";

/** `lauf` > 0: von dir gestartet (zählt hoch); 0 = die eine stille Prüfung nach dem Update. */
export function DatumBerichtigen({ handle, lauf, onGeaendert, onOeffnen, onZu }: { handle: FileSystemDirectoryHandle; lauf: number; onGeaendert: () => Promise<void>; onOeffnen: (id: string) => void; onZu: () => void }) {
  const [stand, setStand] = useState<{ lauf: number; liste: Eintrag[] } | null>(null), [fehler, setFehler] = useState(""), [weg, setWeg] = useState(() => !lauf && istErledigt()), kasten = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!lauf && istErledigt()) return;
    let aus = false; setWeg(false); setStand(null); setFehler("");
    const t = window.setTimeout(() => { void pruefen(handle, () => aus, !lauf).then((liste) => { if (aus || !liste) return; if (!lauf && !liste.length) return erledigt(); setStand({ lauf, liste }); })
      .catch((e) => { if (!aus && lauf) setFehler(e instanceof Error ? e.message : "Die Daten ließen sich nicht prüfen."); }); }, lauf ? 0 : 3000);
    if (lauf) window.setTimeout(() => kasten.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
    return () => { aus = true; window.clearTimeout(t); };
  }, [handle, lauf]);
  const zu = () => { erledigt(); setWeg(true); setStand(null); onZu(); };
  if (weg) return null;
  if (!stand?.liste.length) return !lauf ? null : <div className="vorbild-zeile" ref={kasten} data-datum-lauf={stand ? "leer" : fehler ? "fehler" : "laeuft"}><div className="vorbild-reihe">
    {fehler ? <span className="form-error" role="alert">{fehler}</span> : stand ? <span className="notiz-gespeichert" role="status" data-erledigt>✓ Alle Abrechnungen tragen ihren Monat</span> : <span className="vorbild-satz" role="status">Abrechnungen werden geprüft …</span>}
    <button type="button" className="icon-button" aria-label="Schließen" title="Schließen" onClick={zu}><X size={16}/></button></div></div>;
  return <div ref={kasten} data-datum-berichtigen={lauf ? "gestartet" : "hinweis"}><SammelZeile<Eintrag, Awaited<ReturnType<typeof dokumenteDatumBerichtigen>>["rueck"]> key={stand.lauf} marke="datum" fest={stand.liste} startAuf={!!lauf} onZu={zu} stand={stand.lauf} laden={async () => stand.liste} satz={satz} hilfe={HILFE} knopf="Übernehmen" wort={["Abrechnung", "Abrechnungen"]} fertig="berichtigt"
    darunter={({ v }) => <div className="betraege-vergleich" data-datum-vergleich={v.id} data-sicher={v.sicher ? "ja" : "nein"}>
      <span data-datum-vorher-nachher>{v.alt ? <s>{tag(v.alt)}</s> : "ohne Datum"} → <strong>{tag(v.neu)}</strong></span>
      {v.stelle && <q data-datum-stelle title={v.stelle}>{v.stelle}</q>}
      {v.titelNeu && <small data-datum-titel>Titel dann: {v.titelNeu}</small>}
      <button type="button" className="text-link" onClick={() => onOeffnen(v.id)}>Ansehen <ChevronRight size={14} aria-hidden="true"/></button></div>}
    uebernehmen={async (l) => { const r = await dokumenteDatumBerichtigen(handle, l.map((e) => e.v)); erledigt(); await onGeaendert().catch(() => undefined); return r; }}
    zurueck={async (rueck) => { await dokumenteDatumZurueck(handle, rueck); await onGeaendert().catch(() => undefined); }}/></div>;
}
