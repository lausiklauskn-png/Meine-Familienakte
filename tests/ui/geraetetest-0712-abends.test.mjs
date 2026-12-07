// Gerätetest 07.12.2026 abends (Klaus' Handybilder 5–8, Fold 7 außen 412 px; HS an S1): Überdeckungen messen.
// (a) Kopfleisten-Menü und Schriftgrößen-Fenster: immer nur eines offen, das Schriftfeld ganz im Bild.
// (b) Griff der Seitenleiste rechts: liegt nur im Seitenrand, nicht über dem Inhalt (Startseite, Mein Kalender).
// (c) ✦-Knopf: liegt nicht über einem offenen Fenster.
import { startApp, launchBrowser, HANDY, ready, step, soll, summary, collectErrors, footer } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const page = await (await browser.newContext({ ...HANDY, viewport: { width: 412, height: 915 } })).newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const breite = 412;

  await step("(a) Schriftgröße aus dem Kopfleisten-Menü: nur ein Fenster sichtbar, Schriftfeld ganz im Bild", async () => {
    await page.evaluate(() => window.scrollTo(0, 0));
    const knopf = page.locator("[data-pro-schrift-knopf]");
    if (!(await knopf.isVisible())) await page.locator("[data-kopf-auf]").click();
    await knopf.waitFor({ state: "visible" });
    const imMenue = (await page.locator("[data-kl-menue] [data-pro-schrift-knopf]").count()) > 0;
    await knopf.click(); await page.waitForTimeout(250);
    const feld = await page.locator(".pro-schrift-feld:not([hidden])").evaluate((f) => { const r = f.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), sichtbar: getComputedStyle(f).visibility }; });
    const menue = imMenue ? await page.locator("[data-kl-menue]").evaluate((m) => getComputedStyle(m).visibility) : "—";
    // Was oben auf dem Feld liegt, ist das Feld selbst (nichts anderes darüber).
    const oben = await page.evaluate(() => { const f = document.querySelector(".pro-schrift-feld:not([hidden])"); const r = f.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return f.contains(e); });
    await page.mouse.click(200, 700); await page.waitForTimeout(200);
    const zu = await page.locator(".pro-schrift-feld:not([hidden])").count();
    return soll(feld.l >= 0 && feld.r <= breite && feld.sichtbar === "visible" && (!imMenue || menue === "hidden") && oben && zu === 0, { imMenue, feld, menue, oben, zu });
  });

  const griffFrei = async (wo) => {
    const r = await page.evaluate(() => {
      const m = document.querySelector(".site-main"), cs = getComputedStyle(m), mr = m.getBoundingClientRect();
      const g = document.querySelector(".seitenleiste-griff")?.getBoundingClientRect();
      return { inhaltRechts: Math.round(mr.right - parseFloat(cs.paddingRight)), griffLinks: g ? Math.round(g.left) : null, griffBreite: g ? Math.round(g.width) : null };
    });
    return soll(r.griffLinks === null || r.griffLinks >= r.inhaltRechts, { wo, ...r });
  };
  await step("(b) Startseite: Griff der Seitenleiste liegt nur im Seitenrand", async () => { await page.keyboard.press("Escape"); return griffFrei("Startseite"); });
  await step("(b) Mein Kalender: Griff liegt nicht über Kalender und Liste", async () => {
    await footer(page, "Mein Kalender"); await page.locator("[data-mein-kalender]").waitFor({ timeout: 10000 }).catch(() => {});
    return griffFrei("Mein Kalender");
  });

  await step("(c) ✦ liegt nicht über dem offenen Fenster „Termin“ (wie Bild 8) und kommt nach dem Schließen wieder", async () => {
    const vorher = await page.locator(".ki-fab").isVisible();
    // Bild 8: das Fenster „Frist“ = Stift an einem Termin in Mein Kalender (TerminBearbeiten), fast so hoch wie der Bildschirm.
    await footer(page, "Mein Kalender"); 
    await page.locator("[data-mk-aendern]").first().waitFor({ state: "attached", timeout: 10000 });
    await page.evaluate(() => document.querySelector("[data-mk-aendern]").click());
    const fenster = page.locator(".modal-backdrop .modal").last(); await fenster.waitFor();
    const box = await fenster.boundingBox();
    const fab = await page.locator(".ki-fab").isVisible() ? await page.locator(".ki-fab").boundingBox() : null;
    const ueber = !!(fab && box && fab.x < box.x + box.width && fab.x + fab.width > box.x && fab.y < box.y + box.height && fab.y + fab.height > box.y);
    await page.keyboard.press("Escape"); await page.locator(".modal button[aria-label='Fenster schließen'], .modal button[aria-label='Schließen']").last().click().catch(() => {});
    await page.waitForTimeout(300);
    const nachher = (await page.locator(".modal-backdrop:not(.ki-schwebt)").count()) === 0 ? await page.locator(".ki-fab").isVisible() : "Fenster noch offen";
    return soll(vorher && !ueber && nachher === true, { vorher, fab, box, ueber, nachher });
  });
  await step("Keine Seitenfehler", async () => soll(!errors.length, errors));
} catch (error) { console.log("Abbruch:", error?.message || error); process.exitCode = 1; }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Gerätetest 07.12. abends") || process.exitCode || 0);
