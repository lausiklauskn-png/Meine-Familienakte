// Stück 1b (Klaus 2026-10-31, Frage 2 aus Sitzung F: „Ja, erlauben“): auch geschützte Gesundheitsunterlagen lassen sich
// ausfüllen. Dabei gibt es keinen Weg zur KI („Mit KI benennen“ fehlt), und die ausgefüllte Fassung bleibt geschützt.
import { startApp, launchBrowser, DESKTOP, ready, footer, check, step, summary, collectErrors } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { karteOeffnen, bibliothekSuchen, listenZeilen } from "./_bibliothek.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  // Gerätetest 2.28.106 Fund 11: „Ausfüllen“ steht nicht mehr an der Eingangsliste, jetzt über die Bibliothek (Suchen, Auge, Karte).
  const oeffne = async (page, name) => {
    const karte = await karteOeffnen(page, name);
    await karte.locator("[data-af-oeffnen]").click();
    const dlg = page.locator("[data-af]");
    await dlg.locator(".af-seite").first().waitFor({ timeout: 30000 });
    await dlg.locator('[role=tab]', { hasText: "Felder setzen" }).click();
    await dlg.locator("[data-af-erkennen]").waitFor();
    return dlg;
  };
  const page = await (await browser.newContext(DESKTOP)).newPage();
  page.setDefaultTimeout(15000);
  await page.addInitScript(windowStub);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);

  // Gerätetest 2.28.106 Fund 11: die Unterlage steht nicht mehr in der Eingangsliste, jetzt über die Bibliothek (Karte hinter dem Auge).
  await step("Bibliothek: die geschützte Gesundheitsunterlage hat jetzt „Ausfüllen“", async () => {
    await bibliothekSuchen(page, "Impfpass");
    const geschuetzt = listenZeilen(page, /Impfpass[ _]Ella/);
    await geschuetzt.first().waitFor({ timeout: 20000 });
    const n = await geschuetzt.count();
    const karte = n ? await karteOeffnen(page, "Impfpass", { text: /Impfpass[ _]Ella/ }) : null;
    const mit = karte ? await karte.locator("[data-af-oeffnen]").count() : 0;
    return n > 0 && mit > 0 ? `${n} geschützte Unterlage(n), Karte mit Knopf „Ausfüllen“` : false;
  });
  await footer(page, "Startseite");
  const dlg = await oeffne(page, "Impfpass Ella");
  check(await dlg.locator("[data-af-ki]").count() === 0, "Gesundheitsunterlage: kein „Mit KI benennen“ im Ausfüllen");
  check(await dlg.locator("[data-af-erkennen]").count() === 1, "Gesundheitsunterlage: Felder erkennen (offline) ist da");

  const page2 = await (await browser.newContext(DESKTOP)).newPage();
  page2.setDefaultTimeout(15000);
  await page2.addInitScript(windowStub);
  await page2.goto(app.base, { waitUntil: "networkidle" }); await ready(page2);
  const dlg2 = await oeffne(page2, "Nebenkostenabrechnung_2025.pdf");
  check(await dlg2.locator("[data-af-ki]").count() === 1, "Gegenstück: gewöhnliche Unterlage behält „Mit KI benennen“");

  check(errors.length === 0, "keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Ausfüllen Gesundheitsunterlagen"));
