// E-Mail in der Akte (Klaus 30.11.2026): eine .eml im Eingang zeigt Betreff und Absender (keine Abdeckung), das Prüf-Fenster nimmt
// Absender/Betreff/Datum aus dem Mailkopf (nicht „Return-Path“), die abgelegte Mail öffnet in der eigenen Mail-Ansicht, „Als PDF ablegen“
// legt eine PDF-Fassung daneben.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors } from "./_harness.mjs";
import { bibliothekSuchen, listenZeilen, karteMit } from "./_bibliothek.mjs";

const eml = ["Return-Path: <nr165@versand.beispiel.invalid>", "From: Kundenkarte Beispiel <info@karte.beispiel.invalid>", "To: Nutzer <nutzer@beispiel.invalid>",
  "Subject: =?UTF-8?Q?Die_Karte_sagt_Tsch=C3=BCss?=", "Date: Mon, 30 Nov 2026 11:36:00 +0100", "MIME-Version: 1.0", 'Content-Type: multipart/alternative; boundary="b1"', "",
  "This is a multi-part message", "--b1", "Content-Type: text/html; charset=utf-8", "Content-Transfer-Encoding: quoted-printable", "",
  "<html><head><style>p{color:red}</style></head><body><p>Liebe Kundin, wir verabschieden uns von unserem Bonusprogramm. Gr=C3=BC=C3=9Fe</p></body></html>", "--b1--", ""].join("\r\n");

const app = await startApp();
const browser = await launchBrowser();
const context = await browser.newContext(DESKTOP);
const page = await context.newPage();
page.setDefaultTimeout(10000);
const errors = collectErrors(page);
const soll = (ok, was) => { if (!ok) throw new Error(was); };
const zeile = () => page.locator(".intake-queue-item", { hasText: "Die Karte sagt Tschüss" }).first();

try {
  await step("Eingang: Betreff und Absender lesbar, keine Abdeckung", async () => {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await footer(page, "Eingang");
    await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles({ name: "Die Karte sagt Tschuess.eml", mimeType: "message/rfc822", buffer: Buffer.from(eml) });
    await zeile().waitFor(); await zeile().locator(".badge:not(:has-text('läuft'))").first().waitFor();
    // B8 (#366, 10.12.2026): Mailkopf (Absender) steht hinter ⓘ der Zeile – gelesen wird der ganze Text der Zeile (auch hinter ⓘ).
    const t = await zeile().evaluate((e) => e.textContent || "");
    soll(t.includes("Kundenkarte Beispiel") && !/Geschützter Eingang|geschützte Absender/.test(t), t.replace(/\s+/g, " ").slice(0, 200));
  });
  await step("Prüf-Fenster: Absender aus dem Mailkopf, Titel = Betreff", async () => {
    await zeile().locator("button", { hasText: "Zuordnung prüfen" }).click();
    await page.locator(".intake-modal").waitFor();
    await page.waitForFunction(() => document.querySelector("[data-brief-feld=absender]")?.value === "Kundenkarte Beispiel", null, { timeout: 10000 }).catch(() => {});
    const absender = await page.locator("[data-brief-feld=absender]").inputValue();
    soll(absender === "Kundenkarte Beispiel", `Absender „${absender}“`);
    const html = await page.locator(".intake-modal").innerText();
    soll(!html.includes("Brief von") && !html.includes("Return-Path"), html.replace(/\s+/g, " ").slice(0, 300));
  });
  await step("Ablegen", async () => {
    await page.locator(".intake-modal button[type=submit]").click();
    await page.locator(".intake-modal").waitFor({ state: "detached", timeout: 20000 });
    await zeile().locator(".badge", { hasText: "Übernommen" }).waitFor({ timeout: 20000 });
  });
  await step("Mail-Ansicht: Kopf, Text ohne Stil", async () => {
    // Gerätetest 2.28.106 Fund 11: die abgelegte Mail steht nicht mehr in der Eingangsliste, jetzt über die Bibliothek (Titel der Zeile öffnet; die Zeile bricht den Titel um).
    await bibliothekSuchen(page, "Karte sagt");
    const zeile = listenZeilen(page, /Karte\s+sagt\s+Tsch/).first(); await zeile.waitFor({ timeout: 20000 });
    await zeile.locator(".library-zeile-titel").click();
    const ansicht = page.locator("[data-mail-ansicht]");
    await ansicht.waitFor();
    const t = await ansicht.innerText();
    soll(t.includes("Kundenkarte Beispiel") && t.includes("Die Karte sagt Tschüss") && t.includes("verabschieden uns") && t.includes("Grüße") && !/color:red|<p>|Return-Path/.test(t), t.replace(/\s+/g, " ").slice(0, 300));
  });
  await step("„Als PDF ablegen“ legt eine PDF-Fassung daneben", async () => {
    await page.locator("[data-mail-als-pdf]").click();
    await page.locator("[data-mail-ansicht] [role=status]", { hasText: "Als PDF abgelegt" }).waitFor({ timeout: 20000 });
    await page.keyboard.press("Escape");
    // Gerätetest 2.28.106 Fund 11: PDF-Fassung jetzt über die Bibliothek (Dateiname „.pdf“ steht auf der Karte hinter dem Auge).
    // B8 (#366): die Karte nennt den Dateinamen ohne „Datei:“ davor.
    await karteMit(page, "Karte sagt", /Karte sagt Tsch\S*\.pdf\b/i, { text: /Karte\s+sagt\s+Tsch/ });
  });
  await step("Keine Seitenfehler", async () => !errors.filter((e) => !/favicon|ERR_|net::/i.test(e)).length || errors.slice(0, 3).join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Mail-Ansicht"));
