// 2.28.144 (Klaus 25.12.2026): „Sicherung läuft …“ zeigt, wie viel geschafft ist (Dateien, Menge, Restzeit, echter Balken), am Ende „✓ gesichert 09:58, n Dateien geprüft“;
// jeder Ort nennt zuerst den Datenträger, wie Android ihn nennt, dann den Ordner; Akte und Sicherung auf demselben Datenträger → deutlicher Satz; die Tresor-Karte sagt,
// wenn sie noch nicht der gemeinsame Tresor ist. Gestellte Hülle, erfundene Kennungen.
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, fail, summary } from "./_harness.mjs";
const FOTO = process.env.FOTOS, PW = "Backup-FamAkte-2028", SSD = "content://com.android.externalstorage.documents/tree/1A2B-3C4D%3A";
const stub = `(() => {
  const T = window.__tresor = { ort: 'SD/USB (3039-3234)/Meine Familienakte' }, F = window.Capacitor.Plugins.FamilyFolders, S = window.__ordner;
  window.Capacitor.Plugins.FamilienakteTresor = { zustand: async () => ({ status: 'offen', id: 'erfundener-tresor-1', ort: T.ort, uebergaben: true }), entsperren: async () => ({ status: 'offen' }), sperren: async () => {},
    zielBenutzt: async () => ({ benutzt: false }), uebergabeOrtWaehlen: async () => { window.__gewaehlt = (window.__gewaehlt || 0) + 1; throw Object.assign(new Error('FA_TRESOR_ABGEBROCHEN'), { code: 'FA_TRESOR_ABGEBROCHEN' }); }, uebergabeOrtEntsperren: async () => ({}), uebergabeOrtVergessen: async () => {}, uebergabeOrtWirdArbeitsplatz: async () => ({}) };
  F.datentraeger = async () => ({ namen: window.__ohneNamen ? {} : { '3039-3234': 'SD-Karte', '1a2b-3c4d': 'Extreme SSD' } });
  // Stammordner der SSD: Android meldet nur „Speicher“; langsam genug, um den Stand zu sehen
  S.naechsterName = 'Speicher'; S.naechsterOrt = ${JSON.stringify(SSD)};
  const alt = F.ordnerOeffnen; F.ordnerOeffnen = async (a) => String(a.ort).startsWith('content:') ? alt({ ort: 'ORT:Speicher' }) : alt(a);
  const fertig = F.dateiFertig; F.dateiFertig = async (a) => { await new Promise((r) => setTimeout(r, window.__langsam || 0)); return fertig(a); };
})();`;
const app = await startApp(), browser = await launchBrowser();
try {
  const ctx = await browser.newContext(DESKTOP); await ctx.addInitScript(() => { try { localStorage.setItem("probe-werkstand", "1"); } catch { /* */ } });
  await ctx.addInitScript(capacitorStub + "\n" + ordnerStub("android") + "\n" + stub);
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await footer(page, "Tresor & Backup");
  const karte = page.locator("[data-sicherung-karte]"); await karte.waitFor(); const text = async (s) => (await page.locator(s).first().innerText()).replace(/\s+/g, " ").trim();
  await step("„Hier arbeitest du“ nennt den Datenträger zuerst, mit Zeichen; die Tresor-Karte sagt „noch nicht der gemeinsame“ und bietet „Umziehen …“", async () => {
    await page.waitForFunction(() => /SD-Karte/.test(document.querySelector("[data-sicherung-hier]")?.textContent || ""));
    const hier = await text("[data-sicherung-hier] dd"), titel = await text("[data-pro-tresor-titel]"), ort = await text("[data-pro-tresor-status]"), zeichen = await page.locator("[data-sicherung-hier] svg").count();
    await page.locator("[data-tresor-umziehen-gemeinsam]").click(); await page.waitForFunction(() => window.__gewaehlt === 1);
    return soll(hier === "SD-Karte › Meine Familienakte" && titel === "Tresor der Familienakte (noch nicht der gemeinsame)" && ort === "Entsperrt · SD-Karte › Meine Familienakte" && zeichen === 1 && !/SD\/USB/.test(await page.locator("body").innerText()), { hier, titel, ort, zeichen }) && `${hier} · ${titel}`;
  });
  await step("Während der Sicherung: Dateien, Menge und Datenträger mit Ordner, Balken mit echtem Anteil, der nur wächst; danach „✓ gesichert …, n Dateien geprüft“", async () => {
    await page.evaluate(() => { window.__langsam = 90; window.__staende = []; const k = document.querySelector("[data-sicherung-karte]"); new MutationObserver(() => { const s = k.querySelector("[data-sicherung-stand]"), b = k.querySelector("[role=progressbar]"); if (s) window.__staende.push([s.innerText.replace(/\s+/g, " "), b?.getAttribute("aria-valuenow")]); }).observe(k, { subtree: true, childList: true, characterData: true, attributes: true }); });
    await karte.locator("[data-zweiter-ort-waehlen]").click(); const d = page.locator("[data-zweiter-ort-passwort]"); await d.waitFor(); await d.locator("[data-passwort]").fill(PW); await d.locator("[data-passwort-wieder]").fill(PW); await d.locator("[data-zweiter-ort-pw-los]").click();
    const blatt = page.locator("[data-notfallblatt]"); await blatt.waitFor(); await blatt.locator("[data-notfall-bestaetigung] input").check(); await blatt.locator("[data-notfall-fertig]").click(); await blatt.waitFor({ state: "detached" });
    await page.waitForFunction(() => window.__staende.some(([s]) => /^[1-9]\d* von/.test(s)));
    const mass = []; for (const [w, h] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: h }); await karte.scrollIntoViewIfNeeded(); await page.waitForTimeout(150); if (FOTO) await page.screenshot({ path: `${FOTO}/sicherung-laeuft-${w}.png` }); mass.push(await page.evaluate(() => { const k = document.querySelector("[data-sicherung-karte]"); return { ueber: document.documentElement.scrollWidth - innerWidth, raus: [...k.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1; }).length }; })); }
    await page.setViewportSize(DESKTOP.viewport); await page.waitForFunction(() => new Set(window.__staende.map(([, p]) => p).filter((p) => p && p !== "0")).size > 3, null, { timeout: 60000 }); await page.evaluate(() => { window.__langsam = 0; });
    await page.waitForFunction(() => /✓ Deine Akte ist sicher – gesichert heute \d\d:\d\d, \d+ Dateien geprüft/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || ""), null, { timeout: 120000 });
    const st = await page.evaluate(() => window.__staende), zweit = st.filter(([s]) => /Extreme SSD › Familienakte_Backup/.test(s)), proz = zweit.map(([, p]) => Number(p)).filter((p) => Number.isFinite(p) && p > 0);
    const wohin = await text("[data-sicherung-wohin] dd"), ende = await text("[data-zweiter-ort-zustand]");
    return soll(zweit.some(([s]) => /^\d+ von \d+ Dateien · [\d,]+ von [\d,]+ (KB|MB) .*Teil 1 von 2: Extreme SSD › Familienakte_Backup$/.test(s)) && st.some(([s]) => /Teil 2 von 2: auf diesem Gerät/.test(s)) && new Set(proz).size > 3 && proz.every((p, i) => !i || p >= proz[i - 1]) && proz.at(-1) >= 90
      && /^Extreme SSD › Familienakte_Backup · verschlüsselt/.test(wohin) && mass.every((m) => m.ueber <= 0 && !m.raus), { proz: proz.join(), geraet: st.filter(([s]) => /Teil 2/.test(s)).length, wohin, mass, erste: zweit.slice(1, 3) }) && `${zweit.find(([s]) => /^[1-9]/.test(s))?.[0]} → ${ende}`;
  });
  await step("Restzeit erscheint, sobald genug Tempo gemessen ist (gestellte Uhr im Kern geprüft); zwei verschiedene Datenträger → keine Warnung", async () => soll(await page.locator("[data-gleicher-traeger]").count() === 0, "Warnung trotz verschiedener Datenträger") && "keine Warnung");
  await step("Akte und Sicherung auf demselben Datenträger → deutlicher Satz mit Weg", async () => {
    await page.evaluate(() => { window.__tresor.ort = "SD/USB (1A2B-3C4D)/Family_Projekt_de"; }); await footer(page, "Startseite").catch(() => page.evaluate(() => { location.hash = "#overview"; })); await page.waitForTimeout(400); await footer(page, "Tresor & Backup"); await karte.waitFor();
    await page.locator("[data-gleicher-traeger]").waitFor(); const satz = await text("[data-gleicher-traeger]"), titel = await text("[data-pro-tresor-titel]");
    if (FOTO) { await karte.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${FOTO}/gleicher-datentraeger-1280.png` }); }
    return soll(/auf demselben Datenträger/.test(satz) && titel === "Gemeinsamer Pro-Tresor" && await page.locator("[data-tresor-umziehen-gemeinsam]").count() === 0, { satz, titel }) && satz;
  });
  await step("Gegenprobe: ältere Hülle ohne Namen → Kennung statt eines geratenen Namens, nie „SD/USB“", async () => {
    const p = await ctx.newPage(); await p.addInitScript(() => { window.__ohneNamen = true; }); await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p); await footer(p, "Tresor & Backup"); await p.locator("[data-pro-tresor-status]").waitFor(); await p.waitForTimeout(500);
    const ort = (await p.locator("[data-pro-tresor-status]").innerText()).replace(/\s+/g, " "); await p.close(); return soll(ort === "Entsperrt · USB-Speicher (3039-3234) › Meine Familienakte", ort) && ort;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Sicherung: Stand und Datenträgernamen (2.28.144)"));
