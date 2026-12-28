// 2.28.145 Punkt 3 (HS-NEU 26.12.2026): Sicherung und Übergabe laufen bei dunklem Bildschirm weiter (gemeinsamer Baustein der Pro-Apps, hier mit gestellter Hülle).
// Geprüft wird der Anschluss: der Dienst steht vor der ersten Datei, geht danach aus – auch wenn der Datenträger wegfällt –, und „Anhalten“ in der Mitteilung hält wirklich an:
// die angefangene Sicherung zählt nicht, die alte bleibt. Was der Dienst am Gerät bewirkt, hat Private Brain Pro im Emulator gemessen (NativeHintergrundTest), nicht diese Probe.
// GEGEN=1: alter Stand (__hintergrundAlt) – ohne Dienst, muss rot werden. Alle Daten erfunden.
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, fail, summary, collectErrors } from "./_harness.mjs";

const hintergrundStub = `(() => { const D = window.__dienst = { log: [], hoerer: [] };
  window.Capacitor.Plugins.ProHintergrund = { aufraeumen: async () => {}, addListener: (n, f) => { D.hoerer.push(f); return { remove() {} }; }, beginnen: async (a) => { D.log.push({ an: a.id, titel: a.titel, dateien: window.__ordner.dateien.size }); return { geschuetzt: true }; },
    stand: async (a) => { D.log.push({ stand: a.text, i: a.i, n: a.n }); }, ende: async (a) => { D.log.push({ aus: a.id, dateien: window.__ordner.dateien.size }); }, erlauben: async () => ({ mitteilung: true }) };
  D.offen = () => D.log.filter((x) => x.an && !D.log.some((y) => y.aus === x.an)).length; D.anhalten = () => { for (const x of D.log.filter((y) => y.an)) for (const f of D.hoerer) f({ id: x.an, grund: "mitteilung" }); }; })();`;
