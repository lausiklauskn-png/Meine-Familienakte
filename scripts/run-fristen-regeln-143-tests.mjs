// 2.28.143 (Klaus 24.12.2026: „Die Kontoauszüge sind keine Fristen … es steht nie eine Frist drin.“): Regeln für erkannte Fristen, „Als Nächstes“ und den Vergleich
// „gleiche Person“. Je Regel eine Gegenprobe gegen den alten Stand (Schalter). Alle Namen, Nummern und Briefe sind erfunden.
import assert from "node:assert/strict";
import { fristBrief, fristenOhneBlick, fristenLesen, huTitel, nieFrist, stilleFristen } from "../lib/fristen-sicher.ts";
import { ankunftsFristen } from "../lib/fristen-ankunft.ts";
import { datenImText, fristenGegenlesen, nurKlausel } from "../lib/fristen-gegenlesen.ts";
import { alsNaechstes, buildFamilyCockpit, restText } from "../lib/family-cockpit.ts";
import { glockenZeiten } from "../lib/glocke.ts";
import { eingangZeilen } from "../lib/neue-unterlagen.ts";
import { buildCaseTimeline } from "../lib/family-context-linking.ts";
import { gleichePerson } from "../lib/ich-abgleich.ts";

let n = 0; const HEUTE = "2026-12-24", JETZT = "2026-12-24T10:00:00.000Z";
const test = (name, fn) => { fn(); n++; console.log(`✓ ${name}`); };
const mit = (schalter, fn) => { globalThis[schalter] = true; try { return fn(); } finally { delete globalThis[schalter]; } };
const lesen = (text, name, mehr = {}) => fristenOhneBlick(text, [], "kern", name, { heute: HEUTE, jetzt: JETZT, ...mehr });

