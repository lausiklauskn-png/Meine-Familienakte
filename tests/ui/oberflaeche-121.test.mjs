// 2.28.121 Block C (Oberfläche): Punktschlange des Stapel-Pakets in jeder Fortschrittszeile, Hintergrund-Zeilen in der festen Kopfleiste
// (bleiben beim Rollen sichtbar), Windows-Menü oben mit ☰ einklappbar und gemerkt (Gegenprobe: Browser/Android = Seitenleiste links),
// gesperrter Knopf nennt seinen Grund (Zustände-Regel). Erfundene Daten.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, fail, footer } from "./_harness.mjs";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext(DESKTOP);
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);

  await step("Punkt 13: Hintergrund-Zeile zeigt die Punktschlange (4 Punkte à 6 px, wie im Stapel-Fenster) und bleibt beim Rollen oben sichtbar", async () => {
    await page.evaluate(() => window.dispatchEvent(new CustomEvent("familienakte:vorgang", { detail: { id: "probe-121", name: "Sicherung", n: 3, gesamt: 9, text: "Probe" } })));
    const zeile = page.locator('[data-hintergrund-vorgang="probe-121"]'); await zeile.waitFor();
    const p = await zeile.evaluate((z) => { const a = z.querySelector("[data-stapel-aktiv]"); const i = a ? [...a.querySelectorAll("i")] : []; return { n: i.length, w: i[0]?.getBoundingClientRect().width, anim: i[0] ? getComputedStyle(i[0]).animationName : "", imKopf: !!z.closest(".site-header") }; });
    await page.evaluate(() => window.scrollTo(0, 2000)); await page.waitForTimeout(300);
    const r = await zeile.boundingBox();
    for (const [w, h] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(250); await page.screenshot({ path: `docs/vorschau/oberflaeche-121/fortschritt-${w}.png` }); }
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.evaluate(() => window.dispatchEvent(new CustomEvent("familienakte:vorgang", { detail: { id: "probe-121", ende: true } })));
    return soll(p.n === 4 && Math.round(p.w) === 6 && p.anim !== "none" && p.anim !== "" && p.imKopf && r && r.y >= 0 && r.y < 200, { ...p, y: r?.y });
  });

  await step("Punkt 15: gesperrter Knopf nennt den Grund – Bibliothek › Auswahl › „Bereich ändern“ › Speichern ohne Wahl: aria-disabled mit title, Tipp zeigt den Grund (Gegenprobe: mit Wahl frei)", async () => {
    await footer(page, "Dokumentenbibliothek");
    await page.locator("[data-bibliothek-alle]").click();
    await page.locator("[data-bibliothek-liste] [data-bibliothek-wahl]").first().check();
    await page.locator('[data-auswahl-leiste="Dokumente"] [data-auswahl-aktion="bereich"]').click();
    const knopf = page.locator("[data-sammel-speichern]"); await knopf.waitFor();
    const vorher = { aria: await knopf.getAttribute("aria-disabled"), title: await knopf.getAttribute("title") };
    // Playwright hält aria-disabled für „nicht klickbar“ – der echte Tipp kommt an; darum der Klick am Element.
    await knopf.scrollIntoViewIfNeeded(); await knopf.evaluate((b) => b.click()); const blase = page.locator("[data-gesperrt-grund]"); await blase.waitFor({ timeout: 5000 });
    const grund = await blase.innerText();
    await page.locator("[data-sammel-wert]").selectOption({ index: 1 });
    const nachher = await knopf.getAttribute("aria-disabled");
    await page.locator('[data-sammel-form="bereich"] button', { hasText: "Abbrechen" }).click();
    return soll(vorher.aria === "true" && /Erst einen Bereich wählen/.test(vorher.title || "") && /Erst einen Bereich wählen/.test(grund) && nachher === null, { vorher, grund, nachher });
  });
  const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x));
  await step("Keine Seitenfehler", async () => soll(!e.length, e.join(" | ")));

  // Windows-Weiche: in der Probe über window.__probeWindowsMenue (die App setzt sonst istWindowsHuelle = Tauri).
  const win = await browser.newContext(DESKTOP);
  await win.addInitScript(() => { window.__probeWindowsMenue = true; });
  const wp = await win.newPage(); wp.setDefaultTimeout(20000);
  await wp.goto(app.base, { waitUntil: "networkidle" }); await ready(wp);
  await step("Punkt 14: Windows – Menü oben als EINE schlanke Leiste (Knöpfe ≤ 32 px), ☰ klappt ein, nach Neuladen bleibt es zu", async () => {
    const nav = wp.locator(".main-navigation");
    const m = await nav.evaluate((n) => { const r = n.getBoundingClientRect(); const b = [...n.querySelectorAll(":scope > button, .nav-cluster > button")].filter((x) => x.offsetParent).map((x) => x.getBoundingClientRect().height); return { top: r.top, h: r.height, w: r.width, hoch: Math.max(...b), cls: document.documentElement.className }; });
    if ((await nav.getAttribute("data-menueleiste")) === "zu") await wp.locator("[data-menue-einklappen]").click();
    const offen = await nav.evaluate((n) => ({ h: n.getBoundingClientRect().height, knoepfe: [...n.querySelectorAll(":scope > button, .nav-cluster > button")].filter((x) => x.offsetParent).length }));
    await wp.screenshot({ path: "docs/vorschau/oberflaeche-121/windows-menue-offen-1280.png" });
    await wp.locator("[data-menue-einklappen]").click();
    const zu = await nav.evaluate((n) => ({ h: n.getBoundingClientRect().height, sichtbar: [...n.querySelectorAll(":scope > button, .nav-cluster > button")].filter((x) => x.offsetParent).length }));
    await wp.screenshot({ path: "docs/vorschau/oberflaeche-121/windows-menue-zu-1280.png" });
    await wp.reload({ waitUntil: "networkidle" }); await ready(wp);
    const gemerkt = await wp.locator(".main-navigation").getAttribute("data-menueleiste");
    return soll(/win-menue/.test(m.cls) && m.top < 140 && m.w > 900 && offen.h <= 40 && m.hoch <= 32 && offen.knoepfe >= 5 && zu.sichtbar === 1 && gemerkt === "zu", { m, offen, zu, gemerkt });
  });
  await step("Gegenprobe Android/Browser: ohne Windows-Weiche bleibt die Seitenleiste links (hoch, schmal)", async () => {
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    const r = await page.locator(".main-navigation").evaluate((n) => { const b = n.getBoundingClientRect(); return { left: b.left, w: b.width, h: b.height, cls: document.documentElement.className }; });
    return soll(!/win-menue/.test(r.cls) && r.left === 0 && r.w <= 240 && r.h > 400, r);
  });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Oberfläche (121-C)"));
