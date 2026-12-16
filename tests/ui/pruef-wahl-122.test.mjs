// 2.28.122 (HS4, Fund in der CI „dateieingang“): im Prüf-Fenster überschreibt ein später Vorschlag NIE ein Feld, das der Nutzer schon
// angefasst hat (Datenschutz, Lebensbereich, Dokumentart, Bereich, Titel). Ursache war ein Wettlauf: kam der gelesene Text an, lief der
// Effekt „Vorschlag übernehmen“ mit dem Stand seiner Darstellung („noch nicht gewählt“) – tippte man genau dann, überschrieb er die Wahl.
// Die Probe lässt den Vorschlag künstlich verspätet ankommen (__pruefEffektVerzoegerung) und wählt in dieser Zeit.
// Gegenprobe alter Stand (__pruefWahlAlt): dieselbe Wahl wird überschrieben (Datenschutz wieder „vertraulich“, Titel wieder der Vorschlag).
// Zweite Wackel-Stelle (Sammelauswahl in „dateieingang“): „Alle“ schaltete jeden Eingang um, gemessen am Stand der Darstellung – zwei Tipps,
// bevor der erste gespeichert war, hoben sich auf. Jetzt setzt „Alle“ fest. Gegenprobe alter Stand (__sammelAlleAlt): Doppeltipp ändert nichts.
import path from "node:path";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll, ROOT } from "./_harness.mjs";

const T = path.join(ROOT, "tests/testdateien");
const app = await startApp(); const browser = await launchBrowser();

async function lauf(alt) {
  const ctx = await browser.newContext(DESKTOP); const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await footer(page, "Eingang");
  await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([path.join(T, "Garantiebeleg_Waschautomat_Lavorix.pdf")]);
  await page.locator(".intake-queue-item").first().waitFor();
  await page.waitForFunction(() => !document.querySelector(".intake-queue-item .badge")?.textContent?.includes("läuft"));
  await page.evaluate((alt) => { window.__pruefEffektVerzoegerung = 2500; if (alt) window.__pruefWahlAlt = true; }, alt);
  await page.locator(".intake-queue-item").first().locator("button", { hasText: "Zuordnung prüfen" }).click();
  await page.locator(".intake-modal").waitFor();
  await page.locator(".intake-modal").getByText("Text gelesen").first().waitFor({ timeout: 60000 }).catch(() => undefined);
  // in der Zeit, in der der Vorschlag noch unterwegs ist: Datenschutz und Titel selbst setzen
  await page.locator("button[aria-label='Datenschutzstufe auswählen']").click();
  await page.locator(".intake-choice-options button", { hasText: "besonders geschützt" }).click();
  await page.locator("[data-intake-titel]").fill("Mein eigener Titel");
  const sofort = await page.locator(".intake-choice-card dd").nth(2).innerText();
  await page.waitForTimeout(4000); // der verspätete Vorschlag ist jetzt angekommen
  const r = { sofort: sofort.split("\n")[0], danach: (await page.locator(".intake-choice-card dd").nth(2).innerText()).replace(/\n/g, " · "), titel: await page.locator("[data-intake-titel]").inputValue() };
  await ctx.close();
  return { ...r, errors };
}

async function alleDoppelt(alt) {
  const ctx = await browser.newContext(DESKTOP); const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await footer(page, "Eingang");
  await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles(["Notiz_Fahrradkauf_Velotrix.txt", "Nebenkosten_Uebersicht_2025.xlsx", "Garantiebeleg_Waschautomat_Lavorix.pdf"].map((n) => path.join(T, n)));
  await page.waitForFunction(() => document.querySelectorAll("[data-queue-wahl]").length === 3 && ![...document.querySelectorAll(".intake-queue-item .badge")].some((b) => b.textContent?.includes("läuft")));
  if (alt) await page.evaluate(() => { window.__sammelAlleAlt = true; });
  const zahl = () => page.locator('[data-auswahl-leiste="Eingänge"] [data-auswahl-zahl]').getAttribute("data-auswahl-zahl").then(Number);
  const vorher = await zahl();
  // zwei Tipps auf „Alle“ im selben Augenblick – der zweite sieht noch den alten Stand
  await page.evaluate(() => { const el = document.querySelector('[data-auswahl-leiste="Eingänge"] [data-auswahl-alle]'); el.click(); el.click(); });
  await page.waitForTimeout(1500);
  const r = { vorher, danach: await zahl(), gesamt: 3 };
  await ctx.close();
  return r;
}

try {
  await step("Wahl während eines verspäteten Vorschlags: Datenschutz „besonders geschützt“ und eigener Titel bleiben, „von dir gewählt“", async () => {
    const r = await lauf(false);
    return soll(r.sofort === "besonders geschützt" && /^besonders geschützt · von dir gewählt/.test(r.danach) && r.titel === "Mein eigener Titel", r) && `${r.danach} · Titel „${r.titel}“`;
  });
  await step("Gegenprobe alter Stand (Vorschlag liest den Stand seiner Darstellung): die Wahl wird überschrieben", async () => {
    const r = await lauf(true);
    return soll(/^vertraulich/.test(r.danach) && r.titel !== "Mein eigener Titel", r) && `${r.danach} · Titel „${r.titel}“`;
  });
  await step("Sammelauswahl: zwei schnelle Tipps auf „Alle“ wählen alle (bzw. keinen) – sie heben sich nicht auf", async () => {
    const r = await alleDoppelt(false);
    return soll(r.danach === (r.vorher === r.gesamt ? 0 : r.gesamt), r) && `${r.vorher} → ${r.danach} von ${r.gesamt}`;
  });
  await step("Gegenprobe alter Stand (Alle schaltet um): der Doppeltipp ändert nichts", async () => {
    const r = await alleDoppelt(true);
    return soll(r.danach === r.vorher, r) && `${r.vorher} → ${r.danach} von ${r.gesamt}`;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Prüf-Fenster 2.28.122 (eigene Wahl bleibt, auch bei spätem Vorschlag)"));
