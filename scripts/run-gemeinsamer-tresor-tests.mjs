// 2.28.144: Regel „wohin geht eine Übergabe“ (lib/gemeinsamer-tresor.ts). Alle Angaben erfunden.
import assert from "node:assert/strict";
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
console.log(`Gemeinsamer Tresor: ${n} Proben grün`);