const KIRCHE = (datum) => `Musterbank Probestadt\nKontoauszug Nr. 12\n${datum ? `Datum: ${datum}\n` : ""}Neuer Saldo 1.234,56 EUR\nHinweis zur Kirchensteuer: Ein Widerspruch gegen die Abfrage muss bis zum 30. Juni beim Bundeszentralamt eingehen.`;
const RENTE = (datum) => `Musterbank Probestadt\nKontoauszug Nr. 3\n${datum ? `Datum: ${datum}\n` : ""}Hinweis: Der Antrag auf Freistellung für das laufende Kalenderjahr ist bis zum 31. März zu stellen.`;
test("Kontoauszug mit Kirchensteuer- oder Rentenhinweis: keine Frist – mit altem Datum, mit neuem und ganz ohne", () => {
  for (const t of [KIRCHE, RENTE]) for (const d of ["03.02.2014", "20.12.2026", ""]) for (const name of ["Kontoauszug · Musterbank · 12", "Scan 12.pdf"]) {
    assert.deepEqual(lesen(t(d), name), [], `${name} ${d}`);
    assert.deepEqual(ankunftsFristen([{ name, text: t(d) }], [], name, { heute: HEUTE, jetzt: JETZT }).fristen, [], `Ankunft ${name} ${d}`);
    assert.equal(fristenLesen(t(d), null, "kern", HEUTE, null, name), null);
  }
  mit("__fristNieAlt", () => assert.ok(lesen(KIRCHE("20.12.2026"), "Kontoauszug").length >= 1, "Gegenprobe: ohne die Regel entsteht eine Frist"));
});
test("Art zählt: Girokonto, Rechnungsabschluss, Depotauszug, Gehaltsabrechnung nie – Kündigung, Mahnung, Bescheid dazu schon; Anhang einer Mail für sich", () => {
  for (const x of ["Kontoauszug · Musterbank · 01.02.2026", "Girokonto · Musterbank", "Rechnungsabschluss 2026", "Depotauszug", "Gehaltsabrechnung · Muster GmbH · 03.2026", "2026-11-04_Kontoauszug_Musterbank.pdf", "Entgeltabrechnung Mai"]) assert.equal(nieFrist(x), true, x);
  for (const x of ["Kündigung Girokonto · Musterbank", "Mahnung Kontoauszug", "Rechnung · Muster GmbH", "Schreiben zum Girokonto", "Pfändung Gehaltsabrechnung", "Anhang Rechnung.pdf (aus Kontoauszug Dezember)"]) assert.equal(nieFrist(x), false, x);
  assert.equal(nieFrist("Scan.pdf", "Muster GmbH\nGehaltsabrechnung März 2026\nBrutto 3.000,00"), true);
  assert.equal(nieFrist("Scan.pdf", "Bitte senden Sie uns die fehlenden Kontoauszüge bis zum 15.01.2027.\nMit freundlichen Grüßen"), false);
  const f = lesen("Muster Amt\nDatum: 20.12.2026\nBitte senden Sie uns die fehlenden Kontoauszüge bis zum 15.01.2027.", "Schreiben · Muster Amt"); assert.equal(f[0]?.dueAt, "2027-01-15", "eine echte Frist bleibt");
});
test("allgemeine Klausel („zum 31.03. eines Jahres“, „jeweils zum 30.06.“) ist keine Frist; dieselbe Zeile mit Jahr schon", () => {
  for (const k of ["Der Vertrag ist kündbar bis zum 31.03. eines Jahres.", "Die Kündigung muss jeweils bis zum 30.06. eingehen.", "Der Beitrag ist fällig am 01.04. eines jeden Kalenderjahres."]) {
    const t = `Muster Versicherung\nDatum: 01.12.2026\n${k}`;
    assert.deepEqual(lesen(t, "Vertrag"), [], k);
    assert.ok(mit("__fristKlauselAlt", () => lesen(t, "Vertrag")).length >= 1, `Gegenprobe ${k}`);
  }
  assert.equal(nurKlausel("kündbar bis zum 31.03. eines Jahres. Diesmal bis zum 31.03.2027.", "2027-03-31"), false);
  assert.equal(lesen("Muster Versicherung\nDatum: 01.12.2026\nDie Kündigung muss bis zum 31.03.2027 eingehen.", "Vertrag")[0].dueAt, "2027-03-31");
  // auch wenn KI, Kern oder Organizer den Tag nennen
  assert.deepEqual(fristenOhneBlick("Datum: 01.12.2026\nkündbar bis zum 31.03. eines Jahres", [{ dueAt: "2027-03-31" }], "ki", "Vertrag", { heute: HEUTE, jetzt: JETZT }), []);
});
test("zweistelliges Jahr 98 ist 1998, nicht 2098", () => assert.deepEqual(datenImText("bis zum 30.06.98 und am 01.02.27", null).map((x) => x.datum), ["1998-06-30", "2027-02-01"]));
test("Hauptuntersuchung heißt so und nennt das Kennzeichen; „Frist: Bescheinigung“ gibt es dafür nicht mehr", () => {
  const f = fristenOhneBlick("Prüfstelle Probestadt\nDatum: 01.12.2026\nKennzeichen: XY-AB 123\nNächste Hauptuntersuchung: 03/2027", [{ dueAt: "2027-03-31", title: "Frist: Bescheinigung", zitat: "Nächste Hauptuntersuchung: 03/2027" }], "organizer", "Bescheinigung", { heute: HEUTE, jetzt: JETZT });
  assert.equal(f[0].title, "Hauptuntersuchung fällig: XY-AB 123"); assert.equal(huTitel("ohne", "Prüfbericht"), "Hauptuntersuchung fällig: Prüfbericht");
});

