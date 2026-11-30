// Zieht den Sprachkern (Whisper auf dem Gerät, gemeinsame Ablage, Sprache) byte-gleich aus Mein Rezeptbuch nach lib/sprachkern/
// (Auftrag Nachtsitzung 01.12.2026: eine Quelle, nie abschreiben). Nie von Hand ändern – nur über dieses Werkzeug.
// Pins: lib/sprachkern/HERKUNFT.json (geprüft von tools/herkunft-pruefen.mjs über --pruefen).
// Aufruf: node tools/sprachkern-nachziehen.mjs [--quelle ../Mein-Rezeptbuch] [--stand <commit>]   ·   --pruefen (nur vergleichen)
import { createHash } from "node:crypto"; import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), ziel = path.join(root, "lib/sprachkern");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const DATEIEN = ["sprache.mjs", "spracherkennung.mjs", "modellablage.mjs"], PFAD = "kern/oberflaeche/";
const sha = (b) => createHash("sha256").update(b).digest("hex");
if (process.argv.includes("--pruefen")) {
  const pin = JSON.parse(readFileSync(path.join(ziel, "HERKUNFT.json"), "utf8")); let rot = 0;
  for (const d of DATEIEN) {
    const voll = path.join(ziel, d), ist = existsSync(voll) ? sha(readFileSync(voll)) : "fehlt";
    if (ist === pin.dateien[d]) console.log(`🟢 lib/sprachkern/${d} byte-gleich mit ${pin.quelle}/${pin.pfad}${d} @ ${pin.commit.slice(0, 7)}`);
    else { rot++; console.log(`🔴 lib/sprachkern/${d} weicht ab: ${ist} statt ${pin.dateien[d]}`); }
  }
  process.exit(rot ? 1 : 0);
}
const quelle = path.resolve(root, arg("--quelle", "../Mein-Rezeptbuch")), stand = arg("--stand", "origin/main");
const git = (...a) => execFileSync("git", ["-C", quelle, ...a], { maxBuffer: 1 << 26 });
const commit = git("rev-parse", stand).toString().trim(); mkdirSync(ziel, { recursive: true });
const dateien = {};
for (const d of DATEIEN) { const b = git("show", `${commit}:${PFAD}${d}`); writeFileSync(path.join(ziel, d), b); dateien[d] = sha(b); }
writeFileSync(path.join(ziel, "HERKUNFT.json"), JSON.stringify({ quelle: "lausiklauskn-png/Mein-Rezeptbuch", pfad: PFAD, commit, stand: new Date().toISOString().slice(0, 10),
  hinweis: "byte-gleich; nie von Hand ändern, nur über tools/sprachkern-nachziehen.mjs. Die *.d.mts daneben sind Typ-Hüllen der Familienakte (nicht gepinnt).", dateien }, null, 1) + "\n");
console.log(`${DATEIEN.length} Dateien aus Mein Rezeptbuch @ ${commit.slice(0, 7)} nach lib/sprachkern/`);
