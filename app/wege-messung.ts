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

export type WegTyp = "klick" | "seite" | "abbruch" | "wiederholung" | "fehler" | "ziel" | "fenster" | "gesucht";
export type WegEreignis = { t: number; typ: WegTyp; s: string; k?: string; von?: string };
export type WegAuswertung = {
  anzahl: number; von: number | null; bis: number | null;
  haeufig: Array<{ k: string; s: string; n: number }>;
  lange: Array<{ von: string; zu: string; maxSchritte: number; mittel: number; n: number }>;
  hinUndHer: Array<{ a: string; b: string; n: number }>;
  fehlschlaege: Array<{ k: string; art: "fehler" | "abbruch" | "wiederholung"; n: number }>;
};

/** Feste Grenzen (Klaus 07.12.2026): ab wann der Bericht „aussagekräftig“ ist und nach welchen Regeln er Vorschläge macht – nur hier ändern. */
export const SCHWELLEN = {
  tageSeitStart: 14, benutzteTage: 7, klicks: 1000, ziele: 30,
  zweiterBerichtNachTagen: 30,
  zielMittelSchritte: 4,
  hinUndHerAnzahl: 3, hinUndHerMinuten: 2,
  fehlerAnzahl: 2, fehlerMinuten: 10,
  abbruchAnteil: 0.3, abbruchMinOeffnungen: 3,
  gesuchtAnzahl: 5,
} as const;
export const ZIEL_NAMEN = ["Postfach", "Eingang", "Ablegen", "Backup", "Kalender", "Tagebuch", "✦", "Zuordnung bestätigt"] as const;
const BERICHTE = "familienakte-wege-berichte-v1";
export const WEGE_BERICHT_EREIGNIS = "familienakte:wege-bericht";
const SPEICHER = "familienakte-wege-v1";
const AN = "familienakte-wege-an-v1";
const EXPERTE = "familienakte-experte";
export const TAGE_PUFFER = 30;
export const TAGE_MESSUNG = 60;
const MAX = 5000;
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
  const inZeile = !!btn.closest("article, li, tr, td, table, .queue-zeile, .intake-modal, .central-intake, [role='row'], [role='listitem']");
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
let laeuft = false; let letzterKlick: { t: number; k: string; s: string; inDialog: Element | null; inMenue: Element | null; speichern: boolean } | null = null; let menues = new Set<Element>();
let letzteWiederholung = ""; let dialoge = new Set<Element>(); let beobachter: MutationObserver | null = null; let timer = 0;
const SPEICHERN = /^(speichern|ablegen|übernehmen|bestätigen|ok|fertig|anlegen|hinzufügen|senden|sichern|erledigt|ja|löschen)/i;
const MENUE = "[role='menu'], .kl-menue-liste, .mega-menu";
/** Ziele, die ein Tipp erreicht (nur der Abgleich mit festen Merkmalen, gespeichert wird nur der feste Zielname). */
function zielVon(btn: Element): string | null {
  if (btn.closest("[data-postfach-knopf]")) return "Postfach";
  if (btn.closest("[data-ablegen-knopf]")) return "Ablegen";
  if (btn.closest("[data-mein-kalender-knopf]")) return "Kalender";
  if (btn.closest("[data-kl-knopf='tagebuch']")) return "Tagebuch";
  if (btn.closest("[data-kl-knopf='eingang'], [data-kl-knopf='tresor'], [data-einrichten-pille='backup']")) return btn.closest("[data-kl-knopf='eingang']") ? "Eingang" : "Backup";
  if (btn.getAttribute("aria-label") === "Mit KI arbeiten") return "✦";
  if (btn.closest(".intake-modal") && btn.getAttribute("type") === "submit") return "Zuordnung bestätigt";
  return null;
}
const FENSTER = "[role='dialog'], dialog[open], .modal, [aria-modal='true']";

