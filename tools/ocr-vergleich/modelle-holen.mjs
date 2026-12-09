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
