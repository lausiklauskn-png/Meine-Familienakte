// Paket 119 Punkt 9 (HS2 14.12.2026): „Im Hintergrund vorbereiten“ im Modus „organizer“ – die Teile landen in der Organizer-Liste
// (Anschluss `uebergeben`), nicht im Eingang; Fortschritt als EINE Zeile (B7), am Ende dieselbe Zeile als Meldung mit „Im Organizer ansehen“.
// Probe-Seite mit fremdem Anschluss (tests/ui/_stapel-organizer.tsx ?hg=1): erfundener Stapel mit 3 Briefen → 3 Teile übergeben, 0 neu im
// Eingang der Akte (dieselbe Herkunft, IndexedDB FamilienakteStapel1). Gegenprobe: ohne Hintergrund-Anschluss kein Knopf.
// In der Akte: fertige Zeile ohne Balken, Link öffnet den Datei-Organizer (auch aus einem Rahmen per postMessage). Fotos 1280 und 360.
import { build } from "esbuild";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { startApp, launchBrowser, DESKTOP, ROOT, ready, step, soll, summary, collectErrors, fail } from "./_harness.mjs";

const app = await startApp();
const ziel = path.join(ROOT, "dist/apps/stapel-probe");
mkdirSync(ziel, { recursive: true });
await build({ entryPoints: [path.join(ROOT, "tests/ui/_stapel-organizer.tsx")], bundle: true, format: "esm", outfile: path.join(ziel, "probe.js"), jsx: "automatic", loader: { ".css": "css" }, logLevel: "error", define: { "process.env.NODE_ENV": '"production"' } });
const css = readdirSync(path.join(ROOT, "dist/assets")).filter((f) => /^index-.*\.css$/.test(f)).map((f) => `<link rel="stylesheet" href="../../assets/${f}">`).join("");
writeFileSync(path.join(ziel, "index.html"), `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${css}<link rel="stylesheet" href="probe.css"><title>Stapel-Probe</title></head><body><div id="probe"></div><script type="module" src="probe.js"></script></body></html>`);
const probe = (q = "") => new URL(`apps/stapel-probe/index.html${q}`, app.base).href;
const browser = await launchBrowser();
const BILDER = path.join(ROOT, "docs/vorschau/paket-119"); mkdirSync(BILDER, { recursive: true });

const dreiBriefe = (page) => page.evaluate(async () => {
  if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = "../../wfpdf/pdf-lib.min.js"; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
  const { PDFDocument, StandardFonts } = window.PDFLib; const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const [absender, anrede, betreff] of [["Erfundene Stadtwerke", "Sehr geehrte Frau Probe,", "Ihre Jahresabrechnung"], ["Erfundene Versicherung AG", "Sehr geehrter Herr Probe,", "Ihr Vertrag Nr. 4711"], ["Erfundenes Amt Musterstadt", "Sehr geehrte Familie Probe,", "Ihr Antrag vom 01.11.2026"]]) {
    const p = doc.addPage([595, 842]);
    [absender, "Familie Probe", "Musterweg 3", "12345 Musterstadt", "Musterstadt, 03.11.2026", `Betreff: ${betreff}`, anrede, "erfundener Inhalt zum Pruefen.", "Mit freundlichen Grüßen", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "Seite 1 von 1"]
      .forEach((t, i) => p.drawText(t, { x: 60, y: 780 - i * 26, size: 12, font }));
  }
  return Array.from(await doc.save());
});
const eingangZahl = (page) => page.evaluate(() => new Promise((ok) => {
  const r = indexedDB.open("FamilienakteStapel1");
  r.onupgradeneeded = () => { r.transaction.abort(); ok(0); };
  r.onerror = () => ok(0);
  r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains("eingang")) { db.close(); return ok(0); } const q = db.transaction("eingang").objectStore("eingang").count(); q.onsuccess = () => { db.close(); ok(q.result); }; q.onerror = () => { db.close(); ok(0); }; };
}));

