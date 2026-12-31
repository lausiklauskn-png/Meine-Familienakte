"use client";
// Briefe und Dokumente über den Server (2.28.154): Schalter und Stand in „Tresor & Backup“, dazu der Anlass (Öffnen, Zurückkommen, Änderung, alle zwei Minuten). Ablauf: app/server-abgleich.ts.
import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { demoActive } from "../lib/demo-workspace";
import { InfoPopover } from "./ui-controls";
import { Weglegen } from "./weglegen";
import { briefeZiel, erstPortemonnaie } from "./portemonnaie-ziel";
import { abgleichen, beiAenderung, codeVorschlagen, einschalten, mitCodeEinschalten, entscheiden, GEAENDERT, hiesigeNehmen, mobilGemerkt, mobilMerken, neuereNehmen, schluesselVon, stand, type Stand } from "./server-abgleich";

/** Öffnet im Portemonnaie „Mit anderen Geräten abgleichen“ – dort werden die Geräte mit Name und Code verbunden. */
export const GERAETE_VERBINDEN = "familienakte:geraete-verbinden";
const runde = async (h: FileSystemDirectoryHandle, o?: { mobil?: boolean; hand?: boolean }) => { if ((await stand(h).catch(() => null))?.an) await erstPortemonnaie(); await abgleichen(h, o); };
export const SERVER_HILFE = "Überall derselbe Stand, über das Internet\n• Die Geräte verbindest du einmal mit einem Code, den dir die App auf dem ersten Gerät gibt. Es ist dieselbe Verbindung wie beim Portemonnaie.\n• Danach schaltest du auf jedem Gerät „Auch Briefe und Dokumente“ ein. Beim ersten Mal gehen alle hinüber, danach nur Neues.\n• Für die Briefe gilt derselbe Code. Hast du die Geräte früher mit Name und eigenem Code verbunden, gibt dir die App hier einen dazu, und du tippst ihn auf den anderen Geräten einmal ein. Er steht nur auf deinen Geräten, nie auf dem Server. Du findest ihn hier unter „Code“.\n• Alle Geräte mit diesem Code bekommen alle Briefe. Verbindest du ein Gerät neu, auch mit dem Portemonnaie eines anderen Menschen, sind die Briefe dort erst aus, und die App fragt.\n• Alles ist verschlüsselt. Der Server kann es nicht lesen und löscht jeden Teil nach höchstens sieben Tagen, auch wenn du ausschaltest.\n• Gelöscht wird auf dem anderen Gerät nie etwas. Hast du dasselbe auf zwei Geräten verschieden geändert, wählst du selbst.\n• Größere Mengen warten auf WLAN, außer du setzt „Auch über mobile Daten“. Fällt das WLAN mittendrin weg, hält der Abgleich an.\n• Holen und Schicken laufen weiter, wenn der Bildschirm ausgeht. In der Mitteilung siehst du, wie viele Briefe noch fehlen.\n• Das andere Gerät muss dafür auch einmal geöffnet sein. Ein Backup ersetzt es nicht.\n• Ohne Internet geht es mit Festplatte, Paket oder im eigenen Netz: „Mehr Möglichkeiten“ › „Abgleichen ohne Server“.";

const uhrzeit = (ms: number) => { const d = new Date(ms), h = new Date(); return `${d.toDateString() === h.toDateString() ? "heute" : d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })} ${d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`; };
const mb = (b: number) => b < 1e6 ? "1 MB" : `${Math.round(b / 1e6)} MB`, tag = (z: string | null) => { const d = z ? new Date(z) : null; return d && !Number.isNaN(d.getTime()) ? ` · ${d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}` : ""; }, briefe = (n: number) => `${n} ${n === 1 ? "Brief" : "Briefe"}`;

function useStand(handle: FileSystemDirectoryHandle | null) {
  const [s, setS] = useState<Stand | null>(null);
  const lesen = useCallback(() => { if (handle && !demoActive()) void stand(handle).then(setS).catch(() => undefined); else setS(null); }, [handle]);
  useEffect(() => { lesen(); const weg = beiAenderung(lesen), sicht = () => { if (document.visibilityState === "visible") lesen(); }; document.addEventListener("visibilitychange", sicht); return () => { weg(); document.removeEventListener("visibilitychange", sicht); }; }, [lesen]);
  return s;
}

