// 2.28.125 (2): mehrere Beträge mit Rolle (lib/betraege.ts) – Index → Ablage → Aktualisieren → Steuermappe/BookLedger. Erfundene Daten.
import assert from "node:assert/strict";
import { betraegeAusIndex, betraegeLesen, betraegeNotiz, betragText, centAusText, hauptBetrag } from "../lib/betraege.ts";
import { organizerUebernahme } from "../lib/organizer-uebernahme.ts";
import { organizerAktualisierung } from "../lib/organizer-aktualisieren.ts";
import { mappeBauen, steuerCsv, steuermappeJson, steuerVorschlag, SITUATION_START } from "../lib/steuermappe.ts";
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };

{ const l = betraegeLesen([{ rolle: "Brutto", cent: 295000, quelle: "kern", sicher: true }, { rolle: "auszahlung", cent: 179985, haupt: true, sicher: true }, { rolle: "auszahlung", cent: 179985 }, { rolle: "x", cent: -5 }, { cent: 1.5 }, "Müll"]);
  assert.equal(l.length, 2); assert.equal(l[0].rolle, "auszahlung"); assert.equal(l[0].haupt, true); assert.equal(l[1].haupt, undefined); assert.equal(l[1].rolle, "brutto");
  assert.equal(betragText(l[0]), "Auszahlung 1.799,85 €"); assert.equal(betragText(hauptBetrag(l)), "Auszahlung 1.799,85 €");
  const ohne = betraegeLesen([{ rolle: "netto", cent: 1000 }, { rolle: "brutto", cent: 1190 }]); assert.equal(ohne[0].rolle, "netto"); assert.equal(ohne[0].haupt, true);
  gruen("Liste lesen: markierter Hauptbetrag vorn, sonst der erste; Doppelte, negative, krumme Cent und Müll fallen weg; „Auszahlung 1.799,85 €“"); }

{ assert.equal(centAusText("1.799,85 €"), 179985); assert.equal(centAusText("1799.85"), 179985); assert.equal(centAusText("12,5 EUR"), 1250); assert.equal(centAusText("ca. 100"), null);
  const alt = betraegeAusIndex({ betrag: "1.799,85 €" }); assert.deepEqual(alt, [{ rolle: "betrag", cent: 179985, quelle: "organizer", haupt: true }]); assert.equal(betragText(alt[0]), "1.799,85 €");
  assert.equal(betraegeAusIndex({ betrag: "1.799,85 €", betraege: [{ rolle: "brutto", cent: 295000 }] })[0].rolle, "brutto");
  gruen("Rückwärts: altes `betrag` = Hauptbetrag ohne Rolle; `betraege` hat Vorrang"); }

const eintrag = (mehr) => ({ format: "datei-organizer-index", fassung: 1, dateien: [{ pfad: "Lohn 03.pdf", groesse: 10, pruefstand: "frei", kategorie: "Arbeit & Beruf", schriftstueck: "Gehaltsabrechnung", absender: "Muster Logistik GmbH", sicherheit: { kategorie: "von dir" }, ...mehr }] });
{ const u = organizerUebernahme(JSON.stringify(eintrag({ betraege: [{ rolle: "auszahlung", cent: 179985, haupt: true, quelle: "kern", sicher: true }, { rolle: "brutto", cent: 295000, quelle: "kern", sicher: true }] })), [{ name: "Lohn 03.pdf", size: 10 }], ["Arbeit & Beruf"], "2026-12-18");
  const f = [...u.vorschlaege.values()][0].fertig;
  assert.equal(f.betraege.length, 2); assert.match(f.notiz, /Betrag: Auszahlung 1\.799,85 €/); assert.match(f.notiz, /Beträge: Brutto 2\.950,00 €/);
  const alt = organizerUebernahme(JSON.stringify(eintrag({ betrag: "1.799,85 €" })), [{ name: "Lohn 03.pdf", size: 10 }], ["Arbeit & Beruf"], "2026-12-18");
  const fa = [...alt.vorschlaege.values()][0].fertig; assert.equal(fa.betraege.length, 1); assert.match(fa.notiz, /Betrag: 1\.799,85 €/); assert.doesNotMatch(fa.notiz, /Beträge:/);
  const unlesbar = organizerUebernahme(JSON.stringify(eintrag({ betrag: "ca. 100 Euro" })), [{ name: "Lohn 03.pdf", size: 10 }], ["Arbeit & Beruf"], "2026-12-18");
  const fu = [...unlesbar.vorschlaege.values()][0].fertig; assert.equal(fu.betraege, undefined); assert.match(fu.notiz, /Betrag: ca\. 100 Euro/);
  gruen("Organizer-Index → Ablage trägt alle Beträge; Notiz „Betrag: Auszahlung …“ + „Beträge: Brutto …“; alter Index unverändert (Gegenprobe), unlesbarer alter Text bleibt Text"); }

