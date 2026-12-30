// 2.28.143 (Klaus' Gerätetest mit 601 Unterlagen: „nach jedem Tipp steht die App“): mit 600 Unterlagen, 150 Vorgängen und 25 erkannten Fristen öffnet jede Seite schnell,
// „Ist keine Frist“ wirkt sofort, 25 schnelle Tipps gehen in wenige Schreibvorgänge und keiner geht verloren, auch wenn die App gleich danach geschlossen wird. Dauert etwas
// länger, dreht sich das Arbeitszeichen am Logo. Dazu: der gemerkte Stand des Registers übersieht keine fremde Änderung und lässt sich von einem Leser nicht verändern.
// Gegenproben: Tipps ohne sofortiges Merken gehen beim Schließen verloren; ein gemerkter Stand nur nach Größe sähe die fremde Änderung nicht. Alle Daten erfunden.
import { startApp, launchBrowser, DESKTOP, step, summary, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { bestandAnlegen, dauer, oeffnen, registerLesen } from "./_bestand-600.mjs";

const app = await startApp(); let browser;
// je Abschnitt ein frischer Browser: das Test-Chromium bricht nach vielen Neuladungen mit großem Bestand ab
const neu = async (vorher) => { await browser?.close().catch(() => undefined); browser = await launchBrowser(); const ctx = await browser.newContext(DESKTOP); if (vorher) await ctx.addInitScript(vorher); const page = await ctx.newPage(); page.setDefaultTimeout(60000); await bestandAnlegen(page, app.base); return { ctx, page }; };
const seite = (page, hash, bis) => page.evaluate(async ({ hash, bis }) => { const pruef = new Function(`return (${bis})`)(), t0 = performance.now(); location.hash = hash; while (!pruef()) { if (performance.now() - t0 > 90000) return 90000; await new Promise((r) => requestAnimationFrame(r)); } return Math.round(performance.now() - t0); }, { hash, bis: String(bis) });
/** alle Karten so schnell wie möglich antippen; längste Zeit, bis die Karte weg ist */
const alleTippen = (page) => page.evaluate(async () => { const zeiten = []; for (;;) { const k = document.querySelector("[data-frist-verwerfen]"); if (!k) break; const id = k.dataset.fristVerwerfen, t0 = performance.now(); k.click(); while (document.querySelector(`[data-frist-verwerfen="${id}"]`)) { if (performance.now() - t0 > 20000) return { fehler: id }; await new Promise((r) => requestAnimationFrame(r)); } zeiten.push(Math.round(performance.now() - t0)); } return { n: zeiten.length, laengste: Math.max(...zeiten) }; });
try {
  const { ctx, page: p0 } = await neu(); let page = p0;
  await step("600 Unterlagen: Vorgänge, ein Vorgang, Kalender, Bibliothek und Suche öffnen ohne Stehen (2.28.142: Vorgänge rund 40 s)", async () => {
    await oeffnen(page, app.base, 600); const z = {};
    z.vorgaenge = await seite(page, "#cockpit", () => !!document.querySelector("#cockpit-cases [data-vorgang-zeile]"));
    z.vorgang = await dauer(page, "[data-cockpit-eintrag]", () => !!document.querySelector("[data-vorgang-werkzeuge]"));
    z.mappen = await seite(page, "#mappen", () => !!document.querySelector("[data-mappen-links] [data-akten-knoten]"));
    z.kalender = await seite(page, "#reminders", () => document.querySelectorAll("[data-frist-erkannt]").length === 25);
    z.bibliothek = await seite(page, "#documents", () => !!document.querySelector("#bibliothek-suche"));
    await page.locator("#bibliothek-suche").focus(); const t0 = Date.now(); await page.keyboard.type("v"); await page.locator("[data-bibliothek-liste]").waitFor(); z.suche = Date.now() - t0;
    z.start = await seite(page, "#overview", () => !!document.querySelector("[data-ak-unt-zahl]"));
    return soll(Object.values(z).every((x) => x < 3000), z) && Object.entries(z).map(([k, v]) => `${k} ${v} ms`).join(" · ");
  });
  await step("Offener Vorgang zeigt nur ihn; die Liste „Mögliche Zusammenhänge“ gibt es nicht mehr (2.28.153)", async () => {
    await seite(page, "#cockpit", () => !!document.querySelector("#cockpit-cases")); const liste = await page.locator("[data-vorgang-zeile]").count();
    await dauer(page, "[data-cockpit-eintrag]", () => !!document.querySelector("[data-vorgang-werkzeuge]"));
    const r = await page.evaluate(() => ({ liste: document.querySelectorAll("[data-vorgang-zeile]").length, vorschlaege: document.querySelectorAll("#context-review").length }));
    return soll(liste === 50 && r.liste === 0 && r.vorschlaege === 0, { liste, ...r }) && `${liste} von 150 Vorgängen auf der ersten Seite`;
  });
  await step("25× „Ist keine Frist“ hintereinander: jede Karte ist sofort weg; App gleich danach geschlossen und neu geöffnet → alle 25 im Papierkorb, sonst nichts verändert", async () => {
    await seite(page, "#reminders", () => document.querySelectorAll("[data-frist-erkannt]").length === 25); const vor = await registerLesen(page);
    const t = await alleTippen(page); await page.close(); // sofort zu – nichts wird abgewartet
    page = await ctx.newPage(); page.setDefaultTimeout(60000); await oeffnen(page, app.base, 600);
    await page.waitForFunction(() => !Object.keys(localStorage).some((k) => k.startsWith("familienakte-frist-entscheidungen")), null, { timeout: 30000 });
    const r = await registerLesen(page);
    return soll(t.n === 25 && t.laengste < 800 && vor.offen === 25 && r.offen === 0 && r.weg === 25 && r.korb === 25 && r.docs === 600 && r.faelle === 150 && r.rel === vor.rel - 25, { t, vor, r }) && `längster Tipp ${t.laengste} ms, ${r.weg} im Papierkorb`;
  });
  await ctx.close();
  await step("Tipp im selben Augenblick, in dem die Karte nach dem Start erscheint: gilt und wird geschrieben", async () => {
    const g = await neu(); await g.page.evaluate(() => { location.hash = "#reminders"; }); await g.page.reload({ waitUntil: "domcontentloaded" });
    const id = await (await g.page.waitForFunction(() => { const k = document.querySelector("[data-frist-verwerfen]"); if (!k) return false; k.click(); return k.dataset.fristVerwerfen; }, null, { polling: "raf" })).jsonValue();
    await g.page.waitForTimeout(300); const t = await g.page.locator(`[data-frist-verwerfen="${id}"]`).count() === 0;
    await g.page.waitForFunction(() => !Object.keys(localStorage).some((k) => k.startsWith("familienakte-frist-entscheidungen"))); await g.page.waitForTimeout(1500); const r = await registerLesen(g.page); await g.ctx.close();
    return soll(t && r.offen === 24 && r.weg === 1, { t, r });
  });
  await step("Gegenprobe (__fristMerkenAlt: Tipps erst beim Schreiben gemerkt): nach sofortigem Schließen fehlen Entscheidungen", async () => {
    const g = await neu(() => { window.__fristMerkenAlt = true; }); await oeffnen(g.page, app.base, 600); await seite(g.page, "#reminders", () => document.querySelectorAll("[data-frist-erkannt]").length === 25);
    const t = await alleTippen(g.page); await g.page.close(); const p = await g.ctx.newPage(); p.setDefaultTimeout(60000); await oeffnen(p, app.base, 600); await p.waitForTimeout(2500); const r = await registerLesen(p); await g.ctx.close();
    return soll(t.n === 25 && r.offen > 0, { t, r }) && `${r.offen} von 25 verloren`;
  });
  const z = await neu(() => { // jedes Schreiben dauert 1,2 s – so ist das Arbeitszeichen sicher zu sehen
    const w = FileSystemWritableFileStream.prototype.write; FileSystemWritableFileStream.prototype.write = async function (...a) { if (window.__langsam) await new Promise((r) => setTimeout(r, 1200)); return w.apply(this, a); }; });
  await step("Arbeitszeichen: beim Schreiben ab 0,3 s „Speichert …“ am Logo und Arbeitszeiger, danach weg; es nimmt keinen Tipp an und deckt nur Logo und Versionszeile", async () => {
    const p = z.page; await oeffnen(p, app.base, 600); await seite(p, "#reminders", () => document.querySelectorAll("[data-frist-erkannt]").length === 25);
    await p.locator("[data-arbeitszeichen]").waitFor({ state: "detached" }); const ruhe = await p.locator("[data-arbeitszeichen]").count(); await p.evaluate(() => { window.__langsam = true; }); await p.locator("[data-frist-verwerfen]").first().click();
    await p.waitForFunction(() => { const e = document.querySelector("[data-arbeitszeichen]"); return e && getComputedStyle(e).opacity === "1" && document.documentElement.hasAttribute("data-arbeitet"); });
    const r = await p.evaluate(() => { const e = document.querySelector("[data-arbeitszeichen]"), marke = document.querySelector(".site-brand").getBoundingClientRect(), o = e.getBoundingClientRect(), b = [...e.children].map((x) => { if (x.tagName !== "I") return x.getBoundingClientRect(); const l = o.left + x.offsetLeft, t = o.top + x.offsetTop; return { left: l, top: t, right: l + x.offsetWidth, bottom: t + x.offsetHeight }; /* der Ring dreht sich: sein Kasten, nicht der gedrehte */ }); return { text: e.textContent, innen: b.every((x) => x.left >= marke.left - 3 && x.right <= Math.max(marke.right, marke.left + 140) && x.top >= marke.top - 3 && x.bottom <= marke.bottom + 3), tipp: getComputedStyle(e).pointerEvents, zeiger: getComputedStyle(document.body).cursor, dreht: getComputedStyle(e.firstElementChild).animationName }; });
    if (process.env.FOTOS) { await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: `${process.env.FOTOS}/arbeitszeichen-1280.png`, clip: { x: 0, y: 0, width: 1280, height: 420 } }); await p.setViewportSize({ width: 360, height: 740 }); await p.locator("[data-frist-verwerfen]").first().click(); await p.waitForTimeout(1300); await p.evaluate(() => scrollTo(0, 0)); await p.waitForFunction(() => { const e = document.querySelector("[data-arbeitszeichen]"); return e && getComputedStyle(e).opacity === "1"; }); await p.screenshot({ path: `${process.env.FOTOS}/arbeitszeichen-360.png` }); await p.setViewportSize({ width: 1280, height: 800 }); }
    await p.evaluate(() => { window.__langsam = false; }); await p.locator("[data-arbeitszeichen]").waitFor({ state: "detached" }); const danach = await p.evaluate(() => document.documentElement.hasAttribute("data-arbeitet"));
    return soll(ruhe === 0 && r.text === "Speichert …" && r.innen && r.tipp === "none" && r.zeiger === "progress" && r.dreht === "arbeit-dreh" && !danach, { ruhe, ...r, danach }) && r.text;
  });
  await step("Gegenprobe Arbeitszeichen: ein Tipp, der nichts schreibt, zeigt es nicht", async () => { const p = z.page; await seite(p, "#overview", () => !!document.querySelector('[data-ak="kal"]')); await p.waitForTimeout(400); await p.locator('[data-ak="kal"]').click(); await p.waitForTimeout(500); return soll(await p.locator("[data-arbeitszeichen]").count() === 0); });
  await step("„Alle: keine Frist“ verwirft auf einmal, „Rückgängig“ holt alle zurück", async () => {
    const p = z.page; await seite(p, "#reminders", () => !!document.querySelector("[data-fristen-alle-verwerfen]")); const vor = await registerLesen(p);
    if (process.env.FOTOS) for (const [w, h] of [[1280, 800], [360, 740]]) { await p.setViewportSize({ width: w, height: h }); await p.locator("#fristen-bestaetigen").scrollIntoViewIfNeeded(); await p.evaluate(() => document.querySelector("#fristen-bestaetigen").scrollIntoView({ block: "start" })); await p.waitForTimeout(400); await p.screenshot({ path: `${process.env.FOTOS}/alle-keine-frist-${w}.png` }); }
    await p.setViewportSize({ width: 1280, height: 800 }); await p.locator("[data-fristen-alle-verwerfen]").click(); await p.locator("[data-fristen-alle-weg]").waitFor(); const weg = await registerLesen(p);
    await p.locator("[data-fristen-alle-zurueck]").click(); await p.locator("[data-fristen-alle-weg]").waitFor({ state: "detached" }); const da = await registerLesen(p);
    return soll(vor.offen >= 23 && weg.offen === 0 && weg.korb === vor.korb + 1 && da.offen === vor.offen && da.rel === vor.rel, { vor, weg, da }) && `${vor.offen} verworfen und zurück`;
  });
  await step("Gemerkter Registerstand: fremde Änderung mit genau gleicher Dateigröße wird gesehen; ein Leser kann den gemerkten Stand nicht verändern", async () => {
    const p = z.page; await vaultFixture(p); const a = await p.evaluateHandle(() => window.__vaultFixture); await vaultFixture(p); // zwei getrennte Fenster
    const r = await p.evaluate(async (a) => { const b = window.__vaultFixture, h = await a.browserVault(), id = "probe-dok-7", titel = (d) => d.documents.find((x) => x.id === id).titel;
      const groesse = async () => (await (await (await (await h.getDirectoryHandle("Me_Myself_and_I_Familienakte")).getDirectoryHandle("00_Register")).getFileHandle("Familienakte_Register.json")).getFile()).size;
      await b.dokumenteTitelSetzen(h, [{ id, titel: "Titel Probe AAAA" }], "von Hand"); const erst = titel(await a.readLocalVaultData(h)), g1 = await groesse();
      const ordner = await (await h.getDirectoryHandle("Me_Myself_and_I_Familienakte")).getDirectoryHandle("00_Register"), datei = await ordner.getFileHandle("Familienakte_Register.json"), text = await (await datei.getFile()).text();
      const w = await datei.createWritable(); await w.write(text.replace('"titel":"Titel Probe AAAA"', '"titel":"Titel Probe BBBB"')); await w.close(); const g2 = await groesse(), dann = titel(await a.readLocalVaultData(h));
      const d = await a.readLocalVaultData(h); d.documents.find((x) => x.id === id).titel = "vom Leser verändert"; d.records.length = 0; const danach = await a.readLocalVaultData(h); return { erst, dann, gleichGross: g1 === g2, danach: titel(danach), saetze: danach.records.length }; }, a);
    return soll(r.erst === "Titel Probe AAAA" && r.dann === "Titel Probe BBBB" && r.gleichGross && r.danach === "Titel Probe BBBB" && r.saetze > 200, r) && "gleich groß, trotzdem gesehen";
  });
  await z.ctx.close();
} catch (e) { fail("Ablauf", e); }
await browser.close(); await app.stop?.(); summary("Tempo mit 600 Unterlagen (2.28.143)"); process.exit(process.exitCode || 0);
