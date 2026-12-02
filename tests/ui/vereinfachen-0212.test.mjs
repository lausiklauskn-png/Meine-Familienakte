// Plan 02.12.2026 (Klaus: „wir nehmen Abkürzungen“): ohne eingerichteten Abgleich stehen Meine Geräte, gemeinsame Festplatte, Netz und
// Paket nicht mehr im Sicherheitscenter; der Cloud-Ordner steht in der Eingangszentrale. Im Erinnerungs-Fenster macht „Tagebucheintrag …“
// einen Tagebucheintrag mit Stimmung, ohne Erinnerung.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, fail, summary, collectErrors } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  const page = await context.newPage(); page.setDefaultTimeout(20000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.reload({ waitUntil: "networkidle" }); await ready(page);

  await step("Sicherheitscenter ohne eingerichteten Abgleich: keine Karten für Geräte, Festplatte, Netz, Paket, Cloud-Ordner", async () => {
    await footer(page, "Sicherheitscenter");
    await page.locator("[data-zweiter-ort]").first().waitFor();
    await page.waitForTimeout(800);
    const n = await page.locator("[data-meine-geraete], [data-laufwerk-karte], [data-paket-karte], [data-cloud-ordner]").count();
    return soll(n === 0, `${n} Karten sichtbar`) && "aufgeräumt";
  });
  await step("Cloud-Ordner steht in der Eingangszentrale", async () => {
    await footer(page, "Eingangszentrale");
    await page.locator("[data-cloud-ordner]").first().waitFor();
    return "da";
  });
  await step("Mit Schalter (eingerichtet) kommt der Abgleich zurück", async () => {
    await page.evaluate(() => localStorage.setItem("familienakte-abgleich-zeigen", "an"));
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    await footer(page, "Sicherheitscenter");
    await page.locator("[data-meine-geraete]").first().waitFor();
    await page.evaluate(() => localStorage.removeItem("familienakte-abgleich-zeigen"));
    return "Meine Geräte sichtbar";
  });
  await step("„Tagebucheintrag …“ im Erinnerungs-Fenster: Tagebuch-Modus mit Stimmung, keine Erinnerung", async () => {
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    await page.locator("[data-notiz-knopf], button[aria-label*='Erinnerung'], button[aria-label*='Notiz']").first().click();
    const f = page.locator("[data-notiz-fenster]"); await f.waitFor();
    await f.locator("[data-notiz-eingabe] textarea, textarea[data-notiz-eingabe], [data-notiz-eingabe]").first().fill("Mach einen Tagebucheintrag: heute waren wir im Zoo");
    await f.locator("[data-notiz-tagebuch-modus]").waitFor();
    soll(await f.locator("[data-notiz-stimmung]").count() === 5, "fünf Stimmungen");
    soll(await f.locator("text=Erinnern lassen").count() === 0, "Erinnerungsteil sichtbar");
    await f.locator('[data-notiz-stimmung="4"]').click();
    await f.locator("[data-notiz-speichern]").click();
    await f.locator("[data-notiz-liste]").waitFor();
    const t = await f.locator("[data-notiz-liste]").innerText();
    soll(/im Tagebuch/.test(t) && /🙂/.test(t), t);
    const gespeichert = await page.evaluate(async () => { const v = window.__vaultFixture; const d = await v.readLocalVaultData(await v.browserVault()); const e = d.records.filter((r) => r.recordType === "event"); return e.map((r) => JSON.stringify(r.data || r)).join(" "); });
    soll(/heute waren wir im Zoo/i.test(gespeichert) && !/Tagebucheintrag/.test(gespeichert), gespeichert.slice(0, 300));
    return t.replace(/\s+/g, " ").slice(0, 80);
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Vereinfachen 02.12."));
