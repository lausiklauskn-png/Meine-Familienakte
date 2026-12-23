// Seite „Netz (Mycel)“ (Sitzung B, Stück 2a, Klaus 2026-10-31: „Eigene Seite Netz“, kein schwebender Knopf).
// Lädt den Klebstoff public/native/familienakte-mycel.js erst hier; der lädt die Kanon-Module. Nichts geht ins Netz,
// bis jemand im Kanon-Fenster selbst verbindet. Siegel und Lampen kommen in einem eigenen Stück auf diese Seite.
import { useEffect, useState } from "react";
import { InfoPopover } from "./ui-controls";
import { listLocalDocuments } from "./local-vault";
import { demoActive } from "../lib/demo-workspace";
import { AKTE_GESPERRT, akteOffen, antwortenAn, antwortenAus, antwortStand, einstellungLesen, einstellungMerken, imEigenenNetz } from "./netz-antwort";

const ANTWORT_HILFE = "Andere Geräte in deinem eigenen Netz (z. B. BookLedgerPro mit „Überall suchen“) erfahren, dass die Familienakte etwas Passendes hat. Hinaus geht nur eine Zeile: Titel · Bereich · Datum. Im öffentlichen Netz antwortet die Akte nie. Mit Ausschnitt: dazu ein kurzer Ausschnitt aus dem gelesenen Text. Gesundheit & Pflege und Vorsorge bleiben ohne den dritten Schalter draußen. Nach dem Neuladen ist das Antworten wieder aus.";

/** Fachwörter der Seite, kurz erklärt (Netz-Seite, Wortlaut 2.28.39). */
const NETZ_HINAUS = "Was geht ins Netz?\n• Verbunden wird nur, wenn du „Verbinden …“ antippst und im Fenster selbst verbindest.\n• Hinaus geht dann nur die Visitenkarte: Name und Liste der Lebensbereiche.\n• Unterlagen nur, wenn „Im eigenen Netz antworten“ an ist – und dann nur Titel · Bereich · Datum.";
const WOERTER = "Mycel: der Name des offenen Netzes der SBKIM-Apps. SBKIM: die Familie von Apps, zu der die Familienakte gehört. Knoten: ein Gerät mit einer solchen App. Visitenkarte: dein Gerätename und die Liste deiner Lebensbereiche – keine Unterlagen, keine Einträge. Treffpunkt (Relais): ein Server im Internet, über den sich die Knoten finden.";

type MycelZustand = { eigen?: boolean; geladen: boolean; verbunden: boolean; relais: number; antwortet: boolean; name: string; geraetename: string; fensterOffen: boolean; internet: boolean };
type MycelApi = { starten: () => Promise<boolean>; oeffnen: () => Promise<void>; schliessen: () => void; zustand: () => MycelZustand; setzeGeraetename: (v: string) => void; geraetename: () => string };
const api = () => (window as Window & { FamilienakteMycel?: MycelApi }).FamilienakteMycel;

function klebstoffLaden(): Promise<MycelApi> {
  const da = api(); if (da) return Promise.resolve(da);
  return new Promise((ok, nein) => {
    const s = document.createElement("script");
    s.src = new URL("native/familienakte-mycel.js", document.baseURI).href;
    s.onload = () => { const a = api(); if (a) ok(a); else nein(new Error("Mycel-Klebstoff nicht geladen.")); };
    s.onerror = () => nein(new Error("Mycel-Klebstoff fehlt."));
    document.head.appendChild(s);
  });
}

