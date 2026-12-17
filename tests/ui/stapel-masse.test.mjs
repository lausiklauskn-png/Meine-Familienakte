// Stapel prüfen in Masse (Klaus 09.12.2026: „in 30ern oder mehr Dokumenten … nicht Einzelblätter“): ein Ordner mit ≥ 30 PDFs auf einmal,
// ein Stapel-PDF mit ≥ 30 Briefen / ≥ 100 Seiten, alle Seiten gelesen, Abbrechen und Fortsetzen ohne Neubeginn, Einordnen mit
// „nur unsichere“, „Alle bestätigen“, Ablegen aller Briefe. Briefe erfunden (tests/ui/_stapel-briefe.mjs), hier mit Textschicht
// (schnell, ohne Texterkennung); die Laufzeit mit Texterkennung misst STAPEL_MASSE_OCR=1 (Bild-PDF ohne Textschicht).
// In der CI verkleinert (Zeit): 12 PDFs, Stapel 12 Briefe; voll mit STAPEL_VOLL=1 oder außerhalb der CI.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const VOLL = !!process.env.STAPEL_VOLL || !process.env.CI;
const ORDNER_ZAHL = VOLL ? 32 : 12, STAPEL_BRIEFE = VOLL ? 40 : 12;
const app = await startApp();
const browser = await launchBrowser();

/** PDF mit Textschicht (pdf-lib, Helvetica) – Trennblatt als echte Seite aus public/trennblatt-familienakte.pdf. */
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
const folge = (n) => Array.from({ length: n }, (_, i) => i % 10);
/** Jeder Brief eigen (Aktenzeichen je Nummer) – sonst wären Brief 1 und 11 dieselbe Datei und die Akte legte sie zu Recht nicht doppelt ab. */
const eigen = (st, nr) => ({ ...st, seiten: st.seiten.map((s) => s.zeilen ? { ...s, zeilen: [...s.zeilen, { text: `Unser Zeichen Probe-${nr}-${s.zeilen.length}`, y: 92, x: 12, gr: 1.2 }] } : s) });
async function werkzeug(page) { if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang"); await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen"))); await page.waitForSelector('[data-stapel-pruefen="Wählen"]'); }
/** sichtbarer Kurztext der Laufzeile + ganzer Stand aus dem title (seit 2.28.123 kurz: „liest S. 12/30“). */
const standVoll = () => { const p = document.querySelector("[data-stapel-stand]"); if (!p) return ""; const t = p.querySelector("[data-stapel-stand-text]"); return `${p.textContent || ""} ${t?.getAttribute("title") || ""}`; };
const einordnenFertig = (page, n, ms) => page.waitForFunction((n) => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length === n && ![...document.querySelectorAll("[data-stapel-termine]")].some((e) => e.dataset.stapelTermine === "liest"), n, { timeout: ms, polling: 1000 });

