/** Bedeutungssuche aufbereiten im Hintergrund (2.28.122, HS4).
 *
 *  Der Suchindex wird nicht mehr im Fenster „Private Bedeutungssuche“ gebaut, sondern hier – einmal je App, unabhängig davon, ob das Fenster
 *  offen ist. Ist das Fenster offen und aufgeklappt, zeigt es den Balken selbst (Regel „Fortschritt“: am Ort des Vorgangs); sonst steht oben
 *  in der Hülle die Zeile „Bedeutungssuche aufbereiten · Dokument k von N“ mit Anhalten/Weiter. Anhalten verliert nichts: jeder fertige
 *  Abschnitt ist gespeichert (Text-Prüfsumme + Modell), „Weiter“ rechnet nur, was noch fehlt; der bisher nutzbare Index bleibt bis zum Ende.
 *  Lernbericht (Bedienung): `bedeutung_abschnitte` (neu berechnet) und `bedeutung_ms` (Rechenzeit) – daraus ms je Abschnitt. */
import { vorgangEnde, vorgangMelden, VORGANG_STEUERN } from "../lib/hintergrund";
import { activeMeaningModel, buildMeaningIndex, type MeaningDocument } from "./private-meaning-index";
import { MeaningRuntime, MEANING_MODELS, MODEL_STAGES, type ModelStage } from "./private-meaning-runtime";

export const BEDEUTUNG_ID = "bedeutung-aufbau";
const NAME = "Bedeutungssuche aufbereiten";

export type AufbauStand = {
  laeuft: boolean; angehalten: boolean; done: number; total: number; dok: number; doks: number;
  meldung: string; fehler: unknown; ergebnis: { documents: number; sections: number; limited: string[] } | null;
};
type Auftrag = { handle: FileSystemDirectoryHandle; stage: ModelStage; coverage: () => string; lesen: (check: () => void, signal: AbortSignal) => Promise<{ scope: string; documents: MeaningDocument[] }> };

const runtime = new MeaningRuntime();
export const bedeutungRuntime = () => runtime;
let stand: AufbauStand = { laeuft: false, angehalten: false, done: 0, total: 0, dok: 0, doks: 0, meldung: "", fehler: null, ergebnis: null };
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

const dokText = () => stand.doks ? `Dokument ${Math.max(1, stand.dok)} von ${stand.doks}` : "Unterlagen werden gelesen …";
function zeile() {
  if (amOrt > 0 || (!stand.laeuft && !stand.angehalten)) { vorgangEnde(BEDEUTUNG_ID); return; }
  if (stand.angehalten) { vorgangMelden({ id: BEDEUTUNG_ID, name: NAME, text: `Angehalten – ${stand.total ? `${stand.done} von ${stand.total} Abschnitten fertig` : "noch nichts berechnet"}`, steuern: "weiter" }); return; }
  vorgangMelden({ id: BEDEUTUNG_ID, name: NAME, ...(stand.total ? { n: stand.done, gesamt: stand.total } : {}), text: dokText(), steuern: "anhalten" });
}

function lernen(ms: number) {
  void import("./lern-zaehler").then(({ lernZaehlen }) => { lernZaehlen("bedienung", "bedeutung_abschnitte"); lernZaehlen("bedienung", "bedeutung_ms", Math.round(ms)); }).catch(() => undefined);
}

