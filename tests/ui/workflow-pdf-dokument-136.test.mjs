// 2.28.136 Stufe 2 (HS5 22.12.2026): Dokumentansicht aus Workflow PDF Pro im eingebetteten Workflow PDF – schwebende Werkzeugleiste, schmaler Kopf,
// Markieren/Radieren/Notiz/Filter, Seiten ordnen, Zusammenführen – und was davon in die Akte zurückkommt.
//   node tests/ui/workflow-pdf-dokument-136.test.mjs    → grün
//   GEGEN=1 …                                            → Stand davor (ohne die Bausteine der Dokumentansicht) – ROT
import path from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, check, summary, collectErrors, ROOT } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { karteZuId } from "./_bibliothek.mjs";
import { echteFehler, felderSetzen, werkzeug } from "./_wfpdf.mjs";
const GEGEN = process.env.GEGEN === "1", FOTO = process.env.FOTO === "1" && path.join(ROOT, "docs/vorschau/2.28.136");
if (FOTO) mkdirSync(FOTO, { recursive: true });
// Erfundener Vertrag, drei Seiten mit Textebene
function pdf() {
  const seite = (n) => [`Musterstadtwerke (erfunden) - Vertrag, Blatt ${n}`, "Zwischen Erika Probe und den Musterstadtwerken wird vereinbart:", `Punkt ${n}: Die Lieferung beginnt am 01.02.2027.`, "Alle Angaben sind frei erfunden."].map((t, i) => `BT /F1 14 Tf 60 ${760 - i * 40} Td (${t}) Tj ET`).join("\n");
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [4 0 R 6 0 R 8 0 R] /Count 3 >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  for (let n = 1; n <= 3; n++) { const s = seite(n); objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${3 + n * 2} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`, `<< /Length ${s.length} >>\nstream\n${s}\nendstream`); }
  let out = "%PDF-1.4\n"; const off = []; objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; }); const x = out.length;
  return Buffer.from(`${out}xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`, "latin1");
}
const LZ = path.join(ROOT, "tests/testdateien/.laufzeit"); mkdirSync(LZ, { recursive: true });
const NAME = "Vertrag_Musterstadtwerke.pdf", DATEI = path.join(LZ, NAME); writeFileSync(DATEI, pdf());
const app = await startApp(), browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" }); await ctx.addInitScript(windowStub);
  const page = await ctx.newPage(), errors = collectErrors(page), ZEIT = GEGEN ? 2500 : 10000; page.setDefaultTimeout(15000);
  if (GEGEN) await page.route(/wfpdf-pro\/(native-|pro-)/, (r) => r.fulfill({ contentType: /css$/.test(r.request().url()) ? "text/css" : "text/javascript", body: "" }));
  const finde = `async (d, f) => { for await (const [n, h] of d.entries()) { if (h.kind === "file" && f(n)) return h.getFile(); if (h.kind === "directory") { const r = await finde(h, f); if (r) return r; } } return null; }`;
  const register = () => page.evaluate(`(async () => { const finde = ${finde}; return JSON.parse(await (await finde(await navigator.storage.getDirectory(), (n) => n === "Familienakte_Register.json")).text()); })()`);
  const start = async () => { await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); };
  await start(); await footer(page, "Eingang");
  await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([DATEI]);
  await page.locator(".intake-queue-item", { hasText: "Musterstadtwerke" }).first().locator("button", { hasText: "Zuordnung prüfen" }).click();
  await page.locator(".intake-modal button[type=submit]").click(); await page.locator(".intake-modal").waitFor({ state: "detached" });
  const original = (await register()).documents.find((d) => d.originalName === NAME);
  const klon = () => page.frames().find((f) => f.url().includes("/apps/workflow-pdf/"));
  const oeffnen = async (wahl) => {
    await (await karteZuId(page, "Musterstadtwerke", original.id)).locator("[data-wfpdf-oeffnen]").click();
    if (wahl) await page.locator(`[data-dialog-wahl="${wahl}"]`).click();
    await page.locator("[data-wfpdf-zurueck]:not([disabled])").waitFor(); const r = klon(); await r.locator("#sc-ed.on").waitFor();
    await r.waitForFunction(() => document.querySelector("#seiten canvas")?.width > 100); page.setDefaultTimeout(ZEIT); return r;
  };
  // Über eine Textzeile ziehen (Anteile der Seite in Prozent), wie mit Stift oder Maus
  // Nach jedem Strich zeichnet der Kern die Seite neu – dazwischen hat sie kurz keine Fläche; auf sie warten statt ins Leere greifen.
  const blatt = async (r) => { for (let i = 0; i < 100; i++) { const b = await r.locator('#seiten > .seite[data-i="0"]').boundingBox().catch(() => null); if (b && b.height > 50) return b; await page.waitForTimeout(100); } throw new Error("Seite 1 wird nicht gezeichnet"); };
  // CI-Fund (unter Last): der nächste Strich begann, während der vorige noch gespeichert und die Seite neu gezeichnet wurde, und landete auf einer anderen Zeile.
  // Darum erst, wenn die Marken ruhen und das Blatt zweimal hintereinander an derselben Stelle steht.
  const ruhig = async (r) => { await r.evaluate(() => window.WPPDokument.marker.ruhe()); let a = await blatt(r); for (let i = 0; i < 60; i++) { await page.waitForTimeout(80); const b = await blatt(r); if (Math.abs(b.y - a.y) < 0.5 && Math.abs(b.height - a.height) < 0.5 && Math.abs(b.x - a.x) < 0.5) return b; a = b; } return a; };
  const ziehen = async (r, y, x0 = 12, x1 = 60) => { const b = await ruhig(r); await page.mouse.move(b.x + b.width * x0 / 100, b.y + b.height * y / 100); await page.mouse.down(); await page.mouse.move(b.x + b.width * x1 / 100, b.y + b.height * y / 100, { steps: 5 }); await page.mouse.up(); };
  const zeile = (n) => (842 - (760 - n * 40) - 5) / 842 * 100;
  const marken = (r) => r.evaluate(() => window.WPPDokument.marker.ruhe().then(() => window.WPPDokument.marker.neu()).then(() => window.WPPDokument.marker.marken.map((m) => ({ art: m.art, farbe: m.farbe, seite: m.seite, notiz: m.notiz }))));
  const blaetter = (r) => r.evaluate(async () => { const o = []; for (let i = 1; i <= window.__wfpdf.S.pdf.numPages; i++) { const t = await (await window.__wfpdf.S.pdf.getPage(i)).getTextContent(); o.push(/Blatt (\d)/.exec(t.items.map((x) => x.str).join(" "))?.[1]); } return o.join(""); });
  const foto = async (name, groessen = [[1280, 800], [360, 740]]) => { if (!FOTO) return; await page.waitForTimeout(1200); for (const [w, h] of groessen) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(700); await page.screenshot({ path: `${FOTO}/${name}-${w}.png` }); } await page.setViewportSize(DESKTOP.viewport); await page.waitForTimeout(500); };
  let r = await oeffnen();

  await step("Leiste: Text ändern · Markieren · Ausfüllen · Seiten · Ausgabe; kein Knopf ohne Wirkung (OCR, KI, Weiterleiten), keiner aus dem Raum heraus", async () => {
    await r.locator("#wppWzLeiste").waitFor(); await werkzeug(r, "ausgabe");
    const s = await r.evaluate(() => { const da = (w) => [...document.querySelectorAll(w)].some((e) => e.offsetWidth > 0); return { gruppen: [...document.querySelectorAll("[data-gruppe]")].filter((e) => e.offsetWidth && e.closest("#wppWzLeiste")).map((e) => e.dataset.gruppe).join(), weg: ["[data-dok-zurueck]", "[data-dok-pfad-bib]", "[data-dok-teilen]", "[data-copilot-platz]", "#wppUnter [data-werkzeug=weiterleiten]", "#wppUnter [data-werkzeug=teilen]"].filter(da), speichern: document.querySelector("[data-dok-speichern]").title }; });
    await r.locator('[data-gruppe="ausgabe"]').first().click(); await foto("dokument");
    return soll(s.gruppen === "textaendern,markieren,ausfuellen,seiten,ausgabe" && !s.weg.length && s.speichern === "In Akte zurückspeichern", s);
  });
  for (const [w, h, stufe] of [[1280, 800, 100], [360, 740, 100], [360, 740, 150], [2000, 1125, 100]]) await step(`Maße ${w} px${stufe > 100 ? ` bei A··A ${stufe} %` : ""}: Kopf schmal, Knöpfe 24–32 px, nichts ragt hinaus, die Leiste verdeckt keine Seite`, async () => {
    await page.setViewportSize({ width: w, height: h }); await page.evaluate((s) => { document.documentElement.dataset.proSchrift = String(s); }, stufe); await page.waitForTimeout(700);
    const m = await r.evaluate(() => { const b = (e) => e.getBoundingClientRect(), l = b(document.querySelector("#wppWzLeiste")), sicht = [...document.querySelectorAll(".wpp-dok-kopf button, .kopf button, #wppWzLeiste button")].filter((e) => e.offsetWidth);
      const f = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16, seite = b(document.querySelector("#seiten > .seite")), fl = b(document.querySelector("#edFlaeche"));
      return { f, kopf: b(document.querySelector(".kopf")).height, dok: b(document.querySelector(".wpp-dok-kopf")).height / f, breit: document.documentElement.scrollWidth - innerWidth, leer: Math.round(innerHeight - b(document.querySelector("#sc-ed")).bottom), klein: sicht.filter((e) => b(e).height < 24 || b(e).width < 24).map((e) => e.title || e.textContent), hoch: sicht.filter((e) => !e.closest("#wppWzLeiste") && b(e).height / f > 36).length,
        raus: sicht.filter((e) => b(e).left < -1 || b(e).right > innerWidth + 1).map((e) => e.title || e.textContent), verdeckt: Math.min(seite.right, fl.right) > l.left + 1 }; });
    if (stufe === 100 && w === 2000 && FOTO) await page.screenshot({ path: `${FOTO}/dokument-2000.png` });
    if (stufe === 150 && FOTO) await page.screenshot({ path: `${FOTO}/dokument-360-schrift150.png` });
    await page.evaluate(() => { document.documentElement.dataset.proSchrift = "100"; }); await page.setViewportSize(DESKTOP.viewport); await page.waitForTimeout(500);
    return soll(m.f === stufe / 100 && m.kopf <= 38 && m.dok <= 58 && m.breit <= 0 && Math.abs(m.leer) <= 1 && !m.klein.length && !m.hoch && !m.raus.length && !m.verdeckt, m);
  });
  await step("markieren, unterstreichen, Notiz: stehen als Anmerkung in der PDF", async () => {
    await werkzeug(r, "markieren"); await ziehen(r, zeile(1)); await r.locator('#wppUnter [data-farbe="Grün"]').click(); await ziehen(r, zeile(2));
    await r.locator("#wppUnter [data-unterstreichen]").click(); await ziehen(r, zeile(0));
    await r.locator('#wppUnter [data-werkzeug="notiz"]').click(); const b = await ruhig(r); await page.mouse.click(b.x + b.width * 0.3, b.y + b.height * zeile(3) / 100);
    await r.locator("[data-pm-notiz]").fill("Beginn klären"); await r.locator("[data-pm-zu]").click(); const m = await marken(r); await foto("markieren");
    return soll(m.length === 4 && m.filter((x) => x.art === "Highlight").map((x) => x.farbe).sort().join() === "Gelb,Grün" && m.some((x) => x.art === "Underline") && m.some((x) => x.art === "Text" && x.notiz === "Beginn klären"), m);
  });
  await step("Filter zählt je Farbe; Radieren nimmt eine weg, „Rückgängig“ (Strg+Z) bringt sie wieder", async () => {
    await r.locator('#wppUnter [data-werkzeug="filter"]').click(); const n = await r.locator('[data-filter-kat="Gelb"] [data-filter-n]').innerText(); await foto("filter"); await r.locator("[data-filter-zu]").click();
    await r.locator('#wppUnter [data-werkzeug="radieren"]').click(); await r.locator('.pm-marke[data-farbe="Gelb"][data-art="Highlight"]').first().click(); const weg = (await marken(r)).length;
    await r.locator("#edFlaeche").evaluate((e) => { e.tabIndex = -1; e.focus(); }); await page.keyboard.press("Control+z"); await page.waitForTimeout(400); const da = (await marken(r)).length;
    return soll(n === "(1)" && weg === 3 && da === 4, { n, weg, da });
  });
  await step("Markiertes überlebt Neuladen (Entwurf)", async () => {
    await page.waitForTimeout(800); page.setDefaultTimeout(15000); await start(); r = await oeffnen("weiter"); return (await marken(r)).length === 4;
  });
  await step("Seiten ordnen: ziehen, löschen, „Fertig“ – das eingetragene Feld zieht mit", async () => {
    await felderSetzen(r); await r.locator('[data-t="text"]').click(); await r.locator('#seiten > .seite[data-i="0"] .lage').first().click({ position: { x: 180, y: 420 } });
    await r.waitForFunction(() => document.activeElement?.id === "eigLabel"); await r.locator("#eigLabel").fill("Probe"); await r.locator("#eigWert").fill("ZIEHT_MIT");
    await r.locator('[data-gruppe="seiten"]').first().click(); await r.locator("[data-seite-karte]").nth(2).waitFor(); await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(500);
    const zwei = await r.evaluate(() => { const k = [...document.querySelectorAll("[data-seite-karte]")].map((e) => e.getBoundingClientRect().top); return k[0] === k[1]; }); await page.setViewportSize(DESKTOP.viewport); await page.waitForTimeout(500); await foto("seiten"); soll(zwei, "am Handy nur eine Seite je Reihe");
    const a = await r.locator("[data-seite-karte]").nth(0).boundingBox(), z = await r.locator("[data-seite-karte]").nth(1).boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height * 0.4); await page.mouse.down(); await page.mouse.move(z.x + z.width * 0.5, z.y + z.height * 0.4, { steps: 6 }); await page.mouse.move(z.x + z.width * 0.85, z.y + z.height * 0.4, { steps: 3 }); await page.mouse.up();
    await r.locator("[data-seite-karte]").nth(2).locator("[data-seite-weg]").click(); await r.locator("[data-seiten-ok]").click(); await r.locator("#wppSeiten").waitFor({ state: "detached" });
    const f = await r.evaluate(() => window.__wfpdf.S.doc.fields.map((x) => [x.page, x.value]));
    return soll(await blaetter(r) === "21" && f.length === 1 && f[0][0] === 1 && f[0][1] === "ZIEHT_MIT", { b: await blaetter(r), f });
  });
  await step("Strich und sofort „In Akte zurückspeichern“ (Symbol im Kopf): alles steht in der Unterlage der Akte", async () => {
    page.setDefaultTimeout(15000); await werkzeug(r, "markieren"); await r.locator('#wppUnter [data-farbe="Rosa"]').click(); await ziehen(r, zeile(2)); await r.locator("[data-dok-speichern]").click();
    await page.locator("[data-wfpdf-rahmen]").waitFor({ state: "detached", timeout: 30000 }); const d = (await register()).documents.filter((x) => x.originalName === NAME);
    soll(d.length === 1 && d[0].id === original.id && d[0].checksum !== original.checksum, "Unterlage nicht aktualisiert");
    r = await oeffnen(); const m = await marken(r), text = await r.evaluate(async () => (await Promise.all([1, 2].map(async (i) => (await (await window.__wfpdf.S.pdf.getPage(i)).getTextContent()).items.map((t) => t.str).join("")))).join("|"));
    return soll(await blaetter(r) === "21" && m.length === 5 && m.filter((x) => x.farbe === "Rosa" && x.seite === 0).length === 1 && m.filter((x) => x.seite === 1).length === 4 && /ZIEHT_MIT/.test(text), { m, text });
  });
  for (const [w, h] of [[740, 360], [360, 420]]) await step(`Niedriges Fenster ${w}×${h} (Handy quer, Tastatur offen): Griff und „Einklappen“ mindestens 24 px breit und ganz in der Leiste, jeder selbst antippbar`, async () => {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(700);
    const m = await r.evaluate(() => { const l = document.querySelector("#wppWzLeiste").getBoundingClientRect(), k = (sel) => { const e = document.querySelector(sel), b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return { breit: Math.round(b.width * 10) / 10, raus: Math.round(Math.max(l.left - b.left, b.right - l.right, 0) * 10) / 10, selbst: !!t && e.contains(t) }; }; return { niedrig: document.documentElement.classList.contains("wpp-niedrig"), griff: k("#wppWzLeiste .wpp-leiste-griff"), klapp: k("#wppWzLeiste .wpp-leiste-klapp") }; });
    await page.setViewportSize(DESKTOP.viewport); await page.waitForTimeout(500);
    return soll(m.niedrig && [m.griff, m.klapp].every((x) => x.breit >= 24 && x.raus <= 0.5 && x.selbst), m);
  });
  await step("Leiste verschieben: links angeheftet, bleibt nach Neuladen; Seite rückt zur Seite", async () => {
    const g = await r.locator("[data-leiste-griff]").boundingBox(), f = await page.locator("[data-wfpdf-rahmen]").boundingBox(); await page.mouse.move(g.x + 10, g.y + 10); await page.mouse.down(); await page.mouse.move(f.x + 120, g.y + 120, { steps: 6 }); await page.mouse.up();
    await page.waitForTimeout(400); soll(await r.locator("#wppWzLeiste.links").count(), "nicht links"); await start(); r = await oeffnen(); await page.waitForTimeout(400);
    return soll(await r.evaluate(() => document.querySelector("#wppWzLeiste.links") && document.querySelector("#seiten > .seite").getBoundingClientRect().left >= document.querySelector("#wppWzLeiste").getBoundingClientRect().right - 1), "Seite unter der Leiste");
  });
  await step("eigene Seite „Workflow PDF“ (ohne Bindung): Zusammenführen legt ein neues Dokument an, das Original bleibt; „Teilen“ heißt „In die Akte“", async () => {
    page.setDefaultTimeout(15000); await start(); await footer(page, "Workflow PDF"); await page.locator('[data-wfpdf-bereit="1"]').waitFor(); r = klon();
    await r.locator("#inDatei").setInputFiles([DATEI]); await r.waitForFunction(() => window.__wfpdf.S.docs.length === 1); await r.evaluate(() => window.__wfpdf.S.doc || window.__wfpdf.oeffneDok(window.__wfpdf.S.docs[0].id)); await r.locator("#sc-ed.on").waitFor(); page.setDefaultTimeout(ZEIT);
    await r.locator('[data-gruppe="seiten"]').first().click(); await r.locator('#wppSeiten [data-werkzeug="zusammen"]').click(); await r.locator('[data-zf-seite-dazu="0"]').click(); await r.locator('[data-zf-seite-dazu="2"]').click(); await foto("zusammen");
    for (const [w, h] of [[360, 740], [1280, 800]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500); const b = await page.evaluate(() => { window.scrollTo(0, 9999); /* CI-Fund: war etwas unter dem Rahmen, schob ein Sprung im Rahmen die ganze Seite hoch */ const k = document.querySelector("[data-wfpdf-rahmen]").getBoundingClientRect(); return { unten: innerHeight - k.bottom, hoch: k.height }; }); soll(b.unten >= 0 && b.unten <= 24 && b.hoch >= 420, { w, ...b }); }
    const teilen = await r.locator("[data-dok-teilen]").getAttribute("title"); await r.locator("[data-zf-los]").click(); await r.locator("[data-zf-ergebnis]").waitFor(); await r.locator("[data-zf-oeffnen]").click(); await r.waitForFunction(() => window.__wfpdf.S.doc?.pages.length === 2 && window.__wfpdf.S.pdf?.numPages === 2 && document.querySelector("#seiten canvas")?.width > 100);
    const n = await r.evaluate(async () => (await window.WFP.DB.all("docs")).map((d) => d.pages.length).sort().join());
    return soll(await blaetter(r) === "13" && n === "2,3" && teilen === "In die Akte", { n, teilen });
  });
  const echt = echteFehler(errors); check(!echt.length, "keine Seitenfehler", echt.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Workflow PDF: Dokumentansicht"));
