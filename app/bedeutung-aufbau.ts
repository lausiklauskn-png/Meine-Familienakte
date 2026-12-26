/** Bedeutungssuche aufbereiten im Hintergrund (2.28.122, HS4).
 *
 *  Der Suchindex wird nicht mehr im Fenster „Private Bedeutungssuche“ gebaut, sondern hier – einmal je App, unabhängig davon, ob das Fenster
 *  offen ist. Ist das Fenster offen und aufgeklappt, zeigt es den Balken selbst (Regel „Fortschritt“: am Ort des Vorgangs); sonst steht oben
 *  in der Hülle die Zeile „Bedeutungssuche aufbereiten · Dokument k von N“ mit Anhalten/Weiter. Anhalten verliert nichts: jeder fertige
 *  Abschnitt ist gespeichert (Text-Prüfsumme + Modell), „Weiter“ rechnet nur, was noch fehlt; der bisher nutzbare Index bleibt bis zum Ende.
 *  Lernbericht (Bedienung): `bedeutung_abschnitte` (neu berechnet) und `bedeutung_ms` (Rechenzeit) – daraus ms je Abschnitt. */
import { vorgangEnde, vorgangMelden, VORGANG_STEUERN } from "../lib/hintergrund";
import { activeMeaningModel, buildMeaningIndex, type MeaningDocument } from "./private-meaning-index";
import { MeaningRuntime, MEANING_MODELS, MODEL_STAGES, browserModelleEinhaengen, modelPlugin, type ModelStage, type NativeModelsState } from "./private-meaning-runtime";
import { browserModelle, browserModelleMoeglich } from "./browser-modelle";

export const BEDEUTUNG_ID = "bedeutung-aufbau";
const NAME = "Bedeutungssuche aufbereiten";

export type AufbauStand = {
  laeuft: boolean; angehalten: boolean; done: number; total: number; dok: number; doks: number;
  meldung: string; fehler: unknown; /** 2.28.144: geschätzte Restzeit in ms (null = noch nicht gemessen) */ restMs: number | null; /** noch beim Lesen der Texte */ liest: { n: number; von: number } | null; ergebnis: { documents: number; sections: number; limited: string[]; /** 2.28.145: Unterlagen, bei denen das Modell scheiterte */ fehlend: number } | null;
};
type Auftrag = { handle: FileSystemDirectoryHandle; stage: ModelStage; coverage: () => string; /** von selbst gestartet: ohne Fehlendes bleibt alles still */ leise?: boolean; lesen: (check: () => void, signal: AbortSignal) => Promise<{ scope: string; documents: MeaningDocument[] }> };

const runtime = new MeaningRuntime();
export const bedeutungRuntime = () => runtime;
let stand: AufbauStand = { laeuft: false, angehalten: false, done: 0, total: 0, dok: 0, doks: 0, meldung: "", fehler: null, restMs: null, liest: null, ergebnis: null };
let lauf: AbortController | null = null, letzter: Auftrag | null = null, amOrt = 0;
const hoerer = new Set<(s: AufbauStand) => void>();
const sagen = () => { for (const h of hoerer) { try { h(stand); } catch { /* ein Hörer stört die anderen nicht */ } } zeile(); };
const setzen = (t: Partial<AufbauStand>) => { stand = { ...stand, ...t }; sagen(); };
export const aufbauStand = () => stand;
export function aufbauAbonnieren(fn: (s: AufbauStand) => void) { hoerer.add(fn); fn(stand); return () => { hoerer.delete(fn); }; }

/** Das Fenster zeigt den Balken selbst (true) oder nicht mehr (false) – dann übernimmt die Zeile oben. Gezählt, weil es zwei Fenster gibt. */
export function aufbauAmOrt(an: boolean) {
  amOrt = Math.max(0, amOrt + (an ? 1 : -1));
  // nur für die Gegenprobe: alter Stand – der Aufbau gehörte zum Fenster und endete mit ihm
  if (!an && amOrt === 0 && (globalThis as { __bedeutungImFenster?: boolean }).__bedeutungImFenster) { lauf?.abort(); stand = { ...stand, angehalten: false }; }
  zeile();
}

