// Eingang „Mit großer KI sortieren“ (Klaus 28.11.2026): die gewählten Eingänge gehen pseudonymisiert mit den Bereichen der Akte und
// der Fachregel an eine große KI (Klick: kopieren + Seite öffnet sich, kein eigener Netzweg). Zurück kommt ein Sortierplan; nach der
// Prüfung stehen die Vorschläge als „große KI“ am Eingang und werden wie die Vorschläge anderer Apps im Prüf-Fenster bestätigt.
import { Fragment, useMemo, useState } from "react";
import { FREMD_NEIN } from "../lib/fremdsprache";
import { fremdFrage } from "./fremd-frage";
import { Copy, Download, Eye, X } from "lucide-react";
import { openFile } from "./file-viewer";
import type { Pseudonymisierer } from "../lib/ki-auftrag";
import type { MaskeProfil } from "../lib/maske";
import { FAMILY_CATEGORIES } from "../lib/family-categories";
import { eingangAuftrag, eingangPlanLesen, fragenLesbar, alsVorschlag, lehrfaelle, kiAblage, direktAblegen, nachVorgang, euro, fehlendeKennungen, nachforderText, planErgaenzen, KI_HERKUNFT, type KiAblage, type EingangAuftrag, type EingangPlanZeile, type EingangStueck } from "../lib/ki-sortieren-eingang.ts";
import type { UebergabeVorschlag } from "../lib/uebergabe-vorschlaege";
import { lehreAusText } from "../lib/sortier-vorschlag.ts";
import { dateiTeilen } from "./teilen";
import { gesundheitAufteilen, gesundheitHinweis, gesundheitVerdecktLesen, mitsendenFrage, mitsendenText } from "../lib/gesundheit-ki";


const ZIELE = [
  { name: "Claude", url: "https://claude.ai/new" },
  { name: "ChatGPT", url: "https://chatgpt.com/" },
  { name: "Gemini", url: "https://gemini.google.com/app" },
];
const LEHR = "fa-lehrfaelle";

async function kopieren(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const t = document.createElement("textarea"); t.value = text; t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select();
    const ok = document.execCommand("copy"); t.remove(); return ok;
  }
}

type Zeile = EingangPlanZeile & { name: string; wahl: string; an: boolean; auge?: boolean };
const RUECK = "fa-ki-rueckfragen";

