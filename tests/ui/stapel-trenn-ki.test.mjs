// Paket 119 (HS2/Klaus 14.12.2026): „Text mit KI prüfen“ im Schritt Trennen – in BEIDEN Modi, aus den unsicheren Wörtern lernen.
// A Akte (gestellte Claude-Schnittstelle, erfundener Schlüssel, 1280 und 360): Haken je Brief + EIN Haken „Alle“ (mixed), ohne Haken sagt
//   der Knopf, was zu tun ist; EIN Auftrag für alle Briefe, ohne Empfängernamen; Vorschläge als markierte Wörter im Leser; übernehmen →
//   Text berichtigt + Lernpaar; Gegenprobe: abgelehnt → kein Lernpaar (Zähler bleibt), geschützt (Kennzeichen) nie vorausgewählt.
// B Modus organizer (Probe-Seite mit fremdem Anschluss, ohne Schlüssel): Kopierweg mit dem pseudonymisierten Auftrag, Antwort einfügen →
//   Markierung → übernehmen → Lernpaar im Speicher der Probe-App.
import { build } from "esbuild";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { startApp, launchBrowser, ROOT, ready, footer, step, summary, collectErrors, fail, soll, internetAn } from "./_harness.mjs";
import { anthropicStellen, antwort, text, SCHLUESSEL } from "./_claude.mjs";

const app = await startApp();
const browser = await launchBrowser();
const BILDER = path.join(ROOT, "docs/vorschau/paket-119"); mkdirSync(BILDER, { recursive: true });
const LERNPAARE = "familienakte-stapel-lernpaare-v1";
const EMPFAENGER = ["Erika Probe", "Max Probe"];

/** Zwei erfundene Briefe (Textebene) mit dem Lesefehler „Kundennumrner“ und einem Kennzeichen. */
const zweiBriefe = (page, lib) => page.evaluate(async (lib) => {
  if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = lib; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
  const { PDFDocument, StandardFonts } = window.PDFLib; const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const [absender, wer, anrede] of [["Stadtwerke Musterhausen", "Frau Erika Probe", "Sehr geehrte Frau Probe,"], ["Erfundene Versicherung AG", "Herrn Max Probe", "Sehr geehrter Herr Probe,"]]) {
    const p = doc.addPage([595, 842]);
    [absender, wer, "Musterweg 3", "12345 Musterstadt", "Musterstadt, 03.11.2026", "Betreff: Ihre Unterlagen", anrede, "Ihre Kundennumrner bitte angeben.", "Kennzeichen XY-AB 12O", "Mit freundlichen Grüßen", "", "", "", "", "", "", "", "", "", "", "", "Seite 1 von 1"]
      .forEach((t, i) => p.drawText(t, { x: 60, y: 780 - i * 26, size: 12, font }));
  }
  return Array.from(await doc.save());
}, lib);
/** Antwort der KI aus dem Auftrag gebaut: Kundennumrner → Kundennummer, Kennzeichen 12O → 120 (geschützt) */
const kiAntwort = (f) => JSON.stringify([...[...f.matchAll(/^(T\d+S\d+Z\d+): .*Kundennumrner/gm)].map((m) => ({ zeile: m[1], alt: "Kundennumrner", neu: "Kundennummer" })),
  ...[...f.matchAll(/^(T\d+S\d+Z\d+): .*Kennzeichen/gm)].map((m) => ({ zeile: m[1], alt: "12O", neu: "120" }))]);

