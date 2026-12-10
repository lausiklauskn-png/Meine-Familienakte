// B11 (HS2 10.12.2026): Unterordner je Bereich im Pro-Tresor. Gegenprobe: ohne Fahrzeug-Verknüpfung nie „Fahrzeuge/Auto“.
import assert from "node:assert/strict";
import { bereichOrdner, tresorUnterordner, tresorOrdnerGueltig, verknuepftesFahrzeug, fahrzeugArtVon } from "../lib/tresor-ordner.ts";
let n = 0;
const test = (name, fn) => { fn(); n++; console.log(`🟢 ${name}`); };
test("Ordnernamen im Klartext wie die Bereiche; nur Unzulässiges ersetzt (Klaus 10.12.2026)", () => {
  assert.equal(bereichOrdner("Gesundheit & Pflege"), "Gesundheit & Pflege");
  assert.equal(bereichOrdner("Einkäufe, Rechnungen & Garantien"), "Einkäufe, Rechnungen & Garantien");
  assert.equal(bereichOrdner("Arbeit – Nebenjob (2026)"), "Arbeit – Nebenjob (2026)");
  assert.equal(bereichOrdner("../../böse:Name?"), "böse-Name-");
  assert.equal(bereichOrdner('Sport <"Hobby"> | Verein*'), "Sport -Hobby- - Verein-");
  assert.equal(bereichOrdner("Ende mit Punkt."), "Ende mit Punkt");
  assert.equal(bereichOrdner("NUL"), "NUL_");
  assert.equal(bereichOrdner("   "), "");
});
test("Fahrzeuge: Auto/Motorrad nur mit verknüpftem Fahrzeug der Akte, sonst „Fahrzeuge“", () => {
  assert.equal(tresorUnterordner("Auto & Mobilität", "Auto"), "Fahrzeuge/Auto");
  assert.equal(tresorUnterordner("Motorrad", "Motorrad"), "Fahrzeuge/Motorrad");
  assert.equal(tresorUnterordner("Auto & Mobilität", null), "Fahrzeuge");
  assert.equal(tresorUnterordner("Motorrad"), "Fahrzeuge");
});
test("Verknüpftes Fahrzeug: Art aus dem Objekt; zwei verschiedene = keins; Person zählt nicht", () => {
  const akte = [{ id: "O1", recordType: "object", data: { name: "Brummwerk Kombi 300", objectType: "Auto" } }, { id: "O2", recordType: "object", data: { name: "Knatterfix 125", objectType: "Motorrad" } }, { id: "P1", recordType: "person", data: { displayName: "Auto Beispiel" } }];
  assert.equal(verknuepftesFahrzeug(["O1"], akte), "Auto");
  assert.equal(verknuepftesFahrzeug(["O2", "P1"], akte), "Motorrad");
  assert.equal(verknuepftesFahrzeug(["O1", "O2"], akte), null);
  assert.equal(verknuepftesFahrzeug(["P1"], akte), null);
  assert.equal(fahrzeugArtVon({ objectType: "Rasenmäher", name: "Stiga" }), null);
});
test("Gültigkeit: höchstens zwei Teile, nichts, was ein Dateisystem nicht verträgt", () => {
  assert.ok(tresorOrdnerGueltig("Fahrzeuge/Auto") && tresorOrdnerGueltig("Gesundheit & Pflege") && tresorOrdnerGueltig("Einkäufe, Rechnungen & Garantien") && tresorOrdnerGueltig(""));
  for (const b of ["../x", "a/b/c", ".versteckt", "a:b", "a\\b", "/a", "a/", "a?", "x.", " x", "CON"]) assert.ok(!tresorOrdnerGueltig(b), b);
});
console.log(`Tresor-Ordner: ${n} grün`);
