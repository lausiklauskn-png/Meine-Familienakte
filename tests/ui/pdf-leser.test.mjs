// PDF-Leser im Schritt „Trennen“ (Klaus 09.12.2026 über die Hauptsitzung: „wie ein PDF-Reader … durchscrollen … Trennung stimmt“, „überflüssige Seiten
// gleich dort löschen“, „einfacher, aber vollwertiger PDF-Leser“). Ein Stapel mit über 120 Seiten (erfundene Briefe, Textschicht): Suche findet ein Wort
// auf Seite 87 und markiert es, Sprung zu Seite und Brief, nur sichtbare Seiten gezeichnet, Weglassen mit Rückgängig (vorgeschlagen: leer, doppelt
// eingezogen), Drehen geht mit in die Ablage, Zoom, Handy ohne Überlauf. Gegenproben: Wort, das es nicht gibt → „0 Treffer“; Rückgängig nimmt die Seite wieder auf.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();

async function textPdf(page, seiten) {
  return page.evaluate(async (seiten) => {
    if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const { PDFDocument, StandardFonts } = window.PDFLib;
    const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
    for (const s of seiten) {
      const p = doc.addPage([595.28, 841.89]);
      for (const z of s.zeilen || []) { const gr = Math.round((z.gr || 1.6) / 100 * 595.28 * 0.75); p.drawText(z.text, { x: z.x / 100 * 595.28, y: 841.89 * (1 - z.y / 100) - gr, size: gr, font }); }
    }
    const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
  }, seiten);
}
// Stapel: 72 erfundene Briefe (je eigenes Zeichen), danach Seite 87 mit dem Suchwort, eine leere Seite und eine doppelt eingezogene Seite
const roh = stapel(Array.from({ length: 72 }, (_, i) => i % 10));
let nr = 0; const seiten = roh.seiten.map((s) => s.zeilen ? { zeilen: [...s.zeilen, { text: `Unser Zeichen Leser-${nr++}`, y: 92, x: 12, gr: 1.2 }] } : s);
const WORT = "Zitronenfalter";
seiten[86] = { zeilen: [...seiten[86].zeilen, { text: `Hinweis: der ${WORT} gehört zum Vorgang`, y: 60, x: 30, gr: 1.6 }] };
seiten.splice(50, 0, { leer: true });              // Seite 51 leer
seiten.splice(21, 0, seiten[20]);                  // Seite 22 = doppelt eingezogene Seite 21
const N = seiten.length; // Suchwort jetzt auf Seite 89 (zwei Seiten davor eingefügt)
const TREFFER = seiten.findIndex((s) => (s.zeilen || []).some((z) => z.text.includes(WORT)));

