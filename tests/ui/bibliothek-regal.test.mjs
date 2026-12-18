// Gerätetest 2.28.106 (Klaus 08.12.2026, „genau so“; Vorschau docs/vorschau/bibliothek-2026-12-08.html): die Bibliothek wieder wie 2.28.105 –
// EIN Kasten „Dokumente durchsuchen“ (Suchfeld, „Alle ansehen“, „+ Neue Unterlage“, Zeile Sortierung + „Filter ▸“), „Neueste Dokumente“ als
// Zeilen (zuklappbar), „Dokumentbereiche“ als Kacheln (Tipp öffnet NUR diesen Bereich, „Alle aufklappen“), „Alle ansehen“/Suchwort/Filter zeigt
// die ganze Liste mit Ankreuzfeldern. Kein „Regal“, kein „Neueste / gerade in Arbeit“. Was 2.28.106 brachte, bleibt: eigene Bereiche, Unterpunkte
// (gespeicherte Filter) mit Menü, Bereich entfernen → Unterlagen bleiben. Dazu: JEDE Unterlage steht in der Bibliothek (Startkasten =
// „Alle ansehen“ = Unterlagen-Treffer der Suche oben, auch aus dem Pro-Tresor und aus Mails); Schrift bleibt im Rahmen. Beispielfamilie (erfunden).
// Dateiname aus 2.28.106 behalten (Probe angepasst, nicht ersetzt).
import { startApp, launchBrowser, DESKTOP, HANDY, ready, step, soll, summary, collectErrors, footer, zuSeite } from "./_harness.mjs";
import { zeilenBereich, zeilenHandlung } from "./_bibliothek.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp();
const browser = await launchBrowser();
const bestaetigen = async (page) => { await page.locator(".page-dialog button[type=submit]").click(); await page.waitForTimeout(400); };
/** Schrift im Rahmen: kein Kind ragt über seine Karte/Zeile/Kachel hinaus, nichts rollt quer. */
const imRahmen = (page) => page.evaluate(() => {
  const fehler = [];
  const huellen = document.querySelectorAll("[data-bibliothek-suche], .library-zeile, [data-bereich-kachel], .bereich-unterpunkt, .bibliothek-bereiche-rand, .search-command-bar");
  for (const h of huellen) {
    const r = h.getBoundingClientRect(); if (!r.width) continue;
    for (const k of h.querySelectorAll("*")) {
      const kr = k.getBoundingClientRect(); if (!kr.width || getComputedStyle(k).position === "absolute" || k.closest(".bsp-ecke, [data-bsp-ecke]")) continue;
      if (kr.right > r.right + 1.5 || kr.left < r.left - 1.5) { fehler.push(`${h.className || h.tagName} › ${(k.textContent || k.tagName).trim().slice(0, 30)}`); break; }
    }
  }
  return { fehler: fehler.slice(0, 5), quer: document.documentElement.scrollWidth - window.innerWidth };
});
const anzahlListe = async (page) => Number((await page.locator("[data-bibliothek-anzahl]").innerText()).split(" von ")[1].split(" ")[0]);
const sucheOben = async (page, wort) => {
  await page.locator(".search-command-bar input").fill(wort); await page.waitForTimeout(900);
  const h = await page.locator("[data-such-gruppe='Dokumente'] h3").innerText().catch(() => "(0)");
  await page.locator(".search-command-bar input").fill(""); await page.waitForTimeout(500);
  return Number((h.match(/\((\d+)\)/) || [0, 0])[1]);
};
const zaehlen = async (page) => {
  await footer(page, "Startseite"); const start = Number(await page.locator('[data-ak="unt"] em').innerText());
  const suche = await sucheOben(page, "Unterlagen");
  await footer(page, "Dokumentenbibliothek"); await page.locator("[data-bibliothek-alle]").click(); await page.waitForTimeout(400);
  const bib = await anzahlListe(page); const zeilen = await page.locator("[data-bibliothek-liste] [data-bibliothek-zeile]").count();
  return { start, suche, bib, zeilen };
};
try {
  const context = await browser.newContext({ ...DESKTOP, viewport: { width: 1000, height: 1100 } });
  const page = await context.newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await footer(page, "Dokumentenbibliothek");

  await step("Aufbau: Suchkasten (Sortierung + Filter ▸, Felder zu) · Neueste als Zeilen · Dokumentbereiche als Kacheln; ganze Liste erst auf Wunsch", async () => {
    const lage = await page.evaluate(() => ["[data-bibliothek-suche]", "[data-bibliothek-neueste]", "[data-bibliothek-bereiche]"].map((s) => document.querySelector(s)?.getBoundingClientRect().top ?? -1));
    const kasten = page.locator("[data-bibliothek-suche]");
    const teile = { sort: await kasten.locator("[data-bibliothek-sortierung]").count(), filter: await kasten.locator("[data-bibliothek-filter-knopf]").getAttribute("aria-expanded"), felder: await kasten.locator("[data-bibliothek-filter]").count(),
      alle: await kasten.locator("[data-bibliothek-alle]").count(), neu: await kasten.locator("button", { hasText: "Neue Unterlage" }).count() };
    const neueste = await page.locator("[data-bibliothek-neueste] [data-bibliothek-zeile]").count();
    const kacheln = await page.locator("[data-bereich-kachel]").count();
    const liste = await page.locator("[data-bibliothek-liste]").count();
    return soll(lage.every((y) => y >= 0) && lage[0] < lage[1] && lage[1] < lage[2] && teile.sort === 1 && teile.filter === "false" && teile.felder === 0 && teile.alle === 1 && teile.neu === 1 && neueste > 0 && neueste <= 8 && kacheln >= 3 && liste === 0, { lage, teile, neueste, kacheln, liste });
  });
  await step("Gegenprobe: kein „Regal“, kein „gerade in Arbeit“, keine eigenen Kästen „Liste mit Filtern“/„Gefilterter Bestand“", async () => {
    const text = await page.locator("main").innerText();
    return soll(!/Regal|gerade in Arbeit|Liste mit Filtern|Gefilterter Bestand/.test(text) && (await page.locator("[data-regal-kasten], [data-bibliothek-regal], .library-filters").count()) === 0, text.match(/Regal|gerade in Arbeit|Liste mit Filtern|Gefilterter Bestand/g));
  });
  await step("Zwei Suchen mit ⓘ: oben ganze Akte, unten nur Unterlagen dieser Seite – Texte nennen den Unterschied", async () => {
    await page.locator(".search-command-bar button[aria-label='In der Familienakte suchen erklären']").click(); await page.waitForTimeout(200);
    const oben = await page.locator(".start-info-panel[role=note]").last().innerText().catch(() => "");
    await page.keyboard.press("Escape"); await page.mouse.click(5, 5);
    await page.locator("[data-bibliothek-suche] button[aria-label='Dokumente durchsuchen erklären']").click(); await page.waitForTimeout(200);
    const unten = await page.locator(".start-info-panel[role=note]").last().innerText().catch(() => "");
    await page.keyboard.press("Escape"); await page.mouse.click(5, 5);
    return soll(/ganzen Akte/.test(oben) && /Termine/.test(oben) && /nur die Unterlagen dieser Seite/.test(unten) && /ganzen Akte/.test(unten), { oben, unten });
  });
  await step("„Filter ▸“ klappt Bereich, Person, Dokumentart, Von, Bis auf; ein Filter zeigt die Liste „n von N“ und „1 Filter aktiv“", async () => {
    await page.locator("[data-bibliothek-filter-knopf]").click();
    const felder = await page.locator("[data-bibliothek-filter] label > span").allInnerTexts();
    await page.locator("[data-bibliothek-filter] select").first().selectOption("Haus & Wohnung"); await page.waitForTimeout(300);
    const titel = await page.locator("[data-bibliothek-anzahl]").innerText();
    const aktiv = await page.locator(".library-filter-zahl").innerText();
    // 2.28.124: im gewählten Bereich steht keine Bereichs-Spalte mehr – der Bereich je Zeile kommt dann aus dem Tooltip des Titels
    const zeilen = page.locator("[data-bibliothek-liste] [data-bibliothek-zeile]"); const bereiche = [];
    for (let i = 0; i < await zeilen.count(); i++) bereiche.push(await zeilenBereich(zeilen.nth(i)));
    await page.locator("[data-bibliothek-liste-schliessen]").click(); await page.locator("[data-bibliothek-filter-knopf]").click();
    return soll(["Bereich", "Person", "Dokumentart", "Von", "Bis"].every((f) => felder.includes(f)) && /^\d+ von \d+ Unterlagen$/.test(titel) && /1 Filter aktiv/.test(aktiv) && bereiche.length > 0 && bereiche.every((b) => b === "Haus & Wohnung")
      && (await page.locator("[data-bibliothek-liste]").count()) === 0, { felder, titel, aktiv, bereiche });
  });
  await step("Kachel „Haus & Wohnung“: Tipp öffnet NUR diesen Bereich (Zeilen = Zahl der Kachel), zweiter Tipp schließt", async () => {
    const k = page.locator("[data-bereich-kachel='Haus & Wohnung']");
    const n = Number((await k.locator("small").innerText()).split(" ")[0]);
    await k.click(); await page.waitForTimeout(300);
    const offen = await page.locator("[data-bereich-offen]").count();
    const zeilen = await page.locator("[data-bereich-offen='Haus & Wohnung'] [data-bibliothek-zeile]").count();
    const gedrueckt = await k.getAttribute("aria-pressed");
    await k.click(); await page.waitForTimeout(200);
    return soll(offen === 1 && zeilen === n && gedrueckt === "true" && (await page.locator("[data-bereich-offen]").count()) === 0, { n, offen, zeilen, gedrueckt });
  });
  await step("„Alle aufklappen“ öffnet jeden Bereich, danach heißt der Knopf „Alle zuklappen“ und schließt alle", async () => {
    const kacheln = await page.locator("[data-bereich-kachel]").count();
    await page.locator("[data-bereiche-alle]").click(); await page.waitForTimeout(300);
    const offen = await page.locator("[data-bereich-offen]").count(); const knopf = await page.locator("[data-bereiche-alle]").innerText();
    await page.locator("[data-bereiche-alle]").click(); await page.waitForTimeout(200);
    return soll(offen === kacheln && /Alle zuklappen/.test(knopf) && (await page.locator("[data-bereich-offen]").count()) === 0, { kacheln, offen, knopf });
  });
  await step("„Neueste Dokumente“ lässt sich zuklappen und wieder aufklappen", async () => {
    await page.locator("[data-neueste-klapp]").click(); const zu = await page.locator("[data-bibliothek-neueste] [data-bibliothek-zeile]").count();
    await page.locator("[data-neueste-klapp]").click(); const auf = await page.locator("[data-bibliothek-neueste] [data-bibliothek-zeile]").count();
    return soll(zu === 0 && auf > 0, { zu, auf });
  });
  await step("„Alle ansehen“: ganze Liste mit Ankreuzfeldern; Sortierung „Titel A–Z“ gilt in der Liste und bei Neueste", async () => {
    await page.locator("[data-bibliothek-alle]").click(); await page.waitForTimeout(300);
    const n = await anzahlListe(page); const haken = await page.locator("[data-bibliothek-liste] [data-bibliothek-wahl]").count();
    await page.locator("[data-bibliothek-sortierung]").selectOption("title"); await page.waitForTimeout(300);
    const sortiert = (l) => l.every((t, i) => !i || l[i - 1].localeCompare(t, "de") <= 0);
    const liste = await page.locator("[data-bibliothek-liste] .library-zeile-titel").allInnerTexts();
    const neu = await page.locator("[data-bibliothek-neueste] .library-zeile-titel").allInnerTexts();
    await page.locator("[data-bibliothek-sortierung]").selectOption("newest");
    return soll(n > 0 && haken === n && liste.length === n && sortiert(liste) && sortiert(neu), { n, haken, liste: liste.slice(0, 3), neu: neu.slice(0, 3) });
  });
  await step("Schrift im Rahmen (1000 px): Suchkasten, Zeilen, Kacheln, Rand-Knöpfe", async () => {
    await page.locator("[data-bereiche-alle]").click(); await page.waitForTimeout(200);
    const r = await imRahmen(page); await page.locator("[data-bereiche-alle]").click();
    return soll(!r.fehler.length && r.quer <= 1, r);
  });

  await step("Jede Unterlage steht in der Bibliothek: Startkasten „Unterlagen“ = „Alle ansehen“ = Unterlagen-Treffer der Suche oben", async () => {
    const z = await zaehlen(page);
    return soll(z.start > 0 && z.start === z.bib && z.bib === z.suche && z.zeilen === Math.min(z.bib, 50), z);
  });
  let vorher;
  await step("… auch mit einer Unterlage aus dem Pro-Tresor (Übergabe) und einer aus einer Mail: alle drei Zahlen +2", async () => {
    vorher = await zaehlen(page);
    await vaultFixture(page);
    await page.evaluate(async () => {
      const f = window.__vaultFixture; const v = await f.browserVault();
      const datei = (n, t) => new File([`%PDF-1.4\n% ${t}\n`], n, { type: "application/pdf" });
      const ueb = datei("Uebergabe_Organizer_Probe.pdf", "aus dem Tresor");
      const sha256 = [...new Uint8Array(await crypto.subtle.digest("SHA-256", await ueb.arrayBuffer()))].map((b) => b.toString(16).padStart(2, "0")).join("");
      await f.saveLocalDocument(v, ueb, { category: "Finanzen & Konten", documentDate: "2026-12-01", notes: null, titel: "Übergabe aus dem Tresor (Probe)",
        proUebergabe: { vertrag: "familienakte-uebergabe/1", id: "probe-uebergabe-1", quelle: "datei-organizer", ziel: "familienakte", dokumentId: "probe-1", name: ueb.name, mime: "application/pdf", groesse: ueb.size, sha256 } });
      const mail = await f.saveLocalDocument(v, datei("Anhang_aus_Mail_Probe.pdf", "aus einer Mail"), { category: "Haus & Wohnung", documentDate: "2026-12-02", notes: null, titel: "Anhang aus einer Mail (Probe)" });
      await f.dokumenteMailHerkunftSetzen(v, [{ id: mail.id || mail.document?.id, mail: { von: "post@beispiel.invalid", betreff: "Probe", messageId: "<probe@beispiel.invalid>" } }]);
    });
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    const z = await zaehlen(page);
    const namen = await page.locator("[data-bibliothek-liste] .library-zeile-titel").allInnerTexts();
    return soll(z.start === vorher.start + 2 && z.bib === z.start && z.suche === z.start && namen.some((n) => /Übergabe aus dem Tresor/.test(n)) && namen.some((n) => /Anhang aus einer Mail/.test(n)), { vorher, z });
  });
  await step("Gegenprobe: „Aus der Akte nehmen“ – die Unterlage fehlt in allen drei Zahlen (nur noch unter „Aussortiert“)", async () => {
    const zeile = page.locator("[data-bibliothek-liste] [data-bibliothek-zeile]").filter({ hasText: "Anhang aus einer Mail" });
    await zeilenHandlung(zeile, "loeschen"); await bestaetigen(page); await page.waitForTimeout(600);
    const z = await zaehlen(page);
    const raus = await page.locator("[data-aussortiert-zeile]").filter({ hasText: "Anhang aus einer Mail" }).count();
    return soll(z.start === vorher.start + 1 && z.bib === z.start && z.suche === z.start && raus === 1, { z, raus });
  });
  await page.locator("[data-bibliothek-liste-schliessen]").click();

  await step("+ Eigener Bereich „Hobby“ (klein am Rand): Kachel „eigener Bereich“, Menü „Eigene Bereiche“, Lebensbereiche der Startseite", async () => {
    await page.locator("[data-bibliothek-bereiche] [data-bereich-neu]").click();
    await page.locator("[data-bereich-name]").fill("Hobby"); await page.locator("[data-bereich-anlegen]").click(); await page.waitForTimeout(300);
    const kachel = await page.locator("[data-bereich-kachel='Hobby']").innerText();
    const gruppe = page.locator(".main-navigation .nav-cluster > button", { hasText: "Eigene Bereiche" });
    await gruppe.click(); const menue = await page.locator(".mega-menu").innerText(); await gruppe.click();
    await footer(page, "Startseite"); const start = await page.locator("[data-start-bereiche]").innerText(); await footer(page, "Dokumentenbibliothek");
    return soll(/eigener Bereich/.test(kachel) && /Alles in „Hobby“/.test(menue) && /\+ Unterpunkt/.test(menue) && /Hobby/.test(start), { kachel, menue, start: start.slice(0, 200) });
  });
  await step("+ Unterpunkt „Garten“ im geöffneten Bereich „Haus & Wohnung“: Knopf am Rand, danach Schildchen; im Menü „Wohnen“", async () => {
    await page.locator("[data-bereich-kachel='Haus & Wohnung']").click();
    await page.locator("[data-unterpunkt-neu='Haus & Wohnung']").click();
    await page.locator("[data-unterpunkt-name]").fill("Garten"); await page.locator("[data-unterpunkt-suche]").fill("Garten");
    await page.locator("[data-unterpunkt-speichern]").click(); await page.waitForTimeout(300);
    const chip = await page.locator("[data-bereich-offen='Haus & Wohnung'] [data-unterpunkt-chip='Garten']").count();
    const wohnen = page.locator(".main-navigation .nav-cluster > button", { hasText: "Wohnen" });
    await wohnen.click(); const menue = await page.locator(".mega-menu").innerText(); await wohnen.click();
    return soll(chip === 1 && /Garten/.test(menue) && /Miet- & Vermieterunterlagen/.test(menue), { chip, menue });
  });
  await step("Menü „Wohnen › Garten“ öffnet die Bibliothek mit dem gespeicherten Filter (ganze Liste, gefiltert)", async () => {
    await footer(page, "Garten");
    const t = await page.locator("[data-filter-aktiv]").innerText().catch(() => "");
    return soll(/Haus & Wohnung/.test(t) && /Garten/.test(t) && (await page.locator("[data-bibliothek-liste]").count()) === 1 && /Dokumentenbibliothek/.test(await page.locator("h1").first().innerText()), t);
  });
  await step("Unterpunkt umbenennen (Stift am Schildchen); doppelter Name wird abgewiesen", async () => {
    await page.locator("[data-bibliothek-liste-schliessen]").click();
    if (!(await page.locator("[data-bereich-offen='Haus & Wohnung']").count())) await page.locator("[data-bereich-kachel='Haus & Wohnung']").click();
    await page.locator("[data-unterpunkt-stift='Garten']").click();
    await page.locator("[data-unterpunkt-name]").fill("Garten & Balkon"); await page.locator("[data-unterpunkt-speichern]").click(); await page.waitForTimeout(300);
    const neu = await page.locator("[data-unterpunkt-chip='Garten & Balkon']").count();
    await page.locator("[data-unterpunkt-neu='Haus & Wohnung']").click();
    await page.locator("[data-unterpunkt-name]").fill("garten & balkon"); await page.locator("[data-unterpunkt-suche]").fill("x"); await page.locator("[data-unterpunkt-speichern]").click();
    const fehler = await page.locator("[data-unterpunkt-dialog] .form-error").innerText();
    await page.locator("[data-unterpunkt-dialog] button[aria-label='Fenster schließen']").click();
    return soll(neu === 1 && /gibt es/.test(fehler), { neu, fehler });
  });
  await step("Schildchen „Garten & Balkon“ filtert die ganze Liste", async () => {
    await page.locator("[data-unterpunkt-chip='Garten & Balkon']").click(); await page.waitForTimeout(300);
    const t = await page.locator("[data-filter-aktiv]").innerText();
    await page.locator("[data-bibliothek-liste-schliessen]").click();
    return soll(/Haus & Wohnung/.test(t) && /Garten/.test(t), t);
  });
  await step("Eigenen Bereich entfernen: nach Rückfrage weg aus Kacheln und Menü, nichts gelöscht", async () => {
    await page.locator("[data-bibliothek-alle]").click(); const alle = await anzahlListe(page); await page.locator("[data-bibliothek-liste-schliessen]").click();
    await page.locator("[data-bereich-kachel='Hobby']").click();
    await page.locator("[data-bereich-entfernen='Hobby']").click(); await bestaetigen(page);
    const kachel = await page.locator("[data-bereich-kachel='Hobby']").count();
    const gruppen = await page.locator(".main-navigation .nav-cluster > button").allInnerTexts();
    await page.locator("[data-bibliothek-alle]").click(); const danach = await anzahlListe(page); await page.locator("[data-bibliothek-liste-schliessen]").click();
    return soll(kachel === 0 && !gruppen.some((g) => /Eigene Bereiche/i.test(g)) && danach === alle, { kachel, gruppen, alle, danach });
  });
  await step("Alte Adresse #directory öffnet die Bibliothek; kein Menüeintrag „Gesamtes Verzeichnis“", async () => {
    await zuSeite(page, "directory");
    const h1 = await page.locator("h1").first().innerText();
    await footer(page, "Gesamtes Verzeichnis").then(() => { throw new Error("noch im Menü"); }, () => {});
    return soll(/Dokumentenbibliothek/.test(h1), h1);
  });
  await step("Tablet: keine Seitenfehler", async () => soll(!errors.length, errors));

  // Handy: 412 px (Fold 7 außen) und 320 px (kleines Handy).
  const handy = await (await browser.newContext({ ...HANDY, viewport: { width: 412, height: 915 } })).newPage(); const hErrors = collectErrors(handy);
  await handy.goto(app.base, { waitUntil: "networkidle" }); await ready(handy);
  await step("Handy 412 px: Suche oben flach (ohne das Wort davor, ⓘ bleibt); Bibliothek über das Handy-Menü in derselben Reihenfolge, kein Querrollen", async () => {
    const bar = await handy.locator(".search-command-bar").evaluate((e) => ({ h: Math.round(e.getBoundingClientRect().height), wort: e.querySelector(".search-command-label strong").getBoundingClientRect().width, info: e.querySelector(".search-command-label button")?.getBoundingClientRect().width || 0 }));
    await footer(handy, "Dokumentenbibliothek");
    const lage = await handy.evaluate(() => ["[data-bibliothek-suche]", "[data-bibliothek-neueste]", "[data-bibliothek-bereiche]"].map((s) => document.querySelector(s)?.getBoundingClientRect().top ?? -1));
    const r = await imRahmen(handy);
    return soll(bar.h <= 64 && bar.wort <= 1 && bar.info > 0 && lage[0] < lage[1] && lage[1] < lage[2] && !r.fehler.length && r.quer <= 1, { bar, lage, r });
  });
  await step("Handy: Kachel öffnet den Bereich, „Alle n ansehen ›“ zeigt die ganze Liste gefiltert", async () => {
    const k = handy.locator("[data-bereich-kachel='Haus & Wohnung']"); await k.scrollIntoViewIfNeeded(); await k.click();
    const n = Number((await k.locator("small").innerText()).split(" ")[0]);
    await handy.locator("[data-bereich-alle='Haus & Wohnung']").click(); await handy.waitForTimeout(400);
    const titel = await handy.locator("[data-bibliothek-anzahl]").innerText();
    return soll(titel.startsWith(`${n} von `) && (await handy.locator("[data-filter-aktiv]").innerText()).includes("Haus & Wohnung"), { n, titel });
  });
  await step("Handy: eigenen Bereich anlegen (Dialog passt ins Bild), im Handy-Menü unter „Eigene Bereiche“ öffnen", async () => {
    await handy.locator("[data-bibliothek-liste-schliessen]").click();
    const neu = handy.locator("[data-bibliothek-bereiche] [data-bereich-neu]"); await neu.scrollIntoViewIfNeeded(); await neu.click();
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
  await step("Handy 320 px: Schrift im Rahmen (Suchkasten, Zeilen, Kacheln), kein Querrollen", async () => {
    await handy.setViewportSize({ width: 320, height: 800 }); await handy.locator("[data-bibliothek-liste-schliessen]").click().catch(() => {});
    await handy.locator("[data-bereiche-alle]").click(); await handy.waitForTimeout(300);
    const r = await imRahmen(handy);
    return soll(!r.fehler.length && r.quer <= 1, r);
  });
  await step("Handy: keine Seitenfehler", async () => soll(!hErrors.length, hErrors));
} catch (error) { console.log("Abbruch:", error?.message || error); process.exitCode = 1; }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Bibliothek wie 2.28.105") || process.exitCode || 0);
