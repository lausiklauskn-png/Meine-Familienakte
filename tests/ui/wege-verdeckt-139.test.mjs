// 2.28.139 (HS5 23.12.2026, Datenschutz): aus der Akte geht weder Text unverdeckt noch ein Seitenbild an eine KI. „Mit Chrome übersetzen“, „Mit KI erkennen“
// und ChatGPT im Scanner gibt es nicht – im Rahmen und im eigenen Scanner der Akte; ein Riegel am Netz hält Bilder an KI-Anbieter auf. Daten erfunden.
//   GEGEN=1: Stand davor – ROT.
import path from "node:path"; import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, check, summary, collectErrors, ROOT } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
const GEGEN = process.env.GEGEN === "1", FOTO = process.env.FOTO === "1" && path.join(ROOT, "docs/vorschau/2.28.139"); if (FOTO) mkdirSync(FOTO, { recursive: true });
const { PDFDocument, StandardFonts } = (() => { const m = { exports: {} }; new Function("module", "exports", readFileSync("public/wfpdf/pdf-lib.min.js", "utf8"))(m, m.exports); return m.exports; })();
const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica); d.addPage([595, 842]).drawText("Antrag von Mara Testfeld", { x: 60, y: 760, size: 12, font: f });
const LZ = path.join(ROOT, "tests/testdateien/.laufzeit"); mkdirSync(LZ, { recursive: true }); const DATEI = path.join(LZ, "Antrag_Wege.pdf"); writeFileSync(DATEI, Buffer.from(await d.save()));
const app = await startApp(), browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" }); await ctx.addInitScript(windowStub); if (GEGEN) await ctx.addInitScript(() => { window.__wegeAlt = true; if (window === window.top) window.WFP = Object.defineProperty({}, "wegeAus", { get: () => undefined, set: () => {} }); });
  const page = await ctx.newPage(), errors = collectErrors(page), raus = []; page.setDefaultTimeout(GEGEN ? 6000 : 15000);
  await ctx.route(/^https:\/\/(?:api\.mistral\.ai|api\.anthropic\.com|chatgpt\.com)\//, async (route) => { raus.push(route.request().postData() || route.request().url()); await route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ choices: [{ message: { content: "OK" } }] }) }); });
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await footer(page, "Workflow PDF"); await page.locator('[data-wfpdf-bereit="1"]').waitFor();
  const r = page.frames().find((x) => x.url().includes("/apps/workflow-pdf/")); await r.locator("#inDatei").setInputFiles([DATEI]); await r.waitForFunction(() => window.__wfpdf.S.docs.length === 1);
  await r.evaluate(() => { const w = window.__wfpdf; w.EINST.anbieter = "mistral"; w.EINST.schluessel.mistral = "erfunden"; w.einstSpeichern(); });
  const zu = () => r.evaluate(() => { document.getElementById("modals").innerHTML = ""; }), sichtbar = (w) => r.locator(w).filter({ visible: true }).count();
  const foto = async (name, wo) => { if (!FOTO) return; for (const [w, h] of [[360, 740], [1280, 800]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500); if (wo) { await wo.evaluate((e) => e.scrollIntoView({ block: "center" })); await page.waitForTimeout(4000); } await page.screenshot({ path: `${FOTO}/${name}-${w}.png` }); } await page.setViewportSize(DESKTOP.viewport); };
  await step("Übersetzen: „Mit Chrome (Google)“ gibt es nicht, auch nicht auf Umwegen; Gerät und „Mit KI · verdeckt“ bleiben", async () => {
    await r.evaluate(() => window.__wfpdf.dlg.uebersetzenDialog([window.__wfpdf.S.docs[0].id], false)); await r.locator('.dlg [data-weg="ki"]').waitFor(); const n = { chrome: await sichtbar('[data-weg="chrome"], [data-tabreihe]'), ki: await sichtbar('[data-weg="ki"]'), geraet: await sichtbar('[data-weg="browser"]') };
    await foto("uebersetzen-wege", r.locator('.dlg [data-weg="ki"]'));
    await r.evaluate(() => { document.querySelector('.dlg [data-nach]').value = "en"; document.querySelector('.dlg [data-weg="chrome"]')?.click(); }); await page.waitForTimeout(600); const da = await sichtbar('.dlg [data-weg="ki"]'); await zu();
    return soll(!n.chrome && n.ki === 1 && n.geraet === 1 && da === 1, { ...n, da });
  });
  await step("Formularfelder erkennen: nur „Ohne Internet“, kein „Mit KI“; ein Tipp auf den versteckten Knopf schickt nichts", async () => {
    await r.evaluate(() => window.__wfpdf.dlg.erkennenDialog([window.__wfpdf.S.docs[0].id])); await r.locator(".dlg [data-off]").waitFor(); const n = { ki: await sichtbar(".dlg .wahl[data-ki]"), ohne: await sichtbar(".dlg [data-off]") }; await foto("felder-erkennen");
    await r.evaluate(() => document.querySelector(".dlg .wahl[data-ki]")?.click()); await page.waitForTimeout(800); const da = await sichtbar(".dlg [data-off]"); await zu(); return soll(!n.ki && n.ohne === 1 && da === 1 && !raus.length, { ...n, da, raus: raus.length });
  });
  await step("Eine Anfrage mit Seitenbild verlässt den Rahmen nicht (der Kern lehnt ab, und der Riegel der Akte hält sie am Netz auf), Text schon", async () => {
    raus.length = 0; const a = await r.evaluate(async () => { const c = { anbieter: "mistral", schluessel: "erfunden" }, bild = "data:image/jpeg;base64,/9j/4AAQ", E = window.WFP.Erkennung, ging = (p) => p.then(() => "ging hinaus", (e) => e.message);
      const netz = (inhalt) => ging(fetch("https://api.mistral.ai/v1/chat/completions", { method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: inhalt }] }) }));
      return { kern: [await ging(E.kiAnfrage(c, bild, "Felder?")), await ging(E.kiAnfrage({ ...c, anbieter: "anthropic" }, bild, "Felder?"))], netz: [await netz([{ type: "image_url", image_url: bild }]), await netz([{ type: "image", source: { media_type: "image/jpeg", data: "/9j/" } }])], text: await E.kiTest(c).then(() => "ok", (e) => e.message) }; });
    return soll(a.kern.every((x) => /ausgeschaltet/.test(x)) && a.netz.every((x) => /gehen aus der Akte nicht/.test(x)) && a.text === "ok" && raus.length === 1 && !/image/.test(raus[0]), { a, raus: raus.length });
  });
  // Scanner: eine Seite aufnehmen, die Gruppe „Filter/Text“ zeigt sonst „Mit ChatGPT übersetzen“
  const scannerPruefen = async (wo, name) => {
    await wo.evaluate(async () => { const c = document.createElement("canvas"); c.width = 600; c.height = 850; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 600, 850); g.fillStyle = "#000"; g.font = "28px sans-serif"; g.fillText("Antrag von Mara Testfeld", 60, 120); await window.WFP.Scanner.hinzu([new File([await new Promise((x) => c.toBlob(x, "image/png"))], "blatt.png", { type: "image/png" })]); });
    await wo.locator('.scan .scan-tabs [data-ansicht="ergebnis"]').click(); await wo.locator(".scan [data-ocr]").first().waitFor({ state: "attached" });
    await foto(name); const n = { knopf: await wo.locator("[data-bildki], [data-bildnach], [data-bildholen]").count(), text: await wo.locator(".scan").evaluate((e) => /ChatGPT/.test(e.innerText)), ocr: await wo.locator("[data-ocr], [data-kopie]").filter({ visible: true }).count() };
    return soll(!n.knopf && !n.text && n.ocr >= 1 && !raus.some((x) => /chatgpt/.test(x)), n);
  };
  await step("Scanner im Workflow PDF: kein ChatGPT, „Text erkennen“ bleibt", async () => { await r.evaluate(() => document.getElementById("btnScan").click()); await r.locator(".scan").waitFor(); return scannerPruefen(r, "scanner-ohne-chatgpt"); });
  await step("Scanner der Akte („Formular scannen“): ebenso", async () => { await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await footer(page, "Eingang"); await page.locator("[data-formular-scannen]").click(); await page.locator(".scan").waitFor(); return scannerPruefen(page, "scanner-akte-ohne-chatgpt"); });
  await step("Datenschutzseite des Klons, auch ohne vorher geöffnetes Workflow PDF: die ausgeschalteten Wege stehen nicht da, der KI-Weg mit eigenem Schlüssel schon", async () => {
    const c2 = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" }), q = await c2.newPage(); if (GEGEN) await c2.route(/impressum\.html/, async (route) => { const x = await route.fetch(); await route.fulfill({ response: x, body: (await x.text()).replace(/<script>window\.WFP=.*?<\/script>/, "") }); });
    await q.goto(app.base + "apps/workflow-pdf/impressum.html"); const t = await q.locator("body").innerText(); await c2.close(); return soll(!/ChatGPT|Mit Chrome übersetzen/.test(t) && /KI mit eigenem Schlüssel/.test(t), t.match(/.{30}(?:ChatGPT|Mit Chrome).{30}/g));
  });
  check(!errors.length, "keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Wege aus der Akte: nichts unverdeckt"));
