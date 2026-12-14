// Gerätetest 2.28.106 (Klaus 08.12.2026), Funde 10 und 11 der Eingang-Seite:
// 10 – alle Kästen zugeklappt gleich: Überschrift ▸ ⓘ, rechts höchstens die Zahl; „Cloud-Ordner hereinholen“ wie die anderen, nicht höher.
// 11 – „Übernommene Unterlagen“, „Lokale Unterlagen“, „Online-Altbestand“ (+ „lokal sichern“) und „Sicherer Ablauf“ sind weg; statt dessen
//      eine Zeile „n Unterlagen in der Akte – zur Bibliothek ›“ (n = Startkasten „Unterlagen“). Beispielfamilie (erfunden).
import { startApp, launchBrowser, DESKTOP, HANDY, ready, step, soll, summary, collectErrors, footer } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
const kaesten = (page) => page.evaluate(() => [...document.querySelectorAll("main [data-klapp]")].filter((k) => k.getBoundingClientRect().height > 0).map((k) => {
  const kopf = k.querySelector(":scope > .card-heading, :scope > .security-card-heading");
  const h2 = kopf?.querySelector("h2"); const r = k.getBoundingClientRect();
  const ueber = kopf ? [...kopf.querySelectorAll("*")].some((e) => { const er = e.getBoundingClientRect(); return er.width && (er.right > r.right + 1.5 || er.left < r.left - 1.5); }) : true;
  return { name: k.dataset.klapp, zu: k.classList.contains("klapp-zu"), h: Math.round(r.height), knopf: h2?.getAttribute("role") === "button", pfeil: h2 ? getComputedStyle(h2, "::after").content : "",
    info: !!kopf?.querySelector("button[aria-label$='erklären']"), ueber };
}));
try {
  for (const [name, ctx] of [["Tablet 1000 px", { ...DESKTOP, viewport: { width: 1000, height: 1100 } }], ["Handy 390 px", HANDY]]) {
    const page = await (await browser.newContext(ctx)).newPage(); const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await footer(page, "Startseite"); const start = Number(await page.locator('[data-ak="unt"] em').innerText());
    await footer(page, "Eingang");
    await step(`${name}: keine Kästen „Übernommene/Lokale Unterlagen“, „Online-Altbestand“, „Sicherer Ablauf“ mehr`, async () => {
      const text = await page.locator("main").innerText();
      const treffer = text.match(/Übernommene Unterlagen|Lokale Unterlagen|Online-Altbestand|Sicherer Ablauf|Online-Bestand lokal/g);
      return soll(!treffer && (await page.locator("main [data-klapp='lokal'], main [data-klapp='online']").count()) === 0, treffer);
    });
    await step(`${name}: Zeile „n Unterlagen in der Akte – zur Bibliothek ›“, n = Startkasten „Unterlagen“; Tipp öffnet die Bibliothek`, async () => {
      const zeile = page.locator("[data-eingang-bibliothek]");
      const t = await zeile.innerText(); const n = Number(await zeile.locator("[data-eingang-bibliothek-zahl]").innerText());
      await zeile.locator("button").click(); await page.waitForTimeout(500);
      const h1 = await page.locator("h1").first().innerText();
      await footer(page, "Eingang");
      return soll(n === start && /Unterlagen( in der Akte)? – zur Bibliothek/.test(t) && /Dokumentenbibliothek/.test(h1), { t, n, start, h1 });
    });
    await step(`${name}: zugeklappt sind alle Kästen gleich – Überschrift ▸ (Knopf), ⓘ im Kopf, nichts über den Rand; Cloud-Ordner nicht höher`, async () => {
      const alle = page.locator(".klapp-alle"); await alle.scrollIntoViewIfNeeded();
      if ((await alle.getAttribute("data-klapp-alle")) === "zu") await alle.click();
      else { await alle.click(); await alle.click(); }
      await page.waitForTimeout(300);
      const k = await kaesten(page);
      const cloud = k.find((x) => x.name === "cloud"); const andere = k.filter((x) => x.name !== "cloud");
      const hoechste = Math.max(...andere.map((x) => x.h));
      return soll(k.length >= 4 && k.every((x) => x.zu && x.knopf && x.pfeil.includes("▾") && x.info && !x.ueber) && cloud && cloud.h <= hoechste + 1, k);
    });
    await step(`${name}: keine Seitenfehler`, async () => soll(!errors.length, errors));
    await page.context().close();
  }
} catch (error) { console.log("Abbruch:", error?.message || error); process.exitCode = 1; }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Eingang-Seite einfach") || process.exitCode || 0);
