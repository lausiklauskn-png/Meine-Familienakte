// Fassungs-Erkennung des Datei-Organizers (lib/pdfkennung.ts) byte-gleich nach lib/pdfkennung/ (Gerätetest 03.12.2026, Punkt 12a).
// Nie von Hand ändern – nur über dieses Werkzeug. Pin: lib/pdfkennung/HERKUNFT.json; --pruefen vergleicht (läuft in check:herkunft).
// Aufruf: node tools/pdfkennung-nachziehen.mjs [--quelle ../Datei-Organizer] | --pruefen
import { createHash } from "node:crypto"; import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), ziel = path.join(root, "lib/pdfkennung");
const DATEI = "pdfkennung.ts", sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
if (process.argv.includes("--pruefen")) {
  const pin = JSON.parse(readFileSync(path.join(ziel, "HERKUNFT.json"), "utf8"));
  const ist = sha(path.join(ziel, DATEI));
  if (ist !== pin.dateien[DATEI]) { console.log(`🔴 lib/pdfkennung/${DATEI} weicht ab: ${ist} statt ${pin.dateien[DATEI]}`); process.exit(1); }
  console.log(`🟢 lib/pdfkennung/${DATEI} byte-gleich mit ${pin.quelle}/${pin.pfad}${DATEI} @ ${pin.commit.slice(0, 7)}`); process.exit(0);
}
const i = process.argv.indexOf("--quelle"), quelle = path.resolve(root, i > 0 ? process.argv[i + 1] : "../Datei-Organizer");
const git = (...a) => execFileSync("git", ["-C", quelle, ...a], { encoding: "utf8" }).trim();
if (git("status", "--porcelain", "--", `lib/${DATEI}`)) { console.error("Quelle hat ungesicherte Änderungen – erst dort einchecken."); process.exit(1); }
const commit = git("log", "-1", "--format=%H", "--", `lib/${DATEI}`); mkdirSync(ziel, { recursive: true });
copyFileSync(path.join(quelle, "lib", DATEI), path.join(ziel, DATEI));
writeFileSync(path.join(ziel, "HERKUNFT.json"), JSON.stringify({ quelle: "lausiklauskn-png/Datei-Organizer", pfad: "lib/", commit, stand: new Date().toISOString().slice(0, 10),
  hinweis: "byte-gleich; nie von Hand ändern, nur über tools/pdfkennung-nachziehen.mjs", dateien: { [DATEI]: sha(path.join(ziel, DATEI)) } }, null, 1) + "\n");
console.log(`${DATEI} aus Datei-Organizer @ ${commit.slice(0, 7)} nach lib/pdfkennung/`);
