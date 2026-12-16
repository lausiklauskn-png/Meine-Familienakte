// PaddleOCR über onnxruntime (Node) – zum Vergleich mit Tesseract. Reines JS ohne OpenCV:
// 1) Erkennung der Textzeilen (DB-Netz: PP-OCRv4 mobile 4,7 MB oder PP-OCRv5 server 88 MB) → Wahrscheinlichkeitskarte
// 2) Zusammenhängende Flächen → gedrehtes Rechteck (Hauptachse), etwas vergrößert („unclip“)
// 3) Jede Zeile gerade ausgeschnitten, auf 48 px Höhe → Lese-Netz latin_PP-OCRv5_mobile_rec (7,9 MB, kennt ä ö ü ß € §) → CTC
// 4) Zeilen nach Lage sortiert. Gleiches Ergebnisformat wie zeilenAus() in ocr-kern.mjs.
// Im Browser ginge dasselbe mit onnxruntime-web (WASM); hier nur gemessen, nicht eingebaut.
import * as ort from "onnxruntime-node";
import { createCanvas } from "@napi-rs/canvas";
import { readFileSync } from "node:fs";

const M = "modelle/paddle/";
export const PADDLE_DET = { mobil: `${M}det_v4_mobile.onnx`, server: `${M}detection_v5_det.onnx` };
const sitzungen = {};
async function sitzung(pfad) {
  if (!sitzungen[pfad]) sitzungen[pfad] = ort.InferenceSession.create(pfad, { intraOpNumThreads: 1, interOpNumThreads: 1, graphOptimizationLevel: "all" });
  return sitzungen[pfad];
}
let ZEICHEN = null;
function zeichen() {
  if (!ZEICHEN) ZEICHEN = ["", ...readFileSync(`${M}languages_latin_dict.txt`, "utf8").split("\n").map((z) => z.replace(/\r$/, "")).filter((z, i, a) => i < a.length - 1 || z), " "];
  return ZEICHEN;
}

// ---------- 1. Zeilen finden ----------
async function zeilenFinden(c, det, langeSeite) {
  const f = Math.min(1, langeSeite / Math.max(c.width, c.height));
  const w = Math.max(32, Math.round(c.width * f / 32) * 32), h = Math.max(32, Math.round(c.height * f / 32) * 32);
  const k = createCanvas(w, h), kx = k.getContext("2d"); kx.imageSmoothingQuality = "high"; kx.drawImage(c, 0, 0, w, h);
  const d = kx.getImageData(0, 0, w, h).data, n = w * h, x = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let ch = 0; ch < 3; ch++) x[ch * n + i] = (d[i * 4 + ch] / 255 - 0.5) / 0.5;
  const s = await sitzung(det);
  const aus = await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", x, [1, 3, h, w]) });
  const p = aus[s.outputNames[0]].data;               // [1,1,h,w]
  // Schwelle 0,3, leicht verbreitert (wie use_dilation)
  const b = new Uint8Array(n);
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) { const i = y * w + xx; if (p[i] > 0.3 || (xx + 1 < w && p[i + 1] > 0.3) || (y + 1 < h && p[i + w] > 0.3) || (xx + 1 < w && y + 1 < h && p[i + w + 1] > 0.3)) b[i] = 1; }
  // zusammenhängende Flächen
  const marke = new Int32Array(n), stapel = new Int32Array(n), kasten = [];
  let nr = 0;
  for (let i0 = 0; i0 < n; i0++) {
    if (!b[i0] || marke[i0]) continue;
    nr++; let sp = 0, cnt = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, ps = 0; const pts = [];
    stapel[sp++] = i0; marke[i0] = nr;
    while (sp) { const i = stapel[--sp], yy = (i / w) | 0, xx = i - yy * w; cnt++; sx += xx; sy += yy; sxx += xx * xx; syy += yy * yy; sxy += xx * yy; ps += p[i]; pts.push(xx, yy);
      for (const j of [i - 1, i + 1, i - w, i + w]) { if (j < 0 || j >= n || !b[j] || marke[j]) continue; if ((j === i - 1 && xx === 0) || (j === i + 1 && xx === w - 1)) continue; marke[j] = nr; stapel[sp++] = j; } }
    if (cnt < 12 || ps / cnt < 0.5) continue;         // box_thresh 0,5
    // Hauptachse (Zeilenrichtung)
    const mx = sx / cnt, my = sy / cnt, cxx = sxx / cnt - mx * mx, cyy = syy / cnt - my * my, cxy = sxy / cnt - mx * my;
    let a = 0.5 * Math.atan2(2 * cxy, cxx - cyy); if (Math.abs(a) > 0.35) a = 0;   // Schrift fast waagrecht; steile Flächen wie Linien/Rahmen gerade nehmen
    const ca = Math.cos(a), sa = Math.sin(a);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let q = 0; q < pts.length; q += 2) { const dx = pts[q] - mx, dy = pts[q + 1] - my, u = dx * ca + dy * sa, v = -dx * sa + dy * ca; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
    let L = u1 - u0 + 1, H = v1 - v0 + 1; if (Math.min(L, H) < 3) continue;
    const dist = (L * H * 1.6) / (2 * (L + H));       // unclip 1,6
    L += 2 * dist; H += 2 * dist;
    const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
    kasten.push({ cx: (mx + cu * ca - cv * sa) / f * (c.width / (w / f)) * (w / f) / c.width, cy: 0, _cx: mx + cu * ca - cv * sa, _cy: my + cu * sa + cv * ca, L, H, a });
  }
  // zurück auf die Originalgröße
  const fx = c.width / w, fy = c.height / h;
  return kasten.map((k2) => ({ cx: k2._cx * fx, cy: k2._cy * fy, L: k2.L * fx, H: k2.H * fy, a: k2.a }));
}

