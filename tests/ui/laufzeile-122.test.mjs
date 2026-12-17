// 2.28.122 Punkt 2 (HS4): Laufzeile – EIN Baustein des Stapel-Pakets (stapel-werkzeug/aktiv.tsx) für das Stapel-Fenster und jede
// Fortschrittszeile der Akte: vier Punkte als Welle (beim Erkennen), Text „PDF k von N · Seite i von n · Name“, benannter Balken,
// „Anhalten“, bei Stillstand „hängt? Neu starten“.
//  • „Neu starten“ bricht einen ECHTEN Stillstand sofort ab (die Texterkennung einer Seite kehrt nie zurück) und liest dieselbe Datei ab den
//    gemerkten Seiten weiter („fortgesetzt“). Gegenprobe alter Stand (__stapelNeuAlt): wartet auf die nächste Seite, die nie kommt → steht.
//  • Hintergrund-Zeilen oben in der Hülle tragen dieselbe Laufzeile (Welle, Balken darunter, genau EINE Rolle progressbar je Zeile).
// Fotos 360/1280 in docs/vorschau/laufzeile-122/. Erfundene, gescannte Briefe (Bild-PDF ohne Textschicht, echte Texterkennung).
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const FOTO = new URL("../../docs/vorschau/laufzeile-122/", import.meta.url).pathname;
const SEITEN = stapel([0, 2], {}).seiten; // 3 Seiten (CI-Zeit)

async function scanPdf(page, seiten) {
  return page.evaluate(async (seiten) => {
    if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const W = 1100, H = Math.round(W * 1.414); const doc = await window.PDFLib.PDFDocument.create();
    for (const s of seiten) {
      const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
      x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.fillStyle = "#222";
      for (const z of s.zeilen || []) { x.font = `${Math.round((z.gr || 1.6) / 100 * W)}px Arial`; x.fillText(z.text, z.x / 100 * W, z.y / 100 * H + 20); }
      const jpg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.8));
      doc.addPage([595.28, 841.89]).drawImage(await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer())), { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
  }, seiten);
}
const GROESSEN = [[{ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: "de-DE" }, 1280], [{ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "de-DE" }, 360]];

