// Fotos für „Oberfläche 119“ (360×740 und 1280×800): node tests/ui/_fotos-119.mjs <zielordner> [nur]
import { startApp, launchBrowser, ready, zuSeite } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { mkdirSync } from "node:fs";
const ziel = process.argv[2] || "docs/vorschau/oberflaeche-119"; const nur = process.argv[3] || "";
mkdirSync(ziel, { recursive: true });
const app = await startApp(); const browser = await launchBrowser();
try {
  for (const [name, w, h] of [["360", 360, 740], ["1280", 1280, 800]]) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, locale: "de-DE", serviceWorkers: "block" });
    await context.addInitScript(windowStub);
    await context.addInitScript(() => { try { localStorage.setItem("probe-werkstand", "1"); } catch { /* egal */ } });
    const page = await context.newPage(); page.setDefaultTimeout(25000);
    await page.goto(app.base + "?demo=1", { waitUntil: "networkidle" }); await ready(page); await page.waitForTimeout(1200);
    const foto = async (n) => { if (nur && !n.includes(nur)) return; await page.waitForTimeout(400); await page.screenshot({ path: `${ziel}/${n}-${name}.png` }); console.log("Foto", n, name); };
    await foto("start");
    const pfeil = page.locator("[data-kopf-auf]").first();
    if (await pfeil.count()) { await pfeil.click().catch(() => {}); await foto("kopf-offen"); await pfeil.click().catch(() => {}); }
    await zuSeite(page, "einstellungen"); await ready(page); await foto("einstellungen");
    await page.locator("[data-texterkennung-karte]").scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, -120)); await foto("einstellungen-texterkennung");
    await zuSeite(page, "documents"); await ready(page); await foto("bibliothek");
    await page.locator("[data-bibliothek-alle], button:has-text('Alle ansehen')").first().click().catch(() => {}); await page.waitForTimeout(600);
    const alle = page.locator('[data-auswahl-leiste="Dokumente"] [data-auswahl-alle]');
    if (await alle.count()) { await alle.click(); await page.locator('[data-auswahl-leiste="Dokumente"]').scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, -80)); await foto("alle-haken"); await alle.click(); }
    await page.evaluate(() => window.scrollTo(0, 0)); await page.locator("[data-bibliothek-auge]").first().click().catch(() => {}); await page.waitForTimeout(500);
    await page.locator(".library-aktionen").first().scrollIntoViewIfNeeded().catch(() => {}); await foto("dokumentkarte");
    await zuSeite(page, "cockpit"); await ready(page); await foto("vorgaenge");
    await page.locator(".site-main button", { hasText: /Nebenkosten|Garantiefall|Teilzeit|Kita/ }).first().click().catch(() => {});
    await page.locator("[data-vorgang-werkzeuge]").waitFor({ timeout: 8000 }).catch(() => {}); await page.locator("[data-vorgang-werkzeuge]").scrollIntoViewIfNeeded().catch(() => {}); await page.evaluate(() => window.scrollBy(0, -160)); await foto("vorgang-offen");
    await zuSeite(page, "security"); await ready(page); const zeile = page.locator("[data-aktionszeile]", { hasText: "Backup erstellen" }).first(); await zeile.scrollIntoViewIfNeeded().catch(() => {}); await page.evaluate(() => window.scrollBy(0, -200)); await foto("tresor-backup");
    await context.close();
  }
} finally { await browser.close(); await app.stop(); }
process.exit(0);
