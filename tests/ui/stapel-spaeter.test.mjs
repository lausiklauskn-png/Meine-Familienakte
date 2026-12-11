// 2.28.115 Block D (Klaus 10.12.2026): „Später weitermachen“ in jedem Schritt, „Angefangene Stapel“ oben im Eingang – auch nach einem
// Neustart (Neuladen der Seite) –, Weitermachen dort, wo man aufgehört hat (von Hand entfernter Schnitt, Titel, „Stimmt“); Ablage
// „Nur lesbare Kopien“ (nicht in die Akte, Briefe im Eingang erledigt); „Verwerfen“ löscht nur den Stand. Erfundene Briefe.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { directoryPickerStub } from "./_stubs.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
async function textPdf(page, seiten) {
  return page.evaluate(async (seiten) => {
    if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const { PDFDocument, StandardFonts } = window.PDFLib;
    const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
    const tb = await PDFDocument.load(new Uint8Array(await (await fetch(new URL("trennblatt-familienakte.pdf", document.baseURI))).arrayBuffer()));
    for (const s of seiten) {
      if (s.trennblatt) { const [p] = await doc.copyPages(tb, [0]); doc.addPage(p); continue; }
      const p = doc.addPage([595.28, 841.89]);
      for (const z of s.zeilen || []) { const gr = Math.round((z.gr || 1.6) / 100 * 595.28 * 0.75); p.drawText(z.text, { x: z.x / 100 * 595.28, y: 841.89 * (1 - z.y / 100) - gr, size: gr, font }); }
    }
    const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
  }, seiten);
}
const karte = (page) => page.locator("[data-angefangene-stapel]");
const zumEingang = async (page) => { await footer(page, "Eingang"); };
const einordnenFertig = (page, n) => page.waitForFunction((n) => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length === n && ![...document.querySelectorAll("[data-stapel-termine]")].some((e) => e.dataset.stapelTermine === "liest"), n, { timeout: 300000 });

