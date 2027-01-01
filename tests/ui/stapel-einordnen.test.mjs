// 2.28.115 Block A (Klaus 10.12.2026, Schritt „Einordnen“): je Karte eine Vorschau der ersten Seite und „Ansehen“ (öffnet den Brief im
// PDF-Leser); „Stimmt“ ist ein Umschalter, oben „Alle bestätigen (n)“ und „Alle zurücknehmen (n)“ – nur, wenn sinnvoll. Vorher ließ sich nach
// „Alle bestätigen“ nichts zurücknehmen und man sah nicht, welcher Brief hinter einer Karte steckt. Erfundene Briefe mit Textschicht.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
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
const zahlBestaetigt = async (page) => Number(((await page.locator("[data-stapel-zahl]").innerText()).match(/(\d+) bestätigt/) || [])[1] || -1);

try {
  const page = await (await browser.newContext(DESKTOP)).newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  const st = stapel([1, 4, 6], { mitTrennblatt: true });
  await page.setInputFiles("[data-stapel-datei]", [{ name: "Post Einordnen.pdf", mimeType: "application/pdf", buffer: Buffer.from(await textPdf(page, st.seiten), "base64") }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-art]");
  await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
  await page.waitForSelector('[data-stapel-pruefen="Einordnen"]');
  await page.waitForFunction(() => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length === 3 && ![...document.querySelectorAll("[data-stapel-termine]")].some((e) => e.dataset.stapelTermine === "liest"), null, { timeout: 300000 });

  await step("Jede Karte zeigt eine Vorschau der ersten Seite und „Ansehen“", async () => {
    const minis = await page.locator("[data-stapel-mini] img").evaluateAll((l) => l.map((i) => i.naturalWidth > 0 && /^data:|^blob:/.test(i.src)));
    const ansehen = await page.locator("[data-stapel-ansehen]").count();
    return soll(minis.length === 3 && minis.every(Boolean) && ansehen === 3, { minis, ansehen }) && "3 Vorschauen, 3 × Ansehen";
  });
  await step("„Ansehen“ öffnet genau diesen Brief im PDF-Leser (Seitenzahl = Seiten des Briefs); ✕ schließt", async () => {
    await page.click('[data-stapel-ansehen="2"]');
    const v = page.locator('[data-stapel-ansicht="2"]'); await v.waitFor();
    await page.waitForFunction(() => document.querySelector('[data-stapel-ansicht="2"] [data-leser-seite] canvas.fertig'), null, { timeout: 15000 });
    const seiten = await v.locator("[data-leser-seite]").count();
    await page.click("[data-stapel-ansicht-zu]"); await v.waitFor({ state: "detached" });
    return soll(seiten >= 1 && seiten <= 3, { seiten }) && `${seiten} Seite(n)`;
  });
  await step("„Alle bestätigen (3)“ → 3 bestätigt; „Alle zurücknehmen (3)“ erscheint, „Alle bestätigen“ verschwindet", async () => {
    soll(!(await page.locator("[data-stapel-alle-zuruecknehmen]").count()), "„Alle zurücknehmen“ schon vor dem Bestätigen sichtbar");
    soll(/\(3\)/.test(await page.locator("[data-stapel-alle-stimmen]").innerText()), await page.locator("[data-stapel-alle-stimmen]").innerText());
    await page.click("[data-stapel-alle-stimmen]");
    return soll(await zahlBestaetigt(page) === 3 && await page.locator("[data-stapel-alle-zuruecknehmen]").count() === 1 && !(await page.locator("[data-stapel-alle-stimmen]").count()), await page.locator(".stapel-einordnen-kopf").innerText()) && "3 bestätigt";
  });
  await step("Nach „Alle bestätigen“ nimmt ein Tipp auf „Stimmt“ diesen Brief zurück (Umschalter); erneuter Tipp bestätigt wieder", async () => {
    const k = page.locator('[data-brief-stimmt="2"]');
    await k.click(); const aus = await k.getAttribute("aria-pressed"); const n1 = await zahlBestaetigt(page);
    await k.click(); const an = await k.getAttribute("aria-pressed"); const n2 = await zahlBestaetigt(page);
    return soll(aus === "false" && n1 === 2 && an === "true" && n2 === 3, { aus, n1, an, n2 }) && "3 → 2 → 3";
  });
  await step("„Alle zurücknehmen (3)“ → 0 bestätigt, nur noch „Alle bestätigen (3)“", async () => {
    await page.click("[data-stapel-alle-zuruecknehmen]");
    return soll(await zahlBestaetigt(page) === 0 && !(await page.locator("[data-stapel-alle-zuruecknehmen]").count()) && await page.locator("[data-stapel-alle-stimmen]").count() === 1, await page.locator(".stapel-einordnen-kopf").innerText()) && "0 bestätigt";
  });
  // 2.28.163: ist ein Kalender verbunden, steht an jedem Brief mit angehaktem Termin, wohin er noch geht; ohne Kalender, ohne Termin oder abgewählt steht nichts da
  await step("„Geht auch in: …“ steht nur an Briefen mit angehaktem Termin und nur mit verbundenem Kalender", async () => {
    const s = () => page.locator("[data-stapel-geht-auch]"), ohne = await s().count(), mit = await page.locator("[data-stapel-karte]").evaluateAll((l) => l.filter((k) => k.querySelector(".stapel-termin input[type=checkbox]:checked:not(:disabled)")).length);
    await page.evaluate(() => { localStorage.setItem("familienakte-kalender-v1", JSON.stringify({ anbieter: "google", kalenderId: "erfunden", kalenderName: "Familie Muster", erinnerungen: [], automatisch: false })); dispatchEvent(new Event("familienakte-kalender")); }); await page.waitForTimeout(300);
    const da = await s().count(), text = da ? await s().first().innerText() : ""; while (await page.evaluate(() => { const e = document.querySelector(".stapel-termin input[type=checkbox]:checked:not(:disabled)"); e?.click(); return !!e; })) await page.waitForTimeout(60); await page.waitForTimeout(200); const ab = await s().count();
    return soll(mit > 0 && ohne === 0 && da === mit && /Geht auch in: Google.* · Familie Muster/.test(text) && ab === 0, { mit, ohne, da, text, ab });
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel: Einordnen mit Vorschau und Umschalter"));
