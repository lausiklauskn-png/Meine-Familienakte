// 2.28.124 (Klaus, Tablet 2.28.123): nach der Übergabe aus dem Organizer zeigte der Startkasten „Unterlagen“ weiter „0 in der Akte“, während
// „Eingang“ herunterzählte; erst ein weiterer Tipp zeigte die richtige Zahl. Der Kasten muss sich nach jeder Ablage von selbst
// aktualisieren. Alle Daten erfunden.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, fail, soll, footer } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp(); const browser = await launchBrowser();
const N = 6;
async function lauf(init) {
  const ctx = await browser.newContext(DESKTOP); if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  const vorher = Number(await page.locator("[data-ak-unt-zahl]").first().innerText().catch(() => "-1"));
  await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
  await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
  const a = await fr.evaluate(async (N) => {
    const e = (f) => ({ pfad: f.name, name: f.name, groesse: f.size, pruefstand: "frei", sicherheit: { kategorie: "von dir" }, gruende: {}, kategorie: "Versicherungen", schriftstueck: "Police" });
    const dateien = Array.from({ length: N }, (_, i) => new File([`Erfundene Police Nummer ${i + 1} der Beispielversicherung.`], `Police Start ${i + 1}.txt`, { type: "text/plain" }));
    const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-17T08:00:00.000Z", dateien: dateien.map(e) });
    return window.DO_RAHMEN.uebergeben({ ordner: "Start", index, dateien: dateien.map((d) => ({ pfad: d.name, datei: d })), fehlen: [] });
  }, N);
  // warten, bis alle Briefe in der Akte liegen (Antwort je Datei an den Organizer)
  await page.waitForFunction(() => /✓ \d+ von \d+ in der Familienakte abgelegt/.test(document.querySelector("[data-organizer-kopf]")?.textContent || ""), null, { timeout: 60000 });
  await page.locator("[data-organizer-zurueck]").click();
  await footer(page, "Start").catch(async () => { await page.evaluate(() => document.querySelector('[data-kl-knopf="start"], [data-nav="overview"]')?.click()); });
  await page.locator("[data-ak-unt-zahl]").first().waitFor();
  await page.waitForTimeout(500); // kein weiterer Tipp – nur kurz warten
  const nachher = Number(await page.locator("[data-ak-unt-zahl]").first().innerText());
  await ctx.close();
  return { a, vorher, nachher };
}
try {
  const r = await lauf();
  await step(`Übergabe von ${N} Briefen: Startkasten „Unterlagen“ zeigt danach ohne weiteren Tipp +${N}`, async () =>
    soll(r.a.ok && r.nachher === r.vorher + N, r) && `${r.vorher} → ${r.nachher}`);
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Startkasten Unterlagen nach der Ablage (2.28.124)"));
