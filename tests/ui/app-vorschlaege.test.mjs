// „App ändern“ (Klaus 30.11.2026): Vorschläge einzeln merken, bündeln, beim Teilen Namen verdecken, danach grau „geteilt am“.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors } from "./_harness.mjs";
import { readFile } from "node:fs/promises";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };
const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ ...DESKTOP, acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage(); page.setDefaultTimeout(15000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const dlg = page.locator("[data-ki-weg]");
  await step("Zwei Vorschläge merken, Feld wird leer", async () => {
    await page.locator(".ki-fab").click(); await dlg.waitFor();
    await dlg.locator("[data-ki-zweck=app]").click();
    for (const t of ["Kalender soll die Woche zeigen.", "Frau Mara Testfeld soll im Steckbrief oben stehen."]) {
      await dlg.locator("[data-ki-wunsch]").fill(t); await dlg.locator("[data-vorschlag-merken]").click();
    }
    soll((await dlg.locator("[data-ki-wunsch]").inputValue()) === "", "Feld nicht leer");
    return soll((await dlg.locator("[data-vorschlag]").count()) === 2, "nicht zwei") && "2 gemerkt";
  });
  await step("Stift ändert, Bündeln zeigt nummerierten Block", async () => {
    await dlg.locator("[data-vorschlag] [aria-label='Vorschlag ändern']").first().click();
    await dlg.locator("[data-vorschlag-stift-text]").fill("Kalender soll die ganze Woche zeigen.");
    await dlg.locator("[data-vorschlag-speichern]").click();
    await dlg.locator("[data-vorschlag-buendeln]").click();
    const b = await dlg.locator("[data-vorschlag-block]").inputValue();
    return soll(/^Verbesserungsvorschläge Familienakte \d+\.\d+\.\d+ – /.test(b) && /1\. Kalender soll die ganze Woche zeigen\./.test(b) && /2\. Frau Mara/.test(b), b);
  });
  await step("Als Datei: Namen verdeckt, danach grau „geteilt am“", async () => {
    const [dl] = await Promise.all([page.waitForEvent("download"), dlg.locator("[data-vorschlag-datei]").click()]);
    const t = await readFile(await dl.path(), "utf8");
    soll(!/Mara|Testfeld|PSEUDONYMISIERT/.test(t) && /ganze Woche/.test(t), t);
    soll((await dlg.locator(".vorschlag-zeile.geteilt").count()) === 2, "nicht grau");
    return soll(/geteilt am/.test(await dlg.locator("[data-app-vorschlaege]").innerText()), "kein geteilt am") && "verdeckt";
  });
  await step("Bleibt nach Neuladen, Papierkorb löscht", async () => {
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    await page.locator(".ki-fab").click(); await dlg.waitFor();
    soll((await dlg.locator("[data-vorschlag]").count()) === 2, "nicht gemerkt");
    await dlg.locator("[data-vorschlag-weg]").first().click();
    return soll((await dlg.locator("[data-vorschlag]").count()) === 1, "nicht gelöscht");
  });
  await step("Keine Seitenfehler", async () => !errors.filter((e) => !/favicon|ERR_|net::/i.test(e)).length || errors.slice(0, 2).join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("App ändern – Vorschläge"));