function seiteNachKlick(von: string, k: string) {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => { const jetzt = seiteLesen(); if (jetzt !== von && jetzt !== "?") { ablegen({ t: Date.now(), typ: "seite", s: jetzt, k, von }); } }, 450);
}
function beiKlick(ev: Event) {
  const ziel = ev.target as Element | null; if (!ziel?.closest) return;
  const btn = ziel.closest("button, a[href], summary, [role='button'], [role='tab'], [role='menuitem']");
  if (!btn || btn.closest("input, textarea, select")) return;
  const k = kennung(btn); const jetzt = Date.now(); const s = seiteLesen();
  const text = nurWort(btn.textContent || "").slice(0, 24);
  ablegen({ t: jetzt, typ: "klick", s, k });
  const z = zielVon(btn); if (z) ablegen({ t: jetzt, typ: "ziel", s, k: z });
  if (letzterKlick && letzterKlick.k === k && letzterKlick.s === s && jetzt - letzterKlick.t < 10000 && letzteWiederholung !== `${k}|${Math.floor(jetzt / 10000)}`) {
    letzteWiederholung = `${k}|${Math.floor(jetzt / 10000)}`; ablegen({ t: jetzt, typ: "wiederholung", s, k });
  }
  letzterKlick = { t: jetzt, k, s, inDialog: btn.closest(FENSTER), inMenue: btn.closest(MENUE), speichern: btn.getAttribute("type") === "submit" || SPEICHERN.test(text) };
  seiteNachKlick(s, k);
}
function fensterPruefen() {
  const jetzt = new Set(Array.from(document.querySelectorAll(FENSTER)));
  dialoge.forEach((d) => {
    if (jetzt.has(d)) return;
    const lk = letzterKlick; const frisch = lk && Date.now() - lk.t < 1500;
    if (frisch && lk!.inDialog === d && lk!.speichern) return; // gespeichert/bestätigt
    ablegen({ t: Date.now(), typ: "abbruch", s: seiteLesen(), k: fensterName(d) });
  });
  jetzt.forEach((d) => { if (!dialoge.has(d)) ablegen({ t: Date.now(), typ: "fenster", s: seiteLesen(), k: fensterName(d) }); });
  dialoge = jetzt;
  const m = new Set(Array.from(document.querySelectorAll(MENUE)));
  menues.forEach((e) => { if (!m.has(e) && !(letzterKlick && Date.now() - letzterKlick.t < 1500 && letzterKlick.inMenue === e)) ablegen({ t: Date.now(), typ: "gesucht", s: seiteLesen(), k: fensterName(e) }); });
  menues = m;
}
function fensterName(d: Element) { const kl = Array.from(d.classList).find((c) => /^[a-z][a-z0-9-]{2,40}$/.test(c)); return datenName(d) || (kl ? `.${kl}` : "fenster"); }
/** Von der Meldungsstelle gerufen: nur die Kennung (issue), nie der Text. */
function wegFehler(art: string, issue?: string) {
  if (!messungAn() || art !== "error") return;
  ablegen({ t: Date.now(), typ: "fehler", s: seiteLesen(), k: issue && /^[a-z0-9-]{2,48}$/i.test(issue) ? issue : "ohne-kennung" });
}
function beiMeldung(ev: Event) { const d = (ev as CustomEvent<{ kind?: string; issue?: string }>).detail; wegFehler(String(d?.kind), d?.issue); }
function starten() {
  if (laeuft || typeof document === "undefined") return; laeuft = true;
  window.addEventListener("familienakte:meldung", beiMeldung);
  document.addEventListener("click", beiKlick, { capture: true, passive: true });
  dialoge = new Set(Array.from(document.querySelectorAll(FENSTER))); menues = new Set(Array.from(document.querySelectorAll(MENUE)));
  beobachter = new MutationObserver(() => fensterPruefen()); beobachter.observe(document.body, { childList: true, subtree: true });
}
function stoppen() { if (!laeuft) return; laeuft = false; document.removeEventListener("click", beiKlick, { capture: true }); window.removeEventListener("familienakte:meldung", beiMeldung); beobachter?.disconnect(); beobachter = null; }
/** Beim Start der App aufrufen: nimmt die Messung wieder auf (oder beendet sie nach Ablauf). */
export function wegeMessungStart() {
  if (messungAn()) { starten(); berichtPruefen(); window.setInterval(berichtPruefen, 3600000); } else { if (lies(AN)) schreibe(AN, null); stoppen(); }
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
  const inhalt = { format: "familienakte-wege-bericht", version: 1, erstellt: new Date().toISOString(), hinweis: "Nur Seiten, Knopf-Kennungen und Zeiten. Kein Inhalt der Akte.", auswertung: auswerten(l), berichte: berichteLesen(), ereignisse: l };
  return new File([JSON.stringify(inhalt, null, 2)], `Wege-Bericht_${new Date().toISOString().slice(0, 10)}.json`, { type: "application/json" });
}

