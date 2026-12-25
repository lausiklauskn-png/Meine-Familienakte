// 2.28.144: Regel „wohin geht eine Übergabe“ (lib/gemeinsamer-tresor.ts). Alle Angaben erfunden.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { istGemeinsamerName, merkerLesen, tresorOrdnerName, uebergabeWeg, wohinText } from "../lib/gemeinsamer-tresor.ts";
let n = 0; const probe = (name, f) => { f(); n++; console.log("🟢", name); };
const eigener = { id: "tresor-a", status: "offen", ort: "SD/USB (1234-5678)/Meine Familienakte" }, ohne = merkerLesen(null, "tresor-a");
probe("Namen: der gemeinsame Tresor wird erkannt, auch mit früheren Namen; andere nicht", () => {
  for (const x of ["SD/USB (1234-5678)/Family_Projekt_de", "Gerät/Family-Projekt", "Gerät/x/Family-Projekt 2", "D:\\Family_Projekt_de", "family_projekt_de/"]) assert.ok(istGemeinsamerName(x), x);
  for (const x of ["SD/USB (1234-5678)/Meine Familienakte", "Gerät/Family-Projekt/Alt", "", undefined, "Mein Family_Projekt_de", "Family_Projekt_de alt"]) assert.ok(!istGemeinsamerName(x), String(x));
  assert.equal(tresorOrdnerName(eigener.ort), "Meine Familienakte");
});
probe("Akte in einem eigenen Tresor, Ziel-App war dort nie: fragen (Klaus' Fall)", () => {
  assert.equal(uebergabeWeg({ stand: eigener, ziel: "private-akte", merker: ohne, benutzt: false }), "fragen");
  assert.equal(uebergabeWeg({ stand: eigener, ziel: "private-akte", merker: ohne, benutzt: null }), "fragen");
});
probe("Kein Fenster, wenn es nicht nötig ist: gemeinsamer Name, Ziel-App benutzt den Tresor schon, Ort unbekannt", () => {
  assert.equal(uebergabeWeg({ stand: { ...eigener, ort: "SD/USB (1234-5678)/Family_Projekt_de" }, ziel: "private-akte", merker: ohne, benutzt: false }), "arbeitsplatz");
  assert.equal(uebergabeWeg({ stand: eigener, ziel: "private-akte", merker: ohne, benutzt: true }), "arbeitsplatz");
  assert.equal(uebergabeWeg({ stand: { id: "tresor-a", status: "offen" }, ziel: "private-akte", merker: ohne, benutzt: false }), "arbeitsplatz");
});
probe("Gemerkte Antwort gilt je App und nur für diesen Tresor", () => {
  const m = merkerLesen(JSON.stringify({ tresor: "tresor-a", gemeinsam: true, hier: ["workflow-pdf-pro"] }), "tresor-a"), stand = { ...eigener, uebergabeOrt: { id: "tresor-b", status: "offen" } };
  assert.equal(uebergabeWeg({ stand, ziel: "private-akte", merker: m, benutzt: false }), "gemeinsam");
  assert.equal(uebergabeWeg({ stand, ziel: "workflow-pdf-pro", merker: m, benutzt: false }), "arbeitsplatz");
  assert.equal(uebergabeWeg({ stand: eigener, ziel: "private-akte", merker: m, benutzt: false }), "fragen");
  for (const roh of [JSON.stringify({ ...m, tresor: "tresor-c" }), "kaputt", "[]"]) assert.deepEqual(merkerLesen(roh, "tresor-a"), ohne);
});
probe("Nach der Übergabe: Ort und nächster Schritt stehen im Satz", () => assert.match(wohinText("SD/USB (1234-5678)/Family_Projekt_de", "Private Akte"), /Family_Projekt_de.*Private Akte öffnen.*Eingang/));
// Unabhängige Prüfung 25.12.2026: der Umzug der ganzen Akte konnte Originale kosten – in 2.28.144 führt kein Weg dorthin.
const VERBOTEN = [/akteInTresorUmziehen\s*\(/, /\bwirdArbeitsplatz\s*\(/, /uebergabeOrtWirdArbeitsplatz\s*\(/, /data-tresor-umziehen-gemeinsam/, /Akte dorthin umziehen/, /löschen kannst du ihn selbst/];
const DEFINITION = [/export async function akteInTresorUmziehen\s*\(/, /uebergabeOrtWirdArbeitsplatz\s*\?\s*\(/];
const wege = (quelle) => quelle.split("\n").filter((z) => !/^\s*(\/\/|\*|\/\*)/.test(z) && !DEFINITION.some((d) => d.test(z)) && VERBOTEN.some((v) => v.test(z)));
probe("Kein Weg zum Umzug der ganzen Akte in den gemeinsamen Tresor (app, lib, public/native, Hilfe, Neuigkeiten); Gegenprobe: der alte Aufruf und der alte Knopf fallen auf", () => {
  const dateien = ["app", "lib", "public/native"].flatMap((d) => readdirSync(d, { recursive: true }).map((x) => `${d}/${x}`)).filter((x) => /\.(tsx?|mjs|js)$/.test(x));
  const funde = dateien.flatMap((d) => wege(readFileSync(d, "utf8")).map((z) => `${d}: ${z.trim().slice(0, 160)}`)).filter((z) => !/^app\/pro-tresor\.ts: /.test(z));
  assert.ok(dateien.length > 200, "zu wenige Dateien gelesen"); assert.deepEqual(funde, []);
  assert.ok(!/umziehen|zieht die ganze Akte/i.test(readFileSync("lib/fassungen.ts", "utf8").split("\n").find((z) => z.includes('fassung: "2.28.144"'))));
  assert.equal(wege('  const r = await akteInTresorUmziehen(handle, vonId, nachId);\n<button data-tresor-umziehen-gemeinsam>Umziehen …</button>').length, 2);
});
console.log(`Gemeinsamer Tresor: ${n} Proben grün`);
