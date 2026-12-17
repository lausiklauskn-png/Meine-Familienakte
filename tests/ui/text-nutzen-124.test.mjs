// 2.28.124 (DO „PDF mit Text“ im Organizer): DO_RAHMEN.textNutzen = { lesen, waehlen } – dieselbe Wahl wie Einstellungen › Texterkennung ›
// „PDF mit Text“ (Speicher familienakte-stapel-text-nutzen-v1), synchron in beide Richtungen; Änderungen kommen im Rahmen als
// Ereignis „do-rahmen-text-nutzen“ an. Gegenprobe: alter Stand (__textNutzenAlt) → kein DO_RAHMEN.textNutzen. Nur erfundene Daten (keine).
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, fail, soll } from "./_harness.mjs";

const app = await startApp(); const browser = await launchBrowser();
async function akte({ alt } = {}) {
  const ctx = await browser.newContext(DESKTOP);
  if (alt) await ctx.addInitScript(() => { window.__textNutzenAlt = true; });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await page.locator("[data-ablegen-knopf]").click();
  await page.locator('[data-ablegen="organizer"]').click();
  await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  return { ctx, page, fr: page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url())) };
}
try {
  const { ctx, page, fr } = await akte();
  await fr.evaluate(() => { window.__textEreignisse = []; addEventListener("do-rahmen-text-nutzen", (e) => window.__textEreignisse.push(e.detail)); });
  await step("DO_RAHMEN.textNutzen: ab Werk „Vorhandenen Text nutzen“ (true); waehlen(false) schreibt „nein“ in den Speicher der Akte, Ereignis im Rahmen", async () => {
    const r = await fr.evaluate(() => ({ typ: typeof window.DO_RAHMEN?.textNutzen?.lesen, ab: window.DO_RAHMEN.textNutzen.lesen() }));
    await fr.evaluate(() => window.DO_RAHMEN.textNutzen.waehlen(false));
    const wert = await page.evaluate(() => localStorage.getItem("familienakte-stapel-text-nutzen-v1"));
    const danach = await fr.evaluate(() => ({ l: window.DO_RAHMEN.textNutzen.lesen(), e: window.__textEreignisse.slice() }));
    return soll(r.typ === "function" && r.ab === true && wert === "nein" && danach.l === false && danach.e.join() === "false", { r, wert, danach }) && `ab Werk ${r.ab} → ${wert}, Ereignis ${danach.e}`;
  });
  await step("Einstellungen › Texterkennung › „PDF mit Text“ folgt der Wahl aus dem Organizer; Wahl in der Akte kommt im Rahmen an", async () => {
    await page.locator("[data-organizer-zurueck]").click();
    await footer(page, "Einstellungen");
    const karte = page.locator("[data-texterkennung-text-karte]"); await karte.scrollIntoViewIfNeeded();
    const selbst = await page.locator('[data-texterkennung-text-wahl="selbst"]').isChecked();
    await page.locator('[data-texterkennung-text-wahl="nutzen"]').locator("..").click();
    const r = await fr.evaluate(() => ({ l: window.DO_RAHMEN.textNutzen.lesen(), e: window.__textEreignisse.slice() }));
    // Wahl aus dem Rahmen, während die Karte offen ist → Karte springt um (kein Neuladen)
    await fr.evaluate(() => window.DO_RAHMEN.textNutzen.waehlen(false));
    await page.locator('[data-texterkennung-text-wahl="selbst"]:checked').waitFor({ timeout: 5000 });
    return soll(selbst && r.l === true && r.e.join() === "false,true", { selbst, r }) && `Karte „selbst“ ${selbst} → nutzen → lesen() ${r.l}, Ereignisse ${r.e}; Rahmen → Karte „selbst“`;
  });
  await step("waehlen nimmt nur true als „nutzen“ (Fremdwerte → selbst lesen), lesen() bleibt boolesch", async () => {
    const r = await fr.evaluate(() => { const t = window.DO_RAHMEN.textNutzen; t.waehlen(true); const a = t.lesen(); t.waehlen("ja"); const b = t.lesen(); t.waehlen(true); return { a, b, c: t.lesen() }; });
    return soll(r.a === true && r.b === false && r.c === true, r) && JSON.stringify(r);
  });
  await step("hoeren(f) (DO #183): f(true/false) bei jeder Änderung, auch aus der Akte; nach dem Abmelden kein Aufruf mehr", async () => {
    await fr.evaluate(() => { window.__hoeren = []; window.__ab = window.DO_RAHMEN.textNutzen.hoeren((an) => window.__hoeren.push(an)); window.DO_RAHMEN.textNutzen.waehlen(false); });
    await page.locator('[data-texterkennung-text-wahl="nutzen"]').locator("..").click();
    const vorAb = await fr.evaluate(() => window.__hoeren.slice());
    await fr.evaluate(() => { window.__ab(); window.DO_RAHMEN.textNutzen.waehlen(false); });
    const r = await fr.evaluate(() => ({ l: window.__hoeren.slice(), typ: typeof window.__ab, leer: typeof window.DO_RAHMEN.textNutzen.hoeren(null) }));
    return soll(vorAb.join() === "false,true" && r.l.join() === "false,true" && r.typ === "function" && r.leer === "function", { vorAb, r }) && `vor dem Abmelden ${vorAb}, danach ${r.l}`;
  });
  await ctx.close();
  await step("Gegenprobe alter Stand (__textNutzenAlt): kein DO_RAHMEN.textNutzen (der Organizer nimmt seine eigene Wahl)", async () => {
    const g = await akte({ alt: true });
    const t = await g.fr.evaluate(() => ({ text: typeof window.DO_RAHMEN?.textNutzen, lesart: typeof window.DO_RAHMEN?.lesart }));
    await g.ctx.close();
    return soll(t.text === "undefined" && t.lesart === "object", t) && JSON.stringify(t);
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Organizer: PDF mit Text (2.28.124)"));
