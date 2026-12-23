// Stapel-Labor (Bausitzung N, 09.12.2026): eigene Prüf-Seite stapel-labor/ mit DEMSELBEN Kern wie „Stapel prüfen“ der Akte.
// Erfundene Stapel aus tests/ui/_stapel-briefe.mjs (Sitzung L) als PDF mit Textebene, mit und ohne Trennblatt (public/trennblatt-familienakte.pdf).
// Prüft: Seiten/Schnitte/Briefe, An-/Abwählen, „Stimmt nicht“ im Bericht, getrennte PDFs, Link in den Einstellungen, Offline, Rahmen (Tablet 2000×1125, Handy).
// Gegenprobe: Labor = Kern-Anschluss der Akte (gleiche Schnitte wie die Wahrheit der Probe-Stapel); ein abgewählter Schnitt muss rot werden.
// Aufruf: node tests/ui/stapel-labor.test.mjs   (LABOR_GEGENPROBE=1: rechnet den Vergleich absichtlich mit falscher Erwartung → muss rot sein)
import { startApp, launchBrowser, wartenBis, DESKTOP, HANDY, ready, check, step, summary, collectErrors, footer } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { STAPEL, stapel } from "./_stapel-briefe.mjs";
import path from "node:path";

const TABLET = { viewport: { width: 2000, height: 1125 }, deviceScaleFactor: 1, locale: "de-DE" };
const GEGEN = process.env.LABOR_GEGENPROBE === "1";
const app = await startApp();
const browser = await launchBrowser();
const labor = new URL("apps/stapel-labor/index.html", app.base).href;

// Probe-Stapel: drei ohne, zwei mit Trennblatt (einmal mit leeren Rückseiten).
const FAELLE = [
  { ...stapel(STAPEL[0]), datei: "Probe-A drei einseitige.pdf" },
  { ...stapel(STAPEL[1]), datei: "Probe-B Seite x von n.pdf" },
  { ...stapel(STAPEL[5]), datei: "Probe-C ein Brief allein.pdf" },
  { ...stapel(STAPEL[3], { mitTrennblatt: true }), datei: "Probe-D mit Trennblatt.pdf" },
  { ...stapel(STAPEL[0], { mitTrennblatt: true, leereRueckseiten: true }), datei: "Probe-E Trennblatt und Rückseiten.pdf" },
];

/** Baut im Browser mit pdf-lib der Akte ein PDF je Fall (Textebene; Trennblatt = Seite aus dem Trennblatt-PDF der Akte). */
async function pdfsBauen(page, faelle = FAELLE) {
  return page.evaluate(async (faelle) => {
    await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = "wfpdf/pdf-lib.min.js"; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const tb = await PDFDocument.load(await (await fetch("trennblatt-familienakte.pdf")).arrayBuffer());
    const aus = [];
    for (const f of faelle) {
      const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
      for (const s of f.seiten) {
        if (s.trennblatt) { const [p] = await doc.copyPages(tb, [0]); doc.addPage(p); continue; }
        const p = doc.addPage([595, 842]);
        for (const z of s.zeilen || []) {
          const size = Math.max(7, (z.gr || 1.6) * 5.95);
          const text = z.text.replace(/[^ -ÿ€„“–]/g, "-");
          p.drawText(text, { x: (z.x || 12) * 5.95, y: 842 - z.y * 8.42 - size, size, font, color: rgb(0.1, 0.1, 0.1) });
        }
      }
      aus.push({ name: f.datei, bytes: Array.from(await doc.save()) });
    }
    return aus;
  }, faelle.map((f) => ({ datei: f.datei, seiten: f.seiten })));
}

