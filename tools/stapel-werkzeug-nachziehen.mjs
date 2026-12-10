// Stapel-Werkzeug (stapel-werkzeug/: Kern, Lese-Dienste, PDF-Leser, Oberfläche, KI-Einordnen) – gemeinsames Paket ohne App-Namen.
// MEISTER IST DIE FAMILIENAKTE (Repo lausiklauskn-png/Meine-Familienakte). Andere Apps (Datei-Organizer, Private Akte) übernehmen es
// byte-gleich und schließen es über ihren eigenen Anschluss an (stapel-werkzeug/anschluss.ts) – nie in der Kopie ändern.
//
// In der Familienakte (Meister):
//   node tools/stapel-werkzeug-nachziehen.mjs --manifest   → stapel-werkzeug/PAKET.json neu (Dateien mit SHA-256)
//   node tools/stapel-werkzeug-nachziehen.mjs --pruefen    → Dateien = PAKET.json (auch in check:herkunft)
// In einer anderen App (dieses Skript nach tools/ kopieren):
//   node tools/stapel-werkzeug-nachziehen.mjs --quelle ../Meine-Familienakte --stand <commit>
//     → holt jede Datei aus PAKET.json genau dieses Commits (git show), prüft SHA-256, schreibt stapel-werkzeug/ und den Pin
//       stapel-werkzeug/HERKUNFT.json (Quelle, Commit, SHA-256 von PAKET.json und je Datei); Dateien, die nicht mehr dazugehören, gehen weg.
//   node tools/stapel-werkzeug-nachziehen.mjs --pruefen    → Dateien = Pin (byte-gleich, keine fremden Dateien)
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORDNER = "stapel-werkzeug";
const ziel = path.join(root, ORDNER);
const MEISTER = "lausiklauskn-png/Meine-Familienakte";
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const sha = (b) => createHash("sha256").update(b).digest("hex");
const PIN = "HERKUNFT.json", PAKET = "PAKET.json";

/** Alle Dateien des Pakets (ohne Pin und Manifest), relativ, sortiert. */
function dateienIm(ordner) {
  const out = [];
  const lauf = (rel) => { for (const n of readdirSync(path.join(ordner, rel))) { const r = rel ? `${rel}/${n}` : n; if (statSync(path.join(ordner, r)).isDirectory()) lauf(r); else if (r !== PIN && r !== PAKET) out.push(r); } };
  if (existsSync(ordner)) lauf("");
  return out.sort();
}

function manifest() {
  const dateien = Object.fromEntries(dateienIm(ziel).map((d) => [d, sha(readFileSync(path.join(ziel, d)))]));
  const paket = { _: "Stapel-Werkzeug – Inhalt des Pakets. Nur über tools/stapel-werkzeug-nachziehen.mjs --manifest ändern.",
    braucht: ["react", "lucide-react"], dateien };
  writeFileSync(path.join(ziel, PAKET), JSON.stringify(paket, null, 2) + "\n");
  console.log(`${ORDNER}/${PAKET}: ${Object.keys(dateien).length} Dateien.`);
}

function pruefen() {
  let rot = 0;
  const pinDatei = path.join(ziel, PIN);
  const istMeister = !existsSync(pinDatei);
  const soll = istMeister ? JSON.parse(readFileSync(path.join(ziel, PAKET), "utf8")).dateien : JSON.parse(readFileSync(pinDatei, "utf8")).dateien;
  const pin = istMeister ? null : JSON.parse(readFileSync(pinDatei, "utf8"));
  if (pin && sha(readFileSync(path.join(ziel, PAKET))) !== pin.paketSha256) { rot++; console.log(`🔴 ${ORDNER}/${PAKET} weicht vom Pin ab`); }
  const ist = dateienIm(ziel);
  for (const d of ist) if (!(d in soll)) { rot++; console.log(`🔴 ${ORDNER}/${d} gehört nicht zum Paket${istMeister ? " (--manifest vergessen?)" : ""}`); }
  for (const [d, h] of Object.entries(soll)) {
    const f = path.join(ziel, d);
    if (!existsSync(f)) { rot++; console.log(`🔴 ${ORDNER}/${d} fehlt`); continue; }
    const s = sha(readFileSync(f));
    if (s !== h) { rot++; console.log(`🔴 ${ORDNER}/${d} weicht ab${istMeister ? " – nach einer Änderung im Meister: --manifest" : ` – nie in der Kopie ändern (Pin ${pin.commit.slice(0, 7)})`}`); }
  }
  if (!rot) console.log(`🟢 ${ORDNER}: ${Object.keys(soll).length} Dateien ${istMeister ? "= PAKET.json (Meister)" : `byte-gleich mit ${pin.quelle} @ ${pin.commit.slice(0, 7)}`}`);
  return rot;
}

if (process.argv.includes("--manifest")) { manifest(); process.exit(pruefen() ? 1 : 0); }
if (process.argv.includes("--pruefen")) process.exit(pruefen() ? 1 : 0);

const quelle = path.resolve(arg("--quelle") || path.join(root, "../Meine-Familienakte"));
const stand = arg("--stand");
if (!stand || !/^[0-9a-f]{7,40}$/.test(stand)) { console.error("--stand <commit> fehlt (voller oder kurzer Commit-SHA)"); process.exit(2); }
if (path.resolve(quelle) === root) { console.error("Quelle und Ziel sind dasselbe Repo – im Meister nur --manifest/--pruefen."); process.exit(2); }
const voll = execFileSync("git", ["-C", quelle, "rev-parse", `${stand}^{commit}`], { encoding: "utf8" }).trim();
const zeigen = (rel) => execFileSync("git", ["-C", quelle, "show", `${voll}:${ORDNER}/${rel}`], { maxBuffer: 64 * 1024 * 1024 });
const paketRoh = zeigen(PAKET);
const paket = JSON.parse(paketRoh.toString("utf8"));
const neu = {};
for (const [d, h] of Object.entries(paket.dateien)) {
  const b = zeigen(d);
  if (sha(b) !== h) { console.error(`Quelle ${ORDNER}/${d} @ ${voll.slice(0, 7)} passt nicht zu ihrem PAKET.json – nichts übernommen.`); process.exit(1); }
  neu[d] = b;
}
for (const alt of dateienIm(ziel)) if (!(alt in neu)) rmSync(path.join(ziel, alt));
for (const [d, b] of Object.entries(neu)) { mkdirSync(path.dirname(path.join(ziel, d)), { recursive: true }); writeFileSync(path.join(ziel, d), b); }
writeFileSync(path.join(ziel, PAKET), paketRoh);
writeFileSync(path.join(ziel, PIN), JSON.stringify({ _: "Pin des Stapel-Werkzeugs. Nur über tools/stapel-werkzeug-nachziehen.mjs ändern.", quelle: MEISTER, commit: voll,
  paketSha256: sha(paketRoh), am: new Date().toISOString().slice(0, 10), dateien: paket.dateien }, null, 2) + "\n");
console.log(`Stapel-Werkzeug @ ${voll.slice(0, 7)} übernommen (${Object.keys(neu).length} Dateien). Braucht: ${(paket.braucht || []).join(", ")}.`);
process.exit(pruefen() ? 1 : 0);
