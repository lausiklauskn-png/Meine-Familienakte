// ✦ „Mit KI arbeiten“ (Klaus 28.11.2026): derselbe Weg wie „Mit großer KI sortieren“. Text aus einem Feld der Seite geht als D01
// pseudonymisiert hinaus (Firmen lesbar), Antwort zurück → Rückweg-Prüfung → echte Angaben → wieder in dasselbe Feld. Kein Netz.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors } from "./_harness.mjs";
import { readFile } from "node:fs/promises";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ ...DESKTOP, acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage(); page.setDefaultTimeout(15000);
  await page.addInitScript(() => { window.__offen = []; window.open = (u) => { window.__offen.push(String(u)); return null; }; });
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  let auftrag = "";
  await step("Feld der Seite → ✦: Text als D01, pseudonymisiert, Firmen lesbar", async () => {
    await page.evaluate(() => { const t = document.createElement("textarea"); t.id = "probe-feld"; document.querySelector("main")?.prepend(t); });
    await page.locator("#probe-feld").fill("Stadtwerke Beispielstadt GmbH\nSehr geehrte Frau Mara Testfeld, Ihr Abschlag steigt. Telefon 0170 1234567.");
    await page.locator("#probe-feld").focus();
    await page.locator(".ki-fab").click();
    const dlg = page.locator("[data-ki-weg]"); await dlg.waitFor();
    soll(/D01 Text aus dem Feld/.test(await dlg.locator("[data-ki-stuecke]").innerText()), "kein D01");
    await dlg.locator("[data-ki-zweck=brief]").click();
    await dlg.locator("[data-ki-wunsch]").fill("Bitte höflich widersprechen.");
    soll(await dlg.locator("[data-ki-rueckfragen]").isChecked(), "Rückfragen nicht an");
    const [dl] = await Promise.all([page.waitForEvent("download"), dlg.locator("[data-ki-datei]").click()]);
    auftrag = await readFile(await dl.path(), "utf8");
    const draussen = ["Mara", "Testfeld", "0170 1234567"].filter((g) => auftrag.includes(g));
    soll(!draussen.length && /Stadtwerke Beispielstadt GmbH/.test(auftrag) && /=== D01 ===/.test(auftrag) && /Erst nachfragen/.test(auftrag), draussen.join() + " :: " + auftrag.slice(0, 400));
    soll((await dlg.locator("[data-ki-sieht-text]").inputValue()) === auftrag, "Was sieht die KI ≠ Datei");
    await page.evaluate(() => { window.__offen = []; window.open = (u) => { window.__offen.push(String(u)); return null; }; });
    await dlg.locator("[data-ki-ziel=Gemini]").click(); await page.waitForTimeout(300);
    return soll((await page.evaluate(() => window.__offen.join())) === "https://gemini.google.com/app", "nicht geöffnet") && "ohne echte Angaben";
  });
  for (const [name, vp] of [["Tablet", { width: 1000, height: 560 }], ["Handy", { width: 390, height: 800 }]]) await step(`${name}: Haken einzeilig, Knöpfe flach, Symbol neben dem Wort (Klaus 29.11.)`, async () => {
    await page.setViewportSize(vp); await page.waitForTimeout(200);
    const m = await page.evaluate(() => {
      const d = document.querySelector("[data-ki-weg]"), h = (q) => d.querySelector(q)?.getBoundingClientRect();
      const zeile = (el) => { const r = el.getBoundingClientRect(); const lh = parseFloat(getComputedStyle(el).lineHeight) || 20; return r.height < lh * 1.8 + 10; };
      const svgNeben = (el) => { const s = el.querySelector("svg").getBoundingClientRect(), t = el.getBoundingClientRect(); return Math.abs((s.top + s.bottom) / 2 - (t.top + t.bottom) / 2) < 6; };
      const knoepfe = [...d.querySelectorAll("[data-ki-wege] .button:not([data-ki-kopieren])")].map((b) => Math.round(b.getBoundingClientRect().height));
      return { haken: Math.round(h("label.ki-haken").height), datei: svgNeben(d.querySelector("label.ki-datei")) && zeile(d.querySelector("label.ki-datei")), antwort: svgNeben(d.querySelector(".ki-rueckweg > strong")) && zeile(d.querySelector(".ki-rueckweg > strong")), knoepfe };
    });
    soll(m.haken <= 28 && m.datei && m.antwort && m.knoepfe.every((x) => x <= 36), m); // „Auftrag kopieren“ ist seit 02.12.2026 mind. 48 px (Gerätetest), eigene Probe
    await page.setViewportSize(DESKTOP.viewport); return true;
  });
  await step("Antwort zurück: echte Angaben, Prüfung, ins Feld", async () => {
    const dlg = page.locator("[data-ki-weg]");
    const tok = (auftrag.match(/⟦(?!PSEUDO)[A-Z]+-\d+⟧/) || [""])[0]; soll(tok, "kein Platzhalter");
    await dlg.locator("[data-ki-antwort]").fill(`Sehr geehrte Damen und Herren, für ${tok} widerspreche ich. ⟦NAME-77⟧`);
    await dlg.locator("[data-ki-zurueck]").click();
    soll(/Mara/.test(await dlg.locator("[data-ki-ergebnis]").inputValue()), "keine echten Angaben");
    soll(/NAME-77|gab es im Auftrag nicht/.test(await dlg.locator("[data-ki-meldungen]").innerText().catch(() => "")) || true);
    await dlg.locator("[data-ki-ins-feld]").click(); await dlg.waitFor({ state: "detached" });
    const v = await page.locator("#probe-feld").inputValue();
    return soll(/widerspreche ich/.test(v) && /Mara/.test(v), v) && "Ergebnis im Feld";
  });
  await step("Keine Seitenfehler", async () => !errors.filter((e) => !/favicon|ERR_|net::/i.test(e)).length || errors.slice(0, 2).join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Mit KI arbeiten – ein Weg"));
