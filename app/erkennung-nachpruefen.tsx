/**
 * 2.28.169 „Erkennung nachprüfen“: schon Abgelegtes, das als Gehaltsabrechnung dasteht und keine ist, und Abrechnungen mit falschem Datum, in EINER Liste (Regeln:
 * lib/erkennung-nachpruefen.ts). Zwei Wege wie bei „Beträge nachrechnen“: einmal nach dem Update von selbst (nur, wenn es Vorschläge gibt; weggetippt kommt die Zeile nicht wieder) und
 * jederzeit über Bibliothek › Filter. Geändert wird nur Angehaktes nach „Übernehmen“, danach EIN „Rückgängig“.
 */
import { useEffect, useRef, useState } from "react";
import { ChevronRight, X } from "lucide-react";
import { SammelZeile } from "./sammel-zeile";
import { erkennungLetztenLaufZurueck, erkennungQuelle, erkennungUebernehmen, erkennungZurueck, readLocalVaultData } from "./local-vault";
import { dokumentTitel } from "../lib/claude-akte";
import { workspaceStorage } from "../lib/demo-workspace";
import { ebenGetippt } from "../lib/arbeit";
import { ERKENNUNG_WORT, erkennungPruefen, letzterLauf, type Aenderung, type ErkennungVorschlag } from "../lib/erkennung-nachpruefen";

const MERKER = "familienakte-erkennung-nachgeprueft-v1";
const istErledigt = () => { try { return workspaceStorage.getItem(MERKER) === "1"; } catch { return true; } };
const erledigt = () => { try { workspaceStorage.setItem(MERKER, "1"); } catch { /* dann fragt sie beim nächsten Öffnen noch einmal */ } };
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
type Eintrag = { id: string; titel: string; zusatz?: string; gruppe?: string; ab?: boolean; v: ErkennungVorschlag };
type Ergebnis = { liste: Eintrag[]; geprueft: number; ohneText: number; /** das letzte Übernehmen, noch nicht zurückgenommen */ zuletzt: { am: string; n: number } | null };
/** Eindeutiges, das im Organizer bestätigt ist, steht zusammen: nie von selbst angehakt, aber mit einem Tipp */
const GRUPPE = "Im Organizer bestätigt";

/** Alle Unterlagen in Stücken von höchstens 8 ms; `nebenbei` wartet, solange du tippst. null = abgebrochen. */
async function pruefen(handle: FileSystemDirectoryHandle, o: { abbruch: () => boolean; nebenbei: boolean; fortschritt: (n: number, von: number) => void }): Promise<Ergebnis | null> {
  const data = await readLocalVaultData(handle), docs = data.documents.filter((d) => !d.aussortiert), quelle = erkennungQuelle(data), liste: Eintrag[] = []; let seit = performance.now(), gesagt = 0, geprueft = 0, ohneText = 0;
  for (const [i, d] of docs.entries()) {
    if (o.abbruch()) return null;
    if (performance.now() - seit > 8) { if (performance.now() - gesagt > 200) { o.fortschritt(i, docs.length); gesagt = performance.now(); } do { await pause(o.nebenbei && ebenGetippt() ? 250 : 0); if (o.abbruch()) return null; } while (o.nebenbei && ebenGetippt()); seit = performance.now(); }
    const r = erkennungPruefen(quelle(d)); if (d.textAuszug) geprueft++; if (r.ohneText) ohneText++;
    if (r.vorschlag) liste.push({ id: d.id, titel: dokumentTitel(d), ab: !r.vorschlag.sicher || !!r.vorschlag.organizer, ...(r.vorschlag.organizer ? r.vorschlag.sicher ? { gruppe: GRUPPE } : { zusatz: "im Organizer bestätigt" } : {}), v: r.vorschlag });
  }
  const l = letzterLauf(data.auditLog);
  return { zuletzt: l ? { am: l.am, n: l.eintraege.length } : null, liste: liste.sort((a, b) => Number(a.ab) - Number(b.ab) || a.v.sorte.localeCompare(b.v.sorte) || a.titel.localeCompare(b.titel, "de")), geprueft, ohneText };
}
const satz = (l: Eintrag[]) => { const f = l.filter((e) => e.v.sorte === "falsch").length, m = l.length - f;
  return [f && `${f === 1 ? "1 Unterlage steht" : `${f} Unterlagen stehen`} als Gehaltsabrechnung da, ${f === 1 ? "ist" : "sind"} aber wohl keine`, m && `${m === 1 ? "1 Abrechnung hat" : `${m} Abrechnungen haben`} vielleicht ein falsches Datum`].filter(Boolean).join(" · "); };