/* ---- Bericht „aussagekräftig“ und feste Regeln (Klaus 07.12.2026) ---- */
export type BerichtStand = { bereit: boolean; tage: number; benutzteTage: number; klicks: number; ziele: number };
export function berichtStand(liste: WegEreignis[], start: number | null, jetzt = Date.now()): BerichtStand {
  const tage = start === null ? 0 : Math.floor((jetzt - start) / TAG);
  const benutzteTage = new Set(liste.map((e) => new Date(e.t).toDateString())).size;
  const klicks = liste.filter((e) => e.typ === "klick").length; const ziele = liste.filter((e) => e.typ === "ziel").length;
  return { bereit: tage >= SCHWELLEN.tageSeitStart && benutzteTage >= SCHWELLEN.benutzteTage && klicks >= SCHWELLEN.klicks && ziele >= SCHWELLEN.ziele, tage, benutzteTage, klicks, ziele };
}
export type Ampel = { ampel: "gruen" | "vorschlaege"; vorschlaege: string[] };
export function regelnPruefen(liste: WegEreignis[]): Ampel {
  const l = [...liste].sort((a, b) => a.t - b.t); const v: string[] = [];
  // 1) Ziel braucht im Mittel mehr als 4 Schritte
  const schritte = new Map<string, number[]>(); let n = 0, letzt = 0;
  for (const e of l) {
    if (e.typ === "klick") { n = e.t - letzt > 20000 ? 1 : n + 1; letzt = e.t; }
    else if (e.typ === "ziel" && e.k) { const a = schritte.get(e.k) || []; a.push(Math.max(1, n)); schritte.set(e.k, a); n = 0; }
  }
  schritte.forEach((a, k) => { const m = a.reduce((x, y) => x + y, 0) / a.length; if (a.length >= 3 && m > SCHWELLEN.zielMittelSchritte) v.push(`Ziel „${k}“ braucht im Mittel ${Math.round(m * 10) / 10} Schritte.`); });
  // 2) Hin und her zwischen zwei Seiten
  const paare = new Map<string, number[]>();
  for (const e of l) if (e.typ === "seite" && e.von) { const id = [e.von, e.s].sort().join(" ⇄ "); (paare.get(id) || paare.set(id, []).get(id)!).push(e.t); }
  paare.forEach((ts, id) => { if (ts.some((t, i) => ts.filter((x, j) => j >= i && x - t <= SCHWELLEN.hinUndHerMinuten * 60000).length >= SCHWELLEN.hinUndHerAnzahl)) v.push(`Hin und her zwischen ${id}.`); });
  // 3) dieselbe Fehlermeldung
  const fehler = new Map<string, number[]>();
  for (const e of l) if (e.typ === "fehler" && e.k) (fehler.get(e.k) || fehler.set(e.k, []).get(e.k)!).push(e.t);
  fehler.forEach((ts, k) => { if (ts.some((t, i) => ts.filter((x, j) => j >= i && x - t <= SCHWELLEN.fehlerMinuten * 60000).length >= SCHWELLEN.fehlerAnzahl)) v.push(`Dieselbe Fehlermeldung „${k}“ mehrfach kurz hintereinander.`); });
  // 4) Abbruch eines Fensters in mehr als 30 % der Öffnungen
  const auf = new Map<string, number>(), ab = new Map<string, number>();
  for (const e of l) if (e.k && (e.typ === "fenster" || e.typ === "abbruch")) { const m = e.typ === "fenster" ? auf : ab; m.set(e.k, (m.get(e.k) || 0) + 1); }
  auf.forEach((o, k) => { const a = ab.get(k) || 0; if (o >= SCHWELLEN.abbruchMinOeffnungen && a / o > SCHWELLEN.abbruchAnteil) v.push(`Fenster ${k} wird in ${Math.round(a / o * 100)} % der Öffnungen ohne Speichern geschlossen.`); });
  // 5) Knopf gesucht: Menü geöffnet, ohne zu wählen
  const gesucht = new Map<string, number>();
  for (const e of l) if (e.typ === "gesucht" && e.k) gesucht.set(e.k, (gesucht.get(e.k) || 0) + 1);
  gesucht.forEach((c, k) => { if (c >= SCHWELLEN.gesuchtAnzahl) v.push(`Menü ${k} wurde ${c}× ohne Wahl geschlossen – ein Knopf wird gesucht.`); });
  return { ampel: v.length ? "vorschlaege" : "gruen", vorschlaege: v };
}
export type GespeicherterBericht = { t: number; nr: number } & Ampel;
export const berichteLesen = (): GespeicherterBericht[] => { try { const l = JSON.parse(lies(BERICHTE) || "[]"); return Array.isArray(l) ? l : []; } catch { return []; } };
/** Einmalig (und ein zweites Mal nach 30 Tagen): Bericht festhalten und einen ruhigen Hinweis auslösen. */
export function berichtPruefen(jetzt = Date.now()): GespeicherterBericht | null {
  if (!messungAn()) return null;
  const bis = messungBis(); const start = bis ? bis - TAGE_MESSUNG * TAG : null; const alt = berichteLesen();
  if (alt.length >= 2) return null;
  if (alt.length === 1 && jetzt - alt[0].t < SCHWELLEN.zweiterBerichtNachTagen * TAG) return null;
  const l = puffer(); if (!berichtStand(l, start, jetzt).bereit) return null;
  const b: GespeicherterBericht = { t: jetzt, nr: alt.length + 1, ...regelnPruefen(l) };
  schreibe(BERICHTE, JSON.stringify([...alt, b]));
  try { window.dispatchEvent(new CustomEvent(WEGE_BERICHT_EREIGNIS, { detail: { nr: b.nr, ampel: b.ampel } })); } catch { /* ohne Fenster */ }
  return b;
}

if (typeof window !== "undefined" && typeof document !== "undefined") window.setTimeout(wegeMessungStart, 0);
