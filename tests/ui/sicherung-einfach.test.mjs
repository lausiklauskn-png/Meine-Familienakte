// Sicherung einfach (Klaus 04.12.2026, Brief „Tresor & Backup einfach“): eine Karte „Deine Akte ist sicher“ mit Ampel, zwei Orten und zwei
// Knöpfen; Speicher nicht eingesteckt = ruhiger Hinweis; gleicher Datenträger wird abgewiesen; jede rote Meldung hat „Beheben“ und landet
// auf dem nächsten Knopf; ein Gerät → kein „Synchron“; Bedeutungssuche, Spracherkennung, Maske, Pro-Apps stehen unter „Einstellungen“.
// Läuft im Werkstand („probe-werkstand“): „Mehr Möglichkeiten“ ist zu.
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
const PW = "Sicherung-Einfach-2028";
const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  await context.addInitScript(() => { try { localStorage.setItem("probe-werkstand", "1"); if (!sessionStorage.getItem("probe-mehr")) { localStorage.setItem("familienakte-mehr-moeglichkeiten-v1", "zu"); sessionStorage.setItem("probe-mehr", "1"); } } catch { /* ohne Speicher */ } });
  await context.addInitScript(capacitorStub + "\n" + ordnerStub("android") + "\n" + tresorStub);
  const page = await context.newPage(); page.setDefaultTimeout(15000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await footer(page, "Tresor & Backup");
  const karte = page.locator("[data-sicherung-karte]");
  const mehr = page.locator("[data-mehr-moeglichkeiten]");
  const mehrAuf = (auf) => mehr.evaluate((d, a) => { if (d.open !== a) d.querySelector("summary").click(); }, auf);
  const zustand = async () => (await karte.locator("[data-zweiter-ort-zustand]").innerText()).replace(/\s+/g, " ");
  const warteMeldung = (re) => page.waitForFunction((q) => new RegExp(q).test(document.body.innerText), re.source, { timeout: 60000 });
  /** Gemerkte Einrichtung ändern (z. B. „letzte gelungene Sicherung vor 8 Tagen“) und die Karte neu lesen lassen. */
  const einstellung = (aendern) => page.evaluate(async (quelle) => {
    const d = await new Promise((ok, nein) => { const r = indexedDB.open("FamilienakteLaufwerk1"); r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); });
    const z = await new Promise((ok) => { const r = d.transaction("handles").objectStore("handles").get("zweiter-ort-einstellung"); r.onsuccess = () => ok(r.result); });
    const neu = new Function("z", `${quelle}; return z;`)(z);
    await new Promise((ok) => { const r = d.transaction("handles", "readwrite").objectStore("handles").put(neu, "zweiter-ort-einstellung"); r.onsuccess = () => ok(); });
    d.close(); window.dispatchEvent(new Event("familienakte:zweiter-ort"));
  }, aendern);

  await step("Hauptkarte: nur Ampel-Satz, „Hier arbeitest du“ (Speicher des Pro-Tresors), „Hierhin wird gesichert“ und EIN Knopf „Speicher wählen“", async () => {
    await karte.waitFor();
    await page.waitForFunction(() => /3039-3234/.test(document.querySelector("[data-sicherung-hier]")?.textContent || ""));
    const hier = (await karte.locator("[data-sicherung-hier]").innerText()).replace(/\s+/g, " ");
    const wohin = (await karte.locator("[data-sicherung-wohin]").innerText()).replace(/\s+/g, " ");
    const knoepfe = await karte.locator("button.button").allInnerTexts();
    const wahlen = await karte.locator("[data-wahl]").count();
    return soll(/Hier arbeitest du USB-Speicher \(3039-3234\) › Family_Projekt_de/.test(hier) && /noch nicht gewählt/.test(wohin) && knoepfe.length === 1 && /Speicher wählen/.test(knoepfe[0]) && wahlen === 0 && /Noch kein Speicher/.test(await zustand()), { hier, wohin, knoepfe, wahlen });
  });
  await step("„Mehr Möglichkeiten“ ist ab Werk zu; darin Zurückholen/Testen, Export, Tresor prüfen, Arbeitsplatz – nichts fällt weg", async () => {
    const zu = !(await mehr.evaluate((d) => d.open));
    const versteckt = !(await mehr.locator("[data-sicherung-einlesen-knopf]").isVisible());
    await mehrAuf(true);
    const t = (await mehr.innerText()).replace(/\s+/g, " ");
    const da = ["Sicherung einlesen", "Wiederherstellung testen", "Familienakte exportieren", "Tresor prüfen", "Arbeitsplatz (Pro-Tresor)", "Anderen Pro-Tresor wählen …", "Feste Regeln"].filter((w) => !t.includes(w));
    await mehrAuf(false);
    return soll(zu && versteckt && da.length === 0, { zu, versteckt, fehlt: da });
  });
  await step("Nicht mehr auf dieser Seite: Bedeutungssuche, Spracherkennung, Maske, Pro-Apps – sie stehen unter „Einstellungen“", async () => {
    const hier = await page.locator("[data-spracherkennung], [data-maske-profile], [data-pro-tresor-proapps]").count();
    await footer(page, "Einstellungen");
    await page.locator("[data-spracherkennung]").waitFor();
    const t = (await page.locator("main").innerText()).replace(/\s+/g, " ");
    const fehlt = ["Spracherkennung", "Pro-Apps", "Zusammenarbeit mit Pro-Apps"].filter((w) => !t.includes(w));
    await footer(page, "Tresor & Backup"); await karte.waitFor();
    return soll(hier === 0 && fehlt.length === 0, { hier, fehlt });
  });
  await step("Gleicher Datenträger wie die Akte (SD-Karte 3039-3234) wird abgewiesen – nichts eingerichtet, Satz an der Karte", async () => {
    await page.evaluate(() => { window.__ordner.naechsterName = "Sicherung"; window.__ordner.naechsterOrt = "content://com.android.externalstorage.documents/tree/3039-3234%3ASicherung"; });
    await karte.locator("[data-zweiter-ort-waehlen]").click();
    const d = page.locator("[data-zweiter-ort-passwort]"); await d.waitFor();
    await d.locator("[data-passwort]").fill(PW); await d.locator("[data-passwort-wieder]").fill(PW); await d.locator("[data-zweiter-ort-pw-los]").click();
    await karte.locator("[data-sicherung-beheben]").waitFor();
    const satz = await karte.locator("[data-sicherung-beheben]").innerText();
    return soll(/derselbe Speicher wie deine Akte/.test(satz) && /Noch kein Speicher/.test(await zustand()) && await karte.locator("[data-zweiter-ort-waehlen]").count() === 1, { satz, z: await zustand() });
  });
  await step("Anderer Datenträger: Passwort → Notfallblatt → erste Sicherung; Ampel grün „Deine Akte ist sicher – gesichert heute …“, zwei Knöpfe", async () => {
    await page.evaluate(() => { window.__ordner.naechsterName = "Extreme SSD"; window.__ordner.naechsterOrt = null; });
    await karte.locator("[data-zweiter-ort-waehlen]").click();
    const d = page.locator("[data-zweiter-ort-passwort]"); await d.waitFor();
    await d.locator("[data-passwort]").fill(PW); await d.locator("[data-passwort-wieder]").fill(PW); await d.locator("[data-zweiter-ort-pw-los]").click();
    const blatt = page.locator("[data-notfallblatt]"); await blatt.waitFor({ timeout: 30000 });
    await warteMeldung(/✓ gesichert \d\d:\d\d, \d+ Dateien geprüft/);
    await blatt.locator("[data-notfall-bestaetigung] input").check(); await blatt.locator("[data-notfall-fertig]").click(); await blatt.waitFor({ state: "detached" });
    await page.waitForFunction(() => document.querySelector("[data-sicherung-karte]")?.getAttribute("data-ampel") === "gut");
    const knoepfe = (await karte.locator("button.button").allInnerTexts()).map((x) => x.trim());
    const wohin = (await karte.locator("[data-sicherung-wohin]").innerText()).replace(/\s+/g, " ");
    const imOrdner = await page.evaluate(() => [...window.__ordner.ordner].some((o) => /^R\|Familienakte_Backup\/Familienakte_Vollsicherung_.*_verschluesselt$/.test(o)));
    return soll(/✓ Deine Akte ist sicher – gesichert heute/.test(await zustand()) && knoepfe.join("|") === "Jetzt sichern|Anderen Speicher wählen" && /Extreme SSD › Familienakte_Backup · verschlüsselt/.test(wohin) && imOrdner, { z: await zustand(), knoepfe, wohin, imOrdner });
  });
  await step("Ein Gerät: unter „Mehr Möglichkeiten“ steht „Lesbar statt verschlüsselt“, aber kein „Synchron halten“", async () => {
    await mehrAuf(true);
    const art = await mehr.locator('[data-block="art"]').count(), modus = await mehr.locator('[data-block="modus"]').count();
    await mehrAuf(false);
    return soll(art === 1 && modus === 0, { art, modus });
  });
  const jetzt = async () => { await karte.locator("[data-zweiter-ort-jetzt]").click(); await page.waitForFunction(() => document.querySelector("[data-zweiter-ort-jetzt]")?.hasAttribute("disabled"), null, { timeout: 5000 }).catch(() => {}); await page.waitForFunction(() => !document.querySelector("[data-zweiter-ort-jetzt]")?.hasAttribute("disabled"), null, { timeout: 60000 }); await page.waitForTimeout(300); };
  await step("SSD steckt nicht: ruhiger Hinweis „nicht eingesteckt – sichert beim nächsten Einstecken. Auf dem Gerät ist gesichert“, Karte nicht rot", async () => {
    await page.evaluate(() => { window.__ordner.angesteckt = false; });
    await jetzt();
    const ampel = await karte.getAttribute("data-ampel"); const z = await zustand();
    return soll(ampel === "hinweis" && /„Extreme SSD“ nicht eingesteckt – sichert beim nächsten Einstecken\. Auf dem Gerät ist gesichert \(heute/.test(z), { ampel, z });
  });
  await step("Länger als 7 Tage keine Sicherung außerhalb: Karte rot „seit 8 Tagen nicht gelungen“", async () => {
    await einstellung("const t = new Date(Date.now() - 8 * 864e5).toISOString(); z.letzteGelungen = { ...z.letzteGelungen, zeit: t }; z.angelegt = t;");
    await page.waitForFunction(() => document.querySelector("[data-sicherung-karte]")?.getAttribute("data-ampel") === "rot");
    return soll(/Sicherung auf „Extreme SSD › Familienakte_Backup“ ist seit 8 Tagen nicht gelungen/.test(await zustand()), await zustand());
  });
  await step("„Jetzt sichern“ ohne SSD: oben EINE rote Meldung mit „Beheben“ (kein „Ordner neu wählen“)", async () => {
    await jetzt(); await jetzt();
    const zeilen = page.locator(".global-activity-row.activity-error", { hasText: "Extreme SSD" });
    const n = await zeilen.count(); const knopf = n ? (await zeilen.first().locator("[data-meldung-knopf]").innerText()).trim() : "";
    return soll(n === 1 && knopf === "Beheben", { n, knopf });
  });
  await step("„Beheben“ von einer anderen Seite: springt auf die Karte, hebt „Jetzt sichern“ hervor, daneben der Satz, was zu tun ist – keine Ordnerwahl von selbst", async () => {
    const vorher = await page.evaluate(() => window.__ordner.gewaehlt.length);
    await footer(page, "Cockpit"); // seit Plan HS 07.12.2026 (S1) ohne Fuß
    const weg = await karte.count();
    await page.locator(".global-activity-row [data-meldung-knopf]").first().click();
    await karte.locator("[data-sicherung-beheben]").waitFor({ timeout: 10000 });
    await page.waitForFunction(() => document.querySelector("[data-zweiter-ort-jetzt]")?.classList.contains("zurueck-hier"), null, { timeout: 5000 });
    const satz = await karte.locator("[data-sicherung-beheben]").innerText();
    const nachher = await page.evaluate(() => window.__ordner.gewaehlt.length);
    const imBild = await karte.locator("[data-zweiter-ort-jetzt]").evaluate((b) => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; });
    return soll(weg === 0 && nachher === vorher && imBild && /Speicher einstecken und „Jetzt sichern“/.test(satz), { weg, vorher, nachher, imBild, satz });
  });
  await step("Pille „Backup“ in der Einrichten-Leiste ist bei diesem Fehler rot und springt genauso auf den Knopf", async () => {
    await page.evaluate(() => { const m = JSON.parse(localStorage.getItem("familienakte-einrichten-v1") || "{}"); delete m.fertig; localStorage.setItem("familienakte-einrichten-v1", JSON.stringify(m)); });
    await page.locator(".brand, [data-kl-knopf='start'], .site-header a").first().click().catch(() => {});
    await page.evaluate(() => { window.scrollTo(0, 0); });
    const pille = page.locator('[data-einrichten-pille="backup"]');
    if (!(await pille.count())) { await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); }
    await pille.waitFor({ timeout: 15000 });
    await page.waitForFunction(() => document.querySelector('[data-einrichten-pille="backup"]')?.getAttribute("data-stand") === "rot", null, { timeout: 15000 });
    await pille.click();
    await karte.locator("[data-sicherung-beheben]").waitFor({ timeout: 10000 });
    await page.waitForFunction(() => document.querySelector("[data-zweiter-ort-jetzt]")?.classList.contains("zurueck-hier"), null, { timeout: 5000 });
    return true;
  });
  await step("Echter Fehler (kommt nicht unverändert an): rot, „Beheben“ hebt „Anderen Speicher wählen“ hervor", async () => {
    await page.evaluate(() => { window.__ordner.angesteckt = true; window.__ordner.fertigScheitert = "R|Familienakte_Backup/Familienakte_Vollsicherung_" + new Date().getFullYear(); });
    await jetzt();
    await page.evaluate(() => { window.__ordner.fertigScheitert = null; });
    const ampel = await karte.getAttribute("data-ampel");
    await page.locator(".global-activity-row [data-meldung-knopf]").first().click();
    await page.waitForFunction(() => document.querySelector("[data-zweiter-ort-anderer]")?.classList.contains("zurueck-hier"), null, { timeout: 5000 });
    const satz = await karte.locator("[data-sicherung-beheben]").innerText();
    return soll(ampel === "rot" && /„Anderen Speicher wählen“ tippen/.test(satz), { ampel, satz });
  });
  await step("Wieder eingesteckt: „Jetzt sichern“ → grün; der alte Ort wird weiterbenutzt (gleicher Ordner, gleiche Kennung, kein neues Passwort)", async () => {
    const vorher = await page.evaluate(() => window.__ordner.gewaehlt.length);
    await jetzt();
    await page.waitForFunction(() => document.querySelector("[data-sicherung-karte]")?.getAttribute("data-ampel") === "gut", null, { timeout: 15000 });
    const nachher = await page.evaluate(() => window.__ordner.gewaehlt.length);
    return soll(nachher === vorher && /gesichert heute/.test(await zustand()), { vorher, nachher, z: await zustand() });
  });
  await step("121-A5: gemerkte Einrichtung verloren (wie nach vollem Speicher) → derselbe Speicher → vorhandene Sicherung wird wieder verbunden: EIN Passwortfeld, falsches abgewiesen, gleiche Kennung, kein neues Notfallblatt", async () => {
    const lesen = () => page.evaluate(async () => { const d = await new Promise((ok) => { const r = indexedDB.open("FamilienakteLaufwerk1"); r.onsuccess = () => ok(r.result); });
      return new Promise((ok) => { const r = d.transaction("handles").objectStore("handles").get("zweiter-ort-einstellung"); r.onsuccess = () => ok(r.result || null); }); });
    const alt = (await lesen())?.kennung;
    await page.evaluate(async () => { const d = await new Promise((ok) => { const r = indexedDB.open("FamilienakteLaufwerk1"); r.onsuccess = () => ok(r.result); });
      await new Promise((ok) => { const t = d.transaction("handles", "readwrite"); t.objectStore("handles").delete("zweiter-ort-einstellung"); t.oncomplete = ok; }); window.dispatchEvent(new Event("familienakte:zweiter-ort")); });
    await karte.locator("[data-zweiter-ort-waehlen]").waitFor();
    await page.evaluate(() => { window.__ordner.naechsterName = "Extreme SSD"; window.__ordner.naechsterOrt = null; });
    await karte.locator("[data-zweiter-ort-waehlen]").click();
    const d = page.locator("[data-zweiter-ort-passwort]"); await d.waitFor();
    if (!(await d.locator("[data-zweiter-ort-vorhanden]").count())) {
      const lage = await page.evaluate(() => ({ ordner: [...window.__ordner.ordner].filter((o) => /Backup/.test(o)), dateien: [...window.__ordner.dateien.keys()].filter((x) => /Backup\/[^/]+\/(Zweiter_Ort|Vollsicherung_Verschluesselt)/.test(x)), titel: document.querySelector("[data-zweiter-ort-passwort] h2")?.textContent }));
      throw new Error(JSON.stringify(lage).slice(0, 900));
    }
    const satz = await d.locator("[data-zweiter-ort-vorhanden]").innerText(), wieder = await d.locator("[data-passwort-wieder]").count();
    // Gegenprobe: falsches Passwort → abgewiesen, nichts eingerichtet
    await d.locator("[data-passwort]").fill("Falsches-Passwort-1234"); await d.locator("[data-zweiter-ort-pw-los]").click();
    await warteMeldung(/passt nicht zu ihr/);
    const nachFalsch = await lesen();
    await karte.locator("[data-zweiter-ort-waehlen]").click();
    const d2 = page.locator("[data-zweiter-ort-passwort]"); await d2.waitFor();
    await d2.locator("[data-passwort]").fill(PW); await d2.locator("[data-zweiter-ort-pw-los]").click();
    await warteMeldung(/wieder verbunden/);
    await page.waitForFunction(() => document.querySelector("[data-sicherung-karte]")?.getAttribute("data-ampel") === "gut", null, { timeout: 30000 });
    const neu = (await lesen())?.kennung, blatt = await page.locator("[data-notfallblatt]").count();
    return soll(/schon eine Sicherung dieser Akte/.test(satz) && wieder === 0 && !nachFalsch && alt && neu === alt && blatt === 0, { satz, wieder, nachFalsch, alt, neu, blatt });
  });
  await step("Mit einem zweiten Gerät erscheint „Synchron halten“ unter „Mehr Möglichkeiten“", async () => {
    await page.evaluate(() => localStorage.setItem("familienakte-abgleich-zeigen", "an"));
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await footer(page, "Tresor & Backup"); await karte.waitFor();
    await mehrAuf(true);
    await mehr.locator('[data-block="modus"]').waitFor({ timeout: 10000 });
    return true;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (e) { fail("Ablauf", e); } finally { await browser.close(); await app.stop(); }
process.exit(summary());
