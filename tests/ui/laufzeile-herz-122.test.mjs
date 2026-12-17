// 2.28.122 (Klaus über HS4): die Laufzeile sagt nie mehr „hängt?“, wenn das Programm in Wahrheit rechnet.
//  • Lange Seite (Texterkennung rechnet lange, meldet dabei Fortschritt = Herzschlag): dahinter steht, WAS passiert –
//    „liest Seite 1 … (seit 6 s)“ bzw. „erkennt Text auf Seite 1 …“ –, kein Stillstand-Hinweis.
//  • Echter Stillstand (die Erkennung kehrt nie zurück und meldet nichts): „Keine Bewegung seit … · Neu starten“, das Wort „hängt“ kommt nicht vor.
//  • Gegenprobe alter Stand (__stapelHerzAlt): dieselbe lange Seite zeigt „hängt?“.
// Grenzen für die Probe gesenkt (lang ab 2 s, Stillstand ab 4 s statt 15 s / 60 s). Fotos 1280, 360 und 360 bei Schrift 150 % in
// docs/vorschau/laufzeile-herz-122/. Erfundene, gescannte Briefe (Bild-PDF ohne Textschicht).
// 2.28.123: die Laufzeile ist kurz (Klaus 17.12.) – die Phase steht hinter ▾; die Probe klappt auf und misst die Zeile der Einzelheiten.
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const FOTO = new URL("../../docs/vorschau/laufzeile-herz-122/", import.meta.url).pathname;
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

async function fenster(groesse, schrift, name, vor) {
  const ctx = await browser.newContext(groesse);
  if (schrift !== 100) await ctx.addInitScript((p) => { try { localStorage.setItem("pro_schrift_v1", String(p)); } catch { /* egal */ } }, schrift);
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
  await page.waitForSelector("[data-stapel-stand] [data-laufzeile]");
  return { ctx, page, errors };
}
/** beobachtet die Laufzeile `ms` lang: gesehene Phasen, ob je ein Stillstand-Hinweis kam, Maße der Zeile */
async function beobachten(page, ms, foto) {
  const phasen = new Set(), still = new Set(); let mass = null;
  for (const bis = Date.now() + ms; Date.now() < bis;) {
    // 2.28.123 (Klaus 17.12.): die Phase steht hinter ▾ der kurzen Laufzeile – aufklappen, wenn zu
    await page.evaluate(() => { const k = document.querySelector('[data-stapel-stand] [data-laufzeile-pfeil="zu"]'); if (k) k.click(); });
    const r = await page.evaluate(() => { const z = document.querySelector("[data-stapel-stand] [data-laufzeile]"); if (!z) return null;
      const p = z.querySelector("[data-stapel-phase]"), h = z.querySelector("[data-stapel-haengt]"), t = z.querySelector("[data-laufzeile-details]") || z.querySelector("[data-stapel-stand-text]");
      const pr = p?.getBoundingClientRect(), zr = z.getBoundingClientRect();
      // ganz lesbar: die Phase liegt im Rahmen der Laufzeile und wird nicht mit „…“ gekürzt
      return { phaseGanz: !!p && pr.right <= zr.right + 1 && pr.left >= zr.left - 1 && !(t.scrollWidth > t.clientWidth + 1 && t.textContent.startsWith(p.textContent) && t.clientWidth < pr.width), phase: p?.textContent || "", haengt: h?.textContent || "", hoch: Math.round(z.querySelector(".laufzeile-reihe").getBoundingClientRect().height), ueber: document.documentElement.scrollWidth > innerWidth + 1,
        gekuerzt: t ? t.scrollWidth > t.clientWidth + 1 && getComputedStyle(t).textOverflow === "ellipsis" : false, schrift: parseFloat(getComputedStyle(document.documentElement).fontSize) }; });
    if (!r) break;
    if (r.phase) { phasen.add(r.phase.replace(/\d+ s\)/, "n s)")); if (!mass) { mass = r; if (foto) await page.screenshot({ path: foto }); } }
    if (r.haengt) still.add(r.haengt);
    await page.waitForTimeout(250);
  }
  return { phasen: [...phasen], still: [...still], mass };
}
const LANG = () => { window.__stapelLangAb = 2000; window.__stapelHaengtAb = 4000; window.__stapelOcrLang = 10000; };

