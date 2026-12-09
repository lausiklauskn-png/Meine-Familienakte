// Holt die Sprachmodelle für den Messstand (einmalig, nur zum Messen; die Apps holen nichts aus dem Netz).
// fast = tessdata_fast (das, was die Apps heute mitliefern), best = tessdata_best (Fließkomma), std = tessdata (best, ganzzahlig + alt).
import { mkdirSync, existsSync, writeFileSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
const QUELLEN = { fast: "tessdata_fast", best: "tessdata_best", std: "tessdata" };
for (const [art, repo] of Object.entries(QUELLEN)) {
  mkdirSync(`modelle/${art}`, { recursive: true });
  for (const sprache of ["deu", "eng"]) {
    const ziel = `modelle/${art}/${sprache}.traineddata`;
    if (!existsSync(ziel)) {
      const r = await fetch(`https://raw.githubusercontent.com/tesseract-ocr/${repo}/main/${sprache}.traineddata`);
      if (!r.ok) throw new Error(`${repo}/${sprache}: ${r.status}`);
      writeFileSync(ziel, Buffer.from(await r.arrayBuffer()));
    }
    console.log(ziel, (statSync(ziel).size / 1e6).toFixed(1), "MB");
  }
}
// Gegenprobe: ist „fast/deu“ dasselbe Modell, das die Apps mitliefern?
const app = "../../public/apps/workflow-pdf/vendor/tesseract/lang/deu.traineddata";
if (existsSync(app)) {
  const h = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
  console.log("deu der Apps = tessdata_fast/deu:", h(app) === h("modelle/fast/deu.traineddata"));
}
// best-int: tessdata_best in Ganzzahl umgerechnet (combine_tessdata -c). tesseract.js kann die Fließkomma-Modelle von tessdata_best
// NICHT laden (Abbruch „missing function DotProductSSE“ in allen vier WASM-Kernen); best-int läuft und ist nur 2,1 MB (deu) groß.
import { execFileSync } from "node:child_process";
import { copyFileSync } from "node:fs";
mkdirSync("modelle/bestint", { recursive: true });
for (const sprache of ["deu", "eng"]) {
  const ziel = `modelle/bestint/${sprache}.traineddata`;
  if (!existsSync(ziel)) {
    copyFileSync(`modelle/best/${sprache}.traineddata`, ziel);
    try { execFileSync("combine_tessdata", ["-c", ziel], { stdio: "ignore" }); }
    catch { console.log("combine_tessdata fehlt (apt install tesseract-ocr) – best-int nicht gebaut"); break; }
  }
  console.log(ziel, (statSync(ziel).size / 1e6).toFixed(1), "MB");
}

// PaddleOCR (Apache-2.0): Lese-Netz latin PP-OCRv5 mobil + Zeilenfinder PP-OCRv5 server aus der ONNX-Umwandlung monkt/paddleocr-onnx;
// der kleine Zeilenfinder PP-OCRv4 mobil liegt im Python-Paket rapidocr_onnxruntime 1.4.4 (models/ch_PP-OCRv4_det_infer.onnx) –
// von Hand: pip download --no-deps rapidocr_onnxruntime==1.4.4, Rad entpacken, Datei als modelle/paddle/det_v4_mobile.onnx ablegen.
mkdirSync("modelle/paddle", { recursive: true });
for (const f of ["detection/v5/det.onnx", "languages/latin/rec.onnx", "languages/latin/dict.txt"]) {
  const ziel = `modelle/paddle/${f.replace(/\//g, "_")}`;
  if (!existsSync(ziel)) { const r = await fetch(`https://huggingface.co/monkt/paddleocr-onnx/resolve/main/${f}`); if (!r.ok) throw new Error(`${f}: ${r.status}`); writeFileSync(ziel, Buffer.from(await r.arrayBuffer())); }
  console.log(ziel, (statSync(ziel).size / 1e6).toFixed(1), "MB");
}
if (!existsSync("modelle/paddle/det_v4_mobile.onnx")) console.log("modelle/paddle/det_v4_mobile.onnx fehlt – siehe Hinweis oben");
