// Kopfleiste selbst einrichten (Plan Punkt 10, Klaus 02.12.2026 „abgesegnet“): aus dem Menü (Pfeil) nach oben ziehen, Kasten der Startseite
// nach oben ziehen, gemerkt nach dem Neuladen, zurücksetzen; am Handy höchstens drei oben, ohne Wörter, Name und Version ganz sichtbar.
import { startApp, launchBrowser, DESKTOP, HANDY, ready, step, summary, collectErrors, soll } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
const oben = (p) => p.locator(".kl-reihe .kl-k").evaluateAll((l) => l.map((k) => k.dataset.klId));
const ziehen = async (p, von, nach, rechts = false) => { const s = await von.boundingBox(), z = await nach.boundingBox();
  await p.mouse.move(s.x + s.width / 2, s.y + s.height / 2); await p.mouse.down(); await p.waitForTimeout(600);
  await p.mouse.move(rechts ? z.x + z.width - 3 : z.x + 3, z.y + z.height / 2, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(400); };
try {
  const ctx = await browser.newContext(DESKTOP); const p = await ctx.newPage(); const errors = collectErrors(p);
  await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p);
  await step("Ab Werk: oben wie bisher, der Rest hinter dem Pfeil; Abmelden nur im Menü", async () => {
    const o = await oben(p); await p.locator("[data-kopf-auf]").click(); const m = await p.locator(".kl-menue-liste .kl-k").evaluateAll((l) => l.map((k) => k.dataset.klId));
    return soll(o.join() === "erinnerung,kalender,ablegen,organizer,portemonnaie,post,netz,schrift,discovery" && m.includes("drucken") && m.includes("abmelden") && (await p.locator('[data-kl-id="abmelden"][data-zieh]').count()) === 0, { o, m });
  });
  await step("„Drucken“ lange drücken und nach oben ziehen: liegt vorn vor „Post“, bleibt nach dem Neuladen", async () => {
    await ziehen(p, p.locator('.kl-menue-liste [data-kl-id="drucken"]'), p.locator('.kl-reihe [data-kl-id="erinnerung"]'));
    const vorher = (await oben(p)).join();
    await p.reload({ waitUntil: "networkidle" }); await ready(p);
    return soll(vorher.startsWith("drucken,erinnerung") && (await oben(p)).join() === vorher, vorher);
  });
  await step("Kasten „Eingang“ der Startseite nach oben ziehen: liegt danach in der Leiste und bleibt auf der Startseite", async () => {
    await ziehen(p, p.locator('[data-ak="eingang"]'), p.locator('.kl-reihe [data-kl-id="kalender"]'), true);
    const o = await oben(p);
    return soll(o.includes("eingang") && (await p.locator('[data-ak="eingang"]').count()) === 1, o);
  });
  await step("Zurück ins Menü ziehen; „Leiste zurücksetzen“ stellt den Werkszustand her", async () => {
    await p.locator("[data-kopf-auf]").click();
    await ziehen(p, p.locator('.kl-reihe [data-kl-id="drucken"]'), p.locator(".kl-menue-liste .kl-k").last());
    const ohne = !(await oben(p)).includes("drucken");
    await p.locator("[data-kl-zuruecksetzen]").click();
    return soll(ohne && (await oben(p)).join() === "erinnerung,kalender,ablegen,organizer,portemonnaie,post,netz,schrift,discovery", await oben(p));
  });
  await step("Ein Tipp auf einen Knopf im Menü tut, was er tut (Tagebuch öffnet das Eingabefenster als Tagebuch, 04.12.)", async () => {
    if ((await p.locator("[data-kopf-auf]").getAttribute("aria-expanded")) !== "true") await p.locator("[data-kopf-auf]").click();
    await p.locator('[data-kl-knopf="tagebuch"]').click();
    await p.waitForFunction(() => document.querySelector("[data-notiz-fenster] [data-notiz-art]")?.getAttribute("data-notiz-art") === "tagebuch", null, { timeout: 8000 });
    await p.locator("[data-notiz-schliessen]").click(); return true;
  });
  await step("Browser: keine Seitenfehler", async () => soll(!errors.filter((e) => !/Failed to load resource/.test(e)).length, errors));
  await ctx.close();

  const h = await browser.newContext(HANDY); const q = await h.newPage();
  await q.goto(app.base, { waitUntil: "networkidle" }); await ready(q);
  await step("Handy: höchstens drei Knöpfe oben, ohne Wörter; Name und Versionszeile ganz sichtbar; Aktivierte im Menü auf grauem Feld", async () => {
    const o = await oben(q);
    const wort = await q.locator(".kl-reihe .kopf-wort").evaluateAll((l) => l.filter((e) => getComputedStyle(e).display !== "none").length);
    const version = await q.locator(".site-brand-version").evaluate((e) => { const r = e.getBoundingClientRect(); return e.scrollWidth <= e.clientWidth + 1 && r.right <= innerWidth; });
    await q.locator("[data-kopf-auf]").click();
    const grau = await q.locator('.kl-menue-liste .kl-ueber .icon-button').first().evaluate((e) => getComputedStyle(e).backgroundColor);
    const breit = await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    return soll(o.length <= 3 && wort === 0 && version && grau === "rgb(227, 232, 237)" && breit, { o, wort, version, grau, breit });
  });
  await h.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Kopfleiste einrichten"));
