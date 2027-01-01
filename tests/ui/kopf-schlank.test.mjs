// B13 (HS2 10.12.2026, Klaus: „der FA-Kopf auf allen Seiten wird schlank wie in PA Pro“). Kopf eine schmale Zeile (Logo, Name,
// Fassung klein, Symbolknöpfe mit kleinem Wort, ⋯), Bereiche ab 601 px in einer einklappbaren Seitenleiste (Symbole, offen mit Text),
// am Handy hinter dem Menüknopf; Suche eine kompakte Zeile (Erklärung hinter ⓘ), Zurück/Vor + Pfad eine Zeile (Handy: Zurück +
// letzter Teil), Seitentitel ohne Kasten. Ziel: Kopf + Suche + Pfad ≤ 20 % der Höhe bei 360×740, ≤ 18 % bei 1280×800.
// Gegenprobe: jede bisherige Route des Menüs öffnet dieselbe Seite (Aufnahme vor dem Umbau: kopf-schlank-routen.json).
import { readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, fail, menuEintrag } from "./_harness.mjs";
import { menueRouten } from "./_menue-routen.mjs";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };
const ALT = JSON.parse(readFileSync(new URL("./kopf-schlank-routen.json", import.meta.url), "utf8"));

// Unterkante von Kopf, Suche und Pfad (das Tiefste davon) in px vom oberen Rand – auf der Startseite und einer Unterseite.
export const kopfMessen = (page) => page.evaluate(() => {
  const unten = (sel) => { const el = document.querySelector(sel); if (!el || !el.getClientRects().length || getComputedStyle(el).visibility === "hidden") return 0; return Math.round(el.getBoundingClientRect().bottom + scrollY); };
  const teile = { kopf: unten(".site-header"), suche: unten(".search-command-bar"), pfad: unten(".breadcrumb") };
  return { ...teile, bis: Math.max(...Object.values(teile)), hoehe: innerHeight };
});

const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext(DESKTOP), UHR = process.env.UHR ? new Date(`${process.env.UHR}T10:00:00`) : null, heuer = (UHR || new Date()).getFullYear(); if (UHR) await ctx.clock.setSystemTime(UHR);
  const page = await ctx.newPage(); page.setDefaultTimeout(15000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);

  for (const [w, h, grenze] of [[1280, 800, 0.18], [360, 740, 0.20]]) {
    await step(`${w}×${h}: Kopf + Suche + Pfad ≤ ${Math.round(grenze * 100)} % der Höhe (Startseite und Dokumentenbibliothek)`, async () => {
      await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => scrollTo(0, 0));
      const aus = [];
      for (const ziel of ["Startseite", "Dokumentenbibliothek"]) {
        await menuEintrag(page, ziel); await page.keyboard.press("Escape").catch(() => {});
        if (await page.locator(".main-navigation.mobile-open").count()) await page.locator(".mobile-menu-button").click();
        // Foto im Werkszustand: Seitenleiste nur Symbole (der Menü-Helfer der Proben klappt sie auf)
        if (w > 600 && !(await page.locator(".main-navigation.menue-zu").count())) await page.locator("[data-menue-einklappen]").click();
        await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
        const m = await kopfMessen(page);
        await page.screenshot({ path: `docs/vorschau/kopf-schlank/${ziel === "Startseite" ? "start" : "bibliothek"}-${w}.png` });
        soll(m.bis <= h * grenze, { ziel, ...m });
        aus.push(`${ziel}: bis ${m.bis}px (${Math.round(m.bis / h * 100)} %)`);
      }
      return aus.join(" · ");
    });
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await step("Alle Bereiche und Untermenüs erreichbar; jede bisherige Route öffnet dieselbe Seite (Gegenprobe gegen die Aufnahme vor dem Umbau)", async () => {
    const neu = await menueRouten(page);
    /* Die Aufnahme ist von 2026; das Jahr-Menü der Steuermappe zeigt dieses und das letzte Jahr und die Jahre der Beispielbelege (2025, 2026) */ const jahre = [...new Set([heuer, heuer - 1, 2026, 2025])].sort((x, y) => y - x).join(""); const soll26 = ALT.map((a) => ({ ...a, ziel: a.ziel.replace("Steuermappe20262025", `Steuermappe${jahre}`) }));
    const fehlt = soll26.filter((a) => !neu.some((n) => n.bereich === a.bereich && n.punkt === a.punkt && n.ziel === a.ziel));
    soll(neu.length === ALT.length && !fehlt.length, { neu: neu.length, alt: ALT.length, fehlt: fehlt.slice(0, 5), neuBeispiel: neu.slice(0, 3) });
    return `${neu.length} Ziele wie vorher, alle mit derselben Seite`;
  });
  await step("Fotos: Seitenleiste aufgeklappt mit Untermenü (1280), Menü hinter dem Menüknopf (360)", async () => {
    await page.setViewportSize({ width: 1280, height: 800 });
    if (await page.locator(".main-navigation.menue-zu").count()) await page.locator("[data-menue-einklappen]").click();
    await page.locator(".main-navigation .nav-cluster > button", { hasText: "Dokumente" }).click();
    await page.locator(".mega-menu").waitFor();
    const lage = await page.evaluate(() => { const n = document.querySelector(".main-navigation").getBoundingClientRect(), m = document.querySelector(".mega-menu").getBoundingClientRect(); return { leiste: Math.round(n.width), menueLinks: Math.round(m.left), leisteRechts: Math.round(n.right) }; });
    await page.screenshot({ path: "docs/vorschau/kopf-schlank/seitenleiste-offen-1280.png" });
    await page.keyboard.press("Escape"); await page.locator(".main-navigation .nav-cluster > button", { hasText: "Dokumente" }).click();
    await page.locator("[data-menue-einklappen]").click();
    const hp = await (await browser.newContext({ ...DESKTOP, viewport: { width: 360, height: 740 } })).newPage();
    await hp.goto(app.base, { waitUntil: "networkidle" }); await ready(hp);
    await hp.locator(".mobile-menu-button").click(); await hp.waitForTimeout(300);
    await hp.screenshot({ path: "docs/vorschau/kopf-schlank/menue-360.png" });
    const handy = await hp.locator(".main-navigation .nav-cluster > button").filter({ visible: true }).count();
    const breit = await hp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    soll(breit, "Handy schiebt seitlich");
    await hp.context().close();
    return soll(lage.leiste >= 200 && lage.menueLinks >= lage.leisteRechts - 1 && handy === 8, { lage, handy }) && `Leiste ${lage.leiste}px, Untermenü daneben; Handy: 8 Bereiche im Menü`;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")) && "keine"; });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Schlanker Kopf (B13)"));
