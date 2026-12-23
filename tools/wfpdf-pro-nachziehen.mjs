#!/usr/bin/env node
// tools/wfpdf-pro-nachziehen.mjs — gemeinsame Bausteine aus Workflow PDF Pro (native/) für den eingebetteten Klon von Workflow PDF
// (2.28.136, HS5/Klaus 22.12.2026; Übernahmeliste dort docs/UEBERNAHME-ANDERE-APPS.md). Ziel public/apps/wfpdf-pro/, geladen von der Brücke
// (public/apps/fa-wfpdf-bruecke.js, Abschnitt 5) — der Klon selbst bleibt byte-1:1. NIE von Hand ändern, nur in Workflow PDF Pro.
//   node tools/wfpdf-pro-nachziehen.mjs --quelle ../workflow-pdf-pro   # sauberer Klon auf dem gewünschten Stand
//   node tools/wfpdf-pro-nachziehen.mjs --quelle ../workflow-pdf-pro --stand <commit> --nur pro-pdf-rein.js   # nur ein vorab freigegebener Baustein
//   node tools/wfpdf-pro-nachziehen.mjs --pruefen                      # Pins vergleichen (läuft in check:herkunft)
// `dateien` sind byte-gleich. `ausschnitte` sind wortgleiche Stücke zwischen zwei Marken einer Quelldatei: native-ocr.js trägt den Knopf „OCR“ mit
// eigener Textschicht, den die Akte (noch) nicht übernimmt; gebraucht werden nur die Schreib-Helfer und die Tipp-Brücke. Fehlt eine Marke, bricht es ab.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), ZIEL = "public/apps/wfpdf-pro", ziel = path.join(root, ZIEL), PIN = path.join(ziel, "HERKUNFT.json");
export const DATEIEN = ["pro-pdf-rein.js", "native-pdf-rein.js", "pro-markieren.js", "pro-markieren.css", "pro-ziehen.js", "pro-zusammen.js", "pro-zusammen.css", "native-dokument.js", "native-dokument.css", "native-scan-gerade.js", "native-seiten-gerade.js",
  "schriften/NotoSansArabic-Regular.ttf", "schriften/OFL-NotoSansArabic.txt",
  // „Text ändern“ (1.0.33): Rechenkern mit Ersatzschriften (rund 7 MB, geholt erst beim Gebrauch) und die Bedienung in der Dokumentansicht. Der eigene Pin
  // des Kerns (textkern/HERKUNFT.json) kommt mit.
  "pro-text-aendern.js", "pro-text-aendern.css", ...["text-kern.js", "text-bild.js", "text-aendern.js", "text-umgebung.js", "HERKUNFT.json", "SCHNITTSTELLE.md"].map((n) => `textkern/${n}`),
  ...["LiberationSans", "LiberationSerif", "LiberationMono", "Carlito"].flatMap((f) => ["Regular", "Bold", "Italic", "BoldItalic"].map((s) => `textkern/schriften/${f}-${s}.ttf`)),
  "textkern/schriften/OFL-Liberation.txt", "textkern/schriften/OFL-Carlito.txt"];
export const AUSSCHNITTE = {
  "schreiben.js": { aus: "native-ocr.js", von: "  /* Datei ersetzen und den Seitentext in derselben Folge neu setzen", bis: "  /* ---------- Fassung vor der Textschicht" },
};
const sha = (b) => createHash("sha256").update(b).digest("hex");
const alle = (dir, vor = "") => readdirSync(dir).flatMap((n) => statSync(path.join(dir, n)).isDirectory() ? alle(path.join(dir, n), `${vor}${n}/`) : [`${vor}${n}`]);

export function ausschneiden(text, { aus, von, bis }) {
  const a = text.indexOf(von), b = text.indexOf(bis);
  if (a < 0 || b <= a || text.indexOf(von, a + 1) >= 0 || text.indexOf(bis, b + 1) >= 0) throw new Error(`${aus}: Marke des Ausschnitts nicht eindeutig gefunden`);
  return `/* Ausschnitt aus Workflow PDF Pro native/${aus}, wortgleich (tools/wfpdf-pro-nachziehen.mjs) — nie von Hand ändern. */\n(function () {\n  'use strict';\n${text.slice(a, b)}})();\n`;
}

