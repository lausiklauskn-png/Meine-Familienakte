// 2.28.122 Punkt 8 (HS4): im Werkzeug „Stapel prüfen“ sind die Überschrift und die Zwischenzeilen („Gewählt (n)“, „Fertig gelesen (n)“ …)
// schlichte Zeilen, keine Kästen; gesperrte Knöpfe nennen ihren Grund (sperrKnopf) – hier „Als Vorschlag merken“ ohne Text.
// Gegenprobe: die neue Regel aus dem Stilblatt genommen → die App rahmt die Überschrift wieder ein (Kasten mit Hintergrund und Rand).
// Fotos 360/1280 in docs/vorschau/ui-zeilen-122/.
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
const FOTO = new URL("../../docs/vorschau/ui-zeilen-122/", import.meta.url).pathname;
const GROESSEN = [[{ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: "de-DE" }, 1280], [{ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "de-DE" }, 360]];
const kasten = () => (el) => { const s = getComputedStyle(el); return { bg: s.backgroundColor, rand: s.borderTopWidth, pad: s.paddingTop }; };
const flach = (m) => (m.bg === "rgba(0, 0, 0, 0)" || m.bg === "transparent") && m.rand === "0px" && m.pad === "0px";

try {
  for (const [groesse, b] of GROESSEN) {
    const ctx = await browser.newContext(groesse); const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await footer(page, "Eingang");
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    await page.waitForSelector("[data-stapel-pruefen]");
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Post Mai.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF\n") }]);
    await page.waitForSelector('[data-stapel-schritt="waehlen"] .stapel-zwischen');
    await step(`${b} px – „Stapel prüfen“ und „Gewählt (1)“ sind schlichte Zeilen (kein Hintergrund, kein Rand, kein Innenabstand)`, async () => {
      const t = await page.locator("#stapel-pruefen-titel").evaluate(kasten());
      const z = await page.locator('[data-stapel-schritt="waehlen"] .stapel-zwischen').last().evaluate(kasten());
      await page.screenshot({ path: `${FOTO}stapel-pruefen-${b}.png` });
      return soll(flach(t) && flach(z), { t, z }) && "flach";
    });
    await step(`${b} px – Fußknöpfe im Knopfmaß: jeder 28 px, nur der EINE Hauptknopf (.knopf-haupt) 32 px`, async () => {
      const hoehen = () => page.evaluate(() => [...document.querySelectorAll(".stapel-pruefen > .stapel-teil > .modal-actions .button")].filter((k) => k.offsetParent).map((k) => ({ t: k.innerText.trim(), h: Math.round(k.getBoundingClientRect().height), haupt: k.classList.contains("knopf-haupt") })));
      const masz = (l) => l.length >= 2 && l.filter((k) => k.haupt).length <= 1 && l.every((k) => k.h === (k.haupt ? 32 : 28));
      const l = await hoehen();
      // Gegenprobe: wer das Maß überschreibt (40 px), fällt durch dieselbe Prüfung
      await page.evaluate(() => document.documentElement.style.setProperty("--knopf-hoehe", "40px"));
      const g = await hoehen(); await page.evaluate(() => document.documentElement.style.removeProperty("--knopf-hoehe"));
      return soll(masz(l) && !masz(g), { l, g }) && l.map((k) => `${k.t} ${k.h}`).join(" · ");
    });
    if (b === 1280) await step("Gegenprobe: die neue Regel aus dem Stilblatt genommen → die Überschrift ist wieder ein Kasten", async () => {
      const weg = await page.evaluate(() => { let n = 0; for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch { continue; } for (let i = rs.length - 1; i >= 0; i--) if (/stapel-pruefen-titel/.test(rs[i].cssText || "")) { sh.deleteRule(i); n++; } } return n; });
      const t = await page.locator("#stapel-pruefen-titel").evaluate(kasten());
      return soll(weg >= 1 && !flach(t), { weg, t }) && `${t.bg}, Rand ${t.rand}`;
    });
    await ctx.close();
    if (errors.filter((e) => !/cdnjs|ERR_TUNNEL|Failed to load resource|Invalid PDF|PDF/.test(e)).length) fail(`Seitenfehler ${b}`, errors.join(" | "));
  }
  // gesperrter Knopf nennt den Grund: ✦ › App ändern › „Als Vorschlag merken“ ohne Text
  {
    const ctx = await browser.newContext(GROESSEN[0][0]); const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await step("„Als Vorschlag merken“ ohne Text: antippbar (aria-disabled statt disabled), der Tipp zeigt „Erst oben aufschreiben …“", async () => {
      await page.locator(".ki-fab").click();
      await page.locator("[data-ki-zweck=app]").click();
      const k = page.locator("[data-vorschlag-merken]"); await k.waitFor();
      const m = { disabled: await k.evaluate((el) => el.disabled), aria: await k.getAttribute("aria-disabled") };
      await k.click({ force: true }); const grund = await page.locator("[data-gesperrt-grund]").innerText().catch(() => "");
      return soll(!m.disabled && m.aria === "true" && /Erst oben aufschreiben/.test(grund), { ...m, grund }) && grund;
    });
    await ctx.close();
  }
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Oberfläche 2.28.122 (schlichte Zeilen, Gründe an gesperrten Knöpfen)"));
