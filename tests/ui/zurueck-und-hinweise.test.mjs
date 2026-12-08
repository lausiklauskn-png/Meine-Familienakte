// Echter Browser-Verlauf und OPFS mit der erfundenen Beispielfamilie.
import assert from "node:assert/strict";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors } from "./_harness.mjs";
const app = await startApp(), browser = await launchBrowser();
try {
  const page = await (await browser.newContext(DESKTOP)).newPage();
  page.setDefaultTimeout(10000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await step("Start ohne Aktion: keine Platzhalter über dem Inhalt", async () => assert.equal(await page.locator(".global-activity-lines").count(), 0));
  await footer(page, "Cockpit");
  const object = page.locator("#cockpit-cases button:not(.start-info-trigger)").first();
  await object.scrollIntoViewIfNeeded();
  // Ausgangspunkt: der angetippte Vorgang (Rücksprung dorthin, siehe unten).
  // A5 (09.11.): der Tipp öffnet die Bearbeitung als Fenster, „Ganze Akte ansehen ›“ die Detailansicht.
  await object.click(); await page.locator("#cockpit-dossier").waitFor(); // Gerätetest 2.28.107 (Punkt 9): direkt die Seite
  await step("Objekt hat einen Rückweg; private Kennung fehlt im Browser-Verlauf", async () => {
    assert.equal(await page.locator('#cockpit-dossier button[aria-label="Detailansicht schließen"]').count(), 1);
    const state = await page.evaluate(() => ({ state: history.state, hash: location.hash }));
    assert.equal(state.hash, "#cockpit");
    assert.deepEqual(Object.keys(state.state.familienakteNavigation).sort(), ["index", "session"]);
  });
  await step("Objekt-Zurück kehrt zur Liste zurück, der angetippte Vorgang ist im Bild und markiert", async () => {
    await page.locator('#cockpit-dossier button[aria-label="Detailansicht schließen"]').click();
    await page.locator("#cockpit-dossier").waitFor({ state: "detached" });
    await page.waitForFunction(() => { const b = document.querySelector("#cockpit-cases button:not(.start-info-trigger)"); const r = b?.getBoundingClientRect(); return !!r && r.top >= 0 && r.bottom <= innerHeight && b.classList.contains("zurueck-hier"); }); // 2.28.107 (Punkt 9): Ausgangspunkt ist jetzt der angetippte Vorgang selbst – Rücksprung zu ihm, im Bild und markiert
  });
  await step("Vorwärts öffnet das vorher gewählte Objekt wieder", async () => {
    await page.goForward(); await page.locator("#cockpit-dossier").waitFor();
  });
  await step("Maus-Zurücktaste nutzt denselben Verlauf", async () => {
    const cdp = await page.context().newCDPSession(page);
    for (const type of ["mousePressed", "mouseReleased"]) await cdp.send("Input.dispatchMouseEvent", { type, x: 20, y: 300, button: "back", buttons: type === "mousePressed" ? 8 : 0, clickCount: 1 });
    await page.locator("#cockpit-dossier").waitFor({ state: "detached" });
    await page.waitForFunction(() => { const b = document.querySelector("#cockpit-cases button:not(.start-info-trigger)"); const r = b?.getBoundingClientRect(); return !!r && r.top >= 0 && r.bottom <= innerHeight && b.classList.contains("zurueck-hier"); }); // 2.28.107 (Punkt 9): Ausgangspunkt ist jetzt der angetippte Vorgang selbst – Rücksprung zu ihm, im Bild und markiert
    await cdp.detach();
  });
  await footer(page, "Dokumentenbibliothek");
  const search = page.locator('.library-search input');
  await search.fill("Garantie");
  const sort = page.locator('[data-bibliothek-sortierung]');
  await sort.selectOption("title");
  // Plan HS 07.12.2026 (S1): kein Fuß – die Menüleiste bleibt beim Rollen oben (sticky), also von der gerollten Stelle aus.
  await page.evaluate(() => window.scrollTo(0, 600)); await page.waitForTimeout(300);
  const libraryY = await page.evaluate(() => window.scrollY);
  await page.locator(".main-navigation .nav-cluster > button", { hasText: "Dokumente" }).first().click();
  const security = page.locator(".mega-menu button").filter({ has: page.locator("strong", { hasText: /^Tresor & Backup$/ }) }).first();
  await security.click();
  await page.waitForFunction(() => location.hash === "#security");
  await step("Browser-Zurück stellt Bibliothek samt Suche, Sortierung und Position wieder her", async () => {
    await page.goBack(); await search.waitFor();
    assert.equal(await search.inputValue(), "Garantie"); assert.equal(await sort.inputValue(), "title");
    await page.waitForFunction(y => Math.abs(window.scrollY - y) <= 3, libraryY);
  });
  await step("Strg+Z und Strg+Umschalt+Z außerhalb von Feldern wechseln die Ansicht", async () => {
    await page.locator("h1").first().click(); await page.keyboard.press("Control+z");
    await page.waitForFunction(() => location.hash === "#cockpit");
    await page.locator("h1").first().click(); await page.keyboard.press("Control+Shift+z");
    await search.waitFor(); assert.equal(await search.inputValue(), "Garantie");
  });
  await step("Strg+Z in einem Textfeld bleibt die normale Text-Rücknahme", async () => {
    const global = page.getByRole("textbox", { name: "Gesamte Akte in natürlichen Worten durchsuchen" });
    await global.click(); await global.pressSequentially("UndoTest");
    const before = await global.inputValue();
    await global.press("Control+z");
    const after = await global.inputValue();
    // Native undo groups vary by browser: one word or the last typing group.
    assert.notEqual(after, before); assert.ok(before.startsWith(after));
    assert.ok(page.url().endsWith("#documents"));
    await global.fill("");
  });
  await step("Zehn aufeinanderfolgende Rückschritte bleiben innerhalb der App", async () => {
    const sequence = ["Cockpit", "Eingang", "Dokumentenbibliothek", "Tresor & Backup", "Hilfe", "Cockpit", "Eingang", "Dokumentenbibliothek", "Tresor & Backup", "Hilfe"];
    const urls = [page.url()];
    for (const name of sequence) { await footer(page, name); urls.push(page.url()); }
    for (let i = sequence.length - 1; i >= 0; i--) { await page.goBack(); await page.waitForURL(urls[i]); }
    assert.equal(await search.inputValue(), "Garantie");
  });
  await step("Beispiele werden einmal herausgenommen: Hinweis, danach platzsparend ausgeblendet", async () => {
    await page.evaluate(() => { try { localStorage.removeItem("familienakte-probe-beispiele"); } catch { /* ohne Speicher */ } });
    await page.reload({ waitUntil: "networkidle" });
    await page.locator('.global-activity-text', { hasText: "Beispiele entfernt" }).waitFor({ timeout: 60000 });
    await page.locator('.global-activity-lines').waitFor({ state: "detached", timeout: 12000 });
    assert.equal(await page.locator('.activity-empty').count(), 0);
  });
  await step("Neuladen und ältere Browser-Einträge öffnen weiter den passenden Bereich", async () => {
    await footer(page, "Tresor & Backup");
    await footer(page, "Hilfe");
    await page.reload({ waitUntil: "networkidle" });
    await page.locator(".breadcrumb .pfad > span", { hasText: "Hilfe" }).waitFor();
    await page.goBack();
    await page.locator(".breadcrumb .pfad > span", { hasText: "Tresor & Backup" }).waitFor();
    assert.ok(page.url().endsWith("#security"));
    await page.goForward();
    await page.locator(".breadcrumb .pfad > span", { hasText: "Hilfe" }).waitFor();
    assert.ok(page.url().endsWith("#help"));
  });
  await step("Keine Seitenfehler", () => assert.deepEqual(errors, []));
} finally { await browser.close(); await app.stop(); }
process.exitCode = summary("Zurück und kompakte Hinweise");
