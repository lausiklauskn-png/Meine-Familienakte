// 2.28.38 (Klaus 08.11.2026): Kopf im geteilten Bildschirm und am Handy – nichts überlagert den Namen; Installieren
// und Abmelden stehen bis 900 px hinter dem Pfeil ‹ in einer Leiste, › schließt. Breiter stehen alle Knöpfe direkt da.
// 2.28.39 (Vorschau neugestaltung Punkt 2/3): kein Drucker und kein ⟳ mehr im Kopf, dafür „Ablegen“; am Handy ein Wort unter jedem Symbol.
import { startApp, launchBrowser, ready, check, step, summary, collectErrors } from "./_harness.mjs";
// step() wertet einen zurückgegebenen Text als grün; darum scheitert soll() mit einer Ausnahme.
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };
const S = process.env.KOPF_BILDER || "";
const app = await startApp();
const browser = await launchBrowser();
const sichtbar = (page, sel) => page.locator(sel).evaluateAll((l) => l.some((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && getComputedStyle(e).display !== "none" && getComputedStyle(e).visibility !== "hidden"; }));
try {
  for (const breite of [360, 390, 640, 1280]) {
    const context = await browser.newContext({ viewport: { width: breite, height: 800 }, deviceScaleFactor: 1, hasTouch: breite < 900, locale: "de-DE" });
    const page = await context.newPage(); const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await step(`${breite} px: der Name „FAMILIENAKTE“ wird von keinem Knopf überdeckt`, async () => {
      const r = await page.evaluate(() => { const t = document.querySelector(".site-brand > span:last-child").getBoundingClientRect(); const a = [...document.querySelectorAll(".kl-reihe > *, .header-actions > .kl-mehr")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getBoundingClientRect().left); return { ende: t.right, knoepfe: Math.min(...a) }; });
      const ganz = await page.evaluate(() => { const s = document.querySelector(".site-brand strong"); return s.scrollWidth <= s.clientWidth + 1; });
      return soll(r.ende <= r.knoepfe + 1 && ganz, { ...r, ganz });
    });
    if (S) await page.screenshot({ path: `${S}/kopf-${breite}-zu.png`, clip: { x: 0, y: 0, width: breite, height: 80 } });
    // Plan Punkt 10 (Klaus 02.12.2026): Kopfleiste selbst einrichten – Pfeil öffnet das Menü mit dem Rest (auch Abmelden), × und Tipp daneben schließen.
    await step(`${breite} px: Pfeil sichtbar, Abmelden nicht in der Leiste`, async () => soll(await sichtbar(page, "[data-kopf-auf]") && !(await sichtbar(page, ".kl-reihe :is(.logout-button, .login-button)")), "Pfeil fehlt oder Abmelden oben"));
    await step(`${breite} px: Pfeil öffnet das Menü mit Abmelden; × schließt`, async () => {
      await page.locator("[data-kopf-auf]").click(); await page.waitForTimeout(300);
      const auf = await sichtbar(page, ".kl-menue :is(.logout-button, .login-button)") && await sichtbar(page, "[data-kopf-zu]");
      if (S) await page.screenshot({ path: `${S}/kopf-${breite}-auf.png`, clip: { x: 0, y: 0, width: breite, height: 300 } });
      await page.locator("[data-kopf-zu]").click(); await page.waitForTimeout(300);
      return soll(auf && (await page.locator("[data-kl-menue]").count()) === 0, { auf });
    });
    await step(`${breite} px: Tipp daneben schließt das Menü`, async () => {
      await page.locator("[data-kopf-auf]").click(); await page.waitForTimeout(200);
      await page.mouse.click(Math.round(breite / 2), 600); await page.waitForTimeout(300);
      return soll((await page.locator("[data-kopf-leiste]").getAttribute("data-kopf-leiste")) === "zu", "bleibt offen");
    });
    await step(`${breite} px: kein Drucker oben ab Werk`, async () => soll((await page.locator('.kl-reihe [data-kl-id="drucken"]').count()) === 0, "Drucker oben"));
    if (breite <= 600) {
      await step(`${breite} px: höchstens drei Knöpfe oben, ohne Wörter (Klaus 02.12.)`, async () => {
        const n = await page.locator(".kl-reihe .kl-k").count(); const w = await page.evaluate(() => [...document.querySelectorAll(".kl-reihe .kopf-wort")].filter((e) => e.getBoundingClientRect().width > 0).length);
        return soll(n <= 3 && w === 0, { n, w });
      });
    } else {
      await step(`${breite} px: „Ablegen“ oben, Wörter unter den Symbolen`, async () => soll(await sichtbar(page, ".kl-reihe [data-ablegen-knopf]") && await sichtbar(page, ".kl-reihe .kopf-wort"), "Ablegen oder Wörter fehlen"));
    }
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${breite} px: Seite läuft nicht quer`);
    check(errors.length === 0, `${breite} px: keine Seitenfehler`, errors.join(" | "));
    await context.close();
  }
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Kopf mit Aufklappleiste"));
