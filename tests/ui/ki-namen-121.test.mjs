// 2.28.121 Block B (KI und Namen): Organizer-Bereich und Titel unverändert in der Bibliothek (Klaus 15.12.: DEKRA unter „Gesundheit &
// Pflege“, Titel „20261211 2342 – Brief 9 von 10“), Umbenennen am Stift (Titel oben, Lernpaar), Schild „Name?“ mit Filter, Titel/Bereich/
// Person an der Eingangszeile → Prüf-Fenster vorbelegt. Alle Daten erfunden.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, fail, footer } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { bibliothekSuchen, listenZeilen } from "./_bibliothek.mjs";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext(DESKTOP);
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => {
    const f = window.__vaultFixture, h = await f.browserVault();
    await f.saveLocalDocument(h, new File(["Erfundener Mietvertrag Lindenweg."], "20261211 2342 – Brief 3 von 5.txt", { type: "text/plain" }), { category: "Haus & Wohnung", documentDate: null, notes: "FaWoGa: Haus & Wohnung", titel: "20261211 2342 – Brief 3 von 5" });
    await f.saveLocalDocument(h, new File(["Erfundene Police."], "Hausrat Police Probe.txt", { type: "text/plain" }), { category: "Versicherungen", documentDate: null, notes: "FaWoGa: Versicherungen", titel: "Hausrat Police Probe" });
  });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);

  await step("Punkt 11: Schild „Name?“ nur am nichtssagenden Titel, Filter „nur ohne guten Namen (n)“ (Gegenprobe: guter Titel ohne Schild)", async () => {
    await bibliothekSuchen(page, "Hausrat");
    const gut = listenZeilen(page, "Hausrat Police Probe").first(); await gut.waitFor();
    const b = await gut.locator("[data-name-frage]").count();
    await bibliothekSuchen(page, "Brief 3 von 5");
    const schlecht = listenZeilen(page, "Brief 3 von 5").first(); await schlecht.waitFor();
    const a = await schlecht.locator("[data-name-frage]").count();
    await page.locator("#bibliothek-suche").fill(""); await page.waitForTimeout(200);
    if (!(await page.locator("[data-bibliothek-filter]").count())) await page.locator("[data-bibliothek-filter-knopf]").click();
    const box = page.locator("[data-bibliothek-ohne-name]"); await box.waitFor();
    const text = await box.innerText(); await box.locator("input").check(); await page.waitForTimeout(400);
    const nurSchlecht = await listenZeilen(page, "Hausrat Police Probe").count(), schlechtDa = await listenZeilen(page, "Brief 3 von 5").count();
    const ki = await page.locator("[data-bibliothek-ki-benennen]").count();
    await box.locator("input").uncheck();
    return soll(a === 1 && b === 0 && /nur ohne guten Namen \(\d+\)/.test(text) && nurSchlecht === 0 && schlechtDa === 1 && ki === 1, { a, b, text, nurSchlecht, schlechtDa, ki });
  });

  await step("Punkt 10: Stift = „Titel, Bereich oder Person ändern“, Titel oben → umbenannt, Schild weg, Lernpaar gemerkt (Gegenprobe Abbrechen ändert nichts)", async () => {
    await bibliothekSuchen(page, "Brief 3 von 5");
    const z = listenZeilen(page, "Brief 3 von 5").first(); const id = await z.getAttribute("data-bibliothek-zeile");
    const stift = page.locator(`[data-bibliothek-bearbeiten="${id}"]`).first();
    const titelAttr = await stift.getAttribute("title");
    await stift.click(); const form = page.locator("[data-umbenennen-form]"); await form.waitFor();
    const erstes = await form.evaluate((f) => f.querySelector("input, select")?.hasAttribute("data-umbenennen-titel"));
    await form.locator("button", { hasText: "Abbrechen" }).click(); await form.waitFor({ state: "detached" });
    const nochDa = await listenZeilen(page, "Brief 3 von 5").count();
    await stift.click(); await form.waitFor();
    await form.locator("[data-umbenennen-titel]").fill("Mietvertrag Lindenweg Probe");
    for (const [w, h] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(250); await form.scrollIntoViewIfNeeded(); await page.screenshot({ path: `docs/vorschau/ki-namen-121/umbenennen-${w}.png` }); }
    await page.setViewportSize({ width: 1280, height: 800 });
    await form.locator("[data-umbenennen-speichern]").click();
    await page.waitForFunction(() => /Gespeichert ✓ Titel „Mietvertrag Lindenweg Probe“/.test(document.body.innerText), null, { timeout: 15000 });
    await bibliothekSuchen(page, "Mietvertrag Lindenweg Probe");
    const neu = listenZeilen(page, "Mietvertrag Lindenweg Probe").first(); await neu.waitFor();
    const schild = await neu.locator("[data-name-frage]").count();
    const paar = await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte-titel-lernpaare-v1") || "[]").find((p) => p.neu === "Mietvertrag Lindenweg Probe"));
    return soll(titelAttr === "Titel, Bereich oder Person ändern" && erstes && nochDa === 1 && schild === 0 && paar?.alt === "20261211 2342 – Brief 3 von 5", { titelAttr, erstes, nochDa, schild, paar });
  });

  await step("Klaus' Fund: Organizer-Übergabe „Auto & Mobilität“ mit Gesundheitswörtern im Text → Bibliothek zeigt „Auto & Mobilität“ und „Bescheinigung · DEKRA · 02.04.2024“", async () => {
    await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
    await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
    await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
    const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
    const a = await fr.evaluate(async () => {
      const d = new File(["DEKRA Automobil GmbH – Bescheinigung über die ärztliche Untersuchung (Sehtest, Gesundheit) für die Fahrerlaubnis. 02.04.2024"], "20261211 2342 – Brief 9 von 10.txt", { type: "text/plain" });
      const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-15T08:00:00.000Z", dateien: [{ pfad: d.name, name: d.name, groesse: d.size, pruefstand: "frei", kategorie: "Auto & Mobilität", schriftstueck: "Bescheinigung", absender: "DEKRA", datum: "2024-04-02", sicherheit: { kategorie: "von dir" }, gruende: {} }] });
      return window.DO_RAHMEN.uebergeben({ ordner: "Scans", index, dateien: [{ pfad: d.name, datei: d }], fehlen: [] });
    });
    soll(a.ok, a);
    await page.locator("[data-organizer-zurueck]").click();
    let z = 0; for (let i = 0; i < 60 && !z; i++) { await bibliothekSuchen(page, "DEKRA"); z = await listenZeilen(page, "Bescheinigung · DEKRA · 02.04.2024").count(); if (!z) await page.waitForTimeout(500); }
    const zeile = listenZeilen(page, "Bescheinigung · DEKRA · 02.04.2024").first();
    const bereich = (await zeile.locator(".library-zeile-bereich").innerText()).trim();
    const brief = await listenZeilen(page, "Brief 9 von 10").count();
    return soll(z === 1 && bereich === "Auto & Mobilität" && brief === 0, { z, bereich, brief });
  });

  await step("Punkt 10: Titel und Bereich an der Eingangszeile → Zeile zeigt sie, das Prüf-Fenster öffnet damit vorbelegt", async () => {
    await footer(page, "Eingang"); await page.waitForTimeout(500);
    const vorher = await page.locator("main [data-eingang-zeile]").evaluateAll((l) => l.map((e) => e.getAttribute("data-eingang-zeile")));
    await page.locator("[data-ablegen-knopf]").first().click(); await page.locator("[data-ablegen-auswahl]").waitFor();
    await page.locator('[data-ablegen-eingabe="dateien"]').setInputFiles([{ name: "scan_0042.txt", mimeType: "text/plain", buffer: Buffer.from("Erfundene Rechnung der Gärtnerei Probe über Heckenschnitt. Gesamtbetrag 120,00 €") }]);
    await footer(page, "Eingang");
    let id = null;
    for (let i = 0; i < 120 && !id; i++) { id = (await page.locator("main [data-eingang-zeile]").evaluateAll((l) => l.map((e) => e.getAttribute("data-eingang-zeile")))).find((x) => !vorher.includes(x)) || null; if (!id) await page.waitForTimeout(500); }
    soll(id, "neuer Eingang nicht in der Liste");
    const zeileK = page.locator(`main [data-eingang-zeile="${id}"]`);
    const form = page.locator(`[data-eingang-angaben="${id}"]`);
    for (let i = 0; i < 40 && !(await form.count()); i++) { if (i % 10 === 0) await zeileK.click(); await page.waitForTimeout(500); } // wartet, bis gelesen (Analyse fertig)
    await form.waitFor({ timeout: 30000 });
    await form.locator('[data-angabe="titel"]').fill("Heckenschnitt Gärtnerei Probe");
    await form.locator('[data-angabe="bereich"]').selectOption("Garten & Grundstück");
    await page.screenshot({ path: "docs/vorschau/ki-namen-121/eingang-angaben-1280.png" });
    await form.locator("[data-angaben-speichern]").click();
    await page.waitForFunction((i) => document.querySelector(`[data-eingang-zeile="${i}"]`)?.textContent.includes("Heckenschnitt Gärtnerei Probe"), id, { timeout: 10000 });
    await page.locator(`.intake-queue-item:has([data-eingang-zeile="${id}"]) button`, { hasText: "Zuordnung prüfen" }).first().click();
    const modal = page.locator(".modal").first(); await modal.waitFor();
    const werte = await modal.evaluate((m) => [...m.querySelectorAll("input")].map((e) => e.value)), karte = (await modal.locator("[data-zuordnung-karte]").innerText()).replace(/\s+/g, " ");
    return soll(werte.includes("Heckenschnitt Gärtnerei Probe") && /Garten & Grundstück\s*von dir gewählt/.test(karte), { werte: werte.slice(0, 8), karte: karte.slice(0, 200) });
  });
  const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x));
  await step("Keine Seitenfehler", async () => soll(!e.length, e.join(" | ")));
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("KI und Namen (121-B)"));
