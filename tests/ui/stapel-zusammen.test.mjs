// Zusammenführen-Container des Stapel-Werkzeugs (Block P2) – auf der Probe-Seite mit fremdem Anschluss (tests/ui/_stapel-organizer.tsx).
// Drei erfundene PDFs (A 2 Seiten, B 2 Seiten, C 1 Seite) mit Kennwort je Seite. Ablauf: A2 per Ziehen hinein, A1 per ＋, B ganz hinein,
// B2 nach oben ziehen, A1 löschen → Ergebnis-PDF hat genau „B2, A2, B1“ (pdf.js liest den Text je Seite). B verlässt die Liste (ganz
// verwendet), aus A fällt Seite 2 weg („zusammengeführt“), der Text je Seite wandert mit (Teile beim Übergeben tragen die Kennwörter).
// 1280: Maus; 360: Finger (lange drücken). Gegenproben: ohne Umsortieren alte Reihenfolge; Schließen/Öffnen zeigt denselben Container.
import { build } from "esbuild";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { startApp, launchBrowser, ROOT, check, step, soll, summary, collectErrors } from "./_harness.mjs";

const app = await startApp();
const ziel = path.join(ROOT, "dist/apps/stapel-probe");
mkdirSync(ziel, { recursive: true });
await build({ entryPoints: [path.join(ROOT, "tests/ui/_stapel-organizer.tsx")], bundle: true, format: "esm", outfile: path.join(ziel, "probe.js"), jsx: "automatic", loader: { ".css": "css" }, logLevel: "error", define: { "process.env.NODE_ENV": '"production"' } });
const css = readdirSync(path.join(ROOT, "dist/assets")).filter((f) => /^index-.*\.css$/.test(f)).map((f) => `<link rel="stylesheet" href="../../assets/${f}">`).join("");
writeFileSync(path.join(ziel, "index.html"), `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${css}<link rel="stylesheet" href="probe.css"><title>Stapel-Probe</title></head><body><div id="probe"></div><script type="module" src="probe.js"></script></body></html>`);
const url = new URL("apps/stapel-probe/index.html", app.base).href;
const browser = await launchBrowser();
const BILDER = path.join(ROOT, "docs/vorschau/stapel-zusammen");
mkdirSync(BILDER, { recursive: true });

