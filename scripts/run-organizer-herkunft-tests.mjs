// 2.28.132 (HS5/Klaus 20.12.): ~60 Unterlagen aus einer früheren Übergabe desselben Scan-Ordners liegen in der Akte; der Organizer trennt den Ordner
// neu (andere Bytes, teils andere Trennung). Eine erneute Übergabe erkennt denselben Brief und aktualisiert ihn statt einer Dublette – über die
// Herkunft (Quelldatei + Seiten) oder, bei Unterlagen ohne Herkunft, über Stapelname + sehr ähnlichen Text. Serienbriefe (Lohnabrechnungen eines
// Jahres) werden nicht vertauscht. Titel nie nur ein Datum. Erfundene Daten.
// GEÄNDERT mit 2.28.144 (Entscheidung HS-WPP 25.12.2026 nach dem Gerätefund mit 557 Dateien): verlangt war hier bis 2.28.143, dass ein neu getrennter Brief ohne Herkunft
// am Text (ab 80 % gleicher Wörter) bzw. an Name + Größe wiedererkannt wird. Verschiedene Formularbriefe erreichen das auch (86 %); der neue Brief wurde dann nicht
// abgelegt und ging verloren. Darum gilt jetzt: sicher sind nur Prüfsumme und Herkunft; Ähnliches wird neu abgelegt und nur als „ähnlich wie …“ gezeigt.
//   node scripts/run-organizer-herkunft-tests.mjs              → grün
//   node scripts/run-organizer-herkunft-tests.mjs --gegenprobe → alter Stand (Schalter): muss ROT werden (exit 1)
const GEGEN = process.argv.includes("--gegenprobe");
if (GEGEN) { globalThis.__organizerHerkunftAlt = true; globalThis.__titelNurDatumAlt = true; globalThis.__nameGroesseAlt = true; }
const { aehnlicherBrief, organizerGegenstueck, herkunftLesen, textAehnlich } = await import("../lib/organizer-aktualisieren.ts");
const { organizerUebernahme, ablageTitel, organizerSchluessel } = await import("../lib/organizer-uebernahme.ts");
let gruen = 0, rot = 0;
const soll = (name, bed, mehr = "") => { if (bed) { gruen++; console.log(`🟢 ${name}`); } else { rot++; console.log(`🔴 ${name}${mehr ? ` – ${mehr}` : ""}`); } };

// Lohnabrechnungen eines Jahres: fast gleicher Text, nur Monat und Beträge anders
const MONAT = ["Januar", "Februar", "März", "April", "Mai", "Juni"];
const lohn = (m, betrag, kopie = false) => `Muster Lohnbau GmbH · Hafenstraße 6 · 12345 Beispielstadt\nHerrn\nOle Probe\nLindenweg 4\n12345 Beispielstadt\n`
  + `Abrechnung der Brutto/Netto-Bezüge für ${MONAT[m]} 2002\nPersonalnummer 004711 Steuerklasse 3 Kinderfreibetrag 1,0 Krankenkasse Muster BKK\n`
  + `Gehalt ${2800 + m * 7},00 Urlaubsgeld 0,00 Vermögenswirksame Leistungen 26,59 Gesamt-Brutto ${2826 + m * 7},59\n`
  + `Lohnsteuer ${410 + m},16 Solidaritätszuschlag ${22 + m},55 Kirchensteuer ${36 + m},81 Krankenversicherung ${(205 + m * 0.5).toFixed(2)} Rentenversicherung ${(270 + m * 0.6).toFixed(2)}\n`
  + `Arbeitslosenversicherung ${(91 + m * 0.2).toFixed(2)} Pflegeversicherung ${(24 + m * 0.1).toFixed(2)} Summe Netto Be-/Abzüge 26,59 Auszahlung ${betrag}\n`
  + `Überweisung an Sparkasse Probstadt Konto 1234567 Bankleitzahl 37050198 Ausgabe ${kopie ? "Kopie" : "Original"} Seite 1 von 1`;
