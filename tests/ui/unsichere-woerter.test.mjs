// Unsichere Wörter im PDF-Leser (Klaus 09.12.2026 über die Hauptsitzung): Stellen, an denen die Texterkennung unsicher ist, dezent gelb unterstreichen;
// Tipp → Feld mit dem Wort, ändern + „Stimmt“ (✓) oder „×“; oben „n unsichere Wörter“ mit „nächstes“ und „Alle als richtig“. Korrekturen gehen in den
// gespeicherten Text (Suche, Textschicht der lesbaren Kopie); das Seitenbild bleibt. Die Probe hebt die Grenze an (`__unsicherUnter`), damit es auf
// den sauberen Probe-Scans sicher unsichere Wörter gibt. Gegenproben: „×“ ändert nichts; ohne Korrektur findet die Suche das neue Wort nicht.
import { readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { directoryPickerStub } from "./_stubs.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const src = readFileSync(new URL("./stapel-trennen.test.mjs", import.meta.url), "utf8");
const scanPdf = new Function(`return (${src.slice(src.indexOf("async function scanPdf"), src.indexOf("const datei =")).replace("async function scanPdf", "async function")})`)();
const zahl = (page) => page.locator("[data-leser-unsicher-zahl]").getAttribute("data-leser-unsicher-zahl", { timeout: 3000 }).then(Number).catch(() => 0);

try {
  const ctx = await browser.newContext(DESKTOP); await ctx.addInitScript(directoryPickerStub); await ctx.addInitScript("globalThis.__unsicherUnter = 93;");
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  if (!await page.locator("[data-stapel-pruefen-start]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.click("[data-stapel-pruefen-start]");
  await page.setInputFiles("[data-stapel-datei]", [{ name: "Scan unsicher.pdf", mimeType: "application/pdf", buffer: Buffer.from(await scanPdf(page, stapel([2]).seiten), "base64") }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-art]", { timeout: 300000 });

  let n0 = 0;
  await step("Unsichere Wörter gelb unterstrichen, Zähler oben", async () => {
    n0 = await zahl(page); const marken = await page.locator("[data-leser-unsicher]").count();
    return soll(n0 > 2 && marken === n0, { n0, marken }) && `${n0} unsichere Wörter`;
  });
  await step("Gegenprobe: „×“ schließt ohne Änderung", async () => {
    await page.click("[data-leser-unsicher-naechstes]"); await page.waitForSelector("[data-leser-wortfeld]");
    await page.click("[data-leser-wort-zu]");
    return soll(await zahl(page) === n0 && !await page.locator("[data-leser-wortfeld]").count(), await zahl(page)) && `bleibt ${n0}`;
  });
  await step("Gegenprobe Suche: „Quittenmus“ gibt es vor der Korrektur nicht", async () => {
    await page.fill("[data-leser-suche]", "Quittenmus"); await page.waitForSelector('[data-leser-treffer="0"]'); await page.fill("[data-leser-suche]", "");
    return "0 Treffer";
  });
  await step("Wort ändern + ✓: Markierung weg, die Suche findet das neue Wort", async () => {
    await page.click("[data-leser-unsicher-naechstes]"); const alt = await page.locator("[data-leser-wort]").inputValue();
    await page.fill("[data-leser-wort]", "Quittenmus"); await page.click("[data-leser-wort-stimmt]");
    const n1 = await zahl(page);
    await page.fill("[data-leser-suche]", "Quittenmus"); await page.waitForSelector('[data-leser-treffer="1"]', { timeout: 5000 }).catch(() => undefined);
    const t = await page.locator("[data-leser-treffer]").getAttribute("data-leser-treffer"); await page.fill("[data-leser-suche]", "");
    return soll(n1 === n0 - 1 && t === "1", { alt, n1, t }) && `„${alt}“ → „Quittenmus“, ${n1} übrig, Suche 1 Treffer`;
  });
  await step("„Stimmt“ ohne Änderung: Markierung weg, Text gleich; „Alle als richtig“ leert die Liste", async () => {
    await page.click("[data-leser-unsicher-naechstes]"); await page.click("[data-leser-wort-stimmt]");
    const n2 = await zahl(page);
    await page.click("[data-leser-alle-richtig]"); const n3 = await zahl(page); const zeile = await page.locator("[data-leser-unsicher-zeile]").count();
    return soll(n2 === n0 - 2 && n3 === 0 && zeile === 0, { n2, n3, zeile }) && `${n2} → Alle als richtig → 0`;
  });
  await step("Korrektur steht im abgelegten Text: lesbare Kopie (Textschicht) enthält „Quittenmus“", async () => {
    await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]', { timeout: 120000 });
    await page.waitForFunction(() => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length === 1 && ![...document.querySelectorAll("[data-stapel-termine]")].some((e) => e.dataset.stapelTermine === "liest"), null, { timeout: 600000, polling: 1000 });
    await page.check("[data-stapel-kopie]"); await page.evaluate(() => { window.__naechsterOrdner = "Korrektur-Probe"; }); await page.click("[data-stapel-kopie-ordner]"); await page.waitForSelector("[data-stapel-kopie-ordnername]");
    await page.click("[data-stapel-alle-stimmen]"); await page.click("[data-stapel-ablegen]"); await page.waitForSelector("[data-stapel-kopien]", { timeout: 300000 });
    const text = await page.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("Korrektur-Probe"); let t = ""; for await (const [, h] of d.entries()) { const b = new Uint8Array(await (await h.getFile()).arrayBuffer()); const doc = await window.pdfjsLib.getDocument({ data: b }).promise; for (let i = 1; i <= doc.numPages; i++) t += (await (await doc.getPage(i)).getTextContent()).items.map((x) => x.str).join(" "); } return t; });
    return soll(/Quittenmus/.test(text), text.slice(0, 200)) && "Quittenmus in der Textschicht";
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Unsichere Wörter"));
