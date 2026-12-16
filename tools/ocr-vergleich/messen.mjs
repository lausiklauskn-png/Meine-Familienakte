// Misst Texterkennung an den erfundenen Scans aus briefe-bauen.mjs.
// Je Verfahren: Zeichenfehlerrate (CER), Wortfehler (Reihenfolge egal), Feldtreffer (Datum, Betrag, Aktenzeichen, IBAN, Frist),
// Zeit je Seite (Vorverarbeitung + Erkennung). Tesseract ist dieselbe Fassung wie in den Apps (tesseract.js 7.0.0, nur LSTM).
// Aufruf: node messen.mjs [verfahren,verfahren …]  → ausgabe/ergebnis.json, ausgabe/ergebnis.md
import { createWorker } from "tesseract.js";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { vorbereiten, zeilenAus } from "./ocr-kern.mjs";
import { paddleLesen, PADDLE_DET } from "./paddle.mjs";
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { availableParallelism, tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const WAHRHEIT = JSON.parse(readFileSync("ausgabe/briefe/wahrheit.json", "utf8"));
const MODELL = (art) => resolve(`modelle/${art}`);
const groesse = (art, sprachen, v = {}) => v.engine === "paddle" ? statSync(PADDLE_DET[v.det]).size + statSync("modelle/paddle/languages_latin_rec.onnx").size :
   sprachen.split("+").reduce((a, s) => a + statSync(`modelle/${art}/${s}.traineddata`).size, 0);

// ---------- Verfahren ----------
// breite: Seite vor der Erkennung auf diese Pixelbreite bringen (so macht es dokumentTextOcr: 1800 px); dpi: Ziel-Auflösung
const V = { farbe: true, hintergrund: true, gerade: true };
const VERFAHREN = {
  A_heute:            { titel: "Heute: fast deu, Seite auf 1800 px (≈218 dpi)", modell: "fast", sprachen: "deu", breite: 1800 },
  B_fast300:          { titel: "fast deu, volle 300 dpi", modell: "fast", sprachen: "deu" },
  C_best300:          { titel: "best-int deu, 300 dpi", modell: "bestint", sprachen: "deu" },
  D_best_deu_eng:     { titel: "best-int deu+eng, 300 dpi", modell: "bestint", sprachen: "deu+eng" },
  E_std300:           { titel: "tessdata (best, ganzzahlig) deu, 300 dpi", modell: "std", sprachen: "deu" },
  F_fast_vor:         { titel: "fast deu + Vorverarbeitung", modell: "fast", sprachen: "deu", vor: V },
  G_best_vor:         { titel: "best-int deu + Vorverarbeitung", modell: "bestint", sprachen: "deu", vor: V },
  H_best_vor_sauvola: { titel: "best-int deu + Vorverarbeitung + Sauvola (schwarz/weiß)", modell: "bestint", sprachen: "deu", vor: { ...V, sauvola: true } },
  I_best_vor_400:     { titel: "best-int deu + Vorverarbeitung + 400 dpi", modell: "bestint", sprachen: "deu", vor: { ...V, dpi: 400 } },
  J_best_vor_psm6:    { titel: "best-int deu + Vorverarbeitung, PSM 6 (ein Block)", modell: "bestint", sprachen: "deu", vor: V, psm: "6" },
  K_fast_vor_400:     { titel: "fast deu + Vorverarbeitung + 400 dpi", modell: "fast", sprachen: "deu", vor: { ...V, dpi: 400 } },
  L_heute_vor:        { titel: "Heute (1800 px) + Vorverarbeitung", modell: "fast", sprachen: "deu", breite: 1800, vor: V },
  // Gegenprobe: echtes Tesseract 5.3.4 (nativ, nicht im Browser) mit dem Fließkomma-Modell tessdata_best – so liefe es in einer nativen Brücke
  P_nativ_best:       { titel: "Nativ Tesseract 5.3.4, best (Fließkomma) deu, 300 dpi", modell: "best", sprachen: "deu", nativ: true },
  Q_nativ_best_vor:   { titel: "Nativ Tesseract 5.3.4, best (Fließkomma) deu + Vorverarbeitung", modell: "best", sprachen: "deu", nativ: true, vor: V },
  // PaddleOCR (onnxruntime, 1 Rechenfaden): Zeilenfinder mobil (PP-OCRv4, 4,7 MB) oder server (PP-OCRv5, 88 MB) + latin_PP-OCRv5_mobile_rec (7,9 MB)
  R_paddle_mobil:     { titel: "PaddleOCR mobil (v4-Zeilen + v5-latin), 300 dpi", engine: "paddle", det: "mobil" },
  S_paddle_mobil_vor: { titel: "PaddleOCR mobil + Vorverarbeitung", engine: "paddle", det: "mobil", vor: V },
  T_paddle_server:    { titel: "PaddleOCR server (v5-Zeilen 88 MB + v5-latin), 300 dpi", engine: "paddle", det: "server" },
  U_paddle_server_vor:{ titel: "PaddleOCR server + Vorverarbeitung", engine: "paddle", det: "server", vor: V },
  // Einzelschritte der Vorverarbeitung (mit best-int deu)
  M_best_nurfarbe:    { titel: "best-int deu + nur Farbmuster entfernen", modell: "bestint", sprachen: "deu", vor: { farbe: true } },
  N_best_nurhinter:   { titel: "best-int deu + nur Hintergrund ausgleichen", modell: "bestint", sprachen: "deu", vor: { hintergrund: true } },
  O_best_nurgerade:   { titel: "best-int deu + nur Entzerren", modell: "bestint", sprachen: "deu", vor: { gerade: true } },
};

async function seiteVorbereiten(seite, v) {
  const t0 = performance.now();
  const bild = await loadImage(readFileSync(`ausgabe/briefe/${seite.datei}`));
  const c = createCanvas(bild.width, bild.height); c.getContext("2d").drawImage(bild, 0, 0);
  const { canvas, winkel } = vorbereiten(c, bild.width / (seite.breiteMm / 25.4), v);
  const png = canvas.toBuffer("image/png");
  return { png, canvas, ms: performance.now() - t0, winkel, px: [canvas.width, canvas.height] };
}

// ---------- Bewertung ----------
const norm = (s) => s.normalize("NFC").replace(/[–—‐‑−]/g, "-").replace(/[„“”"]/g, '"').replace(/[‚‘’']/g, "'").replace(/\s+/g, " ").trim();
function levenshtein(a, b) {
  if (a.length < b.length) [a, b] = [b, a];
  let prev = new Int32Array(b.length + 1), cur = new Int32Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) { cur[0] = i; const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) { const k = prev[j - 1] + (ca === b.charCodeAt(j - 1) ? 0 : 1), d = prev[j] + 1, e = cur[j - 1] + 1; cur[j] = k < d ? (k < e ? k : e) : (d < e ? d : e); }
    [prev, cur] = [cur, prev]; }
  return prev[b.length];
}
function wortFehler(wahr, ocr) {
  const zaehl = new Map(); for (const w of ocr.split(" ")) zaehl.set(w, (zaehl.get(w) || 0) + 1);
  const worte = wahr.split(" "); let fehlt = 0;
  for (const w of worte) { const n = zaehl.get(w) || 0; if (n) zaehl.set(w, n - 1); else fehlt++; }
  return fehlt / worte.length;
}
function felderPruefen(felder, ocr) {
  const ohne = ocr.replace(/\s+/g, ""), out = {};
  for (const [k, v] of Object.entries(felder)) out[k] = ohne.includes(v.replace(/\s+/g, ""));
  return out;
}