const lese = (t) => t.replace(/ü/g, "u").replace(/ä/g, "a"); // zweite Lesung mit anderen Lesefehlern (Schnell statt Genau)
// alte Übergabe: 5 Briefe aus Scan_007.pdf (alte Trennung), ohne Herkunft
const alt = [0, 1, 2, 3, 4].map((m) => ({ id: `DOC-${m + 1}`, checksum: `alt${m}`, originalName: `Scan_007 – Brief ${m + 1} von 5.pdf`, sizeBytes: 240000 + m, textAuszug: lohn(m, `${1980 + m * 3},42`) }));
// neu getrennt: anderes Trennen (zusätzlicher Brief vorn – „Brief 2 von 6“ ist der alte „Brief 1 von 5“), andere Bytes, andere Lesung
const neu = [{ name: "Scan_007 – Brief 1 von 6.pdf", text: "Muster Versicherung AG\nIhr Versicherungsschein Nr. 55-1234\nSehr geehrter Herr Probe, anbei Ihr neuer Versicherungsschein für die Hausratversicherung mit Beginn 01.01.2002 und Beitrag 12,40 monatlich." },
  ...[0, 1, 2, 3, 4].map((m) => ({ name: `Scan_007 – Brief ${m + 2} von 6.pdf`, text: lese(lohn(m, `${1980 + m * 3},42`)) }))];
