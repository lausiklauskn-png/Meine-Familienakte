// Gesamthöhe (Unterkante des Inhalts `.site-main`) der Seiten Start, Bibliothek und Eingang bei 360×740 (Beispielfamilie, Werkstand): „Der gewonnene Platz rückt auf“
// (Klaus 14.12.2026 über HS2). Als Baustein für die Probe `feste-hoehen` und zum Nachmessen eines anderen Stands:
//   node tests/ui/_seitenhoehe.mjs        (druckt die drei Höhen als JSON)
import { startApp, launchBrowser, ready, zuSeite } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { fileURLToPath } from "node:url";

export async function seitenHoehen(browser, base) {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: "de-DE", serviceWorkers: "block" });
  await context.addInitScript(windowStub);
  await context.addInitScript(() => { try { localStorage.setItem("probe-werkstand", "1"); } catch { /* egal */ } });
  const page = await context.newPage(); page.setDefaultTimeout(25000);
  await page.goto(base + "?demo=1", { waitUntil: "networkidle" }); await ready(page);
  // Hinweiszeilen gehen nach 8 s von selbst – erst danach messen, sonst zählt ihre Höhe mit.
  const hoehe = async () => { await page.waitForFunction(() => !document.querySelector(".global-activity-row"), null, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(400); return page.evaluate(() => Math.round((document.querySelector(".site-main") || document.body).getBoundingClientRect().bottom + scrollY)); };
  const r = {};
  r.start = await hoehe();
  await zuSeite(page, "documents"); await ready(page); r.bibliothek = await hoehe();
  await zuSeite(page, "inbox"); await ready(page); r.eingang = await hoehe();
  await context.close();
  return r;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const app = await startApp(), browser = await launchBrowser();
  try { console.log(JSON.stringify(await seitenHoehen(browser, app.base))); } finally { await browser.close(); await app.stop(); }
  process.exit(0);
}
