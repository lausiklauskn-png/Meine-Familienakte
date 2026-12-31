// 2.28.160 (Klaus 31.12.2026: am Kabel der SSD gewackelt, 1200 Dateien von vorn): fällt der Speicher mitten im Sichern weg, wartet der Lauf kurz auf ihn. Kommt er nicht wieder, macht der nächste Lauf dort weiter:
// er liest zurück, was schon da ist, und schreibt nur den Rest. Gestellte Hülle, erfundene Akte. GEGEN=1 = wie bis 2.28.159 (alles von vorn, kein Warten) → rot
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, fail, summary, collectErrors } from "./_harness.mjs";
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
  const ctx = await browser.newContext(DESKTOP); if (process.env.GEGEN) await ctx.addInitScript(() => { globalThis.__ohneFortsetzenAlt = true; }); await ctx.addInitScript(() => { try { localStorage.setItem("probe-werkstand", "1"); } catch { /* */ } });
  await ctx.addInitScript(capacitorStub + "\n" + ordnerStub("android") + "\n" + stub);
  const q = await ctx.newPage(); q.setDefaultTimeout(30000); const fehler = collectErrors(q); await q.goto(app.base, { waitUntil: "networkidle" }); await ready(q); await vaultFixture(q); await q.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  await q.reload({ waitUntil: "networkidle" }); await ready(q); await vaultFixture(q); await footer(q, "Tresor & Backup"); const k2 = q.locator("[data-sicherung-karte]"); await k2.waitFor();
  await q.evaluate(() => { const F = window.Capacitor.Plugins.FamilyFolders, S = window.__ordner, weg = () => Object.assign(new Error("FA_ORDNER_NICHT_ERREICHBAR"), { code: "FA_ORDNER_NICHT_ERREICHBAR" });
    // nur Zugriffe auf den gewählten Speicher fallen aus (Kennung „T…“ bzw. dort begonnene Dateien), der App-Speicher läuft weiter
    window.__faellt = ""; window.__nach = 0; const ids = new Set(); window.__geschrieben = []; const pfade = new Map(); const extern = (a) => /^T/.test(a?.token || "") || ids.has(a?.id);
    for (const n of ["ordnerListe", "ordnerAnlegen", "dateiInfo", "dateiLesen", "dateiBeginn", "dateiAnhaengen", "dateiFertig"]) { const alt = F[n]; F[n] = async (a) => {
      if (extern(a)) { if (window.__faellt && n === "dateiFertig") window.__nach--; if (window.__faellt && window.__nach < 0) { if (window.__faellt === "weg") S.angesteckt = false; window.__ausfall = window.__ausfall || Date.now(); if (window.__faellt === "haengt") return new Promise(() => undefined); throw weg(); } }
      const r = await alt(a); if (n === "dateiBeginn" && extern(a)) { ids.add(r.id); pfade.set(r.id, a.pfad); } if (n === "dateiFertig" && pfade.has(a.id) && a.size) window.__geschrieben.push(pfade.get(a.id)); return r; }; } });
  const t2 = async (s) => (await q.locator(s).first().innerText()).replace(/\s+/g, " ").trim(), fertigGeworden = () => q.waitForFunction(() => !document.querySelector("[data-sicherung-stand]") && !document.querySelector("[data-sicherung-karte] [role=progressbar]") && !document.querySelector("[data-zweiter-ort-jetzt]")?.disabled, null, { timeout: 90000 });
  const favs = () => q.evaluate(() => window.__geschrieben.filter((p) => /Dateien\/\d+\.fav$/.test(p)).length), leeren = () => q.evaluate(() => { window.__geschrieben.length = 0; });
  const ssd = () => q.evaluate(() => { const S = window.__ordner, d = new TextDecoder(), o = [...S.ordner].filter((x) => x.startsWith("R|") && /Familienakte_Vollsicherung_[^/|]+$/.test(x)); return o.map((x) => { const f = [...S.dateien].filter(([p]) => p.startsWith(`${x}/Dateien/`)); return { name: x, halb: /"fertig":\s*false/.test(d.decode(S.dateien.get(`${x}/Zweiter_Ort.json`) || new Uint8Array())), n: f.filter(([, u]) => u.length).length, leer: f.filter(([, u]) => !u.length).length }; }); });
  const staende = () => q.evaluate(() => { window.__texte = []; const k = document.querySelector("[data-sicherung-karte]"); window.__mo?.disconnect(); (window.__mo = new MutationObserver(() => { const t = k.querySelector("[data-sicherung-laeuft]")?.innerText?.replace(/\s+/g, " "); if (t && window.__texte.at(-1) !== t) window.__texte.push(t); })).observe(k, { subtree: true, childList: true, characterData: true }); });
  const gut = () => q.waitForFunction(() => /✓ Deine Akte ist sicher/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || ""), null, { timeout: 90000 });
  let gesamt = 0, halb = null;
  await step("SSD fällt mitten im ersten Sichern weg und bleibt weg: die Meldung sagt, dass es dort weitergeht; das Geschriebene bleibt liegen", async () => {
    await staende(); await q.evaluate(() => { window.__warteAufSpeicherMs = 1500; window.__faellt = "weg"; window.__nach = 24; });
    await k2.locator("[data-zweiter-ort-waehlen]").click(); const d = q.locator("[data-zweiter-ort-passwort]"); await d.waitFor(); await d.locator("[data-passwort]").fill(PW); await d.locator("[data-passwort-wieder]").fill(PW); await d.locator("[data-zweiter-ort-pw-los]").click(); const blatt = q.locator("[data-notfallblatt]"); await blatt.waitFor(); await blatt.locator("[data-notfall-bestaetigung] input").check(); await blatt.locator("[data-notfall-fertig]").click();
    await q.waitForFunction(() => window.__ausfall && /nicht mehr erreichbar/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent + (document.querySelector("[data-ziel-ausgefallen]")?.textContent || "")), null, { timeout: 60000 }); await fertigGeworden(); const z = await t2("[data-zweiter-ort-zustand]"), l = await ssd(), texte = await q.evaluate(() => window.__texte); halb = l[0]; if (FOTO) await q.screenshot({ path: `${FOTO}/weiter-1-ausgefallen.png` });
    return soll(l.length === 1 && halb.halb && halb.n >= 8 && /Es geht dort weiter, wo sie stehen blieb\./.test(z) && texte.some((t) => /ist gerade weg – wartet/.test(t)), { z, l, texte: texte.slice(-5) }); });
  await step("Wieder eingesteckt, „Jetzt sichern“: es wird nachgelesen, was da ist, und nur der Rest geschrieben; eine beschädigte Datei wird neu geschrieben. Danach genau eine vollständige Sicherung", async () => {
    await q.evaluate(() => { window.__faellt = ""; window.__ausfall = 0; const S = window.__ordner; S.angesteckt = true; const p = [...S.dateien.keys()].filter((x) => /^R\|.*Dateien\/\d+\.fav$/.test(x)).sort()[2]; S.dateien.set(p, S.dateien.get(p).slice(0, 20)); }); await leeren(); await staende(); await k2.locator("[data-zweiter-ort-jetzt]").click(); await gut(); await fertigGeworden();
    const neu = await favs(), l = await ssd(), texte = await q.evaluate(() => window.__texte); gesamt = l[0].n;
    return soll(l.length === 1 && !l[0].halb && l[0].name === halb.name && neu === gesamt - (halb.n - 1) && texte.some((t) => /Macht weiter: liest nach/.test(t)), { neu, gesamt, vorher: halb, l, texte: texte.slice(0, 4) }) && `${halb.n - 1} von ${gesamt} mussten nicht noch einmal geschrieben werden`; });
  await step("Kurzer Wackler: derselbe Lauf wartet, macht mit derselben Datei weiter und wird fertig, ohne rote Meldung; auf der SSD bleibt genau eine Sicherung", async () => {
    await q.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(), p = (await f.readLocalVaultData(h)).records.find((r) => r.recordType === "person"); await f.updateLocalPersonContact(h, p.id, { telefon: "0170 0001" }); window.__warteAufSpeicherMs = 30000; window.__faellt = "weg"; window.__nach = 9; window.__ausfall = 0; const u = setInterval(() => { if (window.__ausfall && Date.now() - window.__ausfall > 1500) { clearInterval(u); window.__faellt = ""; window.__ordner.angesteckt = true; } }, 50); });
    await leeren(); await staende(); await k2.locator("[data-zweiter-ort-jetzt]").click(); await q.waitForFunction(() => window.__ausfall, null, { timeout: 60000 }); const rot = q.locator("[data-ziel-ausgefallen]"); await q.waitForTimeout(700); if (FOTO) await q.screenshot({ path: `${FOTO}/weiter-2-wartet.png` }); await gut(); await fertigGeworden(); const l = await ssd(), n = await favs(), texte = await q.evaluate(() => window.__texte);
    return soll(l.length === 1 && !l[0].halb && l[0].n === gesamt && n === gesamt && !(await rot.count()) && texte.some((t) => /ist gerade weg – wartet/.test(t)), { l, n, gesamt, texte: texte.slice(-5) }); });
  await step("Keine Seitenfehler", async () => { const e = fehler.filter((x) => !/Failed to load resource|ERR_|cdn/.test(x)); return soll(!e.length, e.slice(0, 4)); });
} catch (e) { fail("Abbruch", String(e?.stack || e).slice(0, 900)); } finally { await browser.close(); await app.stop(); }
process.exit(summary("Unterbrochene Sicherung macht weiter (2.28.160)"));
