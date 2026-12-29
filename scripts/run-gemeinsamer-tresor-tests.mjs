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
// Unabhängige Prüfung 25.12.2026: der Umzug der ganzen Akte konnte Originale kosten. In 2.28.145 neu gebaut (app/akten-umzug.ts), aber ausgeblendet, bis eine unabhängige Prüfung
// ihn freigibt: der Schalter steht auf aus, nichts in der App setzt ihn, und jeder Weg führt an ihm vorbei nicht weiter. Nie rät etwas zum Löschen des alten Tresors.
const zeilen = (quelle) => quelle.split("\n").filter((z) => !/^\s*(\/\/|\*|\/\*)/.test(z));
const verboten = (datei, quelle) => zeilen(quelle).filter((z) => /löschen kannst du ihn selbst/.test(z)
  || (/akteInTresorUmziehen\s*\(/.test(z) && datei !== "app/akten-umzug.ts" && !/export async function akteInTresorUmziehen/.test(z))
  || (/\bwirdArbeitsplatz\s*\(|uebergabeOrtWirdArbeitsplatz\s*!?\(/.test(z) && !["app/akten-umzug.ts", "app/pro-tresor.ts"].includes(datei))
  || /__umzugProbe/.test(z) && datei !== "app/akten-umzug.ts" || /UMZUG_FREI\b/.test(z) && datei !== "app/akten-umzug.ts");
// Freigeben = dieser Wert und UMZUG_FREI in app/akten-umzug.ts auf true, dazu die Texte (lib/fassungen.ts); sonst ist nichts zu ändern.
const FREI = false;
const gesperrt = (umzug, karte, frei = FREI) => umzug.includes(`export const UMZUG_FREI: boolean = ${frei};`) && /export async function akteUmziehenStarten[^\n]*\n {2}if \(!umzugSichtbar\(\)\) throw/.test(umzug)
  && zeilen(karte).filter((z) => /akteUmziehenStarten\(/.test(z)).length === 1 && zeilen(karte).filter((z) => /data-akten-umzug-start/.test(z)).every((z) => /umzugSichtbar\(\) &&/.test(z));
probe("Umzug der ganzen Akte bleibt ausgeblendet (Schalter aus, kein anderer Weg, kein Rat zum Löschen); Gegenproben: Schalter an, zweiter Aufruf, Knopf ohne Schalter fallen auf", () => {
  const dateien = ["app", "lib", "public/native"].flatMap((d) => readdirSync(d, { recursive: true }).map((x) => `${d}/${x}`)).filter((x) => /\.(tsx?|mjs|js)$/.test(x));
  assert.ok(dateien.length > 200, "zu wenige Dateien gelesen"); assert.deepEqual(dateien.flatMap((d) => verboten(d, readFileSync(d, "utf8")).map((z) => `${d}: ${z.trim().slice(0, 160)}`)), []);
  const umzug = readFileSync("app/akten-umzug.ts", "utf8"), karte = readFileSync("app/pro-tresor-anschluss.tsx", "utf8"); assert.ok(gesperrt(umzug, karte)); assert.ok(!/lösch/i.test(zeilen(umzug).join("\n")));
  assert.ok(!gesperrt(umzug, karte, !FREI)); assert.ok(!gesperrt(umzug.replace("if (!umzugSichtbar()) throw", "if (false) throw"), karte)); assert.ok(!gesperrt(umzug, karte.replace(": umzugSichtbar() && nichtGemeinsam", ": nichtGemeinsam")));
  assert.equal(verboten("app/x.tsx", "  const r = await akteInTresorUmziehen(handle, vonId, nachId);\n  await proUebergabeOrt.wirdArbeitsplatz(id);\n").length, 2);
  for (const f of FREI ? ["2.28.144"] : ["2.28.144", "2.28.145", "2.28.146", "2.28.147"]) assert.ok(!/umziehen|zieht die ganze Akte/i.test(readFileSync("lib/fassungen.ts", "utf8").split("\n").find((z) => z.includes(`fassung: "${f}"`)) || ""));
});
console.log(`Gemeinsamer Tresor: ${n} Proben grün`);