const rec = (id, recordType, data, status = "offen") => ({ id, recordType, createdAt: "2026-12-01T08:00:00Z", updatedAt: "2026-12-01T08:00:00Z", status, source: "Probe", notes: null, data });
const erkannt = (mehr = {}) => ({ fristPruefung: { stand: "erkannt", weg: "kern", art: "allgemein", zitat: "", seite: null, erste: null, zweite: null, zweiteZitat: "", abgleich: "gleich", erkanntAm: JETZT, ...mehr } });
const rel = (fromType, fromId, toType, toId) => ({ id: `${fromId}-${toId}`, fromType, fromId, toType, toId, relationType: "gehört zu", createdAt: JETZT, source: "Probe", notes: null });
const dok = (id, titel, documentDate, textAuszug = "", notes = null) => ({ id, originalName: `${id}.pdf`, titel, category: "Wohnen", documentDate, status: "hochgeladen", createdAt: "2026-01-01T08:00:00Z", textAuszug, notes });
const now = new Date("2026-12-24T10:00:00");
const cockpit = (records, relations = [], documents = []) => buildFamilyCockpit({ records, relations, documents, versions: [], now });
test("schon Angelegtes: Kontoauszug, Klausel, ergänztes Jahr, alter Brief gelten als still – läuten nicht, stehen nicht unter „Als Nächstes“; eine frische erkannte Frist schon", () => {
  const docs = [dok("D1", "Kontoauszug · Musterbank · 03.12.2026", "2026-12-03"), dok("D2", "Vertrag", "2026-12-03", "kündbar bis zum 05.01. eines Jahres"), dok("D3", "Mail", null, "bitte bis zum 05.01. antworten"), dok("D4", "Rechnung", "2015-02-01"), dok("D5", "Rechnung", "2026-12-10", "zahlbar bis 05.01.2027")];
  const rs = docs.map((d, i) => rec(`F${i + 1}`, "deadline", { title: `Frist ${i + 1}`, dueAt: "2027-01-05", ...erkannt({ zitat: d.textAuszug }) })), re = docs.map((d, i) => rel("deadline", `F${i + 1}`, "document", d.id));
  const still = stilleFristen(rs, re, docs, HEUTE); assert.deepEqual([...still].sort(), ["F1", "F2", "F3", "F4"]);
  assert.deepEqual([...new Set(glockenZeiten(rs, re, undefined, still).map((g) => g.recordId))], ["F5"]); assert.equal(new Set(glockenZeiten(rs, re).map((g) => g.recordId)).size, 5, "Gegenprobe: ohne die stille Liste läuten alle fünf");
  assert.deepEqual(cockpit(rs, re, docs).priorities.filter((p) => p.sourceType === "deadline").map((p) => p.sourceId), ["F5"]);
  const b = fristBrief(rs[2], docs[2], HEUTE); assert.equal(b.ergaenzt, true);
});
test("„Als Nächstes“: nach Tag geordnet, zuerst Datum und Rest, nichts über 30 Tage (HU zwei Monate), Gleiches einmal", () => {
  const l = alsNaechstes(cockpit([rec("A", "deadline", { title: "Alpha", dueAt: "2027-01-20" }), rec("B", "deadline", { title: "Zeta", dueAt: "2027-01-04" }), rec("C", "deadline", { title: "Fern", dueAt: "2027-06-01" }),
    rec("H", "deadline", { title: "Hauptuntersuchung fällig: XY-AB 123", dueAt: "2027-02-20" }), rec("B2", "deadline", { title: "zeta ", dueAt: "2027-01-04" })]).priorities, now);
  assert.deepEqual(l.map((x) => x.sourceId), ["B", "A", "H"]); assert.match(l[0].detail, /^04\.01\.2027 · in 11 Tagen · Frist/);
  assert.equal(restText(0), "heute"); assert.equal(restText(-3), "seit 3 Tagen überfällig");
});
test("Vorgang neben seiner Frist nicht doppelt; „Handlungsbedarf“ nur, was auf Antwort wartet; nächste Frist = früheste bestätigte", () => {
  const rs = [rec("V1", "case", { title: "Miete" }), rec("V2", "case", { title: "Wartet" }, "wartet_auf_antwort"), rec("F1", "deadline", { title: "Spät", dueAt: "2027-01-20" }), rec("F2", "deadline", { title: "Früh", dueAt: "2027-01-10" }), rec("F3", "deadline", { title: "Nur erkannt", dueAt: "2027-01-02", ...erkannt() })];
  const c = cockpit(rs, [rel("deadline", "F1", "case", "V1"), rel("deadline", "F2", "case", "V1"), rel("deadline", "F3", "case", "V1")]);
  assert.equal(c.cases.find((x) => x.id === "V1").nextDeadline.sourceId, "F2");
  assert.deepEqual(c.priorities.filter((p) => p.sourceType === "case").map((p) => [p.sourceId, p.urgency]), [["V2", "attention"]]);
});
test("Eingangszeile „Frist erkannt: …“ ohne doppeltes „Frist“ und mit Jahr; Chronologie zeigt ohne Uhrzeit nur den Tag", () => {
  const r = rec("F1", "deadline", { title: "Frist: Bescheinigung", dueAt: "2027-01-05", ...erkannt() });
  assert.equal(eingangZeilen({ eingang: [], records: [r] })[0].titel, "Frist erkannt: Bescheinigung bis 05.01.2027");
  const z = buildCaseTimeline("V1", { records: [rec("V1", "case", { title: "X" }), rec("F1", "deadline", { title: "Ohne Uhrzeit", dueAt: "2027-01-05" }), rec("F2", "deadline", { title: "Mit", dueAt: "2027-01-06", dueTime: "09:30" })], relations: [rel("deadline", "F1", "case", "V1"), rel("deadline", "F2", "case", "V1")], documents: [] });
  assert.equal(z.find((x) => x.sourceId === "F1").nurTag, true); const f2 = z.find((x) => x.sourceId === "F2"); assert.equal(f2.nurTag, undefined); assert.equal(new Date(f2.at).getHours(), 9);
});
test("gleiche Person: zweiter Vorname, Kürzel, „Nachname, Vorname“, Anrede, Umlaut, Bindestrich – genau ein Treffer", () => {
  const p = [{ id: "1", name: "Max Mustermann" }, { id: "2", name: "Erika Müller-Probe" }];
  for (const x of ["Max Peter Mustermann", "M. Mustermann", "Mustermann, Max", "Herr Dr. Max Mustermann", "MAX MUSTERMANN", "Max P. Mustermann"]) assert.deepEqual(gleichePerson(x, p), { art: "gleich", id: "1" }, x);
  for (const x of ["Erika Mueller-Probe", "Frau Erika Müller-Probe", "Müller-Probe, Erika"]) assert.deepEqual(gleichePerson(x, p), { art: "gleich", id: "2" }, x);
  for (const x of ["Mustermann", "Moritz Mustermann", "Max Beispiel", ""]) assert.deepEqual(gleichePerson(x, p), { art: "neu" }, x);
  assert.deepEqual(mit("__personGleichAlt", () => gleichePerson("Max Peter Mustermann", p)), { art: "neu" }, "Gegenprobe alter Vergleich");
});
test("Vater und Sohn werden nie zusammengelegt: anderer zweiter Vorname, sen./jun., anderes Geburtsdatum, zwei Treffer → fragen", () => {
  assert.equal(gleichePerson("Max Paul Mustermann", [{ id: "1", name: "Max Peter Mustermann" }]).art, "fragen");
  assert.equal(gleichePerson("Max Mustermann jun.", [{ id: "1", name: "Max Mustermann" }]).art, "fragen");
  assert.equal(gleichePerson("Max Mustermann", [{ id: "1", name: "Max Mustermann", geburt: "1950-01-01" }], "1985-02-02").art, "fragen");
  assert.deepEqual(gleichePerson("Max Mustermann", [{ id: "1", name: "Max Peter Mustermann" }, { id: "2", name: "Max Paul Mustermann" }]), { art: "fragen", ids: ["1", "2"] });
  assert.deepEqual(gleichePerson("M. Mustermann", [{ id: "1", name: "Max Mustermann" }, { id: "2", name: "Mia Mustermann" }]).art, "fragen");
});
void fristenGegenlesen;
console.log(`Fristenregeln 2.28.143: ${n} Proben grün`);
