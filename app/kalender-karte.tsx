// Bedienung des Kalenders (Klaus 2026-11-05, Vorschau freigegeben): Teil im Frist-Formular (Uhrzeit frei, Haken „In den
// Kalender eintragen“, Erinnerungs-Chips), Karte „Kalender verbinden“ (Anbieter → Kalender → Erinnerung → vorhandene
// übernehmen → fertig) und der automatische Abgleich, solange ein Kalender verbunden ist.
import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarCheck, CalendarClock, CalendarCog, CalendarPlus, Download, Link2Off, LogIn, RefreshCw } from "lucide-react";
import { fristKennungen, abgleichPlan, ALLE_ERINNERUNGEN, KURZ_ERINNERUNGEN, ERINNERUNG_VORGABE, erinnerungenOrdnen, erinnerungsName, MAX_ERINNERUNGEN, MAX_TAGE_VORHER, istPrivat, istTermin, kalenderAnbieterNamen, kalenderFelder, type ErinnerungsWahl, type KalenderAnbieter } from "../lib/kalender";
import type { FamilyRecordUnion, FamilyRelation } from "../lib/family-data-model";
import { istSpeicherDruck, speicherMeldung } from "../lib/speicher-fehler";
import { ANBIETER, kalenderNeuAnmelden, plattform, type KalenderInfo } from "./kalender-anbieter";
import { nochSo, type Ueberzaehlig } from "../lib/kalender-nummern";
import { DoppelteFenster } from "./kalender-doppelte-fenster";
import { danebenSatz, kalenderAbgleichen, nummernPruefen, ueberzaehligeSuchen, kalenderDateiAusgeben, kalenderEinstLesen, kalenderEinstSchreiben, kalenderStandMerken, type KalenderEinst } from "./kalender-abgleich";
import { LaufAnzeige, type Lauf } from "./lauf-anzeige";
import { doppelteTermine } from "../lib/kalender-doppelte";
import { andereKalenderApp } from "../lib/kalender-geraet";
import { erkanntStand } from "../lib/fristen-sicher";
import { einlesenAusfuehren, fragenAbtrennen, einlesenVorbereiten, gelesenMerken, einleseText, exklusiv, type EinleseVorschau } from "./kalender-einlesen";
import { einleseGeaendert } from "../lib/kalender-einlesen";
import { X } from "lucide-react";
import { readLocalVaultData, updateLocalScheduleKalender } from "./local-vault";
import { Ablaufbild, zurStelle } from "./ablaufbild";
import { InfoPopover } from "./ui-controls";
import { DatumFeld } from "./datum-feld";
import { askConfirm } from "./page-dialogs";

type Notice = { kind: "success" | "error" | "info"; text: string; knopf?: { text: string; ereignis: string }; knoepfe?: Array<{ text: string; ereignis: string }>; info?: string; ohneVorsatz?: boolean };
/** 2.28.121 A2 (Klaus 15.12.2026: „Kalender holen: A requested file or directory could not be found …“): deutsch, mit Grund; bei vollem
 *  Speicher der App mit Knopf „Organizer leeren“. Gelesen wird beim nächsten Holen neu (still, alle paar Minuten). */
function kalenderFehler(g: unknown): Notice {
  if (istSpeicherDruck(g)) return speicherMeldung(g, "Kalender holen");
  return { kind: "error", text: `Kalender holen: ${g instanceof Error ? g.message : String(g)}` };
}

// ---------- Gerätetest 2.28.106 Fund 8 (Klaus 08.12.2026): Kalender holt von selbst, ⟳ holt sofort, Fragen öffnen direkt ----------

/** Holen ist ab Werk an, sobald ein Kalender verbunden ist (vorgewählt: der verbundene Kalender). Wer es ausschaltet, bleibt aus. */
export function mitHolenVorgabe(einst: KalenderEinst): KalenderEinst {
  if (einst.anbieter === "ics" || einst.einlesen) return einst;
  return { ...einst, einlesen: { an: true, kalender: einst.kalenderId ? [{ id: einst.kalenderId, name: einst.kalenderName || "Kalender" }] : [], staende: {} } };
}

/** Ereignis: die bekannten Fragen „hier und im Kalender geändert“ öffnen (KalenderFragenHost); ohne detail die zuletzt gemerkten. */
export const KALENDER_FRAGEN = "familienakte:kalender-fragen";
let offeneFragen: EinleseVorschau | null = null;
export function kalenderFragenOeffnen(v?: EinleseVorschau) { if (v) offeneFragen = v; window.dispatchEvent(new Event(KALENDER_FRAGEN)); }

/** ⟳ (Startseite, Kalender): Akte → Kalender abgleichen und Termine holen, sofort. Bei Unterschieden öffnen die Fragen direkt.
 *  null = kein Kalender verbunden oder angemeldet (dann nichts zu tun). */
/** Offene Termine ohne Haken (vor dem Verbinden angelegt) gehen nie hinaus; „abgeglichen“ allein täuschte darüber hinweg (Klaus 01.01.2027, 2.28.162). */
const fehltHinweis = (records: FamilyRecordUnion[]) => { const n = records.filter((r) => istTermin(r) && !["erledigt", "zurückgestellt", "archiviert"].includes(r.status) && r.data.dueAt && kalenderFelder(r).kalenderEintragen === undefined && !istPrivat(r) && !erkanntStand(r.data)).length; return n ? ` ${n} ${n === 1 ? "offener Termin steht" : "offene Termine stehen"} noch nicht im Kalender: unter „Kalender verbinden“ auf „Einmal alle offenen eintragen“ tippen.` : ""; };
const RUHT = "Der Kalender wartet: In der Akte fehlen noch Einträge. Erst „Zurückholen“, dann geht es weiter.";
export async function kalenderJetzt(vaultHandle: FileSystemDirectoryHandle): Promise<{ text: string; fehler?: boolean } | null> {
  const roh = kalenderEinstLesen(); if (!roh || roh.anbieter === "ics") return null;
  const einst = mitHolenVorgabe(roh); if (einst !== roh) kalenderEinstSchreiben(einst);
  const a = ANBIETER[einst.anbieter];
  if (!a.zustand().bereit) return null;
  if (!a.verbunden() && !(await a.wiederaufnehmen?.())) { if (!offeneSchritte((await readLocalVaultData(vaultHandle)).records, [], einst)) return null; return { text: einst.anbieter === "geraet" ? "Kalender nicht abgeglichen: Android erlaubt es der App gerade nicht. Oben im Kalender auf „Erlauben“ tippen." : "Kalender nicht abgeglichen: Die Anmeldung ist abgelaufen. Oben im Kalender auf „Neu anmelden“ tippen.", fehler: true }; }
  return exklusiv(async () => {
    const frisch = await readLocalVaultData(vaultHandle);
    const r = await kalenderAbgleichen(vaultHandle, frisch.records, frisch.relations, einst); if (r.ruht) return { text: RUHT, fehler: true };
    let geholt = "";
    if (einst.einlesen?.an && einst.einlesen.kalender.length) {
      const v = await einlesenVorbereiten((await readLocalVaultData(vaultHandle)).records, einst);
      if (v.zaehlung.konflikte) { const t = fragenAbtrennen(v, einst); if (t.rest.schritte.length) await einlesenAusfuehren(vaultHandle, einst, t.rest); kalenderFragenOeffnen(t.fragen); geholt = ` ${frageText(v)} – bitte entscheiden.`; }
      else if (v.schritte.length) { const z = await einlesenAusfuehren(vaultHandle, einst, v); geholt = ` Geholt: ${einleseText(z)}`; }
      else if (v.fehler.length) return { text: `Kalender holen: ${v.fehler[0]}`, fehler: true };
      else gelesenMerken(einst, v);
    }
    if (r.fehler.length) return { text: `Kalender: ${r.fehler[0]}`, fehler: true };
    if (r.daneben) return { text: `Kalender: ${danebenSatz(r.daneben)}${geholt}` };
    return { text: `Kalender abgeglichen${r.angelegt + r.geaendert + r.entfernt ? ` (${r.angelegt} neu, ${r.geaendert} geändert, ${r.entfernt} entfernt)` : ""}.${geholt}${fehltHinweis(frisch.records)}` };
  });
}

