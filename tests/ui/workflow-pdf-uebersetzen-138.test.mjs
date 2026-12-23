// 2.28.138 (HS5 23.12.2026, Datenschutz): „Mit KI übersetzen“ im eingebetteten Workflow PDF. Jede Anfrage an den Anbieter wird abgefangen und angesehen:
// hinaus geht nur verdeckter Text, im übersetzten PDF stehen die echten Angaben. Ohne erreichbare Maske geht nichts hinaus. Alle Angaben erfunden.
//   GEGEN=1: Stand davor (keine Maske am Kern) – ROT, der Name steht in der Anfrage.
import path from "node:path"; import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, check, summary, collectErrors, ROOT } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
const { PDFDocument, StandardFonts } = (() => { const m = { exports: {} }; new Function("module", "exports", readFileSync("public/wfpdf/pdf-lib.min.js", "utf8"))(m, m.exports); return m.exports; })();
const GEGEN = process.env.GEGEN === "1", FOTO = process.env.FOTO === "1" && path.join(ROOT, "docs/vorschau/2.28.138"); if (FOTO) mkdirSync(FOTO, { recursive: true });
const pdf = async (seiten) => { const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica); for (const z of seiten) { const p = d.addPage([595, 842]); z.forEach((t, i) => p.drawText(t, { x: 60, y: 760 - i * 60, size: 12, font: f })); } return Buffer.from(await d.save()); };
const LZ = path.join(ROOT, "tests/testdateien/.laufzeit"); mkdirSync(LZ, { recursive: true }); const DATEI = path.join(LZ, "Brief_Uebersetzen.pdf");
// Seite 2 nennt nur den Nachnamen und die nackte Nummer – erst der Zusammenhang von Seite 1 sagt, was das ist
writeFileSync(DATEI, await pdf([["Sehr geehrte Frau Mara Testfeld,", "Ihre Kundennummer 4711998877 bleibt gleich.", "Bitte zahlen Sie 84,20 EUR bis zum 15.01.2027."], ["Testfeld", "4711998877", "Der Vertrag wird weiter jedes Jahr geprüft."]]));
const KLAR = /Mara|Testfeld|4711998877/, app = await startApp(), browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" }); await ctx.addInitScript(windowStub); if (GEGEN) await ctx.addInitScript(() => { window.__kiMaskeAlt = true; });
  const page = await ctx.newPage(), errors = collectErrors(page), raus = []; page.setDefaultTimeout(GEGEN ? 8000 : 20000);
  await ctx.route(/^https:\/\/api\.mistral\.ai\//, async (route) => { const roh = route.request().postData() || "{}", b = JSON.parse(roh); raus.push(roh);
    await route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ choices: [{ message: { content: JSON.stringify({ t: JSON.parse(b.messages[1].content).t.map((x) => `[en] ${x}`) }) }, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1 } }) }); });
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await footer(page, "Workflow PDF"); await page.locator('[data-wfpdf-bereit="1"]').waitFor();
  const r = page.frames().find((f) => f.url().includes("/apps/workflow-pdf/")); await r.locator("#inDatei").setInputFiles([DATEI]); await r.waitForFunction(() => window.__wfpdf.S.docs.length === 1);
  await r.evaluate(() => { const w = window.__wfpdf; w.EINST.anbieter = "mistral"; w.EINST.schluessel.mistral = "erfunden"; w.EINST.ueRueck = false; w.einstSpeichern(); });
  const auf = async (von = "de", nach = "en") => { await r.evaluate(() => window.__wfpdf.dlg.uebersetzenDialog([window.__wfpdf.S.docs[0].id], false)); const k = r.locator('.dlg [data-weg="ki"]'); await k.waitFor(); await r.locator(".dlg [data-von]").selectOption(von); await r.locator(".dlg [data-nach]").selectOption(nach); return k; };
  const titel = async (re) => r.waitForFunction((x) => [...document.querySelectorAll(".dlg h2")].some((h) => new RegExp(x).test(h.textContent)), re);
  await step("Der Knopf sagt „verdeckt“; bis zum Ja geht nichts hinaus", async () => {
    const k = await auf(), t = await k.innerText(); if (FOTO) for (const [w, h] of [[360, 740], [1280, 800]]) { await page.setViewportSize({ width: w, height: h }); await k.evaluate((e) => e.scrollIntoView({ block: "center" })); await page.waitForTimeout(6000); await page.screenshot({ path: `${FOTO}/uebersetzen-verdeckt-${w}.png` }); }
    await page.setViewportSize(DESKTOP.viewport); await k.click(); await titel("^Text (verdeckt|ohne Maske) an die KI senden|Text ohne Maske"); return soll(/· verdeckt/.test(t) && !raus.length, { t, raus: raus.length });
  });
  await step("In keiner Anfrage steht Name oder Nummer, auch nicht auf Seite 2, wo sie allein stehen; Betrag und Datum bleiben", async () => {
    await r.locator(".dlg [data-j]").click(); await titel("Übersetzung fertig"); const alles = raus.join("\n");
    return soll(raus.length > 0 && !KLAR.test(alles) && /⟦NAME-\d+⟧/.test(alles) && alles.includes("84,20 EUR"), alles.slice(0, 600));
  });
  await step("Im übersetzten PDF stehen die echten Angaben, kein Platzhalter; das Original ist unverändert", async () => {
    const t = await r.evaluate(async () => { const d = window.__wfpdf.S.docs.find((x) => x.uebersetzung), p = await window.pdfjsLib.getDocument({ data: (await window.WFP.DB.getFile(d.id)).slice() }).promise, aus = []; for (let i = 1; i <= p.numPages; i++) aus.push((await (await p.getPage(i)).getTextContent()).items.map((x) => x.str).join(" ")); return aus.join(" | "); });
    return soll(/Mara Testfeld/.test(t) && /4711998877/.test(t) && !t.includes("⟦"), t);
  });
  await step("Ist die Maske der Akte nicht erreichbar, geht nichts hinaus, und die Meldung nennt keinen Inhalt", async () => {
    await r.evaluate(() => { document.getElementById("modals").innerHTML = ""; window.parent.FamilienakteUebersetzen = undefined; }); raus.length = 0; await (await auf()).click(); await r.waitForFunction(() => /nicht erreichbar/.test(document.body.innerText)); const t = await r.evaluate(() => document.body.innerText.match(/[^\n]*nicht erreichbar[^\n]*/)[0]);
    return soll(!raus.length && !KLAR.test(t), { raus: raus.length, t });
  });
  await step("Die Maske am Kern lässt sich nicht ersetzen", async () => soll(await r.evaluate(() => { const m = window.WFP.kiMaske; try { window.WFP.kiMaske = null; } catch { /* streng */ } return !!m && window.WFP.kiMaske === m && window.WFP.kiMaskePflicht === true; }), "ersetzt"));
  await step("Lädt die Brücke nicht oder bricht sie ab, startet Workflow PDF gar nicht erst", async () => {
    const p2 = await ctx.newPage(), aus = {}; for (const [wie, antwort] of [["fehlt", { status: 404, body: "" }], ["bricht ab", { status: 200, contentType: "text/javascript", body: "throw new Error('erfunden')" }]]) {
      await p2.route(/fa-wfpdf-bruecke\.js/, (x) => x.fulfill(antwort)); await p2.goto(`${app.base}apps/workflow-pdf/index.html`, { waitUntil: "commit" }); await p2.waitForTimeout(2500);
      aus[wie] = await p2.evaluate(() => ({ kern: !!window.__wfpdf || !!window.WFP, text: document.documentElement.textContent.slice(0, 60) })); await p2.unroute(/fa-wfpdf-bruecke\.js/); }
    await p2.close(); return soll(Object.values(aus).every((x) => !x.kern && /nicht sicher starten/.test(x.text)), aus);
  });
  check(!errors.length, "keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Workflow PDF: Übersetzen verdeckt"));
