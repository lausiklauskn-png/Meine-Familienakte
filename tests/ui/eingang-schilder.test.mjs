// 2.28.115 Block F (Klaus 10.12.2026, Foto 2.28.114, Dokumente › Eingang, 1280 breit): rechts in der Eingangszeile lagen zwei Schilder
// übereinander („Brief 1 von 4“ über dem Stand) – unlesbar. Ursache: alle Schilder in derselben Rasterzelle. Probe: Stapel mit 4 Briefen,
// Teile stehen im Eingang; bei 1280 und 360 px überlappt kein Schild ein anderes, Titel und Schilder bleiben in der Zeile. Dabei gefunden:
// am Handy war der Text einer aufgeklappten Zeile 0 px breit (Knöpfe in einer unsichtbaren dritten Spalte) – Textspalte muss ≥ 120 px sein. Fotos mit
// EINGANG_FOTOS=1 nach tests/ui/_fotos/ (Belege 10.12.: docs/vorschau/eingang-schilder-2.28.115/). Erfundene Briefe.
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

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
/** Überlappungen je Eingangszeile: Schild mit Schild, Schild mit Titel/Angaben, irgendwas über den Rand der Zeile */
const messen = (page) => page.evaluate(() => {
  const schmal = [...document.querySelectorAll(".intake-queue-item .queue-copy")].filter((e) => e.getBoundingClientRect().width < 120).length;
  const r = (e) => e.getBoundingClientRect(); const ueber = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const funde = [];
  for (const z of document.querySelectorAll(".intake-queue-item .queue-zeile")) {
    const schilder = [...z.querySelectorAll(".badge")].filter((b) => b.offsetParent);
    const texte = [z.querySelector(".queue-zeile-titel"), z.querySelector(".queue-zeile-angaben")].filter(Boolean);
    for (let i = 0; i < schilder.length; i++) {
      for (let k = i + 1; k < schilder.length; k++) if (ueber(r(schilder[i]), r(schilder[k]))) funde.push(`„${schilder[i].textContent}“ über „${schilder[k].textContent}“`);
      for (const t of texte) if (ueber(r(schilder[i]), r(t))) funde.push(`„${schilder[i].textContent}“ über Text „${t.textContent.slice(0, 30)}“`);
      const zr = r(z), sr = r(schilder[i]); if (sr.right > zr.right + 1 || sr.left < zr.left - 1) funde.push(`„${schilder[i].textContent}“ über den Rand`);
    }
  }
  // B8: „Brief n von m“ steht je Zeile nur einmal (im Titel oder als Schild in der Unterzeile)
  const doppelt = [...document.querySelectorAll(".intake-queue-item .queue-zeile")].filter((z) => (z.innerText.match(/Brief \d+ von \d+/g) || []).length > 1).length;
  return { doppelt, schmal, zeilen: document.querySelectorAll(".intake-queue-item .queue-zeile").length, schilder: document.querySelectorAll(".intake-queue-item .queue-zeile .badge").length, teile: document.querySelectorAll("[data-stapel-teil]").length, funde, seitlich: document.documentElement.scrollWidth > innerWidth + 1 };
});

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, locale: "de-DE" });
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  const st = stapel([0, 1, 4, 7], { mitTrennblatt: true });
  await page.setInputFiles("[data-stapel-datei]", [{ name: "20261209-1349 Post.pdf", mimeType: "application/pdf", buffer: Buffer.from(await textPdf(page, st.seiten), "base64") }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-art]");
  await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
  await page.waitForSelector('[data-stapel-pruefen="Einordnen"]');
  await page.waitForFunction(() => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length === 4, null, { timeout: 300000 });
  await page.click("[data-stapel-schliessen]");
  await footer(page, "Eingang");
  await page.locator("[data-stapel-teil]").first().waitFor({ timeout: 30000 });
  const fotos = process.env.EINGANG_FOTOS ? new URL("./_fotos/", import.meta.url) : null; if (fotos) mkdirSync(fotos, { recursive: true });
  for (const breite of [1280, 360]) {
    await step(`${breite} px: kein Schild über einem anderen, über Titel/Angaben oder über dem Rand`, async () => {
      await page.setViewportSize({ width: breite, height: breite === 360 ? 780 : 900 }); await page.waitForTimeout(400);
      await page.locator(".intake-queue-item").first().scrollIntoViewIfNeeded();
      if (fotos) { await page.locator(".intake-queue-item").first().screenshot({ path: new URL(`eingang-schilder-${breite}.png`, fotos).pathname }) }
      const m = await messen(page);
      return soll(m.teile >= 4 && m.schilder >= 4 && !m.doppelt && !m.funde.length && !m.seitlich && !m.schmal, m) && `${m.zeilen} Zeilen, ${m.schilder} Schilder, 0 Überlappungen`;
    });
  }
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Eingang: Schilder lesbar (1280/360)"));
