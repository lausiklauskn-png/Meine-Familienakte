// 2.28.138 (HS5 22.12.2026, Fund Private Akte): ältere Android-WebViews kennen manche CSS-Schreibweise nicht und lassen dann die ganze Regel fallen.
//  a) „@media (width <= 900px)“ (erst Chrome 104): das Handy bekäme die Ansicht des Rechners. Der Bau darf „max-width“ nicht umschreiben. Geprüft in ALLEN gebauten Dateien, auch den Klonen.
//  b) „100dvh“ (erst Chrome 108) ohne Ersatzwert „vh“ davor: die Höhe fiele weg. Geprüft in den eigenen Seiten.
// Aufruf nach dem Bau; `--gegenprobe` setzt je einen Verstoß ein und muss ROT melden.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";

const wurzel = "dist";
const BEREICH = /@(?:media|container)[^{;]*\(\s*(?:(?:width|height)\s*[<>]|[\d.]+(?:px|r?em)\s*[<>])[^{]*\{/g;
const FENSTERHOEHE = /(?<![\w-])((?:max-|min-)?(?:height|block-size)|top|bottom|inset)\s*:\s*[^;{}]*\d[dsl]v[hwb]\b/g;
const EIGEN = (r) => /^assets\/|^native\/|^apps\/(?:fa-|stapel-labor\/)|^index\.html$/.test(r);

/** Regeln einer Datei: Rumpf jeder innersten Klammer, ohne @supports-Blöcke (die schützen sich selbst). */
export function verstoesse(name, css, eigen = true) {
  const aus = [];
  for (const m of css.matchAll(BEREICH)) aus.push(`${name}: ${m[0].slice(0, 80)}`);
  if (!eigen) return aus;
  for (const m of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    if (/@supports[^{]*\d[dsl]vh/.test(css.slice(Math.max(0, m.index - 80), m.index + m[1].length + 1))) continue;
    for (const f of m[2].matchAll(FENSTERHOEHE)) {
      const davor = m[2].slice(0, f.index);
      if (!new RegExp(`(?:^|[;\\s])${f[1]}\\s*:\\s*[^;]*(?<![dsl])vh`).test(davor)) aus.push(`${name}: ${m[1].trim().slice(-60)} { ${f[0].slice(0, 60)} } ohne Ersatzwert in vh`);
    }
  }
  return aus;
}
function dateien(ordner, vor = "") {
  return readdirSync(path.join(wurzel, ordner), { withFileTypes: true }).flatMap((e) => { const r = vor ? `${vor}/${e.name}` : e.name; return e.isDirectory() ? dateien(path.join(ordner, e.name), r) : /\.(?:css|html)$/.test(e.name) ? [r] : []; });
}

if (process.argv.includes("--gegenprobe")) {
  const falsch = ["@media (width<=900px){.a{color:red}}", "@media (600px <= width <= 900px){.a{color:red}}", ".a{max-height:calc(100dvh - 8px)}", "@media (max-width:600px){.a{height:100svh}}"], richtig = ["@media(max-width:900px){.a{color:red}}", ".a{height:100vh;height:100dvh}", "@supports (height: 100dvh){.a{max-height:100dvh}}", ".a{width:calc(1px + 2px)}"];
  const still = falsch.filter((x) => !verstoesse("probe", x).length), zuViel = richtig.filter((x) => verstoesse("probe", x).length);
  if (still.length || zuViel.length) { console.log("🔴 Gegenprobe:", JSON.stringify({ still, zuViel })); process.exit(1); }
  console.log("🟢 Gegenprobe: vier Verstöße erkannt, vier erlaubte Schreibweisen bleiben");
} else {
  if (!existsSync(wurzel)) { console.log("🔴 dist fehlt – erst bauen."); process.exit(1); }
  const alle = dateien(""), funde = alle.flatMap((r) => verstoesse(r, readFileSync(path.join(wurzel, r), "utf8"), EIGEN(r)));
  if (!alle.some((r) => /^assets\/.*\.css$/.test(r))) { console.log("🔴 keine gebauten Stile gefunden"); process.exit(1); }
  if (funde.length) { console.log(`🔴 Ältere WebViews: ${funde.length} Stelle(n)\n${funde.slice(0, 30).join("\n")}`); process.exit(1); }
  console.log(`🟢 Ältere WebViews: ${alle.length} Dateien ohne neue Bereichs-Schreibweise, Fensterhöhen mit Ersatzwert`);
}
