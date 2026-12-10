// 2.28.115 Block G (Klaus 10.12.2026: zu viele Wörter rot unterstrichen): Messung vorher/nachher an erfundenen, absichtlich schlechten
// Scans (klein, unscharf, grauer Druck, Rauschen, starke JPEG-Kompression) – echte Texterkennung wie in der App. Ziel: unter 20 % der Wörter
// markiert; jede unsichere Angabe mit Ziffern (Datum, Betrag, Nummer) bleibt markiert. Gegenprobe: Filter aus → Anteil wie vorher.
// Stufe der Verschlechterung über UNSICHER_STUFE (Standard 1).
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const STUFE = Number(process.env.UNSICHER_STUFE || 1);

async function schlechterScan(page, seiten, stufe) {
  return page.evaluate(async ({ seiten, stufe }) => {
    if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const W = Math.round(1240 / (1 + 0.35 * stufe)), H = Math.round(W * 1754 / 1240);
    let z = 7; const zufall = () => ((z = (z * 16807) % 2147483647) / 2147483647); // fest, damit jeder Lauf gleich ist
    const doc = await window.PDFLib.PDFDocument.create();
    for (const s of seiten) {
      const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
      x.fillStyle = "#f4f2ea"; x.fillRect(0, 0, W, H);
      x.save(); x.translate(W / 2, H / 2); x.rotate(-0.006); x.translate(-W / 2, -H / 2); x.filter = `blur(${0.35 * stufe}px)`; x.fillStyle = `rgb(${60 + 25 * stufe},${60 + 25 * stufe},${60 + 25 * stufe})`;
      for (const zl of s.zeilen || []) { x.font = `${zl.gr && zl.gr > 1.9 ? "bold " : ""}${Math.round((zl.gr || 1.6) / 100 * W)}px Arial`; x.fillText(zl.text, zl.x / 100 * W, zl.y / 100 * H + 20); }
      x.restore();
      const img = x.getImageData(0, 0, W, H); const d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = (zufall() - 0.5) * 60 * stufe; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      x.putImageData(img, 0, 0);
      const jpg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", Math.max(0.3, 0.75 - 0.15 * stufe)));
      doc.addPage([595.28, 841.89]).drawImage(await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer())), { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
  }, { seiten, stufe });
}

async function messen(browser, filterAus) {
  const ctx = await browser.newContext(DESKTOP);
  await ctx.addInitScript((aus) => { window.__unsicherMessen = []; if (aus) window.__unsicherFilterAus = true; }, filterAus);
  const page = await ctx.newPage(); page.setDefaultTimeout(600000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  if (!await page.locator("[data-stapel-pruefen-start]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.click("[data-stapel-pruefen-start]");
  await page.setInputFiles("[data-stapel-datei]", [{ name: "Post schlecht gescannt.pdf", mimeType: "application/pdf", buffer: Buffer.from(await schlechterScan(page, stapel([0, 2, 5], {}).seiten, STUFE), "base64") }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-briefe]", { timeout: 600000 });
  const m = await page.evaluate(() => window.__unsicherMessen);
  const markiert = await page.locator("[data-leser-unsicher-zahl]").getAttribute("data-leser-unsicher-zahl").catch(() => "0");
  await ctx.close();
  if (process.env.UNSICHER_DUMP) (await import("node:fs")).writeFileSync(process.env.UNSICHER_DUMP + (filterAus ? ".aus" : "") + ".json", JSON.stringify({ m, errors }, null, 1));
  const woerter = m.length, vorher = m.filter((w) => w.vorher).length, nachher = m.filter((w) => w.nachher).length;
  const ziffern = m.filter((w) => w.vorher && /\p{N}/u.test(w.wort)), zifferBleibt = ziffern.every((w) => w.nachher);
  const weg = m.filter((w) => w.vorher && !w.nachher).map((w) => `${w.wort}(${Math.round(w.sicherheit)})`);
  return { woerter, vorher, nachher, anteilVorher: vorher / Math.max(1, woerter), anteilNachher: nachher / Math.max(1, woerter), ziffern: ziffern.length, zifferBleibt, markiert: Number(markiert), weg, errors };
}
const pz = (x) => `${(x * 100).toFixed(1)} %`;

try {
  let mit;
  await step(`Schlechter Scan (Stufe ${STUFE}): vorher viele Wörter markiert, nachher unter 20 %; der Leser zeigt die neue Zahl`, async () => {
    mit = await messen(browser, false);
    console.log(`   Wörter ${mit.woerter} · vorher ${mit.vorher} (${pz(mit.anteilVorher)}) · nachher ${mit.nachher} (${pz(mit.anteilNachher)}) · nicht mehr markiert: ${mit.weg.slice(0, 40).join(" ")}`);
    return soll(mit.woerter > 100 && mit.anteilVorher >= 0.2 && mit.anteilNachher < 0.2 && mit.markiert === mit.nachher, mit) && `${pz(mit.anteilVorher)} → ${pz(mit.anteilNachher)} (${mit.woerter} Wörter)`;
  });
  await step("Wichtige Angaben bleiben: jedes unsichere Wort mit Ziffern (Datum, Betrag, Nummer) ist nachher noch markiert", async () => soll(mit.zifferBleibt, mit) && `${mit.ziffern} unsichere Angaben mit Ziffern, alle markiert`);
  await step("Gegenprobe: Filter aus → derselbe Scan bleibt über 20 %", async () => {
    const aus = await messen(browser, true);
    return soll(aus.anteilNachher >= 0.2 && aus.nachher === aus.vorher, aus) && `${pz(aus.anteilNachher)} markiert`;
  });
  await step("Keine Seitenfehler", async () => { const e = (mit?.errors || []).filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Unsichere Wörter: Messung"));
