// Rundgang durch alle Menüs, Seiten und das Fußzeilen-Verzeichnis (Desktop und Handy).
// Sammelt alle sichtbaren Bedienelemente je Seite nach docs/analyse/inventar-laufend.json
// und prüft, dass keine Seite einen Seitenfehler wirft.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { startApp, launchBrowser, DESKTOP, HANDY, ready, check, step, summary, collectErrors, ROOT, footer, zuSeite } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
const inventar = [];
async function sammeln(page, ort, umgebung) {
  const items = await page.evaluate(() => {
    const sichtbar = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
    const text = (el) => (el.getAttribute("aria-label") || el.innerText || el.getAttribute("title") || "").replace(/\s+/g, " ").trim();
    const out = [];
    for (const el of document.querySelectorAll("button, select, input[type=file], input[type=checkbox], input[type=radio], a[href]")) {
      if (el.tagName === "INPUT" && el.type === "file") { out.push({ art: "Datei-Eingang", text: el.accept || "", disabled: el.disabled, cls: el.className }); continue; }
      if (!sichtbar(el)) continue;
      out.push({ art: el.tagName === "BUTTON" ? "Knopf" : el.tagName === "SELECT" ? "Auswahlliste" : el.tagName === "A" ? "Link" : "Schalter", text: text(el).slice(0, 80), disabled: el.disabled, cls: (el.className || "").toString().slice(0, 60) });
    }
    return out;
  });
  inventar.push({ ort, umgebung, anzahl: items.length, elemente: items });
  return items.length;
}