for (const [name, vp] of [["1280", { width: 1280, height: 800 }], ["360", { width: 360, height: 740 }]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, locale: "de-DE", hasTouch: vp.width < 600 });
  const page = await ctx.newPage(); page.setDefaultTimeout(60000);
  await page.addInitScript(() => { window.open = () => null; });
  // Klaus 14.12.: die festen Höhen setzt die Kleinblöcke-Sitzung in app/globals.css (#373) – hier dieselben Werte, damit die Probe prüft,
  // dass das Paket NUR diese Variablen nimmt (keine eigenen Höhen)
  await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = ":root{--knopf-hoehe:28px;--knopf-schrift:13px;--knopf-hoehe-haupt:32px;--feld-hoehe:28px;--such-hoehe:32px;--chip-hoehe:22px;--knopf-pad:0 10px}"; document.head.appendChild(st); }));
  const errors = collectErrors(page);
  const buch = await anthropicStellen(page);
  try {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await internetAn(page);
    await page.locator(".ki-fab").click(); await page.locator("[data-ki-weg]").waitFor();
    await page.locator("[data-ki-weg-knopf=claude]").click();
    await page.locator("[data-claude-schluessel]").fill(SCHLUESSEL); await page.locator("[data-claude-schluessel-speichern]").click();
    await page.locator("[data-claude-bereit]").waitFor();
    await page.locator("[data-ki-weg] button[aria-label='Fenster schließen']").click();
    if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Trennen KI.pdf", mimeType: "application/pdf", buffer: Buffer.from(await zweiBriefe(page, new URL("wfpdf/pdf-lib.min.js", app.base).href)) }]);
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector("[data-stapel-trenn-ki]");

    await step(`A ${name}: Akte – Knopf nie still, Haken je Brief und EIN Haken „Alle“ mit Zwischenzustand`, async () => {
      await page.click("[data-stapel-trenn-ki-start]");
      const h = await page.locator("[data-stapel-schritt=trennen] [data-stapel-hinweis]").innerText();
      await page.locator("[data-stapel-trenn-wahl='1']").check();
      const gemischt = await page.locator("[data-stapel-trenn-alle]").evaluate((el) => ({ ind: el.indeterminate, aria: el.getAttribute("aria-checked") }));
      await page.click("[data-stapel-trenn-alle]");
      const knopf = await page.locator("[data-stapel-trenn-ki-start]").innerText();
      return soll(/anhaken/.test(h) && gemischt.ind && gemischt.aria === "mixed" && /\(2\)/.test(knopf), { h, gemischt, knopf }) && `„${h}“ · mixed · „${knopf}“`;
    });
    await step(`A ${name}: EIN pseudonymisierter Auftrag, Vorschläge als Markierung im Leser, übernehmen → Text berichtigt + Lernpaar`, async () => {
      buch.drehbuch = async (body) => antwort([text(kiAntwort(body.messages[0].content))]);
      const vorher = buch.anfragen.length;
      await page.click("[data-stapel-trenn-ki-start]");
      await page.waitForSelector("[data-stapel-schritt=trennen] [data-leser-ki]");
      const hinaus = buch.anfragen.slice(vorher).map((a) => a.body.messages[0].content).join("\n");
      const klar = EMPFAENGER.filter((n) => hinaus.includes(n));
      const marken = await page.$$eval("[data-stapel-schritt=trennen] [data-leser-ki]", (l) => l.map((e) => e.getAttribute("data-leser-ki")).sort());
      soll(buch.anfragen.length - vorher === 1 && !klar.length && marken.join() === "ja,ja,schutz,schutz", { n: buch.anfragen.length - vorher, klar, marken });
      await page.locator("[data-stapel-schritt=trennen] [data-leser-ki=ja]").first().click();
      soll(await page.inputValue("[data-leser-wort]") === "Kundennummer", "Vorschlag nicht im Feld");
      // Klaus 14.12.: feste Höhen – Korrekturfeld und seine Knöpfe 28 px, kein Knopf/Feld im Fenster höher als 32 px, nur der Hauptknopf 32 px
      const hoehen = await page.evaluate(() => {
        const h = (el) => Math.round(el.getBoundingClientRect().height);
        const feld = [...document.querySelectorAll("[data-leser-wortfeld] input, [data-leser-wortfeld] button")].filter((e) => e.offsetParent).map(h);
        const zuHoch = [...document.querySelectorAll(".stapel-pruefen button, .stapel-pruefen input:not([type=checkbox]):not([type=radio]), .stapel-pruefen select")]
          .filter((e) => e.offsetParent && h(e) > 32 && !e.closest(".pl-seite, .pl-leiste")).map((e) => `${(e.innerText || e.getAttribute("aria-label") || e.tagName).trim().slice(0, 20)} ${h(e)}`);
        const haupt = [...document.querySelectorAll(".stapel-pruefen .modal-actions .button.primary")].filter((e) => e.offsetParent).map(h);
        return { feld, zuHoch, haupt };
      });
      soll(hoehen.feld.length >= 3 && hoehen.feld.every((x) => x === 28) && !hoehen.zuHoch.length && hoehen.haupt.every((x) => x === 32), hoehen);
      await page.screenshot({ path: path.join(BILDER, `trenn-ki-${name}.png`) });
      await page.click("[data-leser-wort-stimmt]");
      await page.waitForFunction(() => document.querySelectorAll("[data-stapel-schritt=trennen] [data-leser-ki=ja]").length === 1);
      const lp = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "[]"), LERNPAARE);
      const zeilen = await page.evaluate(() => JSON.stringify(window.__stapelProbe?.seiten?.map((s) => s.zeilen?.map((z) => z.text)) || []));
      soll(lp.length === 1 && lp[0].alt === "Kundennumrner" && lp[0].neu === "Kundennummer" && lp[0].n === 1, lp);
      return `1 Auftrag ohne Empfängernamen, Marken ${marken.join(",")}; übernommen → Lernpaar ${lp[0].alt}→${lp[0].neu}${/Kundennummer/.test(zeilen) ? ", Text berichtigt" : ""}`;
    });
    await step(`A ${name}: Gegenprobe – abgelehnt → kein neues Lernpaar; Kennzeichen (geschützt) zeigt das Original`, async () => {
      await page.locator("[data-stapel-schritt=trennen] [data-leser-ki=ja]").first().click(); await page.click("[data-leser-wort-ablehnen]");
      await page.locator("[data-stapel-schritt=trennen] [data-leser-ki=schutz]").first().click();
      const wert = await page.inputValue("[data-leser-wort]"); await page.click("[data-leser-wort-ablehnen]");
      const lp = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "[]"), LERNPAARE);
      return soll(lp.length === 1 && lp[0].n === 1 && wert === "12O", { lp, wert }) && `Lernpaare unverändert (n=${lp[0].n}), Kennzeichen-Feld „${wert}“`;
    });
    await step(`A ${name}: keine Seitenfehler`, async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
  } catch (error) { fail(`A ${name}: Abbruch`, String(error?.message || error)); }
  await ctx.close();
}