/** Baut den Index (oder setzt ihn fort). Läuft schon einer: dessen Ergebnis abwarten, kein zweiter. */
export async function bedeutungAufbauen(a: Auftrag): Promise<AufbauStand> {
  if (lauf) return stand;
  letzter = a; const controller = new AbortController(); lauf = controller; const signal = controller.signal;
  setzen({ laeuft: true, angehalten: false, done: 0, total: 0, dok: 0, doks: 0, meldung: "", fehler: null, ergebnis: null });
  const { arbeitDienst } = await import("./arbeit-dienst");
  await arbeitDienst.start(NAME, "Familienakte bereitet die Suche auf").catch(() => undefined);
  try {
    const { getVaultSummary } = await import("./local-vault");
    const scope = (await getVaultSummary(a.handle)).vaultId;
    const currentScope = () => !signal.aborted && letzter?.handle === a.handle ? scope : null;
    const check = () => { signal.throwIfAborted(); if (currentScope() !== scope) throw Error("INDEX_SCOPE_CHANGED"); };
    const read = async () => { const c = await a.lesen(check, signal); if (c.scope !== scope) throw Error("INDEX_SCOPE_CHANGED"); return c.documents; };
    const ergebnis = await buildMeaningIndex({ scope, model: MEANING_MODELS[a.stage], currentScope, signal, read,
      embed: (text, model) => runtime.embed(text, model), gemessen: lernen,
      progress: (done, total, d) => {
        setzen({ done, total, dok: d?.nr || 0, doks: d?.von || 0, meldung: `Suchindex: ${done} von ${total} Abschnitten (${total ? Math.round(done / total * 100) : 0} %) …` });
        void arbeitDienst.update(`${NAME} · ${dokText()}`, done, total).catch(() => undefined);
      } });
    setzen({ laeuft: false, ergebnis, meldung: `Suchindex bereit: ${ergebnis.documents} Einträge, ${ergebnis.sections} Abschnitte. ${a.coverage()} ${ergebnis.limited.length} lange Texte nur auszugsweise indexiert.` });
    if (amOrt === 0) vorgangMelden({ id: BEDEUTUNG_ID, name: NAME, fertig: true, text: `✓ Suche aufbereitet – ${ergebnis.documents} Einträge` });
  } catch (fehler) {
    const angehalten = fehler instanceof DOMException && fehler.name === "AbortError";
    setzen({ laeuft: false, angehalten: angehalten && !!stand.total && !(globalThis as { __bedeutungImFenster?: boolean }).__bedeutungImFenster, fehler: angehalten ? null : fehler, meldung: angehalten ? "Angehalten. „Weiter“ setzt fort – fertige Abschnitte bleiben, der bisher nutzbare Index auch." : "" });
  } finally {
    if (lauf === controller) lauf = null;
    await arbeitDienst.stop().catch(() => undefined);
  }
  return stand;
}

/** Auftrag für eine Akte: liest alle Unterlagen (gescannte Seiten ohne Text: Texterkennung einmal für den Index, auf diesem Gerät). */
export function bedeutungAuftrag(handle: FileSystemDirectoryHandle, stage: ModelStage): Auftrag {
  let coverage = "";
  return { handle, stage, coverage: () => coverage, lesen: async (check) => {
    const { readMeaningCorpus } = await import("./private-meaning-corpus");
    const ocr = async (file: File) => { setzen({ meldung: `Texterkennung für „${file.name}“ (nur für den Index) …` }); const { dokumentTextOcr } = await import("./ki-auftrag-dialog"); return dokumentTextOcr(file); };
    const corpus = await readMeaningCorpus(handle, check, { ocr });
    coverage = `${corpus.metadataOnly} Dateien nur nach Namen/Angaben, ${corpus.partial} Inhalte teilweise gelesen.`;
    return { scope: corpus.scope, documents: corpus.documents };
  } };
}

/** Anhalten (nach dem aktuellen Abschnitt). Das Modell wird dabei nicht beendet – Weiter rechnet ohne neues Laden weiter. */
export function bedeutungAnhalten() { lauf?.abort(); }
export const bedeutungLaeuft = () => !!lauf;

/** Anhalten/Weiter über die Zeile oben; nach „Genau im Hintergrund“ (Ereignis) neu berechnen, wenn es schon einen Index gibt. Einmal in der Hülle. */
export function bedeutungAnbinden(akte: () => FileSystemDirectoryHandle | null) {
  const steuern = (e: Event) => {
    const d = (e as CustomEvent<{ id: string; was: string }>).detail; if (!d || d.id !== BEDEUTUNG_ID) return;
    if (d.was === "anhalten") bedeutungAnhalten();
    if (d.was === "weiter" && letzter) { stand = { ...stand, angehalten: false }; void bedeutungAufbauen(letzter); }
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
  return () => { window.removeEventListener(VORGANG_STEUERN, steuern); window.removeEventListener("familienakte:bedeutung-neu", h); };
}
