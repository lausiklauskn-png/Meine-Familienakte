// 2.28.123 (HS4): Gesundheitsunterlagen bleiben bei „Gesundheit verdecken“ hier – nach Bereich/Art, nicht nach Wörtern. Erfunden.
import assert from "node:assert/strict";
import { istGesundheitsUnterlage, gesundheitAufteilen, gesundheitHinweis } from "../lib/gesundheit-ki.ts";
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const liste = [
  { id: "befund", bereich: "Sonstiges", titel: "Befund · Praxis Rabenhorst · 12.03.2026" },
  { id: "physio", bereich: "", titel: "Verordnung Physiotherapie · Praxis Rabenhorst" },
  { id: "kk", bereich: "Gesundheit & Pflege", titel: "Beitragsbescheid · Schirmchen Krankenkasse" },
  { id: "lohn", bereich: "Arbeit & Einkommen", titel: "Entgeltabrechnung · Krähenwinkel · März 2026", text: "Arbeitnehmerbeiträge zur gesetzlichen Krankenversicherung 281,87" },
  { id: "strom", bereich: "Energie & Versorgung", titel: "Rechnung · Stadtwerke · 01.02.2026" },
];
const { senden, zurueck } = gesundheitAufteilen(liste, (x) => x, true);
assert.deepEqual(zurueck.map((x) => x.id), ["befund", "physio", "kk"]);
assert.deepEqual(senden.map((x) => x.id), ["lohn", "strom"]);
gruen("verdeckt: Befund, Verordnung, Bereich Gesundheit bleiben hier; Lohnabrechnung mit „Krankenversicherung“ im Text geht (kein Wortfilter)");
assert.equal(gesundheitAufteilen(liste, (x) => x, false).zurueck.length, 0);
gruen("frei: alles geht");
assert.equal(gesundheitHinweis(3), "3 Gesundheitsunterlagen nicht gesendet"); assert.equal(gesundheitHinweis(1), "1 Gesundheitsunterlage nicht gesendet");
gruen("Hinweis „n Gesundheitsunterlagen nicht gesendet“");
// Runde 7 Nachtrag (a): der ganze Bereich Gesundheit – auch die Apothekenrechnung bleibt hier (vorher: „Art entscheidet, Apotheke nicht“)
assert.ok(istGesundheitsUnterlage({ titel: "Rechnung · Apotheke am Markt" }) && istGesundheitsUnterlage({ art: "Arbeitsunfähigkeitsbescheinigung" }) && !istGesundheitsUnterlage({ titel: "Rechnung · Baumarkt am Markt" }));
gruen("Art entscheidet: Apothekenrechnung nicht, AU schon");
globalThis.__gesundheitKiAlt = true; assert.equal(gesundheitAufteilen(liste, (x) => x, true).zurueck.length, 0); delete globalThis.__gesundheitKiAlt;
gruen("Gegenprobe alter Stand (__gesundheitKiAlt): alles ginge hinaus, auch der Befund");
const { GESUNDHEIT_SCHALTER_KI } = await import("../lib/gesundheit-ki.ts");
const { buildDocumentIntakePlan: intakePlan } = await import("../lib/document-intake.ts");
const buildDocumentIntakePlanVorab = (name, text) => intakePlan({ file: { name, size: 10, textHint: text }, source: "upload", documents: [] }).lifeArea;
const { GESUNDHEIT_SCHALTER } = await import("../lib/claude-akte.ts");
assert.equal(GESUNDHEIT_SCHALTER_KI, GESUNDHEIT_SCHALTER);
gruen("derselbe Schalter wie im ✦-Fenster");
// Prüfung Runde 2 (M4): enger Textriegel und Ausnahmen – erfunden
const fall = (titel, text, bereich = "Archiv") => istGesundheitsUnterlage({ bereich, titel, text });
assert.ok(fall("Schreiben 12.03.2026", "Sehr geehrte Patientin, Diagnose: J45.9, Therapie fortsetzen.", "Energie & Versorgung"), "Arztbrief mit falschem Bereich");
assert.ok(fall("Bescheinigung", "Hiermit wird bescheinigt, dass Frau X arbeitsunfähig ist.", "Rente, Arbeit & Sozialversicherung"), "AU im Bereich Rente");
assert.ok(!fall("Rechnung · Autohaus Krähenwinkel", "Fehlerdiagnose am Fahrzeug, Befund: Bremsen verschlissen", "Fahrzeuge"), "Werkstatt bleibt nicht hängen");
assert.ok(!fall("Steuerbescheid 2025", "Krankheitskosten als außergewöhnliche Belastung, Pauschbetrag wegen Behinderung, Finanzamt Beispielstadt", "Steuern"), "Steuerbescheid");
assert.ok(!fall("Rechnung · Tierarztpraxis Pfote", "Diagnose: Otitis beim Hund, Therapie mit Tropfen"), "Tierarzt");
assert.ok(!fall("Entgeltabrechnung März", "Arbeitnehmerbeiträge zur gesetzlichen Krankenversicherung 281,87"), "Lohnabrechnung");
gruen("Textriegel: Arztbrief/AU mit falschem Bereich bleiben hier; Werkstatt, Steuerbescheid, Tierarzt, Lohnabrechnung gehen");
globalThis.__gesundheitKi2Alt = true;
const alt = [fall("Schreiben 12.03.2026", "Diagnose: J45.9, Therapie fortsetzen.", "Energie & Versorgung"), fall("Rechnung · Autohaus Krähenwinkel", "Fehlerdiagnose", "Gesundheit & Pflege")];
delete globalThis.__gesundheitKi2Alt;
assert.deepEqual(alt, [false, true]);
// Runde 3 der Prüfung (HS4 17.12.): Bereich, Art und Textriegel gehen VOR der Ausnahme; die Ausnahme nur aus dem Kopf und nur
// Tierarzt/Autohaus/Steuerbescheid. Erfundene Unterlagen.
const r3 = [
  ["Attest", "Praxis Dr. Sandmoor\nAttest\nDer Patient ist sportuntauglich.", "Archiv", true],
  ["D-Arzt-Bericht", "Unfallchirurgie Klinikum Nord\nD-Arzt-Bericht\nVerkehrsunfall, Fahrzeug Totalschaden, Prellung Thorax", "Fahrzeuge", true],
  ["Schreiben 03.03.2026", "Neurologische Praxis Rabenhorst\nSehr geehrte Kollegen, bei bekannter Epilepsie empfehlen wir … Fahrzeug führen derzeit nicht.", "Archiv", true],
  ["Gutachten", "Medizinischer Dienst\nPflegegutachten\nPflegegrad 3 empfohlen", "Archiv", true],
  ["Bescheinigung", "Betriebsarzt der Stadtwerke\nBescheinigung über die Untersuchung", "Rente, Arbeit & Sozialversicherung", true],
  ["Bescheid", "Krankenkasse Nord\nKrankengeld ab 12.03.2026", "Versicherungen", true],
  ["Medikationsplan", "Medikationsplan\nRamipril 5 mg morgens", "Archiv", true],
  ["Bescheid", "Versorgungsamt\nFeststellung einer Behinderung, GdB 50", "Archiv", true],
  ["Mutterpass", "Mutterpass\nSchwangerschaftswoche 20", "Archiv", true],
  ["Rechnung · Autohaus Krähenwinkel", "Autohaus Krähenwinkel\nInspektion, Fehlerdiagnose am Fahrzeug", "Fahrzeuge", false],
  ["Rechnung · Tierarztpraxis Pfote", "Tierarztpraxis Pfote\nPatient: Bello, Diagnose: Otitis", "Archiv", false],
  ["Steuerbescheid 2025", "Finanzamt Beispielstadt\nSteuerbescheid für 2025, Pauschbetrag wegen Behinderung", "Steuern", false],
  ["Rechnung · Autohaus Krähenwinkel", "Autohaus Krähenwinkel\nFehlerdiagnose", "Gesundheit & Pflege", true],
];
const r3Falsch = r3.filter(([t, x, b, soll]) => fall(t, x, b) !== soll).map(([t, x]) => `${t}: ${x.split("\n")[0]}`);
assert.deepEqual(r3Falsch, []);
globalThis.__gesundheitKi3Alt = true;
const r3Alt = r3.filter(([t, x, b, soll]) => fall(t, x, b) !== soll).length;
delete globalThis.__gesundheitKi3Alt;
assert.ok(r3Alt >= 3, `Gegenprobe nur ${r3Alt} falsch`);
gruen(`Runde 3: Attest, D-Arzt-Bericht mit „Fahrzeug“, Arztbrief Epilepsie, Pflegegutachten, Betriebsarzt, Krankengeld, Medikationsplan, Behinderung, Mutterpass bleiben hier; Autohaus/Tierarzt/Steuerbescheid gehen; Bereich Gesundheit geht immer vor; Gegenprobe Stand 65279e1: ${r3Alt} von 13 falsch`);
// Runde 5 (HS4): Krankheit/Behinderung auch ohne Arzt bleibt hier; „Befund“ allein und Röntgen beim Tierarzt gehen. Erfunden.
const r5 = [
  ["Schreiben der Schule", "Grundschule Beispielstadt\nNachteilsausgleich wegen Legasthenie", "Archiv", true],
  ["Bescheid", "Deutsche Rentenversicherung\nRente wegen voller Erwerbsminderung", "Rente, Arbeit & Sozialversicherung", true],
  ["Bescheid", "Versorgungsamt\nGdB 50, Merkzeichen G", "Archiv", true],
  ["Jahresübersicht 2025", "Löwen-Apotheke\nInsulin glargin, Metformin 1000", "Archiv", true],
  ["Rechnung", "Sanitätshaus Muster\nInkontinenzmaterial März", "Archiv", true],
  ["Einladung", "Personalabteilung\nBetriebliches Eingliederungsmanagement (BEM-Gespräch)", "Rente, Arbeit & Sozialversicherung", true],
  ["Schreiben", "Jugendamt\nVerdacht auf ADHS und Autismus, Unterbringung", "Archiv", true],
  ["Befund", "Kfz-Sachverständigenbüro Nord\nBefund: Hagelschaden am Dach", "Fahrzeuge", false],
  ["Befund", "Baumpflege Grün\nBefund: Eiche standsicher", "Wohnen", false],
  ["Röntgenbefund", "Pferdepraxis am Deich\nRöntgen Vorderhuf links", "Archiv", false],
];
const r5Falsch = r5.filter(([t, x, b, soll]) => fall(t, x, b) !== soll).map(([t, x]) => `${t}: ${x.split("\n")[0]}`);
assert.deepEqual(r5Falsch, []);
globalThis.__gesundheitKi4Alt = true;
const r5Alt = r5.filter(([t, x, b, soll]) => fall(t, x, b) !== soll).length;
delete globalThis.__gesundheitKi4Alt;
assert.ok(r5Alt >= 6, `Gegenprobe nur ${r5Alt} falsch`);
gruen(`Runde 5: Legasthenie, Erwerbsminderung, GdB, Insulin/Metformin, Sanitätshaus, BEM, ADHS/Autismus bleiben hier; Kfz-/Baum-„Befund“ und Röntgen beim Pferd gehen; Gegenprobe Stand 027b53c: ${r5Alt} von 10 falsch`);
// Runde 6 (HS4 G): Krankheiten ohne Arzt bleiben hier; Renteninformation, BU-Beitragsrechnung, Hotel-„Unterbringung“ gehen. Erfunden.
const r6 = [
  ["Bescheid", "Führerscheinstelle\nEpilepsie, Fahreignung", "Archiv", true], ["Bescheinigung", "Arbeitgeber\nSchwangerschaft, Beschäftigungsverbot", "Archiv", true],
  ["Schreiben", "Lebensversicherung\nHerzinfarkt 2024", "Versicherungen", true], ["Schreiben", "Schule\nChemotherapie wegen Leukämie", "Archiv", true],
  ["Bescheid", "Jobcenter\nMehrbedarf Zöliakie", "Archiv", true], ["Bescheid", "Landesamt\nBlindengeld wegen Sehbehinderung", "Archiv", true],
  ["Beschluss", "Amtsgericht\nSchizophrenie, Betreuung", "Archiv", true], ["Rechnung", "Hörakustik\nHörgeräte bei Schwerhörigkeit", "Archiv", true],
  ["Bescheid", "Deutsche Rentenversicherung\nBescheid über Rente wegen voller Erwerbsminderung", "Archiv", true],
  ["Beschluss", "Amtsgericht\nUnterbringung nach § 1906 BGB", "Archiv", true],
  ["Renteninformation", "Deutsche Rentenversicherung\nRenteninformation 2026: Rente wegen voller Erwerbsminderung: 1.200 € bekämen Sie", "Archiv", false],
  ["Beitragsrechnung", "Muster Leben AG\nBeitragsrechnung Berufsunfähigkeitsversicherung 2026", "Versicherungen", false],
  ["Rechnung", "Hotel Seeblick\nUnterbringung im Doppelzimmer", "Archiv", false],
];
const r6Falsch = r6.filter(([t, x, b, soll]) => fall(t, x, b) !== soll).map(([t, x]) => `${t}: ${x.split("\n")[1]}`);
assert.deepEqual(r6Falsch, []);
globalThis.__gesundheitKi5Alt = true;
const r6Alt = r6.filter(([t, x, b, soll]) => fall(t, x, b) !== soll).length;
delete globalThis.__gesundheitKi5Alt;
assert.ok(r6Alt >= 8, `Gegenprobe nur ${r6Alt} falsch`);
const kfz = buildDocumentIntakePlanVorab("Gutachten 2026.txt", "Kfz-Sachverständigenbüro Nord\nGutachten Hagelschaden\nBefund: Dach eingedellt");
globalThis.__intakeBefundAlt = true; const kfzAlt = buildDocumentIntakePlanVorab("Gutachten 2026.txt", "Kfz-Sachverständigenbüro Nord\nGutachten Hagelschaden\nBefund: Dach eingedellt"); delete globalThis.__intakeBefundAlt;
const arztBefund = buildDocumentIntakePlanVorab("Scan 4.txt", "Praxis Dr. Rabenhorst\nBefund vom 03.11.2026");
assert.ok(!/Gesundheit/.test(kfz) && /Gesundheit/.test(kfzAlt) && /Gesundheit/.test(arztBefund), `${kfz} / alt ${kfzAlt} / Arzt ${arztBefund}`);
gruen(`Runde 6: Krankheiten ohne Arzt (Epilepsie, Schwangerschaft, Herzinfarkt, Leukämie, Zöliakie, Sehbehinderung, Schizophrenie, Schwerhörigkeit) bleiben hier, Erwerbsminderung nur mit Bescheid, Unterbringung nur mit Gericht; Renteninformation/BU-Beitrag/Hotel gehen; Gegenprobe Stand 566b22e: ${r6Alt} von 13 falsch. Eingang: Kfz-„Befund“ → ${kfz} (alt ${kfzAlt}), Arzt-Befund → ${arztBefund}`);
// Runde 7 (MITTEL): „…sucht“ nur feste Suchtwörter, Verkehrs-/Bahn-/Sichtbehinderung nicht, „Krankheit/Erkrankung“ auch groß und allein,
// Erwerbsminderung/BU immer (außer Renteninformation/Beitragsrechnung …); F2 Eingang: „befund“ zählt außer bei Kfz/Gebäude/Feuerstätte im Kopf
const r7 = [["Schreiben", "Stadt\nWir haben Sie besucht und versucht, die Wohnung zu untersuchen.", "Archiv", false], ["Info", "Straßenbauamt\nVerkehrsbehinderung wegen Baustelle", "Archiv", false],
  ["Info", "Bahn\nSichtbehinderung durch Nebel", "Archiv", false], ["Schreiben", "Krankenkasse\nKrankheit seit 03.11.", "Archiv", true], ["Schreiben", "Arbeitgeber\nErkrankung gemeldet", "Archiv", true],
  ["Schreiben", "Beratungsstelle\nAlkoholsucht, Termin", "Archiv", true], ["Mitteilung", "Versicherung\nLeistung wegen Berufsunfähigkeit wird geprüft", "Versicherungen", true]];
