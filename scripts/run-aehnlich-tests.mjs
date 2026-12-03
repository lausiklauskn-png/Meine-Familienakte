import assert from "node:assert/strict";
import { aehnlichInAkte, absenderAusNotiz, titelAehnlichkeit } from "../lib/aehnlich-in-akte.ts";
import { fingerabdruckEintraege, fingerabdruckListe, fingerabdruckSchluessel, FINGERABDRUCK_NAME } from "../lib/fingerabdruecke.ts";
import { pdfKennung } from "../lib/pdfkennung/pdfkennung.ts";

// Gerätetest 03.12.2026, Punkte 12/12a/12b: „ähnlich wie … in der Akte“ und Fingerabdruck-Liste (Format Fassung 1). Alles erfunden.
const pdf = (id1, id2, text) => new TextEncoder().encode(`%PDF-1.4\n${text}\ntrailer\n<< /ID [<${id1}> <${id2}>] >>\n%%EOF\n`);
const A = "a1b2c3d4e5f60718a1b2c3d4e5f60718";
const k1 = pdfKennung(pdf(A, "11112222333344445555666677778888", "Fassung 1")), k2 = pdfKennung(pdf(A, "99998888777766665555444433332222", "Fassung 2"));
assert.equal(k1.herkunft, k2.herkunft, "gleiche Herkunft bei anderer Fassung (Pin aus dem Datei-Organizer)");
const akte = [
  { id: "D1", titel: "Rechnung Stadtwerke Musterstadt Dezember", sha256: "a".repeat(64), pdfKennung: k1.herkunft, absender: "Stadtwerke Musterstadt", datum: "2026-12-01" },
  { id: "D2", titel: "Newsletter Muster GmbH Dezember", sha256: "b".repeat(64), pdfKennung: null, absender: null, datum: "2026-12-02" },
];
assert.equal(aehnlichInAkte({ sha256: "c".repeat(64), pdfKennung: k2.herkunft, titel: "ganz anders" }, akte)?.grund, "fassung", "PDF gleicher Herkunft → Fassung");
assert.equal(aehnlichInAkte({ sha256: "a".repeat(64), pdfKennung: k1.herkunft }, akte), null, "Gleiches (gleiche Prüfsumme) meldet der Eingang selbst");
assert.equal(aehnlichInAkte({ sha256: "d".repeat(64), absender: "Stadtwerke Musterstadt", datum: "2026-12-01", titel: "Rechnung Stadtwerke Dezember" }, akte)?.id, "D1", "Absender + Datum + ähnlicher Titel");
assert.equal(aehnlichInAkte({ sha256: "d".repeat(64), absender: "Andere GmbH", datum: "2026-12-01", titel: "Rechnung Stadtwerke Musterstadt Dezember" }, akte), null, "anderer Absender → nicht ähnlich");
assert.equal(aehnlichInAkte({ sha256: "d".repeat(64), datum: "2026-12-03", titel: "Rechnung Stadtwerke Musterstadt Dezember" }, akte), null, "anderes Datum → nicht ähnlich");
assert.equal(aehnlichInAkte({ sha256: "d".repeat(64), datum: "2026-12-02", titel: "Newsletter Muster GmbH Dezember Ausgabe" }, akte)?.id, "D2", "ohne Absender: Datum + Titel");
assert.equal(aehnlichInAkte({ sha256: "d".repeat(64), datum: "2026-12-02", titel: "Kontoauszug" }, akte), null);
assert.ok(titelAehnlichkeit("A b Rechnung", "Rechnung") > 0 && titelAehnlichkeit("", "x") === 0);
assert.equal(absenderAusNotiz("FaWoGa: X · Briefkopf: Absender Stadtwerke Musterstadt · Empfänger Y"), "Stadtwerke Musterstadt");
assert.equal(absenderAusNotiz("E-Mail-Herkunft: post@example.org · Anlagen: a.pdf"), "post@example.org");
assert.equal(absenderAusNotiz("nichts"), null);

// Fingerabdruck-Liste: genau das festgelegte Format, ohne Inhalt.
const e = fingerabdruckEintraege([
  { sha256: "B".repeat(64), pdfKennung: k1.herkunft, absender: "Stadtwerke", datum: "2026-12-01T10:00:00Z", titel: "Rechnung", groesse: 1234 },
  { sha256: "a".repeat(64), pdfKennung: null, absender: null, datum: null, titel: "Notiz\nmit Zeile", groesse: 5 },
  { sha256: "b".repeat(64), titel: "doppelt" }, { sha256: "kaputt", titel: "ohne Prüfsumme" },
]);
assert.equal(e.length, 2, "ohne Doppelte, ohne ungültige Prüfsumme");
assert.deepEqual(Object.keys(e[0]), ["sha256", "pdfKennung", "absender", "datum", "titel", "groesse"], "Felder in festgelegter Reihenfolge");
assert.equal(e[1].datum, "2026-12-01"); assert.equal(e[0].titel, "Notiz mit Zeile");
const l = fingerabdruckListe("geraet-1", e, new Date("2026-12-03T14:00:00.123Z"));
assert.deepEqual(Object.keys(l), ["format", "fassung", "app", "geraet", "stand", "eintraege"]);
assert.equal(l.format, "fingerabdruecke"); assert.equal(l.fassung, 1); assert.equal(l.app, "familienakte"); assert.equal(l.stand, "2026-12-03T14:00:00Z");
assert.equal(FINGERABDRUCK_NAME, "fingerabdruecke-familienakte.json");
assert.ok(!/Notizen|notes|text|pfad|person/i.test(JSON.stringify(Object.keys(e[0]))), "kein Inhalt");
assert.equal(fingerabdruckSchluessel("g", e), fingerabdruckSchluessel("g", [...e]), "gleicher Inhalt → gleicher Schlüssel (nicht neu schreiben)");
console.log("Ähnlich in der Akte und Fingerabdruck-Liste: 22 Prüfungen grün");
