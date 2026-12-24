// 2.28.144 „Testaufzeichnung“ – Anschluss an die Seite: Hörer, Speicher auf dem Gerät, Neustart. Regeln und Bericht: lib/testaufzeichnung.ts.
// Ab Werk aus; startet nur per Tipp; nichts geht von selbst hinaus. Nicht mit dem Lernbericht (lern-zaehler) vermischt.
import { ANDROID_SCHRITT } from "../lib/android-schritt";
import { freigabe, INHALT, nurCode, testStandLesen, testText, TEST_GRENZEN, TESTAUFZEICHNUNG_DA, type TestEintrag, type TestStand } from "../lib/testaufzeichnung";
import { seiteLesen } from "./wege-messung";

const SPEICHER = "familienakte-testaufzeichnung-v1";
let stand: TestStand | null = null, pruefe: ((t: string | null | undefined) => string) | null = null, laeuft = false, geaendert = false, schreibTimer = 0;
const hoerer = new Set<() => void>();
let bild: { laeuft: boolean; da: boolean; anzahl: number } = { laeuft: false, da: false, anzahl: 0 };
const melden = () => { const neu = { laeuft: !!stand?.laeuft, da: !!stand, anzahl: stand?.eintraege.length ?? 0 }; if (neu.laeuft !== bild.laeuft || neu.da !== bild.da || neu.anzahl !== bild.anzahl) { bild = neu; hoerer.forEach((f) => f()); } };
export const testBild = () => bild;
export function testAbonnieren(f: () => void) { hoerer.add(f); return () => { hoerer.delete(f); }; }

const speichern = () => { window.clearTimeout(schreibTimer); schreibTimer = 0; if (!stand || !geaendert) return; geaendert = false; try { localStorage.setItem(SPEICHER, JSON.stringify(stand)); } catch { /* Speicher voll: weiter ohne Neustart-Schutz */ } };
function eintrag(e: Omit<TestEintrag, "t"> & { t?: number }) {
  if (!stand?.laeuft) return;
  const t = e.t ?? Date.now();
  if (t - stand.start >= TEST_GRENZEN.dauerMs || stand.eintraege.length >= TEST_GRENZEN.eintraege) { testAnhalten("nach 60 Minuten von selbst"); return; }
  stand.eintraege.push({ ...e, t, s: seite() }); geaendert = true; if (!schreibTimer) schreibTimer = window.setTimeout(speichern, 300);
  melden();
}
// Die Seite steht im Pfad über dem Inhalt; auch sie läuft durch die Freigabe (ein Pfad kann einen Vorgangstitel tragen).
const seite = () => (document.querySelector("[data-organizer-seite]") ? "Datei-Organizer" : pruefe?.(seiteLesen()) || INHALT);

/* ---- Beschriftung ---- */
const BEDIENBAR = "button, a[href], summary, label, input, select, textarea, [role='button'], [role='tab'], [role='menuitem'], [role='option'], [role='switch'], [role='checkbox'], [contenteditable='true']";
const ZEILE = "article, li, tr, [role='row'], [role='listitem'], .queue-zeile, .library-document-card, .mk-liste, .hero-jetzt, [data-ak-eingang-liste]";
/** Name eines data-Merkmals aus unserem Code – nur der Name, nie sein Wert. */
const merkmal = (el: Element) => { for (let e: Element | null = el, i = 0; e && i < 3; e = e.parentElement, i++) for (const a of Array.from(e.attributes)) if (/^data-[a-z][a-z-]{2,40}$/.test(a.name) && !/^data-(id|key|state|zieh|arbeitet|hinweis)$/.test(a.name)) return a.name; return ""; };
/** Zusammengesetzte Knöpfe („Eingang“ + Zahl): als Ganzes prüfen, sonst jedes Textstück für sich – jedes muss selbst freigegeben sein. */
function teile(el: Element): string {
  const ganz = pruefe!(el.textContent); if (ganz !== INHALT) return ganz;
  const aus: string[] = [], lauf = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (lauf.nextNode() && aus.length < 8) { const t = pruefe!(lauf.currentNode.textContent); if (t && !(t === INHALT && aus.at(-1) === INHALT)) aus.push(t); }
  return aus.some((t) => t !== INHALT) ? aus.join(" ") : INHALT;
}
function beschriftung(el: Element): string {
  const p = pruefe!; const fest = [el.getAttribute("aria-label"), el.getAttribute("title") || el.getAttribute("data-fa-titel")].map((x) => p(x)).find((x) => x && x !== INHALT);
  // In Listenzeilen ist der Text der Titel der Unterlage – auch wenn er zufällig wie ein Knopf heißt, geht er nicht mit.
  const text = fest || (el.closest(ZEILE) ? INHALT : teile(el)), m = merkmal(el);
  return text && text !== INHALT ? text : m ? `${INHALT} [${m.slice(5)}]` : text || el.tagName.toLowerCase();
}
function feldName(el: Element): string {
  const p = pruefe!, f = el as HTMLInputElement, l = f.labels?.[0]?.cloneNode(true) as Element | undefined; l?.querySelectorAll("input, select, textarea, option").forEach((x) => x.remove());
  return [l?.textContent, el.getAttribute("aria-label"), el.getAttribute("placeholder"), el.getAttribute("title")].map((x) => p(x)).find((x) => x && x !== INHALT) || (merkmal(el) ? `${INHALT} [${merkmal(el).slice(5)}]` : INHALT);
}

