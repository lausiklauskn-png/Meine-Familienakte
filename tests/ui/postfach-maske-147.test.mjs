// 2.28.147: Namenslisten im Postfach. Die Kopie von Private Brain Pro trägt eine ältere Maske; die Akte liest über die Brücke mit ihrer eigenen mit.
// Alles erfunden. Gegenprobe: `window.__faMaskeNamenAus` stellt den alten Stand her, dann bleibt der Name lesbar.
import { capacitorStub } from "./_capacitor-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, collectErrors } from "./_harness.mjs";

const app = await startApp(), browser = await launchBrowser();
const BRIEF = "Hallo,\nanbei die Liste zum Ausflug:\n\nName – Klasse\nZoraya Quendelin – 3a\nTjorven Ahlquist – 3a\n\n> Nachname, Vorname, Klasse\n> Osterwick, Kelvyn, 4b\n\nDiagnosen: I10.90 G, E11.9 G\n\nName | Kundennummer\nOle Sandmoor | 85728997\n\nPreis 12,00 € je Kind.";
const NAMEN = ["Zoraya", "Quendelin", "Tjorven", "Ahlquist", "Osterwick", "Kelvyn", "I10.90", "E11.9", "85728997"];
async function postfach(alt) {
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await context.addInitScript(capacitorStub); if (alt) await context.addInitScript(() => { window.__faMaskeNamenAus = true; });
  await context.addInitScript(() => {
    if (window.top !== window) return; window.pbMailPrefetch = false;
    const konto = { id: "11111111-1111-4111-8111-111111111111", email: "nutzer@beispiel.invalid", provider: "telekom" };
    window.Capacitor.Plugins.ProMail = { async index() { return { validity: "123", items: [], done: true }; }, async indexText() { return { items: [] }; }, async accounts() { return { items: [konto] }; },
      async folders() { return { items: [{ path: "INBOX", name: "INBOX", specialUse: "", total: 0 }] }; }, async messages() { return { validity: "123", total: 0, items: [] }; }, async saved() { return { items: [] }; }, async savedDraft() { return null; } };
  });
  const page = await context.newPage(); page.setDefaultTimeout(15000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await page.evaluate(() => { location.hash = "inbox"; });
  const karte = page.locator("[data-email-wege]"); await karte.locator('[data-wahl="mail-rein-eigen"]').click(); await karte.locator("[data-postfach-oeffnen]").click(); await page.locator("[data-postfach]").waitFor();
  const f = page.frameLocator("[data-postfach-frame]"), rahmen = () => page.frames().find((x) => /apps\/pb-mail\//.test(x.url()));
  await f.locator('[data-live-text="compose"]').first().waitFor();
  return { context, page, f, rahmen, errors };
}
try {
  const { context, page, f, rahmen, errors } = await postfach(false);
  await step("Baustein des Postfachs („Was die KI sieht“): kein Name aus den Listen lesbar, der Rückweg stimmt", async () => {
    const r = await rahmen().evaluate((t) => { const P = window.SbkimPseudonym, x = P.pseudonymize(t, { values: [] }); return { text: x.text, zurueck: P.rehydrate(x.text, x.map) === t }; }, BRIEF);
    return soll(!NAMEN.some((n) => r.text.includes(n)) && r.zurueck && r.text.includes("Ausflug"), r);
  });
  await step("„KI beim Schreiben“: die Vorschau, die hinausginge, nennt keinen Namen aus den Listen", async () => {
    await page.evaluate((text) => document.querySelector("[data-postfach-frame]").contentWindow.postMessage({ typ: "fa-pbmail-entwurf", an: "wer@beispiel.invalid", betreff: "Ausflug", text }, location.origin), BRIEF);
    await f.getByRole("button", { name: /^(KI|Schreibhilfe)$/ }).first().click();
    const vorschau = f.locator("#pb-mail-ai-preview"); for (let i = 0; i < 50 && !/Ausflug/.test(await vorschau.textContent().catch(() => "")); i++) await page.waitForTimeout(200);
    const text = await vorschau.textContent(); return soll(!NAMEN.some((n) => text.includes(n)) && /⟦NAME-\d+⟧/.test(text), text.slice(0, 700));
  });
  await step("Ohne die Akte darüber wird nichts verdeckt ausgegeben, also geht nichts hinaus", async () => {
    await page.evaluate(() => { window.__merk = window.faMaskeNamen; window.faMaskeNamen = undefined; });
    const r = await rahmen().evaluate((t) => { try { return window.SbkimPseudonym.pseudonymize(t, {}).text; } catch (e) { return `Fehler: ${e.message}`; } }, BRIEF); await page.evaluate(() => { window.faMaskeNamen = window.__merk; });
    return soll(/^Fehler: Die Angaben/.test(r), r);
  });
  await step("Keine Fehler in der Konsole", async () => soll(errors.length === 0, errors.join(" | "))); await context.close();
  const alt = await postfach(true);
  await step("Gegenprobe: im alten Stand bleiben Namen lesbar", async () => { const t = await alt.rahmen().evaluate((x) => window.SbkimPseudonym.pseudonymize(x, { values: [] }).text, BRIEF); return soll(NAMEN.some((n) => t.includes(n)), t.slice(0, 300)); });
  await alt.context.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Postfach: Namenslisten verdeckt (2.28.147)"));