try {
  // ---- Probe-Seite, Modus organizer mit Hintergrund ----
  const page = await (await browser.newContext({ ...DESKTOP, viewport: { width: 1280, height: 800 } })).newPage(); page.setDefaultTimeout(60000);
  const errors = collectErrors(page);
  await page.goto(probe("?hg=1"), { waitUntil: "networkidle" });
  await page.waitForSelector("[data-stapel-datei]", { state: "attached" });
  const vorher = await eingangZahl(page);
  await step("2.28.121 (DO über HS3): im Organizer ist „▶ Alles automatisch verarbeiten (1)“ der Hauptknopf (rechts), „Weiter (1)“ Nebenknopf", async () => {
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Drei Briefe.pdf", mimeType: "application/pdf", buffer: Buffer.from(await dreiBriefe(page)) }]);
    const r = await page.evaluate(() => { const hg = document.querySelector("[data-stapel-hintergrund]"), w = document.querySelector('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
      const lang = hg?.querySelector(".stapel-lang")?.textContent || "";
      return { lang, haupt: hg?.classList.contains("knopf-haupt") && hg.classList.contains("primary"), weiterNeben: w?.classList.contains("secondary") && !w.classList.contains("knopf-haupt"), rechts: !!(hg && w && (w.compareDocumentPosition(hg) & Node.DOCUMENT_POSITION_FOLLOWING)) }; });
    soll(r.lang === "▶ Alles automatisch verarbeiten (1)" && r.haupt && r.weiterNeben && r.rechts, r);
    return `„${r.lang}“ Hauptknopf, „Weiter“ Nebenknopf`;
  });
  await step("Im Hintergrund: Stapel mit 3 Briefen → Fenster zu, 3 Teile in der Organizer-Liste, 0 neu im Eingang", async () => {
    await page.click("[data-stapel-hintergrund]");
    await page.waitForFunction(() => document.body.dataset.zu === "1");
    await page.waitForFunction(() => window.__vorgaenge.some((m) => m.fertig), null, { timeout: 120000 });
    const r = await page.evaluate(() => ({ teile: window.__uebergeben.reduce((n, u) => n + u.teile.length, 0), aufgeteilt: window.__uebergeben.map((u) => u.aufgeteilt), letzte: window.__vorgaenge.at(-1), zeilen: [...new Set(window.__vorgaenge.map((m) => m.id))].length, balken: window.__vorgaenge.filter((m) => !m.fertig).every((m) => m.gesamt === 1) }));
    const nachher = await eingangZahl(page);
    soll(r.teile === 3 && r.aufgeteilt.join() === "true" && r.letzte.text === "✓ 3 Teile in der Liste" && r.letzte.link?.ziel === "organizer" && r.zeilen === 1 && r.balken && nachher === vorher, { ...r, vorher, nachher });
    return `${r.teile} Teile übergeben · Zeile „${r.letzte.text}“ + „${r.letzte.link.text}“ · Eingang ${vorher} → ${nachher}`;
  });
  await step("Gegenprobe: ohne Hintergrund-Anschluss (alter Stand im Organizer) gibt es den Knopf nicht", async () => {
    await page.goto(probe(), { waitUntil: "networkidle" }); await page.waitForSelector("[data-stapel-datei]", { state: "attached" });
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Drei Briefe.pdf", mimeType: "application/pdf", buffer: Buffer.from(await dreiBriefe(page)) }]);
    return soll(await page.locator("[data-stapel-hintergrund]").count() === 0, "Knopf da") && "kein „Im Hintergrund vorbereiten“";
  });
  await step("Probe-Seite: keine Fehler in der Konsole", async () => soll(!errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)).length, errors.join(" | ")));

  // ---- Akte: fertige Zeile mit Link ----
  for (const [name, ctx] of [["1280", { ...DESKTOP, viewport: { width: 1280, height: 800 } }], ["360", { ...DESKTOP, viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }]]) {
    const p = await (await browser.newContext(ctx)).newPage(); p.setDefaultTimeout(30000);
    const fehler = collectErrors(p);
    await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p);
    await step(`${name}: Akte zeigt die fertige Zeile aus einem Rahmen ohne Balken, „Im Organizer ansehen“ öffnet den Datei-Organizer`, async () => {
      await p.evaluate(() => { postMessage({ typ: "fa-vorgang", id: "stapel-hintergrund", name: "Stapel prüfen", n: 1, gesamt: 1, text: "Stapel 1 von 1" }, location.origin); });
      await p.waitForSelector("[data-hintergrund-vorgang='rahmen:stapel-hintergrund'][role=progressbar], [data-hintergrund-vorgang='rahmen:stapel-hintergrund'] [role=progressbar]");
      await p.evaluate(() => { postMessage({ typ: "fa-vorgang", id: "stapel-hintergrund", name: "Stapel prüfen", fertig: true, text: "✓ 3 Teile in der Liste", link: { text: "Im Organizer ansehen", ziel: "organizer" } }, location.origin); });
      await p.waitForSelector("[data-hintergrund-fertig]");
      const zeilen = await p.locator("[data-hintergrund-vorgang]").count();
      const balken = await p.locator("[data-hintergrund-zeilen] [role=progressbar]").count();
      const rand = await p.locator("[data-hintergrund-fertig]").evaluate((el) => { const r = el.getBoundingClientRect(); return r.right <= window.innerWidth + 0.5 && el.scrollWidth <= el.clientWidth + 1; });
      await p.screenshot({ path: path.join(BILDER, `hintergrund-fertig-${name}.png`) });
      await p.click("[data-hintergrund-link='organizer']");
      await p.waitForSelector("[data-organizer-seite]");
      const weg = await p.locator("[data-hintergrund-fertig]").count();
      return soll(zeilen === 1 && balken === 0 && rand && weg === 0, { zeilen, balken, rand, weg }) && "eine Zeile, kein Balken, Link → Organizer, Zeile weg";
    });
    await step(`${name}: × schließt eine fertige Zeile; fremdes Link-Ziel wird nicht angeboten`, async () => {
      await p.click("[data-organizer-zurueck]"); await p.waitForSelector("[data-organizer-seite]", { state: "detached" });
      await p.evaluate(() => window.dispatchEvent(new CustomEvent("familienakte:vorgang", { detail: { id: "x", name: "Probe", fertig: true, text: "fertig", link: { text: "Weg", ziel: "javascript:alert(1)" } } })));
      await p.waitForSelector("[data-hintergrund-fertig]");
      const link = await p.locator("[data-hintergrund-link]").count();
      await p.click("[data-hintergrund-weg]");
      const weg = await p.locator("[data-hintergrund-fertig]").count();
      return soll(link === 0 && weg === 0, { link, weg }) && "kein Link, × schließt";
    });
    await step(`${name}: keine Fehler in der Konsole`, async () => soll(!fehler.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)).length, fehler.join(" | ")));
  }
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel: Hintergrund im Organizer"));
