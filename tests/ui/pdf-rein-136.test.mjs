// 2.28.136 (Datenschutz): eine PDF, die von früher noch eine gelöschte Seite in sich trägt, geht aus der Akte nur bereinigt hinaus; in der
// Akte bleibt sie Byte für Byte. Und in beiden Rahmen (Workflow PDF, Datei-Organizer) schreibt pdf-lib ohne Reste. Alles erfunden.
// Regel 2.28.138: in der Akte wird nie eine Datei umgeschrieben; bleibt ein Rest, fragt die Akte vor dem Weitergeben.
// Gegenprobe: GEGEN=1 = Stand bis 2.28.135 (`__pdfReinAlt`), dann rot.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, fail, summary, collectErrors, menuEintrag } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";

const GEGEN = process.env.GEGEN === "1", WORT = "ZEBRAKUCHEN";
// PDF mit zwei Seiten, die zweite aus dem Verzeichnis genommen – ihr Text bleibt ohne Bereinigung in der Datei.
const mitRest = async (wort, ersteller) => { const L = window.PDFLib, d = await L.PDFDocument.create(), a = d.addPage([300, 300]), b = d.addPage([300, 300]); a.drawText("APFELSAFT", { x: 20, y: 250 }); b.drawText(wort, { x: 20, y: 250 }); if (ersteller) d.setCreator(ersteller); await d.flush(); d.removePage(1); return new Uint8Array(await d.save({ useObjectStreams: false })); };
const steht = async ({ b64, wort }) => {
  const u = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), roh = new TextDecoder("latin1").decode(u); let t = roh;
  for (const m of roh.matchAll(/stream\r?\n/g)) { const i = m.index + m[0].length; let e = roh.indexOf("endstream", i); if (e < 0) continue; while (/[\r\n]/.test(roh[e - 1])) e--; try { t += new TextDecoder("latin1").decode(await new Response(new Blob([u.slice(i, e)]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer()); } catch { /* nicht gepackt */ } }
  const hex = [...wort].map((c) => c.charCodeAt(0).toString(16)).join("").toUpperCase(); return { rest: t.includes(wort) || t.toUpperCase().includes(hex), seiten: (await window.PDFLib.PDFDocument.load(u)).getPageCount(), bytes: u.length };
};
const alsB64 = (u) => { let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await context.addInitScript(capacitorStub);
  if (GEGEN) await context.addInitScript(() => { window.__pdfReinAlt = true; });
  const page = await context.newPage(); page.setDefaultTimeout(30000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const lib = (ziel, src) => ziel.evaluate((u) => new Promise((ok, nein) => { if (window.PDFLib) return ok(); const s = document.createElement("script"); s.src = new URL(u, document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); }), src);
  await lib(page, "wfpdf/pdf-lib.min.js");
  const alt = await page.evaluate(`(${mitRest})("${WORT}").then(${alsB64})`);
  const id = await page.evaluate(async (b64) => { const f = window.__vaultFixture; await f.saveLocalDocument(await f.browserVault(), new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], "Mietvertrag-Probe.pdf", { type: "application/pdf" }), { category: "Wohnen", documentDate: "2026-03-02", notes: null }); return (await f.readLocalVaultData(await f.browserVault())).documents.find((d) => d.originalName === "Mietvertrag-Probe.pdf").id; }, alt);
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);

  await step("Teilen aus der Akte: die geteilte Datei trägt die gelöschte Seite nicht mehr, in der Akte bleibt die Datei Byte für Byte", async () => {
    await footer(page, "Dokumentenbibliothek");
    await page.locator("button", { hasText: "Alle ansehen" }).first().click();
    const zeile = page.locator(`[data-bibliothek-zeile="${id}"]`).first(); await zeile.waitFor(); await zeile.locator("[data-bibliothek-auge]").click();
    await page.locator(`[data-bibliothek-karte="${id}"] [data-dokument-teilen]`).first().click();
    await page.waitForFunction(() => (window.__capState.geteilt || []).length === 1);
    const g = await page.evaluate(() => { const s = window.__capState, x = s.geteilt[0]; return { name: x.name, b64: s.ausgang[x.id] }; });
    await lib(page, "wfpdf/pdf-lib.min.js");
    const vorher = await page.evaluate(steht, { b64: alt, wort: WORT }), r = await page.evaluate(steht, { b64: g.b64, wort: WORT });
    const inAkte = await page.evaluate(`(async () => { const f = window.__vaultFixture; const d = await f.readLocalDocumentFile(await f.browserVault(), "${id}"); return (${alsB64})(new Uint8Array(await d.arrayBuffer())); })()`);
    soll(vorher.rest && vorher.seiten === 1, `Voraussetzung fehlt: ${JSON.stringify(vorher)}`);
    return soll(!r.rest && r.seiten === 1 && inAkte === alt, { r, original: inAkte === alt }) && `${vorher.bytes} → ${r.bytes} Bytes, „${g.name}“`;
  });

  // Beide Dateien tragen Reste bzw. loses Kleinkram. Gebaut in einem Fenster ohne Baustein, wie von einer älteren Fassung oder einem anderen Programm geschrieben.
  const alter = await context.newPage(); await alter.goto(app.base + "impressum-gibt-es-nicht.html").catch(() => undefined); await alter.setContent("<p>x</p>"); await alter.addScriptTag({ url: new URL("wfpdf/pdf-lib.min.js", app.base).href });
  const eigen = await alter.evaluate(`(${mitRest})("${WORT}", "Datei-Organizer · Stapel getrennt").then(${alsB64})`);
  const lose = await alter.evaluate(`(async () => { const L = window.PDFLib, d = await L.PDFDocument.create(); d.setCreator("Datei-Organizer · Stapel getrennt"); d.addPage([300, 300]).drawText("APFELSAFT", { x: 20, y: 250 }); d.context.register(d.context.obj({ Nichts: [1, 2, 3] })); return (${alsB64})(new Uint8Array(await d.save({ useObjectStreams: false }))); })()`);
  const signiert = await alter.evaluate(`(async () => { const L = window.PDFLib, d = await L.PDFDocument.create(), a = d.addPage([300, 300]), b = d.addPage([300, 300]); a.drawText("APFELSAFT", { x: 20, y: 250 }); b.drawText("${WORT}", { x: 20, y: 250 }); d.setCreator("Datei-Organizer");
    d.catalog.set(L.PDFName.of("Probe"), d.context.register(d.context.obj({ Type: "Sig", ByteRange: [0, 1, 2, 3] }))); await d.flush(); d.removePage(1); return (${alsB64})(new Uint8Array(await d.save({ useObjectStreams: false }))); })()`);
  await alter.close();
  const ablegen = async (b64, name) => { await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    const neueId = await page.evaluate(async ({ b64, name }) => { const f = window.__vaultFixture; return (await f.saveLocalDocument(await f.browserVault(), new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], name, { type: "application/pdf" }), { category: "Wohnen", documentDate: null, notes: null })).id; }, { b64, name });
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page); return neueId; };
  const inAkte = (doc) => page.evaluate(`(async () => { const f = window.__vaultFixture; return (${alsB64})(new Uint8Array(await (await f.readLocalDocumentFile(await f.browserVault(), "${doc}")).arrayBuffer())); })()`);
  const teilen = async (doc) => { await footer(page, "Dokumentenbibliothek"); await page.locator("button", { hasText: "Alle ansehen" }).first().click(); const z = page.locator(`[data-bibliothek-zeile="${doc}"]`).first(); await z.waitFor(); await z.locator("[data-bibliothek-auge]").click(); await page.locator(`[data-bibliothek-karte="${doc}"] [data-dokument-teilen]`).first().click(); };
  const geteilt = async (n = 1) => { await page.waitForFunction((k) => (window.__capState.geteilt || []).length === k, n); return page.evaluate(() => { const s = window.__capState, x = s.geteilt.at(-1); return s.ausgang[x.id]; }); };

  await step("Ablegen: in der Akte bleibt jede PDF Byte für Byte, auch eine aus unseren Apps mit Resten; geteilt wird sie ohne die gelöschte Seite", async () => {
    const doc = await ablegen(eigen, "Brief-Probe-1.pdf"), gespeichert = await inAkte(doc); await teilen(doc); const g = await geteilt();
    await lib(page, "wfpdf/pdf-lib.min.js"); const r = await page.evaluate(steht, { b64: g, wort: WORT }), danach = await inAkte(doc);
    return soll(gespeichert === eigen && danach === eigen && !r.rest && r.seiten === 1, { unveraendert: gespeichert === eigen, danach: danach === eigen, r }) && `${eigen.length} → ${g.length} Zeichen`;
  });
  let loseId = "";
  await step("Original byte-gleich: eine nie geänderte Datei geht genau so hinaus, wie sie einging; Gegenprobe ohne „unberührt“ schriebe sie um", async () => {
    const doc = loseId = await ablegen(lose, "Brief-Probe-2.pdf"); await teilen(doc); const g = await geteilt(); if (GEGEN) return soll(false, "Gegenprobe: dieser Schritt zählt nur mit dem Baustein");
    await page.evaluate(() => { window.__pdfUnberuehrtAlt = true; }); await page.locator(`[data-bibliothek-karte="${doc}"] [data-dokument-teilen]`).first().click(); const ohne = await geteilt(2); await page.evaluate(() => { delete window.__pdfUnberuehrtAlt; });
    return soll(g === lose && ohne !== lose, { gleich: g === lose, gegenprobe: ohne !== lose });
  });
  await step("In der Akte bearbeitet: gilt als geändert, lose Teile gehen nicht mit hinaus; „Original wiederherstellen“ macht sie wieder unberührt", async () => {
    const doc = loseId;
    const r = await page.evaluate(`(async () => { const f = window.__vaultFixture, h = await f.browserVault(), q = await f.beginLocalPdfEdit(h, "${doc}"), roh = new Uint8Array(await q.file.arrayBuffer()), neu = new Uint8Array(roh.length + 1); neu.set(roh); neu[roh.length] = 10; const s = await f.saveLocalPdfEdit(h, q.quelle, new File([neu], "Brief-Probe.pdf", { type: "application/pdf" }), undefined, "gemeinsam"); return { rueck: s.dokument.pdfRueckgabe, groesse: neu.length }; })()`);
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page); await teilen(doc);
    // der Vermerk „gemeinsam“ aus dem Speichern reist mit: gefragt wird nur, wenn wirklich noch etwas gefunden wird – hier nicht
    const g = await geteilt(), wieder = await page.evaluate(`(async () => { const f = window.__vaultFixture; const d = await f.originalWiederherstellen(await f.browserVault(), "${doc}"); return d.pdfRueckgabe; })()`), zurueck = await inAkte(doc);
    return soll(r.rueck.rest === "gemeinsam" && !r.rueck.original && atob(g).length !== r.groesse && wieder.original === true && zurueck === lose, { rueck: r.rueck, umgeschrieben: atob(g).length !== r.groesse, wieder, gleich: zurueck === lose });
  });
  await step("Unterschriebene PDF mit Gelöschtem: die Akte fragt vorher; „Abbrechen“ gibt nichts weiter, „Trotzdem weitergeben“ die Datei unverändert", async () => {
    const doc = await ablegen(signiert, "Vertrag-Probe.pdf"); await teilen(doc);
    const frage = page.locator(".page-dialog"); await frage.waitFor({ timeout: 8000 }); const text = await frage.innerText();
    if (process.env.FOTOS) for (const [b, h] of [[360, 740], [1280, 800]]) { await page.setViewportSize({ width: b, height: h }); await page.waitForTimeout(300); await page.screenshot({ path: new URL(`../../docs/vorschau/2.28.138/pdf-rest-frage-${b}.png`, import.meta.url).pathname }); } await page.setViewportSize(DESKTOP.viewport);
    await frage.getByRole("button", { name: "Abbrechen" }).click(); await page.waitForTimeout(500); const nichts = await page.evaluate(() => (window.__capState.geteilt || []).length);
    await page.locator(`[data-bibliothek-karte="${doc}"] [data-dokument-teilen]`).first().click(); await frage.waitFor(); await frage.getByRole("button", { name: "Trotzdem weitergeben" }).click(); const g = await geteilt();
    return soll(/Trotzdem weitergeben\?/.test(text) && /unterschrieben/.test(text) && !nichts && g === signiert, { text, nichts, gleich: g === signiert });
  });

  await step("Workflow PDF im Rahmen: eine entfernte Seite steht nach dem Speichern nicht mehr in der Datei", async () => {
    await menuEintrag(page, "Workflow PDF"); await page.locator("[data-wfpdf-seite]").waitFor();
    await page.frameLocator("[data-wfpdf-rahmen]").locator("#sc-bib").waitFor();
    const f = page.frames().find((x) => x.url().includes("/apps/workflow-pdf/"));
    await f.waitForFunction(() => window.PDFLib && window.WFPPdfRein); await page.waitForTimeout(200);
    const r = await f.evaluate(steht, { b64: await f.evaluate(`(${mitRest})("${WORT}").then(${alsB64})`), wort: WORT });
    return soll(!r.rest && r.seiten === 1, r) && `${r.bytes} Bytes`;
  });

  await step("Datei-Organizer im Rahmen: pdf-lib kommt erst beim Trennen dazu und schreibt dann ohne Reste", async () => {
    await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
    await page.locator("[data-organizer-seite]").waitFor();
    let f; for (let i = 0; i < 100 && !f; i++) { f = page.frames().find((x) => x.url().includes("/apps/organizer/")); if (!f) await page.waitForTimeout(100); }
    await f.waitForFunction(() => window.WFPPdfRein); await lib(f, "vendor/pdf-lib/pdf-lib.min.js");
    const r = await f.evaluate(steht, { b64: await f.evaluate(`(${mitRest})("${WORT}").then(${alsB64})`), wort: WORT });
    return soll(!r.rest && r.seiten === 1, r) && `${r.bytes} Bytes`;
  });

  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary(`PDF ohne Reste${GEGEN ? " (Gegenprobe)" : ""}`));
