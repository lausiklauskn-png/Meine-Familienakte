/**
 * Wegemessung (Hauptsitzung „HS Familienakte“, S5; Klaus' Ja 07.12.2026): zeigt, wie viele Schritte Wege wirklich brauchen.
 * Nur im Expertenmodus und nur, wenn „Wege mitmessen“ eingeschaltet ist (ab Werk aus, endet nach 60 Tagen von selbst).
 *
 * Erfasst wird NUR: Seite (Beschriftung der Seite, nicht ihr Inhalt), Kennung des Knopfs (Name eines data-Attributs,
 * sonst kurze feste Beschriftung außerhalb von Listenzeilen, sonst Klassenname), Zeitpunkt, Sprung (Seitenwechsel nach einem Tipp),
 * Abbruch (Fenster ohne Speichern geschlossen), Wiederholung derselben Handlung, Fehlermeldung als Kennung (issue, nie der Text).
 * NICHT erfasst: Inhalte der Akte, Dateinamen, Namen, Eingaben, Werte von Attributen, Texte aus Listenzeilen.
 * Ringpuffer im App-Speicher (localStorage), höchstens 30 Tage und 2000 Einträge. Nichts geht ins Netz; „Bericht teilen“ nur auf Tipp.
 */
import { workspaceStorage } from "../lib/demo-workspace.ts";

export type WegTyp = "klick" | "seite" | "abbruch" | "wiederholung" | "fehler";
export type WegEreignis = { t: number; typ: WegTyp; s: string; k?: string; von?: string };
export type WegAuswertung = {
  anzahl: number; von: number | null; bis: number | null;
  haeufig: Array<{ k: string; s: string; n: number }>;
  lange: Array<{ von: string; zu: string; maxSchritte: number; mittel: number; n: number }>;
  hinUndHer: Array<{ a: string; b: string; n: number }>;
  fehlschlaege: Array<{ k: string; art: "fehler" | "abbruch" | "wiederholung"; n: number }>;
};

const SPEICHER = "familienakte-wege-v1";
const AN = "familienakte-wege-an-v1";
const EXPERTE = "familienakte-experte";
export const TAGE_PUFFER = 30;
export const TAGE_MESSUNG = 60;
const MAX = 2000;
const TAG = 86400000;

const lies = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const schreibe = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ohne Speicher */ } };

/** Derselbe Zustand wie `istExpertenModus()` in der Hauptseite (Adresse ?experte=1 setzt dieselbe Marke). */
export function expertenAn() { try { return workspaceStorage.getItem(EXPERTE) === "1"; } catch { return false; } }
export function expertenSetzen(an: boolean) {
  try { if (an) workspaceStorage.setItem(EXPERTE, "1"); else workspaceStorage.removeItem(EXPERTE); } catch { /* ohne Speicher */ }
  if (!an) messungAus();
}
export function messungBis(): number | null { const v = Number(lies(AN)); return v > Date.now() ? v : null; }
export const messungAn = () => expertenAn() && messungBis() !== null;
export function messungEin() { if (!expertenAn()) return; schreibe(AN, String(Date.now() + TAGE_MESSUNG * TAG)); starten(); }
export function messungAus() { schreibe(AN, null); stoppen(); }
export function puffer(): WegEreignis[] {
  try {
    const l = JSON.parse(lies(SPEICHER) || "[]") as WegEreignis[]; const ab = Date.now() - TAGE_PUFFER * TAG;
    return Array.isArray(l) ? l.filter((e) => e && typeof e.t === "number" && e.t >= ab) : [];
  } catch { return []; }
}
export function pufferLeeren() { schreibe(SPEICHER, null); }

let zwischen: WegEreignis[] | null = null;
function ablegen(e: WegEreignis) {
  if (!messungAn()) return;
  const l = zwischen ?? puffer(); l.push(e);
  schreibe(SPEICHER, JSON.stringify(l.slice(-MAX))); zwischen = null;
}

