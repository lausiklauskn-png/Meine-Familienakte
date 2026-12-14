// Feste Höhen und Maße im Stapel-Fenster (Dauerregel, Klaus/HS2 14.12.2026) über ALLE Ansichten: Wählen, Trennen mit offenem
// Korrekturfeld, Zusammenführen, Einordnen – bei 360 und 1280 und bei der größten Schriftstufe A··A (150 %).
// Je Ansicht: kein Knopf/Feld höher als 32 px × Schriftfaktor (nur der Hauptknopf bis dahin, alle anderen bis 28 px × Faktor + 1),
// kein Knopf über (fast) die volle Breite, nichts abgeschnitten (Text im Knopf, Fenster seitlich), Lücke zwischen Knöpfen höchstens 6 px × Faktor.
// Die Variablen setzt app/globals.css (#373, in rem); bis dahin stellt die Probe dieselben Werte ein, damit sie prüft, dass das Paket NUR
// diese Variablen nimmt. Misst die Höhe von Kopf + Schrittleiste + Hinweiszeilen bei 360 (Wert in den PR-Text). Erfundene Briefe.
import { readFileSync } from "node:fs";
import { startApp, launchBrowser, ROOT, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";
import path from "node:path";

const app = await startApp();
const browser = await launchBrowser();
const src = readFileSync(path.join(ROOT, "tests/ui/stapel-trennen.test.mjs"), "utf8");
const scanPdf = new Function(`return (${src.slice(src.indexOf("async function scanPdf"), src.indexOf("const datei =")).replace("async function scanPdf", "async function")})`)();
const VARIABLEN = ":root{--knopf-hoehe:1.75rem;--knopf-schrift:.8125rem;--knopf-hoehe-haupt:2rem;--feld-hoehe:1.75rem;--such-hoehe:2rem;--chip-hoehe:1.375rem;--zeile-hoehe:2.25rem;--knopf-pad:0 .625rem;--knopf-luecke:.375rem}";

/** Misst die sichtbare Ansicht des Stapel-Fensters. f = Schriftfaktor (1 oder 1,5). */
const messen = (page, f) => page.evaluate((f) => {
  const fenster = document.querySelector(".stapel-pruefen"); const fr = fenster.getBoundingClientRect();
  const sichtbar = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
  const name = (e) => (e.innerText || e.value || e.getAttribute("aria-label") || e.tagName).trim().replace(/\s+/g, " ").slice(0, 24);
  const fehler = [];
  const elemente = [...fenster.querySelectorAll("button, input:not([type=checkbox]):not([type=radio]):not([type=file]), select")].filter(sichtbar).filter((e) => !e.matches(".sr-only")).filter((e) => !e.closest(".pl-seite > canvas, .pl-leiste, .stapel-mini, .zf-bild"));
  for (const e of elemente) {
    const r = e.getBoundingClientRect(), h = Math.round(r.height);
    const haupt = e.matches(".modal-actions .button.primary");
    const grenze = Math.round((haupt || e.closest(".pl-suche") ? 32 : 28) * f) + 1; // Hauptknopf und Suche 32, alles andere 28
    if (h > grenze && !e.matches(".stapel-mini, .pl-unsicher")) fehler.push(`zu hoch: „${name(e)}“ ${h} px (≤ ${grenze})`);
    if (e.matches(".button, .text-link") && r.width > fr.width * 0.9) fehler.push(`volle Breite: „${name(e)}“ ${Math.round(r.width)} von ${Math.round(fr.width)} px`);
    if (e.matches(".button") && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) fehler.push(`abgeschnitten: „${name(e)}“`);
    if (r.right > innerWidth + 0.5 || r.left < -0.5) fehler.push(`über den Rand: „${name(e)}“`);
  }
  if (fenster.scrollWidth > fenster.clientWidth + 1) fehler.push(`Fenster schiebt seitlich (${fenster.scrollWidth} > ${fenster.clientWidth})`);
  // Lücke zwischen Knöpfen einer Reihe
  for (const reihe of fenster.querySelectorAll(".modal-actions, .button-row, .stapel-trenn-ki")) {
    const k = [...reihe.children].filter((c) => sichtbar(c) && c.matches(".button, button, label")).map((c) => c.getBoundingClientRect()).sort((a, b) => a.top - b.top || a.left - b.left);
    for (let i = 1; i < k.length; i++) if (Math.abs(k[i].top - k[i - 1].top) < 4) { const l = Math.round(k[i].left - k[i - 1].right); if (l > Math.round(6 * f) + 1) fehler.push(`Lücke ${l} px in „${reihe.className.split(" ")[0]}“`); }
  }
  // Kopf + Schrittleiste + Hinweiszeilen: vom Fensteroberrand bis zum Beginn des Inhalts (Leser, Karten oder Liste)
  const inhalt = fenster.querySelector(".pdf-leser, .stapel-karten, .stapel-liste, .stapel-wahl-knoepfe");
  const kopf = inhalt ? Math.round(inhalt.getBoundingClientRect().top - fr.top) : -1;
  return { fehler, kopf, zahl: elemente.length };
}, f);

const ergebnis = {};
for (const [name, vp] of [["360", { width: 360, height: 740 }], ["1280", { width: 1280, height: 800 }]]) for (const schrift of [100, 150]) {
  const f = schrift / 100, wo = `${name} · A··A ${schrift} %`;
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, locale: "de-DE", hasTouch: vp.width < 600 });
  await ctx.addInitScript(({ v, schrift }) => { try { localStorage.setItem("pro_schrift_v1", String(schrift)); } catch { /* */ } document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = v; document.head.appendChild(st); }); }, { v: VARIABLEN, schrift });
  await ctx.addInitScript("globalThis.__unsicherUnter = 93; globalThis.__unsicherFilterAus = true;");
  const page = await ctx.newPage(); page.setDefaultTimeout(180000);
  const errors = collectErrors(page);
  try {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    const prozent = await page.evaluate(() => document.documentElement.dataset.proSchrift || "100");
    if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    const st = stapel([0, 2], { mitTrennblatt: false });
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Maße Probe.pdf", mimeType: "application/pdf", buffer: Buffer.from(await scanPdf(page, st.seiten), "base64") }]);
    await page.waitForSelector("[data-stapel-lesart]");
    await step(`${wo}: Wählen`, async () => { const m = await messen(page, f); ergebnis[`${wo} Wählen`] = m.kopf; return soll(prozent === String(schrift) && !m.fehler.length, { prozent, ...m }) && `${m.zahl} Bedienelemente geprüft`; });
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector("[data-stapel-schritt=trennen] [data-leser-unsicher]", { timeout: 600000 });
    await step(`${wo}: Trennen mit offenem Korrekturfeld`, async () => {
      const marke = page.locator("[data-stapel-schritt=trennen] [data-leser-unsicher]").nth(2); await marke.scrollIntoViewIfNeeded(); await marke.click();
      await page.waitForSelector("[data-leser-wortfeld]");
      const m = await messen(page, f); ergebnis[`${wo} Trennen`] = m.kopf;
      await page.click("[data-leser-wort-zu]").catch(() => page.keyboard.press("Escape"));
      return soll(!m.fehler.length, m) && `${m.zahl} Bedienelemente, Kopf ${m.kopf} px`;
    });
    await step(`${wo}: Zusammenführen offen`, async () => {
      await page.click("[data-zf-oeffnen]"); await page.waitForSelector("[data-zf-container]");
      await page.click("[data-zf-seite-dazu='0']").catch(() => undefined);
      const m = await messen(page, f);
      await page.click("[data-zf-oeffnen]");
      return soll(!m.fehler.length, m) && `${m.zahl} Bedienelemente`;
    });
    await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]');
    await page.waitForFunction(() => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length >= 2, null, { timeout: 180000 });
    await step(`${wo}: Einordnen`, async () => { const m = await messen(page, f); ergebnis[`${wo} Einordnen`] = m.kopf; return soll(!m.fehler.length, m) && `${m.zahl} Bedienelemente`; });
    await step(`${wo}: keine Seitenfehler`, async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
  } catch (error) { fail(`${wo}: Abbruch`, String(error?.message || error)); }
  await ctx.close();
}
console.log(`Kopf + Schrittleiste + Hinweiszeilen (px bis zum Inhalt): ${JSON.stringify(ergebnis)}`);
await browser.close(); await app.stop();
process.exit(summary("Stapel-Fenster: feste Maße in allen Ansichten"));
