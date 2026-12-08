// Klaus 2026-10-31 (Tablet): „nicht das komplette Werkzeug von Workflow PDF“ und „die Texterkennung hat nur Dokumentenscan und
// Datum erfasst“. Jetzt: „Dokument fotografieren“ öffnet den Scanner von Workflow PDF (im Prüfbrowser ein Stellvertreter, Kamera
// gibt es hier nicht), der Scan geht in die Prüfung; seit 2.28.10 öffnet er im Klon (Seite „Workflow PDF“), „PDF erstellen“ gibt
// den Scan über die Brücke an die Prüfung der Akte; der Eingang liest den Text aus PDFs (Textebene, sonst Texterkennung).
import { startApp, launchBrowser, DESKTOP, ready, footer, check, step, summary, collectErrors } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { probePdf } from "./_dateien.mjs";

const scanPdf = probePdf("Nebenkostenabrechnung 2025 Pustelblumenweg 7 Nachzahlung 84,17 (erfunden)").buffer.toString("base64");
const STELLVERTRETER = `(() => { const bytes = Uint8Array.from(atob(${JSON.stringify(scanPdf)}), (c) => c.charCodeAt(0));
  window.WFP = window.WFP || {};
  window.WFP.Scanner = { pfade() {}, zustand() { return {}; }, oeffnen(o) { window.__scanTitel = o.titel; setTimeout(() => o.fertig(bytes, { name: "Dokumentscan 2026-10-31" }), 50); } };
})();`;

const app = await startApp();
const browser = await launchBrowser();
try {
  const page = await (await browser.newContext({ ...DESKTOP, serviceWorkers: "block" })).newPage();
  page.setDefaultTimeout(20000);
  await page.addInitScript(windowStub);
  await page.route(/\/(wfpdf|workflow-pdf\/assets)\/scanner\.js(\?.*)?$/, (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: STELLVERTRETER }));
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const modal = page.locator(".intake-modal");
  await step("Eingang → „Dokument fotografieren“ öffnet den Scanner von Workflow PDF", async () => {
    await footer(page, "Eingang");
    await page.locator(".central-intake [data-dokument-scannen]").click();
    await modal.waitFor();
    return (await page.locator("[data-wfpdf-seite]").count()) === 1 ? "Workflow PDF mit Scanner geöffnet, Scan in der Prüfung" : false;
  });
  check(/Dokumentscan 2026-10-31\.pdf/.test(await modal.innerText()), "Der Scan steht als Datei in der Prüfung");
  await step("Der Eingang liest den Text des Scans", async () => {
    await page.waitForFunction(() => /Text gelesen/.test(document.querySelector(".intake-modal")?.textContent || ""), null, { timeout: 30000 });
    return true;
  });
  await step("Zusammenhang aus dem Inhalt: Nebenkostenabrechnung (der Dateiname sagt nichts)", async () => {
    await page.waitForFunction(() => /Nebenkosten/.test(document.querySelector(".intake-modal .context-suggestion h3")?.textContent || ""), null, { timeout: 15000 });
    return await modal.locator(".context-suggestion h3").innerText();
  });
  check(errors.length === 0, "keine Seitenfehler", errors.join(" | "));
  // Startseite: derselbe Knopf.
  const start = await (await browser.newContext({ ...DESKTOP, serviceWorkers: "block" })).newPage();
  start.setDefaultTimeout(20000);
  await start.addInitScript(windowStub);
  await start.route(/\/(wfpdf|workflow-pdf\/assets)\/scanner\.js(\?.*)?$/, (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: STELLVERTRETER }));
  await start.goto(app.base, { waitUntil: "networkidle" }); await ready(start);
  // Plan HS 07.12.2026 (S2): die Startseite hat keinen eigenen Eingangskasten mehr – fotografiert wird über „Ablegen“ im Kopf
  // oder im Eingang (oben geprüft). Es bleibt EIN Weg je Ziel.
  await step("Startseite: kein zweiter Scan-Knopf, „Ablegen“ im Kopf vorhanden", async () => {
    const r = { kasten: await start.locator(".document-intake").count(), scan: await start.locator("main [data-dokument-scannen]").count(), ablegen: await start.locator("[data-ablegen-knopf]").count() };
    return r.kasten === 0 && r.scan === 0 && r.ablegen >= 1 ? true : JSON.stringify(r);
  });
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Eingang liest"));
