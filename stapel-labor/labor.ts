// Stapel-Labor (Bausitzung N, 09.12.2026) – Prüfwerkzeug für „Stapel prüfen“.
// Klaus 09.12.: „ein separates Tool … um eventuell Fehler auszumerzen. Das soll aber identisch sein mit dem, was wir einbauen.“
// Darum rechnet hier NICHTS selbst: Lesen, Schnitte, Zerlegen und Vorschlag kommen aus demselben Anschluss wie in der Akte
// (app/stapel-trennen.ts → lib/stapel-kern). Das Labor zeigt nur an, lässt Schnitte an-/abwählen, vermerkt „Stimmt nicht“ und
// schreibt einen Prüfbericht. Nichts wird in die Akte abgelegt, nichts verlässt das Gerät.
import { briefVorschlag, stapelLesen, stapelTeilen, type StapelAnalyse } from "../app/stapel-trennen.ts";
import { teilName, teilText, teileAusSchnitten, type TeilVorschlag } from "../lib/stapel-kern/index.ts";

type Fehler = { notiz: string };
type SchnittZustand = { vorSeite: number; vomKern: "sicher" | "vorschlag" | null; grund: string[]; aktiv: boolean; fehler: Fehler | null };
type TeilZustand = { seiten: number[]; name: string; vorschlag: TeilVorschlag | null; fehler: Record<string, Fehler>; datei: File | null };
type Stapel = {
  nr: number; datei: File; analyse: StapelAnalyse | null; fehlerText: string; fortschritt: string;
  zeit: { lesenMs: number; vorschlaegeMs: number; zerlegenMs: number };
  schnitte: Map<number, SchnittZustand>; teile: TeilZustand[]; rechnet: boolean; stand: number;
  /** wartet = noch nicht dran · abgebrochen = vor dem Lesen abgebrochen */
  zustand: "wartet" | "liest" | "bereit" | "fehler" | "abgebrochen"; bestaetigt: boolean; seitenGesehen: number;
};
// Masse (Klaus 09.12., Pflicht): Ordner mit 30+ PDFs, Stapel mit 100+ Seiten, Fortschritt, Abbrechen, Liste mit „Alle bestätigen“ / „nur unsichere“.
const lauf = { aktiv: false, abbrechen: false, start: 0, nurUnsichere: false };

const FELDER: Array<[keyof TeilVorschlag, string]> = [["datum", "Datum"], ["absender", "Absender"], ["titel", "Titel"], ["bereich", "Bereich"], ["art", "Art"]];
const LESEN: Record<StapelAnalyse["gelesen"], string> = { text: "Textebene des PDFs", ocr: "Texterkennung (Scan)", "nur-trennblatt": "Trennblätter (nur Textebene, keine Texterkennung)" };
const stapelListe: Stapel[] = [];
let wurzel: HTMLElement;
let laborAdresse = "";

