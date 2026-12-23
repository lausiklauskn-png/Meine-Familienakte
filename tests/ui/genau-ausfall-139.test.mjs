// 2.28.139: „Genau“ (PaddleOCR) hängt oder scheitert – jede Seite wartete neu bis zu 120 s. Nach einem Zeitablauf, einem Worker-Fehler oder zwei
// Fehlern hintereinander liest die Akte bis zum Neustart „Schnell“; die Wahl „Genau“ bleibt gespeichert, die Einstellungen sagen es. Der Leser ist
// hier gestellt, gelesen wird mit echtem Tesseract. GEGEN=1 (__genauAusfallAlt) = Stand davor: jede Seite versucht „Genau“ neu – ROT.
import { mkdirSync, readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const GEGEN = process.env.GEGEN === "1", bilder = new URL("../../docs/vorschau/2.28.139/", import.meta.url).pathname; mkdirSync(bilder, { recursive: true });
const app = await startApp(), browser = await launchBrowser();
const src = readFileSync(new URL("./stapel-trennen.test.mjs", import.meta.url), "utf8");
const scanPdf = new Function(`return (${src.slice(src.indexOf("async function scanPdf"), src.indexOf("const datei =")).replace("async function scanPdf", "async function")})`)();
/** Gestellter Leser: je Aufruf der nächste Grund, danach immer der letzte; „“ = gelesen (leere Seite). */
const leser = (gruende) => `window.__genauRufe = 0; window.WFPPaddleLeser = { FASSUNG: 1, letzte: () => null, mehrfaden: () => false, lesen: () => { const l = ${JSON.stringify(gruende)}, g = l[Math.min(window.__genauRufe++, l.length - 1)]; return g ? Promise.reject(new Error(g)) : Promise.resolve({ data: { text: "Finanzamt\\n", blocks: [], leser: "paddle" } }); } };`;
async function seite(gruende) {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" }); await ctx.addInitScript((g) => { localStorage.setItem("familienakte-texterkennung-v1", "genau"); if (g) window.__genauAusfallAlt = true; }, GEGEN);
  await ctx.route("**/lesekern/paddle-leser.js", (r) => r.fulfill({ contentType: "text/javascript", body: leser(gruende) }));
  const page = await ctx.newPage(), errors = collectErrors(page); page.setDefaultTimeout(120000); await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); return { ctx, page, errors };
}
async function lesen(page, name, briefe) {
  await footer(page, "Eingang"); await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  await page.setInputFiles("[data-stapel-datei]", [{ name, mimeType: "application/pdf", buffer: Buffer.from(await scanPdf(page, stapel(briefe, { mitTrennblatt: false }).seiten), "base64") }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]'); await page.waitForSelector("[data-stapel-briefe]", { timeout: 300000 });
  await page.fill("[data-leser-suche]", "Finanzamt"); await page.waitForTimeout(300); const treffer = Number(await page.locator("[data-leser-treffer]").getAttribute("data-leser-treffer")); await page.click("[data-stapel-schliessen]");
  return page.evaluate((treffer) => ({ rufe: window.__genauRufe, seiten: globalThis.__lesekern.geputzt, treffer }), treffer);
}
try {
  for (const [name, gruende, rufe] of [["Zeit abgelaufen: ein Versuch genügt", ["PaddleOCR: Zeit abgelaufen (120 s)"], 1], ["Worker-Fehler: ein Versuch genügt", ["PaddleOCR: Worker-Fehler"], 1], ["anderer Fehler: erst nach zwei hintereinander", ["Modell fehlt"], 2]])
    await step(`„Genau“ fällt aus – ${name}, alle Seiten sind trotzdem gelesen`, async () => {
      const { ctx, page } = await seite(gruende), s = await lesen(page, "Ausfall.pdf", [2, 0]); await ctx.close();
      return soll(s.rufe === rufe && s.seiten >= 3 && s.treffer >= 1, s);
    });
  await step("Ein einzelner Fehler zwischen gelesenen Seiten schaltet nichts um", async () => {
    const { ctx, page } = await seite(["Modell fehlt", "", "Modell fehlt", ""]), s = await lesen(page, "Einzeln.pdf", [2, 0]); await footer(page, "Einstellungen"); const hinweis = await page.locator("[data-genau-ausfall]").count(); await ctx.close();
    return soll(s.rufe === s.seiten && s.seiten >= 3 && !hinweis, { s, hinweis });
  });
  await step("Einstellungen: Hinweis steht da, die Wahl bleibt „Genau“, nach dem Neustart ist der Hinweis weg", async () => {
    const { ctx, page, errors } = await seite(["PaddleOCR: Zeit abgelaufen (120 s)"]); await lesen(page, "Hinweis.pdf", [0]); await footer(page, "Einstellungen"); const h = page.locator("[data-genau-ausfall]"); await h.waitFor({ timeout: 8000 });
    const wahl = await page.locator('[data-texterkennung="genau"]').isChecked(), maße = [];
    for (const [b, ho] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: b, height: ho }); await page.waitForTimeout(500); await h.scrollIntoViewIfNeeded(); maße.push(await h.evaluate((e) => e.getBoundingClientRect().right <= innerWidth && document.documentElement.scrollWidth <= innerWidth)); await page.screenshot({ path: `${bilder}genau-ausfall-${b}.png` }); }
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await page.setViewportSize(DESKTOP.viewport); await footer(page, "Einstellungen"); await page.locator("[data-texterkennung-karte]").waitFor(); const danach = await h.count(), gemerkt = await page.evaluate(() => localStorage.getItem("familienakte-texterkennung-v1")); await ctx.close();
    const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(wahl && maße.every(Boolean) && !danach && gemerkt === "genau" && !e.length, { wahl, maße, danach, gemerkt, e });
  });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("„Genau“ fällt aus (2.28.139)"));