export function NetzSeite({ kopf, vaultHandle }: { kopf: React.ReactNode; vaultHandle?: FileSystemDirectoryHandle | null }) {
  const [z, setZ] = useState<MycelZustand | null>(null);
  const [fehler, setFehler] = useState("");
  const [name, setName] = useState("");
  const [antwort, setAntwort] = useState(einstellungLesen);
  const [antwortAn, setAntwortAn] = useState(() => antwortStand().an);
  const [antwortText, setAntwortText] = useState("");
  const [antwortLaeuft, setAntwortLaeuft] = useState(false);
  const einschalten = async (e = antwort) => {
    setAntwortLaeuft(true); setAntwortText("Unterlagen werden vorbereitet …");
    try {
      if (!imEigenenNetz()) throw new Error("Antworten gibt es nur im eigenen Netz. Unter „Verbinden …“ › „Netz“ ein eigenes Netz wählen.");
      if (!vaultHandle) throw new Error("Zuerst die Akte öffnen.");
      const docs = await listLocalDocuments(vaultHandle);
      const r = await antwortenAn(docs, e, (i, n) => setAntwortText(`Unterlagen werden vorbereitet: ${i} von ${n}`));
      setAntwortAn(r.ok);
      setAntwortText(r.ok ? `Antwortet im eigenen Netz mit ${r.anzahl} Unterlagen.` : r.reason || "Einschalten ging nicht.");
    } catch (err) { setAntwortAn(false); setAntwortText((err as Error).message); }
    finally { setAntwortLaeuft(false); }
  };
  const schalter = async (neu: Partial<typeof antwort>) => {
    const e = { ...antwort, ...neu }; setAntwort(e); einstellungMerken(e);
    if (antwortAn) await einschalten(e);   // läuft das Antworten, gilt die neue Wahl sofort
  };
  useEffect(() => {
    let aus = false;
    const neu = () => { const a = api(); if (a && !aus) setZ(a.zustand()); };
    window.addEventListener("familienakte:mycel", neu);
    window.addEventListener("pb:network", neu);
    const uhr = window.setInterval(neu, 2000);
    klebstoffLaden().then((a) => { setName(a.geraetename()); return a.starten(); }).then(neu).catch((e: Error) => { if (!aus) setFehler(e.message); });
    // Gesperrt oder abgemeldet: Antworten sofort aus, der vorbereitete Text ist aus dem Speicher (die Prüfung je Frage bleibt zusätzlich)
    const alt = () => !!(globalThis as { __netzSperreAlt?: boolean }).__netzSperreAlt;
    const zu = () => { if (alt() || !antwortStand().an) return; antwortenAus(); if (!aus) { setAntwortAn(false); setAntwortText(AKTE_GESPERRT); } };
    const tresor = () => { if (antwortStand().an) void akteOffen().then((offen) => { if (!offen) zu(); }); };
    window.addEventListener("familienakte:pro-tresor", tresor); window.addEventListener("familienakte:abgemeldet", zu);
    const sperrUhr = window.setInterval(tresor, 5000); // der Tresor kann auch ohne Tipp in der Akte zugehen
    return () => { aus = true; window.clearInterval(sperrUhr); window.removeEventListener("familienakte:pro-tresor", tresor); window.removeEventListener("familienakte:abgemeldet", zu); antwortenAus(); window.removeEventListener("familienakte:mycel", neu); window.removeEventListener("pb:network", neu); window.clearInterval(uhr); api()?.schliessen(); };
  }, []);
  const zeile = (label: string, wert: string, gut: boolean | null) => <div className="fa-netz-zeile"><span>{label}</span><strong className={gut === null ? "" : gut ? "gut" : "aus"}>{wert}</strong></div>;
  return <>
    {kopf}
    <section className="card fa-netz" data-netz-seite>
      <div className="card-heading"><div><span className="ui-heading-help"><h2>Im SBKIM-Netz sichtbar werden</h2><InfoPopover label="Wörter auf dieser Seite erklären" text={WOERTER}/></span></div></div>
      <p className="fa-netz-satz" data-netz-kein-abgleich><strong>Kein Abgleich deiner Daten:</strong> Unterlagen, Einträge, Fristen und Erinnerungen gehen hier nicht auf ein anderes Gerät. Deine Geräte gleichst du unter Sicherheit › „Meine Geräte“ ab.</p>
      <p className="fa-netz-satz ui-heading-help">Beim Öffnen der Akte geht nichts ins Netz. <InfoPopover label="Was ins Netz geht erklären" text={NETZ_HINAUS}/></p>
      {fehler && <p className="fa-netz-fehler" role="alert">{fehler}</p>}
      <div className="fa-netz-zustand" data-netz-zustand>
        {zeile("Bausteine", z?.geladen ? "bereit" : fehler ? "fehlen" : "werden geladen …", z ? z.geladen : null)}
        {zeile("Internet für die App", z ? (z.internet ? "an" : "aus") : "…", z ? z.internet : null)}
        {zeile("Verbindung", z?.verbunden ? `verbunden (${z.relais})` : "keine", z ? z.verbunden : null)}
        {zeile("Netz", z?.eigen ? "eigenes Netz" : "öffentlich", z ? !!z.eigen : null)}
      </div>
      <label className="fa-netz-geraet"><span>Gerätename</span>
        <input type="text" maxLength={40} value={name} data-sbkim-geraetename="1" placeholder="z. B. Tablet Küche (frei wählbar)"
          onChange={(e) => { setName(e.target.value); api()?.setzeGeraetename(e.target.value); }}/>
      </label>
      {z && !z.internet && <p className="fa-netz-hinweis">Das Internet für die App ist aus. Zum Verbinden oben im Kopf das WLAN-Symbol antippen.</p>}
      <button type="button" className="button primary" disabled={!z?.geladen || !z.internet} onClick={() => void api()?.oeffnen()} data-netz-verbinden>Verbinden …</button>
    </section>
    <section className="card fa-netz" data-netz-antwort>
      <div className="card-heading"><div><span className="ui-heading-help"><h2>Im eigenen Netz antworten</h2><InfoPopover label="Antworten erklären" text={ANTWORT_HILFE}/></span></div></div>
      <label className="fa-netz-schalter"><input type="checkbox" checked={antwortAn} disabled={antwortLaeuft || !z?.geladen || demoActive()} data-netz-antworten
        onChange={(ev) => { if (ev.target.checked) void einschalten(); else { antwortenAus(); setAntwortAn(false); setAntwortText("Antworten ist aus."); } }}/>
        <span>Im eigenen Netz antworten <small>(Titel · Bereich · Datum, ab Werk aus)</small></span></label>
      <label className="fa-netz-schalter"><input type="checkbox" checked={antwort.ausschnitt} disabled={antwortLaeuft} data-netz-ausschnitt onChange={(ev) => void schalter({ ausschnitt: ev.target.checked })}/>
        <span>Mit Ausschnitt <small>(kurzer Text aus der Unterlage)</small></span></label>
      <label className="fa-netz-schalter"><input type="checkbox" checked={antwort.gesundheit} disabled={antwortLaeuft} data-netz-gesundheit onChange={(ev) => void schalter({ gesundheit: ev.target.checked })}/>
        <span>Gesundheit einbeziehen <small>(Gesundheit & Pflege, Vorsorge)</small></span></label>
      {z?.geladen && !z.eigen && !antwortAn && <p className="fa-netz-hinweis" data-netz-nur-eigen>Antworten gibt es nur im eigenen Netz. Unter „Verbinden …“ › „Netz“ ein eigenes Netz wählen.</p>}
      {demoActive() && <p className="fa-netz-hinweis">In der Demo antwortet die Akte nicht.</p>}
      {antwortText && <p className="fa-netz-satz" role="status" data-netz-antwort-text>{antwortText}</p>}
    </section>
  </>;
}
