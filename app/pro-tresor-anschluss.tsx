import { Ort } from "./datentraeger";
import { mehrOffenAbWerk } from "./zweiter-ort-karte";
import { nichtGemeinsam } from "./uebergabe-ort";
import { GEMEINSAMER_NAME } from "../lib/gemeinsamer-tresor";
import { ProVerbundAnschluss } from "./pro-verbund-anschluss";
import { Fortschritt } from "./fortschritt";
import { useEffect, useRef, useState } from "react";
import { akteUmziehenStarten, umzugNachholen, umzugSichtbar } from "./akten-umzug";
import { Lock, LockOpen } from "lucide-react";
import { proTresor, proTresorCode, proTresorEinrichtenVerfuegbar, proTresorMeldung, proTresorVerfuegbar, type ProTresorZustand } from "./pro-tresor";
import { ProTresorWoLiegtWas, PRO_TRESOR_FACH } from "./pro-tresor-hilfe";
import { eigeneAusserhalb, umzugStarten, useTresorUmzug } from "./tresor-umzug";
import { TresorBefundZeile } from "./tresor-befund";
import { Weglegen } from "./weglegen";
import { readLocalDocumentFile, readLocalVaultData, readProDocumentVault, setProDocumentVault } from "./local-vault";
import { istProOriginal } from "./pro-tresor";
import { useResolveActivity } from "./ui-activity";
import { InfoPopover } from "./ui-controls";
import { askConfirm } from "./page-dialogs";
import { sperrKnopf } from "./gesperrt";
import { AKTE_NEU_OEFFNEN, ORGANIZER_LEEREN, speicherFehler, type SpeicherFehler } from "../lib/speicher-fehler";

const ERKLAERUNG = "Verbindet einen vorhandenen Tresor von Workflow PDF Pro, Private Brain Pro oder BookLedgerPro. Der Ordner kann im Gerät, auf SD-Karte, USB oder in einem freigegebenen Laufwerk liegen, soweit das Betriebssystem ihn freigibt. Aktenregister und kleine Arbeitsstände bleiben im bisherigen Aktenordner. Vorhandene Dateien werden nicht automatisch verschoben. Backup und Export enthalten lesbare Originale im ausdrücklich gewählten Sicherungsordner.";

/** Kleines eigenes Modul: bestehender Aktenbestand und nativer Pro-Anschluss bleiben unterscheidbar. */
/** Sicherung einfach (Klaus 04.12.2026): auf „Tresor & Backup“ zeigt der Tresor nur Ort, Zustand und Sperren („kurz“); Kennung,
 *  „Anderen Speicher wählen“ (= Arbeitsplatz umziehen, mit Warnsatz) und „Neue Originale wieder im bisherigen Aktenordner“ stehen unter
 *  „Mehr Möglichkeiten“ („mehr“); die Zusammenarbeit mit den Pro-Apps unter Einstellungen › Pro-Apps („proapps“). Ohne `teil`: alles. */