/** „2 Std. 20 min“ – ehrlich grob, unter einer Minute „1 min“. */
export function restText(ms: number | null): string { if (ms === null || !Number.isFinite(ms)) return ""; const min = Math.max(1, Math.round(ms / 60000)); return min < 60 ? `noch etwa ${min} min` : `noch etwa ${Math.floor(min / 60)} Std.${min % 60 >= 5 ? ` ${Math.round((min % 60) / 5) * 5 % 60} min` : ""}`; }
const PAUSE = "familienakte-bedeutung-pause-v1";
export const bedeutungPause = () => { try { return localStorage.getItem(PAUSE) === "1"; } catch { return false; } };
const pauseSetzen = (an: boolean) => { try { if (an) localStorage.setItem(PAUSE, "1"); else localStorage.removeItem(PAUSE); } catch { /* nur diese Sitzung */ } };
/** Naheliegende Bereiche der letzten Suchfrage: dort wird zuerst gerechnet. */
let vorrang: readonly string[] = [];
export const bedeutungVorrang = (b: readonly string[]) => { if (b.length) vorrang = b; };
// Wer tippt oder scrollt, geht vor: die Rechenarbeit wartet (höchstens 10 s am Stück), bis 1,2 s Ruhe ist.
let zuletztBenutzt = 0;
if (typeof window !== "undefined") for (const e of ["keydown", "pointerdown", "input", "wheel", "touchmove"]) window.addEventListener(e, () => { zuletztBenutzt = Date.now(); }, { passive: true, capture: true });
async function ruhig() { const bis = Date.now() + 10_000; while (Date.now() - zuletztBenutzt < 1200 && Date.now() < bis) await new Promise((r) => setTimeout(r, 200)); }

const dokText = () => stand.liest ? `Texte werden gelesen: ${stand.liest.n} von ${stand.liest.von}` : stand.doks ? `Dokument ${Math.max(1, stand.dok)} von ${stand.doks}` : "Unterlagen werden gelesen …";
function zeile() {
  if (amOrt > 0 || (!stand.laeuft && !stand.angehalten)) { vorgangEnde(BEDEUTUNG_ID); return; }
  if (stand.angehalten) { vorgangMelden({ id: BEDEUTUNG_ID, name: NAME, text: `Angehalten – ${stand.total ? `${stand.done} von ${stand.total} Abschnitten fertig` : "noch nichts berechnet"}`, steuern: "weiter" }); return; }
  vorgangMelden({ id: BEDEUTUNG_ID, name: NAME, ...(stand.total ? { n: stand.done, gesamt: stand.total } : {}), text: [dokText(), restText(stand.restMs)].filter(Boolean).join(" · "), steuern: "anhalten" });
}

function lernen(ms: number) {
  void import("./lern-zaehler").then(({ lernZaehlen }) => { lernZaehlen("bedienung", "bedeutung_abschnitte"); lernZaehlen("bedienung", "bedeutung_ms", Math.round(ms)); }).catch(() => undefined);
}

