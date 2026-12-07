import { vaultFixture } from "./_vault-fixture.mjs";
// Gemeinsamer Rahmen für die Oberflächenproben (Playwright, vorinstalliertes Chromium).
// Jede Probe ist ein eigenes Skript `tests/ui/*.test.mjs`; `node tests/run-ui.mjs` fährt alle.
// Der Rahmen baut bei Bedarf `dist/`, startet `vite preview` auf einem freien Port,
// öffnet einen Browser und zählt grüne/rote Zeilen. Rückgabe 1 bei mindestens einer roten Zeile.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
export const { chromium, devices } = require("playwright");
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

let gruen = 0, rot = 0;
const rote = [];
export function ok(name, detail = "") { gruen++; console.log(`🟢 ${name}${detail ? ` – ${detail}` : ""}`); }
export function fail(name, detail = "") { rot++; rote.push(name); console.log(`🔴 ${name}${detail ? ` – ${detail}` : ""}`); }
export function check(cond, name, detail = "") { (cond ? ok : fail)(name, detail); return !!cond; }
// Browser-Diktat braucht seit dem Internetschalter (PR #10, Standard aus) ein eingeschaltetes Internet.
export async function internetAn(page) {
  // Kopfleiste (2.28.95): am Handy steht der Internet-Schalter hinter dem Pfeil – dann kurz das Menü öffnen und wieder schließen.
  await page.waitForSelector(".kopfleiste", { timeout: 120000 }).catch(() => {});
  const zu = (await page.locator(".netz-schalter").count()) === 0;
  if (zu) { await page.click("[data-kopf-auf]"); await page.waitForSelector(".netz-schalter"); }
  if ((await page.getAttribute(".netz-schalter", "data-netz")) === "aus") { await page.click(".netz-schalter"); await page.waitForSelector('.netz-schalter[data-netz="an"]'); }
  if (zu) await page.click("[data-kopf-zu]").catch(() => {});
}
export async function step(name, fn) {
  try { const r = await fn(); if (r === false) fail(name); else ok(name, typeof r === "string" ? r : ""); return r; }
  catch (e) { fail(name, String(e?.message || e).split("\n")[0].slice(0, 200)); return false; }
}
/** Zusicherung für step(): step() wertet einen zurückgegebenen Text als grün, darum scheitert soll() mit einer Ausnahme. */
export const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };
export function summary(title) {
  console.log(`${title}: ${gruen} grün · ${rot} rot${rot ? ` (${rote.join(" | ")})` : ""}`);
  return rot ? 1 : 0;
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const s = createServer(); s.unref();
    s.on("error", reject);
    s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}
function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd: ROOT, stdio: "inherit", ...opts });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(" ")} → ${code}`))));
  });
}

/** Baut dist/ wenn nötig (oder bei UI_BUILD=1 immer) und startet vite preview. */
export async function startApp() {
  if (process.env.UI_BASE) return { base: process.env.UI_BASE, stop: async () => {} };
  if (process.env.UI_BUILD === "1" || !existsSync(path.join(ROOT, "dist/index.html")) || !existsSync(path.join(ROOT, "dist/sw.js"))) {
    await run("npm", ["run", "build"]);
  }
  const port = await freePort();
  // Eigene Prozessgruppe: npx startet vite als Kind; SIGTERM an npx allein ließ den Vorschau-Server stehen (verwaiste Prozesse in der CI).
  const child = spawn("npx", ["vite", "preview", "--port", String(port), "--strictPort", "--host", "127.0.0.1"], { cwd: ROOT, stdio: "ignore", detached: true });
  const base = `http://127.0.0.1:${port}/`;
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    try { const r = await fetch(base); if (r.ok) break; } catch { /* noch nicht da */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  return { base, stop: async () => { try { process.kill(-child.pid, "SIGTERM"); } catch { child.kill("SIGTERM"); } } };
}