{ const alt = { titel: "Gehaltsabrechnung", category: "Arbeit & Beruf", documentDate: null, notes: "Betrag: 1.799,85 €", betraege: [{ rolle: "betrag", cent: 179985, haupt: true }] };
  const neu = { ...alt, notes: "Betrag: Auszahlung 1.799,85 € · Beträge: Brutto 2.950,00 €", betraege: betraegeLesen([{ rolle: "auszahlung", cent: 179985, haupt: true }, { rolle: "brutto", cent: 295000 }]) };
  const a = organizerAktualisierung(alt, neu, { titel: false, bereich: false, datum: false });
  assert.equal(a.felder.betraege.length, 2); assert.ok(a.aenderungen.some((z) => z === "Beträge: „1.799,85 €“ → „Auszahlung 1.799,85 €; Brutto 2.950,00 €“"));
  assert.equal(organizerAktualisierung(neu, neu, { titel: false, bereich: false, datum: false }).aenderungen.length, 0);
  gruen("Erneute Übergabe: Beträge werden ersetzt, Protokoll „Beträge: alt → neu“; gleiche Beträge → nichts zu tun"); }

{ const betraege = betraegeLesen([{ rolle: "rechnungsbetrag", cent: 119000, haupt: true }, { rolle: "lohnanteil", cent: 45000 }]);
  const v = steuerVorschlag({ titel: "Rechnung Heizungswartung", text: "Heizungswartung, Gesamt 1.190,00 €", datum: "2025-05-02", betraege }, SITUATION_START);
  assert.equal(v.kategorie, "haus"); assert.equal(v.cent, 45000);
  const ohne = steuerVorschlag({ titel: "Rechnung Heizungswartung", text: "Heizungswartung, Gesamt 1.190,00 €", datum: "2025-05-02" }, SITUATION_START); assert.notEqual(ohne.cent, 45000);
  const doks = [{ id: "d1", titel: "Rechnung Heizungswartung", name: "r.pdf", datum: "2025-05-02", hinzugefuegt: "2025-05-03T08:00:00Z", bereich: "Haus & Wohnung", betraege,
    steuer: { stand: "ja", jahr: 2025, kategorie: "haus", cent: 45000, am: "2025-05-03T08:00:00Z" } }];
  const mappe = mappeBauen(doks, 2025, SITUATION_START);
  const json = steuermappeJson(mappe, [], null, { erstellt: "2026-01-01T00:00:00Z" });
  assert.equal(json.posten[0].rolle, "lohnanteil"); assert.deepEqual(json.posten[0].betraege, [{ rolle: "rechnungsbetrag", cent: 119000, haupt: true }, { rolle: "lohnanteil", cent: 45000 }]); assert.equal(json.fassung, 1);
  const csv = steuerCsv(mappe, []).split("\r\n");
  assert.match(csv[0], /;Betragsart;Alle Beträge$/); assert.match(csv[1], /;Lohnanteil;"Rechnungsbetrag 1\.190,00 €; Lohnanteil 450,00 €"$/);
  const ohneB = steuermappeJson(mappeBauen([{ ...doks[0], betraege: undefined }], 2025, SITUATION_START), [], null, { erstellt: "2026-01-01T00:00:00Z" });
  assert.equal(ohneB.posten[0].rolle, undefined); assert.equal(ohneB.posten[0].betraege, undefined);
  gruen("Steuermappe: Lohnanteil aus den Beträgen (Gegenprobe ohne: anderer Betrag); BookLedger-JSON trägt `rolle` + `betraege` (fassung 1, nur zusätzlich), CSV „Betragsart“/„Alle Beträge“; ohne Beträge keine neuen Felder"); }