// ---------- 2. Zeile lesen ----------
async function zeileLesen(c, k) {
  const H = 48, W = Math.max(16, Math.min(3200, Math.round(k.L / k.H * H)));
  const z = createCanvas(W, H), zx = z.getContext("2d");
  zx.fillStyle = "#fff"; zx.fillRect(0, 0, W, H); zx.imageSmoothingQuality = "high";
  zx.setTransform(W / k.L, 0, 0, H / k.H, W / 2, H / 2); zx.rotate(-k.a); zx.translate(-k.cx, -k.cy); zx.drawImage(c, 0, 0);
  const d = zx.getImageData(0, 0, W, H).data, n = W * H, x = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let ch = 0; ch < 3; ch++) x[ch * n + i] = (d[i * 4 + ch] / 255 - 0.5) / 0.5;
  const s = await sitzung(`${M}languages_latin_rec.onnx`);
  const aus = (await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", x, [1, 3, H, W]) }))[s.outputNames[0]];
  const [, T, C] = aus.dims, p = aus.data, Z = zeichen();
  let text = "", letzte = -1, sumc = 0, nc = 0;
  for (let t = 0; t < T; t++) { let best = 0, bv = -1; for (let j = 0; j < C; j++) { const v = p[t * C + j]; if (v > bv) { bv = v; best = j; } }
    if (best !== 0 && best !== letzte) { text += Z[best] ?? ""; sumc += bv; nc++; } letzte = best; }
  return { text: text.trim(), sicher: nc ? sumc / nc : 0 };
}

/** Liest eine Seite. c: Canvas, opt.det: "mobil"|"server". Rückgabe: Zeilen {text, x, y} in Prozent, in Lesereihenfolge. */
export async function paddleLesen(c, opt = {}) {
  const kaesten = await zeilenFinden(c, PADDLE_DET[opt.det || "mobil"], opt.langeSeite || 1920);
  const zeilen = [];
  for (const k of kaesten) { const r = await zeileLesen(c, k); if (r.text && r.sicher >= 0.5 && /[\p{L}\p{N}]/u.test(r.text)) zeilen.push({ ...r, k }); }
  // Lesereihenfolge: nach Mitte oben→unten; Kästen mit überlappender Höhe = eine Zeile, darin links→rechts
  zeilen.sort((a, b) => a.k.cy - b.k.cy);
  const reihen = [];
  for (const z of zeilen) { const r = reihen.find((rr) => Math.abs(rr.cy - z.k.cy) < Math.min(rr.h, z.k.H) * 0.4); if (r) r.teile.push(z); else reihen.push({ cy: z.k.cy, h: z.k.H, teile: [z] }); }
  reihen.sort((a, b) => a.cy - b.cy);
  return reihen.map((r) => { r.teile.sort((a, b) => (a.k.cx - a.k.L / 2) - (b.k.cx - b.k.L / 2)); const e = r.teile[0].k;
    return { text: r.teile.map((t) => t.text).join(" "), x: (e.cx - e.L / 2) / c.width * 100, y: (r.cy - r.h / 2) / c.height * 100 }; });
}
