// 2.28.144 (Klaus): „Scheint die Bedeutungssuche gar nicht angesprungen zu sein.“ Sie startet jetzt nach jeder Wortsuche von selbst, sucht auch mitten im Aufbau, sagt ehrlich,
// was sie tut, und bereitet Neues von selbst auf. Echte Oberfläche und Datenbank, Modell und Vektoren gestellt (wie private-meaning), erfundene Unterlagen.
import { readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, step, soll, fail, summary, collectErrors, ROOT } from "./_harness.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
const models = JSON.parse(readFileSync(`${ROOT}/public/native/meaning-models.json`)).models, FOTO = process.env.FOTOS;
const app = await startApp(), browser = await launchBrowser();
const stub = ({ models }) => {
  window.__bedeutungAutoMs = 500; const c = window.__probe = { embeds: [], ms: 0 };
  const da = () => JSON.parse(localStorage.getItem("fixture-meaning-installed") || "[]");
  const state = () => ({ localAssets: true, models: Object.fromEntries(Object.entries(models).map(([s, m]) => [s, { ...m, installed: da().includes(s), running: false, present: da().includes(s) ? 1048576 : 0, total: 1048576, done: 0, error: "", source: "" }])) });
  window.Capacitor.Plugins.FamilyModels = { getState: async () => state(), install: async ({ stage }) => { localStorage.setItem("fixture-meaning-installed", JSON.stringify([...new Set([...da(), stage])])); return state(); }, cancel: async () => state(), remove: async () => state() };
  const Echt = window.Worker;
  window.Worker = class { constructor(u, o) { if (!String(u).includes("familienakte-meaning-worker")) return new Echt(u, o); }
    terminate() { this.aus = true; }
    postMessage(r) { setTimeout(() => { if (this.aus) return; if (r.kind === "init") { this.model = r.model; this.onmessage?.({ data: { id: r.id, ok: { model: r.model } } }); return; }
      c.embeds.push(r.text); const v = new Float32Array(this.model.dim); v[/Genesungszeit|Erholung vom Arzt|bin ich ausgefallen/i.test(r.text) ? 0 : /Strom|Zähler/i.test(r.text) ? 1 : 2] = 1; v[3] = .8; this.onmessage?.({ data: { id: r.id, ok: { model: this.model, vector: v } } }); }, r.kind === "init" ? 0 : Number(localStorage.getItem("probe-ms") || 0)); } };
};
try {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" }); await ctx.addInitScript(capacitorStub); await ctx.addInitScript(stub, { models }); await ctx.addInitScript(() => { try { localStorage.setItem("probe-werkstand", "1"); } catch { /* */ } });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version", { timeout: 120000 }); await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(), leg = (n, titel, category, text, tag) => f.saveLocalDocument(h, new File([text], n, { type: "text/plain" }), { category, documentDate: tag, notes: "", titel, textAuszug: text, allowDuplicate: true });
    await leg("gehalt.txt", "Gehaltsabrechnung · Beispiel GmbH", "Rente, Arbeit & Sozialversicherung", "Brutto Netto Bezüge ".repeat(40) + " krankgeschrieben 3 Tage, ausgefallen", "2026-04-02");
    await leg("au.txt", "Scan 0042", "Gesundheit & Pflege", "Arbeitsunfähigkeitsbescheinigung Praxis Beispiel", "2026-02-02");
    await leg("genesung.txt", "Scan 0043", "Gesundheit & Pflege", "Ärztliche Genesungszeit zwei Wochen, Praxis Beispiel", "2026-02-20");
    for (let i = 0; i < 24; i++) await leg(`strom${i}.txt`, `Stromrechnung ${i + 1}`, "Energie & Versorgung", `Strom Zähler Verbrauch ${i}`, "2025-01-10"); });
  await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version");
  const feld = page.locator(".global-search input"), suche = async (f) => { await page.evaluate(() => scrollTo(0, 0)); await feld.fill(""); await feld.fill(f); await page.locator("section.search-results").waitFor(); }, zeile = page.locator("[data-such-bedeutung]");
  const gruppen = () => page.locator("[data-such-gruppe]").evaluateAll((e) => e.map((x) => [x.getAttribute("data-such-gruppe"), [...x.querySelectorAll("strong")].map((s) => s.textContent.trim())]));

  await step("„ich suche meine Krankschreibungen“ → die Arbeitsunfähigkeitsbescheinigung zuerst, Dokumente vor den Orten; ehrliche Zeile „noch nicht eingerichtet · Einrichten“", async () => {
    await suche("ich suche meine Krankschreibungen"); await page.locator('[data-such-bedeutung="einrichten"]').waitFor(); const g = await gruppen();
    if (FOTO) for (const [w, h] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(200); await page.screenshot({ path: `${FOTO}/suche-krankschreibung-${w}.png` }); } await page.setViewportSize(DESKTOP.viewport);
    return soll(g[0][0] === "Dokumente" && g[0][1][0] === "Scan 0042" && g.at(-1)[0] === "Bereiche der App" && await zeile.innerText().then((t) => /noch nicht eingerichtet/.test(t)), g) && g.map((x) => `${x[0]}: ${x[1][0]}`).join(" | ");
  });
  await step("„Einrichten“ öffnet das Fenster gleich aufgeklappt in den Einstellungen; nach dem Laden bereitet die App von selbst auf", async () => {
    await page.locator("[data-bedeutung-einrichten]").click(); const p = page.locator(".private-meaning"); await p.locator("[data-bedeutung-stufe]").waitFor(); const offen = await p.locator("[data-bedeutung-stufe]").isVisible();
    await page.evaluate(() => { localStorage.setItem("probe-ms", "250"); window.__capState.offline = false; }); await p.getByRole("button", { name: "Gewähltes Modell laden / fortsetzen", exact: true }).click();
    await page.waitForFunction(() => window.__probe.embeds.length > 0); return soll(offen, { offen }) && "ohne Knopf „Index aufbauen“";
  });
  await step("Mitten im Aufbau: es wird schon gesucht (der naheliegende Bereich ist zuerst gerechnet), die Zeile nennt Stand und Rest", async () => {
    await suche("wann bin ich ausgefallen"); await page.locator('[data-such-bedeutung="rechnet"]').waitFor(); await page.waitForFunction(() => /noch etwa/.test(document.querySelector("[data-such-bedeutung]")?.textContent || ""));
    const t = await zeile.innerText(), e = await page.evaluate(() => window.__probe.embeds.filter((x) => x.startsWith("passage"))); if (FOTO) await page.screenshot({ path: `${FOTO}/suche-rechnet-1280.png` });
    const g = await gruppen(); return soll(/rechnet noch: \d+ von \d+ · noch etwa \d+ min · sucht schon im Fertigen/.test(t) && e.length < 27, { t, e: e.length, g }) && t;
  });
  await step("Falscher Worttreffer verhindert nichts: „ausgefallen“ steht nur in der Gehaltsabrechnung, „Nach Bedeutung“ zeigt darüber die passende Unterlage – ohne Wortliste", async () => {
    await page.evaluate(() => localStorage.setItem("probe-ms", "0")); await suche("ausgefallen Erholung vom Arzt oder ausgefallen"); await page.locator('[data-such-bedeutung="fertig"]').waitFor(); await page.locator('[data-such-gruppe="Nach Bedeutung"]').waitFor(); const g = await gruppen();
    return soll(g[0][0] === "Nach Bedeutung" && g[0][1].includes("Scan 0043") && g.some((x) => x[0] === "Dokumente" && x[1].includes("Gehaltsabrechnung · Beispiel GmbH")), g) && g.map((x) => `${x[0]}: ${x[1].join(", ")}`).join(" | ").slice(0, 200);
  });
  await step("Die Liste springt nicht: wurde schon gerollt oder getippt, kommt erst „… bessere Treffer · zeigen“", async () => {
    await page.evaluate(() => localStorage.setItem("probe-ms", "900")); await suche("ausgefallen seit Erholung vom Arzt oder ausgefallen"); await page.locator("section.search-results .search-total").dispatchEvent("pointerdown"); const knopf = page.locator("[data-such-besser]"); await knopf.waitFor();
    const vorher = (await gruppen()).map((x) => x[0]), text = await knopf.innerText(); await knopf.click(); const nachher = (await gruppen()).map((x) => x[0]); await page.evaluate(() => localStorage.setItem("probe-ms", "0"));
    return soll(!vorher.includes("Nach Bedeutung") && nachher[0] === "Nach Bedeutung" && /bessere?r? Treffer · zeigen/.test(text), { vorher, nachher, text }) && text;
  });
  await step("Reine Nummer oder Datum: nur Wortsuche, keine Bedeutungszeile", async () => { const vor = await page.evaluate(() => window.__probe.embeds.length); await suche("15.03.2022"); await page.waitForTimeout(900); return soll(await zeile.count() === 0 && await page.evaluate(() => window.__probe.embeds.length) === vor, "gesucht") && "nur Wörter"; });
  await step("Neue Unterlage wird von selbst nachgerechnet – nur sie; nach einem Neustart wird nichts neu gerechnet", async () => {
    await vaultFixture(page); await page.evaluate(async () => { const f = window.__vaultFixture; await f.saveLocalDocument(await f.browserVault(), new File(["Ärztliche Genesungszeit, Nachtrag"], "neu.txt", { type: "text/plain" }), { category: "Gesundheit & Pflege", documentDate: "2026-05-01", notes: "", titel: "Scan 0099", textAuszug: "Ärztliche Genesungszeit, Nachtrag", allowDuplicate: true }); });
    await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version"); await page.waitForFunction(() => window.__probe.embeds.some((t) => /Nachtrag/.test(t))); await page.waitForTimeout(1500); const e = await page.evaluate(() => window.__probe.embeds.filter((t) => t.startsWith("passage")).length);
    await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version"); await page.waitForTimeout(2500); const z = await page.evaluate(() => window.__probe.embeds.length); return soll(e === 1 && z === 0, { e, z }) && "1 Abschnitt, danach 0";
  });
  await step("Bereichsseite ohne Sackgasse: „Diagnosen, AU & ICD-Codes“ zeigt die Krankschreibung, der Tipp öffnet sie in der Bibliothek", async () => {
    await suche("wo ist der Ordner Diagnosen"); await page.locator('[data-such-gruppe="Bereiche der App"] .such-zeile-knopf', { hasText: "Diagnosen, AU" }).first().click(); const b = page.locator('[data-bereich-unterlagen="medical"]'); await b.waitFor(); const t = await b.locator("strong").allInnerTexts();
    if (FOTO) for (const [w, h] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(200); await page.screenshot({ path: `${FOTO}/bereich-diagnosen-${w}.png` }); } const ueber = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); await page.setViewportSize(DESKTOP.viewport);
    await b.locator(".such-zeile-knopf", { hasText: "Scan 0042" }).click(); await page.locator("[data-bibliothek-treffer], [data-bibliothek-liste]").first().waitFor(); return soll(t.includes("Scan 0042") && ueber <= 0 && !/Noch keine eigenen Einträge/.test(await page.locator("body").innerText()), { t, ueber }) && t.join(", ");
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/ERR_|Failed to load/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Suche: Alltagswörter, Bedeutung läuft mit, Bereichsseiten (2.28.144)"));
