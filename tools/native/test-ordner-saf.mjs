// 2.28.142 (Gerätetest: Übergabe von 557 Dateien kam nicht voran): der gewählte Ordner in Android fragt je Ordner EINMAL, nicht je Datei.
// Läuft ohne Android: die echten Klassen SafAblage (gepinnt) und SafOrdner gegen einen nachgebauten Speicheranbieter, der jede Abfrage zählt
// (tools/native/java-probe-saf). „--gegenprobe“ nimmt den Weg bis 2.28.141 und muss rot werden.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const basis = "android/app/src/main/java/de/familyprojekt/", nachbau = "tools/native/java-probe-saf";
const alle = (o) => readdirSync(o, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? alle(`${o}/${e.name}`) : e.name.endsWith(".java") ? [`${o}/${e.name}`] : []);
const gegenprobe = process.argv.includes("--gegenprobe");
process.exitCode = 1;
const ort = mkdtempSync(path.join(tmpdir(), "fa-ordner-saf-"));
try {
  mkdirSync(path.join(ort, "k")); mkdirSync(path.join(ort, "d"));
  const bau = spawnSync("java", ["com.sun.tools.javac.Main", "-encoding", "UTF-8", "-d", path.join(ort, "k"), ...readdirSync(basis + "tresor").map((f) => basis + "tresor/" + f), basis + "familienakte/SafOrdner.java", ...alle(nachbau)], { stdio: "inherit" });
  // Das Plugin muss den neuen Weg auch benutzen (Liste, Nachsehen, Lesen, Aufräumen).
  const plugin = readFileSync(basis + "familienakte/FamilienakteOrdnerPlugin.java", "utf8");
  const fehlt = ["saf.liste(p)", "saf.info(p)", "saf.lesen(p, von, laenge)", "saf.dateiLoeschen(p, e)"].filter((x) => !plugin.includes(x));
  console.log(fehlt.length ? `✗ FamilienakteOrdnerPlugin benutzt nicht: ${fehlt.join(", ")}` : "✓ FamilienakteOrdnerPlugin geht über SafOrdner");
  if (bau.status === 0) {
    const lauf = spawnSync("java", ["-Dstdout.encoding=UTF-8", "-cp", path.join(ort, "k"), "de.familyprojekt.familienakte.OrdnerSafProbe", path.join(ort, "d"), ...(gegenprobe ? ["alt"] : [])], { stdio: "inherit" });
    if (gegenprobe) console.log(lauf.status === 1 ? "Gegenprobe: der alte Weg ist rot, wie verlangt." : "Gegenprobe NICHT rot!");
    process.exitCode = lauf.status === (gegenprobe ? 1 : 0) && !fehlt.length ? 0 : 1;
  }
} finally { rmSync(ort, { recursive: true, force: true }); }
