// Hilfe-Thema „Was kann die Familienakte?“ (Klaus 01.12.2026): Übersicht im Vollbild-Rahmen, ohne Schriften aus dem Netz,
// Schließen und Esc schließen ihn. Desktop und Handy.
import { startApp, launchBrowser, DESKTOP, HANDY, ready, step, soll, summary, footer, collectErrors } from "./_harness.mjs";
const app = await startApp();
const browser = await launchBrowser();
try {
  for (const [name, geraet] of [["Desktop", DESKTOP], ["Handy", HANDY]]) {
    const context = await browser.newContext(geraet);
    const page = await context.newPage(); const errors = collectErrors(page);
    const fremd = []; page.on("request", (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(app.base)) fremd.push(r.url()); });
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await footer(page, "Hilfe");
    const thema = page.locator("details[data-was-kann-hilfe]");
    await step(`${name}: Thema steht als erstes in der Hilfe und öffnet die Übersicht`, async () => {
      const ids = await page.locator("[data-hilfe-id]").evaluateAll((l) => l.map((e) => e.dataset.hilfeId));
      soll(ids.includes("was-kann"), ids.slice(0, 4).join(","));
      await thema.locator("summary").click(); await thema.locator("[data-was-kann-oeffnen]").click();
      await page.locator("[data-was-kann-rahmen]").waitFor({ state: "visible", timeout: 5000 });
      const f = page.frameLocator("iframe[data-was-kann-frame]");
      await f.locator("h1").waitFor({ timeout: 15000 });
      const t = await f.locator("body").innerText();
      return soll(/Was kann die Familienakte\?/.test(t) && /Ohne KI/.test(t) && /durch die Maske/.test(t) && /offen/.test(t) && /anderen Apps/.test(t), t.slice(0, 200));
    });
    await step(`${name}: Aufklappen geht, keine Anfrage nach draußen`, async () => {
      const f = page.frameLocator("iframe[data-was-kann-frame]");
      await f.locator("#alle-auf").click();
      const offen = await f.locator("details[open]").count(), alle = await f.locator("details").count();
      return soll(offen === alle && alle > 3 && !fremd.length, `${offen}/${alle} · ${fremd.slice(0, 2).join(" ")}`);
    });
    await step(`${name}: Schließen und Esc schließen den Rahmen`, async () => {
      await page.locator("[data-was-kann-schliessen]").click();
      soll(await page.locator("[data-was-kann-rahmen]").count() === 0, "Schließen");
      await thema.locator("[data-was-kann-oeffnen]").click(); await page.locator("[data-was-kann-rahmen]").waitFor();
      await page.keyboard.press("Escape");
      return soll(await page.locator("[data-was-kann-rahmen]").count() === 0, "Esc");
    });
    await step(`${name}: keine Seitenfehler`, async () => !errors.filter((e) => !/favicon|ERR_|net::/i.test(e)).length || soll(false, errors.slice(0, 3).join(" | ")));
    await context.close();
  }
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Hilfe: Was kann die Familienakte?"));
