"use client";
// ✦ „Mit KI arbeiten“ › „Direkt mit Claude“ (Stufe K1, Vorschau docs/vorschau/sternchen-fenster-claude.html, Klaus 01.12.2026
// „passt so“). Gespräch mit Claude über den eigenen API-Schlüssel. Claude sieht in der Akte nach (suchen, unterlage_lesen,
// uebersicht) und ändert nichts. Was hinausgeht, geht durch Schleuse und Maske im Kern (lib/claudekern/lauf.ts).
// Entschieden (Klaus 01.12.2026): Gesundheit gesperrt, je Auftrag nach Ja frei · jeder Auftrag beginnt mit Maske · Grenze je
// Auftrag und je Tag, änderbar. Das Gespräch selbst wird nicht gespeichert; es endet mit dem Schließen des Fensters.
import { useCallback, useEffect, useRef, useState } from "react";
import { Copy, Send, Square } from "lucide-react";
import { DictationButton } from "./ui-controls";
import type { LocalDocument } from "./local-vault";
import type { FamilyRecordUnion } from "../lib/family-data-model.ts";
import type { MaskeProfil } from "../lib/maske";
import type { Pseudonymisierer } from "../lib/ki-auftrag";
import { claudeTor, anweisungPruefer } from "../lib/claude-tor.ts";
import { Kennungen } from "../lib/claude-akte.ts";
import { auftragFahren, spur, type Modus, type Nachricht, type ProtokollEintrag, type Schritt, type Tor } from "../lib/claudekern/lauf.ts";
import { GRENZE_MAX, GRENZE_MIN, MODELLE_WAEHLBAR, PREISE, PREISE_STAND, eurText, type ModellId } from "../lib/claudekern/kosten.ts";
import { schluesselEnde } from "../lib/claudekern/schluessel.ts";
import { claudeAusfuehrer, type AkteZugang } from "./claude-werkzeuge";
import { prueflisteLaden } from "./wfpdf-kern";
import { useMaskeProfile } from "./maske-profil-speicher";
import { einstellungenLesen, einstellungenSchreiben, protokollLaden, protokollLeeren, protokollMerken, schluesselLaden, schluesselLoeschen, schluesselSpeichern, tagBuchen, tagLesen, type Einstellungen, type SchluesselStand } from "./claude-speicher";

type Notice = { kind: "success" | "error" | "info"; text: string } | null;
type Beitrag =
  | { art: "du"; text: string }
  | { art: "claude"; text: string; hinweise: string[]; offen: string[] }
  | { art: "spur"; gelesen: string[] }
  | { art: "halt"; titel: string; grund: string }
  | { art: "meldung"; text: string };
type Anlass = { art: "grenze"; grund: "auftrag" | "tag"; eur: number } | { art: "gesundheit"; titel: string };
type Rueckfrage = Anlass & { antworten: (ja: boolean) => void };

const pseudo = () => (window as unknown as { SbkimPseudonym?: Pseudonymisierer }).SbkimPseudonym;
/** Ohne Maske (offen): der Text bleibt, wie er ist. Platzhalter aus früheren Aufträgen des Gesprächs führt die Maske weiter zurück. */
const OFFEN_TOR: Tor = { verdecken: (text, map) => ({ text, map, leck: null }), zurueck: (text) => ({ text, offen: [] }), pruefen: () => [] };
const zeit = (ms: number) => new Date(ms).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const zahl = (n: number) => n.toLocaleString("de-DE");
const ORT_TEXT: Record<SchluesselStand["ort"], string> = {
  tresor: "Der Schlüssel wird verschlüsselt abgelegt. Ist der Pro-Tresor gesperrt, ist er nicht lesbar.",
  geraet: "Der Schlüssel wird verschlüsselt im Speicher der App auf diesem Gerät abgelegt. Mit einem Pro-Tresor ist er besser geschützt.",
  sitzung: "In dieser Fassung bleibt der Schlüssel nur, bis die App geschlossen wird.",
  gesperrt: "Der Pro-Tresor ist gesperrt. Der Schlüssel gilt bis zum Schließen der App; gespeichert wird er erst mit offenem Tresor.",
};

