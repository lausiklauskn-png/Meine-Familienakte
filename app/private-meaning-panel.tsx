import { useEffect, useRef, useState } from "react";
import { activeMeaningModel, clearMeaningIndex, searchMeaningIndex } from "./private-meaning-index";
import { readMeaningCorpus, type MeaningTarget } from "./private-meaning-corpus";
import { aufbauAbonnieren, aufbauAmOrt, aufbauStand, bedeutungAnhalten, bedeutungAufbauen, bedeutungAuftrag, bedeutungEinrichten, bedeutungLaeuft, bedeutungRuntime, modelleAnschliessen, restText, type AufbauStand } from "./bedeutung-aufbau";
import { getVaultSummary } from "./local-vault";
import { MEANING_MODELS, MODEL_STAGES, deviceModelName, modelDevice, modelImBrowser, modelPlugin, type DeviceMeasurement, type ModelStage, type NativeModelsState } from "./private-meaning-runtime";
import type { SectionId } from "./portal-types";
import { askConfirm } from "./page-dialogs";
import { InfoPopover, SuchFeld } from "./ui-controls";
import { Search } from "lucide-react";
import { ablageGewaehlt, ablageNativ, bedeutungAndereApps, bedeutungAusAblage, bedeutungUmziehen } from "./spracherkennung";

const mb = (bytes: number) => (bytes / 1048576).toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " MiB";
function errorText(error: unknown) {
  const text = error instanceof Error ? error.message : String(error);
  if (error instanceof DOMException && error.name === "AbortError") return "Angehalten. Der bisher nutzbare Index bleibt erhalten.";
  if (/APP_OFFLINE/.test(text)) return "Internet für die App ist aus. Zum Herunterladen oben bewusst einschalten; die fertige Suche funktioniert offline.";
  if (/MODEL_TIMEOUT/.test(text)) return "Das Modell hat nicht geantwortet und wurde neu gestartet. Bitte noch einmal versuchen; die normale Wortsuche geht weiter.";
  if (/INDEX_SCOPE_CHANGED/.test(text)) return "Die geöffnete Akte hat gewechselt. Bitte in der gewünschten Akte neu beginnen.";
  if (/INDEX_TEXT_CHANGED/.test(text)) return "Während des Aufbaus wurden Unterlagen geändert. Der bisherige Index bleibt nutzbar; Aufbau erneut starten.";
  if (/INDEX_/.test(text)) return "Der private Suchindex konnte nicht geprüft oder gespeichert werden. Der bisher verwendbare Stand bleibt erhalten.";
  if (/MODEL_NOT_INSTALLED/.test(text)) return "Das passende Modell ist noch nicht vollständig verfügbar. Bitte die Modellablage prüfen.";
  if (/MODEL/.test(text)) return "Das Modell konnte nicht verwendet werden. Speicher und Downloadstand prüfen oder eine kleinere Stufe wählen. Es wurde kein neuer Index freigegeben.";
  return text;
}

const STUFE_NAME: Record<ModelStage, string> = { klein: "Klein", mittel: "Mittel", gross: "Groß" };
const STUFE_KEY = "familienakte-bedeutung-stufe-v1";
const stufeGemerkt = (): ModelStage | null => { try { const s = localStorage.getItem(STUFE_KEY) as ModelStage | null; return s && MODEL_STAGES.includes(s) ? s : null; } catch { return null; } };
/** 2.28.143 (Klaus: „Modell musste nach Updates neu geladen werden“ – es war da, das Fenster zeigte nur immer „Klein“): Stufe des nutzbaren Suchindex, sonst die größte
 *  geladene, sonst die zuletzt gewählte. */
export function passendeStufe(state: NativeModelsState | null, aktiv: ModelStage | null, gemerkt: ModelStage | null): ModelStage {
  const da = MODEL_STAGES.filter((s) => state?.models[s]?.installed);
  return aktiv && (da.includes(aktiv) || !da.length) ? aktiv : da.length ? (gemerkt && da.includes(gemerkt) ? gemerkt : da[da.length - 1]) : gemerkt || "klein";
}

