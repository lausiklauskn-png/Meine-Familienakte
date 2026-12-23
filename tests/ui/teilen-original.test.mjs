// Stufe H (Plan 08.11.2026, Entscheidung 11): das Original-Foto bleibt im Stapel neben dem geraden PDF („bearbeitet · Original dabei“)
// und wandert beim Einordnen mit; „Teilen“ an der Unterlage gibt die Datei an das Android-Teilen-Fenster (Hülle gestellt).
import { startApp, launchBrowser, DESKTOP, ready, footer, step, fail, summary, collectErrors } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await context.addInitScript(capacitorStub);
  const page = await context.newPage(); page.setDefaultTimeout(20000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);

  await step("Bibliothek: „Teilen“ an der aufgeklappten Karte gibt die Datei vollständig an das Teilen-Fenster der Hülle", async () => {
    await footer(page, "Dokumentenbibliothek");
    await page.locator("button", { hasText: "Alle ansehen" }).first().click();
    const zeile = page.locator("[data-bibliothek-zeile]").first(); await zeile.waitFor();
    const id = await zeile.getAttribute("data-bibliothek-zeile");
    await zeile.locator("[data-bibliothek-auge]").click();
    const karte = page.locator(`[data-bibliothek-karte="${id}"]`).first(); await karte.waitFor();
    const knopf = karte.locator("[data-dokument-teilen]"); soll((await knopf.count()) === 1, "Kein Teilen-Knopf");
    await knopf.click();
    await page.waitForFunction(() => (window.__capState.geteilt || []).length === 1, null, { timeout: 20000 });
    const g = await page.evaluate(() => window.__capState.geteilt[0]);
    // Geteilt wird unter dem Namen des Dokuments (nicht dem gespeicherten Dateinamen mit Datum und Prüfsumme davor).
    const groesse = await page.evaluate(async (docId) => { const f = window.__vaultFixture; const h = await f.browserVault(); const file = await f.readLocalDocumentFile(h, docId); const d = (await f.readLocalVaultData(h)).documents.find((x) => x.id === docId); return { bytes: file.size, name: d.originalName, titel: d.titel || "" }; }, id);
    // 2.28.141 (Klaus/HS5): mit Titel heißt die geteilte Datei wie der Titel (Zeichenregeln: scripts/run-titel-schema-tests.mjs), sonst wie die Datei
    const erwartet = groesse.titel ? `${groesse.titel.replace(/\s+·\s+/g, " - ").replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim()}.pdf` : groesse.name;
    const meldung = await page.locator(".notice, [aria-live]").allInnerTexts();
    return soll(g.bytes === groesse.bytes && g.bytes > 0 && g.name === erwartet && /gewählte App/.test(meldung.join(" ")), { g, groesse, meldung }) && `${g.name} · ${g.bytes} Bytes an die Hülle`;
  });

  await step("Bibliothek: „Öffnen“ einer PDF bleibt in der App (eigene Vorschau, nichts an „Öffnen mit“)", async () => {
    const karte = page.locator("[data-bibliothek-karte]").first();
    await karte.locator(".library-document-title").click(); await page.waitForTimeout(800);
    const n = await page.evaluate(() => (window.__capState.geteilt || []).length);
    await page.keyboard.press("Escape");
    return soll(n === 1, `${n} Übergaben`) && "PDF in der eigenen Vorschau";
  });
  await step("Bibliothek: „Öffnen“ einer HTML-Datei gibt sie in der App an Androids „Öffnen mit“, nicht an „Speichern“ (Klaus 21.11.)", async () => {
    await page.evaluate(async () => { const f = window.__vaultFixture; await f.saveLocalDocument(await f.browserVault(), new File(['<!doctype html><title>Frageblatt</title><p>Bitte ausfüllen</p>'], "Frageblatt-Probe.html", { type: "text/html" }), { category: "Steuern & Behörden", documentDate: null, notes: null }); });
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    await footer(page, "Dokumentenbibliothek");
    await page.locator("button", { hasText: "Alle ansehen" }).first().click();
    const zeile = page.locator("[data-bibliothek-zeile]", { hasText: "Frageblatt" }).first(); await zeile.waitFor();
    const id = await zeile.getAttribute("data-bibliothek-zeile");
    await zeile.locator("[data-bibliothek-auge]").click();
    await page.locator(`[data-bibliothek-karte="${id}"] .library-document-title`).first().click();
    await page.waitForFunction(() => (window.__capState.geteilt || []).some((g) => g.oeffnen), null, { timeout: 20000 });
    const o = await page.evaluate(() => window.__capState.geteilt.find((g) => g.oeffnen));
    return soll(o.mime === "text/html" && o.bytes > 0 && /Frageblatt-Probe\.html/.test(o.name), o) && `${o.name} · ${o.mime} an „Öffnen mit“`;
  });

  // B5 (10.12.2026): „Stapel direkt übernehmen“ und die Stapel-Seite gibt es nicht mehr; dass alte Stapel-Blätter ihr Original-Foto
  // in den Eingang mitnehmen, prüft jetzt tests/ui/eingang-kacheln.test.mjs (Parkliste).
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Teilen und Original-Foto"));
