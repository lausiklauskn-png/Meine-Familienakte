// 2.28.144 „Auch geschrieben als“ (lib/person-namen.ts), Zuordnung, Maske (gleicher Platzhalter), Organizer. Alle Personen erfunden.
import assert from "node:assert/strict";
import { alleNamen, doppeltePersonen, personenDatenZusammen, schreibweisenLesen } from "../lib/person-namen.ts";
import { gleichePerson, haushaltFuerRahmen, personenStand, personImText } from "../lib/ich-abgleich.ts";
import { profilAusAkte, maskieren, zurueckfuehren } from "../lib/maske.ts";
import { readFileSync } from "node:fs";
const fenster = {}; new Function("window", "self", "globalThis", readFileSync("public/native/25_pseudonym.js", "utf8"))(fenster, fenster, fenster);
const kern = fenster.SbkimPseudonym || globalThis.SbkimPseudonym;
let n = 0; const probe = async (name, f) => { await f(); n++; console.log("🟢", name); };
const person = (id, displayName, mehr = {}) => ({ id, recordType: "person", status: "aktiv", data: { displayName, ...mehr } });
await probe("Eingabe mit „/“: einzeln, ohne Leeres, Doppeltes und den Anzeigenamen", () => {
  assert.deepEqual(schreibweisenLesen("Max Peter Mustermann / mustermann, max/ / Max Mustermann/MAX PETER MUSTERMANN", "Max Mustermann"), ["Max Peter Mustermann", "mustermann, max"]);
  assert.deepEqual(alleNamen({ displayName: "Max Mustermann", auchAls: ["M. P. Mustermann", ""] }), ["Max Mustermann", "M. P. Mustermann"]); assert.equal(schreibweisenLesen(Array.from({ length: 40 }, (_, i) => `Name Nummer${i}`)).length, 12);
});
await probe("Zuordnung kennt jede Schreibweise; dieselbe Person mit mehreren Namen zählt einmal; Gegenprobe ohne Schreibweise: neu", () => {
  const p = [{ id: "1", name: "Max Mustermann" }, { id: "1", name: "Mäxchen Beispiel" }, { id: "2", name: "Erika Probe" }];
  assert.deepEqual(gleichePerson("Mäxchen Beispiel", p), { art: "gleich", id: "1" }); assert.deepEqual(gleichePerson("Mäxchen Beispiel", p.filter((x) => x.name !== "Mäxchen Beispiel")), { art: "neu" });
  assert.deepEqual(gleichePerson("Max P. Mustermann", [{ id: "1", name: "Max Mustermann" }, { id: "1", name: "Max Peter Mustermann" }]), { art: "gleich", id: "1" });
});
await probe("Doppelte: gefunden bei zweitem Vornamen; nicht bei anderem Geburtsdatum, sen./jun., gemerktem Nein, Archiviertem", () => {
  const a = person("1", "Max Mustermann", { birthDate: "1950-01-01", street: "Lindenweg 7" }), b = person("2", "Max Peter Mustermann");
  assert.deepEqual(doppeltePersonen([a, b]), [{ a: "1", b: "2", nameA: "Max Mustermann", nameB: "Max Peter Mustermann" }]);
  assert.equal(doppeltePersonen([a, person("2", "Max Peter Mustermann", { birthDate: "1985-02-02" })]).length, 0); assert.equal(doppeltePersonen([a, person("2", "Max Mustermann jun.")]).length, 0);
  assert.equal(doppeltePersonen([a, person("2", "Max Peter Mustermann", { nichtGleich: ["1"] })]).length, 0); assert.equal(doppeltePersonen([a, { ...b, status: "archiviert" }]).length, 0); assert.equal(doppeltePersonen([a, person("3", "Erika Probe")]).length, 0);
});
await probe("Zusammenlegen: Vorhandenes bleibt, Leeres kommt dazu, Ausweise nur einmal, der andere Name wird Schreibweise", () => {
  const r = personenDatenZusammen({ displayName: "Max Mustermann", city: "Kiel", ausweise: [{ id: "a", art: "Steuer-ID", nummer: "12 345" }] }, { displayName: "Max Peter Mustermann", city: "Lübeck", phone: "0431 1", auchAls: ["M. Mustermann"], ausweise: [{ id: "b", art: "Steuer-ID", nummer: "12 345" }, { id: "c", art: "Reisepass", nummer: "X1" }] });
  assert.equal(r.city, "Kiel"); assert.equal(r.phone, "0431 1"); assert.deepEqual(r.auchAls, ["Max Peter Mustermann", "M. Mustermann"]); assert.deepEqual(r.ausweise.map((x) => x.id), ["a", "c"]);
});
const ohneWeitere = (l) => l.map((x) => { const y = { ...x }; delete y.auchAls; return y; });
await probe("Organizer: Person im Text über die andere Schreibweise, genannt wird der Anzeigename; geänderte Schreibweise ändert den Prüfwert", () => {
  const p = [{ id: "1", name: "Max Mustermann", auchAls: ["Mäxchen Beispiel"] }, { id: "2", name: "Erika Probe" }];
  const t = personImText(p, "Sehr geehrter Herr Mäxchen Beispiel, anbei Ihre Rechnung."); assert.equal(t?.name, "Max Mustermann"); assert.equal(t.sicher, true); assert.equal(personImText(ohneWeitere(p), "Sehr geehrter Herr Mäxchen Beispiel"), null);
  assert.notEqual(personenStand(p), personenStand(ohneWeitere(p)));
  assert.deepEqual(haushaltFuerRahmen([{ id: "1", name: "Max Mustermann", auchAls: ["Mäxchen Beispiel"] }]).personen[0], { id: "1", vorname: "Max", name: "Mustermann", anrede: "", auchAls: ["Mäxchen Beispiel"] });
});
await probe("Maske: jede Schreibweise bekommt denselben Platzhalter, zurück kommt der Anzeigename; Gegenprobe ohne Schreibweisen zwei verschiedene", async () => {
  const p = kern, text = "Vertrag mit Mäxchen Beispiel. Später zahlte Max Mustermann die Rechnung.", akte = (auchAls) => profilAusAkte([person("1", "Max Mustermann", auchAls ? { auchAls } : {})]);
  const m = maskieren(p, text, akte(["Mäxchen Beispiel"])), marken = m.text.match(/⟦PERSON-\d+⟧/g) || [];
  assert.equal(marken.length, 2, m.text); assert.equal(new Set(marken).size, 1); assert.ok(!/Mäxchen|Mustermann/.test(m.text), m.text); assert.equal(m.leck, null, String(m.leck));
  assert.match(zurueckfuehren(p, `${marken[0]} hat bezahlt.`, m.map).text, /^Max Mustermann hat bezahlt/);
  assert.ok(!/⟦PERSON-/.test(maskieren(p, text, akte(null)).text));
});
await probe("Leck-Prüfung vor dem Senden (auch für den Organizer, `DO_RAHMEN.leckPruefen`): eine Schreibweise ohne Anrede hält zurück; Gegenprobe ohne „auchAls“ ginge sie durch", async () => {
  const { leckVorDemSenden } = await import("../app/claude-direkt.ts"), akte = (auchAls) => profilAusAkte([person("1", "Max Mustermann", auchAls ? { auchAls } : {})]);
  for (const t of ["Vertrag mit Mäxchen Beispielmann vom 3. Mai", "Beispielmann hat bezahlt"]) { assert.equal(leckVorDemSenden(t, akte(["Mäxchen Beispielmann"])).leck, true, t); assert.equal(leckVorDemSenden(t, akte(null)).leck, false, t); }
  assert.equal(leckVorDemSenden("Die Rechnung ist bezahlt", akte(["Mäxchen Beispielmann"])).leck, false);
});
await probe("Zusammenlegen und „Rückgängig“ an gemeinsamen Terminen (B1, 2.28.145): Bezug und Antwort der zweiten Person kommen zurück; was danach geändert wurde, bleibt", async () => {
  const { personAmTermin, terminZurueck } = await import("../lib/person-namen.ts"), lauf = (vor, danach) => { const d = structuredClone(vor); personAmTermin(d, "B", "A"); const mitte = structuredClone(d); danach?.(d); terminZurueck(d, vor, "B", "A"); return { mitte, d }; };
  for (const vor of [{ fuer: ["B", "A"], von: "B", antworten: { A: "ja", B: "nein" } }, { fuer: ["A", "B", "C"], von: "A", antworten: { B: "nein" } }, { fuer: ["B"], von: "C", antworten: { B: "ja" } }, { fuer: ["C", "B"] }]) { const { mitte, d } = lauf(vor); assert.ok(!JSON.stringify(mitte).includes('"B"'), JSON.stringify(mitte)); assert.deepEqual(d, vor); }
  const { d } = lauf({ fuer: ["A", "B"], antworten: { A: "ja", B: "nein" } }, (x) => { x.antworten.A = "nein"; x.fuer.push("C"); }); assert.deepEqual(d, { fuer: ["A", "B", "C"], antworten: { A: "nein", B: "nein" } });
  assert.deepEqual(lauf({ fuer: ["A", "B"] }, (x) => { x.fuer = ["C"]; }).d, { fuer: ["C"] }, "am Termin abgewählt bleibt abgewählt");
  assert.equal(personAmTermin({ fuer: ["C"] }, "B", "A"), false);
});
console.log(`Personen-Schreibweisen: ${n} Proben grün`);
