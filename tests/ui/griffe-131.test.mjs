// 2.28.131 (Gerätefund Klaus über HS5: Tablet im geteilten Bildschirm und Handy): Griff der Seitenleiste und schwebender ✦-Knopf greifbar, ohne etwas
// zu verdecken. Fangzone ≥ 44 px nur dort, wo darunter nichts Bedienbares liegt (ein Knopf daneben bleibt tippbar); Finger: groß erst beim Berühren,
// Maus: groß in der Nähe; Ziehen ab ≈ 6 px, ein Tipp öffnet wie bisher; vom rechten und unteren Rand lösen und wieder andocken (Finger UND Maus),
// Lage gemerkt; Platz am Seitenende, damit nichts unter dem ✦ liegt. Echte Finger-Ereignisse (CDP) bei 360×740, 1000×800 (geteilt) und 1280×800.
// Gegenproben: ohne Fangzone (`__fangzoneAlt`), ohne `useNahGross` (`__griffNahAlt`), ohne Platz am Seitenende.
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, ready, step, summary, collectErrors, fail, soll } from "./_harness.mjs";

const FOTO = "docs/vorschau/griffe-131"; mkdirSync(FOTO, { recursive: true });
const app = await startApp();
const browser = await launchBrowser();
try {
  for (const [w, h] of [[360, 740], [1000, 800], [1280, 800]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 600, locale: "de-DE" });
    const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    const errors = collectErrors(page);
    const cdp = await ctx.newCDPSession(page);
    const lage = async (sel) => page.locator(sel).evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, cy: r.top + r.height / 2, cx: r.left + r.width / 2 }; });
    // der ✦ wächst nur optisch (Ring ::after), sein Kasten bleibt 46 px
    const sichtbar = async (sel) => page.locator(sel).evaluate((e) => Math.max(e.getBoundingClientRect().width, parseFloat(getComputedStyle(e, "::after").width) || 0));
    const zustand = () => page.evaluate(() => ({ griff: document.querySelector(".seitenleiste-griff")?.dataset.fasst || "", ki: document.querySelector(".ki-fab")?.dataset.fasst || "",
      gb: document.querySelector(".seitenleiste-griff")?.getBoundingClientRect().width || 0, kb: (() => { const e = document.querySelector(".ki-fab"); return e ? Math.max(e.getBoundingClientRect().width, parseFloat(getComputedStyle(e, "::after").width) || 0) : 0; })() }));
    const finger = async (wege) => {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: wege[0][0], y: wege[0][1] }] });
      for (const [x, y] of wege.slice(1)) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] }); await page.waitForTimeout(16); }
      const mitten = await zustand();
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await page.waitForTimeout(150);
      return mitten;
    };
    const maus = async (wege) => {
      await page.mouse.move(wege[0][0], wege[0][1]); await page.mouse.down();
      for (const [x, y] of wege.slice(1)) { await page.mouse.move(x, y); await page.waitForTimeout(16); }
      const mitten = await zustand(); await page.mouse.up(); await page.waitForTimeout(150); return mitten;
    };
    const weg = (von, dx, dy, n = 14) => [von, ...Array.from({ length: n }, (_, i) => [von[0] + (dx * (i + 1)) / n, von[1] + (dy * (i + 1)) / n])];
    const zu = async () => { if (await page.locator("[data-seitenleiste=offen]").count()) await page.locator(".seitenleiste-zu").click(); };
    // „freie Fläche“: ein unbedienbarer Streifen unter der Fangzone – so ist das Ergebnis unabhängig vom Seiteninhalt
    const flaeche = (an) => page.evaluate((an) => { document.getElementById("probe-flaeche")?.remove(); if (an) { const d = document.createElement("div"); d.id = "probe-flaeche"; d.style.cssText = "position:fixed;inset:0;z-index:40;background:transparent"; document.body.append(d); } }, an);

    await page.addInitScript(() => { if (sessionStorage.getItem("probe-fang-alt")) globalThis.__fangzoneAlt = true; });
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await page.locator(".seitenleiste-griff").waitFor();

    await step(`${w}×${h}: Knopf direkt neben dem Griff bleibt tippbar (Fangzone verdeckt nichts)`, async () => {
      const g = await lage(".seitenleiste-griff");
      await page.evaluate(([cy]) => { const b = document.createElement("button"); b.id = "probe-knopf"; b.textContent = "P"; b.style.cssText = `position:fixed;right:14px;top:${cy - 15}px;width:30px;height:30px;z-index:10`; b.onclick = () => { window.__probeKnopf = (window.__probeKnopf || 0) + 1; }; document.body.append(b); }, [g.cy]);
      await finger([[w - 28, g.cy]]); await page.mouse.click(w - 28, g.cy + 6);
      const n = await page.evaluate(() => window.__probeKnopf || 0), stand = await page.locator("[data-seitenleiste]").getAttribute("data-seitenleiste");
      await page.evaluate(() => document.getElementById("probe-knopf")?.remove()); await zu();
      return soll(n === 2 && stand === "zu", { n, stand });
    });

    await step(`${w}×${h}: neben dem Griff (darunter nichts Bedienbares) greift die Fangzone – Tipp öffnet, Gegenprobe ohne Fangzone nicht`, async () => {
      await flaeche(true);
      const g = await lage(".seitenleiste-griff");
      await finger([[Math.max(g.x - 12, w - 40), g.cy]]); const offen = await page.locator("[data-seitenleiste]").getAttribute("data-seitenleiste"); await zu();
      await page.evaluate(() => sessionStorage.setItem("probe-fang-alt", "1")); await page.reload({ waitUntil: "networkidle" }); await ready(page); await flaeche(true);
      const g2 = await lage(".seitenleiste-griff");
      await finger([[Math.max(g2.x - 12, w - 40), g2.cy]]); const alt = await page.locator("[data-seitenleiste]").getAttribute("data-seitenleiste");
      await page.evaluate(() => sessionStorage.removeItem("probe-fang-alt")); await page.reload({ waitUntil: "networkidle" }); await ready(page);
      return soll(offen === "offen" && alt === "zu", { offen, alt });
    });

    await step(`${w}×${h}: Griff – Finger und Maus ziehen ihn am Rand entlang (beim Fassen ≈ 1,5×), Lage gemerkt, zurück an den Platz = angedockt`, async () => {
      await flaeche(true);
      const g = await lage(".seitenleiste-griff");
      const m1 = await finger(weg([Math.max(g.x - 12, w - 40), g.cy], 0, -140));
      const n1 = await lage(".seitenleiste-griff"), stand = await page.locator("[data-seitenleiste]").getAttribute("data-seitenleiste");
      const gemerkt = await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte_seitenleiste_lage_v1") || "null"));
      if (w === 360) { await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: n1.cx, y: n1.cy }] }); await page.waitForTimeout(200); await page.screenshot({ path: `${FOTO}/griff-gefasst-${w}.png` }); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await page.waitForTimeout(200); await zu(); }
      await page.reload({ waitUntil: "networkidle" }); await ready(page); await flaeche(true);
      const nachLaden = await lage(".seitenleiste-griff");
      const m2 = await maus(weg([nachLaden.cx, nachLaden.cy], 0, g.cy - nachLaden.cy + 8));
      const n2 = await lage(".seitenleiste-griff"), weg2 = await page.evaluate(() => localStorage.getItem("familienakte_seitenleiste_lage_v1"));
      return soll(m1.griff === "ja" && m1.gb >= g.w * 1.4 && g.cy - n1.cy > 120 && stand === "zu" && gemerkt?.y < -100 && Math.abs(nachLaden.cy - n1.cy) < 2 && Math.abs(n2.cy - g.cy) < 2 && weg2 === null && m2.griff === "ja",
        { m1, g: g.cy, n1: n1.cy, stand, gemerkt, nachLaden: nachLaden.cy, n2: n2.cy, weg2 });
    });
    await flaeche(false);

    for (const art of ["Finger", "Maus"]) await step(`${w}×${h}: ✦ mit ${art} vom rechten UND unteren Rand lösen → Lage gemerkt (nach Neuladen gleich) → zurück in die Ecke = angedockt`, async () => {
      await page.mouse.move(5, 5); await page.waitForTimeout(150); // Maus weg: der ✦ ist nicht „nah“ vergrößert
      const k = await lage(".ki-fab");
      const zieh = art === "Finger" ? finger : maus;
      const m = await zieh(weg([k.cx, k.cy], -130, -160));
      const n = await lage(".ki-fab");
      await page.reload({ waitUntil: "networkidle" }); await ready(page);
      const nl = await lage(".ki-fab");
      const z = await zieh(weg([nl.cx, nl.cy], k.cx - nl.cx - 10, k.cy - nl.cy - 8));
      const a = await lage(".ki-fab"), gespeichert = await page.evaluate(() => localStorage.getItem("familienakte_ki_knopf_lage_v1"));
      return soll(m.ki === "ja" && m.kb >= k.w * 1.4 && w - n.r > 100 && h - n.b > 120 && Math.abs(nl.cx - n.cx) < 2 && Math.abs(nl.cy - n.cy) < 2 && Math.abs(a.cx - k.cx) < 1 && Math.abs(a.cy - k.cy) < 1 && gespeichert === null && z.ki === "ja",
        { m, k: [k.cx, k.cy, k.w], n: [n.r, n.b, n.cx, n.cy], nl: [nl.cx, nl.cy], a: [a.cx, a.cy], gespeichert, z });
    });

    await step(`${w}×${h}: ein Tipp auf den ✦ öffnet „Mit KI arbeiten“, ein Knopf direkt links neben dem ✦ bleibt tippbar`, async () => {
      const k = await lage(".ki-fab");
      await page.evaluate(([x, y]) => { const b = document.createElement("button"); b.id = "probe-nachbar"; b.textContent = "N"; b.style.cssText = `position:fixed;left:${x - 34}px;top:${y}px;width:30px;height:30px;z-index:10`; b.onclick = () => { window.__probeNachbar = 1; }; document.body.append(b); }, [k.x, k.y + 8]);
      await finger([[k.x - 19, k.y + 23]]);
      const nachbar = await page.evaluate(() => window.__probeNachbar || 0);
      await page.evaluate(() => document.getElementById("probe-nachbar")?.remove());
      await finger([[k.cx, k.cy]]);
      const offen = await page.locator("[data-ki-weg], .ki-fenster, [role=dialog]").first().isVisible().catch(() => false);
      await page.keyboard.press("Escape").catch(() => {}); await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
      return soll(nachbar === 1 && offen, { nachbar, offen });
    });

    await step(`${w}×${h}: am Seitenende liegt nichts unter dem ✦ (Platz unten), Gegenprobe ohne Platz: der letzte Knopf liegt darunter`, async () => {
      const pruefe = async () => {
        await page.evaluate(() => { document.getElementById("probe-letzter")?.remove(); const b = document.createElement("button"); b.id = "probe-letzter"; b.textContent = "Letzter Knopf"; b.style.cssText = "display:block;margin-left:auto;height:28px"; document.querySelector("main.site-main").append(b); window.scrollTo(0, document.documentElement.scrollHeight); });
        await page.waitForTimeout(300);
        const [b, k] = [await lage("#probe-letzter"), await lage(".ki-fab")];
        return !(b.x < k.r && b.r > k.x && b.y < k.b && b.b > k.y);
      };
      const frei = await pruefe();
      await page.addStyleTag({ content: "main.site-main::after { display: none !important; }" });
      const alt = await pruefe();
      return soll(frei && !alt, { frei, alt });
    });

    if (w === 1000) await step("1000×800: Maus in 30 px Nähe → Griff und ✦ sichtbar größer, weiter weg wieder klein; Finger ohne Berührung: nichts", async () => {
      await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
      const g = await lage(".seitenleiste-griff"), k = await lage(".ki-fab");
      await page.mouse.move(g.x - 30, g.cy); await page.waitForTimeout(200);
      const gn = await lage(".seitenleiste-griff"); await page.screenshot({ path: `${FOTO}/griff-nah-${w}.png` });
      await page.mouse.move(k.x - 25, k.cy); await page.waitForTimeout(200);
      const kn = { w: await sichtbar(".ki-fab") }; await page.screenshot({ path: `${FOTO}/ki-nah-${w}.png` });
      await page.mouse.move(400, 400); await page.waitForTimeout(200);
      const gw = await lage(".seitenleiste-griff"), kw = { w: await sichtbar(".ki-fab") };
      return soll(gn.w >= g.w * 1.4 && kn.w >= k.w * 1.4 && Math.abs(gw.w - g.w) < 1 && Math.abs(kw.w - k.w) < 1, { g: g.w, gn: gn.w, gw: gw.w, k: k.w, kn: kn.w, kw: kw.w });
    });

    await step(`${w}×${h}: Gegenprobe alter Stand (__griffNahAlt): beim Fassen bleibt der ✦ klein`, async () => {
      await page.addInitScript(() => { globalThis.__griffNahAlt = true; });
      await page.reload({ waitUntil: "networkidle" }); await ready(page);
      const k = await lage(".ki-fab");
      const m = await finger(weg([k.cx, k.cy], -30, 0, 3));
      return soll(m.ki === "" && m.kb < k.w * 1.2, { m, k });
    });
    const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x));
    await step(`${w}×${h}: keine Seitenfehler`, async () => soll(!e.length, e.join(" | ")));
    await ctx.close();
  }
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Griffe greifbar (131)"));