// ---------- Lauf ----------
const wahl = (process.argv[2] || Object.keys(VERFAHREN).join(",")).split(",");
const auftraege = []; for (const vk of wahl) for (const s of WAHRHEIT) auftraege.push({ vk, s });
const PARALLEL = Math.max(1, Math.min(4, availableParallelism()));
const ergebnisse = [];
let naechster = 0, fertig = 0;
async function arbeiter() {
  const worker = {}; // je Modell+Sprachen ein Tesseract-Worker
  while (naechster < auftraege.length) {
    const { vk, s } = auftraege[naechster++], v = VERFAHREN[vk], key = `${v.modell}/${v.sprachen}`;
    if (v.engine === "paddle") {
      const vb = await seiteVorbereiten(s, v), t0 = performance.now();
      const zeilen = await paddleLesen(vb.canvas, { det: v.det });
      const msOcr = performance.now() - t0, ocr = norm(zeilen.map((z) => z.text).join(" ")), wahr = norm(s.text);
      ergebnisse.push({ verfahren: vk, datei: s.datei, id: s.id, stufe: s.stufe, schraeg: s.winkel, winkelGeschaetzt: vb.winkel, cer: levenshtein(wahr, ocr) / wahr.length, wer: wortFehler(wahr, ocr), felder: felderPruefen(s.felder, ocr), msVor: vb.ms, msOcr, px: vb.px, ocr });
      fertig++; continue;
    }
    if (v.nativ) { // Gegenprobe ohne Browser: Tesseract-Programm, Text ohne Zeilenfilter
      const vb = await seiteVorbereiten(s, v), f = join(tmpdir(), `ocrv-${process.pid}-${naechster}.png`); writeFileSync(f, vb.png);
      const t0 = performance.now();
      const txt = execFileSync("tesseract", [f, "stdout", "-l", v.sprachen, "--oem", "1", "--psm", v.psm || "3", "--tessdata-dir", MODELL(v.modell)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env: { ...process.env, OMP_THREAD_LIMIT: "1" } });
      const msOcr = performance.now() - t0, ocr = norm(txt), wahr = norm(s.text);
      ergebnisse.push({ verfahren: vk, datei: s.datei, id: s.id, stufe: s.stufe, schraeg: s.winkel, winkelGeschaetzt: vb.winkel, cer: levenshtein(wahr, ocr) / wahr.length, wer: wortFehler(wahr, ocr), felder: felderPruefen(s.felder, ocr), msVor: vb.ms, msOcr, px: vb.px, ocr });
      fertig++; continue;
    }
    if (!worker[key]) worker[key] = await createWorker(v.sprachen.split("+"), 1, { langPath: MODELL(v.modell), gzip: false, cacheMethod: "none" });
    const w = worker[key];
    await w.setParameters({ tessedit_pageseg_mode: v.psm || "3" });
    const vb = await seiteVorbereiten(s, v);
    const t0 = performance.now();
    const r = await w.recognize(vb.png, {}, { blocks: true, text: true });
    const msOcr = performance.now() - t0;
    // wie ocrZeilen in den Apps: Zeilen unter 30 % Sicherheit fallen weg
    const zeilen = zeilenAus(r.data, vb.px[0], vb.px[1]).map((z) => z.text);
    const ocr = norm(zeilen.join(" ")), wahr = norm(s.text);
    ergebnisse.push({ verfahren: vk, datei: s.datei, id: s.id, stufe: s.stufe, schraeg: s.winkel, winkelGeschaetzt: vb.winkel,
      cer: levenshtein(wahr, ocr) / wahr.length, wer: wortFehler(wahr, ocr), felder: felderPruefen(s.felder, ocr), msVor: vb.ms, msOcr, px: vb.px, ocr });
    fertig++; if (fertig % 8 === 0) console.error(`${fertig}/${auftraege.length}`);
  }
  for (const w of Object.values(worker)) await w.terminate();
}
await Promise.all(Array.from({ length: PARALLEL }, arbeiter));

