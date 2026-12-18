// 2.28.127 Vorschau H (HS5/Klaus 18.12.2026): „Trennstellen von Claude prüfen“ im Schritt Trennen. Nur bei unsicherem Stapel, nur auf Tipp,
// pseudonymisiert; Claude ändert nie selbst (Übernehmen/Verwerfen); Gesundheit ab Werk nicht; Fehler mit Grund am roten „Claude prüfen?“.
// Gegenprobe: alter Stand (__trennClaudeAlt) hat keinen Knopf. Erfundene Briefe, gestellte Claude-Schnittstelle, Fotos 360 und 1280.
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, ready, footer, step, summary, fail, soll, internetAn } from "./_harness.mjs";
import { anthropicStellen, antwort, text, SCHLUESSEL } from "./_claude.mjs";

const FOTO = new URL("../../docs/vorschau/trennstellen-127/", import.meta.url).pathname; mkdirSync(FOTO, { recursive: true });
const app = await startApp();
const browser = await launchBrowser();
const STAPEL = [
  ["Stadtwerke Musterhausen", "Frau Erika Probe", "Musterweg 3", "12345 Musterstadt", "Musterstadt, 03.11.2026", "Betreff: Jahresabrechnung", "Kundennummer 88 1234", "Seite 1 von 2"],
  ["Seite 2 von 2", "Verbrauch Strom 2.410 kWh", "Kundennummer 88 1234", "Gesamtbetrag 412,50 €"],
  ["Finanzamt Beispielstadt", "Frau Erika Probe", "Musterweg 3", "12345 Musterstadt", "Beispielstadt, 05.11.2026", "Betreff: Bescheid für 2025", "Seite 1 von 1"],
  ["Hausverwaltung Ahorn GmbH", "Frau Erika Probe", "Musterweg 3", "12345 Musterstadt", "Musterstadt, 07.11.2026", "Betreff: Nebenkostenabrechnung 2025", "Seite 1 von 1"],
];
const GESUND = [
  ["Praxis Dr. Rabenhorst", "Frau Erika Probe", "Musterweg 3", "12345 Musterstadt", "Musterstadt, 04.11.2026", "Betreff: Befund", "Diagnose: Asthma J45.9, Therapie fortsetzen.", "Seite 1 von 1"],
  ["Stadtwerke Musterhausen", "Frau Erika Probe", "Musterweg 3", "12345 Musterstadt", "Musterstadt, 03.11.2026", "Betreff: Abschlag", "Seite 1 von 1"],
];
const pdf = (page, lib, seiten) => page.evaluate(async ({ lib, seiten }) => {
  if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = lib; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
  const { PDFDocument, StandardFonts } = window.PDFLib; const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const zeilen of seiten) { const p = doc.addPage([595, 842]); zeilen.forEach((t, i) => p.drawText(t, { x: 60, y: 780 - i * 26, size: 12, font })); }
  return Array.from(await doc.save());
}, { lib, seiten });
/** Drehbuch: erste Trennstelle „weg“, eine fehlende „neu“ (erste Seite ohne Stelle nach Seite 1), sonst „stimmt“ – aus dem Auftrag gelesen. */
const urteil = (auftrag) => {
  const stellen = ((/VOR dieser Seite\): ([\d, ]+)/.exec(auftrag) || [])[1] || "").split(",").map((x) => Number(x.trim())).filter(Boolean);
  const gezeigt = [...auftrag.matchAll(/### Seite (\d+)\n(?!\(zurückgehalten\))/g)].map((m) => Number(m[1]));
  const neu = gezeigt.find((s) => s > 1 && !stellen.includes(s));
  return JSON.stringify([...stellen.map((v, j) => ({ vor: v, urteil: j === 0 ? "weg" : "stimmt", grund: j === 0 ? "setzt den Brief davor fort" : "neuer Briefkopf" })), ...(neu ? [{ vor: neu, urteil: "neu", grund: "eigener Briefkopf" }] : [])]);
};
async function oeffnen(breite, { alt = false, seiten = STAPEL, drehbuch } = {}) {
  const ctx = await browser.newContext({ viewport: { width: breite, height: breite < 500 ? 740 : 800 }, deviceScaleFactor: 1, locale: "de-DE" });
  const page = await ctx.newPage(); page.setDefaultTimeout(60000);
  await page.addInitScript(() => { window.open = () => null; });
  if (alt) await page.addInitScript(() => { window.__trennClaudeAlt = true; });
  const buch = await anthropicStellen(page);
  buch.drehbuch = drehbuch || (async (body) => antwort([text(urteil(body.messages[0].content))]));
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await internetAn(page);
  await page.locator(".ki-fab").click(); await page.locator("[data-ki-weg]").waitFor();
  await page.locator("[data-ki-weg-knopf=claude]").click();
  await page.locator("[data-claude-schluessel]").fill(SCHLUESSEL); await page.locator("[data-claude-schluessel-speichern]").click();
  await page.locator("[data-claude-bereit]").waitFor();
  await page.locator("[data-ki-weg] button[aria-label='Fenster schließen']").click();
  if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  await page.setInputFiles("[data-stapel-datei]", [{ name: "scan_0042.pdf", mimeType: "application/pdf", buffer: Buffer.from(await pdf(page, new URL("wfpdf/pdf-lib.min.js", app.base).href, seiten)) }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-briefe]");
  await page.waitForTimeout(400);
  return { ctx, page, buch };
}
const briefe = (page) => page.locator("[data-stapel-briefe]").getAttribute("data-stapel-briefe").then(Number);
try {
  for (const breite of [1280, 360]) {
    const { ctx, page, buch } = await oeffnen(breite);
    let vorher = 0;
    await step(`${breite} px: unsicherer Stapel (ohne Trennblatt) → Knopf „Trennstellen von Claude prüfen“, noch nichts gesendet`, async () => {
      await page.locator("[data-stapel-claude-start]").waitFor(); vorher = await briefe(page);
      await page.locator("[data-stapel-claude-start]").scrollIntoViewIfNeeded(); await page.screenshot({ path: `${FOTO}vorher-${breite}.png` });
      return soll(buch.anfragen.length === 0 && vorher >= 2, { n: buch.anfragen.length, vorher }) && `${vorher} Briefe, 0 Anfragen`;
    });
    await step(`${breite} px: Tipp → pseudonymisiert an Claude, Ergebnis als Vorschläge, Linien unverändert`, async () => {
      await page.click("[data-stapel-claude-start]"); await page.locator("[data-stapel-claude-ergebnis]").waitFor();
      const hin = buch.anfragen.map((a) => a.body.messages[0].content).join("\n");
      const summe = await page.locator("[data-stapel-claude-summe]").innerText();
      const marken = await page.locator("[data-claude-mark]").count();
      await page.locator("[data-stapel-claude-ergebnis]").scrollIntoViewIfNeeded(); await page.screenshot({ path: `${FOTO}ergebnis-${breite}.png` });
      return soll(buch.anfragen.length === 1 && !/Erika|Probe|Musterweg/.test(hin) && /Stadtwerke Musterhausen/.test(hin) && /1 fehlt · 1 zu viel/.test(summe) && marken >= 2 && await briefe(page) === vorher,
        { summe, marken, hin: hin.slice(0, 300) }) && `${summe} · ${marken} Marken · Name verdeckt`;
    });
    await step(`${breite} px: „Übernehmen“ (zu viel) ändert die Linie, „Verwerfen“ (fehlt) nicht`, async () => {
      await page.locator("[data-stapel-claude-uebernehmen$='-weg']").click(); const n1 = await briefe(page);
      await page.locator("[data-stapel-claude-verwerfen$='-neu']").click(); const n2 = await briefe(page);
      const offen = await page.locator("[data-stapel-claude-vorschlag]").count();
      return soll(n1 === vorher - 1 && n2 === n1 && offen === 0, { vorher, n1, n2, offen }) && `${vorher} → ${n1} Briefe, Verwerfen: ${n2}`;
    });
    await ctx.close();
  }
  { const { ctx, page, buch } = await oeffnen(1280, { seiten: GESUND });
    await step("Gesundheit: Befund im Stapel → nichts gesendet, „Diesen Stapel jetzt mitsenden“", async () => {
      await page.click("[data-stapel-claude-start]"); await page.locator("[data-stapel-claude-gesundheit]").waitFor();
      return soll(buch.anfragen.length === 0, buch.anfragen.length) && "0 Anfragen";
    });
    await ctx.close(); }
  { const { ctx, page } = await oeffnen(1280, { drehbuch: async () => ({ status: 500, body: { type: "error", error: { type: "api_error", message: "Dienst überlastet" } } }) });
    await step("Fehler nie still: roter Knopf „Claude prüfen?“ mit Grund, Linien unverändert", async () => {
      const vorher = await briefe(page);
      await page.click("[data-stapel-claude-start]"); await page.locator("[data-stapel-claude-fehler]").waitFor();
      const g = await page.locator("[data-stapel-claude-fehler]").innerText(); const k = await page.locator("[data-stapel-claude-start]").innerText();
      return soll(/nichts geändert/.test(g) && k.includes("Claude prüfen?") && await briefe(page) === vorher, { g, k }) && g.slice(0, 80);
    });
    await ctx.close(); }
  { const { ctx, page } = await oeffnen(1280, { alt: true });
    await step("Gegenprobe alter Stand (__trennClaudeAlt): kein Knopf „Trennstellen prüfen“", async () => {
      const n = await page.locator("[data-stapel-claude-start]").count();
      return soll(n === 0, n) && "kein Knopf (Lücke des alten Stands)";
    });
    await ctx.close(); }
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel: Trennstellen von Claude prüfen (2.28.127)"));
