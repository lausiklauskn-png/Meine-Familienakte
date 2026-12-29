"use client";
// Tresor & Backup › Karte „Spracherkennung“ (Nachtsitzung 01.12.2026): Wahl Google / Auf dem Gerät, Stufen Klein/Mittel/Groß,
// „Dieses Gerät“, gemeinsame Ablage (nur Android-APK) und das Testfeld. Vorbild: Mein Mixarium neu/spracherkennung.mjs, im
// Aussehen der Familienakte (Karte, Knöpfe, Info hinter dem Fragezeichen – anfangs zu). Im Testfeld nur gemessene Werte.
import { useEffect, useRef, useState } from "react";
import { Mic, Trash2, FolderOpen, Check } from "lucide-react";
import { InfoPopover } from "./ui-controls";
import { denkt } from "./denkt";
import { aufnehmenSicher } from "./aufnahme-sicher";
import { createDictationSession, speechConstructor, type SpeechBrowser } from "../lib/browser-dictation";
import {
  STUFEN_FOLGE, erkenne, freigeben, geladeneStufe, ladeGroesse, mb, probesatz, rechenStand, speicherUrteil, stufeLaden,
  stufeLoeschen, stufenName, trefferquote, urteilText, type Aufnahme, type Stufe,
} from "../lib/sprachkern/spracherkennung.mjs";
import { WHISPER_ORDNER, andereApps, entfernen, hfUrl, holen, paket, weiterNachStart } from "../lib/sprachkern/modellablage.mjs";
import {
  APP_NAME, EREIGNIS, WEITER_SCHLUESSEL, ablageNativ, ablageWaehlen, aktuellerStand, bedeutungImApp, bedeutungInAblage, bedeutungTeilen,
  SPRECH_SPRACHEN, mikro, sprechSprache, sprechSpracheSetzen, srStand, wahl, wahlSetzen, windowsSapi, type SrStand,
} from "./spracherkennung";
import { ANDROID_EREIGNIS, androidGewaehlt, androidKonstruktor, androidWaehlen } from "./android-erkennung";
import { androidMoeglich } from "../lib/sprache/android-diktat";
import { mikrofonSichern, mikrofonVorschalten, mikrofonWahl, mikrofone, type Mikrofon } from "../lib/sprache/mikrofon";

const MODELL: Record<Stufe, string> = { klein: "Whisper base", mittel: "Whisper small", gross: "Whisper large-v3-turbo" };
const SPRACHEN = SPRECH_SPRACHEN;
const HILFE = "Welche Erkennung schreibt, was du ins Mikrofon sprichst.\n• „Auf dem Gerät“ wird wählbar, sobald eine Stufe (Klein, Mittel oder Groß) geladen ist.\n• Android (nur in der Android-App, dort ab Werk): Androids Erkennung ohne Fenster – hört, bis du noch einmal tippst, Pausen sind erlaubt, und nimmt das gewählte Mikrofon (auch Bluetooth).\n• Google (ab Werk im Browser): das heutige Mikrofon der App – in der Android-App das Sprachfenster von Android, im Browser die Erkennung von Google. Der Ton geht dafür an Google.\n• Windows (nur in der Windows-App): die Spracherkennung von Windows, ganz auf dem Gerät, hört nur das Standardmikrofon. Unter Windows ist „Auf dem Gerät“ meist deutlich besser und nimmt das gewählte Mikrofon.\n• Auf dem Gerät: ein Whisper-Modell rechnet in diesem Gerät, ohne Netz. Es wird einmal geladen (fester Stand, Prüfsumme). In den Arbeitsspeicher kommt es nur, wenn du sprichst; ist die App im Hintergrund, wird es freigegeben. Whisper rechnet nach dem Sprechen, je nach Gerät dauert das Sekunden bis über eine Minute. Ruhe geht nicht an das Modell, weil Whisper sonst Sätze erfindet.\n• Mittel ist empfohlen. Groß ist genauer, aber deutlich langsamer und braucht viel Speicher.\n• Testfeld: denselben Satz zweimal sprechen, einmal für Google, einmal für Whisper. Dort stehen nur gemessene Werte.";
const ABLAGE_HILFE = "Gemeinsame Ablage für alle Pro-Apps (nur in der Android-App): Lege in der Ordnerwahl einen Ordner „KI-Modelle“ an (z. B. auf der SD-Karte) und wähle ihn. Alle Apps wählen denselben. Darin liegen „Whisper-Sprachmodelle“ und „Bedeutungsmodelle“ mit einer Notiz LIESMICH.txt. Vor jedem Download sieht die App dort nach; was schon da ist, wird ohne Download übernommen. Schon geladene Stufen ziehen beim Wählen aus dem Speicher der App um. Beim Deinstallieren bleibt der Ordner stehen, damit die anderen Apps das Modell behalten.";

