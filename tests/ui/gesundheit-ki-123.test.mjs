// 2.28.123 (HS4/unabhängige Prüfung): „Mit KI bearbeiten“ schickt Gesundheitsunterlagen nicht, solange „Gesundheit verdecken“ an ist –
// entschieden nach Bereich/Art, nicht nach Wörtern (die Lohnabrechnung mit „Krankenversicherung“ geht). „Diese n jetzt mitsenden“
// (mit Rückfrage) nimmt sie nur für diesen Lauf mit – der dauerhafte Schalter bleibt im ✦-Fenster (Prüfung Runde 2, M5).
// Gegenprobe alter Stand (__gesundheitKiAlt): alles ginge hinaus. Alles erfunden.
import { startApp, launchBrowser, ready, step, summary, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { bibliothekSuchen } from "./_bibliothek.mjs";

const app = await startApp(); const browser = await launchBrowser();
async function seite(alt, vertrag = "") {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, locale: "de-DE" });
  if (alt) await ctx.addInitScript(() => { window.__gesundheitKiAlt = true; });
  if (vertrag === "alt") await ctx.addInitScript(() => { window.__gesundheitKlauselAlt = true; });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault();
    await f.saveLocalDocument(h, new File(["befund-probe"], "befund.txt", { type: "text/plain" }), { category: "Gesundheit & Pflege", documentDate: null, notes: null, titel: "Wolkenbrief Befund", textAuszug: "Praxis Rabenhorst\nBefund vom 12.03.2026\nBlutbild unauffällig, Kontrolle in 6 Monaten." });
    await f.saveLocalDocument(h, new File(["lohn-probe"], "lohn.txt", { type: "text/plain" }), { category: "Arbeit & Einkommen", documentDate: null, notes: null, titel: "Wolkenbrief Lohn", textAuszug: "Krähenwinkel Maschinenbau GmbH\nEntgeltabrechnung März 2026\nArbeitnehmerbeiträge zur gesetzlichen Krankenversicherung 281,87" }); });
  if (vertrag) await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault();
    await f.saveLocalDocument(h, new File(["kredit-probe"], "kredit.txt", { type: "text/plain" }), { category: "Finanzen & Konten", documentDate: null, notes: null, titel: "Wolkenbrief Kredit", textAuszug: "Musterbank Beispielstadt AG\nKreditvertrag Nr. 4711\nRatenschutzversicherung: Kein Schutz besteht bei Krankheit, Schwangerschaft oder Berufsunfähigkeit, die bei Beginn bekannt war.\nSollzins 6,90 %" }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await bibliothekSuchen(page, "Wolkenbrief");
  const leiste = page.locator('[data-auswahl-leiste="Dokumente"]');
  await leiste.locator("[data-auswahl-alle]").click();
  await page.waitForFunction((n) => Number(document.querySelector('[data-auswahl-leiste="Dokumente"] [data-auswahl-zahl]')?.dataset.auswahlZahl) === n, vertrag ? 3 : 2);
  await page.locator('[data-auswahl-aktion="kimehr"]').click();
  await page.locator("[data-ki-kopier-auftrag]").waitFor({ timeout: 30000 });
  return { ctx, page };
}
try {
  const { ctx, page } = await seite(false);
  await step("Verdeckt (ab Werk): der Befund bleibt hier, die Lohnabrechnung mit „Krankenversicherung“ geht – Hinweis mit „jetzt mitsenden“", async () => {
    const hinweis = await page.locator("[data-ki-mehrere-gesundheit]").innerText();
    const auftrag = await page.locator("[data-ki-kopier-auftrag]").inputValue();
    return soll(/1 Gesundheitsunterlage nicht gesendet/.test(hinweis) && /Entgeltabrechnung/.test(auftrag) && !/Blutbild|Befund vom/.test(auftrag), { hinweis, auftrag: auftrag.slice(0, 300) }) && hinweis;
  });
  await step("„Diese 1 jetzt mitsenden“: Rückfrage, dann geht der Befund nur bei diesem Lauf mit – der Schalter bleibt „verdeckt“", async () => {
    let frage = "";
    page.once("dialog", (d) => { frage = d.message(); void d.accept(); });
    await page.locator("[data-ki-kopieren-zu]").click();
    const knopf = await page.locator("[data-ki-mehrere-gesundheit-frei]").innerText();
    await page.locator("[data-ki-mehrere-gesundheit-frei]").click();
    await page.waitForFunction(() => /Blutbild/.test(document.querySelector("[data-ki-kopier-auftrag]")?.value || ""), null, { timeout: 30000 });
    const schalter = await page.evaluate(() => localStorage.getItem("familienakte-ki-gesundheit-v1"));
    return soll(/Diese 1 jetzt mitsenden/.test(knopf) && /nur bei diesem Lauf/.test(frage) && schalter !== "frei", { knopf, frage, schalter }) && `${knopf} · Schalter: ${schalter ?? "ab Werk (verdeckt)"}`;
  });
  await step("Gegenprobe: Rückfrage abgelehnt → der Befund bleibt hier", async () => {
    const g = await seite(false);
    g.page.once("dialog", (d) => { void d.dismiss(); });
    await g.page.locator("[data-ki-kopieren-zu]").click();
    await g.page.locator("[data-ki-mehrere-gesundheit-frei]").click();
    await g.page.waitForTimeout(800);
    const offen = await g.page.locator("[data-ki-kopier-auftrag]").count();
    const auftrag = offen ? await g.page.locator("[data-ki-kopier-auftrag]").inputValue() : "";
    const hinweis = await g.page.locator("[data-ki-mehrere-gesundheit]").count();
    await g.ctx.close();
    return soll(!/Blutbild/.test(auftrag) && hinweis === 1, { offen, hinweis }) && "Befund bleibt, Hinweis steht";
  });
  await ctx.close();
  await step("Kreditvertrag mit Ratenschutz-Klauseln (Krankheit, Berufsunfähigkeit) geht mit, der Befund bleibt hier; Gegenprobe alter Stand: der Vertrag bliebe hängen", async () => {
    const lesen = async (art) => { const g = await seite(false, art), auftrag = await g.page.locator("[data-ki-kopier-auftrag]").inputValue(), hinweis = await g.page.locator("[data-ki-mehrere-gesundheit]").innerText(); await g.ctx.close(); return { vertrag: /Ratenschutzversicherung/.test(auftrag), befund: /Blutbild/.test(auftrag), hinweis }; };
    const neu = await lesen("neu"), alt = await lesen("alt");
    return soll(neu.vertrag && !neu.befund && /^1 Gesundheitsunterlage/.test(neu.hinweis) && !alt.vertrag && /^2 Gesundheitsunterlagen/.test(alt.hinweis), { neu, alt }) && neu.hinweis;
  });
  await step("Gegenprobe alter Stand (__gesundheitKiAlt): ohne Sperre ginge der Befund sofort hinaus", async () => {
    const g = await seite(true);
    const auftrag = await g.page.locator("[data-ki-kopier-auftrag]").inputValue();
    const hinweis = await g.page.locator("[data-ki-mehrere-gesundheit]").count();
    await g.ctx.close();
    return soll(/Blutbild/.test(auftrag) && hinweis === 0, { hinweis }) && "Befund im Auftrag";
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Gesundheit bleibt bei „Mit KI bearbeiten“ hier (2.28.123)"));
