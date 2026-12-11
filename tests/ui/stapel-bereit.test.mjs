// 2.28.114 (Klaus 10.12.2026, 2.28.112 am Tablet): nach „Im Hintergrund vorbereiten“ (40-Seiten-Stapel) war am Ende „alles weg“ – das Fenster
// stand auf „1 Wählen · Weiter (0)“, der Eingang zeigte nichts. Ursache: war das Werkzeug offen, als der Hintergrund fertig wurde, blieb es bei
// Schritt 1 (das Ergebnis lag ungenutzt im Speicher), die Meldung „n Briefe bereit“ ging nach 8 s weg. Jetzt:
//  A Fenster offen → groß „✓ n Briefe bereit – Jetzt prüfen“, springt zu „2 Trennen“ mit dem fertigen Ergebnis (nichts neu gelesen).
//  B Fenster zu → Leiste oben auf jeder Seite, bleibt bis „Jetzt prüfen“ (Gegenprobe: nach dem Öffnen weg); Android: Mitteilung in der Leiste.
//  C Android/Windows-App: „Ordner wählen …“ = echte Ordnerwahl (nicht die Dateiauswahl), alle PDFs des Ordners, Ordner gemerkt.
// Briefe erfunden (tests/ui/_stapel-briefe.mjs), PDFs mit Textschicht.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";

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
const eigen = (seiten, nr) => seiten.map((s) => s.zeilen ? { ...s, zeilen: [...s.zeilen, { text: `Unser Zeichen Bereit-${nr}-${s.zeilen.length}`, y: 92, x: 12, gr: 1.2 }] } : s);
async function werkzeug(page) { if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang"); await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen"))); await page.waitForSelector('[data-stapel-pruefen="Wählen"]'); }
const zu = async (page) => { await page.click("[data-stapel-schliessen]"); await page.waitForSelector("[data-stapel-pruefen]", { state: "detached" }); };
const stapelDatei = async (page, name, nr) => [{ name, mimeType: "application/pdf", buffer: Buffer.from(await textPdf(page, eigen(stapel([3, 7, 1, 9], { mitTrennblatt: true }).seiten, nr)), "base64") }];

