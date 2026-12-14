// Fotos „Feste Höhen und Maße“ (360×740 und 1280×800): node tests/ui/_fotos-feste-hoehen.mjs [zielordner]
import { startApp, launchBrowser, ready, zuSeite } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { mkdirSync } from "node:fs";
const ziel = process.argv[2] || "docs/vorschau/feste-hoehen"; mkdirSync(ziel, { recursive: true });
const app = await startApp(); const browser = await launchBrowser();
try {
  for (const [w, h] of [[360, 740], [1280, 800]]) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, locale: "de-DE", serviceWorkers: "block" });
    await context.addInitScript(windowStub);
    await context.addInitScript(() => { try { localStorage.setItem("probe-werkstand", "1"); } catch { /* egal */ } });
    const page = await context.newPage(); page.setDefaultTimeout(25000);
    await page.goto(app.base + "?demo=1", { waitUntil: "networkidle" }); await ready(page); await page.waitForTimeout(1000);
    const foto = async (n) => { await page.waitForTimeout(500); await page.screenshot({ path: `${ziel}/${n}-${w}.png` }); console.log("Foto", n, w); };
    await foto("start");
    await zuSeite(page, "documents"); await ready(page); await foto("bibliothek");
    await page.locator("[data-bibliothek-auge]").nth(1).click(); await page.locator(".library-aktionen").first().waitFor(); await page.locator(".library-aktionen").first().scrollIntoViewIfNeeded(); await foto("dokumentkarte");
    await zuSeite(page, "inbox"); await ready(page);
    await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([
      { name: "Notiz_Ahornweg.txt", mimeType: "text/plain", buffer: Buffer.from("Notiz Ahornweg (erfunden)") },
      { name: "Rechnung_Birkenhof.txt", mimeType: "text/plain", buffer: Buffer.from("Rechnung Birkenhof (erfunden) 12,50 EUR") }]);
    await page.locator(".intake-queue-item").nth(1).waitFor({ timeout: 30000 }); await page.waitForTimeout(9000); // Hinweiszeile geht nach 8 s von selbst
    await page.locator(".intake-queue").scrollIntoViewIfNeeded(); await page.evaluate(() => { const e = document.querySelector(".intake-queue"); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 70); }); await foto("eingang");
    await zuSeite(page, "cockpit"); await ready(page); await foto("vorgaenge");
    await zuSeite(page, "reminders"); await ready(page); await foto("kalender");
    await context.close();
  }
} finally { await browser.close(); await app.stop(); }
process.exit(0);