/* ---- Kennungen ohne Inhalt ---- */
const nurWort = (s: string) => s.replace(/[^\p{L}\p{N} ›‹+−·.…/&-]/gu, "").trim();
function datenName(el: Element | null): string | null {
  for (let e: Element | null = el, i = 0; e && i < 4; e = e.parentElement, i++) {
    for (const a of Array.from(e.attributes)) if (a.name.startsWith("data-") && !/^data-(id|testid|key|reactid|radix)/.test(a.name) && /^data-[a-z0-9-]{3,48}$/.test(a.name)) return a.name;
  }
  return null;
}
function kennung(btn: Element): string {
  const d = datenName(btn); if (d) return d;
  const inZeile = !!btn.closest("article, li, tr, td, table, .queue-zeile, [role='row'], [role='listitem']");
  if (!inZeile) {
    const text = nurWort((btn.getAttribute("aria-label") || btn.textContent || "").replace(/\s+/g, " "));
    if (text && text.length <= 24 && !/\d/.test(text)) return text;
  }
  const kl = Array.from(btn.classList).find((c) => /^[a-z][a-z0-9-]{2,40}$/.test(c));
  return kl ? `.${kl}` : btn.tagName.toLowerCase();
}
/** Beschriftung der Seite aus dem Pfad über dem Inhalt (feste Seitennamen; Detail und Suchtext bleiben draußen). */
export function seiteLesen(): string {
  const pfad = document.querySelector(".breadcrumb"); if (!pfad) return "?";
  const ende = pfad.querySelector(".pfad-ende");
  if (!ende) return "Startseite";
  if (ende.hasAttribute("data-pfad-detail")) {
    const knoepfe = Array.from(pfad.querySelectorAll(":scope > button"));
    return nurWort(knoepfe[knoepfe.length - 1]?.textContent || "") || "?";
  }
  const t = (ende.textContent || "").trim();
  return /^Suche\b/.test(t) ? "Suche" : nurWort(t).slice(0, 40) || "?";
}

/* ---- Hörer ---- */
let laeuft = false; let seite = "?"; let letzterKlick: { t: number; k: string; s: string; inDialog: Element | null; speichern: boolean } | null = null;
let letzteWiederholung = ""; let dialoge = new Set<Element>(); let beobachter: MutationObserver | null = null; let timer = 0;
const SPEICHERN = /^(speichern|ablegen|übernehmen|bestätigen|ok|fertig|anlegen|hinzufügen|senden|sichern|erledigt|ja|löschen)/i;
const FENSTER = "[role='dialog'], dialog[open], .modal, [aria-modal='true']";

function seiteNachKlick(von: string, k: string) {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => { const jetzt = seiteLesen(); if (jetzt !== von && jetzt !== "?") { ablegen({ t: Date.now(), typ: "seite", s: jetzt, k, von }); seite = jetzt; } }, 450);
}
function beiKlick(ev: Event) {
  const ziel = ev.target as Element | null; if (!ziel?.closest) return;
  const btn = ziel.closest("button, a[href], summary, [role='button'], [role='tab'], [role='menuitem']");
  if (!btn || btn.closest("input, textarea, select")) return;
  const k = kennung(btn); const jetzt = Date.now(); const s = seiteLesen();
  const text = nurWort(btn.textContent || "").slice(0, 24);
  ablegen({ t: jetzt, typ: "klick", s, k });
  if (letzterKlick && letzterKlick.k === k && letzterKlick.s === s && jetzt - letzterKlick.t < 10000 && letzteWiederholung !== `${k}|${Math.floor(jetzt / 10000)}`) {
    letzteWiederholung = `${k}|${Math.floor(jetzt / 10000)}`; ablegen({ t: jetzt, typ: "wiederholung", s, k });
  }
  letzterKlick = { t: jetzt, k, s, inDialog: btn.closest(FENSTER), speichern: btn.getAttribute("type") === "submit" || SPEICHERN.test(text) };
  seite = s; seiteNachKlick(s, k);
}
function fensterPruefen() {
  const jetzt = new Set(Array.from(document.querySelectorAll(FENSTER)));
  dialoge.forEach((d) => {
    if (jetzt.has(d)) return;
    const lk = letzterKlick; const frisch = lk && Date.now() - lk.t < 1500;
    if (frisch && lk!.inDialog === d && lk!.speichern) return; // gespeichert/bestätigt
    const name = datenName(d) || (Array.from(d.classList).find((c) => /^[a-z][a-z0-9-]{2,40}$/.test(c)) ? `.${Array.from(d.classList).find((c) => /^[a-z][a-z0-9-]{2,40}$/.test(c))}` : "fenster");
    ablegen({ t: Date.now(), typ: "abbruch", s: seiteLesen(), k: name });
  });
  dialoge = jetzt;
}
/** Von der Meldungsstelle gerufen: nur die Kennung (issue), nie der Text. */
export function wegFehler(art: string, issue?: string) {
  if (!messungAn() || art !== "error") return;
  ablegen({ t: Date.now(), typ: "fehler", s: seiteLesen(), k: issue && /^[a-z0-9-]{2,48}$/i.test(issue) ? issue : "ohne-kennung" });
}
function starten() {
  if (laeuft || typeof document === "undefined") return; laeuft = true; seite = seiteLesen();
  document.addEventListener("click", beiKlick, true);
  dialoge = new Set(Array.from(document.querySelectorAll(FENSTER)));
  beobachter = new MutationObserver(() => fensterPruefen()); beobachter.observe(document.body, { childList: true, subtree: true });
}
function stoppen() { if (!laeuft) return; laeuft = false; document.removeEventListener("click", beiKlick, true); beobachter?.disconnect(); beobachter = null; }
/** Beim Start der App aufrufen: nimmt die Messung wieder auf (oder beendet sie nach Ablauf). */
export function wegeMessungStart() {
  if (messungAn()) starten(); else { if (lies(AN)) schreibe(AN, null); stoppen(); }
}