async function fenster(groesse, name) {
  const ctx = await browser.newContext(groesse);
  // 2.28.123: kurze Laufzeile – der ganze Wortlaut steht im Hinweis (title) des kurzen Textes
  await ctx.addInitScript(() => { window.voll = (el) => el?.getAttribute("title") || el?.textContent || ""; });
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const pdf = Buffer.from(await scanPdf(page, SEITEN), "base64");
  await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  await page.waitForSelector("[data-stapel-pruefen]");
  await page.setInputFiles("[data-stapel-datei]", [{ name, mimeType: "application/pdf", buffer: pdf }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-stand] [data-laufzeile]");
  return { ctx, page, errors };
}

/** wartet, bis die Seite ≥ 2 erkannt wird, lässt dann die nächste Texterkennung hängen und senkt die Grenze für „hängt?“ */
async function haengenLassen(page) {
  await page.waitForFunction(() => /Seite [2-9] von/.test(window.voll(document.querySelector("[data-stapel-stand-text]")) || ""), null, { timeout: 120000 });
  await page.evaluate(() => { window.__stapelOcrHaengt = 1; window.__stapelHaengtAb = 3000; });
  await page.waitForSelector("[data-stapel-haengt]", { timeout: 60000 });
}

try {
  for (const [groesse, b] of process.env.NUR_NEU ? GROESSEN.slice(0, 1) : GROESSEN) {
    const { ctx, page, errors } = await fenster(groesse, "Post Februar.pdf");
    await step(`${b} px – Laufzeile im Stapel-Fenster: vier Punkte (Welle beim Erkennen), Balken, „PDF 1 von 1 · Seite i von ${SEITEN.length} · Post Februar.pdf“, „Anhalten“ – eine Zeile`, async () => {
      const arten = new Set();
      for (let i = 0; i < 80 && !arten.has("erkennen"); i++) { const a = await page.locator("[data-stapel-stand] [data-stapel-aktiv]").getAttribute("data-stapel-aktiv").catch(() => null); if (a) arten.add(a); await page.waitForTimeout(100); }
      const m = await page.evaluate(() => { const z = document.querySelector("[data-stapel-stand] [data-laufzeile]"), r = z.getBoundingClientRect();
        const punkte = z.querySelectorAll("[data-stapel-aktiv] i").length, anim = getComputedStyle(z.querySelector("[data-stapel-aktiv] i:nth-child(2)")).animationName;
        // 2.28.123: kurze Zeile – der Balken liegt als dünne Linie darunter (gehört dazu, steht aber nicht in der Mitte der Zeile)
        const balken = !!z.querySelector("[data-stapel-balken]");
        const teile = ["[data-stapel-aktiv]", "[data-stapel-stand-text]", "[data-stapel-abbrechen]"].map((s) => z.querySelector(s)?.getBoundingClientRect());
        return { punkte, anim, text: window.voll(z.querySelector("[data-stapel-stand-text]")), hoch: Math.round(r.height), eineZeile: balken && teile.every((t) => t && Math.abs((t.top + t.height / 2) - (teile[0].top + teile[0].height / 2)) < 6),
          rollen: z.querySelectorAll("[role=progressbar]").length, ueber: document.documentElement.scrollWidth > innerWidth + 1 }; });
      await page.screenshot({ path: `${FOTO}stapel-fenster-${b}.png` });
      return soll(m.punkte === 4 && arten.has("erkennen") && new RegExp(`^PDF 1 von 1 · Seite \\d+ von ${SEITEN.length} · Post Februar\\.pdf`).test(m.text) && m.eineZeile && m.rollen === 1 && m.hoch <= 32 && !m.ueber, { ...m, arten: [...arten] }) && `${m.text} · Welle „${m.anim}“`;
    });
    if (b === 1280) {
      await step("„Neu starten“ bei echtem Stillstand (Texterkennung kehrt nie zurück): bricht SOFORT ab und liest dieselbe Datei ab den gemerkten Seiten weiter („fortgesetzt“), bis zum Ergebnis", async () => {
        await haengenLassen(page);
        const bei = await page.evaluate(() => window.voll(document.querySelector("[data-stapel-stand-text]")));
        await page.screenshot({ path: `${FOTO}haengt-1280.png` });
        const t0 = Date.now();
        await page.click("[data-stapel-neu-starten]");
        const weiter = await page.waitForFunction(() => /fortgesetzt/.test(window.voll(document.querySelector("[data-stapel-stand-text]")) || "") ? window.voll(document.querySelector("[data-stapel-stand-text]")) : null, null, { timeout: 15000 }).then((h) => h.jsonValue(), () => null);
        const ms = Date.now() - t0;
        await page.waitForSelector("[data-stapel-art]", { timeout: 180000 });
        const briefe = await page.locator("[data-stapel-art]").getAttribute("data-stapel-briefe");
        return soll(!!weiter && ms < 15000 && Number(briefe) >= 1, { bei, weiter, ms, briefe }) && `${bei} → ${weiter} (${ms} ms) → ${briefe} Briefe`;
      });
    }
    await ctx.close();
    if (errors.filter((e) => !/cdnjs|ERR_TUNNEL|Failed to load resource|Detected \d+ diacritics/.test(e)).length) fail(`Seitenfehler ${b}`, errors.join(" | "));
  }

  // Gegenprobe alter Stand: „Neu starten“ wartet auf die nächste Seite – die hängende kehrt nie zurück, also geht nichts weiter
  if (!process.env.NUR_NEU) {
    const { ctx, page } = await fenster(GROESSEN[0][0], "Post März.pdf");
    await step("Gegenprobe alter Stand (__stapelNeuAlt): „Neu starten“ bei hängender Seite → 8 s lang kein Weiterlesen, kein Ergebnis", async () => {
      await page.evaluate(() => { window.__stapelNeuAlt = true; });
      await haengenLassen(page);
      const bei = await page.evaluate(() => window.voll(document.querySelector("[data-stapel-stand-text]")));
      await page.click("[data-stapel-neu-starten]");
      await page.waitForTimeout(8000);
      const r = await page.evaluate(() => ({ text: window.voll(document.querySelector("[data-stapel-stand-text]")) || "", art: !!document.querySelector("[data-stapel-art]") }));
      return soll(!/fortgesetzt/.test(r.text) && !r.art, { bei, ...r }) && `${bei} → steht`;
    });
    await ctx.close();
  }

  // Hintergrund-Zeilen oben in der Hülle: dieselbe Laufzeile
  for (const [groesse, b] of process.env.NUR_NEU ? [] : GROESSEN) {
    const ctx = await browser.newContext(groesse); await ctx.addInitScript(() => { window.voll = (el) => el?.getAttribute("title") || el?.textContent || ""; }); const page = await ctx.newPage(); page.setDefaultTimeout(20000);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await step(`${b} px – Hintergrund-Zeile = Laufzeile: Welle, Name, kurz „liest S. 3/9“ (ganzer Wortlaut „Seite 3 von 9 · 3 von 9“ im Hinweis, seit 2.28.123), Balken darunter (33 %), genau EINE Rolle progressbar`, async () => {
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("familienakte:vorgang", { detail: { id: "probe-lauf", name: "Organizer sortiert", n: 3, gesamt: 9, text: "Seite 3 von 9" } })));
      await page.waitForSelector("[data-hintergrund-vorgang='probe-lauf'] [data-laufzeile]");
      const m = await page.evaluate(() => { const z = document.querySelector("[data-hintergrund-vorgang='probe-lauf']");
        const reihe = z.querySelector(".laufzeile-reihe").getBoundingClientRect(), bal = z.querySelector("[data-stapel-balken]").getBoundingClientRect();
        return { welle: z.querySelector("[data-stapel-aktiv]")?.dataset.stapelAktiv, name: z.querySelector(".laufzeile-name")?.textContent, text: z.querySelector(".laufzeile-text")?.textContent, voll: z.querySelector(".laufzeile-text")?.getAttribute("title"),
          breite: z.querySelector("[data-stapel-balken] > i")?.style.width, darunter: bal.top >= reihe.bottom - 1, ganz: bal.width > reihe.width * 0.9,
          rollen: z.querySelectorAll("[role=progressbar]").length + (z.getAttribute("role") === "progressbar" ? 1 : 0), ueber: document.documentElement.scrollWidth > innerWidth + 1 }; });
      await page.screenshot({ path: `${FOTO}hintergrund-${b}.png` });
      return soll(m.welle === "erkennen" && m.name === "Organizer sortiert" && m.text === "liest S. 3/9" && m.voll === "Seite 3 von 9 · 3 von 9" && m.breite === "33%" && m.darunter && m.ganz && m.rollen === 1 && !m.ueber, m) && `${m.name}: ${m.text}`;
    });
    await ctx.close();
  }
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Laufzeile 2.28.122 (Welle, Text, Balken, Neu starten sofort, Hintergrund-Zeilen)"));
