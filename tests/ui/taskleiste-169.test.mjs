// 2.28.169 (Tablet am Monitor, DeX 2000×1125: der ✦-Knopf und das Videofenster lagen unten hinter der Taskleiste). Gestellt wie in `unten-frei-133`: die Hülle setzt `--unten-frei`,
// eine dunkle Fläche steht für die Taskleiste. Der Knopf bleibt auch darüber, wenn er vorher ganz nach unten gezogen war und die Leiste erst danach kommt.
// GEGEN=1: alter Stand (`__untenFreiAlt`) → rot. Die App-Hülle selbst (Leisten am Monitor an) prüft tools/native/test-android.mjs.
import { mkdirSync } from "node:fs"; import { startApp, launchBrowser, ready, step, soll, fail, summary, collectErrors } from "./_harness.mjs";
const FOTO = process.env.FOTOS || ""; if (FOTO) mkdirSync(FOTO, { recursive: true }); const LEISTE = 56;
const app = await startApp(), browser = await launchBrowser();
try {
  for (const [w, h] of [[2000, 1125], [1000, 740], [360, 740]]) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, locale: "de-DE", serviceWorkers: "block" }); if (process.env.GEGEN === "1") await c.addInitScript(() => { globalThis.__untenFreiAlt = true; });
    const p = await c.newPage(), fehler = collectErrors(p); p.setDefaultTimeout(20000); await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p);
    const leiste = (px) => p.evaluate((px) => { document.getElementById("probe-taskleiste")?.remove(); if (!px) return document.documentElement.style.removeProperty("--unten-frei"); document.documentElement.style.setProperty("--unten-frei", `${px}px`);
      const d = document.createElement("div"); d.id = "probe-taskleiste"; d.style.cssText = `position:fixed;left:0;right:0;bottom:0;height:${px}px;z-index:2147483647;background:#111d;pointer-events:none`; document.body.append(d); }, px);
    const unten = (s) => p.locator(s).first().evaluate((e) => innerHeight - e.getBoundingClientRect().bottom), ueber = (s, px) => p.waitForFunction(([s, px]) => innerHeight - document.querySelector(s).getBoundingClientRect().bottom >= px, [s, px], { timeout: 3000 }).then(() => true, () => false);
    await step(`${w}×${h}: ✦ ganz nach unten gezogen, dann kommt die Taskleiste: er rückt darüber`, async () => {
      const k = p.locator(".ki-fab"), b = await k.boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x - 120, h - 2, { steps: 8 }); await p.mouse.up(); const vorher = await unten(".ki-fab");
      await leiste(LEISTE); const gut = await ueber(".ki-fab", LEISTE); if (FOTO) await p.screenshot({ path: `${FOTO}/taskleiste-${w}.png` }); return soll(vorher < LEISTE && gut, { vorher, nachher: await unten(".ki-fab") }); });
    await step(`${w}×${h}: nach dem Neuladen und beim Ziehen mit Leiste bleibt er darüber, ohne Leiste darf er wieder ganz nach unten`, async () => {
      await p.reload({ waitUntil: "domcontentloaded" }); await ready(p); await leiste(LEISTE); const neu = await ueber(".ki-fab", LEISTE);
      const ziehen = async () => { const b = await p.locator(".ki-fab").boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + 10, h - 1, { steps: 8 }); await p.mouse.up(); return unten(".ki-fab"); };
      const mit = await ziehen(); await leiste(0); const ohne = await ziehen(); return soll(neu && mit >= LEISTE && ohne < LEISTE, { neu, mit, ohne }); });
    await step(`${w}×${h}: keine Fehler in der Konsole`, async () => soll(!fehler.length, fehler.slice(0, 3))); await c.close();
  }
} catch (e) { fail("Abbruch", String(e?.stack || e).slice(0, 700)); } finally { await browser.close(); await app.stop(); }
process.exit(summary("Taskleiste (2.28.169)"));
