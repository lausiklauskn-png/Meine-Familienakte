// Fotos für „Paket 119“ (HS2 14.12.2026), je 360×740 und 1280×800, nach docs/vorschau/paket-119/:
// genau-schnell · knopfleiste (lange Liste, Leiste klebt unten) · korrekturfeld (schwebend am gelben Wort) · ablegen-grund (Einordnen, gesperrt mit Grund).
// „Text mit KI prüfen“ fotografiert tests/ui/stapel-trenn-ki.test.mjs (trenn-ki-*.png). Erfundene Briefe. Aufruf: node tools/paket-119-fotos.mjs
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { startApp, launchBrowser, ROOT, ready, footer } from "../tests/ui/_harness.mjs";
import { stapel } from "../tests/ui/_stapel-briefe.mjs";

const BILDER = path.join(ROOT, "docs/vorschau/paket-119"); mkdirSync(BILDER, { recursive: true });
const src = readFileSync(path.join(ROOT, "tests/ui/stapel-trennen.test.mjs"), "utf8");
const scanPdf = new Function(`return (${src.slice(src.indexOf("async function scanPdf"), src.indexOf("const datei =")).replace("async function scanPdf", "async function")})`)();
const textPdf = (page, n) => page.evaluate(async (n) => {
  if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
  const { PDFDocument, StandardFonts } = window.PDFLib; const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < n; i++) { const p = doc.addPage([595, 842]);
    [`Erfundene Firma ${i + 1} GmbH`, "Familie Probe", "Musterweg 3", "12345 Musterstadt", `Musterstadt, 0${(i % 9) + 1}.11.2026`, `Betreff: Ihre Rechnung Nr. ${4700 + i}`, "Sehr geehrte Familie Probe,", "anbei Ihre Rechnung.", "Mit freundlichen Grüßen", "", "", "", "", "", "", "", "", "", "", "", "Seite 1 von 1"]
      .forEach((t, j) => p.drawText(t, { x: 60, y: 780 - j * 26, size: 12, font })); }
  return Array.from(await doc.save());
}, n);
const oeffnen = async (page) => { if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang"); await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen"))); };
const schliessen = (page) => page.click("[data-stapel-schliessen]").catch(() => undefined);

const app = await startApp();
const browser = await launchBrowser();
try {
  for (const [name, vp] of [["1280", { width: 1280, height: 800 }], ["360", { width: 360, height: 740 }]]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, locale: "de-DE", hasTouch: vp.width < 600 });
    await ctx.addInitScript("globalThis.__unsicherUnter = 93; globalThis.__unsicherFilterAus = true;");
    // feste Höhen wie in #373 (Klaus 14.12.), bis sie auf main sind
    await ctx.addInitScript(() => document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = ":root{--knopf-hoehe:28px;--knopf-schrift:13px;--knopf-hoehe-haupt:32px;--feld-hoehe:28px;--such-hoehe:32px;--chip-hoehe:22px;--knopf-pad:0 10px}"; document.head.appendChild(st); }));
    const page = await ctx.newPage(); page.setDefaultTimeout(180000);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    // 1 Genau/Schnell im Fenster (Schritt Wählen, eine Datei gewählt)
    await oeffnen(page);
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Post November.pdf", mimeType: "application/pdf", buffer: Buffer.from(await textPdf(page, 12)) }]);
    await page.waitForSelector("[data-stapel-lesart]");
    await page.screenshot({ path: path.join(BILDER, `genau-schnell-${name}.png`) });
    // 2 Knopfleiste klebt unten bei langer Liste (12 Seiten, mitten im Leser)
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector("[data-stapel-briefe]");
    await page.locator("[data-stapel-seite='6']").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(BILDER, `knopfleiste-${name}.png`) });
    // 3 Einordnen: „Ablegen“ gesperrt (Kopie an, kein Ordner) mit Grund
    await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]');
    await page.waitForFunction(() => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length >= 2, null, { timeout: 180000 });
    await page.check("[data-stapel-kopie]").catch(() => undefined);
    await page.click("[data-stapel-alle-stimmen]").catch(() => undefined);
    await page.locator("[data-stapel-ablegen-grund]").scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(BILDER, `ablegen-grund-${name}.png`) });
    await schliessen(page);
    // 4 Korrekturfeld schwebt am gelben (unsicheren) Wort – gescanntes Blatt, echte Texterkennung
    await oeffnen(page);
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Scan Korrektur.pdf", mimeType: "application/pdf", buffer: Buffer.from(await scanPdf(page, stapel([0], { mitTrennblatt: false }).seiten), "base64") }]);
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector("[data-stapel-schritt=trennen] [data-leser-unsicher]", { timeout: 600000 });
    const marke = page.locator("[data-stapel-schritt=trennen] [data-leser-unsicher]").nth(4);
    await marke.scrollIntoViewIfNeeded(); await marke.click();
    await page.waitForSelector("[data-leser-wortfeld]");
    await page.screenshot({ path: path.join(BILDER, `korrekturfeld-${name}.png`) });
    await schliessen(page);
    await ctx.close();
    console.log(`Fotos ${name} fertig`);
  }
} finally { await browser.close(); await app.stop(); }
