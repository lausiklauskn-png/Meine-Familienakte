// 2.28.136: Vorschau einer PDF der Akte › „Bearbeiten“ öffnet dieselbe Unterlage in der Dokumentansicht (Workflow PDF im Arbeitsraum).
// Die Vorschau des Originals einer bearbeiteten Unterlage bietet den Knopf nicht an – das Original bleibt. Alles erfunden.
import path from "node:path"; import { readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, step, fail, summary, soll, check, collectErrors, ROOT } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs"; import { capacitorStub } from "./_capacitor-stub.mjs"; import { karteOeffnen } from "./_bibliothek.mjs";
const app = await startApp(), browser = await launchBrowser(), FOTO = process.env.FOTO, PDF = [...readFileSync(path.join(ROOT, "tests/testdateien/Garantiebeleg_Waschautomat_Lavorix.pdf"))];
try {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block", locale: "de-DE" }); await ctx.addInitScript(capacitorStub);
  const page = await ctx.newPage(); page.setDefaultTimeout(30000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const id = await page.evaluate(async (b) => { const f = window.__vaultFixture, h = await f.browserVault(), d = await f.saveLocalDocument(h, new File([new Uint8Array(b)], "Garantie Probe.pdf", { type: "application/pdf" }), { category: "Käufe & Garantien", documentDate: null, notes: null, titel: "Garantie Probe" });
    const { quelle } = await f.beginLocalPdfEdit(h, d.id); await f.saveLocalPdfEdit(h, quelle, new File([new Uint8Array(b), "\n%bearbeitet"], "x.pdf", { type: "application/pdf" })); return d.id; }, PDF);
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  const karte = await karteOeffnen(page, "Garantie Probe"), knopf = page.locator(".file-viewer [data-vorschau-bearbeiten]");
  await step("Vorschau des Originals: kein „Bearbeiten“", async () => {
    await karte.locator('[data-original-tat="ansehen"]').click(); await page.locator(".file-viewer canvas").first().waitFor(); const n = await knopf.count(); await page.locator(".file-viewer .modal-actions .primary").click(); return soll(n === 0, n);
  });
  await step("Vorschau der Unterlage: „Bearbeiten“ öffnet genau sie in der Dokumentansicht, die Vorschau ist zu", async () => {
    await karte.locator(".library-document-title").click(); await page.locator(".file-viewer canvas").first().waitFor(); await knopf.waitFor(); const hoch = Math.round((await knopf.boundingBox()).height);
    if (FOTO) for (const [w, h] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500); await page.screenshot({ path: `${FOTO}/vorschau-bearbeiten-${w}.png` }); }
    await page.setViewportSize(DESKTOP.viewport); await knopf.click(); await page.locator("[data-wfpdf-zurueck]:not([disabled])").waitFor(); const r = page.frames().find((f) => f.url().includes("/apps/workflow-pdf/")); await r.locator("#sc-ed.on").waitFor();
    const name = await r.evaluate(() => window.__wfpdf.S.doc.name); return soll(/Garantie Probe/.test(name) && r.url().includes("akte=1") && !(await page.locator(".file-viewer").count()) && hoch === 28 && !!id, { name, hoch });
  });
  check(errors.length === 0, "keine Seitenfehler", errors.join(" | "));
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Vorschau: Bearbeiten (2.28.136)"));