{ assert.deepEqual(betraegeNotiz([]), []); assert.deepEqual(betraegeNotiz(betraegeLesen([{ rolle: "erstattung", cent: 31200 }])), ["Betrag: Erstattung 312,00 €"]); gruen("Notiz ohne Beträge leer, ein Betrag ohne zweiten Teil"); }
{ // 2.28.146 (Klaus): „1 624,38“ nie als sichere 624,38; eine Zahl mit Einheit ist kein Betrag
  const { betragBrutto } = await import("../lib/betrag-brutto.ts"), b = (t) => { const x = betragBrutto(t); return x && [x.cent, x.sicher]; };
  assert.deepEqual(b("Summe EUR 1 624,38"), [162438, false]); assert.equal(b("Verbrauch gesamt 1.318,75 kWh"), null); assert.equal(b("Gesamt 27,50 m³"), null); assert.deepEqual(b("Verbrauch gesamt 1.318,75 kWh\nRechnungsbetrag 512,30 EUR"), [51230, true]); assert.deepEqual(b("Gesamtbetrag 12,00 € kWh-Preis"), [1200, true]); assert.deepEqual(b("Summe 512,30"), [51230, true]);
  // 2.28.147: das erkennt jetzt der Kern (Datei-Organizer 0.4.65); eine Zahl ohne Einheit bleibt ein Betrag, sonst mäße die Probe nichts
  const { textFunde, betraegeLesen: kernLesen } = await import("../lib/sortierkern/betraege.ts"); assert.deepEqual(textFunde("Verbrauch gesamt 1.318,75 kWh").map((f) => f.cent), []); assert.deepEqual(textFunde("Betrag gesamt 1.318,75 €").map((f) => f.cent), [131875]);
  const zwei = kernLesen("Rechnung\nSumme 237,55\nGesamtbetrag brutto 250,00 EUR\nRechnungsbetrag 1 1.853,65 EUR", "Rechnung"); assert.ok(zwei.some((x) => !x.sicher && /zwei Lesarten/.test(x.grund || "")), JSON.stringify(zwei));
  gruen("„1 624,38“ ist nie sicher 624,38; „Verbrauch gesamt 1.318,75 kWh“ ist kein Betrag; zwei Lesarten sind nie sicher (beides im Kern)"); }
{ // 2.28.148: Gutschein, Rabatt oder Pfand unter der ersten Summe – es gilt die kleinere, wenn die Rechnung auf den Cent aufgeht
  const { betragBrutto } = await import("../lib/betrag-brutto.ts"), b = (t) => betragBrutto(t)?.cent;
  const faelle = [["Brutto 50,00\nGutschein 5,00-\nSumme 45,00 €", 4500], ["Gesamtbetrag 50,00 €\nRabatt -5,00 €\nPfand -2,50 €\nSumme 42,50 €", 4250], ["Gesamtbetrag 50,00 €\nabzüglich Anzahlung 20,00 €\nnoch zu zahlen 30,00 €", 3000],
    ["Gesamtbetrag 100,00 €\n2 % Skonto 2,00 €\nSumme 98,00 €", 10000], ["Rechnungsbetrag 119,00 €\nGutschein 5,00 €\nSumme 45,00 €", 11900], ["Rechnungsbetrag 119,00 €\ndavon Nettosumme 100,00 €\nMwSt 19,00 €", 11900]];
  for (const [t, soll] of faelle) assert.equal(b(t), soll, t);
  globalThis.__abzugAlt = true; assert.equal(b(faelle[0][0]), 5000); delete globalThis.__abzugAlt;
  gruen("Gutschein, Rabatt, Pfand oder Anzahlung unter der ersten Summe: der kleinere Endbetrag gilt; Skonto und nicht aufgehende Rechnungen ändern nichts (Gegenprobe alt: 50,00)"); }
console.log(`Beträge mit Rolle: ${n} grün`);