/* ---- Auswertung auf dem Gerät ---- */
export function auswerten(liste: WegEreignis[]): WegAuswertung {
  const l = [...liste].sort((a, b) => a.t - b.t);
  const zaehl = new Map<string, { k: string; s: string; n: number }>();
  for (const e of l) if (e.typ === "klick" && e.k) { const id = `${e.s}\u0000${e.k}`; const z = zaehl.get(id) || { k: e.k, s: e.s, n: 0 }; z.n++; zaehl.set(id, z); }
  // Wege: Klicks ohne Pause über 20 s; Ende = Seite, auf der der Weg landet
  const ketten: Array<{ von: string; zu: string; schritte: number }> = []; let kette: { von: string; zu: string; schritte: number; letzt: number } | null = null;
  for (const e of l) {
    if (e.typ === "klick") {
      if (!kette || e.t - kette.letzt > 20000) { if (kette) ketten.push(kette); kette = { von: e.s, zu: e.s, schritte: 0, letzt: e.t }; }
      kette.schritte++; kette.letzt = e.t;
    } else if (e.typ === "seite" && kette) kette.zu = e.s;
  }
  if (kette) ketten.push(kette);
  const lang = new Map<string, { von: string; zu: string; maxSchritte: number; summe: number; n: number }>();
  for (const w of ketten) if (w.schritte >= 4 && w.von !== w.zu) { const id = `${w.von}\u0000${w.zu}`; const z = lang.get(id) || { von: w.von, zu: w.zu, maxSchritte: 0, summe: 0, n: 0 }; z.maxSchritte = Math.max(z.maxSchritte, w.schritte); z.summe += w.schritte; z.n++; lang.set(id, z); }
  // Hin und her: A→B→A (oder B→A→B) innerhalb von 2 Minuten
  const wechsel = l.filter((e) => e.typ === "seite" && e.von); const hh = new Map<string, { a: string; b: string; n: number }>();
  for (let i = 1; i < wechsel.length; i++) {
    const x = wechsel[i - 1], y = wechsel[i];
    if (y.t - x.t <= 120000 && y.s === x.von && x.s === y.von) { const [a, b] = [x.von!, x.s].sort(); const id = `${a}\u0000${b}`; const z = hh.get(id) || { a, b, n: 0 }; z.n++; hh.set(id, z); }
  }
  const fs = new Map<string, { k: string; art: "fehler" | "abbruch" | "wiederholung"; n: number }>();
  for (const e of l) if ((e.typ === "fehler" || e.typ === "abbruch" || e.typ === "wiederholung") && e.k) { const id = `${e.typ}\u0000${e.k}`; const z = fs.get(id) || { k: e.k, art: e.typ, n: 0 }; z.n++; fs.set(id, z); }
  return {
    anzahl: l.length, von: l[0]?.t ?? null, bis: l[l.length - 1]?.t ?? null,
    haeufig: [...zaehl.values()].sort((a, b) => b.n - a.n).slice(0, 10),
    lange: [...lang.values()].map((z) => ({ von: z.von, zu: z.zu, maxSchritte: z.maxSchritte, mittel: Math.round(z.summe / z.n * 10) / 10, n: z.n })).sort((a, b) => b.maxSchritte - a.maxSchritte).slice(0, 10),
    hinUndHer: [...hh.values()].filter((z) => z.n >= 2).sort((a, b) => b.n - a.n).slice(0, 10),
    fehlschlaege: [...fs.values()].filter((z) => z.n >= 2 || z.art === "fehler").sort((a, b) => b.n - a.n).slice(0, 10),
  };
}
export function berichtDatei(): File {
  const l = puffer();
  const inhalt = { format: "familienakte-wege-bericht", version: 1, erstellt: new Date().toISOString(), hinweis: "Nur Seiten, Knopf-Kennungen und Zeiten. Kein Inhalt der Akte.", auswertung: auswerten(l), ereignisse: l };
  return new File([JSON.stringify(inhalt, null, 2)], `Wege-Bericht_${new Date().toISOString().slice(0, 10)}.json`, { type: "application/json" });
}