export function ProTresorAnschluss({ aktenHandle = null, onChange, onDokumente, teil, appSpeicher = false }: { aktenHandle?: FileSystemDirectoryHandle | null; onChange?: () => void; onDokumente?: () => void; teil?: "kurz" | "mehr" | "proapps"; /** Die Akte liegt im Speicher der App (OPFS): sagt die Karte selbst, statt einer losen Zeile darunter (HS3 15.12.2026). */ appSpeicher?: boolean }) {
  const resolveActivity = useResolveActivity();
  const [stand, setStand] = useState<ProTresorZustand>({ status: "getrennt" });
  const [busy, setBusy] = useState(false);
  const [auf, setAuf] = useState(mehrOffenAbWerk);
  const [meldung, setMeldung] = useState("");
  const [abgebrochen, setAbgebrochen] = useState(false);
  const [bestaetigung, setBestaetigung] = useState("");
  const [zuordnung, setZuordnung] = useState<{ handle: FileSystemDirectoryHandle | null; id: string | null }>({ handle: null, id: null });
  const ziel = zuordnung.handle === aktenHandle ? zuordnung.id : null;
  // Zahlen für „Wo liegt was?“: Unterlagen der geöffneten Akte und davon im Pro-Tresor; neu gelesen bei jeder Änderung.
  const [zahlen, setZahlen] = useState<{ gesamt: number; imTresor: number; aussen: number } | undefined>(undefined);
  const umzug = useTresorUmzug();
  const [zurueckVon, setZurueckVon] = useState<string | null>(null);
  useEffect(() => {
    if (!aktenHandle) { setZahlen(undefined); return; }
    let lebt = true;
    const lesen = () => { void readLocalVaultData(aktenHandle).then((d) => { if (lebt) setZahlen({ gesamt: d.documents.length, imTresor: d.documents.filter((x) => istProOriginal(x.storedPath)).length, aussen: eigeneAusserhalb(d) }); }).catch(() => { if (lebt) setZahlen(undefined); }); };
    lesen();
    for (const n of ["familienakte:pro-tresor", "familienakte:dateien", "familienakte:pro-eingang"]) window.addEventListener(n, lesen);
    return () => { lebt = false; for (const n of ["familienakte:pro-tresor", "familienakte:dateien", "familienakte:pro-eingang"]) window.removeEventListener(n, lesen); };
  }, [aktenHandle]);
  const verfuegbar = proTresorVerfuegbar();
  const einrichtenMoeglich = proTresorEinrichtenVerfuegbar();
  useEffect(() => {
    if (stand.status === "offen" && stand.id) resolveActivity("pro-tresor-anschluss");
  }, [stand.status, stand.id, resolveActivity]);
  // 2.28.121 A2 (Klaus 15.12.2026: roter fester Satz bei vollem Speicher): der echte Grund und „Neu lesen“, bei Speicherdruck dazu „Organizer leeren“.
  const [lesefehler, setLesefehler] = useState<SpeicherFehler | null>(null);
  const [neuLesen, setNeuLesen] = useState(0);
  useEffect(() => {
    let lebt = true;
    if (aktenHandle) void readProDocumentVault(aktenHandle).then((id) => { if (lebt) { setZuordnung({ handle: aktenHandle, id }); setLesefehler(null); } }).catch((e) => { if (lebt) setLesefehler(speicherFehler(e)); });
    return () => { lebt = false; };
  }, [aktenHandle, neuLesen, umzug?.laeuft]); // ein Umzug, den eine andere Seite begann, setzt die Ablage mit
  const lesefehlerZeile = lesefehler && <p role="alert" className="pro-tresor-meldung" data-pro-tresor-lesefehler data-voll={lesefehler.voll || undefined}>
    Ablage der Akte nicht lesbar: {lesefehler.voll ? "Speicher der App ist voll" : "gerade nicht lesbar"}. <InfoPopover text={`Technischer Grund: ${lesefehler.grund}`} label="Technischer Grund"/>{" "}
    <button className="button secondary" type="button" data-pro-tresor-neu-lesen onClick={() => { window.dispatchEvent(new Event(AKTE_NEU_OEFFNEN)); setNeuLesen((n) => n + 1); }}>Neu lesen</button>
    {lesefehler.voll && <>{" "}<button className="button secondary" type="button" data-organizer-leeren onClick={() => window.dispatchEvent(new Event(ORGANIZER_LEEREN))}>Organizer leeren</button></>}
  </p>;
  // 2.28.145: Umzug der ganzen Akte (app/akten-umzug.ts), ausgeblendet. Ein begonnener wird bei jedem Öffnen des Tresors still abgeschlossen.
  const [aktenUmzug, setAktenUmzug] = useState<{ laeuft: boolean; text: string; n?: number; gesamt?: number; fehler?: boolean; abschliessen?: boolean } | null>(null);
  const nachholen = useRef(false);
  useEffect(() => {
    if (!aktenHandle || stand.status !== "offen" || nachholen.current) return; nachholen.current = true;
    void umzugNachholen(aktenHandle).then((text) => { if (text) setAktenUmzug({ laeuft: false, fehler: true, abschliessen: true, text }); }, () => undefined).finally(() => { nachholen.current = false; });
  }, [aktenHandle, stand.status, stand.id]);
  async function aktenUmzugLos(abschliessen = false) {
    if (!aktenHandle) return; const akte = aktenHandle; setBusy(true); nachholen.current = true; setAktenUmzug({ laeuft: true, text: "jede Datei wird kopiert und geprüft" });
    try {
      if (abschliessen) { const text = await umzugNachholen(akte, true); setAktenUmzug(text ? { laeuft: false, fehler: true, abschliessen: true, text } : { laeuft: false, text: "✓ Umzug abgeschlossen." }); }
      else { const r = await akteUmziehenStarten(akte, (n, gesamt) => setAktenUmzug({ laeuft: true, text: "kopiert und geprüft", n, gesamt })); setAktenUmzug({ laeuft: false, text: r.text, ...(r.art === "rest" ? { fehler: true, abschliessen: true } : {}) }); }
      setStand(await proTresor.zustand()); setZuordnung({ handle: akte, id: await readProDocumentVault(akte) });
    } catch (e) { setAktenUmzug({ laeuft: false, fehler: true, text: e instanceof Error ? e.message : "Der Umzug hat nicht geklappt. Es wurde nichts umgestellt." }); }
    finally { nachholen.current = false; setBusy(false); onChange?.(); window.dispatchEvent(new Event("familienakte:pro-tresor")); window.dispatchEvent(new Event("familienakte:dateien")); }
  }
  useEffect(() => {
    if (!verfuegbar) return;
    let lebt = true;
    const lesen = () => { void proTresor.zustand().then((s) => { if (lebt) setStand(s); }).catch(() => { if (lebt) setMeldung("Pro-Tresor derzeit nicht erreichbar."); }); };
    lesen();
    const sichtbar = () => { if (document.visibilityState === "visible") lesen(); };
    document.addEventListener("visibilitychange", sichtbar);
    window.addEventListener("familienakte:pro-tresor", lesen);
    return () => { lebt = false; document.removeEventListener("visibilitychange", sichtbar); window.removeEventListener("familienakte:pro-tresor", lesen); };
  }, [verfuegbar]);
  if (!verfuegbar && !ziel) return null;
  async function zielAendern(id: string | null) {
    if (!aktenHandle) return;
    setBusy(true); setMeldung("");
    try { await setProDocumentVault(aktenHandle, id); setZuordnung({ handle: aktenHandle, id: await readProDocumentVault(aktenHandle) }); }
    catch (e) { setMeldung(e instanceof Error ? e.message : "Die neue Dokumentablage wurde nicht gespeichert."); }
    finally { setBusy(false); onChange?.(); }
  }
  async function ausfuehren(aktion: "verbinden" | "einrichten" | "entsperren" | "sperren") {
    // 2.28.145: mit einem anderen Tresor sind die Originale im bisherigen nicht mehr zu öffnen – das steht vorher da, nicht erst danach als Fehler
    if ((aktion === "verbinden" || aktion === "einrichten") && stand.id && zahlen?.imTresor && !await askConfirm(`Anderen Speicher wählen?\n${zahlen.imTresor === 1 ? "1 Original deiner Akte liegt" : `${zahlen.imTresor} Originale deiner Akte liegen`} in diesem Tresor. Verbindest du einen anderen, ${zahlen.imTresor === 1 ? "lässt es" : "lassen sie"} sich dort nicht öffnen, bis du diesen wieder wählst. Gelöscht wird nichts.`)) return;
    setBusy(true); setMeldung(""); setBestaetigung(""); setAbgebrochen(false);
    try {
      const antwort = await proTresor[aktion]() as ProTresorZustand | void;
      // Bestätigung erst nach erneutem Lesen des GEMERKTEN Zustands: gewählt, gespeichert, erreichbar, offen/gesperrt.
      const neu = await proTresor.zustand(); setStand(neu);
      if (aktion === "verbinden" || aktion === "einrichten") {
        const erwartet = antwort && typeof antwort === "object" ? antwort.id : undefined;
        const neuAngelegt = Boolean(antwort && typeof antwort === "object" && antwort.angelegt);
        if (neu.id && (!erwartet || neu.id === erwartet) && (neu.status === "offen" || neu.status === "gesperrt"))
          // Klaus 10.11.: kurz bestätigen; Ort und Kennung stehen schon in der Zustandszeile bzw. hinter „Mehr“.
          setBestaetigung(neuAngelegt ? "✓ Tresor eingerichtet" : aktion === "einrichten" ? "✓ Vorhandenen Tresor gefunden" : "✓ Tresor verbunden");
        else setMeldung(`Die Auswahl wurde nicht bestätigt: ${proTresorMeldung(neu.code || "") || "Der gemerkte Zustand passt nicht zur Auswahl."} Bitte den Ordner erneut wählen.`);
      }
    }
    catch (e) {
      const code = proTresorCode(e); setAbgebrochen(code === "FA_TRESOR_ABGEBROCHEN");
      const grund = proTresorMeldung(code);
      setMeldung(grund || "Der Pro-Tresor wurde nicht verbunden. Vorhandene Dateien bleiben erhalten. Bitte Ordnerfreigabe und Passwort prüfen.");
    }
    finally { setBusy(false); onChange?.(); window.dispatchEvent(new Event("familienakte:pro-tresor")); }
  }
  /** Ein Arbeitsplatz (Klaus 03.12.2026): Originale außerhalb des Tresors umziehen – kopieren, prüfen, erst dann umstellen. Ist er gesperrt, erst entsperren, dann fragen. */
  async function umziehen() {
    if (!aktenHandle || !stand.id || umzug?.laeuft) return; const akte = aktenHandle, tresorId = stand.id;
    if (stand.status === "gesperrt") { await ausfuehren("entsperren"); const s = await proTresor.zustand().catch(() => null); if (s?.status !== "offen" || s.id !== tresorId || !await askConfirm(`Jetzt umziehen?\n${aussenText} Das läuft im Hintergrund weiter, du kannst das Gerät weglegen.`)) return; }
    await umzugStarten(akte, tresorId); setZuordnung({ handle: akte, id: await readProDocumentVault(akte).catch(() => ziel) }); onChange?.();
  }
  const aussenText = zahlen?.aussen ? `${zahlen.aussen} ${zahlen.aussen === 1 ? "Original liegt" : "Originale liegen"} noch außerhalb des Tresors.` : "";
  /** Neue Originale wieder im Aktenordner: vorher fragen, was das heißt, danach „Rückgängig“ (Gerätetest 31.12.2026: angetippt in der Annahme, es gehöre zur Einrichtung). */
  async function zumAktenordner() {
    if (!await askConfirm("Zurück zum Aktenordner?\nNeue Originale liegen dann wieder unverschlüsselt im bisherigen Aktenordner, nicht im Tresor. Was schon im Tresor liegt, bleibt dort.")) return;
    const vorher = ziel; await zielAendern(null); setZurueckVon(vorher);
  }
  const zurueckKnopf = aktenHandle && <>{ziel && <span className="ui-heading-help"><button className="button secondary" type="button" disabled={busy} onClick={() => void zumAktenordner()} data-zum-aktenordner>Zurück zum Aktenordner</button><InfoPopover label="Zurück zum Aktenordner erklären" text="Nur nötig, wenn du ohne Tresor arbeiten willst. Neue Originale werden dann wieder unverschlüsselt im bisherigen Aktenordner abgelegt. Was schon im Tresor liegt, bleibt dort."/></span>}
    {!ziel && zurueckVon && <p role="status" data-aktenordner-zurueck>Neue Originale gehen in den Aktenordner. <button type="button" className="text-button" disabled={busy} onClick={() => { const v = zurueckVon; setZurueckVon(null); void zielAendern(v); }}>Rückgängig</button></p>}</>;
  const umzugMoeglich = Boolean(aktenHandle && verfuegbar && (stand.status === "offen" || stand.status === "gesperrt") && stand.id && zahlen && zahlen.aussen > 0);
  const text = { getrennt: "Noch nicht verbunden", offen: "Entsperrt", gesperrt: "Gesperrt", nicht_erreichbar: "Nicht erreichbar – gewählten Speicher und Ordnerfreigabe prüfen" };
  const statusText = stand.status === "nicht_erreichbar" && stand.code === "FA_TRESOR_FREMDE_KENNUNG" ? proTresorMeldung(stand.code)
    : stand.status === "nicht_erreichbar" && stand.code === "FA_TRESOR_UMGEZOGEN" ? proTresorMeldung(stand.code) : text[stand.status];
  // Liegen Originale außerhalb, gibt es nur EINEN Knopf: der Umzug setzt die Ablage mit (Gerätetest 31.12.2026)
  const empfehlen = Boolean(aktenHandle && stand.status === "offen" && stand.id && ziel !== stand.id && zahlen && !zahlen.aussen && !umzug?.laeuft);
  const dateiLesen = aktenHandle ? (id: string) => readLocalDocumentFile(aktenHandle, id) : undefined;
  if (teil === "proapps") return <section className="card" data-pro-tresor-proapps><h3>Zusammenarbeit mit Pro-Apps</h3><ProVerbundAnschluss stand={stand} dateiLesen={dateiLesen}/></section>;
  if (teil === "mehr") {
    if (!stand.id && !(aktenHandle && (ziel || zurueckVon))) return null;
    return <section className="card" data-pro-tresor-arbeitsplatz>
      <span className="ui-heading-help"><h3>Arbeitsplatz (Pro-Tresor)</h3><InfoPopover label="Arbeitsplatz erklären" text={ERKLAERUNG}/></span>
      {meldung && <p role={abgebrochen ? "status" : "alert"} className={abgebrochen ? "pro-tresor-hinweis" : "pro-tresor-meldung"} data-pro-tresor-meldung>{meldung}</p>}
      {lesefehlerZeile}
      {bestaetigung && <p role="status" data-pro-tresor-bestaetigung>{bestaetigung}</p>}
      {stand.id && <p data-tresor-kennung>Tresorkennung: {stand.id}</p>}
      {ziel && ziel !== stand.id && <p>Neue Originale gehen in den Pro-Tresor {ziel}.</p>}
      {stand.id && <p>Die App merkt sich diesen Ort; nach einem Neustart wird höchstens das Passwort gefragt. Im Hauptordner liegt LIES-MICH.txt.</p>}
      {verfuegbar && stand.id && <><p className="fine-print" data-arbeitsplatz-warnung>Achtung: ein anderer Speicher heißt, die Akte arbeitet künftig dort. Vorhandene Originale bleiben, wo sie sind.</p>
        <div className="button-row">{einrichtenMoeglich
          ? <button className="button secondary" type="button" data-pro-tresor-einrichten disabled={busy} onClick={() => void ausfuehren("einrichten")}>Anderen Speicher wählen …</button>
          : <button className="button secondary" type="button" data-pro-tresor-verbinden disabled={busy} onClick={() => void ausfuehren("verbinden")}>Anderen Pro-Tresor wählen …</button>}</div></>}
      {zurueckKnopf}
    </section>;
  }
  const kurz = teil === "kurz", eigenerTresor = verfuegbar && nichtGemeinsam(stand.ort) && stand.status !== "getrennt";
  // 2.28.152: ist der Tresor offen und nichts zu tun, stehen nur Ort und Zustand da, der Rest unter „Mehr“
  const ruhig = kurz && stand.status === "offen" && !empfehlen && !umzugMoeglich && !umzug && !aktenUmzug && !meldung && !bestaetigung && !lesefehler;
  const titel = eigenerTresor ? "Tresor der Familienakte" : "Gemeinsamer Pro-Tresor", info = <InfoPopover label="Gemeinsamer Pro-Tresor erklären" text={ERKLAERUNG} mehr={<ProTresorWoLiegtWas open stand={verfuegbar ? stand : undefined} zahlen={zahlen} onDokumente={onDokumente}/>}/>;
  const lage = <><span data-pro-tresor-zustand>{statusText}</span>{stand.ort && stand.status !== "getrennt" && <span className="pro-tresor-ort" style={{ overflowWrap: "anywhere" }}> · <Ort ort={stand.ort} da={stand.status === "offen" || stand.status === "gesperrt"}/></span>}</>;
  const rest = <>
    {eigenerTresor && stand.status === "offen" && <p className="fine-print ui-heading-help" data-tresor-eigener><span>Eigener Ordner, alles in Ordnung.</span>
      <InfoPopover label="Gemeinsamen Tresor der Pro-Apps erklären" text={`Deine Akte bleibt in diesem Tresor. Du musst nichts tun.\n• Deine anderen Pro-Apps benutzen „${GEMEINSAMER_NAME}“.\n• Gibst du eine Unterlage an eine andere Pro-App, fragt die App vorher, ob sie in den gemeinsamen Tresor soll – dort findet die andere App sie.\n• Den Ordner deiner Akte bitte nicht löschen: Darin liegen deine Unterlagen.`}/></p>}
    {/* Gerätetest 10.11.: ein Abbruch ist kein Fehler – nicht rot, sondern ein ruhiger Hinweis. */}
    {meldung && (abgebrochen
      ? <p role="status" className="pro-tresor-hinweis" data-pro-tresor-meldung data-abgebrochen>{meldung}</p>
      : <p role="alert" className="pro-tresor-meldung" data-pro-tresor-meldung>{meldung}</p>)}
    {lesefehlerZeile}
    {stand.status === "nicht_erreichbar" && stand.ort && <p>Der gemerkte Ort bleibt gespeichert. Es wird kein anderer Speicher verwendet, bis du selbst einen anderen Tresor wählst.</p>}
    {bestaetigung && <p role="status" data-pro-tresor-bestaetigung>{bestaetigung}</p>}
    {stand.code === "FA_TRESOR_ZUSTAND_BESCHAEDIGT" && <p>Die gemerkte Verbindung ist beschädigt. Bitte den vorhandenen Pro-Tresor neu wählen. Die Tresordateien wurden nicht verändert.</p>}
    <p data-pro-ablage data-tresor-id={ziel || undefined} className={appSpeicher && !ziel ? "ui-heading-help" : undefined}>{ziel ? (ziel === stand.id ? "Neue Originale: verschlüsselt im Tresor." : "Neue Originale: verschlüsselt in einem anderen Pro-Tresor (siehe „Mehr“).") : appSpeicher ? <><span>Neue Originale: im bisherigen Aktenordner.</span><InfoPopover label="Bisherigen Aktenordner erklären" text="Der bisherige Aktenordner liegt im Speicher der App (App-interner Speicher). Neue Originale landen noch dort, bis du „In den Tresor umziehen“ oder „Ablage im Pro-Tresor?“ wählst – dann gehen sie verschlüsselt in den Tresor."/></> : "Neue Originale: im bisherigen Aktenordner."}</p>
    {/* 2.28.121 A6 (Klaus 15.12.2026): bei aktivem Pro-Tresor nur eine Zeile; seit HS3 15.12. in der Karte statt lose darunter. „Browserspeicher“ nie in der App. */}
    {appSpeicher && ziel && <p className="fine-print app-speicher-zeile ui-heading-help" data-app-speicher-zeile><span>App-interner Speicher: nicht benutzt</span><InfoPopover label="App-internen Speicher erklären" text="Neue Originale gehen verschlüsselt in den Pro-Tresor. Im Speicher der App liegt nur das Verzeichnis der Akte (Register und kleine Arbeitsstände)."/></p>}
    {ziel && (!verfuegbar || stand.id !== ziel || stand.status !== "offen") && <p>Für neue Originale und vorhandene Pro-Dateien bitte den zugeordneten Pro-Tresor in der Android- oder Windows-App verbinden und entsperren. Ohne ihn wird kein Ersatzbestand angelegt.</p>}
    {verfuegbar && <div className="button-row">
      {kurz && stand.id ? null : einrichtenMoeglich
        ? <button className={stand.id ? "button secondary" : "button primary"} type="button" data-pro-tresor-einrichten disabled={busy} onClick={() => void ausfuehren("einrichten")}>{stand.id ? "Anderen Speicher wählen …" : "Tresor einrichten – nur Speicher wählen …"}</button>
        : <button className="button secondary" type="button" data-pro-tresor-verbinden disabled={busy} onClick={() => void ausfuehren("verbinden")}>{stand.id ? "Anderen Pro-Tresor wählen …" : "Vorhandenen Pro-Tresor verbinden …"}</button>}
      {stand.status === "gesperrt" && <button className="button primary" type="button" disabled={busy} onClick={() => void ausfuehren("entsperren")} data-pro-tresor-entsperren><Lock size={16} aria-hidden="true"/> Pro-Tresor entsperren …</button>}
      {stand.status === "offen" && <button className="button secondary" type="button" disabled={busy} onClick={() => void ausfuehren("sperren")} data-pro-tresor-sperren><LockOpen size={16} aria-hidden="true"/> Jetzt sperren</button>}
      {/* 2.28.121 „Roter Faden“ (Klaus 15.12.2026): derselbe Text wie die rote Pille oben, rot – er fand den dunkelblauen Knopf nicht. Nach dem Tipp ✓. */}
      {empfehlen && <span className="ui-heading-help"><button className="button knopf-roter-faden" type="button" disabled={busy} data-pro-ablage-waehlen data-roter-faden="Ablage im Pro-Tresor?" onClick={() => void zielAendern(stand.id!)}>Ablage im Pro-Tresor?</button><InfoPopover label="Ablage im Pro-Tresor erklären" text="Neue Originale werden verschlüsselt in diesem Pro-Tresor abgelegt. Vorhandene Dateien bleiben, wo sie sind (Umziehen ist ein eigener Schritt)."/></span>}
    </div>}
    {empfehlen && <p className="ui-heading-help" data-pro-ablage-empfehlung><span><strong>Empfohlen:</strong> Neue Originale im Ordner „{PRO_TRESOR_FACH}“ des Tresors.</span><InfoPopover label="Ablage im Tresor erklären" text={`Neue Originale gehen verschlüsselt in den Ordner „${PRO_TRESOR_FACH}“ dieses Pro-Tresors – das ist der eigene Unterordner der Familienakte; nur sie schreibt dort. Vorhandene Akten bleiben, wo sie sind („In den Tresor umziehen“ holt sie nach). Du kannst jederzeit zurückwechseln.`}/></p>}
    {/* Ein Arbeitsplatz (Klaus 03.12.2026): ruhiger Hinweis statt Kasten, Erklärung hinter ⓘ. */}
    {(umzugMoeglich || umzug) && <div className="tresor-umzug" data-tresor-umzug data-umzug-stand={umzug ? (umzug.laeuft ? "laeuft" : umzug.fehler ? "fehler" : "fertig") : "offen"} role="status">
      {umzug?.laeuft ? <><Fortschritt name="Umzug in den Tresor" n={umzug.n} gesamt={umzug.gesamt} text={umzug.text}/><Weglegen/></> : <span>{umzug ? umzug.text : aussenText}</span>}
      {umzugMoeglich && !umzug?.laeuft && <button type="button" className="button primary" data-tresor-umziehen disabled={busy} onClick={() => void umziehen()}>{stand.status === "gesperrt" ? "Entsperren und umziehen" : "In den Tresor umziehen"}</button>}
      <InfoPopover label="Umzug in den Tresor erklären" text={"Ein Gerät, ein Arbeitsplatz: die Akte arbeitet im Tresor (Ordner „Familienakte“).\n• Jedes Original wird kopiert, zurückgelesen und per Prüfsumme bestätigt.\n• Erst danach stellt die Akte um, immer 25 auf einmal. Endet die App mittendrin, macht der nächste Versuch dort weiter.\n• Was nicht geprüft kopiert werden konnte, bleibt am alten Ort.\n• Der bisherige Aktenordner bleibt, wie er ist – bitte so liegen lassen: dort stehen auch das Verzeichnis der Akte und die Fotos aus dem Tagebuch.\n• Schutz vor Verlust gibt das Backup auf einem anderen Datenträger."}/>
    </div>}
    {(aktenUmzug || (umzugSichtbar() && aktenHandle && stand.status === "offen" && nichtGemeinsam(stand.ort) && ziel === stand.id)) && <p className="fine-print ui-heading-help" data-akten-umzug={aktenUmzug ? aktenUmzug.laeuft ? "laeuft" : aktenUmzug.fehler ? "fehler" : "ergebnis" : "offen"} role="status">
      {aktenUmzug?.laeuft ? <Fortschritt name="Akte zieht um" n={aktenUmzug.n} gesamt={aktenUmzug.gesamt} text={aktenUmzug.text}/> : <span>{aktenUmzug ? aktenUmzug.text : `Deine anderen Pro-Apps benutzen „${GEMEINSAMER_NAME}“.`}</span>}
      {!aktenUmzug?.laeuft && (aktenUmzug?.abschliessen ? <button type="button" className="text-button" {...sperrKnopf(busy ? { grund: "Es läuft noch etwas – einen Moment." } : null, () => void aktenUmzugLos(true))} data-akten-umzug-abschliessen>Umzug abschließen</button>
        : umzugSichtbar() && nichtGemeinsam(stand.ort) && <button type="button" className="text-button" {...sperrKnopf(busy ? { grund: "Es läuft noch etwas – einen Moment." } : null, () => void aktenUmzugLos())} data-akten-umzug-start>Akte dorthin umziehen …</button>)}
    </p>}
    {/* Klaus 10.11.: Technisches und Seltenes hinter „Mehr“ – die Kennung ist kein Schlüssel, gehört aber nicht in jeden Bildschirmfoto. */}
    {!kurz && (stand.id || (aktenHandle && ziel)) && <details className="pro-tresor-mehr" data-pro-tresor-mehr>
      <summary>Mehr</summary>
      {stand.id && <p data-tresor-kennung>Tresorkennung: {stand.id}</p>}
      {ziel && ziel !== stand.id && <p>Neue Originale gehen in den Pro-Tresor {ziel}.</p>}
      {stand.id && <p>Die App merkt sich diesen Ort; nach einem Neustart wird höchstens das Passwort gefragt. Im Hauptordner liegt LIES-MICH.txt.</p>}
      {zurueckKnopf}
    </details>}
    {!kurz && <ProVerbundAnschluss stand={stand} dateiLesen={dateiLesen}/>}
    {einrichtenMoeglich && !stand.id && <p className="fine-print ui-heading-help" data-pro-tresor-einrichten-hinweis>Nur den Speicher wählen – die App findet „Family_Projekt_de“ oder legt ihn an.<InfoPopover label="Wo arbeitest du erklären" text={"Wo arbeitest du auf diesem Gerät? Gerät oder SD-Karte.\n• Die App findet den gemeinsamen Tresor am Inhalt (tresorordner.json) oder legt ihn an.\n• Darin hat jede Pro-App ihren eigenen Unterordner; die Familienakte schreibt nur in „Familienakte“.\n• Alle Pro-Apps nutzen denselben Tresor."}/></p>}
  </>;
  return <section className={`card${ruhig ? " tresor-ruhig" : ""}`} data-pro-tresor data-ruhig={ruhig || undefined}>{ruhig
    ? <><TresorBefundZeile/><details open={auf} onToggle={(e) => setAuf((e.currentTarget as HTMLDetailsElement).open)}><summary><strong data-pro-tresor-titel>{titel}</strong> <span role="status" data-pro-tresor-status>{lage}</span></summary>{info}{rest}</details></>
    : <><span className="ui-heading-help"><h3 data-pro-tresor-titel>{titel}</h3>{info}</span><p role="status" data-pro-tresor-status>{lage}</p><TresorBefundZeile/>{rest}</>}</section>;
}