const zurueckSatz = (r: { n: number; geaendert: number; unklar?: number }) => `${r.n === 1 ? "1 Unterlage ist" : `${r.n} Unterlagen sind`} wie vorher.${r.geaendert ? " Was inzwischen geändert wurde, blieb." : ""}${r.unklar ? ` Bei ${r.unklar === 1 ? "1 Unterlage" : `${r.unklar} Unterlagen`} bitte selbst nachsehen, zu welchem Vorgang sie ${r.unklar === 1 ? "gehört" : "gehören"}.` : ""}`;
const ohneTextSatz = (n: number) => `${n === 1 ? "Eine weitere Gehaltsabrechnung hat" : `${n} weitere Gehaltsabrechnungen haben`} keinen gespeicherten Text. Die App kann sie nicht prüfen.`;
const HILFE = "Früher hielt die App manchen Brief für eine Gehaltsabrechnung, nur weil das Wort darin vorkam, zum Beispiel Briefe der Bank zu einem Darlehen. Auf echten Abrechnungen nahm sie manchmal den Eintritt als Datum.\nDu siehst bisher → neu und die Stelle im Text. Angehakt ist nur, was eindeutig ist. Was du im Datei-Organizer bestätigt hast, steht auch hier, aber ohne Haken: Dort bestätigt man oft viele auf einmal, und eine falsche Art geht leicht mit durch.\nGeändert wird erst mit „Übernehmen“, danach geht „Rückgängig“ für alles zusammen, auch später noch hier. Die Dateien selbst bleiben, wo und wie sie sind.\nWas du hier in der Akte selbst geändert hast, bleibt.\nAlles auf diesem Gerät, ohne KI. Später findest du es in der Bibliothek unter „Filter“.";
const tag = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const wert = (a: Aenderung, w: string | null) => !w ? (a.feld === "datum" ? "ohne" : "keine") : a.feld === "datum" ? tag(w) : w;

