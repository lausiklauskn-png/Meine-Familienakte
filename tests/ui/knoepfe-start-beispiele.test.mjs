// Beispieldaten in einer echten Akte (aus knoepfe-start herausgelöst, HS 08.12.2026): dort stürzte der Test-Chromium der CI nach den
// vielen Seitenwechseln beim Neuladen ganz ab („Browser getrennt“, die App schloss sich nicht). Hier mit frischem Browser, gleicher
// Vorbereitung (eigene Tagebuch-Einträge über die Erfassung auf der Seite Tagebuch) und denselben drei Aussagen.
import { startApp, launchBrowser, DESKTOP, ready, check, step, soll, summary, collectErrors, footer, beispieleHeraus } from "./_harness.mjs";
import { demoUmschalten } from "./_demo.mjs";
import { speechStub, windowStub, directoryPickerStub, schliesseDialoge } from "./_stubs.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.addInitScript(speechStub("Zeige mir den Mietvertrag"));
  await page.addInitScript(windowStub);
  await page.addInitScript(directoryPickerStub);
  const errors = collectErrors(page);
  await step("Start mit Beispieldaten", async () => { await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); });

  // --- Vorbereitung wie in knoepfe-start: eigene Einträge im Tagebuch (ein Entwurf, ein gespeicherter) ---
  await footer(page, "Tagebuch");
  await step("Vorbereitung: eigener Entwurf und eigener gespeicherter Tagebuch-Eintrag", async () => {
    await page.locator(".memory-text textarea").fill("Der Elektriker war heute da. Die zweite Lampe flackert weiterhin.");
    await page.locator("button", { hasText: "Noch einen erfassen" }).click();
    await page.waitForFunction(() => (document.querySelector(".memory-text textarea") || {}).value === "", null, { timeout: 5000 });
    await page.locator(".memory-text textarea").fill("Fiete hat heute seine Hausaufgaben allein gemacht.");
    await page.locator("button", { hasText: "Eintrag prüfen" }).click();
    await page.waitForTimeout(600);
    await page.locator("#memory-draft-queue button.text-link", { hasText: "Prüfen" }).first().click();
    await page.waitForSelector(".modal");
    const dialog = page.locator(".modal").last();
    if ((await dialog.locator("button", { hasText: "Nicht verknüpfen" }).count()) > 0) await dialog.locator("button", { hasText: "Nicht verknüpfen" }).click();
    await dialog.getByLabel("Ja, diesen Eintrag lokal speichern", { exact: false }).check();
    await dialog.locator("button", { hasText: "Bestätigt speichern" }).click();
    await page.locator(".memory-completion").waitFor();
    await schliesseDialoge(page);
    return true;
  });
  await page.locator(".site-brand").click();

  // --- Beispieldaten ---
  // Klaus 07.12.2026: Beispiele gibt es nur noch in der Demo; echte Akten nehmen sie beim Laden einmal heraus (nie Eigenes).
  await step("Beispielfamilie wird beim Laden einmal herausgenommen, ohne Rückfrage; Knopf „− Bsp.-Akten“ gibt es nicht mehr", async () => {
    await schliesseDialoge(page); await page.locator(".site-brand").click();
    await beispieleHeraus(page);
    return soll((await page.locator("[data-bsp-weg]").count()) === 0 && (await page.locator(".sample-data-notice").count()) === 0, "Knopf/Hinweis noch da");
  });
  await step("Eigene Erinnerung bleibt nach dem Entfernen erhalten", async () => {
    await footer(page, "Tagebuch");
    return (await page.locator("text=Elektriker war heute da").count()) > 0 || (await page.locator("text=Hausaufgaben allein").count()) > 0;
  });
  // P7 (Klaus 07.11.): Hier liegen eigene Einträge in der Akte; dann arbeitet die Demo an einer Kopie davon.
  await step("„Demo starten“ (oben in der Hilfe) arbeitet bei eigenen Daten an einer Kopie", async () => {
    await demoUmschalten(page, true);
    await page.locator('.demo-knopf-schalter[data-demo-kopie="ja"]').waitFor({ state: "attached", timeout: 60000 });
    return true;
  });
  check(errors.length === 0, "Keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Knöpfe Startseite – Beispieldaten"));
