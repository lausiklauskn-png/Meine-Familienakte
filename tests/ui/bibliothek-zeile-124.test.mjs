// 2.28.124 (Klaus, geteilter Tablet-Bildschirm ≈ 1000 px: Titel „Abrec…“, „0908…“): in der Bibliothekszeile hat der Titel Vorrang (≥ 60 %
// der Zeile), die Bereichs-Spalte entfällt im eigenen Bereich und bei schmaler Liste, die Symbolknöpfe klappen bei Tablet-Breite zu
// „Auge + ⋯“ zusammen. 1000×1100, 1280×800, 360×740; Fotos nach docs/vorschau/bibliothek-124/. Gegenprobe: alter Stand (main) rot.
// Alle Daten erfunden.
import path from "node:path";
import { startApp, launchBrowser, ready, footer, step, summary, fail, soll, ROOT } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { aktionszeilenPruefen } from "./_aktionszeile.mjs";

const app = await startApp(); const browser = await launchBrowser();
const BEREICH = "Arbeit & Beruf", TITEL = "Abrechnung · Muster Post AG Besoldungszentrum · 2";
async function seite(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: "de-DE", ...(w <= 400 ? { isMobile: true, hasTouch: true } : {}) });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async (ber) => { const f = window.__vaultFixture, hh = await f.browserVault();
    for (let i = 0; i < 4; i++) await f.saveLocalDocument(hh, new File([`Erfundene Abrechnung ${i}`], `abr${i}.txt`, { type: "text/plain" }), { category: ber, documentDate: `1997-02-2${i}`, notes: `FaWoGa: ${ber}`, titel: `Abrechnung · Muster Post AG Besoldungszentrum · 2${i}.02.1997` }); }, BEREICH);
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await footer(page, "Dokumentenbibliothek");
  await page.locator("#bibliothek-suche").fill("Besoldungszentrum"); await page.waitForTimeout(800);
  return { ctx, page };
}
const messen = (page) => page.evaluate(() => [...document.querySelectorAll("[data-bibliothek-liste] [data-bibliothek-zeile]")].slice(0, 4).map((e) => {
  const t = e.querySelector(".library-zeile-titel");
  // sichtbare Zeichen: FlachText teilt in Anfang/Ende (Mitte „…“) – je Teil Länge × sichtbare Breite / volle Breite
  const teile = [...t.querySelectorAll(".flach-a, .flach-e")];
  const sichtbarZ = teile.reduce((n, x) => n + Math.floor(x.textContent.length * Math.min(1, x.clientWidth / Math.max(x.scrollWidth, 1))), 0);
  const sichtbar = (el) => !!el && getComputedStyle(el).display !== "none" && el.getBoundingClientRect().width > 0;
  return { zeichen: sichtbarZ, anteil: Math.round(100 * t.getBoundingClientRect().width / e.getBoundingClientRect().width),
    hoehe: Math.round(e.getBoundingClientRect().height), bereich: sichtbar(e.querySelector(".library-zeile-bereich")), schmal: sichtbar(e.querySelector(".library-zeile-knoepfe .nur-schmal")), tipp: t.getAttribute("title") };
}));
try {
  for (const [w, h] of [[1000, 1100], [1280, 800], [360, 740]]) {
    const { ctx, page } = await seite(w, h);
    await step(`${w}×${h}: Titel hat Vorrang (≥ 60 % der Zeile, mindestens 40 Zeichen sichtbar, am Handy 25), Bereich im Tooltip, Zeile im Maß`, async () => {
      const m = await messen(page);
      await page.locator("[data-bibliothek-liste] .library-zeilen").first().screenshot({ path: path.join(ROOT, `docs/vorschau/bibliothek-124/zeile-${w}.png`) });
      const ok = m.length === 4 && m.every((z) => z.anteil >= 60 && z.zeichen >= (w <= 400 ? 25 : 40) && z.tipp.includes(BEREICH) && z.hoehe <= (w <= 400 ? 52 : 36));
      return soll(ok, m) && `Titel ${m[0].anteil} %, ${m[0].zeichen} Zeichen, ${m[0].hoehe} px, Bereich-Spalte ${m[0].bereich ? "da" : "weg"}, Knöpfe ${m[0].schmal ? "„Auge + ⋯“" : "alle"}`;
    });
    if (w === 1000) await step("1000 px: Knöpfe zusammengeklappt – „⋯“ enthält An KI, Titel ändern und Aus der Akte nehmen (mit Text); Aktionszeile im Maß", async () => {
      const zeile = page.locator("[data-bibliothek-liste] [data-bibliothek-zeile]").first();
      await zeile.locator(".nur-schmal [data-aktion-mehr]").click();
      const menue = await page.locator("[role=menu]").innerText().catch(() => "");
      await page.keyboard.press("Escape");
      const fehler = await aktionszeilenPruefen(page).catch((e) => [String(e)]);
      return soll(/Titel, Bereich oder Person ändern/.test(menue) && /Aus der Akte nehmen/.test(menue) && (!Array.isArray(fehler) || !fehler.length), { menue, fehler }) && menue.replace(/\s+/g, " · ");
    });
    if (w === 1280) await step("1280 px im eigenen Bereich: keine Bereichs-Spalte", async () => {
      await page.locator("[data-bibliothek-liste] [data-bibliothek-zeile]").first().locator(".library-zeile-titel").hover();
      const vorher = await messen(page);
      await page.evaluate(() => { document.querySelector("[data-bibliothek-liste] .library-zeile-bereich")?.click(); });
      await page.waitForTimeout(600);
      const im = await page.evaluate(() => [...document.querySelectorAll("[data-bibliothek-liste] [data-bibliothek-zeile]")].slice(0, 3).map((e) => !!e.querySelector(".library-zeile-bereich")));
      return soll(im.length > 0 && im.every((x) => !x), { vorher: vorher[0], im }) && `im Bereich: ${im.length} Zeilen ohne Bereichs-Spalte`;
    });
    await ctx.close();
  }
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Bibliothekszeile: Titel hat Vorrang (2.28.124)"));