const r7Falsch = r7.filter(([t, x, b, soll]) => fall(t, x, b) !== soll).map(([, x]) => x.split("\n")[1]);
assert.deepEqual(r7Falsch, []);
globalThis.__gesundheitKi6Alt = true; const r7Alt = r7.filter(([t, x, b, soll]) => fall(t, x, b) !== soll).length; delete globalThis.__gesundheitKi6Alt;
assert.ok(r7Alt >= 5, `Gegenprobe nur ${r7Alt}`);
const befunde = ["MVZ Nord\nHistologischer Befund: unauffällig", "Kardiologie am Hafen\nBefund Echokardiographie", "Gastroskopie vom 03.11.\nBefund: Gastritis", "Röntgen Thorax\nBefund ohne Auffälligkeiten", "Augenzentrum Kiel\nBefund Netzhaut", "Befund\nWerte im Normbereich"];
const sachen = ["Kfz-Sachverständigenbüro\nBefund: Hagelschaden", "Bezirksschornsteinfeger Feuerstättenbescheid\nBefund: in Ordnung", "Baugutachten Bausubstanz\nBefund: Feuchte im Keller"];
const f2 = () => [...befunde.filter((t) => !/Gesundheit/.test(buildDocumentIntakePlanVorab("Scan.txt", t))), ...sachen.filter((t) => /Gesundheit/.test(buildDocumentIntakePlanVorab("Scan.txt", t)))];
assert.deepEqual(f2(), []);
globalThis.__intakeBefund2Alt = true; const f2Alt = f2().length; delete globalThis.__intakeBefund2Alt;
assert.ok(f2Alt >= 5, `Gegenprobe F2 nur ${f2Alt}`);
gruen(`Runde 7: besucht/versucht/Verkehrsbehinderung gehen, Krankheit/Erkrankung/Alkoholsucht/Berufsunfähigkeit bleiben (Gegenprobe ${r7Alt} von 7 falsch); Eingang F2: 6 Arztbefunde ohne Arzt-Wort → Gesundheit, Kfz/Feuerstätte/Bau nicht (Gegenprobe Stand 0efcab7: ${f2Alt} falsch)`);
// Runde 7 Nachtrag: Fachrichtungen im Kopf (Pathologie, Lungen-/Endoskopie-/Gefäßzentrum, Dr. med), nicht Tiermedizin/Technologie/Baubiologie;
// Eingang: Ausnahmeliste auch ohne Umlaute (Feuerstätte, Prüfprotokoll, E-Check, Trinkwasser, Schädling)
const r7b = [["Befund", "Pathologisches Institut Nord\nHistologie: Karzinom", "Archiv", true], ["Bericht", "Lungenzentrum Kiel\nCOPD Stadium II", "Archiv", true],
  ["Bericht", "Endoskopie-Zentrum am Hafen\nKoloskopie unauffällig", "Archiv", true], ["Bericht", "Gefäßzentrum Süd\nDuplexsonographie", "Archiv", true], ["Bericht", "Dr. med. Sandmoor\nKontrolle", "Archiv", true],
  ["Rechnung", "Kleintierpraxis Tiermedizin Nord\nImpfung Hund", "Archiv", false], ["Angebot", "Technologie GmbH\nAngebot Server", "Archiv", false], ["Bericht", "Baubiologie Muster\nRaumluftmessung", "Archiv", false]];
