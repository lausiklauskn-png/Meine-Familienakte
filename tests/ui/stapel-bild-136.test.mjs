// 2.28.136: der getrennte Brief sieht aus wie die Seite im Stapel – mit pdf.js gezeichnet und Bildpunkt für Bildpunkt verglichen.
// Erfundene PDFs aus scripts/run-stapel-bild-tests.mjs. Gegenprobe: GEGEN=1 = alte Zählung (`__ressourcenSchlankAlt`), dann fehlt das Bild.
import { readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, step, soll, fail, summary, ROOT } from "./_harness.mjs";
if (process.env.GEGEN === "1") globalThis.__ressourcenSchlankAlt = true;
const { FALLEN } = await import("../../scripts/run-stapel-bild-tests.mjs"), { stapelZerlegen } = await import("../../stapel-werkzeug/kern/index.ts");
globalThis.self ??= globalThis; if (!globalThis.PDFLib) new Function(readFileSync(`${ROOT}/public/wfpdf/pdf-lib.min.js`, "utf8"))();

const app = await startApp(), browser = await launchBrowser();
try {
  const page = await (await browser.newContext({ ...DESKTOP, serviceWorkers: "block" })).newPage();
  await page.goto(app.base); for (const d of ["pdf.min.js", "pdf.worker.min.js"]) await page.addScriptTag({ url: new URL(`vendor/pdfjs/${d}`, app.base).href });
  const zeichnen = (bytes) => page.evaluate(async (b64) => {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc ||= new URL("vendor/pdfjs/pdf.worker.min.js", document.baseURI).href;
    const doc = await window.pdfjsLib.getDocument({ data: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)) }).promise, s = await doc.getPage(1), v = s.getViewport({ scale: 1 });
    const c = document.createElement("canvas"); c.width = v.width; c.height = v.height; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); await s.render({ canvasContext: x, viewport: v }).promise;
    const d = x.getImageData(0, 0, c.width, c.height).data; let rot = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60) rot++; return { rot, punkte: Array.from(d).join() };
  }, Buffer.from(bytes).toString("base64"));
  for (const name of ["Formular ohne eigene Ressourcen zeichnet ein Bild der Seite", "Name mit rohen UTF-8-Zeichen", "Inhalt mit Flate und Predictor"]) await step(`${name}: Brief sieht aus wie die Seite im Stapel`, async () => {
    const vorher = await zeichnen(FALLEN[name]), [brief] = await stapelZerlegen(FALLEN[name], [[0]], globalThis.PDFLib), nachher = await zeichnen(brief);
    soll(vorher.rot > 5000, `Voraussetzung: das Bild ist im Stapel zu sehen (${vorher.rot} rote Punkte)`);
    return soll(nachher.punkte === vorher.punkte, `${vorher.rot} rote Punkte im Stapel, ${nachher.rot} im Brief`) && `${nachher.rot} rote Punkte, alle Bildpunkte gleich`;
  });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel trennen: Bild bleibt sichtbar (2.28.136)"));
