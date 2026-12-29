// HS-Entscheidung 07.12.2026 zu S1 Teil B: eigene Bereiche und Unterpunkte gehören zur Akte, nicht zum Gerät. Probe: Bereich und
// Unterpunkt anlegen → stehen im Register; Umbenennen zieht die Unterlagen mit („FaWoGa: …“ und Kategorie); Backup → Akte leeren
// (wie Neuinstallation) → einlesen → Bereich und Unterpunkt sind wieder da; einmaliger Umzug alter Geräte-Merker in die Akte.
// Android-Hülle und Ordnerwahl gestellt wie in sicherung-einlesen. Erfundene Beispielfamilie.
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { startApp, launchBrowser, ready, footer, step, soll, summary, collectErrors, vollsicherungStarten, einlesenStarten } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
const context = await browser.newContext({ viewport: { width: 1200, height: 1000 }, locale: "de-DE" });
await context.addInitScript(capacitorStub + "\n" + ordnerStub("android"));
const page = await context.newPage(); page.setDefaultTimeout(15000);
const errors = collectErrors(page);
const register = () => page.evaluate(async () => { const f = window.__vaultFixture; const d = await f.readLocalVaultData(await f.browserVault()); return { bereiche: d.aktenBereiche, docs: d.documents.map((x) => ({ id: x.id, category: x.category, notes: x.notes || "" })) }; });
const geraet = () => page.evaluate(() => ({ wahl: JSON.parse(localStorage.getItem("familienakte-eigene-wahl-v1") || "{}").lifeArea || [], unterpunkte: localStorage.getItem("familienakte-unterpunkte-v1") }));
const neuLaden = async () => { await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page); };
try {
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  let sicherung, hobbyIds;

  await step("Eigener Bereich „Hobby“ und Unterpunkt „Garten“ anlegen: stehen im Register der Akte, nicht im Gerätespeicher", async () => {
    await footer(page, "Dokumentenbibliothek");
    await page.locator("[data-bibliothek-bereiche] [data-bereich-neu]").click();
    await page.locator("[data-bereich-name]").fill("Hobby"); await page.locator("[data-bereich-anlegen]").click();
    await page.locator("[data-bereich-kachel='Hobby']").waitFor();
    await page.locator("[data-bereich-kachel='Haus & Wohnung']").click();
    await page.locator("[data-unterpunkt-neu='Haus & Wohnung']").click();
    await page.locator("[data-unterpunkt-name]").fill("Garten"); await page.locator("[data-unterpunkt-suche]").fill("Garten");
    await page.locator("[data-unterpunkt-speichern]").click(); await page.locator("[data-unterpunkt-dialog]").waitFor({ state: "detached" });
    await page.waitForTimeout(500);
    const r = await register(), g = await geraet();
    return soll(r.bereiche.eigene.includes("Hobby") && r.bereiche.unterpunkte["Haus & Wohnung"]?.[0]?.name === "Garten" && !g.wahl.includes("Hobby") && !g.unterpunkte, { r: r.bereiche, g });
  });
  await step("Dieselbe Liste wie im Prüf-Fenster: „Hobby“ steht bei den Lebensbereichen der Startseite", async () => {
    await footer(page, "Startseite");
    return soll(/Hobby/.test(await page.locator("[data-start-bereiche]").innerText()), "fehlt auf der Startseite");
  });
  await step("Zwei Unterlagen nach „Hobby“ (Bereich ändern) → Kasten „Hobby“ zählt 2", async () => {
    hobbyIds = (await register()).docs.slice(0, 2).map((d) => d.id);
    await page.evaluate(async (ids) => { const f = window.__vaultFixture; await f.dokumenteBereichSetzen(await f.browserVault(), ids, "Hobby"); }, hobbyIds);
    await neuLaden(); await footer(page, "Dokumentenbibliothek");
    return soll((await page.locator("[data-bereich-kachel='Hobby'] small").innerText()).split(" ")[0] === "2", "Anzahl");
  });
  await step("Umbenennen „Hobby“ → „Sport & Hobby“: Kasten, Menü und beide Unterlagen (Kategorie und „FaWoGa: …“) im neuen Namen", async () => {
    await page.locator("[data-bereich-kachel='Hobby']").click();
    await page.locator("[data-bereich-umbenennen='Hobby']").click();
    await page.locator("[data-bereich-name]").fill("Sport & Hobby"); await page.locator("[data-bereich-anlegen]").click();
    await page.locator("[data-bereich-kachel='Sport & Hobby']").waitFor();
    const anzahl = (await page.locator("[data-bereich-kachel='Sport & Hobby'] small").innerText()).split(" ")[0];
    const alt = await page.locator("[data-bereich-kachel='Hobby']").count();
    const r = await register(); const docs = r.docs.filter((d) => hobbyIds.includes(d.id));
    const gruppe = page.locator(".main-navigation .nav-cluster > button", { hasText: "Eigene Bereiche" }); await gruppe.click();
    const menue = await page.locator(".mega-menu").innerText(); await gruppe.click();
    return soll(anzahl === "2" && alt === 0 && r.bereiche.eigene.includes("Sport & Hobby") && !r.bereiche.eigene.includes("Hobby")
      && docs.every((d) => d.category === "Sport & Hobby" && (!/FaWoGa:/.test(d.notes) || /FaWoGa: Sport & Hobby/.test(d.notes))) && /Sport & Hobby/.test(menue), { anzahl, alt, eigene: r.bereiche.eigene, docs, menue: menue.slice(0, 120) });
  });
  await step("Backup erstellen (gestellte SD-Karte)", async () => {
    await footer(page, "Tresor & Backup");
    await vollsicherungStarten(page);
    await page.waitForFunction(() => /Installationsdatei/.test(document.body.innerText), null, { timeout: 60000 });
    sicherung = await page.evaluate(() => window.__ordnerSichern());
    return soll(!!sicherung, "keine Sicherung");
  });
  await step("Akte leeren (wie Neuinstallation) → Backup einlesen → „Sport & Hobby“ und „Garten“ sind wieder da", async () => {
    await page.evaluate(async () => { const f = window.__vaultFixture; await (await navigator.storage.getDirectory()).removeEntry(f.BROWSER_VAULT_NAME, { recursive: true }); localStorage.removeItem("familienakte-bestand-v1"); /* 2.28.151: eine Neuinstallation nimmt auch den Merker mit. Mit Merker „fehlt“ das Verzeichnis, statt leer zu sein; das Einlesen in diesem Fall prüft sicherung-einlesen */ });
    await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version", { timeout: 120000 }); await vaultFixture(page);
    await page.evaluate((d) => window.__ordnerEinsetzen(d, "T2"), sicherung);
    const leer = await register(); if (leer.bereiche.eigene.length || leer.docs.length) throw new Error(`nicht leer: ${JSON.stringify(leer.bereiche)}`);
    await footer(page, "Tresor & Backup");
    const dialog = page.locator("[data-sicherung-einlesen]");
    await einlesenStarten(page); await dialog.waitFor({ timeout: 60000 });
    await dialog.locator("[data-einlesen-start]").click(); await dialog.waitFor({ state: "detached", timeout: 120000 });
    await neuLaden();
    const r = await register();
    await footer(page, "Dokumentenbibliothek");
    const kasten = await page.locator("[data-bereich-kachel='Sport & Hobby'] small").innerText().then((t) => t.split(" ")[0]).catch(() => "");
    return soll(r.bereiche.eigene.includes("Sport & Hobby") && r.bereiche.unterpunkte["Haus & Wohnung"]?.some((u) => u.name === "Garten") && kasten.trim() === "2", { bereiche: r.bereiche, kasten });
  });
  await step("Einmaliger Umzug: alte Geräte-Merker (Bereich, Unterpunkt) kommen beim Öffnen in die Akte, das Gerät wird geleert", async () => {
    await page.evaluate(() => {
      localStorage.setItem("familienakte-eigene-wahl-v1", JSON.stringify({ lifeArea: ["Arbeit – Nebenjob"], documentType: ["Stundenzettel"] }));
      localStorage.setItem("familienakte-unterpunkte-v1", JSON.stringify({ "Arbeit – Nebenjob": [{ id: "alt-1", name: "Abrechnungen", suche: "Abrechnung" }] }));
    });
    await neuLaden(); await page.waitForTimeout(800);
    const r = await register(), g = await geraet();
    const art = await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte-eigene-wahl-v1") || "{}").documentType || []);
    return soll(r.bereiche.eigene.includes("Arbeit – Nebenjob") && r.bereiche.eigene.includes("Sport & Hobby") && r.bereiche.unterpunkte["Arbeit – Nebenjob"]?.[0]?.name === "Abrechnungen"
      && !g.wahl.length && !g.unterpunkte && art.includes("Stundenzettel"), { r: r.bereiche, g, art });
  });
  await step("Keine Seitenfehler", async () => soll(!errors.length, errors));
} catch (error) { console.log("Abbruch:", error?.message || error); process.exitCode = 1; }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Bereiche in der Akte") || process.exitCode || 0);
