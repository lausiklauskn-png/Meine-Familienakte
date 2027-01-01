// Steuermappe (Plan 2026-12-08, Bausitzung D): Kern ohne Browser – Vorschlag, Steuerjahr, Mappe, Übergabe-JSON, CSV, Namen.
// Beispieldaten erfunden. Gegenproben: was NICHT vorgeschlagen werden darf, und der alte Fehler „Rechnungsbetrag statt Lohnanteil“.
const assert = (await import("node:assert/strict")).default;
const s = await import("../lib/steuermappe.ts");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const SIT = { ...s.SITUATION_START, kinder: 2, pendelnKm: 18, homeoffice: true, geldanlage: true };

// 1 Vorschlag aus der Wörterliste + Sortier-Kern
const maler = s.steuerVorschlag({ titel: "Rechnung Malerbetrieb Pinselglück", text: "Malerbetrieb Pinselglück GmbH\nRechnungsdatum: 05.10.2025\nTreppenhaus streichen\nMaterial 180,00 €\nLohnanteil 420,00 €\nRechnungsbetrag 600,00 €", datum: "2025-10-05" }, SIT);
assert.equal(maler.kategorie, "haus"); assert.equal(maler.jahr, 2025); assert.equal(maler.cent, 42000, "Lohnanteil, nicht der Rechnungsbetrag");
gruen("Handwerker: Kategorie „Haus & Handwerker“, Jahr 2025, Betrag = Lohnanteil 420,00 € (nicht 600,00 €)");
const lst = s.steuerVorschlag({ titel: "Lohnsteuerbescheinigung 2025", text: "Ausdruck der elektronischen Lohnsteuerbescheinigung für 2025", datum: "2026-02-20" }, SIT);
assert.equal(lst.kategorie, "lohn"); assert.equal(lst.jahr, 2025, "das genannte Jahr gilt, nicht der Tag des Schreibens"); assert.equal(lst.cent, null);
gruen("Lohnsteuerbescheinigung vom Februar 2026 zählt zu 2025, ohne Betrag");
const spende = s.steuerVorschlag({ name: "scan_0042.pdf", text: "Bestätigung über Geldzuwendungen\nBetrag der Zuwendung 50,00 €\nTag der Zuwendung 03.11.2025", datum: "2025-11-10" }, SIT);
assert.equal(spende.kategorie, "spenden"); assert.equal(spende.cent, 5000);
gruen("Zuwendungsbestätigung aus dem Text (Dateiname sagt nichts) → Spenden 50,00 €");
const dez = s.steuerVorschlag({ titel: "Rechnung Schornsteinfeger", text: "Rechnung vom 28.12.2025\nGesamtbetrag 89,00 €\nBezahlt am 08.01.2026", datum: "2025-12-28" }, SIT);
assert.equal(dez.jahr, 2026, "Zahlungstag entscheidet"); assert.equal(dez.jahrPruefen, false);
const dez2 = s.steuerVorschlag({ titel: "Rechnung Schornsteinfeger", text: "Rechnung vom 28.12.2025\nGesamtbetrag 89,00 €", datum: "2025-12-28" }, SIT);
assert.equal(dez2.jahr, 2025); assert.equal(dez2.jahrPruefen, true, "am Jahreswechsel ohne Zahlungstag: Jahr prüfen");
gruen("Jahreswechsel: Zahlungstag 08.01.2026 → 2026; ohne Zahlungstag 2025 mit „Jahr prüfen“");
// Gegenprobe: nichts Steuerliches → kein Vorschlag; Vermietung nur mit passender Situation; Hausrat ist keine Vorsorge
for (const titel of ["Rechnung Waschmaschine", "Versicherungsschein Hausratversicherung", "Elternbrief Schulausflug", "Kaufbeleg Kinderrad"]) assert.equal(s.steuerVorschlag({ titel, text: "Gesamtbetrag 499,00 €" }, SIT), null, titel);
assert.equal(s.steuerVorschlag({ titel: "Mieteinnahmen 2025" }, SIT), null);
assert.equal(s.steuerVorschlag({ titel: "Mieteinnahmen 2025" }, { ...SIT, vermietung: true }).kategorie, "vermietung");
gruen("Gegenprobe: Waschmaschine, Hausrat, Elternbrief, Kinderrad ohne Vorschlag; Vermietung nur mit Situation „Vermietung“");