// 2.28.97 (Gerätetest 03.12.): Eingänge sind ab Werk eine Zeile, die Kästen der Eingangszentrale zu. Die älteren Proben arbeiten
// mit aufgeklappten Zeilen und offenen Kästen; wer den Werkstand prüft, setzt „probe-werkstand“ (siehe geraetetest-0312-mittags).
export function eingangOffenSkript() {
  try {
    if (localStorage.getItem("probe-werkstand")) return;
    if (localStorage.getItem("familienakte-eingang-zeilen-v1") === null) localStorage.setItem("familienakte-eingang-zeilen-v1", "offen");
    // Sicherung einfach (04.12.2026): „Mehr Möglichkeiten“ ist ab Werk zu; die älteren Proben arbeiten mit den Knöpfen darin.
    if (localStorage.getItem("familienakte-mehr-moeglichkeiten-v1") === null) localStorage.setItem("familienakte-mehr-moeglichkeiten-v1", "offen");
    const k = JSON.parse(localStorage.getItem("familienakte.klapp.v1") || "{}") || {};
    if (!k.eingang) { k.eingang = { neu: false, email: false, cloud: false, lokal: false, online: false }; localStorage.setItem("familienakte.klapp.v1", JSON.stringify(k)); }
  } catch { /* ohne Speicher */ }
}
export async function launchBrowser(options = {}) {
  const browser = await chromium.launch({ ...options, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, channel: undefined } : {}) });
  const neu = browser.newContext.bind(browser);
  browser.newContext = async (...args) => { const c = await neu(...args); await c.addInitScript(eingangOffenSkript); return c; };
  const seite = browser.newPage.bind(browser);
  browser.newPage = async (...args) => { const pg = await seite(...args); await pg.addInitScript(eingangOffenSkript); return pg; };
  return browser;
}
export const DESKTOP = { viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, locale: "de-DE" };
export const HANDY = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "de-DE" };

/** Wartet, bis die Beispielfamilie angelegt ist (beim ersten Start dauert das einige Sekunden). */
export const ready = async (page) => {
  await page.waitForSelector(".site-brand-version", { timeout: 120000 });
  // Die echte Akte startet jetzt leer. Bestehende Fachproben brauchen ausdrücklich
  // angelegte erfundene Fixtures, statt ungefragt erzeugter Nutzerdaten.
  if (!new URL(page.url()).searchParams.has("demo")) {
    // Seit 07.12.2026 nimmt die App Beispiele aus echten Akten heraus; die Fachproben brauchen sie trotzdem (Schalter „bleiben“).
    await page.evaluate(() => { try { localStorage.setItem("familienakte-probe-beispiele", "bleiben"); } catch { /* ohne Speicher */ } });
    await vaultFixture(page);
    const seeded = await page.evaluate(async () => {
      const f = window.__vaultFixture;
      return f.seedSampleFamily(await f.browserVault());
    });
    if (seeded) await page.reload({ waitUntil: "networkidle" });
  }
  if (new URL(page.url()).searchParams.get("demo") === "1") await page.waitForSelector('.sample-data-notice strong:has-text("Alle Daten")', { timeout: 120000 });
  else await page.waitForSelector('.footer-meta span:has-text("Alle Daten sind Beispieldaten")', { timeout: 120000 });
  // 2.28.75: Die Karten der Startseite sind ab Werk zu (Probe klappkarten.test.mjs). Die Fachproben arbeiten wie ein Nutzer,
  // der sie einmal aufgeklappt hat – der Zustand wird je Gerät gemerkt.
  if (!aufgeklapptLassen) await allesAufklappen(page);
};
/** Seit 07.12.2026 nehmen echte Akten Beispiele beim Laden einmal heraus (Merker je Akte): Schalter der Proben weg, neu laden, warten. */
export async function beispieleHeraus(page) {
  await page.evaluate(() => { try { localStorage.removeItem("familienakte-probe-beispiele"); localStorage.removeItem("familienakte-beispiele-heraus-v1"); } catch { /* ohne Speicher */ } });
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector(".site-brand-version");
  await page.waitForFunction(() => !/Alle Daten sind Beispieldaten/.test(document.querySelector(".footer-meta")?.textContent || "x"), null, { timeout: 60000 });
}
let aufgeklapptLassen = false;
/** Für Proben, die den Zustand „ab Werk zu“ prüfen. */
export function karten_ab_werk() { aufgeklapptLassen = true; }
export const KLAPP_IDS = ["erste-schritte", "eingang", "heute", "familie-stamm"];
export async function allesAufklappen(page) {
  await page.evaluate((ids) => {
    try { const alt = JSON.parse(localStorage.getItem("fa_klapp") || "{}"); localStorage.setItem("fa_klapp", JSON.stringify({ ...alt, ...Object.fromEntries(ids.map((id) => [id, true])) })); } catch { /* egal */ }
    ids.forEach((id) => window.dispatchEvent(new CustomEvent("familienakte:klapp", { detail: id })));
  }, KLAPP_IDS);
  await page.waitForTimeout(100);
};
/** Hauptmenü (Index 0 = Assistenz, 1 = Termine & Aufgaben … 8 = Hilfe) und Eintrag im Mega-Menü. */
export async function openMenu(page, navIndex, itemText) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator(".main-navigation .nav-cluster > button").nth(navIndex).click({ force: true });
  await page.locator(".mega-menu button", { hasText: itemText }).first().click();
  await page.waitForTimeout(400);
}
/** Fußzeilen-Verzeichnis („Cockpit“, „Dokumentenbibliothek“, „Eingang“, „Tresor & Backup“, „Hilfe“ …). */
// Wartet, bis das sanfte Rollen (go() rollt nach oben mit behavior: smooth) zur Ruhe gekommen ist – sonst meldet
// Playwright „Element is outside of the viewport“, wenn der Knopf während der Animation wegrutscht (Wackler in der CI).
export async function ruhig(page, maxMs = 2000) {
  await page.evaluate((max) => new Promise((resolve) => { const start = Date.now(); let last = window.scrollY; let still = 0; const tick = () => { if (window.scrollY === last) still += 1; else { still = 0; last = window.scrollY; } if (still >= 3 || Date.now() - start > max) return resolve(); setTimeout(tick, 60); }; tick(); }), maxMs);
}
export async function footer(page, text) {
  await ruhig(page);
  await page.locator(".footer-directory button", { hasText: text }).first().click();
  await page.waitForTimeout(400);
  await page.evaluate(() => window.scrollTo(0, 0));
}
/** Sammelt Konsolen-Fehler und Seitenfehler. */
export function collectErrors(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
  return errors;
}