const h = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]!));
const sek = (ms: number) => `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
const deDatum = (iso: string | null) => iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : (iso || "");

export function starten(el: HTMLElement, adresse: string) {
  wurzel = el; laborAdresse = adresse;
  el.innerHTML = `
  <header class="lb-kopf">
    <div class="lb-kopf-text"><h1>Stapel-Labor <small>(Test)</small></h1>
      <p>Prüfwerkzeug für „Stapel prüfen“: rechnet mit demselben Kern wie die Akte. Nichts wird abgelegt, nichts verlässt das Gerät.</p></div>
    <nav class="lb-kopf-knoepfe">
      <a class="lb-knopf lb-zweit" href="index.html" data-labor-zurueck>‹ Zur Akte</a>
      <a class="lb-knopf lb-zweit" href="trennblatt-familienakte.pdf" target="_blank" rel="noopener" data-labor-trennblatt>Trennblatt drucken</a>
    </nav>
  </header>
  <section class="lb-karte lb-wahl" data-labor-wahl>
    <label class="lb-knopf lb-haupt">PDFs wählen<input type="file" accept="application/pdf,.pdf" multiple data-labor-dateien hidden></label>
    <label class="lb-knopf lb-zweit">Ordner wählen<input type="file" multiple webkitdirectory data-labor-ordner hidden></label>
    <span class="lb-hinweis">Auch viele Stapel auf einmal (Ordner: alle PDFs darin). Oder Dateien hierher ziehen.</span>
  </section>
  <section class="lb-karte lb-lauf" data-labor-lauf hidden>
    <div class="lb-lauf-zeile"><strong data-labor-lauf-text></strong>
      <button type="button" class="lb-knopf lb-zweit" data-labor-abbrechen>Abbrechen</button></div>
    <div class="lb-balken" role="progressbar" aria-label="Fortschritt" data-labor-balken><span></span></div>
    <p class="lb-hinweis" data-labor-lauf-zeit></p>
  </section>
  <section class="lb-karte" data-labor-uebersicht hidden>
    <h2>Übersicht</h2>
    <div class="lb-reihe">
      <button type="button" class="lb-knopf lb-haupt" data-labor-alle-bestaetigen>Alle bestätigen</button>
      <label class="lb-schalter"><input type="checkbox" data-labor-nur-unsichere> nur unsichere</label>
    </div>
    <ul class="lb-liste" data-labor-liste></ul>
  </section>
  <div data-labor-stapel></div>
  <section class="lb-karte lb-bericht" data-labor-bericht hidden>
    <h2>Prüfbericht</h2>
    <p class="lb-hinweis">Was erkannt wurde, welche Schnitte (vom Kern / von dir geändert), Zeiten und alle „Stimmt nicht“ mit deiner Notiz. Ohne Dateien, ohne Text der Briefe.</p>
    <div class="lb-reihe">
      <button type="button" class="lb-knopf lb-haupt" data-labor-bericht-text>Bericht als Text</button>
      <button type="button" class="lb-knopf lb-zweit" data-labor-bericht-json>Bericht als JSON</button>
      <button type="button" class="lb-knopf lb-zweit" data-labor-bericht-kopieren>Text kopieren</button>
    </div>
    <pre class="lb-bericht-vorschau" data-labor-bericht-vorschau></pre>
  </section>`;
  for (const sel of ["[data-labor-dateien]", "[data-labor-ordner]"]) {
    const input = el.querySelector<HTMLInputElement>(sel)!;
    input.addEventListener("change", () => { const f = [...(input.files || [])]; input.value = ""; void dateienDazu(f); });
  }
  el.querySelector("[data-labor-abbrechen]")!.addEventListener("click", () => { lauf.abbrechen = true; laufZeigen(); });
  el.querySelector("[data-labor-nur-unsichere]")!.addEventListener("change", (e) => { lauf.nurUnsichere = (e.target as HTMLInputElement).checked; uebersichtZeigen(); });
  el.querySelector("[data-labor-alle-bestaetigen]")!.addEventListener("click", () => {
    for (const s of sichtbareInListe()) if (s.zustand === "bereit") s.bestaetigt = true;
    uebersichtZeigen(); berichtAuffrischen();
  });
  el.addEventListener("dragover", (e) => { e.preventDefault(); });
  el.addEventListener("drop", (e) => { e.preventDefault(); void dateienDazu([...(e.dataTransfer?.files || [])]); });
  el.querySelector("[data-labor-bericht-text]")!.addEventListener("click", () => speichern(new Blob([berichtText()], { type: "text/plain;charset=utf-8" }), `Stapel-Labor-Bericht-${stempel()}.txt`));
  el.querySelector("[data-labor-bericht-json]")!.addEventListener("click", () => speichern(new Blob([JSON.stringify(bericht(), null, 2)], { type: "application/json" }), `Stapel-Labor-Bericht-${stempel()}.json`));
  el.querySelector("[data-labor-bericht-kopieren]")!.addEventListener("click", async (e) => {
    const b = e.currentTarget as HTMLButtonElement;
    try { await navigator.clipboard.writeText(berichtText()); b.textContent = "Kopiert ✓"; } catch { b.textContent = "Kopieren ging nicht – Text unten markieren"; }
    setTimeout(() => { b.textContent = "Text kopieren"; }, 2500);
  });
  // Für die Probe: derselbe Bericht, den die Knöpfe speichern.
  (window as unknown as { __stapelLabor?: unknown }).__stapelLabor = { bericht, stapel: () => stapelListe };
}

const stempel = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");

const pfad = (f: File) => (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
async function dateienDazu(dateien: File[]) {
  const pdfs = dateien.filter((f) => /\.pdf$/i.test(f.name) || f.type === "application/pdf")
    .sort((a, b) => pfad(a).localeCompare(pfad(b), "de", { numeric: true }));
  for (const datei of pdfs) {
    stapelListe.push({ nr: stapelListe.length + 1, datei, analyse: null, fehlerText: "", fortschritt: "wartet", zeit: { lesenMs: 0, vorschlaegeMs: 0, zerlegenMs: 0 }, schnitte: new Map(), teile: [], rechnet: true, stand: 0, zustand: "wartet", bestaetigt: false, seitenGesehen: 0 });
  }
  zeichnen();
  if (lauf.aktiv) return; // der laufende Durchgang nimmt die neuen mit
  lauf.aktiv = true; lauf.abbrechen = false; lauf.start = performance.now(); laufZeigen();
  // Nacheinander, eine Datei nach der anderen (die Texterkennung ist ein einziger Arbeiter; der Kern liest Seite für Seite).
  for (let s = naechster(); s; s = naechster()) {
    if (lauf.abbrechen) { for (const w of stapelListe.filter((x) => x.zustand === "wartet")) { w.zustand = "abgebrochen"; w.rechnet = false; zeichnen(w); } break; }
    await lesen(s);
  }
  lauf.aktiv = false; laufZeigen(); uebersichtZeigen(); berichtAuffrischen();
}
const naechster = () => stapelListe.find((x) => x.zustand === "wartet");

async function lesen(s: Stapel) {
  const t0 = performance.now();
  s.zustand = "liest"; s.fortschritt = "Wird gelesen …"; zeichnen(s);
  try {
    s.analyse = await stapelLesen(s.datei, (t) => {
      s.fortschritt = t;
      const m = /Seite (\d+) von (\d+)/.exec(t); if (m) s.seitenGesehen = Math.max(s.seitenGesehen, Number(m[1]));
      fortschrittZeigen(s); laufZeigen();
    });
    s.zeit.lesenMs = performance.now() - t0;
    s.seitenGesehen = s.analyse.seiten.length;
    for (const sc of s.analyse.schnitte) s.schnitte.set(sc.vorSeite, { vorSeite: sc.vorSeite, vomKern: sc.sicher ? "sicher" : "vorschlag", grund: sc.grund, aktiv: true, fehler: null });
    await teileNeu(s);
  } catch (e) {
    s.fehlerText = `Konnte nicht gelesen werden: ${e instanceof Error ? e.message : String(e)}`;
    s.zustand = "fehler"; s.rechnet = false; zeichnen(s);
  }
}

/** Teile aus den aktiven Schnitten (wie die Akte: teileAusSchnitten), dann je Teil zerlegen und Vorschlag holen. */
async function teileNeu(s: Stapel) {
  if (!s.analyse) return;
  const stand = ++s.stand;
  s.rechnet = true; s.fortschritt = "Vorschläge je Brief …"; zeichnen(s);
  const aktive = [...s.schnitte.values()].filter((x) => x.aktiv).map((x) => x.vorSeite);
  const teile = teileAusSchnitten(s.analyse.seiten.length, aktive, s.analyse.weg);
  const alteFehler = new Map(s.teile.map((t) => [t.seiten.join(","), t.fehler]));
  const t0 = performance.now();
  const neu: TeilZustand[] = [];
  for (let i = 0; i < teile.length; i++) {
    const name = teilName(s.datei.name, i + 1, teile.length);
    const vorschlag = await briefVorschlag(teilText(s.analyse, teile[i]), name).catch(() => null);
    neu.push({ seiten: teile[i], name, vorschlag, fehler: alteFehler.get(teile[i].join(",")) || {}, datei: null });
  }
  if (stand !== s.stand) return;
  s.zeit.vorschlaegeMs = performance.now() - t0;
  s.teile = neu; s.rechnet = false; s.zustand = "bereit"; zeichnen(s);
}

async function zerlegen(s: Stapel) {
  if (!s.analyse) return [];
  if (s.teile.every((t) => t.datei)) return s.teile.map((t) => t.datei!);
  const t0 = performance.now();
  const dateien = await stapelTeilen(s.datei, s.analyse, s.teile.map((t) => t.seiten), (nr, anzahl) => teilName(s.datei.name, nr, anzahl));
  s.zeit.zerlegenMs = performance.now() - t0;
  s.teile.forEach((t, i) => { t.datei = dateien[i]; });
  return dateien;
}

function speichern(b: Blob, name: string) {
  // Chromium verwirft einen Dateinamen mit „–“ beim Herunterladen (heißt dann „download“) – nur hier durch „-“ ersetzt.
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name.replace(/[–—]/g, "-");
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

function fortschrittZeigen(s: Stapel) {
  const el = wurzel.querySelector(`[data-labor-stapel-nr="${s.nr}"] [data-labor-fortschritt]`);
  if (el) el.textContent = s.fortschritt;
}

// ---------- Anzeige ----------
/** Zeichnet einen Stapel neu (oder alle); bei vielen Stapeln nur den geänderten – sonst baut jede Datei alle Bildchen neu. */
function zeichnen(nur?: Stapel) {
  const ziel = wurzel.querySelector<HTMLElement>("[data-labor-stapel]")!;
  const liste = nur ? [nur] : stapelListe;
  for (const s of liste) {
    let alt = ziel.querySelector<HTMLElement>(`:scope > [data-labor-stapel-nr="${s.nr}"]`);
    const offenTeile = new Set(alt ? [...alt.querySelectorAll<HTMLDetailsElement>("details[open][data-labor-teil-key]")].map((d) => d.dataset.laborTeilKey) : []);
    const offen = alt ? (alt as HTMLDetailsElement).open : stapelListe.length <= 3;
    const neu = document.createElement("div"); neu.innerHTML = stapelHtml(s);
    const el = neu.firstElementChild as HTMLDetailsElement;
    el.open = offen;
    if (alt) alt.replaceWith(el); else { ziel.appendChild(el); alt = el; }
    for (const d of el.querySelectorAll<HTMLDetailsElement>("details[data-labor-teil-key]")) if (offenTeile.has(d.dataset.laborTeilKey)) d.open = true;
    verdrahten(el);
  }
  uebersichtZeigen(); laufZeigen(); berichtAuffrischen();
}

// ---------- Masse: Fortschritt, Übersicht ----------
function je100(ms: number, seiten: number) { return seiten ? sek(ms / seiten * 100) : "–"; }
function laufZeigen() {
  const k = wurzel.querySelector<HTMLElement>("[data-labor-lauf]"); if (!k) return;
  k.hidden = !stapelListe.length;
  const fertig = stapelListe.filter((s) => s.zustand === "bereit" || s.zustand === "fehler" || s.zustand === "abgebrochen").length;
  const jetzt = stapelListe.find((s) => s.zustand === "liest");
  const gelesenMs = stapelListe.reduce((n, s) => n + s.zeit.lesenMs, 0), gelesenSeiten = stapelListe.filter((s) => s.analyse).reduce((n, s) => n + s.analyse!.seiten.length, 0);
  const text = lauf.aktiv
    ? `${lauf.abbrechen ? "Wird abgebrochen … " : ""}Datei ${Math.min(fertig + 1, stapelListe.length)} von ${stapelListe.length}${jetzt ? ` · ${jetzt.fortschritt}` : ""}`
    : `${fertig} von ${stapelListe.length} Dateien fertig${stapelListe.some((s) => s.zustand === "abgebrochen") ? " · abgebrochen" : ""}`;
  k.querySelector("[data-labor-lauf-text]")!.textContent = text;
  (k.querySelector("[data-labor-abbrechen]") as HTMLButtonElement).hidden = !lauf.aktiv;
  const anteil = stapelListe.length ? (fertig + (jetzt && jetzt.analyse === null && jetzt.seitenGesehen ? 0.5 : 0)) / stapelListe.length : 0;
  (k.querySelector("[data-labor-balken] > span") as HTMLElement).style.width = `${Math.round(anteil * 100)}%`;
  k.querySelector("[data-labor-balken]")!.setAttribute("aria-valuenow", String(Math.round(anteil * 100)));
  k.querySelector("[data-labor-lauf-zeit]")!.textContent = gelesenSeiten
    ? `${gelesenSeiten} Seiten gelesen in ${sek(gelesenMs)} · ${je100(gelesenMs, gelesenSeiten)} je 100 Seiten${lauf.aktiv ? ` · läuft seit ${sek(performance.now() - lauf.start)}` : ""}` : "";
}
/** Unsicher = ein Schnitt nur „Vorschlag“ oder von Hand, ein „Stimmt nicht“, ein Fehler oder nicht gelesen. */
function unsicher(s: Stapel) {
  if (s.zustand !== "bereit") return true;
  const sc = [...s.schnitte.values()];
  return sc.some((x) => (x.aktiv && x.vomKern !== "sicher") || (!x.aktiv && x.vomKern) || x.fehler) || s.teile.some((t) => Object.keys(t.fehler).length);
}
const sichtbareInListe = () => stapelListe.filter((s) => !lauf.nurUnsichere || unsicher(s));
function uebersichtZeigen() {
  const k = wurzel.querySelector<HTMLElement>("[data-labor-uebersicht]"); if (!k) return;
  k.hidden = stapelListe.length < 2;
  const ZU: Record<Stapel["zustand"], string> = { wartet: "wartet", liest: "liest …", bereit: "bereit", fehler: "Fehler", abgebrochen: "abgebrochen" };
  k.querySelector("[data-labor-liste]")!.innerHTML = sichtbareInListe().map((s) => {
    const a = s.analyse, sc = [...s.schnitte.values()].filter((x) => x.aktiv);
    const sicher = sc.filter((x) => x.vomKern === "sicher").length, vor = sc.length - sicher;
    return `<li class="lb-zeile${unsicher(s) ? " lb-unsicher" : ""}${s.bestaetigt ? " lb-ok" : ""}" data-labor-zeile="${s.nr}" data-unsicher="${unsicher(s)}">
      <a href="#" class="lb-zeile-name" data-labor-hin="${s.nr}">${h(pfad(s.datei))}</a>
      <span class="lb-zeile-info">${a ? `${a.seiten.length} S. · ${s.teile.length} Brief${s.teile.length === 1 ? "" : "e"} · ✂ ${sicher} sicher, ${vor} Vorschlag · ${je100(s.zeit.lesenMs, a.seiten.length)}/100 S.` : h(ZU[s.zustand])}</span>
      ${s.zustand === "bereit" ? `<button type="button" class="lb-stimmt lb-ja${s.bestaetigt ? " lb-an" : ""}" data-labor-bestaetigen="${s.nr}" aria-pressed="${s.bestaetigt}">${s.bestaetigt ? "Bestätigt ✓" : "Bestätigen"}</button>` : ""}</li>`;
  }).join("") || `<li class="lb-hinweis">Keine unsicheren Stapel.</li>`;
  k.querySelectorAll<HTMLButtonElement>("[data-labor-bestaetigen]").forEach((b) => b.addEventListener("click", () => {
    const s = stapelListe.find((x) => x.nr === Number(b.dataset.laborBestaetigen))!; s.bestaetigt = !s.bestaetigt; uebersichtZeigen(); berichtAuffrischen();
  }));
  k.querySelectorAll<HTMLAnchorElement>("[data-labor-hin]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    const d = wurzel.querySelector<HTMLDetailsElement>(`[data-labor-stapel] > [data-labor-stapel-nr="${a.dataset.laborHin}"]`);
    if (d) { d.open = true; d.scrollIntoView({ behavior: "smooth", block: "start" }); }
  }));
}

function stapelHtml(s: Stapel) {
  const a = s.analyse;
  const kopf = `<summary class="lb-stapel-kopf"><h2>${h(pfad(s.datei))}</h2>
    <p class="lb-hinweis">${a ? `${a.seiten.length} Seiten · gelesen: ${h(LESEN[a.gelesen])} · ${s.teile.length} Brief${s.teile.length === 1 ? "" : "e"} · Lesen ${sek(s.zeit.lesenMs)} (${je100(s.zeit.lesenMs, a.seiten.length)} je 100 Seiten)` : ""}
    ${s.zustand === "abgebrochen" ? "abgebrochen – nicht gelesen" : s.rechnet ? `<span class="lb-laeuft" data-labor-fortschritt>${h(s.fortschritt)}</span>` : ""}</p></summary>`;
  if (s.fehlerText) return `<details class="lb-karte lb-stapel" data-labor-stapel-nr="${s.nr}">${kopf}<p class="lb-fehler">${h(s.fehlerText)}</p></details>`;
  if (!a) return `<details class="lb-karte lb-stapel" data-labor-stapel-nr="${s.nr}">${kopf}</details>`;
  const weg = new Set(a.weg);
  const teilVon = new Map<number, number>(); s.teile.forEach((t, i) => t.seiten.forEach((p) => teilVon.set(p, i + 1)));
  const seiten = a.seiten.map((seite, i) => {
    const sc = s.schnitte.get(i);
    const fuge = i === 0 ? "" : fugeHtml(i, sc);
    const merk = [seite.trennblatt ? "Trennblatt" : "", seite.leer ? "leer" : "", weg.has(i) ? "fällt weg" : ""].filter(Boolean).join(" · ");
    return `${fuge}<figure class="lb-seite${weg.has(i) ? " lb-weg" : ""}" data-labor-seite="${i + 1}">
      <img src="${seite.bild}" alt="Seite ${i + 1}" loading="lazy">
      <figcaption><b>S. ${i + 1}</b>${teilVon.has(i) ? ` · Brief ${teilVon.get(i)}` : ""}${merk ? `<br><span class="lb-merk">${h(merk)}</span>` : ""}</figcaption></figure>`;
  }).join("");
  const teile = s.teile.map((t, i) => teilHtml(s, t, i)).join("");
  const alleKnopf = s.teile.length ? `<div class="lb-reihe">
      <button type="button" class="lb-knopf lb-haupt" data-labor-alle-laden>Alle ${s.teile.length} PDFs herunterladen</button>
      ${"share" in navigator ? `<button type="button" class="lb-knopf lb-zweit" data-labor-alle-teilen>Alle teilen</button>` : ""}
      <button type="button" class="lb-knopf lb-zweit" data-labor-zuruecksetzen>Schnitte wie vom Kern</button></div>` : "";
  return `<details class="lb-karte lb-stapel" data-labor-stapel-nr="${s.nr}">${kopf}
    <h3>Seiten und Schnitte</h3>
    <p class="lb-hinweis">✂ <b>sicher</b> = Trennblatt · ✂ <b>Vorschlag</b> = Briefanfang erkannt. Antippen schaltet einen Schnitt an oder aus; zwischen zwei Seiten ohne Schnitt kannst du einen setzen.</p>
    <div class="lb-seiten" data-labor-seiten>${seiten}</div>
    <h3>Briefe</h3>${alleKnopf}<div class="lb-teile">${teile}</div></details>`;
}

function fugeHtml(i: number, sc: SchnittZustand | undefined) {
  const art = sc?.aktiv ? (sc.vomKern || "hand") : "aus";
  const text = { sicher: "✂ sicher", vorschlag: "✂ Vorschlag", hand: "✂ von Hand", aus: sc?.vomKern ? "✂ abgewählt" : "+ trennen" }[art];
  const grund = sc?.grund.length ? `<small class="lb-grund" data-labor-grund>${h(sc.grund.join(" · "))}</small>` : "";
  const stimmt = sc?.vomKern ? `<button type="button" class="lb-stimmt${sc.fehler ? " lb-an" : ""}" data-labor-schnitt-fehler="${i}" aria-pressed="${sc.fehler ? "true" : "false"}">${sc.fehler ? "Stimmt nicht ✓" : "Stimmt nicht"}</button>` : "";
  const notiz = sc?.fehler ? `<input class="lb-notiz" type="text" placeholder="Was ist falsch? (freiwillig)" value="${h(sc.fehler.notiz)}" data-labor-schnitt-notiz="${i}" aria-label="Notiz zum Schnitt vor Seite ${i + 1}">` : "";
  return `<div class="lb-fuge lb-${art}" data-labor-fuge="${i + 1}" data-art="${art}">
    <button type="button" class="lb-schnitt" data-labor-schnitt="${i}" aria-pressed="${sc?.aktiv ? "true" : "false"}" title="Schnitt vor Seite ${i + 1}">${text}</button>${grund}${stimmt}${notiz}</div>`;
}

function teilHtml(s: Stapel, t: TeilZustand, i: number) {
  const v = t.vorschlag;
  const key = `${s.nr}:${t.seiten.join(",")}`;
  const feld = (k: string, name: string, wert: string) => {
    const f = t.fehler[k];
    return `<div class="lb-feld" data-labor-feld="${k}"><dt>${h(name)}</dt><dd><span class="lb-wert">${wert ? h(wert) : "<i>–</i>"}</span>
      <button type="button" class="lb-stimmt${f ? " lb-an" : ""}" data-labor-feld-fehler="${h(k)}" data-teil="${i}" aria-pressed="${f ? "true" : "false"}">${f ? "Stimmt nicht ✓" : "Stimmt nicht"}</button>
      ${f ? `<input class="lb-notiz" type="text" placeholder="Was wäre richtig? (freiwillig)" value="${h(f.notiz)}" data-labor-feld-notiz="${h(k)}" data-teil="${i}" aria-label="Notiz zu ${h(name)}">` : ""}</dd></div>`;
  };
  const felder = v ? FELDER.map(([k, name]) => feld(k, name, k === "datum" ? deDatum(v.datum) : String(v[k] ?? ""))).join("") : `<p class="lb-hinweis">Kein Vorschlag (kein Text gelesen).</p>`;
  const termine = v ? (v.termine.length ? v.termine.map((tm, j) => `<li data-labor-termin="${j + 1}"><b>${h(deDatum(tm.datum))}</b> ${h(tm.titel)}<br><q>${h(tm.zitat)}</q>
      ${feldKnopf(t, i, `termin${j + 1}`, "Termin")}</li>`).join("") : "<li><i>keine Termine erkannt</i></li>") : "";
  return `<details class="lb-teil" data-labor-teil="${i + 1}" data-labor-teil-key="${h(key)}">
    <summary><b>Brief ${i + 1}</b> · Seite ${t.seiten.map((p) => p + 1).join(", ")}${v ? ` · ${h(v.titel)}` : ""}</summary>
    <dl class="lb-felder">${felder}</dl>
    ${v ? `<h4>Termine</h4><ul class="lb-termine">${termine}</ul>` : ""}
    <div class="lb-reihe">
      <button type="button" class="lb-knopf lb-zweit" data-labor-laden="${i}">PDF herunterladen</button>
      ${"share" in navigator ? `<button type="button" class="lb-knopf lb-zweit" data-labor-teilen="${i}">Teilen</button>` : ""}
      ${feldKnopf(t, i, "teil", "Brief")}
    </div></details>`;
}
function feldKnopf(t: TeilZustand, i: number, k: string, name: string) {
  const f = t.fehler[k];
  return `<button type="button" class="lb-stimmt${f ? " lb-an" : ""}" data-labor-feld-fehler="${k}" data-teil="${i}" aria-pressed="${f ? "true" : "false"}">${f ? "Stimmt nicht ✓" : "Stimmt nicht"}</button>
    ${f ? `<input class="lb-notiz" type="text" placeholder="Was ist falsch? (freiwillig)" value="${h(f.notiz)}" data-labor-feld-notiz="${k}" data-teil="${i}" aria-label="Notiz zu ${h(name)}">` : ""}`;
}

function verdrahten(sec: HTMLElement) {
  {
    const s = stapelListe.find((x) => x.nr === Number(sec.dataset.laborStapelNr))!;
    sec.querySelectorAll<HTMLButtonElement>("[data-labor-schnitt]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.laborSchnitt); const sc = s.schnitte.get(i);
      if (sc) { sc.aktiv = !sc.aktiv; if (!sc.vomKern && !sc.aktiv) s.schnitte.delete(i); }
      else s.schnitte.set(i, { vorSeite: i, vomKern: null, grund: [], aktiv: true, fehler: null });
      void teileNeu(s);
    }));
    sec.querySelectorAll<HTMLButtonElement>("[data-labor-schnitt-fehler]").forEach((b) => b.addEventListener("click", () => {
      const sc = s.schnitte.get(Number(b.dataset.laborSchnittFehler))!; sc.fehler = sc.fehler ? null : { notiz: "" }; zeichnen(s);
      if (sc.fehler) wurzel.querySelector<HTMLInputElement>(`[data-labor-stapel-nr="${s.nr}"] [data-labor-schnitt-notiz="${sc.vorSeite}"]`)?.focus();
    }));
    sec.querySelectorAll<HTMLInputElement>("[data-labor-schnitt-notiz]").forEach((inp) => inp.addEventListener("input", () => {
      const sc = s.schnitte.get(Number(inp.dataset.laborSchnittNotiz)); if (sc?.fehler) { sc.fehler.notiz = inp.value; berichtAuffrischen(); }
    }));
    sec.querySelectorAll<HTMLButtonElement>("[data-labor-feld-fehler]").forEach((b) => b.addEventListener("click", () => {
      const t = s.teile[Number(b.dataset.teil)]; const k = b.dataset.laborFeldFehler!;
      if (t.fehler[k]) delete t.fehler[k]; else t.fehler[k] = { notiz: "" };
      zeichnen(s);
      if (t.fehler[k]) wurzel.querySelector<HTMLInputElement>(`[data-labor-stapel-nr="${s.nr}"] [data-labor-feld-notiz="${k}"][data-teil="${b.dataset.teil}"]`)?.focus();
    }));
    sec.querySelectorAll<HTMLInputElement>("[data-labor-feld-notiz]").forEach((inp) => inp.addEventListener("input", () => {
      const f = s.teile[Number(inp.dataset.teil)]?.fehler[inp.dataset.laborFeldNotiz!]; if (f) { f.notiz = inp.value; berichtAuffrischen(); }
    }));
    sec.querySelectorAll<HTMLButtonElement>("[data-labor-laden]").forEach((b) => b.addEventListener("click", async () => {
      const d = (await zerlegen(s))[Number(b.dataset.laborLaden)]; if (d) speichern(d, d.name); berichtAuffrischen();
    }));
    sec.querySelectorAll<HTMLButtonElement>("[data-labor-teilen]").forEach((b) => b.addEventListener("click", async () => {
      const d = (await zerlegen(s))[Number(b.dataset.laborTeilen)]; if (d) await teilen([d]);
    }));
    sec.querySelector("[data-labor-alle-laden]")?.addEventListener("click", async () => {
      for (const d of await zerlegen(s)) { speichern(d, d.name); await new Promise((r) => setTimeout(r, 300)); }
      berichtAuffrischen();
    });
    sec.querySelector("[data-labor-alle-teilen]")?.addEventListener("click", async () => { await teilen(await zerlegen(s)); });
    sec.querySelector("[data-labor-zuruecksetzen]")?.addEventListener("click", () => {
      for (const [i, sc] of [...s.schnitte]) { if (!sc.vomKern) s.schnitte.delete(i); else sc.aktiv = true; }
      void teileNeu(s);
    });
  }
}

async function teilen(dateien: File[]) {
  try {
    if (navigator.canShare?.({ files: dateien })) await navigator.share({ files: dateien, title: "Getrennte Briefe" });
    else for (const d of dateien) speichern(d, d.name);
  } catch { /* abgebrochen */ }
}

function berichtAuffrischen() {
  const b = wurzel.querySelector<HTMLElement>("[data-labor-bericht]"); if (!b) return;
  b.hidden = !stapelListe.some((s) => s.analyse);
  wurzel.querySelector("[data-labor-bericht-vorschau]")!.textContent = b.hidden ? "" : berichtText();
}

// ---------- Prüfbericht ----------
export function bericht() {
  return {
    werkzeug: "Stapel-Labor (Test)", kern: "lib/stapel-kern über app/stapel-trennen.ts (derselbe Anschluss wie „Stapel prüfen“ in der Akte)",
    adresse: laborAdresse, erstellt: new Date().toISOString(), geraet: navigator.userAgent,
    gesamt: (() => {
      const g = stapelListe.filter((s) => s.analyse), ms = g.reduce((n, s) => n + s.zeit.lesenMs, 0), seiten = g.reduce((n, s) => n + s.analyse!.seiten.length, 0);
      return { dateien: stapelListe.length, gelesen: g.length, seiten, lesenMs: Math.round(ms), msJe100Seiten: seiten ? Math.round(ms / seiten * 100) : null,
        abgebrochen: stapelListe.filter((s) => s.zustand === "abgebrochen").length, unsicher: stapelListe.filter(unsicher).length, bestaetigt: stapelListe.filter((s) => s.bestaetigt).length };
    })(),
    stapel: stapelListe.map((s) => ({
      datei: pfad(s.datei), groesse: s.datei.size, zustand: s.zustand, bestaetigt: s.bestaetigt, unsicher: unsicher(s), seiten: s.analyse?.seiten.length ?? null, gelesen: s.analyse?.gelesen ?? null, fehler: s.fehlerText || null,
      zeitMs: { lesen: Math.round(s.zeit.lesenMs), vorschlaege: Math.round(s.zeit.vorschlaegeMs), zerlegen: Math.round(s.zeit.zerlegenMs), je100Seiten: s.analyse?.seiten.length ? Math.round(s.zeit.lesenMs / s.analyse.seiten.length * 100) : null },
      trennblaetter: s.analyse ? s.analyse.seiten.flatMap((x, i) => x.trennblatt ? [i + 1] : []) : [],
      leer: s.analyse ? s.analyse.seiten.flatMap((x, i) => x.leer ? [i + 1] : []) : [],
      wegGelassen: (s.analyse?.weg || []).map((i) => i + 1),
      schnitte: [...s.schnitte.values()].sort((a, b) => a.vorSeite - b.vorSeite).map((sc) => ({
        vorSeite: sc.vorSeite + 1, kern: sc.vomKern || "kein", grund: sc.grund, aktiv: sc.aktiv,
        geaendert: sc.vomKern ? (sc.aktiv ? null : "abgewählt") : "von Hand gesetzt", stimmtNicht: sc.fehler ? sc.fehler.notiz || true : null,
      })),
      briefe: s.teile.map((t, i) => ({
        nr: i + 1, seiten: t.seiten.map((p) => p + 1), name: t.name,
        vorschlag: t.vorschlag ? { datum: t.vorschlag.datum, absender: t.vorschlag.absender, titel: t.vorschlag.titel, bereich: t.vorschlag.bereich, art: t.vorschlag.art, termine: t.vorschlag.termine.map((x) => ({ datum: x.datum, titel: x.titel, textstelle: x.zitat, stand: x.stand })) } : null,
        stimmtNicht: Object.fromEntries(Object.entries(t.fehler).map(([k, f]) => [k, f.notiz || true])),
      })),
    })),
  };
}

export function berichtText() {
  const b = bericht(); const z: string[] = [];
  z.push(`Stapel-Labor – Prüfbericht vom ${new Date(b.erstellt).toLocaleString("de-DE")}`, `Kern: ${b.kern}`,
    `Gesamt: ${b.gesamt.dateien} Dateien, ${b.gesamt.seiten} Seiten gelesen in ${sek(b.gesamt.lesenMs)}${b.gesamt.msJe100Seiten !== null ? ` (${sek(b.gesamt.msJe100Seiten)} je 100 Seiten)` : ""} · unsicher ${b.gesamt.unsicher} · bestätigt ${b.gesamt.bestaetigt}${b.gesamt.abgebrochen ? ` · abgebrochen ${b.gesamt.abgebrochen}` : ""}`, "");
  for (const s of b.stapel) {
    z.push(`■ ${s.datei} (${s.seiten ?? "?"} Seiten, gelesen: ${s.gelesen ? LESEN[s.gelesen] : "–"}) · ${s.bestaetigt ? "bestätigt" : s.unsicher ? "unsicher" : "sicher"}${s.zustand === "abgebrochen" ? " · abgebrochen" : ""}`);
    if (s.fehler) { z.push(`  Fehler: ${s.fehler}`, ""); continue; }
    if (s.zustand === "abgebrochen") { z.push(""); continue; }
    z.push(`  Zeit: Lesen ${sek(s.zeitMs.lesen)}${s.zeitMs.je100Seiten !== null ? ` (${sek(s.zeitMs.je100Seiten)} je 100 Seiten)` : ""} · Vorschläge ${sek(s.zeitMs.vorschlaege)}${s.zeitMs.zerlegen ? ` · Zerlegen ${sek(s.zeitMs.zerlegen)}` : ""}`);
    if (s.trennblaetter.length) z.push(`  Trennblätter: Seite ${s.trennblaetter.join(", ")}`);
    if (s.wegGelassen.length) z.push(`  Weggelassen: Seite ${s.wegGelassen.join(", ")}`);
    z.push(`  Schnitte:${s.schnitte.length ? "" : " keine"}`);
    for (const sc of s.schnitte) {
      z.push(`   – vor Seite ${sc.vorSeite}: ${sc.kern === "kein" ? "vom Kern keiner" : `Kern ${sc.kern}`}${sc.geaendert ? ` → ${sc.geaendert}` : ""}${sc.grund.length ? ` (Grund: ${sc.grund.join("; ")})` : ""}`
        + (sc.stimmtNicht ? ` ⚠ STIMMT NICHT${typeof sc.stimmtNicht === "string" ? `: ${sc.stimmtNicht}` : ""}` : ""));
    }
    for (const t of s.briefe) {
      const v = t.vorschlag;
      z.push(`  Brief ${t.nr} (Seite ${t.seiten.join(", ")}): ${v ? `${v.titel} · Datum ${deDatum(v.datum) || "–"} · Absender ${v.absender || "–"} · Bereich ${v.bereich} · Art ${v.art}` : "kein Vorschlag"}`);
      if (v) for (const tm of v.termine) z.push(`     Termin ${deDatum(tm.datum)}: ${tm.titel} – „${tm.textstelle}“`);
      for (const [k, n] of Object.entries(t.stimmtNicht)) z.push(`     ⚠ STIMMT NICHT: ${k}${typeof n === "string" ? ` – ${n}` : ""}`);
    }
    z.push("");
  }
  return z.join("\n");
}
