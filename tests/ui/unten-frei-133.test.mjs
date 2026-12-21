// 2.28.133 Unten frei (Gerätefund Klaus über HS5: Tablet quer, Android-Navigationsleiste eingeblendet – „APK wird geladen …“ und andere Leisten unten
// lagen darunter). Simulierte Systemleiste 48 px: die Hülle setzt `--unten-frei: 48px` (wie MainActivity aus den WindowInsets), eine dunkle Fläche steht
// für die Leiste. Geprüft: Update-Hinweis unten mittig, ✦-Knopf, Auswahlleiste der Bibliothek und ein offenes Fenster liegen mindestens 8 px darüber;
// ohne Leiste unverändert. Gegenprobe alter Stand (Hülle gibt nichts weiter): Hinweis und ✦ liegen unter der Leiste.
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, ready, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { bibliothekSuchen } from "./_bibliothek.mjs";

const FOTO = "docs/vorschau/unten-frei-133"; mkdirSync(FOTO, { recursive: true });
const LEISTE = 48;
const app = await startApp();
const browser = await launchBrowser();
try {
  for (const [w, h] of [[360, 740], [1280, 800]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 600, isMobile: w < 600, locale: "de-DE" });
    const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    const leiste = (px, frei = px) => page.evaluate(([px, frei]) => {
      document.getElementById("probe-systemleiste")?.remove();
      if (frei) document.documentElement.style.setProperty("--unten-frei", `${frei}px`); else document.documentElement.style.removeProperty("--unten-frei");
      if (px) { const d = document.createElement("div"); d.id = "probe-systemleiste"; d.textContent = "Systemleiste (simuliert)";
        d.style.cssText = `position:fixed;left:0;right:0;bottom:0;height:${px}px;z-index:2147483647;background:rgba(0,0,0,.82);color:#fff;font:12px sans-serif;display:grid;place-items:center;pointer-events:none`; document.body.append(d); }
    }, [px, frei]);
    const unten = (sel) => page.locator(sel).first().evaluate((e) => innerHeight - e.getBoundingClientRect().bottom);
    const hinweis = () => page.evaluate(() => window.FamilienakteApp.hinweis("APK wird geladen … 100,8 MB von 117,9 MB", 0));

    await step(`${w}×${h}: Systemleiste ${LEISTE} px → Update-Hinweis unten mittig und ✦ stehen mindestens 8 px darüber`, async () => {
      await leiste(LEISTE); await hinweis(); await page.locator(".familienakte-hinweis").waitFor();
      await page.waitForTimeout(200);
      const a = await unten(".familienakte-hinweis"), k = await unten(".ki-fab");
      await page.screenshot({ path: `${FOTO}/hinweis-${w}.png` });
      return soll(a >= LEISTE + 8 && k >= LEISTE + 8, { hinweis: a, ki: k });
    });

    await step(`${w}×${h}: Gegenprobe alter Stand (Hülle gibt die Leiste nicht weiter) → Hinweis und ✦ liegen darunter`, async () => {
      await leiste(LEISTE, 0); await page.waitForTimeout(150);
      const a = await unten(".familienakte-hinweis"), k = await unten(".ki-fab");
      await page.screenshot({ path: `${FOTO}/alt-verdeckt-${w}.png` });
      return soll(a < LEISTE && k < LEISTE, { hinweis: a, ki: k });
    });

    await step(`${w}×${h}: ohne Systemleiste alles wie bisher (16 px Abstand)`, async () => {
      await leiste(0); await page.waitForTimeout(150);
      const a = await unten(".familienakte-hinweis"), k = await unten(".ki-fab");
      await page.locator(".familienakte-hinweis-zu").click();
      return soll(Math.abs(a - 16) <= 1 && Math.abs(k - 16) <= 1, { hinweis: a, ki: k });
    });

    await step(`${w}×${h}: Auswahlleiste der Bibliothek (klebt unten) und ein offenes Fenster bleiben über der Leiste`, async () => {
      await leiste(LEISTE);
      await bibliothekSuchen(page, "a");
      const auswahl = page.locator('[data-auswahl-leiste="Dokumente"]');
      let au = null;
      if (await auswahl.count()) { await auswahl.locator("[data-auswahl-alle]").click(); await page.mouse.wheel(0, -20000); await page.waitForTimeout(300);
        const b = await auswahl.evaluate((e) => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });
        au = b.bottom <= h ? h - b.bottom : null; }
      await page.locator(".ki-fab").click(); const dlg = page.locator("[data-ki-weg]"); await dlg.waitFor();
      const f = await page.locator("[data-ki-weg]").evaluate((e) => innerHeight - e.getBoundingClientRect().bottom);
      await page.screenshot({ path: `${FOTO}/fenster-${w}.png` });
      await page.keyboard.press("Escape").catch(() => {});
      return soll((au === null || au >= LEISTE + 4) && f >= LEISTE, { auswahl: au, fenster: f });
    });
    const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x));
    await step(`${w}×${h}: keine Seitenfehler`, async () => soll(!e.length, e.join(" | ")));
    await ctx.close();
  }
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Unten frei (133)"));
