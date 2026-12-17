// 2.28.123 (Klaus 17.12. nach dem Tablet-Test der 122, über HS4): die Laufzeile ist kurz – sichtbar nur Welle · „liest S. 1/2“ (bzw. „PDF 70/93 ·
// speichert 2/9“) · „Anhalten“ · ▾; Dateiname, „fortgesetzt“, „seit …“ stehen hinter ▾ (ab Werk zu). „Keine Bewegung“ und „Neu starten“
// erst nach echter Ruhe (5 min; hier für die Probe 4 s) – vorher nie. Bildschirm wieder an (Seite wieder sichtbar) misst neu.
// Gegenproben: alter Stand (__stapelLauf122) – nach Bildschirm-an kommt der Stillstand trotzdem; vor der Grenze gibt es nie „Neu starten“.
// Fotos 360/1280 in docs/vorschau/laufzeile-kurz-123/. Erfundene, gescannte Briefe (Bild-PDF ohne Textschicht).
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const FOTO = new URL("../../docs/vorschau/laufzeile-kurz-123/", import.meta.url).pathname; mkdirSync(FOTO, { recursive: true });
const SEITEN = stapel([0, 2], {}).seiten;

async function scanPdf(page, seiten) {
  return page.evaluate(async (seiten) => {
    if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const W = 1100, H = Math.round(W * 1.414); const doc = await window.PDFLib.PDFDocument.create();
    for (const s of seiten) {
      const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
      x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.fillStyle = "#222";
      for (const z of s.zeilen || []) { x.font = `${Math.round((z.gr || 1.6) / 100 * W)}px Arial`; x.fillText(z.text, z.x / 100 * W, z.y / 100 * H + 20); }
      const jpg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.8));
      doc.addPage([595.28, 841.89]).drawImage(await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer())), { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
  }, seiten);
}
const D = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: "de-DE" };
const H = { viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "de-DE" };
const S = { viewport: { width: 280, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "de-DE" };
// alter Stand (2.28.122) der Stillstand-Regeln – nur für die Gegenprobe eingesetzt
const ALT_CSS = `.laufzeile-reihe:has([data-stapel-aktiv="steht"]) { flex-wrap: wrap; row-gap: 2px; }
.laufzeile-reihe:has([data-stapel-aktiv="steht"]) .laufzeile-text { white-space: normal; overflow: visible; flex-basis: 100%; }
.laufzeile-reihe:has([data-stapel-aktiv="steht"]) .stapel-aktiv-zeile { flex: 1 1 100%; flex-wrap: wrap; min-width: 0; row-gap: 2px; }
.laufzeile-reihe:has([data-stapel-aktiv="steht"]) .stapel-haengt, .laufzeile-reihe:has([data-stapel-aktiv="steht"]) .stapel-haengt-text { white-space: normal; overflow: visible; }
.laufzeile-reihe { flex-wrap: wrap; } .stapel-haengt { display: inline; }`;
/** Höhe der Reihe und ob ein Teil umbricht (mehr als eine Textzeile hoch) */
const zeilenMass = (page, wo) => page.evaluate((wo) => {
  const r = document.querySelector(`${wo} .laufzeile-reihe`); if (!r) return null;
  const teile = [...r.querySelectorAll(".stapel-haengt-text, .stapel-haengt, .laufzeile-text, [data-stapel-neu-starten], .text-link")].filter((e) => e.getBoundingClientRect().width > 0);
  const hoch = (e) => { const lh = parseFloat(getComputedStyle(e).lineHeight) || parseFloat(getComputedStyle(e).fontSize) * 1.3; return e.getBoundingClientRect().height > lh * 1.6; };
  const neu = r.querySelector("[data-stapel-neu-starten]")?.getBoundingClientRect();
  return { hoch: Math.round(r.getBoundingClientRect().height), umbruch: teile.filter(hoch).map((e) => e.className || e.tagName), text: r.innerText.replace(/\s+/g, " ").trim(),
    neuGanz: !neu || (neu.width > 20 && neu.right <= innerWidth + 1), ueber: document.documentElement.scrollWidth > innerWidth + 1 };
}, wo);

async function fenster(groesse, name, vor) {
  const ctx = await browser.newContext(groesse);
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const pdf = Buffer.from(await scanPdf(page, SEITEN), "base64");
  await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  await page.waitForSelector("[data-stapel-pruefen]");
  await page.setInputFiles("[data-stapel-datei]", [{ name, mimeType: "application/pdf", buffer: pdf }]);
  await page.evaluate(vor);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-stand] [data-laufzeile-kurz]");
  return { ctx, page, errors };
}
const zeile = (page) => page.evaluate(() => {
  const z = document.querySelector("[data-stapel-stand] [data-laufzeile-kurz]"); if (!z) return null;
  const r = z.querySelector(".laufzeile-reihe"), rr = r.getBoundingClientRect();
  const kinder = [...r.children].filter((k) => k.getBoundingClientRect().width > 0);
  const tops = new Set(kinder.map((k) => Math.round(k.getBoundingClientRect().top + k.getBoundingClientRect().height / 2)));
  return { reihe: r.innerText.replace(/\s+/g, " ").trim(), hoch: Math.round(rr.height), zeilen: Math.max(...[...tops]) - Math.min(...[...tops]) <= 4 ? 1 : 2,
    ueber: rr.right > innerWidth + 1, pfeil: z.querySelector("[data-laufzeile-pfeil]")?.getAttribute("data-laufzeile-pfeil") || "", anhalten: !!z.querySelector("[data-stapel-abbrechen]"),
    details: z.querySelector("[data-laufzeile-details]")?.innerText.replace(/\s+/g, " ").trim() || "", neu: !!z.querySelector("[data-stapel-neu-starten]"),
    still: z.querySelector("[data-stapel-haengt]")?.textContent || "", welle: z.querySelector("[data-stapel-aktiv]")?.getAttribute("data-stapel-aktiv") || "",
    anim: getComputedStyle(z.querySelector("[data-stapel-aktiv] i")).animationName };
});

