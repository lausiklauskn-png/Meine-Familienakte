// Gemeinsamer Lesekern aus Workflow PDF Pro (native/lesekern/: Seiten putzen, PaddleOCR „Genau“, Tesseract-Rückfall, Wortebene).
// QUELLE IST WORKFLOW PDF PRO – hier nie von Hand ändern. Übernehmen:
//   node tools/lesekern-nachziehen.mjs --quelle ../Workflow-PDF-Pro --stand <commit>
// Prüfen (auch in check:herkunft): node tools/lesekern-nachziehen.mjs --pruefen
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ziel = path.join(root, "public/lesekern");
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");

function pruefen() {
  let rot = 0;
  const pin = JSON.parse(readFileSync(path.join(ziel, "PIN.json"), "utf8"));
  const h = path.join(ziel, "HERKUNFT.json");
  if (sha(h) !== pin.herkunftSha256) { rot++; console.log(`🔴 public/lesekern/HERKUNFT.json weicht ab`); }
  const herkunft = JSON.parse(readFileSync(h, "utf8"));
  for (const [datei, d] of Object.entries(herkunft.dateien)) {
    const f = path.join(ziel, datei);
    if (!existsSync(f)) { rot++; console.log(`🔴 public/lesekern/${datei} fehlt`); continue; }
    const ist = sha(f);
    if (ist === d.sha256) console.log(`🟢 public/lesekern/${datei} byte-gleich mit ${pin.quelle}/native/lesekern/${datei} @ ${pin.commit.slice(0, 7)}`);
    else { rot++; console.log(`🔴 public/lesekern/${datei} weicht ab: ${ist} statt ${d.sha256}`); }
  }
  return rot;
}

if (process.argv.includes("--pruefen")) process.exit(pruefen() ? 1 : 0);
const quelle = path.resolve(arg("--quelle") || path.join(root, "../Workflow-PDF-Pro"), "native/lesekern");
const stand = arg("--stand"); if (!stand) { console.error("--stand <commit> fehlt"); process.exit(2); }
const herkunft = JSON.parse(readFileSync(path.join(quelle, "HERKUNFT.json"), "utf8"));
for (const datei of ["HERKUNFT.json", ...Object.keys(herkunft.dateien)]) {
  const von = path.join(quelle, datei), nach = path.join(ziel, datei);
  if (datei !== "HERKUNFT.json" && sha(von) !== herkunft.dateien[datei].sha256) { console.error(`Quelle ${datei} passt nicht zu ihrer HERKUNFT.json`); process.exit(1); }
  mkdirSync(path.dirname(nach), { recursive: true }); copyFileSync(von, nach);
}
writeFileSync(path.join(ziel, "PIN.json"), JSON.stringify({ _: "Pin der Familienakte für den Lesekern aus Workflow PDF Pro. Nur über tools/lesekern-nachziehen.mjs ändern.", quelle: "lausiklauskn-png/Workflow-PDF-Pro", commit: stand, herkunftSha256: sha(path.join(ziel, "HERKUNFT.json")), am: new Date().toISOString().slice(0, 10) }, null, 2) + "\n");
console.log(`Lesekern @ ${stand.slice(0, 7)} übernommen (${Object.keys(herkunft.dateien).length} Dateien).`);
process.exit(pruefen() ? 1 : 0);