try {
  const page = await (await browser.newContext(DESKTOP)).newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await werkzeug(page);

  await step(`Ordner mit ${ORDNER_ZAHL} PDFs auf einmal: „Ordner wählen“ nimmt alle, „Alle übrigen übernehmen“ ohne Einzelansicht`, async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "stapel-ordner-"));
    for (let i = 0; i < ORDNER_ZAHL; i++) { const st = eigen(stapel([i % 10]), i); writeFileSync(path.join(dir, `Altakte ${String(i + 1).padStart(2, "0")}.pdf`), Buffer.from(await textPdf(page, st.seiten), "base64")); }
    writeFileSync(path.join(dir, "notiz.txt"), "keine PDF");
    await page.setInputFiles("[data-stapel-ordner]", dir);
    const zahl = await page.locator('[data-stapel-schritt="waehlen"] .stapel-zwischen').last().innerText();
    soll(new RegExp(`Gewählt \\(${ORDNER_ZAHL}\\)`).test(zahl), zahl);
    const t0 = Date.now();
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector("[data-stapel-art]");
    await page.click("[data-stapel-rest]");
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]', { timeout: 600000 });
    await einordnenFertig(page, ORDNER_ZAHL, 900000);
    return `${zahl.replace(/\s+/g, " ")} · gelesen und angelegt in ${Math.round((Date.now() - t0) / 1000)} s`;
  });
  await step("Einordnen bei vielen Briefen: Zähler, Filter „nur unsichere“, „Alle bestätigen“, Ablegen aller", async () => {
    const vorher = await page.locator("[data-stapel-zahl]").innerText();
    await page.check("[data-stapel-nur-unsicher]");
    const unsicher = await page.locator("[data-stapel-karte]").count();
    await page.uncheck("[data-stapel-nur-unsicher]");
    soll(unsicher === ORDNER_ZAHL, { unsicher, hinweis: "ohne Trennblatt ist jeder Brief ein Vorschlag" });
    await page.click("[data-stapel-alle-stimmen]");
    const nachher = await page.locator("[data-stapel-zahl]").innerText();
    const t0 = Date.now();
    await page.click("[data-stapel-ablegen]");
    await page.waitForSelector("[data-stapel-ergebnis]", { timeout: 900000 });
    const e = await page.locator("[data-stapel-ergebnis]").innerText();
    const fehlerListe = await page.locator('[data-stapel-schritt="ablegen"] .form-error').allInnerTexts();
    soll(new RegExp(`^${ORDNER_ZAHL} Briefe abgelegt`).test(e) && new RegExp(`${ORDNER_ZAHL} bestätigt`).test(nachher), { e, nachher, fehler: fehlerListe.slice(0, 3) });
    await page.click("[data-stapel-fertig]");
    return `${vorher} → ${nachher} · nur unsichere: ${unsicher} · ${e} (Ablegen ${Math.round((Date.now() - t0) / 1000)} s)`;
  });

  const st = (() => { const roh = stapel(folge(STAPEL_BRIEFE), { mitTrennblatt: true }); let nr = 0; return { ...roh, seiten: roh.seiten.map((s) => s.zeilen ? eigen({ seiten: [s] }, nr++).seiten[0] : s) }; })();
  await step(`Stapel-PDF mit ${STAPEL_BRIEFE} Briefen und ${st.seiten.length} Seiten: Abbrechen mitten im Lesen, danach geht es dort weiter (nicht von vorn)`, async () => {
    await werkzeug(page);
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Altakte Stapel.pdf", mimeType: "application/pdf", buffer: Buffer.from(await textPdf(page, st.seiten), "base64") }]);
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    const halt = Math.floor(st.seiten.length * 0.4);
    await page.waitForFunction(({ h, f }) => { const m = new Function(`return (${f})()`)().match(/Seite (\d+) von/); return m && Number(m[1]) >= h; }, { h: halt, f: standVoll.toString() }, { timeout: 300000, polling: 50 });
    const beimHalt = await page.evaluate(`(${standVoll})()`);
    await page.click("[data-stapel-abbrechen]");
    await page.waitForSelector("[data-stapel-hinweis]", { timeout: 60000 });
    const t0 = Date.now();
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForFunction((f) => /fortgesetzt/.test(new Function(`return (${f})()`)()) || !!document.querySelector("[data-stapel-art]"), standVoll.toString(), { timeout: 300000, polling: 50 });
    const weiter = await page.evaluate(`(${standVoll})() || document.querySelector("[data-stapel-art]")?.innerText || ""`);
    await page.waitForSelector("[data-stapel-art]", { timeout: 600000 });
    const art = await page.locator("[data-stapel-art]").innerText();
    const schnitte = await page.$$eval("[data-schnitt]", (b) => b.filter((x) => x.dataset.schnittArt !== "aus").map((x) => Number(x.dataset.schnitt)));
    const weg = await page.$$eval("[data-stapel-weg]", (w) => w.map((e) => Number(e.closest("[data-stapel-seite]").dataset.stapelSeite)));
    soll(/fortgesetzt/.test(weiter) && schnitte.join() === st.wahr.schnitte.join() && weg.join() === st.wahr.weg.join() && new RegExp(`${st.seiten.length} Seiten · ${STAPEL_BRIEFE} Briefe`).test(art), { beimHalt, weiter, art, schnitte: schnitte.length, soll: st.wahr.schnitte.length });
    return `${beimHalt.replace(/\s*Abbrechen/, "")} → abgebrochen → „${weiter.replace(/\s*Abbrechen/, "").trim()}“ → ${art} (Rest ${Math.round((Date.now() - t0) / 1000)} s)`;
  });
  await step(`Trennen in ${STAPEL_BRIEFE} Briefe, alle einordnen und ablegen`, async () => {
    await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]', { timeout: 300000 });
    await einordnenFertig(page, STAPEL_BRIEFE, 900000);
    await page.click("[data-stapel-alle-stimmen]");
    await page.click("[data-stapel-ablegen]");
    await page.waitForSelector("[data-stapel-ergebnis]", { timeout: 900000 });
    const e = await page.locator("[data-stapel-ergebnis]").innerText();
    return soll(new RegExp(`^${STAPEL_BRIEFE} Briefe abgelegt, [1-9]\\d* Termine eingetragen`).test(e), e) && e;
  });
  // Klaus 09.12. (über die Hauptsitzung): nach dem Start per Tipp läuft alles bis zur ersten Bestätigung im Hintergrund weiter,
  // das Fenster ist zu, am Ende kommt „n Briefe bereit zum Prüfen“ – „Prüfen“ öffnet sofort bei Schritt 2 (nichts wird neu gelesen).
  const hg = (() => { const roh = stapel([3, 7, 1, 9], { mitTrennblatt: false }); let nr = 100; return { ...roh, seiten: roh.seiten.map((s) => s.zeilen ? eigen({ seiten: [s] }, nr++).seiten[0] : s) }; })();
  await step("Im Hintergrund vorbereiten: Fenster zu, Meldung „4 Briefe bereit zum Prüfen“, „Prüfen“ öffnet bei Schritt 2", async () => {
    await page.click("[data-stapel-fertig]").catch(() => undefined);
    await page.waitForSelector("[data-stapel-pruefen]", { state: "detached" });
    await werkzeug(page);
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Post Hintergrund.pdf", mimeType: "application/pdf", buffer: Buffer.from(await textPdf(page, hg.seiten), "base64") }]);
    await page.click("[data-stapel-hintergrund]");
    await page.waitForSelector("[data-stapel-pruefen]", { state: "detached", timeout: 30000 });
    const knopf = page.locator('[data-meldung-knopf="familienakte:stapel-pruefen-oeffnen"]');
    await knopf.waitFor({ timeout: 300000 });
    const meldung = await knopf.locator("xpath=ancestor::*[contains(@class, \"global-activity-row\")][1]").innerText(); // Knöpfe stehen seit 2.28.121 in .activity-knoepfe
    const t0 = Date.now(); await knopf.click();
    await page.waitForSelector('[data-stapel-schritt="trennen"] [data-stapel-art]', { timeout: 5000 });
    const art = await page.locator("[data-stapel-art]").innerText(); const ms = Date.now() - t0;
    soll(/4 Briefe bereit zum Prüfen/.test(meldung) && /4 Briefe/.test(art) && ms < 5000, { meldung, art, ms });
    await page.click("[data-stapel-schliessen]");
    return `${meldung.replace(/\s+/g, " ").trim()} → „Prüfen“ → ${art} nach ${ms} ms`;
  });
  await step("Gegenprobe: läuft noch etwas im Hintergrund, zeigt das Werkzeug den Stand und startet keinen zweiten Auftrag", async () => {
    await werkzeug(page);
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Post Hintergrund 2.pdf", mimeType: "application/pdf", buffer: Buffer.from(await textPdf(page, st.seiten), "base64") }]);
    await page.click("[data-stapel-hintergrund]");
    await page.waitForSelector("[data-stapel-pruefen]", { state: "detached", timeout: 30000 });
    await werkzeug(page);
    const stand = await page.locator("[data-stapel-im-hintergrund]").innerText({ timeout: 10000 }).catch(() => "");
    const gesperrt = await page.locator("[data-stapel-hintergrund]").isDisabled();
    await page.click("[data-stapel-schliessen]");
    await page.locator('[data-meldung-knopf="familienakte:stapel-pruefen-oeffnen"]').waitFor({ timeout: 600000 });
    return soll(/Im Hintergrund/.test(stand) && gesperrt, { stand, gesperrt }) && stand.replace(/\s+/g, " ").trim();
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });

  if (process.env.STAPEL_MASSE_OCR) {
    // Laufzeit mit Texterkennung: Bild-PDF ohne Textschicht (wie vom Scanner), ≥ 100 Seiten
    const src = (await import("node:fs")).readFileSync(new URL("./stapel-trennen.test.mjs", import.meta.url), "utf8");
    const scanPdf = new Function(`return (${src.slice(src.indexOf("async function scanPdf"), src.indexOf("const datei =")).replace("async function scanPdf", "async function")})`)();
    const gross = stapel(folge(40), { mitTrennblatt: true });
    await step(`Laufzeit mit Texterkennung: ${gross.seiten.length} gescannte Seiten (40 Briefe mit Trennblatt)`, async () => {
      await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await werkzeug(page);
      await page.setInputFiles("[data-stapel-datei]", [{ name: "Scan gross.pdf", mimeType: "application/pdf", buffer: Buffer.from(await scanPdf(page, gross.seiten), "base64") }]);
      const t0 = Date.now();
      await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
      await page.waitForSelector("[data-stapel-art]", { timeout: 3600000 });
      const s = (Date.now() - t0) / 1000;
      const art = await page.locator("[data-stapel-art]").innerText();
      const speicher = await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null);
      console.log(`LAUFZEIT ${gross.seiten.length} Seiten: ${Math.round(s)} s (${(s / gross.seiten.length).toFixed(1)} s je Seite, je 100 Seiten ${Math.round(s / gross.seiten.length * 100)} s) · JS-Speicher danach ${speicher} MB`);
      return soll(new RegExp(`${gross.seiten.length} Seiten · 40 Briefe`).test(art), art) && `${art} · ${Math.round(s)} s · ${speicher} MB`;
    });
  }
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel prüfen in Masse"));
