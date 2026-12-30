"use client";
// Briefe und Dokumente über den Server (2.28.154): Schalter und Stand in „Tresor & Backup“, dazu der Anlass (Öffnen, Zurückkommen, Änderung, alle zwei Minuten). Ablauf: app/server-abgleich.ts.
import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { demoActive } from "../lib/demo-workspace";
import { InfoPopover } from "./ui-controls";
import { abgleichen, beiAenderung, einschalten, entscheiden, GEAENDERT, neuereNehmen, schluesselVon, stand, type Stand } from "./server-abgleich";

/** Öffnet im Portemonnaie „Mit anderen Geräten abgleichen“ – dort werden die Geräte mit Name und Code verbunden. */
export const GERAETE_VERBINDEN = "familienakte:geraete-verbinden";
export const SERVER_HILFE = "Überall derselbe Stand, über das Internet\n• Die Geräte verbindest du einmal mit deinem Namen und deinem Code. Es ist dieselbe Verbindung wie beim Portemonnaie.\n• Danach schaltest du auf jedem Gerät „Auch Briefe und Dokumente“ ein. Beim ersten Mal gehen alle hinüber, danach nur Neues.\n• Alles ist verschlüsselt. Der Server kann es nicht lesen und löscht jeden Teil nach höchstens sieben Tagen.\n• Gelöscht wird auf dem anderen Gerät nie etwas. Hast du dasselbe auf zwei Geräten verschieden geändert, wählst du selbst.\n• Größere Mengen warten auf WLAN.\n• Das andere Gerät muss dafür auch einmal geöffnet sein. Ein Backup ersetzt es nicht.\n• Ohne Internet geht es mit Festplatte, Paket oder im eigenen Netz: „Mehr Möglichkeiten“ › „Abgleichen ohne Server“.";

const uhrzeit = (ms: number) => { const d = new Date(ms), h = new Date(); return `${d.toDateString() === h.toDateString() ? "heute" : d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })} ${d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`; };
const mb = (b: number) => b < 1e6 ? "1 MB" : `${Math.round(b / 1e6)} MB`, tag = (z: string | null) => { const d = z ? new Date(z) : null; return d && !Number.isNaN(d.getTime()) ? ` · ${d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}` : ""; }, briefe = (n: number) => `${n} ${n === 1 ? "Brief" : "Briefe"}`;

function useStand(handle: FileSystemDirectoryHandle | null) {
  const [s, setS] = useState<Stand | null>(null);
  const lesen = useCallback(() => { if (handle && !demoActive()) void stand(handle).then(setS).catch(() => undefined); else setS(null); }, [handle]);
  useEffect(() => { lesen(); const weg = beiAenderung(lesen), sicht = () => { if (document.visibilityState === "visible") lesen(); }; document.addEventListener("visibilitychange", sicht); return () => { weg(); document.removeEventListener("visibilitychange", sicht); }; }, [lesen]);
  return s;
}

