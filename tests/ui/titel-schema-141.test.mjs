// 2.28.141 (HS5/Klaus 23.12.2026, 557 Unterlagen aus dem Organizer): „Titel anpassen (n)“ für schon Übergebenes – Vorschau alt → neu, Haken, Rückgängig, nie von selbst;
// Teilen und Drucken nehmen den Titel als Dateinamen, das Original in der Akte bleibt. Gegenprobe: alter Stand (__ausgabeNameAlt) gibt den alten Dateinamen hinaus.
// Alle Daten erfunden. Fotos 360/1280.
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, ready, step, fail, summary, collectErrors, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { bibliothekSuchen, karteOeffnen, listenZeilen } from "./_bibliothek.mjs";

const FOTO = "docs/vorschau/2.28.141"; mkdirSync(FOTO, { recursive: true });
const druckStub = `(() => { const s = window.__druck = { auftraege: [] };
  window.Capacitor.Plugins.FamilienakteDruck = { seite: async () => ({ geoeffnet: true }), dateiStueck: async () => undefined, datei: async ({ name, mime }) => { s.auftraege.push({ name, mime }); return { geoeffnet: true }; }, einstellungen: async () => ({ geoeffnet: true }) }; })();`;
const app = await startApp(); const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: "de-DE", serviceWorkers: "block" });
  await ctx.addInitScript(capacitorStub); await ctx.addInitScript(druckStub);
  const page = await ctx.newPage(); page.setDefaultTimeout(30000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => {
    const f = window.__vaultFixture, h = await f.browserVault();
    const pdf = (x) => `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\n%${x}\ntrailer<</Root 1 0 R>>\n%%EOF`;
    const leg = (name, titel, art, absender, datum, organizer = true) => f.saveLocalDocument(h, new File([pdf(name)], name, { type: "application/pdf" }), { category: "Finanzen & Konten", documentDate: datum, titel,
      notes: organizer ? `Im Datei-Organizer eingeordnet: Finanzen & Konten · Art: ${art} · Absender: ${absender}` : `FaWoGa: Finanzen & Konten · Dokumentart: ${art} · Absender: ${absender}`, textAuszug: "Schemaprobe" });
    await leg("RG-4711 final (2).pdf", "RG-4711 final (2)", "Rechnung", "Probewerk GmbH", "2024-03-05");
    await leg("document(3).pdf", "document(3)", "Kontoauszug", "Muster Sparkasse", "2024-04-30");
    await leg("Vertrag_Strom_2023.pdf", "Vertrag_Strom_2023", "Vertrag", "Beispiel Energie AG", "2023-11-02");
    await leg("scan_0007.pdf", "Omas Lieblingsrechnung", "Rechnung", "Probeladen", "2022-12-01");
    await leg("fertig.pdf", "Bescheid · Musteramt · 01.02.2024", "Bescheid", "Musteramt", "2024-02-01");
    await leg("selbst_abgelegt.pdf", "selbst_abgelegt", "Rechnung", "Probewerk GmbH", "2024-01-09", false);
  });
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const register = () => page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(); return (await f.readLocalVaultData(h)).documents.map((d) => ({ titel: d.titel, name: d.originalName, pfad: d.storedPath })); });
  const vorher = await register();
  const knopf = page.locator("[data-bibliothek-schema-titel]"), fenster = page.locator('[data-neu-einordnen="Titel an das Schema anpassen"]');

  await step("Bibliothek › Filter: „Titel anpassen (4)“ – nur aus dem Organizer und noch nicht nach Schema; nichts geändert", async () => {
    await bibliothekSuchen(page, "Schemaprobe"); await page.locator("[data-bibliothek-filter-knopf]").click(); await knopf.waitFor();
    const text = (await knopf.innerText()).trim();
    return soll(text === "Titel anpassen (4)" && JSON.stringify(await register()) === JSON.stringify(vorher), { text });
  });
  await step("Fenster: alt → neu, drei angehakt; der wohl eigene Name nicht, mit Hinweis; 1280 und 360 px ohne Überlauf", async () => {
    const maße = [];
    for (const [w, hh] of [[1280, 800], [360, 740]]) {
      await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(250);
      if (!(await fenster.count())) { await page.screenshot({ path: `${FOTO}/titel-anpassen-knopf-${w}.png` }); await knopf.click(); await fenster.waitFor(); }
      await page.waitForTimeout(200); await page.screenshot({ path: `${FOTO}/titel-anpassen-${w}.png` });
      maße.push(await page.evaluate(() => { const f = document.querySelector("[data-neu-einordnen]"); return { breit: f.scrollWidth - f.clientWidth, seite: document.documentElement.scrollWidth - innerWidth }; }));
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    const zeilen = await fenster.locator("[data-neu-einordnen-zeile]").evaluateAll((l) => l.map((x) => [x.innerText.replace(/\s+/g, " ").trim(), x.querySelector("input").checked]));
    const hinweis = await fenster.locator("[data-schema-hinweis]").count();
    const an = zeilen.filter((z) => z[1]).length, oma = zeilen.find((z) => /Omas/.test(z[0]));
    return soll(zeilen.length === 4 && an === 3 && oma && !oma[1] && hinweis === 1 && zeilen.some((z) => z[0] === "RG-4711 final (2) → Rechnung · Probewerk GmbH · 05.03.2024") && maße.every((m) => m.breit <= 0 && m.seite <= 0), { zeilen, maße, hinweis });
  });
  await step("Übernehmen (3) → drei Titel nach Schema, Dateiname und Ablageort unverändert, eigener Name bleibt", async () => {
    await fenster.locator("[data-neu-einordnen-uebernehmen]").click(); await fenster.locator("[data-neu-einordnen-ergebnis]").waitFor();
    const r = await register(), t = r.map((d) => d.titel);
    return soll(["Rechnung · Probewerk GmbH · 05.03.2024", "Kontoauszug · Muster Sparkasse · 30.04.2024", "Vertrag · Beispiel Energie AG · 02.11.2023", "Omas Lieblingsrechnung", "selbst_abgelegt"].every((x) => t.includes(x))
      && vorher.every((v) => r.some((d) => d.name === v.name && d.pfad === v.pfad)), { t });
  });
  await step("Rückgängig → alle Titel wie vorher; danach noch einmal übernehmen", async () => {
    await fenster.locator("[data-neu-einordnen-rueckgaengig]").click(); await fenster.locator("[data-neu-einordnen-zurueck-fertig]").waitFor();
    const zurueck = (await register()).every((d) => vorher.some((v) => v.titel === d.titel && v.name === d.name));
    await fenster.locator(".modal-actions button", { hasText: "Schließen" }).click(); await page.waitForTimeout(500);
    await knopf.click(); await fenster.waitFor(); await fenster.locator("[data-neu-einordnen-uebernehmen]").click(); await fenster.locator("[data-neu-einordnen-ergebnis]").waitFor();
    await fenster.locator(".modal-actions button", { hasText: "Schließen" }).click(); await page.waitForTimeout(500);
    const rest = (await knopf.innerText()).trim();
    return soll(zurueck && rest === "Titel anpassen (1)", { zurueck, rest });
  });
  await step("Auswahl › „Titel an das Schema anpassen“ nimmt nur die gewählten", async () => {
    await bibliothekSuchen(page, "Bescheid Musteramt"); await listenZeilen(page, "Bescheid · Musteramt").first().locator("input[type=checkbox]").check();
    const aktion = page.locator('[data-auswahl-aktion="schema"]'); if (!(await aktion.isVisible())) await page.locator('[data-auswahl-leiste="Dokumente"] [data-mehr-menue], [data-auswahl-leiste="Dokumente"] button', { hasText: "Mehr" }).first().click();
    await aktion.click(); await fenster.waitFor();
    const leer = await fenster.locator("[data-neu-einordnen-leer]").innerText(); await fenster.locator(".modal-actions button").first().click();
    return soll(/Nichts zu ändern/.test(leer), leer);
  });
  const hinaus = async () => {
    const karte = await karteOeffnen(page, "Kontoauszug Muster Sparkasse", { text: "30.04.2024" });
    const g0 = await page.evaluate(() => (window.__capState.geteilt || []).length), d0 = await page.evaluate(() => window.__druck.auftraege.length);
    await karte.locator("[data-dokument-teilen]").click(); await page.waitForFunction((n) => (window.__capState.geteilt || []).length > n, g0);
    await karte.locator("[data-dokument-drucken]").click(); await page.waitForFunction((n) => window.__druck.auftraege.length > n, d0);
    return page.evaluate(() => ({ teilen: window.__capState.geteilt.at(-1).name, drucken: window.__druck.auftraege.at(-1).name }));
  };
  await step("Teilen und Drucken: die Datei heißt wie der Titel; in der Akte bleibt „document(3).pdf“", async () => {
    const h = await hinaus(), soll_ = "Kontoauszug - Muster Sparkasse - 30.04.2024.pdf";
    return soll(h.teilen === soll_ && h.drucken === soll_ && (await register()).some((d) => d.name === "document(3).pdf"), h);
  });
  await step("Gegenprobe (alter Stand): der alte Dateiname geht hinaus", async () => {
    await page.evaluate(() => { globalThis.__ausgabeNameAlt = true; }); const h = await hinaus(); await page.evaluate(() => { delete globalThis.__ausgabeNameAlt; });
    return soll(h.teilen === "document(3).pdf" && h.drucken === "document(3).pdf", h);
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Titel nach Schema (141)"));
