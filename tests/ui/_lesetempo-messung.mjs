// 2.28.130 (HS5/Klaus 19.12.2026, Tempo): Messung statt Raten – derselbe erfundene, verrauschte Stapel (Stufe 1,5 ≈ schlechter Bürokopierer,
// dazu ein gemischter Stapel mit gut gescannten Seiten) wird dreimal gelesen: „Schnell“ (Tesseract), „Genau“ (PaddleOCR, jede Seite – so las der
// automatische Lauf bis 2.28.129) und „Hybrid“ (erst Schnell, schlecht gelesene Seiten einmal Genau – so liest er ab 2.28.130).
// Gemessen: Zeit je Seite (Wanduhr vom Start bis „Briefe“), Trefferquote = Anteil der Originalwörter, die richtig gelesen sind, und wie viele
// Seiten genau nachgelesen wurden. Der Gewinn hängt am Anteil gut gelesener Seiten: gut gescannt ≥ 3× schneller als „jede Seite Genau“,
// gemischt (jede 3. Seite schlecht) ≥ 1,4×, ganz schlecht kein Gewinn – nach 2 schlechten Seiten in Folge liest Hybrid gleich „Genau“
// (höchstens 20 % über „nur Genau“, Trefferquote wie Genau).
// Trefferquote Hybrid nie unter Schnell und höchstens 2 Punkte unter Genau. Gegenprobe: alter Lauf = Genau für jede Seite.
// Die Zahlen sind auf dem Prüfrechner gemessen (Chromium ohne Isolation, ein Faden – wie die Akte); auf dem Tablet ist alles langsamer.
// Gemessen 19.12.2026 (Prüfrechner, 10 Seiten je Stapel): gut 61,9 s → 16,8 s (3,7×), gemischt 65,5 s → 36,1 s (1,8×, Treffer 96,8 → 96,9 %),
// ganz schlecht 57,6 s → 67,6 s (1,17×, Treffer 91,5 % = 91,5 %).
// Nicht in der CI (≈ 5 min, nahe der Zeitgrenze der Oberflächenproben): node tests/ui/_lesetempo-messung.mjs (TEMPO_DUMP=datei.json für die Zahlen)
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const kern = (w) => w.toLocaleLowerCase("de").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
const SEITEN = stapel([0, 2, 5, 1, 3, 4], {}).seiten;

