// 2.28.114 (Klaus 10.12.2026, 40-Seiten-Stapel): beim Prüfen ganz unten sprang die Ansicht zurück auf Seite 1, und oben waren schon bestätigte
// Wörter wieder markiert. Ursachen: bei aktiver Suche sprang der Leser nach jeder Bestätigung zum ersten Treffer (Seiten geändert → Treffer neu →
// „zeige Treffer 1“); beim Korrigieren gingen die Wort-Boxen der übrigen Wörter der Zeile verloren. Jetzt: Ansicht bleibt stehen, jede
// Bestätigung steht sofort in den gemerkten Seiten, beim Wiederöffnen geht es an der letzten Stelle weiter (auch nach Neuladen).
// Gescannte erfundene Briefe (Bild-PDF, echte Texterkennung); die Probe hebt die Grenze für „unsicher“ an.
import { readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { directoryPickerStub } from "./_stubs.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const src = readFileSync(new URL("./stapel-trennen.test.mjs", import.meta.url), "utf8");
const scanPdf = new Function(`return (${src.slice(src.indexOf("async function scanPdf"), src.indexOf("const datei =")).replace("async function scanPdf", "async function")})`)();
const zahl = (page) => page.locator("[data-leser-unsicher-zahl]").getAttribute("data-leser-unsicher-zahl", { timeout: 3000 }).then(Number).catch(() => 0);
/** oberste sichtbare Seite im Leser */
const seiteOben = (page) => page.evaluate(() => { const b = document.querySelector(".pl-band"); const oben = b.scrollTop + b.clientHeight * 0.3; let i = 0; for (const el of b.querySelectorAll("[data-leser-seite]")) if (el.offsetTop <= oben) i = Number(el.dataset.leserSeite); return i; });

try {
  const ctx = await browser.newContext(DESKTOP); await ctx.addInitScript(directoryPickerStub); await ctx.addInitScript("globalThis.__unsicherUnter = 93; globalThis.__unsicherFilterAus = true; /* erzwungene Markierungen, Filter von 2.28.115 aus */");
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const datei = [{ name: "Scan Stelle.pdf", mimeType: "application/pdf", buffer: Buffer.from(await scanPdf(page, stapel([2, 5, 7, 1, 9]).seiten), "base64") }];
  const oeffnen = async () => {
    if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen"))); await page.setInputFiles("[data-stapel-datei]", datei);
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]'); await page.waitForSelector("[data-stapel-art]", { timeout: 600000 }); await page.waitForTimeout(600);
  };
  const zu = async () => { await page.click("[data-stapel-schliessen]"); await page.waitForSelector("[data-stapel-pruefen]", { state: "detached" }); };
  await oeffnen();
  const n0 = await zahl(page); const letzte = await page.locator("[data-leser-seite]").count() - 1;
  let ersteMarke = "", letzteMarke = "";

  await step("Wort auf Seite 1 bestätigen, dann Suche aktiv lassen und ganz nach unten", async () => {
    const m = page.locator('[data-leser-seite="0"] [data-leser-unsicher]').first(); ersteMarke = await m.getAttribute("data-leser-unsicher");
    await m.click(); await page.click("[data-leser-wort-stimmt]");
    await page.fill("[data-leser-suche]", "Probe"); await page.waitForTimeout(400);
    return soll(n0 > 3 && await zahl(page) === n0 - 1, { n0, jetzt: await zahl(page) }) && `${n0} → ${n0 - 1}, Suche „Probe“ aktiv`;
  });
  await step(`Unten (letzte Seite mit unsicherem Wort, ${letzte + 1} Seiten) ein Wort bestätigen: die Ansicht bleibt unten – kein Sprung auf Seite 1 (Gegenprobe alter Stand: Sprung)`, async () => {
    // letzte sichtbare Markierung (weggelassene Seiten tragen keine) – Seite ganz unten im Stapel
    const m = page.locator("[data-leser-unsicher]:visible").last();
    await m.evaluate((el) => el.scrollIntoView({ block: "center" })); await page.waitForTimeout(800);
    letzteMarke = await m.getAttribute("data-leser-unsicher"); const vorher = await seiteOben(page);
    await m.click(); await page.click("[data-leser-wort-stimmt]"); await page.waitForTimeout(800);
    const nachher = await seiteOben(page);
    soll(vorher > 1 && Math.abs(nachher - vorher) <= 1 && await zahl(page) === n0 - 2, { vorher, nachher, zahl: await zahl(page) });
    await page.fill("[data-leser-suche]", "");
    return `Seite ${vorher + 1} → bleibt ${nachher + 1}`;
  });
  await step("Fenster zu und wieder auf: weiter an der letzten Stelle, beide Wörter bleiben bestätigt", async () => {
    const stelle = await seiteOben(page);
    await zu(); await oeffnen();
    const wieder = await seiteOben(page);
    const n = await zahl(page); const weg = !(await page.locator(`[data-leser-unsicher="${ersteMarke}"]`).count()) && !(await page.locator(`[data-leser-unsicher="${letzteMarke}"]`).count());
    soll(stelle > 1 && Math.abs(wieder - stelle) <= 1 && n === n0 - 2 && weg, { stelle, wieder, n, weg });
    return `Seite ${wieder + 1}, ${n} unsicher`;
  });
  await step("Nach Neuladen der App: wieder an der Stelle, Bestätigungen gemerkt (Gegenprobe: nicht wieder markiert)", async () => {
    const stelle = await seiteOben(page);
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await oeffnen();
    const wieder = await seiteOben(page); const n = await zahl(page);
    const weg = !(await page.locator(`[data-leser-unsicher="${ersteMarke}"]`).count()) && !(await page.locator(`[data-leser-unsicher="${letzteMarke}"]`).count());
    soll(stelle > 1 && Math.abs(wieder - stelle) <= 1 && n === n0 - 2 && weg, { stelle, wieder, n, weg });
    return `Seite ${wieder + 1}, ${n} unsicher`;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel: Stelle und Bestätigungen bleiben"));
