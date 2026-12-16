// 2.28.122 Punkt 5b (HS4): neue Teil-PDFs aus einem gescannten Stapel tragen eine unsichtbare Textschicht (Zeilenlage aus der Analyse) –
// pdf.js findet den Text im Teil. Das Original bleibt unverändert (ohne Textschicht). Gegenprobe: Textschicht aus (__teilTextschichtAus)
// → pdf.js findet im Teil keinen Text. Erfundene Briefe, als Bild-PDF „gescannt“ (echte Texterkennung).
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
async function scanPdf(page, seiten, { kopfueber = false } = {}) {
  return page.evaluate(async ({ seiten, kopfueber }) => {
    const skript = (src) => new Promise((ok, nein) => { if (document.querySelector(`script[data-probe="${src}"]`)) return ok(); const s = document.createElement("script"); s.src = src; s.dataset.probe = src; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    await skript(new URL("wfpdf/pdf-lib.min.js", document.baseURI).href);
    if (!window.pdfjsLib) { await skript(new URL("vendor/pdfjs/pdf.min.js", document.baseURI).href); window.pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("vendor/pdfjs/pdf.worker.min.js", document.baseURI).href; }
    const W = 1240, H = 1754;
    let trenn = window.__trennBild;
    if (!trenn) {
      const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(await (await fetch(new URL("trennblatt-familienakte.pdf", document.baseURI))).arrayBuffer()) }).promise;
      const s = await pdf.getPage(1); const vp = s.getViewport({ scale: W / s.getViewport({ scale: 1 }).width });
      const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
      await s.render({ canvasContext: x, viewport: vp }).promise; trenn = window.__trennBild = c;
    }
    const doc = await window.PDFLib.PDFDocument.create();
    for (const s of seiten) {
      const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
      x.fillStyle = "#fbfbf8"; x.fillRect(0, 0, W, H);
      if (s.trennblatt) { x.save(); if (kopfueber) { x.translate(W, H); x.rotate(Math.PI); } x.translate(W / 2, H / 2); x.rotate(0.006); x.drawImage(trenn, -W / 2, -H / 2); x.restore(); }
      else if (s.zeilen) { x.save(); x.translate(W / 2, H / 2); x.rotate(-0.004); x.translate(-W / 2, -H / 2); x.fillStyle = "#1c1c1c"; for (const z of s.zeilen) { x.font = `${z.gr && z.gr > 1.9 ? "bold " : ""}${Math.round((z.gr || 1.6) / 100 * W)}px Arial`; x.fillText(z.text, z.x / 100 * W, z.y / 100 * H + 20); } x.restore(); }
      const jpg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.82));
      const bild = await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
      doc.addPage([595.28, 841.89]).drawImage(bild, { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
  }, { seiten, kopfueber });
}
const datei = (name, b64) => ({ name, mimeType: "application/pdf", buffer: Buffer.from(b64, "base64") });

/** Text (pdf.js) aller Teile und des Originals aus dem Eingang (IndexedDB) */
const texteImEingang = (page) => page.evaluate(async () => {
  const laden = (src) => new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL(src, document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
  if (!window.pdfjsLib) { await laden("vendor/pdfjs/pdf.min.js"); await laden("vendor/pdfjs/pdf.worker.min.js"); window.pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("vendor/pdfjs/pdf.worker.min.js", document.baseURI).href; }
  const pdfjs = window.pdfjsLib;
  const eintraege = await new Promise((ok, nein) => { const r = indexedDB.open("FamilienakteStapel1"); r.onerror = () => nein(r.error); r.onsuccess = () => { const db = r.result; const t = db.transaction("eingang-dateien"); const a = t.objectStore("eingang-dateien").getAll(); t.oncomplete = () => { db.close(); ok(a.result); }; }; });
  const out = [];
  for (const e of eintraege) {
    const f = e.file; if (!(f instanceof Blob)) continue;
    let text = "";
    if (pdfjs?.getDocument) { const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise; for (let i = 1; i <= doc.numPages; i++) text += (await (await doc.getPage(i)).getTextContent()).items.map((x) => x.str).join(" ") + "\n"; }
    out.push({ name: f.name, text: text.trim().slice(0, 300), pdfjs: !!pdfjs?.getDocument });
  }
  return out;
});

async function lauf(aus) {
  const ctx = await browser.newContext(DESKTOP); const page = await ctx.newPage(); page.setDefaultTimeout(60000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  if (aus) await page.evaluate(() => { window.__teilTextschichtAus = true; });
  const st = stapel([0, 1], { mitTrennblatt: true });
  await footer(page, "Eingang");
  await page.locator(".central-intake input[type=file]").first().setInputFiles([datei("Scan Textschicht.pdf", await scanPdf(page, st.seiten))]);
  await page.waitForFunction(() => [...document.querySelectorAll(".intake-queue-item")].some((e) => /Scan Textschicht/.test(e.textContent) && !/Analyse läuft/.test(e.textContent)), null, { timeout: 120000 });
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  await page.locator("[data-stapel-eingang]").last().check();
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector('[data-stapel-briefe="2"]', { timeout: 300000 });
  await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
  await page.waitForSelector('[data-stapel-pruefen="Einordnen"]');
  await page.click("[data-stapel-schliessen]");
  await page.locator(".intake-queue-item", { hasText: "in 2 Briefe aufgeteilt" }).waitFor({ timeout: 30000 });
  const t = await texteImEingang(page);
  await ctx.close();
  return { t, errors };
}

try {
  await step("Neue Teile aus einem gescannten Stapel: pdf.js findet Text im Teil (unsichtbare Textschicht); das Original bleibt ohne Text", async () => {
    const { t } = await lauf(false);
    const teile = t.filter((x) => /Brief \d von 2/.test(x.name)), orig = t.find((x) => x.name === "Scan Textschicht.pdf");
    return soll(t.every((x) => x.pdfjs) && teile.length === 2 && teile.every((x) => /[A-Za-zÄÖÜäöü]{4,}/.test(x.text)) && orig && !orig.text, { t }) && teile.map((x) => `${x.name}: „${x.text.slice(0, 40)}…“`).join(" | ");
  });
  await step("Gegenprobe: Textschicht aus → pdf.js findet im Teil keinen Text", async () => {
    const { t } = await lauf(true);
    const teile = t.filter((x) => /Brief \d von 2/.test(x.name));
    return soll(teile.length === 2 && teile.every((x) => !x.text), { t }) && "kein Text in den Teilen";
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Textschicht 2.28.122 (Teile durchsuchbar, Original unverändert)"));
