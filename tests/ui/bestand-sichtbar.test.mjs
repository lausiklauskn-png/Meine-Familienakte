// „Bestand prüfen“: Die drei Schritte Quelle · Analyse · Archiv müssen ohne Expertenmodus sichtbar sein.
// Befund 2026-11-04: seit #11 (B2, 2026-10-28) lagen sie mit den Testwerkzeugen im versteckten Expertenbereich;
// die Seite zeigte in PWA, APK und Windows-App nur die Überschrift.
// 2.28.97 (Gerätetest 03.12. mittags, Punkt 11): „Bestand prüfen“ steht nur noch im Expertenmodus; Altbestand → Datei-Organizer.
import { startApp, launchBrowser, DESKTOP, ready, check, step, summary, footer, collectErrors } from "./_harness.mjs";
const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  const page = await context.newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  check(await page.evaluate(() => localStorage.getItem("familienakte-experte")) !== "1", "Ohne Expertenmodus gestartet");
  await step("Testwerkzeuge bleiben ohne Expertenmodus verborgen", async () => (await page.locator(".test-workspace-card").count()) === 0);
  await step("Ohne Expertenmodus kein „Bestand prüfen“ in Menü und Fuß", async () => (await page.locator(".footer-directory button, nav button", { hasText: "Bestand prüfen" }).count()) === 0);
  await step("Bestand prüfen (Expertenmodus) zeigt Quelle, Analyse und Archiv", async () => {
    await page.goto(app.base + "?experte=1", { waitUntil: "networkidle" }); await ready(page);
    await footer(page, "Bestand prüfen");
    const schritte = page.locator(".inventory-steps"); await schritte.waitFor({ timeout: 10000 });
    const t = await schritte.innerText();
    return ["1 · Quelle", "2 · Analyse", "3 · Archiv"].every((w) => t.toUpperCase().includes(w.toUpperCase())) ? t.split("\n")[0] : false;
  });
  check(errors.length === 0, "Keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Bestand prüfen sichtbar"));