type Zeile = { weg: "google" | "android" | Stufe; text?: string; ms?: number | null; quote?: number; kerne?: number; hinten?: boolean; hinweis?: string };

export function SpracherkennungKarte() {
  const [sprich, setSprich] = useState(sprechSprache);
  const [s, setS] = useState<SrStand>(aktuellerStand());
  const [w, setW] = useState(wahl());
  const [laedt, setLaedt] = useState<{ stufe: Stufe | "ablage" | "bedeutung"; anteil: number; text: string } | null>(null);
  const [meldung, setMeldung] = useState("");
  const [bed, setBed] = useState<{ app: boolean; ablage: boolean }>({ app: false, ablage: false });
  const [offen, setOffen] = useState(false);
  const [sprache, setSprache] = useState("de-DE");
  const [nr, setNr] = useState(0);
  const [eigen, setEigen] = useState<string | null>(null);
  const [laeuft, setLaeuft] = useState<"" | "google" | "android" | "hoert" | "rechnet">("");
  // Spracheingabe aus dem Familienbüro (02.12.2026): „Android“ ohne Fenster und die Wahl des Mikrofons (auch Bluetooth).
  const androidDa = androidMoeglich(window);
  // Windows-App (02.12.2026): dort ist der erste Weg die Windows-Spracherkennung, nicht Google.
  const winDa = windowsSapi(), G = winDa ? "Windows" : "Google";
  const [androidAn, setAndroidAn] = useState(androidGewaehlt);
  const [mikros, setMikros] = useState<Mikrofon[]>([]);
  const [mikroId, setMikroId] = useState(mikrofonWahl);
  useEffect(() => {
    mikrofonVorschalten(window);
    const lesen = () => void mikrofone(window).then(setMikros);
    const an = () => setAndroidAn(androidGewaehlt());
    lesen(); navigator.mediaDevices?.addEventListener?.("devicechange", lesen); window.addEventListener(ANDROID_EREIGNIS, an);
    return () => { navigator.mediaDevices?.removeEventListener?.("devicechange", lesen); window.removeEventListener(ANDROID_EREIGNIS, an); };
  }, []);
  const androidJetzt = androidDa && androidAn;
  const [zeilen, setZeilen] = useState<Zeile[]>([]);
  const aufn = useRef<Aufnahme | null>(null), goo = useRef<{ stop: () => void } | null>(null), losRef = useRef<HTMLDivElement | null>(null);
  const nativ = ablageNativ();
  const gb = (() => { const n = Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory); return Number.isFinite(n) && n > 0 ? n : null; })();
  const irgendeine = STUFEN_FOLGE.some((x) => s.da[x]);
  const geladen = STUFEN_FOLGE.filter((x) => s.da[x]);
  const satz = eigen != null ? eigen : probesatz(sprache, nr, "kueche");
  const googleDa = !!speechConstructor(window as unknown as SpeechBrowser);

  const neu = async () => { const n = await srStand(); setS(n); setW(wahl()); if (n.ablage.gewaehlt) setBed({ app: await bedeutungImApp(), ablage: await bedeutungInAblage() }); else setBed({ app: await bedeutungImApp(), ablage: false }); };
  useEffect(() => {
    void neu();
    if (weiterNachStart({ schluessel: WEITER_SCHLUESSEL })?.wo === "testfeld") setOffen(true);
    const h = () => setW(wahl()); window.addEventListener(EREIGNIS, h); return () => window.removeEventListener(EREIGNIS, h);
  }, []);

  const setzen = (n: Partial<typeof w>) => { const x = { ...wahl(), ...n }; wahlSetzen(x); setW(x); };
  const fort = (stufe: Stufe | "ablage" | "bedeutung") => (text: string, anteil: number) => setLaedt({ stufe, anteil, text });

  async function laden(x: Stufe) {
    if (laedt) return;
    setMeldung(""); setLaedt({ stufe: x, anteil: 0, text: "" });
    try {
      if (s.ablage.gewaehlt && nativ) {
        // Erst im gemeinsamen Ordner nachsehen (eine andere App hat die Stufe vielleicht schon), dann laden.
        const p = paket(x);
        const e = await holen(nativ, p, { app: APP_NAME, fortschritt: (a, g, t) => fort(x)(`${mb(g)} von ${mb(t)} MB`, a), quelle: (d) => fetch(hfUrl(p, d)) });
        setMeldung(e === "vorhanden" ? `${stufenName(x)} lag schon im Ordner und ist übernommen.` : `${stufenName(x)} ist geladen und geprüft.`);
      } else {
        await stufeLaden(x, { fortschritt: (a, g, t) => fort(x)(`${mb(g)} von ${mb(t)} MB`, a) });
        try { await navigator.storage?.persist?.(); } catch { /* der Browser darf nein sagen */ }
        setMeldung(`${stufenName(x)} ist geladen und geprüft.`);
      }
      if (wahl().weg !== "geraet") setzen({ stufe: x });
    } catch (f) {
      setMeldung((f as Error)?.name === "PinFehler" ? "Die geladene Datei stimmt nicht mit der Prüfsumme überein und wurde gelöscht." : "Laden hat nicht geklappt. Google bleibt.");
    } finally { setLaedt(null); await neu(); }
  }
  async function loeschen(x: Stufe) {
    if (s.ablage.gewaehlt && nativ && s.ablage.von[x] !== undefined) {
      const andere = await andereApps(nativ, WHISPER_ORDNER, APP_NAME).catch(() => [] as string[]);
      if (!window.confirm(andere.length ? `${stufenName(x)} wird auch von ${andere.join(", ")} benutzt. Trotzdem löschen?` : `${stufenName(x)} löschen? Gibt ${mb(s.platz[x])} MB frei.`)) return;
      if (geladeneStufe() === x) freigeben(); await entfernen(nativ, paket(x), APP_NAME);
    } else {
      if (!window.confirm(`${stufenName(x)} löschen? Gibt ${mb(s.platz[x])} MB frei. Du kannst die Stufe später wieder laden.`)) return;
      if (geladeneStufe() === x) freigeben(); await stufeLoeschen(x);
    }
    await neu();
  }
  async function ablage() {
    if (laedt) return;
    setMeldung(""); setLaedt({ stufe: "ablage", anteil: 0, text: "" });
    try { const m = await ablageWaehlen(fort("ablage")); if (m) setMeldung(m); } finally { setLaedt(null); await neu(); }
  }
  async function teilen() {
    if (laedt) return; setLaedt({ stufe: "bedeutung", anteil: 0, text: "" });
    try { const e = await bedeutungTeilen(fort("bedeutung")); setMeldung(e === "nichts" ? "Im Speicher der App liegt kein Bedeutungsmodell (Sinn-Suche, Stufe klein)." : e === "vorhanden" ? "Das Bedeutungsmodell lag schon in der Ablage." : "Das Bedeutungsmodell liegt jetzt auch in der Ablage."); }
    catch (f) { setMeldung((f as Error)?.name === "PinFehler" ? "Die Datei stimmt nicht mit der Prüfsumme überein." : "Hat nicht geklappt."); }
    finally { setLaedt(null); await neu(); }
  }

  /* ---------- Testfeld ---------- */
  const zeile = (weg: Zeile["weg"], r: { text?: string; ms?: number | null; hinweis?: string }, k: string): Zeile => !r.text ? { weg, hinweis: r.hinweis } : { weg, text: r.text, ms: r.ms ?? null, quote: trefferquote(satz, r.text, k).quote };
  const setzeZeile = (z: Zeile) => setZeilen((alt) => alt.filter((y) => y.weg !== z.weg).concat(z));
  /** Google über DENSELBEN Weg wie das Diktat der App (createDictationSession mit der Erkennung des Fensters): am Tab S6 ging Google
   *  im Testfeld des Mixariums mit einer eigenen Erkennung nie. Dauer: zwischen den letzten zwei Ergebnissen (sonst „—“). */
  function googleLos(art: "google" | "android" = "google") {
    const k = sprache.split("-")[0];
    let text = "", letzte = 0, davor = 0, fehler = "", ende = false;
    setLaeuft(art);
    const fertig = () => { if (ende) return; ende = true; goo.current = null; setLaeuft(""); setzeZeile(zeile(art, text ? { text, ms: davor && letzte ? letzte - davor : null } : { hinweis: fehler || (art === "android" ? "Android hat nichts erkannt" : `${G} hat nichts erkannt`) }, k)); };
    const sitzung = createDictationSession({
      constructor: () => art === "android" ? androidKonstruktor() : speechConstructor(window as unknown as SpeechBrowser), online: () => true,
      onText: (t) => { text = t; davor = letzte; letzte = Date.now(); },
      onState: (an) => { if (!an && text) setTimeout(fertig, 400); },
      onHint: (t, err) => { if (err) { fehler = t; setTimeout(fertig, 0); } },
    });
    goo.current = { stop: () => { sitzung.stop(); setTimeout(fertig, 1200); } };
    sitzung.start("", false);
  }
  async function whisperLos() {
    if (!geladen.length) return;
    if (!(await mikro("testfeld"))) { setMeldung("Ohne Mikrofon-Erlaubnis geht es nicht."); return; }
    const k = sprache.split("-")[0];
    setLaeuft("hoert");
    aufn.current = aufnehmenSicher({ maxSek: 60, stilleEnde: Infinity });   /* hört bis „Fertig“ (Luft holen beendet nichts) */
    let ton: { audio: Float32Array };
    try { ton = await aufn.current.fertig; } catch (e) { aufn.current = null; setLaeuft(""); setMeldung(`Mikrofon: ${String((e as Error)?.message || e)}`); return; }
    aufn.current = null; setLaeuft("rechnet");
    for (const x of geladen) {
      try {
        if (geladeneStufe() !== x) { denkt(losRef.current, `${stufenName(x)}: Modell lädt …`); await stufeLaden(x); }
        denkt(losRef.current, `${stufenName(x)}: Modell erkennt …`);
        const r = await erkenne(ton.audio, { stufe: x, sprache: k }), rs = rechenStand();
        setzeZeile(r.stille ? { weg: x, hinweis: "Nur Ruhe gehört, nichts erkannt" } : { ...zeile(x, r, k), kerne: rs.kerne, hinten: rs.worker });
      } catch (e) { setzeZeile({ weg: x, hinweis: `Fehler beim Rechnen: ${String((e as Error)?.message || e).slice(0, 80)}` }); }
      denkt(losRef.current, "");
    }
    setLaeuft("");
  }
  const stopp = () => { aufn.current?.stopp(); goo.current?.stop(); };
  const nehmen = (weg: Zeile["weg"]) => { if (weg === "google" || weg === "android") { setzen({ weg: "google" }); androidWaehlen(weg === "android"); } else setzen({ weg: "geraet", stufe: weg }); setMeldung(weg === "google" ? "Spracherkennung: Google" : weg === "android" ? "Spracherkennung: Android" : `Spracherkennung: ${stufenName(weg)} auf dem Gerät`); };
  const sek = (ms?: number | null) => ms == null ? "—" : `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
  const oben: Array<Zeile["weg"]> = androidDa ? (androidJetzt ? ["android", "google"] : ["google", "android"]) : ["google"];
  const reihen: Array<Zeile["weg"]> = w.weg === "geraet" ? [...geladen, ...oben] : [...oben, ...geladen];

  return <section className="card spracherkennung-karte" data-spracherkennung>
    <div className="card-heading"><span className="ui-heading-help"><h2><Mic size={18} aria-hidden="true"/> Spracherkennung</h2><InfoPopover label="Spracherkennung erklären" text={HILFE}/></span></div>
    <div className="sr-wahl" role="radiogroup" aria-label="Spracherkennung">
      <button type="button" className="chip" role="radio" aria-checked={w.weg !== "geraet" && !androidJetzt} data-sr-weg="google" onClick={() => { setzen({ weg: "google" }); if (androidDa) androidWaehlen(false); }}>{G}</button>
      {androidDa && <button type="button" className="chip" role="radio" aria-checked={w.weg !== "geraet" && androidJetzt} data-sr-weg="android" onClick={() => { setzen({ weg: "google" }); androidWaehlen(true); }}>Android</button>}
      <button type="button" className="chip" role="radio" aria-checked={w.weg === "geraet"} data-sr-weg="geraet" disabled={!irgendeine} title={irgendeine ? undefined : "Wird wählbar, sobald eine Stufe geladen ist"} onClick={() => setzen({ weg: "geraet", stufe: s.da[w.stufe] ? w.stufe : STUFEN_FOLGE.find((x) => s.da[x]) || "mittel" })}>Auf dem Gerät</button>
    </div>
    <label className="sr-zeile sr-mikrofon" data-sr-sprich><strong>Ich spreche:</strong> <select value={sprich} onChange={(e) => { sprechSpracheSetzen(e.currentTarget.value); setSprich(e.currentTarget.value); }} aria-label="Ich spreche">{SPRECH_SPRACHEN.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
    <ul className="sr-stufen">
      {STUFEN_FOLGE.map((x) => {
        const u = speicherUrteil(x, gb), jetzt = w.weg === "geraet" && w.stufe === x, hier = laedt?.stufe === x, imOrdner = s.ablage.gewaehlt && s.ablage.von[x] !== undefined && s.da[x];
        const unter = hier ? `wird geladen: ${Math.round(laedt!.anteil * 100)} %${laedt!.text ? ` · ${laedt!.text}` : ""}` : imOrdner ? (s.ablage.von[x] ? `vorhanden (von ${s.ablage.von[x]} geladen) · ${mb(s.platz[x])} MB` : `vorhanden · ${mb(s.platz[x])} MB`) : s.da[x] ? `geladen · belegt ${mb(s.platz[x])} MB` : `${mb(ladeGroesse(x))} MB`;
        // HS2 14.12.2026: je Stufe EINE schlanke Zeile – „Mittel · empfohlen · 249 MB [Laden]“; der Modellname steht im Tooltip.
        return <li key={x} className="sr-stufe" data-sr-stufe={x} title={`${MODELL[x]} · Download ${mb(ladeGroesse(x))} MB`}>
          <span className="sr-name"><span>{stufenName(x)}{x === "mittel" ? <em className="sr-marke"> · empfohlen</em> : u === "knapp" || u === "zu-wenig" ? <em className="sr-marke warn"> · {u === "knapp" ? "knapp" : "zu wenig Speicher"}</em> : null}<small> · {unter}</small></span></span>
          <span className="sr-knoepfe">{hier ? null : s.da[x]
            ? <>{jetzt ? <span className="sr-an"><Check size={15} aria-hidden="true"/> in Gebrauch</span> : <button type="button" className="button secondary sr-klein" onClick={() => nehmen(x)}>Nehmen</button>}<button type="button" className="icon-button sr-weg" aria-label={`${stufenName(x)} löschen`} title={`${stufenName(x)} löschen`} onClick={() => void loeschen(x)}><Trash2 size={17}/></button></>
            : <button type="button" className={`button ${x === "mittel" ? "primary" : "secondary"} sr-klein`} disabled={!!laedt} data-sr-laden={x} title={`${stufenName(x)} herunterladen (${mb(ladeGroesse(x))} MB)`} onClick={() => void laden(x)}>Laden</button>}</span>
        </li>;
      })}
    </ul>
    <label className="sr-zeile sr-mikrofon" data-sr-mikrofon><strong>Mikrofon:</strong> <select value={mikroId} onChange={(e) => { const id = e.currentTarget.value; mikrofonSichern(id); setMikroId(id); }} aria-label="Mikrofon"><option value="">Mikrofon des Geräts</option>{mikros.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>{w.weg !== "geraet" && !androidJetzt && mikroId ? <small> {winDa ? "Windows hört nur das Standardmikrofon von Windows; das gewählte nimmt „Auf dem Gerät“." : "Google hört das Mikrofon des Geräts."}</small> : null}</label>
    {winDa && w.weg !== "geraet" && <p className="sr-zeile sr-windows" data-sr-windows><strong>Unter Windows besser:</strong> „Auf dem Gerät“ (Mittel laden). Die Windows-Spracherkennung erkennt schlecht und hört nur das Standardmikrofon; Whisper rechnet auf dem Gerät und nimmt das oben gewählte Mikrofon (USB, Bluetooth, Headset).</p>}
    <p className="sr-zeile" data-sr-geraet><strong>Dieses Gerät:</strong> {urteilText(speicherUrteil(w.stufe, gb), gb)}{speicherUrteil(w.stufe, gb) === "zu-wenig" ? ` · Die Erkennung kann scheitern; dann bleibt ${G}.` : ""}</p>
    {nativ && <div className="sr-ablage" data-sr-ablage>
      <p className="sr-zeile"><FolderOpen size={16} aria-hidden="true"/> <strong>Ablage:</strong> {s.ablage.gewaehlt ? `„${WHISPER_ORDNER}“ in ${s.ablage.ort || "?"}` : "Speicher dieser App"} <InfoPopover label="Gemeinsame Ablage erklären" text={ABLAGE_HILFE}/></p>
      {!s.ablage.gewaehlt && <p className="sr-hin">Lege einen Ordner <strong>KI-Modelle</strong> an und wähle ihn. Alle Apps wählen denselben.</p>}
      <div className="button-row"><button type="button" className="button secondary" disabled={!!laedt} data-sr-ablage-waehlen onClick={() => void ablage()}>{s.ablage.gewaehlt ? "Ablage ändern" : "Ablage wählen"}</button>
        {s.ablage.gewaehlt && bed.app && !bed.ablage && <button type="button" className="button secondary" disabled={!!laedt} onClick={() => void teilen()}>Bedeutungsmodell in die Ablage legen</button>}</div>
      {(laedt?.stufe === "ablage" || laedt?.stufe === "bedeutung") && <p className="sr-hin" role="status">{Math.round(laedt.anteil * 100)} % · {laedt.text}</p>}
      {s.ablage.gewaehlt && <p className="sr-hin">Das Modell liegt in „{WHISPER_ORDNER}“ in {s.ablage.ort || "?"} und bleibt beim Deinstallieren erhalten. Löschen über den Mülleimer oder die Datei-App.</p>}
      {s.ablage.gewaehlt && <p className="sr-hin" data-sr-bedeutung>Bedeutungsmodell (Sinn-Suche): {bed.ablage ? "liegt in der Ablage" : bed.app ? "nur im Speicher dieser App" : "nicht geladen"}.</p>}
    </div>}
    {meldung && <p className="sync-message" role="status" data-sr-meldung>{meldung}</p>}
    <button type="button" className="button secondary" aria-expanded={offen} data-sr-test onClick={() => setOffen(!offen)}><Mic size={17}/> Testfeld</button>
    {offen && <div className="sr-test" data-sr-testfeld>
      <div className="sr-kopf">
        <label>Sprache des Satzes <select value={sprache} onChange={(e) => { setSprache(e.currentTarget.value); setNr(0); setZeilen([]); }}>{SPRACHEN.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></label>
        <span className="sr-chips"><button type="button" className="chip" aria-pressed={eigen == null} onClick={() => { setEigen(null); setNr(0); setZeilen([]); }}>Beispiel</button><button type="button" className="chip" onClick={() => { setEigen(null); setNr(nr + 1); setZeilen([]); }}>Anderer Satz</button><button type="button" className="chip" aria-pressed={eigen != null} onClick={() => { if (eigen == null) setEigen(""); setZeilen([]); }}>Eigener Satz</button></span>
      </div>
      {eigen != null ? <textarea className="sr-eigen" rows={2} dir="auto" aria-label="Eigener Satz" value={eigen} onChange={(e) => setEigen(e.currentTarget.value)}/> : <p className="sr-satz" dir="auto" data-sr-satz>„{satz}“</p>}
      <p className="sr-hin">Tippe auf „Google“ und sprich den Satz, dann auf „Fertig“. Danach dasselbe mit „Whisper“. Es hört erst auf, wenn du „Fertig“ tippst.</p>
      <div className="sr-los button-row" ref={losRef}>{laeuft
        ? <><button type="button" className="button primary" disabled><Mic size={17}/> {laeuft === "google" ? `${G} hört zu …` : laeuft === "android" ? "Android hört zu …" : laeuft === "hoert" ? "Whisper hört zu …" : "Erkennt …"}</button>{(laeuft === "hoert" || laeuft === "google" || laeuft === "android") && <button type="button" className="button secondary" data-sr-fertig onClick={stopp}>Fertig</button>}</>
        : <><button type="button" className="button primary" data-sr-los="google" disabled={!googleDa || !satz.trim()} onClick={() => googleLos("google")}><Mic size={17}/> {G}</button>{androidDa && <button type="button" className="button primary" data-sr-los="android" disabled={!satz.trim()} onClick={() => googleLos("android")}><Mic size={17}/> Android</button>}<button type="button" className="button primary" data-sr-los="geraet" disabled={!geladen.length || !satz.trim()} onClick={() => void whisperLos()}><Mic size={17}/> Whisper</button></>}</div>
      <div className="sr-ergebnisse">{reihen.map((weg) => {
        const r = zeilen.find((z) => z.weg === weg) || { weg } as Zeile, name = weg === "google" ? G : weg === "android" ? "Android" : stufenName(weg);
        return <article key={weg} className="sr-karte" data-sr-ergebnis={weg}>
          <h3>{name}</h3>
          <p className="sr-text" dir="auto">{r.text != null ? (r.text || "—") : <span className="sr-leer">{r.hinweis || (weg === "google" && !googleDa ? "gibt es hier nicht" : "noch nicht gesprochen")}</span>}</p>
          <dl className="sr-werte"><div><dt>Dauer</dt><dd>{r.text ? sek(r.ms) : "—"}</dd></div><div><dt>Trefferquote</dt><dd data-sr-quote>{r.text && r.quote != null ? `${Math.round(r.quote * 100)} %` : "—"}</dd></div>
            {r.kerne ? <div><dt>Kerne</dt><dd>{r.kerne}{r.kerne === 1 ? " · mehr lässt das Gerät nicht zu" : ""}{r.hinten ? "" : " · im Vordergrund"}</dd></div> : null}
            <div><dt>Platz</dt><dd>{weg === "google" || weg === "android" ? "—" : s.platz[weg] ? `${mb(s.platz[weg])} MB` : "—"}</dd></div></dl>
          {r.text && <button type="button" className="button secondary sr-klein" onClick={() => nehmen(weg)}>{weg === "google" ? `${G} nehmen` : weg === "android" ? "Android nehmen" : "Diese Stufe nehmen"}</button>}
        </article>;
      })}</div>
      <p className="fine-print">{geladen.length ? "" : `Noch keine Stufe geladen: im Vergleich steht nur ${G}. `}Nur gemessene Werte. Dauer: bei Whisper die Rechenzeit, bei Google die Zeit bis zum letzten Ergebnis. Trefferquote: Anteil der Wörter des Satzes, die richtig ankamen. Platz: was die Stufe im Speicher belegt.</p>
    </div>}
  </section>;
}
