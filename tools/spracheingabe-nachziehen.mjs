#!/usr/bin/env node
// Spracheingabe aus dem Familienbüro Pro (Bauanleitung docs/BAUANLEITUNG_SPRACHEINGABE.md dort): drei Bausteine byte-gleich mit Pin.
//   node tools/spracheingabe-nachziehen.mjs [--quelle ../familienbuero-pro] [--stand <commit>]   übernimmt
//   node tools/spracheingabe-nachziehen.mjs --pruefen                                         vergleicht (in check:herkunft)
// Die Java-Vorlage trägt {appId}; ersetzt wird nur diese Marke (das Paket der Familienakte). Nie von Hand ändern.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PIN = path.join(root, "lib/sprache/HERKUNFT.json");
const APP_ID = "de.familyprojekt.familienakte";
const ZIELE = [
  { quelle: "handy/vorlagen/AndroidDiktatPlugin.java.vorlage", ziel: "android/app/src/main/java/de/familyprojekt/familienakte/AndroidDiktatPlugin.java", appId: true },
  { quelle: "lib/sprache/android-diktat.ts", ziel: "lib/sprache/android-diktat.ts" },
  { quelle: "lib/sprache/mikrofon.ts", ziel: "lib/sprache/mikrofon.ts" },
];
const sha = (b) => createHash("sha256").update(b).digest("hex");
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
if (process.argv.includes("--pruefen")) {
  const pin = JSON.parse(readFileSync(PIN, "utf8")); let rot = 0;
  for (const z of ZIELE) {
    const inhalt = readFileSync(path.join(root, z.ziel));
    const zurueck = z.appId ? Buffer.from(inhalt.toString("utf8").replace(`package ${APP_ID};`, "package {appId};")) : inhalt;
    const ist = sha(zurueck), soll = pin.dateien[z.quelle];
    if (ist === soll) console.log(`🟢 ${z.ziel} byte-gleich mit ${pin.quelle}/${z.quelle} @ ${pin.commit.slice(0, 7)}`);
    else { rot++; console.log(`🔴 ${z.ziel} weicht ab: ${ist} statt ${soll}`); }
  }
  process.exit(rot ? 1 : 0);
}
const quelle = path.resolve(arg("--quelle") || path.join(root, "../familienbuero-pro"));
const stand = arg("--stand") || "HEAD";
const commit = execFileSync("git", ["-C", quelle, "rev-parse", stand], { encoding: "utf8" }).trim();
const dateien = {};
for (const z of ZIELE) {
  const b = execFileSync("git", ["-C", quelle, "show", `${commit}:${z.quelle}`]);
  dateien[z.quelle] = sha(b);
  const raus = z.appId ? Buffer.from(b.toString("utf8").replace("package {appId};", `package ${APP_ID};`)) : b;
  mkdirSync(path.dirname(path.join(root, z.ziel)), { recursive: true });
  writeFileSync(path.join(root, z.ziel), raus);
  console.log(`übernommen: ${z.quelle} → ${z.ziel} (${dateien[z.quelle].slice(0, 12)}…)`);
}
writeFileSync(PIN, JSON.stringify({ quelle: "lausiklauskn-png/Familienbuero-Pro", commit, stand: new Date().toISOString().slice(0, 10), bauanleitung: "docs/BAUANLEITUNG_SPRACHEINGABE.md", dateien }, null, 2) + "\n");