export function PrivateMeaningPanel({ handle, query = "", onOpen }: { handle: FileSystemDirectoryHandle | null; query?: string; onOpen?: (section: SectionId, id?: string) => void }) {
  const [expanded, setExpanded] = useState(() => { const an = bedeutungEinrichten.an; bedeutungEinrichten.an = false; return an; }), [state, setState] = useState<NativeModelsState | null>(null);
  const [measurement, setMeasurement] = useState<DeviceMeasurement | null>(null), [stage, setStage] = useState<ModelStage>("klein");
  const [busyOp, setBusy] = useState(false), [message, setMessage] = useState("");
  const [results, setResults] = useState<{ handle: FileSystemDirectoryHandle | null; items: MeaningTarget[] }>({ handle: null, items: [] }), [question, setQuestion] = useState(query);
  const hits = results.handle === handle ? results.items : [];
  const setHits = (items: MeaningTarget[]) => setResults({ handle, items });
  const runtime = useRef(bedeutungRuntime()), operation = useRef<AbortController | null>(null), currentHandle = useRef(handle);
  // Stufe G: Web-App ohne native Hülle – Modelle im Browser-Speicher, dieselben Knöpfe.
  modelleAnschliessen();
  // 2.28.122: der Aufbau läuft ohne das Fenster weiter (bedeutung-aufbau.ts); beim Schließen endet nur eine laufende Suche.
  useEffect(() => { currentHandle.current = handle; return () => { operation.current?.abort(); if (!bedeutungLaeuft()) runtime.current.stop(); }; }, [handle]);
  const [aufbau, setAufbau] = useState<AufbauStand>(() => aufbauStand());
  useEffect(() => aufbauAbonnieren(setAufbau), []);
  const busy = busyOp || aufbau.laeuft;
  // Regel „Fortschritt“: aufgeklappt zeigt das Fenster den Balken selbst, sonst steht die Zeile oben in der Hülle
  useEffect(() => { if (!expanded) return; aufbauAmOrt(true); return () => aufbauAmOrt(false); }, [expanded]);
  // Getippter Text bleibt, wenn der Speicher erst nach dem Tippen bereitsteht (Demo, Windows-App): die Frage folgt nur der
  // Suchanfrage von außen, ein Speicherwechsel leert nur die Treffer.
  useEffect(() => { setQuestion(query); }, [query]);
  useEffect(() => { setHits([]); }, [handle]);
  const refresh = async () => { const next = await modelPlugin()?.getState(); if (next) setState(next); };
  useEffect(() => {
    if (!expanded) return;
    let live = true;
    const read = () => { void modelPlugin()?.getState().then(next => { if (live) setState(next); }).catch(error => { if (live) setMessage(errorText(error)); }); };
    read(); const timer = window.setInterval(read, 1000);
    window.addEventListener("familienakte:modelle", read);
    return () => { live = false; clearInterval(timer); window.removeEventListener("familienakte:modelle", read); };
  }, [expanded]);
  // 2.28.144: ist ein Modell gerade fertig geladen (die native Hülle meldet es nicht selbst), beginnt das Aufbereiten von selbst.
  const geladenVorher = useRef<string | null>(null);
  useEffect(() => { if (!state) return; const da = MODEL_STAGES.filter((s) => state.models[s]?.installed).join(","); if (geladenVorher.current !== null && da.length > geladenVorher.current.length) window.dispatchEvent(new Event("familienakte:modelle")); geladenVorher.current = da; }, [state]);
  const indexStand = aufbau.laeuft ? aufbau : null;
  const stufeGesetzt = useRef(false), stufeAlt = !!(globalThis as { __bedeutungStufeAlt?: boolean }).__bedeutungStufeAlt;
  useEffect(() => {
    if (!expanded || !state || stufeGesetzt.current || stufeAlt) return; let live = true;
    void (async () => {
      const aktiv = handle ? await getVaultSummary(handle).then((s) => activeMeaningModel(s.vaultId)).catch(() => null) : null;
      if (!live || stufeGesetzt.current) return; stufeGesetzt.current = true;
      setStage(passendeStufe(state, MODEL_STAGES.find((s) => MEANING_MODELS[s].id === aktiv?.id) || null, stufeGemerkt()));
    })();
    return () => { live = false; };
  }, [expanded, state, handle, stufeAlt]);
  const stufeWaehlen = (s: ModelStage) => { stufeGesetzt.current = true; setStage(s); try { localStorage.setItem(STUFE_KEY, s); } catch { /* nur diese Sitzung */ } };
  const geladen = MODEL_STAGES.filter((s) => state?.models[s]?.installed);
  // Gemeinsame Ablage (Brief 02.12.2026): nur in der APK mit Plugin „ModellAblage“. Ist ein Ordner gewählt, zieht ein neu geladenes
  // Modell nach dem Download von selbst dorthin um (kopieren, prüfen, erst dann im App-Speicher räumen).
  const ablageMoeglich = Boolean(ablageNativ()), [ablage, setAblage] = useState(false), nachDownload = useRef<ModelStage | null>(null);
  useEffect(() => { if (expanded && ablageMoeglich) void ablageGewaehlt().then(setAblage); }, [expanded, ablageMoeglich]);
  const umziehen = (st: ModelStage) => action(async () => {
    setMessage("Modell wird in die gemeinsame Ablage gelegt …");
    const r = await bedeutungUmziehen(st, (text) => setMessage(text));
    await refresh();
    setMessage(r === "nichts" ? "Im Speicher dieser App liegt diese Stufe nicht vollständig." : r === "vorhanden" ? "Das Modell lag schon geprüft in der gemeinsamen Ablage; der Speicher dieser App ist geräumt." : "Das Modell liegt jetzt in der gemeinsamen Ablage; der Speicher dieser App ist geräumt.");
  });
  useEffect(() => {
    const st = nachDownload.current, m = st && state?.models[st];
    if (!st || !m || m.running || !ablage) return;
    nachDownload.current = null;
    if (m.installed && m.ort === "app") void umziehen(st);
  }, [state, ablage]); // eslint-disable-line react-hooks/exhaustive-deps

  async function action(work: (signal: AbortSignal) => Promise<void>) {
    if (operation.current) return;
    const controller = new AbortController(); operation.current = controller; setBusy(true); setMessage(""); setHits([]);
    try { await work(controller.signal); }
    catch (error) { setMessage(errorText(error)); }
    finally { if (operation.current === controller) { operation.current = null; setBusy(false); } }
  }
  const measure = () => action(async () => { const device = modelDevice(); if (!device) throw Error("MODEL_DEVICE_UNAVAILABLE"); setMeasurement(await device.messen({ neu: true })); });
  const install = () => action(async () => {
    const device = modelDevice(); if (!device || !modelPlugin()) throw Error("MODEL_NATIVE_UNAVAILABLE");
    const measured = await device.messen(); setMeasurement(measured);
    if (!(await device.vorDemLaden(deviceModelName(stage))).weiter) return;
    const next = await modelPlugin()!.install({ stage }); setState(next); nachDownload.current = stage;
    setMessage("Download läuft. Du kannst ihn anhalten und später fortsetzen. Der bisherige Suchindex bleibt erhalten.");
  });
  const build = () => {
    if (!handle) { setMessage("Bitte zuerst eine Akte öffnen."); return; }
    setMessage(""); setHits([]);
    void bedeutungAufbauen(bedeutungAuftrag(handle, stage));
  };
  // 2.28.122 (5c): Neuberechnung nach „Genau im Hintergrund“ hört jetzt die Hülle (bedeutungAnbinden), auch ohne offenes Fenster.
  const search = () => action(async signal => {
    if (!handle) throw Error("Bitte zuerst eine Akte öffnen.");
    const scope = (await getVaultSummary(handle)).vaultId;
    const currentScope = () => !signal.aborted && currentHandle.current === handle ? scope : null;
    const check = () => { signal.throwIfAborted(); if (currentScope() !== scope) throw Error("INDEX_SCOPE_CHANGED"); };
    if (!await activeMeaningModel(scope)) { setMessage("Für diese Akte wurde noch kein privater Suchindex aufgebaut."); return; }
    const corpus = await readMeaningCorpus(handle, check);
    if (corpus.scope !== scope) throw Error("INDEX_SCOPE_CHANGED");
    const result = await searchMeaningIndex({ scope, documents: corpus.documents, query: question.slice(0, 500), currentScope, embed: (text, model) => runtime.current.embed(text, model) });
    check(); setHits(result.hits.map(hit => corpus.targets.get(hit.id)).filter((hit): hit is MeaningTarget => Boolean(hit)));
    setMessage(`${result.indexed} von ${result.total} aktuellen Einträgen im Index. Neue oder geänderte Texte benötigen einen erneuten Aufbau. ${corpus.metadataOnly} Dateien nur nach Namen/Angaben; ${corpus.partial + result.limited.length} Begrenzungen beim Lesen oder Indexieren.`);
  });
  const clear = () => action(async () => {
    if (!handle) return; runtime.current.stop(); await clearMeaningIndex((await getVaultSummary(handle)).vaultId); window.dispatchEvent(new Event("familienakte:bedeutung-index"));
    setMessage("Suchindex dieser Akte gelöscht. Originaldateien und Modelle bleiben erhalten.");
  });
  const selected = state?.models[stage], downloading = state && MODEL_STAGES.some(s => state.models[s].running);
  return <section className="card private-meaning" aria-label="Private Bedeutungssuche">
    <span className="ui-heading-help"><h2><Search size={18} aria-hidden="true"/> Private Bedeutungssuche</h2><InfoPopover label="Private Bedeutungssuche erklären" text="Findet ähnliche Inhalte in deiner Familienakte (alle Unterlagen, die du hier gespeichert hast), auch wenn die genauen Wörter fehlen. Modelle, Suchvektoren und Fragen bleiben auf diesem Gerät; das Mycel wird dafür nicht benutzt. Jede Modellstufe ist freiwillig; ein größeres Modell findet nicht automatisch besser. Die normale Wortsuche bleibt."/></span>
    <button className="button secondary" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} aria-label={expanded ? "Einstellungen zuklappen" : "Gerät, Modelle und Suchindex"}>{expanded ? "Einstellungen zuklappen" : <>Gerät, Modelle<span className="nur-breit"> und Suchindex</span></>}</button>
    {expanded && <>
      <div className="button-row"><button className="button secondary" disabled={busy} onClick={measure}>Dieses Gerät prüfen</button></div>
      {measurement && <p role="status">{modelDevice()?.werteText(measurement)} · Rechenprobe {measurement.probeMs} ms · Quelle: {measurement.quelle}.</p>}
      {!modelPlugin() ? <p>Die Geräteprüfung funktioniert auch im Browser. Dieser Browser kann keine Modelle dauerhaft ablegen (kein eigener Dateispeicher); die Bedeutungssuche gibt es in Chrome, Edge oder der Android-/Windows-App.</p> : <>
        {modelImBrowser() && <p className="fine-print" data-modell-browser>Web-App: Modell und Suchindex liegen im Speicher dieses Browsers (Chrome/Edge) auf diesem Gerät. Der Download ist bewusst; er lässt sich anhalten und fortsetzen.</p>}
        <label>Modellstufe <select value={stage} disabled={busy || Boolean(downloading)} onChange={e => stufeWaehlen(e.target.value as ModelStage)} data-bedeutung-stufe>
          {MODEL_STAGES.map(s => <option key={s} value={s}>{geladen.includes(s) ? "✓ " : ""}{STUFE_NAME[s]} – {MEANING_MODELS[s].id.split("/")[1]}{geladen.includes(s) ? " (geladen)" : ""}</option>)}
        </select></label>
        {measurement && <p>Geräteempfehlung: {({ passt: "passt", knapp: "knapp", nein: "nicht empfohlen" })[modelDevice()?.urteil(measurement, deviceModelName(stage)).stand as "passt" | "knapp" | "nein"] || "nicht bestimmbar"}. Die Werte sind eine Orientierung; die Messung am eigenen Gerät bleibt entscheidend.</p>}
        {geladen.length > 0 && !geladen.includes(stage) && <p data-bedeutung-geladen>Schon auf diesem Gerät: {geladen.map((s) => STUFE_NAME[s]).join(", ")}. „{STUFE_NAME[stage]}“ müsste erst geladen werden.</p>}
        {selected && <p>{selected.installed ? "Modell vollständig abgelegt" : selected.running ? "Modell wird geladen" : "Modell noch nicht vollständig"}: {mb(selected.present)} von etwa {mb(selected.total)}. {selected.error && (selected.error === "CANCELLED" ? "Download angehalten; später fortsetzbar." : selected.error === "APP_OFFLINE" ? "Internet ausgeschaltet; später fortsetzbar." : "Download nicht abgeschlossen. Verbindung und freien Speicher prüfen; später fortsetzen.")}</p>}
        {selected && (selected.running || (!selected.installed && selected.present > 0)) && selected.total > 0 && <div className="modell-fortschritt" data-modell-fortschritt={Math.round(Math.min(selected.running ? selected.done : selected.present, selected.total) / selected.total * 100)}><progress max={selected.total} value={Math.min(selected.running ? selected.done : selected.present, selected.total)} aria-label="Download des Modells"/><span>{Math.round(Math.min(selected.running ? selected.done : selected.present, selected.total) / selected.total * 100)} % · {mb(selected.running ? selected.done : selected.present)} von {mb(selected.total)}{selected.source ? ` · von ${selected.source}` : ""}</span></div>}
        {selected && ablageMoeglich && <p className="fine-print" data-modell-ort={selected.ort || "keiner"}>{selected.ort === "ablage" ? "Liegt in der gemeinsamen Ablage (KI-Modelle › Bedeutungsmodelle) – andere Pro-Apps nutzen es mit." : selected.ort === "app" ? "Liegt nur in dieser App." : ablage ? "Wird beim Laden in die gemeinsame Ablage gelegt." : "Ohne gewählte Ablage bleibt es nur in dieser App (wählen unter Einstellungen › Spracherkennung)."}</p>}
        {selected?.ablage === "falsch" && <p className="form-error" data-ablage-falsch>In der gemeinsamen Ablage liegt diese Stufe, aber eine Datei trägt nicht den festen Fingerabdruck. Sie wird nicht benutzt.</p>}
        {selected?.error === "MODEL_CHECKSUM" && <p className="form-error" data-modell-pruefsumme>Eine Modelldatei trug nicht den festen Fingerabdruck und wurde verworfen. Bitte erneut laden; passt es wieder nicht, stimmt die Quelle nicht.</p>}
        {indexStand && indexStand.total > 0 && <div className="modell-fortschritt" data-index-fortschritt={Math.round(indexStand.done / indexStand.total * 100)}><progress max={indexStand.total} value={indexStand.done} aria-label="Aufbau des Suchindex"/><span>{Math.round(indexStand.done / indexStand.total * 100)} % · Dokument {Math.max(1, indexStand.dok)} von {indexStand.doks} · {indexStand.done} von {indexStand.total} Abschnitten{restText(indexStand.restMs) ? ` · ${restText(indexStand.restMs)}` : ""}</span></div>}
        {state && !state.localAssets && <p>Die lokale Modellbereitstellung ist in dieser Hülle nicht verfügbar. Die Akte und die Wortsuche bleiben nutzbar.</p>}
        <div className="button-row">
          <button className="button secondary" disabled={busy || Boolean(downloading) || !state?.localAssets} onClick={install}>{selected?.installed ? "Modelldateien erneut prüfen" : "Gewähltes Modell laden / fortsetzen"}</button>
          <button className="button secondary" disabled={!selected?.running} onClick={() => action(async () => { await modelPlugin()!.cancel({ stage }); await refresh(); })}>Download anhalten</button>
          {ablage && selected?.ort === "app" && <button className="button secondary" data-ablage-umzug aria-busy={busy || Boolean(downloading) || undefined} onClick={() => umziehen(stage)}>In die gemeinsame Ablage legen</button>}
          <button className="button secondary" disabled={busy || Boolean(downloading) || !(selected?.present || selected?.ort === "ablage")} onClick={() => action(async () => {
            if (selected?.ort === "ablage") {
              const andere = await bedeutungAndereApps();
              if (!await askConfirm(andere.length ? `Das Modell liegt in der gemeinsamen Ablage und wird auch von ${andere.join(", ")} benutzt. Trotzdem löschen?` : "Das Modell aus der gemeinsamen Ablage löschen?")) return;
              runtime.current.stop(); await bedeutungAusAblage(stage);
            } else runtime.current.stop();
            await modelPlugin()!.remove({ stage }); await refresh();
          })}>Gewähltes Modell entfernen</button>
        </div>
        <span className="ui-heading-help"><strong>Suchindex</strong><InfoPopover label="Suchindex erklären" text="Der Suchindex wird aus deinen Unterlagen und dem gewählten Modell gebaut. Wechselst du das Modell, wird er neu gebaut; ein abgebrochener Wechsel lässt den bisherigen nutzbar. Gescannte Seiten ohne Textebene: der beim Eingang erkannte Text zählt mit; fehlt er, liest die Texterkennung beim Aufbau einmal auf diesem Gerät (auch Gesundheitsunterlagen – nur für den Index, nichts verlässt das Gerät)."/></span>
        <div className="button-row"><button className="button primary" disabled={busy || !handle || !selected?.installed || Boolean(downloading)} onClick={build}>Index aufbauen / fortsetzen</button><button className="button secondary" disabled={busy || !handle} onClick={clear}>Privaten Index löschen</button></div>
        <span className="ui-heading-help"><label htmlFor="bedeutung-frage">Wonach suchst du?</label> <SuchFeld value={question} onChange={setQuestion} placeholder="z. B. Garantie Waschmaschine" ariaLabel="Wonach suchst du?" speechLabel="Bedeutungssuche" inputProps={{ maxLength: 500, id: "bedeutung-frage" }}/><InfoPopover label="Bedeutungssuche: wo wird gesucht?" text="Gesucht wird in deiner Familienakte, also in allen Unterlagen, die du hier gespeichert hast (in der Demo im Demo-Bestand). Du kannst in eigenen Worten fragen; die Treffer sind Vorschläge, das Original bitte selbst prüfen."/></span>
        <div className="button-row"><button className="button primary" disabled={busy || !handle || !question.trim()} onClick={search}>Nach Bedeutung suchen</button></div>
      </>}
      {(busy || aufbau.laeuft) && <button className="button secondary" onClick={() => { if (aufbau.laeuft) bedeutungAnhalten(); else { operation.current?.abort(); runtime.current.stop(); } }} data-index-anhalten>{aufbau.laeuft ? "Aufbau anhalten" : "Suche anhalten"}</button>}
      {(() => { const text = aufbau.laeuft ? "" : message || (aufbau.fehler ? errorText(aufbau.fehler) : aufbau.meldung); return text ? <p role="status">{text}</p> : null; })()}
      {hits.length > 0 && <div className="search-results">{hits.map(hit => <button key={hit.targetId} className="button secondary" onClick={() => onOpen?.(hit.section, hit.targetId)}>{hit.title}</button>)}<p>Ähnliche Inhalte sind Vorschläge. Bitte den Originalbeleg selbst prüfen.</p></div>}
    </>}
  </section>;
}
