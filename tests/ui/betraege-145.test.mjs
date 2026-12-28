// 2.28.145 (Klaus 26.12.2026): Beträge von Hand ändern (Stift der Bibliothek, Prüf-Fenster, Eingangszeile), der erkannte Text zum Vergleichen, „Beträge nachrechnen“ mit
// vorher → nachher, Haken, Übernehmen, Rückgängig, der eine ruhige Hinweis nach dem Update. Alle Beträge und Namen erfunden. Echte Maus und Tastatur, 360/1000/2000 px.
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, ready, step, fail, summary, collectErrors, soll, footer, wartenBis } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { bibliothekSuchen, karteOeffnen } from "./_bibliothek.mjs";

const FOTO = process.env.FOTOS || ""; if (FOTO) mkdirSync(FOTO, { recursive: true });
const BREITEN = [[2000, 1125], [1000, 700], [360, 740]], VIELE = 600;
const app = await startApp(); const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "de-DE", serviceWorkers: "block" });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000); const errors = collectErrors(page);
  const foto = async (name) => { if (FOTO) await page.screenshot({ path: `${FOTO}/${name}.png` }); };
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const ids = await page.evaluate(async () => {
    const f = window.__vaultFixture, h = await f.browserVault(), brief = (z) => `Muster Versicherung AG\nIhr Glasschaden vom 02.03.2026\nWir haben die Rechnung geprüft.\nErstattung: ${z} EUR\nMit freundlichen Grüßen`;
    const leg = async (titel, notes, cent, text, mehr = {}) => (await f.saveLocalDocument(h, new File([`Betragsprobe ${titel}`], `${titel}.txt`, { type: "text/plain" }), { category: "Versicherungen", documentDate: "2026-03-05", titel, notes,
      ...(cent ? { betraege: [{ rolle: "erstattung", cent, quelle: "ki", haupt: true }, { rolle: "gebuehr", cent: 500, quelle: "ki" }] } : {}), textAuszug: `${text}\nGebühr 5,00 EUR\nBetragsprobe`, ...mehr })).id;
    const steuer = { stand: "ja", jahr: 2026, kategorie: "vorsorge", cent: 71845, am: "2026-03-05T08:00:00Z" };
    return { falsch: await leg("Glasschaden", "Art: Schreiben · Betrag: Erstattung 718,45 € · Beträge: Gebühr 5,00 €", 71845, brief("2718,45"), { steuer }), strich: await leg("Zweifelsfall", "Art: Schreiben", 71845, brief("I 718,45")), gut: await leg("Stimmt schon", "Art: Schreiben", 71845, brief("718,45")),
      alt: await leg("Alte Notiz", "Art: Schreiben · Betrag: 718,45 € (rein) · eigener Satz", 0, brief("2718,45")), hand: await leg("Von Hand", "Art: Schreiben", 71845, brief("718,45")) };
  });
  const lage = (id) => page.evaluate(async (i) => { const f = window.__vaultFixture, h = await f.browserVault(), d = await f.readLocalVaultData(h), x = d.documents.find((y) => y.id === i); return { b: (x.betraege || []).map((y) => [y.rolle, y.cent, y.quelle, !!y.haupt]), notes: x.notes, steuer: x.steuer?.cent ?? null, protokoll: d.auditLog.filter((e) => e.recordId === i).map((e) => e.action) }; }, id);
  const zeile = page.locator('[data-sammelzeile="betraege"]');
  const neuLaden = async () => { await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page); };

  // ---------- der eine Hinweis nach dem Update ----------
  await neuLaden();
  await step("Nach dem Update steht einmal eine ruhige Zeile da, zugeklappt; geändert ist nichts", async () => {
    await footer(page, "Dokumentenbibliothek"); await zeile.waitFor(); const t = (await zeile.locator("[data-sz-satz]").innerText()).trim(), stand = await zeile.getAttribute("data-stand"); await foto("hinweis-1280");
    return soll(/^3 Beträge passen nicht zum erkannten Text · 1 in der Steuermappe/.test(t) && stand === "frage" && (await lage(ids.falsch)).b[0][1] === 71845, { t, stand }) && t;
  });
  await step("Ansehen: vorher → nachher mit der Stelle im Text; Sicheres angehakt, Unsicheres nicht, Steuermappe ohne Haken", async () => {
    await zeile.locator("[data-sz-ansehen]").click(); const l = await zeile.locator("[data-sz-eintrag]").evaluateAll((a) => a.map((x) => [x.dataset.szEintrag, x.querySelector("input")?.checked ?? null, x.querySelector("[data-betrag-vorher-nachher]").innerText, x.querySelector("[data-betrag-stelle]")?.innerText || ""]));
    const von = (id, s) => l.find((x) => x[0] === `${id}|${s}`);
    const a = von(ids.falsch, 0), b = von(ids.strich, 0), c = von(ids.alt, -1), d = von(ids.falsch, -2);
    return soll(l.length === 4 && a[1] === true && /Erstattung 718,45 € → 2\.718,45 €/.test(a[2]) && /Erstattung: 2718,45 EUR/.test(a[3]) && b[1] === false && /→ 1\.718,45 €/.test(b[2]) && c[1] === true && d[1] === null && /Steuermappe 2026: dort steht 718,45 €, im Brief 2\.718,45 €/.test(d[2]), l) && `${l.length} Zeilen`;
  });
  await step("360, 1000 und 2000 px: nichts ragt hinaus, Betrag und Textstelle sind ganz zu lesen, Knöpfe ab 24 px", async () => {
    const m = []; for (const [w, h] of BREITEN) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(250); await zeile.scrollIntoViewIfNeeded(); await foto(`nachrechnen-${w}`);
      m.push([w, await zeile.evaluate((z) => ({ seite: document.documentElement.scrollWidth - innerWidth, breit: z.scrollWidth - z.clientWidth, gekuerzt: [...z.querySelectorAll("[data-betrag-vorher-nachher],[data-betrag-stelle]")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === "hidden").length, klein: [...z.querySelectorAll("button:not([aria-haspopup]):not(.start-info-button):not([aria-label='Was heißt das?'])")].filter((b) => b.getBoundingClientRect().height < 23.5).map((b) => b.innerText || b.ariaLabel) }))]); }
    await page.setViewportSize({ width: 1280, height: 800 });
    return soll(m.every(([, x]) => x.seite <= 0 && x.breit <= 0 && !x.gekuerzt && !x.klein.length), m);
  });
  await step("Übernehmen ändert genau das Angehakte; Notiz und Protokoll stimmen, Steuermappe unverändert, Unsicheres bleibt", async () => {
    await zeile.locator("[data-sz-los]").click(); await zeile.locator("[data-sz-fertig]").waitFor(); const a = await lage(ids.falsch), b = await lage(ids.strich), c = await lage(ids.alt), t = await zeile.locator("[data-sz-fertig]").innerText();
    return soll(/2 Beträge berichtigt/.test(t) && JSON.stringify(a.b) === JSON.stringify([["erstattung", 271845, "nachgerechnet", true], ["gebuehr", 500, "ki", false]]) && a.notes === "Art: Schreiben · Betrag: Erstattung 2.718,45 € · Beträge: Gebühr 5,00 €" && a.steuer === 71845 && a.protokoll[0] === "Beträge nachgerechnet" && b.b[0][1] === 71845 && c.notes === "Art: Schreiben · Betrag: 2.718,45 € (rein) · eigener Satz", { t, a, b, c });
  });
  await step("Rückgängig: alles wie vorher", async () => {
    await zeile.locator("[data-sz-zurueck]").click(); await zeile.locator("[data-sz-zurueckgenommen]").waitFor(); const a = await lage(ids.falsch), c = await lage(ids.alt); await zeile.locator("[data-sz-schliessen]").click();
    return soll(a.b[0][1] === 71845 && a.b[0][2] === "ki" && /Erstattung 718,45 €/.test(a.notes) && /Betrag: 718,45 € \(rein\)/.test(c.notes) && await zeile.count() === 0, { a, c });
  });
  await step("Der Hinweis kommt nach dem nächsten Öffnen nicht noch einmal", async () => { await neuLaden(); await footer(page, "Dokumentenbibliothek"); await page.waitForTimeout(4500); return soll(await zeile.count() === 0, "Zeile wieder da"); });

  // ---------- von Hand ----------
  const form = page.locator("[data-umbenennen-form]"), feld = form.locator("[data-betraege-feld]"), werte = () => feld.locator("[data-betrag-wert]").evaluateAll((l) => l.map((x) => x.value));
  const oeffnen = async (wort) => { const karte = await karteOeffnen(page, wort, { text: wort }); await karte.locator("[data-dokument-hauptbetrag]").click(); await form.waitFor(); await feld.waitFor(); };
  await step("Tipp auf den Betrag der Karte öffnet das Bearbeiten: Hauptbetrag und weitere mit ihrer Rolle", async () => { await oeffnen("Von Hand"); const r = await feld.locator("[data-betrag-rolle]").evaluateAll((l) => l.map((x) => x.selectedOptions[0].textContent)); return soll(JSON.stringify([await werte(), r]) === JSON.stringify([["718,45", "5,00"], ["Erstattung", "Gebühr"]]), { w: await werte(), r }); });
  await step("Erkannter Text klappt auf; Tipp auf einen Betrag im Text übernimmt ihn in die gewählte Zeile; was nicht im Text steht, ist markiert", async () => {
    await feld.locator("[data-betraege-text-knopf]").click(); const text = feld.locator("[data-betraege-text]"); await text.waitFor(); const t = await text.innerText();
    const erste = feld.locator("[data-betrag-wert]").first(); await erste.fill("999,99"); const markiert = await feld.locator("[data-nicht-im-text]").count(); await text.locator('[data-betrag-im-text="71845"]').click();
    for (const [w, h] of BREITEN) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(200); await feld.scrollIntoViewIfNeeded(); await foto(`von-hand-${w}`); const b = await feld.evaluate((e) => ({ s: document.documentElement.scrollWidth - innerWidth, b: e.scrollWidth - e.clientWidth, klein: [...e.querySelectorAll("button:not([data-betrag-im-text]):not([aria-label='Beträge erklären']),select,input:not([type=radio])")].filter((x) => x.getBoundingClientRect().height < 23.5).length })); soll(b.s <= 0 && b.b <= 0 && !b.klein, { w, ...b }); }
    await page.setViewportSize({ width: 1280, height: 800 });
    return soll(/Erstattung: 718,45 EUR/.test(t) && markiert === 1 && (await werte())[0] === "718,45", { markiert, w: await werte() });
  });
  await step("Unlesbares wird nicht gespeichert, sondern gesagt; das Formular bleibt", async () => { const f = feld.locator("[data-betrag-wert]").first(); await f.fill("ca. 900"); await form.locator("[data-umbenennen-speichern]").click(); const m = page.locator("[data-bibliothek-meldung]"); await m.waitFor(); const t = await m.innerText(); return soll(/„ca\. 900“ bitte als Zahl/.test(t) && await form.count() === 1 && (await lage(ids.hand)).b[0][1] === 71845, t) && t; });
  await step("Ändern (ohne Punkt getippt), entfernen, dazulegen, speichern: Geändertes trägt „du“", async () => {
    await feld.locator("[data-betrag-wert]").first().fill("1250,50"); await feld.locator("[data-betrag-weg]").nth(1).click(); await feld.locator("[data-betrag-dazu]").click(); await page.keyboard.type("19,95"); await feld.locator("[data-betrag-rolle]").nth(1).selectOption("mwst");
    await form.locator("[data-umbenennen-speichern]").click(); await form.waitFor({ state: "detached" }); const a = await lage(ids.hand), t = await page.locator("[data-bibliothek-meldung]").innerText();
    return soll(JSON.stringify(a.b) === JSON.stringify([["erstattung", 125050, "du", true], ["mwst", 1995, "du", false]]) && /Betrag: Erstattung 1\.250,50 € · Beträge: MwSt\. 19,95 €/.test(a.notes) && a.protokoll[0] === "Beträge geändert", { t, a }) && t;
  });
  await step("Steht der alte Betrag noch in der Steuermappe, sagt es die Meldung; dort ändert sich nichts", async () => {
    await oeffnen("Glasschaden"); await feld.locator("[data-betrag-wert]").first().fill("2.718,45"); await form.locator("[data-umbenennen-speichern]").click(); await form.waitFor({ state: "detached" }); const t = await page.locator("[data-bibliothek-meldung]").innerText(), a = await lage(ids.falsch);
    return soll(/In der Steuermappe 2026 steht noch 718,45 €\. Dort bitte selbst ändern\./.test(t) && a.steuer === 71845 && a.b[0][1] === 271845, { t, a }) && t;
  });
  await step("„Beträge nachrechnen“ im Filter: das von Hand Geänderte kommt nicht vor, der Rest wieder", async () => {
    await bibliothekSuchen(page, "Betragsprobe"); if (!(await page.locator("[data-bibliothek-betraege-nachrechnen]").count())) await page.locator("[data-bibliothek-filter-knopf]").click(); await foto("filter-1280"); await page.locator("[data-bibliothek-betraege-nachrechnen]").click(); await zeile.waitFor();
    const l = await zeile.locator("[data-sz-eintrag]").evaluateAll((a) => a.map((x) => x.dataset.szEintrag)); await zeile.locator("[data-sz-schliessen]").first().click();
    return soll(!l.some((x) => x.startsWith(ids.hand) || x === `${ids.falsch}|0`) && l.includes(`${ids.strich}|0`) && l.includes(`${ids.alt}|-1`) && l.includes(`${ids.falsch}|-2`), l) && `${l.length} Zeilen`;
  });

  // ---------- Eingang und Prüf-Fenster ----------
  await step("Eingangszeile und Prüf-Fenster: der an der Zeile eingetragene Betrag steht im Prüf-Fenster, ein weiterer kommt dazu, beide liegen in der Akte", async () => {
    await footer(page, "Eingang"); await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([{ name: "Probequittung.txt", mimeType: "text/plain", buffer: Buffer.from("Probeladen\nQuittung vom 05.03.2026\nzu zahlen 1034,20 EUR\ndarin MwSt 165,12 EUR\n") }]);
    const z = page.locator(".intake-queue-item", { hasText: "Probequittung" }).first(); await z.locator(".badge:not(:has-text('läuft'))").first().waitFor(); const a = z.locator("[data-eingang-angaben]"); await a.waitFor(); const knapp = await a.locator("[data-betrag-zeile]").count() === 0; await a.locator("[data-betraege-oeffnen]").click();
    await a.locator("[data-betraege-text-knopf]").click(); await a.locator('[data-betrag-im-text="103420"]').click(); await foto("eingang-1280"); await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(250); await a.scrollIntoViewIfNeeded(); await foto("eingang-360"); const breit = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); await page.setViewportSize({ width: 1280, height: 800 });
    await a.locator("[data-angaben-speichern]").click(); await z.locator("button", { hasText: "Zuordnung prüfen" }).click(); const d = page.locator(".intake-modal"), f = d.locator("[data-betraege-feld]"); await f.waitFor(); const start = await f.locator("[data-betrag-wert]").evaluateAll((l) => l.map((x) => x.value));
    await f.locator("[data-betrag-dazu]").click(); await page.keyboard.type("165,12"); await f.locator("[data-betrag-rolle]").nth(1).selectOption("mwst"); await f.scrollIntoViewIfNeeded(); await foto("pruef-fenster-1280");
    await d.locator("[data-intake-titel]").fill("Probequittung"); await d.locator("button[type=submit]").click(); await d.waitFor({ state: "detached", timeout: 60000 });
    const b = await wartenBis(page, async () => { const v = window.__vaultFixture, h = await v.browserVault(); return (await v.readLocalVaultData(h)).documents.find((x) => x.titel === "Probequittung")?.betraege || null; });
    return soll(knapp && breit <= 0 && JSON.stringify(start) === '["1.034,20"]' && JSON.stringify(b.map((x) => [x.rolle, x.cent, x.quelle, !!x.haupt])) === JSON.stringify([["zu-zahlen", 103420, "du", true], ["mwst", 16512, "du", false]]), { breit, start, b });
  });

  // ---------- viele Unterlagen ----------
  await step(`${VIELE} Unterlagen: die Prüfung hält die Oberfläche nie länger als 200 ms an (Gegenprobe: 300 ms Stillstand werden bemerkt), die Liste zeigt sich seitenweise`, async () => {
    // wie _bestand-600.mjs: das Register wird groß geschrieben, statt 600-mal abzulegen
    await page.evaluate(async (n) => { const h = await window.__vaultFixture.browserVault(), datei = await (await (await h.getDirectoryHandle("Me_Myself_and_I_Familienakte")).getDirectoryHandle("00_Register")).getFileHandle("Familienakte_Register.json"), i = JSON.parse(await (await datei.getFile()).text());
      const muster = i.documents.find((x) => x.titel === "Zweifelsfall"), fuell = "Musterzeile Beitrag 12.03.2025 104,10 EUR Lieferung\n".repeat(60);
      i.documents = [...i.documents, ...Array.from({ length: n }, (_, k) => ({ ...muster, id: `probe-${k}`, checksum: `${k}`.padStart(64, "0"), originalName: `Brief ${k}.txt`, titel: `Brief ${k}`, textAuszug: `${fuell}Erstattung: 2718,45 EUR\nGebühr 5,00 EUR\nBetragsprobe ${k}` }))]; i.revision++; i.updatedAt = new Date().toISOString();
      const w = await datei.createWritable(); await w.write(JSON.stringify(i)); await w.close(); }, VIELE);
    await neuLaden(); await bibliothekSuchen(page, "Betragsprobe"); if (!(await page.locator("[data-bibliothek-betraege-nachrechnen]").count())) await page.locator("[data-bibliothek-filter-knopf]").click();
    await page.evaluate(() => { window.__lang = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lang.push(Math.round(e.duration)); }).observe({ entryTypes: ["longtask"] }); });
    await page.evaluate(() => new Promise((r) => setTimeout(() => { const t = performance.now(); while (performance.now() - t < 300); setTimeout(r, 200); }, 0))); const gemerkt = await page.evaluate(() => { const m = Math.max(0, ...window.__lang); window.__lang.length = 0; return m; });
    const t0 = Date.now(); await page.locator("[data-bibliothek-betraege-nachrechnen]").click(); await zeile.waitFor({ timeout: 60000 }); const ms = Date.now() - t0, vorKlick = await page.evaluate(() => Math.max(0, ...window.__lang));
    const n = await zeile.locator("[data-sz-eintrag]").count(), t = await zeile.locator("[data-sz-satz]").innerText(); await page.evaluate(() => { window.__lang.length = 0; }); await zeile.locator("[data-sz-eintrag] input").first().click(); await page.waitForTimeout(300); const klick = await page.evaluate(() => Math.max(0, ...window.__lang));
    return soll(n === 50 && /60\d Beträge/.test(t) && gemerkt >= 250 && vorKlick < 200 && klick < 200, { gemerkt, n, t, ms, vorKlick, klick }) && `${ms} ms, längste Pause ${vorKlick} ms, Haken ${klick} ms`;
  });
  await step("Passt alles, kommt nach dem Update kein Hinweis; selbst gestartet sagt die Prüfung, dass alles passt", async () => {
    const c2 = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "de-DE", serviceWorkers: "block" }), p2 = await c2.newPage(); p2.setDefaultTimeout(30000);
    await p2.goto(app.base, { waitUntil: "networkidle" }); await ready(p2); await vaultFixture(p2);
    await p2.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(); await f.saveLocalDocument(h, new File(["Probe"], "Passt.txt", { type: "text/plain" }), { category: "Versicherungen", documentDate: "2026-03-05", titel: "Passt", notes: "Art: Schreiben", betraege: [{ rolle: "erstattung", cent: 271845, quelle: "ki", haupt: true }], textAuszug: "Erstattung: 2718,45 EUR" }); });
    await p2.reload({ waitUntil: "networkidle" }); await ready(p2); await bibliothekSuchen(p2, "Passt"); const merker = await wartenBis(p2, () => Object.keys(localStorage).some((k) => k.includes("familienakte-betraege-nachgerechnet-v1"))); const still = await p2.locator('[data-sammelzeile="betraege"],[data-betraege-lauf]').count();
    if (!(await p2.locator("[data-bibliothek-betraege-nachrechnen]").count())) await p2.locator("[data-bibliothek-filter-knopf]").click(); await p2.locator("[data-bibliothek-betraege-nachrechnen]").click(); const l = p2.locator('[data-betraege-lauf="leer"]'); await l.waitFor(); const t = (await l.innerText()).trim(); await c2.close();
    return soll(merker && still === 0 && /geprüft, alle Beträge passen/.test(t), { still, t }) && t;
  });
  if (errors.length) fail("Keine Seitenfehler", errors.join(" | ")); else await step("Keine Seitenfehler", async () => true);
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Beträge 145"));
