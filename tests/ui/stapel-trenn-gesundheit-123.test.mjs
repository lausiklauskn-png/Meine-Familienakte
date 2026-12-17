// HS4 17.12.2026 (H4): „Text mit KI prüfen“ im Schritt Trennen hatte keine Gesundheits-Schleuse – ein Arztbrief ging bei „Gesundheit
// verdeckt“ an die KI. Jetzt bleibt er hier („1 Gesundheitsunterlage nicht gesendet“), „Diese 1 jetzt mitsenden“ gilt nur für diesen Lauf.
// Gegenprobe: alter Stand (__trennGesundAlt) schickt den Befund mit. Erfundene Briefe, gestellte Claude-Schnittstelle, 1280 px.
import { startApp, launchBrowser, ready, footer, step, summary, fail, soll, internetAn } from "./_harness.mjs";
import { anthropicStellen, antwort, text, SCHLUESSEL } from "./_claude.mjs";

const app = await startApp();
const browser = await launchBrowser();
const zweiBriefe = (page, lib) => page.evaluate(async (lib) => {
  if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = lib; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
  const { PDFDocument, StandardFonts } = window.PDFLib; const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const zeilen of [["Stadtwerke Musterhausen", "Frau Erika Probe", "Musterweg 3", "12345 Musterstadt", "Musterstadt, 03.11.2026", "Betreff: Abschlag", "Ihre Kundennumrner bitte angeben.", "Mit freundlichen Grüßen", "", "", "Seite 1 von 1"],
    ["Praxis Dr. Rabenhorst", "Frau Erika Probe", "Musterweg 3", "12345 Musterstadt", "Musterstadt, 04.11.2026", "Betreff: Befund", "Diagnose: Asthma J45.9, Therapie fortsetzen.", "Mit freundlichen Grüßen", "", "", "Seite 1 von 1"]]) {
    const p = doc.addPage([595, 842]); zeilen.forEach((t, i) => p.drawText(t, { x: 60, y: 780 - i * 26, size: 12, font }));
  }
  return Array.from(await doc.save());
}, lib);
async function lauf(alt) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: "de-DE" });
  const page = await ctx.newPage(); page.setDefaultTimeout(60000);
  await page.addInitScript(() => { window.open = () => null; });
  if (alt) await page.addInitScript(() => { window.__trennGesundAlt = true; });
  const buch = await anthropicStellen(page);
  buch.drehbuch = async () => antwort([text("[]")]);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await internetAn(page);
  await page.locator(".ki-fab").click(); await page.locator("[data-ki-weg]").waitFor();
  await page.locator("[data-ki-weg-knopf=claude]").click();
  await page.locator("[data-claude-schluessel]").fill(SCHLUESSEL); await page.locator("[data-claude-schluessel-speichern]").click();
  await page.locator("[data-claude-bereit]").waitFor();
  await page.locator("[data-ki-weg] button[aria-label='Fenster schließen']").click();
  if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  await page.setInputFiles("[data-stapel-datei]", [{ name: "Trennen Gesundheit.pdf", mimeType: "application/pdf", buffer: Buffer.from(await zweiBriefe(page, new URL("wfpdf/pdf-lib.min.js", app.base).href)) }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-trenn-ki]");
  await page.click("[data-stapel-trenn-alle]");
  const vorher = buch.anfragen.length;
  await page.click("[data-stapel-trenn-ki-start]");
  await page.waitForFunction(() => !document.querySelector("[data-stapel-ki-lauf]") && (document.querySelector("[data-stapel-trenn-gesundheit]") || document.querySelector("[data-stapel-schritt=trennen] [data-stapel-hinweis]")?.innerText));
  await page.waitForTimeout(500);
  const hinaus = () => buch.anfragen.slice(vorher).map((a) => a.body.messages[0].content).join("\n");
  return { ctx, page, buch, vorher, hinaus };
}
try {
  const a = await lauf(false);
  await step("Arztbrief bleibt hier: „1 Gesundheitsunterlage nicht gesendet“, der Stadtwerke-Brief geht, kein Befund im Auftrag", async () => {
    const n = await a.page.locator("[data-stapel-trenn-gesundheit]").getAttribute("data-stapel-trenn-gesundheit");
    const h = a.hinaus();
    return soll(n === "1" && /Kundennumrner/.test(h) && !/Diagnose|J45|Rabenhorst/.test(h), { n, h: h.slice(0, 300) }) && `${n} zurück · Auftrag ohne Befund`;
  });
  await step("„Diese 1 jetzt mitsenden“ nach Rückfrage: nur dieser Lauf, dann geht der Befund mit", async () => {
    a.page.once("dialog", (d) => d.accept());
    const vor2 = a.buch.anfragen.length;
    await a.page.click("[data-stapel-trenn-gesundheit-frei]");
    await a.page.waitForFunction(() => !document.querySelector("[data-stapel-trenn-gesundheit]")); await a.page.waitForTimeout(1500);
    const h = a.buch.anfragen.slice(vor2).map((x) => x.body.messages[0].content).join("\n");
    const weg = !(await a.page.locator("[data-stapel-trenn-gesundheit]").count());
    return soll(/Diagnose/.test(h) && weg, { weg, h: h.slice(0, 200) }) && "Befund gesendet, Hinweis weg";
  });
  await a.ctx.close();
  const g = await lauf(true);
  await step("Gegenprobe alter Stand (__trennGesundAlt): der Befund geht beim ersten Tipp mit", async () => {
    const h = g.hinaus();
    return soll(/Diagnose/.test(h), h.slice(0, 200)) && "Befund im Auftrag (Lücke des alten Stands)";
  });
  await g.ctx.close();
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel: Gesundheit im Trenn-Schritt (2.28.123)"));
