// 2.28.115 Block C (Klaus 10.12.2026, Schritt „Einordnen“): „✦ Mit KI einordnen“ geht den vorhandenen Weg (Maske, Datei/Kopieren, Plan zurück mit
// Rückweg-Prüfung). Zurück kommen Bereich und Absender als Vorschlag; nur ein nichtssagender Titel („20261209_1449 Brief 1 von 3“) wird zu
// „Absender – Art – Datum“, ein guter Titel bleibt. Marke „von KI“, „Stimmt“ bleibt aus (bestätigt wird von Hand). Erfundene Briefe, kein Netz.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";
import { readFile } from "node:fs/promises";

const app = await startApp();
const browser = await launchBrowser();
async function textPdf(page, seiten) {
  return page.evaluate(async (seiten) => {
    if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const { PDFDocument, StandardFonts } = window.PDFLib;
    const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
    const tb = await PDFDocument.load(new Uint8Array(await (await fetch(new URL("trennblatt-familienakte.pdf", document.baseURI))).arrayBuffer()));
    for (const s of seiten) {
      if (s.trennblatt) { const [p] = await doc.copyPages(tb, [0]); doc.addPage(p); continue; }
      const p = doc.addPage([595.28, 841.89]);
      for (const z of s.zeilen || []) { const gr = Math.round((z.gr || 1.6) / 100 * 595.28 * 0.75); p.drawText(z.text, { x: z.x / 100 * 595.28, y: 841.89 * (1 - z.y / 100) - gr, size: gr, font }); }
    }
    const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
  }, seiten);
}
const feld = (page, nr, f) => page.locator(`[data-stapel-karte="${nr}"] [data-feld=${f}]`);

try {
  const page = await (await browser.newContext({ ...DESKTOP, acceptDownloads: true })).newPage(); page.setDefaultTimeout(120000);
  await page.addInitScript(() => { window.open = () => null; });
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  const st = stapel([0, 3, 7], { mitTrennblatt: true });
  await page.setInputFiles("[data-stapel-datei]", [{ name: "Post KI.pdf", mimeType: "application/pdf", buffer: Buffer.from(await textPdf(page, st.seiten), "base64") }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-art]");
  await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
  await page.waitForSelector('[data-stapel-pruefen="Einordnen"]');
  await page.waitForFunction(() => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length === 3 && ![...document.querySelectorAll("[data-stapel-termine]")].some((e) => e.dataset.stapelTermine === "liest"), null, { timeout: 300000 });

  let guterTitel = "", auftrag = "";
  await step("„✦ Mit KI bearbeiten (3)“ › Sortieren: ohne Schlüssel Kopier-Weg mit Grund; Auftrag pseudonymisiert (keine Namen der Empfänger), Firmen lesbar", async () => {
    await feld(page, 1, "titel").fill("20261209_1449 Brief 1 von 3");
    guterTitel = await feld(page, 2, "titel").inputValue();
    // P3: Briefe anhaken („Alle“), „✦ Mit KI bearbeiten (3)“ › „Sortieren und benennen“; ohne Claude-Schlüssel geht es über das
    // Fenster der großen KI (Kopieren/Datei) – mit Meldung, warum (nie still)
    await page.check("[data-stapel-wahl-alle]");
    soll(/\(3\)/.test(await page.textContent("[data-stapel-ki-bearbeiten]")), "Zahl am Knopf");
    await page.click("[data-stapel-ki-bearbeiten]"); await page.click("[data-stapel-ki-einordnen]");
    const dlg = page.locator("[data-ki-sortieren]"); await dlg.waitFor();
    const grund = await page.locator("[data-stapel-schritt=einordnen] [data-stapel-hinweis]").innerText();
    soll(/Kein Claude-Schlüssel/.test(grund) && /Kopieren/.test(grund), grund);
    const [dl] = await Promise.all([page.waitForEvent("download"), dlg.locator("[data-ki-datei]").click()]);
    auftrag = await readFile(await dl.path(), "utf8");
    const draussen = ["Erika Muster", "Ole Beispiel", "Mia Probe", "Beispielweg 3", "Lindenallee 17"].filter((g) => auftrag.includes(g));
    soll(!draussen.length, "noch im Klartext: " + draussen.join(", "));
    return soll(/Stadtwerke Musterhausen/.test(auftrag) && /=== D03 ===/.test(auftrag), auftrag.slice(0, 400)) && `Auftrag ${auftrag.length} Zeichen, 3 Stücke`;
  });
  await step("Plan zurück: Karten bekommen Bereich und Absender, Marke „von KI“, „Stimmt“ bleibt aus", async () => {
    const dlg = page.locator("[data-ki-sortieren]");
    const teile = auftrag.split(/^=== (D\d+) ===$/m);
    const kenn = (re) => teile[teile.findIndex((t) => re.test(t)) - 1];
    const d1 = kenn(/Stadtwerke/), d2 = kenn(/Autohaus/), d3 = ["D01", "D02", "D03"].find((d) => d !== d1 && d !== d2); // „Probe“ ist auch ein Empfängername → in der Firma verdeckt (richtig so)
    soll(d1 && d2 && d3, { d1, d2, d3 });
    const plan = { plan: [
      { kennung: d1, bereich: "Energie & Versorgung", art: "Abrechnung", absender: "Stadtwerke Musterhausen", begruendung: "Strom.", sicher: "hoch" },
      { kennung: d2, bereich: "Auto & Mobilität", art: "Rechnung", absender: "Autohaus Erfunden", begruendung: "Inspektion.", sicher: "hoch" },
      { kennung: d3, bereich: "Versicherungen", art: "Brief", absender: "Versicherung Probe AG", begruendung: "Hausrat.", sicher: "mittel" }] };
    await dlg.locator("[data-ki-antwort]").fill("```json\n" + JSON.stringify(plan) + "\n```");
    await dlg.locator("[data-ki-lesen]").click();
    soll(await dlg.locator("[data-ki-zeile]").count() === 3, "Zeilen: " + await dlg.locator("[data-ki-zeile]").count());
    await dlg.locator("[data-ki-uebernehmen]").click(); await dlg.waitFor({ state: "detached" });
    const marken = await page.locator("[data-stapel-von-ki]").count();
    const abs = [await feld(page, 1, "absender").inputValue(), await feld(page, 2, "absender").inputValue(), await feld(page, 3, "absender").inputValue()];
    const ber = [await feld(page, 1, "bereich").inputValue(), await feld(page, 3, "bereich").inputValue()];
    const stimmt = await page.locator("[data-brief-stimmt][aria-pressed=true]").count();
    return soll(marken === 3 && abs[1] === "Autohaus Erfunden" && abs[2] === "Versicherung Probe AG" && ber[0] === "Energie & Versorgung" && ber[1] === "Versicherungen" && stimmt === 0, { marken, abs, ber, stimmt }) && "3 × von KI, 0 bestätigt";
  });
  await step("Nichtssagender Titel → „Absender – Art – Datum“; guter Titel bleibt", async () => {
    const t1 = await feld(page, 1, "titel").inputValue(), t2 = await feld(page, 2, "titel").inputValue();
    return soll(/^Stadtwerke Musterhausen – Abrechnung – \d\d\.\d\d\.2026$/.test(t1) && t2 === guterTitel, { t1, t2, guterTitel }) && t1;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel: Mit KI einordnen"));
