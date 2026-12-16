// Fährt alle Oberflächenproben unter tests/ui/*.test.mjs nacheinander. Rückgabe 1, wenn eine rot ist.
// Aufruf: node tests/run-ui.mjs [Filter]   – Filter = Teil des Dateinamens.
// 2.28.122 (HS4 16.12.2026: die Proben brauchten zusammen ≈ 95 min, die CI-Grenze ist 100): UI_TEIL=k/n fährt nur Teil k von n.
// Verteilt wird nach gemessener Dauer (tests/ui-dauer.json, Sekunden je Probe aus einem CI-Lauf; unbekannte Proben zählen DAUER_UNBEKANNT),
// nicht nach Anzahl: die längste zuerst in den jeweils leichtesten Teil. Die Teilung hängt nur von der Liste ab, nicht vom Filter.
// UI_LISTE=1 zeigt die Teilung, ohne etwas zu fahren.
import { spawn } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const hier = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(hier, "ui");
const filter = process.argv[2] || "";
const alle = readdirSync(dir).filter((f) => f.endsWith(".test.mjs")).sort();
const DAUER_UNBEKANNT = 30;

/** Teil k von n (1-basiert) nach gemessener Dauer. */
function teilen(dateien, dauer, k, n) {
  const teile = Array.from({ length: n }, () => ({ summe: 0, dateien: [] }));
  const reihe = [...dateien].sort((a, b) => (dauer[b] ?? DAUER_UNBEKANNT) - (dauer[a] ?? DAUER_UNBEKANNT) || a.localeCompare(b));
  for (const f of reihe) { const t = teile.reduce((m, x) => (x.summe < m.summe ? x : m)); t.dateien.push(f); t.summe += dauer[f] ?? DAUER_UNBEKANNT; }
  return { dateien: teile[k - 1].dateien.sort(), summen: teile.map((t) => t.summe) };
}

let auswahl = alle;
const teil = /^(\d+)\/(\d+)$/.exec(process.env.UI_TEIL || "");
if (teil) {
  const k = Number(teil[1]), n = Number(teil[2]);
  if (!(k >= 1 && k <= n)) { console.error(`UI_TEIL ungültig: ${process.env.UI_TEIL}`); process.exit(2); }
  let dauer = {}; try { dauer = JSON.parse(readFileSync(path.join(hier, "ui-dauer.json"), "utf8")); } catch { /* ohne Messung: alle gleich schwer */ }
  const t = teilen(alle, dauer, k, n);
  auswahl = t.dateien;
  console.log(`Teil ${k}/${n}: ${auswahl.length} von ${alle.length} Proben, geschätzt ${Math.round(t.summen[k - 1] / 60)} min (Teile: ${t.summen.map((s) => Math.round(s / 60)).join(" / ")} min)`);
}
const files = auswahl.filter((f) => f.includes(filter));
if (process.env.UI_LISTE) { console.log(files.join("\n")); process.exit(0); }
if (!files.length) {
  if (teil && filter && alle.some((f) => f.includes(filter))) { console.log(`„${filter}“ liegt nicht in diesem Teil.`); process.exit(0); }
  console.error("Keine Proben gefunden."); process.exit(2);
}
let failed = 0;
for (const file of files) {
  console.log(`\n=== ${file} ===`);
  const code = await new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(dir, file)], { stdio: "inherit", env: process.env });
    child.on("exit", (c) => resolve(c ?? 1));
  });
  if (code !== 0) { failed++; console.log(`✗ ${file} → Rückgabe ${code}`); }
}
console.log(`\n${files.length - failed}/${files.length} Proben grün`);
process.exit(failed ? 1 : 0);