/** Baut den Index (oder setzt ihn fort). Läuft schon einer: dessen Ergebnis abwarten, kein zweiter. */
export async function bedeutungAufbauen(a: Auftrag): Promise<AufbauStand> {
  if (lauf) return stand;
  letzter = a; if (!a.leise) pauseSetzen(false); const controller = new AbortController(); lauf = controller; const signal = controller.signal;
  // Von selbst gestartet zeigt sich der Lauf erst, wenn wirklich etwas zu tun ist.
  let sichtbar = false, dienst: typeof import("./arbeit-dienst")["arbeitDienst"] | null = null; const zeiten: number[] = [];
  const zeigen = async () => { if (sichtbar) return; sichtbar = true; setzen({ laeuft: true, angehalten: false, done: 0, total: 0, dok: 0, doks: 0, meldung: "", fehler: null, restMs: null, liest: null, ergebnis: null }); dienst = (await import("./arbeit-dienst")).arbeitDienst; await dienst.start(NAME, "Familienakte bereitet die Suche auf", () => { if (lauf) bedeutungAnhalten(); }).catch(() => undefined); };
  try {
    if (!a.leise) await zeigen();
    const { getVaultSummary } = await import("./local-vault");
    const scope = (await getVaultSummary(a.handle)).vaultId;
    const currentScope = () => !signal.aborted && letzter?.handle === a.handle ? scope : null;
    const check = () => { signal.throwIfAborted(); if (currentScope() !== scope) throw Error("INDEX_SCOPE_CHANGED"); };
    const read = async () => { const c = await a.lesen(check, signal); if (c.scope !== scope) throw Error("INDEX_SCOPE_CHANGED"); return c.documents; };
    const ergebnis = await buildMeaningIndex({ scope, model: MEANING_MODELS[a.stage], currentScope, signal, read,
      embed: (text, model) => runtime.embed(text, model), gemessen: (ms) => { lernen(ms); zeiten.push(ms); if (zeiten.length > 30) zeiten.shift(); },
      vorrang: () => vorrang, vorher: ruhig,
      gelesen: (n, von) => { void zeigen(); setzen({ liest: n < von ? { n, von } : null }); },
      fehlen: (n) => { if (n) void zeigen(); setzen({ liest: null }); },
      progress: (done, total, d) => {
        if (!sichtbar) return;
        setzen({ restMs: zeiten.length >= 3 ? (total - done) * zeiten.reduce((x, y) => x + y, 0) / zeiten.length : null, done, total, dok: d?.nr || 0, doks: d?.von || 0, meldung: `Suchindex: ${done} von ${total} Abschnitten (${total ? Math.round(done / total * 100) : 0} %) …` });
        void dienst?.update(`${NAME} · ${dokText()}`, done, total).catch(() => undefined);
      } });
    window.dispatchEvent(new Event("familienakte:bedeutung-index"));
    if (sichtbar) setzen({ laeuft: false, restMs: null, ergebnis, meldung: ergebnis.fehlend ? `${ergebnis.documents - ergebnis.fehlend} von ${ergebnis.documents} Einträgen gelesen. Beim Rest scheiterte das Modell; die App versucht es später noch einmal, oder tippe auf „Index aufbauen / fortsetzen“.`
      : `Suchindex bereit: ${ergebnis.documents} Einträge, ${ergebnis.sections} Abschnitte. ${a.coverage()} ${ergebnis.limited.length} lange Texte nur auszugsweise indexiert.` });
    spaeterNoch(ergebnis.fehlend);
    if (sichtbar && amOrt === 0) vorgangMelden({ id: BEDEUTUNG_ID, name: NAME, fertig: true, text: ergebnis.fehlend ? `${ergebnis.documents - ergebnis.fehlend} von ${ergebnis.documents} Einträgen gelesen – der Rest später noch einmal` : `✓ Suche aufbereitet – ${ergebnis.documents} Einträge` });
  } catch (fehler) {
    const angehalten = fehler instanceof DOMException && fehler.name === "AbortError";
    // Unterlagen kamen während des Laufs dazu: das Gerechnete bleibt, der Rest folgt gleich von selbst.
    const geaendert = fehler instanceof Error && fehler.message === "INDEX_TEXT_CHANGED";
    if (a.leise && geaendert) { setzen({ laeuft: false, restMs: null, liest: null }); bedeutungAnstossen(20_000); }
    else if (a.leise && !sichtbar && !(fehler instanceof DOMException && fehler.name === "QuotaExceededError")) console.warn("Bedeutungssuche", fehler);
    else setzen({ laeuft: false, restMs: null, liest: null, angehalten: angehalten && !!stand.total && !(globalThis as { __bedeutungImFenster?: boolean }).__bedeutungImFenster, fehler: angehalten ? null : fehler, meldung: angehalten ? "Angehalten. „Weiter“ setzt fort – fertige Abschnitte bleiben, der bisher nutzbare Index auch." : "" });
    if (!angehalten && !geaendert) spaeterNoch(1);
  } finally {
    if (lauf === controller) lauf = null;
    await (dienst as { stop: () => Promise<unknown> } | null)?.stop().catch(() => undefined);
  }
  return stand;
}

/** Auftrag für eine Akte: liest alle Unterlagen (gescannte Seiten ohne Text: Texterkennung einmal für den Index, auf diesem Gerät). */
export function bedeutungAuftrag(handle: FileSystemDirectoryHandle, stage: ModelStage): Auftrag {
  let abdeckung = () => "";
  return { handle, stage, coverage: () => abdeckung(), lesen: async (check) => {
    const { readMeaningCorpus } = await import("./private-meaning-corpus");
    const ocr = async (file: File) => { setzen({ meldung: `Texterkennung für „${file.name}“ (nur für den Index) …` }); const { dokumentTextOcr } = await import("./ki-auftrag-dialog"); return dokumentTextOcr(file); };
    const corpus = await readMeaningCorpus(handle, check, { ocr, faul: true });
    abdeckung = () => `${corpus.metadataOnly} Dateien nur nach Namen/Angaben, ${corpus.partial} Inhalte teilweise gelesen.`;
    return { scope: corpus.scope, documents: corpus.documents };
  } };
}

/** Anhalten (nach dem aktuellen Abschnitt). Das Modell wird dabei nicht beendet – Weiter rechnet ohne neues Laden weiter. */
export function bedeutungAnhalten() { pauseSetzen(true); lauf?.abort(); }
export const bedeutungLaeuft = () => !!lauf;

