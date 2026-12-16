// Legt die Testseiten für die ML-Kit-Messung in das Android-Testprojekt: roh (wie gescannt) und vor (mit Vorverarbeitung, Graustufen-JPEG).
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { vorbereiten } from "./ocr-kern.mjs";
const ziel = "mlkit-probe/app/src/androidTest/assets";
mkdirSync(`${ziel}/roh`, { recursive: true }); mkdirSync(`${ziel}/vor`, { recursive: true });
const wahr = JSON.parse(readFileSync("ausgabe/briefe/wahrheit.json", "utf8"));
for (const s of wahr) {
  const roh = readFileSync(`ausgabe/briefe/${s.datei}`); writeFileSync(`${ziel}/roh/${s.datei}`, roh);
  const img = await loadImage(roh), c = createCanvas(img.width, img.height); c.getContext("2d").drawImage(img, 0, 0);
  const { canvas } = vorbereiten(c, img.width / (s.breiteMm / 25.4), { vor: { farbe: true, hintergrund: true, gerade: true } });
  writeFileSync(`${ziel}/vor/${s.datei}`, canvas.toBuffer("image/jpeg", 95));
}
console.log(readdirSync(`${ziel}/roh`).length, "Seiten roh,", readdirSync(`${ziel}/vor`).length, "vorbereitet");
