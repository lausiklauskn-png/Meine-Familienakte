// Plan HS 07.12.2026, Sitzung S1 (Klaus' Ja): Menü ohne „Assistenz“, kein Fuß, Menüleiste einklappbar (je Gerät gemerkt, am Handy
// unverändert), Fähnchen „Neu“ nach einem Update nur bei grundlegend Neuem, „Über die App“ in den Einstellungen, alte Adresse #assistant → ✦.
import { startApp, launchBrowser, DESKTOP, HANDY, ready, step, soll, summary, collectErrors, footer } from "./_harness.mjs";
import { readFileSync } from "node:fs";

const FASSUNG = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")).version;
// Letzte Fassung mit grundlegend: true – ab ihr darf ein Update kein Fähnchen zeigen (wandert mit, statt fest „2.28.103“).
const LETZTE_GRUNDLEGENDE = [...readFileSync(new URL("../../lib/fassungen.ts", import.meta.url), "utf8").matchAll(/fassung: "([\d.]+)"[^\n]*grundlegend: true/g)][0][1];
const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  const page = await context.newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);

  await step("Menü: keine Gruppe „Assistenz“, kein Fuß", async () => {
    const gruppen = (await page.locator(".main-navigation .nav-cluster > button").allInnerTexts()).map((t) => t.trim());
    return soll(!gruppen.includes("Assistenz") && gruppen.length === 8 && (await page.locator(".site-footer, .footer-directory").count()) === 0, gruppen);
  });
  await step("Hilfe-Menü ohne Systemprüfung, „Was gibt’s Neues?“ und Versionshistorie (ohne Expertenmodus)", async () => {
    await page.locator(".main-navigation .nav-cluster > button", { hasText: "Hilfe" }).first().click({ force: true });
    const eintraege = await page.locator(".mega-menu .mega-group button strong").allInnerTexts();
    await page.locator(".main-navigation .nav-cluster > button", { hasText: "Hilfe" }).first().click({ force: true });
    return soll(!eintraege.some((e) => /Systemprüfung|Was gibt’s Neues|Versionshistorie/.test(e)) && eintraege.includes("Einstellungen"), eintraege);
  });
  await step("Dokumente-Menü: „Anfragen & Antworten“ da, „Unterlagen & Quellen“ weg", async () => {
    await page.locator(".main-navigation .nav-cluster > button", { hasText: "Dokumente" }).first().click({ force: true });
    const eintraege = await page.locator(".mega-menu .mega-group button strong").allInnerTexts();
    await page.locator(".main-navigation .nav-cluster > button", { hasText: "Dokumente" }).first().click({ force: true });
    return soll(eintraege.includes("Anfragen & Antworten") && !eintraege.includes("Unterlagen & Quellen"), eintraege);
  });

  // B13 (HS2/Klaus 10.12.2026): die Bereiche stehen als Seitenleiste links – ab Werk nur Symbole, aufgeklappt mit Text, je Gerät gemerkt.
  await step("Seitenleiste: ab Werk nur Symbole (8 Bereiche sichtbar), aufklappen mit Text, nach Neuladen weiter offen, wieder einklappen", async () => {
    const lage = () => page.locator(".main-navigation").evaluate((n) => ({ zu: n.classList.contains("menue-zu"), breite: Math.round(n.getBoundingClientRect().width),
      gruppen: [...n.querySelectorAll(".nav-cluster > button")].filter((b) => b.getClientRects().length).length,
      texte: [...n.querySelectorAll(".nav-cluster .nav-text")].filter((t) => t.getClientRects().length).length }));
    const start = await lage();
    await page.locator("[data-menue-einklappen]").click();
    const auf = await lage();
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    const nachNeuladen = await lage();
    await page.locator("[data-menue-einklappen]").click();
    const wieder = await lage();
    return soll(start.zu && start.breite <= 60 && start.gruppen === 8 && start.texte === 0 && !auf.zu && auf.breite >= 200 && auf.texte === 8 && !nachNeuladen.zu && wieder.zu && wieder.breite <= 60, { start, auf, nachNeuladen, wieder });
  });

  await step("Einstellungen › Über die App: Fassung, Neu in der App, Impressum & Datenschutz, Netz (Mycel)", async () => {
    await footer(page, "Einstellungen");
    const fassung = (await page.locator("[data-ueber-fassung]").innerText()).trim();
    const links = await page.locator("[data-ueber-datenschutz]").getAttribute("href");
    await page.locator("[data-ueber-neu]").click(); await page.waitForTimeout(600);
    const offen = await page.locator('[data-hilfe-thema="neu-in-der-app"]').evaluate((d) => d.open).catch(() => false);
    const erste = await page.locator("[data-neu-in-der-app] li").first().getAttribute("data-fassung");
    return soll(fassung === FASSUNG && links === "./datenschutz.html" && offen && erste === FASSUNG, { fassung, links, offen, erste });
  });

  await step("Erster Start mit diesem Stand: kein Fähnchen „Neu“, Fassung gemerkt", async () => {
    const gemerkt = await page.evaluate(() => localStorage.getItem("familienakte-fassung-gesehen-v1"));
    return soll((await page.locator("[data-neu-fahne]").count()) === 0 && gemerkt === FASSUNG, { gemerkt });
  });
  await step("Update über eine grundlegende Fassung (2.28.95): Fähnchen „Neu“, Tipp öffnet „Neu in der App“, danach weg", async () => {
    await page.evaluate(() => localStorage.setItem("familienakte-fassung-gesehen-v1", "2.28.94"));
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    const fahne = page.locator("[data-neu-fahne]"); await fahne.waitFor({ timeout: 5000 });
    await fahne.click(); await page.waitForTimeout(800);
    const offen = await page.locator('[data-hilfe-thema="neu-in-der-app"]').evaluate((d) => d.open).catch(() => false);
    const hash = await page.evaluate(() => location.hash);
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    return soll(offen && hash === "#help" && (await page.locator("[data-neu-fahne]").count()) === 0, { offen, hash });
  });
  await step(`Update ohne grundlegend Neues (ab ${LETZTE_GRUNDLEGENDE}): kein Fähnchen, Fassung still gemerkt`, async () => {
    await page.evaluate((v) => localStorage.setItem("familienakte-fassung-gesehen-v1", v), LETZTE_GRUNDLEGENDE);
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    await page.waitForTimeout(500);
    const gemerkt = await page.evaluate(() => localStorage.getItem("familienakte-fassung-gesehen-v1"));
    return soll((await page.locator("[data-neu-fahne]").count()) === 0 && gemerkt === FASSUNG, { gemerkt });
  });

  await step("Alte Adresse #assistant: Startseite und ✦ öffnet sich", async () => {
    const url = new URL(page.url()); url.hash = "assistant";
    await page.goto(url.href); await page.reload({ waitUntil: "networkidle" }); await ready(page);
    await page.locator(".ki-dialog").waitFor({ timeout: 5000 });
    return soll((await page.evaluate(() => location.hash)) !== "#assistant", await page.evaluate(() => location.hash));
  });
  await step("Desktop: keine Seitenfehler", async () => soll(!errors.length, errors));
  await context.close();

  const handy = await (await browser.newContext(HANDY)).newPage(); const hErrors = collectErrors(handy);
  await handy.goto(app.base, { waitUntil: "networkidle" }); await ready(handy);
  await step("Handy: kein Einklapp-Knopf, Menü wie bisher hinter dem Menü-Knopf (auch wenn am Gerät „zu“ gemerkt ist)", async () => {
    await handy.evaluate(() => localStorage.setItem("familienakte-menueleiste-zu-v1", "1"));
    await handy.reload({ waitUntil: "networkidle" }); await ready(handy);
    const knopf = await handy.locator("[data-menue-einklappen]").isVisible();
    await handy.locator(".mobile-menu-button").click();
    const gruppen = await handy.locator(".main-navigation .nav-cluster > button").filter({ visible: true }).count();
    return soll(!knopf && gruppen === 8, { knopf, gruppen });
  });
  await step("Handy: keine Seitenfehler", async () => soll(!hErrors.length, hErrors));
} catch (error) { console.log("Abbruch:", error?.message || error); process.exitCode = 1; }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Menü S1") || process.exitCode || 0);