try {
  const page = await (await browser.newContext(DESKTOP)).newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  await page.setInputFiles("[data-stapel-datei]", [{ name: "Leser Stapel.pdf", mimeType: "application/pdf", buffer: Buffer.from(await textPdf(page, seiten), "base64") }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-art]", { timeout: 300000 });

  await step(`${N} Seiten als ein Scrollband; gezeichnet werden nur Seiten nahe der Sicht`, async () => {
    const r = await page.evaluate(() => ({ seiten: document.querySelectorAll("section[data-leser-seite]").length, gezeichnet: [...document.querySelectorAll("section[data-leser-seite] canvas")].filter((c) => c.width > 0).length, von: document.querySelector(".pl-seitenfeld")?.textContent }));
    await page.waitForTimeout(800);
    const g = await page.evaluate(() => [...document.querySelectorAll("section[data-leser-seite] canvas")].filter((c) => c.width > 0).length);
    return soll(r.seiten === N && g > 0 && g <= 12 && new RegExp(`(von|/)\\W*${N}`).test(r.von || ""), { ...r, g }) && `${r.seiten} Seiten, gezeichnet ${g}`;
  });
  await step("Weglass-Vorschläge schon grau: leere Seite und doppelt eingezogene Seite; Zähler oben", async () => {
    const r = await page.evaluate(() => ({ weg: [...document.querySelectorAll("[data-stapel-weg]")].map((e) => `${Number(e.closest("[data-stapel-seite]").dataset.stapelSeite) + 1}: ${e.textContent}`), zahl: document.querySelector("[data-stapel-weg-zahl]")?.textContent }));
    return soll(r.weg.length === 2 && r.weg.some((t) => /^22: .*doppelt/.test(t)) && r.weg.some((t) => /^52: .*leer/.test(t)) && /2 Seiten weggelassen/.test(r.zahl || ""), r) && `${r.weg.join(" · ")} · ${r.zahl}`;
  });
  await step(`Suche: „${WORT}“ steht auf Seite ${TREFFER + 1} – „1 von 1“, gelb markiert, Sprung dorthin`, async () => {
    await page.fill("[data-leser-suche]", WORT);
    await page.waitForSelector('[data-leser-treffer="1"]');
    await page.waitForTimeout(300);
    const r = await page.evaluate((t) => { const m = document.querySelector('[data-leser-markierung="aktiv"]'); const s = m?.closest("section[data-leser-seite]"); const b = document.querySelector("[data-leser-band]").getBoundingClientRect(); const mr = m?.getBoundingClientRect();
      return { zahl: document.querySelector(".pl-trefferzahl")?.textContent, seite: s ? Number(s.dataset.leserSeite) : -1, sichtbar: !!mr && mr.top >= b.top && mr.bottom <= b.bottom, feld: document.querySelector("input[data-leser-seite]").value, soll: t }; }, TREFFER);
    return soll(r.zahl === "1 von 1" && r.seite === TREFFER && r.sichtbar && r.feld === String(TREFFER + 1), r) && `${r.zahl}, Seite ${r.feld}, Markierung sichtbar`;
  });
  await step("Gegenprobe Suche: ein Wort, das es nicht gibt → „0 Treffer“, keine Markierung", async () => {
    await page.fill("[data-leser-suche]", "Zitronenfaltx");
    await page.waitForSelector('[data-leser-treffer="0"]');
    const r = await page.evaluate(() => ({ zahl: document.querySelector(".pl-trefferzahl")?.textContent, marken: document.querySelectorAll("[data-leser-markierung]").length }));
    await page.fill("[data-leser-suche]", "");
    return soll(r.zahl === "0 Treffer" && r.marken === 0, r) && `${r.zahl}`;
  });
  await step("Zu Seite springen: „37“ eintippen → Seite 37 oben; Sprung zu „Brief 9“", async () => {
    await page.fill("input[data-leser-seite]", "37"); await page.press("input[data-leser-seite]", "Enter"); await page.waitForTimeout(400);
    const a = await page.evaluate(() => { const b = document.querySelector("[data-leser-band]"); const s = document.querySelector('section[data-leser-seite="36"]'); return { feld: document.querySelector("input[data-leser-seite]").value, abstand: Math.abs(s.offsetTop - b.scrollTop) }; });
    const ziel = await page.evaluate(() => [...document.querySelectorAll("[data-leser-marke] option")].find((o) => /^Brief 9\b/.test(o.textContent))?.value);
    await page.selectOption("[data-leser-marke]", ziel); await page.waitForTimeout(400);
    const kopf = await page.locator("[data-stapel-leser-kopf]").innerText();
    return soll(a.feld === "37" && a.abstand < 40 && /^Brief 9 von/.test(kopf), { a, kopf }) && `Seite ${a.feld}, ${kopf.split("·")[0].trim()}`;
  });
  // Paket 119 Punkt 5 (Klaus: „Brief 2 von 2, Seite 6 von 6, 3 Seiten weggelassen“ – Seite blieb leer): nach jedem Sprung ist die
  // Zielseite gezeichnet, auch die letzte; eine Seite, die sich nicht zeichnen lässt, sagt es („Seite neu zeichnen“), statt leer zu bleiben.
  await step("Sprung auf die letzte Seite: sie ist gezeichnet (nicht leer); keine Seite bleibt still leer", async () => {
    await page.fill("input[data-leser-seite]", String(N)); await page.press("input[data-leser-seite]", "Enter");
    const ok = await page.waitForFunction((n) => document.querySelector(`section[data-leser-seite="${n - 1}"] canvas`)?.classList.contains("fertig"), N, { timeout: 15000 }).then(() => true, () => false);
    const leer = await page.evaluate((n) => { const c = document.querySelector(`section[data-leser-seite="${n - 1}"] canvas`); return { w: c?.width || 0, neu: !!document.querySelector("[data-leser-neu-zeichnen]") }; }, N);
    return soll(ok && leer.w > 0 && !leer.neu, { ok, ...leer }) && `Seite ${N} gezeichnet (${leer.w}px breit)`;
  });
  await step("Seite weglassen mit Rückgängig; Drehen 90° (Anzeige quer)", async () => {
    await page.click('[data-seite-weglassen="4"]');
    const z1 = await page.locator("[data-stapel-weg-zahl]").innerText();
    await page.click('[data-seite-zurueck="4"]');
    const z2 = await page.locator("[data-stapel-weg-zahl]").innerText();
    await page.click('[data-seite-weglassen="4"]');
    await page.evaluate(() => document.querySelector("input[data-leser-seite]")); await page.fill("input[data-leser-seite]", "1"); await page.press("input[data-leser-seite]", "Enter");
    await page.click('[data-leser-drehen="0"]'); await page.waitForTimeout(300);
    const q = await page.evaluate(() => { const r = document.querySelector('section[data-leser-seite="0"]').getBoundingClientRect(); return r.width > r.height; });
    return soll(/3 Seiten/.test(z1) && /2 Seiten/.test(z2) && q, { z1, z2, q }) && `${z1} → Rückgängig → ${z2} → wieder weg; Seite 1 quer`;
  });
  await step("Zoom: + vergrößert, „an Breite anpassen“ füllt das Band", async () => {
    const breite = () => page.evaluate(() => document.querySelector('section[data-leser-seite="5"]').getBoundingClientRect().width);
    const b0 = await breite(); await page.click("[data-leser-groesser]"); await page.waitForTimeout(250); const b1 = await breite();
    await page.click("[data-leser-breite]"); await page.waitForTimeout(250); const b2 = await breite();
    const band = await page.evaluate(() => document.querySelector("[data-leser-band]").clientWidth);
    await page.click("[data-leser-kleiner]");
    return soll(b1 > b0 * 1.2 && Math.abs(b2 - band) <= 2, { b0, b1, b2, band }) && `${Math.round(b0)} → ${Math.round(b1)} → Breite ${Math.round(b2)} px`;
  });
  await step("„Trennung stimmt – weiter“: weggelassene Seiten fehlen in den Briefen, die Drehung geht mit", async () => {
    await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]', { timeout: 300000 });
    const t = await page.evaluate(() => globalThis.__stapelTeile);
    const alle = t.flatMap((x) => x.seiten);
    return soll(!alle.includes(4) && !alle.includes(21) && !alle.includes(51) && t[0].drehung[0] === 90 && alle.length === N - 3, { anzahl: alle.length, N, erste: t[0] }) && `${t.length} Briefe, ${alle.length} von ${N} Seiten, Seite 1 gedreht`;
  });
  await step("Handy 390: Kopf in einer Zeile, nichts über den Rand", async () => {
    const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
    await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p);
    if (!await p.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(p, "Eingang");
    await p.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    await p.setInputFiles("[data-stapel-datei]", [{ name: "Handy.pdf", mimeType: "application/pdf", buffer: Buffer.from(await textPdf(p, seiten.slice(0, 12)), "base64") }]);
    await p.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]'); await p.waitForSelector("[data-stapel-art]", { timeout: 120000 });
    await p.fill("[data-leser-suche]", "Sehr");
    const r = await p.evaluate(() => { const k = document.querySelector(".pl-kopf"); const m = document.querySelector(".stapel-pruefen").getBoundingClientRect(); const aus = [...document.querySelectorAll(".pl-kopf *, .pl-zusatz *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > m.right + 1 || r.left < m.left - 1); }).map((e) => e.className || e.tagName);
      return { kinder: [...k.children].map((c) => `${c.className || c.tagName}:${Math.round(c.getBoundingClientRect().width)}`).join(" "), sw: k.scrollWidth, cw: k.clientWidth, sh: k.scrollHeight, einzeilig: (() => { const m = [...k.children].map((c) => c.getBoundingClientRect()).filter((r) => r.width).map((r) => r.top + r.height / 2); return Math.max(...m) - Math.min(...m) < 8; })(), ueber: k.scrollWidth > k.clientWidth + 1, aus, seitlich: document.documentElement.scrollWidth > innerWidth + 1, breite: document.querySelector('section[data-leser-seite="0"]').getBoundingClientRect().width, band: document.querySelector("[data-leser-band]").clientWidth };
    });
    return soll(r.einzeilig && !r.ueber && !r.aus.length && !r.seitlich && r.breite >= r.band * 0.95, r) && `Kopf eine Zeile, Seite ${Math.round(r.breite)} px = volle Breite`;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("PDF-Leser"));
