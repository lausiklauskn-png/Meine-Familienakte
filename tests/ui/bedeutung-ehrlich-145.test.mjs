// 2.28.145 (Hinweis HS-NEU aus Mein Rezeptbuch): Die Bedeutungssuche sagt nie „fertig“, solange etwas fehlt, und „Sucht …“ endet immer.
// Echte Oberfläche und Datenbank, Modell gestellt (wie suche-bedeutung-144): Es kann bei einzelnen oder allen Unterlagen scheitern und bei der Frage schweigen.
// Rot auf dem Stand davor: eine unlesbare Unterlage stoppte alle folgenden, trotzdem stand „Auch nach Bedeutung gesucht“ da; „Sucht …“ blieb für immer. Alles erfunden.
import { readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, step, soll, fail, summary, collectErrors, ROOT } from "./_harness.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
const models = JSON.parse(readFileSync(`${ROOT}/public/native/meaning-models.json`)).models, app = await startApp(), browser = await launchBrowser();
const stub = ({ models }) => {
  window.__bedeutungAutoMs = 400; window.__bedeutungFristMs = 2500; window.__bedeutungWiederMs = 1e9; const c = window.__probe = { embeds: [], nr: 0, geladen: 0 };
  const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...x) { if (localStorage.getItem("probe-voll") === "ja" && ["vectors", "active"].includes(this.name)) throw new DOMException("voll", "QuotaExceededError"); return put.apply(this, x); };
  const state = () => ({ localAssets: true, models: Object.fromEntries(Object.entries(models).map(([s, m]) => [s, { ...m, installed: s === "klein", running: false, present: 1048576, total: 1048576, done: 0, error: "", source: "" }])) });
  window.Capacitor.Plugins.FamilyModels = { getState: async () => state(), install: async () => state(), cancel: async () => state(), remove: async () => state() };
  const Echt = window.Worker, art = (n) => localStorage.getItem("probe-" + n) || "";
  window.Worker = class { constructor(u, o) { if (!String(u).includes("familienakte-meaning-worker")) return new Echt(u, o); }
    terminate() { this.aus = true; }
    postMessage(r) { setTimeout(() => { if (this.aus) return; if (r.kind === "init") { c.geladen++; this.model = r.model; this.onmessage?.({ data: { id: r.id, ok: { model: r.model } } }); return; }
      c.embeds.push(r.text); const passage = r.text.startsWith("passage"), a = art(passage ? "passage" : "query");
      if (this.still || (a.startsWith("verstummt") && !window.__probe[a] && (!passage || ++c.nr === 2))) { window.__probe[a] = 1; this.still = true; return; } // wie nach Standby: dieses geladene Modell antwortet nie wieder
      if (a === "stumm") return; if (a === "wirft" || (a && passage && r.text.includes(a))) { this.onmessage?.({ data: { id: r.id, error: "MODEL_RUNTIME_FAILED" } }); return; }
      const v = new Float32Array(this.model.dim); v[/Genesungszeit|Erholung/i.test(r.text) ? 0 : 2] = 1; v[3] = .8; this.onmessage?.({ data: { id: r.id, ok: { model: this.model, vector: v } } }); }, 0); } };
};
try {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" }); await ctx.addInitScript(capacitorStub); await ctx.addInitScript(stub, { models }); await ctx.addInitScript(() => { try { localStorage.setItem("probe-werkstand", "1"); if (!localStorage.getItem("probe-passage")) localStorage.setItem("probe-passage", "wirft"); } catch { /* */ } });
  const page = await ctx.newPage(); page.setDefaultTimeout(20000); const errors = collectErrors(page), feld = page.locator(".global-search input"), zeile = page.locator("[data-such-bedeutung]");
  const laden = async () => { await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version"); }, stellen = (n, w) => page.evaluate(([k, x]) => localStorage.setItem("probe-" + k, x), [n, w]);
  const suche = async (f) => { await page.evaluate(() => scrollTo(0, 0)); await feld.fill(""); await feld.fill(f); await page.locator("section.search-results").waitFor(); }, passagen = () => page.evaluate(() => window.__probe.embeds.filter((x) => x.startsWith("passage")).length);
  await page.goto(app.base, { waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version", { timeout: 120000 }); await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(), leg = (n, titel, text) => f.saveLocalDocument(h, new File([text], n, { type: "text/plain" }), { category: "Gesundheit & Pflege", documentDate: "2026-02-20", notes: "", titel, textAuszug: text, allowDuplicate: true });
    await leg("genesung.txt", "Scan 0043", "Ärztliche Genesungszeit zwei Wochen"); for (let i = 0; i < 9; i++) await leg(`rest${i}.txt`, `Erfundene Unterlage ${i}`, `Erfundener Inhalt Nummer ${i} Kaputtwort${i === 4 ? "jetzt" : ""}`); });
  const alle = 10;

  await step("Das Modell scheitert bei jeder Unterlage: nie „gesucht“ oder „gleich fertig“, sondern „0 von …“ mit „Noch einmal“; es probiert nicht endlos", async () => {
    await laden(); await page.waitForFunction(() => window.__probe.embeds.length > 0); await page.waitForTimeout(1500); await suche("Erholung nach Unfall"); await page.locator('[data-such-bedeutung="teil"]').waitFor({ timeout: 8000 });
    const t = await zeile.innerText(), n = await passagen(); await page.waitForTimeout(2500); return soll(/noch in keiner|0 von \d+/.test(t) && /Noch einmal/.test(t) && !/Auch nach Bedeutung|gleich/.test(t) && n <= 12 && await passagen() === n, { t, n }) && t;
  });
  await step("„Noch einmal“ versucht es wieder; eine Unterlage scheitert weiter → die anderen werden trotzdem gelesen, die Zeile sagt „n von m“, die Treffer stehen da", async () => {
    await stellen("passage", "Kaputtwortjetzt"); await page.locator("[data-bedeutung-nochmal]").click(); await page.waitForFunction((m) => window.__probe.embeds.filter((x) => x.startsWith("passage")).length >= m, alle);
    await page.waitForTimeout(1500); await suche("Erholung nach dem Unfall"); await page.locator('[data-such-bedeutung="teil"]').waitFor(); await page.locator('[data-such-gruppe="Nach Bedeutung"]').waitFor(); const t = await zeile.innerText(), m = t.match(/(\d+) von (\d+)/);
    return soll(m && Number(m[2]) - Number(m[1]) === 1 && Number(m[1]) >= alle - 1 && /Scan 0043/.test(await page.locator('[data-such-gruppe="Nach Bedeutung"]').innerText()), t) && t;
  });
  await step("Nach dem Neustart fehlt noch genau die eine; geht es wieder, wird nur sie gerechnet, und erst dann steht „Auch nach Bedeutung gesucht“ da", async () => {
    await laden(); await suche("Erholung nach langem Unfall"); await page.locator('[data-such-bedeutung="teil"]').waitFor(); await stellen("passage", "geht"); await laden(); await page.waitForFunction(() => window.__probe.embeds.some((x) => /Kaputtwortjetzt/.test(x))); await page.waitForTimeout(800); const n = await passagen();
    await suche("Erholung nach kurzem Unfall"); await page.locator('[data-such-bedeutung="fertig"]').waitFor(); return soll(n === 1, { n }) && await zeile.innerText();
  });
  await step("Das Modell antwortet auf die Frage nie: „Sucht …“ endet mit einer Meldung, die Worttreffer bleiben stehen, „Noch einmal“ geht danach", async () => {
    await stellen("query", "stumm"); await suche("Genesungszeit nach dem Unfall oder Genesungszeit"); await page.locator('[data-such-bedeutung="sucht"]').waitFor(); await page.locator('[data-such-bedeutung="fehler"]').waitFor({ timeout: 9000 });
    const t = await zeile.innerText(), wort = await page.locator('[data-such-gruppe="Dokumente"]').innerText(); await stellen("query", "geht"); await page.locator("[data-bedeutung-nochmal]").click(); await page.locator('[data-such-bedeutung="fertig"]').waitFor();
    return soll(/antwortet gerade nicht/.test(t) && /Scan 0043/.test(wort), { t, wort }) && t;
  });
  await step("Schweigt es mitten im Aufbereiten, geht es nach der Frist mit der nächsten Unterlage weiter statt stehen zu bleiben", async () => {
    await vaultFixture(page); await stellen("passage", "stumm"); await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(); for (const n of [1, 2]) await f.saveLocalDocument(h, new File([`Nachtrag ${n}`], `nach${n}.txt`, { type: "text/plain" }), { category: "Archiv", documentDate: "2026-05-01", notes: "", titel: `Nachtrag ${n}`, textAuszug: `Nachtrag ${n}`, allowDuplicate: true }); });
    await laden(); await page.waitForFunction(() => window.__probe.embeds.filter((x) => x.startsWith("passage")).length >= 2, null, { timeout: 15000 }); await page.waitForTimeout(4000); await suche("Erholung nach neuem Unfall"); await page.locator('[data-such-bedeutung="teil"]').waitFor({ timeout: 15000 }); return await zeile.innerText();
  });
  await step("Verstummt das Modell mitten im Lesen (wie nach Standby), wird es einmal frisch geladen und liest dort weiter: am Ende ist alles gelesen", async () => {
    await vaultFixture(page); await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(); for (const n of [3, 4, 5]) await f.saveLocalDocument(h, new File([`Nachtrag ${n}`], `nach${n}.txt`, { type: "text/plain" }), { category: "Archiv", documentDate: "2026-05-01", notes: "", titel: `Nachtrag ${n}`, textAuszug: `Nachtrag ${n}`, allowDuplicate: true }); });
    await stellen("passage", "verstummt-p"); await laden(); await page.waitForFunction(() => window.__probe["verstummt-p"] && window.__probe.geladen >= 2, null, { timeout: 15000 }); await page.waitForTimeout(1500); const g = await page.evaluate(() => window.__probe.geladen);
    await suche("Erholung nach altem Unfall"); await page.locator('[data-such-bedeutung="fertig"]').waitFor(); return soll(g === 2, { g }) && `${await passagen()} Versuche`;
  });
  await step("Verstummt es bei der Suche: einmal frisch geladen, dann steht das Ergebnis da – ohne Meldung", async () => {
    await stellen("query", "verstummt-q"); await suche("Erholung nach sehr altem Unfall"); await page.waitForFunction(() => window.__probe["verstummt-q"]); await page.locator('[data-such-bedeutung="fertig"]').waitFor({ timeout: 9000 }); await page.locator('[data-such-gruppe="Nach Bedeutung"]').waitFor(); return true;
  });
  await step("Speicher voll beim Aufbereiten: die Suche wartet nicht, sagt den Grund und sucht im Fertigen; danach geht es weiter", async () => {
    await vaultFixture(page); await page.evaluate(async () => { const f = window.__vaultFixture; await f.saveLocalDocument(await f.browserVault(), new File(["Nachtrag 9"], "nach9.txt", { type: "text/plain" }), { category: "Archiv", documentDate: "2026-05-01", notes: "", titel: "Nachtrag 9", textAuszug: "Nachtrag 9", allowDuplicate: true }); });
    await stellen("passage", "geht"); await stellen("query", "geht"); await stellen("voll", "ja"); await laden(); await page.waitForTimeout(1500); await suche("Erholung bei vollem Speicher"); await page.locator('[data-such-bedeutung="teil"]').waitFor({ timeout: 9000 }); await page.locator('[data-such-gruppe="Nach Bedeutung"]').waitFor(); const t = await zeile.innerText();
    await stellen("voll", "nein"); await page.locator("[data-bedeutung-nochmal]").click(); await page.waitForFunction(() => window.__probe.embeds.some((x) => /Nachtrag 9/.test(x))); await page.waitForTimeout(1000); await suche("Erholung bei freiem Speicher"); await page.locator('[data-such-bedeutung="fertig"]').waitFor(); return soll(/Speicher ist voll/.test(t), t) && t;
  });
  await step("Handy 360: Zeile und Knopf passen; keine Seitenfehler", async () => {
    await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(300); if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/bedeutung-teil-360.png` });
    const e = errors.filter((x) => !/ERR_|Failed to load/.test(x)); return soll(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && !e.length, e);
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Bedeutungssuche ehrlich (2.28.145)"));