// ---------- Zusammenfassung ----------
const alt = (() => { try { return JSON.parse(readFileSync("ausgabe/ergebnis.json", "utf8")).einzeln; } catch { return []; } })();
const alle = [...alt.filter((e) => !wahl.includes(e.verfahren)), ...ergebnisse];
writeFileSync("ausgabe/ergebnis.json", JSON.stringify({ stand: new Date().toISOString(), parallel: PARALLEL, einzeln: alle }, null, 1));
const median = (a) => { const b = [...a].sort((x, y) => x - y); return b.length % 2 ? b[b.length >> 1] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2; };
const pct = (x) => `${(x * 100).toFixed(1)} %`;
const zeilen = ["| Verfahren | CER Ø | CER mittel | CER stark | Wortfehler Ø | Feldtreffer | Zeit/Seite (Vor+OCR) | Modelle |", "|---|---|---|---|---|---|---|---|"];
for (const vk of Object.keys(VERFAHREN)) {
  const e = alle.filter((x) => x.verfahren === vk); if (!e.length) continue;
  const v = VERFAHREN[vk], mw = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const f = e.flatMap((x) => Object.values(x.felder)), treffer = f.filter(Boolean).length;
  zeilen.push(`| ${vk} – ${v.titel} | ${pct(mw(e.map((x) => x.cer)))} | ${pct(mw(e.filter((x) => x.stufe === "mittel").map((x) => x.cer)))} | ${pct(mw(e.filter((x) => x.stufe === "stark").map((x) => x.cer)))} | ${pct(mw(e.map((x) => x.wer)))} | ${treffer}/${f.length} | ${(median(e.map((x) => x.msVor + x.msOcr)) / 1000).toFixed(1)} s | ${(groesse(v.modell, v.sprachen, v) / 1e6).toFixed(1)} MB |`);
}
const ids = [...new Set(WAHRHEIT.map((s) => s.id))];
const doc = ["", "CER je Unterlage (mittel / stark):", "", `| Verfahren | ${ids.join(" | ")} |`, `|---|${ids.map(() => "---").join("|")}|`];
for (const vk of Object.keys(VERFAHREN)) { const e = alle.filter((x) => x.verfahren === vk); if (!e.length) continue;
  doc.push(`| ${vk} | ${ids.map((id) => ["mittel", "stark"].map((st) => { const x = e.find((y) => y.id === id && y.stufe === st); return x ? (x.cer * 100).toFixed(1) : "–"; }).join(" / ")).join(" | ")} |`); }
const feld = ["", "Feldtreffer je Art:", "", "| Verfahren | Datum | Betrag | Aktenzeichen | IBAN | Frist |", "|---|---|---|---|---|---|"];
for (const vk of Object.keys(VERFAHREN)) { const e = alle.filter((x) => x.verfahren === vk); if (!e.length) continue;
  feld.push(`| ${vk} | ${["datum", "betrag", "aktenzeichen", "iban", "frist"].map((k) => { const a = e.filter((x) => k in x.felder); return `${a.filter((x) => x.felder[k]).length}/${a.length}`; }).join(" | ")} |`); }
const md = [`Stand ${new Date().toISOString()} · ${WAHRHEIT.length} Seiten · ${PARALLEL} Erkennungen gleichzeitig auf ${availableParallelism()} Kernen`, "", ...zeilen, ...doc, ...feld].join("\n");
writeFileSync("ausgabe/ergebnis.md", md); console.log(md);
