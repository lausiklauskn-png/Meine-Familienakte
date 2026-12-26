#!/usr/bin/env node
// Gemeinsame Hintergrundaufgabe aller Pro-Apps (Paket de.familyprojekt.hintergrund, Quelle Private Brain Pro): Vordergrunddienst mit Mitteilung, Stand und
// „Anhalten“; der Prozessor bleibt bei dunklem Bildschirm wach und die WebView friert nicht ein. Byte-gleich, nie von Hand ändern, nur hiermit:
//   node tools/pro-hintergrund-nachziehen.mjs --quelle ../Privat-Brain-Pro --stand <commit>
// Prüft jede Datei gegen die Prüfsummen, die Private Brain Pro selbst führt (native/pro-bedienung-herkunft.json), und schreibt den Pin nach native/HERKUNFT.json.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const WURZEL = resolve(dirname(fileURLToPath(import.meta.url)), ".."), PIN = join(WURZEL, "native/HERKUNFT.json"), JAVA = "android/app/src/main/java/de/familyprojekt/hintergrund/";
const DATEIEN = [["native/pro-hintergrund.js", "public/native/pro-hintergrund.js"], ...["ProHintergrundPlugin.java", "ProHintergrundDienst.java"].map((n) => [JAVA + n, JAVA + n])];
const args = process.argv.slice(2), wert = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const quelle = resolve(wert("--quelle") || "../Privat-Brain-Pro"), git = (...a) => execFileSync("git", a, { cwd: quelle, maxBuffer: 64 << 20 });
const stand = git("rev-parse", wert("--stand") || "HEAD").toString().trim(), dort = JSON.parse(git("show", `${stand}:native/pro-bedienung-herkunft.json`).toString());
const pin = JSON.parse(readFileSync(PIN, "utf8"));
for (const [von, nach] of DATEIEN) {
  const b = git("show", `${stand}:${von}`), sha256 = createHash("sha256").update(b).digest("hex");
  if (dort.dateien[basename(von)] !== sha256) throw new Error(`${von} passt nicht zur Prüfsumme in Private Brain Pro @ ${stand.slice(0, 7)}`);
  mkdirSync(dirname(join(WURZEL, nach)), { recursive: true }); writeFileSync(join(WURZEL, nach), b);
  pin.dateien[nach] = { repo: "lausiklauskn-png/Privat-Brain-Pro", pfad: von, commit: stand, sha256, zweck: `Hintergrundaufgabe der Pro-Apps (Bausteine Fassung ${dort.fassung}): Sicherung und Übergabe laufen bei dunklem Bildschirm weiter` };
}
writeFileSync(PIN, JSON.stringify(pin, null, 2) + "\n");
console.log(`Hintergrundaufgabe: ${DATEIEN.length} Dateien @ Private Brain Pro ${stand.slice(0, 7)} (Bausteine Fassung ${dort.fassung})`);
