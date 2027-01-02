// 2.28.169 (Klaus: „Immer dran denken, dass es noch interne Dateiorganizer gibt“): eine Gehaltsabrechnung trägt im eingebauten Organizer UND nach der Übergabe in der Akte denselben Abrechnungsmonat, nie den Eintritt.
// Ganzer Weg wie ein Mensch: hineinlegen, sieben, bestätigen, übergeben. Alles erfunden. GEGEN=1: beide rechnen wie vorher → rot
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, collectErrors, fail } from "./_harness.mjs"; import { vaultFixture } from "./_vault-fixture.mjs";
const app = await startApp(), browser = await launchBrowser(), G = process.env.GEGEN || "";
const blatt = (kopf, nr) => `Muster Logistik GmbH\nBeispielweg 1, 12345 Musterstadt\n${kopf}\nPersonal-Nr. ${4711 + nr}   Eintritt 01.04.2015   Geburtsdatum 05.06.1980\nSteuerklasse 1   Krankenversicherung Beispielkasse\nGehalt 3.100,00\nGesamtbrutto 3.${nr}00,00\nLohnsteuer 310,00\nRentenversicherung 280,00\nNettoverdienst 2.1${nr}0,00\nAuszahlungsbetrag 2.1${nr}0,00\n`;
const B = [["Lohn eins.txt", blatt("Abrechnung der Brutto/Netto-Bezüge für März 2024", 1), "2024-03-31"], ["Lohn zwei.txt", blatt("Verdienstabrechnung 11/2023", 2), "2023-11-30"], ["Lohn drei.txt", blatt("Entgeltabrechnung\nAbrechnungszeitraum 01.02.2022 - 28.02.2022", 3), "2022-02-28"]];
try {
  const ctx = await browser.newContext(DESKTOP); await ctx.addInitScript((g) => { if (g) globalThis.__lohnDatumAlt = true; }, G); const page = await ctx.newPage(); page.setDefaultTimeout(20000); const errors = collectErrors(page); page.on("dialog", (d) => void d.accept());
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click(); await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 }); await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
  await fr.evaluate(() => { const d = window.DO_RAHMEN, alt = d.uebergeben; d.uebergeben = (x) => { window.__index = x.index; return alt.call(d, x); }; });
  await fr.locator('[data-nav="ordner"]').click(); await fr.locator("[data-ablage]").waitFor();
  await fr.evaluate((b) => { const dt = new DataTransfer(); for (const [n, t] of b) dt.items.add(new File([t], n, { type: "text/plain" })); document.querySelector("[data-ablage]").dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: dt })); }, B);
  await fr.waitForFunction(() => /3 Dateien/.test(document.querySelector("[data-ablage]").textContent), null, { timeout: 30000 });
  await fr.locator('[data-nav="sortieren"]').click();
  for (let i = 0; i < 30; i++) { const s = fr.locator("[data-durchsieben]:not([disabled])").first(), n = fr.locator("[data-alle-uebernehmen]").first(); if (await n.count()) await n.click({ timeout: 3000 }).catch(() => {}); else if (await s.count()) await s.click({ timeout: 3000 }).catch(() => {}); else break; await page.waitForTimeout(400); }
  const alle = fr.locator("[data-bestaetigen-alle]"); if (await alle.count() && !(await alle.isChecked())) await alle.click(); await page.waitForTimeout(300); await fr.locator("[data-ziel-bestaetigen]").first().click({ timeout: 1500 }).catch(() => {});
  await fr.locator('[data-nav="akte"]').click(); await fr.locator("[data-uebergeben]:not([data-gesperrt])").click();
  await fr.waitForFunction(() => window.__index, null, { timeout: 30000 }); const index = await fr.evaluate(() => JSON.parse(window.__index).dateien);
  let docs = []; for (let i = 0; i < 120 && docs.length < 3; i++) { await page.waitForTimeout(500); docs = await page.evaluate(async () => { const f = window.__vaultFixture; return (await f.listLocalDocuments(await f.browserVault())).filter((d) => /^Lohn |Muster Logistik/.test(`${d.originalName} ${d.titel || ""}`)).map((d) => ({ name: d.originalName, datum: d.documentDate, titel: d.titel })); }); }
  if (process.env.LAUT) console.log(JSON.stringify(index, null, 1).slice(0, 2500), docs);
  const soll3 = B.map((x) => x[2]).sort().join();
  await step("Im eingebauten Organizer trägt jede Abrechnung ihren Monat", async () => { const l = index.map((x) => x.datum); return soll([...l].sort().join() === soll3, { l, namen: index.map((x) => x.name) }); });
  await step("Nach der Übergabe steht in der Akte dasselbe Datum, und kein Name nennt den Eintritt", async () => soll(docs.length === 3 && docs.map((d) => d.datum).sort().join() === soll3 && !docs.some((d) => /2015/.test(`${d.name}${d.titel}${d.datum}`)), docs));
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.slice(0, 3)); });
} catch (e) { fail("Abbruch", String(e?.stack || e).slice(0, 700)); } finally { await browser.close(); await app.stop(); }
process.exit(summary("Gehaltsabrechnung durch den eingebauten Organizer (2.28.169)"));
