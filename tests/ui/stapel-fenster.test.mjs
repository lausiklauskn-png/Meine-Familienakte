// 2.28.114 (Klaus 10.12.2026, Prüfen-Fenster mit 40 Seiten): die Bedienknöpfe („Trennung stimmt – weiter“ …) lagen unten außer Sicht.
// Jetzt feste Kopfleiste (Schritte, Stapel-Zeile, Werkzeugleiste des Lesers) und feste Fußleiste (Haupthandlungen); nur Miniaturen und
// Seiten scrollen. Probe bei 1280 px und 360 px: Fußknopf ohne Scrollen sichtbar und antippbar, auch nachdem die Seiten bis ans Ende
// gescrollt sind; Kopf bleibt; nichts läuft seitlich über. Gegenprobe alter Stand: der Knopf liegt unter dem Bildrand.
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();

async function textPdf(page, seiten) {
  return page.evaluate(async (seiten) => {
    if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const { PDFDocument, StandardFonts } = window.PDFLib;
    const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
    for (const s of seiten) {
      const p = doc.addPage([595.28, 841.89]);
      for (const z of s.zeilen || []) { const gr = Math.round((z.gr || 1.6) / 100 * 595.28 * 0.75); p.drawText(z.text, { x: z.x / 100 * 595.28, y: 841.89 * (1 - z.y / 100) - gr, size: gr, font }); }
    }
    const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
  }, seiten);
}
let nr = 0;
const eigen = (seiten) => seiten.map((s) => s.zeilen ? { ...s, zeilen: [...s.zeilen, { text: `Unser Zeichen Fenster-${nr++}`, y: 92, x: 12, gr: 1.2 }] } : s);

/** Liegt das Element ganz im Bild und ist es oben (nicht verdeckt)? */
const imBild = (page, sel) => page.evaluate((sel) => {
  const el = document.querySelector(sel); if (!el) return { da: false };
  const r = el.getBoundingClientRect(); const mitte = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return { da: true, oben: r.top, unten: r.bottom, hoehe: innerHeight, sichtbar: r.top >= 0 && r.bottom <= innerHeight && r.width > 0, frei: !!mitte && (mitte === el || el.contains(mitte)) };
}, sel);

try {
  for (const [name, vp] of [["1280 px", { width: 1280, height: 800 }], ["360 px (Handy)", { width: 360, height: 740 }]]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, locale: "de-DE", ...(vp.width < 500 ? { isMobile: true, hasTouch: true } : {}) });
    const page = await ctx.newPage(); page.setDefaultTimeout(120000); const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    const seiten = eigen(stapel([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3]).seiten);
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Post 40.pdf", mimeType: "application/pdf", buffer: Buffer.from(await textPdf(page, seiten), "base64") }]);
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector("[data-stapel-art]", { timeout: 300000 });
    await page.waitForTimeout(500);

    await step(`${name}: „Trennung stimmt – weiter“ ohne Scrollen sichtbar und antippbar (${seiten.length} Seiten)`, async () => {
      const k = await imBild(page, '[data-stapel-schritt="trennen"] [data-stapel-weiter]');
      soll(k.sichtbar && k.frei, k);
      return `Knopf unten bei ${Math.round(k.unten)} von ${k.hoehe} px`;
    });
    await step(`${name}: Seiten bis ans Ende gescrollt – Fußknopf, Schritte und Werkzeugleiste bleiben stehen`, async () => {
      await page.evaluate(() => { const b = document.querySelector(".pl-band"); b.scrollTop = b.scrollHeight; });
      await page.waitForTimeout(400);
      const k = await imBild(page, '[data-stapel-schritt="trennen"] [data-stapel-weiter]');
      const schritte = await imBild(page, ".stapel-schritte"), kopf = await imBild(page, ".pl-kopf");
      const fenster = await page.evaluate(() => { const m = document.querySelector(".stapel-pruefen"); return { scroll: m.scrollTop, quer: document.documentElement.scrollWidth > innerWidth + 1 || m.scrollWidth > m.clientWidth + 1 }; });
      soll(k.sichtbar && k.frei && schritte.sichtbar && kopf.sichtbar && fenster.scroll === 0 && !fenster.quer, { k, schritte, kopf, fenster });
      return "fest";
    });
    await step(`${name}: Schrittleiste – kein Schrittname abgeschnitten (HS2-Befund „1 Wä…“; Gegenprobe alte Leiste am Handy rot)`, async () => {
      const ab = () => page.evaluate(() => [...document.querySelectorAll(".stapel-schritte li span")].filter((s) => s.getBoundingClientRect().width && s.scrollWidth > s.clientWidth + 1).map((s) => s.textContent));
      const jetzt = await ab(); soll(!jetzt.length, jetzt);
      const alt = await page.addStyleTag({ content: ".stapel-pruefen .stapel-schritte li { flex: 1 1 0 !important; } .stapel-pruefen .stapel-schritte li span { display: block !important; overflow: hidden !important; text-overflow: ellipsis !important; }" });
      const gegen = await ab(); await alt.evaluate((e) => e.remove());
      if (vp.width < 600) soll(gegen.length > 0, { gegenprobe: gegen });
      return vp.width < 600 ? `Gegenprobe alte Leiste: ${gegen.join(", ")} abgeschnitten` : "ganz lesbar";
    });
    await step(`${name}: keine Seitenfehler`, async () => soll(!errors.length, errors.join(" | ")));
    await ctx.close();
  }
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel-Fenster: feste Kopf- und Fußleiste"));