/** Stufe B: „Backup erstellen“ öffnet erst die Wahl verschlüsselt/lesbar. Klickt den Knopf und wählt. */
export async function vollsicherungStarten(page, art = "lesbar", passwort = "") {
  await page.locator("button", { hasText: "Backup erstellen" }).click();
  const dialog = page.locator("[data-sicherung-anlegen]");
  await dialog.waitFor({ timeout: 10000 });
  await dialog.locator(`[data-sicherung-art="${art}"] input`).check();
  if (art === "verschluesselt") { await dialog.locator("[data-passwort]").fill(passwort); await dialog.locator("[data-passwort-wieder]").fill(passwort); }
  await dialog.locator("[data-sicherung-los]").click();
}

/** Knopf „Neu“: am Handy liegt er seit 2.28.68 hinter „‹“ in der Aufklappleiste (Platz für „Pseudo“). */
export async function neuKnopf(page) {
  const k = page.locator(".neu-knopf-schalter");
  if (!(await k.isVisible())) { const a = page.locator("[data-kopf-auf]"); if (await a.isVisible()) { await a.click(); await page.waitForTimeout(250); } }
  return k;
}

/** Gerätetest 02.12.2026 (Entwurf Punkt 4): das große KI-Fenster öffnet ✦ › „Kopieren und einfügen“ › „Großes Fenster“
 *  (bis dahin der Briefumschlag im Kopf, der jetzt ins Postfach führt). */
export async function grossesKiFenster(page) {
  await page.locator(".ki-fab").click();
  await page.locator('[data-ki-weg-knopf="kopieren"]').click();
  await page.locator("[data-ki-gross]").click();
}

/** Gerätetest 02.12.2026: „Sicherung einlesen“ fragt erst nach (Seiten-Dialog „Ja, fortfahren“), dann kommt die Ordnerwahl. */
export async function einlesenStarten(page) {
  await page.locator("[data-sicherung-einlesen-knopf]").click();
  const frage = page.locator(".page-dialog");
  await frage.waitFor({ timeout: 10000 });
  await frage.locator("button", { hasText: "Ja, fortfahren" }).click();
}
