// 2.28.115 Block E (Klaus 10.12.2026): „Dass die getrennten Briefe zuerst im Scan-Ordner landen, ist gewollt – von dort muss später alles
// wieder gehen: erneut öffnen, nachtrennen, einordnen (auch mit KI), teilen.“ Probe: „Nur lesbare Kopien“ nach „Scans“ (Brief 1 = zwei
// Briefe zusammen, Schnitt von Hand entfernt; Brief 2 mit eigenem Titel) → beide Kopien wieder in „Stapel prüfen“ → die zusammengelegte
// wird wieder getrennt vorgeschlagen, die andere bringt Titel/Absender mit, „✦ Mit KI bearbeiten“ steht bereit, „Teilen“ gibt die Datei weiter.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { directoryPickerStub } from "./_stubs.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
async function textPdf(page, seiten) {
  return page.evaluate(async (seiten) => {
    if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const { PDFDocument, StandardFonts } = window.PDFLib;
    const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
    const tb = await PDFDocument.load(new Uint8Array(await (await fetch(new URL("trennblatt-familienakte.pdf", document.baseURI))).arrayBuffer()));
    for (const s of seiten) {
      if (s.trennblatt) { const [p] = await doc.copyPages(tb, [0]); doc.addPage(p); continue; }
      const p = doc.addPage([595.28, 841.89]);
      for (const z of s.zeilen || []) { const gr = Math.round((z.gr || 1.6) / 100 * 595.28 * 0.75); p.drawText(z.text, { x: z.x / 100 * 595.28, y: 841.89 * (1 - z.y / 100) - gr, size: gr, font }); }
    }
    const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
  }, seiten);
}
const einordnenFertig = (page, n) => page.waitForFunction((n) => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length === n && ![...document.querySelectorAll("[data-stapel-termine]")].some((e) => e.dataset.stapelTermine === "liest"), n, { timeout: 300000 });

try {
  const ctx = await browser.newContext(DESKTOP); await ctx.addInitScript(directoryPickerStub);
  await ctx.addInitScript(() => { window.__geteilt = []; Object.defineProperty(navigator, "canShare", { value: () => true, configurable: true }); Object.defineProperty(navigator, "share", { value: async (d) => { for (const f of d.files || []) window.__geteilt.push({ name: f.name, size: f.size, type: f.type }); }, configurable: true }); });
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await footer(page, "Eingang");
  const eigenerTitel = "Grundsteuer 2027 von Hand";
  let kopien = [];
  await step("Erster Durchgang: 2 lesbare Kopien in „Scans“ (Brief 1 = zwei Briefe zusammen, Brief 2 mit eigenem Titel), nichts in die Akte", async () => {
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Post Scan.pdf", mimeType: "application/pdf", buffer: Buffer.from(await textPdf(page, stapel([0, 1, 4], {}).seiten), "base64") }]);
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-briefe="3"]', { timeout: 300000 });
    await page.locator('[data-schnitt]:not([data-schnitt-art="aus"])').first().click(); await page.waitForSelector('[data-stapel-briefe="2"]');
    await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]'); await einordnenFertig(page, 2);
    await page.locator('[data-stapel-karte="2"] [data-feld=titel]').fill(eigenerTitel);
    await page.click('[data-brief-stimmt="1"]'); await page.click('[data-brief-stimmt="2"]');
    await page.check("[data-stapel-ablage-kopien]");
    await page.evaluate(() => { window.__naechsterOrdner = "Scans"; });
    await page.click("[data-stapel-kopie-ordner]"); await page.waitForSelector("[data-stapel-kopie-ordnername]");
    await page.click("[data-stapel-ablegen]"); await page.waitForSelector("[data-stapel-ergebnis]", { timeout: 300000 });
    await page.click("[data-stapel-fertig]");
    kopien = await page.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("Scans"); const out = [];
      for await (const [name, h] of d.entries()) { const b = new Uint8Array(await (await h.getFile()).arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); out.push({ name, b64: btoa(s) }); }
      return out.sort((a, b) => a.name.localeCompare(b.name)); });
    return soll(kopien.length === 2, kopien.map((k) => k.name)) && kopien.map((k) => k.name).join(" · ");
  });
  await step("Wieder öffnen: beide Kopien aus „Scans“ in „Stapel prüfen“ – die zusammengelegte wird wieder in 2 Briefe getrennt vorgeschlagen (nachtrennen)", async () => {
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    await page.setInputFiles("[data-stapel-datei]", kopien.map((k) => ({ name: k.name, mimeType: "application/pdf", buffer: Buffer.from(k.b64, "base64") })));
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    const briefe = [];
    for (let i = 0; i < 2; i++) {
      await page.waitForSelector("[data-stapel-briefe]", { timeout: 300000 }); await page.waitForTimeout(300);
      briefe.push(Number(await page.locator("[data-stapel-briefe]").getAttribute("data-stapel-briefe")));
      await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
    }
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]');
    return soll(briefe.slice().sort().join() === "1,2", { briefe }) && `Stapel: ${briefe.join(" + ")} Briefe`;
  });
  await step("Einordnen: die wieder eingelesene Kopie bringt ihren bestätigten Titel mit (Metadaten der Kopie); „✦ Mit KI bearbeiten“ steht bereit", async () => {
    await einordnenFertig(page, 3);
    const titel = await page.$$eval("[data-stapel-karte] [data-feld=titel]", (l) => l.map((e) => e.value));
    const ki = await page.locator("[data-stapel-ki-bearbeiten]").count(); // P3: „✦ Mit KI bearbeiten“ (Sortieren im Menü)
    return soll(titel.includes(eigenerTitel) && ki === 1, { titel, ki }) && titel.join(" | ");
  });
  await step("„Teilen“ an der Karte gibt den Brief als PDF weiter (Name der lesbaren Kopie)", async () => {
    const nr = (await page.$$eval("[data-stapel-karte] [data-feld=titel]", (l) => l.map((e) => e.value))).indexOf(eigenerTitel) + 1;
    await page.click(`[data-stapel-teilen="${nr}"]`);
    await page.waitForFunction(() => window.__geteilt.length > 0, null, { timeout: 15000 });
    const g = await page.evaluate(() => window.__geteilt[0]); const h = await page.locator("[data-stapel-hinweis]").innerText().catch(() => "");
    return soll(/\.pdf$/.test(g.name) && /Grundsteuer/.test(g.name) && g.size > 500 && g.type === "application/pdf" && /Geteilt/.test(h), { g, h }) && `${g.name} (${g.size} Bytes)`;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel: aus dem Scan-Ordner weiter"));