async function scan(page, seiten, stufen) {
  return page.evaluate(async ({ seiten, stufen }) => {
    if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    let z = 7; const zufall = () => ((z = (z * 16807) % 2147483647) / 2147483647);
    const doc = await window.PDFLib.PDFDocument.create();
    for (const [k, s] of seiten.entries()) {
      const stufe = stufen[k % stufen.length];
      const W = Math.round(1240 / (1 + 0.35 * stufe)), H = Math.round(W * 1754 / 1240);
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
  }, { seiten, stufen });
}

async function lesen(modus, stufen) {
  const ctx = await browser.newContext(DESKTOP);
  await ctx.addInitScript(([m]) => { try { localStorage.setItem("familienakte-texterkennung-v1", m === "schnell" ? "schnell" : "genau"); } catch { /* */ } if (m === "hybrid") { try { localStorage.setItem("familienakte-texterkennung-v1", "schnell"); } catch { /* */ } window.__stapelNachlesen = true; } }, [modus]);
  const page = await ctx.newPage(); page.setDefaultTimeout(1800000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  await page.setInputFiles("[data-stapel-datei]", [{ name: `Post ${modus}.pdf`, mimeType: "application/pdf", buffer: Buffer.from(await scan(page, SEITEN, stufen), "base64") }]);
  const t0 = Date.now();
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-briefe]", { timeout: 1800000 });
  const ms = Date.now() - t0;
  const probe = await page.evaluate(() => window.__stapelProbe);
  const lk = await page.evaluate(() => window.__lesekern || null);
  await ctx.close();
  let richtig = 0, gesamt = 0;
  probe.seiten.forEach((s, i) => {
    const wahr = (SEITEN[i]?.zeilen || []).flatMap((z) => z.text.split(/\s+/).map(kern)).filter((w) => w.length > 1);
    const gelesen = new Map(); for (const w of (s.zeilen || []).flatMap((z) => z.text.split(/\s+/).map(kern))) gelesen.set(w, (gelesen.get(w) || 0) + 1);
    for (const w of wahr) { gesamt++; const n = gelesen.get(w) || 0; if (n > 0) { richtig++; gelesen.set(w, n - 1); } }
  });
  return { modus, ms, msSeite: Math.round(ms / SEITEN.length), treffer: richtig / Math.max(1, gesamt), woerter: gesamt, nachgelesen: probe.seiten.filter((s) => s.nachgelesen).length, direkt: probe.seiten.filter((s) => s.direktGenau).length, schlecht: probe.seiten.filter((s) => s.schlecht).length, paddle: lk?.paddle ?? null };
}
const pz = (x) => `${(x * 100).toFixed(1)} %`;
const zeig = (r) => `${r.modus}: ${(r.ms / 1000).toFixed(1)} s (${(r.msSeite / 1000).toFixed(1)} s/Seite), Treffer ${pz(r.treffer)} von ${r.woerter} Wörtern, ${r.nachgelesen} Seiten genau nachgelesen, ${r.schlecht} schlecht`;
const ergebnis = {};

try {
  for (const [name, stufen] of [["gut gescannt (alle Seiten Stufe 0,7)", [0.7]], ["gemischt (4 von 6 Seiten gut gescannt, Stufe 0,7 · 2 Seiten Stufe 1,5)", [0.7, 0.7, 1.5]], ["ganz schlecht (alle Seiten Stufe 1,5)", [1.5]]]) {
    const r = {};
    await step(`Stapel ${name}: Schnell, Genau (alt) und Hybrid (neu) gelesen`, async () => {
      for (const m of ["schnell", "genau", "hybrid"]) { r[m] = await lesen(m, stufen); console.log(`   ${zeig(r[m])}`); }
      ergebnis[name] = r;
      return soll(r.schnell.woerter > 300 && r.genau.ms > 0 && r.hybrid.ms > 0, r) && `Genau ${(r.genau.ms / r.hybrid.ms).toFixed(1)}× so lang wie Hybrid`;
    });
    if (name.startsWith("gut")) {
      await step("Gut gescannt: Hybrid ≥ 3× schneller als „jede Seite Genau“ (alter Lauf); Trefferquote höchstens 2 Punkte unter Genau", async () => soll(r.genau.ms >= 3 * r.hybrid.ms && r.hybrid.treffer >= r.genau.treffer - 0.02, r) && `${(r.genau.ms / r.hybrid.ms).toFixed(1)}× · Hybrid ${pz(r.hybrid.treffer)} · Genau ${pz(r.genau.treffer)}`);
    } else if (name.startsWith("gemischt")) {
      await step("Gemischt: Hybrid ≥ 1,4× schneller als „jede Seite Genau“ (alter Lauf)", async () => soll(r.genau.ms >= 1.4 * r.hybrid.ms, r) && `${(r.genau.ms / r.hybrid.ms).toFixed(1)}×`);
      await step("Gemischt: Trefferquote Hybrid nicht schlechter als Schnell und höchstens 2 Punkte unter Genau", async () => soll(r.hybrid.treffer >= r.schnell.treffer - 0.005 && r.hybrid.treffer >= r.genau.treffer - 0.02, r) && `Hybrid ${pz(r.hybrid.treffer)} · Schnell ${pz(r.schnell.treffer)} · Genau ${pz(r.genau.treffer)}`);
    } else {
      await step("Ganz schlecht: Hybrid liest die schlecht gelesenen Seiten genau (nach 2 in Folge gleich „Genau“); Trefferquote höchstens 2 Punkte unter Genau, Zeit höchstens 20 % über Genau (10 Seiten; lange Stapel ≈ 8 %, nur jede 4. Seite probiert „Schnell“)", async () => soll(r.hybrid.nachgelesen >= 1 && r.hybrid.treffer >= r.genau.treffer - 0.02 && r.hybrid.ms <= 1.2 * r.genau.ms, r) && `${r.hybrid.nachgelesen} genau (${r.hybrid.direkt} gleich) · Hybrid ${pz(r.hybrid.treffer)} · Genau ${pz(r.genau.treffer)} · ${(r.hybrid.ms / r.genau.ms).toFixed(2)}× Zeit`);
    }
  }
  if (process.env.TEMPO_DUMP) (await import("node:fs")).writeFileSync(process.env.TEMPO_DUMP, JSON.stringify(ergebnis, null, 1));
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Lesetempo: Schnell · Genau · Hybrid"));
