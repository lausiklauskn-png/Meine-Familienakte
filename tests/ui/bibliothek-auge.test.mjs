// 2.28.97 (Klaus 03.12.2026, Bild aus der Privaten Akte zum Vergleichen): Unterlagen erst als Zeile; das Auge klappt eine schlanke
// Ansicht auf – ohne großes Vorschaubild und ohne Pfeil –, der Mülleimer an der Zeile nimmt die Unterlage aus der Akte (zurückholbar).
import { startApp, launchBrowser, DESKTOP, HANDY, ready, footer, step, summary, collectErrors, check } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

// 2.28.124 (HS5, Klaus' Foto ≈ 320 px): am Handy stehen an der Zeile nur Auge und „⋯“ – Stift und Mülleimer sind im Menü der Zeile.
async function zeilenHandlung(page, id, was) {
  const direkt = page.locator(`[data-bibliothek-${was}="${id}"]`).first();
  if (await direkt.isVisible().catch(() => false)) return direkt.click();
  const zeile = page.locator(`[data-bibliothek-liste] [data-bibliothek-zeile="${id}"]`).first();
  await zeile.locator(".nur-schmal [data-aktion-mehr]").click();
  await page.locator(`[data-bibliothek-mehr-${was}="${id}"]`).first().click();
}
const app = await startApp();
const browser = await launchBrowser();
try {
  for (const [name, geraet] of [["Desktop", DESKTOP], ["Handy", HANDY]]) {
    const page = await (await browser.newContext(geraet)).newPage();
    page.setDefaultTimeout(15000);
    await page.addInitScript(windowStub);
    const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    const id = await page.evaluate(async () => {
      const f = window.__vaultFixture; const v = await f.browserVault();
      return (await f.saveLocalDocument(v, new File(["Inhalt Winterangebot (erfunden)"], "winterangebot.txt", { type: "text/plain" }), { category: "Haushalt Probe", documentDate: "2026-12-02", notes: null, titel: "Winterangebot Wolkenhaus" })).id;
    });
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    await footer(page, "Dokumentenbibliothek");
    await page.locator("button", { hasText: "Alle ansehen" }).first().click();
    const zeile = page.locator(`[data-bibliothek-zeile="${id}"]`).first();
    await step(`${name}: erst nur die Zeile, keine Karte`, async () => { await zeile.waitFor(); return soll((await page.locator(`[data-bibliothek-karte="${id}"]`).count()) === 0, "Karte schon offen"); });
    await step(`${name}: Auge klappt die schlanke Ansicht auf – ohne Vorschaubild und Pfeil`, async () => {
      await page.locator(`[data-bibliothek-auge="${id}"]`).first().click();
      const karte = page.locator(`[data-bibliothek-karte="${id}"]`).first(); await karte.waitFor();
      const vorschau = await karte.locator(".library-preview").isVisible(), pfeil = await karte.locator(".library-card-open").isVisible();
      const hoch = (await karte.boundingBox()).height, text = await karte.innerText();
      return soll(!vorschau && !pfeil && /Winterangebot Wolkenhaus/.test(text), { vorschau, pfeil, hoch });
    });
    await step(`${name}: kein Umschalter „Karten“ mehr`, async () => soll((await page.locator('[data-ansicht="karten"]').count()) === 0, "Umschalter noch da"));
    await step(`${name}: Stift an der Zeile (am Handy im „⋯“ der Zeile, 2.28.124) öffnet „Titel, Bereich oder Person ändern“ (2.28.121) für genau diese Unterlage`, async () => {
      await zeilenHandlung(page, id, "bearbeiten");
      await page.locator('[data-sammel-form="einzeln"] [data-umbenennen-titel]').waitFor();
      const zahl = await page.locator('[data-auswahl-leiste="Dokumente"] [data-auswahl-zahl]').getAttribute("data-auswahl-zahl");
      await page.locator('[data-sammel-form="einzeln"] button', { hasText: "Abbrechen" }).click();
      await page.locator('[data-auswahl-leiste="Dokumente"] button', { hasText: "Auswahl aufheben" }).click().catch(() => {});
      return soll(zahl === "1", { zahl });
    });
    await step(`${name}: Mülleimer an der Zeile (am Handy im „⋯“ der Zeile, 2.28.124) nimmt die Unterlage aus der Akte (nach Rückfrage)`, async () => {
      await zeilenHandlung(page, id, "loeschen");
      const dialog = page.locator(".page-dialog"); await dialog.waitFor();
      const frage = await dialog.innerText();
      await dialog.locator("button", { hasText: "Ja, fortfahren" }).click();
      await zeile.waitFor({ state: "detached", timeout: 20000 });
      const d = await page.evaluate(async (id) => { const f = window.__vaultFixture; return (await f.readLocalVaultData(await f.browserVault())).documents.find((x) => x.id === id); }, id);
      return soll(/Nichts wird gelöscht/.test(frage) && d?.aussortiert?.verschoben === true, { frage, aussortiert: d?.aussortiert });
    });
    check(errors.length === 0, `${name}: keine Seitenfehler`, errors.join(" | "));
  }
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Bibliothek: Zeile, Auge, Mülleimer"));
