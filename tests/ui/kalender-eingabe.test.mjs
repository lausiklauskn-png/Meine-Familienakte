// Ein Eingabefenster (Klaus 04.12.2026): Glocke, Buch und Notizen öffnen DASSELBE Fenster mit der passenden Art; die Chips
// schalten nur die Art (kein Seitenwechsel); im Tagebuch wird ohne Schlüsselwort ein Tagebucheintrag gespeichert.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext(DESKTOP); const page = await ctx.newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const f = page.locator("[data-notiz-fenster]");
  const art = () => f.locator("[data-notiz-art]").getAttribute("data-notiz-art");
  const platz = () => f.locator("[data-notiz-eingabe]").getAttribute("placeholder");
  const zu = async () => { await f.locator("[data-notiz-schliessen]").click(); await f.waitFor({ state: "detached" }); };
  const kopf = async (sel) => { if (!(await page.locator(sel).isVisible())) await page.locator("[data-kopf-auf]").click().catch(() => {}); await page.locator(sel).click(); await f.waitFor(); };

  await step("Glocke im Kopf: Fenster mit „Erinnerung“ vorgewählt, Chips mit Linien-Symbol (kein Emoji)", async () => {
    await kopf("[data-notiz-knopf]");
    const chips = f.locator("[data-notiz-art-wahl]");
    const woerter = await chips.allInnerTexts();
    const svg = await chips.evaluateAll((l) => l.every((b) => b.querySelector("svg")));
    soll((await art()) === "erinnerung" && woerter.map((w) => w.trim()).join() === "Erinnerung,Tagebuch,Notiz" && svg, { a: await art(), woerter, svg });
    soll(!/\p{Extended_Pictographic}/u.test(woerter.join("")), woerter);
    soll((await f.locator('[data-notiz-art-wahl="erinnerung"]').getAttribute("aria-checked")) === "true", "Chip nicht aktiv");
    soll(/Erinnere mich/.test(await platz()), await platz());
    await zu(); return "Erinnerung";
  });
  await step("Buch im Kopf: dasselbe Fenster, „Tagebuch“ aktiv, Platzhalter „Was war heute?“ – keine Tagebuch-Seite", async () => {
    await kopf('[data-kl-knopf="tagebuch"]');
    soll((await art()) === "tagebuch" && (await platz()) === "Was war heute?" && (await page.evaluate(() => location.hash)) !== "#memory", { a: await art(), p: await platz() });
    soll(await f.locator("[data-notiz-tagebuch-modus]").isVisible(), "Stimmung fehlt");
    return "Tagebuch";
  });
  await step("Chip „Notiz“ schaltet nur die Art im Fenster, Seite bleibt; „Tagebuch“ zurück", async () => {
    const vorher = await page.evaluate(() => location.hash);
    await f.locator('[data-notiz-art-wahl="notiz"]').click();
    soll((await art()) === "notiz" && /festhalten/.test(await platz()) && (await page.evaluate(() => location.hash)) === vorher, { a: await art(), p: await platz() });
    await f.locator("[data-notiz-eingabe]").fill("Zählerstand 4711");
    soll(!(await f.locator("[data-memory-erinnern]").count()), "Notiz bietet Erinnerung an");
    await f.locator('[data-notiz-art-wahl="tagebuch"]').click();
    soll((await art()) === "tagebuch" && (await f.locator("[data-notiz-eingabe]").inputValue()) === "Zählerstand 4711", "Text verloren");
    return "ohne Seitenwechsel, Text bleibt";
  });
  await step("Tagebuch ohne Schlüsselwort: Haken speichert einen Tagebucheintrag mit Stimmung, ohne Aufgabe", async () => {
    await f.locator("[data-notiz-eingabe]").fill("Heute waren wir im Zoo");
    await f.locator('[data-notiz-stimmung]').first().click();
    soll(!(await f.locator("[data-memory-erinnern]").count()), "Erinnerung im Tagebuch angeboten");
    await f.locator("[data-notiz-speichern]").click();
    await f.locator("[data-notiz-liste] li").first().waitFor({ timeout: 10000 });
    await vaultFixture(page);
    const recs = await page.evaluate(async () => { const x = window.__vaultFixture; return (await x.readLocalVaultData(await x.browserVault())).records; });
    const ev = recs.find((r) => r.recordType === "event" && /im Zoo/.test(JSON.stringify(r.data)));
    soll(ev && ev.data.stimmung && !recs.some((r) => r.recordType === "task" && r.source === ev.id), JSON.stringify(ev?.data || {}).slice(0, 300));
    await f.locator("[data-notiz-fertig]").click(); await f.waitFor({ state: "detached" });
    return `Stimmung ${ev.data.stimmung}`;
  });
  await step("Mein Kalender: „Notizen“ öffnet das Fenster als Notiz, „Tagebuch“ als Tagebuch", async () => {
    await page.locator("[data-mein-kalender-knopf]").click().catch(async () => { await page.locator("[data-kopf-auf]").click(); await page.locator("[data-mein-kalender-knopf]").click(); });
    const kal = page.locator("[data-mein-kalender]"); await kal.waitFor();
    await kal.locator("[data-mk-notizen]").click(); await f.waitFor();
    const a1 = await art(); await zu();
    await kal.locator("[data-mk-tagebuch]").click(); await f.waitFor();
    const a2 = await art(); await zu();
    soll(a1 === "notiz" && a2 === "tagebuch", { a1, a2 });
    return "Notiz · Tagebuch";
  });
  await step("Browser: keine Seitenfehler", async () => soll(!errors.filter((e) => !/Failed to load resource/.test(e)).length, errors));
} finally { await browser.close(); await app.stop(); }
summary("Ein Eingabefenster (Kalender)");
