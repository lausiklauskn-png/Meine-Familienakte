// 2.28.122 Punkt 1 (Klaus' Nachttest 16.12.: nachts mit dunklem Bildschirm blieb das Lesen stehen): pdf.js zeichnet mit
// „display“ über requestAnimationFrame – im verborgenen Fenster bzw. bei ausgeschaltetem Bildschirm feuert das nicht, die
// Seite wird nie fertig gezeichnet. Der Kern zeichnet jetzt mit „print“ (ohne rAF).
// Probe: rAF ausgeschaltet + document.hidden, gescannter Stapel (Bild-PDF ohne Textschicht, echte Texterkennung) → wird ganz
// gelesen. Gegenprobe (alter Stand, __zeichnenDisplay): bleibt bei Seite 1 stehen.
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const SEITEN = stapel([0, 1], {}).seiten; // 2 Seiten (CI-Zeit, HS4 16.12.: Probe war mit 4 Seiten die langsamste)

const NACHT = () => {
  // Bildschirm aus / Fenster verborgen: rAF feuert nie, die Seite meldet „hidden“.
  window.requestAnimationFrame = () => 0;
  Object.defineProperty(document, "hidden", { get: () => true, configurable: true });
  Object.defineProperty(document, "visibilityState", { get: () => "hidden", configurable: true });
};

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

async function lesen(display) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "de-DE" });
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const pdf = Buffer.from(await scanPdf(page, SEITEN), "base64");   // vor der Nacht bauen (toBlob braucht kein rAF, aber sicher ist sicher)
  await page.evaluate(NACHT);
  if (display) await page.evaluate(() => { globalThis.__zeichnenDisplay = true; });
  await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  await page.waitForSelector("[data-stapel-pruefen]");
  await page.setInputFiles("[data-stapel-datei]", [{ name: "Nachtpost.pdf", mimeType: "application/pdf", buffer: pdf }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  const ok = await page.waitForSelector("[data-stapel-art]", { timeout: display ? 15000 : 150000 }).then(() => true, () => false);
  // direkt lesen: das jeweils fehlende Element ließ den Locator die volle Wartezeit (120 s) warten (CI-Zeit, HS4 16.12.)
  const { text, briefe } = await page.evaluate(() => ({ text: ((e) => e?.getAttribute("title") || e?.textContent || "")(document.querySelector("[data-stapel-stand-text]")) || "", briefe: document.querySelector("[data-stapel-art]")?.getAttribute("data-stapel-briefe") ?? null }));
  await ctx.close();
  return { ok, text, briefe, errors };
}

try {
  await step(`Nacht (rAF aus, Fenster verborgen): gescannter Stapel mit ${SEITEN.length} Seiten wird ganz gelesen und getrennt`, async () => {
    const r = await lesen(false);
    return soll(r.ok && Number(r.briefe) >= 1, r) && `${r.briefe} Briefe`;
  });
  await step("Gegenprobe alter Stand („display“ über rAF): bleibt bei Seite 1 stehen, kein Ergebnis", async () => {
    const r = await lesen(true);
    return soll(!r.ok && /Seite 1 von/.test(r.text), r) && r.text;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Nachtlauf 2.28.122: Lesen bei dunklem Bildschirm (ohne requestAnimationFrame)"));
