// 2.28.131 Messung ML Kit (HS5/Klaus 19.12.2026, Punkt 3 Weg b): dieselben drei erfundenen Stapel wie tests/ui/_lesetempo-messung.mjs
// (gleiche Briefe, gleiche Stufen, gleiche Zufallsfolge, gleiches Zeichnen) – aber jede Seite als JPEG-Bild für die Android-Mess-App,
// dazu die Originalwörter je Seite (wahr.json). Nicht in der normalen CI; läuft in .github/workflows/mlkit-messung.yml.
// node tests/ui/_mlkit-seiten.mjs <ordner>
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { launchBrowser } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";
import { STAPEL_TEMPO } from "./_mlkit-stapel.mjs";

const ziel = process.argv[2] || "tools/mlkit-messung/seiten";
mkdirSync(ziel, { recursive: true });
const kern = (w) => w.toLocaleLowerCase("de").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
const SEITEN = stapel([0, 2, 5, 1, 3, 4], {}).seiten;
const browser = await launchBrowser();
const page = await browser.newPage();
const wahr = {};
try {
  for (const [nr, { name, stufen }] of STAPEL_TEMPO.entries()) {
    // Zeichnen wie scan() in _lesetempo-messung.mjs, nur ohne PDF: das JPEG, das dort in die PDF-Seite kommt, geht hier direkt an ML Kit.
    const bilder = await page.evaluate(async ({ seiten, stufen }) => {
      let z = 7; const zufall = () => ((z = (z * 16807) % 2147483647) / 2147483647);
      const aus = [];
      for (const [k, s] of seiten.entries()) {
        const stufe = stufen[k % stufen.length];
        const W = Math.round(1240 / (1 + 0.35 * stufe)), H = Math.round(W * 1754 / 1240);
        const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
        x.fillStyle = "#f4f2ea"; x.fillRect(0, 0, W, H);
        x.save(); x.translate(W / 2, H / 2); x.rotate(-0.006); x.translate(-W / 2, -H / 2); x.filter = `blur(${0.35 * stufe}px)`; x.fillStyle = `rgb(${60 + 25 * stufe},${60 + 25 * stufe},${60 + 25 * stufe})`;
        for (const zl of s.zeilen || []) { x.font = `${zl.gr && zl.gr > 1.9 ? "bold " : ""}${Math.round((zl.gr || 1.6) / 100 * W)}px Arial`; x.fillText(zl.text, zl.x / 100 * W, zl.y / 100 * H + 20); }
        x.restore();
        const img = x.getImageData(0, 0, W, H); const d = img.data;
        for (let i = 0; i < d.length; i += 4) { const n = (zufall() - 0.5) * 60 * stufe; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
        x.putImageData(img, 0, 0);
        const jpg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", Math.max(0.3, 0.75 - 0.15 * stufe)));
        const b = new Uint8Array(await jpg.arrayBuffer()); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192));
        aus.push(btoa(t));
      }
      return aus;
    }, { seiten: SEITEN, stufen });
    wahr[name] = bilder.map((b64, k) => {
      const datei = `s${nr}-${String(k).padStart(2, "0")}.jpg`;
      writeFileSync(path.join(ziel, datei), Buffer.from(b64, "base64"));
      return { datei, woerter: (SEITEN[k]?.zeilen || []).flatMap((zl) => zl.text.split(/\s+/).map(kern)).filter((w) => w.length > 1) };
    });
    console.log(`${name}: ${bilder.length} Seiten, ${wahr[name].reduce((n, s) => n + s.woerter.length, 0)} Wörter`);
  }
  writeFileSync(path.join(ziel, "..", "wahr.json"), JSON.stringify(wahr, null, 1));
} finally { await browser.close(); }
