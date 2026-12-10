// Stapel-Werkzeug als Paket (stapel-werkzeug/): Modus „organizer“ mit einem FREMDEN Anschluss (Probeprogramm, nichts aus der Akte außer
// dem Paket) – erfundene Stapel aus tests/ui/_stapel-briefe.mjs als PDF mit Textebene.
// Prüft: Schritte „Wählen · Trennen · Übergeben“ (kein Einordnen, keine KI), Trennen mit Trennblatt → fertige Teile mit Text an die App,
// „Weiter ohne Trennen“ → jede Datei ganz, ohne Text; Teile tragen den Programmnamen aus dem Anschluss; 1280 und 360 px ohne Überlauf.
// Gegenprobe: Anschluss ohne Namen → „Anschluss unvollständig“ (rot sichtbar), kein stiller Lauf ohne Namen.
import { build } from "esbuild";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { startApp, launchBrowser, ROOT, check, step, soll, summary, collectErrors } from "./_harness.mjs";
import { STAPEL, stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
// Probe-Seite bauen (nach dem Bau der Akte; die Seite nimmt pdf.js, pdf-lib und das CSS der Akte aus dist/)
const ziel = path.join(ROOT, "dist/apps/stapel-probe");
mkdirSync(ziel, { recursive: true });
await build({ entryPoints: [path.join(ROOT, "tests/ui/_stapel-organizer.tsx")], bundle: true, format: "esm", outfile: path.join(ziel, "probe.js"), jsx: "automatic", loader: { ".css": "css" }, logLevel: "error", define: { "process.env.NODE_ENV": '"production"' } });
const css = readdirSync(path.join(ROOT, "dist/assets")).filter((f) => /^index-.*\.css$/.test(f)).map((f) => `<link rel="stylesheet" href="../../assets/${f}">`).join("");
writeFileSync(path.join(ziel, "index.html"), `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${css}<link rel="stylesheet" href="probe.css"><title>Stapel-Probe</title></head><body><div id="probe"></div><script type="module" src="probe.js"></script></body></html>`);
const url = new URL("apps/stapel-probe/index.html", app.base).href;
const browser = await launchBrowser();
const BILDER = path.join(ROOT, "docs/vorschau/stapel-werkzeug-organizer");
mkdirSync(BILDER, { recursive: true });

const FAELLE = [
  { ...stapel(STAPEL[3], { mitTrennblatt: true }), datei: "Probe-D mit Trennblatt.pdf" },
  { ...stapel(STAPEL[5]), datei: "Probe-C ein Brief allein.pdf" },
];
async function pdfsBauen(page) {
  return page.evaluate(async (faelle) => {
    await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = "../../wfpdf/pdf-lib.min.js"; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const tb = await PDFDocument.load(await (await fetch("../../trennblatt-familienakte.pdf")).arrayBuffer());
    const aus = [];
    for (const f of faelle) {
      const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
      for (const s of f.seiten) {
        if (s.trennblatt) { const [p] = await doc.copyPages(tb, [0]); doc.addPage(p); continue; }
        const p = doc.addPage([595, 842]);
        for (const z of s.zeilen || []) { const size = Math.max(7, (z.gr || 1.6) * 5.95); p.drawText(z.text.replace(/[^ -ÿ€„“–]/g, "-"), { x: (z.x || 12) * 5.95, y: 842 - z.y * 8.42 - size, size, font, color: rgb(0.1, 0.1, 0.1) }); }
      }
      aus.push({ name: f.datei, bytes: Array.from(await doc.save()) });
    }
    return aus;
  }, FAELLE.map((f) => ({ datei: f.datei, seiten: f.seiten })));
}
const dateienSetzen = async (page, pdfs) => page.setInputFiles("[data-stapel-datei]", pdfs.map((p) => ({ name: p.name, mimeType: "application/pdf", buffer: Buffer.from(p.bytes) })));
/** Text, der über seinen Kasten hinausgeht, und seitliches Schieben der Seite */
const ueberlauf = (page) => page.evaluate(() => {
  const funde = [];
  if (document.documentElement.scrollWidth > window.innerWidth + 1) funde.push(`Seite ${document.documentElement.scrollWidth} > ${window.innerWidth}`);
  for (const el of document.querySelectorAll(".stapel-pruefen button, .stapel-pruefen h2, .stapel-pruefen li, .stapel-pruefen p")) {
    const r = el.getBoundingClientRect(); if (!r.width) continue;
    if (r.right > window.innerWidth + 1 || r.left < -1) funde.push(`${el.tagName} „${el.textContent.trim().slice(0, 30)}“ über den Rand`);
  }
  return funde;
});

/** Knöpfe: je eine Textzeile (Höhe ≤ 38 px am Handy, kein abgeschnittener Text), keine zwei Knöpfe übereinander, Fuß höchstens 2 Reihen,
 *  Anteil aller Knopfreihen an der Fensterhöhe (Klaus 10.12.: vorher 42 % bei 2 Dateien). */
const knoepfe = (page, handy) => page.evaluate((handy) => {
  const f = [];
  const alle = [...document.querySelectorAll(".stapel-pruefen .button")].filter((b) => b.getBoundingClientRect().width);
  // Schrittleiste: sichtbarer Text nie abgeschnitten (HS2-Befund „1 Wä…“), Höhe ≤ 30 px
  for (const li of document.querySelectorAll(".stapel-schritte li")) { const sp = li.querySelector("span"); if (sp && sp.getBoundingClientRect().width && sp.scrollWidth > sp.clientWidth + 1) f.push(`Schritt „${sp.textContent}“ abgeschnitten`); if (li.getBoundingClientRect().height > 30) f.push(`Schritt ${Math.round(li.getBoundingClientRect().height)} px hoch`); }
  for (const b of alle) { const r = b.getBoundingClientRect(); if (r.height > (handy ? 34 : 38)) f.push(`„${b.innerText.trim()}“ ${Math.round(r.height)} px hoch`); if (b.scrollWidth > b.clientWidth + 1) f.push(`„${b.innerText.trim()}“ abgeschnitten`); }
  for (let i = 0; i < alle.length; i++) for (let j = i + 1; j < alle.length; j++) { const a = alle[i].getBoundingClientRect(), c = alle[j].getBoundingClientRect(); if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) f.push(`„${alle[i].innerText.trim()}“ überlappt „${alle[j].innerText.trim()}“`); }
  const fuss = [...document.querySelectorAll(".stapel-pruefen .modal-actions .button")].filter((b) => b.getBoundingClientRect().width);
  const reihen = new Set(fuss.map((b) => Math.round(b.getBoundingClientRect().top))).size; if (reihen > 2) f.push(`Fuß ${reihen} Reihen`);
  const zeilen = new Map(); for (const b of alle) { const r = b.getBoundingClientRect(); const k = Math.round(r.top); zeilen.set(k, Math.max(zeilen.get(k) || 0, r.height)); }
  // Regel „Knopfmaß“: Knopfreihen zusammen ≤ 25 % der FENSTERhöhe (nicht des Dialogs – der schrumpft seit B2 auf seinen Inhalt).
  const anteil = Math.round([...zeilen.values()].reduce((a, x) => a + x, 0) / innerHeight * 100);
  return { funde: f, anteil };
}, handy);