// 2 Mappe: Kacheln, Stand, Fehlt noch (Vorjahr + ELSTER), Zum Bestätigen
const doc = (id, o = {}) => ({ id, titel: `Titel ${id}`, name: `${id}.pdf`, datum: "2025-03-14", hinzugefuegt: "2025-03-20T10:00:00Z", bereich: "Sonstiges", ...o });
const m = (kategorie, cent, o = {}) => ({ stand: "ja", jahr: 2025, kategorie, cent, am: "2025-12-01T00:00:00Z", ...o });
const docs = [
  doc("A", { titel: "Fachbuch Projektplanung", steuer: m("arbeit", 4290, { person: "P1" }) }),
  doc("B", { titel: "Bürostuhl Homeoffice", steuer: m("arbeit", 26900, { person: "P1" }) }),
  doc("C", { titel: "Kita-Beiträge 2025", steuer: m("kinder", 186000, { person: "K1" }) }),
  doc("D", { titel: "Spendenquittung 2024", datum: "2024-12-01", steuer: m("spenden", 5000, { jahr: 2024 }) }),
  doc("E", { titel: "Zahnarzt Eigenanteil", text: "Eigenanteil 215,00 €", datum: "2025-04-12" }),
  doc("F", { titel: "Heizungswartung", text: "Lohnanteil 180,00 €", datum: "2025-06-18", steuer: { stand: "nein", jahr: 2025, kategorie: "haus", am: "x" } }),
  doc("G", { titel: "Brille", datum: "2025-07-21", aussortiert: true, steuer: m("gesundheit", 34900) }),
];
const mp = s.mappeBauen(docs, 2025, SIT);
const k = (id) => mp.kacheln.find((x) => x.kategorie.id === id);
assert.equal(k("arbeit").belege.length, 2); assert.equal(k("arbeit").cent, 31190); assert.equal(k("arbeit").status, "voll");
assert.equal(k("kinder").cent, 186000); assert.equal(k("lohn").status, "elster"); assert.ok(!k("vermietung"), "Vermietung nur mit Situation");
assert.equal(k("gesundheit").belege.length, 0, "Aussortiertes zählt nicht");
assert.deepEqual(mp.bestaetigen.map((b) => b.dokument.id), ["E"], "„Nein“ (F) und schon Gesetztes kommen nicht wieder");
assert.ok(mp.fehlt.some((f) => f.art === "vorjahr" && f.kategorie === "spenden"), "Spende aus dem Vorjahr fehlt");
assert.ok(mp.fehlt.some((f) => f.art === "elster" && /Lohnsteuer/.test(f.titel)));
assert.ok(mp.fehlt.some((f) => f.kategorie === "geldanlage"));
assert.ok(mp.prozent > 0 && mp.prozent < 100, `Stand ${mp.prozent} %`);
gruen(`Mappe 2025: Kacheln mit Summen, Lohn „kommt über ELSTER“, Stand ${mp.da}/${mp.soll}, Fehlt noch (Vorjahr, ELSTER, Bank), Zum Bestätigen nur E`);