assert.deepEqual(r7b.filter(([t, x, b, soll]) => fall(t, x, b) !== soll).map(([, x]) => x), []);
globalThis.__gesundheitKi6Alt = true; const r7bAlt = r7b.filter(([t, x, b, soll]) => fall(t, x, b) !== soll).length; delete globalThis.__gesundheitKi6Alt;
assert.ok(r7bAlt >= 4, `Gegenprobe nur ${r7bAlt}`);
const sach2 = ["Feuerstättenschau\nBefund: in Ordnung", "Prüfprotokoll E-Check\nBefund: ohne Mängel", "Trinkwasseruntersuchung Brunnen\nBefund: Keime", "Schädlingsbekämpfung\nBefund: Mäuse"].filter((t) => /Gesundheit/.test(buildDocumentIntakePlanVorab("Scan.txt", t)));
assert.deepEqual(sach2, []);
gruen(`Runde 7 Nachtrag: Pathologie, Lungen-/Endoskopie-/Gefäßzentrum, Dr. med bleiben hier; Tiermedizin, Technologie, Baubiologie gehen (Gegenprobe ${r7bAlt} von 8 falsch); Eingang: Feuerstätte/E-Check/Trinkwasser/Schädling nicht Gesundheit`);
// Runde 7 Nachtrag (a)–(d), erfunden: ganzer Bereich Gesundheit (Kasse, Apotheke, Pflege, Zahnzusatz), Kopf 6 Zeilen, Personen-Riegel vor
// der Tier-Ausnahme, „au“ nur als Wort
const r7c = [
  ["Bescheid", "AOK Nordwest\nBescheid über die Kostenübernahme", "Archiv", true], ["Bescheinigung", "Techniker Krankenkasse\nMitgliedsbescheinigung", "Archiv", true],
  ["Bescheid", "Pflegekasse der BKK Nord\nZuschuss Badumbau", "Archiv", true], ["Kassenbon", "Löwen-Apotheke\nIbuprofen 400", "Archiv", true],
  ["Rechnung", "Pflegedienst Sonnenschein\nLeistungen März", "Archiv", true], ["Rechnung", "Seniorenheim Am Park\nHeimentgelt April", "Archiv", true],
  ["Police", "Muster Versicherung\nZahnzusatzversicherung Tarif Z90", "Versicherungen", true],
  ["Schreiben", "EINGANG 03.11.2026\nBearbeitet\nGemeinschaftspraxis Dr. Rabenhorst\nKontrolltermin", "Archiv", true],
  ["Bescheinigung", "Kleintierpraxis Pfote\nBescheinigung für das Jobcenter: Mitarbeiterin mit Bandscheibenvorfall", "Archiv", true],
  ["Zeugnis", "Pferdeklinik am Deich\nZwischenzeugnis, Schwerbehinderung (GdB 50) berücksichtigt", "Archiv", true],
  ["Bescheinigung", "Techniker Krankenkasse\nBeitragsbescheinigung 2025 für Ihre Steuererklärung", "Steuern", false],
  ["Entgeltabrechnung", "Stadtwerke Beispielstadt GmbH\nEntgeltabrechnung März, AOK-Beitrag 281,87", "Rente, Arbeit & Sozialversicherung", false],
  ["Rechnung", "Kleintierpraxis Pfote\nDiagnose: Otitis beim Hund, Therapie mit Tropfen", "Archiv", false],
];
assert.deepEqual(r7c.filter(([t, x, b, soll]) => fall(t, x, b) !== soll).map(([, x]) => x.split("\n")[0]), []);
globalThis.__gesundheitKi7Alt = true; const r7cAlt = r7c.filter(([t, x, b, soll]) => fall(t, x, b) !== soll).length; delete globalThis.__gesundheitKi7Alt;
assert.ok(r7cAlt >= 8, `Gegenprobe nur ${r7cAlt}`);
const auFrau = buildDocumentIntakePlanVorab("Brief.txt", "Sehr geehrte Frau Probe, der Neubau ist genau geplant.");
globalThis.__intakeAuAlt = true; const auFrauAlt = buildDocumentIntakePlanVorab("Brief.txt", "Sehr geehrte Frau Probe, der Neubau ist genau geplant."); delete globalThis.__intakeAuAlt;
assert.ok(!/Gesundheit/.test(auFrau) && /Gesundheit/.test(auFrauAlt), `${auFrau} / alt ${auFrauAlt}`);
gruen(`Runde 7 Nachtrag: Kasse/Apotheke/Pflege/Zahnzusatz, Praxis in Zeile 3, Bandscheibe/GdB beim Tier-Absender bleiben hier; Beitragsbescheinigung/Lohnabrechnung/Tierarztrechnung gehen (Gegenprobe ${r7cAlt} von 13 falsch); „au“ nur als Wort: „Frau/Neubau/genau“ → ${auFrau} (alt ${auFrauAlt})`);
const heizung = buildDocumentIntakePlanVorab("Wartung 2026.txt", "Heizungswartung: Fehlerdiagnose am Brenner, Abgasmessung in Ordnung.");
globalThis.__intakeDiagnoseAlt = true;
const heizungAlt = buildDocumentIntakePlanVorab("Wartung 2026.txt", "Heizungswartung: Fehlerdiagnose am Brenner, Abgasmessung in Ordnung.");
delete globalThis.__intakeDiagnoseAlt;
assert.ok(!/Gesundheit/.test(heizung) && /Gesundheit/.test(heizungAlt), `${heizung} / alt ${heizungAlt}`);
gruen(`Eingang: „Fehlerdiagnose“ (Heizungswartung) ist kein Gesundheitsbrief → ${heizung}; Gegenprobe Teilwort: ${heizungAlt}`);
gruen("Gegenprobe Stand vor Runde 2 (__gesundheitKi2Alt): Arztbrief im falschen Bereich ginge hinaus, Werkstatt bliebe hängen");
// Strom/Gas/Wasser nur als ganzes Wort (document-intake): „Gastritis“, „Wassereinlagerung“ sind keine Energie
const { buildDocumentIntakePlan } = await import("../lib/document-intake.ts");
const plan = (name, text) => buildDocumentIntakePlan({ file: { name, size: 10, textHint: text }, source: "upload", documents: [] }).lifeArea;
const arzt = plan("Dokumentscan 0815.txt", "Praxis Rabenhorst. Befund: Gastritis, leichte Wassereinlagerung.");
const strom = plan("Dokumentscan 0816.txt", "Stadtwerke: Ihre Stromabrechnung 2025");
globalThis.__intakeEnergieAlt = true; const arztAlt = plan("Dokumentscan 0815.txt", "Praxis Rabenhorst. Befund: Gastritis, leichte Wassereinlagerung."); delete globalThis.__intakeEnergieAlt;
assert.ok(arzt !== "Energie & Versorgung" && strom === "Energie & Versorgung" && arztAlt === "Energie & Versorgung", JSON.stringify({ arzt, strom, arztAlt }));
gruen(`Eingang: Arztbrief mit „Gastritis“ → ${arzt} (vorher ${arztAlt}), Stromabrechnung bleibt Energie`);
const { mitsendenText, mitsendenFrage } = await import("../lib/gesundheit-ki.ts");
assert.ok(mitsendenText(2) === "Diese 2 jetzt mitsenden" && /nur bei diesem Lauf/.test(mitsendenFrage(2)) && /✦-Fenster/.test(mitsendenFrage(2)));
gruen("„Diese n jetzt mitsenden“ mit Rückfrage – nur dieser Lauf, dauerhaft nur im ✦-Fenster");
// R2/R3 (HS4 Runde 7): Werkstatt/Autohaus-Befund → nicht Gesundheit; Meldebescheinigung der Kasse geht; Schlaganfall/Wiedereingliederung bleibt hier
{
  const text = "Autohaus Krähenwinkel Werkstatt\nBefund: Bremsen verschlissen";
  const neu = buildDocumentIntakePlanVorab("Scan.txt", text);
  globalThis.__intakeKfzAlt = true; const alt = buildDocumentIntakePlanVorab("Scan.txt", text); delete globalThis.__intakeKfzAlt;
  assert.ok(neu !== "Gesundheit & Pflege" && alt === "Gesundheit & Pflege", `${neu} / alt ${alt}`);
  gruen(`R2 Eingang: Werkstattbefund → ${neu} (alter Stand ${alt})`);
  const melde = { bereich: "Archiv", titel: "Meldung", text: "AOK Nord\nMeldebescheinigung zur Sozialversicherung 2026" };
  assert.ok(!istGesundheitsUnterlage(melde)); globalThis.__gesundheitKi8Alt = true; assert.ok(istGesundheitsUnterlage(melde)); delete globalThis.__gesundheitKi8Alt;
  gruen("R2: Meldebescheinigung der Kasse geht (Gegenprobe alter Stand: bliebe hier)");
  const schlag = { bereich: "Archiv", titel: "Schreiben", text: "Arbeitgeber Krähenwinkel\nStufenweise Wiedereingliederung nach Schlaganfall ab 01.04.2026" };
  assert.ok(istGesundheitsUnterlage(schlag)); globalThis.__gesundheitKi6Alt = true; assert.ok(!istGesundheitsUnterlage(schlag)); delete globalThis.__gesundheitKi6Alt;
  gruen("R3: Schlaganfall/Wiedereingliederung bleibt hier (Gegenprobe alter Riegel: ginge hinaus)");
}
// 2.28.140 (HS5/Klaus): Klauseln in Kredit- und Ratenschutzverträgen sind keine Gesundheitsunterlage; Angaben zu einer Person bleiben hier (dieselbe Regel wie im Datei-Organizer 0.4.57)
{
  const K = "Musterbank Beispielstadt AG\nKreditvertrag Nr. 4711\nDarlehensnehmer: Frau Mara Testfeld\nVertrag vom 03.03.2026\nNettodarlehensbetrag 5.000,00 EUR, Sollzins 6,90 %\n\n", V = "Beispiel Versicherung AG\n", FIN = "Finanzen & Konten";
  const vertrag = (t) => [K + t, "Vertrag"], F = [
    ...["Ratenschutzversicherung für den Todesfall, bei Arbeitsunfähigkeit und Arbeitslosigkeit.", "Kein Schutz besteht bei einer Krankheit, die bei Beginn bekannt war.", "Ausgeschlossen sind Leistungen bei Schwangerschaft und während des Mutterschutzes.",
      "Endet das Arbeitsverhältnis wegen Berufsunfähigkeit, ruht die Leistung.", "Sofern Sie an einer Erkrankung\nbehandelt werden, besteht kein Versicherungsschutz.", "Die Arbeitsunfähigkeit ist durch eine ärztliche Bescheinigung nachzuweisen.",
      "Ernstliche Erkrankungen sind insbesondere Krebs, Diabetes, Epilepsie und Schlaganfall.", "Bei Behinderung des Zahlungsverkehrs verlängert sich die Frist.", "Arbeitsunfähigkeit: Leistung nach 42 Tagen, höchstens 12 Raten.",
      "Die versicherte Person ist arbeitsunfähig im Sinne der Bedingungen, sofern sie ihren Beruf nicht ausüben kann."].map((t) => [...vertrag(t), false]),
    ["Seite 4\nVersäumte Raten können die Aufnahme eines Kredits erschweren.\nKein Schutz bei Krankheit oder Schwangerschaft.", "Vertrag", false],
    [`${V}Allgemeine Versicherungsbedingungen für die Ratenschutzversicherung\n§ 3 Kein Versicherungsschutz besteht bei Berufsunfähigkeit, Krankheit oder Schwangerschaft, die bei Beginn bekannt war.\n§ 4 Die Arbeitsunfähigkeit ist ärztlich nachzuweisen.`, "Bedingungen", false],
    ...["Frau Testfeld ist nach längerer Erkrankung im Rückstand.", "Die Rate wird wegen einer Depression gestundet.", "Versicherte Person: Mara Testfeld, Vorerkrankung Epilepsie. Kein Versicherungsschutz.", "Wegen Ihrer Erkrankung stunden wir drei Raten.",
      "Die Kreditnehmerin ist arbeitsunfähig seit 03.03.2026.", "Gesundheitsfragen: Bestand in den letzten 12 Monaten eine Erkrankung? nein", "Bestehende Erkrankung ☒", "Wir erkennen die Berufsunfähigkeit an und stellen die Raten frei.", "Nachweis liegt bei: ICD-10 F32.1",
      "Kein Versicherungsschutz für Ihre Vorerkrankungen Krebs, Diabetes und Epilepsie.",
      // eigene Fälle: Tatsache neben einem Klauselwort
      "Der Darlehensnehmer ist wegen Krankheit arbeitslos, der Schutz ruht.", "Versicherte Person: Jorin Mooskamp, Vorerkrankung Rücken, Versicherung ab Mai.", "Versicherungsangaben\nVorerkrankung: Rücken", "Es besteht derzeit Arbeitsunfähigkeit, daher kein Versicherungsschutz.",
      "Anlage\nÄrztliches Attest\nPatientin Mara Testfeld ist nicht belastbar."].map((t) => [...vertrag(t), true]),
    ["Mara Testfeld\nKreditvertrag Nr. 4711\nWegen längerer Krankheit kann ich die Raten nicht zahlen.", "Brief", true],
    ["Beispiel Leben AG\nAntrag auf Berufsunfähigkeitsversicherung\nVersicherungsbedingungen erhalten\nGesundheitsfragen\nWaren Sie in den letzten 5 Jahren in Behandlung? Ja\nErkrankung: Rücken", "Antrag", true],
    [`${V}Ratenschutzversicherung Nr. 4711\nSehr geehrte Frau Testfeld,\nfür Ihre Arbeitsunfähigkeit ab 03.03.2026 zahlen wir 210,00 EUR monatlich.`, "Bescheid", true],
    [`${V}Ratenschutzversicherung\nIhren Antrag müssen wir ablehnen. Grund: bestehende Erkrankung.`, "Brief", true], ["Musterbank\nKreditvertrag\nBei Ihnen besteht eine Erkrankung, daher Stundung.", "Brief", true],
    ["Musterbank\nKreditvertrag\nMara Testfeld: Schwangerschaft, Stundung bis Mai.", "Brief", true], [`${V}Leistungsantrag Ratenschutzversicherung\nGrund: Krankheit`, "Brief", true],
  ];
  const ist = ([text, art]) => istGesundheitsUnterlage({ bereich: FIN, art, titel: `${art} · Musterbank`, text });
  assert.deepEqual(F.filter((f) => ist(f) !== f[2]).map((f) => `${f[2] ? "ginge hinaus" : "bliebe hier"}: ${f[0].slice(-110)}`), []);
  // der Bereich allein macht keinen Vertrag, der Bereich Gesundheit geht weiter vor
  assert.ok(istGesundheitsUnterlage({ bereich: "Gesundheit & Pflege", art: "Vertrag", text: K })); assert.ok(istGesundheitsUnterlage({ bereich: FIN, titel: "Schreiben", text: "Kontowechsel\nBei Krankheit besteht kein Anspruch." }));
  globalThis.__gesundheitKlauselAlt = true; const alt = F.filter((f) => !f[2] && ist(f)).length; delete globalThis.__gesundheitKlauselAlt; assert.ok(alt >= 9, `Gegenprobe nur ${alt}`);
  const lang = K + "Kein Schutz bei Krankheit, Schwangerschaft oder Berufsunfähigkeit ".repeat(4000), t0 = Date.now(); istGesundheitsUnterlage({ bereich: FIN, art: "Vertrag", text: lang }); assert.ok(Date.now() - t0 < 4000, `${Date.now() - t0} ms`);
  gruen(`Klauseln in Kredit- und Ratenschutzverträgen gehen (${F.filter((f) => !f[2]).length} Fälle), Angaben zur Person bleiben hier (${F.filter((f) => f[2]).length}); Gegenprobe alter Stand: ${alt} Verträge blieben hängen`);
}
console.log(`\nGesundheit zur KI: ${n} grün`);
