// Paket 119 Punkt 10 (HS2 14.12.2026): Rückseiten nur mit AGB/Datenschutz/Rechtstexten sind kein neuer Brief.
// Stapel (Textebene, erfunden): Brief A · AGB-Rückseite mit eigener „Seite 1 von 1“ (ergibt sonst einen Schnitt) · Brief B.
// Ab Werk: AGB-Seite an Brief A angehängt → 2 Briefe (Gegenprobe ohne Erkennung: 3). „Weglassen“ → Seite weg, Wahl gemerkt (Lernpaar);
// nächster Stapel: AGB-Seite von selbst weggelassen. Gegenprobe: Merker gelöscht → wieder angehängt. Fotos 1280 und 360.
import path from "node:path";
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ROOT, ready, footer, step, soll, summary, collectErrors, fail } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
const BILDER = path.join(ROOT, "docs/vorschau/paket-119"); mkdirSync(BILDER, { recursive: true });
const MERKER = "familienakte-stapel-kleingedruckt-v1";

const stapelPdf = (page) => page.evaluate(async () => {
  if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = "wfpdf/pdf-lib.min.js"; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
  const { PDFDocument, StandardFonts } = window.PDFLib; const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
  const seite = (zeilen) => { const p = doc.addPage([595, 842]); zeilen.forEach((t, i) => p.drawText(t, { x: 60, y: 780 - i * 26, size: 12, font })); };
  seite(["Erfundene Stadtwerke Musterhausen", "Frau Erika Probe", "Musterweg 3", "12345 Musterstadt", "Musterstadt, 03.11.2026", "Betreff: Ihre Jahresabrechnung 2026", "Sehr geehrte Frau Probe,", "anbei erhalten Sie Ihre Jahresabrechnung.", "Mit freundlichen Grüßen", "Ihre Stadtwerke"]);
  seite(["Allgemeine Geschäftsbedingungen der Erfundenen Stadtwerke", "1. Geltungsbereich: diese AGB gelten für alle Verträge.", "2. Zahlungsbedingungen: zahlbar innerhalb von 14 Tagen.", "3. Eigentumsvorbehalt bis zur vollständigen Zahlung.", "4. Gerichtsstand ist Musterstadt.", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "Seite 1 von 1"]);
  seite(["Erfundene Versicherung AG", "Herrn Max Probe", "Musterweg 3", "12345 Musterstadt", "Musterstadt, 05.11.2026", "Betreff: Ihr Vertrag Nr. 4711", "Sehr geehrter Herr Probe,", "Ihre neue Police liegt bei.", "Mit freundlichen Grüßen", "Erfundene Versicherung"]);
  return Array.from(await doc.save());
});
let gewaehlt = null;
async function lesen(page, name) {
  if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  await page.setInputFiles("[data-stapel-datei]", [{ name, mimeType: "application/pdf", buffer: Buffer.from(await stapelPdf(page)) }]);
  // Paket 119 (11): der Name in „Gewählt“ ist ein sichtbarer Textlink (Fund am Foto: Ankreuzfeld nahm die ganze Breite, Name 0 px)
  gewaehlt = await page.locator("[data-stapel-schritt=waehlen] .stapel-datei-zeile [data-stapel-dateilink]").first().evaluate((el) => ({ breite: Math.round(el.getBoundingClientRect().width), text: el.textContent }));
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-briefe]", { timeout: 120000 });
  await page.waitForSelector("[data-stapel-seite='1']");
  return Number(await page.locator("[data-stapel-briefe]").getAttribute("data-stapel-briefe"));
}

