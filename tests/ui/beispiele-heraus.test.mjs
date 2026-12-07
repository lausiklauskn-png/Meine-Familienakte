// Brief 2026-12-08 Punkt 14 (Klaus 07.12.2026: „Alle Beispieldokumente herausnehmen“): die festen Beispiele der Gesundheits-Seiten
// („Jährlicher Vorsorgetermin Ella“, „Gesundheitskontakt Nord … Beispielkontakt“) stehen nur in der Demo oder solange Bsp.-Akten geholt sind;
// „− Bsp.-Akten“ nimmt alle heraus, Eigenes bleibt.
import { vaultFixture } from "./_vault-fixture.mjs";
import { demoUmschalten } from "./_demo.mjs";
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, openMenu, collectErrors } from "./_harness.mjs";
const app = await startApp();
const browser = await launchBrowser();
try {
  const page = await (await browser.newContext(DESKTOP)).newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const seite = async () => { await openMenu(page, 2, "Diagnosen, AU & ICD-Codes"); await page.waitForTimeout(300); return (await page.locator("main").innerText()).replace(/\s+/g, " "); };
  await step("Mit Bsp.-Akten: Gesundheits-Seite zeigt die Beispiele (wie bisher)", async () => { const t = await seite(); return soll(/Vorsorgetermin Ella/.test(t), t.slice(0, 200)); });
  await step("„− Bsp.-Akten“: eigene Unterlage bleibt, Beispiele weg", async () => {
    await vaultFixture(page);
    await page.evaluate(async () => { const f = window.__vaultFixture; await f.saveLocalDocument(await f.browserVault(), new File(["%PDF-1.4 eigen"], "Eigene_Unterlage_Probe.pdf", { type: "application/pdf" }), { category: "Gesundheit & Pflege", documentDate: null, notes: "Eigene Eingabe" }); });
    await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version");
    await page.locator("[data-bsp-weg]").click();
    await page.waitForSelector(".sample-data-notice", { state: "detached", timeout: 30000 });
    await vaultFixture(page);
    const d = await page.evaluate(async () => { const f = window.__vaultFixture; return f.readLocalVaultData(await f.browserVault()); });
    return soll(d.documents.some((x) => x.originalName === "Eigene_Unterlage_Probe.pdf") && !d.records.some((r) => /Beispiel/.test(r.source || "")), { docs: d.documents.length });
  });
  await step("Ohne Bsp.-Akten: Gesundheits-Seiten ohne feste Beispiele, mit Weg zur Bibliothek", async () => {
    const t = await seite();
    const leer = await page.locator("[data-ohne-beispiele]").count();
    return soll(leer === 1 && !/Ella|Mattis|Gesundheitskontakt Nord|Beispielkontakt/.test(t), t.slice(0, 300));
  });
  await step("… auch Krankenkasse, Arbeit, Anträge, Anfragen", async () => {
    const r = [];
    for (const [nav, e] of [[2, "Krankenkasse & Leistungen"], [2, "Arbeit & Arbeitgeber"], [2, "Anträge & Bescheide"], [0, "Anfragen & Antworten"]]) {
      await openMenu(page, nav, e); await page.waitForTimeout(300);
      const text = await page.locator("main").evaluate((m) => { const c = m.cloneNode(true); c.querySelectorAll("[data-ohne-beispiele]").forEach((x) => x.remove()); return c.innerText; });
      r.push([e, await page.locator("[data-ohne-beispiele]").count(), /Beispielfall|Beispielkontakt|Brille|Ella|Mattis|\(Beispiel\)/.test(text)]);
    }
    return soll(r.slice(0, 3).every(([, n, b]) => n === 1 && !b), r);
  });
  await step("Demo zeigt die Beispiele weiter", async () => {
    await demoUmschalten(page, true); await page.waitForSelector(".site-brand-version"); await page.waitForTimeout(1500);
    const t = await seite(); return soll(/Vorsorgetermin Ella/.test(t), t.slice(0, 200));
  });
  await step("keine Seitenfehler", async () => soll(errors.length === 0, errors));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Beispiele heraus"));