function insFeld(el: HTMLTextAreaElement | HTMLInputElement, text: string) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")?.set?.call(el, text);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

export default function ClaudeChat({ seite, documents, records, profil, basic, zielFeld, readDocument, onNotice, onClose }: {
  seite: string; documents: LocalDocument[]; records: FamilyRecordUnion[]; profil: MaskeProfil; basic: boolean;
  zielFeld?: HTMLTextAreaElement | HTMLInputElement | null;
  readDocument: (id: string) => Promise<File>;
  onNotice: (n: Notice) => void; onClose: () => void;
}) {
  const profilOrt = useMaskeProfile(basic).ort;
  const [stand, setStand] = useState<SchluesselStand | null>(null);
  const [neuerSchluessel, setNeuerSchluessel] = useState("");
  const [schluesselMeldung, setSchluesselMeldung] = useState("");
  const [einstellungen, setEinstellungen] = useState<Einstellungen>(() => einstellungenLesen());
  const [modus, setModus] = useState<Modus>("maske");
  const [hilfe, setHilfe] = useState(false);
  const [frage, setFrage] = useState("");
  const [beitraege, setBeitraege] = useState<Beitrag[]>([]);
  const [laeuft, setLaeuft] = useState(false);
  const [rueckfrage, setRueckfrage] = useState<Rueckfrage | null>(null);
  const [auftragEur, setAuftragEur] = useState<number | null>(null);
  const [heuteEur, setHeuteEur] = useState(() => tagLesen().eur);
  const [protokoll, setProtokoll] = useState<ProtokollEintrag[]>([]);
  const gespraech = useRef<{ verlauf: Nachricht[]; map: Record<string, string>; kennungen: Kennungen }>({ verlauf: [], map: {}, kennungen: new Kennungen() });
  const freigegeben = useRef(new Set<string>());
  const abbruch = useRef<AbortController | null>(null);
  const akte = useRef<AkteZugang>({ documents, records, readDocument }); akte.current = { documents, records, readDocument };
  const ende = useRef<HTMLDivElement>(null);

  useEffect(() => { if (profilOrt !== "laedt") { void schluesselLaden().then(setStand); void protokollLaden().then(setProtokoll); } }, [profilOrt]);
  useEffect(() => () => { abbruch.current?.abort(); }, []);
  useEffect(() => { ende.current?.scrollIntoView({ block: "nearest" }); }, [beitraege, rueckfrage]);

  const anhaengen = (b: Beitrag) => setBeitraege((alt) => [...alt, b]);
  const fragen = useCallback((r: Anlass) => new Promise<boolean>((fertig) => {
    setRueckfrage({ ...r, antworten: (ja: boolean) => { setRueckfrage(null); fertig(ja); } });
  }), []);

  const schluesselEintragen = async () => {
    const r = await schluesselSpeichern(neuerSchluessel);
    if (!r.ok) { setSchluesselMeldung(r.grund); return; }
    setNeuerSchluessel(""); setSchluesselMeldung("");
    setStand(await schluesselLaden());
    onNotice({ kind: "success", text: r.dauerhaft ? "Schlüssel verschlüsselt gespeichert." : "Schlüssel gilt, bis die App geschlossen wird." });
  };
  const schluesselWeg = () => { schluesselLoeschen(); setStand((s) => (s ? { ...s, schluessel: null } : s)); };
  const einstellen = (e: Einstellungen) => { setEinstellungen(e); einstellungenSchreiben(e); };
  const neuesGespraech = () => { gespraech.current = { verlauf: [], map: {}, kennungen: new Kennungen() }; setBeitraege([]); setAuftragEur(null); };

  const senden = async () => {
    const text = frage.trim();
    if (!text || laeuft || !stand?.schluessel) return;
    const p = pseudo();
    if (modus === "maske" && !p) { anhaengen({ art: "meldung", text: "Der Baustein zum Unkenntlichmachen ist nicht geladen. Ohne ihn geht nichts hinaus." }); return; }
    const ab = new AbortController(); abbruch.current = ab;
    freigegeben.current.clear();
    setLaeuft(true); setFrage(""); setAuftragEur(0); anhaengen({ art: "du", text });
    try {
      const [{ claudeBote }, liste] = await Promise.all([import("./claude-bote"), prueflisteLaden()]);
      const g = gespraech.current, tag = tagLesen();
      const gemeldet = new Set<string>();
      const aufSchritt = (s: Schritt) => { for (const x of s.gesperrt) if (!gemeldet.has(x.kennung)) { gemeldet.add(x.kennung); anhaengen({ art: "halt", titel: x.titel, grund: x.grund }); } };
      const r = await auftragFahren({
        bote: claudeBote(stand.schluessel), modell: einstellungen.modell, modus, verlauf: g.verlauf, map: g.map, frage: text,
        lage: `Heute: ${new Date().toISOString().slice(0, 10)} · Geöffnete Seite der App: ${seite}`,
        ausfuehrer: claudeAusfuehrer(() => akte.current, g.kennungen, (titel) => fragen({ art: "gesundheit", titel }), freigegeben.current),
        tor: p ? claudeTor(p, profil) : OFFEN_TOR, anweisung: anweisungPruefer(liste),
        grenzeAuftragEur: einstellungen.grenzen.jeAuftragEur, tagRestEur: einstellungen.grenzen.jeTagEur - tag.eur,
        weiter: (grund, eur) => fragen({ art: "grenze", grund, eur }), aufSchritt, signal: ab.signal,
      });
      gespraech.current = { ...g, verlauf: r.verlauf, map: r.map };
      const s = spur(r.protokoll.schritte);
      if (s.gelesen.length) anhaengen({ art: "spur", gelesen: s.gelesen });
      if (r.antwort) anhaengen({ art: "claude", text: r.antwort, hinweise: r.hinweise, offen: r.offen });
      if (r.meldung) anhaengen({ art: "meldung", text: r.meldung });
      setAuftragEur(r.protokoll.eur);
      if (r.kosten.aufrufe > 0) setHeuteEur(tagBuchen(r.protokoll.eur).eur);
      setProtokoll((await protokollMerken(r.protokoll)).liste);
    } catch (e) {
      anhaengen({ art: "meldung", text: `Das ging nicht: ${e instanceof Error ? e.message : String(e)}` });
    } finally {
      abbruch.current = null; setLaeuft(false); setRueckfrage(null);
      setModus("maske"); // jeder Auftrag beginnt mit Maske (Klaus 01.12.2026)
    }
  };
  const anhalten = () => { abbruch.current?.abort(); rueckfrage?.antworten(false); };
  const kopieren = async (text: string) => { try { await navigator.clipboard.writeText(text); onNotice({ kind: "success", text: "Kopiert." }); } catch { onNotice({ kind: "error", text: "Kopieren ging nicht. Bitte den Text markieren und von Hand kopieren." }); } };
  const insZiel = (text: string) => { if (zielFeld?.isConnected) { insFeld(zielFeld, text); onNotice({ kind: "success", text: "Ins Feld übernommen." }); onClose(); } };

  const kopf = <>
    <div className="cl-kopf">
      <span className="cl-stern" aria-hidden="true">✦</span><strong>Claude</strong><span className="cl-tuer">eigener Schlüssel</span>
      <span className="cl-rechts">
        {beitraege.length > 0 && !laeuft && <button type="button" className="cl-knopf" onClick={neuesGespraech} data-claude-neu>Neues Gespräch</button>}
        <button type="button" className="cl-knopf cl-rund" onClick={() => setHilfe((h) => !h)} aria-expanded={hilfe} aria-label="Erklärung zu Maske und offen" data-claude-hilfe>?</button>
      </span>
    </div>
    <div className="cl-schalter" role="group" aria-label="Was Claude sieht">
      <button type="button" aria-pressed={modus === "maske"} disabled={laeuft} onClick={() => setModus("maske")} data-claude-modus="maske">durch die Maske</button>
      <button type="button" aria-pressed={modus === "offen"} disabled={laeuft} onClick={() => setModus("offen")} data-claude-modus="offen">offen</button>
    </div>
    {hilfe && <div className="cl-hilfe" data-claude-hilfe-text><ul>
      <li>„durch die Maske“: Namen und Nummern gehen verdeckt hinaus und kommen auf dem Gerät zurück.</li>
      <li>„offen“: Claude sieht den Text, wie er ist. Gilt für einen Auftrag, danach steht wieder die Maske.</li>
      <li>Claude sieht nur nach und ändert nichts.</li>
      <li>Was Warnungen trägt oder nicht geprüft ist, geht nicht hinaus. Gesundheit nur nach deinem Ja.</li>
      <li>Kosten: gerechnet aus der Antwort von Anthropic (Preisliste vom {PREISE_STAND.split("-").reverse().join(".")}), ein Dollar zählt wie ein Euro. Es gilt die Rechnung von Anthropic.</li>
    </ul></div>}
  </>;

  if (!stand) return <div className="cl-fenster" data-claude>{kopf}<p className="fine-print">Wird geladen …</p></div>;

  if (!stand.schluessel) return <div className="cl-fenster" data-claude data-claude-ohne-schluessel>
    {kopf}
    <div className="cl-karte">
      <div className="cl-karte-titel">Eigener Schlüssel</div>
      <label>Schlüssel von Anthropic einfügen
        <input type="password" autoComplete="off" spellCheck={false} value={neuerSchluessel} onChange={(e) => { setNeuerSchluessel(e.target.value); setSchluesselMeldung(""); }} placeholder="sk-ant-…" data-claude-schluessel/></label>
      {schluesselMeldung && <p className="cl-halt" data-claude-schluessel-meldung>{schluesselMeldung}</p>}
      {stand.fehler && <p className="cl-halt">{stand.fehler}</p>}
      <p className="fine-print" data-claude-ort={stand.ort}>{ORT_TEXT[stand.ort]}</p>
      <div className="cl-taten">
        <button type="button" className="cl-knopf cl-ja" disabled={!neuerSchluessel.trim()} onClick={() => void schluesselEintragen()} data-claude-schluessel-speichern>Speichern</button>
        <a className="cl-knopf" href="https://console.anthropic.com/" target="_blank" rel="noopener noreferrer">Schlüssel bei Anthropic holen</a>
      </div>
    </div>
  </div>;

  const letzter = protokoll[0];
  return <div className="cl-fenster" data-claude data-claude-bereit>
    {kopf}
    <div className="cl-verlauf" aria-live="polite" data-claude-verlauf>
      {beitraege.map((b, i) => b.art === "du" ? <div key={i} className="cl-du" data-claude-du>{b.text}</div>
        : b.art === "spur" ? <div key={i} className="cl-spur" data-claude-spur>Gelesen: {b.gelesen.join(" · ")}</div>
        : b.art === "halt" ? <div key={i} className="cl-spur cl-halt" data-claude-halt>Nicht gelesen: „{b.titel}“ – {b.grund}</div>
        : b.art === "meldung" ? <div key={i} className="cl-spur cl-halt" data-claude-meldung>{b.text}</div>
        : <div key={i} className="cl-claude" data-claude-antwort>
            <div className="cl-text">{b.text}</div>
            {b.hinweise.length > 0 && <ul className="cl-liste fine-print" data-claude-hinweise>{b.hinweise.slice(0, 6).map((h, j) => <li key={j}>{h}</li>)}</ul>}
            {b.offen.length > 0 && <p className="fine-print">Unbekannte Platzhalter: {b.offen.join(", ")}</p>}
            <div className="cl-taten">
              {zielFeld?.isConnected && <button type="button" className="cl-knopf cl-ja" onClick={() => insZiel(b.text)} data-claude-ins-feld>Ins Feld übernehmen</button>}
              <button type="button" className="cl-knopf" onClick={() => void kopieren(b.text)} data-claude-kopieren><Copy size={15}/> Kopieren</button>
            </div>
          </div>)}
      {laeuft && !rueckfrage && <div className="cl-spur" data-claude-laeuft>Claude sieht nach …</div>}
      {rueckfrage?.art === "gesundheit" && <div className="cl-karte" data-claude-frage="gesundheit">
        <div className="cl-karte-titel">Gesundheit</div>
        <div>Claude möchte „{rueckfrage.titel}“ lesen. Für diesen Auftrag freigeben?</div>
        <div className="cl-taten"><button type="button" className="cl-knopf cl-ja" onClick={() => rueckfrage.antworten(true)} data-claude-ja>Ja, freigeben</button><button type="button" className="cl-knopf" onClick={() => rueckfrage.antworten(false)} data-claude-nein>Nein</button></div>
      </div>}
      {rueckfrage?.art === "grenze" && <div className="cl-karte" data-claude-frage="grenze">
        <div className="cl-karte-titel">Grenze erreicht</div>
        <div>{rueckfrage.grund === "tag" ? `Die Grenze je Tag (${eurText(einstellungen.grenzen.jeTagEur)}) ist erreicht.` : `Die Grenze je Auftrag (${eurText(einstellungen.grenzen.jeAuftragEur)}) ist erreicht.`} Dieser Auftrag bisher: {eurText(rueckfrage.eur)}. Weitermachen?</div>
        <div className="cl-taten"><button type="button" className="cl-knopf cl-ja" onClick={() => rueckfrage.antworten(true)} data-claude-ja>Ja, weiter</button><button type="button" className="cl-knopf" onClick={() => rueckfrage.antworten(false)} data-claude-nein>Aufhören</button></div>
      </div>}
      <div ref={ende}/>
    </div>

    <div className="cl-eingabe">
      <textarea rows={2} value={frage} onChange={(e) => setFrage(e.target.value)} placeholder="Frag etwas zu deinen Unterlagen …" aria-label="Frage an Claude" disabled={laeuft} data-claude-frage-feld
        onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void senden(); } }}/>
      <DictationButton value={frage} onChange={setFrage} label="Frage an Claude"/>
      {laeuft ? <button type="button" className="cl-knopf cl-rund" onClick={anhalten} aria-label="Anhalten" data-claude-anhalten><Square size={16}/></button>
        : <button type="button" className="cl-knopf cl-rund cl-ja" onClick={() => void senden()} disabled={!frage.trim()} aria-label="Senden" data-claude-senden><Send size={16}/></button>}
    </div>
    <div className="cl-kosten" data-claude-kosten>
      <span>Dieser Auftrag: {auftragEur === null ? "–" : eurText(auftragEur)}</span><span>heute: {eurText(heuteEur)}</span><span>Grenze je Auftrag: {eurText(einstellungen.grenzen.jeAuftragEur)}</span>
    </div>

    <details className="cl-protokoll" data-claude-protokoll>
      <summary>Was hat Claude gesehen und getan?</summary>
      {!letzter ? <p className="fine-print">Noch kein Auftrag.</p> : <>
        <ProtokollZeilen e={letzter}/>
        {protokoll.length > 1 && <details className="cl-frueher"><summary>Frühere Aufträge ({protokoll.length - 1})</summary>
          <ul className="cl-liste">{protokoll.slice(1, 21).map((e) => <li key={e.id}>{zeit(e.zeit)} · {e.modus === "offen" ? "offen" : "Maske"} · {e.schritte.reduce((a, s) => a + s.gelesen.filter((g) => g.art === "unterlage").length, 0)} gelesen · {eurText(e.eur)}</li>)}</ul></details>}
        <button type="button" className="cl-knopf" onClick={() => { protokollLeeren(); setProtokoll([]); }} data-claude-protokoll-leeren>Protokoll leeren</button>
      </>}
    </details>

    <details className="cl-protokoll" data-claude-einstellungen>
      <summary>Schlüssel, Modell und Grenzen</summary>
      <div className="cl-einstell">
        <div>Schlüssel: <code>{schluesselEnde(stand.schluessel)}</code> <button type="button" className="cl-knopf" onClick={schluesselWeg} disabled={laeuft} data-claude-schluessel-weg>Entfernen</button></div>
        <p className="fine-print" data-claude-ort={stand.ort}>{ORT_TEXT[stand.ort]}</p>
        <label>Modell
          <select value={einstellungen.modell} disabled={laeuft || beitraege.length > 0} onChange={(e) => einstellen({ ...einstellungen, modell: e.target.value as ModellId })} data-claude-modell>
            {MODELLE_WAEHLBAR.map((m) => <option key={m} value={m}>{PREISE[m].name}</option>)}</select></label>
        {beitraege.length > 0 && <p className="fine-print">Das Modell lässt sich für ein neues Gespräch ändern.</p>}
        <label>Grenze je Auftrag (€)
          <input type="number" inputMode="decimal" min={GRENZE_MIN} max={GRENZE_MAX} step={0.05} value={einstellungen.grenzen.jeAuftragEur} disabled={laeuft} onChange={(e) => einstellen({ ...einstellungen, grenzen: { ...einstellungen.grenzen, jeAuftragEur: Number(e.target.value) } })} data-claude-grenze-auftrag/></label>
        <label>Grenze je Tag (€)
          <input type="number" inputMode="decimal" min={GRENZE_MIN} max={GRENZE_MAX} step={0.5} value={einstellungen.grenzen.jeTagEur} disabled={laeuft} onChange={(e) => einstellen({ ...einstellungen, grenzen: { ...einstellungen.grenzen, jeTagEur: Number(e.target.value) } })} data-claude-grenze-tag/></label>
      </div>
    </details>
  </div>;
}

