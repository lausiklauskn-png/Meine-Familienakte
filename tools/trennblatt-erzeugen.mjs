// Erzeugt das Trennblatt zum Ausdrucken (Bausitzung L, 09.12.2026): public/trennblatt-familienakte.pdf.
// QR-Code mit qrcode.js aus dem Klon von Workflow PDF, PDF mit pdf-lib aus dem Kern (beide nur gelesen, nicht verändert).
// Prüft dabei, dass das Muster in lib/stapel-kern/erkennung.ts (TRENNBLATT_QR) genau dem erzeugten QR-Code entspricht.
// Aufruf: node tools/trennblatt-erzeugen.mjs [--pruefen]   (--pruefen: nur vergleichen, nichts schreiben; Rückgabe 1 bei Abweichung)
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lib = await import("../stapel-werkzeug/kern/erkennung.ts");
// Im eigenen Kontext geladen; Datum und Listen müssen aus demselben Kontext stammen (pdf-lib prüft „instanceof Date“).
const laden = (datei, name) => { const ctx = { self: {}, window: {} }; vm.createContext(ctx); vm.runInContext(readFileSync(path.join(ROOT, datei), "utf8") + `;this.__x = typeof ${name} !== "undefined" ? ${name} : (self.${name} || window.${name}); this.__datum = (t) => new Date(t); this.__liste = (...a) => a;`, ctx); return Object.assign(ctx.__x, { __datum: ctx.__datum, __liste: ctx.__liste }); };

export function qrMatrix() {
  const qrcode = laden("public/apps/workflow-pdf/vendor/qrcode.js", "qrcode");
  const q = qrcode(2, "Q"); q.addData(lib.TRENNBLATT_INHALT); q.make();
  const n = q.getModuleCount(), zeilen = [];
  for (let r = 0; r < n; r++) { let s = ""; for (let c = 0; c < n; c++) s += q.isDark(r, c) ? "#" : "."; zeilen.push(s); }
  return zeilen;
}

export async function trennblattPdf() {
  const { PDFDocument, StandardFonts, rgb, __datum: datum, __liste: liste } = laden("public/wfpdf/pdf-lib.min.js", "PDFLib");
  const doc = await PDFDocument.create();
  doc.setTitle("Trennblatt – Familienakte"); doc.setProducer("Familienakte"); doc.setCreator("Familienakte · Trennblatt");
  doc.setCreationDate(datum("2026-12-09T00:00:00Z")); doc.setModificationDate(datum("2026-12-09T00:00:00Z"));
  const seite = doc.addPage(liste(595.28, 841.89));
  const fett = await doc.embedFont(StandardFonts.HelveticaBold), normal = await doc.embedFont(StandardFonts.Helvetica);
  const mitte = (text, schrift, groesse, y, farbe = rgb(0, 0, 0)) => seite.drawText(text, { x: (595.28 - schrift.widthOfTextAtSize(text, groesse)) / 2, y, size: groesse, font: schrift, color: farbe });
  mitte("TRENNBLATT", fett, 72, 712);
  mitte("– Familienakte –", fett, 30, 664);
  const m = qrMatrix(), n = m.length;
  const qr = (feld, x0, y0) => {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c] === "#") seite.drawRectangle({ x: x0 + c * feld, y: y0 + (n - 1 - r) * feld, width: feld + 0.05, height: feld + 0.05, color: rgb(0, 0, 0) });
  };
  qr(10, (595.28 - n * 10) / 2, 330);
  const zeilen = ["Zwischen zwei Briefe in den Scanner legen.", "Die Familienakte trennt den Stapel an dieser Stelle", "und lässt dieses Blatt weg.", "", "Nur einseitig drucken – immer wieder verwendbar."];
  zeilen.forEach((z, i) => z && mitte(z, normal, 16, 270 - i * 24, rgb(0.15, 0.15, 0.15)));
  qr(4, (595.28 - n * 4) / 2, 50);
  return await doc.save({ useObjectStreams: false });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const m = qrMatrix();
  if (m.join("\n") !== lib.TRENNBLATT_QR.join("\n")) { console.error("✗ TRENNBLATT_QR in lib/stapel-kern/erkennung.ts weicht vom erzeugten QR-Code ab:\n" + m.map((z) => `  "${z}",`).join("\n")); process.exit(1); }
  console.log(`✓ QR-Muster ${m.length}×${m.length} stimmt mit lib/stapel-kern/erkennung.ts überein`);
  if (!process.argv.includes("--pruefen")) {
    const ziel = path.join(ROOT, "public/trennblatt-familienakte.pdf");
    writeFileSync(ziel, await trennblattPdf());
    console.log(`✓ geschrieben: ${path.relative(ROOT, ziel)}`);
  }
}