/** `lauf` > 0: von dir gestartet (zählt hoch); 0 = die eine stille Prüfung nach dem Update. */
export function ErkennungNachpruefen({ handle, lauf, onGeaendert, onOeffnen, onZu }: { handle: FileSystemDirectoryHandle; lauf: number; onGeaendert: () => Promise<void>; onOeffnen: (id: string) => void; onZu: () => void }) {
  const [stand, setStand] = useState<(Ergebnis & { lauf: number }) | null>(null), [weiter, setWeiter] = useState(""), [fehler, setFehler] = useState(""), [weg, setWeg] = useState(() => !lauf && istErledigt()), kasten = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!lauf && istErledigt()) return;
    let aus = false; setWeg(false); setStand(null); setFehler(""); setWeiter("");
    const t = window.setTimeout(() => { void pruefen(handle, { abbruch: () => aus, nebenbei: !lauf, fortschritt: (n, von) => { if (!aus && lauf) setWeiter(`${n} von ${von}`); } }).then((r) => { if (aus || !r) return; if (!lauf && !r.liste.length) { if (r.geprueft) erledigt(); return; } setStand({ ...r, lauf }); })
      .catch((e) => { if (!aus && lauf) setFehler(e instanceof Error ? e.message : "Die Unterlagen ließen sich nicht prüfen."); }); }, lauf ? 0 : 3000);
    if (lauf) window.setTimeout(() => kasten.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
    return () => { aus = true; window.clearTimeout(t); };
  }, [handle, lauf]);
  const zu = () => { erledigt(); setWeg(true); setStand(null); onZu(); };
  if (weg) return null;
  const fuss = <>{stand && lauf > 0 && stand.zuletzt && <ZuletztZeile handle={handle} zuletzt={stand.zuletzt} onGeaendert={onGeaendert}/>}{stand?.ohneText ? <p className="fine-print" data-erkennung-ohne-text>{ohneTextSatz(stand.ohneText)}</p> : null}</>;
  if (!stand?.liste.length) return !lauf ? null : <div className="vorbild-zeile" ref={kasten} data-erkennung-lauf={stand ? "leer" : fehler ? "fehler" : "laeuft"}><div className="vorbild-reihe">
    {fehler ? <span className="form-error" role="alert">{fehler}</span> : stand ? <span className="notiz-gespeichert" role="status" data-erledigt>{stand.geprueft ? `✓ ${stand.geprueft} ${stand.geprueft === 1 ? "Unterlage" : "Unterlagen"} geprüft, nichts zu berichtigen` : "Noch keine Unterlage mit erkanntem Text"}</span> : <span className="vorbild-satz" role="status">Unterlagen werden geprüft …{weiter && ` ${weiter}`}</span>}
    <button type="button" className="icon-button" aria-label="Schließen" title="Schließen" onClick={zu} data-erkennung-zu><X size={16}/></button></div>{fuss}</div>;
  return <div ref={kasten} data-erkennung-nachpruefen={lauf ? "gestartet" : "hinweis"}><SammelZeile<Eintrag, Awaited<ReturnType<typeof erkennungUebernehmen>>["rueck"]> key={stand.lauf} marke="erkennung" fest={stand.liste} startAuf={!!lauf} onZu={zu} stand={stand.lauf} laden={async () => stand.liste} satz={satz} hilfe={HILFE} knopf="Übernehmen" wort={["Unterlage", "Unterlagen"]} fertig="berichtigt"
    darunter={({ v }) => <div className="betraege-vergleich" data-erkennung-vergleich={v.id} data-sorte={v.sorte} data-sicher={v.sicher ? "ja" : "nein"}>
      <span data-erkennung-aenderungen>{v.aenderungen.map((a, i) => <span key={a.feld} data-feld={a.feld}>{i > 0 && " · "}{ERKENNUNG_WORT[a.feld]}: {a.feld !== "titel" && <><s>{wert(a, a.alt)}</s> → </>}<strong>{wert(a, a.neu)}</strong></span>)}</span>
      {v.stelle && <q data-erkennung-stelle title={v.stelle}>{v.stelle}</q>}
      <button type="button" className="text-link" onClick={() => onOeffnen(v.id)}>Ansehen <ChevronRight size={14} aria-hidden="true"/></button></div>}
    uebernehmen={async (l) => { const r = await erkennungUebernehmen(handle, l.map((e) => e.v)); erledigt(); /* „Zuletzt berichtigt“ nannte den Lauf davor, sein Knopf nähme aber diesen zurück; dafür steht hier schon „Rückgängig“ */ if (r.n && !(globalThis as { __zuletztAlt?: boolean }).__zuletztAlt /* nur Gegenprobe */) setStand((s) => s && { ...s, zuletzt: null }); await onGeaendert().catch(() => undefined); return r; }}
    zurueck={async (rueck) => { const r = await erkennungZurueck(handle, rueck); await onGeaendert().catch(() => undefined); return r.geaendert ? zurueckSatz(r) : undefined; }}/>{fuss}</div>;
}
/** „Rückgängig“ für das letzte Übernehmen, auch nach dem Verlassen der Seite und nach einem Neustart (aus dem Protokoll). */
function ZuletztZeile({ handle, zuletzt, onGeaendert }: { handle: FileSystemDirectoryHandle; zuletzt: { am: string; n: number }; onGeaendert: () => Promise<void> }) {
  const [laeuft, setLaeuft] = useState(false), [satz, setSatz] = useState(""), [fehler, setFehler] = useState("");
  const los = () => { if (laeuft) return; setLaeuft(true); setFehler(""); void erkennungLetztenLaufZurueck(handle).then(async (r) => { setSatz(zurueckSatz(r)); await onGeaendert().catch(() => undefined); }).catch((e) => setFehler(e instanceof Error ? e.message : "Nicht zurückgenommen.")).finally(() => setLaeuft(false)); };
  return <div className="vorbild-reihe" data-erkennung-zuletzt>{satz ? <span role="status">{satz}</span> : <><span>Zuletzt berichtigt: {zuletzt.n} {zuletzt.n === 1 ? "Unterlage" : "Unterlagen"} ({new Date(zuletzt.am).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" })})</span>
    <button type="button" className="button secondary" aria-busy={laeuft || undefined} onClick={los} data-erkennung-zuletzt-zurueck>Rückgängig</button></>}{fehler && <span className="form-error" role="alert">{fehler}</span>}</div>;
}