export function ServerAbgleich({ handle }: { handle: FileSystemDirectoryHandle | null }) {
  const s = useStand(handle); if (!handle || !s) return null;
  const zeile = s.laeuft && s.text ? s.text : s.fehler ? `${s.fehler} Wird von selbst nachgeholt.` : !s.zuletzt ? "" : !s.geraete.length ? "Wartet auf das andere Gerät: dort auch einschalten." : s.holen || s.geben ? [s.holen ? `${briefe(s.holen)} ${s.holen === 1 ? "kommt" : "kommen"} noch` : "", s.geben ? `${briefe(s.geben)} ${s.geben === 1 ? "geht" : "gehen"} noch hinüber` : ""].filter(Boolean).join(" · ") : s.unvollstaendig ? `„${s.unvollstaendig}“ legt gerade seinen Stand hin.` : `Abgeglichen ${uhrzeit(s.zuletzt)} mit ${s.geraete.join(", ")}`;
  return <section className="card server-abgleich" data-server-abgleich={!s.verbunden ? "getrennt" : s.an ? "an" : "aus"} data-hilfe-ziel="server-abgleich">
    <div className="server-abgleich-kopf"><span className="ui-heading-help"><strong>Handy, Tablet und PC abgleichen</strong><InfoPopover label="Abgleich über den Server erklären" text={SERVER_HILFE}/></span>
      {!s.verbunden ? <button type="button" className="button secondary" onClick={() => window.dispatchEvent(new CustomEvent(GERAETE_VERBINDEN))} data-server-verbinden>Geräte verbinden ›</button>
        : s.an && <button type="button" className="button secondary" aria-busy={s.laeuft || undefined} onClick={() => { if (!s.laeuft) void abgleichen(handle); }} data-server-jetzt><RefreshCw size={15}/> Jetzt abgleichen</button>}</div>
    {s.verbunden && <label className="checkbox-row"><input type="checkbox" checked={s.an} onChange={(e) => { const an = e.target.checked; if (an && !window.confirm("Alle Geräte, die mit demselben Namen und Code verbunden sind, bekommen dann alle deine Briefe und Einträge, sobald sie dort auch eingeschaltet sind. Einschalten?")) return; void einschalten(handle, an); }} data-server-an/> Auch Briefe und Dokumente</label>}
    {s.an && zeile && <p className={`server-abgleich-stand${s.fehler && !s.laeuft ? " fehler" : ""}`} role="status" data-server-stand>{zeile}</p>}
    {s.an && s.wartetWlan > 0 && !s.laeuft && <p className="server-abgleich-stand" data-server-wlan>{mb(s.wartetWlan)} warten auf WLAN. <button type="button" className="text-button" onClick={() => void abgleichen(handle, { mobil: true })} data-server-trotzdem>Trotzdem jetzt</button></p>}
    {s.an && s.offen.length > 0 && <p className="server-abgleich-stand"><strong>{s.offen.length === 1 ? "Ein Eintrag ist" : `${s.offen.length} Einträge sind`} auf den Geräten verschieden. Welche Fassung gilt?</strong>{s.offen.length > 1 && <> <button type="button" className="button secondary" onClick={() => void neuereNehmen(handle, s.offen)} data-server-neuere>Überall die neuere</button></>}</p>}
    {s.an && s.offen.length > 0 && <ul className="server-abgleich-offen" data-server-offen={s.offen.length}>{s.offen.slice(0, 20).map((o) => <li key={schluesselVon(o)}><span>{o.titel}</span><span className="button-row"><button type="button" className="button secondary" onClick={() => void entscheiden(handle, [{ o, wahl: "hier" }])} data-server-hier>Von hier{tag(o.hierZeit)}</button><button type="button" className="button secondary" onClick={() => void entscheiden(handle, [{ o, wahl: "dort" }])} data-server-dort>Von „{o.name}“{tag(o.dortZeit)}</button></span></li>)}</ul>}
  </section>;
}

/** Wann abgeglichen wird. `spur` ändert sich mit jeder Änderung an der Akte. */
export function useServerAbgleich(handle: FileSystemDirectoryHandle | null, geladen: boolean, spur: string | null, neuLaden: () => Promise<unknown>) {
  const laden = useRef(neuLaden); laden.current = neuLaden;
  const an = !!handle && geladen && !demoActive();
  useEffect(() => {
    if (!an) return; const los = () => { if (document.visibilityState === "visible") void abgleichen(handle!); }, neu = () => void laden.current().catch(() => undefined);
    const start = window.setTimeout(los, 6000), takt = window.setInterval(los, 120_000), netz = () => window.setTimeout(los, 500);
    document.addEventListener("visibilitychange", los); window.addEventListener("online", los); window.addEventListener("pb:network", netz); window.addEventListener(GEAENDERT, neu);
    return () => { window.clearTimeout(start); window.clearInterval(takt); document.removeEventListener("visibilitychange", los); window.removeEventListener("online", los); window.removeEventListener("pb:network", netz); window.removeEventListener(GEAENDERT, neu); };
  }, [an, handle]);
  const erst = useRef<string | null>(null);
  useEffect(() => { if (!an || !spur) return; if (erst.current === null || erst.current === spur) { erst.current = spur; return; } erst.current = spur; const u = window.setTimeout(() => void abgleichen(handle!), 15_000); return () => window.clearTimeout(u); }, [an, handle, spur]);
}
