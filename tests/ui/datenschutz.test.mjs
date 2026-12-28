// Impressum & Datenschutz (2026-11-05, für Google: Startseite und Datenschutzerklärung der App). Die Seite liegt neben der
// App, die Einstellungen verlinken sie (seit Plan HS 07.12.2026 S1 ohne Fuß), und der Service Worker liefert dort NICHT die Akte aus (sonst sähe ein installierter Nutzer
// statt der Erklärung die App).
import { startApp, launchBrowser, DESKTOP, ready, check, step, soll, summary, collectErrors, footer } from "./_harness.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  const page = await context.newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await step("Kein Fuß mehr (Plan HS 07.12.2026, S1)", async () => (await page.locator(".site-footer, .footer-directory").count()) === 0);
  await step("Einstellungen › Über die App: drei Links (Impressum, Datenschutz, Haftungsausschluss), Fassung steht da", async () => {
    await footer(page, "Einstellungen");
    return (await page.locator("[data-ueber-recht]").evaluateAll((l) => l.map((a) => `${a.textContent}=${a.getAttribute("href")}`).join("|"))) === "Impressum=./datenschutz.html#impressum|Datenschutz=./datenschutz.html#datenschutz|Haftungsausschluss=./datenschutz.html#haftung" && /^\d+\.\d+\.\d+$/.test(await page.locator("[data-ueber-fassung]").innerText());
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
  await step("Relais im SBKIM-Netz: Speicherdauer, Ausschnitt und „gesperrt antwortet sie nicht“ stehen da", async () => { const t = await page.locator("main").innerText();
    return /Löschung nach höchstens 7 Tagen vorgesehen/.test(t) && /Mit Ausschnitt/.test(t) && /Ist die Akte gesperrt, antwortet sie nicht/.test(t); });
  await step("2.28.145: Der Haftungsausschluss sagt zuerst, dass die App für die private Nutzung gedacht ist, nicht für Kunden- oder Personaldaten", async () => {
    const t = await page.locator("h1#haftung + ul > li").first().innerText();
    return soll(/^Für die private Nutzung gedacht: für deine eigenen Unterlagen und die deiner Familie\./.test(t) && /Für Kunden- oder Personaldaten ist diese App nicht gemacht\.$/.test(t), t) && t;
  });
  // Klaus 23.12.2026: Rechtstexte in den Einstellungen, höchstens zwei Tipps – auch in der Android- und Windows-App mit gesperrtem Pro-Tresor
  for (const [art, breite, hoehe] of [["web", 360, 740], ["android", 360, 740], ["android", 1280, 800], ["windows", 1280, 800]]) {
    const c = await browser.newContext({ viewport: { width: breite, height: hoehe }, serviceWorkers: "block" });
    await c.addInitScript(() => { try { localStorage.setItem("probe-werkstand", "1"); localStorage.removeItem("familienakte-einst-offen-v1"); } catch { /* egal */ } });
    if (art !== "web") await c.addInitScript(`${capacitorStub}
;(() => { const C = window.Capacitor; C.getPlatform = () => ${JSON.stringify(art)}; C.isNativePlatform = () => true; C.Plugins.FamilienakteTresor = { zustand: async () => ({ status: "gesperrt", id: "erfundener-tresor-1", ort: "Tablet/Family-Projekt" }) }; })();`);
    const s = await c.newPage(); const f = collectErrors(s);
    await step(`${art} ${breite}×${hoehe}${art === "web" ? "" : ", Pro-Tresor gesperrt"}: Einstellungen › „Über die App“ › jeder Rechtstext mit zwei Tipps, die Seite steht an seiner Überschrift`, async () => {
      for (const [id, titel] of [["impressum", "Impressum"], ["datenschutz", "Datenschutz"], ["haftung", "Haftungsausschluss"]]) {
        await s.goto(app.base, { waitUntil: "networkidle" }); await ready(s); await footer(s, "Einstellungen");
        const link = s.locator(`[data-ueber-recht="${id}"]`);
        soll(!(await link.isVisible()), "Abschnitt schon offen – die Tipps wären falsch gezählt"); await s.locator('details[data-einst="ueber"] > summary').click(); // 1. Tipp
        if (id === "impressum" && process.env.FOTOS) { await link.scrollIntoViewIfNeeded(); await s.screenshot({ path: `docs/vorschau/rechtliches-139/${art}-${breite}.png` }); }
        const breiter = await s.evaluate(() => document.documentElement.scrollWidth - innerWidth); soll(breiter <= 1, `Überlauf ${breiter}`);
        await link.click(); /* 2. Tipp */ await s.waitForLoadState("domcontentloaded");
        const h = await s.locator(`h1#${id}`).evaluate((e) => ({ t: e.textContent, y: e.getBoundingClientRect().top, unten: scrollY + innerHeight >= document.documentElement.scrollHeight - 2, hoch: innerHeight }));
        soll(h.t === titel && h.y >= -1 && (h.y < 40 || h.unten && h.y < h.hoch), JSON.stringify({ id, ...h }));
      }
      return "Impressum, Datenschutz, Haftungsausschluss";
    });
    check(f.length === 0, `${art} ${breite}: keine Seitenfehler`, f.join(" | ")); await c.close();
  }
  check(errors.length === 0, "Keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Datenschutz"));
