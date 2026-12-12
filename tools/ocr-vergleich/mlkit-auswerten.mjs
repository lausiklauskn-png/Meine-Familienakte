// Wertet das Ergebnis der ML-Kit-Messung (mlkit-ergebnis.json aus dem Emulator-Lauf) mit denselben Maßen wie messen.mjs aus
// und trägt es als Verfahren V_mlkit / W_mlkit_vor in ausgabe/ergebnis.json ein. Aufruf: node mlkit-auswerten.mjs <mlkit-ergebnis.json>
import { readFileSync, writeFileSync } from "node:fs";
const ein = JSON.parse(readFileSync(process.argv[2], "utf8"));
const WAHRHEIT = JSON.parse(readFileSync("ausgabe/briefe/wahrheit.json", "utf8"));
const norm = (s) => s.normalize("NFC").replace(/[–—‐‑−]/g, "-").replace(/[„“”"]/g, '"').replace(/[‚‘’']/g, "'").replace(/\s+/g, " ").trim();
function levenshtein(a, b) { if (a.length < b.length) [a, b] = [b, a]; let p = new Int32Array(b.length + 1), c = new Int32Array(b.length + 1); for (let j = 0; j <= b.length; j++) p[j] = j;
  for (let i = 1; i <= a.length; i++) { c[0] = i; const ca = a.charCodeAt(i - 1); for (let j = 1; j <= b.length; j++) { const k = p[j - 1] + (ca === b.charCodeAt(j - 1) ? 0 : 1), d = p[j] + 1, e = c[j - 1] + 1; c[j] = k < d ? (k < e ? k : e) : (d < e ? d : e); } [p, c] = [c, p]; } return p[b.length]; }
const wortFehler = (w, o) => { const z = new Map(); for (const x of o.split(" ")) z.set(x, (z.get(x) || 0) + 1); const ws = w.split(" "); let f = 0; for (const x of ws) { const n = z.get(x) || 0; if (n) z.set(x, n - 1); else f++; } return f / ws.length; };
const ergebnis = JSON.parse(readFileSync("ausgabe/ergebnis.json", "utf8"));
const neu = [];
for (const e of ein) {
  const s = WAHRHEIT.find((x) => x.datei === e.datei); if (!s) continue;
  // Lesereihenfolge: ML Kit liefert Blöcke; wie bei den anderen nach Lage sortiert (oben→unten, in einer Höhe links→rechts)
  const z = [...e.zeilen].sort((a, b) => (Math.abs(a.y - b.y) < Math.min(a.h, b.h) * 0.5 ? a.x - b.x : a.y - b.y));
  const ocr = norm(z.map((x) => x.text).join(" ")), wahr = norm(s.text), ohne = ocr.replace(/\s+/g, "");
  neu.push({ verfahren: e.satz === "vor" ? "W_mlkit_vor" : "V_mlkit", datei: s.datei, id: s.id, stufe: s.stufe, cer: levenshtein(wahr, ocr) / wahr.length, wer: wortFehler(wahr, ocr),
    felder: Object.fromEntries(Object.entries(s.felder).map(([k, v]) => [k, ohne.includes(v.replace(/\s+/g, ""))])), msVor: 0, msOcr: e.ms, px: [e.breite, e.hoehe], ocr, emulator: true });
}
ergebnis.einzeln = [...ergebnis.einzeln.filter((x) => !/^[VW]_mlkit/.test(x.verfahren)), ...neu];
writeFileSync("ausgabe/ergebnis.json", JSON.stringify(ergebnis, null, 1));
for (const v of ["V_mlkit", "W_mlkit_vor"]) { const r = neu.filter((x) => x.verfahren === v); if (!r.length) continue; const m = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const f = r.flatMap((x) => Object.values(x.felder)); console.log(v, `CER ${(m(r.map((x) => x.cer)) * 100).toFixed(1)} % (mittel ${(m(r.filter((x) => x.stufe === "mittel").map((x) => x.cer)) * 100).toFixed(1)} / stark ${(m(r.filter((x) => x.stufe === "stark").map((x) => x.cer)) * 100).toFixed(1)})`, `Wort ${(m(r.map((x) => x.wer)) * 100).toFixed(1)} %`, `Felder ${f.filter(Boolean).length}/${f.length}`, `Zeit Median ${r.map((x) => x.msOcr).sort((a, b) => a - b)[r.length >> 1]} ms (Emulator)`); }
// Für das Protokoll des Laufs (Anhänge sind von der Messsitzung aus nicht abrufbar): je Seite eine Zeile und das Ergebnis kompakt.
for (const x of neu) console.log("SEITE", x.verfahren, x.datei, (x.cer * 100).toFixed(1), (x.wer * 100).toFixed(1), x.msOcr, Object.entries(x.felder).filter(([, v]) => !v).map(([k]) => k).join(",") || "-");
console.log("ERGEBNIS-JSON " + Buffer.from(JSON.stringify(neu)).toString("base64"));
