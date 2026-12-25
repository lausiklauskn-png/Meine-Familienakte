// 2.28.136 Stufe 3 (HS5 22.12.2026): Einstellungen als EINE Liste mit Zustand (app/einstellungen-liste.tsx, Vorbild Workflow PDF Pro).
//   node tests/ui/einstellungen-liste-136.test.mjs     → grün
//   GEGEN=1 …                                          → alles aufgeklappt wie bis 2.28.135 (neun Karten untereinander) – ROT
import path from "node:path";
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, ready, footer, step, soll, check, summary, collectErrors, ROOT } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
const GEGEN = process.env.GEGEN === "1", FOTO = process.env.FOTO === "1" && path.join(ROOT, "docs/vorschau/2.28.136"); if (FOTO) mkdirSync(FOTO, { recursive: true });
const app = await startApp(), browser = await launchBrowser();
try {
  for (const [w, h] of [[1280, 800], [360, 740]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block", ...(w < 600 ? { hasTouch: true, isMobile: true } : {}) }); await ctx.addInitScript(windowStub);
    await ctx.addInitScript((g) => { if (g) localStorage.setItem("familienakte-einst-offen-v1", "alle"); else { localStorage.setItem("probe-werkstand", "1"); if (localStorage.getItem("familienakte-einst-offen-v1") === "alle") localStorage.removeItem("familienakte-einst-offen-v1"); } }, GEGEN);
    const page = await ctx.newPage(), errors = collectErrors(page), n = `${w} px`; page.setDefaultTimeout(GEGEN ? 3000 : 10000);
    const hin = async () => { await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await footer(page, "Einstellungen"); await page.locator("[data-einst-liste]").waitFor(); await page.waitForTimeout(500); };
    const offen = () => page.evaluate(() => [...document.querySelectorAll("details[data-einst][open]")].map((d) => d.dataset.einst).join());
    const foto = async (name) => { if (FOTO) { await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300); await page.screenshot({ path: `${FOTO}/${name}-${w}.png` }); } };
    await hin();
    await step(`${n}: neun Zeilen zu je 36 px mit Zustand, alles ohne Rollen im Bild`, async () => {
      const m = await page.evaluate(() => { const z = [...document.querySelectorAll("[data-einst-liste] > details > summary")]; return { zahl: z.length, hoehen: [...new Set(z.map((e) => Math.round(e.getBoundingClientRect().height)))], unten: Math.round(document.querySelector("[data-einst-liste]").getBoundingClientRect().bottom), innen: innerHeight, breit: document.documentElement.scrollWidth - innerWidth,
        zustand: Object.fromEntries([...document.querySelectorAll("details[data-einst]")].map((d) => [d.dataset.einst, d.querySelector("[data-einst-zustand]")?.textContent])) }; });
      await foto("einstellungen"); return soll(m.zahl === 9 && m.hoehen.join() === "36" && m.unten <= m.innen && m.breit <= 0 && m.zustand.sprache === "Google" && m.zustand.texterkennung === "Schnell" && m.zustand.bedeutung === "nicht eingerichtet" && /^Fassung \d/.test(m.zustand.ueber), m) && JSON.stringify(m.zustand);
    });
    await step(`${n}: Tipp klappt auf, ein zweiter Abschnitt schließt den ersten; Überschrift steht nur einmal da, ⓘ in der Zeile`, async () => {
      await page.locator("[data-einst=drucker] > summary").click(); await page.locator("[data-drucker-karte]").waitFor(); await page.locator("[data-einst=sprache] > summary").click(); await page.waitForTimeout(300); soll(await offen() === "sprache", await offen());
      const m = await page.evaluate(() => { const d = document.querySelector("[data-einst=sprache]"), z = d.querySelector("summary").getBoundingClientRect(), i = d.querySelector(".einst-rumpf .ui-heading-help button").getBoundingClientRect(), s = d.querySelector("[data-einst-zustand]").getBoundingClientRect(); return { titel: [...d.querySelectorAll("h2")].filter((e) => e.offsetWidth).length, info: i.top >= z.top - 1 && i.bottom <= z.bottom + 1, frei: i.left >= s.right }; });
      await foto("einstellungen-offen"); await page.locator("[data-einst=sprache] .einst-rumpf .ui-heading-help button").click(); soll(await offen() === "sprache", "ⓘ klappt den Abschnitt zu"); await page.keyboard.press("Escape"); return soll(m.titel === 1 && m.info && m.frei, m);
    });
    await step(`${n}: Wahl ändert den Zustand in der Zeile sofort; der offene Abschnitt ist nach Neuladen wieder offen`, async () => {
      await page.locator("[data-einst=texterkennung] > summary").click(); await page.locator("[data-texterkennung-wahl] label", { hasText: "Genau" }).click(); const z = await page.locator("[data-einst=texterkennung] [data-einst-zustand]").innerText(); await hin();
      return soll(z === "Genau" && await offen() === "texterkennung", { z, o: await offen() });
    });
    await step(`${n}: ein Sprung an eine Stelle („Spracherkennung“ aus der Einrichten-Leiste) öffnet genau diesen Abschnitt und zeigt ihn`, async () => {
      await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); const pille = page.locator("[data-einrichten-pille=sprache]"); await pille.click(); await page.locator("[data-spracherkennung]").waitFor(); await page.waitForTimeout(500);
      const m = await page.evaluate(() => { const r = document.querySelector("[data-einst=sprache] > summary").getBoundingClientRect(); return { oben: r.top, h: innerHeight }; }); return soll(await offen() === "sprache" && m.oben > 0 && m.oben < m.h - 36, { ...m, o: await offen() });
    });
    check(!errors.length, `${n}: keine Seitenfehler`, errors.join(" | ")); await ctx.close();
  }
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Einstellungen als Liste"));
