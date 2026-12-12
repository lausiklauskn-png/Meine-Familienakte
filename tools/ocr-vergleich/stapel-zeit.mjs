// Zeit für einen großen Stapel: 100 Seiten (die 16 Testseiten reihum), EIN Rechenfaden, Verfahren nacheinander.
// So läuft es in einer App (ein Tesseract-Worker bzw. eine ONNX-Sitzung). Aufruf: node stapel-zeit.mjs [anzahl] [verfahren,…]
import { createWorker } from "tesseract.js";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { vorbereiten } from "./ocr-kern.mjs";
import { paddleLesen } from "./paddle.mjs";

const N = +(process.argv[2] || 100);
const V = { farbe: true, hintergrund: true, gerade: true };
const ALLE = {
  A_heute: { tess: "fast", breite: 1800 },
  L_heute_vor: { tess: "fast", breite: 1800, vor: V },
  R_paddle_mobil: { paddle: "mobil" },
  S_paddle_mobil_vor: { paddle: "mobil", vor: V },
};
const wahl = (process.argv[3] || Object.keys(ALLE).join(",")).split(",");
const seiten = JSON.parse(readFileSync("ausgabe/briefe/wahrheit.json", "utf8"));
const bilder = [];
for (const s of seiten) { const img = await loadImage(readFileSync(`ausgabe/briefe/${s.datei}`)); bilder.push({ img, dpi: img.width / (s.breiteMm / 25.4) }); }
const ergebnis = {};
for (const vk of wahl) {
  const v = ALLE[vk];
  const w = v.tess ? await createWorker("deu", 1, { langPath: resolve(`modelle/${v.tess}`), gzip: false, cacheMethod: "none" }) : null;
  const t0 = performance.now();
  for (let i = 0; i < N; i++) {
    const b = bilder[i % bilder.length], c = createCanvas(b.img.width, b.img.height); c.getContext("2d").drawImage(b.img, 0, 0);
    const { canvas } = vorbereiten(c, b.dpi, v);
    if (w) await w.recognize(canvas.toBuffer("image/png"), {}, { blocks: true, text: false });
    else await paddleLesen(canvas, { det: v.paddle });
    if (i % 10 === 9) process.stderr.write(`${vk}: ${i + 1}/${N}\r`);
  }
  const s = (performance.now() - t0) / 1000;
  if (w) await w.terminate();
  ergebnis[vk] = { seiten: N, sekunden: +s.toFixed(0), jeSeite: +(s / N).toFixed(2) };
  console.log(vk, ergebnis[vk]);
}
writeFileSync(`ausgabe/stapel-zeit-${N}.json`, JSON.stringify({ stand: new Date().toISOString(), faeden: 1, ergebnis }, null, 1));