async function allesGelesen(page, n, timeout = 180000) {
  await page.waitForFunction((n) => { const l = window.__stapelLabor?.stapel() || []; return l.length === n && l.every((s) => s.analyse && !s.rechnet || s.fehlerText || s.zustand === "abgebrochen"); }, n, { timeout });
  // Bei mehr als drei Stapeln sind die Stapel zugeklappt (Übersicht oben) – für die Probe alle auf.
  await page.evaluate(() => document.querySelectorAll("details.lb-stapel").forEach((d) => { d.open = true; }));
}
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Bild-PDF wie vom Scanner (keine Textebene → Texterkennung), gleiche Art wie in tests/ui/stapel-trennen.test.mjs (Sitzung L). */
async function scanPdf(page, seiten) {
  return page.evaluate(async (seiten) => {
    const skript = (src) => new Promise((ok, nein) => { if (document.querySelector(`script[data-probe="${src}"]`)) return ok(); const s = document.createElement("script"); s.src = src; s.dataset.probe = src; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    await skript(new URL("wfpdf/pdf-lib.min.js", document.baseURI).href);
    if (!window.pdfjsLib) { await skript(new URL("vendor/pdfjs/pdf.min.js", document.baseURI).href); window.pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("vendor/pdfjs/pdf.worker.min.js", document.baseURI).href; }
    const W = 1240, H = 1754;
    const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(await (await fetch(new URL("trennblatt-familienakte.pdf", document.baseURI))).arrayBuffer()) }).promise;
    const s1 = await pdf.getPage(1); const vp = s1.getViewport({ scale: W / s1.getViewport({ scale: 1 }).width });
    const trenn = document.createElement("canvas"); trenn.width = W; trenn.height = H; const tx = trenn.getContext("2d"); tx.fillStyle = "#fff"; tx.fillRect(0, 0, W, H);
    await s1.render({ canvasContext: tx, viewport: vp }).promise;
    const doc = await window.PDFLib.PDFDocument.create();
    for (const s of seiten) {
      const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
      x.fillStyle = "#fbfbf8"; x.fillRect(0, 0, W, H);
      if (s.trennblatt) x.drawImage(trenn, 0, 0);
      else if (s.zeilen) { x.fillStyle = "#1c1c1c"; for (const z of s.zeilen) { x.font = `${z.gr && z.gr > 1.9 ? "bold " : ""}${Math.round((z.gr || 1.6) / 100 * W)}px Arial`; x.fillText(z.text, z.x / 100 * W, z.y / 100 * H + 20); } }
      const jpg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.82));
      doc.addPage([595.28, 841.89]).drawImage(await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer())), { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    return Array.from(await doc.save());
  }, seiten);
}
/** Akten-Ablauf „Stapel prüfen“ (Sitzung L): Datei wählen → Trennen → Schnitte und weggelassene Seiten ablesen (Selektoren von L). */
async function inDerAkte(page, d, base) {
  await page.goto(base, { waitUntil: "networkidle" }); await ready(page);
  await footer(page, "Eingang"); await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen"))); await page.waitForSelector('[data-stapel-pruefen="Wählen"]');
  await page.setInputFiles("[data-stapel-datei]", [d]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-art]", { timeout: 600000 });
  return page.evaluate(() => ({
    schnitte: [...document.querySelectorAll("[data-schnitt]")].filter((b) => b.dataset.schnittArt !== "aus").map((b) => Number(b.dataset.schnitt)).sort((a, b) => a - b),
    arten: [...document.querySelectorAll("[data-schnitt]")].filter((b) => b.dataset.schnittArt !== "aus").sort((a, b) => a.dataset.schnitt - b.dataset.schnitt).map((b) => b.dataset.schnittArt),
    weg: [...document.querySelectorAll("[data-stapel-weg]")].map((e) => Number(e.closest("[data-stapel-seite]").dataset.stapelSeite)).sort((a, b) => a - b),
  }));
}