try {
  const ctx = await browser.newContext(DESKTOP); await ctx.addInitScript(directoryPickerStub);
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await zumEingang(page);
  const pdf = Buffer.from(await textPdf(page, stapel([0, 1, 4], {}).seiten), "base64");

  await step("Trennen: einen Schnitt von Hand entfernen (3 → 2 Briefe), „Später weitermachen“ schließt; Karte „Angefangene Stapel“ zeigt „2 Trennen“", async () => {
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Post Montag.pdf", mimeType: "application/pdf", buffer: pdf }]);
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-briefe="3"]', { timeout: 300000 });
    await page.locator('[data-schnitt]:not([data-schnitt-art="aus"])').first().click();
    await page.waitForSelector('[data-stapel-briefe="2"]');
    await page.click("[data-stapel-spaeter]"); await page.locator("[data-stapel-pruefen]").waitFor({ state: "detached" });
    await karte(page).waitFor();
    const t = await karte(page).innerText();
    return soll(/Post Montag/.test(t) && /2 Trennen/.test(t), t) && t.replace(/\s+/g, " ");
  });
  await step("Neustart (Seite neu geladen): Karte noch da; „Weitermachen“ → Trennen mit 2 Briefen (der entfernte Schnitt bleibt weg)", async () => {
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await zumEingang(page);
    await karte(page).waitFor();
    await page.click("[data-angefangen-weiter]");
    await page.waitForSelector('[data-stapel-pruefen="Trennen"]');
    await page.waitForSelector("[data-stapel-briefe]", { timeout: 300000 });
    const n = await page.locator("[data-stapel-briefe]").getAttribute("data-stapel-briefe");
    return soll(n === "2", { n }) && `${n} Briefe`;
  });
  let titel = "";
  await step("Einordnen: Titel ändern, Brief 1 „Stimmt“, „Später weitermachen“ → „3 Einordnen · 2 Briefe, 1 bestätigt“", async () => {
    await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]'); await einordnenFertig(page, 2);
    titel = "Stromabrechnung von Hand"; await page.locator('[data-stapel-karte="1"] [data-feld=titel]').fill(titel);
    await page.click('[data-brief-stimmt="1"]');
    await page.click("[data-stapel-spaeter]"); await page.locator("[data-stapel-pruefen]").waitFor({ state: "detached" });
    const t = await karte(page).innerText();
    return soll(/3 Einordnen · 2 Briefe, 1 bestätigt/.test(t), t) && t.replace(/\s+/g, " ");
  });
  await step("Neustart mit dem Stand in der alten Form (Fassung 1, wie 2.28.115 ihn gemerkt hat), „Weitermachen“ → Einordnen mit Titel, „Stimmt“ und Vorschaubild wie verlassen", async () => {
    // Stapel-Werkzeug als Paket: der gemerkte Stand hat jetzt Fassung 2. Hier wird er in die Form von 2.28.115 zurückgeschrieben
    // (Kennungen und Karten oben) – die Fassungs-Weiche muss ihn ohne Verlust öffnen (Gegenprobe ohne Weiche: run-stapel-trennen-tests).
    const alt = await page.evaluate(() => new Promise((ok, nein) => { const r = indexedDB.open("FamilienakteStapelStand1"); r.onerror = nein; r.onsuccess = () => {
      const t = r.result.transaction("stand", "readwrite"), f = t.objectStore("stand"), g = f.getAll();
      g.onsuccess = () => { const n = []; for (const s of g.result) { const { fassung, briefe, einordnen, ...rest } = s; void fassung; f.put({ ...rest, ids: briefe, karten: einordnen?.karten || {}, sicherIds: einordnen?.sicher || [], ablage: einordnen?.ablage }); n.push(briefe.length); } t.oncomplete = () => ok(n); };
    }; }));
    soll(alt.length === 1 && alt[0] === 2, { alt });
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await zumEingang(page); await karte(page).waitFor();
    await page.click("[data-angefangen-weiter]");
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]'); await einordnenFertig(page, 2);
    const t = await page.locator('[data-stapel-karte="1"] [data-feld=titel]').inputValue();
    const stimmt = await page.locator('[data-brief-stimmt="1"]').getAttribute("aria-pressed");
    const mini = await page.locator('[data-stapel-mini="1"] img').count();
    return soll(t === titel && stimmt === "true" && mini === 1, { t, stimmt, mini }) && `„${t}“, Stimmt, Vorschau`;
  });
  await step("„Nur lesbare Kopien“: 2 Kopien im Ordner, nichts in der Akte, Briefe im Eingang erledigt, Karte weg", async () => {
    await page.click('[data-brief-stimmt="2"]');
    await page.check("[data-stapel-ablage-kopien]");
    await page.evaluate(() => { window.__naechsterOrdner = "Scans"; });
    await page.click("[data-stapel-kopie-ordner]"); await page.waitForSelector("[data-stapel-kopie-ordnername]");
    const knopf = await page.locator("[data-stapel-ablegen]").innerText();
    await page.click("[data-stapel-ablegen]");
    await page.waitForSelector("[data-stapel-ergebnis]", { timeout: 300000 });
    const e = await page.locator("[data-stapel-ergebnis]").innerText(); const zurAkte = await page.locator("[data-stapel-zum-dokument]").count();
    const dateien = await page.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("Scans"); const n = []; for await (const [name] of d.entries()) n.push(name); return n; });
    await page.click("[data-stapel-fertig]");
    const karteWeg = await karte(page).count() === 0;
    const offen = await page.locator(".intake-queue-item:not(.erledigt) [data-stapel-teil]").count();
    return soll(/Kopien speichern \(2\)/.test(knopf) && /2 lesbare Kopien gespeichert – nicht in die Akte/.test(e) && zurAkte === 0 && dateien.length === 2 && karteWeg && offen === 0, { knopf, e, zurAkte, dateien, karteWeg, offen }) && dateien.join(" · ");
  });
  await step("„Verwerfen“ löscht nur den gemerkten Stand – die Briefe bleiben im Eingang", async () => {
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Post Dienstag.pdf", mimeType: "application/pdf", buffer: pdf }]);
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-briefe="3"]', { timeout: 300000 });
    await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]'); await einordnenFertig(page, 3);
    await page.click("[data-stapel-spaeter]"); await page.locator("[data-stapel-pruefen]").waitFor({ state: "detached" });
    await karte(page).waitFor();
    const vorher = await page.locator(".intake-queue-item:not(.erledigt) [data-stapel-teil]").count();
    await page.click("[data-angefangen-verwerfen]"); await karte(page).waitFor({ state: "detached" });
    const nachher = await page.locator(".intake-queue-item:not(.erledigt) [data-stapel-teil]").count();
    return soll(vorher === 3 && nachher === 3, { vorher, nachher }) && "Stand weg, 3 Briefe bleiben";
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel: Später weitermachen"));
