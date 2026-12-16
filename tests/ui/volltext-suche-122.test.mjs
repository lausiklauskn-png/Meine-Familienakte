// 2.28.122 (HS4): die Suche über den vollen Text bleibt flüssig – 100 Dokumente mit je ≈ 150.000 Zeichen (erfundene Wörter, häufige und
// seltene wie in echter Post), ein Suchwort steht nur auf der letzten Seite von Dokument 100.
//  • Treffer erscheint < 1 s nach der letzten Eingabe; während Eingabe und Suche keine lange Aufgabe > 200 ms (Oberfläche bleibt bedienbar).
//    Dafür: je Dokument einmal die verschiedenen Wörter (suchWoerter), aufbereiteter Suchtext gemerkt, gesucht 250 ms nach der letzten Eingabe.
//  • Gegenprobe alter Stand (__sucheAlt: ganzer Text, jede Eingabe sofort, nichts gemerkt) reißt die Grenze.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp();
const browser = await launchBrowser();
const WORT = "Zielwortkranich";

async function messen(page) {
  const feld = page.locator(".global-search input");
  await feld.fill(""); await page.waitForTimeout(300);
  await page.evaluate(() => { window.__lang = []; window.__lo?.disconnect(); window.__lo = new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lang.push(Math.round(e.duration)); }); window.__lo.observe({ type: "longtask", buffered: false }); });
  await feld.click();
  await page.keyboard.type(WORT, { delay: 70 });
  const t0 = Date.now();
  const gefunden = await page.waitForFunction(() => [...document.querySelectorAll(".search-results article")].some((a) => /Akte 100(?!\d)/.test(a.textContent || "")), null, { timeout: 30000 }).then(() => true, () => false);
  const ms = Date.now() - t0;
  await page.waitForTimeout(300);
  const lang = await page.evaluate(() => window.__lang || []);
  return { gefunden, ms, laengste: lang.length ? Math.max(...lang) : 0, lange: lang.filter((d) => d > 200).length };
}
async function geladen(page) {
  const feld = page.locator(".global-search input");
  for (let i = 0; i < 120; i++) {
    await feld.fill("Probewortreiher"); await page.waitForTimeout(500);
    const da = await page.evaluate(() => [...document.querySelectorAll(".search-results article")].some((a) => /Akte 100(?!\d)/.test(a.textContent || "")));
    if (da) return true;
  }
  return false;
}

try {
  const ctx = await browser.newContext(DESKTOP); const page = await ctx.newPage(); page.setDefaultTimeout(60000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const anlage = await page.evaluate(async ({ WORT }) => {
    const f = window.__vaultFixture; const h = await f.browserVault(); await f.removeSampleFamily(h).catch(() => undefined);
    // erfundener Wortschatz (Silben), Häufigkeit wie in echter Post: wenige Wörter oft, viele selten
    const silben = ["ver", "trag", "kun", "den", "num", "mer", "zah", "lung", "bei", "trag", "stadt", "werk", "rech", "nung", "lei", "stung", "frist", "an", "ge", "bot", "kon", "to", "sum", "me", "mo", "nat", "jahr", "ab", "schlag", "zäh", "ler", "stand", "ta", "rif", "preis", "netz", "ent", "gelt", "steu", "er"];
    let z = 42; const rnd = () => (z = (z * 1103515245 + 12345) % 2147483648) / 2147483648;
    const wort = () => { const n = 2 + Math.floor(rnd() * 3); let w = ""; for (let i = 0; i < n; i++) w += silben[Math.floor(rnd() * silben.length)]; return w; };
    const schatz = Array.from({ length: 12000 }, wort);
    const t0 = Date.now(); let zeichen = 0;
    for (let d = 1; d <= 100; d++) {
      const seiten = [];
      for (let s = 1; s <= 100; s++) {
        const teile = [`Seite ${s} von 100`];
        for (let k = 0; k < 140; k++) teile.push(schatz[Math.floor(schatz.length * Math.pow(rnd(), 3))]);
        if (s === 100) teile.push(d === 100 ? WORT : "Probewortreiher".replace("reiher", d === 1 ? "x" : "y"), d === 100 ? "Probewortreiher" : "");
        seiten.push(teile.join(" "));
      }
      const text = seiten.join("\f"); zeichen += text.length;
      const pdf = new File([new Uint8Array([37, 80, 68, 70, 10, d])], `Akte ${d}.pdf`, { type: "application/pdf" });
      await f.saveLocalDocument(h, pdf, { category: "Wohnen", documentDate: null, notes: null, titel: `Akte ${d}`, textAuszug: text.slice(0, 20000), volltext: { text, quelle: "eingang" }, allowDuplicate: true });
    }
    return { zeichenJe: Math.round(zeichen / 100), ms: Date.now() - t0 };
  }, { WORT });
  console.log(`   (100 Dokumente angelegt, je ${anlage.zeichenJe} Zeichen, ${Math.round(anlage.ms / 1000)} s)`);
  // ohne Beispielfamilie: ready() erwartet sie, darum nur auf die Seite warten
  await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version");
  await step("100 Dokumente × ≈ 150.000 Zeichen: Wort von Seite 100 (Dokument 100) erscheint < 1 s nach der letzten Eingabe, keine lange Aufgabe > 200 ms", async () => {
    const da = await geladen(page);
    const m = await messen(page);
    return soll(da && m.gefunden && m.ms < 1000 && m.laengste <= 200, { da, ...m }) && `Treffer ${m.ms} ms nach der letzten Eingabe, längste Aufgabe ${m.laengste} ms`;
  });
  await page.addInitScript(() => { window.__sucheAlt = true; });
  await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version");
  await step("Gegenprobe alter Stand (ganzer Text, jede Eingabe sofort, nichts gemerkt): reißt die Grenze (≥ 1 s oder Aufgabe > 200 ms)", async () => {
    const da = await geladen(page);
    const m = await messen(page);
    return soll(da && (m.ms >= 1000 || m.laengste > 200), { da, ...m }) && `Treffer ${m.ms} ms, längste Aufgabe ${m.laengste} ms, ${m.lange} Aufgaben > 200 ms`;
  });
  await ctx.close();
  if (errors.filter((e) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(e)).length) fail("Seitenfehler", errors.join(" | "));
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Suche über den vollen Text 2.28.122 (flüssig bei 100 langen Dokumenten)"));
