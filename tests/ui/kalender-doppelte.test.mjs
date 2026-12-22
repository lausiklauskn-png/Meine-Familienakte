// Doppelte Termine (Klaus 03.12.2026): Knopf „Doppelte (n)“ in „Mein Kalender“ nur, wenn es welche gibt; Liste mit Haken und Wahl,
// Bestätigung mit der Zahl; danach liegt der neuere im Papierkorb, der ältere behält Farbe und bekommt die Notiz.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  const page = await context.newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const lebend = () => page.evaluate(async () => { const f = window.__vaultFixture; return (await f.readLocalVaultData(await f.browserVault())).records.filter((r) => (r.recordType === "task" || r.recordType === "deadline") && r.status !== "archiviert").map((r) => ({ id: r.id, t: r.data.title, f: r.data.farbe || null, n: r.notes })); });
  await page.evaluate(async () => {
    const f = window.__vaultFixture, h = await f.browserVault();
    await f.createLocalScheduleBundle(h, { recordType: "task", title: "Elternabend", dueAt: "2026-12-15", dueTime: "19:00", farbe: "mint", references: [] });
    await new Promise((r) => setTimeout(r, 10));
    await f.createLocalScheduleBundle(h, { recordType: "deadline", title: "elternabend ", dueAt: "2026-12-15", dueTime: "19:00", notes: "Raum 12", references: [] });
    await f.createLocalScheduleBundle(h, { recordType: "task", title: "Zahnarzt", dueAt: "2026-12-16", dueTime: "08:00", references: [] });
  });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  const kal = page.locator("[data-mein-kalender]");
  await page.locator("[data-mein-kalender-knopf]").click(); await kal.waitFor();

  await step("Knopf „Doppelte (1)“ steht oben im Kalender", async () => {
    const k = kal.locator("[data-mk-doppelte]"); await k.waitFor({ timeout: 8000 });
    return soll((await k.getAttribute("data-mk-doppelte")) === "1", await k.innerText());
  });
  await step("Liste: eine Gruppe, ab Werk angehakt, der ältere bleibt; erst „1 zusammenführen“, dann die Frage", async () => {
    await kal.locator("[data-mk-doppelte]").click();
    const d = page.locator("[data-doppelte-termine]"); await d.waitFor();
    const gruppen = await d.locator("[data-doppelt-gruppe]").count();
    const haken = await d.locator("[data-doppelt-haken]").isChecked();
    const erster = await d.locator("[data-doppelt-bleibt]").first().isChecked();
    await d.locator("[data-doppelte-los]").click();
    const frage = await d.locator("[data-doppelte-frage]").innerText();
    return soll(gruppen === 1 && haken && erster && /1 doppelte/.test(frage), { gruppen, haken, erster, frage });
  });
  await step("Ja: im Register bleibt der ältere mit Farbe Mint und bekommt die Notiz; der andere liegt im Papierkorb; Knopf weg", async () => {
    // 2.28.138: wie auf einem langsamen Gerät (6-fach gebremst) – das Fenster schloss, bevor die Liste neu gelesen war, der Knopf stand noch da
    const cdp = await context.newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
    await page.locator("[data-doppelte-ja]").click();
    await page.locator("[data-doppelte-termine]").waitFor({ state: "detached", timeout: 30000 });
    const knopf = await kal.locator("[data-mk-doppelte]").count(); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    const l = await lebend();
    const el = l.filter((x) => /elternabend/i.test(x.t));
    const korb = await page.evaluate(async () => { const f = window.__vaultFixture; return (await f.papierkorbLesen(await f.browserVault())).length; });
    const zahn = l.filter((x) => x.t === "Zahnarzt").length;
    return soll(el.length === 1 && el[0].f === "mint" && el[0].n === "Raum 12" && zahn === 1 && korb >= 1 && knopf === 0, { el, zahn, korb, knopf });
  });
  await step("Keine Fehler in der Konsole", async () => soll(!errors.length, errors));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Doppelte Termine"));
