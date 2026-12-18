// 2.28.125 (2) (Klaus 18.12. über HS5): mehrere Beträge mit Rolle aus dem Organizer-Index (`betraege`) – die Akte speichert sie am Dokument,
// die Karte zeigt den Hauptbetrag mit Rolle („Auszahlung 1.799,85 €“) und alle weiteren, die Zeile nennt ihn im Tooltip.
// Gegenprobe: alter Index nur mit `betrag` → Hauptbetrag ohne Rolle, keine weiteren. Fotos 360×740 und 1280×800. Alle Daten erfunden.
import { startApp, launchBrowser, ready, step, summary, fail, soll, ROOT } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { karteZuId } from "./_bibliothek.mjs";
import path from "node:path";

const app = await startApp(); const browser = await launchBrowser();
const GROESSEN = { 1280: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: "de-DE" }, 360: { viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "de-DE" } };
async function ablauf(breite, eintrag, name) {
  const ctx = await browser.newContext(GROESSEN[breite]); const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
  await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
  await fr.evaluate(() => { window.__briefe = []; addEventListener("do-rahmen-brief", (e) => window.__briefe.push(e.detail)); });
  await fr.evaluate(async ({ eintrag, name }) => {
    const f = new File([`Erfundene Gehaltsabrechnung März 2026 der Muster Logistik GmbH für ${name}.`], `${name}.txt`, { type: "text/plain", lastModified: 1 });
    const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-18T08:00:00.000Z", dateien: [{ pfad: f.name, name: f.name, groesse: f.size, pruefstand: "frei", sicherheit: { kategorie: "von dir" }, gruende: {},
      kategorie: "Arbeit & Beruf", schriftstueck: "Gehaltsabrechnung", absender: "Muster Logistik GmbH", titel: "Gehaltsabrechnung · Muster Logistik GmbH · März 2026", ...eintrag }] });
    return window.DO_RAHMEN.uebergeben({ ordner: "A", index, dateien: [{ pfad: f.name, datei: f }], fehlen: [] });
  }, { eintrag, name });
  for (let i = 0; i < 60 && !(await fr.evaluate(() => window.__briefe.length)); i++) await page.waitForTimeout(500);
  const doc = await page.evaluate(async (n) => { const f = window.__vaultFixture; const d = await f.readLocalVaultData(await f.browserVault()); return d.documents.find((x) => x.originalName === `${n}.txt`); }, name);
  await page.locator("[data-organizer-zurueck]").click();
  const karte = await karteZuId(page, "Muster Logistik", doc.id);
  await karte.scrollIntoViewIfNeeded();
  const sicht = await karte.evaluate((k) => ({ haupt: k.querySelector("[data-dokument-hauptbetrag]")?.textContent || "", neben: [...k.querySelectorAll("[data-dokument-nebenbetrag]")].map((e) => e.textContent.replace(/^ · /, "")),
    beschreibung: k.querySelector(".library-beschreibung")?.textContent || "", zeile: k.querySelector("[data-dokument-betraege]"), ueber: document.documentElement.scrollWidth > innerWidth }));
  const zeile = { hoehe: await karte.locator("[data-dokument-betraege]").evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 0) };
  const tipp = await page.locator(`[data-bibliothek-liste] [data-bibliothek-zeile="${doc.id}"] .library-zeile-titel`).getAttribute("title");
  return { ctx, page, karte, doc, sicht, zeile, tipp };
}
try {
  for (const breite of [1280, 360]) {
    await step(`${breite} px: Index mit Beträgen → Dokument trägt sie, Karte „Auszahlung 1.799,85 €“ + „Brutto 2.950,00 €“, Zeile nennt den Hauptbetrag`, async () => {
      const r = await ablauf(breite, { betraege: [{ rolle: "brutto", cent: 295000, quelle: "kern", sicher: true }, { rolle: "auszahlung", cent: 179985, quelle: "kern", sicher: true, haupt: true }] }, `Lohn Maerz ${breite}`);
      await r.page.screenshot({ path: path.join(ROOT, `docs/vorschau/betraege-125/karte-${breite}.png`), clip: await r.karte.boundingBox().then((b) => ({ x: 0, y: Math.max(0, b.y - 60), width: GROESSEN[breite].viewport.width, height: Math.min(GROESSEN[breite].viewport.height - Math.max(0, b.y - 60), b.height + 120) })) });
      await r.ctx.close();
      const ok = r.doc.betraege?.length === 2 && r.doc.betraege[0].rolle === "auszahlung" && r.sicht.haupt === "Auszahlung 1.799,85 €" && r.sicht.neben.join() === "Brutto 2.950,00 €"
        && /Auszahlung 1\.799,85 €/.test(r.tipp || "") && !/Betrag/.test(r.sicht.beschreibung) && !r.sicht.ueber && r.zeile.hoehe > 0 && r.zeile.hoehe <= 24;
      return soll(ok, { doc: r.doc.betraege, sicht: { ...r.sicht, zeile: undefined }, zeile: r.zeile, tipp: r.tipp }) && `${r.sicht.haupt} · ${r.sicht.neben.join()} · Zeile ${r.zeile.hoehe} px`;
    });
  }
  await step("Gegenprobe alter Index (nur `betrag`): Hauptbetrag ohne Rolle, keine weiteren Beträge", async () => {
    const r = await ablauf(1280, { betrag: "1.799,85 €" }, "Lohn Alt"); await r.ctx.close();
    return soll(r.doc.betraege?.length === 1 && r.doc.betraege[0].rolle === "betrag" && r.sicht.haupt === "1.799,85 €" && !r.sicht.neben.length, { doc: r.doc.betraege, sicht: { ...r.sicht, zeile: undefined } }) && `Karte „${r.sicht.haupt}“`;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Beträge mit Rolle (2.28.125)"));
