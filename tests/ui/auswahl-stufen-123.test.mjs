// 2.28.123 (Klaus 17.12.2026: „mühsam, jeden einzelnen anzuwählen … neben Alle 20, 30, 50“): in Eingang und Bibliothek wählt ein Tipp
// auf „20“/„30“/„50“ die ersten n der gezeigten Liste – die übrigen sind dann abgewählt. Nur Stufen unter der Gesamtzahl.
// Alle Einträge erfunden. Gegenprobe alter Stand (__auswahlStufenAlt): keine Stufen-Knöpfe. Bei 360 px bleibt die Leiste ohne Überlauf.
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { bibliothekSuchen } from "./_bibliothek.mjs";

const app = await startApp();
const browser = await launchBrowser();
async function seite(breite, alt) {
  const ctx = await browser.newContext({ viewport: { width: breite, height: breite < 600 ? 740 : 800 }, deviceScaleFactor: 1, locale: "de-DE" });
  if (alt) await ctx.addInitScript(() => { window.__auswahlStufenAlt = true; });
  const page = await ctx.newPage(); page.setDefaultTimeout(60000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture, v = await f.browserVault();
    for (let i = 1; i <= 35; i++) await f.saveLocalDocument(v, new File([`Ahornweg Brief ${i} (erfunden)`], `ahorn_${String(i).padStart(2, "0")}.txt`, { type: "text/plain" }), { category: "Sammelprobe Ahornweg", documentDate: `2026-10-${String((i % 28) + 1).padStart(2, "0")}`, notes: null, titel: `Ahornweg Brief ${String(i).padStart(2, "0")}` }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  return { ctx, page, errors };
}
try {
  const { ctx, page, errors } = await seite(1280, false);
  await step("Eingang mit 25 Briefen: „20“ steht neben „Alle“ (30/50 nicht – mehr als da sind), ein Tipp wählt die ersten 20 der Liste", async () => {
    await footer(page, "Eingang");
    await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles(Array.from({ length: 25 }, (_, i) => ({ name: `Eingang Brief ${String(i + 1).padStart(2, "0")}.txt`, mimeType: "text/plain", buffer: Buffer.from(`Musterwerke Beispielstadt\nRechnung Nr. ${i + 1}\nBitte zahlen Sie 10,00 Euro.`) })));
    await page.waitForFunction(() => document.querySelectorAll(".intake-queue-item").length >= 25, null, { timeout: 120000 });
    const leiste = page.locator('[data-auswahl-leiste="Eingänge"]');
    const stufen = await leiste.locator("[data-auswahl-erste]").evaluateAll((b) => b.map((x) => x.dataset.auswahlErste));
    await leiste.locator('[data-auswahl-erste="20"]').click();
    await page.waitForFunction(() => Number(document.querySelector('[data-auswahl-leiste="Eingänge"] [data-auswahl-zahl]')?.dataset.auswahlZahl) === 20);
    const reihe = await page.locator(".intake-queue-item").evaluateAll((z) => z.map((e) => !!e.querySelector("input[type=checkbox]")?.checked));
    const ersteAn = reihe.slice(0, 20).every(Boolean), restAus = reihe.slice(20).every((x) => !x);
    return soll(stufen.join() === "20" && ersteAn && restAus, { stufen, reihe }) && `Stufen ${stufen.join("/")} · erste 20 an, übrige ${reihe.length - 20} aus`;
  });
  await step("Bibliothek mit 35 Dokumenten: „20“ und „30“; „30“ nach „20“ wählt genau die ersten 30 (in der gezeigten Reihenfolge)", async () => {
    await footer(page, "Dokumentenbibliothek");
    await bibliothekSuchen(page, "Ahornweg");
    const leiste = page.locator('[data-auswahl-leiste="Dokumente"]'); await leiste.waitFor();
    const stufen = await leiste.locator("[data-auswahl-erste]").evaluateAll((b) => b.map((x) => x.dataset.auswahlErste));
    await leiste.locator('[data-auswahl-erste="20"]').click();
    await page.waitForFunction(() => Number(document.querySelector('[data-auswahl-leiste="Dokumente"] [data-auswahl-zahl]')?.dataset.auswahlZahl) === 20);
    await leiste.locator('[data-auswahl-erste="30"]').click();
    await page.waitForFunction(() => Number(document.querySelector('[data-auswahl-leiste="Dokumente"] [data-auswahl-zahl]')?.dataset.auswahlZahl) === 30);
    const reihe = await page.locator("[data-bibliothek-liste] [data-bibliothek-wahl]").evaluateAll((z) => z.map((e) => e.checked));
    const gedrueckt = await leiste.locator('[data-auswahl-erste="30"]').getAttribute("aria-pressed");
    return soll(stufen.join() === "20,30" && reihe.slice(0, 30).every(Boolean) && reihe.slice(30).every((x) => !x) && gedrueckt === "true", { stufen, n: reihe.length, an: reihe.filter(Boolean).length }) && `Stufen ${stufen.join("/")} · ${reihe.filter(Boolean).length} von ${reihe.length}`;
  });
  await page.screenshot({ path: "docs/vorschau/auswahl-stufen-123/bibliothek-1280.png" });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
  await ctx.close();
  await step("360 px: Stufen-Knöpfe im Knopfmaß, Leiste ohne seitlichen Überlauf", async () => {
    const s = await seite(360, false);
    await footer(s.page, "Dokumentenbibliothek"); await bibliothekSuchen(s.page, "Ahornweg");
    const leiste = s.page.locator('[data-auswahl-leiste="Dokumente"]'); await leiste.waitFor();
    await leiste.locator('[data-auswahl-erste="20"]').click();
    const m = await leiste.evaluate((l) => { const b = l.querySelector('[data-auswahl-erste="20"]').getBoundingClientRect(), r = l.getBoundingClientRect();
      return { h: Math.round(b.height), rechts: Math.round(b.right), breit: Math.round(r.right), schiebt: document.documentElement.scrollWidth > window.innerWidth, zahl: Number(l.querySelector("[data-auswahl-zahl]").dataset.auswahlZahl) }; });
    await s.page.screenshot({ path: "docs/vorschau/auswahl-stufen-123/bibliothek-360.png" });
    await s.ctx.close();
    return soll(m.h <= 34 && m.rechts <= m.breit && !m.schiebt && m.zahl === 20, m) && JSON.stringify(m);
  });
  await step("Gegenprobe alter Stand (__auswahlStufenAlt): keine Stufen-Knöpfe – nur „Alle“ oder einzeln", async () => {
    const g = await seite(1280, true);
    await footer(g.page, "Dokumentenbibliothek"); await bibliothekSuchen(g.page, "Ahornweg");
    await g.page.locator('[data-auswahl-leiste="Dokumente"]').waitFor();
    const n = await g.page.locator("[data-auswahl-erste]").count();
    await g.ctx.close();
    return soll(n === 0, n) && `${n} Stufen-Knöpfe`;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Auswahl: die ersten 20/30/50 mit einem Tipp (2.28.123)"));