const vergeben = new Set(); const zu = [];
for (const [i, n] of neu.entries()) { const t = organizerGegenstueck(alt, { checksum: `neu${i}`, name: n.name, size: 22000 + i, text: n.text }, vergeben); if (t) vergeben.add(t.doc.id); zu.push(t ? t.doc.id : null); }
const hinweis = neu.map((n) => aehnlicherBrief(alt, n)?.doc.id || null);
soll(`Neu getrennt ohne Herkunft: jeder Lohnbrief wird neu abgelegt, der Hinweis „ähnlich wie“ nennt den richtigen alten (${hinweis.join(", ")})`, zu.every((x) => x === null) && JSON.stringify(hinweis) === JSON.stringify([null, "DOC-1", "DOC-2", "DOC-3", "DOC-4", "DOC-5"]));
soll("Der neue Versicherungsbrief ohne Gegenstück wird neu angelegt (kein Treffer)", zu[0] === null);
// Serienbrief ohne eigenes Gegenstück (Juni) – nie einem anderen Monat zugeordnet
const juni = organizerGegenstueck(alt, { checksum: "neuJ", name: "Scan_007 – Brief 7 von 7.pdf", size: 1, text: lese(lohn(5, "1995,42")) });
soll(`Lohnbrief Juni (alt nicht vorhanden) wird nicht dem Mai zugeordnet (${juni?.doc.id || "kein Treffer"}; Ähnlichkeit zu Mai ${textAehnlich(lohn(5, "1995,42"), alt[4].textAuszug).toFixed(2)})`, juni === null);
// gleicher Name, gleiche Trennung → Treffer auch bei mäßiger Ähnlichkeit
const gleich = organizerGegenstueck(alt, { checksum: "x", name: "Scan_007 – Brief 3 von 5.pdf", size: 1, text: lese(lohn(2, "1986,42")) });
soll("Gleicher Name „Brief 3 von 5“ + ähnlicher Text → neu abgelegt, Hinweis nennt März", gleich === null && aehnlicherBrief(alt, { name: "Scan_007 – Brief 3 von 5.pdf", text: lese(lohn(2, "1986,42")) })?.doc.id === "DOC-3");
// gleicher Name, aber nach neuer Trennung ein anderer Monat: der Monat entscheidet, nicht der Name
const verschoben = organizerGegenstueck(alt, { checksum: "v", name: "Scan_007 – Brief 4 von 5.pdf", size: 1, text: lese(lohn(4, "1992,42")) });
soll("Gleicher Name „Brief 4 von 5“, Inhalt aber Mai → neu abgelegt, Hinweis nennt den Mai, nicht den April", verschoben === null && aehnlicherBrief(alt, { name: "Scan_007 – Brief 4 von 5.pdf", text: lese(lohn(4, "1992,42")) })?.doc.id === "DOC-5");
// anderer Stapel mit gleichem Text: kein Treffer (nur Briefe desselben Stapels)
soll("Anderer Stapel („Scan_008 – …“) → kein Treffer über den Text", organizerGegenstueck(alt, { checksum: "y", name: "Scan_008 – Brief 1 von 5.pdf", size: 1, text: alt[0].textAuszug }) === null);
// Herkunft: gespeichert bei der neuen Ablage, beim nächsten Mal direkt erkannt; andere Seiten nie
const mitH = [{ id: "DOC-9", checksum: "c9", originalName: "Scan_009 – Brief 2 von 4.pdf", sizeBytes: 5, organizerHerkunft: { datei: "Scan_009.pdf", groesse: 900000, seiten: [3, 4] } }];
const h1 = organizerGegenstueck(mitH, { checksum: "z", name: "Scan_009 – Brief 2 von 3.pdf", size: 7, herkunft: { datei: "scan_009.pdf", groesse: 900000, seiten: [3, 4] } });
soll(`Gleiche Herkunft (Quelldatei + Seiten 3–4), anderer Name und andere Bytes → derselbe Brief (${h1?.wie})`, h1?.doc.id === "DOC-9" && h1?.wie === "herkunft");
soll("Andere Seiten derselben Quelldatei → kein Treffer", organizerGegenstueck(mitH, { checksum: "z", name: "Scan_009 – Brief 3 von 3.pdf", size: 7, herkunft: { datei: "Scan_009.pdf", groesse: 900000, seiten: [5] } }) === null);
// Unabhängige Prüfung 25.12.2026: ohne die Größe beider Quelldateien sagt „Scan.pdf, Seite 1“ nichts – der neue Brief wurde sonst nicht abgelegt und überschrieb Titel und Datum des alten
const ohneG = (a, b) => organizerGegenstueck([{ id: "DOC-A", checksum: "a1", originalName: "Scan – Brief 1 von 2.pdf", sizeBytes: 5, textAuszug: lohn(1, "1983,42"), organizerHerkunft: { datei: "Scan.pdf", ...(a ? { groesse: a } : {}), seiten: [1] } }], { checksum: "a2", name: "Scan – Brief 1 von 3.pdf", size: 7, text: "Muster Versicherung AG, ganz anderer Brief", herkunft: { datei: "Scan.pdf", ...(b ? { groesse: b } : {}), seiten: [1] } });
soll("Gleicher Name und gleiche Seiten, aber eine oder beide Größen fehlen oder sind verschieden → nie derselbe Brief, er wird abgelegt", [[0, 0], [900, 0], [0, 900], [900, 901]].every(([a, b]) => ohneG(a, b) === null));
soll("Mit gleicher Größe beider Quelldateien bleibt es derselbe Brief; die gleiche Prüfsumme gilt auch ohne Größe", ohneG(900, 900)?.wie === "herkunft" && organizerGegenstueck([{ id: "DOC-A", checksum: "a2", originalName: "x.pdf", sizeBytes: 5, organizerHerkunft: { datei: "Scan.pdf", seiten: [1] } }], { checksum: "a2", name: "y.pdf", size: 5 })?.wie === "pruefsumme");
if (!GEGEN) { globalThis.__herkunftOhneGroesseAlt = true; const alt = ohneG(900, 0); globalThis.__herkunftOhneGroesseAlt = false; soll("Gegenprobe alter Stand (__herkunftOhneGroesseAlt): der fremde Brief galt als derselbe", alt?.wie === "herkunft"); }
soll("Prüfsumme gleich → wie bisher (Name egal)", organizerGegenstueck(alt, { checksum: "alt2", name: "egal.pdf", size: 1 })?.doc.id === "DOC-3");
// Index → Ablage trägt die Herkunft; unsaubere Herkunft wird verworfen
soll("herkunftLesen: nur Name, Größe, ganze Seiten ≥ 1", JSON.stringify(herkunftLesen({ datei: "A.pdf", groesse: 10, seiten: [1, 2, -1, 2.5, "3"] })) === JSON.stringify({ datei: "A.pdf", groesse: 10, seiten: [1, 2] }) && herkunftLesen({ datei: "", seiten: [1] }) === undefined);
const datei = { name: "Scan_007 – Brief 2 von 6.pdf", size: 22001 };
const idx = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-20T08:00:00.000Z", app: "Datei-Organizer Pro 0.4.48", hinweis: "", lernregeln: [], verlauf: [],
  dateien: [{ pfad: datei.name, name: datei.name, groesse: datei.size, pruefstand: "frei", gesiebt_bis: "Inhalt", dringlichkeit: "keine", nummern: [], kurzfassung: "", paperless: { tags: [] },
    kategorie: "Rente, Arbeit & Sozialversicherung", schriftstueck: "Gehaltsabrechnung", absender: "Muster Lohnbau GmbH", datum: "2002-01-31", sicherheit: { kategorie: "von dir" }, gruende: {},
    herkunft: { datei: "Scan_007.pdf", groesse: 900000, seiten: [2] } }] });
