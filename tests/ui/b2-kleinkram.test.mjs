// B2 (HS2 10.12.2026): Scanner „Formular scannen“ und Fenster „Für die Steuer“ – bei 1280 und 360 px.
// Scanner (echtes scanner.js aus Workflow PDF): „Aus der Galerie“ lesbar (vorher weiße Schrift auf hellem Knopf), gesperrte Knöpfe
// ≥ 4,5:1 mit ⓘ „erst eine Seite aufnehmen“, kein leerer Streifen über „Name“. Steuer-Fenster: kein Knopf trennt ein Wort
// („Abbre-chen“), nichts über den Rand, Felder schlank, an der Kopfzeile verschiebbar.
// Gegenprobe von Hand (alter Stand, siehe PR): Galerie-Kontrast, gesperrt, leerer Streifen, ⓘ, getrenntes Wort und Ziehen rot.
import { startApp, launchBrowser, ready, footer, menuEintrag, step, soll, summary, collectErrors, ROOT } from "./_harness.mjs";
import path from "node:path";

const FOTOS = path.join(ROOT, "docs/vorschau/fa-kleinbloecke");
const BREITEN = [{ name: "1280", viewport: { width: 1280, height: 800 } }, { name: "360", viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }];

// Kontrast zweier Farben; Hintergrund = erste nicht durchsichtige Fläche von innen nach außen.
const KONTRAST = `(() => {
  const rgb = (s) => (s.match(/[\\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const grund = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c.length < 4 || c[3] > 0.9)) return c; } return [255, 255, 255]; };
  window.__kontrast = (el) => { const cs = getComputedStyle(el); const a = lum(rgb(cs.color)), b = lum(grund(el)); return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100 * (Number(cs.opacity) < 1 ? 0.5 : 1); };
  // Wort mitten im Wort umbrochen: ein Wort mit mehr als einer Zeilenbox.
  window.__getrennt = (root) => { const aus = []; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const re = /[\\p{L}\\p{N}]+/gu; let m; while ((m = re.exec(n.data))) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
      const tops = new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))); if (tops.size > 1) aus.push(m[0]); } } return aus; };
})()`;