const JEDER = "Alle Geräte mit diesem Code bekommen alle deine Briefe und Einträge, auch Geräte anderer Personen.";
const RICHTUNG = "Es geht in beide Richtungen: Fehlendes kommt dazu, gelöscht wird nichts.";
const FELD: Record<string, string> = { status: "Stand", title: "Titel", titel: "Titel", dueAt: "Tag", dueTime: "Uhrzeit", bisTag: "bis", endeZeit: "Ende", notes: "Notiz", farbe: "Farbe", category: "Bereich", documentDate: "Datum", erinnerungen: "Erinnerung", completedAt: "erledigt am", kalenderEintragen: "im Kalender", kalenderWahl: "Kalender", name: "Name", displayName: "Name", betraege: "Beträge", absender: "Absender", steuer: "Steuer" };
const wert = (w: unknown): string => w === null || w === undefined || w === "" ? "leer" : w === true ? "ja" : w === false ? "nein" : typeof w === "string" ? (/^\d{4}-\d{2}-\d{2}/.test(w) ? w.slice(0, 10).split("-").reverse().join(".") : w.length > 40 ? `${w.slice(0, 39)}…` : w) : typeof w === "number" ? String(w) : "anders";
/** Was an den beiden Fassungen verschieden ist, in einer Zeile. */
const worinText = (o: { worin?: Array<{ feld: string; hier: unknown; dort: unknown }> }) => [...new Set((o.worin || []).map((x) => { const a = wert(x.hier), b = wert(x.dort), n = FELD[x.feld] || "Weitere Angaben"; return !FELD[x.feld] || (a === "anders" && b === "anders") || a === b ? n : `${n}: ${a} / ${b}`; }))].slice(0, 3).join(" · ");
/** Erstes Gerät: Code der App zeigen. Weiteres Gerät: ihn eintippen. Steht schon einer da, zeigt „Code“ ihn wieder. */
function CodeFeld({ handle, code, eingeben, zu }: { handle: FileSystemDirectoryHandle; code: string; eingeben: boolean; zu: () => void }) {
  const [art, setArt] = useState<"" | "neu" | "eingeben">(eingeben ? "eingeben" : ""), [neu, setNeu] = useState(""), [text, setText] = useState(""), [falsch, setFalsch] = useState<"" | "code" | "merken">(""), [dabei, setDabei] = useState(false), zeigt = art === "neu" ? neu : art === "" ? code : "";
  const los = async (c: string) => { if (dabei) return; setDabei(true); setFalsch(""); await erstPortemonnaie(); const r = await mitCodeEinschalten(handle, c).catch(() => "merken" as const); setDabei(false); if (r === "ok") zu(); else setFalsch(r === "merken" ? "merken" : "code"); };
  const nichtGemerkt = falsch === "merken" && <p className="server-abgleich-stand fehler" role="alert" data-server-code-nicht>Der Code ließ sich auf diesem Gerät nicht speichern. Es ist noch nichts eingeschaltet. Bitte noch einmal versuchen.</p>;
  return <div className="server-abgleich-code" data-server-code={art || (code ? "da" : "wahl")}>
    {zeigt ? <><p className="server-abgleich-stand">{art === "neu" ? "Schreib diesen Code auf. Auf deinen anderen Geräten tippst du ihn ein." : "Dein Code für die Briefe"}</p><output data-server-code-text>{zeigt}</output>
      {art === "neu" && (nichtGemerkt || <p className="server-abgleich-stand">{JEDER} {RICHTUNG}</p>)}
      <span className="button-row">{art === "neu" ? <><button type="button" className="button primary" aria-busy={dabei || undefined} onClick={() => void los(neu)} data-server-code-an>Aufgeschrieben, einschalten</button><button type="button" className="button secondary" onClick={zu}>Abbrechen</button></> : <><button type="button" className="button secondary" onClick={() => setArt("eingeben")} data-server-code-anderer>Anderen eingeben</button><button type="button" className="button secondary" onClick={() => void codeVorschlagen().then((c) => { setNeu(c); setArt("neu"); })} data-server-code-frisch>Neuen geben</button><button type="button" className="button secondary" onClick={zu}>Schließen</button></>}</span></>
      : art === "eingeben" ? <form onSubmit={(e) => { e.preventDefault(); void los(text); }}><label className="server-abgleich-stand">Code von deinem ersten Gerät<input value={text} onChange={(e) => { setText(e.target.value); setFalsch(""); }} placeholder="xxxx-xxxx-xxxx-xxxx" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={falsch === "code" || undefined} data-server-code-feld/></label>
        {nichtGemerkt || (falsch ? <p className="server-abgleich-stand fehler" role="alert" data-server-code-falsch>Der Code stimmt so nicht. Er hat 16 Zeichen und steht am ersten Gerät unter „Code“.</p>   : <p className="server-abgleich-stand">{JEDER} {RICHTUNG}</p>)}
        <span className="button-row"><button type="submit" className="button primary" aria-busy={dabei || undefined} data-server-code-dazu>Einschalten</button><button type="button" className="button secondary" onClick={zu}>Abbrechen</button></span></form>
      : <><p className="server-abgleich-stand">Ist das dein erstes Gerät mit Briefen?</p><span className="button-row"><button type="button" className="button secondary" onClick={() => void codeVorschlagen().then((c) => { setNeu(c); setArt("neu"); })} data-server-code-neu>Ja, Code anzeigen</button><button type="button" className="button secondary" onClick={() => setArt("eingeben")} data-server-code-weiter>Nein, Code eingeben</button></span></>}
  </div>;
}