/** Gibt es etwas ins Register zu schreiben? */
const aenderungen = ({ zaehlung: z }: EinleseVorschau) => z.anlegen + z.aendern + z.archivieren + z.doppelt + z.ergaenzen + (z.still || 0) > 0;

/** Einmal an der Seite: zeigt die Fragen, wenn KALENDER_FRAGEN kommt (⟳, automatisches Holen über „Jetzt entscheiden“). */
export function KalenderFragenHost({ vaultHandle, onRefresh, onNotice }: { vaultHandle: FileSystemDirectoryHandle | null; onRefresh: () => Promise<void>; onNotice: (n: Notice) => void }) {
  const [v, setV] = useState<EinleseVorschau | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { const h = () => { if (offeneFragen) setV(offeneFragen); }; window.addEventListener(KALENDER_FRAGEN, h); return () => window.removeEventListener(KALENDER_FRAGEN, h); }, []);
  if (!v) return null;
  const zu = () => { setV(null); offeneFragen = null; };
  const entscheiden = async (wahl: Record<string, "hier" | "dort">) => {
    const einst = kalenderEinstLesen(); if (!einst || !vaultHandle) { zu(); return; }
    setBusy(true);
    try { const z = await exklusiv(() => einlesenAusfuehren(vaultHandle, einst, v, wahl)); zu(); await onRefresh(); onNotice({ kind: "success", text: `Termine geholt: ${einleseText(z)}` }); }
    catch (g) { onNotice(kalenderFehler(g)); }
    finally { setBusy(false); }
  };
  return <HolKonflikte vorschau={v} busy={busy} onEntscheiden={(w) => void entscheiden(w)} onClose={zu}/>;
}

export function useKalenderEinst() {
  const [einst, setEinst] = useState<KalenderEinst | null>(() => kalenderEinstLesen());
  useEffect(() => {
    const lesen = () => setEinst(kalenderEinstLesen());
    window.addEventListener("familienakte-kalender", lesen);
    return () => window.removeEventListener("familienakte-kalender", lesen);
  }, []);
  return einst;
}

export function kalenderZiel(einst: KalenderEinst | null) {
  return einst ? `${kalenderAnbieterNamen[einst.anbieter]}${einst.kalenderName && einst.anbieter !== "ics" ? ` · ${einst.kalenderName}` : ""}` : "";
}

// ---------- Vorschlag aus dem Eingang ----------

export type FristVorschlag = { titel: string; datum: string | null; hinweis: string; quelle?: string; dokumentId?: string };
let vorschlag: FristVorschlag | null = null;
/** Eingang → Fristen: Vorschlag ablegen; das Formular übernimmt ihn vorausgefüllt, gespeichert wird erst nach Bestätigung. */
export function fristVorschlagSetzen(v: FristVorschlag) { vorschlag = v; }
export function fristVorschlagNehmen() { const v = vorschlag; vorschlag = null; return v; }
export function fristAusHinweis(hinweis: string) {
  const iso = hinweis.match(/\b(20\d{2}-\d{2}-\d{2})\b/)?.[1];
  if (iso) return iso;
  const de = hinweis.match(/\b(\d{1,2})\.(\d{1,2})\.(20\d{2})\b/);
  return de ? `${de[3]}-${de[2].padStart(2, "0")}-${de[1].padStart(2, "0")}` : null;
}

// ---------- Erinnerungs-Chips ----------