try {
  const ctx = await browser.newContext({ ...DESKTOP, acceptDownloads: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000);
  const errors = collectErrors(page);

  await step("Link „Stapel-Labor (Test)“ in Einstellungen › Über die App öffnet das Labor", async () => {
    await page.addInitScript(windowStub);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await footer(page, "Einstellungen");
    const link = page.locator("[data-stapel-labor-link]");
    check(await link.count() === 1 && (await link.textContent()).trim() === "Stapel-Labor (Test)", "genau ein Link mit dem Wortlaut");
    await link.click();
    await page.locator("[data-stapel-labor] h1").waitFor();
    check(new URL(page.url()).pathname.endsWith("/apps/stapel-labor/index.html"), "Adresse …/apps/stapel-labor/index.html", page.url());
    check(await page.locator("[data-labor-trennblatt]").getAttribute("href") === "trennblatt-familienakte.pdf", "Trennblatt-Knopf zeigt auf dasselbe Blatt wie die Akte");
    const tb = await page.evaluate(async () => (await fetch(document.querySelector("[data-labor-trennblatt]").href)).headers.get("content-type"));
    check(/pdf/.test(tb || ""), "Trennblatt lädt (PDF der Akte)", tb);
  });

  const dateien = (await pdfsBauen(page)).map((d) => ({ name: d.name, mimeType: "application/pdf", buffer: Buffer.from(d.bytes) }));

  let bericht;
  await step("Fünf erfundene Stapel auf einmal wählen → Seiten, Schnitte, Briefe", async () => {
    const t0 = Date.now();
    await page.locator("[data-labor-dateien]").setInputFiles(dateien);
    await allesGelesen(page, FAELLE.length);
    bericht = await page.evaluate(() => window.__stapelLabor.bericht());
    console.log(`   (gelesen in ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    check(bericht.stapel.every((s) => !s.fehler), "keiner mit Fehler", JSON.stringify(bericht.stapel.map((s) => s.fehler).filter(Boolean)));
    check(await page.locator("[data-labor-stapel] section[data-leser-seite]").count() === FAELLE.reduce((n, f) => n + f.seiten.length, 0), "jede Seite im PDF-Leser der Akte");
  });

  await step("Gegenprobe: Schnitte und weggelassene Seiten = Wahrheit der Probe-Stapel (derselbe Kern wie „Stapel prüfen“)", async () => {
    FAELLE.forEach((f, k) => {
      const s = bericht.stapel[k];
      const schnitte = s.schnitte.filter((x) => x.aktiv).map((x) => x.vorSeite - 1);
      const weg = s.wegGelassen.map((x) => x - 1);
      // Seit #345 lässt der Kern ALLE leeren Seiten und Trennblätter weg (wegVorschlagen), nicht nur die neben dem Trennblatt.
      const wegSoll = f.seiten.flatMap((x, i) => x.leer || x.trennblatt ? [i] : []);
      const soll = { schnitte: GEGEN ? [...f.wahr.schnitte, 99] : f.wahr.schnitte, weg: wegSoll };
      check(gleich(schnitte, soll.schnitte) && gleich(weg, soll.weg), `${f.datei}: Schnitte vor ${schnitte.map((x) => x + 1).join(",") || "–"}, weg ${weg.map((x) => x + 1).join(",") || "–"}`, `soll ${JSON.stringify(soll)}`);
      check(s.briefe.length === f.wahr.schnitte.length + 1, `${f.datei}: ${s.briefe.length} Briefe`);
    });
    const mitTb = bericht.stapel.filter((s) => s.trennblaetter.length);
    check(mitTb.length === 2 && mitTb.every((s) => s.schnitte.every((x) => x.kern === "sicher")), "mit Trennblatt: alle Schnitte „sicher“");
    check(bericht.stapel.slice(0, 2).every((s) => s.schnitte.every((x) => x.kern === "vorschlag" && x.grund.length)), "ohne Trennblatt: „Vorschlag“ mit Grund");
  });

  await step("Je Brief ein Vorschlag (Datum, Absender, Titel, Bereich, Termine mit Textstelle)", async () => {
    const briefe = bericht.stapel.flatMap((s) => s.briefe);
    check(briefe.every((b) => b.vorschlag && b.vorschlag.titel && b.vorschlag.bereich), "jeder Brief hat Titel und Bereich", String(briefe.length));
    check(briefe.filter((b) => b.vorschlag?.datum).length >= briefe.length - 1, "Datum fast überall erkannt", briefe.map((b) => b.vorschlag?.datum).join(","));
    const termine = briefe.flatMap((b) => b.vorschlag?.termine || []);
    check(termine.length > 0 && termine.every((t) => t.datum && t.textstelle), "Termine mit Datum und Textstelle", JSON.stringify(termine.slice(0, 2)));
    const erster = page.locator("[data-labor-stapel-nr='1'] [data-labor-teil='1']");
    await erster.locator("summary").click();
    check(await erster.locator("[data-labor-feld='absender']").count() === 1 && await erster.locator("[data-labor-feld='datum']").count() === 1, "Felder sichtbar");
  });

  await step("Schnitt abwählen → ein Brief weniger, Bericht sagt „abgewählt“; „Schnitte wie vom Kern“ stellt zurück", async () => {
    const sec = page.locator("[data-labor-stapel-nr='1']");
    const vorher = await sec.locator("[data-labor-teil]").count();
    await sec.locator("[data-labor-schnitt]").first().click();
    await page.waitForFunction(() => !window.__stapelLabor.stapel()[0].rechnet);
    const b = await page.evaluate(() => window.__stapelLabor.bericht().stapel[0]);
    check(await sec.locator("[data-labor-teil]").count() === vorher - 1 && b.schnitte.some((x) => x.geaendert === "abgewählt"), `Briefe ${vorher} → ${vorher - 1}`);
    await sec.locator("[data-labor-fuge][data-art='aus']").first().waitFor();
    // eine Stelle ohne Schnitt von Hand setzen (Stapel C: ein Brief allein, aber hier keine zweite Seite → Stapel B)
    const secB = page.locator("[data-labor-stapel-nr='2']");
    const ohne = secB.locator("[data-labor-fuge][data-art='aus'] [data-labor-schnitt]").first();
    await ohne.click();
    await page.waitForFunction(() => !window.__stapelLabor.stapel()[1].rechnet);
    const b2 = await page.evaluate(() => window.__stapelLabor.bericht().stapel[1]);
    check(b2.schnitte.some((x) => x.geaendert === "von Hand gesetzt"), "von Hand gesetzter Schnitt steht im Bericht");
    await sec.locator("[data-labor-zuruecksetzen]").click();
    await page.waitForFunction(() => !window.__stapelLabor.stapel()[0].rechnet);
    check(await sec.locator("[data-labor-teil]").count() === vorher, "zurück wie vom Kern");
  });

  await step("„Stimmt nicht“ an Schnitt und Feld mit Notiz → im Bericht (Text und JSON)", async () => {
    const sec = page.locator("[data-labor-stapel-nr='1']");
    await sec.locator("[data-labor-schnitt-fehler]").first().click();
    await sec.locator("[data-labor-schnitt-notiz]").first().fill("Brief geht hier eigentlich weiter (erfunden)");
    const teil = sec.locator("[data-labor-teil='2']");
    if (!(await teil.getAttribute("open") !== null)) await teil.locator("summary").click();
    await teil.locator("[data-labor-feld-fehler='absender']").click();
    await teil.locator("[data-labor-feld-notiz='absender']").fill("Absender wäre Beispiel BKK");
    const text = await page.locator("[data-labor-bericht-vorschau]").textContent();
    check(/STIMMT NICHT: Brief geht hier eigentlich weiter/.test(text) && /STIMMT NICHT: absender – Absender wäre Beispiel BKK/.test(text), "Text-Bericht nennt beide Fehler mit Notiz");
    const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("[data-labor-bericht-json]").click()]);
    const json = JSON.parse(await (await import("node:fs/promises")).readFile(await dl.path(), "utf8"));
    check(/^Stapel-Labor-Bericht-.*\.json$/.test(dl.suggestedFilename()) && json.stapel[0].schnitte.some((x) => typeof x.stimmtNicht === "string") && json.stapel[0].briefe[1].stimmtNicht.absender, "JSON-Bericht zum Herunterladen, mit „Stimmt nicht“");
    check(json.stapel.every((s) => typeof s.zeitMs.lesen === "number") && !JSON.stringify(json).includes("Sehr geehrte"), "Zeiten drin, kein Brieftext drin");
  });

  await step("Getrennte PDFs herunterladen (Seitenzahl je Brief stimmt)", async () => {
    const sec = page.locator("[data-labor-stapel-nr='4']");
    const teil = sec.locator("[data-labor-teil='2']");
    await teil.locator("summary").click();
    const [dl] = await Promise.all([page.waitForEvent("download"), teil.locator("[data-labor-laden]").click()]);
    const bytes = await (await import("node:fs/promises")).readFile(await dl.path());
    const seiten = await page.evaluate(async (b) => (await window.PDFLib.PDFDocument.load(new Uint8Array(b))).getPageCount(), Array.from(bytes));
    const soll = (await page.evaluate(() => window.__stapelLabor.bericht().stapel[3].briefe[1].seiten)).length;
    check(dl.suggestedFilename() === "Probe-D mit Trennblatt - Brief 2 von 3.pdf" && seiten === soll, `${dl.suggestedFilename()}: ${seiten} Seiten`);
  });

  await step("Rahmen: nichts über den Rand (Desktop, Tablet 2000×1125, Handy 390 und 320)", async () => {
    for (const [name, vp] of [["Desktop", DESKTOP.viewport], ["Tablet 2000×1125", TABLET.viewport], ["Handy 390", HANDY.viewport], ["Handy 320", { width: 320, height: 700 }]]) {
      await page.setViewportSize(vp);
      await page.evaluate(() => document.querySelectorAll("details[data-labor-teil]").forEach((d) => { d.open = true; }));
      await page.waitForTimeout(200);
      const funde = await page.evaluate(() => {
        const out = [];
        if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`Seite schiebt seitlich (${document.documentElement.scrollWidth} > ${innerWidth})`);
        for (const el of document.querySelectorAll("#labor *")) {
          if (!el.childNodes.length || el.closest("[hidden]") || el.tagName === "PRE") continue;
          const r = el.getBoundingClientRect(); if (!r.width) continue;
          const karte = el.closest(".lb-karte, .lb-kopf"); if (!karte || karte === el) continue;
          const k = karte.getBoundingClientRect();
          if (r.right > k.right + 1 || r.left < k.left - 1) out.push(`${el.tagName}.${el.className}: „${(el.textContent || "").trim().slice(0, 30)}“`);
          if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX === "visible" && el.clientWidth) out.push(`${el.tagName}.${el.className} läuft über: „${(el.textContent || "").trim().slice(0, 30)}“`);
        }
        return [...new Set(out)];
      });
      check(!funde.length, `${name}: keine Funde`, funde.slice(0, 5).join(" | "));
      if (vp.width === 2000 || vp.width === 390) await page.screenshot({ path: `/tmp/stapel-labor-${vp.width}.png`, fullPage: false });
    }
    await page.setViewportSize(DESKTOP.viewport);
  });

  await step("Offline: eigener Service Worker, Seite lädt ohne Netz", async () => {
    await page.goto(labor, { waitUntil: "networkidle" });
    await wartenBis(page, async () => Boolean((await navigator.serviceWorker.getRegistration(location.href))?.active), null, { timeout: 30000 }).catch(() => undefined);
    const scope = await page.evaluate(async () => (await navigator.serviceWorker.getRegistration(location.href))?.scope || "");
    check(scope.endsWith("/apps/stapel-labor/"), "eigener Service Worker für apps/stapel-labor/", scope);
    const manifest = await page.evaluate(async () => (await (await fetch(document.querySelector("link[rel=manifest]").href)).json()).name);
    check(manifest === "Stapel-Labor (Test)", "eigenes Manifest", manifest);
    await page.reload({ waitUntil: "networkidle" });
    await ctx.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("[data-stapel-labor] h1").waitFor({ timeout: 15000 });
    check(true, "Labor öffnet offline");
    await ctx.setOffline(false);
  });

  const echteFehler = errors.filter((e) => !/Failed to load resource|net::ERR_INTERNET_DISCONNECTED/.test(e));
  check(!echteFehler.length, "keine Konsolenfehler", echteFehler.slice(0, 3).join(" | "));

  await step("Gegenprobe Labor = Akte: dieselben erfundenen Stapel (Text-PDF und Scan) durch „Stapel prüfen“ der Akte und durchs Labor", async () => {
    const akte = await (await browser.newContext(DESKTOP)).newPage(); akte.setDefaultTimeout(60000);
    await akte.goto(app.base, { waitUntil: "networkidle" }); await ready(akte);
    const scans = [
      { name: "Scan-F ohne Trennblatt.pdf", st: stapel(STAPEL[2]) },
      { name: "Scan-G mit Trennblatt.pdf", st: stapel(STAPEL[4], { mitTrennblatt: true }) },
    ];
    const proben = [dateien[0], dateien[3]];
    for (const sc of scans) proben.push({ name: sc.name, mimeType: "application/pdf", buffer: Buffer.from(await scanPdf(akte, sc.st.seiten)) });
    const lab = await (await browser.newContext(DESKTOP)).newPage(); lab.setDefaultTimeout(60000);
    await lab.goto(labor, { waitUntil: "networkidle" });
    await lab.locator("[data-labor-dateien]").setInputFiles(proben);
    await allesGelesen(lab, proben.length);
    const lb = await lab.evaluate(() => window.__stapelLabor.bericht());
    for (let k = 0; k < proben.length; k++) {
      const a = await inDerAkte(akte, proben[k], app.base);
      const s = lb.stapel[k];
      const l = { schnitte: s.schnitte.filter((x) => x.aktiv).map((x) => x.vorSeite - 1), arten: s.schnitte.filter((x) => x.aktiv).map((x) => x.kern), weg: s.wegGelassen.map((x) => x - 1) };
      if (GEGEN) l.schnitte = [...l.schnitte, 99];
      check(gleich(a, l), `${proben[k].name}: Akte = Labor (Schnitte vor ${a.schnitte.map((x) => x + 1).join(",") || "–"}, ${a.arten.join(",") || "–"}, weg ${a.weg.map((x) => x + 1).join(",") || "–"}; gelesen ${s.gelesen})`, `Akte ${JSON.stringify(a)} · Labor ${JSON.stringify(l)}`);
    }
    await akte.context().close(); await lab.context().close();
  });

  await step("Masse (Pflicht): Ordner mit 32 PDFs + Stapel mit 102 und 161 Seiten – alle Seiten, Zeit je 100 Seiten, „nur unsichere“, „Alle bestätigen“", async () => {
    const { mkdtempSync, writeFileSync, mkdirSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const p = await (await browser.newContext({ ...DESKTOP, acceptDownloads: true })).newPage(); p.setDefaultTimeout(60000);
    await p.goto(labor, { waitUntil: "networkidle" });
    const folge = []; for (let r = 0; r < 6; r++) for (let i = 0; i < 10; i++) folge.push(i);
    const gross = [{ ...stapel(folge), datei: "Gross-102 ohne Trennblatt.pdf" }, { ...stapel(folge, { mitTrennblatt: true }), datei: "Gross-161 mit Trennblatt.pdf" }];
    const klein = Array.from({ length: 32 }, (_, k) => ({ ...stapel([k % 10]), datei: `Einzel-${String(k + 1).padStart(2, "0")}.pdf` }));
    const ordner = mkdtempSync(path.join(tmpdir(), "labor-ordner-")); const unter = path.join(ordner, "Posteingang"); mkdirSync(unter);
    for (const d of await pdfsBauen(p, klein)) writeFileSync(path.join(unter, d.name), Buffer.from(d.bytes));
    writeFileSync(path.join(unter, "notiz.txt"), "keine PDF");
    const t0 = Date.now();
    await p.locator("[data-labor-ordner]").setInputFiles(unter);
    await p.locator("[data-labor-dateien]").setInputFiles((await pdfsBauen(p, gross)).map((d) => ({ name: d.name, mimeType: "application/pdf", buffer: Buffer.from(d.bytes) })));
    await p.locator("[data-labor-lauf]").waitFor();
    await allesGelesen(p, 34, 600000);
    const b = await p.evaluate(() => window.__stapelLabor.bericht());
    console.log(`   (34 Dateien, ${b.gesamt.seiten} Seiten in ${((Date.now() - t0) / 1000).toFixed(1)} s; ${b.gesamt.msJe100Seiten} ms je 100 Seiten)`);
    check(b.gesamt.dateien === 34 && b.gesamt.gelesen === 34, "Ordner (nur PDFs) + zwei große: 34 Dateien gelesen", JSON.stringify(b.gesamt));
    const g = b.stapel.filter((s) => s.datei.startsWith("Gross-"));
    check(g.length === 2 && g[0].seiten === 102 && g[1].seiten === 161, "alle Seiten gelesen (102 und 161, keine Grenze)", g.map((s) => s.seiten).join(","));
    gross.forEach((f, k) => {
      const s = b.stapel.find((x) => x.datei === f.datei);
      const schn = s.schnitte.filter((x) => x.aktiv).map((x) => x.vorSeite - 1), weg = s.wegGelassen.map((x) => x - 1);
      check(gleich(schn, f.wahr.schnitte) && gleich(weg, f.wahr.weg), `${f.datei}: ${schn.length} Schnitte = Wahrheit (${f.wahr.schnitte.length}), ${s.briefe.length} Briefe`, `fehlt ${f.wahr.schnitte.filter((x) => !schn.includes(x)).map((x) => x + 1).join(",")} · zu viel ${schn.filter((x) => !f.wahr.schnitte.includes(x)).map((x) => x + 1).join(",")}`);
      check(typeof s.zeitMs.je100Seiten === "number", `${f.datei}: Zeit je 100 Seiten im Bericht (${s.zeitMs.je100Seiten} ms)`); void k;
    });
    check(b.stapel.some((s) => s.datei.startsWith("Posteingang/Einzel-01")), "Ordner-Dateien mit Pfad, sortiert", b.stapel[0].datei);
    const zeit = await p.locator("[data-labor-lauf-zeit]").textContent();
    check(!(await p.locator("[data-labor-abbrechen]").isVisible()), "„Abbrechen“ nur während des Lesens sichtbar");
    check(/je 100 Seiten/.test(zeit) && /34 von 34 Dateien fertig/.test(await p.locator("[data-labor-lauf-text]").textContent()), "Fortschritt fertig, Laufzeit je 100 Seiten sichtbar", zeit);
    const alle = await p.locator("[data-labor-zeile]").count();
    await p.locator("[data-labor-nur-unsichere]").check();
    const nurU = await p.locator("[data-labor-zeile]").count();
    const unsichereImBericht = b.stapel.filter((s) => s.unsicher).length;
    check(alle === 34 && nurU === unsichereImBericht && nurU < 34 && nurU > 0, `„nur unsichere“: ${nurU} von ${alle} (Trennblatt-Stapel und Einzelbriefe sind sicher)`);
    await p.locator("[data-labor-alle-bestaetigen]").click();
    const b2 = await p.evaluate(() => window.__stapelLabor.bericht());
    check(b2.gesamt.bestaetigt === nurU && b2.stapel.filter((s) => s.bestaetigt).every((s) => s.unsicher), "„Alle bestätigen“ bestätigt nur die angezeigten (unsicheren)", JSON.stringify(b2.gesamt));
    await p.locator("[data-labor-nur-unsichere]").uncheck();
    await p.locator("[data-labor-alle-bestaetigen]").click();
    check((await p.evaluate(() => window.__stapelLabor.bericht().gesamt.bestaetigt)) === 34, "ohne Filter: alle 34 bestätigt");
    // Rahmen mit vielen Zeilen
    for (const vp of [TABLET.viewport, { width: 320, height: 700 }]) {
      await p.setViewportSize(vp);
      const ueber = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll("[data-labor-uebersicht] *, [data-labor-lauf] *")].some((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX === "visible" && el.clientWidth));
      check(!ueber, `Übersicht und Fortschritt bei ${vp.width}px ohne Überlauf`);
    }
    // Abbrechen: neuer Durchgang, sofort abbrechen → Rest bleibt ungelesen und steht so im Bericht
    await p.setViewportSize(DESKTOP.viewport);
    const neue = (await pdfsBauen(p, Array.from({ length: 6 }, (_, k) => ({ ...gross[1], datei: `Abbruch-${k + 1}.pdf` })))).map((d) => ({ name: d.name, mimeType: "application/pdf", buffer: Buffer.from(d.bytes) }));
    await p.locator("[data-labor-dateien]").setInputFiles(neue);
    await p.waitForFunction(() => window.__stapelLabor.stapel().some((s) => s.zustand === "liest"));
    await p.locator("[data-labor-abbrechen]").click();
    await p.waitForFunction(() => !window.__stapelLabor.stapel().some((s) => s.zustand === "wartet" || s.zustand === "liest"), null, { timeout: 120000 });
    const b3 = await p.evaluate(() => window.__stapelLabor.bericht());
    check(b3.gesamt.abgebrochen >= 4 && /abgebrochen/.test(await p.locator("[data-labor-lauf-text]").textContent()), `Abbrechen: ${b3.gesamt.abgebrochen} von 6 neuen nicht gelesen (die gerade laufende Datei liest zu Ende), im Bericht vermerkt`);
    await p.context().close();
  });

  await step("Handy: Labor öffnen, Stapel wählen, Briefe sichtbar", async () => {
    const h = await (await browser.newContext({ ...HANDY })).newPage();
    await h.goto(labor, { waitUntil: "networkidle" });
    await h.locator("[data-labor-dateien]").setInputFiles(dateien.slice(3, 4));
    await allesGelesen(h, 1);
    check(await h.locator("[data-labor-teil]").count() === 3, "drei Briefe am Handy");
    await h.screenshot({ path: "/tmp/stapel-labor-handy.png", fullPage: true });
  });
} finally {
  await browser.close(); await app.stop();
}
process.exit(summary("Stapel-Labor"));
