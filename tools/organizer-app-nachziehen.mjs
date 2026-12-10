#!/usr/bin/env node
// tools/organizer-app-nachziehen.mjs — der Datei-Organizer als Klon in der Familienakte (HS2 10.12.2026, Block B3).
// Holt app/ des Datei-Organizers byte-gleich aus EINEM festen Commit nach public/apps/organizer/ – ohne die Discovery-Filme und
// -Seite (die Akte hat ihre eigene Discovery), ohne Service Worker, ohne die eigene App „Pseudonymisierer“ und ohne den eigenen
// Lesekern: der liegt byte-gleich schon unter public/lesekern/ (geprüft: jede Datei des Organizer-Lesekerns muss dort gleich sein,
// sonst bricht das Werkzeug ab); die Brücke leitet ihn dorthin um. Nur index.html trägt die kontrollierte Abweichung
// (Brücke als erstes Skript, Farben der Akte als letztes Stylesheet).
// Nie von Hand ändern, nur hiermit:
//   node tools/organizer-app-nachziehen.mjs --quelle ../Datei-Organizer --stand <commit>   holt und schreibt den Pin
//   node tools/organizer-app-nachziehen.mjs --pruefen                                      vergleicht mit dem Pin (check:herkunft)
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const WURZEL = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const ZIEL = "public/apps/organizer";
const PIN = join(WURZEL, "public/apps/organizer.herkunft.json");
export const BRUECKE_ZEILE = '<script src="../fa-organizer-bruecke.js?v=1"></script>';
export const THEMA_ZEILE = '<link rel="stylesheet" href="../fa-organizer-thema.css?v=1">';
const sha = (b) => createHash("sha256").update(b).digest("hex");

/** Was nicht in die Akte kommt (Pfade relativ zu app/). */
export function ausgenommen(rel) {
  return /^discovery[-.]/.test(rel) || rel.startsWith("discovery-ton/") || rel.startsWith("vendor/lesekern/") || rel === "sw.js"
    || /^pseudonymisierer[-.]/.test(rel) || rel.startsWith("assets/pseudonymisierer-");
}

/** Die eine Abweichung: Brücke vor jedem Skript, Farben der Akte zuletzt. Wirft, wenn index.html anders gebaut ist (nicht raten). */
export function patchIndex(html) {
  const s = String(html);
  const charset = /<meta charset="utf-8"\s*\/?>/i;
  if (!charset.test(s)) throw new Error("index.html: <meta charset> fehlt");
  if (!s.includes("</head>")) throw new Error("index.html: </head> fehlt");
  if (s.includes(BRUECKE_ZEILE)) throw new Error("index.html: ist schon gepatcht");
  if (s.indexOf("<script") < s.search(charset)) throw new Error("index.html: Skript vor <meta charset>");
  return s.replace(charset, (m) => m + "\n" + BRUECKE_ZEILE).replace("</head>", THEMA_ZEILE + "\n</head>");
}
export function istGepatcht(html) {
  const s = String(html);
  return s.includes(BRUECKE_ZEILE) && s.includes(THEMA_ZEILE) && s.indexOf("<script") === s.indexOf(BRUECKE_ZEILE)
    && s.lastIndexOf('<link rel="stylesheet"') === s.indexOf(THEMA_ZEILE);
}

