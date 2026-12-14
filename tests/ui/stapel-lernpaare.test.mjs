// Paket 119 Punkt 7 (HS2 14.12.2026): ein übernommenes Lernpaar (hier „Kundennumrner“ → „Kundennummer“, wie es „Alle übernehmen“ in
// tests/ui/stapel-ki-bearbeiten.test.mjs anlegt) wirkt beim nächsten Lesen OHNE KI: ein gescanntes Blatt (Bild-PDF ohne Textschicht,
// echte Texterkennung) mit diesem Lesefehler kommt richtig heraus und ist markiert. Gegenprobe: ohne Lernpaar bleibt der Fehler stehen.
// Erfundener Brief, nur auf dem Gerät gemerkt.
import { readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
const src = readFileSync(new URL("./stapel-trennen.test.mjs", import.meta.url), "utf8");
const scanPdf = new Function(`return (${src.slice(src.indexOf("async function scanPdf"), src.indexOf("const datei =")).replace("async function scanPdf", "async function")})`)();
const LERNPAARE = "familienakte-stapel-lernpaare-v1";
const BLATT = [{ zeilen: [
  { text: "Stadtwerke Musterhausen", x: 10, y: 8, gr: 2.4 },
  { text: "Musterstraße 1, 12345 Musterstadt", x: 10, y: 20, gr: 2.0 },
  { text: "Ihre Kundennumrner bitte angeben", x: 10, y: 40, gr: 3.2 },
  { text: "Mit freundlichen Grüßen", x: 10, y: 60, gr: 2.0 },
] }];
async function lesen(page, name) {
  if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  await page.setInputFiles("[data-stapel-datei]", [{ name, mimeType: "application/pdf", buffer: Buffer.from(await scanPdf(page, BLATT), "base64") }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-briefe]", { timeout: 600000 });
  const r = await page.evaluate(() => { const z = window.__stapelProbe?.seiten?.[0]?.zeilen || []; const t = z.map((x) => x.text).join(" | "); const zeile = z.find((x) => /Kundennum/.test(x.text));
    return { t, markiert: !!zeile?.unsicher?.some((u) => zeile.text.slice(u.s, u.s + u.l) === "Kundennummer") }; });
  await page.click("[data-stapel-schliessen]");
  return r;
}

try {
  const page = await (await browser.newContext(DESKTOP)).newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await step("Gegenprobe ohne Lernpaar: die Texterkennung liest „Kundennumrner“ – der Fehler bleibt", async () => {
    await page.evaluate((k) => localStorage.removeItem(k), LERNPAARE);
    const r = await lesen(page, "Lernpaar ohne.pdf");
    return soll(/Kundennumrner/.test(r.t) && !/Kundennummer/.test(r.t), r.t) && r.t;
  });
  await step("Mit Lernpaar (aus „Alle übernehmen“): zweiter Lauf ohne KI liest „Kundennummer“, das Wort ist markiert", async () => {
    await page.evaluate((k) => localStorage.setItem(k, JSON.stringify([{ alt: "Kundennumrner", neu: "Kundennummer", n: 1 }])), LERNPAARE);
    const r = await lesen(page, "Lernpaar mit.pdf");
    return soll(/Kundennummer/.test(r.t) && !/Kundennumrner/.test(r.t) && r.markiert, r) && r.t;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel: Lernpaare beim nächsten Lesen"));
