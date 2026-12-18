// 2.28.125 (Klaus 18.12. über HS5): erneute Übergabe aus dem Organizer aktualisiert das vorhandene Dokument statt einer Dublette (vorher:
// „Liegt schon in der Familienakte … nicht noch einmal abgelegt“ – nichts änderte sich). Von Hand geänderte Felder bleiben.
// Gegenprobe: alter Stand (__organizerAktualisierenAlt). Alle Daten erfunden.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp(); const browser = await launchBrowser();
async function seite(init) {
  const ctx = await browser.newContext(DESKTOP); if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
  await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
  await fr.evaluate(() => { window.__briefe = []; addEventListener("do-rahmen-brief", (e) => window.__briefe.push(e.detail)); });
  return { ctx, page, fr };
}
const geben = (fr, mehr) => fr.evaluate(async (mehr) => {
  const f = new File(["Erfundene Hausrat-Police Nr. 4711 der Muster Versicherung AG."], "Scan 0815.txt", { type: "text/plain", lastModified: 1 });
  const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-18T08:00:00.000Z", dateien: [{ pfad: f.name, name: f.name, groesse: f.size, pruefstand: "frei", sicherheit: { kategorie: "von dir" }, gruende: {}, absender: "Muster Versicherung AG", ...mehr }] });
  return window.DO_RAHMEN.uebergeben({ ordner: "A", index, dateien: [{ pfad: f.name, datei: f }], fehlen: [] });
}, mehr);
const briefe = async (fr, n) => { for (let i = 0; i < 60; i++) { const b = await fr.evaluate(() => window.__briefe); if (b.length >= n) return b; await new Promise((r) => setTimeout(r, 500)); } return fr.evaluate(() => window.__briefe); };
const dokumente = (page) => page.evaluate(async () => { const f = window.__vaultFixture; const d = await f.readLocalVaultData(await f.browserVault()); return { docs: d.documents.filter((x) => x.originalName === "Scan 0815.txt" && !x.aussortiert).map((x) => ({ id: x.id, titel: x.titel, bereich: x.category, notes: x.notes })), log: d.auditLog.filter((e) => /Organizer aktualisiert/.test(e.action)).map((e) => e.details) }; });
try {
  const { ctx, page, fr } = await seite();
  await geben(fr, { kategorie: "Versicherungen", schriftstueck: "Police" }); await briefe(fr, 1);
  await step("Zweite Übergabe derselben Datei (andere Art, anderer Bereich): EIN Dokument, aktualisiert, Protokoll „aus dem Organizer aktualisiert“ alt → neu, Organizer erfährt es", async () => {
    await geben(fr, { kategorie: "Haus & Wohnung", schriftstueck: "Versicherungsschein" }); const b = await briefe(fr, 2);
    const d = await dokumente(page);
    const ok = d.docs.length === 1 && d.docs[0].bereich === "Haus & Wohnung" && /Versicherungsschein/.test(d.docs[0].titel || "") && /Art: Versicherungsschein/.test(d.docs[0].notes || "") && !/Art: Police/.test(d.docs[0].notes || "")
      && d.log.length === 1 && /Bereich: „Versicherungen“ → „Haus & Wohnung“/.test(d.log[0]) && b[1]?.stand === "abgelegt" && /aktualisiert/.test(b[1]?.text || "");
    return soll(ok, { d, b }) && `${d.docs.length} Dokument „${d.docs[0].titel}“ · ${d.log[0].slice(0, 90)}…`;
  });
  await step("Von Hand geänderter Titel bleibt bei der nächsten Übergabe (Bereich wird weiter aktualisiert)", async () => {
    const id = (await dokumente(page)).docs[0].id;
    await page.evaluate(async (id) => { const f = window.__vaultFixture; await f.dokumenteTitelSetzen(await f.browserVault(), [{ id, titel: "Meine Hausrat-Police" }], "von Hand"); }, id);
    await geben(fr, { kategorie: "Versicherungen", schriftstueck: "Nachtrag" }); await briefe(fr, 3);
    const d = await dokumente(page);
    return soll(d.docs.length === 1 && d.docs[0].titel === "Meine Hausrat-Police" && d.docs[0].bereich === "Versicherungen" && /Art: Nachtrag/.test(d.docs[0].notes || ""), d) && `Titel bleibt „${d.docs[0].titel}“, Bereich ${d.docs[0].bereich}`;
  });
  await ctx.close();
  await step("Gegenprobe alter Stand (__organizerAktualisierenAlt): zweite Übergabe geht als „Liegt schon in der Familienakte“ zurück, nichts aktualisiert", async () => {
    const g = await seite(() => { window.__organizerAktualisierenAlt = true; });
    await geben(g.fr, { kategorie: "Versicherungen", schriftstueck: "Police" }); await briefe(g.fr, 1);
    await geben(g.fr, { kategorie: "Haus & Wohnung", schriftstueck: "Versicherungsschein" }); const b = await briefe(g.fr, 2);
    const d = await dokumente(g.page); await g.ctx.close();
    return soll(d.docs.length === 1 && d.docs[0].bereich === "Versicherungen" && b[1]?.stand === "fehler" && !d.log.length, { d, b }) && `Antwort: „${b[1]?.text}“`;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Organizer: erneute Übergabe aktualisiert (2.28.125)"));
