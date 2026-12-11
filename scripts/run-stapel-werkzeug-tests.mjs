// Stapel-Werkzeug als gemeinsames Paket (stapel-werkzeug/): kein App-Name im Paket, keine Importe aus der App, Anschluss der Akte
// vollständig; Gegenproben: der Namensfinder findet einen eingeschmuggelten Namen, ein Anschluss ohne Namen wird abgewiesen.
// Byte-gleich nachziehen in anderen Apps: tools/stapel-werkzeug-nachziehen.mjs (Manifest stapel-werkzeug/PAKET.json, in check:herkunft).
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const paket = path.join(root, "stapel-werkzeug");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const dateien = []; const lauf = (d) => { for (const x of readdirSync(d)) { const v = path.join(d, x); if (statSync(v).isDirectory()) lauf(v); else dateien.push(v); } }; lauf(paket);

// 1 Namensprobe: kein App-Name (auch nicht klein/groß geschrieben) in irgendeiner Datei des Pakets
const NAMEN = /Familienakte|Private Akte|Datei-Organizer|Private Brain/i;
const namenFinden = (text) => text.split("\n").map((z, i) => NAMEN.test(z) ? i + 1 : 0).filter(Boolean);
// HERKUNFT.json (Pin in anderen Apps) nennt die Quelle – das ist kein Teil des Pakets
const funde = dateien.filter((f) => !/\.png$|HERKUNFT\.json$/.test(f)).flatMap((f) => namenFinden(readFileSync(f, "utf8")).map((z) => `${path.relative(root, f)}:${z}`));
assert.deepEqual(funde, [], `App-Namen im Paket: ${funde.join(", ")}`);
assert.deepEqual(namenFinden("const DB = \"FamilienakteStapelLesen1\";\nok"), [1], "Gegenprobe: Namensfinder findet einen eingeschmuggelten Namen");
assert.ok(namenFinden(readFileSync(path.join(root, "app/stapel-namen.ts"), "utf8")).length > 0, "die Namen stehen im Anschluss der Akte");
gruen(`Namensprobe: ${dateien.length} Dateien im Paket ohne App-Namen (Gegenprobe: eingeschmuggelter Name gefunden; Namen stehen im Anschluss app/stapel-namen.ts)`);

// 2 Keine Importe aus der App: nur innerhalb des Pakets, react, lucide-react
const fremd = dateien.filter((f) => /\.(ts|tsx)$/.test(f)).flatMap((f) => [...readFileSync(f, "utf8").matchAll(/(?:^|\n)\s*(?:import|export)[^;\n]*?from\s+["']([^"']+)["']/g)]
  .map((m) => m[1]).filter((q) => !(q.startsWith("./") || (q.startsWith("../") && path.resolve(path.dirname(f), q).startsWith(paket)) || q === "react" || q === "react-dom" || q === "lucide-react"))
  .map((q) => `${path.relative(root, f)} → ${q}`));
assert.deepEqual(fremd, [], `Importe aus der App: ${fremd.join(", ")}`);
gruen("Paket ohne Importe aus der App (nur eigene Dateien, react, lucide-react)");

// 3 Anschluss der Akte vollständig; Gegenprobe ohne Namen rot
const { anschlussPruefen } = await import("../stapel-werkzeug/anschluss.ts");
const { STAPEL_TEXTE, STAPEL_SPEICHER, STAPEL_PROGRAMM } = await import("../app/stapel-namen.ts");
const f = () => undefined;
const akte = { modus: "akte", texte: STAPEL_TEXTE, speicher: STAPEL_SPEICHER, ui: {}, dienste: {}, stand: {}, dateiVon: f, textVon: f, uebergeben: f, pdfLib: f, drucken: f, einordnen: {} };
assert.deepEqual(anschlussPruefen(akte), [], "Anschluss der Akte vollständig");
assert.equal(STAPEL_TEXTE.programm, STAPEL_PROGRAMM); assert.equal(STAPEL_TEXTE.trennblatt.pfad, "trennblatt-familienakte.pdf"); assert.equal(STAPEL_SPEICHER.stelle, "familienakte-stapel-stelle-v1");
const ohne = anschlussPruefen({ ...akte, texte: { ...STAPEL_TEXTE, programm: "", trennblatt: { pfad: "", dateiname: "" } }, speicher: { stelle: "" } });
assert.deepEqual(ohne, ["texte.programm", "texte.trennblatt.pfad", "texte.trennblatt.dateiname", "speicher.stelle"], `Gegenprobe ohne Namen: ${ohne}`);
assert.ok(anschlussPruefen({ ...akte, einordnen: undefined }).includes("einordnen"), "Modus akte braucht Einordnen");
assert.deepEqual(anschlussPruefen({ ...akte, modus: "organizer", einordnen: undefined, texte: { ...STAPEL_TEXTE, ablageZiel: "", ablageInfo: "", nichtBestaetigt: "" } }), [], "Modus organizer ohne Einordnen");
gruen("Anschluss der Akte vollständig (Programm, Trennblatt, Speicher-Schlüssel wie bis 2.28.115); Gegenprobe ohne Namen → abgewiesen");

console.log(`\nStapel-Werkzeug (Paket): ${n} grün`);