// 3 Übergabe-JSON (BookLedgerPro) und CSV
const personen = [{ id: "P1", name: "Erfunden Eins" }, { id: "K1", name: "Kind Eins" }];
const j = s.steuermappeJson(mp, personen, "P1", { erstellt: "2026-12-08T12:00:00Z" });
assert.equal(j.art, "steuermappe"); assert.equal(j.fassung, 1); assert.equal(j.jahr, 2025);
assert.deepEqual(j.personen.map((p) => p.rolle), ["steuerpflichtig", "person"]);
assert.ok(j.posten.every((p) => p.cent >= 0 && Number.isInteger(p.cent) && p.zuordnung === "privat-steuer" && p.beleg.dokumentId));
assert.deepEqual(j.summen.find((x) => x.steuerart === "werbungskosten"), { anlage: "N", steuerart: "werbungskosten", richtung: "aus", cent: 31190 });
const id1 = j.posten[0].id; assert.equal(s.steuermappeJson(mp, personen, "P1").posten[0].id, id1, "gleiche Angaben = gleiche Kennung");
const geaendert = docs.map((d) => d.id === j.posten[0].beleg.dokumentId ? { ...d, steuer: { ...d.steuer, cent: 4999, uebergeben: id1 } } : d);
const j2 = s.steuermappeJson(s.mappeBauen(geaendert, 2025, SIT), personen, "P1");
const p2 = j2.posten.find((p) => p.beleg.dokumentId === j.posten[0].beleg.dokumentId);
assert.notEqual(p2.id, id1); assert.equal(p2.ersetzt, id1);
assert.equal(j.posten.find((p) => p.text === "Fachbuch Projektplanung").unterart, "arbeitsmittel");
assert.equal(j.posten.find((p) => p.text === "Bürostuhl Homeoffice").unterart, "homeoffice");
assert.equal(j.posten.find((p) => p.steuerart === "kinderbetreuung").unterart, undefined);
assert.ok(j.fehlt.some((f) => f.elster && /Lohnsteuer/.test(f.titel)) && j.fehlt.some((f) => f.vorjahr && f.steuerart === "spenden"));
const lohnJ = s.steuermappeJson(s.mappeBauen([doc("L", { titel: "Lohnsteuerbescheinigung 2025", steuer: m("lohn", 0) })], 2025, SIT), [], null);
assert.equal(lohnJ.posten[0].elster, true); assert.equal(j.posten.every((p) => !p.elster), true);
gruen("JSON: unterart (arbeitsmittel, homeoffice), elster:true an Lohn-Posten und Fehlt-Einträgen, Vorjahr markiert");
gruen("JSON: art/fassung/jahr, Personen-Rollen, Cent positiv, Summe Werbungskosten 31190; Korrektur = neuer Posten mit „ersetzt“");
const csv = s.steuerCsv(mp, personen);
assert.ok(csv.startsWith("﻿Jahr;Kategorie;")); assert.ok(csv.includes(";269,00;"), "Komma-Dezimal");
const csvQuote = s.steuerCsv(s.mappeBauen([doc("Q", { titel: 'Fahrt; "Seminar"', steuer: m("arbeit", 100) })], 2025, SIT), []);
assert.ok(csvQuote.includes('"Fahrt; ""Seminar"""'), "Semikolon und Anführungszeichen geschützt");
const name = s.belegName(mp.belege[0], 1);
assert.match(name, /^01_2025-03-14_Arbeit_und_Pendeln_Fachbuch_Projektplanung_42,90EUR\.pdf$/);
assert.doesNotMatch(s.belegName({ dokument: doc("Z", { titel: 'a/b:c*?"<>|' }), merkmal: m("haus", 1) }), /[\\/:*?"<>|]/);
gruen("CSV mit „;“, Komma-Dezimal, BOM, Anführungszeichen; sprechende Belegnamen ohne verbotene Zeichen");

// 4 Pauschbeträge in EINER Tabelle je Jahr; Merkmal-Prüfung
assert.equal(s.pauschFuer(2025).werte.arbeitnehmer, 1230); assert.equal(s.pauschFuer(2025).werte.kitaMax, 4800); assert.equal(s.pauschFuer(2024).werte.kitaMax, 4000);
assert.equal(s.pauschFuer(2031).jahr, 2026, "fehlendes Jahr: nächstliegendes");
assert.match(s.kategorieTipp("arbeit", 2025, SIT, 31190), /311,90 €.*1\.230 €.*18 km/);
assert.equal(s.merkmalLesen({ stand: "ja", jahr: 2025, kategorie: "erfunden" }), null);
assert.equal(s.merkmalLesen({ stand: "ja", jahr: 2025, kategorie: "haus", cent: -5 }).cent, null);
gruen("Pauschbeträge je Jahr (2025 Kita 4.800 €, 2024 4.000 €), Tipp mit Werten des Jahres; Merkmal mit falscher Kategorie abgewiesen");

// 5 Jahr-Menü (01.01.2027): Jahre, in denen nur Vorschläge warten, bleiben wählbar; „Nein“ und Aussortiertes zählen nicht
{ const neu = (id, jahr, o = {}) => doc(id, { titel: `Spendenbescheinigung ${jahr}`, datum: `${jahr}-06-10`, hinzugefuegt: `${jahr}-06-11T10:00:00Z`, ...o }), h = new Date(2027, 0, 1);
  const l = [neu("X", 2025), neu("N", 2023, { steuer: { ...m("spenden", 0), stand: "nein", jahr: 2023 } }), neu("W", 2022, { aussortiert: true }), doc("J", { steuer: m("arbeit", 100, { jahr: 2024 }) })], offen = s.steuerOffen(l, SIT);
  assert.deepEqual(offen.map((o) => [o.dokument.id, o.vorschlag.jahr]), [["X", 2025]]); assert.deepEqual(s.steuerJahre(l, offen, h), [2027, 2026, 2025, 2024]);
  globalThis.__jahreAlt = true; assert.deepEqual(s.steuerJahre(l, offen, h), [2027, 2026, 2024], "Gegenprobe"); delete globalThis.__jahreAlt;
  assert.deepEqual(s.mappeBauen(l, 2025, SIT, offen), s.mappeBauen(l, 2025, SIT)); assert.equal(s.mappeBauen(l, 2025, SIT).bestaetigen.length, 1); }
gruen("Jahr-Menü: dieses, letztes, bestätigte und Jahre mit offenen Vorschlägen; Gegenprobe alter Stand ohne 2025");

console.log(`\nSteuermappe: ${n} Proben grün`);