const u = organizerUebernahme(idx, [datei], ["Rente, Arbeit & Sozialversicherung", "Archiv"], "2026-12-20");
const f = u.vorschlaege.get(organizerSchluessel(datei))?.fertig;
soll(`Index-Feld herkunft reist zur Ablage mit (${JSON.stringify(f?.herkunft)})`, !!f && f.herkunft?.datei === "Scan_007.pdf" && f.herkunft.seiten[0] === 2);
// 2.28.142: gleicher Name und gleiche Größe, aber anderer Inhalt = eine andere Datei (sonst ginge die neue verloren)
const scan = { id: "DOC-S", checksum: "s1", originalName: "Scan.pdf", sizeBytes: 5000, textAuszug: lohn(1, "1983,42") };
soll("Gleicher Name und gleiche Größe, anderer Inhalt → nicht dieselbe Unterlage", organizerGegenstueck([scan], { checksum: "s2", name: "Scan.pdf", size: 5000, text: "Muster Versicherung AG, Ihr neuer Versicherungsschein für die Hausratversicherung mit Beginn 01.01.2002, Beitrag 12,40 monatlich, zahlbar jeweils zum Ersten, mit freundlichen Grüßen" }) === null);
soll("Ebenso Lohn Februar gegen Lohn März (fast gleicher Text)", organizerGegenstueck([scan], { checksum: "s3", name: "Scan.pdf", size: 5000, text: lohn(2, "1986,42") }) === null);
soll("Ebenso ein Bild ohne gelesenen Text", organizerGegenstueck([{ ...scan, textAuszug: null }], { checksum: "s4", name: "Scan.pdf", size: 5000 }) === null);
soll("Gleicher Text, gleicher Name, gleiche Größe, andere Prüfsumme → neu abgelegt (Text ist kein Beweis)", organizerGegenstueck([scan], { checksum: "s5", name: "Scan.pdf", size: 5000, text: lohn(1, "1983,42") }) === null);
soll("Alte Unterlage ohne Prüfsumme: Name und Größe allein reichen auch dort nicht", organizerGegenstueck([{ ...scan, checksum: null }], { checksum: "s6", name: "Scan.pdf", size: 5000 }) === null);
// Titel nie nur ein Datum
const t = ablageTitel({ art: null, absender: "unbekannt", datum: "2002-03-15" });
soll(`Titel ohne Art und Absender ist nicht nur das Datum („${t}“)`, t !== "15.03.2002" && /15\.03\.2002$/.test(t));
const idx2 = idx.replace('"schriftstueck": "Gehaltsabrechnung", ', "").replace('"schriftstueck":"Gehaltsabrechnung",', "").replace('"absender":"Muster Lohnbau GmbH",', "").replace(/"titel":"[^"]*",?/, "");
const datei2 = { name: "15.03.2002.pdf", size: 5 };
const u2 = organizerUebernahme(idx2.replace(/Scan_007 – Brief 2 von 6\.pdf/g, "15.03.2002.pdf").replace('"groesse":22001', '"groesse":5').replace('"datum":"2002-01-31"', '"datum":"2002-03-15"'), [datei2], ["Rente, Arbeit & Sozialversicherung", "Archiv"], "2026-12-20");
const t2 = u2.vorschlaege.get(organizerSchluessel(datei2))?.fertig?.titel;
soll(`Dateiname nur ein Datum → kein Titel „15.03.2002“ („${t2}“)`, !!t2 && t2 !== "15.03.2002");
console.log(`\nOrganizer-Herkunft: ${gruen} grün · ${rot} rot`);
process.exit(rot ? 1 : 0);
