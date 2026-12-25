// 2.28.115 Block H (Klaus 10.12.2026, Tablet, SSD-Ordner „Backup FamAkte“): während der ersten Sicherung zeigte die Karte zugleich
// „Deine Akte ist sicher“, „‚Backup FamAkte‘ gewählt – noch keine Sicherung dort“ und „auf dem Gerät nicht gelungen“. Soll: während der
// Sicherung nur „Sicherung läuft …“; „Deine Akte ist sicher“ erst mit einer Sicherung am gewählten Ort; fehlender Zugriff beim Namen;
// „Pro-Tresor gesperrt – zuerst entsperren“ kurz, Sprung zum Knopf (hervorgehoben), verschwindet nach dem Entsperren. Erfundene Akte.
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, fail, summary, collectErrors } from "./_harness.mjs";

const tresorStub = `(() => {
  const T = window.__tresor = { status: 'offen', id: 'erfundener-tresor-1' };
  window.Capacitor.Plugins.FamilienakteTresor = {
    zustand: async () => ({ status: T.status, id: T.id, ort: 'SD/USB (3039-3234)/Family_Projekt_de', uebergaben: true }),
    sperren: async () => { T.status = 'gesperrt'; }, entsperren: async () => { T.status = 'offen'; return { status: 'offen', id: T.id }; },
  };
})();`;
const PW = "Backup-FamAkte-2028";
const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  await context.addInitScript(() => { try { localStorage.setItem("probe-werkstand", "1"); } catch { /* */ } });
  await context.addInitScript(capacitorStub + "\n" + ordnerStub("android") + "\n" + tresorStub);
  const page = await context.newPage(); page.setDefaultTimeout(30000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await footer(page, "Tresor & Backup");
  const karte = page.locator("[data-sicherung-karte]"); await karte.waitFor();
  const titel = () => karte.locator("[data-sicherung-titel]").innerText();
  const zustand = async () => (await karte.locator("[data-zweiter-ort-zustand]").innerText()).replace(/\s+/g, " ");
  const einstellung = (aendern) => page.evaluate(async (quelle) => {
    const d = await new Promise((ok, nein) => { const r = indexedDB.open("FamilienakteLaufwerk1"); r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); });
    const z = await new Promise((ok) => { const r = d.transaction("handles").objectStore("handles").get("zweiter-ort-einstellung"); r.onsuccess = () => ok(r.result); });
    const neu = new Function("z", `${quelle}; return z;`)(z);
    await new Promise((ok) => { const r = d.transaction("handles", "readwrite").objectStore("handles").put(neu, "zweiter-ort-einstellung"); r.onsuccess = () => ok(); });
    d.close(); window.dispatchEvent(new Event("familienakte:zweiter-ort"));
  }, aendern);
  /** Jede Änderung der Karte mitschreiben (um Widersprüche während der Sicherung zu sehen). */
  const mitschreiben = () => page.evaluate(() => { const k = document.querySelector("[data-sicherung-karte]"); window.__kartenStaende = [k.innerText];
    window.__kartenBeob?.disconnect(); window.__kartenBeob = new MutationObserver(() => window.__kartenStaende.push(k.innerText)); window.__kartenBeob.observe(k, { subtree: true, childList: true, characterData: true }); });

  await step("Speicher „Backup FamAkte“ (anderer Datenträger) einrichten → erste Sicherung; danach „Deine Akte ist sicher – gesichert heute“", async () => {
    await page.evaluate(() => { window.__ordner.naechsterName = "Backup FamAkte"; window.__ordner.naechsterOrt = null; /* anderer Datenträger wie in sicherung-einfach */ });
    const vorher = await titel();
    await karte.locator("[data-zweiter-ort-waehlen]").click();
    const d = page.locator("[data-zweiter-ort-passwort]"); await d.waitFor();
    await d.locator("[data-passwort]").fill(PW); await d.locator("[data-passwort-wieder]").fill(PW);
    await mitschreiben();
    await d.locator("[data-zweiter-ort-pw-los]").click();
    const blatt = page.locator("[data-notfallblatt]"); await blatt.waitFor({ timeout: 30000 });
    await page.waitForFunction(() => /✓ gesichert \d\d:\d\d, \d+ Dateien geprüft/.test(document.body.innerText), null, { timeout: 120000 }).catch(async (e) => { throw new Error(`${e.message} · Karte: ${(await karte.innerText()).replace(/\s+/g, " ").slice(0, 300)} · Seite: ${(await page.locator("body").innerText()).replace(/\s+/g, " ").match(/.{0,200}(Sicherung|Fehl|Zugriff).{0,200}/)?.[0] || "-"}`); });
    await blatt.locator("[data-notfall-bestaetigung] input").check(); await blatt.locator("[data-notfall-fertig]").click(); await blatt.waitFor({ state: "detached" });
    await page.waitForFunction(() => /gesichert heute/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || ""), null, { timeout: 120000 }).catch(async (e) => { throw new Error(`${e.message} · Karte: ${(await karte.innerText()).replace(/\s+/g, " ").slice(0, 400)} · Meldung: ${(await page.locator("[role=status], .activity-line").allInnerTexts()).join(" | ").slice(0, 300)}`); });
    return soll(vorher !== "Deine Akte ist sicher" && await titel() === "Deine Akte ist sicher", { vorher, nachher: await titel(), z: await zustand() }) && `${vorher} → ${await titel()}: ${await zustand()}`;
  });
  await step("Während der Sicherung: nur „Sicherung läuft …“ – nie zugleich „sicher“, „noch keine Sicherung“ oder „nicht gelungen“", async () => {
    const s = await page.evaluate(() => window.__kartenStaende);
    const laufend = s.filter((t) => /Sicherung läuft/.test(t));
    const wider = laufend.filter((t) => /Deine Akte ist sicher|noch keine Sicherung|nicht gelungen/.test(t));
    return soll(laufend.length > 0 && !wider.length, { laufend: laufend.length, wider: wider.slice(0, 2) }) && `${laufend.length} Stände „läuft“, 0 widersprüchlich`;
  });
  await step("Fehlender Zugriff (erster Versuch vor „Zulassen“): „Zugriff auf „Backup FamAkte“ fehlt – bitte zulassen.“, Titel nicht „sicher“", async () => {
    await einstellung("z.letzte = { ...(z.letzte||{}), zeit: new Date().toISOString(), ok: false, grund: 'NotAllowedError: Zugriff verweigert' }; z.letzteGelungen = null;");
    await page.waitForFunction(() => /Zugriff auf/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || ""));
    return soll(await zustand() === "Zugriff auf „Backup FamAkte › Familienakte_Backup“ fehlt – bitte zulassen." && await titel() === "Sicherung", { z: await zustand(), t: await titel() }) && await zustand();
  });
  await step("„Jetzt sichern“ (Zugriff da) → wieder „Deine Akte ist sicher“", async () => {
    await mitschreiben(); await karte.locator("[data-zweiter-ort-jetzt]").click();
    await page.waitForFunction(() => /gesichert heute/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || ""), null, { timeout: 120000 });
    const s = await page.evaluate(() => window.__kartenStaende); const wider = s.filter((t) => /Sicherung läuft/.test(t) && /Zugriff auf|Deine Akte ist sicher/.test(t));
    return soll(await titel() === "Deine Akte ist sicher" && !wider.length, { t: await titel(), wider }) && await zustand();
  });
  await step("Pro-Tresor gesperrt: kurzer Satz, Seite springt zu „Pro-Tresor entsperren“ und hebt ihn hervor; nach dem Entsperren ist der Satz weg", async () => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.evaluate(() => { window.__tresor.status = "gesperrt"; });
    await karte.locator("[data-sicherung-tresor-zu]").waitFor({ timeout: 10000 });
    const satz = await karte.locator("[data-sicherung-tresor-zu]").innerText();
    const k = page.locator("[data-pro-tresor-entsperren]"); await page.waitForFunction(() => document.querySelector("[data-pro-tresor-entsperren]")?.classList.contains("zurueck-hier"), null, { timeout: 5000 });
    const imBild = await k.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
    await page.evaluate(() => { window.__tresor.status = "offen"; });
    await karte.locator("[data-sicherung-tresor-zu]").waitFor({ state: "detached", timeout: 10000 });
    return soll(satz === "Pro-Tresor gesperrt – zuerst entsperren." && imBild, { satz, imBild }) && `${satz} · Knopf im Bild, hervorgehoben · weg nach Entsperren`;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Tresor & Backup: keine Widersprüche"));
