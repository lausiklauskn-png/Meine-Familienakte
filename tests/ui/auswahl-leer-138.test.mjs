// 2.28.138 (Fund der Sage-Sitzung): die Auswahl-Leiste rief ihre Hooks erst hinter „if (!gesamt) return null“ auf. Gemessen: die Seite stürzt dabei nicht ab (React sieht dann gar
// keinen Hook), aber beim Wechsel auf 0 wird nicht aufgeräumt – je Runde bleibt ein Zuhörer für die Fensterbreite hängen. 0 → 1 → 0 → 2 → 0 im Eingang, am Rechner und am Handy.
// Gegenprobe: gegen den alten Bau (2.28.137) bleiben Zuhörer übrig → rot.
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
const app = await startApp(), browser = await launchBrowser();
try {
  for (const [breite, hoehe] of [[1280, 800], [360, 740]]) {
    const ctx = await browser.newContext({ viewport: { width: breite, height: hoehe }, locale: "de-DE" }), page = await ctx.newPage(); await page.addInitScript(() => { window.__zuhoerer = 0; const p = MediaQueryList.prototype, an = p.addEventListener, ab = p.removeEventListener; p.addEventListener = function (...a) { window.__zuhoerer++; return an.apply(this, a); }; p.removeEventListener = function (...a) { window.__zuhoerer--; return ab.apply(this, a); }; }); page.setDefaultTimeout(30000); const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await footer(page, "Eingang");
    const leiste = page.locator('[data-auswahl-leiste="Eingänge"]'), zeilen = page.locator(".intake-queue-item");
    const hinein = async (n) => { await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles(Array.from({ length: n }, (_, i) => ({ name: `Leiste ${n}-${i + 1}.txt`, mimeType: "text/plain", buffer: Buffer.from(`Erfundener Brief ${n}-${i + 1}\nMusterhausen`) }))); await page.waitForFunction((n) => document.querySelectorAll(".intake-queue-item").length === n, n); await leiste.waitFor(); };
    const allesLoeschen = async () => { for (let n = await zeilen.count(); n > 0; n--) { await zeilen.first().locator("[data-eingang-loeschen]").first().click(); await page.locator('[role="alertdialog"] button, [role="dialog"] button', { hasText: /^(Löschen|Ja|OK|Bestätigen)/ }).first().click(); await page.waitForFunction((n) => document.querySelectorAll(".intake-queue-item").length < n, n); } };
    await step(`${breite}: 0 → 1 → 0 → 2 → 0 Eingänge – die Seite bleibt stehen, die Leiste kommt und geht`, async () => {
      const zuhoerer = () => page.evaluate(() => window.__zuhoerer), wege = [await leiste.count()], vorher = await zuhoerer();
      for (const n of [1, 2]) { await hinein(n); wege.push(await leiste.count()); await allesLoeschen(); await page.waitForTimeout(300); wege.push(await leiste.count()); }
      const uebrig = (await zuhoerer()) - vorher, steht = await page.locator(".central-intake").count(), absturz = await page.locator("text=konnte nicht angezeigt werden").count();
      return soll(wege.join() === "0,1,0,1,0" && steht === 1 && !absturz && !errors.length && uebrig === 0, { uebrig, wege, steht, absturz, errors: errors.slice(0, 2) }) && wege.join(" → ");
    });
    await ctx.close();
  }
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Auswahl-Leiste leer und wieder voll (2.28.138)"));
