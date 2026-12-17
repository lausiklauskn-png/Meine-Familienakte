// 2.28.124 (Klaus: beim Übergeben von 27 Briefen aus dem Organizer nur ein kurzes Flackern „Scan … läuft“): die Annahme ist EINE benannte
// Zeile nach Regel „Fortschritt“ – „Aus dem Organizer übernehmen · k von n“, am Ende „✓ n in der Familienakte abgelegt“; keine zweite
// Anzeige (kein „Eingang lesen“ daneben). Gegenprobe: alter Stand (__annahmeZeileAlt) → keine eigene Zeile. Alle Daten erfunden.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp(); const browser = await launchBrowser();
const N = 6;
async function lauf({ alt } = {}) {
  const ctx = await browser.newContext(DESKTOP);
  if (alt) await ctx.addInitScript(() => { window.__annahmeZeileAlt = true; });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
  await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
  // jede Änderung der Hintergrund-Zeilen mitschreiben (auch kurzes Flackern)
  await page.evaluate(() => { window.__zeilen = []; const merk = () => { for (const z of document.querySelectorAll("[data-hintergrund-vorgang]")) { const e = `${z.getAttribute("data-hintergrund-vorgang")}|${z.textContent.replace(/\s+/g, " ").trim()}`; if (window.__zeilen.at(-1) !== e) window.__zeilen.push(e); } };
    new MutationObserver(merk).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true }); });
  const a = await fr.evaluate(async (N) => {
    const e = (f) => ({ pfad: f.name, name: f.name, groesse: f.size, pruefstand: "frei", sicherheit: { kategorie: "von dir" }, gruende: {}, kategorie: "Versicherungen", schriftstueck: "Police" });
    const dateien = Array.from({ length: N }, (_, i) => new File([`Erfundene Police Nummer ${i + 1} der Beispielversicherung.`], `Police Zeile ${i + 1}.txt`, { type: "text/plain" }));
    const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-17T08:00:00.000Z", dateien: dateien.map(e) });
    return window.DO_RAHMEN.uebergeben({ ordner: "Zeile", index, dateien: dateien.map((d) => ({ pfad: d.name, datei: d })), fehlen: [] });
  }, N);
  if (!alt) await page.locator('[data-hintergrund-vorgang="organizer-annahme"][data-hintergrund-fertig]').waitFor({ timeout: 60000 }).catch(() => undefined);
  else await page.waitForTimeout(8000);
  const zeilen = await page.evaluate(() => window.__zeilen);
  await ctx.close();
  return { a, zeilen };
}
try {
  const r = await lauf();
  await step(`Übergabe von ${N} bestätigten Briefen: EINE Zeile „Aus dem Organizer übernehmen · k von ${N}“, am Ende „✓ ${N} in der Familienakte abgelegt“`, async () => {
    const eigen = r.zeilen.filter((z) => z.startsWith("organizer-annahme|"));
    const zaehlt = eigen.some((z) => /Aus dem Organizer übernehmen/.test(z) && new RegExp(`\\d+ von ${N}`).test(z));
    const ende = eigen.at(-1) || "";
    return soll(r.a.ok && zaehlt && new RegExp(`✓ ${N} in der Familienakte abgelegt`).test(ende), { ok: r.a.ok, eigen: eigen.slice(-6) }) && `${eigen.length} Stände, zuletzt „${ende.split("|")[1]}“`;
  });
  await step("Keine zweite Anzeige: kein „Eingang lesen“ (und keine andere Zeile) während der Annahme", async () => {
    const fremd = r.zeilen.filter((z) => !z.startsWith("organizer-annahme|"));
    return soll(fremd.length === 0, fremd) && "nur die eine Zeile";
  });
  await step("Gegenprobe alter Stand (__annahmeZeileAlt): keine Zeile „Aus dem Organizer übernehmen“ (so sah Klaus nur ein Flackern)", async () => {
    const g = await lauf({ alt: true });
    const eigen = g.zeilen.filter((z) => z.startsWith("organizer-annahme|"));
    return soll(g.a.ok && eigen.length === 0, { ok: g.a.ok, eigen, andere: g.zeilen.slice(0, 4) }) && `ohne eigene Zeile; sonst gesehen: ${g.zeilen.map((z) => z.split("|")[0]).filter((v, i, l) => l.indexOf(v) === i).join(", ") || "nichts"}`;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Annahme aus dem Organizer als eine Zeile (2.28.124)"));
