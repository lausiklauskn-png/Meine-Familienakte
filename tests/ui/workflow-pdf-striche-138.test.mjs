// 2.28.138 (Workflow PDF Pro 1.0.32): (1) der Notstand der Markierungen liegt unter eigenem Namen – nie in „WPPStricheNotstand1“ von Workflow PDF Pro (gleicher Ursprung).
// (2) Endet die App, bevor ein Strich in der PDF steht, trägt der Arbeitsraum ihn beim nächsten Öffnen DERSELBEN Unterlage nach; eine andere Unterlage sieht ihn nicht; „Entwurf
// verwerfen“ und 30 Tage nehmen ihn weg. (3) Bibliothek: eine PDF von früher, in der eine gelöschte Seite steckt, geht sauber hinaus; auf dem Gerät bleibt sie unverändert.
//   GEGEN=1 → ohne Umhängen und ohne Aufräumen beim Lesen (__altbestandAlt) – ROT. Alles erfunden.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, soll, fail } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs"; import { karteZuId } from "./_bibliothek.mjs"; import { werkzeug } from "./_wfpdf.mjs";
import { readFileSync } from "node:fs";
const m = { exports: {} }; new Function("module", "exports", readFileSync("public/wfpdf/pdf-lib.min.js", "utf8"))(m, m.exports); const { PDFDocument, StandardFonts, PDFName } = m.exports;
const GEGEN = process.env.GEGEN === "1", app = await startApp(), browser = await launchBrowser();
const brief = async (titel) => { const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica); for (let s = 1; s <= 2; s++) { const p = d.addPage([595, 842]); for (let z = 0; z < 8; z++) p.drawText(`${titel} Seite ${s} Zeile ${z + 1} mit genug Text`, { x: 60, y: 760 - z * 40, size: 16, font: f }); } return Buffer.from(await d.save()); };
const namen = (page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).filter((n) => /trich/i.test(n)).sort());
const schritte = (page, db) => page.evaluate((db) => new Promise((ok) => { const r = indexedDB.open(db, 1); r.onupgradeneeded = () => r.result.createObjectStore("schritte", { keyPath: "nr", autoIncrement: true }); r.onsuccess = () => { const q = r.result.transaction("schritte").objectStore("schritte").getAll(); q.onsuccess = () => { r.result.close(); ok(q.result.map((x) => ({ ablage: x.ablage, k: x.k }))); }; }; }), db);
const marken = (r) => r.evaluate(async () => { const s = window.__wfpdf.S, b = await (window.WFP.DB.getFile.__kern || window.WFP.DB.getFile).call(window.WFP.DB, s.doc.id), d = await window.PDFLib.PDFDocument.load(b, { updateMetadata: false }); return d.getPages().map((p) => { const a = p.node.Annots(); return a ? a.size() : 0; }); });
try {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" }); await ctx.addInitScript(windowStub);
  if (GEGEN) await ctx.addInitScript(() => { window.__altbestandAlt = true; const u = IDBCursor.prototype.update; IDBCursor.prototype.update = function (v) { return v && v.ablage ? undefined : u.call(this, v); }; });
  const page = await ctx.newPage(), errors = collectErrors(page); page.setDefaultTimeout(20000);
  const start = async () => { await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); };
  const register = () => page.evaluate(async () => { const finde = async (d) => { for await (const [n, h] of d.entries()) { if (h.kind === "file" && n === "Familienakte_Register.json") return JSON.parse(await (await h.getFile()).text()); if (h.kind === "directory") { const x = await finde(h); if (x) return x; } } return null; }; return finde(await navigator.storage.getDirectory()); });
  await start();
  for (const n of ["Alpha", "Beta"]) { await footer(page, "Eingang"); await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([{ name: `${n}.pdf`, mimeType: "application/pdf", buffer: await brief(n) }]); await page.locator(".intake-queue-item", { hasText: n }).first().locator("button", { hasText: "Zuordnung prüfen" }).click(); await page.locator(".intake-modal button[type=submit]").click(); await page.locator(".intake-modal").waitFor({ state: "detached" }); }
  const ids = Object.fromEntries((await register()).documents.map((d) => [d.originalName.replace(".pdf", ""), d.id]));
  const oeffnen = async (n, wahl) => {
    await (await karteZuId(page, n, ids[n])).locator("[data-wfpdf-oeffnen]").click(); if (wahl) await page.locator(`[data-dialog-wahl="${wahl}"]`).click();
    await page.locator("[data-wfpdf-zurueck]:not([disabled])").waitFor(); const r = page.frames().find((f) => f.url().includes("/apps/workflow-pdf/")); await r.locator("#sc-ed.on").waitFor(); await r.waitForFunction(() => document.querySelector("#seiten canvas")?.width > 100); return r;
  };
  const strich = async (r) => { await werkzeug(r, "markieren"); const b = await r.locator("#seiten .lage").first().boundingBox(), f = b.width / 595, y = b.y + (842 - 765) * f; await page.mouse.move(b.x + 62 * f, y); await page.mouse.down(); await page.mouse.move(b.x + 200 * f, y, { steps: 5 }); await page.mouse.up(); };
  await step("Arbeitsraum: der Strich liegt sofort im Notstand der Akte, die Datenbank von Workflow PDF Pro entsteht nie", async () => {
    const r = await oeffnen("Alpha"); await r.evaluate(() => { window.WPPDateiMitText = () => new Promise(() => {}); }); // Speichern kommt nicht mehr zustande: die App endet vorher
    await strich(r); for (let i = 0; i < 100 && !(await schritte(page, "FamilienakteStricheRaum1")).length; i++) await page.waitForTimeout(50);
    const l = await schritte(page, "FamilienakteStricheRaum1"), n = await namen(page);
    return soll(l.length === 1 && l[0].ablage.endsWith(`|${ids.Alpha}`) && !n.includes("WPPStricheNotstand1"), { l, n }) && n.join(", ");
  });
  await step("Andere Unterlage: nichts nachgetragen, nichts gemeldet; der Strich bleibt vorgemerkt", async () => {
    await page.goto("about:blank"); await start(); const r = await oeffnen("Beta"); await page.waitForTimeout(2500);
    const m = await marken(r), meldung = await r.locator("#wppGeblieben").count(), l = await schritte(page, "FamilienakteStricheRaum1");
    return soll(m.join() === "0,0" && !meldung && l.length === 1, { m, meldung, l });
  });
  await step("Dieselbe Unterlage wieder geöffnet: der Strich steht in der PDF, der Notstand ist leer", async () => {
    await page.goto("about:blank"); await start(); const r = await oeffnen("Alpha"); let m = [];
    for (let i = 0; i < 60 && m.join() !== "1,0"; i++) { await page.waitForTimeout(200); m = await marken(r); }
    let l = []; for (let i = 0; i < 20; i++) { l = await schritte(page, "FamilienakteStricheRaum1"); if (!l.length) break; await page.waitForTimeout(200); }
    return soll(m.join() === "1,0" && !l.length && !await r.locator("#wppGeblieben").count(), { m, l, text: await r.locator("#wppGeblieben").innerText().catch(() => "") });
  });
  await step("„Entwurf verwerfen“ nimmt auch vorgemerkte Striche mit; nach 30 Tagen räumt der Start auf", async () => {
    const r = page.frames().find((f) => f.url().includes("/apps/workflow-pdf/")); await r.evaluate(() => window.FA_BRUECKE.entwurf.sichern()); await r.evaluate(() => { window.WPPDateiMitText = () => new Promise(() => {}); }); await strich(r);
    for (let i = 0; i < 100 && !(await schritte(page, "FamilienakteStricheRaum1")).length; i++) await page.waitForTimeout(50); const vor = (await schritte(page, "FamilienakteStricheRaum1")).length;
    await page.goto("about:blank"); await start(); const s = await oeffnen("Alpha", "verwerfen"), m = await marken(s), nach = (await schritte(page, "FamilienakteStricheRaum1")).length;
    await page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStricheRaum1", 1); r.onsuccess = () => { const t = r.result.transaction("schritte", "readwrite"); for (const tage of [31, 2]) t.objectStore("schritte").add({ ablage: "x|y", k: "z", sitzung: (Date.now() - tage * 864e5).toString(36) + "abc" }); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
    await page.goto("about:blank"); await start(); await page.waitForTimeout(1000); const rest = (await schritte(page, "FamilienakteStricheRaum1")).length;
    return soll(vor === 1 && nach === 0 && m.join() === "0,0" && rest === 1, { vor, nach, m, rest });
  });
  await step("Bibliothek: Altbestand mit einer gelöschten Seite geht sauber hinaus, gespeichert bleibt er byte-gleich; eigener Notstand-Name", async () => {
    // so schrieb pdf-lib vor dem Aufräumen: Seite 2 ist aus dem Seitenbaum, ihr Inhalt steckt noch in der Datei
    const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica); d.addPage([595, 842]).drawText("Seite eins bleibt", { x: 60, y: 700, size: 16, font: f }); const zwei = d.addPage([595, 842]); zwei.node.set(PDFName.of("Contents"), d.context.register(d.context.stream("BT /F1 12 Tf 60 700 Td (GEHEIM_GELOESCHT) Tj ET"))); d.removePage(1);
    const roh = [...await d.save({ useObjectStreams: false })]; if (!Buffer.from(roh).includes("GEHEIM_GELOESCHT")) throw new Error("Aufbau: Rest fehlt");
    const w = await ctx.newPage(); w.setDefaultTimeout(20000); await w.goto(new URL("apps/workflow-pdf/index.html", app.base).href, { waitUntil: "load" }); await w.waitForFunction(() => window.__wfpdf && window.PDFLib && window.WPPDokument);
    const x = await w.evaluate(async (roh) => { const DB = window.WFP.DB, b = new Uint8Array(roh), [doc] = await window.__wfpdf.importDateien([new File([b], "Alt.pdf", { type: "application/pdf" })]); await DB.aendern("docs", doc.id, (x) => { x.updatedAt = new Date(Date.parse(x.createdAt) + 60000).toISOString(); x.teilVon = "alt"; }); const s = window.__wfpdf.S.docs.find((y) => y.id === doc.id); if (s) { s.teilVon = "alt"; s.updatedAt = new Date(Date.parse(s.createdAt) + 60000).toISOString(); }
      const text = (u) => new TextDecoder("latin1").decode(u), aus = await DB.getFile(doc.id); await new Promise((r) => setTimeout(r, 800)); const da = await (DB.getFile.__kern || DB.getFile).call(DB, doc.id); return { hinaus: text(aus).includes("GEHEIM_GELOESCHT"), gleich: da.length === b.length && b.every((v, i) => v === da[i]), seiten: (await window.PDFLib.PDFDocument.load(aus)).getPageCount() }; }, roh);
    const n = await namen(w); await w.close(); return soll(!x.hinaus && x.gleich && x.seiten === 1 && n.includes("FamilienakteStriche1") && !n.includes("WPPStricheNotstand1"), { x, n });
  });
  await step("Keine Fehler in der Konsole", async () => soll(!errors.length, errors));
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Workflow PDF: Markierungen im Notstand, Altbestand ohne Reste (2.28.138)"));
