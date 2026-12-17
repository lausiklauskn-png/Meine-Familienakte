// Feste Regel „Knopf antwortet sofort“ (Klaus 17.12.2026 über HS5): Eindrücken beim Tippen, und arbeitet ein Knopf länger, die laufenden
// Punkte am Knopf (≤ 150 ms nach dem Tipp), bis er wieder frei ist. Handlung künstlich 2 s lang. Gegenprobe: alter Stand (__knopfAntwortAlt).
import { startApp, launchBrowser, DESKTOP, HANDY, ready, step, summary, fail, soll } from "./_harness.mjs";

const app = await startApp(); const browser = await launchBrowser();
async function seite(groesse, init) {
  const ctx = await browser.newContext(groesse); if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  return { ctx, page };
}
// Testknopf in der App: sperrt sich 2 s (wie Backup/Ablegen/Entsperren) bzw. trägt 2 s aria-busy
const testknopf = (page, art) => page.evaluate((art) => {
  const b = document.createElement("button"); b.type = "button"; b.className = "button secondary"; b.textContent = "Probe"; b.dataset.probeKnopf = art;
  b.onclick = () => { if (art === "disabled") b.disabled = true; else b.setAttribute("aria-busy", "true"); setTimeout(() => { b.disabled = false; b.setAttribute("aria-busy", "false"); }, 2000); };
  document.querySelector("main, #root").prepend(b);
}, art);
// Zeit vom Tipp bis zu sichtbaren Punkten (::after mit Inhalt) – im Browser gemessen
const punkteNach = (page, sel) => page.evaluate((sel) => new Promise((ok) => {
  const b = document.querySelector(sel); const t0 = performance.now();
  b.click();
  const sieh = () => { const s = getComputedStyle(b, "::after"); if (b.hasAttribute("data-arbeitet") && s.content !== "none" && s.boxShadow !== "none") return ok(Math.round(performance.now() - t0)); if (performance.now() - t0 > 1500) return ok(-1); requestAnimationFrame(sieh); };
  sieh();
}), sel);
try {
  for (const [groesse, b] of [[DESKTOP, 1440], [HANDY, 390]]) {
    const { ctx, page } = await seite(groesse);
    await step(`${b} px – Knopf sperrt sich 2 s (Backup, Ablegen, Entsperren): Punkte am Knopf in ≤ 150 ms, nach dem Ende weg, Höhe gleich`, async () => {
      await testknopf(page, "disabled");
      const h0 = (await page.locator("[data-probe-knopf=disabled]").boundingBox()).height;
      const ms = await punkteNach(page, "[data-probe-knopf=disabled]");
      const h1 = (await page.locator("[data-probe-knopf=disabled]").boundingBox()).height;
      await page.waitForTimeout(2300);
      const weg = await page.locator("[data-probe-knopf=disabled]").evaluate((x) => !x.hasAttribute("data-arbeitet"));
      return soll(ms >= 0 && ms <= 150 && weg && h0 === h1, { ms, weg, h0, h1 }) && `${ms} ms, danach weg, ${h0} px`;
    });
    await step(`${b} px – Knopf mit aria-busy 2 s: Punkte in ≤ 150 ms`, async () => {
      await testknopf(page, "busy");
      const ms = await punkteNach(page, "[data-probe-knopf=busy]");
      return soll(ms >= 0 && ms <= 150, { ms }) && `${ms} ms`;
    });
    await step(`${b} px – Eindrücken sofort beim Tippen (1 px tiefer und dunkler, vor dem Loslassen; Größe bleibt)`, async () => {
      const k = page.locator("[data-probe-knopf=busy]"); await page.waitForTimeout(2200);
      const bx = await k.boundingBox(); await page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await page.mouse.down();
      const sc = await k.evaluate((x) => { const s = getComputedStyle(x); return { tr: s.translate, fi: s.filter, h: Math.round(x.getBoundingClientRect().height) }; }); await page.mouse.up();
      return soll(/1px/.test(sc.tr) && /brightness/.test(sc.fi) && sc.h === Math.round(bx.height), sc) && `translate ${sc.tr}, ${sc.fi}, Höhe ${sc.h} px`;
    });
    await step(`${b} px – schneller Knopf (öffnet nur etwas) bekommt keine Punkte`, async () => {
      const r = await page.evaluate(() => new Promise((ok) => { const b = document.createElement("button"); b.className = "button secondary"; b.textContent = "Schnell"; b.onclick = () => {}; document.querySelector("main, #root").prepend(b); b.click(); setTimeout(() => ok(b.hasAttribute("data-arbeitet")), 300); }));
      return soll(r === false, { r }) && "keine Punkte";
    });
    if (b === 1440) await step("⟳ Aktualisieren, 2 s langsam: dreht sofort (≤ 150 ms) – ein Zeichen, keine zweiten Punkte", async () => {
      await page.evaluate(() => { window.__aktualisierenVerzoegerung = 2000; });
      const r = await page.evaluate(() => new Promise((ok) => { const b = document.querySelector("[data-aktualisieren]"); const t0 = performance.now(); b.click();
        const sieh = () => { if (b.classList.contains("dreht")) return ok({ ms: Math.round(performance.now() - t0), after: getComputedStyle(b, "::after").content }); if (performance.now() - t0 > 1500) return ok({ ms: -1 }); requestAnimationFrame(sieh); }; sieh(); }));
      return soll(r.ms >= 0 && r.ms <= 150 && (r.after === "none" || r.after === "normal"), r) && `dreht nach ${r.ms} ms, ::after ${r.after}`;
    });
    await ctx.close();
  }
  await step("Gegenprobe alter Stand (__knopfAntwortAlt): Knopf sperrt sich 2 s – keine Punkte, kein Zeichen", async () => {
    const { ctx, page } = await seite(DESKTOP, () => { window.__knopfAntwortAlt = true; });
    await testknopf(page, "disabled");
    const ms = await punkteNach(page, "[data-probe-knopf=disabled]");
    await ctx.close();
    return soll(ms === -1, { ms }) && "keine Punkte (so endete der Tipp bisher still)";
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Knopf antwortet sofort (2.28.124)"));
