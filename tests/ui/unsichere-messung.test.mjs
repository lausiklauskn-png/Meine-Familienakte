// 2.28.115 Block G (Klaus 10.12.2026: zu viele Wörter rot unterstrichen): Messung vorher/nachher an erfundenen, absichtlich schlechten
// Scans (klein, unscharf, grauer Druck, Rauschen, starke JPEG-Kompression) – echte Texterkennung wie in der App. Der Originaltext ist bekannt,
// darum wird gemessen, was Klaus stört: **Fehlalarme** = richtig gelesene Wörter, die trotzdem markiert sind – Ziel unter 20 %; und
// **Treffer** = falsch gelesene Wörter, die markiert sind – dürfen nicht weniger werden; jede falsch gelesene Angabe mit Ziffern ist markiert.
// Gegenprobe: Filter aus → Fehlalarme über 20 %. Stufe der Verschlechterung über UNSICHER_STUFE (Standard 1,5 ≈ schlechter Bürokopierer).
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { FRIST, stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const STUFE = Number(process.env.UNSICHER_STUFE || 1.5);
const kern = (w) => w.toLocaleLowerCase("de").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
// Gemessen wird immer am selben Text, sonst ist der Vergleich mit den Messwerten keiner: die mitwandernde Frist der Testbriefe steht hier fest.
const SEITEN = stapel([0, 2, 5], {}).seiten.map((s) => s.zeilen ? { ...s, zeilen: s.zeilen.map((z) => ({ ...z, text: z.text.replace(FRIST.text, process.env.UNSICHER_FRIST || "30.12.2026") })) } : s);
const WAHR = new Set(SEITEN.flatMap((s) => (s.zeilen || []).flatMap((z) => z.text.split(/\s+/).map(kern))));

async function schlechterScan(page, seiten, stufe) {
  return page.evaluate(async ({ seiten, stufe }) => {
    if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const W = Math.round(1240 / (1 + 0.35 * stufe)), H = Math.round(W * 1754 / 1240);
    let z = 7; const zufall = () => ((z = (z * 16807) % 2147483647) / 2147483647); // fest, damit jeder Lauf gleich ist
    const doc = await window.PDFLib.PDFDocument.create();
    for (const s of seiten) {
      const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
      x.fillStyle = "#f4f2ea"; x.fillRect(0, 0, W, H);
      x.save(); x.translate(W / 2, H / 2); x.rotate(-0.006); x.translate(-W / 2, -H / 2); x.filter = `blur(${0.35 * stufe}px)`; x.fillStyle = `rgb(${60 + 25 * stufe},${60 + 25 * stufe},${60 + 25 * stufe})`;
      for (const zl of s.zeilen || []) { x.font = `${zl.gr && zl.gr > 1.9 ? "bold " : ""}${Math.round((zl.gr || 1.6) / 100 * W)}px Arial`; x.fillText(zl.text, zl.x / 100 * W, zl.y / 100 * H + 20); }
      x.restore();
      const img = x.getImageData(0, 0, W, H); const d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = (zufall() - 0.5) * 60 * stufe; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      x.putImageData(img, 0, 0);
      const jpg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", Math.max(0.3, 0.75 - 0.15 * stufe)));
      doc.addPage([595.28, 841.89]).drawImage(await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer())), { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
  }, { seiten, stufe });
}

async function messen(browser, filterAus) {
  const ctx = await browser.newContext(DESKTOP);
  // 2.28.120: UNSICHER_LESER=genau misst mit PaddleOCR („Genau“, wie der Nachtlauf)
  await ctx.addInitScript(([aus, leser]) => { window.__unsicherMessen = []; if (aus) window.__unsicherFilterAus = true; if (leser) try { localStorage.setItem("familienakte-texterkennung-v1", leser); } catch { /* */ } }, [filterAus, process.env.UNSICHER_LESER || ""]);
  const page = await ctx.newPage(); page.setDefaultTimeout(600000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  await page.setInputFiles("[data-stapel-datei]", [{ name: "Post schlecht gescannt.pdf", mimeType: "application/pdf", buffer: Buffer.from(await schlechterScan(page, SEITEN, STUFE), "base64") }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-briefe]", { timeout: 600000 });
  const m = await page.evaluate(() => window.__unsicherMessen);
  const markiert = await page.locator("[data-leser-unsicher-zahl]").getAttribute("data-leser-unsicher-zahl").catch(() => "0");
  await ctx.close();
  if (process.env.UNSICHER_DUMP) (await import("node:fs")).writeFileSync(process.env.UNSICHER_DUMP + (filterAus ? ".aus" : "") + ".json", JSON.stringify({ m, errors }, null, 1));
  const woerter = m.length, vorher = m.filter((w) => w.vorher).length, nachher = m.filter((w) => w.nachher).length;
  const richtig = m.filter((w) => WAHR.has(kern(w.wort))), falsch = m.filter((w) => !WAHR.has(kern(w.wort)));
  const fa = (f) => richtig.filter(f).length / Math.max(1, richtig.length), tr = (f) => falsch.filter(f).length / Math.max(1, falsch.length);
  const ziffern = falsch.filter((w) => /\p{N}/u.test(w.wort)), zifferBleibt = ziffern.every((w) => w.nachher);
  const metrik = { fehlalarmVorher: fa((w) => w.vorher), fehlalarmNachher: fa((w) => w.nachher), trefferVorher: tr((w) => w.vorher), trefferNachher: tr((w) => w.nachher), richtig: richtig.length, falsch: falsch.length, berichtigt: m.filter((w) => w.roh && w.roh !== w.wort).map((w) => `${w.roh}→${w.wort}`) };
  const weg = m.filter((w) => w.vorher && !w.nachher).map((w) => `${w.wort}(${Math.round(w.sicherheit)})`);
  return { woerter, vorher, nachher, anteilVorher: vorher / Math.max(1, woerter), anteilNachher: nachher / Math.max(1, woerter), ziffern: ziffern.length, zifferBleibt, markiert: Number(markiert), weg, errors, ...metrik };
}
const pz = (x) => `${(x * 100).toFixed(1)} %`;

try {
  let mit;
  await step(`Schlechter Scan (Stufe ${STUFE}): Fehlalarme (richtig gelesen, trotzdem markiert) unter 20 %; der Leser zeigt die neue Zahl`, async () => {
    mit = await messen(browser, false);
    console.log(`   im Leser markiert: ${mit.markiert} (nach der Wortprüfung ${mit.nachher}, ohne Filter ${mit.vorher}; 2.28.120: schlecht gelesene Seiten behalten nur Ziffern-Angaben)`); console.log(`   Wörter ${mit.woerter} (richtig ${mit.richtig}, falsch ${mit.falsch}) · markiert ${pz(mit.anteilVorher)} → ${pz(mit.anteilNachher)} · Fehlalarme ${pz(mit.fehlalarmVorher)} → ${pz(mit.fehlalarmNachher)} · Treffer ${pz(mit.trefferVorher)} → ${pz(mit.trefferNachher)} · berichtigt: ${mit.berichtigt.join(" ") || "–"}`);
    return soll(mit.richtig > 200 && mit.fehlalarmVorher >= 0.2 && mit.fehlalarmNachher < 0.2 && mit.markiert <= mit.nachher, mit) && `Fehlalarme ${pz(mit.fehlalarmVorher)} → ${pz(mit.fehlalarmNachher)}`;
  });
  await step("Treffer nicht weniger: falsch gelesene Wörter sind mindestens so oft markiert wie vorher; jede falsch gelesene Angabe mit Ziffern ist markiert", async () => soll(mit.trefferNachher >= mit.trefferVorher && mit.zifferBleibt, mit) && `Treffer ${pz(mit.trefferVorher)} → ${pz(mit.trefferNachher)}, ${mit.ziffern} falsche Ziffern-Angaben alle markiert`);
  await step("Gegenprobe: Filter aus → Fehlalarme über 20 %", async () => {
    const aus = await messen(browser, true);
    return soll(aus.fehlalarmNachher >= 0.2 && aus.nachher === aus.vorher, aus) && `Fehlalarme ${pz(aus.fehlalarmNachher)}`;
  });
  // „Detected n diacritics“ meldet Tesseract selbst bei verrauschten Bildern (Konsole, kein Fehler der Seite)
  await step("Keine Seitenfehler", async () => { const e = (mit?.errors || []).filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource|Detected \d+ diacritics/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Unsichere Wörter: Messung"));