try {
  for (const [groesse, b] of [[H, 360], [D, 1280]]) {
    const { ctx, page, errors } = await fenster(groesse, "Post April.pdf", () => { window.__stapelOcrLang = 9000; });
    await step(`${b} px – kurze Zeile: Welle · „liest/erkennt S. 1/3“ · Anhalten · ▾ in EINER Zeile ≤ 32 px, kein Dateiname; Welle läuft auf und ab`, async () => {
      await page.waitForFunction(() => /S\. \d\/\d/.test(document.querySelector("[data-stapel-stand] [data-laufzeile-kurz] [data-stapel-stand-text]")?.textContent || ""));
      const r = await zeile(page);
      await page.screenshot({ path: `${FOTO}kurz-${b}.png` });
      return soll(r && r.zeilen === 1 && r.hoch <= 32 && !r.ueber && /^(liest|erkennt) S\. \d\/3/.test(r.reihe) && r.anhalten && r.pfeil === "zu" && !/Post April/.test(r.reihe) && r.anim === "stapel-aktiv-hupf", r) && `„${r.reihe}“ · ${r.hoch} px · Welle ${r.anim}`;
    });
    await step(`${b} px – ▾ zeigt die Einzelheiten (Dateiname, „PDF/Seite … von …“), ▴ klappt wieder zu`, async () => {
      await page.click("[data-stapel-stand] [data-laufzeile-pfeil]");
      const r = await zeile(page);
      await page.screenshot({ path: `${FOTO}auf-${b}.png` });
      await page.click("[data-stapel-stand] [data-laufzeile-pfeil]");
      const zu = await zeile(page);
      return soll(r.pfeil === "auf" && /Post April\.pdf/.test(r.details) && /Seite \d von 3/.test(r.details) && zu.pfeil === "zu" && !zu.details, { r, zu }) && r.details;
    });
    await ctx.close();
    if (errors.filter((e) => !/cdnjs|ERR_TUNNEL|Failed to load resource|Detected \d+ diacritics/.test(e)).length) fail(`Seitenfehler ${b}`, errors.join(" | "));
  }
  {
    const { ctx, page } = await fenster(H, "Post Mai.pdf", () => { window.__stapelHaengtAb = 4000; window.__stapelOcrHaengt = 1; });
    await step("360 px – vor der Grenze (Ruhe 2,5 s von 4 s) NIE „Neu starten“ oder „Keine Bewegung“; danach in der Zeile, eine Zeile", async () => {
      await page.waitForTimeout(2500);
      const vor = await zeile(page);
      await page.waitForSelector("[data-stapel-stand] [data-stapel-neu-starten]", { timeout: 30000 });
      const nach = await zeile(page);
      await page.screenshot({ path: `${FOTO}stillstand-360.png` });
      return soll(!vor.neu && !vor.still && nach.neu && /^Keine Bewegung seit \d+ s/.test(nach.still) && nach.zeilen === 1 && !nach.ueber && nach.welle === "steht", { vor, nach }) && `vorher „${vor.reihe}“ · danach „${nach.reihe}“`;
    });
    await ctx.close();
  }
  // 2.28.123 (HS4, Klaus' Foto bei 280 px: der Text stand Wort für Wort untereinander) – EINE Zeile, auch schmal
  {
    const { ctx, page } = await fenster(S, "Post August.pdf", () => { window.__stapelOcrLang = 6000; });
    await step("280 px – beim Lesen: EINE Zeile ≤ 32 px, kein Teil bricht um, nichts läuft über den Rand", async () => {
      await page.waitForFunction(() => /S\. \d\/\d/.test(document.querySelector("[data-stapel-stand] [data-stapel-stand-text]")?.textContent || ""));
      const m = await zeilenMass(page, "[data-stapel-stand]");
      await page.screenshot({ path: `${FOTO}kurz-280.png` });
      return soll(m.hoch <= 32 && !m.umbruch.length && !m.ueber, m) && `„${m.text}“ · ${m.hoch} px`;
    });
    await ctx.close();
  }
  for (const alt of [false, true]) {
    const { ctx, page } = await fenster(S, alt ? "Post Oktober.pdf" : "Post September.pdf", alt
      ? () => { window.__stapelHaengtAb = 3000; window.__stapelOcrHaengt = 1; window.__stapelLauf122 = true; }
      : () => { window.__stapelHaengtAb = 3000; window.__stapelOcrHaengt = 1; });
    if (alt) await page.addStyleTag({ content: ALT_CSS });
    await step(alt ? "Gegenprobe alter Stand (Regeln von 2.28.122): Stillstand bei 280 px bricht um – höher als 32 px bzw. Text in mehreren Zeilen"
                   : "280 px – Stillstand: „Keine Bewegung seit …“ (mit „…“ gekürzt) und „Neu starten“ ganz – EINE Zeile ≤ 32 px, nichts bricht um", async () => {
      await page.waitForSelector("[data-stapel-stand] [data-stapel-neu-starten]", { timeout: 30000 });
      const m = await zeilenMass(page, "[data-stapel-stand]");
      if (!alt) await page.screenshot({ path: `${FOTO}stillstand-280.png` });
      return soll(alt ? (m.hoch > 32 || m.umbruch.length > 0) : (m.hoch <= 32 && !m.umbruch.length && m.neuGanz && !m.ueber && /^Keine Beweg/.test(m.text)), m) && `„${m.text}“ · ${m.hoch} px${m.umbruch.length ? ` · bricht um: ${m.umbruch.join(", ")}` : ""}`;
    });
    await ctx.close();
  }
  for (const [groesse, b] of [[S, 280], [H, 360]]) {
    const ctx = await browser.newContext(groesse); const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await step(`${b} px – langer Wortlaut wie aus dem Organizer („PDF 71 von 93 · Briefe speichern 3 von 6 · 20261214-1207.pdf“) wird von selbst kurz: „PDF 71/93 · speichert 3/6“, eine Zeile`, async () => {
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("familienakte:vorgang", { detail: { id: "probe-org", name: "Organizer", n: 70, gesamt: 93, text: "PDF 71 von 93 · Briefe speichern 3 von 6 · 20261214-1207.pdf" } })));
      await page.waitForSelector("[data-hintergrund-vorgang='probe-org'] [data-laufzeile]");
      const m = await zeilenMass(page, "[data-hintergrund-vorgang='probe-org']");
      if (b === 280) await page.screenshot({ path: `${FOTO}organizer-280.png`, clip: { x: 0, y: 0, width: 280, height: 220 } });
      return soll(/PDF 71\/93 · speichert 3\/6/.test(m.text) && !/20261214/.test(m.text) && m.hoch <= 32 && !m.umbruch.length && !m.ueber, m) && `„${m.text}“ · ${m.hoch} px`;
    });
    await ctx.close();
  }
  for (const alt of [false, true]) {
    const { ctx, page } = await fenster(D, alt ? "Post Juli.pdf" : "Post Juni.pdf", alt
      ? () => { window.__stapelHaengtAb = 4000; window.__stapelOcrHaengt = 1; window.__stapelLauf122 = true; }
      : () => { window.__stapelHaengtAb = 4000; window.__stapelOcrHaengt = 1; });
    await step(alt ? "Gegenprobe alter Stand (__stapelLauf122): nach „Bildschirm wieder an“ bleibt der Stillstand stehen (misst nicht neu)"
                   : "Bildschirm wieder an (Seite wieder sichtbar) misst neu: ein angezeigter Stillstand verschwindet sofort, die Welle läuft wieder", async () => {
      await page.waitForSelector("[data-stapel-stand] [data-stapel-neu-starten]", { timeout: 30000 });
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      await page.waitForTimeout(1500);
      const r = await zeile(page);
      return soll(alt ? r.neu && r.welle === "steht" : !r.neu && !r.still && r.welle !== "steht", r) && (r.still || r.reihe);
    });
    await ctx.close();
  }
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Laufzeile kurz, Stillstand erst nach echter Ruhe (2.28.123)"));
