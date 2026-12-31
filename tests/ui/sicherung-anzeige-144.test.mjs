// 2.28.144 (Klaus 25.12.2026): „Sicherung läuft …“ zeigt, wie viel geschafft ist (Dateien, Menge, Restzeit, echter Balken), am Ende „✓ gesichert 09:58, n Dateien geprüft“;
// jeder Ort nennt zuerst den Datenträger, wie Android ihn nennt, dann den Ordner; Akte und Sicherung auf demselben Datenträger → deutlicher Satz; die Tresor-Karte sagt,
// wenn sie noch nicht der gemeinsame Tresor ist. Gestellte Hülle, erfundene Kennungen.
// 2.28.151: Eine unveränderte Kopie auf dem Gerät wird nicht noch einmal geschrieben (so gewollt, Tablet 29.12.2026: Kreislauf bei vollem Speicher). Darum ändert sich hier vor jeder Sicherung etwas; den unveränderten Fall prüft ein eigener Schritt.
// „Speicher gewechselt“ zeigt seither auf einen wirklich anderen Datenträger: derselbe Speicher neu gewählt behält jetzt seine Sicherung (Probe leer-hinweis H).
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
  await step("„Hier arbeitest du“ nennt den Datenträger zuerst, mit grünem Haken, weil er da ist (2.28.158); die Tresor-Karte sagt „Eigener Ordner, alles in Ordnung“, den gemeinsamen nennt nur das ⓘ, kein Umzug wird angeboten (2.28.152: „noch nicht der gemeinsame“ klang nach einer offenen Aufgabe)", async () => {
    await page.waitForFunction(() => /SD-Karte/.test(document.querySelector("[data-sicherung-hier]")?.textContent || ""));
    const hier = await text("[data-sicherung-hier] dd"), titel = await text("[data-pro-tresor-titel]"), ort = await text("[data-pro-tresor-status]"), zeichen = await page.locator("[data-sicherung-hier] [data-ort-da]").count();
    const eigener = await text("[data-tresor-eigener]"), knoepfe = await page.locator("[data-pro-tresor] button").allInnerTexts(); if (/umziehen …/i.test(knoepfe.join(" ")) || !/^Eigener Ordner, alles in Ordnung\./.test(eigener) || /Family_Projekt_de|noch nicht/.test(await text("[data-pro-tresor]")) || await page.evaluate(() => window.__gewaehlt)) return soll(false, { eigener, knoepfe });
    await page.locator("[data-tresor-eigener] button").click(); const hilfe = await page.locator(".start-info-panel").innerText(); await page.keyboard.press("Escape"); if (!/Du musst nichts tun/.test(hilfe) || !/Family_Projekt_de/.test(hilfe)) return soll(false, { hilfe });
    return soll(hier === "SD-Karte › Meine Familienakte" && titel === "Tresor der Familienakte" && ort === "Entsperrt · SD-Karte › Meine Familienakte" && zeichen === 1 && !/SD\/USB/.test(await page.locator("body").innerText()), { hier, titel, ort, zeichen }) && `${hier} · ${titel}`;
  });
  await step("Während der Sicherung: Unterlagen, Menge und Datenträger mit Ordner, Balken mit echtem Anteil, der nur wächst; danach „✓ gesichert …, n Dateien geprüft“", async () => {
    await page.evaluate(() => { window.__langsam = 90; window.__staende = []; const k = document.querySelector("[data-sicherung-karte]"); new MutationObserver(() => { const s = k.querySelector("[data-sicherung-stand]"), b = k.querySelector("[role=progressbar]"); if (s) window.__staende.push([s.innerText.replace(/\s+/g, " "), b?.getAttribute("aria-valuenow")]); }).observe(k, { subtree: true, childList: true, characterData: true, attributes: true }); });
    await karte.locator("[data-zweiter-ort-waehlen]").click(); const d = page.locator("[data-zweiter-ort-passwort]"); await d.waitFor(); await d.locator("[data-passwort]").fill(PW); await d.locator("[data-passwort-wieder]").fill(PW); await d.locator("[data-zweiter-ort-pw-los]").click();
    const blatt = page.locator("[data-notfallblatt]"); await blatt.waitFor(); await blatt.locator("[data-notfall-bestaetigung] input").check(); await blatt.locator("[data-notfall-fertig]").click(); await blatt.waitFor({ state: "detached" });
    await page.waitForFunction(() => window.__staende.some(([s]) => /^[1-9]\d* von/.test(s)));
    const mass = []; for (const [w, h] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: h }); await karte.scrollIntoViewIfNeeded(); await page.waitForTimeout(150); if (FOTO) await page.screenshot({ path: `${FOTO}/sicherung-laeuft-${w}.png` }); mass.push(await page.evaluate(() => { const k = document.querySelector("[data-sicherung-karte]"); return { ueber: document.documentElement.scrollWidth - innerWidth, raus: [...k.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1; }).length }; })); }
    await page.setViewportSize(DESKTOP.viewport); await page.waitForFunction(() => new Set(window.__staende.map(([, p]) => p).filter((p) => p && p !== "0")).size > 3, null, { timeout: 60000 }); await page.evaluate(() => { window.__langsam = 0; });
    await page.waitForFunction(() => /✓ Deine Akte ist sicher – gesichert heute \d\d:\d\d, \d+ Dateien geprüft/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || ""), null, { timeout: 120000 });
    const st = await page.evaluate(() => window.__staende), zweit = st.filter(([s]) => /Extreme SSD › Familienakte_Backup/.test(s)), proz = zweit.map(([, p]) => Number(p)).filter((p) => Number.isFinite(p) && p > 0);
    const wohin = await text("[data-sicherung-wohin] dd"), ende = await text("[data-zweiter-ort-zustand]");
    return soll(zweit.some(([s]) => /^\d+ von \d+ Unterlagen · [\d,]+ von [\d,]+ (KB|MB) .*1 von 2 · Extreme SSD › Familienakte_Backup$/.test(s)) && st.some(([s]) => /2 von 2 · Kopie auf diesem Gerät/.test(s)) && new Set(proz).size > 3 && proz.every((p, i) => !i || p >= proz[i - 1]) && proz.at(-1) >= 90
      && /^Extreme SSD › Familienakte_Backup · verschlüsselt/.test(wohin) && mass.every((m) => m.ueber <= 0 && !m.raus), { proz: proz.join(), geraet: st.filter(([s]) => /2 von 2 ·/.test(s)).length, wohin, mass, erste: zweit.slice(1, 3) }) && `${zweit.find(([s]) => /^[1-9]/.test(s))?.[0]} → ${ende}`;
  });
  await step("Restzeit erscheint, sobald genug Tempo gemessen ist (gestellte Uhr im Kern geprüft); zwei verschiedene Datenträger → keine Warnung", async () => soll(await page.locator("[data-gleicher-traeger]").count() === 0, "Warnung trotz verschiedener Datenträger") && "keine Warnung");
  await step("Akte und Sicherung auf demselben Datenträger → deutlicher Satz mit Weg", async () => {
    await page.evaluate(() => { window.__tresor.ort = "SD/USB (1A2B-3C4D)/Family_Projekt_de"; }); await footer(page, "Startseite").catch(() => page.evaluate(() => { location.hash = "#overview"; })); await page.waitForTimeout(400); await footer(page, "Tresor & Backup"); await karte.waitFor();
    await page.locator("[data-gleicher-traeger]").waitFor(); const satz = await text("[data-gleicher-traeger]"), titel = await text("[data-pro-tresor-titel]");
    if (FOTO) { await karte.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${FOTO}/gleicher-datentraeger-1280.png` }); }
    return soll(/auf demselben Datenträger/.test(satz) && titel === "Gemeinsamer Pro-Tresor" && await page.locator("[data-tresor-eigener]").count() === 0, { satz, titel }) && satz;
  });
  await step("Gegenprobe: ältere Hülle ohne Namen → Kennung statt eines geratenen Namens, nie „SD/USB“", async () => {
    const p = await ctx.newPage(); await p.addInitScript(() => { window.__ohneNamen = true; }); await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p); await footer(p, "Tresor & Backup"); await p.locator("[data-pro-tresor-status]").waitFor(); await p.waitForTimeout(500);
    const ort = (await p.locator("[data-pro-tresor-status]").innerText()).replace(/\s+/g, " "); await p.close(); return soll(ort === "Entsperrt · USB-Speicher (3039-3234) › Meine Familienakte", ort) && ort;
  });
  // ---- 2.28.144: Datenträger fällt aus ----
  const q = await ctx.newPage(); q.setDefaultTimeout(30000); 
  await q.goto(app.base, { waitUntil: "networkidle" }); await ready(q); await footer(q, "Tresor & Backup"); const k2 = q.locator("[data-sicherung-karte]"); await k2.waitFor();
  const t2 = async (s) => (await q.locator(s).first().innerText()).replace(/\s+/g, " ").trim();
  const aendern = async (P) => { if (!await P.evaluate(() => !!window.__vaultFixture)) await vaultFixture(P); await P.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(), p = (await f.readLocalVaultData(h)).records.find((r) => r.recordType === "person"); window.__geaendert = (window.__geaendert || 0) + 1; await f.updateLocalPersonContact(h, p.id, { telefon: `0170 000${window.__geaendert}` }); }); }; // an der Beispielfamilie: etwas Eigenes nähme die Beispiele aus der Sicherung
  const nurSichern = async () => { await k2.locator("[data-zweiter-ort-jetzt]").click(); }, sichern = async () => { await aendern(q); await k2.locator("[data-zweiter-ort-jetzt]").click(); };
  const fertigGeworden = () => q.waitForFunction(() => !document.querySelector("[data-sicherung-stand]") && !document.querySelector("[data-sicherung-karte] [role=progressbar]"), null, { timeout: 120000 });
  const lage = () => q.evaluate(() => { const S = window.__ordner, sich = (v) => [...S.ordner].filter((o) => o.startsWith(v) && /Familienakte_Vollsicherung_[^/|]+$/.test(o)), d = new TextDecoder(), halb = (o) => /"fertig":\s*false/.test(d.decode(S.dateien.get(`${o}/Zweiter_Ort.json`) || new Uint8Array())); const r = sich("R|"), g = sich("G|"); return { ssd: r.length, ssdHalb: r.filter(halb).length, geraet: g.length, geraetHalb: g.filter(halb).length, namen: [...r, ...g] }; });
  await q.evaluate(() => { const F = window.Capacitor.Plugins.FamilyFolders, S = window.__ordner, weg = () => Object.assign(new Error("FA_ORDNER_NICHT_ERREICHBAR"), { code: "FA_ORDNER_NICHT_ERREICHBAR" });
    // nur Zugriffe auf den gewählten Speicher fallen aus (Kennung „T…“ bzw. dort begonnene Dateien), der App-Speicher läuft weiter
    window.__faellt = ""; window.__nach = 0; const ids = new Set(); const extern = (a) => /^T/.test(a?.token || "") || ids.has(a?.id);
    for (const n of ["ordnerListe", "ordnerAnlegen", "dateiInfo", "dateiLesen", "dateiBeginn", "dateiAnhaengen", "dateiFertig"]) { const alt = F[n]; F[n] = async (a) => {
      if (extern(a)) { if (window.__faellt && n === "dateiFertig") window.__nach--; if (window.__faellt && window.__nach < 0) { if (window.__faellt === "weg") S.angesteckt = false; window.__ausfall = window.__ausfall || Date.now(); if (window.__faellt === "haengt") return new Promise(() => undefined); throw weg(); } }
      const r = await alt(a); if (n === "dateiBeginn" && extern(a)) ids.add(r.id); return r; }; } });
  await step("Erste Sicherung mit beiden Schritten: danach auf SSD und Gerät je genau eine, Größe der Kopien steht da", async () => {
    await sichern(); await q.waitForFunction(() => /✓ Deine Akte ist sicher/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || ""), null, { timeout: 120000 }); await fertigGeworden(); await q.locator("[data-kopien-geraet]").waitFor();
    const l = await lage(), kopien = await t2("[data-kopien-geraet]"); return soll(l.ssd === 1 && l.geraet === 1 && !l.ssdHalb && !l.geraetHalb && /Kopien auf diesem Gerät: [\d,]+ (KB|MB|GB)/.test(kopien), { l, kopien }) && kopien;
  });
  await step("2.28.151 nichts geändert, noch einmal „Jetzt sichern“: neu auf der SSD, die Kopie auf dem Gerät bleibt unberührt, und die Meldung sagt, dass sie schon aktuell ist; ist die SSD nicht da, auch", async () => {
    const g = () => q.evaluate(() => { const S = window.__ordner, d = new TextDecoder(); return [...S.dateien].filter(([k]) => /^G\|.*Zweiter_Ort\.json$/.test(k)).map(([k, u]) => k + JSON.parse(d.decode(u)).erstellt).join(); }), vor = await g();
    await nurSichern(); await q.waitForFunction(() => /Auf dem Gerät: schon aktuell/.test(document.body.innerText), null, { timeout: 60000 }); await fertigGeworden(); const l = await lage(); if (await g() !== vor || l.ssd !== 1 || l.geraet !== 1) return soll(false, { l });
    await q.evaluate(() => { window.__ordner.angesteckt = false; }); await nurSichern(); await q.waitForFunction(() => !document.querySelector("[data-zweiter-ort-jetzt]")?.disabled && /nicht eingesteckt/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || ""), null, { timeout: 60000 }); await q.evaluate(() => { window.__ordner.angesteckt = true; });
    const t = await q.evaluate(() => document.body.innerText), z = await t2("[data-zweiter-ort-zustand]"); await sichern(); await q.waitForFunction(() => /✓ Deine Akte ist sicher/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || ""), null, { timeout: 60000 }); await fertigGeworden(); return soll(!/Die Sicherung auf dem Gerät läuft trotzdem/.test(t) && /Auf dem Gerät ist gesichert/.test(z), { z }) && z;
  });
  const gut = (await lage()).namen;
  await step("SSD fällt mitten im Schreiben weg: sofort (noch während der Kopie auf dem Gerät) steht der Satz da, danach bleibt er rot; die letzte gute Sicherung bleibt", async () => {
    await q.evaluate(() => { window.__warteAufSpeicherMs = 0; /* das Warten prüft sicherung-weiter-160 */ window.__faellt = "weg"; window.__nach = 5; window.__ausfall = 0; window.__langsam = 60; window.__sofort = null; const k = document.querySelector("[data-sicherung-karte]"); new MutationObserver(() => { const f = k.querySelector("[data-ziel-ausgefallen]"), st = k.querySelector("[data-sicherung-stand]"); if (f && st && !window.__sofort) window.__sofort = { ms: Date.now() - window.__ausfall, satz: f.innerText, stand: st.innerText.replace(/\s+/g, " ") }; }).observe(k, { subtree: true, childList: true, characterData: true }); });
    await sichern(); await q.waitForFunction(() => window.__sofort && /2 von 2/.test(document.querySelector("[data-sicherung-stand]")?.innerText || ""), null, { timeout: 60000 });
    if (FOTO) for (const [w, h] of [[1280, 800], [360, 740]]) { await q.setViewportSize({ width: w, height: h }); await q.locator("[data-ziel-ausgefallen]").scrollIntoViewIfNeeded(); await q.waitForTimeout(150); await q.screenshot({ path: `${FOTO}/ssd-ausgefallen-${w}.png` }); }
    await q.setViewportSize(DESKTOP.viewport); await q.evaluate(() => { window.__langsam = 0; }); await fertigGeworden(); await q.waitForTimeout(300);
    const s = await q.evaluate(() => window.__sofort), nachher = await t2("[data-zweiter-ort-zustand]"), l = await lage(), stufe = await k2.getAttribute("data-ampel");
    return soll(s.ms < 3000 && /^„Extreme SSD“ war während der Sicherung nicht mehr erreichbar – bitte einstecken und noch einmal sichern\. Es geht dort weiter, wo sie stehen blieb\.$/.test(s.satz) && stufe === "rot" && nachher.includes("war während der Sicherung nicht mehr erreichbar") && l.namen.includes(gut.find((n) => n.startsWith("R|"))) && l.ssdHalb === 1 && l.geraet === 1 && !l.geraetHalb, { s, nachher, l, stufe }) && `${s.ms} ms · ${s.satz}`;
  });
  await step("Wieder eingesteckt → noch einmal: gelungen, die halbfertige und die vorige Sicherung sind weg, genau eine gute bleibt", async () => {
    await q.evaluate(() => { window.__faellt = ""; window.__ordner.angesteckt = true; }); await sichern();
    await q.waitForFunction(() => /✓ Deine Akte ist sicher/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || ""), null, { timeout: 120000 }); await fertigGeworden();
    const l = await lage(); return soll(l.ssd === 1 && !l.ssdHalb && l.geraet === 1 && !await q.locator("[data-ziel-ausgefallen]").count(), l) && "1 auf der SSD, 1 auf dem Gerät";
  });
  // ---- Unabhängige Prüfung 25.12.: fehlende Originale, nicht lesbarer Stand ----
  await vaultFixture(q);
  const datei = (was) => q.evaluate(async (was) => { const f = window.__vaultFixture, h = await f.browserVault(), docs = (await f.readLocalVaultData(h)).documents.slice(0, 2); window.__originale ||= new Map();
    for (const d of docs) { const teile = d.storedPath.split("/").filter(Boolean), name = teile.pop(); let o = h; for (const t of teile) o = await o.getDirectoryHandle(t);
      if (was === "weg") { window.__originale.set(d.id, await (await (await o.getFileHandle(name)).getFile()).arrayBuffer()); await o.removeEntry(name); } else { const w = await (await o.getFileHandle(name, { create: true })).createWritable(); await w.write(window.__originale.get(d.id)); await w.close(); } }
    return docs.map((d) => d.titel || d.originalName); }, was);
  const laufen = async () => { await sichern(); await q.waitForFunction(() => document.querySelector("[data-sicherung-stand]"), null, { timeout: 5000 }).catch(() => {}); await fertigGeworden(); await q.waitForTimeout(400); };
  const marken = (wo = "R") => q.evaluate((wo) => { const S = window.__ordner, d = new TextDecoder(); return [...S.dateien].filter(([k]) => k.startsWith(`${wo}|`) && k.endsWith("Zweiter_Ort.json")).map(([k, u]) => ({ ordner: k.slice(0, -17), ...JSON.parse(d.decode(u)) })); }, wo);
  const vollR = async () => (await lage()).namen.filter((n) => n.startsWith("R|"));
  await step("Zwei Dateien der Akte fehlen: Sicherung ist nicht grün, nennt Zahl und Namen, die vollständige ältere bleibt auf SSD und Gerät liegen; ein weiterer Lauf häuft nichts an", async () => {
    const [alt] = await vollR(), namen = await datei("weg"); await laufen(); const satz = await t2("[data-zweiter-ort-zustand]"), stufe = await k2.getAttribute("data-ampel"), titel = await t2("[data-sicherung-titel]"), l1 = await lage(), meldung = (await q.locator(".global-activity-row.activity-error").allInnerTexts()).join(" ");
    if (FOTO) for (const [w, h] of [[1280, 800], [360, 740]]) { await q.setViewportSize({ width: w, height: h }); await k2.scrollIntoViewIfNeeded(); await q.waitForTimeout(150); await q.screenshot({ path: `${FOTO}/originale-fehlen-${w}.png` }); } await q.setViewportSize(DESKTOP.viewport);
    await laufen(); const l2 = await lage();
    return soll(stufe === "rot" && titel === "Sicherung" && /2 Originale fehlen in deiner Akte: /.test(satz) && namen.every((n) => satz.includes(n)) && !/✓/.test(satz) && /2 Originale fehlen/.test(meldung) && l1.ssd === 2 && l1.geraet === 2 && l2.ssd === 2 && l2.geraet === 2 && l2.namen.includes(alt) && !l2.ssdHalb, { satz, stufe, titel, meldung: meldung.slice(0, 200), l1, l2, alt }) && satz;
  });
  await step("Dateien wieder da → vollständig gesichert, grün, danach wieder genau eine je Ort", async () => {
    await datei("zurueck"); await laufen(); const satz = await t2("[data-zweiter-ort-zustand]"), l = await lage(); return soll(/^✓ Deine Akte ist sicher/.test(satz) && l.ssd === 1 && l.geraet === 1, { satz, l }) && satz;
  });
  await step("Gegenprobe alter Stand (__fehlendeOriginaleAlt): dieselben Dateien fehlen, es steht grün da und die vollständige ältere Sicherung ist weg", async () => {
    const [alt] = await vollR(); await datei("weg"); await q.evaluate(() => { globalThis.__fehlendeOriginaleAlt = true; }); await laufen(); const satz = await t2("[data-zweiter-ort-zustand]"), nach = await marken(), l = await lage();
    await q.evaluate(() => { globalThis.__fehlendeOriginaleAlt = false; }); await datei("zurueck"); await laufen(); return soll(/^✓ Deine Akte ist sicher/.test(satz) && l.ssd === 1, { satz, l, alt, nach }) && "grün, nur noch die unvollständige";
  });
  await step("Akte gerade nicht lesbar: die Ampel wird nicht grün, sondern sagt „konnte nicht geprüft werden“; wieder lesbar → grün", async () => {
    const register = (neu) => q.evaluate(async (neu) => { const h = await window.__vaultFixture.browserVault(), r = await (await h.getDirectoryHandle("Me_Myself_and_I_Familienakte").catch(() => h)).getDirectoryHandle("00_Register"), f = await r.getFileHandle("Familienakte_Register.json"), alt = await (await f.getFile()).text(), w = await f.createWritable(); await w.write(neu); await w.close(); window.dispatchEvent(new Event("familienakte:zweiter-ort")); return alt; }, neu);
    const vorher = await t2("[data-zweiter-ort-zustand]"), text = await register("{ kaputt"); await q.waitForFunction(() => /konnte nicht geprüft werden/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || "")); const satz = await t2("[data-zweiter-ort-zustand]"), stufe = await k2.getAttribute("data-ampel");
    await register(text); await q.waitForFunction(() => /^✓ Deine Akte ist sicher/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || "")); return soll(/^✓/.test(vorher) && stufe === "hinweis" && !/✓/.test(satz), { vorher, satz, stufe }) && satz;
  });
  // ---- Funde der Privaten Akte 25.12. ----
  const einst = (f, a) => q.evaluate(async ([f, a]) => { const db = await new Promise((j, n) => { const o = indexedDB.open(window.__lwDb); o.onsuccess = () => j(o.result); o.onerror = () => n(o.error); }); const tx = db.transaction("handles", "readwrite"), s = tx.objectStore("handles"); const z = await new Promise((j) => { const g = s.get("zweiter-ort-einstellung"); g.onsuccess = () => j(g.result); }); if (f === "wechsel") s.put({ ...z, ...a, letzte: null, letzteGelungen: null }, "zweiter-ort-einstellung"); await new Promise((j) => { tx.oncomplete = j; }); db.close(); return { kennung: z.kennung, letzte: z.letzte, gelungen: z.letzteGelungen, angelegt: z.angelegt, ort: z.ort, name: z.name }; }, [f, a]);
  await q.evaluate((n) => { window.__lwDb = n; }, "FamilienakteLaufwerk1");
  await step("Speicher während des Laufs gewechselt: das Ergebnis des alten Laufs steht nie am neuen, dort wird gleich selbst gesichert", async () => {
    await q.evaluate(() => { window.__langsam = 60; }); await sichern();
    // CI-Fund #491 (29.12.2026): hier kam nach dem Tipp 30 s lang kein Stand, ohne Hinweis warum. Scheitert es wieder, steht die Lage im Fehler.
    await q.waitForFunction(() => /^[1-9]\d* von/.test(document.querySelector("[data-sicherung-stand]")?.innerText || "")).catch(async (e) => {
      throw new Error(`${e.message.split("\n")[0]} · Lage ${JSON.stringify(await q.evaluate(() => { const b = document.querySelector("[data-zweiter-ort-jetzt]"); return { zustand: document.querySelector("[data-zweiter-ort-zustand]")?.textContent?.slice(0, 160), stand: document.querySelector("[data-sicherung-stand]")?.textContent, knopf: b && [b.textContent, b.disabled], zeilen: [...document.querySelectorAll(".global-activity-row")].map((z) => z.textContent.slice(0, 120)) }; }))}`); });
    const seit = new Date().toISOString(), davor = await einst("lesen"); await q.evaluate(() => { window.__ordner.trennen["Andere SSD"] = "N"; }); await einst("wechsel", { angelegt: seit, ort: "ORT:Andere SSD", name: "Andere SSD" }); await fertigGeworden(); const gleich = await einst("lesen"); await q.evaluate(() => { window.__langsam = 0; });
    if (gleich.gelungen && !(await marken("N")).some((m) => m.fertig && m.erstellt > seit)) return soll(false, { falschGruen: gleich });
    let z; for (let i = 0; i < 60; i++) { z = await einst("lesen"); if (z.gelungen) break; await q.waitForTimeout(500); } await fertigGeworden();
    const m = await marken("N"); await einst("wechsel", { angelegt: davor.angelegt, ort: davor.ort, name: davor.name }); return soll(z.gelungen?.ok && z.angelegt === seit && m.some((x) => x.fertig && x.erstellt > seit), { z, m }) && "erst leer, dann eigene Sicherung am neuen Speicher";
  });
  await step("Zwei Fenster: nur eines sichert, das andere sagt es", async () => {
    const zweites = await ctx.newPage(); await zweites.goto(app.base, { waitUntil: "networkidle" }); await ready(zweites); await footer(zweites, "Tresor & Backup"); await zweites.locator("[data-zweiter-ort-jetzt]").waitFor();
    await q.evaluate(() => { window.__langsam = 60; }); await sichern(); await q.waitForFunction(() => document.querySelector("[data-sicherung-stand]"));
    await zweites.locator("[data-zweiter-ort-jetzt]").click(); await zweites.waitForFunction(() => /Es läuft schon eine Sicherung/.test(document.body.innerText), null, { timeout: 15000 }); const geschrieben = await zweites.evaluate(() => [...window.__ordner.ordner].filter((o) => /Vollsicherung/.test(o)).length); await zweites.close();
    await q.evaluate(() => { window.__langsam = 0; }); await fertigGeworden(); return soll(geschrieben === 0, { geschrieben }) && "Es läuft schon eine Sicherung.";
  });
  await step("Anderes Gerät mit gleichem Passwort am selben Speicher: seine Sicherung bleibt, solange etwas nur dort steckt; steckt alles in der neuen, geht sie", async () => {
    const { kennung } = await einst("lesen"), O = "R|Familienakte_Backup/Familienakte_Vollsicherung_2026-12-20_08-00";
    const legen = (docs) => q.evaluate(([o, k, docs]) => { const S = window.__ordner, u = (x) => new TextEncoder().encode(JSON.stringify(x)); S.ordner.add(o); S.dateien.set(`${o}/Zweiter_Ort.json`, u({ format: "familienakte-zweiter-ort", kennung: k, ziel: "zweit", erstellt: "2026-12-20T07:00:00.000Z", appVersion: "x", verschluesselt: false, fertig: true, geraet: "anderes-geraet-1" })); S.dateien.set(`${o}/Familienakte_Register.json`, u({ documents: docs, records: [] })); }, [O, kennung, docs]);
    const da = () => q.evaluate((o) => window.__ordner.ordner.has(o), O), lauf = async () => { await sichern(); await q.waitForFunction(() => document.querySelector("[data-sicherung-stand]"), null, { timeout: 5000 }).catch(() => {}); await fertigGeworden(); };
    await legen([{ id: "DOC-X", checksum: "nur-dort", titel: "Erfundener Brief" }]); await lauf(); const bleibt = await da(); await legen([]); await lauf(); const weg = !(await da());
    return soll(bleibt && weg, { bleibt, weg }) && "bleibt mit Eigenem, geht ohne";
  });
  await step("Zugriff hängt ohne Antwort: die Frist beendet Schritt 1, die Kopie auf dem Gerät gelingt; Gegenprobe ohne Frist läuft endlos weiter", async () => {
    await q.evaluate(() => { globalThis.__ordnerFristMs = 700; window.__faellt = "haengt"; window.__nach = 5; window.__sofort = null; window.__ausfall = 0; }); await sichern();
    await q.waitForFunction(() => /war während der Sicherung nicht mehr erreichbar/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || "") && !document.querySelector("[data-sicherung-stand]"), null, { timeout: 60000 });
    const l = await lage(); if (!(l.geraet === 1 && !l.geraetHalb)) return soll(false, l);
    await q.evaluate(() => { globalThis.__ordnerFristMs = 600000; window.__nach = 5; }); await sichern(); await q.waitForTimeout(6000);
    const endlos = await q.locator("[data-sicherung-stand]").count(); return soll(endlos === 1, { endlos }) && "Frist greift; ohne sie steht die Sicherung nach 6 s noch";
  });
  await step("Zu wenig Platz: die Kopie auf dem Gerät entfällt mit ruhigem Satz, die letzte gute bleibt, die auf der SSD gelingt", async () => {
    const sicher = await q.evaluate(() => window.__ordnerSichern()); await q.reload({ waitUntil: "networkidle" }); await ready(q);
    await q.evaluate((d) => { window.__ordnerEinsetzen(d, "T77"); window.Capacitor.Plugins.FamilyFolders.speicherplatz = async () => ({ frei: 1.4e9, gesamt: 128e9 }); }, sicher); const vor = await lage(); await footer(q, "Tresor & Backup"); await k2.waitFor(); await sichern();
    await q.waitForFunction(() => /✓ Deine Akte ist sicher/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || "") && document.querySelector("[data-kopie-ausgelassen]"), null, { timeout: 120000 });
    const satz = await t2("[data-kopie-ausgelassen]"), l = await lage(), gv = vor.namen.filter((n) => n.startsWith("G|")), gn = l.namen.filter((n) => n.startsWith("G|"));
    return soll(/Kopie auf diesem Gerät ausgelassen: nur noch 1,4 GB frei/.test(satz) && gn.join() === gv.join() && l.ssd === 1 && !l.ssdHalb, { satz, l, gv }) && satz;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Sicherung: Stand und Datenträgernamen (2.28.144)"));
