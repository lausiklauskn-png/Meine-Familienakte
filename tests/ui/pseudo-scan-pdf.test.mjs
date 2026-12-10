// Klaus 10.12.2026 (Tablet, 2.28.114): ein gescannter Brief (PDF nur mit Seitenbild, z. B. ein Teil aus „Stapel prüfen“) ging über
// „An KI“ als rohe PDF-Bytes („%PDF-1.7 … stream …“) an die KI – die Texterkennung lief nicht, weil ein Notbehelf Zeichenfolgen aus der
// Datei las. Dazu: „Nur kopieren“ zeigte am Knopf nicht, dass kopiert wurde. Erfundener Brief, echte Texterkennung, kein Netz.
import { readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const src = readFileSync(new URL("./stapel-trennen.test.mjs", import.meta.url), "utf8");
const scanPdf = new Function(`return (${src.slice(src.indexOf("async function scanPdf"), src.indexOf("const datei =")).replace("async function scanPdf", "async function")})`)();

try {
  const context = await browser.newContext({ ...DESKTOP, permissions: ["clipboard-read", "clipboard-write"] });
  await context.addInitScript(() => { window.open = () => null; });
  const page = await context.newPage(); page.setDefaultTimeout(180000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const b64 = await scanPdf(page, stapel([0], {}).seiten);
  let kopie = "";
  await step("Gescannter Brief (nur Seitenbild) → Texterkennung; „Nur kopieren“ nimmt erkannten Text, keine PDF-Bytes", async () => {
    await page.locator("[data-pseudo-knopf]").dispatchEvent("click");
    await page.locator("[data-pseudo-fenster]").waitFor();
    await page.locator("[data-pseudo-datei]").setInputFiles({ name: "20261209-1349 – Brief 1 von 1.pdf", mimeType: "application/pdf", buffer: Buffer.from(b64, "base64") });
    await page.locator('[data-pseudo-stueck="D01"]').waitFor();
    if (process.env.ZEIGEN) { await page.waitForTimeout(3000); console.log(JSON.stringify(await page.evaluate(() => { const k = document.querySelector("[data-pseudo-kopieren]"); return { da: !!k, aus: k?.disabled, sichtbar: !!k?.offsetParent, d01: document.querySelector('[data-pseudo-stueck="D01"]')?.textContent, meldung: document.querySelector("[data-pseudo-fenster]")?.innerText.slice(0, 600) }; }))); }
    await page.locator("[data-pseudo-kopieren]").click({ timeout: 20000 });
    kopie = await page.evaluate(() => navigator.clipboard.readText());
    const d01 = kopie.slice(kopie.indexOf("=== D01"));
    const roh = /%PDF-|endstream|endobj|\/XObject|\/DCTDecode/.test(kopie);
    return soll(!roh && /Stadtwerke/.test(d01) && /Jahresabrechnung|Strom/.test(d01), { roh, d01: d01.slice(0, 300) }) && d01.replace(/\s+/g, " ").slice(0, 120);
  });
  await step("„Nur kopieren“ zeigt am Knopf „Kopiert“ und geht danach zurück", async () => {
    const k = page.locator("[data-pseudo-kopieren]");
    await k.click();
    const jetzt = await k.innerText(); const marke = await k.getAttribute("data-pseudo-kopieren");
    await page.waitForFunction(() => /Nur kopieren/.test(document.querySelector("[data-pseudo-kopieren]")?.textContent || ""), null, { timeout: 6000 });
    return soll(/Kopiert/.test(jetzt) && marke === "ja", { jetzt, marke }) && `${jetzt.trim()} → Nur kopieren`;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Pseudo-Fenster: gescanntes PDF und „Kopiert“"));