try {
  for (const [groesse, b, schrift] of [[D, 1280, 100], [H, 360, 100], [H, 360, 150]]) {
    const name = `${b} px${schrift !== 100 ? ` · Schrift ${schrift} %` : ""}`;
    const { ctx, page, errors } = await fenster(groesse, schrift, "Post April.pdf", LANG);
    await step(`${name} – lange Seite (10 s Rechnen mit Herzschlag, Stillstand ab 4 s): „liest/erkennt … Seite 1 … (seit n s)“ ganz lesbar (${b === 360 ? "Text in eigener Zeile" : "eine Zeile"}), nie ein Stillstand-Hinweis`, async () => {
      const r = await beobachten(page, 9000, `${FOTO}lange-seite-${b}${schrift !== 100 ? `-schrift${schrift}` : ""}.png`);
      const ok = r.phasen.some((p) => /^(liest|erkennt Text auf) Seite 1 … \(seit n s\)$/.test(p)) && !r.still.length && r.mass && !r.mass.ueber && r.mass.phaseGanz && r.mass.hoch <= (b === 360 ? 3 : 1) * Math.ceil(32 * schrift / 100) + 2;
      return soll(ok, r) && `${r.phasen.join(" | ")} · Zeile ${r.mass?.hoch} px${r.mass?.gekuerzt ? ", Rest mit „…“" : ""}`;
    });
    await ctx.close();
    if (errors.filter((e) => !/cdnjs|ERR_TUNNEL|Failed to load resource|Detected \d+ diacritics/.test(e)).length) fail(`Seitenfehler ${name}`, errors.join(" | "));
  }
  for (const [groesse, b, schrift] of [[D, 1280, 100], [H, 360, 150]]) {
    const name = `${b} px${schrift !== 100 ? ` · Schrift ${schrift} %` : ""}`;
    const { ctx, page } = await fenster(groesse, schrift, "Post Mai.pdf", () => { window.__stapelHaengtAb = 3000; window.__stapelOcrHaengt = 1; });
    await step(`${name} – echter Stillstand (Erkennung stumm, kehrt nie zurück): „Keine Bewegung seit n s“ + „Neu starten“ (ganz im Rahmen), kein „hängt“`, async () => {
      await page.waitForSelector("[data-stapel-haengt]", { timeout: 60000 });
      await page.waitForTimeout(1200);
      const r = await page.evaluate(() => ({ text: document.querySelector("[data-stapel-haengt]")?.textContent || "", neu: (() => { const k = document.querySelector("[data-stapel-neu-starten]"), z = document.querySelector("[data-stapel-stand] [data-laufzeile]"); return !!k && k.getBoundingClientRect().right <= z.getBoundingClientRect().right + 1; })(), phase: !!document.querySelector("[data-stapel-stand] [data-stapel-phase]"), ueber: document.documentElement.scrollWidth > innerWidth + 1 }));
      await page.screenshot({ path: `${FOTO}stillstand-${b}${schrift !== 100 ? `-schrift${schrift}` : ""}.png` });
      return soll(/^Keine Bewegung seit \d+ s/.test(r.text) && !/hängt/i.test(r.text) && r.neu && !r.phase && !r.ueber, r) && r.text;
    });
    await ctx.close();
  }
  {
    const { ctx, page } = await fenster(D, 100, "Post Juni.pdf", () => { window.__stapelLangAb = 2000; window.__stapelHaengtAb = 4000; window.__stapelOcrLang = 10000; window.__stapelHerzAlt = true; });
    await step("Gegenprobe alter Stand (__stapelHerzAlt): dieselbe lange Seite zeigt „hängt?“ (Stillstand nur ab der letzten neuen Seite gezählt)", async () => {
      const r = await beobachten(page, 9000);
      return soll(r.still.some((t) => /hängt\?/.test(t)), r) && r.still.join(" | ");
    });
    await ctx.close();
  }
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Laufzeile 2.28.122 (Phase statt „hängt?“, Stillstand nur ohne Herzschlag)"));
