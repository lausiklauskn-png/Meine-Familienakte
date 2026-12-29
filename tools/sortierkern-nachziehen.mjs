// Zieht den Sortier-Kern des Datei-Organizers byte-gleich nach lib/sortierkern/ (Gruppenregel 8: ein Kern, keine zweite Fassung).
// Nie von Hand ändern – nur über dieses Werkzeug. Pins: lib/sortierkern/HERKUNFT.json (geprüft von tools/herkunft-pruefen.mjs).
// Aufruf: node tools/sortierkern-nachziehen.mjs [--quelle ../datei-organizer]
import { createHash } from "node:crypto"; import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), i = process.argv.indexOf("--quelle");
const quelle = path.resolve(root, i > 0 ? process.argv[i + 1] : "../datei-organizer"), ziel = path.join(root, "lib/sortierkern");
// nur, was die Siebe brauchen (kein Einlesen von Dateien, kein PDF, kein ZIP – das macht die Familienakte selbst)
const DATEIEN = ["typen.ts", "kategorien.ts", "erkennen.ts", "gehalt.ts", "eml.ts", "lernen.ts", "wortmodell.ts", "wortmodell-daten.ts", "siebe.ts",
  // seit der rekursiven Verbesserung (Datei-Organizer 15.11.2026): gelernte Art, Absender- und Frist-Wahl
  "artmodell.ts", "artmodell-daten.ts", "absenderwahl.ts", "absenderwahl-daten.ts", "fristwahl.ts", "fristwahl-daten.ts",
  // HTML als lesbarer Text (Datei-Organizer 0.4.24, Klaus 21.11.2026)
  "htmltext.ts",
  // „Mit großer KI sortieren“: Auftrag, Plan-Prüfung, Lehrfall (Datei-Organizer, Klaus 28.11.2026)
  "ki-sortieren.ts", "lehrmodell.ts",
  // „Person = du“ und Personen der Akte in den Sieben (Datei-Organizer 2.28.124, DO #183)
  "personen.ts",
  // „Person = du“ (ich.ts) und Beträge mit Rolle (betraege.ts) – vom Kern importiert (Datei-Organizer 2.28.125, DO #184–#186)
  "ich.ts", "betraege.ts",
  // zweiter Betragsleser als Gegenprobe (aus BookLedgerPro, vom Kern importiert; Datei-Organizer 0.4.65, DO #259)
  "blp-betrag.ts",
  // Abgleich mit schon Ausgefülltem (Vorbild) und Bank aus der Bankleitzahl (Datei-Organizer 2.28.130, DO #196, #197)
  "vorbild.ts", "blz.ts", "blz-daten.ts",
  // Titel wandern mit: Titelmuster aus einem umbenannten Brief (Datei-Organizer 2.28.131, DO #202)
  "titelmuster.ts",
  // Vorzeichen der Beträge (Gutschrift/Lastschrift) – von betraege.ts importiert (Datei-Organizer, DO #200/#201)
  "vorzeichen.ts",
  // Konto/IBAN gemeinsam für Siebe und Vorbild (Datei-Organizer, DO #200)
  "konto.ts",
  // Summen-Reihe der Gehaltsabrechnungen und „Neu auswerten“ (Datei-Organizer 0.4.48, DO #210/#211)
  "lohnreihe.ts", "neu-auswerten.ts",
  // EIN Namensschema für Organizer und Akte (Datei-Organizer 0.4.59, DO #248)
  "namen.ts"];
const git = (...a) => execFileSync("git", ["-C", quelle, ...a], { encoding: "utf8" }).trim();
if (git("status", "--porcelain", "--", "lib")) { console.error("Quelle hat ungesicherte Änderungen in lib/ – erst dort einchecken."); process.exit(1); }
const commit = git("log", "-1", "--format=%H", "--", "lib"); mkdirSync(ziel, { recursive: true });
const dateien = {};
for (const d of DATEIEN) { copyFileSync(path.join(quelle, "lib", d), path.join(ziel, d)); dateien[d] = createHash("sha256").update(readFileSync(path.join(ziel, d))).digest("hex"); }
writeFileSync(path.join(ziel, "HERKUNFT.json"), JSON.stringify({ quelle: "lausiklauskn-png/Datei-Organizer", pfad: "lib/", commit, stand: new Date().toISOString().slice(0, 10), hinweis: "byte-gleich; nie von Hand ändern, nur über tools/sortierkern-nachziehen.mjs", dateien }, null, 1) + "\n");
console.log(`${DATEIEN.length} Dateien aus Datei-Organizer @ ${commit.slice(0, 7)} nach lib/sortierkern/`);

// Rückweg-Prüfung aus PseudoDoc (Quelle des Pseudo-Kerns, Klaus 28.11.2026) nach lib/pseudokern/ – nur die Teile ohne Maske
// (die Maske ist hier zu Hause). Aufruf mit --pseudodoc ../PseudoDoc (Vorgabe).
{
  const j = process.argv.indexOf("--pseudodoc");
  const pd = path.resolve(root, j > 0 ? process.argv[j + 1] : "../PseudoDoc"), pziel = path.join(root, "lib/pseudokern");
  const pgit = (...a) => execFileSync("git", ["-C", pd, ...a], { encoding: "utf8" }).trim();
  if (pgit("status", "--porcelain", "--", "lib/pseudo")) { console.error("PseudoDoc hat ungesicherte Änderungen in lib/pseudo/."); process.exit(1); }
  const pcommit = pgit("log", "-1", "--format=%H", "--", "lib/pseudo"); mkdirSync(pziel, { recursive: true });
  const pd_dateien = {};
  for (const d of ["rueckweg.ts", "zeichen.ts"]) { copyFileSync(path.join(pd, "lib/pseudo", d), path.join(pziel, d)); pd_dateien[d] = createHash("sha256").update(readFileSync(path.join(pziel, d))).digest("hex"); }
  writeFileSync(path.join(pziel, "HERKUNFT.json"), JSON.stringify({ quelle: "lausiklauskn-png/PseudoDoc", pfad: "lib/pseudo/", commit: pcommit, stand: new Date().toISOString().slice(0, 10), hinweis: "byte-gleich; nie von Hand ändern, nur über tools/sortierkern-nachziehen.mjs", dateien: pd_dateien }, null, 1) + "\n");
  console.log(`2 Dateien aus PseudoDoc @ ${pcommit.slice(0, 7)} nach lib/pseudokern/`);
}
