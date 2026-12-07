// Gerätetest 07.12.2026 abends (Klaus, Fold 7 außen 412 px; Bilder 6–7 in docs/vorschau/geraetetest-2026-12-07-abends/ auf dem Zweig der HS):
// (a) Kalenderkopf: „Heute“ brach um („Heut/e“), „Dezember 2026“ zweizeilig → eine Zeile;
// (b) Tagesliste: bei aufgezogener Knopfleiste blieb vom Titel nur „D“ → Titel lesbar, Knöpfe in einer zweiten Zeile.
// Gemessen bei Normalschrift und bei großer Schrift (18 px).
import { startApp, launchBrowser, ready, check, step, summary, collectErrors, footer, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const FOLD = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "de-DE" };
const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext(FOLD);
  const page = await context.newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await vaultFixture(page);
  const heute = await page.evaluate(() => new Date().toLocaleDateString("sv-SE"));
  await page.evaluate(async (tag) => { const f = window.__vaultFixture; await f.createLocalScheduleBundle(await f.browserVault(), { recordType: "task", title: "Dachdecker anrufen wegen Regenrinne am Gartenhaus", dueAt: tag, references: [] }); }, heute);
  await page.reload({ waitUntil: "networkidle" }); await ready(page);

  const kopf = () => page.evaluate(() => {
    const k = document.querySelector("#mein-kalender .mk-kopf"); const m = k?.querySelector("[data-mk-monat]"); const h = k?.querySelector("[data-mk-heute]");
    const zeile = (el) => { if (!el) return 99; const cs = getComputedStyle(el); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3; return Math.round(el.getBoundingClientRect().height / lh * 10) / 10; };
    const tops = [...(k?.children || [])].map((c) => Math.round(c.getBoundingClientRect().top + c.getBoundingClientRect().height / 2));
    const rechts = Math.max(...[...(k?.children || [])].map((c) => c.getBoundingClientRect().right));
    return { monat: m?.textContent, monatZeilen: zeile(m), heuteZeilen: (h?.scrollWidth || 0) <= (h?.clientWidth || 0) + 1 && zeile(h) <= 2.2 ? 1 : 2, mitten: Math.max(...tops) - Math.min(...tops), rechts: Math.round(rechts), breite: innerWidth };
  });

  for (const [name, px] of [["Normalschrift", null], ["große Schrift 18 px", "18px"]]) {
    await footer(page, "Fristen und Aufgaben");
    if (px) await page.evaluate((v) => { document.documentElement.style.fontSize = v; }, px);
    await page.locator("#mein-kalender[data-mk-bereit]").waitFor();
    await page.locator("[data-mk-heute]").click();
    await step(`${name}: Kalenderkopf in einer Zeile – Monat und „Heute“ ohne Umbruch, nichts ragt hinaus`, async () => {
      const r = await kopf();
      return soll(r.monatZeilen <= 1.3 && r.heuteZeilen === 1 && r.mitten <= 4 && r.rechts <= r.breite, r);
    });
    await step(`${name}: Tagesliste – Knopfleiste aufgezogen, Titel bleibt lesbar (≥ 60 % der Zeile), Knöpfe sichtbar`, async () => {
      const li = page.locator("#mein-kalender li", { hasText: "Dachdecker" }).first(); await li.waitFor();
      await li.scrollIntoViewIfNeeded();
      const griff = li.locator("[data-fz-griff]");
      const mitGriff = await griff.isVisible();
      if (mitGriff) await griff.click();
      await page.waitForTimeout(350);
      const r = await li.evaluate((el) => {
        const zeile = el.querySelector(".fz-kopf") || el; const t = el.querySelector(".mk-text strong") || el.querySelector(".mk-text");
        const z = zeile.getBoundingClientRect(), tr = t.getBoundingClientRect();
        // sichtbarer Teil des Titels: nicht von der Leiste verdeckt
        const leiste = el.querySelector(".fz-leiste"); const lr = leiste?.getBoundingClientRect();
        const verdeckt = lr && lr.top < tr.bottom && lr.bottom > tr.top ? Math.max(0, tr.right - lr.left) : 0;
        const knoepfe = [...(leiste?.querySelectorAll("button:not(.fz-zu)") || [])].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.right <= innerWidth + 1 && r.left >= -1; }).length;
        return { zeile: Math.round(z.width), titel: Math.round(tr.width - verdeckt), knoepfe, text: t.textContent?.slice(0, 30) };
      });
      return soll(r.titel >= r.zeile * 0.6 && r.knoepfe >= 3, { mitGriff, ...r });
    });
    await step(`${name}: „›“ schließt die Leiste wieder`, async () => {
      const li = page.locator("#mein-kalender li", { hasText: "Dachdecker" }).first();
      const zu = li.locator("[data-fz-zu]");
      if (await zu.isVisible()) await zu.click();
      return soll((await li.locator('[data-fz-leiste="auf"]').count()) === 0, "Leiste noch offen");
    });
    if (px) await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
  }
  check(errors.length === 0, "keine Seitenfehler", errors.join(" | "));
  await context.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Kalender am Handy 412 px"));
