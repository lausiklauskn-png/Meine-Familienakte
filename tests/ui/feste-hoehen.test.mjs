// Feste Höhen und Maße (Klaus 14.12.2026 über HS2, VERBINDLICH – Regel in CLAUDE.md): auf allen Hauptansichten bei 360×740 und
// 1280×800 wird JEDER sichtbare Knopf, jedes Feld, jede Auswahl und jeder Chip gemessen (`_feste-hoehen.mjs`): Knopf 28 px, der eine
// Hauptknopf 32 px, Symbolknopf 28×28, Feld 28 px, Suchfeld 32 px, Chip 22 px/12 px, Knopfschrift 13 px/Gewicht ≤ 600/Rand 1 px, kein
// Knopf breiter als Inhalt + Polster, nichts höher als 32 px; dazu Listenzeilen einzeilig 36 px, zweizeilig 52 px.
// Gegenprobe je Größe: ein künstlicher 40-px-Knopf und ein Knopf über die volle Breite werden beide erkannt.
// Diese Probe läuft mit allen UI-Proben im PR-Lauf (Job „pruefung“) und blockiert damit den Merge.
import { startApp, launchBrowser, ready, zuSeite, step, soll, summary, collectErrors } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { festeHoehenPruefen, zeilenPruefen, AUSNAHMEN } from "./_feste-hoehen.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  for (const [name, w, h] of [["360", 360, 740], ["1280", 1280, 800]]) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: "de-DE", serviceWorkers: "block" });
    await context.addInitScript(windowStub);
    // Werkstand: Eingangszeilen und Kästen so, wie der Nutzer sie zuerst sieht (das Gerüst klappt sie sonst für alle Proben auf).
    await context.addInitScript(() => { try { localStorage.setItem("probe-werkstand", "1"); } catch { /* egal */ } });
    const page = await context.newPage(); page.setDefaultTimeout(25000);
    const errors = collectErrors(page);
    await page.goto(app.base + "?demo=1", { waitUntil: "networkidle" }); await ready(page);
    const messen = async (mindestens = 5) => {
      await page.waitForTimeout(400);
      const m = await festeHoehenPruefen(page), z = await zeilenPruefen(page);
      for (const f of [...m.funde, ...z.funde].slice(0, 40)) console.log(`   ↳ ${f}`);
      const gesamt = m.zahl.knopf + m.zahl.haupt + m.zahl.symbol + m.zahl.feld + m.zahl.suche + m.zahl.chip;
      soll(gesamt >= mindestens && !m.funde.length && !z.funde.length, { gemessen: m.zahl, funde: [...m.funde, ...z.funde].slice(0, 12), mehr: Math.max(0, m.funde.length + z.funde.length - 12) });
      return `${gesamt} gemessen (${m.zahl.knopf} Knöpfe, ${m.zahl.symbol} Symbolknöpfe, ${m.zahl.feld + m.zahl.suche} Felder, ${m.zahl.chip} Chips), ${z.zeilen} Listenzeilen, ${m.zahl.zeile + m.zahl.ausnahme} Ausnahmen`;
    };
    await step(`${name} Startseite`, () => messen());
    await step(`${name} Eingang mit zwei Eingängen und Hinweiszeile`, async () => {
      await zuSeite(page, "inbox"); await ready(page);
      await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([
        { name: "Notiz_Ahornweg.txt", mimeType: "text/plain", buffer: Buffer.from("Notiz Ahornweg (erfunden)") },
        { name: "Rechnung_Birkenhof.txt", mimeType: "text/plain", buffer: Buffer.from("Rechnung Birkenhof (erfunden) 12,50 EUR") }]);
      await page.locator(".intake-queue-item").nth(1).waitFor({ timeout: 30000 });
      return messen(8);
    });
    await step(`${name} Eingang: eine Zeile aufgeklappt`, async () => {
      const zeile = page.locator(".intake-queue-item button.queue-zeile").first();
      if (await zeile.getAttribute("aria-expanded") !== "true") await zeile.click();
      await page.locator(".intake-queue-item [data-einzeln-pruefen]").first().waitFor();
      return messen(8);
    });
    await step(`${name} Bibliothek`, async () => { await zuSeite(page, "documents"); await ready(page); return messen(10); });
    await step(`${name} Bibliothek: ganze Liste („Alle ansehen“) und eine Dokumentkarte (Auge)`, async () => {
      await page.locator("[data-bibliothek-alle], button:has-text('Alle ansehen')").first().click(); await page.locator("[data-bibliothek-liste]").waitFor();
      await page.locator("[data-bibliothek-auge]").first().click(); await page.locator(".library-aktionen").first().waitFor();
      return messen(20);
    });
    await step(`${name} Vorgänge (Liste)`, async () => { await zuSeite(page, "cockpit"); await ready(page); return messen(10); });
    await step(`${name} Vorgänge: offener Vorgang`, async () => {
      await page.locator("[data-vorgang-zeile] button[data-cockpit-eintrag]").first().click(); await page.locator("[data-vorgang-werkzeuge]").waitFor();
      return messen(5);
    });
    await step(`${name} Kalender & Fristen`, async () => { await zuSeite(page, "reminders"); await ready(page); return messen(20); });
    await step(`${name} Tresor & Backup`, async () => { await zuSeite(page, "security"); await ready(page); return messen(8); });
    await step(`${name} Einstellungen`, async () => { await zuSeite(page, "einstellungen"); await ready(page); return messen(8); });
    await step(`${name} Steuermappe`, async () => { await zuSeite(page, "steuer"); await ready(page); return messen(8); });
    await step(`${name} Gegenprobe: ein 40-px-Knopf und ein Knopf über die volle Breite werden beide erkannt`, async () => {
      await zuSeite(page, "documents"); await ready(page);
      const vorher = await festeHoehenPruefen(page);
      await page.evaluate(() => {
        const ort = document.querySelector(".site-main");
        const hoch = document.createElement("button"); hoch.type = "button"; hoch.className = "button secondary"; hoch.textContent = "Zu hoch"; hoch.dataset.testHoehe = ""; hoch.style.cssText = "height: 40px !important; min-height: 40px !important;";
        const breit = document.createElement("button"); breit.type = "button"; breit.className = "button secondary"; breit.textContent = "Zu breit"; breit.dataset.testBreite = ""; breit.style.cssText = "display: flex !important; width: 100% !important;";
        ort.prepend(hoch, breit);
      });
      const mit = await festeHoehenPruefen(page);
      await page.evaluate(() => document.querySelectorAll("[data-test-hoehe], [data-test-breite]").forEach((e) => e.remove()));
      const hoch = mit.funde.find((f) => f.includes("„Zu hoch“") && /hoch/.test(f)), breit = mit.funde.find((f) => f.includes("„Zu breit“") && /breit/.test(f));
      soll(!vorher.funde.length && hoch && breit && mit.funde.length === 2, { vorher: vorher.funde.slice(0, 4), mit: mit.funde.slice(0, 6) });
      return `${hoch} · ${breit}`;
    });
    await step(`${name} Ausnahmeliste: jeder Eintrag hat einen Grund; keine Seitenfehler`, async () => {
      soll(AUSNAHMEN.every((a) => a.sel && a.grund && a.grund.length > 10) && !errors.length, { ohneGrund: AUSNAHMEN.filter((a) => !a.grund).map((a) => a.sel), errors: errors.slice(0, 3) });
      return `${AUSNAHMEN.length} Ausnahmen mit Grund`;
    });
    await context.close();
  }
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Feste Höhen und Maße (360×740 und 1280×800, alle Hauptansichten)"));