try {
  // ---------- A + B im Browser ----------
  const page = await (await browser.newContext(DESKTOP)).newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);

  await step("A: Fenster offen, während der Hintergrund fertig wird → „✓ 4 Briefe bereit – Jetzt prüfen“ statt „1 Wählen · Weiter (0)“", async () => {
    await werkzeug(page);
    await page.setInputFiles("[data-stapel-datei]", await stapelDatei(page, "Post A.pdf", 1));
    await page.click("[data-stapel-hintergrund]");
    await page.waitForSelector("[data-stapel-pruefen]", { state: "detached", timeout: 30000 });
    await werkzeug(page); // Klaus öffnete das Werkzeug wieder, während es noch las
    const frueh = await page.locator("[data-stapel-bereit]").count();
    const banner = page.locator("[data-stapel-bereit]"); await banner.waitFor({ timeout: 300000 });
    const text = (await banner.innerText()).replace(/\s+/g, " ").trim();
    soll(/✓ 4 Briefe bereit/.test(text) && /Jetzt prüfen/.test(text), text);
    soll(frueh === 0 || !(await page.locator("[data-stapel-im-hintergrund]").count()), "Gegenprobe: „bereit“ schon während des Lesens");
    const t0 = Date.now(); await page.click("[data-stapel-jetzt-pruefen]");
    await page.waitForSelector('[data-stapel-schritt="trennen"] [data-stapel-art]', { timeout: 5000 });
    const art = await page.locator("[data-stapel-art]").innerText(); const ms = Date.now() - t0;
    soll(/4 Briefe/.test(art) && ms < 5000, { art, ms });
    await zu(page);
    return `${text} → ${art.replace(/\s+/g, " ")} nach ${ms} ms`;
  });
  await step("B: Fenster zu → Leiste oben „✓ 4 Briefe bereit zum Prüfen“ bleibt (auch nach der 8-s-Meldung), „Jetzt prüfen“ öffnet Schritt 2; danach ist sie weg (Gegenprobe)", async () => {
    await werkzeug(page);
    await page.setInputFiles("[data-stapel-datei]", await stapelDatei(page, "Post B.pdf", 2));
    await page.click("[data-stapel-hintergrund]");
    await page.waitForSelector("[data-stapel-pruefen]", { state: "detached", timeout: 30000 });
    const leiste = page.locator("[data-stapel-bereit-leiste]"); await leiste.waitFor({ timeout: 300000 });
    await page.waitForTimeout(9000); // die Meldung oben geht nach 8 s weg – die Leiste nicht
    await footer(page, "Dokumentenbibliothek"); // andere Seite: Leiste bleibt
    const text = (await leiste.innerText()).replace(/\s+/g, " ").trim();
    soll(/✓ 4 Briefe bereit zum Prüfen/.test(text) && await leiste.isVisible(), text);
    await page.click("[data-stapel-bereit-pruefen]");
    await page.waitForSelector('[data-stapel-schritt="trennen"] [data-stapel-art]', { timeout: 5000 });
    await zu(page);
    soll(await page.locator("[data-stapel-bereit-leiste]").count() === 0, "Gegenprobe: Leiste bleibt nach dem Öffnen stehen");
    return text;
  });
  await step("A/B: keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });

  // ---------- C + Mitteilung in der Android-App (gestellt) ----------
  const ctx = await browser.newContext(DESKTOP);
  await ctx.addInitScript(capacitorStub + "\n" + ordnerStub("android") + `
    window.__arbeit = { fertig: [] };
    window.Capacitor.Plugins.FamilienakteArbeit = { start: async () => ({}), update: async () => ({}), stop: async () => ({}), fertig: async (a) => { window.__arbeit.fertig.push(a); return {}; } };`);
  const p2 = await ctx.newPage(); p2.setDefaultTimeout(120000); const err2 = collectErrors(p2);
  await p2.goto(app.base, { waitUntil: "networkidle" }); await ready(p2);
  let dateiwahl = 0; p2.on("filechooser", () => { dateiwahl++; });
  await step("C: Android „Ordner wählen …“ = echte Ordnerwahl, alle PDFs des Ordners (auch Unterordner), keine Dateiauswahl (Gegenprobe)", async () => {
    // Scan-Ordner auf der „SD-Karte“: zwei Stapel, ein Unterordner mit einem dritten, dazu eine Nicht-PDF
    const pdfs = [await textPdf(p2, eigen(stapel([1]).seiten, 11)), await textPdf(p2, eigen(stapel([2]).seiten, 12)), await textPdf(p2, eigen(stapel([4]).seiten, 13))];
    await p2.evaluate((pdfs) => { const S = window.__ordner; const u = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
      S.naechsterName = "Scans"; S.ordner.add("R|2026"); S.dateien.set("R|Scan 01.pdf", u(pdfs[0])); S.dateien.set("R|Scan 02.pdf", u(pdfs[1])); S.dateien.set("R|2026/Scan 03.pdf", u(pdfs[2])); S.dateien.set("R|liesmich.txt", new TextEncoder().encode("x")); }, pdfs);
    await werkzeug(p2);
    await p2.click("[data-stapel-ordner-waehlen]");
    const hinweis = p2.locator("[data-stapel-hinweis]"); await hinweis.waitFor({ timeout: 30000 });
    const zahl = await p2.locator('[data-stapel-schritt="waehlen"] .stapel-zwischen').last().innerText();
    const titel = await p2.evaluate(() => window.__ordner.gewaehlt.at(-1));
    soll(/Gewählt \(3\)/.test(zahl) && /3 PDFs aus „Scans“/.test(await hinweis.innerText()) && /Ordner/.test(titel || ""), { zahl, hinweis: await hinweis.innerText(), titel });
    soll(dateiwahl === 0, "Gegenprobe: es ging doch die Dateiauswahl auf");
    return `${zahl} · ${await hinweis.innerText()}`;
  });
  await step("C: Ordner gemerkt – „„Scans“ wieder einlesen“ liest ihn ohne neue Wahl", async () => {
    const vorher = await p2.evaluate(() => window.__ordner.gewaehlt.length);
    const wieder = p2.locator("[data-stapel-ordner-wieder]"); await wieder.waitFor({ timeout: 5000 });
    soll(/„Scans“ wieder einlesen/.test(await wieder.innerText()), await wieder.innerText());
    await p2.evaluate(() => window.__ordner.dateien.set("R|Scan 04.pdf", window.__ordner.dateien.get("R|Scan 01.pdf").slice()));
    await wieder.click();
    await p2.locator("[data-stapel-hinweis]", { hasText: "aus „Scans“" }).waitFor({ timeout: 30000 });
    const nachher = await p2.evaluate(() => window.__ordner.gewaehlt.length);
    soll(nachher === vorher && dateiwahl === 0, { vorher, nachher, dateiwahl });
    await zu(p2);
    return "ohne zweite Ordnerwahl";
  });
  await step("B (Android): Fenster zu → Mitteilung „4 Briefe bereit zum Prüfen“ in der Leiste; Fenster offen → keine (Gegenprobe)", async () => {
    await werkzeug(p2);
    await p2.setInputFiles("[data-stapel-datei]", await stapelDatei(p2, "Post C.pdf", 3));
    await p2.click("[data-stapel-hintergrund]");
    await p2.waitForSelector("[data-stapel-pruefen]", { state: "detached", timeout: 30000 });
    await p2.locator("[data-stapel-bereit-leiste]").waitFor({ timeout: 300000 });
    const zu1 = await p2.evaluate(() => window.__arbeit.fertig.slice());
    soll(zu1.length === 1 && /4 Briefe bereit zum Prüfen/.test(zu1[0].titel), zu1);
    await p2.click("[data-stapel-bereit-pruefen]"); await p2.waitForSelector('[data-stapel-schritt="trennen"] [data-stapel-art]', { timeout: 5000 }); await zu(p2);
    // Gegenprobe: Werkzeug offen, während es fertig wird → keine zweite Mitteilung
    await werkzeug(p2);
    await p2.setInputFiles("[data-stapel-datei]", await stapelDatei(p2, "Post D.pdf", 4));
    await p2.click("[data-stapel-hintergrund]");
    await p2.waitForSelector("[data-stapel-pruefen]", { state: "detached", timeout: 30000 });
    await werkzeug(p2); await p2.locator("[data-stapel-bereit]").waitFor({ timeout: 300000 });
    const zu2 = await p2.evaluate(() => window.__arbeit.fertig.length);
    soll(zu2 === 1, `Mitteilung trotz offenem Fenster (${zu2})`);
    return zu1[0].titel;
  });
  await step("C: keine Seitenfehler", async () => { const e = err2.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel bereit und Ordnerwahl"));
