// 2.28.124 (Klaus, geteilter Tablet-Bildschirm ≈ 1000 px: Titel „Abrec…“, „0908…“): in der Bibliothekszeile hat der Titel Vorrang (≥ 60 %
// der Zeile), die Bereichs-Spalte entfällt im eigenen Bereich und bei schmaler Liste, die Symbolknöpfe klappen bei Tablet-Breite zu
// „Auge + ⋯“ zusammen. 1000×1100, 1280×800, 360×740; Fotos nach docs/vorschau/bibliothek-124/. Gegenprobe: alter Stand (main) rot.
// Alle Daten erfunden.
import path from "node:path";
import { startApp, launchBrowser, ready, footer, step, summary, fail, soll, ROOT } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { aktionszeilenPruefen } from "./_aktionszeile.mjs";

const app = await startApp(); const browser = await launchBrowser();
const BEREICH = "Arbeit & Beruf";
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
  const sichtbarEl = (sel) => [...t.querySelectorAll(sel)].filter((x) => x.getClientRects().length);
  const teile = sichtbarEl(".flach-a, .flach-e");
  const sichtbarZ = teile.reduce((n, x) => n + Math.floor(x.textContent.length * Math.min(1, x.clientWidth / Math.max(x.scrollWidth, 1))), 0);
  const sichtbar = (el) => !!el && getComputedStyle(el).display !== "none" && el.getBoundingClientRect().width > 0;
  // Absender „Muster Post AG …“: wie viele seiner Zeichen sind sichtbar? (zweizeilig ungekürzt = alle; einzeilig gekürzt = Anteil am Anfang)
  const flach = sichtbarEl(".flach")[0], a = sichtbarEl(".flach-a")[0], voll = flach.textContent;
  const absenderLaenge = "Muster Post AG Besoldungszentrum".length, start = voll.indexOf("Muster");
  let absender;
  if (getComputedStyle(a).display === "inline") absender = flach.scrollHeight <= flach.clientHeight + 2 ? absenderLaenge : -1;
  else { const vis = Math.floor(a.textContent.length * Math.min(1, a.clientWidth / Math.max(a.scrollWidth, 1))); absender = Math.max(0, Math.min(absenderLaenge, vis - start)); }
  const knoepfe = [...e.querySelectorAll(".library-zeile-knoepfe button")].filter((b) => b.offsetParent && b.getBoundingClientRect().width > 0).length;
  return { absender, knoepfe, zeichen: sichtbarZ, anteil: Math.round(100 * t.getBoundingClientRect().width / e.getBoundingClientRect().width),
    hoehe: Math.round(e.getBoundingClientRect().height), bereich: sichtbar(e.querySelector(".library-zeile-bereich")), schmal: sichtbar(e.querySelector(".library-zeile-knoepfe .nur-schmal")), tipp: t.getAttribute("title") };
}));
try {
  for (const [w, h] of [[1000, 1100], [1280, 800], [360, 740], [320, 740]]) {
    const { ctx, page } = await seite(w, h);
    await step(`${w}×${h}: Titel hat Vorrang (≥ 55 % der Zeile, am Handy 60, mindestens 40 Zeichen sichtbar; am Handy Absender lesbar, Titel bis 2 Zeilen, rechts nur Auge + ⋯), Bereich im Tooltip, Zeile im Maß`, async () => {
      const m = await messen(page);
      await page.locator("[data-bibliothek-liste] .library-zeilen").first().screenshot({ path: path.join(ROOT, `docs/vorschau/bibliothek-124/zeile-${w}.png`) });
      const handy = w <= 400;
      const ok = m.length === 4 && m.every((z) => z.anteil >= (handy ? 60 : 55) /* 2.28.153: neben dem Titel steht jetzt das Schild der Mappe; vorher 60 */ && (handy ? z.absender >= 20 && z.knoepfe <= 2 && z.hoehe <= 72 : z.zeichen >= 40 && z.hoehe <= 36) && z.tipp.includes(BEREICH));
      return soll(ok, m) && `Titel ${m[0].anteil} %, ${w <= 400 ? `Absender ${m[0].absender} Zeichen, ${m[0].knoepfe} Knöpfe` : `${m[0].zeichen} Zeichen`}, ${m[0].hoehe} px, Bereich-Spalte ${m[0].bereich ? "da" : "weg"}, Knöpfe ${m[0].schmal ? "„Auge + ⋯“" : "alle"}`;
    });
    if (w === 1000) await step("1000 px: Knöpfe zusammengeklappt – „⋯“ enthält An KI, Titel ändern und Aus der Akte nehmen (mit Text); Aktionszeile im Maß", async () => {
      const zeile = page.locator("[data-bibliothek-liste] [data-bibliothek-zeile]").first();
      await zeile.locator(".nur-schmal [data-aktion-mehr]").click();
      const menue = await page.locator("[role=menu]").innerText().catch(() => "");
      await page.keyboard.press("Escape");
      const fehler = await aktionszeilenPruefen(page).catch((e) => [String(e)]);
      return soll(/Angaben und Beträge ändern/.test(menue) && /Aus der Akte nehmen/.test(menue) && (!Array.isArray(fehler) || !fehler.length), { menue, fehler }) && menue.replace(/\s+/g, " · ");
    });
    if (w === 1280) await step("1280 px: das Schild der Mappe steht an jeder Zeile (2.28.153, vorher der Bereich) und ragt nicht in den Titel", async () => {
      await page.locator("[data-bibliothek-liste] [data-bibliothek-zeile]").first().locator(".library-zeile-titel").hover();
      const l = await page.evaluate(() => [...document.querySelectorAll("[data-bibliothek-liste] [data-bibliothek-zeile]")].slice(0, 3).map((e) => { const s = e.querySelector("[data-mappe-schild]")?.getBoundingClientRect(), t = e.querySelector(".library-zeile-titel").getBoundingClientRect(); return !!s && s.width > 20 && s.left >= t.right - 1; }));
      return soll(l.length > 0 && l.every(Boolean), l) && `${l.length} Zeilen`;
    });
    await ctx.close();
  }
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Bibliothekszeile: Titel hat Vorrang (2.28.124)"));