export function ErinnerungsChips({ wert, onChange, name = "Erinnern", schnell = ALLE_ERINNERUNGEN }: { wert: ErinnerungsWahl[]; onChange: (w: ErinnerungsWahl[]) => void; name?: string; schnell?: ErinnerungsWahl[] }) {
  // Schnellwahl als Chips; dazu jede gewählte eigene Wahl als eigener Chip und die Auswahl „weitere …“ (Minuten, Tage, eigene Zeit).
  const chips = erinnerungenOrdnen([...schnell, ...wert]);
  const weitere: ErinnerungsWahl[] = [...KURZ_ERINNERUNGEN.slice().reverse(), ...Array.from({ length: MAX_TAGE_VORHER }, (_, i) => `${i + 1}d` as ErinnerungsWahl)].filter((w) => !wert.includes(w) && !schnell.includes(w));
  const umschalten = (w: ErinnerungsWahl) => onChange(wert.includes(w) ? wert.filter((x) => x !== w) : erinnerungenOrdnen([...wert, w]));
  // Eigene Zeit (Klaus 2026-11-05): Tag und Uhrzeit frei, z. B. mittags statt während der Arbeit.
  const [eigen, setEigen] = useState(false);
  const [eDatum, setEDatum] = useState(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
  const [eZeit, setEZeit] = useState("12:30");
  return <div className="kalender-chips" role="group" aria-label={name}>
    {chips.map((w) => { const an = wert.includes(w); return <button key={w} type="button" className={`kalender-chip${an ? " an" : ""}`} aria-pressed={an} data-erinnerung={w} onClick={() => umschalten(w)}>{erinnerungsName(w)}</button>; })}
    <select className="kalender-tage" aria-label="Weitere Erinnerungen" data-erinnerung-tage value="" onChange={(e) => { if (e.target.value === "eigen") { setEigen(true); return; } const w = /^\d+$/.test(e.target.value) ? `${e.target.value}d` : e.target.value; if (w) onChange(erinnerungenOrdnen([...wert, w])); }}>
      <option value="">weitere …</option>
      <option value="eigen">eigene Zeit …</option>
      {weitere.map((w) => <option key={w} value={w}>{erinnerungsName(w)}</option>)}
    </select>
    {eigen && <span className="kalender-eigen" data-erinnerung-eigen>
      <DatumFeld value={eDatum} onChange={(e) => setEDatum(e.target.value)} aria-label="Tag der Erinnerung" data-erinnerung-eigen-tag/>
      <DatumFeld art="time" value={eZeit} onChange={(e) => setEZeit(e.target.value)} aria-label="Uhrzeit der Erinnerung" data-erinnerung-eigen-zeit/>
      <button type="button" className="button secondary" disabled={!eDatum || !eZeit} onClick={() => { onChange(erinnerungenOrdnen([...wert, `@${eDatum}T${eZeit}`])); setEigen(false); }} data-erinnerung-eigen-ok>Übernehmen</button>
    </span>}
    {wert.length > MAX_ERINNERUNGEN && <small className="fine-print" data-erinnerung-grenze>Kalender nehmen höchstens {MAX_ERINNERUNGEN} Erinnerungen; es gelten die {MAX_ERINNERUNGEN} nächsten am Termin.</small>}
  </div>;
}

// ---------- Eigener Kalender je Eintrag ----------

export type KalenderWahl = { anbieter: KalenderAnbieter; kalenderId: string; name?: string };
let kalenderListeVorrat: { anbieter: KalenderAnbieter; liste: KalenderInfo[] } | null = null;

/**
 * Kalender nur für diesen Eintrag (Klaus 2026-11-05): Vorauswahl ist immer der aus „Kalender verbinden“; wählbar sind die
 * Kalender desselben Kontos. Ohne Anmeldung (Browser nach Neuladen) bleibt es beim eingestellten – keine leere Auswahl.
 */
export function KalenderAuswahl({ einst, wert, onChange }: { einst: KalenderEinst | null; wert: KalenderWahl | null; onChange: (w: KalenderWahl | null) => void }) {
  const [liste, setListe] = useState<KalenderInfo[] | null>(kalenderListeVorrat && einst && kalenderListeVorrat.anbieter === einst.anbieter ? kalenderListeVorrat.liste : null);
  useEffect(() => {
    if (!einst || einst.anbieter === "ics" || liste) return;
    const a = ANBIETER[einst.anbieter];
    if (!a.verbunden()) return;
    let aus = false;
    void a.kalender().then((l) => { if (aus) return; kalenderListeVorrat = { anbieter: einst.anbieter, liste: l }; setListe(l); }).catch(() => undefined);
    return () => { aus = true; };
  }, [einst?.anbieter, liste]);
  if (!einst || einst.anbieter === "ics" || !liste || liste.length < 2) return null;
  const aktuell = wert && wert.anbieter === einst.anbieter ? wert.kalenderId : einst.kalenderId;
  return <label className="kalender-auswahl" data-kalender-auswahl><span>Kalender für diesen Eintrag</span>
    <select value={aktuell} onChange={(e) => { const k = liste.find((x) => x.id === e.target.value); onChange(!k || k.id === einst.kalenderId ? null : { anbieter: einst.anbieter, kalenderId: k.id, name: k.name }); }}>
      {liste.map((k) => <option key={k.id} value={k.id}>{k.name}{k.id === einst.kalenderId ? " (Einstellung)" : ""}</option>)}
    </select></label>;
}

/** Teil im Formular „Frist oder Aufgabe anlegen“. */
export function KalenderFormTeil({ einst, eintragen, setEintragen, erinnerungen, setErinnerungen, kalenderWahl = null, setKalenderWahl }: { einst: KalenderEinst | null; eintragen: boolean; setEintragen: (v: boolean) => void; erinnerungen: ErinnerungsWahl[]; setErinnerungen: (w: ErinnerungsWahl[]) => void; kalenderWahl?: KalenderWahl | null; setKalenderWahl?: (w: KalenderWahl | null) => void }) {
  return <div className="kalender-formteil" data-kalender-formteil>
    <label className="check-row"><input type="checkbox" checked={eintragen} onChange={(e) => setEintragen(e.target.checked)} data-kalender-haken/><span><strong>In den Kalender eintragen</strong><small>{einst ? `Kalender: ${kalenderZiel(einst)} (gewählt unter „Kalender verbinden“)` : <>Kein Kalender verbunden <button type="button" className="kalender-sprung" aria-label="Zu „Kalender verbinden“" title="Zu „Kalender verbinden“" data-kalender-sprung onClick={(e) => { e.preventDefault(); zurStelle("#kalender-verbinden"); }}>▽</button></>}</small></span></label>
    {eintragen && setKalenderWahl && <KalenderAuswahl einst={einst} wert={kalenderWahl} onChange={setKalenderWahl}/>}
    {/* U16: die Erinnerungszeiten gelten auch für die App-Glocke – immer sichtbar, nicht nur mit Kalender-Haken. */}
    {<details className="kalender-erinnerung" data-kalender-erinnerung>
      <summary><span className="kalender-etikett">Erinnern:</span> <strong>{erinnerungen.map((w) => erinnerungsName(w)).join(", ") || "keine"}</strong> <span className="kalender-aendern">ändern ▾</span></summary>
      <ErinnerungsChips wert={erinnerungen} onChange={setErinnerungen}/>{einst?.anbieter === "microsoft" && erinnerungen.length > 1 && <small className="fine-print">Microsoft kennt eine Erinnerung je Termin: es gilt die früheste.</small>}
    </details>}
  </div>;
}

// ---------- Automatischer Abgleich ----------

/** Plan ohne Netz: wie viele Fristen warten auf den Kalender? */
export function offeneSchritte(records: FamilyRecordUnion[], relations: FamilyRelation[], einst: KalenderEinst | null) {
  if (!einst || einst.anbieter === "ics") return 0;
  return abgleichPlan(records, { anbieter: einst.anbieter, kalenderId: einst.kalenderId }, { vorgabe: einst.erinnerungen, relations }).filter((s) => s.art !== "gleich").length;
}

/**
 * Hält den verbundenen Kalender aktuell: nach jeder Änderung an Fristen (anlegen, erledigt, zurückgestellt, Haken) läuft
 * der Abgleich, solange der Zugang gilt. Ohne Zugang (Browser nach Neuladen) wartet er sichtbar auf „Neu anmelden“.
 */
const ERLAUBT = "familienakte:kalender-erlaubt";
export function useKalenderAutoAbgleich(vaultHandle: FileSystemDirectoryHandle | null, records: FamilyRecordUnion[], relations: FamilyRelation[], aktualisieren: () => Promise<void>, melden: (n: Notice) => void) {
  const einst = useKalenderEinst();
  const laeuft = useRef(false);
  const zuletztGelaufen = useRef("");
  const zuletztGeholt = useRef(0);
  const [bereit, setBereit] = useState(0);
  useEffect(() => { if (einst?.anbieter === "geraet") void ANBIETER.geraet.wiederaufnehmen?.().then(() => setBereit((x) => x + 1)); }, [einst?.anbieter]);
  // Android hat das Recht wieder gegeben: was wartet, geht gleich hinaus und herein, nicht erst bei der nächsten Änderung
  useEffect(() => { const erlaubt = () => { zuletztGeholt.current = 0; setBereit((x) => x + 1); }; window.addEventListener(ERLAUBT, erlaubt); return () => window.removeEventListener(ERLAUBT, erlaubt); }, []);
  // Fund 8: Holen ab Werk an, sobald ein Kalender verbunden ist (einmal gespeichert; der Haken in „Termine holen“ zeigt es).
  useEffect(() => { if (einst && einst.anbieter !== "ics" && !einst.einlesen) kalenderEinstSchreiben(mitHolenVorgabe(einst)); }, [einst]);
  useEffect(() => {
    if (!vaultHandle || !einst || einst.anbieter === "ics" || laeuft.current) return;
    const anbieter = ANBIETER[einst.anbieter];
    if (!anbieter.zustand().bereit || !anbieter.verbunden()) return;
    const offen = abgleichPlan(records, { anbieter: einst.anbieter, kalenderId: einst.kalenderId }, { vorgabe: einst.erinnerungen, relations }).filter((s) => s.art !== "gleich");
    if (!offen.length) { zuletztGelaufen.current = ""; return; }
    // Sicherung gegen Endlosläufe: bleibt nach einem fehlerfreien Lauf genau dieselbe Arbeit übrig, läuft sie nicht noch einmal
    // von selbst (jeder Lauf schreibt Register und Sicherung). Eine Änderung an den Fristen ergibt einen neuen Plan.
    const kennung = offen.map((s) => `${s.art}:${s.recordId}:${s.kalenderId}:${"eintrag" in s ? s.eintrag.stand : ""}`).join("|");
    if (kennung === zuletztGelaufen.current) return;
    zuletztGelaufen.current = kennung;
    laeuft.current = true;
    void exklusiv(() => kalenderAbgleichen(vaultHandle, records, relations, einst))
      .then(async (r) => { if (r.fehler.length) zuletztGelaufen.current = ""; if (r.geprueft || r.angelegt + r.geaendert + r.entfernt) await aktualisieren(); if (r.fehler.length) melden({ kind: "error", text: `Kalender: ${r.fehler[0]}` }); else if (r.daneben) melden({ kind: "info", text: danebenSatz(r.daneben) }); })
      .catch((g) => { zuletztGelaufen.current = ""; melden({ kind: "error", text: `Kalender: ${g instanceof Error ? g.message : String(g)}` }); })
      .finally(() => { laeuft.current = false; });
    // Bewusst ohne letzterFehler/letzterAbgleich: ein Fehler wiederholt sich nicht von selbst, erst nach einer Änderung.
  }, [vaultHandle, records, relations, einst?.anbieter, einst?.kalenderId, einst?.erinnerungen?.join(), bereit]);
  // Stufe D: Termine aus dem Kalender holen – beim Start, beim Zurückkehren in die App (Fund 8, höchstens jede Minute) und alle
  // 15 Minuten. Unterschiede (hier und im Kalender geändert): Meldung mit „Jetzt entscheiden“, das die Fragen direkt öffnet.
  const aktuell = useRef({ records, aktualisieren, melden }); aktuell.current = { records, aktualisieren, melden };
  useEffect(() => {
    if (!vaultHandle || !einst?.einlesen?.an || einst.anbieter === "ics") return;
    const holen = async (abstand = 15 * 60000) => {
      const a = ANBIETER[einst.anbieter];
      if (laeuft.current || !a.zustand().bereit || !a.verbunden() || Date.now() - zuletztGeholt.current < abstand) return;
      laeuft.current = true; zuletztGeholt.current = Date.now();
      try {
        await exklusiv(async () => {
          if (await nummernPruefen(vaultHandle, einst)) await aktuell.current.aktualisieren();
          const v = await einlesenVorbereiten((await readLocalVaultData(vaultHandle)).records, einst);
          if (v.zaehlung.konflikte) { const t = fragenAbtrennen(v, einst); offeneFragen = t.fragen; if (aenderungen(t.rest)) { await einlesenAusfuehren(vaultHandle, einst, t.rest); await aktuell.current.aktualisieren(); } aktuell.current.melden({ kind: "info", text: `Kalender: ${frageText(v)}.`, knopf: { text: "Jetzt entscheiden", ereignis: KALENDER_FRAGEN } }); return; }
          if (aenderungen(v)) { const z = await einlesenAusfuehren(vaultHandle, einst, v); await aktuell.current.aktualisieren(); if (einleseGeaendert(z)) aktuell.current.melden({ kind: "success", text: `Kalender geholt: ${einleseText(z)}` }); }
          else if (v.fehler.length) aktuell.current.melden({ kind: "error", text: `Kalender holen: ${v.fehler[0]}` });
          else gelesenMerken(einst, v);
        });
      } catch (g) { aktuell.current.melden(kalenderFehler(g)); }
      finally { laeuft.current = false; }
    };
    void holen();
    const takt = window.setInterval(() => { if (document.visibilityState === "visible") void holen(); }, 60000);
    const zurueck = () => { if (document.visibilityState === "visible") void holen(60000); };
    document.addEventListener("visibilitychange", zurueck);
    return () => { window.clearInterval(takt); document.removeEventListener("visibilitychange", zurueck); };
  }, [vaultHandle, einst?.anbieter, einst?.einlesen?.an, einst?.einlesen?.kalender?.map((k) => k.id).join(), bereit]);
}

// ---------- Hinweis „neu anmelden“ ----------

/**
 * Im Browser gilt die Kalender-Anmeldung nur bis zum Neuladen (etwa eine Stunde). Warten dann Termine, steht oben ein
 * deutlicher Hinweis (Klaus 2026-11-05): ein Tipp meldet ohne Kontoauswahl neu an und trägt die wartenden Termine ein.
 */
export function KalenderAnmeldeHinweis({ vaultHandle, records, relations, onRefresh, onNotice }: { vaultHandle: FileSystemDirectoryHandle | null; records: FamilyRecordUnion[]; relations: FamilyRelation[]; onRefresh: () => Promise<void>; onNotice: (n: Notice) => void }) {
  const einst = useKalenderEinst();
  const [busy, setBusy] = useState(false);
  const [, setTakt] = useState(0);
  useEffect(() => { const neu = () => setTakt((x) => x + 1); window.addEventListener("pb:network", neu); return () => window.removeEventListener("pb:network", neu); }, []);
  // Gerätekalender (2.28.162): hat Android das Recht genommen (neu installiert, lange nicht benutzt), ging nichts mehr hinaus und niemand sagte es
  const [gefragt, setGefragt] = useState(false), geraet = einst?.anbieter === "geraet";
  useEffect(() => { if (!geraet) return; const nach = () => { const vorher = ANBIETER.geraet.verbunden(); if (document.visibilityState === "visible") void ANBIETER.geraet.wiederaufnehmen?.().then(() => { if (!vorher && ANBIETER.geraet.verbunden()) window.dispatchEvent(new Event(ERLAUBT)); setGefragt(true); setTakt((x) => x + 1); }); }; nach(); document.addEventListener("visibilitychange", nach); return () => document.removeEventListener("visibilitychange", nach); }, [geraet]);
  if (!einst || !vaultHandle || einst.anbieter === "ics" || (geraet && !gefragt)) return null;
  const a = ANBIETER[einst.anbieter];
  const warten = offeneSchritte(records, relations, einst);
  if (!warten || a.verbunden() || !a.zustand().bereit) return null;
  const los = async () => {
    setBusy(true);
    try {
      if (geraet) await a.verbinden(); else await kalenderNeuAnmelden(einst.anbieter as "google" | "microsoft");
      const r = await exklusiv(async () => { const d = await readLocalVaultData(vaultHandle); return kalenderAbgleichen(vaultHandle, d.records, d.relations, einst); });
      await onRefresh(); window.dispatchEvent(new Event(ERLAUBT));
      onNotice(r.fehler.length ? { kind: "error", text: `Kalender: ${r.fehler[0]}` } : r.daneben ? { kind: "info", text: danebenSatz(r.daneben) } : { kind: "success", text: `Kalender: ${r.angelegt} neu, ${r.geaendert} geändert, ${r.entfernt} entfernt.` });
    } catch (g) { onNotice({ kind: "error", text: `Kalender: ${g instanceof Error ? g.message : String(g)}` }); }
    finally { setBusy(false); setTakt((x) => x + 1); }
  };
  return <div className="kalender-anmelde-hinweis" role="status" data-kalender-anmelde-hinweis>
    <CalendarClock size={18}/><span><strong>{warten} Termin{warten === 1 ? "" : "e"} warte{warten === 1 ? "t" : "n"} auf {geraet ? `den Kalender „${einst.kalenderName}“` : `den ${kalenderAnbieterNamen[einst.anbieter]}`}</strong><small>{geraet ? "Android erlaubt es der App gerade nicht." : "Die Anmeldung ist abgelaufen."}</small></span>
    <button type="button" className="button primary" onClick={() => void los()} disabled={busy} data-kalender-neu-anmelden>{busy ? "…" : geraet ? "Erlauben" : "Neu anmelden"}</button>
  </div>;
}

// ---------- Karte „Kalender verbinden“ ----------

const anbieterKurz: Record<KalenderAnbieter, string> = { geraet: "Kalender auf diesem Gerät", google: "Google Kalender", microsoft: "Microsoft Kalender", ics: "Kalenderdatei (.ics)" };
/** Android schreibt über den Gerätekalender; Windows und Browser über die Konten. Die Datei geht überall. */
const anbieterFuer = (pl: string): KalenderAnbieter[] => pl === "android" ? ["geraet", "ics"] : ["google", "microsoft", "ics"];

export function KalenderVerbinden({ vaultHandle, records, relations, onRefresh, onNotice }: { vaultHandle: FileSystemDirectoryHandle | null; records: FamilyRecordUnion[]; relations: FamilyRelation[]; onRefresh: () => Promise<void>; onNotice: (n: Notice) => void }) {
  const einst = useKalenderEinst();
  const [wahl, setWahl] = useState<KalenderAnbieter | null>(einst?.anbieter || null);
  const [liste, setListe] = useState<KalenderInfo[] | null>(null);
  const [kalenderId, setKalenderId] = useState(einst?.kalenderId || "");
  const [erinnerungen, setErinnerungen] = useState<ErinnerungsWahl[]>(einst?.erinnerungen || ERINNERUNG_VORGABE);
  const [busy, setBusy] = useState("");
  const [fehler, setFehler] = useState("");
  const [, setTakt] = useState(0);
  // Stufe D: Termine aus dem Kalender holen
  const [holListe, setHolListe] = useState<KalenderInfo[] | null>(null);
  const [holVorschau, setHolVorschau] = useState<EinleseVorschau | null>(null);
  const [lauf, setLauf] = useState<Lauf | null>(null);
  const pl = plattform();
  const offen = records.filter((r) => istTermin(r) && !["erledigt", "zurückgestellt", "archiviert"].includes(r.status) && r.data.dueAt);
  const ohneHaken = offen.filter((r) => kalenderFelder(r).kalenderEintragen === undefined && !istPrivat(r) && !erkanntStand(r.data)); // S4: erkannte erst nach „Stimmt“
  const warten = offeneSchritte(records, relations, einst);
  const verbunden = Boolean(einst);
  const zugangDa = einst ? ANBIETER[einst.anbieter].verbunden() : false;

  useEffect(() => { setErinnerungen(einst?.erinnerungen || ERINNERUNG_VORGABE); }, [einst?.erinnerungen?.join()]);
  useEffect(() => {
    const neu = () => setTakt((x) => x + 1);
    window.addEventListener("pb:network", neu);
    return () => window.removeEventListener("pb:network", neu);
  }, []);

  const tun = useCallback(async (was: string, fn: () => Promise<void>) => {
    setBusy(was); setFehler("");
    try { await fn(); } catch (g) { setFehler(g instanceof Error ? g.message : String(g)); }
    finally { setBusy(""); setLauf(null); setTakt((x) => x + 1); }
  }, []);

  const anbieterWaehlen = (art: KalenderAnbieter) => tun("verbinden", async () => {
    setWahl(art); setListe(null); setKalenderId("");
    const a = ANBIETER[art];
    await a.verbinden();
    const k = await a.kalender();
    setListe(k);
    const vorgabe = k.find((x) => x.haupt) || k[0];
    if (vorgabe) setKalenderId(vorgabe.id);
    if (art === "ics") kalenderEinstSchreiben({ anbieter: "ics", kalenderId: "datei", kalenderName: "Kalenderdatei", erinnerungen });
  });

  const kalenderUebernehmen = () => tun("speichern", async () => {
    if (!wahl || !liste) return;
    const k = liste.find((x) => x.id === kalenderId);
    if (!k) throw new Error("Bitte einen Kalender wählen.");
    kalenderEinstSchreiben({ anbieter: wahl, kalenderId: k.id, kalenderName: k.name, konto: k.konto, erinnerungen });
    onNotice({ kind: "success", text: `Kalender verbunden: ${kalenderAnbieterNamen[wahl]} · ${k.name}.` });
  });

  const erinnerungSetzen = (w: ErinnerungsWahl[]) => { setErinnerungen(w); if (einst) kalenderEinstSchreiben({ ...einst, erinnerungen: w }); };

  const vorhandeneUebernehmen = () => tun("uebernehmen", async () => {
    if (!vaultHandle) throw new Error("Bitte zuerst einen Tresor verbinden.");
    if (!ohneHaken.length) return;
    if (!(await askConfirm(`${ohneHaken.length} offene Frist${ohneHaken.length === 1 ? "" : "en"} und Aufgaben in den Kalender eintragen?`))) return;
    await updateLocalScheduleKalender(vaultHandle, ohneHaken.map((r) => ({ id: r.id, kalenderEintragen: true })));
    await onRefresh();
    onNotice({ kind: "success", text: `${ohneHaken.length} offene Einträge sind zum Eintragen markiert.` });
  });

  const jetztAbgleichen = () => tun("abgleich", async () => {
    if (!einst || !vaultHandle) return;
    if (einst.anbieter === "ics") {
      const r = await kalenderDateiAusgeben(vaultHandle, records, relations, einst);
      if (r.ergebnis !== "abgebrochen") onNotice({ kind: "success", text: `Kalenderdatei mit ${r.anzahl} Frist${r.anzahl === 1 ? "" : "en"} ${r.ergebnis === "gespeichert" ? "gespeichert" : "heruntergeladen"}. Öffnen, um sie in den Kalender zu übernehmen.` });
      await onRefresh();
      return;
    }
    const a = ANBIETER[einst.anbieter];
    if (!a.verbunden()) await a.verbinden();
    // Frisch aus dem Register lesen: ein Knopfdruck soll den tatsächlichen Stand hinausschreiben, nicht den zuletzt gezeigten.
    const { r, geholt, fehlt } = await exklusiv(async () => {
      const frisch = await readLocalVaultData(vaultHandle);
      const r = await kalenderAbgleichen(vaultHandle, frisch.records, frisch.relations, einst);
      let geholt = "";
      if (einst.einlesen?.an && einst.einlesen.kalender.length) {
        const v = await einlesenVorbereiten((await readLocalVaultData(vaultHandle)).records, einst, setLauf);
        if (v.zaehlung.konflikte) setHolVorschau(v);
        else if (v.schritte.length) { const z = await einlesenAusfuehren(vaultHandle, einst, v, {}, setLauf); geholt = ` Geholt: ${einleseText(z)}`; }
      }
      return { r, geholt, fehlt: fehltHinweis(frisch.records) };
    });
    await onRefresh(); if (r.ruht) throw new Error(RUHT);
    if (r.fehler.length) throw new Error(r.fehler[0]);
    onNotice({ kind: "success", text: `Kalender abgeglichen: ${r.angelegt} neu, ${r.geaendert} geändert, ${r.entfernt} entfernt.${r.daneben ? ` ${danebenSatz(r.daneben)}` : ""}${geholt}${fehlt}` });
  });

  const holenAn = (an: boolean) => tun("holen", async () => {
    if (!einst || einst.anbieter === "ics") return;
    if (!an) { kalenderEinstSchreiben({ ...einst, einlesen: { ...(einst.einlesen || { kalender: [], staende: {} }), an: false } }); return; }
    // Erst die Einstellung (Haken springt sofort um; vorgewählt ist der verbundene Kalender), dann die Liste der Kalender holen.
    const vorher = einst.einlesen?.kalender?.length ? einst.einlesen.kalender : [{ id: einst.kalenderId, name: einst.kalenderName }];
    kalenderEinstSchreiben({ ...einst, einlesen: { an: true, kalender: vorher, staende: einst.einlesen?.staende || {} } });
    const a = ANBIETER[einst.anbieter]; if (!a.verbunden()) await a.verbinden();
    setHolListe(await a.kalender());
  });
  const holKalenderListe = () => tun("holen", async () => { if (!einst || einst.anbieter === "ics") return; const a = ANBIETER[einst.anbieter]; if (!a.verbunden()) await a.verbinden(); setHolListe(await a.kalender()); });
  const holKalenderWaehlen = (k: KalenderInfo, an: boolean) => {
    if (!einst?.einlesen) return;
    const liste = einst.einlesen.kalender.filter((x) => x.id !== k.id);
    kalenderEinstSchreiben({ ...einst, einlesen: { ...einst.einlesen, kalender: an ? [...liste, { id: k.id, name: k.name }] : liste } });
  };
  const jetztHolen = () => { setLauf({ text: "Termine werden geholt" }); return tun("holen", () => exklusiv(async () => {
    if (!einst || !vaultHandle || !einst.einlesen?.an) return;
    // Tipp auf „Jetzt holen“: was im Kalender steht, in der Akte aber gelöscht wurde, kommt wieder herein (Klaus 04.12.2026).
    await nummernPruefen(vaultHandle, einst);
    const v = await einlesenVorbereiten((await readLocalVaultData(vaultHandle)).records, einst, setLauf, { geloeschteNeu: true });
    if (v.fehler.length && !v.schritte.length) throw new Error(v.fehler[0]);
    if (v.zaehlung.konflikte) { setHolVorschau(v); return; }
    const z = await einlesenAusfuehren(vaultHandle, einst, v, {}, setLauf); await onRefresh();
    const danach = (await readLocalVaultData(vaultHandle)).records, dopp = doppelteTermine(danach).length, woanders = v.schritte.filter((s) => s.art === "eigener" && s.woanders).length; // sonst sucht man den Termin vom anderen Gerät hier vergeblich (Klaus 01.01.2027, 2.28.162)
    onNotice({ kind: "success", text: `Termine geholt: ${einleseText(z)}${dopp ? ` ${dopp} Termine sind doppelt – oben im Kalender „Doppelte (${dopp})“ zum Zusammenführen.` : ""}${woanders ? ` ${woanders} ${woanders === 1 ? "Eintrag stammt" : "Einträge stammen"} von deiner Akte auf einem anderen Gerät oder aus ${andereKalenderApp().replaceAll("die ", "der ").replace("Private ", "Privaten ")}. Solche holt der Kalender nicht: Vom anderen Gerät kommen sie über „Auch Briefe und Dokumente“; die andere App bitte aktualisieren und dort einmal abgleichen.` : ""}${v.fehler.length ? ` ${v.fehler[0]}` : ""}` });
  })); };
  const holenEntscheiden = (wahl: Record<string, "hier" | "dort">) => { setLauf({ text: "Termine werden übernommen" }); return tun("holen", () => exklusiv(async () => {
    if (!einst || !vaultHandle || !holVorschau) return;
    const z = await einlesenAusfuehren(vaultHandle, einst, holVorschau, wahl, setLauf); setHolVorschau(null); await onRefresh();
    onNotice({ kind: "success", text: `Termine geholt: ${einleseText(z)}` });
  })); };

  /** Einträge der Akte, die im Kalender zu viel sind: EINE Liste zum Ankreuzen (app/kalender-doppelte-fenster.tsx), erst danach wird entfernt. */
  const [doppelte, setDoppelte] = useState<Ueberzaehlig[] | null>(null);
  const doppelteSuchen = () => tun("doppelte", () => exklusiv(async () => {
    if (!einst || !vaultHandle) return; const l = await ueberzaehligeSuchen(vaultHandle, einst); kalenderStandMerken(einst, (e) => ({ ...e, daneben: 0 })); await onRefresh();
    if (!l.length) { onNotice({ kind: "info", text: "Keine doppelten Einträge der Akte im Kalender gefunden." }); return; }
    setDoppelte(l);
  }));
  const halt = useRef(false), [haelt, setHaelt] = useState(false);
  const doppelteEntfernen = (weg: Ueberzaehlig[]) => { setDoppelte(null); halt.current = false; setHaelt(false); void tun("doppelte", () => exklusiv(async () => {
    const a = ANBIETER.geraet; let n = 0, geblieben = 0, i = 0, grund = ""; setLauf({ text: "Doppelte entfernen", n: 0, gesamt: weg.length });
    for (; i < weg.length && !halt.current; i++) { const t = weg[i]; setLauf({ text: "Doppelte entfernen", n: i, gesamt: weg.length });
      try { // Unmittelbar davor noch einmal lesen: wurde er inzwischen geändert, bleibt er
        const da = (await a.nachsehen!([t.eintragId])).get(t.eintragId); if (!da) continue;
        if (!(globalThis as { __doppelteUngeprueftAlt?: boolean }).__doppelteUngeprueftAlt /* nur Gegenprobe */ && !nochSo(t, da)) { geblieben++; continue; }
        await a.entfernen(t.kalenderId, t.eintragId, t.kennungen); n++;
      } catch (g) { if ((globalThis as { __abbruchStummAlt?: boolean }).__abbruchStummAlt /* nur Gegenprobe */) throw g; grund = g instanceof Error ? g.message : String(g); break; } }
    const offen = weg.length - i, steht = geblieben ? ` ${geblieben === 1 ? "Ein Eintrag wurde" : `${geblieben} Einträge wurden`} inzwischen im Kalender geändert und ${geblieben === 1 ? "bleibt" : "bleiben"} stehen.` : "";
    // Bricht es mittendrin ab, ist ein Teil schon weg: das sagt der Satz, sonst sucht man vergeblich oder glaubt, es sei nichts geschehen
    if (offen) { onNotice({ kind: grund ? "error" : "info", text: `${grund ? "Das Entfernen ging nicht zu Ende" : "Angehalten"}: ${n === 1 ? "1 Eintrag ist" : `${n} Einträge sind`} schon weg, ${offen === 1 ? "1 steht" : `${offen} stehen`} noch im Kalender.${steht}${grund ? ` Grund: ${grund.replace(/\.$/, "")}.` : ""} Für den Rest tippe noch einmal auf „Doppelte im Kalender suchen“.` }); return; }
    onNotice({ kind: geblieben ? "info" : "success", text: `${n} ${n === 1 ? "doppelter Eintrag" : "doppelte Einträge"} aus dem Kalender entfernt.${steht}` });
  })); };

  const trennen = () => tun("trennen", async () => {
    if (!einst) return;
    const ziel = { anbieter: einst.anbieter, kalenderId: einst.kalenderId };
    const a = ANBIETER[einst.anbieter];
    // Löschen heißt hier: nur, was die Akte selbst eingetragen hat. Aus dem Kalender geholte Termine gehören dem Nutzer und bleiben immer stehen; die Nummern sind vorher geprüft.
    const frisch = vaultHandle && einst.anbieter === "geraet" && a.verbunden() && await nummernPruefen(vaultHandle, einst) ? (await readLocalVaultData(vaultHandle)).records : records;
    const mit = frisch.filter((r) => !kalenderFelder(r).kalenderQuelle && (kalenderFelder(r).kalender || []).some((z) => z.anbieter === ziel.anbieter && z.kalenderId === ziel.kalenderId));
    if (einst.anbieter !== "ics" && mit.length && a.verbunden() && await askConfirm(`Auch die ${mit.length} von der Akte eingetragenen Termine aus dem Kalender löschen? Deine eigenen bleiben immer stehen. „Abbrechen“ lässt alle stehen.`)) {
      for (const r of mit) { const z = kalenderFelder(r).kalender!.find((x) => x.anbieter === ziel.anbieter && x.kalenderId === ziel.kalenderId)!; await a.entfernen(einst.kalenderId, z.eintragId, einst.anbieter === "geraet" ? fristKennungen(r) : undefined).catch(() => undefined); }
      if (vaultHandle) { await updateLocalScheduleKalender(vaultHandle, mit.map((r) => ({ id: r.id, ziel, zuordnung: null }))); await onRefresh(); }
    }
    await a.trennen();
    kalenderEinstSchreiben(null); setWahl(null); setListe(null); setKalenderId("");
    onNotice({ kind: "info", text: "Kalender getrennt. Die Anmeldung ist vergessen." });
  });

  const knoten = [
    { titel: "Kalender wählen", unter: verbunden ? kalenderZiel(einst) : "Gerät, Google, Microsoft oder Datei", ziel: "#kalender-schritt-wahl", art: verbunden ? "gut" as const : "normal" as const },
    { titel: "Erinnerung festlegen", unter: (einst?.erinnerungen || erinnerungen).map((w) => erinnerungsName(w)).join(", ") || "keine", ziel: "#kalender-schritt-erinnerung", art: verbunden ? "gut" as const : "normal" as const },
    { titel: "Vorhandene Fristen übernehmen", unter: ohneHaken.length ? `${ohneHaken.length} offen, noch nicht gewählt` : "alle offenen sind gewählt", ziel: "#kalender-schritt-uebernehmen", art: verbunden && !ohneHaken.length ? "gut" as const : "normal" as const },
    { titel: "Fertig", unter: einst?.anbieter === "ics" ? "Datei bei Änderungen neu ausgeben" : "neue Fristen gehen von selbst hinein, erledigte werden entfernt", art: verbunden && !ohneHaken.length && !warten ? "gut" as const : "normal" as const },
  ];

  // Klaus 2026-11-05: eingeklappt, ein Knopf geht auf – das Verbinden macht man einmal.
  return <details className="card kalender-karte" id="kalender-verbinden" aria-label="Kalender verbinden" data-klapp="kalender-verbinden" data-kalender-karte data-verbunden={verbunden ? einst!.anbieter : "nein"}>
    <summary className="kalender-karte-kopf" data-kalender-aufklapper><span className="kalender-karte-titel"><CalendarCog size={18}/> Kalender verbinden</span>{verbunden ? <span className="badge success" data-kalender-status><CalendarCheck size={14}/> {kalenderZiel(einst)}</span> : <span className="badge neutral">nicht verbunden</span>}<span className="kalender-karte-pfeil" aria-hidden="true">▾</span></summary>
    <Ablaufbild label="Kalender verbinden in vier Schritten" knoten={knoten}/>

    <div id="kalender-schritt-wahl" className="kalender-schritt" tabIndex={-1}>
      <h3>1 · Kalender wählen</h3>
      {/* Klaus 2026-11-05: eine schmale Auswahl statt Kacheln, ohne Erklärtext; Erklärung hinter dem „?“. */}
      <div className="kalender-wahl-zeile"><label className="kalender-wahl"><span className="sr-only">Kalender wählen</span><select value={wahl || ""} disabled={Boolean(busy)} onChange={(e) => { const art = e.target.value as KalenderAnbieter; if (art) void anbieterWaehlen(art); }} data-kalender-anbieter-wahl>
        <option value="" disabled>Kalender wählen ▽</option>
        {anbieterFuer(pl).map((art) => { const z = ANBIETER[art].zustand(); return <option key={art} value={art} disabled={!z.bereit} data-anbieter={art}>{anbieterKurz[art]}{z.bereit ? "" : ` – ${z.grund.replace(/\.$/, "")}`}</option>; })}
      </select></label><InfoPopover label="Welche Kalender?" text={pl === "android" ? "Kalender auf diesem Gerät: alle Kalender, die das Handy führt (Samsung, Google, Outlook). Kalenderdatei (.ics): eine Datei mit allen Fristen zum Öffnen in einer Kalender-App. Ohne Uhrzeit steht eine Frist um 9 Uhr im Kalender." : "Google und Microsoft: mit dem eigenen Konto anmelden, die Anmeldung gilt bis zum Schließen. Kalenderdatei (.ics): eine Datei mit allen Fristen zum Öffnen in Outlook, der Kalender-App oder Google. Ohne Uhrzeit steht eine Frist um 9 Uhr im Kalender."}/></div>
      {liste && wahl && wahl !== "ics" && <div className="kalender-liste"><label><span>Kalender bei {kalenderAnbieterNamen[wahl]}</span><select value={kalenderId} onChange={(e) => setKalenderId(e.target.value)} data-kalender-liste>{liste.map((k) => <option key={k.id} value={k.id}>{k.name}{k.konto ? ` (${k.konto})` : ""}</option>)}</select></label>{!liste.length && <p className="form-error">Kein beschreibbarer Kalender gefunden.</p>}{(() => { const inGebrauch = Boolean(einst && einst.anbieter === wahl && einst.kalenderId === kalenderId); return <><button type="button" className={`button primary kalender-verwenden${inGebrauch ? " step-complete" : ""}`} disabled={!kalenderId || Boolean(busy)} aria-pressed={inGebrauch} data-kalender-verwenden={inGebrauch ? "ja" : "nein"} onClick={() => void kalenderUebernehmen()}>{inGebrauch ? <><CalendarCheck size={16}/> ✓ Wird verwendet</> : <><CalendarPlus size={16}/> Diesen Kalender verwenden</>}</button>{inGebrauch && <p className="fine-print" data-kalender-verwendet>Neue Fristen mit Haken gehen in diesen Kalender.</p>}</>; })()}</div>}
    </div>

    <div id="kalender-schritt-erinnerung" className="kalender-schritt" tabIndex={-1}>
      <h3>2 · Erinnerung festlegen</h3>
      {einst?.anbieter === "microsoft" && <p className="fine-print">Microsoft kennt eine Erinnerung je Termin: es gilt die früheste.</p>}
      <ErinnerungsChips wert={erinnerungen} onChange={erinnerungSetzen} name="Erinnerung als Vorgabe"/>
    </div>

    <div id="kalender-schritt-uebernehmen" className="kalender-schritt" tabIndex={-1}>
      <h3>3 · Vorhandene offene Fristen übernehmen</h3>
      {ohneHaken.length > 0 && <p className="fine-print">{`${ohneHaken.length} offene Frist${ohneHaken.length === 1 ? "" : "en"} und Aufgaben sind noch nicht für den Kalender gewählt.`}</p>}
      <button type="button" className="button secondary" disabled={!ohneHaken.length || !vaultHandle || Boolean(busy)} onClick={() => void vorhandeneUebernehmen()} data-kalender-uebernehmen>Einmal alle offenen eintragen</button>
    </div>

    {verbunden && einst!.anbieter !== "ics" && <div id="kalender-schritt-holen" className="kalender-schritt" tabIndex={-1} data-kalender-holen={einst!.einlesen?.an ? "an" : "aus"}>
      <h3>4 · Termine aus dem Kalender holen</h3>
      <label className="checkbox-row"><input type="checkbox" checked={Boolean(einst!.einlesen?.an)} disabled={Boolean(busy)} onChange={(e) => void holenAn(e.target.checked)} data-kalender-holen-schalter/> Termine aus dem Kalender als Fristen in die Akte holen</label>
      {einst!.einlesen?.an && <>
        <p className="fine-print">Welche Kalender? Neue Termine werden angelegt, Änderungen übernommen, im Kalender Gelöschtes wird in der Akte archiviert. Wurde ein Termin hier und im Kalender geändert, fragt die App. Eigene Einträge der Akte werden nicht noch einmal geholt.</p>
        {holListe ? <ul className="kalender-hol-liste" data-kalender-hol-liste>{holListe.map((k) => <li key={k.id}><label className="checkbox-row"><input type="checkbox" checked={einst!.einlesen!.kalender.some((x) => x.id === k.id)} disabled={Boolean(busy)} onChange={(e) => holKalenderWaehlen(k, e.target.checked)} data-kalender-hol={k.id}/> {k.name}{k.konto ? <small> · {k.konto}</small> : null}</label></li>)}</ul>
          : <p className="fine-print" data-kalender-hol-gewaehlt>Gewählt: {einst!.einlesen!.kalender.map((k) => k.name).join(", ") || "keiner"}. <button type="button" className="text-link" disabled={Boolean(busy)} onClick={() => void holKalenderListe()}>Kalender wählen …</button></p>}
        <div className="button-row"><button type="button" className="button secondary" disabled={Boolean(busy) || !vaultHandle || !einst!.einlesen!.kalender.length} onClick={() => void jetztHolen()} data-kalender-jetzt-holen><Download size={16}/> Jetzt holen</button>{einst!.einlesen?.zuletzt && <small className="fine-print">zuletzt {new Date(einst!.einlesen.zuletzt).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" })}</small>}</div>
        {einst!.einlesen?.fehler && <p className="form-error">{einst!.einlesen.fehler}</p>}
      </>}
    </div>}
    {holVorschau && <HolKonflikte vorschau={holVorschau} busy={Boolean(busy)} onEntscheiden={(w) => void holenEntscheiden(w)} onClose={() => setHolVorschau(null)}/>}

    <div className="kalender-schritt">
      <h3>5 · Stand</h3>
      {!verbunden && <p className="fine-print">Noch kein Kalender verbunden.</p>}
      {verbunden && <p data-kalender-stand>{einst!.anbieter === "ics" ? "Kalenderdatei gewählt." : zugangDa ? "Verbunden." : einst!.anbieter === "geraet" ? "Recht „Kalender“ fehlt – „Jetzt abgleichen“ fragt erneut." : "Anmeldung nötig (wird nicht gespeichert)."}{einst!.letzterAbgleich ? ` Letzter Abgleich: ${new Date(einst!.letzterAbgleich).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" })}.` : ""}{warten ? ` ${warten} Änderung${warten === 1 ? "" : "en"} warten auf den Kalender.` : ""}</p>}
      {verbunden && !!einst!.daneben && <p className="fine-print" data-kalender-daneben>{danebenSatz(einst!.daneben).replace(/ Ansehen:.*$/, " Ansehen: „Doppelte im Kalender suchen“.")}</p>}
      {verbunden && einst!.letzterFehler && <p className="form-error" data-kalender-fehler>Letzter Fehler: {einst!.letzterFehler}</p>}
      {fehler && <p className="form-error" role="alert" data-kalender-fehler>{fehler}</p>}
      {verbunden && <div className="button-row">
        <button type="button" className="button primary" disabled={Boolean(busy) || !vaultHandle} onClick={() => void jetztAbgleichen()} data-kalender-abgleichen>{einst!.anbieter === "ics" ? <><Download size={16}/> Kalenderdatei ausgeben</> : !zugangDa && einst!.anbieter !== "geraet" ? <><LogIn size={16}/> Neu anmelden und abgleichen</> : <><RefreshCw size={16}/> Jetzt abgleichen</>}</button>
        <button type="button" className="button secondary" disabled={Boolean(busy)} onClick={() => void trennen()} data-kalender-trennen><Link2Off size={16}/> Trennen</button>
        {einst!.anbieter === "geraet" && <button type="button" className="button secondary" aria-busy={busy === "doppelte" || undefined} onClick={() => { if (!busy) void doppelteSuchen(); }} data-kalender-doppelte-suchen>Doppelte im Kalender suchen</button>}
      </div>}
      {doppelte && <DoppelteFenster liste={doppelte} andereApp={andereKalenderApp()} zu={() => setDoppelte(null)} entfernen={doppelteEntfernen}/>}
      {busy && <LaufAnzeige lauf={lauf || { text: busy === "abgleich" ? "Kalender wird abgeglichen" : "Bitte warten" }} aktion={busy === "doppelte" && lauf?.gesamt ? <button type="button" className="text-link" {...(haelt ? { "aria-disabled": true } : {})} onClick={() => { halt.current = true; setHaelt(true); }} data-kalender-doppelte-anhalten>{haelt ? "Hält an …" : "Anhalten"}</button> : undefined}/>}
    </div>
  </details>;
}

/** Was gefragt wird, in einem Satz: auf beiden Seiten geändert, oder nur im Kalender und es ist eine Frist (2.28.166). */
const frageText = (v: EinleseVorschau) => { const k = v.schritte.filter((s) => s.art === "konflikt"), frist = k.length > 0 && k.every((s) => s.nurDort), n = k.length; return frist ? `${n === 1 ? "Eine Frist wurde" : `${n} Fristen wurden`} im Kalender geändert` : `${n === 1 ? "Ein Termin wurde" : `${n} Termine wurden`} hier und im Kalender geändert`; };

/** Stufe D: Termin hier und im Kalender geändert – welche Fassung bleibt? Vorgewählt ist die jüngere Änderung. */
function HolKonflikte({ vorschau, busy, onEntscheiden, onClose }: { vorschau: EinleseVorschau; busy: boolean; onEntscheiden: (wahl: Record<string, "hier" | "dort">) => void; onClose: () => void }) {
  const konflikte = vorschau.schritte.filter((s): s is Extract<EinleseVorschau["schritte"][number], { art: "konflikt" }> => s.art === "konflikt");
  const [wahl, setWahl] = useState<Record<string, "hier" | "dort">>(() => Object.fromEntries(konflikte.map((k) => [k.recordId, k.vorschlag])));
  const zeit = (z: string | null) => { if (!z) return "ohne Zeit"; const d = new Date(z); return Number.isNaN(d.getTime()) ? z : d.toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" }); };
  const alle = (s: "hier" | "dort") => setWahl(Object.fromEntries(konflikte.map((k) => [k.recordId, s])));
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="kalender-hol-titel" data-kalender-hol-konflikte>
      <div className="modal-head"><div><span className="badge warning">Kalender</span><h2 id="kalender-hol-titel">{frageText(vorschau)}</h2></div><button className="icon-button" onClick={onClose} disabled={busy} aria-label="Fenster schließen"><X/></button></div>
      <p className="fine-print">Dazu kommen {vorschau.zaehlung.anlegen} neue, {vorschau.zaehlung.aendern} geänderte und {vorschau.zaehlung.archivieren} archivierte Termine ohne Frage. {konflikte.every((k) => k.nurDort) ? "Bei Fristen fragt die App immer. „Meine“ schreibt wieder in den Kalender, was in der App steht." : "Vorgewählt ist jeweils die jüngere Änderung."}</p>
      <div className="button-row"><button type="button" className="button secondary" onClick={() => alle("hier")} data-kalender-hol-alle-hier>Alle: meine</button><button type="button" className="button secondary" onClick={() => alle("dort")} data-kalender-hol-alle-dort>Alle: aus dem Kalender</button></div>
      <ul className="einlesen-konflikte">{konflikte.map((k) => <li key={k.recordId} data-kalender-hol-konflikt={k.recordId}>
        <span>{k.hier.title} ({k.hier.dueAt}{k.hier.dueTime ? ` ${k.hier.dueTime}` : ""}) ⟷ {k.felder.title} ({k.felder.dueAt}{k.felder.dueTime ? ` ${k.felder.dueTime}` : ""})</span>
        <label><input type="radio" name={`hol-${k.recordId}`} checked={wahl[k.recordId] === "hier"} onChange={() => setWahl({ ...wahl, [k.recordId]: "hier" })}/> meine ({zeit(k.hierZeit)})</label>
        <label><input type="radio" name={`hol-${k.recordId}`} checked={wahl[k.recordId] === "dort"} onChange={() => setWahl({ ...wahl, [k.recordId]: "dort" })}/> aus dem Kalender ({zeit(k.dortZeit)})</label>
      </li>)}</ul>
      <div className="modal-actions"><button className="button secondary" onClick={onClose} disabled={busy}>Abbrechen</button><button className="button primary" disabled={busy} onClick={() => onEntscheiden(wahl)} data-kalender-hol-los>{busy ? "Läuft …" : "Übernehmen"}</button></div>
    </div>
  </div>;
}
