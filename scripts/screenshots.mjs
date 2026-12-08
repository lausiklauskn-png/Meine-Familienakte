// Erstellt Screenshots der App mit Beispieldaten unter docs/screenshots/.
// Voraussetzung: laufende App (npm run dev) und installiertes Playwright mit Chromium.
// Aufruf: node scripts/screenshots.mjs [http://127.0.0.1:5173/]
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { menuEintrag } from "../tests/ui/_harness.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const demoUrl = new URL(process.argv[2] || "http://127.0.0.1:5173/");
demoUrl.searchParams.set("demo", "1");
const base = demoUrl.href;
const out = new URL("../docs/screenshots/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const ready = (page) => page.waitForSelector('.sample-data-notice strong:has-text("Alle Daten")', { timeout: 120000 });
// Plan HS 07.12.2026 (S1): kein Fuß, kein Menü „Assistenz“ – Einträge werden am Namen in der Menüleiste gesucht.
async function openMenu(page, _navIndex, itemText) { await menuEintrag(page, itemText); await page.waitForTimeout(500); }
async function footer(page, text) { await menuEintrag(page, text); await page.waitForTimeout(500); }

// Seitenausschnitt bis 1700 px Höhe: Kopfbereich plus Inhalt der jeweiligen Seite.
async function shot(page, path) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.screenshot({ path, fullPage: true, clip: { x: 0, y: 0, width: 1440, height: Math.min(1700, height) } });
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const desktop = await (await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 })).newPage();
await desktop.goto(base, { waitUntil: "networkidle" });
await ready(desktop);
await desktop.waitForTimeout(800);
await desktop.screenshot({ path: `${out}01-startseite.png`, fullPage: true });
await footer(desktop, "Cockpit");
await shot(desktop, `${out}02-cockpit.png`);
await footer(desktop, "Dokumentenbibliothek");
await shot(desktop, `${out}03-dokumentenbibliothek.png`);
await footer(desktop, "Fristen und Aufgaben");
await shot(desktop, `${out}04-fristen-und-aufgaben.png`);
await footer(desktop, "Tagebuch");
await shot(desktop, `${out}05-tagebuch.png`);
await openMenu(desktop, 0, "Anfragen & Antworten");
await shot(desktop, `${out}07-korrespondenz.png`);
await footer(desktop, "Eingang");
await shot(desktop, `${out}08-dokumenteneingang.png`);
await footer(desktop, "Tresor & Backup");
await shot(desktop, `${out}09-datentresor-sicherheit.png`);
await footer(desktop, "Hilfe");
await shot(desktop, `${out}10-hilfe.png`);

const mobile = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
await mobile.goto(base, { waitUntil: "networkidle" });
await ready(mobile);
await mobile.waitForTimeout(800);
await mobile.screenshot({ path: `${out}11-handy-startseite.png` });
await browser.close();
console.log(`Screenshots gespeichert in ${out}`);