// ---- B: Modus organizer (fremder Anschluss), ohne Schlüssel → Kopierweg ----
const ziel = path.join(ROOT, "dist/apps/stapel-probe");
mkdirSync(ziel, { recursive: true });
await build({ entryPoints: [path.join(ROOT, "tests/ui/_stapel-organizer.tsx")], bundle: true, format: "esm", outfile: path.join(ziel, "probe.js"), jsx: "automatic", loader: { ".css": "css" }, logLevel: "error", define: { "process.env.NODE_ENV": '"production"' } });
const css = readdirSync(path.join(ROOT, "dist/assets")).filter((f) => /^index-.*\.css$/.test(f)).map((f) => `<link rel="stylesheet" href="../../assets/${f}">`).join("");
writeFileSync(path.join(ziel, "index.html"), `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${css}<link rel="stylesheet" href="probe.css"><title>Stapel-Probe</title></head><body><div id="probe"></div><script type="module" src="probe.js"></script></body></html>`);
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: "de-DE" });
  const page = await ctx.newPage(); page.setDefaultTimeout(60000);
  const errors = collectErrors(page);
  try {
    await page.goto(new URL("apps/stapel-probe/index.html?ki=1", app.base).href, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-stapel-datei]", { state: "attached" });
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Organizer KI.pdf", mimeType: "application/pdf", buffer: Buffer.from(await zweiBriefe(page, "../../wfpdf/pdf-lib.min.js")) }]);
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector("[data-stapel-trenn-ki]");
    await step("B Organizer: ohne Schlüssel Kopierweg – Auftrag ohne Klarnamen, Antwort einfügen → Markierung → übernehmen → Lernpaar", async () => {
      await page.click("[data-stapel-trenn-alle]"); await page.click("[data-stapel-trenn-ki-start]");
      await page.waitForSelector("[data-ki-kopieren]");
      const grund = await page.locator("[data-ki-kopieren-grund]").innerText();
      const auftrag = await page.inputValue("[data-ki-kopier-auftrag]");
      const klar = EMPFAENGER.filter((n) => auftrag.includes(n));
      await page.fill("[data-ki-kopier-antwort]", kiAntwort(auftrag)); await page.click("[data-ki-kopier-uebernehmen]");
      await page.waitForSelector("[data-stapel-schritt=trennen] [data-leser-ki=ja]");
      await page.locator("[data-stapel-schritt=trennen] [data-leser-ki=ja]").first().click(); await page.click("[data-leser-wort-stimmt]");
      const lp = await page.evaluate(() => JSON.parse(localStorage.getItem("probe-stapel-lernpaare") || "[]"));
      return soll(/Kein Schlüssel/.test(grund) && !klar.length && /⟦NAME-1⟧/.test(auftrag) && lp.length === 1 && lp[0].neu === "Kundennummer", { grund, klar, lp }) && `„${grund}“ · Auftrag mit ⟦NAME-1⟧ · Lernpaar ${lp[0].alt}→${lp[0].neu}`;
    });
    await step("B Organizer: keine Seitenfehler", async () => soll(!errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)).length, errors.join(" | ")));
  } catch (error) { fail("B Organizer: Abbruch", String(error?.message || error)); }
  await ctx.close();
}
await browser.close(); await app.stop();
process.exit(summary("Stapel: Text mit KI prüfen im Schritt Trennen"));
