// 2.28.131 (Gerätefund Klaus über HS5: Tablet im geteilten Bildschirm und Handy): Griff der Seitenleiste und schwebender ✦-Knopf greifbar.
// Unsichtbare Tippfläche ≥ 44 px, nah/gefasst sichtbar ≈ 1,5×, Ziehen ab ≈ 6 px, ein Tipp öffnet wie bisher. Echte Finger-Ereignisse (CDP),
// bei 360×740 und 1000×800 (geteilt). Gegenproben: alter Stand ohne Tippfläche (Finger 20 px neben dem Rand trifft nicht), ohne `useNahGross`.
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, ready, step, summary, collectErrors, fail, soll } from "./_harness.mjs";

const FOTO = "docs/vorschau/griffe-131"; mkdirSync(FOTO, { recursive: true });
const app = await startApp();
const browser = await launchBrowser();
try {
  for (const [w, h] of [[360, 740], [1000, 800]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 600, locale: "de-DE" });
    const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    const errors = collectErrors(page);
    const cdp = await ctx.newCDPSession(page);
    const finger = async (wege) => { // wege: [[x,y], …] – erster = Start, letzter = Ende
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: wege[0][0], y: wege[0][1] }] });
      for (const [x, y] of wege.slice(1)) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] }); await page.waitForTimeout(16); }
      const mitten = await page.evaluate(() => ({ griff: document.querySelector(".seitenleiste-griff")?.dataset.fasst || "", ki: document.querySelector(".ki-fab")?.dataset.fasst || "",
        gb: document.querySelector(".seitenleiste-griff")?.getBoundingClientRect().width || 0, kb: document.querySelector(".ki-fab")?.getBoundingClientRect().width || 0 }));
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.waitForTimeout(150);
      return mitten;
    };
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    const griff = page.locator(".seitenleiste-griff"); await griff.waitFor();
    const lage = async (sel) => page.locator(sel).evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, cy: r.top + r.height / 2, cx: r.left + r.width / 2 }; });

    await step(`${w}×${h}: Griff – Finger 20 px neben dem Rand trifft (Tippfläche ≥ 44 px), Gegenprobe ohne Tippfläche trifft nicht`, async () => {
      const g = await lage(".seitenleiste-griff");
      const trifft = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest(".seitenleiste-griff"), [w - 20, g.cy]);
      const flaeche = await page.evaluate(() => { const s = getComputedStyle(document.querySelector(".seitenleiste-griff"), "::before"); return [parseFloat(s.width), parseFloat(s.height)]; });
      await page.addStyleTag({ content: ".seitenleiste-griff::before { display: none !important; }" });
      const alt = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest(".seitenleiste-griff"), [w - 20, g.cy]);
      await page.evaluate(() => document.querySelectorAll("style").forEach((s) => { if (s.textContent.includes("::before { display: none !important")) s.remove(); }));
      return soll(trifft && !alt && flaeche[0] >= 44 && flaeche[1] >= 44 && g.w <= 18, { trifft, alt, flaeche, g });
    });

    await step(`${w}×${h}: Griff mit dem Finger 140 px nach oben ziehen – beim Fassen ≈ 1,5× breiter, bleibt zu, Platz gemerkt`, async () => {
      const g = await lage(".seitenleiste-griff");
      const wege = [[w - 20, g.cy], ...Array.from({ length: 14 }, (_, i) => [w - 20, g.cy - (i + 1) * 10])];
      const mitten = await finger(wege);
      const n = await lage(".seitenleiste-griff"), stand = await page.locator("[data-seitenleiste]").getAttribute("data-seitenleiste");
      const gemerkt = await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte_seitenleiste_lage_v1") || "null"));
      return soll(mitten.griff === "ja" && mitten.gb >= g.w * 1.4 && g.cy - n.cy > 120 && stand === "zu" && gemerkt?.y < -100, { mitten, vorher: g.cy, nachher: n.cy, stand, gemerkt });
    });

    await step(`${w}×${h}: ein Tipp ohne Bewegung (in der unsichtbaren Fläche) öffnet die Seitenleiste wie bisher`, async () => {
      const g = await lage(".seitenleiste-griff");
      await finger([[w - 20, g.cy]]);
      const stand = await page.locator("[data-seitenleiste]").getAttribute("data-seitenleiste");
      if (w === 360) await page.screenshot({ path: `${FOTO}/seitenleiste-offen-${w}.png` });
      await page.locator(".seitenleiste-zu").click();
      return soll(stand === "offen", { stand });
    });

    await step(`${w}×${h}: ✦-Knopf – Finger zieht ihn 120 px nach links (beim Fassen 1,5×), ein Tipp danach öffnet „Mit KI arbeiten“`, async () => {
      const k = await lage(".ki-fab");
      const mitten = await finger([[k.cx, k.cy], ...Array.from({ length: 12 }, (_, i) => [k.cx - (i + 1) * 10, k.cy])]);
      const n = await lage(".ki-fab");
      await finger([[n.cx, n.cy]]);
      const offen = await page.locator("[data-ki-weg], .ki-fenster, [role=dialog]").first().isVisible().catch(() => false);
      return soll(mitten.ki === "ja" && mitten.kb >= k.w * 1.4 && k.cx - n.cx > 100 && offen, { mitten, vorher: k, nachher: n, offen });
    });
    await page.keyboard.press("Escape").catch(() => {});
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);

    if (w === 1000) await step("1000×800: Maus in 30 px Nähe → Griff und ✦ sichtbar größer, weiter weg wieder klein", async () => {
      const g = await lage(".seitenleiste-griff"), k = await lage(".ki-fab");
      await page.mouse.move(g.x - 30, g.cy); await page.waitForTimeout(200);
      const gn = await lage(".seitenleiste-griff"); await page.screenshot({ path: `${FOTO}/griff-nah-${w}.png` });
      await page.mouse.move(k.x - 25, k.cy); await page.waitForTimeout(200);
      const kn = await lage(".ki-fab"); await page.screenshot({ path: `${FOTO}/ki-nah-${w}.png` });
      await page.mouse.move(400, 400); await page.waitForTimeout(200);
      const gw = await lage(".seitenleiste-griff"), kw = await lage(".ki-fab");
      return soll(gn.w >= g.w * 1.4 && kn.w >= k.w * 1.4 && Math.abs(gw.w - g.w) < 1 && Math.abs(kw.w - k.w) < 1, { g: g.w, gn: gn.w, gw: gw.w, k: k.w, kn: kn.w, kw: kw.w });
    });
    if (w === 360) {
      const g = await lage(".seitenleiste-griff");
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: w - 20, y: g.cy }] }); await page.waitForTimeout(200);
      await page.screenshot({ path: `${FOTO}/griff-gefasst-${w}.png` });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await page.waitForTimeout(200);
      if (await page.locator("[data-seitenleiste=offen]").count()) await page.locator(".seitenleiste-zu").click();
    }

    await step(`${w}×${h}: Gegenprobe alter Stand (__griffNahAlt): beim Fassen bleibt der Griff schmal`, async () => {
      await page.addInitScript(() => { globalThis.__griffNahAlt = true; });
      await page.reload({ waitUntil: "networkidle" }); await ready(page);
      const g = await lage(".seitenleiste-griff");
      const mitten = await finger([[w - 20, g.cy], [w - 20, g.cy - 20], [w - 20, g.cy - 40]]);
      return soll(mitten.griff === "" && mitten.gb < g.w * 1.2, { mitten, g });
    });
    const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x));
    await step(`${w}×${h}: keine Seitenfehler`, async () => soll(!e.length, e.join(" | ")));
    await ctx.close();
  }
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Griffe greifbar (131)"));