function pruefen() {
  const pin = JSON.parse(readFileSync(PIN, "utf8")); let ab = 0;
  for (const [datei, soll] of Object.entries(pin.dateien)) {
    const voll = path.join(ziel, datei), ist = existsSync(voll) ? sha(readFileSync(voll)) : "fehlt";
    if (ist !== soll) { ab++; console.log(`🔴 ${ZIEL}/${datei} weicht ab: ${ist} statt ${soll}`); }
  }
  for (const datei of alle(ziel)) if (datei !== "HERKUNFT.json" && !(datei in pin.dateien)) { ab++; console.log(`🔴 ${ZIEL}/${datei} steht nicht in den Pins`); }
  for (const datei of [...DATEIEN, ...Object.keys(AUSSCHNITTE)]) if (!(datei in pin.dateien)) { ab++; console.log(`🔴 ${ZIEL}/${datei} fehlt in den Pins`); }
  if (!ab) console.log(`🟢 ${ZIEL}/ (${Object.keys(pin.dateien).length} Dateien) wie ${pin.quelle}/${pin.pfad} @ ${pin.commit.slice(0, 7)}`);
  return ab ? 1 : 0;
}

function nachziehen(klon) {
  const git = (...a) => execFileSync("git", a, { cwd: klon, encoding: "utf8" }).trim();
  if (git("status", "--porcelain", "--untracked-files=no")) throw new Error("Workflow PDF Pro hat nicht eingecheckte Änderungen");
  const commit = git("rev-parse", "HEAD"), lesen = (d) => readFileSync(path.join(klon, "native", d)), neu = new Map(), ausschnitte = {};
  for (const d of DATEIEN) neu.set(d, lesen(d));
  for (const [d, a] of Object.entries(AUSSCHNITTE)) { const roh = lesen(a.aus); neu.set(d, Buffer.from(ausschneiden(roh.toString("utf8"), a))); ausschnitte[d] = { aus: a.aus, quelle: sha(roh) }; }
  if (existsSync(ziel)) rmSync(ziel, { recursive: true });
  for (const [d, b] of neu) { mkdirSync(path.dirname(path.join(ziel, d)), { recursive: true }); writeFileSync(path.join(ziel, d), b); }
  writeFileSync(PIN, JSON.stringify({ hinweis: "Bausteine aus Workflow PDF Pro; nur mit tools/wfpdf-pro-nachziehen.mjs, nie von Hand ändern.", quelle: "lausiklauskn-png/Workflow-PDF-Pro", pfad: "native/", commit,
    dateien: Object.fromEntries([...neu].map(([d, b]) => [d, sha(b)])), ausschnitte }, null, 2) + "\n");
  console.log(`Workflow PDF Pro ${commit.slice(0, 7)}: ${neu.size} Dateien → ${ZIEL}/`);
}

/** Ein Baustein, der vor dem nächsten ganzen Nachzug freigegeben wurde: sein Stand steht einzeln im Pin (`einzeln`) und fällt mit dem ganzen Nachzug weg. */
function einzeln(klon, stand, namen) {
  const pin = JSON.parse(readFileSync(PIN, "utf8")), commit = execFileSync("git", ["rev-parse", `${stand}^{commit}`], { cwd: klon, encoding: "utf8" }).trim();
  for (const d of namen) {
    if (!DATEIEN.includes(d)) throw new Error(`${d} gehört nicht zu den übernommenen Bausteinen`);
    const b = execFileSync("git", ["show", `${commit}:native/${d}`], { cwd: klon, maxBuffer: 64 * 1024 * 1024 });
    writeFileSync(path.join(ziel, d), b); pin.dateien[d] = sha(b); pin.einzeln = { ...(pin.einzeln || {}), [d]: commit }; console.log(`${d} @ ${commit.slice(0, 7)} ${sha(b)}`);
  }
  writeFileSync(PIN, JSON.stringify(pin, null, 2) + "\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--pruefen")) process.exit(pruefen());
  const wert = (n) => { const k = process.argv.indexOf(n); return k > 0 ? process.argv[k + 1] : null; };
  if (wert("--nur")) { einzeln(path.resolve(wert("--quelle") || path.join(root, "../workflow-pdf-pro")), wert("--stand") || "HEAD", wert("--nur").split(",")); process.exit(pruefen()); }
  const i = process.argv.indexOf("--quelle"); nachziehen(path.resolve(i > 0 ? process.argv[i + 1] : path.join(root, "../workflow-pdf-pro")));
}
