// Klaus 2026-10-31 (Tablet, geteilte Ansicht ≈ 1000 px): „ich finde nicht mal das Wort Eingang“. Ursache: zwischen 901 und
// 1000 px lief die Menüleiste rechts aus dem Fenster (1090 px), „Käufe & Garantien“, „Dokumente“ und „Hilfe“ waren unsichtbar.
// Jetzt bricht sie dort wie bei 1001–1439 px in zwei Reihen um. Geprüft: alle neun Menüs (seit 2.28.39 mit „Termine & Aufgaben“) ganz im Fenster, Eingang erreichbar.
import { startApp, launchBrowser, ready, check, step, summary, collectErrors } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  for (const breite of [901, 960, 1000, 1024, 1280, 1440]) {
    const page = await (await browser.newContext({ viewport: { width: breite, height: 1000 }, locale: "de-DE" })).newPage();
    page.setDefaultTimeout(15000);
    const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    const lage = await page.evaluate(() => [...document.querySelectorAll(".main-navigation .nav-cluster > button")].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), l: r.left, r: r.right, sichtbar: r.width > 0 && r.left >= 0 && r.right <= window.innerWidth + 0.5 }; }));
    const weg = lage.filter((x) => !x.sichtbar).map((x) => x.t);
    check(lage.length === 8 && weg.length === 0, `${breite} px: alle acht Menüs ganz im Fenster (seit Plan HS 07.12.2026 S1 ohne „Assistenz“)`, weg.length ? `abgeschnitten: ${weg.join(", ")}` : "");
    // B13 (HS2 10.12.2026): Bereiche in der Seitenleiste links – das Untermenü steht rechts daneben, verdeckt die Leiste nicht.
    await step(`${breite} px: Untermenü steht neben der Seitenleiste (verdeckt sie nicht); Fahrzeuge und Käufe lassen sich direkt wieder schließen`, async () => {
      const erstes = page.locator(".nav-cluster > button").first();
      await erstes.click();
      try {
        const frei = await page.evaluate(() => {
          const nav = document.querySelector(".main-navigation").getBoundingClientRect();
          const menu = document.querySelector(".mega-menu").getBoundingClientRect();
          return menu.left >= nav.right - 0.5 && menu.right <= innerWidth + 0.5;
        });
        // Bei verdeckter zweiter Zeile sofort rot; keine erzwungenen Klicks,
        // die einen für Klaus nicht erreichbaren Schalter trotzdem bedienen.
        if (!frei) return false;
        for (const name of ["Fahrzeuge", "Käufe & Garantien"]) {
          const button = page.locator(".nav-cluster > button", { hasText: name });
          await button.click();
          await page.locator(".mega-intro h2", { hasText: name }).waitFor();
          await button.click();
          await page.locator(".mega-menu").waitFor({ state: "hidden" });
        }
        return true;
      } finally {
        if (await erstes.getAttribute("aria-expanded") === "true") await erstes.click();
      }
    });
    await step(`${breite} px: Dokumente → Eingang erreichbar`, async () => {
      await page.locator(".main-navigation .nav-cluster > button", { hasText: "Dokumente" }).first().click();
      await page.locator(".mega-menu button", { hasText: "Eingang" }).first().click();
      await page.locator("[data-formular-scannen]").waitFor();
      return true;
    });
    const quer = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(quer <= 0, `${breite} px: kein Querrollen`, `${quer} px`);
    check(errors.length === 0, `${breite} px: keine Seitenfehler`, errors.join(" | "));
    await page.context().close();
  }
  const handy = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "de-DE" })).newPage();
  await handy.goto(app.base, { waitUntil: "networkidle" }); await ready(handy);
  await step("390 px: linkes Menü öffnen, Fahrzeuge auf- und wieder zuklappen", async () => {
    await handy.locator(".mobile-menu-button").click();
    const fahrzeuge = handy.locator(".nav-cluster > button", { hasText: "Fahrzeuge" });
    await fahrzeuge.click();
    await handy.locator(".mega-intro h2", { hasText: "Fahrzeuge" }).waitFor();
    await fahrzeuge.click();
    await handy.locator(".mega-menu").waitFor({ state: "hidden" });
    return await handy.locator(".main-navigation.mobile-open").isVisible();
  });
  await handy.context().close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Menüleiste je Breite"));