export function KiSortierenEingang({ stuecke, profil, onVorschlaege, onAblegen, onEinordnen, onClose }: {
  stuecke: EingangStueck[];
  profil: MaskeProfil;
  onVorschlaege: (v: Map<string, UebergabeVorschlag>) => void;
  /** Stapel prüfen › Einordnen (2.28.115): die Angehakten mit echten Angaben (Bereich, Art, Absender, Fristen) zurückgeben – die Karten nehmen sie als Vorschlag. */
  onEinordnen?: (m: Map<string, KiAblage>) => void;
  /** „Alles übernehmen“: alles Angehakte direkt ablegen (übernommen = fertig, Klaus 29.11.2026). */
  onAblegen?: (ablage: Map<string, KiAblage>, vorschlaege: Map<string, UebergabeVorschlag>) => void;
  onClose: () => void;
}) {
  const p = (window as unknown as { SbkimPseudonym?: Pseudonymisierer }).SbkimPseudonym;
  // Klaus 28.11.: „KI fragt erst nach“ (ab Werk an, gemerkt) – die KI stellt bei Unklarem erst Fragen, der Plan kommt danach.
  const [rueckfragen, setRueckfragen] = useState(() => { try { return localStorage.getItem(RUECK) !== "aus"; } catch { return true; } });
  const rueckfragenSetzen = (b: boolean) => { setRueckfragen(b); setGelesen(new Set()); setZeilen([]); try { localStorage.setItem(RUECK, b ? "an" : "aus"); } catch { /* nur für diese Sitzung */ } };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // Klaus 29.11.: was nach dem Verdecken noch durchscheint, steht mit Datei und Angabe da; ein Tipp verdeckt es auch und baut neu.
  const [extra, setExtra] = useState<string[]>([]);
  // 2.28.123 (HS4): Gesundheitsunterlagen bleiben bei „Gesundheit verdecken“ hier (Bereich/Art, nicht Wörter)
  const [gesVerdeckt, setGesVerdeckt] = useState(gesundheitVerdecktLesen);
  const ges = useMemo(() => gesundheitAufteilen(stuecke, (x) => ({ bereich: x.bereich, art: x.art, titel: x.name, text: x.text }), gesVerdeckt), [gesVerdeckt]);
  const auftrag = useMemo<EingangAuftrag | null>(() => (p && ges.senden.length ? eingangAuftrag(p, ges.senden, profil, undefined, rueckfragen, extra) : null), [rueckfragen, extra, ges]);
  const [fragen, setFragen] = useState("");
  const [antwort, setAntwort] = useState("");
  const [zeilen, setZeilen] = useState<Zeile[]>([]);
  const [meldungen, setMeldungen] = useState<string[]>([]);
  const [info, setInfo] = useState("");
  const [neueVorgaenge, setNeueVorgaenge] = useState<Set<string>>(new Set());
  // Klaus 29.11.: gemerkt wird, welche Kennungen schon einen Plan hatten; was fehlt, lässt sich mit einem Tipp nachfordern.
  const [gelesen, setGelesen] = useState<Set<string>>(new Set());
  const name = (id: string) => stuecke.find((s) => s.id === id)?.name || id;
  const stueck = (id: string) => stuecke.find((s) => s.id === id);

  const darfHinaus = async () => { const ja = await fremdFrage(auftrag?.text); if (!ja) setInfo(FREMD_NEIN); return ja; };
  const zurKi = async (url?: string) => {
    if (!auftrag || !await darfHinaus()) return;
    const ok = await kopieren(auftrag.text);
    setInfo(ok ? "Auftrag kopiert – bei der KI einfügen und senden, dann die Antwort hier einfügen." : "Kopieren ging nicht – „Als Datei“ nehmen.");
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  };
  const alsDatei = async () => {
    if (!auftrag || !await darfHinaus()) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([auftrag.text], { type: "text/markdown;charset=utf-8" }));
    a.download = `Sortieren-${auftrag.id}.md`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const lesen = () => {
    if (!auftrag || !p) return;
    const r = eingangPlanLesen(p, antwort, auftrag, gelesen);
    const neu: Zeile[] = r.zeilen.map((z) => ({ ...z, name: name(z.eingangId), wahl: z.fach, an: direktAblegen(z) }));
    setZeilen((alt) => planErgaenzen(alt, neu));
    const g = new Set([...gelesen, ...neu.map((z) => z.kennung)]); setGelesen(g);
    const fehlt = fehlendeKennungen(auftrag, g);
    setMeldungen(r.meldungen);
    const ohne = neu.filter((z) => !z.an).length;
    setInfo(neu.length ? `${neu.length} Vorschläge gelesen${ohne ? `, ${ohne} ohne Haken (die KI ist dort unsicher)` : ""}.${fehlt.length ? ` Noch ohne Plan: ${fehlt.length} – „Fehlende nachfordern“.` : ""}` : "Kein brauchbarer Sortierplan in der Antwort.");
  };
  const fehlend = auftrag ? fehlendeKennungen(auftrag, gelesen) : [];
  const nachfordern = async () => {
    if (!fehlend.length) return;
    const t = nachforderText(fehlend);
    const ok = await kopieren(t); setAntwort("");
    setInfo(ok ? `Nachfrage kopiert (${fehlend.length} fehlen). Bei der KI einfügen und senden, die Antwort wieder hier einfügen und „Plan lesen“.` : t);
  };
  const merken = (gewaehlt: Zeile[]) => {
    if (!auftrag) return;
    try { const alt = JSON.parse(localStorage.getItem(LEHR) || "[]"); const neu = JSON.stringify([...alt, ...lehrfaelle(gewaehlt, auftrag)].slice(-2000)); localStorage.setItem(LEHR, neu); lehreAusText(neu); } catch { /* ohne Speicher: nur nicht gemerkt */ }
  };
  const uebernehmen = () => {
    const gewaehlt = zeilen.filter((z) => z.an);
    if (onEinordnen && auftrag && p) { onEinordnen(new Map(gewaehlt.map((z) => [z.eingangId, kiAblage(p, z, auftrag, z.name)]))); merken(gewaehlt); onClose(); return; }
    onVorschlaege(new Map(gewaehlt.map((z) => [z.eingangId, alsVorschlag(z, z.name, z.wahl)])));
    merken(gewaehlt); onClose();
  };
  const allesUebernehmen = () => {
    if (!auftrag || !p || !onAblegen) return;
    const gewaehlt = zeilen.filter((z) => z.an);
    // Klaus 29.11.: wer der KI das Sortieren übergibt und ihre Fragen beantwortet, will danach „fertig“ sehen – alles Angehakte wird abgelegt.
    const ablage = new Map(gewaehlt.map((z) => [z.eingangId, kiAblage(p, z, auftrag, z.name, neueVorgaenge.has(z.vorgangEcht))]));
    onAblegen(ablage, new Map()); merken(gewaehlt); onClose();
  };
  // Lehrfälle als Datei (Klaus 28.11.: unten im Fenster, für fehlermuster.mjs im Datei-Organizer). Die Datei bleibt beim Nutzer.
  const lehrZahl = (() => { try { return (JSON.parse(localStorage.getItem(LEHR) || "[]") as unknown[]).length; } catch { return 0; } })();
  const lehrSpeichern = async () => {
    const name = `lehrfaelle-familienakte-${new Date().toISOString().slice(0, 10)}.json`;
    try { const r = await dateiTeilen(new File([localStorage.getItem(LEHR) || "[]"], name, { type: "application/json" })); setInfo(r === "abgebrochen" ? "Nicht gespeichert." : `${name} gespeichert.`); }
    catch { setInfo("Nicht gespeichert."); }
  };
  const gruppen = nachVorgang(zeilen);
  const setze = (k: string, teil: Partial<Zeile>) => setZeilen((l) => l.map((z) => (z.kennung === k ? { ...z, ...teil } : z)));
  const an = zeilen.filter((z) => z.an).length;

  return <div className="modal-backdrop" role="presentation">
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ki-sort-titel" data-ki-sortieren>
      <div className="modal-head"><div><span className="badge neutral">{KI_HERKUNFT}</span><h2 id="ki-sort-titel">Mit großer KI sortieren</h2>
        <p>{auftrag ? `${Object.keys(auftrag.fassung).length} Eingänge pseudonymisiert${auftrag.zurueckgehalten ? ` · ${auftrag.zurueckgehalten} nicht an die KI gegangen (Liste unten)` : ""}. Namen, Anschriften und Nummern sind Platzhalter, Firmen und Stellen bleiben lesbar.${auftrag.rest ? ` Noch ${auftrag.rest} gewählte Eingänge gehen mit dem nächsten Auftrag.` : ""}` : "Pseudonymisieren nicht verfügbar – es geht nichts hinaus."}</p></div>
        <button className="icon-button" onClick={onClose} aria-label="Schließen"><X/></button></div>
      {ges.zurueck.length > 0 && <p className="fine-print" data-ki-sort-gesundheit={ges.zurueck.length}>{gesundheitHinweis(ges.zurueck.length)} · <button type="button" className="text-link" onClick={() => { if (!window.confirm(mitsendenFrage(ges.zurueck.length))) return; setGesVerdeckt(false); setGelesen(new Set()); setZeilen([]); }} data-ki-sort-gesundheit-frei>{mitsendenText(ges.zurueck.length)}</button></p>}
      {auftrag && auftrag.zurueck.length > 0 && <div className="notice warning" data-ki-zurueck-liste>
        <strong>Nicht an die KI gegangen ({auftrag.zurueck.length})</strong> – darin stand nach dem Verdecken noch eine echte Angabe. Die Liste bleibt auf diesem Gerät.
        <ul style={{ margin: "6px 0", paddingLeft: 18 }}>{auftrag.zurueck.map((z, i) => <li key={i}>{z.name} – „{z.wert}“</li>)}</ul>
        <button type="button" className="button secondary" onClick={() => { setGelesen(new Set()); setZeilen([]); setExtra([...new Set([...auftrag.verdeckt, ...auftrag.zurueck.map((z) => z.wert)])]); }} data-ki-auch-verdecken>Diese Angaben auch verdecken und neu erstellen</button>
      </div>}
      {auftrag && <>
        <label style={{ display: "inline-flex", gap: 6, alignItems: "center", marginBottom: 6 }} title="Die KI stellt bei Unklarem erst Fragen und schickt den Plan nach deinen Antworten. Antworte dort mit den Platzhaltern (z. B. ⟦NAME-1⟧), nicht mit Namen.">
          <input type="checkbox" checked={rueckfragen} onChange={(e) => rueckfragenSetzen(e.target.checked)} data-ki-rueckfragen/> KI fragt erst nach</label>
        <div className="button-row" data-ki-wege>
          {ZIELE.map((z) => <button key={z.name} type="button" className="button secondary" onClick={() => void zurKi(z.url)} data-ki-ziel={z.name}><Copy size={15}/> {z.name}</button>)}
          <button type="button" className="button secondary" onClick={() => void zurKi()} data-ki-kopieren><Copy size={15}/> Nur kopieren</button>
          <button type="button" className="button secondary" onClick={() => void alsDatei()} data-ki-datei><Download size={15}/> Als Datei</button>
        </div>
        {/* Klaus 28.11.: sehen, was die KI bekommt (genau der kopierte Text), und wer hinter den Platzhaltern steht (nur auf dem Gerät). */}
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start", marginTop: 10 }}>
          <details style={{ flex: "1 1 260px", minWidth: 0 }} data-ki-sieht>
            <summary>Was sieht die KI?</summary>
            <textarea readOnly rows={10} value={auftrag.text} onFocus={(e) => e.currentTarget.select()} aria-label="Das sieht die KI" style={{ width: "100%", boxSizing: "border-box", fontFamily: "ui-monospace, monospace", fontSize: 12, marginTop: 6 }} data-ki-sieht-text/>
          </details>
          {Object.keys(auftrag.map).length > 0 && <details style={{ flex: "1 1 260px", minWidth: 0 }} data-ki-wer>
            <summary>Wer ist wer? ({Object.keys(auftrag.map).length})</summary>
            <ul style={{ margin: "6px 0", paddingLeft: 18 }}>{Object.entries(auftrag.map).sort(([a], [b]) => a.localeCompare(b, "de", { numeric: true })).map(([t, w]) => <li key={t}><code>{t}</code> = {w}</li>)}</ul>
            <label className="field-label" style={{ display: "block" }}>Fragen der KI hier einfügen – sie erscheinen mit den echten Angaben
              <textarea rows={3} value={fragen} onChange={(e) => setFragen(e.target.value)} style={{ width: "100%" }} data-ki-fragen/></label>
            {fragen.trim() && p && <p style={{ whiteSpace: "pre-wrap" }} data-ki-fragen-klar>{fragenLesbar(p, fragen, auftrag)}</p>}
            <p className="form-hint">Bei der KI antwortest du mit den Platzhaltern, nicht mit den Namen.</p>
          </details>}
        </div>
        <label className="field-label" style={{ display: "block", marginTop: 12 }}>Antwort der KI
          <textarea rows={4} value={antwort} onChange={(e) => setAntwort(e.target.value)} placeholder="Antwort hier einfügen …" style={{ width: "100%" }} data-ki-antwort/></label>
        <div className="button-row"><button type="button" className="button primary" disabled={!antwort.trim()} onClick={lesen} data-ki-lesen>Plan lesen</button>
          {fehlend.length > 0 && <button type="button" className="button secondary" onClick={() => void nachfordern()} title={fehlend.join(", ")} data-ki-nachfordern><Copy size={15}/> Fehlende nachfordern ({fehlend.length})</button>}</div>
      </>}
      {info && <p role="status" data-ki-info>{info}</p>}
      {meldungen.length > 0 && <ul className="form-hint" data-ki-meldungen>{meldungen.slice(0, 12).map((m, i) => <li key={i}>{m}</li>)}</ul>}
      {zeilen.length > 0 && <div data-ki-plan>
        {gruppen.map((g) => <div key={g.vorgang} data-ki-vorgang={g.vorgang} style={{ marginTop: 8 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}><strong>{g.vorgang}</strong>
            <small>{g.zeilen.length}{g.rein ? ` · rein ${euro(g.rein)}` : ""}{g.raus ? ` · raus ${euro(g.raus)}` : ""}</small>
            {g.zeilen[0].vorgangEcht && onAblegen && <label style={{ marginLeft: "auto" }}><input type="checkbox" checked={neueVorgaenge.has(g.vorgang)} data-ki-vorgang-anlegen
              onChange={(e) => setNeueVorgaenge((alt) => { const n = new Set(alt); if (e.target.checked) n.add(g.vorgang); else n.delete(g.vorgang); return n; })}/> als Vorgang anlegen</label>}</div>
          {g.zeilen.map((z) => <Fragment key={z.kennung}><div className="ki-sort-zeile" data-ki-zeile={z.kennung} data-ki-niedrig={z.sicher === "niedrig" || undefined} style={{ display: "flex", gap: 8, alignItems: "center", padding: "6px 0", borderTop: "1px solid var(--line, #e3e8ef)", background: z.sicher === "niedrig" ? "var(--warn-bg, #fff7d6)" : undefined }}>
            <input type="checkbox" checked={z.an} onChange={(e) => setze(z.kennung, { an: e.target.checked })} aria-label={`${z.name} übernehmen`}/>
            <div style={{ flex: 1, minWidth: 0 }}><strong style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{z.name}</strong>
              <small>{[z.art, z.fristen[0] ? `Frist ${z.fristen[0].datum.split("-").reverse().join(".")}` : "", z.betrag ? `${z.betrag} €` : "", z.sicher === "niedrig" ? "KI unsicher" : z.sicher, z.begruendungEcht].filter(Boolean).join(" · ")}</small></div>
            <button type="button" className="icon-button" onClick={() => setze(z.kennung, { auge: !z.auge })} aria-label="Ansehen" title="Ansehen" aria-pressed={!!z.auge} data-ki-auge-knopf><Eye size={16}/></button>
            <select value={z.wahl} onChange={(e) => setze(z.kennung, { wahl: e.target.value })} aria-label="Bereich" data-ki-bereich>{FAMILY_CATEGORIES.map((b) => <option key={b} value={b}>{b}</option>)}</select>
          </div>
          {z.auge && <div data-ki-auge={z.kennung} style={{ padding: "6px 0 8px 28px" }}>
            <pre style={{ whiteSpace: "pre-wrap", maxHeight: 220, overflow: "auto", fontSize: 12, margin: 0 }}>{(stueck(z.eingangId)?.text || "").slice(0, 2000)}</pre>
            {stueck(z.eingangId)?.datei && <button type="button" className="button secondary" style={{ marginTop: 6 }} onClick={() => openFile(stueck(z.eingangId)!.datei!, z.name)} data-ki-auge-oeffnen>Datei öffnen</button>}
          </div>}</Fragment>)}
        </div>)}
        <div className="modal-actions">
          {onAblegen && <button type="button" className="button primary" disabled={!an} onClick={allesUebernehmen} data-ki-alles>Alles übernehmen ({an})</button>}
          <button type="button" className={onAblegen ? "button secondary" : "button primary"} disabled={!an} onClick={uebernehmen} data-ki-uebernehmen>Als Vorschläge übernehmen ({an})</button></div>
      </div>}
      {lehrZahl > 0 && <p className="form-hint" style={{ fontSize: 12, marginTop: 10 }} data-ki-lehr>{lehrZahl} Lehrfälle · <button type="button" className="link-button" onClick={() => void lehrSpeichern()} data-ki-lehr-speichern style={{ border: 0, padding: 0, background: "transparent", font: "inherit", textDecoration: "underline", cursor: "pointer" }}>Als Datei speichern</button></p>}
    </div>
  </div>;
}
