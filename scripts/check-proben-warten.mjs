// 2.28.138: `waitForFunction(async …)` in den Proben wartet nicht – das Versprechen selbst gilt als wahr, die Probe läuft sofort weiter und ist mal grün, mal rot. Dafür gibt es `wartenBis` (tests/ui/_harness.mjs).
import { readFileSync, readdirSync } from "node:fs";
const MUSTER = /waitForFunction\(\s*(?:async\b|\([^)]*\)\s*=>\s*new Promise\b|(?:fn|bedingung)\b)/, dateien = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? dateien(`${d}/${e.name}`) : /\.m?js$/.test(e.name) ? [`${d}/${e.name}`] : []);
if (!MUSTER.test("await page.waitForFunction(async () => 1)") || MUSTER.test("await page.waitForFunction(() => 1)") || !MUSTER.test("page.waitForFunction(() => new Promise((ok) => ok(0)))")) { console.log("🔴 Gegenprobe"); process.exit(1); }
const funde = dateien("tests").filter((f) => readFileSync(f, "utf8").split("\n").some((z) => MUSTER.test(z) && !/^\s*(?:\*|\/\/|\/\*)/.test(z)));
if (funde.length) { console.log(`🔴 waitForFunction(async …) wartet nicht: ${funde.join(", ")}`); process.exit(1); }
console.log("🟢 Proben warten richtig (kein waitForFunction(async …); Gegenprobe erkannt)");