const app = await startApp(); const browser = await launchBrowser(); const PW = "Zweiter-Ort-2028";
try {
  const context = await browser.newContext(DESKTOP); await context.addInitScript(capacitorStub + "\n" + ordnerStub("android") + "\n" + hintergrundStub); if (process.env.GEGEN) await context.addInitScript(() => { window.__hintergrundAlt = true; });
  const page = await context.newPage(); page.setDefaultTimeout(20000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await footer(page, "Tresor & Backup");
  const karte = page.locator("[data-zweiter-ort]"), zustand = karte.locator("[data-zweiter-ort-zustand]"), leeren = () => page.evaluate(() => { window.__dienst.log.length = 0; }), dienst = () => page.evaluate(() => ({ log: window.__dienst.log, offen: window.__dienst.offen() }));
  const eigene = () => page.evaluate(() => { const S = window.__ordner; return [...S.ordner].filter((o) => /^R\|Familienakte_Backup\/Familienakte_Vollsicherung_[^/]+$/.test(o)).map((o) => ({ name: o, fertig: JSON.parse(new TextDecoder().decode(S.dateien.get(`${o}/Zweiter_Ort.json`))).fertig })); });
  const jetzt = async () => { await karte.locator("[data-zweiter-ort-jetzt]").click(); await page.waitForFunction(() => document.querySelector("[data-zweiter-ort-jetzt]")?.hasAttribute("disabled"), null, { timeout: 5000 }).catch(() => {}); await page.waitForFunction(() => { const k = document.querySelector("[data-zweiter-ort-jetzt]"); return k && !k.hasAttribute("disabled"); }, null, { timeout: 90000 }); await page.waitForTimeout(300); };
  await step("Sichern: EIN Dienst „Familienakte sichert“ steht vor der ersten Datei, zeigt den Stand und geht nach der letzten aus", async () => {
    await page.evaluate(() => { window.__ordner.naechsterName = "SSD"; }); await karte.locator("[data-zweiter-ort-waehlen]").click();
    const d = page.locator("[data-zweiter-ort-passwort]"); await d.waitFor(); await d.locator("[data-passwort]").fill(PW); await d.locator("[data-passwort-wieder]").fill(PW); await d.locator("[data-zweiter-ort-pw-los]").click();
    const blatt = page.locator("[data-notfallblatt]"); await blatt.locator("[data-notfall-bestaetigung] input").check({ timeout: 60000 }); await blatt.locator("[data-notfall-fertig]").click(); await page.waitForFunction(() => /✓ Deine Akte ist sicher|✓ gesichert/.test(document.body.innerText), null, { timeout: 60000 }); await page.waitForTimeout(500);
    const s = await dienst(), an = s.log.filter((x) => x.an);
    return soll(an.length === 1 && an[0].titel === "Familienakte sichert" && s.offen === 0 && s.log.at(-1).aus && s.log.at(-1).dateien > an[0].dateien + 20 && s.log.some((x) => x.stand && x.n === 100), s) && `${s.log.filter((x) => x.stand).length} Stände, aus nach ${s.log.at(-1).dateien - an[0].dateien} Dateien`;
  });
  await step("„Anhalten“ in der Mitteilung: hält zwischen zwei Dateien an, die angefangene zählt nicht, die alte bleibt; die Karte bietet „Jetzt sichern“", async () => {
    const vorher = await eigene(); await leeren();
    await page.evaluate(() => { const P = window.Capacitor.Plugins.FamilyFolders, echt = P.dateiFertig; let n = 0; P.dateiFertig = async (a) => { const r = await echt(a); if (++n === 6) { window.__dienst.anhalten(); P.dateiFertig = echt; } return r; }; });
    await jetzt(); const s = await dienst(), e = await eigene(), satz = await zustand.innerText();
    return soll(s.offen === 0 && e.length === 2 && e.filter((x) => x.fertig).map((x) => x.name).join() === vorher.map((x) => x.name).join() && /von dir angehalten.*Jetzt sichern/.test(satz) && await karte.getAttribute("data-ampel") === "hinweis", { s, e, satz }) && satz;
  });
  await step("Einlesen danach: die angehaltene wird übergangen, geprüft wird die alte – mit eigenem Dienst, der endet", async () => {
    await leeren(); await page.evaluate(() => { window.__ordner.festerToken = "R"; }); await page.locator("[data-sicherung-einlesen-knopf]").click(); await page.locator('.page-dialog button[type="submit"]').click();
    const pw = page.locator("[data-sicherung-passwort-dialog]"); await pw.waitFor(); const stand = await pw.locator("[data-sicherung-stand]").innerText(); await pw.locator("[data-zugang-wert]").fill(PW); await pw.locator("[data-zugang-los]").click();
    const dialog = page.locator("[data-sicherung-einlesen]"); await dialog.waitFor({ timeout: 60000 }); await dialog.locator("button", { hasText: /Schließen|Abbrechen/ }).last().click(); await page.waitForTimeout(300); const s = await dienst();
    return soll(/1 unvollständige übergangen/.test(stand) && s.log.some((x) => x.titel === "Sicherung wird geprüft") && s.offen === 0, { stand, s }) && stand;
  });
  await step("Der Datenträger fällt mitten im Sichern weg: der Dienst geht aus, die Meldung steht da", async () => {
    await leeren(); await page.evaluate(() => { const P = window.Capacitor.Plugins.FamilyFolders, echt = P.dateiFertig, beginn = P.dateiBeginn; let n = 0; P.dateiFertig = async (a) => { const r = await echt(a); if (++n === 4) { window.__ordner.angesteckt = false; P.dateiFertig = echt; } return r; };
      P.dateiBeginn = async (a) => { if (!window.__ordner.angesteckt) throw Object.assign(new Error("weg"), { code: "FA_ORDNER_NICHT_ERREICHBAR" }); return beginn(a); }; });
    await jetzt(); await page.evaluate(() => { window.__ordner.angesteckt = true; }); const s = await dienst(), satz = await zustand.innerText();
    return soll(s.log.some((x) => x.an) && s.offen === 0 && /nicht mehr erreichbar|nicht gelungen|nicht eingesteckt/.test(satz), { s, satz }) && satz;
  });
  await step("Nächstes „Jetzt sichern“: wieder heil, die halbfertigen sind weg", async () => { await leeren(); await jetzt(); const e = await eigene(), s = await dienst(); return soll(e.length === 1 && e[0].fertig && s.offen === 0 && s.log.some((x) => x.an), { e, s }); });
  await step("Übergabe aus dem Organizer: EIN Dienst von der ersten Datei bis zum letzten Brief, danach aus", async () => {
    await leeren(); await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click(); await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
    const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url())); await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
    await fr.evaluate(() => { window.__briefe = []; addEventListener("do-rahmen-brief", (e) => window.__briefe.push(e.detail)); const dateien = [], eintraege = []; for (let i = 1; i <= 5; i++) { const f = new File([`Erfundener Brief ${i} der Muster Werke GmbH`], `Brief-${i}.txt`, { type: "text/plain", lastModified: 1 }); dateien.push({ pfad: f.name, datei: f, text: `Erfundener Brief ${i}` });
      eintraege.push({ pfad: f.name, name: f.name, groesse: f.size, pruefstand: "frei", sicherheit: { kategorie: "von dir" }, gruende: {}, kategorie: "Verträge", schriftstueck: "Brief", absender: "Muster Werke GmbH", datum: `2026-11-0${i}`, dringlichkeit: "keine", nummern: [], kurzfassung: "", paperless: { tags: [] } }); }
      return window.DO_RAHMEN.uebergeben({ ordner: "Scans", index: JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-20T08:00:00.000Z", dateien: eintraege, lernregeln: [], verlauf: [] }), dateien, fehlen: [] }); });
    await fr.waitForFunction(() => window.__briefe.length >= 5, null, { timeout: 60000 }); await page.waitForTimeout(800); const s = await dienst(), an = s.log.filter((x) => x.titel === "Aus dem Organizer übernehmen"), aus = s.log.findIndex((x) => x.aus === an[0]?.an), staende = s.log.filter((x) => x.stand);
    return soll(an.length === 1 && aus > 0 && s.offen === 0 && staende.length > 0, s) && staende.map((x) => x.stand).slice(-1)[0];
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e); });
} catch (e) { fail("Abbruch", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Dunkler Bildschirm: Sicherung und Übergabe (2.28.145)"));
