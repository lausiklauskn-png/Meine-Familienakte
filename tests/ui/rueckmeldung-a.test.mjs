// Rückmeldung 09.11., Abschnitt A: weiße Fläche (A1), „Zuordnung prüfen“ (A2), Tagebuch öffnen (A3), Textüberlauf in der
// Assistenz (A4), Cockpit öffnet direkt die Bearbeitung und Schließen lässt die Stelle stehen (A5). Am Handy (390 px).
import { startApp, launchBrowser, HANDY, ready, step, soll, check, summary, collectErrors, footer } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext(HANDY);
  const page = await context.newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);

  await step("A1: Startkopf-Kacheln deckend, nirgends ein Unschärfe-Filter", async () => {
    const r = await page.evaluate(() => {
      const deckend = (el) => { const c = getComputedStyle(el).backgroundColor; const m = c.match(/rgba?\(([^)]+)\)/); const t = m ? m[1].split(",").map(Number) : []; return t.length < 4 || t[3] === 1; };
      const kacheln = [...document.querySelectorAll(".hero-cockpit, .ak-z")];
      const filter = [...document.querySelectorAll("body *")].filter((e) => { const s = getComputedStyle(e); return (s.backdropFilter && s.backdropFilter !== "none") || (s.webkitBackdropFilter && s.webkitBackdropFilter !== "none"); }).length;
      return { kacheln: kacheln.length, durchscheinend: kacheln.filter((k) => !deckend(k)).length, filter };
    });
    return soll(r.kacheln > 0 && r.durchscheinend === 0 && r.filter === 0, r);
  });

  await footer(page, "Cockpit");
  const fenster = page.locator("[data-stamm-fenster]");
  // Gerätetest 2.28.107 (Punkt 9): Tipp auf einen Vorgang öffnet seine Seite; „Vorgang ändern“ liegt am Stift neben dem Titel.
  await step("A5: Tipp auf einen Vorgang öffnet seine Seite, der Stift am Titel öffnet „Vorgang ändern“, Seite bleibt an der Stelle", async () => {
    const knopf = page.locator("#cockpit-cases [data-cockpit-eintrag]").first();
    const titel = (await knopf.locator("strong").innerText()).trim();
    await knopf.click(); await page.locator("#cockpit-dossier").waitFor({ timeout: 5000 });
    const kopf0 = await page.locator("#cockpit-dossier h2").first().innerText();
    const fensterSofort = await fenster.count();
    const stift = page.locator("[data-dossier-stamm-aendern]"); await stift.scrollIntoViewIfNeeded(); const y0 = await page.evaluate(() => scrollY);
    await stift.click(); await fenster.waitFor({ timeout: 5000 });
    const kopf = await fenster.locator(".stamm-formular-kopf").innerText();
    const name = await fenster.locator('[data-stamm-feld="name"]').inputValue();
    await fenster.locator("button.button", { hasText: "Abbrechen" }).click(); await fenster.waitFor({ state: "detached" });
    const y1 = await page.evaluate(() => scrollY);
    return soll(kopf0.includes(titel) && fensterSofort === 0 && /Vorgang ändern/.test(kopf) && name === titel && Math.abs(y1 - y0) < 4, { titel, kopf0, fensterSofort, kopf, name, y0, y1 });
  });
  // Bausitzung G (08.12.2026): die Vorgangsseite ist ein Arbeitsplatz ohne Liste daneben – der neue Name steht im Titel.
  await step("A5: Namen am Stift ändern und speichern – steht danach im Titel des Vorgangs", async () => {
    await page.locator("[data-dossier-stamm-aendern]").click(); await fenster.waitFor();
    const feld = fenster.locator('[data-stamm-feld="name"]'); const alt = await feld.inputValue();
    await feld.fill(`${alt} geprüft`); await fenster.locator("[data-stamm-speichern]").click(); await fenster.waitFor({ state: "detached", timeout: 8000 });
    await page.waitForFunction((t) => (document.querySelector("#cockpit-dossier h2")?.textContent || "").includes(t), `${alt} geprüft`, { timeout: 8000 });
    return true;
  });
  // S2 (07.12.2026): „Vorgänge“ hat keine To-do-Liste mehr; geprüft wird das Ändern-Fenster über die Verknüpfung im Vorgang nicht hier,
  // sondern der Stift der Fristenliste (gleiches Fenster, Seite bleibt an der Stelle).
  await footer(page, "Fristen und Aufgaben");
  await step("A5: Stift an einer Aufgabe der Fristenliste öffnet direkt das Ändern-Fenster", async () => {
    // Am Handy liegt der Stift hinter dem Griff der Zeilenleiste (data-fz-griff).
    const zeile = page.locator("#offene-fristen .schedule-item").filter({ has: page.locator("[data-termin-aendern]") }).first();
    const griff = zeile.locator("[data-fz-griff]");
    if (await griff.count() && await griff.isVisible()) await griff.click();
    const knopf = zeile.locator("[data-termin-aendern]");
    await knopf.scrollIntoViewIfNeeded(); const y0 = await page.evaluate(() => scrollY);
    await knopf.click(); const dlg = page.locator(".modal-backdrop .modal").last(); await dlg.waitFor({ timeout: 5000 });
    const text = await dlg.innerText();
    await page.keyboard.press("Escape").catch(() => {});
    await dlg.getByRole("button", { name: /Abbrechen|Schließen/ }).first().click().catch(() => {});
    await page.locator(".modal-backdrop").waitFor({ state: "detached", timeout: 5000 });
    const y1 = await page.evaluate(() => scrollY);
    return soll(/Woran erinnern/.test(text) && Math.abs(y1 - y0) < 4, { text: text.slice(0, 80), y0, y1 });
  });
  await footer(page, "Cockpit");
  // Gerätetest 2.28.107 (Punkt 8): „Zuordnung prüfen“ öffnet ein Fenster mit den Verknüpfungen; „Fertig“ lässt die Seite, wo sie war.
  await step("A2: „Zuordnung prüfen“ öffnet das Fenster mit den Verknüpfungen, Schließen bleibt an der Stelle", async () => {
    await page.locator("#cockpit-cases [data-cockpit-eintrag]").first().click(); await page.locator("#cockpit-dossier").waitFor();
    const z = page.locator("[data-dossier-zuordnung]"); await z.scrollIntoViewIfNeeded(); const y0 = await page.evaluate(() => scrollY);
    await z.click(); const f = page.locator("[data-zuordnung-fenster]"); await f.waitFor({ timeout: 4000 });
    const zeilen = await f.locator("[data-zuordnung-zeile]").count();
    const verkn = await page.locator("#cockpit-dossier [data-dossier-zeilen] [data-dossier-ref]").count();
    await f.locator("[data-zuordnung-fertig]").click(); await f.waitFor({ state: "detached" });
    const y1 = await page.evaluate(() => scrollY);
    return soll(zeilen === verkn && Math.abs(y1 - y0) < 4, { zeilen, verkn, y0, y1 });
  });

  await footer(page, "Tagebuch");
  // A3: der Knopf „Tagebuch öffnen“ auf der Tagebuch-Seite ist seit C (09.11.) weg – der Weg ins Tagebuch ist das Buch oben
  // (rueckmeldung-c). Hier bleibt: ein Eintrag öffnet sich sichtbar.
  await step("A3: Tipp auf einen Tagebuch-Eintrag zeigt ihn im Bild, markiert", async () => {
    const zeile = page.locator(".memory-event-zeile").nth(1);
    await zeile.locator(".fz-kopf > button").first().click(); await page.waitForTimeout(500);
    const r = await page.evaluate(() => { const d = document.querySelector(".memory-detail"); const q = d.getBoundingClientRect(); return { top: Math.round(q.top), h: d.querySelector("h2")?.textContent, markiert: d.classList.contains("zurueck-hier") }; });
    return soll(r.top >= 0 && r.top < 500 && r.h && r.markiert, r);
  });

  // Plan HS 07.12.2026 (S1): A4 (Kasten der Assistenz-Seite) entfällt mit der Seite.
  check(errors.length === 0, "keine Seitenfehler", errors.join(" | "));
  await context.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Rückmeldung A"));