function pruefen() {
  const pin = JSON.parse(readFileSync(PIN, "utf8"));
  const fehler = Object.entries(pin.dateien).filter(([rel, h]) => !existsSync(join(WURZEL, ZIEL, rel)) || sha(readFileSync(join(WURZEL, ZIEL, rel))) !== h).map(([r]) => r);
  if (!istGepatcht(readFileSync(join(WURZEL, ZIEL, "index.html"), "utf8"))) fehler.push("index.html (Abweichung fehlt)");
  // Der umgeleitete Lesekern muss weiter derselbe sein.
  for (const [rel, h] of Object.entries(pin.lesekern || {})) if (!existsSync(join(WURZEL, "public/lesekern", rel)) || sha(readFileSync(join(WURZEL, "public/lesekern", rel))) !== h) fehler.push("public/lesekern/" + rel + " (Organizer erwartet anderen Lesekern)");
  if (fehler.length) { console.error("Organizer-Klon weicht vom Pin ab:\n  " + fehler.join("\n  ")); process.exit(1); }
  console.log(`Organizer-Klon: ${Object.keys(pin.dateien).length} Dateien gleich Datei-Organizer @ ${pin.stand.slice(0, 7)} (Lesekern ${Object.keys(pin.lesekern || {}).length} Dateien aus public/lesekern)`);
}

function holen(quelle, stand) {
  const git = (...a) => execFileSync("git", a, { cwd: quelle, maxBuffer: 256 << 20 });
  const commit = git("rev-parse", stand).toString().trim();
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error("Quell-Commit fehlt");
  const liste = git("ls-tree", "-r", "--name-only", commit, "app/").toString().split("\n").filter(Boolean).map((p) => p.slice(4));
  if (!liste.includes("index.html")) throw new Error("app/index.html fehlt im Quell-Commit");
  // Lesekern: jede Datei des Organizers muss in public/lesekern gleich sein.
  const lesekern = {}, anders = [];
  for (const rel of liste.filter((r) => r.startsWith("vendor/lesekern/"))) {
    const innen = rel.slice("vendor/lesekern/".length), b = git("show", `${commit}:app/${rel}`), h = sha(b);
    const hier = join(WURZEL, "public/lesekern", innen);
    if (!existsSync(hier) || sha(readFileSync(hier)) !== h) anders.push(innen);
    lesekern[innen] = h;
  }
  if (anders.length) throw new Error("Lesekern des Organizers ist nicht der der Akte – erst public/lesekern nachziehen:\n  " + anders.join("\n  "));
  const dateien = {}, vorbereitet = new Map();
  let abw = null;
  for (const rel of liste.filter((r) => !ausgenommen(r))) {
    let b = git("show", `${commit}:app/${rel}`);
    if (rel === "index.html") { const roh = b; b = Buffer.from(patchIndex(roh.toString("utf8")), "utf8"); abw = { quelle: sha(roh), aenderungen: ["Brücke der Akte als erstes Skript", "Farben der Akte als letztes Stylesheet"] }; }
    vorbereitet.set(rel, b); dateien[rel] = sha(b);
  }
  rmSync(join(WURZEL, ZIEL), { recursive: true, force: true });
  for (const [rel, b] of vorbereitet) { mkdirSync(dirname(join(WURZEL, ZIEL, rel)), { recursive: true }); writeFileSync(join(WURZEL, ZIEL, rel), b); }
  const groesse = [...vorbereitet.values()].reduce((s, b) => s + b.length, 0);
  writeFileSync(PIN, JSON.stringify({
    hinweis: "Byte-gleicher Klon von app/ des Datei-Organizers (ohne Discovery, Service Worker, Pseudonymisierer, eigenen Lesekern). Nur index.html trägt die Abweichung. Nachziehen mit node tools/organizer-app-nachziehen.mjs – nie von Hand. Familienakte-eigen: public/apps/fa-organizer-bruecke.js, public/apps/fa-organizer-thema.css.",
    quelle: "lausiklauskn-png/Datei-Organizer", stand: commit, ordner: ZIEL, bytes: groesse, abweichungen: { "index.html": abw }, dateien, lesekern,
  }, null, 2) + "\n");
  console.log(`Organizer-Klon: ${Object.keys(dateien).length} Dateien (${(groesse / 1048576).toFixed(1)} MB) von Datei-Organizer @ ${commit.slice(0, 7)} → ${ZIEL}/`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), wert = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
  if (args.includes("--pruefen")) pruefen();
  else holen(resolve(wert("--quelle") || "../Datei-Organizer"), wert("--stand") || "HEAD");
}
