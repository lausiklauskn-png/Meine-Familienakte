// Brief 2026-12-08 Punkt 14 (Klaus 07.12.2026: „Alle Beispieldokumente herausnehmen“): die festen Beispiele der Gesundheits-Seiten
// („Jährlicher Vorsorgetermin Ella“, „Gesundheitskontakt Nord … Beispielkontakt“) stehen nur in der Demo (Klaus 07.12.2026: „Beispiele nur noch
// in der Demo“); in einer echten Akte nimmt die App vorhandene Beispiele beim Laden einmal heraus, Eigenes bleibt, Hinweis sagt es.
import { vaultFixture } from "./_vault-fixture.mjs";
import { demoUmschalten } from "./_demo.mjs";
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, openMenu, collectErrors, beispieleHeraus } from "./_harness.mjs";
const app = await startApp();
const browser = await launchBrowser();
try {
  const page = await (await browser.newContext(DESKTOP)).newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const seite = async () => { await openMenu(page, 2, "Diagnosen, AU & ICD-Codes"); await page.waitForTimeout(300); return (await page.locator("main").innerText()).replace(/\s+/g, " "); };
  await step("Echte Akte, Beispielfamilie noch darin (Proben-Schalter): Gesundheits-Seite zeigt trotzdem keine festen Beispiele", async () => { const t = await seite(); return soll(!/Vorsorgetermin Ella/.test(t) && await page.locator("[data-ohne-beispiele]").count() === 1, t.slice(0, 200)); });
  await step("Beim Laden werden die Beispiele einmal herausgenommen: eigene Unterlage bleibt, Hinweis sagt es, kein Knopf „Bsp.-Akten“", async () => {
    await vaultFixture(page);
    await page.evaluate(async () => { const f = window.__vaultFixture; await f.saveLocalDocument(await f.browserVault(), new File(["%PDF-1.4 eigen"], "Eigene_Unterlage_Probe.pdf", { type: "application/pdf" }), { category: "Gesundheit & Pflege", documentDate: null, notes: "Eigene Eingabe" }); });
    await beispieleHeraus(page);
    await vaultFixture(page);
    const d = await page.evaluate(async () => { const f = window.__vaultFixture; return f.readLocalVaultData(await f.browserVault()); });
    const knoepfe = await page.locator("[data-bsp-weg], [data-bsp-akten], .sample-data-notice").count();
    return soll(d.documents.some((x) => x.originalName === "Eigene_Unterlage_Probe.pdf") && !d.records.some((r) => /Beispiel/.test(r.source || "")) && knoepfe === 0, { docs: d.documents.length, knoepfe });
  });
  await step("Nach dem Herausnehmen: Gesundheits-Seiten ohne feste Beispiele, mit Weg zur Bibliothek", async () => {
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