/** Web-App ohne native Hülle: Modelle im Browser-Speicher, dieselbe Schnittstelle. */
export function modelleAnschliessen() { if (!modelPlugin() && browserModelleMoeglich()) browserModelleEinhaengen(browserModelle); return modelPlugin(); }
/** Welche geladene Stufe gilt: die des vorhandenen Index, sonst die gemerkte, sonst die größte geladene; null = keine geladen. */
export async function nutzbareStufe(scope: string, state?: NativeModelsState | null): Promise<ModelStage | null> {
  const s = state || await modelleAnschliessen()?.getState().catch(() => null); const da = MODEL_STAGES.filter((x) => s?.models[x]?.installed); if (!s?.localAssets || !da.length) return null;
  const aktiv = await activeMeaningModel(scope).catch(() => null), index = MODEL_STAGES.find((x) => MEANING_MODELS[x].id === aktiv?.id);
  let gemerkt: string | null = null; try { gemerkt = localStorage.getItem("familienakte-bedeutung-stufe-v1"); } catch { /* ohne Speicher */ }
  return index && da.includes(index) ? index : da.find((x) => x === gemerkt) || da[da.length - 1];
}
/** „Einrichten“ in der Suche: das Fenster in den Einstellungen geht dann gleich aufgeklappt auf. */
export const bedeutungEinrichten = { an: false };
/** „Weiter“ nach einem Neustart (der alte Auftrag ist weg) oder aus der Suche. */
export function bedeutungWeiter() { pauseSetzen(false); stand = { ...stand, angehalten: false }; sagen(); bedeutungAnstossen(0); }
let akteHolen: (() => FileSystemDirectoryHandle | null) | null = null, anstoss = 0;
/** 2.28.144 (Klaus' Regel: einmal eingerichtet, bleibt die Bedeutungssuche von selbst aktuell): fehlende Abschnitte im Hintergrund nachrechnen – nach dem Einrichten, nach dem
 *  Ablegen und nach einem Neustart. Nie, wenn angehalten wurde, kein Modell geladen ist oder schon einer läuft. */
export function bedeutungAnstossen(nach = 60_000) {
  const eigen = (globalThis as { __bedeutungAutoMs?: number }).__bedeutungAutoMs; window.clearTimeout(anstoss);
  anstoss = window.setTimeout(() => void (async () => {
    const handle = akteHolen?.(); if (!handle || lauf || bedeutungPause()) return;
    const { getVaultSummary } = await import("./local-vault"); const scope = (await getVaultSummary(handle).catch(() => null))?.vaultId; if (!scope) return;
    const stage = await nutzbareStufe(scope); if (stage && !lauf) await bedeutungAufbauen({ ...bedeutungAuftrag(handle, stage), leise: true });
  })().catch((e) => console.warn("Bedeutungssuche", e)), eigen ?? nach);
}

/** 2.28.145: Blieb etwas ungelesen, versucht es die App nach 5 und nach 30 Minuten noch einmal, dann erst wieder nach neuen Unterlagen, einem Neustart oder „Noch einmal“. */
const WIEDER_MS = [5 * 60_000, 30 * 60_000]; let wieder = 0, wiederUhr = 0;
function spaeterNoch(fehlend: number) {
  window.clearTimeout(wiederUhr); if (!fehlend) { wieder = 0; return; } if (wieder >= WIEDER_MS.length) return;
  wiederUhr = window.setTimeout(() => bedeutungAnstossen(0), (globalThis as { __bedeutungWiederMs?: number }).__bedeutungWiederMs ?? WIEDER_MS[wieder++]);
}
export function bedeutungNochmal() { wieder = 0; if (!lauf) bedeutungWeiter(); }

/** Anhalten/Weiter über die Zeile oben; nach „Genau im Hintergrund“ (Ereignis) neu berechnen, wenn es schon einen Index gibt. Einmal in der Hülle. */
export function bedeutungAnbinden(akte: () => FileSystemDirectoryHandle | null) {
  akteHolen = akte; bedeutungAnstossen();
  const modelle = () => bedeutungAnstossen(5_000); window.addEventListener("familienakte:modelle", modelle);
  const steuern = (e: Event) => {
    const d = (e as CustomEvent<{ id: string; was: string }>).detail; if (!d || d.id !== BEDEUTUNG_ID) return;
    if (d.was === "anhalten") bedeutungAnhalten();
    if (d.was === "weiter") pauseSetzen(false);
    if (d.was === "weiter" && letzter) { stand = { ...stand, angehalten: false }; void bedeutungAufbauen({ ...letzter, leise: false }); }
  };
  const neu = async () => {
    if (lauf) return;
    const handle = akte(); if (!handle) return;
    const { getVaultSummary } = await import("./local-vault");
    const scope = (await getVaultSummary(handle).catch(() => null))?.vaultId; if (!scope) return;
    const aktiv = await activeMeaningModel(scope).catch(() => null); if (!aktiv) return; // ohne Index nichts von selbst aufbauen
    const stage = MODEL_STAGES.find((s) => MEANING_MODELS[s].id === aktiv.id); if (!stage) return;
    void bedeutungAufbauen(bedeutungAuftrag(handle, stage));
  };
  const h = () => { void neu(); };
  window.addEventListener(VORGANG_STEUERN, steuern);
  window.addEventListener("familienakte:bedeutung-neu", h);
  return () => { window.clearTimeout(anstoss); window.removeEventListener("familienakte:modelle", modelle); window.removeEventListener(VORGANG_STEUERN, steuern); window.removeEventListener("familienakte:bedeutung-neu", h); };
}