const PDFS = [["A", 2], ["B", 2], ["C", 1]];
async function pdfsBauen(page) {
  return page.evaluate(async (pdfs) => {
    await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = "../../wfpdf/pdf-lib.min.js"; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const { PDFDocument, StandardFonts } = window.PDFLib; const aus = [];
    for (const [k, n] of pdfs) {
      const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
      for (let i = 1; i <= n; i++) { const p = doc.addPage([595, 842]); p.drawText(`Kennwort ${k}${i} Zitronenfalter`, { x: 60, y: 760, size: 18, font }); p.drawText(`Probebrief ${k}, Seite ${i} von ${n}, erfundener Inhalt zum Pruefen.`, { x: 60, y: 720, size: 12, font }); }
      aus.push({ name: `Probe ${k}.pdf`, bytes: Array.from(await doc.save()) });
    }
    return aus;
  }, PDFS);
}
/** Text je Seite des zusammengeführten PDFs (pdf.js) → Kennwörter */
const ergebnisSeiten = (page) => page.evaluate(async () => {
  const lib = window.pdfjsLib; const d = await lib.getDocument({ data: new Uint8Array(await window.__zfErgebnis.datei.arrayBuffer()) }).promise; const out = [];
  for (let i = 1; i <= d.numPages; i++) { const t = (await (await d.getPage(i)).getTextContent()).items.map((x) => x.str).join(" "); out.push((t.match(/Kennwort (\w\d)/) || [])[1] || "?"); }
  return out;
});
const reihe = (page) => page.$$eval("[data-zf-eintrag]", (l) => l.map((e) => e.getAttribute("data-zf-eintrag").replace(/^d\|Probe (\w)\.pdf\|.*#(\d+)$/, (_m, k, s) => `${k}${Number(s) + 1}`)));
const mitte = async (page, sel, oben = false, rollen = true) => { if (rollen) await page.locator(sel).first().scrollIntoViewIfNeeded(); const b = await page.locator(sel).first().boundingBox(); return { x: b.x + b.width / 2, y: oben ? b.y + 4 : b.y + b.height / 2 }; };
async function mausZiehen(page, von, nach, oben = false) {
  await mitte(page, nach, oben); const a = await mitte(page, von), b = await mitte(page, nach, oben, false); // erst das Ziel sichtbar, dann die Quelle – danach nicht mehr rollen
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x + 12, a.y + 12, { steps: 3 }); await page.mouse.move(b.x, b.y, { steps: 8 }); await page.mouse.up();
}
/** Finger: lange drücken (0,6 s), dann ziehen und loslassen – über Zeiger-Ereignisse wie am Handy */
async function fingerZiehen(page, von, nach, oben = false) {
  await mitte(page, nach, oben); const a = await mitte(page, von), b = await mitte(page, nach, oben, false);
  const ev = (typ, p, ziel) => page.evaluate(({ typ, p, ziel }) => { const e = new PointerEvent(typ, { bubbles: true, cancelable: true, pointerType: "touch", isPrimary: true, pointerId: 7, clientX: p.x, clientY: p.y }); (ziel ? document.elementFromPoint(p.x, p.y) : window).dispatchEvent(e); }, { typ, p, ziel });
  await ev("pointerdown", a, true); await page.waitForTimeout(600);
  for (let i = 1; i <= 6; i++) await ev("pointermove", { x: a.x + (b.x - a.x) * i / 6, y: a.y + (b.y - a.y) * i / 6 }, false);
  await ev("pointerup", b, false);
}
const ueberlauf = (page) => page.evaluate(() => {
  const f = []; if (document.documentElement.scrollWidth > window.innerWidth + 1) f.push("Seite schiebt seitlich");
  // die PDF-Zeile ist am Handy gewollt waagrecht wischbar (overflow-x: auto) – sie selbst muss im Fenster bleiben, ihr Inhalt darf weiterlaufen
  const zeile = document.querySelector(".zf-quellen"); if (zeile) { const r = zeile.getBoundingClientRect(); if (r.right > window.innerWidth + 1 || r.left < -1) f.push("PDF-Zeile über den Rand"); }
  for (const el of document.querySelectorAll(".zf-container button, .zf-container .zf-name, .zf-container b")) { if (el.closest(".zf-quellen") && getComputedStyle(el.closest(".zf-quellen")).overflowX === "auto") continue; const r = el.getBoundingClientRect(); if (r.width && (r.right > window.innerWidth + 1 || r.left < -1)) f.push(`„${el.textContent.trim().slice(0, 20)}“ über den Rand`); }
  for (const el of document.querySelectorAll(".zf-container button")) if (el.scrollWidth > el.clientWidth + 1) f.push(`Knopf „${el.textContent.trim()}“ abgeschnitten`);
  return f;
});

for (const [breite, hoehe, name, finger] of [[1280, 800, "1280", false], [360, 740, "360", true]]) {
  const ctx = await browser.newContext({ viewport: { width: breite, height: hoehe }, deviceScaleFactor: 1, locale: "de-DE", hasTouch: finger });
  const page = await ctx.newPage(); const fehler = collectErrors(page); page.setDefaultTimeout(60000);
  const ziehen = finger ? fingerZiehen : mausZiehen;
  await page.goto(url); await page.waitForSelector("[data-stapel-pruefen]");
  const pdfs = await pdfsBauen(page);
  await page.setInputFiles("[data-stapel-datei]", pdfs.map((p) => ({ name: p.name, mimeType: "application/pdf", buffer: Buffer.from(p.bytes) })));
  await page.click("[data-stapel-schritt=waehlen] [data-stapel-weiter]");
  await page.waitForSelector("[data-stapel-art]");

  await step(`${name}: Container öffnen, Seite A2 ${finger ? "mit dem Finger" : "mit der Maus"} hineinziehen, A1 per ＋`, async () => {
    await page.click("[data-zf-oeffnen]"); await page.waitForSelector("[data-zf-container]");
    await page.locator("[data-zf-seite-griff='1']").scrollIntoViewIfNeeded();
    await ziehen(page, "[data-zf-seite-griff='1']", "[data-zf-container]");
    await page.waitForSelector("[data-zf-eintrag]");
    await page.locator("[data-zf-seite-dazu='0']").click();
    await page.waitForFunction(() => document.querySelectorAll("[data-zf-eintrag]").length === 2, null, { timeout: 15000 });
    const r = await reihe(page); if (finger) await page.screenshot({ path: path.join(BILDER, `schritt1-${name}.png`) }); soll(r.join() === "A2,A1", r); return r.join(" · ");
  });
  await step(`${name}: ganzes PDF B hineinziehen, B2 nach oben ziehen, A1 löschen`, async () => {
    await ziehen(page, "[data-zf-pdf-griff^='d|Probe B']", "[data-zf-los]"); // auf den Fuß des Containers = ans Ende
    await page.waitForFunction(() => document.querySelectorAll("[data-zf-eintrag]").length === 4, null, { timeout: 15000 });
    if (finger) await page.screenshot({ path: path.join(BILDER, `schritt2-${name}.png`) });
    soll((await reihe(page)).join() === "A2,A1,B1,B2", await reihe(page));
    await ziehen(page, "[data-zf-griff='4']", "[data-zf-id]", true);
    await page.waitForFunction(() => document.querySelector("[data-zf-eintrag]")?.getAttribute("data-zf-eintrag").endsWith("#1") && document.querySelector("[data-zf-eintrag]").getAttribute("data-zf-eintrag").includes("Probe B"), null, { timeout: 8000 }).catch(() => undefined);
    soll((await reihe(page)).join() === "B2,A2,A1,B1", await reihe(page));
    await page.click("[data-zf-weg='3']");
    const r = await reihe(page); soll(r.join() === "B2,A2,B1", r);
    const f = await ueberlauf(page); soll(!f.length, f);
    await page.screenshot({ path: path.join(BILDER, `container-${name}.png`) });
    return r.join(" · ");
  });
  await step(`${name}: Gegenprobe Schließen/Öffnen – derselbe Container (auch nach „Später weitermachen“)`, async () => {
    await page.click("[data-zf-schliessen]"); soll(!(await page.$("[data-zf-container]")), "Container noch offen");
    const knopf = await page.textContent("[data-zf-oeffnen]"); soll(/\(3\)/.test(knopf), knopf);
    // Paket 119 Punkt 12: auf GitHub zweimal rot mit „[]“ – gelesen wurde, bevor der Container gezeichnet war (langsamere Maschine).
    await page.click("[data-zf-oeffnen]");
    let r = []; for (let i = 0; i < 50 && r.length < 3; i++) { r = await reihe(page); if (r.length < 3) await page.waitForTimeout(300); }
    soll(r.join() === "B2,A2,B1", r);
    // Werkzeug schließen („Später weitermachen“) und mit dem gemerkten Stand (Fassung 3) wieder öffnen → derselbe Container
    await page.click("[data-stapel-schritt=trennen] [data-stapel-spaeter]");
    const stand = await page.evaluate(() => { const s = window.__gemerkt.at(-1); return { fassung: s.fassung, n: s.zusammen.eintraege.length }; });
    soll(stand.fassung === 3 && stand.n === 3, stand);
    // Der alte Baum bekommt eine Marke – gemessen wird erst am neu gezeichneten Container (sonst liest die Probe den alten).
    await page.evaluate(() => document.querySelectorAll("[data-zf-eintrag]").forEach((e) => e.setAttribute("data-alt", "")));
    await page.evaluate(() => window.__neu(window.__gemerkt.at(-1))); await page.waitForSelector("[data-zf-container]");
    await page.waitForFunction(() => !document.querySelector("[data-zf-eintrag][data-alt]"), null, { timeout: 15000 });
    // CI 15.12.2026 (#384): „[]“ – nach dem Neu-Öffnen zählte die Probe noch den alten Baum, gelesen wurde danach der neue, noch leere.
    // Darum: bis zu 15 s warten, bis drei Einträge DA SIND und gelesen werden können (dieselbe Messung wie unten).
    let r2 = []; for (let i = 0; i < 50 && r2.length < 3; i++) { r2 = await reihe(page); if (r2.length < 3) await page.waitForTimeout(300); }
    soll(r2.join() === "B2,A2,B1", r2);
    await page.waitForSelector("[data-stapel-art]");
    return `${knopf.trim()} → ${r.join(" · ")}; gemerkt (Fassung ${stand.fassung}) und wieder geöffnet → ${r2.join(" · ")}`;
  });
  await step(`${name}: Ansehen einer Seite`, async () => {
    await page.click("[data-zf-ansehen='1']"); await page.waitForSelector("[data-zf-ansicht]");
    const a = await page.getAttribute("[data-zf-ansicht]", "data-zf-ansicht"); await page.click("[data-zf-ansicht-zu]");
    return soll(/Probe B.*#1$/.test(a), a) && a.replace(/\|.*#/, " #");
  });
  await step(`${name}: „Als ein PDF zusammenführen“ → genau B2, A2, B1; B verlässt die Liste, aus A fällt Seite 2 weg`, async () => {
    await page.click("[data-zf-los]"); await page.waitForSelector("[data-zf-ergebnis]");
    const s = await ergebnisSeiten(page); soll(s.join() === "B2,A2,B1", s);
    await page.waitForSelector("[data-stapel-art]");
    const unterzeile = await page.textContent("[data-stapel-schritt=trennen] .stapel-name");
    soll(/Stapel 1 von 3: Probe A\.pdf/.test(unterzeile), unterzeile); // A, C, Zusammengeführt – B ist weg
    const weg = await page.textContent("[data-stapel-seite='1'] [data-stapel-weg]"); soll(/zusammengeführt/.test(weg), weg);
    soll((await page.$$("[data-zf-eintrag]")).length === 0, "Container nach dem Zusammenführen nicht leer");
    return `${s.join(" · ")} · ${unterzeile.trim()} · A2 „${weg.trim()}“`;
  });
  await step(`${name}: Text je Seite wandert mit – Teile beim Übergeben tragen die Kennwörter in Container-Reihenfolge`, async () => {
    await page.evaluate(() => { window.__uebergeben = []; });
    for (let i = 0; i < 3; i++) { await page.waitForSelector("[data-stapel-art]"); await page.click("[data-stapel-schritt=trennen] [data-stapel-weiter]"); if (i < 2) await page.waitForFunction((n) => (document.querySelector("[data-stapel-schritt=trennen] .stapel-name")?.textContent || "").includes(`Stapel ${n} von 3`), i + 2); }
    await page.waitForSelector("[data-stapel-uebergeben]");
    const u = await page.evaluate(() => window.__uebergeben);
    const zus = u.find((x) => /Zusammengeführt/.test(x.quelle)); soll(zus && zus.teile.every((t) => t.text > 0), u);
    return `${u.length} Stapel übergeben, zusammengeführt: ${zus.teile.length} Teil(e), ${zus.teile.map((t) => t.text).join("/")} Zeichen Text`;
  });
  await step(`${name}: Gegenprobe ohne Umsortieren – alte Reihenfolge`, async () => {
    await page.evaluate(() => window.__neu()); await page.waitForSelector("[data-stapel-schritt=waehlen]");
    await page.setInputFiles("[data-stapel-datei]", pdfs.map((p) => ({ name: p.name, mimeType: "application/pdf", buffer: Buffer.from(p.bytes) })));
    await page.click("[data-stapel-schritt=waehlen] [data-stapel-weiter]"); await page.waitForSelector("[data-stapel-art]");
    await page.click("[data-zf-oeffnen]"); await page.click("[data-zf-seite-dazu='1']"); await page.click("[data-zf-seite-dazu='0']");
    await page.click("[data-zf-pdf-dazu^='d|Probe B']"); await page.waitForFunction(() => document.querySelectorAll("[data-zf-eintrag]").length === 4);
    await page.click("[data-zf-weg='2']"); await page.click("[data-zf-los]"); await page.waitForSelector("[data-zf-ergebnis]");
    const s = await ergebnisSeiten(page); soll(s.join() === "A2,B1,B2" && s.join() !== "B2,A2,B1", s); return s.join(" · ");
  });
  check(!fehler.filter((f) => !/favicon|manifest/.test(f)).length, `${name}: keine Fehler in der Konsole`, fehler.join(" | "));
  await ctx.close();
}
await browser.close(); await app.stop();
summary("Stapel-Werkzeug: Zusammenführen-Container");
