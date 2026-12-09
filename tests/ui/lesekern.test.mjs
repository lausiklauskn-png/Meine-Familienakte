// Lesekern aus Workflow PDF Pro (public/lesekern/, Hauptsitzung 09.12.2026 für 2.28.112): vor jeder Texterkennung wird die Seite geputzt,
// gelesen mit „Schnell“ (Tesseract) oder „Genau“ (PaddleOCR). Einstellungen › Texterkennung, im Browser ab Werk „Schnell“.
// Probe: Stapel prüfen mit gescanntem Stapel (Bild-PDF) – Schnell: Seiten geputzt, Briefe richtig getrennt; Genau: PaddleOCR liest
// (oder Rückfall auf Tesseract mit Grund), Text gefunden. Gegenprobe: Putzen aus → nichts geputzt.
import { readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const src = readFileSync(new URL("./stapel-trennen.test.mjs", import.meta.url), "utf8");
const scanPdf = new Function(`return (${src.slice(src.indexOf("async function scanPdf"), src.indexOf("const datei =")).replace("async function scanPdf", "async function")})`)();
async function lesen(page, name, seiten, n) {
  if (!await page.locator("[data-stapel-pruefen-start]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.click("[data-stapel-pruefen-start]");
  await page.setInputFiles("[data-stapel-datei]", [{ name, mimeType: "application/pdf", buffer: Buffer.from(await scanPdf(page, seiten), "base64") }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector(`[data-stapel-briefe="${n}"]`, { timeout: 600000 });
}
const stand = (page) => page.evaluate(() => ({ ...(globalThis.__lesekern || {}) }));

try {
  const page = await (await browser.newContext(DESKTOP)).newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);

  await step("Einstellungen › Texterkennung: im Browser ab Werk „Schnell“, Wahl bleibt", async () => {
    await footer(page, "Einstellungen"); await page.waitForSelector("[data-texterkennung-karte]");
    const ab = await page.locator('[data-texterkennung="schnell"]').isChecked();
    await page.check('[data-texterkennung="genau"]'); const gemerkt = await page.evaluate(() => localStorage.getItem("familienakte-texterkennung-v1"));
    await page.check('[data-texterkennung="schnell"]');
    return soll(ab && gemerkt === "genau", { ab, gemerkt }) && "ab Werk Schnell, Genau gemerkt";
  });
  await step("Schnell: gescannter Stapel – jede Seite geputzt, 2 Briefe getrennt", async () => {
    await lesen(page, "Lesekern schnell.pdf", stapel([2, 0], { mitTrennblatt: false }).seiten, 2);
    const s = await stand(page);
    await page.click("[data-stapel-schliessen]");
    return soll(s.geputzt >= 3 && s.fassung >= 1 && !s.paddle, s) && `${s.geputzt} Seiten geputzt (Lesekern Fassung ${s.fassung})`;
  });
  await step("Genau: PaddleOCR liest (oder Rückfall auf Tesseract mit Grund); Suche findet „Finanzamt“", async () => {
    await page.evaluate(() => localStorage.setItem("familienakte-texterkennung-v1", "genau"));
    const vor = await stand(page); const t0 = Date.now();
    await lesen(page, "Lesekern genau.pdf", stapel([2]).seiten, 1);
    const s = await stand(page); const ms = Date.now() - t0;
    await page.fill("[data-leser-suche]", "Finanzamt"); await page.waitForTimeout(300);
    const t = Number(await page.locator("[data-leser-treffer]").getAttribute("data-leser-treffer"));
    await page.click("[data-stapel-schliessen]");
    const paddle = s.paddle - (vor.paddle || 0), ersatz = s.ersatz - (vor.ersatz || 0);
    return soll((paddle > 0 || ersatz > 0) && t >= 1, { paddle, ersatz, grund: s.ersatzGrund, t }) && `${paddle ? `PaddleOCR ${paddle} Seite(n)` : `Rückfall Tesseract (${s.ersatzGrund})`}, ${t} Treffer, ${Math.round(ms / 1000)} s`;
  });
  await step("Fast leere Seite („Milch, Brot, Tomaten“): geputzt kein Text → einmal ungeputzt gelesen, Suche findet „Tomaten“", async () => {
    const vor = (await stand(page)).ungeputzt || 0;
    await lesen(page, "Lesekern zettel.pdf", [{ zeilen: [{ text: "Milch", y: 8, x: 10, gr: 1.6 }, { text: "Brot", y: 11, x: 10, gr: 1.6 }, { text: "Tomaten", y: 14, x: 10, gr: 1.6 }] }], 1);
    await page.fill("[data-leser-suche]", "Tomaten"); await page.waitForTimeout(300);
    const t = Number(await page.locator("[data-leser-treffer]").getAttribute("data-leser-treffer"));
    const nach = (await stand(page)).ungeputzt || 0;
    await page.click("[data-stapel-schliessen]");
    return soll(t >= 1, { t, vor, nach }) && `Treffer ${t}, ungeputzt gelesen ${nach - vor}×`;
  });
  await step("Gegenprobe: Putzen aus → nichts geputzt", async () => {
    await page.evaluate(() => { localStorage.setItem("familienakte-texterkennung-v1", "schnell"); localStorage.setItem("familienakte-seite-putzen-v1", "aus"); });
    const vor = (await stand(page)).geputzt;
    await lesen(page, "Lesekern aus.pdf", stapel([0]).seiten, 1);
    const nach = (await stand(page)).geputzt;
    await page.evaluate(() => localStorage.removeItem("familienakte-seite-putzen-v1"));
    return soll(nach === vor, { vor, nach }) && `${vor} → ${nach}`;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Lesekern"));
