// Impressum & Datenschutz (2026-11-05, für Google: Startseite und Datenschutzerklärung der App). Die Seite liegt neben der
// App, die Einstellungen verlinken sie (seit Plan HS 07.12.2026 S1 ohne Fuß), und der Service Worker liefert dort NICHT die Akte aus (sonst sähe ein installierter Nutzer
// statt der Erklärung die App).
import { startApp, launchBrowser, DESKTOP, ready, check, step, summary, collectErrors, footer } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  const page = await context.newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await step("Kein Fuß mehr (Plan HS 07.12.2026, S1)", async () => (await page.locator(".site-footer, .footer-directory").count()) === 0);
  await step("Einstellungen › Über die App: Link „Impressum & Datenschutz“ zeigt auf ./datenschutz.html, Fassung steht da", async () => {
    await footer(page, "Einstellungen");
    return (await page.locator('[data-ueber-datenschutz][href="./datenschutz.html"]').count()) === 1 && /^\d+\.\d+\.\d+$/.test(await page.locator("[data-ueber-fassung]").innerText());
  });
  await step("Service Worker ist aktiv (sonst misst der nächste Schritt nichts)", async () => page.evaluate(async () => Boolean((await navigator.serviceWorker?.ready)?.active)));
  await step("Mit aktivem Service Worker: Klick öffnet die Erklärung, nicht die Akte", async () => {
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    await footer(page, "Einstellungen");
    await page.locator('[data-ueber-datenschutz]').click();
    await page.waitForLoadState("domcontentloaded");
    const h = await page.locator("h1").allInnerTexts();
    return h.join("|") === "Impressum|Datenschutz|Haftungsausschluss" && (await page.locator(".site-header").count()) === 0;
  });
  await step("Inhalt: Kalender-Abschnitt nennt Bereiche, „Notizen … nie“, Widerruf und Limited Use", async () => {
    const t = await page.locator("main").innerText();
    return /calendar\.events/.test(t) && /Notizen und Dokumente werden nie übertragen/.test(t) && /myaccount\.google\.com\/permissions/.test(t) && /Limited Use/.test(t) && /info@family-projekt\.de/.test(t) && /Family-Projekt/.test(t) && /Kurz gesagt/.test(t) && /Termine holen/.test(t) && !/liest keine bestehenden Termine/.test(t) && /Keine Beratung/.test(t);
  });
  check(errors.length === 0, "Keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Datenschutz"));