/* ---- Hörer ---- */
let letzter = 0, vorher: { el: Element | null; t: number; n: number; e: TestEintrag | null } = { el: null, t: 0, n: 0, e: null }, letzteSeite = "", weg = 0, takt = 0, taktZeit = 0;
let beobachter: MutationObserver | null = null; const gemeldet = new Map<string, number>(); const rahmen = new WeakSet<Document>();
function tipp(ev: Event) {
  const ziel = ev.target as Element | null; if (!ziel?.closest || ziel.closest("[data-testaufzeichnung-punkt]")) return;
  if (!ev.isTrusted) return; // von der App selbst ausgelöst (z. B. ein Dateifeld): kein Tipp des Menschen
  const jetzt = Date.now(), m = ev as MouseEvent, x = Math.round(m.clientX), y = Math.round(m.clientY), el = ziel.closest(BEDIENBAR);
  if (letzter && jetzt - letzter > TEST_GRENZEN.pauseMs) eintrag({ art: "pause", ms: jetzt - letzter }); letzter = jetzt;
  if (vorher.el === (el || ziel) && jetzt - vorher.t < TEST_GRENZEN.mehrfachMs) {
    vorher.n++; vorher.t = jetzt;
    if (vorher.e) { vorher.e.n = vorher.n; geaendert = true; } else { eintrag({ art: "mehrfach", k: el ? beschriftung(el) : "eine leere Stelle", n: vorher.n }); vorher.e = stand?.eintraege.at(-1) || null; }
    return;
  }
  vorher = { el: el || ziel, t: jetzt, n: 1, e: null };
  if (!el) { eintrag({ art: "leer", x, y }); return; }
  const k = /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) || (el.tagName === "LABEL" && (el as HTMLLabelElement).control) ? feldName(el.tagName === "LABEL" ? (el as HTMLLabelElement).control! : el) : beschriftung(el);
  eintrag({ art: "tipp", k, x, y });
}
const feld = (ev: Event) => { const el = ev.target as Element | null; if (el && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && !/^(checkbox|radio|file|button)$/.test((el as HTMLInputElement).type || "")) { letzter = Date.now(); eintrag({ art: "feld", k: feldName(el) }); } };
const zurueck = () => eintrag({ art: "zurueck" });
const sicht = () => { if (document.visibilityState === "hidden") { weg = Date.now(); eintrag({ art: "weg" }); speichern(); } else { eintrag({ art: "da", ms: weg ? Date.now() - weg : undefined }); weg = 0; taktZeit = letzter = Date.now(); } };
const android = (ev: Event) => { const d = (ev as CustomEvent<{ name?: unknown; ausgang?: unknown; fehler?: unknown; ms?: number }>).detail || {}; const c = nurCode(d.fehler), aus = c.endsWith("ABGEBROCHEN") || d.fehler === "AbortError" ? "abgebrochen" : c || (d.ausgang === "fehler" ? "Fehler" : String(d.ausgang));
  eintrag({ art: "android", k: `${pruefe!(String(d.name || "")) || INHALT}: ${aus}`, ms: d.ausgang === "geöffnet" ? undefined : d.ms }); };
