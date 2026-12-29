// S11 „Sicherung“ (Klaus 07.12.2026; Vorbild Private Akte 0.9.39–0.9.41, `kopie.umziehen`, `letzteLesen`, `istBackupOrdner`):
// 1. „Anderen Speicher wählen“ wechselt nur den Ort – kein neues Passwort, kein neues Notfallblatt; Kennung, Kopf und Schlüssel bleiben,
//    gleich danach wird einmal gesichert und zurückgelesen.
// 2. Ein „nicht erreichbar“ aus einer älteren Fassung (ohne Marke) ist ein ruhiger Hinweis, nicht rot.
// 3. Kein Backup im Backup: ein Ordner, der selbst ein Backup ist, wird gleich nach der Wahl erklärt abgewiesen (vor jeder Passwortfrage).
// 2.28.151: „Andere SSD“ ist hier ein eigener, leerer Datenträger (vorher zeigte der gestellte Speicher bei jeder Wahl denselben Inhalt; dann gilt jetzt zu Recht die Sicherung, die dort schon liegt).
// Geprüft wird darum am neuen Datenträger selbst, dass sofort gesichert wird.
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, fail, summary, collectErrors } from "./_harness.mjs";

const tresorStub = `(() => {
  window.Capacitor.Plugins.FamilienakteTresor = {
    zustand: async () => ({ status: 'offen', id: 'erfundener-tresor-1', ort: 'SD/USB (3039-3234)/Family_Projekt_de', uebergaben: true }),
    sperren: async () => {}, entsperren: async () => ({ status: 'offen', id: 'erfundener-tresor-1' }),
  };
})();`;
const PW = "Speicher-Wechsel-2028";
const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  await context.addInitScript(() => { try { localStorage.setItem("probe-werkstand", "1"); } catch { /* ohne Speicher */ } });
  await context.addInitScript(capacitorStub + "\n" + ordnerStub("android") + "\n" + tresorStub);
  const page = await context.newPage(); page.setDefaultTimeout(15000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await footer(page, "Tresor & Backup");
  const karte = page.locator("[data-sicherung-karte]");
  const zustand = async () => (await karte.locator("[data-zweiter-ort-zustand]").innerText()).replace(/\s+/g, " ");
  const warteMeldung = (re) => page.waitForFunction((q) => new RegExp(q).test(document.body.innerText), re.source, { timeout: 60000 });
  const einstellungLesen = () => page.evaluate(async () => {
    const d = await new Promise((ok, nein) => { const r = indexedDB.open("FamilienakteLaufwerk1"); r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); });
    const z = await new Promise((ok) => { const r = d.transaction("handles").objectStore("handles").get("zweiter-ort-einstellung"); r.onsuccess = () => ok(r.result || null); });
    d.close(); return z;
  });
  const einstellung = (aendern) => page.evaluate(async (quelle) => {
    const d = await new Promise((ok, nein) => { const r = indexedDB.open("FamilienakteLaufwerk1"); r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); });
    const z = await new Promise((ok) => { const r = d.transaction("handles").objectStore("handles").get("zweiter-ort-einstellung"); r.onsuccess = () => ok(r.result); });
    const neu = new Function("z", `${quelle}; return z;`)(z);
    await new Promise((ok) => { const r = d.transaction("handles", "readwrite").objectStore("handles").put(neu, "zweiter-ort-einstellung"); r.onsuccess = () => ok(); });
    d.close(); window.dispatchEvent(new Event("familienakte:zweiter-ort"));
  }, aendern);
  const passwortDa = () => page.locator("[data-zweiter-ort-passwort]").count();

  await step("Kein Backup im Backup (erste Wahl): ein Ordner „Familienakte_Vollsicherung_…“ wird gleich abgewiesen – keine Passwortfrage, nichts eingerichtet, Satz an der Karte", async () => {
    await karte.waitFor();
    await page.evaluate(() => { window.__ordner.naechsterName = "Familienakte_Vollsicherung_2026-12-03T10-00-00Z_verschluesselt"; window.__ordner.naechsterOrt = null; });
    await karte.locator("[data-zweiter-ort-waehlen]").click();
    await karte.locator("[data-sicherung-beheben]").waitFor();
    const satz = await karte.locator("[data-sicherung-beheben]").innerText();
    return soll(/selbst ein Backup/.test(satz) && /Speicher wählen, auf dem es liegt/.test(satz) && await passwortDa() === 0 && !(await einstellungLesen()) && /Noch kein Speicher/.test(await zustand()), { satz, z: await zustand() });
  });
  await step("Einrichten auf „Extreme SSD“: Passwort → Notfallblatt → erste Sicherung, Ampel grün", async () => {
    await page.evaluate(() => { window.__ordner.naechsterName = "Extreme SSD"; });
    await karte.locator("[data-zweiter-ort-waehlen]").click();
    const d = page.locator("[data-zweiter-ort-passwort]"); await d.waitFor();
    await d.locator("[data-passwort]").fill(PW); await d.locator("[data-passwort-wieder]").fill(PW); await d.locator("[data-zweiter-ort-pw-los]").click();
    const blatt = page.locator("[data-notfallblatt]"); await blatt.waitFor({ timeout: 30000 });
    await warteMeldung(/✓ gesichert \d\d:\d\d, \d+ Dateien geprüft/);
    await blatt.locator("[data-notfall-bestaetigung] input").check(); await blatt.locator("[data-notfall-fertig]").click(); await blatt.waitFor({ state: "detached" });
    await page.waitForFunction(() => document.querySelector("[data-sicherung-karte]")?.getAttribute("data-ampel") === "gut");
    return true;
  });
  const vorher = await einstellungLesen();
  await step("Kein Backup im Backup (Anderen Speicher wählen): ein Ordner mit „Zweiter_Ort.json“ darin wird abgewiesen; der bisherige Speicher bleibt", async () => {
    await page.evaluate(() => { window.__ordner.naechsterName = "Alter Stick"; window.__ordner.dateien.set("R|Zweiter_Ort.json", new TextEncoder().encode("{}")); });
    await karte.locator("[data-zweiter-ort-anderer]").click();
    await page.waitForFunction(() => /selbst ein Backup/.test(document.querySelector("[data-sicherung-beheben]")?.textContent || ""));
    await page.evaluate(() => window.__ordner.dateien.delete("R|Zweiter_Ort.json"));
    const z = await einstellungLesen();
    return soll(z.name === "Extreme SSD" && z.kennung === vorher.kennung && await passwortDa() === 0, { name: z.name, pw: await passwortDa() });
  });
  await step("„Anderen Speicher wählen“: nur der Ort wechselt – kein Passwort, kein neues Notfallblatt; Kennung, Kopf und Schlüssel bleiben; gleich gesichert und grün", async () => {
    const gesichertVorher = vorher.letzteGelungen?.ordner;
    await page.evaluate(() => { window.__ordner.trennen["Andere SSD"] = "N"; window.__ordner.naechsterName = "Andere SSD"; });
    await karte.locator("[data-zweiter-ort-anderer]").click();
    await warteMeldung(/mit deinem bisherigen Passwort und Notfallblatt/);
    await page.waitForFunction(() => /Andere SSD/.test(document.querySelector("[data-sicherung-wohin]")?.textContent || "") && document.querySelector("[data-sicherung-karte]")?.getAttribute("data-ampel") === "gut", null, { timeout: 60000 });
    await warteMeldung(/✓ gesichert \d\d:\d\d, \d+ Dateien geprüft – „Andere SSD › Familienakte_Backup“/);
    const z = await einstellungLesen();
    const blatt = await page.locator("[data-notfallblatt]").count();
    const neueSicherung = await page.evaluate((o) => Boolean(o) && window.__ordner.ordner.has(`N|Familienakte_Backup/${o}`) && [...window.__ordner.dateien.keys()].filter((k) => k.startsWith(`N|Familienakte_Backup/${o}/Dateien/`)).length > 5, z.letzteGelungen?.ordner || "");
    return soll(z.name === "Andere SSD" && z.kennung === vorher.kennung && JSON.stringify(z.kopf) === JSON.stringify(vorher.kopf) && z.schluessel === vorher.schluessel && z.verschluesselt && z.fest
      && await passwortDa() === 0 && blatt === 0 && neueSicherung && z.letzteGelungen?.ok && Date.parse(z.letzteGelungen.zeit) > Date.parse(vorher.letzteGelungen.zeit), { name: z.name, gleicheKennung: z.kennung === vorher.kennung, pw: await passwortDa(), blatt, neueSicherung, gesichertVorher, z: await zustand() });
  });
  await step("Alter Fehlschlag „nicht erreichbar“ ohne Marke (Fassung vor 2.28.102): ruhiger Hinweis statt Rot, „Beheben“-Rot bleibt aus", async () => {
    await einstellung("z.letzte = { zeit: new Date().toISOString(), ordner: '', ok: false, fingerabdruck: 'alt', grund: '„Andere SSD“ ist gerade nicht erreichbar (Stick, SD-Karte oder Netz nicht da, oder die Freigabe fehlt). Die Sicherung auf dem Gerät läuft trotzdem.' }; delete z.letzte.nichtErreichbar;");
    await page.waitForFunction(() => /nicht eingesteckt/.test(document.querySelector("[data-zweiter-ort-zustand]")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
    const ampel = await karte.getAttribute("data-ampel");
    return soll(ampel === "hinweis" && /„Andere SSD“ nicht eingesteckt – sichert beim nächsten Einstecken/.test(await zustand()), { ampel, z: await zustand() });
  });
  await step("Gegenprobe: ein echter Fehler (kam nicht unverändert an) bleibt rot", async () => {
    await einstellung("z.letzte = { ...z.letzte, grund: 'Größe 0 statt 120 Bytes (kam beim Zurücklesen nicht unverändert an)' };");
    await page.waitForFunction(() => document.querySelector("[data-sicherung-karte]")?.getAttribute("data-ampel") === "rot", null, { timeout: 15000 }).catch(() => {});
    return soll(await karte.getAttribute("data-ampel") === "rot", await zustand());
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (e) { fail("Ablauf", e); } finally { await browser.close(); await app.stop(); }
process.exit(summary());