try {
  // ---------- Desktop ----------
  const page = await (await browser.newContext(DESKTOP)).newPage();
  page.setDefaultTimeout(8000);
  const errors = collectErrors(page);
  await step("Start", async () => { await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); });
  const n0 = await sammeln(page, "Startseite", "desktop");
  check(n0 > 20, "Startseite: sichtbare Bedienelemente gesammelt", `${n0}`);

  const clusters = await page.locator(".main-navigation .nav-cluster > button").allTextContents(); // B13: Seitenleiste ab Werk nur Symbole
  // 2.28.39: Menügruppe „Termine & Aufgaben“ dazu (Nutzer 08.11.2026) – neun Hauptbereiche.
  // Plan HS 07.12.2026 (S1): Menü „Assistenz“ entfällt – acht Hauptbereiche.
  check(clusters.length === 8, "Acht Hauptbereiche", clusters.join(" | "));
  let seiten = 0;
  for (let i = 0; i < clusters.length; i++) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator(".main-navigation .nav-cluster > button").nth(i).click({ force: true });
    const eintraege = await page.locator(".mega-menu .mega-group button strong").allInnerTexts();
    await page.keyboard.press("Escape").catch(() => {});
    await page.locator("body").click({ position: { x: 1200, y: 700 } }).catch(() => {});
    check(eintraege.length > 0, `Mega-Menü „${clusters[i].trim()}“ hat Einträge`, eintraege.join(" · "));
    // „Bereich öffnen“
    await page.locator(".main-navigation .nav-cluster > button").nth(i).click({ force: true });
    await page.locator(".mega-menu .mega-intro button").first().click();
    await page.waitForTimeout(300);
    await sammeln(page, `${clusters[i].trim()} › Bereich öffnen`, "desktop"); seiten++;
    for (const eintrag of eintraege) {
      const vorher = errors.length;
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.locator(".main-navigation .nav-cluster > button").nth(i).click({ force: true });
      // CI-Fund #422/#430: direkt nach dem Organizer fand die Probe „Anfragen & Antworten“ 8 s lang nicht – ohne Hinweis, warum.
      // Scheitert der Tipp, steht jetzt der Zustand im Fehler (Seite, Menü offen?, was liegt über dem Menüknopf, Sperren der Akte).
      await page.locator(".mega-menu .mega-group button", { hasText: eintrag }).first().click().catch(async (e) => {
        const zustand = await page.evaluate((nr) => { const b = document.querySelectorAll(".main-navigation .nav-cluster > button")[nr]; const r = b?.getBoundingClientRect();
          const oben = r ? document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) : null;
          return { hash: location.hash, megaMenue: !!document.querySelector(".mega-menu"), aufgeklappt: b?.getAttribute("aria-expanded"), ueberKnopf: oben ? `${oben.tagName}.${String(oben.className).slice(0, 40)}` : null,
            organizerOffen: document.documentElement.classList.contains("organizer-offen"), akteInert: !!document.getElementById("root")?.hasAttribute("inert"), organizerSeite: document.querySelector("[data-organizer-halter]")?.getAttribute("data-organizer-seite") ?? null,
            fenster: document.querySelectorAll(".modal-backdrop").length }; }, i).catch(() => ({}));
        throw new Error(`Menüeintrag „${eintrag}“ nicht antippbar: ${e.message.split("\n")[0]} · Zustand ${JSON.stringify(zustand)}`);
      });
      await page.waitForTimeout(350);
      const crumb = await page.locator(".breadcrumb").innerText().catch(() => "");
      const n = await sammeln(page, `${clusters[i].trim()} › ${eintrag}`, "desktop"); seiten++;
      // S1 Teil B: „+ Unterpunkt“ / „+ Eigenen Bereich anlegen“ öffnen einen Dialog statt einer Seite – wieder schließen.
      if (await page.locator("[data-unterpunkt-dialog], [data-bereich-dialog]").count()) await page.locator("[data-unterpunkt-dialog] button[aria-label='Fenster schließen'], [data-bereich-dialog] button[aria-label='Fenster schließen']").first().click();
      // B3/B5 (10.12.2026): der Datei-Organizer ist ein Vollbild-Werkzeug über der Akte – „‹ Akte“ führt zurück.
      // 2.28.122: die Seite wird erst beim Öffnen geladen (lazy) – in der CI unter Last > 10 s; früher schluckte die Probe das Warten
      // still, der Organizer ging danach über das Menü und der nächste Menüklick lief ins Leere. Jetzt bis 45 s warten, sonst laut scheitern.
      // 2.28.127 (CI-Fund #430): der Rahmen des Organizers lädt beim ersten Öffnen rund 17 MB im Hauptfaden der Akte. In der CI tippte die
      // Probe „‹ Akte“ nach 0,6 s, der Rahmen lud versteckt weiter, und der nächste Menütipp kam nicht an. Erst „bereit“ abwarten (wie ein
      // Mensch, der die Seite sieht), dann zurück; danach muss die Akte wieder frei sein.
      if (/Organizer/.test(eintrag)) {
        const z = page.locator("[data-organizer-zurueck]"); await z.waitFor({ timeout: 45000 });
        await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 90000 });
        await z.click(); await page.locator("[data-organizer-seite]").waitFor({ state: "detached", timeout: 15000 });
        await page.waitForFunction(() => !document.documentElement.classList.contains("organizer-offen") && !document.getElementById("root")?.hasAttribute("inert"), null, { timeout: 15000 });
      }
      // 2.28.149: auch das Portemonnaie liegt über der ganzen Seite – × führt zurück.
      if (/^Portemonnaie/.test(eintrag)) {
        await page.locator("[data-pm-ort] [data-portemonnaie]").waitFor({ timeout: 45000 });
        await page.locator("[data-pm-ort] button[aria-label='Portemonnaie schließen']").first().click(); await page.locator("[data-pm-ort]").waitFor({ state: "detached", timeout: 15000 });
      }
      check(errors.length === vorher, `Seite „${eintrag}“ ohne Fehler (${n} Elemente)`, errors.slice(vorher).join(" | ") || crumb.replace(/\n/g, " › "));
    }
  }
  // Plan HS 07.12.2026 (S1): kein Fuß mehr. Seiten ohne Menüeintrag (Was gibt’s Neues?, Systemprüfung) über die Adresse.
  check((await page.locator(".site-footer, .footer-directory").count()) === 0, "Kein Fuß mehr");
  for (const seite of ["changelog", "systemcheck", "einstellungen"]) {
    const vorher = errors.length;
    await zuSeite(page, seite);
    await sammeln(page, `Adresse › #${seite}`, "desktop"); seiten++;
    check(errors.length === vorher, `Seite „#${seite}“ ohne Fehler`, errors.slice(vorher).join(" | "));
  }
  // Dialoge: ✦ unten rechts; Export unter Tresor & Backup › Mehr Möglichkeiten (eigene Proben).
  await page.locator(".ki-fab").click();
  { const modal = page.locator(".modal").last();
    const ok = await modal.isVisible().catch(() => false);
    if (ok) await sammeln(page, "Dialog › Mit KI arbeiten", "desktop");
    check(ok && (await modal.innerText()).includes("Was sieht die KI?"), "Dialog „Mit KI arbeiten“ öffnet sich");
    await page.locator('.modal button[aria-label="Fenster schließen"]').last().click().catch(() => {});
    await page.waitForTimeout(200);
    check(await page.locator(".modal-backdrop").count() === 0, "Dialog „Mit KI arbeiten“ schließt über ✕"); }
  check(errors.length === 0, "Desktop-Rundgang ohne Seitenfehler", errors.join(" | "));
  ok(`Desktop: ${seiten} Seiten besucht`);

  // ---------- Handy ----------
  const mobile = await (await browser.newContext(HANDY)).newPage();
  mobile.setDefaultTimeout(8000);
  const mErrors = collectErrors(mobile);
  await step("Handy: Start", async () => { await mobile.goto(app.base, { waitUntil: "networkidle" }); await ready(mobile); });
  await sammeln(mobile, "Startseite", "handy");
  await step("Handy: Hauptmenü-Knopf öffnet die Navigation", async () => {
    await mobile.locator(".mobile-menu-button").click();
    return (await mobile.locator(".main-navigation.mobile-open").count()) === 1;
  });
  let mSeiten = 0;
  for (let i = 0; i < clusters.length; i++) {
    if (!(await mobile.locator(".main-navigation.mobile-open").count())) await mobile.locator(".mobile-menu-button").click();
    await mobile.locator(".main-navigation .nav-cluster > button").nth(i).click({ force: true });
    const eintraege = await mobile.locator(".mega-menu .mega-group button strong").allInnerTexts();
    const erster = eintraege[0];
    await mobile.locator(".mega-menu .mega-group button", { hasText: erster }).first().click({ force: true });
    await mobile.waitForTimeout(350);
    await sammeln(mobile, `${clusters[i].trim()} › ${erster}`, "handy"); mSeiten++;
  }
  for (const eintrag of ["Vorgänge", "Dokumentenbibliothek", "Eingang", "Tresor & Backup", "Kalender & Fristen", "Tagebuch", "Hilfe", "Einstellungen"]) {
    await footer(mobile, eintrag); // seit S1 über das Menü (kein Fuß)
    await sammeln(mobile, `Menü › ${eintrag}`, "handy"); mSeiten++;
  }
  check(mErrors.length === 0, "Handy-Rundgang ohne Seitenfehler", mErrors.join(" | "));
  ok(`Handy: ${mSeiten} Seiten besucht`);
  // Überlauf: läuft etwas quer aus dem Fenster?
  const overflow = await mobile.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(overflow <= 0, "Handy: kein Querlaufen der Seite", `Überlauf ${overflow} px`);

  writeFileSync(path.join(ROOT, "docs/analyse/inventar-laufend.json"), JSON.stringify(inventar, null, 1));
  const gesamt = new Set(inventar.flatMap((s) => s.elemente.map((e) => `${e.art}|${e.text}`)));
  ok(`Inventar aus der laufenden App: ${inventar.length} Orte, ${gesamt.size} verschiedene Bedienelemente`);
} finally { await browser.close(); await app.stop(); }
function ok(t) { check(true, t); }
process.exit(summary("Rundgang"));
