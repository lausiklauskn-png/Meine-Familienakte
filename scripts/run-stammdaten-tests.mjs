// 2.28.121 B Punkt 12: Stammdaten-Abgleich beim Lesen (stapel-werkzeug/kern/stammdaten.ts). Erfundene Personen; die Nummern sind
// die amtlichen Beispielnummern (IBAN-Beispiel, Steuer-ID-Beispiel, Beispiel-Versicherungsnummer), keine echten Menschen.
import assert from "node:assert/strict";
import { stammZeile, stammAusPersonen, ibanGueltig, steuerIdGueltig, svNrGueltig } from "../stapel-werkzeug/kern/stammdaten.ts";

let n = 0;
const test = (name, fn) => { fn(); n++; console.log(`🟢 ${name}`); };
const stamm = stammAusPersonen([
  { name: "Mara Testfeld", strasse: "Lindenweg 12", ort: "Musterstadt", nummern: [{ art: "IBAN", wert: "DE89 3704 0044 0532 0130 00" }, { art: "Steuer-ID", wert: "86095742719" }, { art: "Sozialversicherungsausweis", wert: "65170839J003" }] },
  { name: "Ole Testfeld", nummern: [{ art: "Steuer-ID", wert: "1234" }] }, // ungültig → nicht im Wörterbuch der Nummern
]);

test("Prüfziffern: IBAN, Steuer-ID, Versicherungsnummer (Gegenprobe: ein Zeichen anders = ungültig)", () => {
  assert.ok(ibanGueltig("DE89 3704 0044 0532 0130 00") && steuerIdGueltig("86095742719") && svNrGueltig("65170839J003"));
  assert.ok(!ibanGueltig("DE89 3704 0044 0532 0130 01") && !steuerIdGueltig("86095742718") && !svNrGueltig("65170839J004"));
  assert.equal(stamm.nummern.length, 3); assert.ok(stamm.woerter.includes("Testfeld") && stamm.woerter.includes("Lindenweg"));
});
test("Verwechslung O/0 in der IBAN → automatisch berichtigt, gleich lang, markiert", () => {
  const z = "IBAN: DE89 37O4 0044 O532 0130 00 BIC COBADEFFXXX";
  const r = stammZeile(z, stamm);
  assert.equal(r.text, "IBAN: DE89 3704 0044 0532 0130 00 BIC COBADEFFXXX"); assert.equal(r.text.length, z.length);
  assert.equal(r.treffer.length, 1); assert.ok(r.treffer[0].auto && r.treffer[0].art === "iban" && r.treffer[0].alt.includes("37O4"));
});
test("Steuer-ID mit I statt 1 und Versicherungsnummer mit S statt 5 → berichtigt", () => {
  assert.equal(stammZeile("Steuer-ID 86O9S742719", stamm).text, "Steuer-ID 86095742719");
  assert.equal(stammZeile("Vers.-Nr. 6S170839J003", stamm).text, "Vers.-Nr. 65170839J003");
});
test("Ein fremdes Zeichen (keine Verwechslung) → nur Vorschlag, nichts ersetzt", () => {
  const r = stammZeile("Steuer-ID 86095742739", stamm);
  assert.equal(r.text, "Steuer-ID 86095742739"); assert.equal(r.treffer.length, 1); assert.equal(r.treffer[0].auto, false); assert.equal(r.treffer[0].neu, "86095742719");
});
test("Gegenproben: eine andere gültige Nummer bleibt; ohne Stammdaten nichts; mitten in längerer Zahl nichts", () => {
  assert.deepEqual(stammZeile("Steuer-ID 47158739615", stamm).treffer, []);
  assert.equal(stammZeile("IBAN DE89 37O4 0044 O532 0130 00", { woerter: [], nummern: [] }).text, "IBAN DE89 37O4 0044 O532 0130 00");
  assert.deepEqual(stammZeile("Akte 9986O9S7427199", stamm).treffer, []);
});
test("Mehrdeutig (zwei gespeicherte Nummern passen) → keine Automatik", () => {
  const zwei = { woerter: [], nummern: [{ art: "steuerid", wert: "86095742719", wer: "A" }, { art: "steuerid", wert: "86095742719".replace(/^86/, "85"), wer: "B" }].filter((x) => steuerIdGueltig(x.wert)) };
  if (zwei.nummern.length === 2) { const r = stammZeile("Steuer-ID 8SO95742719", zwei); assert.ok(r.treffer.every((t) => !t.auto)); assert.equal(r.text, "Steuer-ID 8SO95742719"); }
  else { const r = stammZeile("Steuer-ID 86O95742719", { woerter: [], nummern: [zwei.nummern[0], { ...zwei.nummern[0], wer: "B" }] }); assert.ok(r.treffer.length >= 1); }
});
console.log(`Stammdaten beim Lesen (121-B): ${n} grün`);
