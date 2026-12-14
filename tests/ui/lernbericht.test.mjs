// Lernbericht (HS2 10.12.2026): Hilfe › App verbessern zeigt nur einen schlanken Knopf „Lernbericht erstellen“ (eine Zeile, mit ⓘ);
// erst danach Bericht + „Kopieren“ / „Als Datei teilen“ / „Zurücksetzen“. Nur Zählwerte: ein Satz und ein Dateiname in den
// Zählwerten des Stapel-Pakets dürfen nicht im Bericht stehen. 1280 und 360 px. Alle Namen erfunden.
import path from "node:path";
import { readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, summary, collectErrors, ROOT } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";

const FOTOS = process.env.B8_FOTOS ? path.join(ROOT, "docs/vorschau/fa-kleinbloecke") : null;
const STAPEL = JSON.stringify({ "korrektur.titel": 4, "trenn.vorschlag-ok": 7, saetze: "Hallo Familie Wolkenhaus", "Brief_Wolkenhaus.pdf": 2 });
const app = await startApp();
const browser = await launchBrowser();
try {
  for (const breite of [1280, 360]) {
    const ctx = await browser.newContext({ ...DESKTOP, viewport: { width: breite, height: breite === 360 ? 740 : 800 }, serviceWorkers: "block", permissions: ["clipboard-read", "clipboard-write"], acceptDownloads: true });
    await ctx.addInitScript((s) => { try { if (!sessionStorage.getItem("lb-probe")) { sessionStorage.setItem("lb-probe", "1"); localStorage.setItem("familienakte-stapel-lernen-v1", s); } } catch { /* */ } }, STAPEL);
    const page = await ctx.newPage(); page.setDefaultTimeout(20000);
    await page.addInitScript(windowStub);
    const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    const knopfHoehe = await page.evaluate(() => (() => { const c = getComputedStyle(document.documentElement), v = c.getPropertyValue("--knopf-hoehe").trim(); return parseFloat(v) * (v.endsWith("rem") ? parseFloat(c.fontSize) : 1); })()); // Variable steht in rem (wächst mit A··A)
    await footer(page, "Dokumentenbibliothek");
    await footer(page, "Hilfe");
    const thema = page.locator("details[data-app-verbessern]");
    await thema.locator("summary").click();
    const karte = thema.locator("[data-lernbericht]");

    await step(`${breite} px: „App verbessern“ zeigt nur den schlanken Knopf „Lernbericht erstellen“ mit ⓘ in einer Zeile, noch kein Bericht`, async () => {
      const m = await karte.evaluate((k) => {
        const knoepfe = [...k.querySelectorAll("button")].filter((b) => b.offsetParent);
        const haupt = k.querySelector("[data-lernbericht-erstellen]").getBoundingClientRect(), info = k.querySelector("[aria-label='Lernbericht erklären']").getBoundingClientRect();
        return { n: knoepfe.length, texte: knoepfe.map((b) => b.textContent.trim() || b.getAttribute("aria-label")), h: Math.round(haupt.height), eineZeile: Math.abs((haupt.top + haupt.bottom) / 2 - (info.top + info.bottom) / 2) < 6, bericht: !!k.querySelector("[data-lernbericht-text]") };
      });
      return soll(m.n === 2 && m.texte[0] === "Lernbericht erstellen" && Math.abs(m.h - knopfHoehe) <= 1 && m.eineZeile && !m.bericht, m) && `${m.texte.join(" + ")}, ${m.h} px`;
    });
    await step(`${breite} px: Bericht mit vier Abschnitten und Zählwerten – kein Satz, kein Name, kein Dateiname`, async () => {
      await karte.locator("[data-lernbericht-erstellen]").click();
      const t = await karte.locator("[data-lernbericht-text]").innerText();
      const abschnitte = ["[Texterkennung]", "[Stapeltrennung]", "[Sortieren (Organizer)]", "[Bedienung]"].every((a) => t.includes(a));
      const raus = ["Wolkenhaus", "Hallo", ".pdf"].filter((w) => t.includes(w));
      if (FOTOS) await thema.screenshot({ path: path.join(FOTOS, `lernbericht-${breite}.png`) });
      return soll(abschnitte && /korrektur\.titel = 4/.test(t) && /seite\.documents = \d/.test(t) && /seite\.help = \d/.test(t) && !raus.length, { t, raus }) && `${t.split("\n").length} Zeilen`;
    });
    await step(`${breite} px: „Kopieren“ legt genau den Bericht in die Zwischenablage, „Als Datei teilen“ gibt eine .txt mit demselben Text`, async () => {
      const t = await karte.locator("[data-lernbericht-text]").innerText();
      await karte.locator("[data-lernbericht-kopieren]").click();
      await karte.locator('[data-lernbericht-kopieren][aria-label="Kopiert"]').waitFor({ timeout: 5000 });
      const kopie = await page.evaluate(() => navigator.clipboard.readText());
      const [download] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }), karte.locator("[data-lernbericht-teilen]").click()]);
      const name = download.suggestedFilename(), inhalt = readFileSync(await download.path(), "utf8");
      return soll(kopie === t && /^Lernbericht-Familienakte-\d{4}-\d{2}-\d{2}\.txt$/.test(name) && inhalt === t, { gleich: kopie === t, name, gleichDatei: inhalt === t }) && name;
    });
    await step(`${breite} px: Knöpfe im Knopfmaß in EINER Reihe (am Handy Symbole), nichts über den Rand`, async () => {
      const m = await karte.evaluate((k) => { const kr = k.getBoundingClientRect(); const b = [...k.querySelectorAll(".button-row .button")].map((x) => x.getBoundingClientRect()); return { h: b.map((r) => Math.round(r.height)), reihen: new Set(b.map((r) => Math.round(r.top))).size, raus: b.filter((r) => r.right > kr.right + 1).length, seitlich: document.documentElement.scrollWidth > innerWidth + 1 }; });
      return soll(m.h.length === 3 && m.h.every((h) => Math.abs(h - knopfHoehe) <= 1) && m.reihen === 1 && !m.raus && !m.seitlich, m) && `${m.h.length} Knöpfe in ${m.reihen} Reihe(n)`; // Regel „Handy kompakt“: eine Reihe, am Handy Symbole
    });
    await step(`${breite} px: „Zurücksetzen“ setzt alle Zählwerte auf null (auch die des Stapel-Pakets)`, async () => {
      await karte.locator("[data-lernbericht-zuruecksetzen]").click();
      const t = await karte.locator("[data-lernbericht-text]").innerText();
      const stapel = await page.evaluate(() => localStorage.getItem("familienakte-stapel-lernen-v1"));
      return soll(!/ = \d/.test(t) && /\[Stapeltrennung\]\n\(noch keine Zählwerte\)/.test(t) && stapel === null, { t, stapel }) && "alle Abschnitte leer";
    });
    await step(`${breite} px: keine Seitenfehler`, async () => soll(!errors.length, errors.slice(0, 3)));
    await ctx.close();
  }
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Lernbericht"));
