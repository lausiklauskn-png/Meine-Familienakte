// Knopfmaß-Zusatz „Handy“ über alle Ansichten mit Aktionszeilen (HS2 14.12.2026): Eingang, Bibliothek, Vorgänge (Liste und offener
// Vorgang), Fristen, Tresor & Backup, Steuermappe – bei 360×740 und 1280×800. Je Ansicht: jede Aktionszeile ≤ 40 px hoch, nichts läuft
// über, kein Knopf außer dem Hauptknopf breiter als 33 %, jeder Knopf mit Namen; übrige Knopfgruppen höchstens zwei Reihen.
// Gegenprobe je Ansicht mit Aktionszeile: ein absichtlich fetter Testknopf wird erkannt. Stapelkarten gehören dem Stapel-Paket (Hauptstrang).
import { startApp, launchBrowser, ready, zuSeite, step, soll, fail, summary, collectErrors } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { aktionszeilenPruefen, knopfgruppenPruefen } from "./_aktionszeile.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  for (const [name, w, h] of [["360", 360, 740], ["1280", 1280, 800]]) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: "de-DE", serviceWorkers: "block" });
    await context.addInitScript(windowStub);
    const page = await context.newPage(); page.setDefaultTimeout(25000);
    const errors = collectErrors(page);
    await page.goto(app.base + "?demo=1", { waitUntil: "networkidle" }); await ready(page);
    const pruefen = async (mindestens) => {
      const a = await aktionszeilenPruefen(page, ".site-main"), g = await knopfgruppenPruefen(page, ".site-main");
      let gegen = "–";
      if (a.zeilen) {
        await page.evaluate(() => { const z = [...document.querySelectorAll(".site-main [data-aktionszeile]")].find((x) => x.offsetParent); const b = document.createElement("button"); b.className = "button secondary"; b.textContent = "Ein absichtlich fetter Testknopf mit viel Text"; b.style.minWidth = "180px"; b.dataset.testFett = "1"; z.append(b); });
        const fett = await aktionszeilenPruefen(page, ".site-main");
        await page.evaluate(() => document.querySelector("[data-test-fett]")?.remove());
        gegen = w <= 600 ? (fett.funde.length ? "erkannt" : "NICHT erkannt") : "nur Handy";
      }
      soll(a.zeilen >= mindestens && !a.funde.length && !g.funde.length && gegen !== "NICHT erkannt", { zeilen: a.zeilen, funde: a.funde, gruppen: g.funde, gegen });
      return `${a.zeilen} Aktionszeile(n), ${g.gruppen} Knopfgruppe(n), Gegenprobe ${gegen}`;
    };
    await step(`${name} Eingang: aufgeklappte Eingangskarte`, async () => {
      await zuSeite(page, "inbox"); await ready(page);
      await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([{ name: "Notiz_Ahornweg.txt", mimeType: "text/plain", buffer: Buffer.from("Notiz Ahornweg (erfunden)") }]);
      await page.locator(".intake-queue-item [data-einzeln-pruefen]").first().waitFor({ timeout: 30000 });
      return pruefen(1);
    });
    await step(`${name} Bibliothek: Dokumentkarte (Auge)`, async () => {
      await zuSeite(page, "documents"); await ready(page);
      await page.locator("[data-bibliothek-auge]").first().click(); await page.locator(".library-aktionen[data-aktionszeile]").first().waitFor();
      return pruefen(1);
    });
    await step(`${name} Vorgänge: Liste mit Rückfragen`, async () => { await zuSeite(page, "cockpit"); await ready(page); await page.waitForTimeout(500); return pruefen(0); });
    await step(`${name} Vorgänge: offener Vorgang (Werkzeuge)`, async () => {
      await page.locator(".site-main button", { hasText: /Nebenkosten|Garantiefall|Teilzeit|Kita/ }).first().click(); await page.locator("[data-vorgang-werkzeuge] [data-aktionszeile]").waitFor();
      return pruefen(1);
    });
    await step(`${name} Fristen (Kalender & Fristen)`, async () => { await zuSeite(page, "reminders"); await ready(page); await page.waitForTimeout(500); return pruefen(0); });
    await step(`${name} Tresor & Backup (mit „Mehr Möglichkeiten“)`, async () => { await zuSeite(page, "security"); await ready(page); await page.waitForTimeout(500); return pruefen(1); });
    await step(`${name} Steuermappe`, async () => { await zuSeite(page, "steuer"); await ready(page); await page.waitForTimeout(500); return pruefen(0); });
    await step(`${name}: keine Seitenfehler`, async () => { const e = errors.filter((x) => !/favicon|ERR_|net::|cdnjs/i.test(x)); return soll(!e.length, e.slice(0, 3).join(" | ")); });
    await context.close();
  }
} catch (e) { fail("Ablauf", e); } finally { await browser.close(); await app.stop(); }
process.exit(summary("Aktionszeilen über alle Ansichten"));
