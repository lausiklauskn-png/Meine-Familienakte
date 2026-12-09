#!/usr/bin/env node
// E-Mail-Technik von Private Brain Pro in der Familienakte (Klaus 30.11.2026: „nur die E-Mail-Technik, unsichtbar, die Akte bleibt der
// einzige Speicher“). Holt die Mail-Bausteine byte-gleich aus einem festen Stand von Private Brain Pro nach public/apps/pb-mail/
// (Lage wie in dessen App-Paket www/: native/*.js an die Wurzel, assets/ und modules/ wie dort) und die Java-Teile nach android/.
// Nie von Hand ändern, nur hiermit:
//   node tools/pbmail-nachziehen.mjs --quelle ../Privat-Brain-Pro [--stand <commit>]   holt und schreibt den Pin
//   node tools/pbmail-nachziehen.mjs --pruefen                                         vergleicht mit dem Pin
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const WURZEL = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PIN = join(WURZEL, "public/apps/pb-mail/HERKUNFT.json");
const WEB = "public/apps/pb-mail/";
const JAVA_QUELLE = "android/app/src/main/java/de/familyprojekt/privatebrain/pro/";
// Web: Quelle in Private Brain Pro → Ziel unter public/apps/pb-mail/
const NATIV = ["native-mail.js", "native-mail-view.js", "native-mail-folders.js", "native-mail-expiry.js", "native-unsubscribe.js",
  "native-mail-aufbewahrung.js", "native-mail-index.js", "native-mail-ai.js", "native-activity.js", "native-text-input.js", "native-protect.js", "native-check.js",
  "native-ocr.js", "native-ocr.css", "native.css", "design-tokens.css", "design-layout.css", "mail-ai-layout.css", "activity-layout.css",
  "native-content-icons.css", "native-toolbar.js", "native-panes.js", "panes-layout.css", "pb-arrange.js", "pb-arrange.css",
  "native-help.js", "help-layout.css", "native-theme.js", "native-theme-early.js",
  // Postfach im Handyformat (Klaus 07.12.2026, Private Brain Pro 1.0.72): Ebenen, ein Zurück, einklappbare Ordner.
  "mail-ebenen.css"];
const WEB_DATEIEN = [
  ...NATIV.map((n) => [`native/${n}`, n]),
  // Arbeitstisch (07.12.2026): „An <Akte>“ mit Anhängen einzeln – akte.js und akte-mail.js laden vor live-mail.js.
  ...["assets/mail-workspace.js", "assets/mail-workspace.css", "assets/akte.js", "assets/akte-mail.js", "assets/arbeitstisch.css", "assets/live-mail.js", "modules/25_pseudonym.js", "modules/pruefer.js",
    "modules/pruefer-formate.js", "modules/pruefer-anhang.js", "modules/pruefer-mail.js", "assets/pseudokern/rueckweg.js",
    "assets/pseudokern/zeichen.js", "LICENSE"].map((p) => [p, p]),
];

const sha = (b) => createHash("sha256").update(b).digest("hex");
const args = process.argv.slice(2);
const wert = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };

function javaListe(quelle, stand) {
  return execFileSync("git", ["ls-tree", "--name-only", stand, JAVA_QUELLE], { cwd: quelle, encoding: "utf8" }).split("\n").filter((p) => p.endsWith(".java"));
}

if (args.includes("--pruefen")) {
  const pin = JSON.parse(readFileSync(PIN, "utf8"));
  const fehler = Object.entries(pin.dateien).filter(([ziel, h]) => !existsSync(join(WURZEL, ziel)) || sha(readFileSync(join(WURZEL, ziel))) !== h).map(([z]) => z);
  if (fehler.length) { console.error("pb-mail weicht vom Pin ab:\n  " + fehler.join("\n  ")); process.exit(1); }
  console.log(`pb-mail: ${Object.keys(pin.dateien).length} Dateien gleich Private Brain Pro @ ${pin.stand.slice(0, 7)}`);
} else {
  const quelle = resolve(wert("--quelle") || "../Privat-Brain-Pro");
  const stand = execFileSync("git", ["rev-parse", wert("--stand") || "HEAD"], { cwd: quelle, encoding: "utf8" }).trim();
  const zeige = (p) => execFileSync("git", ["show", `${stand}:${p}`], { cwd: quelle, maxBuffer: 64 << 20 });
  const dateien = {};
  const schreib = (von, ziel) => { const b = zeige(von); mkdirSync(dirname(join(WURZEL, ziel)), { recursive: true }); writeFileSync(join(WURZEL, ziel), b); dateien[ziel] = sha(b); };
  for (const [von, nach] of WEB_DATEIEN) schreib(von, WEB + nach);
  // Sortier-Kern (ki-sortieren.js und was es lädt) ganz, wie in Private Brain Pro.
  for (const p of execFileSync("git", ["ls-tree", "--name-only", stand, "assets/sortierkern/"], { cwd: quelle, encoding: "utf8" }).split("\n").filter((p) => p.endsWith(".js"))) schreib(p, WEB + p);
  // Maske der Familienakte (Klaus 01.12.2026, „KI beim Schreiben“ lädt sie): die JS-Fassung aus Private Brain Pro, wie dort.
  for (const p of execFileSync("git", ["ls-tree", "--name-only", stand, "assets/maske/"], { cwd: quelle, encoding: "utf8" }).split("\n").filter((p) => p.endsWith(".js"))) schreib(p, WEB + p);
  for (const p of javaListe(quelle, stand)) schreib(p, p);
  for (const p of execFileSync("git", ["ls-tree", "-r", "--name-only", stand, "android/app/src/main/java/de/familyprojekt/hintergrund/"], { cwd: quelle, encoding: "utf8" }).split("\n").filter(Boolean)) schreib(p, p);
  // Gestaltung der Hauptseite von Private Brain Pro: ihre <style>-Blöcke wortgleich als eigene Datei (sonst steht das Postfach ungestaltet da).
  const seite = zeige("index.html").toString("utf8");
  const stil = Buffer.from([...seite.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n"), "utf8");
  writeFileSync(join(WURZEL, WEB + "pb-stil.css"), stil); dateien[WEB + "pb-stil.css"] = sha(stil);
  // Schriften, die dieser Stil lädt (selbst gehostet).
  for (const p of execFileSync("git", ["ls-tree", "-r", "--name-only", stand, "assets/fonts/"], { cwd: quelle, encoding: "utf8" }).split("\n").filter(Boolean)) schreib(p, WEB + p);
  writeFileSync(PIN, JSON.stringify({ quelle: "lausiklauskn-png/Privat-Brain-Pro", stand, dateien }, null, 2) + "\n");
  console.log(`pb-mail: ${Object.keys(dateien).length} Dateien von Private Brain Pro @ ${stand.slice(0, 7)}`);
}