for (const [breite, hoehe, name] of [[1280, 800, "1280"], [360, 740, "360"]]) {
  const ctx = await browser.newContext({ viewport: { width: breite, height: hoehe }, deviceScaleFactor: 1, locale: "de-DE", hasTouch: breite < 600 });
  const page = await ctx.newPage(); const fehler = collectErrors(page);
  await page.goto(url); await page.waitForSelector("[data-stapel-pruefen]");
  const pdfs = await pdfsBauen(page);

  await step(`${name}: Modus „organizer“ – Schritte ohne Einordnen, keine KI, Anschluss vollständig`, async () => {
    const schritte = await page.$$eval(".stapel-schritte li span", (l) => l.map((x) => x.textContent));
    soll(schritte.join("·") === "Wählen·Trennen·Übergeben", schritte);
    soll(!(await page.$("[data-stapel-anschluss-fehlt]")), "Anschluss gilt als unvollständig");
    soll(!(await page.$("[data-stapel-ki-einordnen], [data-stapel-hintergrund]")), "KI oder Hintergrund sichtbar");
    return true;
  });

  await step(`${name}: Trennen mit Trennblatt → fertige Teile mit Text an die App, Programmname aus dem Anschluss`, async () => {
    await dateienSetzen(page, [pdfs[0]]);
    await page.click("[data-stapel-weiter]");
    await page.waitForSelector("[data-stapel-art]", { timeout: 120000 });
    const art = await page.getAttribute("[data-stapel-art]", "data-stapel-art"), briefe = Number(await page.getAttribute("[data-stapel-art]", "data-stapel-briefe"));
    soll(art === "sicher" && briefe === STAPEL[3].length, { art, briefe, soll: STAPEL[3].length });
    const knopf = (await page.textContent("[data-stapel-schritt=trennen] [data-stapel-weiter]")).trim();
    soll(/übergeben/i.test(knopf), knopf);
    const kn = await knoepfe(page, breite < 600); soll(!kn.funde.length, kn.funde);
    if (name === "1280") await page.screenshot({ path: path.join(BILDER, `trennen-${name}.png`) });
    await page.click("[data-stapel-schritt=trennen] [data-stapel-weiter]");
    await page.waitForSelector("[data-stapel-uebergeben]");
    const u = await page.evaluate(() => window.__uebergeben);
    soll(u.length === 1 && u[0].aufgeteilt && u[0].teile.length === briefe, u);
    soll(u[0].teile.every((t) => t.text > 40 && t.seiten.length > 0 && t.groesse > 500), u[0].teile);
    soll(Number(await page.getAttribute("[data-stapel-uebergeben]", "data-stapel-uebergeben")) === briefe, "Zahl im Ergebnis");
    soll(!(await page.$("[data-stapel-schritt=einordnen]")), "Einordnen gezeigt");
    // Programmname des Anschlusses steht im Teil (das Paket kennt keinen App-Namen)
    soll(u[0].hersteller === "Probeprogramm", `Hersteller „${u[0].hersteller}“`);
    if (name === "1280") await page.screenshot({ path: path.join(BILDER, `uebergeben-${name}.png`) });
    const funde = await ueberlauf(page); soll(!funde.length, funde);
    return `${briefe} Teile, Text je Teil ${u[0].teile.map((t) => t.text).join("/")} Zeichen`;
  });

  await step(`${name}: Trennen mit zwei Stapeln – vier Fußknöpfe einzeilig, nichts überlappt (Gegenprobe: erster Entwurf – Fuß ohne Umbruch, lange Wörter → überlappt)`, async () => {
    await page.evaluate(() => { window.__neu(); });
    await page.waitForSelector("[data-stapel-schritt=waehlen]"); await dateienSetzen(page, pdfs);
    await page.click("[data-stapel-schritt=waehlen] [data-stapel-weiter]"); await page.waitForSelector("[data-stapel-art]", { timeout: 120000 });
    soll(await page.$("[data-stapel-rest]"), "„Alle übrigen“ fehlt");
    const kn = await knoepfe(page, breite < 600); soll(!kn.funde.length, kn.funde);
    if (breite < 600) await page.screenshot({ path: path.join(BILDER, `trennen-zwei-${name}.png`) });
    const stil = await page.addStyleTag({ content: ".stapel-pruefen > .stapel-teil > .modal-actions { flex-wrap: nowrap !important; } .stapel-pruefen > .stapel-teil > .modal-actions .button { flex: 0 1 auto !important; min-width: 0 !important; } [data-stapel-rest] .stapel-lang, [data-stapel-weiter] .stapel-lang { display: inline !important; } [data-stapel-rest] .stapel-kurz, [data-stapel-weiter] .stapel-kurz { display: none !important; }" });
    const gegen = await knoepfe(page, breite < 600); await stil.evaluate((e) => e.remove());
    if (breite < 600) soll(gegen.funde.some((x) => /überlappt|abgeschnitten/.test(x)), { gegen: gegen.funde });
    return `Knöpfe ${kn.anteil} % der Fensterhöhe${breite < 600 ? `; Gegenprobe: ${gegen.funde[0]}` : ""}`;
  });

  await step(`${name}: „Weiter ohne Trennen“ → jede Datei ganz, ohne Lesen`, async () => {
    await page.evaluate(() => { window.__uebergeben = []; window.__neu(); });
    await page.waitForSelector("[data-stapel-schritt=waehlen]");
    await dateienSetzen(page, pdfs);
    const funde = await ueberlauf(page); soll(!funde.length, funde);
    const kn = await knoepfe(page, breite < 600); soll(!kn.funde.length && (breite >= 600 || kn.anteil <= 25), kn);
    // Gegenprobe alter Stand (vor dem gemeinsamen Knopfmaß): hohe, umbrechende Knöpfe mit langen Wörtern → rot
    const alt = await page.addStyleTag({ content: ".stapel-pruefen .button { min-height: 46px !important; white-space: normal !important; } .stapel-pruefen .stapel-wahl-knoepfe { flex-direction: column !important; align-items: flex-start !important; } .stapel-pruefen .stapel-lang { display: inline !important; } .stapel-pruefen .stapel-kurz { display: none !important; }" });
    const knAlt = await knoepfe(page, breite < 600); await alt.evaluate((e) => e.remove());
    if (breite < 600) soll(knAlt.funde.length > 0 || knAlt.anteil > 25, { gegenprobe: knAlt });
    await page.screenshot({ path: path.join(BILDER, `waehlen-${name}.png`) });
    await page.click("[data-stapel-ohne-trennen]");
    await page.waitForSelector("[data-stapel-uebergeben]");
    const u = await page.evaluate(() => window.__uebergeben);
    soll(u.length === 2 && u.every((x) => !x.aufgeteilt && x.teile.length === 1 && x.teile[0].text === 0) && u.map((x) => x.teile[0].name).join("|") === pdfs.map((p) => p.name).sort((a, b) => a.localeCompare(b, "de")).join("|"), u); // nach Namen sortiert wie die Auswahl
    return `2 Dateien ganz übergeben (Knöpfe im Schritt Wählen: ${kn.anteil} % der Fensterhöhe${breite < 600 ? `; Gegenprobe alter Stand: ${knAlt.anteil} %, ${knAlt.funde[0] || ""}` : ""})`;
  });

  await step(`${name}: Gegenprobe – Anschluss ohne Namen zeigt „Anschluss unvollständig“`, async () => {
    await page.goto(`${url}?ohneNamen=1`); await page.waitForSelector("[data-stapel-pruefen]");
    const fehlt = await page.getAttribute("[data-stapel-anschluss-fehlt]", "data-stapel-anschluss-fehlt").catch(() => null);
    soll(fehlt && /texte\.programm/.test(fehlt) && /texte\.trennblatt\.dateiname/.test(fehlt) && /speicher\.stelle/.test(fehlt), fehlt);
    return fehlt;
  });
  check(!fehler.filter((f) => !/favicon|manifest/.test(f)).length, `${name}: keine Fehler in der Konsole`, fehler.join(" | "));
  await ctx.close();
}

await browser.close(); await app.stop();
summary("Stapel-Werkzeug (Paket, Modus organizer)");