const fensterFehler = () => eintrag({ art: "fehler", k: "Fehler im Programm" });
function hinweise() {
  document.querySelectorAll("[role='alert'], [role='status'], .activity-row, [data-gesperrt-grund]").forEach((el) => {
    if (el.closest("[data-testaufzeichnung-punkt]") || !(el as HTMLElement).offsetParent) return;
    const roh = (el.textContent || "").trim(); if (!roh || roh.length > 400) return;
    const t = pruefe!(roh.replace(/^(Hinweis|Erfolgreich|Fehlgeschlagen):\s*/, "")), schluessel = `${el.getAttribute("role")}|${t === INHALT ? merkmal(el) : t}`;
    if (Date.now() - (gemeldet.get(schluessel) || 0) < 15_000) return; gemeldet.set(schluessel, Date.now());
    eintrag({ art: el.getAttribute("role") === "alert" || /^Fehlgeschlagen/.test(roh) ? "fehler" : "hinweis", k: t === INHALT && merkmal(el) ? `${INHALT} [${merkmal(el).slice(5)}]` : t });
  });
}
/** Eingebettete Seiten derselben Herkunft (Datei-Organizer, Workflow PDF, Postfach): dort nur Lage und Merkmal, ihre Beschriftungen kennt die Liste nicht. */
function rahmenAnbinden() { document.querySelectorAll("iframe").forEach((f) => { try { const d = f.contentDocument; if (!d || rahmen.has(d) || d.readyState !== "complete") return; rahmen.add(d); d.addEventListener("click", tipp, true); d.addEventListener("change", feld, true); } catch { /* fremde Herkunft */ } }); }
let hinweisTimer = 0;
function takten() {
  const jetzt = Date.now(), luecke = jetzt - taktZeit - 250; taktZeit = jetzt;
  if (luecke > TEST_GRENZEN.haengtMs && document.visibilityState === "visible") eintrag({ art: "haengt", ms: luecke });
  const s = seite(); if (s !== letzteSeite) { letzteSeite = s; eintrag({ art: "seite", k: s }); }
  rahmenAnbinden();
  if (stand && jetzt - stand.start >= TEST_GRENZEN.dauerMs) testAnhalten("nach 60 Minuten von selbst");
}
function hoeren() {
  if (laeuft) return; laeuft = true; taktZeit = letzter = Date.now(); letzteSeite = seite();
  document.addEventListener("click", tipp, true); document.addEventListener("change", feld, true); document.addEventListener("visibilitychange", sicht);
  window.addEventListener("popstate", zurueck); window.addEventListener("pagehide", speichern); window.addEventListener(ANDROID_SCHRITT, android); window.addEventListener("error", fensterFehler); window.addEventListener("unhandledrejection", fensterFehler);
  beobachter = new MutationObserver(() => { if (!hinweisTimer) hinweisTimer = window.setTimeout(() => { hinweisTimer = 0; hinweise(); }, 200); }); beobachter.observe(document.body, { childList: true, subtree: true, characterData: true });
  takt = window.setInterval(takten, 250);
}
function nichtMehrHoeren() {
  if (!laeuft) return; laeuft = false; window.clearInterval(takt); window.clearTimeout(hinweisTimer); hinweisTimer = 0; beobachter?.disconnect(); beobachter = null; gemeldet.clear();
  document.removeEventListener("click", tipp, true); document.removeEventListener("change", feld, true); document.removeEventListener("visibilitychange", sicht);
  window.removeEventListener("popstate", zurueck); window.removeEventListener("pagehide", speichern); window.removeEventListener(ANDROID_SCHRITT, android); window.removeEventListener("error", fensterFehler); window.removeEventListener("unhandledrejection", fensterFehler);
}
const listeLaden = async () => { pruefe ||= freigabe((await import("virtual:knopf-texte")).default); };

export async function testStarten(fassung: string): Promise<void> {
  if (!TESTAUFZEICHNUNG_DA || stand?.laeuft) return;
  await listeLaden();
  const ua = navigator.userAgent, geraet = /Android (\d+)/.test(ua) ? `Android ${/Android (\d+)/.exec(ua)![1]}` : /Windows/.test(ua) ? "Windows" : /iPhone|iPad/.test(ua) ? "iOS" : "Browser";
  stand = { start: Date.now(), laeuft: true, fassung, geraet, breite: window.innerWidth, hoehe: window.innerHeight, eintraege: [] };
  hoeren(); eintrag({ art: "start" }); geaendert = true; speichern(); melden();
}
export function testAnhalten(grund?: string) {
  if (!stand?.laeuft) return;
  stand.eintraege.push({ t: Date.now(), art: "ende", ...(grund ? { k: grund } : {}) }); stand.ende = Date.now(); stand.laeuft = false; geaendert = true; nichtMehrHoeren(); speichern(); melden();
}
export function testLoeschen() { nichtMehrHoeren(); stand = null; geaendert = false; window.clearTimeout(schreibTimer); schreibTimer = 0; try { localStorage.removeItem(SPEICHER); } catch { /* ohne Speicher */ } melden(); }
/** Der eigene Satz bei „Hier hänge ich“ – die einzige Stelle, an der etwas Getipptes mitgeht. */
export const testHaengeIch = (satz: string) => eintrag({ art: "haenge-ich", ...(satz.trim() ? { k: satz.trim().replace(/\s+/g, " ").slice(0, TEST_GRENZEN.satz) } : {}) });
export const testBericht = () => stand ? testText(stand) : "";
/** Beim Start der App: eine laufende Aufzeichnung geht nach einem Neustart weiter, eine fertige bleibt zum Ansehen da. */
export async function testAnbinden(): Promise<void> {
  if (!TESTAUFZEICHNUNG_DA || stand) return;
  let roh: string | null = null; try { roh = localStorage.getItem(SPEICHER); } catch { /* ohne Speicher */ }
  if (!roh) return;
  stand = testStandLesen(roh, Date.now()); if (!stand) return;
  if (stand.laeuft) { await listeLaden(); hoeren(); eintrag({ art: "neustart" }); }
  melden();
}
