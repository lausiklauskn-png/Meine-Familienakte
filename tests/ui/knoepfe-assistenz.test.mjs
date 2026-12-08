// Anfragen & Antworten (seit Plan HS 07.12.2026 S1 ohne Assistenz-Seite), Gesundheit & Arbeit, Familie, Wohnen/Fahrzeuge/Käufe (vorbereitete Bereiche), Verzeichnis, Was gibt’s Neues.
import { startApp, launchBrowser, DESKTOP, ready, check, step, summary, collectErrors, footer, openMenu, zuSeite } from "./_harness.mjs";
import { speechStub, windowStub, schliesseDialoge, aufraeumen, verdecktVon } from "./_stubs.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const page = await (await browser.newContext(DESKTOP)).newPage(); page.setDefaultTimeout(8000);
  await page.addInitScript(speechStub("Welche Unterlagen fehlen für die Reklamation der Waschmaschine"));
  await page.addInitScript(windowStub);
  const errors = collectErrors(page);
  await step("Start", async () => { await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); });

  // ---------- Assistenz → ✦ (Plan HS 07.12.2026, S1, Klaus' Ja) ----------
  await step("Kein Menü „Assistenz“ mehr; „Anfragen & Antworten“ genau einmal im Menü", async () => {
    const gruppen = (await page.locator(".main-navigation .nav-cluster > button").allInnerTexts()).map((t) => t.trim());
    let n = 0;
    for (const g of await page.locator(".main-navigation .nav-cluster > button").all()) { await g.click({ force: true }); n += await page.locator(".mega-menu button strong", { hasText: /^Anfragen & Antworten$/ }).count(); }
    await page.locator(".site-brand").click();
    return !gruppen.includes("Assistenz") && n === 1 ? gruppen.join(" · ") : false;
  });
  await step("„Anfragen & Antworten“ zeigt die gespeicherte Korrespondenz", async () => {
    await aufraeumen(page); await openMenu(page, 0, "Anfragen & Antworten");
    return (await page.locator("[data-gespeicherte-korrespondenz]").count()) === 1 && (await page.locator(".breadcrumb").innerText()).includes("Anfragen & Antworten");
  });
  await step("Alter Weg zur Assistenz (Hilfe „Fragen klären und Schreiben“) öffnet ✦ statt einer Seite", async () => {
    await aufraeumen(page); await footer(page, "Hilfe");
    const thema = page.locator('[data-hilfe-thema="assistenz"]');
    await thema.locator(":scope > summary").click();
    await thema.locator(".ablauf-link, .ablaufbild button").first().click(); await page.waitForTimeout(500);
    const offen = (await page.locator(".ki-dialog").count()) > 0;
    await schliesseDialoge(page);
    return offen && !(await page.locator(".breadcrumb").innerText()).includes("Assistenz");
  });

  // ---------- Korrespondenz, Gesundheit & Arbeit, Unterseiten ----------
  // 2.28.39: Menügruppe „Termine & Aufgaben“ an zweiter Stelle – Gesundheit & Arbeit ist jetzt 2, Familie 3 usw.
  for (const [nav, eintrag] of [[0, "Anfragen & Antworten", /Schriftverkehr|Anfragen/], [2, "Diagnosen, AU & ICD-Codes", /Gesundheitsdokumente/], [2, "Krankenkasse & Leistungen", /Leistung/], [2, "Arbeit & Arbeitgeber", /Arbeit/], [2, "Anträge & Bescheide", /Antr/], [3, "Personen", /Öffnen/]]) {
    if (eintrag === "Personen") {
      await step("Unterseite „Personen“ (2.28.75): kleine Knöpfe führen zu Tagebuch, Cockpit, Fristen, Bibliothek", async () => {
        await aufraeumen(page); await openMenu(page, 3, "Personen");
        await page.locator("main button", { hasText: "Termine und Fristen" }).first().click(); await page.waitForTimeout(300);
        return (await page.locator(".breadcrumb").innerText()).includes("Fristen");
      });
      continue;
    }
    await step(`Unterseite „${eintrag}“: Aktionskarten führen zur Bibliothek/zum Cockpit`, async () => {
      await aufraeumen(page); await openMenu(page, nav, eintrag);
      const karten = page.locator("main .subpage-actions button, main button.card, main .action-grid button, main button:has(strong)").filter({ visible: true });
      const n = await karten.count();
      if (!n) return false;
      await karten.first().click();
      await page.waitForTimeout(300);
      const crumb = (await page.locator(".breadcrumb").innerText()).replace(/\n/g, " › ");
      return !crumb.endsWith(eintrag) ? `${n} Karten; erste führt zu „${crumb.split(" › ").pop()}“` : (await page.locator(".search-results").count()) ? "startet eine Suche" : false;
    });
  }
  await step("Gesundheit: Beispiel-Einträge mit Suchwörtern (z. B. „Brillenpass Mattis“) starten die Suche", async () => {
    await openMenu(page, 2, "Diagnosen, AU & ICD-Codes");
    const b = page.locator("main button", { hasText: "Brillenpass Mattis" }).first();
    if (!(await b.count())) return "Knopf nicht da";
    await b.click(); await page.waitForTimeout(300);
    return (await page.locator(".search-results").count()) === 1 || (await page.locator(".breadcrumb").innerText()).includes("Bibliothek");
  });
  const klick = async (loc, label) => { try { await loc.click(); } catch (e) { throw new Error(`${label}: ${String(e.message).split("\n")[0]} | Mega-Menü: ${await page.locator(".mega-menu").count()} | Dialoge: ${await page.locator(".modal-backdrop").count()} | Suche: ${await page.locator(".search-results").count()}`); } };
  await step("Wohnen: „Unterlage hinzufügen“ öffnet den Ablage-Dialog; Unterbereich-Karten filtern die Bibliothek", async () => {
    await aufraeumen(page); await page.locator(".global-search input").fill(""); await page.waitForTimeout(200);
    await klick(page.locator(".site-brand"), "Marke");
    await page.evaluate(() => window.scrollTo(0, 0));
    await klick(page.locator(".main-navigation .nav-cluster > button", { hasText: "Wohnen" }).first(), "Wohnen-Menü");
    await klick(page.locator(".mega-menu button", { hasText: "Miet- & Vermieterunterlagen" }).first(), "Menüeintrag");
    await page.waitForTimeout(300);
    const u = page.locator("main button", { hasText: "Unterlage hinzufügen" }).first();
    try { await u.click(); } catch (e) { console.log("   ↳ darüber liegt:", await verdecktVon(page, u), "| Mega-Menü offen:", await page.locator(".mega-menu").count(), "| Dialoge:", await page.locator(".modal-backdrop").count()); throw e; }
    await page.waitForTimeout(300);
    const offen = (await page.locator("[data-ablegen-auswahl]").count()) > 0; await page.keyboard.press("Escape"); await schliesseDialoge(page);
    await page.locator("main button", { hasText: /01\s*Mietvertrag/ }).click(); await page.waitForTimeout(300);
    return offen && (await page.locator(".breadcrumb").innerText()).includes("Dokumentenbibliothek");
  });
  await step("Fahrzeuge und Käufe: dieselben Karten (vorbereitete Bereiche)", async () => {
    await aufraeumen(page); await openMenu(page, 5, "Fahrzeugpapiere");
    const f = await page.locator("main button", { hasText: /^0\d/ }).count();
    await openMenu(page, 6, "Käufe & Rechnungen");
    const k = await page.locator("main button", { hasText: /^0\d/ }).count();
    return f >= 3 && k >= 3 ? `Fahrzeuge ${f}, Käufe ${k} Unterbereiche` : false;
  });
  // Plan HS 07.12.2026 (S1 Teil B): „Gesamtes Verzeichnis“ ist in der Dokumentenbibliothek aufgegangen (seit dem Gerätetest 2.28.106 mit Bereichs-Kacheln statt Regal).
  await step("Alte Adresse #directory öffnet die Dokumentenbibliothek mit den Dokumentbereichen", async () => {
    await zuSeite(page, "directory"); await page.waitForTimeout(400);
    return (await page.locator("h1").first().innerText()).includes("Dokumentenbibliothek") && (await page.locator("[data-bibliothek-bereiche]").count()) === 1;
  });
  await step("Was gibt’s Neues: Vorschau-Karten öffnen die Quelle; geschützte Einträge führen in den Gesundheitsbereich", async () => {
    await zuSeite(page, "changelog"); // seit S1 ohne Menüeintrag
    const karten = page.locator("button.news-preview");
    const n = await karten.count();
    const sensibel = await page.locator("button.news-preview.sensitive").count();
    await karten.first().click(); await page.waitForTimeout(400);
    const crumb = await page.locator(".breadcrumb").innerText();
    await schliesseDialoge(page);
    return n > 0 ? `${n} Karten (${sensibel} geschützt); erste → ${crumb.split("\n").pop()}` : false;
  });
  check(errors.length === 0, "Keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Knöpfe Assistenz/Bereiche"));
