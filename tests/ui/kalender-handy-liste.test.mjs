// Brief 2026-12-08 Punkt 19 (Klaus: Knöpfe „Löschen · Abbrechen · Speichern“ im Termin-Fenster am Handy „immer noch“ zu groß) und
// Punkt 20 (Tablet: Tagesliste mit EINEM Eintrag rund 500 px hoch, Eintrag mittig im Leerraum – auch nach dem Kleinerziehen).
import { startApp, launchBrowser, HANDY, ready, step, summary, collectErrors, soll } from "./_harness.mjs";
const TABLET = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: "de-DE", hasTouch: true };
const app = await startApp();
const browser = await launchBrowser();
async function anlegen(page, kal, tag, titel) {
  await kal.locator(`[data-mk-tag="${tag}"]`).first().click();
  await kal.locator("[data-mk-neu]").click();
  await kal.locator("[data-mk-titel]").fill(titel);
  await kal.locator("[data-mk-speichern]").click();
  await kal.locator("[data-mk-eintrag]", { hasText: titel }).first().waitFor({ timeout: 8000 });
}
try {
  // ---------- Punkt 20: Tablet ----------
  const tablet = await browser.newContext(TABLET);
  const page = await tablet.newPage(); const errors = collectErrors(page);
  await page.clock.install({ time: new Date(2026, 11, 2, 10, 0) });
  await page.addInitScript(() => { try { localStorage.setItem("familienakte-kalender-liste-hoehe-v1", "500"); } catch { /* */ } });
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  if (!(await page.locator("[data-mein-kalender-knopf]").isVisible())) await page.locator("[data-kopf-auf]").click();
  await page.locator("[data-mein-kalender-knopf]").click();
  const kal = page.locator("[data-mein-kalender]"); await kal.waitFor();
  await anlegen(page, kal, "2026-12-17", "Einzeltermin Probe");
  await kal.locator('[data-mk-tag="2026-12-17"]').first().click(); await page.waitForTimeout(300);
  await step("20: Tag mit einem Eintrag – Liste so hoch wie die Zeile (gemerkte Höhe 500 px ist nur Obergrenze)", async () => {
    const r = await kal.locator(".mk-zeitraum").evaluate((ul) => ({ h: Math.round(ul.getBoundingClientRect().height), zeilen: ul.querySelectorAll(":scope > li").length, li: Math.round(ul.querySelector(":scope > li")?.getBoundingClientRect().height || 0) }));
    return soll(r.zeilen >= 1 && r.h <= r.zeilen * (r.li + 8) + 30 && r.li < 120, r);
  });
  await step("Tablet: keine Seitenfehler", async () => soll(!errors.filter((e) => !/Failed to load resource/.test(e)).length, errors));
  await tablet.close();

  // ---------- Punkt 19: Handy ----------
  const handy = await browser.newContext(HANDY);
  const p2 = await handy.newPage();
  await p2.clock.install({ time: new Date(2026, 11, 2, 10, 0) });
  await p2.goto(app.base, { waitUntil: "networkidle" }); await ready(p2);
  if (!(await p2.locator("[data-mein-kalender-knopf]").isVisible())) await p2.locator("[data-kopf-auf]").click();
  await p2.locator("[data-mein-kalender-knopf]").click();
  const k2 = p2.locator("[data-mein-kalender]"); await k2.waitFor();
  await anlegen(p2, k2, "2026-12-18", "Handy Probe");
  const zeile = k2.locator(".mk-zeitraum [data-mk-eintrag]", { hasText: "Handy Probe" }).first();
  if (await zeile.locator("[data-fz-griff]").isVisible()) await zeile.locator("[data-fz-griff]").click();
  await zeile.locator("[data-mk-aendern]").click();
  const dlg = p2.locator("[data-termin-bearbeiten]"); await dlg.waitFor();
  await step("19: Löschen · Abbrechen · Speichern flach in einer Reihe (je ≤ 40 px hoch)", async () => {
    const r = await dlg.locator(".modal-actions").evaluate((n) => [...n.children].map((b) => { const x = b.getBoundingClientRect(); return { t: b.textContent.trim().slice(0, 12), h: Math.round(x.height), y: Math.round(x.top), r: Math.round(x.right) }; }));
    const eineReihe = new Set(r.map((b) => b.y)).size === 1;
    return soll(r.length === 3 && eineReihe && r.every((b) => b.h <= 40 && b.r <= 390), r);
  });
  await handy.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Kalender: Handy-Knöpfe und Tagesliste"));