/** Ein Auftrag im Protokoll: gelesen, hinausgegangen, nicht hinausgegangen, Vorschläge, Modell und Kosten. */
function ProtokollZeilen({ e }: { e: ProtokollEintrag }) {
  const s = spur(e.schritte);
  const texte = e.schritte.filter((x) => x.hinaus);
  return <ul className="cl-liste" data-claude-protokoll-auftrag>
    <li>{zeit(e.zeit)} · {e.modus === "offen" ? "offen" : "durch die Maske"}</li>
    <li data-claude-p-gelesen>Gelesen: {s.gelesen.length ? `${s.gelesen.length} ${s.gelesen.length === 1 ? "Unterlage" : "Unterlagen"} (${s.gelesen.join(" · ")})` : "keine Unterlage"}</li>
    <li data-claude-p-hinaus>Hinausgegangen: {zahl(e.hinausZeichen)} Zeichen{e.modus === "maske" ? `, ${e.verdeckt} ${e.verdeckt === 1 ? "Angabe" : "Angaben"} verdeckt` : ", unverdeckt"}
      {e.platzhalter.length > 0 && <> ({e.platzhalter.slice(0, 4).map((t) => <span key={t} className="cl-maske-wort">{t}</span>)}{e.platzhalter.length > 4 ? " …" : ""})</>}
      {texte.length > 0 && <details data-claude-p-text><summary>Text ansehen</summary>{texte.map((x, i) => <pre key={i} className="cl-hinaus">{x.hinaus}</pre>)}</details>}</li>
    {s.gesperrt.length > 0 && <li className="cl-halt" data-claude-p-gesperrt>Nicht hinausgegangen: {s.gesperrt.map((g) => `„${g.titel}“ (${g.grund})`).join(" · ")}</li>}
    <li>Vorschläge: {e.vorschlaege} · geändert: nichts</li>
    <li data-claude-p-kosten>Modell und Kosten: {PREISE[e.modell]?.name || e.modell} · {e.kosten.aufrufe} {e.kosten.aufrufe === 1 ? "Anfrage" : "Anfragen"} · {zahl(e.kosten.ein + e.kosten.cacheLesen + e.kosten.cacheSchreiben)} Token hinein, {zahl(e.kosten.aus)} heraus · {eurText(e.eur)}{e.kosten.sicher ? "" : " (Modell ohne Preis in der Liste, hoch angesetzt)"}</li>
    {e.meldung && <li>{e.meldung}</li>}
  </ul>;
}