const app = await startApp(); const browser = await launchBrowser();
try {
  for (const b of BREITEN) {
    const ctx = await browser.newContext({ viewport: b.viewport, deviceScaleFactor: 1, locale: "de-DE", isMobile: !!b.isMobile, hasTouch: !!b.hasTouch, serviceWorkers: "block" });
    const page = await ctx.newPage(); page.setDefaultTimeout(30000); const errors = collectErrors(page);
    await page.addInitScript(KONTRAST);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);

    // ---------- Scanner ----------
    await footer(page, "Eingang");
    await page.locator("[data-formular-scannen]").click();
    const scan = page.locator(".scan"); await scan.waitFor();
    await page.locator(".scan [data-galerie]").first().waitFor();
    await page.waitForTimeout(400);
    await step(`${b.name}: „Aus der Galerie“ lesbar (Kontrast ≥ 4,5:1)`, async () => {
      const k = await page.locator(".scan-leer [data-galerie]").evaluate((el) => window.__kontrast(el));
      return soll(k >= 4.5, { kontrast: k }) && `${k}:1`;
    });
    await step(`${b.name}: gesperrte Knöpfe ≥ 4,5:1 (nicht nur halb durchsichtig)`, async () => {
      const k = await page.locator(".scan-aktionen .knopf:disabled").evaluateAll((els) => els.map((el) => window.__kontrast(el)));
      return soll(k.length >= 1 && k.every((x) => x >= 4.5), { kontrast: k }) && `${k.length} gesperrt, min ${Math.min(...k)}:1`;
    });
    await step(`${b.name}: ⓘ an den gesperrten Knöpfen sagt „erst eine Seite aufnehmen“`, async () => {
      const info = page.locator("[data-scan-gesperrt-info]");
      soll(await info.count() === 1, "kein ⓘ");
      soll(await page.locator("[data-scan-gesperrt-text]").count() === 0, "Text steht ohne Tipp da");
      await info.click();
      const t = await page.locator("[data-scan-gesperrt-text]").innerText();
      return soll(/erst eine Seite aufnehmen/i.test(t), t) && t.slice(0, 40);
    });
    await step(`${b.name}: kein leerer Streifen (leere Leiste/Werkzeug/Hinweis ausgeblendet)`, async () => {
      const leer = await page.evaluate(() => [...document.querySelectorAll(".scan-leiste, .scan-werkzeug, .scan .hinweis")].filter((el) => !el.children.length && !el.textContent.trim() && el.getBoundingClientRect().height > 0).map((el) => el.className));
      return soll(!leer.length, leer);
    });
    await step(`${b.name}: nichts im Scanner über den Rand`, async () => {
      const raus = await page.evaluate(() => [...document.querySelectorAll(".scan button, .scan label")].filter((el) => { const r = el.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map((el) => el.textContent.trim().slice(0, 20)));
      return soll(!raus.length, raus);
    });
    await page.screenshot({ path: path.join(FOTOS, `scanner-${b.name}.png`) });
    await page.locator(".scan [data-schliessen]").click(); await scan.waitFor({ state: "detached" });

    // ---------- Steuer-Fenster ----------
    await page.goto(`${app.base}?demo=1`, { waitUntil: "networkidle" }); await ready(page);
    await menuEintrag(page, "Steuermappe"); await page.locator("[data-steuermappe]").waitFor();
    const v = page.locator("[data-steuer-vorschlag]").first(); await v.waitFor();
    await v.locator("[data-steuer-andere]").click();
    const dlg = page.locator("[data-steuer-dialog]"); await dlg.waitFor(); await page.waitForTimeout(300);
    await step(`${b.name}: Steuer-Fenster – kein Knopf trennt ein Wort`, async () => {
      const g = await dlg.locator(".modal-actions").evaluate((el) => window.__getrennt(el));
      return soll(!g.length, g);
    });
    await step(`${b.name}: Steuer-Fenster – nichts über den Rand, Felder schlank (≤ 40 px)`, async () => {
      const r = await dlg.evaluate((d) => ({
        raus: [...d.querySelectorAll("button, select, input")].filter((el) => { const x = el.getBoundingClientRect(); return x.right > innerWidth + 1 || x.left < -1; }).map((el) => el.textContent.trim() || el.tagName),
        hoch: [...d.querySelectorAll("form select, form input")].map((el) => Math.round(el.getBoundingClientRect().height)),
      }));
      return soll(!r.raus.length && r.hoch.every((h) => h <= 40), r) && `Felder ${r.hoch.join("/")} px`;
    });
    await page.screenshot({ path: path.join(FOTOS, `steuer-fenster-${b.name}.png`) });
    await step(`${b.name}: Steuer-Fenster an der Kopfzeile verschiebbar, Doppeltipp setzt zurück`, async () => {
      const griff = dlg.locator("[data-steuer-dialog-griff] h2");
      const vor = await dlg.boundingBox(); const g = await griff.boundingBox();
      const x = g.x + 10, y = g.y + g.height / 2;
      await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 30, y + 40, { steps: 6 }); await page.mouse.up();
      const nach = await dlg.boundingBox();
      const dx = Math.round(nach.x - vor.x), dy = Math.round(nach.y - vor.y);
      await griff.dblclick(); await page.waitForTimeout(100);
      const zurueck = await dlg.boundingBox();
      return soll(dy >= 30 && Math.abs(zurueck.y - vor.y) < 2, { dx, dy, zurueck: Math.round(zurueck.y - vor.y) }) && `verschoben um ${dx}/${dy} px`;
    });
    await step(`${b.name}: keine Seitenfehler`, async () => soll(!errors.length, errors.slice(0, 3)));
    await ctx.close();
  }
} finally { await browser.close(); await app.stop(); }
process.exit(summary("B2 Scanner und Steuer-Fenster"));