export function ServerAbgleich({ handle }: { handle: FileSystemDirectoryHandle | null }) {
  const s = useStand(handle), [codeAuf, setCodeAuf] = useState(false), [eingeben, setEingeben] = useState(false), [mobil, setMobil] = useState(mobilGemerkt), ort = useRef<HTMLElement>(null), da = !!s?.verbunden, schon = !!s?.an, hatCode = !!s?.code;
  useEffect(() => { if (!da || !briefeZiel.offen) return; briefeZiel.offen = false; if (!schon && !hatCode) setCodeAuf(true); ort.current?.scrollIntoView({ block: "center" }); }, [da, schon, hatCode]);
  if (!handle || !s) return null;
  const zeile = s.laeuft && s.text ? s.text : s.fehler ? `${s.fehler} Wird von selbst nachgeholt.` : !s.zuletzt || s.andererCode ? "" : !s.geraete.length ? "Wartet auf das andere Gerät: dort auch einschalten, mit demselben Code." : s.holen || s.geben ? [s.holen ? `${briefe(s.holen)} ${s.holen === 1 ? "kommt" : "kommen"} noch${s.laeuft ? "" : ", sobald das andere Gerät sie hinlegt"}` : "", s.geben ? `${briefe(s.geben)} ${s.geben === 1 ? "geht" : "gehen"} noch hinüber` : ""].filter(Boolean).join(" · ") : s.unvollstaendig ? `„${s.unvollstaendig}“ legt gerade seinen Stand hin.` : s.liegt ? "Alles hingelegt, das andere Gerät holt es noch." : `Abgeglichen ${uhrzeit(s.zuletzt)} mit ${s.geraete.join(", ")}`;
  return <section ref={ort} className="card server-abgleich" data-server-abgleich={!s.verbunden ? "getrennt" : s.an ? "an" : "aus"} data-hilfe-ziel="server-abgleich">
    <div className="server-abgleich-kopf"><span className="ui-heading-help"><strong>Handy, Tablet und PC abgleichen</strong><InfoPopover label="Abgleich über den Server erklären" text={SERVER_HILFE}/></span>
      {!s.verbunden ? <button type="button" className="button secondary" onClick={() => window.dispatchEvent(new CustomEvent(GERAETE_VERBINDEN))} data-server-verbinden>Geräte verbinden ›</button>
        : s.an && <button type="button" className="button secondary" aria-busy={s.laeuft || undefined} onClick={() => { if (!s.laeuft) void runde(handle, { hand: true }); }} data-server-jetzt><RefreshCw size={15}/> Jetzt abgleichen</button>}</div>
    {s.verbunden && <div className="server-abgleich-kopf"><label className="checkbox-row"><input type="checkbox" checked={s.an} onChange={(e) => { const an = e.target.checked; if (an && !s.code) { setCodeAuf(true); return; } if (an && !window.confirm(`${JEDER}\n\n${RICHTUNG}\n\nEinschalten?`)) return; void (async () => { if (an) await erstPortemonnaie(); await einschalten(handle, an); })(); }} data-server-an/> Auch Briefe und Dokumente</label>
      {s.code && !codeAuf && <button type="button" className="text-button" onClick={() => setCodeAuf(true)} data-server-code-zeigen>Code</button>}</div>}
    {!s.verbunden && <p className="server-abgleich-stand server-abgleich-erst" data-server-erst><label className="checkbox-row"><input type="checkbox" checked={false} disabled readOnly/> Auch Briefe und Dokumente</label><span>Zuerst „Geräte verbinden“.</span></p>}
    {s.verbunden && codeAuf && <CodeFeld handle={handle} code={s.code} eingeben={eingeben} zu={() => { setCodeAuf(false); setEingeben(false); }}/>}
    {s.an && (zeile || s.angehalten) && <p className={`server-abgleich-stand${s.fehler && !s.laeuft ? " fehler" : ""}`} role="status" data-server-stand>{s.angehalten && !s.laeuft ? "Angehalten. „Jetzt abgleichen“ macht weiter." : zeile}</p>}
    {s.an && s.dranbleiben && <p className="server-abgleich-stand"><Weglegen/></p>}
    {s.an && s.andererCode && !s.laeuft && !codeAuf && <p className="server-abgleich-stand" role="status" data-server-anderer-code>„{s.andererCode}“ hat einen anderen Code, darum kommt nichts an. Er steht dort unter „Code“. <button type="button" className="text-button" onClick={() => { setEingeben(true); setCodeAuf(true); }} data-server-anderer-eingeben>Hier eingeben</button></p>}
    {s.an && (mobil || "connection" in navigator) && <div className="server-abgleich-kopf"><label className="checkbox-row"><input type="checkbox" checked={mobil} onChange={(e) => { setMobil(e.target.checked); mobilMerken(e.target.checked); if (e.target.checked) void runde(handle, { hand: true }); }} data-server-mobil/> Auch über mobile Daten</label></div>}
    {s.an && s.wartetWlan > 0 && !s.laeuft && <p className="server-abgleich-stand" data-server-wlan>{mb(s.wartetWlan)} warten auf WLAN. <button type="button" className="text-button" onClick={() => { setMobil(true); mobilMerken(true); void runde(handle, { mobil: true }); }} data-server-trotzdem>Über mobile Daten holen und schicken</button></p>}
    {s.an && s.offen.length > 0 && <p className="server-abgleich-stand"><strong>{s.offen.length === 1 ? "Ein Eintrag ist" : `${s.offen.length} Einträge sind`} auf den Geräten verschieden. Welche Fassung gilt?</strong>{s.offen.length > 1 && <> <button type="button" className="button secondary" onClick={() => void neuereNehmen(handle, s.offen)} data-server-neuere>Überall die neuere</button> <button type="button" className="button secondary" onClick={() => { if (window.confirm(`Bei allen ${s.offen.length} Einträgen gilt dann die Fassung von diesem Gerät, auch auf den anderen. Weiter?`)) void hiesigeNehmen(handle, s.offen); }} data-server-alle-hier>Überall von hier</button></>}</p>}
    {s.an && s.offen.length > 0 && <ul className="server-abgleich-offen" data-server-offen={s.offen.length}>{s.offen.slice(0, 20).map((o) => <li key={schluesselVon(o)}><span>{o.titel}{worinText(o) && <small data-server-worin>{worinText(o)}</small>}</span><span className="button-row"><button type="button" className="button secondary" onClick={() => void entscheiden(handle, [{ o, wahl: "hier" }])} data-server-hier>Von hier{tag(o.hierZeit)}</button><button type="button" className="button secondary" onClick={() => void entscheiden(handle, [{ o, wahl: "dort" }])} data-server-dort>Von „{o.name}“{tag(o.dortZeit)}</button></span></li>)}</ul>}
  </section>;
}

