// Plan HS 07.12.2026, Sitzung S1 Teil B (Vorschau docs/vorschau/bibliothek-regal-bereiche-s1.html, Klaus „passt“): Dokumentenbibliothek
// als eine Seite (Neueste / gerade in Arbeit · Regal · Liste), Regal eine Ebene tiefer, „alle n ›“ filtert, eigene Bereiche und Unterpunkte
// (gespeicherte Filter) im Regal und im Menü „Eigene Bereiche“, Bereich entfernen → Unterlagen bleiben. Beispielfamilie (erfunden).
import { startApp, launchBrowser, DESKTOP, HANDY, ready, step, soll, summary, collectErrors, footer, zuSeite } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
const bestaetigen = async (page) => { await page.locator(".page-dialog button[type=submit]").click(); await page.waitForTimeout(300); };
try {
  const page = await (await browser.newContext({ ...DESKTOP, viewport: { width: 1000, height: 1100 } })).newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await footer(page, "Dokumentenbibliothek");

  await step("Eine Seite: Neueste / gerade in Arbeit, darunter Regal, darunter die Liste mit Filtern", async () => {
    const lage = await page.evaluate(() => ["[data-bibliothek-neueste]", "[data-bibliothek-regal]", "[data-bibliothek-liste]"].map((s) => document.querySelector(s)?.getBoundingClientRect().top ?? -1));
    return soll(lage.every((y) => y >= 0) && lage[0] < lage[1] && lage[1] < lage[2] && (await page.locator(".library-filter-grid").count()) === 1, lage);
  });
  await step("Tablet (1000 px): Regal zwei Spalten; Kästen mit Anzahl und höchstens drei neuesten", async () => {
    const spalten = await page.locator(".regal-raster").evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(" ").length);
    const kaesten = await page.locator("[data-regal-kasten]").evaluateAll((ks) => ks.map((k) => ({ n: k.querySelectorAll("li").length, a: k.querySelector(".regal-anzahl")?.textContent })));
    return soll(spalten === 2 && kaesten.length >= 3 && kaesten.every((k) => k.n <= 3 && /^\d+$/.test(k.a || "")), { spalten, kaesten });
  });
  await step("„alle n ›“ filtert die Liste genau auf den Kasten", async () => {
    const k = page.locator("[data-regal-kasten='Haus & Wohnung']");
    const n = Number(await k.locator(".regal-anzahl").innerText());
    await k.locator("[data-regal-alle]").click(); await page.waitForTimeout(500);
    const t = await page.locator("[data-filter-aktiv]").innerText();
    const zahl = await page.locator(".news-result-heading h2").innerText();
    return soll(t.includes("Haus & Wohnung") && zahl.startsWith(`${n} `), { n, t, zahl });
  });
  await step("Familie & Personen: ein Tipp eine Ebene tiefer (Personen), dann Person → ihre Bereiche; Pfad zurück", async () => {
    await page.locator("[data-regal-tiefer='personen']").click();
    const personen = await page.locator("[data-regal-kasten]").count();
    await page.locator("[data-regal-tiefer^='person:']").first().click();
    const pfad = await page.locator("[data-regal-pfad]").innerText();
    const unten = await page.locator("[data-regal-kasten]").allInnerTexts();
    await page.locator("[data-regal-pfad] button", { hasText: "Regal" }).first().click();
    return soll(personen > 0 && pfad.split("›").length === 3 && unten.length > 0 && (await page.locator("[data-regal-pfad]").count()) === 0, { personen, pfad, unten: unten.length });
  });

  await step("+ Eigener Bereich „Hobby“: steht im Regal (eigener Bereich), im Menü „Eigene Bereiche“ und bei den Lebensbereichen (Prüf-Fenster)", async () => {
    await page.locator("[data-bibliothek-regal] [data-bereich-neu]").click();
    await page.locator("[data-bereich-name]").fill("Hobby"); await page.locator("[data-bereich-anlegen]").click(); await page.waitForTimeout(300);
    const kasten = await page.locator("[data-regal-kasten='Hobby']").innerText();
    const gruppe = page.locator(".main-navigation .nav-cluster > button", { hasText: "Eigene Bereiche" });
    await gruppe.click(); const menue = await page.locator(".mega-menu").innerText(); await gruppe.click();
    // Seit HS 07.12.: in der Akte (Register), dieselbe Liste wie im Prüf-Fenster – sichtbar bei den Lebensbereichen der Startseite.
    await footer(page, "Startseite"); const start = await page.locator("[data-start-bereiche]").innerText(); await footer(page, "Dokumentenbibliothek");
    return soll(/eigener Bereich/.test(kasten) && /Alles in „Hobby“/.test(menue) && /\+ Unterpunkt/.test(menue) && /Hobby/.test(start), { kasten, menue, start: start.slice(0, 200) });
  });
  await step("+ Unterpunkt „Garten“ in Haus & Wohnung: Knopf im Kasten, eine Ebene tiefer als Kasten, im Menü „Wohnen“", async () => {
    await page.locator("[data-regal-unterpunkt-neu='Haus & Wohnung']").click();
    await page.locator("[data-unterpunkt-name]").fill("Garten"); await page.locator("[data-unterpunkt-suche]").fill("Garten");
    await page.locator("[data-unterpunkt-speichern]").click(); await page.waitForTimeout(300);
    const chip = await page.locator("[data-regal-kasten='Haus & Wohnung'] [data-regal-unterpunkt='Garten']").count();
    await page.locator("[data-regal-tiefer='bereich:Haus & Wohnung']").click();
    const tiefer = await page.locator("[data-regal-kasten='Garten']").count();
    await page.locator("[data-regal-pfad] button", { hasText: "Regal" }).first().click();
    const wohnen = page.locator(".main-navigation .nav-cluster > button", { hasText: "Wohnen" });
    await wohnen.click(); const menue = await page.locator(".mega-menu").innerText(); await wohnen.click();
    return soll(chip === 1 && tiefer === 1 && /Garten/.test(menue) && /Miet- & Vermieterunterlagen/.test(menue), { chip, tiefer, menue });
  });
  await step("Menü „Wohnen › Garten“ öffnet die Bibliothek mit dem gespeicherten Filter", async () => {
    await footer(page, "Garten");
    const t = await page.locator("[data-filter-aktiv]").innerText().catch(() => "");
    return soll(/Haus & Wohnung/.test(t) && /Garten/.test(t) && /Dokumentenbibliothek/.test(await page.locator("h1").first().innerText()), t);
  });
  await step("Unterpunkt umbenennen (Stift) und doppelter Name wird abgewiesen", async () => {
    await page.locator("[data-regal-tiefer='bereich:Haus & Wohnung']").click();
    await page.locator("[data-unterpunkt-stift='Garten']").click();
    await page.locator("[data-unterpunkt-name]").fill("Garten & Balkon"); await page.locator("[data-unterpunkt-speichern]").click(); await page.waitForTimeout(300);
    const neu = await page.locator("[data-regal-kasten='Garten & Balkon']").count();
    await page.locator("[data-regal-pfad] button", { hasText: "Regal" }).first().click();
    await page.locator("[data-regal-unterpunkt-neu='Haus & Wohnung']").click();
    await page.locator("[data-unterpunkt-name]").fill("garten & balkon"); await page.locator("[data-unterpunkt-suche]").fill("x"); await page.locator("[data-unterpunkt-speichern]").click();
    const fehler = await page.locator("[data-unterpunkt-dialog] .form-error").innerText();
    await page.locator("[data-unterpunkt-dialog] button[aria-label='Fenster schließen']").click();
    return soll(neu === 1 && /gibt es/.test(fehler), { neu, fehler });
  });
  await step("Eigenen Bereich entfernen: nach Rückfrage weg aus Regal und Menü, nichts gelöscht", async () => {
    const vorher = Number((await page.locator(".news-result-heading h2").innerText()).split(" ")[0]);
    await page.locator("[data-bibliothek-liste] .library-filter-active button", { hasText: "Filter aufheben" }).click().catch(() => {});
    const alle = Number((await page.locator(".news-result-heading h2").innerText()).split(" ")[0]);
    await page.locator("[data-bereich-entfernen='Hobby']").click(); await bestaetigen(page);
    const kasten = await page.locator("[data-regal-kasten='Hobby']").count();
    const gruppen = await page.locator(".main-navigation .nav-cluster > button").allInnerTexts();
    const danach = Number((await page.locator(".news-result-heading h2").innerText()).split(" ")[0]);
    return soll(kasten === 0 && !gruppen.some((g) => /Eigene Bereiche/i.test(g)) && danach === alle && vorher <= alle, { kasten, gruppen, alle, danach });
  });
  await step("Alte Adresse #directory öffnet die Bibliothek; kein Menüeintrag „Gesamtes Verzeichnis“", async () => {
    await zuSeite(page, "directory");
    const h1 = await page.locator("h1").first().innerText();
    await footer(page, "Gesamtes Verzeichnis").then(() => { throw new Error("noch im Menü"); }, () => {});
    return soll(/Dokumentenbibliothek/.test(h1), h1);
  });
  await step("Tablet: keine Seitenfehler", async () => soll(!errors.length, errors));

  // HS 07.12.: dieselben Wege in Handybreite (412 px, Fold 7 außen) über das Handy-Menü – nicht nur am Desktop.
  const handy = await (await browser.newContext({ ...HANDY, viewport: { width: 412, height: 915 } })).newPage(); const hErrors = collectErrors(handy);
  await handy.goto(app.base, { waitUntil: "networkidle" }); await ready(handy);
  await step("Handy 412 px: Bibliothek über das Handy-Menü; Neueste, Regal, Liste untereinander; Regal eine Spalte, kein Querrollen", async () => {
    const menueKnopf = await handy.locator(".mobile-menu-button").isVisible();
    await footer(handy, "Dokumentenbibliothek");
    const spalten = await handy.locator(".regal-raster").evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(" ").length);
    const lage = await handy.evaluate(() => ["[data-bibliothek-neueste]", "[data-bibliothek-regal]", "[data-bibliothek-liste]"].map((s) => document.querySelector(s)?.getBoundingClientRect().top ?? -1));
    const ueber = await handy.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    return soll(menueKnopf && spalten === 1 && lage[0] < lage[1] && lage[1] < lage[2] && ueber <= 1, { menueKnopf, spalten, lage, ueber });
  });
  await step("Handy: „alle n ›“ im Kasten filtert die Liste", async () => {
    const k = handy.locator("[data-regal-kasten='Haus & Wohnung']"); await k.scrollIntoViewIfNeeded();
    const n = Number(await k.locator(".regal-anzahl").innerText());
    await k.locator("[data-regal-alle]").click(); await handy.waitForTimeout(500);
    const zahl = await handy.locator(".news-result-heading h2").innerText();
    return soll((await handy.locator("[data-filter-aktiv]").innerText()).includes("Haus & Wohnung") && zahl.startsWith(`${n} `), { n, zahl });
  });
  await step("Handy: Kasten-Kopf geht eine Ebene tiefer, Pfad führt zurück", async () => {
    const t = handy.locator("[data-regal-tiefer='personen']"); await t.scrollIntoViewIfNeeded(); await t.click();
    const n = await handy.locator("[data-regal-kasten]").count();
    await handy.locator("[data-regal-pfad] button", { hasText: "Regal" }).first().click();
    return soll(n > 0 && (await handy.locator("[data-regal-pfad]").count()) === 0, n);
  });
  await step("Handy: eigenen Bereich anlegen (Dialog passt ins Bild), dann im Handy-Menü unter „Eigene Bereiche“ öffnen", async () => {
    const neu = handy.locator("[data-bibliothek-regal] [data-bereich-neu]"); await neu.scrollIntoViewIfNeeded(); await neu.click();
    const breit = await handy.locator("[data-bereich-dialog]").evaluate((d) => d.getBoundingClientRect().right <= window.innerWidth + 1);
    await handy.locator("[data-bereich-name]").fill("Arbeit – Büro"); await handy.locator("[data-bereich-anlegen]").click(); await handy.waitForTimeout(300);
    await handy.evaluate(() => window.scrollTo(0, 0)); await handy.locator(".mobile-menu-button").click();
    const gruppen = await handy.locator(".main-navigation .nav-cluster > button").allInnerTexts();
    await handy.locator(".mobile-menu-button").click();
    await footer(handy, "Alles in „Arbeit – Büro“");
    const t = await handy.locator("[data-filter-aktiv]").innerText();
    return soll(breit && gruppen.some((g) => /Eigene Bereiche/i.test(g)) && /Arbeit – Büro/.test(t), { breit, gruppen, t });
  });
  await step("Handy: „+ Unterpunkt“ aus dem Handy-Menü (Wohnen) legt den Unterpunkt an", async () => {
    await footer(handy, "+ Unterpunkt");
    await handy.locator("[data-unterpunkt-name]").fill("Strom"); await handy.locator("[data-unterpunkt-suche]").fill("Strom");
    await handy.locator("[data-unterpunkt-speichern]").click(); await handy.waitForTimeout(300);
    await footer(handy, "Strom");
    return soll(/Strom/.test(await handy.locator("[data-filter-aktiv]").innerText()), "Filter fehlt");
  });
  await step("Handy: keine Seitenfehler", async () => soll(!hErrors.length, hErrors));
} catch (error) { console.log("Abbruch:", error?.message || error); process.exitCode = 1; }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Bibliothek mit Regal") || process.exitCode || 0);
