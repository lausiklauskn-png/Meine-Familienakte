// Kalender-Liste (Klaus 03.12.2026, Punkt 7, Bilder vom Tablet): 7a Tipp auf einen Tag = nur dieser Tag in der Liste, „Zeitraum“ = wieder alles (seit 04.12.: zweiter Tipp bleibt beim Tag);
// 7b Tipp auf einen Termin im Kalender = die Liste springt zu ihm und hebt ihn hervor; 7c Liste mindestens 360 px (Grundhöhe nach freiem Platz),
// Ziehgriff unten rechts (drei Striche) zieht sie höher, die Höhe bleibt nach dem Neuladen. Gegenprobe: GEGEN=1 → alter Stand (nur Zeitraum, fest 360 px) rot.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext({ ...DESKTOP, viewport: { width: 1280, height: 1100 } });
  const page = await context.newPage(); const errors = collectErrors(page);
  await page.clock.install({ time: new Date(2026, 11, 2, 10, 0) });
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault();
    for (let i = 0; i < 24; i++) await f.createLocalScheduleBundle(h, { recordType: "task", title: `Probe-Termin ${i + 1}`, dueAt: `2026-12-${String(3 + (i % 8)).padStart(2, "0")}`, dueTime: `${String(8 + (i % 10)).padStart(2, "0")}:00`, references: [] }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  const kal = page.locator("[data-mein-kalender]");
  await page.locator("[data-mein-kalender-knopf]").click(); await kal.waitFor();
  const zeilen = () => kal.locator('.mk-zeitraum [data-mk-eintrag]').count();

  await step("7a Tipp auf den 5.12. (Monat): nur die Termine dieses Tages; „Zeitraum“: wieder der ganze Zeitraum", async () => {
    const alle = await zeilen();
    await kal.locator('[data-mk-tag="2026-12-05"]').first().click();
    const tag = await zeilen(); const titel = await kal.locator("[data-mk-liste-titel]").innerText();
    await kal.locator('[data-mk-umfang="zeitraum"]').click();
    const wieder = await zeilen();
    return soll(tag >= 3 && tag < alle && alle > 20 && wieder === alle && /05\. Dezember/.test(titel), { alle, tag, wieder, titel });
  });
  await step("7b Tipp auf den Balken „Probe-Termin 24“: die Liste rollt ihn ins Bild und hebt ihn hervor", async () => {
    await kal.locator('[data-mk-ansicht-knopf="w2"]').click();
    await kal.locator('[data-mk-ansicht-knopf="monat"]').click();
    const id = await page.evaluate(async () => { const f = window.__vaultFixture; return (await f.readLocalVaultData(await f.browserVault())).records.find((r) => r.data?.title === "Probe-Termin 24").id; });
    await kal.locator(`[data-mk-balken="${id}"]`).first().click();
    await page.waitForTimeout(250);
    const r = await page.evaluate((id) => { const l = document.querySelector(".mk-zeitraum"), e = l?.querySelector(`[data-mk-eintrag="${CSS.escape(id)}"]`); if (!l || !e) return null; const a = l.getBoundingClientRect(), b = e.getBoundingClientRect(); return { drin: b.top >= a.top - 1 && b.bottom <= a.bottom + 1, sprung: e.classList.contains("mk-sprung") }; }, id);
    return soll(r && r.drin && r.sprung, r);
  });
  await step("7c Liste mindestens 360 px; Ziehgriff (drei Striche) unten rechts zieht 200 px höher; nach Neuladen gleiche Höhe", async () => {
    await kal.locator('[data-mk-umfang="zeitraum"]').click(); // seit 04.12. wählt der Balken in 7b den Tag – gemessen wird die lange Liste
    const l = kal.locator(".mk-zeitraum"); const h0 = (await l.boundingBox()).height;
    await kal.locator("[data-mk-griff]").evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    const g = await kal.locator("[data-mk-griff]").boundingBox();
    const striche = await kal.locator("[data-mk-griff] path").getAttribute("d");
    await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await page.mouse.down(); await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2 + 200, { steps: 6 }); await page.mouse.up();
    const h1 = (await l.boundingBox()).height;
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await page.locator("[data-mein-kalender-knopf]").click(); await kal.waitFor();
    const h2 = (await kal.locator(".mk-zeitraum").boundingBox()).height;
    return soll(h0 >= 359 && Math.abs(h1 - h0 - 200) < 12 && Math.abs(h2 - h1) < 3 && (striche.match(/M/g) || []).length === 3, { h0, h1, h2, striche });
  });
  await step("Keine Fehler in der Konsole", async () => soll(!errors.length, errors));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Kalender-Liste"));
