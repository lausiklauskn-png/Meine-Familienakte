// Kalender-Ansichten (Klaus 02.12.2026, Vorschau Fassung 5 „So ist okay.“): Tag · Woche · 2/3 Wochen · Monat · Jahr, Liste des Zeitraums,
// Termin „von – bis“ als Balken über mehrere Tage, 20 Farben in zwei vollen Reihen, Vollbild, „Alle offenen“, Notizen/Tagebuch oben (P7).
import { startApp, launchBrowser, DESKTOP, HANDY, ready, step, summary, collectErrors, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp();
const browser = await launchBrowser();
const register = async (page) => { await vaultFixture(page); return page.evaluate(async () => { const f = window.__vaultFixture; return (await f.readLocalVaultData(await f.browserVault())).records; }); };
try {
  const context = await browser.newContext(DESKTOP);
  const page = await context.newPage(); const errors = collectErrors(page);
  await page.clock.install({ time: new Date(2026, 11, 2, 10, 0) });
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const kal = page.locator("[data-mein-kalender]");
  await page.locator("[data-mein-kalender-knopf]").click(); await kal.waitFor();

  await step("Sechs Ansichten, ab Werk Monat; Leiste links (breit), Notizen und Tagebuch oben, „Kalender verbinden“ ganz unten", async () => {
    const knoepfe = await kal.locator("[data-mk-ansicht-knopf]").evaluateAll((l) => l.map((b) => b.dataset.mkAnsichtKnopf));
    const ansicht = await kal.getAttribute("data-mk-ansicht");
    const leiste = await kal.locator("[data-mk-ansichten]").evaluate((n) => getComputedStyle(n).flexDirection);
    const oben = (await kal.locator("[data-mk-notizen]").count()) === 1 && (await kal.locator("[data-mk-tagebuch]").count()) === 1;
    const unten = await page.evaluate(() => { const e = document.querySelector("#erledigte-fristen"), v = document.querySelector("#kalender-verbinden"); return !!e && !!v && !!(e.compareDocumentPosition(v) & 4); });
    return soll(knoepfe.join() === "tag,woche,w2,w3,monat,jahr" && ansicht === "monat" && leiste === "column" && oben && unten, { knoepfe, ansicht, leiste, oben, unten });
  });
  await step("Termin „von – bis“ mit Farbe: drei Tage, Farbe Grün – steht im Register und als ein Balken über drei Tage", async () => {
    await kal.locator('[data-mk-tag="2026-12-21"]').first().click();
    await kal.locator("[data-mk-neu]").click();
    await kal.locator("[data-mk-titel]").fill("Urlaub an der See");
    await kal.locator("[data-mk-bis]").fill("2026-12-23");
    const punkte = await kal.locator("[data-mk-farbe]").count();
    const reihen = await kal.locator("[data-mk-farben]").evaluate((n) => getComputedStyle(n).gridTemplateColumns.split(" ").length);
    await kal.locator('[data-mk-farbe="gruen"]').click();
    await kal.locator("[data-mk-speichern]").click();
    await kal.locator("[data-mk-eintrag]", { hasText: "Urlaub an der See" }).first().waitFor({ timeout: 8000 });
    const t = (await register(page)).find((r) => r.data?.title === "Urlaub an der See");
    const b = await kal.locator(`[data-mk-balken="${t?.id}"]`).first().evaluate((n) => ({ col: n.style.gridColumn, farbe: getComputedStyle(n).backgroundColor }));
    return soll(t?.data.bisTag === "2026-12-23" && t?.data.farbe === "gruen" && punkte % reihen === 0 && punkte / reihen === 2 && /span 3/.test(b.col) && b.farbe === "rgb(63, 138, 58)", { data: t?.data, punkte, reihen, b });
  });
  await step("Liste je Zeitraum: Monat zeigt den Termin, Woche davor nicht; ‹ › blättert; „Alle offenen“ zeigt alles", async () => {
    const imMonat = await kal.locator('[data-mk-liste="zeitraum"] [data-mk-eintrag]', { hasText: "Urlaub" }).count();
    await kal.locator('[data-mk-ansicht-knopf="woche"]').click();
    await kal.locator("[data-mk-heute]").click();
    const woche = await kal.locator("[data-mk-monat]").innerText();
    const inWoche = await kal.locator('[data-mk-eintrag]', { hasText: "Urlaub" }).count();
    await kal.locator('[data-mk-umfang="alle"]').click();
    const alle = await kal.locator('[data-mk-liste="alle"] [data-mk-eintrag]', { hasText: "Urlaub" }).count();
    await kal.locator('[data-mk-umfang="zeitraum"]').click();
    return soll(imMonat === 1 && /KW 49/.test(woche) && inWoche === 0 && alle === 1, { imMonat, woche, inWoche, alle });
  });
  await step("Tag/Woche als Zeitraster mit Stunden; Jahr mit 12 Monaten, Tipp auf einen Monat öffnet ihn", async () => {
    const raster = await kal.locator(".mk-raster-zeit .mk-stunden span").count();
    await kal.locator('[data-mk-ansicht-knopf="jahr"]').click();
    const monate = await kal.locator("[data-mk-jahr-monat]").count();
    await kal.locator('[data-mk-jahr-monat="2026-03-01"]').click();
    const titel = await kal.locator("[data-mk-monat]").innerText();
    return soll(raster === 14 && monate === 12 && /März 2026/.test(titel) && (await kal.getAttribute("data-mk-ansicht")) === "monat", { raster, monate, titel });
  });
  await step("Gewählte Ansicht bleibt nach dem Neuladen", async () => {
    await kal.locator('[data-mk-ansicht-knopf="w2"]').click();
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    await page.locator("[data-mein-kalender-knopf]").click(); await kal.waitFor();
    return soll((await kal.getAttribute("data-mk-ansicht")) === "w2", await kal.getAttribute("data-mk-ansicht"));
  });
  await step("Vollbild: Kalender füllt den Bildschirm, Liste darunter; Esc schließt", async () => {
    await kal.locator("[data-mk-voll]").click();
    const voll = await kal.evaluate((n) => { const r = n.getBoundingClientRect(); return { pos: getComputedStyle(n).position, w: r.width, h: r.height }; });
    await page.keyboard.press("Escape");
    const zu = await kal.evaluate((n) => getComputedStyle(n).position);
    return soll(voll.pos === "fixed" && voll.w >= 1400 && voll.h >= 950 && zu !== "fixed", { voll, zu });
  });
  await step("Termin ändern: Stift zeigt „bis“ und Farbe; Farbe wechseln speichert", async () => {
    await kal.locator('[data-mk-umfang="alle"]').click();
    await kal.locator("[data-mk-eintrag]", { hasText: "Urlaub" }).locator("[data-mk-aendern]").click();
    const dlg = page.locator("[data-termin-bearbeiten]"); await dlg.waitFor();
    const bis = await dlg.locator("[data-tb-bis]").inputValue();
    await dlg.locator('[data-mk-farbe="blau"]').click();
    await dlg.locator("[data-tb-speichern]").click(); await dlg.waitFor({ state: "detached" });
    const t = (await register(page)).find((r) => r.data?.title === "Urlaub an der See");
    return soll(bis === "2026-12-23" && t?.data.farbe === "blau" && t?.data.bisTag === "2026-12-23", { bis, data: t?.data });
  });
  await step("Browser: keine Seitenfehler", async () => soll(!errors.filter((e) => !/Failed to load resource/.test(e)).length, errors));
  await context.close();

  const handy = await browser.newContext(HANDY);
  const p2 = await handy.newPage();
  await p2.goto(app.base, { waitUntil: "networkidle" }); await ready(p2);
  await step("Handy: Ansichten als Reihe über dem Kalender mit kurzen Wörtern, Balken ohne Text, nichts ragt hinaus", async () => {
    if (!(await p2.locator("[data-mein-kalender-knopf]").isVisible())) await p2.locator("[data-kopf-auf]").click(); /* Handy: Kalender hinter dem Pfeil */ await p2.locator("[data-mein-kalender-knopf]").click(); const k = p2.locator("[data-mein-kalender]"); await k.waitFor();
    const reihe = await k.locator("[data-mk-ansichten]").evaluate((n) => getComputedStyle(n).flexDirection);
    const kurz = await k.locator('[data-mk-ansicht-knopf="w2"] .mk-kurz').isVisible();
    const breit = await p2.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    return soll(reihe === "row" && kurz && breit, { reihe, kurz, breit });
  });
  await handy.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Kalender-Ansichten"));
