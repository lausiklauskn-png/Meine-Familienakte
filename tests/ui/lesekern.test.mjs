// Lesekern aus Workflow PDF Pro (public/lesekern/, Hauptsitzung 09.12.2026 für 2.28.112): vor jeder Texterkennung wird die Seite geputzt,
// gelesen mit „Schnell“ (Tesseract) oder „Genau“ (PaddleOCR). Einstellungen › Texterkennung, im Browser ab Werk „Schnell“.
// Probe: Stapel prüfen mit gescanntem Stapel (Bild-PDF) – Schnell: Seiten geputzt, Briefe richtig getrennt; Genau: PaddleOCR liest
// (oder Rückfall auf Tesseract mit Grund), Text gefunden. Gegenprobe: Putzen aus → nichts geputzt. Rückfall „fast leere Seite
// geputzt ohne Text → ungeputzt“ prüft tests/ui/briefkopf-titel.test.mjs (Zettel „Milch, Brot, Tomaten“).
import { readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const src = readFileSync(new URL("./stapel-trennen.test.mjs", import.meta.url), "utf8");
const scanPdf = new Function(`return (${src.slice(src.indexOf("async function scanPdf"), src.indexOf("const datei =")).replace("async function scanPdf", "async function")})`)();
async function lesen(page, name, seiten, n, imFenster) {
  if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  if (imFenster) await imFenster();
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
  await step("Paket 119 (8): Fenster zeigt die Wahl der Einstellungen (Schnell) und folgt einem Wechsel dort, ohne Neuladen", async () => {
    await footer(page, "Eingang");
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    const ab = await page.locator('[data-stapel-lesart-wahl="schnell"]').isChecked();
    await page.evaluate(() => { localStorage.setItem("familienakte-texterkennung-v1", "genau"); dispatchEvent(new Event("familienakte:texterkennung")); });
    const gefolgt = await page.locator('[data-stapel-lesart-wahl="genau"]').isChecked();
    await page.evaluate(() => { localStorage.setItem("familienakte-texterkennung-v1", "schnell"); dispatchEvent(new Event("familienakte:texterkennung")); });
    const zurueck = await page.locator('[data-stapel-lesart-wahl="schnell"]').isChecked();
    await page.click("[data-stapel-schliessen]");
    return soll(ab && gefolgt && zurueck, { ab, gefolgt, zurueck }) && "Schnell → Genau → Schnell";
  });
  await step("Genau, im Fenster gewählt: PaddleOCR liest (oder Rückfall auf Tesseract mit Grund); Suche findet „Finanzamt“; Einstellungen zeigen Genau", async () => {
    const vor = await stand(page); const t0 = Date.now();
    await lesen(page, "Lesekern genau.pdf", stapel([2]).seiten, 1, () => page.check('[data-stapel-lesart-wahl="genau"]'));
    const gemerkt = await page.evaluate(() => localStorage.getItem("familienakte-texterkennung-v1"));
    soll(gemerkt === "genau", { gemerkt });
    const s = await stand(page); const ms = Date.now() - t0;
    await page.fill("[data-leser-suche]", "Finanzamt"); await page.waitForTimeout(300);
    const t = Number(await page.locator("[data-leser-treffer]").getAttribute("data-leser-treffer"));
    await page.click("[data-stapel-schliessen]");
    const paddle = s.paddle - (vor.paddle || 0), ersatz = s.ersatz - (vor.ersatz || 0);
    await footer(page, "Einstellungen"); await page.waitForSelector("[data-texterkennung-karte]");
    const karte = await page.locator('[data-texterkennung="genau"]').isChecked();
    return soll((paddle > 0 || ersatz > 0) && t >= 1 && karte, { paddle, ersatz, grund: s.ersatzGrund, t, karte }) && `Karte: Genau · ${paddle ? `PaddleOCR ${paddle} Seite(n)` : `Rückfall Tesseract (${s.ersatzGrund})`}, ${t} Treffer, ${Math.round(ms / 1000)} s`;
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