/** Wann abgeglichen wird. `spur` ändert sich mit jeder Änderung an der Akte. */
export function useServerAbgleich(handle: FileSystemDirectoryHandle | null, geladen: boolean, spur: string | null, neuLaden: () => Promise<unknown>) {
  const laden = useRef(neuLaden); laden.current = neuLaden;
  const an = !!handle && geladen && !demoActive();
  useEffect(() => {
    if (!an) return; const los = () => { if (document.visibilityState === "visible") void runde(handle!); }, neu = () => void laden.current().catch(() => undefined);
    const start = window.setTimeout(los, 6000), takt = window.setInterval(los, 120_000), netz = () => window.setTimeout(los, 500);
    document.addEventListener("visibilitychange", los); window.addEventListener("online", los); window.addEventListener("pb:network", netz); window.addEventListener(GEAENDERT, neu);
    return () => { window.clearTimeout(start); window.clearInterval(takt); document.removeEventListener("visibilitychange", los); window.removeEventListener("online", los); window.removeEventListener("pb:network", netz); window.removeEventListener(GEAENDERT, neu); };
  }, [an, handle]);
  const erst = useRef<string | null>(null);
  useEffect(() => { if (!an || !spur) return; if (erst.current === null || erst.current === spur) { erst.current = spur; return; } erst.current = spur; const u = window.setTimeout(() => void runde(handle!), 15_000); return () => window.clearTimeout(u); }, [an, handle, spur]);
}