try {
  for (const [name, ctx] of [["1280", { ...DESKTOP, viewport: { width: 1280, height: 800 } }], ["360", { ...DESKTOP, viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }]]) {
    const page = await (await browser.newContext(ctx)).newPage(); page.setDefaultTimeout(60000);
    const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await step(`${name}: AGB-Rückseite erkannt und an Brief 1 angehängt – 2 Briefe statt 3`, async () => {
      const n = await lesen(page, "Kleingedruckt 1.pdf");
      const schnitt = await page.locator("[data-schnitt='1']").getAttribute("data-schnitt-art");
      if (!await page.locator("[data-stapel-klein='1']").count()) return soll(false, { n, schnitt, klein: "nicht erkannt" });
      const art = await page.locator("[data-stapel-klein='1']").getAttribute("data-stapel-klein-art");
      await page.locator("[data-stapel-klein='1']").scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(BILDER, `kleingedruckt-${name}.png`) });
      // nichts über den Rand
      const rand = await page.locator("[data-stapel-klein='1']").evaluate((el) => { const r = el.getBoundingClientRect(); return r.right <= window.innerWidth + 0.5 && r.left >= -0.5; });
      return soll(n === 2 && art === "AGB" && schnitt === "aus" && rand, { n, art, schnitt, rand }) && `${n} Briefe, Seite 2 = ${art}, kein Schnitt davor`;
    });
    await step(`${name}: Paket 119 (11) – Dateiname ist ein fetter einzeiliger Textlink, öffnet die Vorschau über dem Fenster`, async () => {
      const l = page.locator("[data-stapel-dateilink='aktuell']");
      const st = await l.evaluate((el) => { const c = getComputedStyle(el); return { fett: Number(c.fontWeight) >= 700, zeile: c.whiteSpace === "nowrap", text: el.textContent }; });
      await l.click();
      await page.waitForSelector(".file-viewer-backdrop");
      const oben = await page.evaluate(() => { const v = document.querySelector(".file-viewer-backdrop"); const r = v.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!el && v.contains(el); });
      await page.click('.file-viewer-backdrop [aria-label="Vorschau schließen"]'); await page.waitForSelector(".file-viewer-backdrop", { state: "detached" });
      return soll(st.fett && st.zeile && st.text === "Kleingedruckt 1.pdf" && oben && gewaehlt?.breite > 60 && gewaehlt.text === "Kleingedruckt 1.pdf", { ...st, oben, gewaehlt }) && `„${st.text}“ fett, einzeilig, Vorschau oben; in „Gewählt“ ${gewaehlt.breite} px breit`;
    });
    await step(`${name}: Gegenprobe – Schnitt von Hand wieder setzen ergibt 3 Briefe (so war es ohne Erkennung), „Anhängen“ nimmt ihn wieder weg`, async () => {
      await page.click("[data-schnitt='1']");
      const drei = Number(await page.locator("[data-stapel-briefe]").getAttribute("data-stapel-briefe"));
      await page.click("[data-stapel-klein-anhaengen='1']");
      const zwei = Number(await page.locator("[data-stapel-briefe]").getAttribute("data-stapel-briefe"));
      return soll(drei === 3 && zwei === 2, { drei, zwei }) && "3 → 2";
    });
    await step(`${name}: „Weglassen“ lässt die Seite weg und merkt die Wahl (Lernpaar AGB → weglassen)`, async () => {
      await page.click("[data-stapel-klein-weglassen='1']");
      const weg = await page.locator("[data-stapel-seite='1'] [data-stapel-weg]").innerText();
      const lern = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), MERKER);
      await page.click("[data-stapel-schliessen]");
      return soll(/Kleingedrucktes/.test(weg) && lern.AGB?.wahl === "weglassen", { weg, lern }) && `${weg}; gemerkt ${JSON.stringify(lern)}`;
    });
    await step(`${name}: nächster Stapel – AGB-Rückseite von selbst weggelassen; Gegenprobe ohne Merker wieder angehängt`, async () => {
      await lesen(page, "Kleingedruckt 2.pdf");
      const weg = await page.locator("[data-stapel-seite='1'] [data-stapel-weg]").innerText().catch(() => "");
      await page.click("[data-stapel-schliessen]");
      await page.evaluate((k) => localStorage.removeItem(k), MERKER);
      await lesen(page, "Kleingedruckt 3.pdf");
      const ohne = await page.locator("[data-stapel-seite='1'] [data-stapel-weg]").count();
      await page.click("[data-stapel-schliessen]");
      return soll(/Kleingedrucktes/.test(weg) && ohne === 0, { weg, ohne }) && "gelernt: weggelassen · ohne Merker: angehängt";
    });
    await step(`${name}: keine Fehler in der Konsole`, async () => soll(!errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)).length, errors.join(" | ")));
  }
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel: Kleingedrucktes"));
