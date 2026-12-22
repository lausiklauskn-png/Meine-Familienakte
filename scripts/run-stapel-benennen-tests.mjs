// 2.28.120 (HS2 nach Klaus' Tablet-Test der 119): Kern des Stapel-Werkzeugs ohne Oberfläche – Vertragstrennung, Briefname „Art · Gegenpartei“,
// Absender nie aus Bank-/Fußzeilen, Datum normalisiert und nie eine Frist, vorhandene Textschicht prüfen. Alles erfunden. Je Punkt eine Gegenprobe.
const assert = (await import("node:assert/strict")).default;
const k = await import("../stapel-werkzeug/kern/erkennung.ts");
const b = await import("../stapel-werkzeug/kern/benennen.ts");
const u = await import("../stapel-werkzeug/kern/unsicher.ts");
let n = 0;
const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const H = new Date("2026-12-14T12:00:00");
const seite = (...zeilen) => ({ zeilen: zeilen.map(([text, y]) => ({ text, y, x: 10, w: 60, h: 1.5 })) });

// ---------- Punkt 3: Vertragstrennung ----------
{
  const kopf = (art, nr, datum) => seite(["Musterbank AG · Am Markt 1 · 12345 Musterstadt", 6], ["Frau", 12], ["Erika Beispiel", 14], ["Lindenweg 3", 16], ["12345 Musterstadt", 18],
    [art, 26], [`Kontonummer ${nr}`, 30], [`Datum: ${datum}`, 32], ["Zwischen der Musterbank AG und Frau Erika Beispiel wird folgender Vertrag geschlossen.", 40],
    ["§ 1 Gegenstand", 46], ["§ 2 Entgelte", 52], ["Mit freundlichen Grüßen", 82], ["Musterbank AG", 86]);
  // AGB-Rückseite mit Anrede und Datum oben – darf nicht schneiden
  const agb = () => seite(["Sehr geehrte Kundin, sehr geehrter Kunde,", 6], ["Stand: 01.07.2026", 9], ["Allgemeine Geschäftsbedingungen", 12], ["1. Geltungsbereich", 18], ["2. Änderungen", 24],
    ["3. Widerrufsrecht", 30], ["Gerichtsstand ist Musterstadt. Es gilt die Gewährleistung nach Gesetz.", 40], ["Mit freundlichen Grüßen", 80]);
  const seiten = [kopf("Girokontovertrag", "100200300", "01.07.2026"), agb(), kopf("Sparvertrag", "100200555", "01.07.2026"), agb(), kopf("Kreditkartenvertrag", "100200777", "03.07.2026"), agb()];
  const v = k.schnitteVorschlagen(seiten);
  const teile = k.teileAusSchnitten(seiten.length, v.schnitte.keys(), v.weg);
  assert.deepEqual(teile, [[0, 1], [2, 3], [4, 5]], JSON.stringify(teile) + JSON.stringify([...v.gruende]));
  // Gegenprobe: ohne Vertragsregel (alter Stand) schneidet die AGB-Seite mit „Sehr geehrte“
  const m = seiten.map((s) => k.seiteMerkmale(s.zeilen));
  const alt = k.schnittPunkte(m[0], m[1], m[0]);
  assert.ok(alt.punkte >= k.SCHNITT_AB, `Gegenprobe: alter Stand schneidet vor der AGB-Seite (${alt.punkte}: ${alt.gruende.join(", ")})`);
  assert.ok(m[1].klein && m[0].vertrag === "Girokontovertrag" && m[0].vertragNr === "100200300", JSON.stringify(m[0]));
  gruen(`Vertragstrennung: 3 Bankverträge (je Kopf + AGB) → genau 3; AGB-Seite mit „Sehr geehrte“ schneidet nicht (Gegenprobe ohne Vertragsregel: ${alt.punkte} Punkte → Schnitt)`);
}
{
  // gleicher Vertragstyp, gleiche Bank: anderes Datum → neuer Vertrag; Folgeseite mit laufendem Kopf (ohne Anschrift/Datum) → kein Schnitt
  const kopf = (datum) => seite(["Darlehensvertrag", 8], [`Datum: ${datum}`, 12], ["Darlehensgeber: Musterbank AG", 20], ["§ 1 Darlehen", 30]);
  const folge = seite(["Darlehensvertrag", 4], ["§ 5 Kündigung", 20], ["§ 6 Sicherheiten", 40]);
  const bed = seite(["Besondere Bedingungen", 6], ["(1) Tilgung", 20], ["(2) Sondertilgung", 30], ["(3) Verzug", 40]);
  const teile = (s) => { const v = k.schnitteVorschlagen(s); return k.teileAusSchnitten(s.length, v.schnitte.keys(), v.weg); };
  assert.deepEqual(teile([kopf("01.02.2026"), folge, bed, kopf("15.09.2026"), folge]), [[0, 1, 2], [3, 4]]);
  assert.deepEqual(teile([kopf("01.02.2026"), folge, kopf("01.02.2026")]), [[0, 1, 2]], "gleicher Kopf, gleiches Datum, ohne Anschrift: derselbe Vertrag");
  // Gegenprobe: ein normaler Brief nach dem Vertrag (Anschrift, Anrede, Betreff) bleibt ein eigener Brief
  const brief = seite(["Stadtwerke Lindwurm GmbH", 4], ["Herrn Ole Brink", 14], ["Kastanienweg 2", 16], ["12345 Lindwurm", 18], ["Datum: 03.03.2026", 22], ["Betreff: Abschlag", 28], ["Sehr geehrter Herr Brink,", 34]);
  assert.deepEqual(teile([kopf("01.02.2026"), folge, brief]), [[0, 1], [2]]);
  gruen("Vertrag: anderes Datum = neuer Vertrag, laufender Kopf und Bedingungen bleiben dabei; ein Brief danach bleibt eigener Brief");
}
{
  // Vertragsnummer, Laufzeit, Kündigungsfrist als Zusatzangabe
  const t = "Mietvertrag\nVertragsnummer: MV-2026-0042\nLaufzeit: unbefristet\nDie Kündigungsfrist beträgt drei Monate zum Monatsende.";
  assert.deepEqual(b.vertragAngaben(t), { nummer: "MV-2026-0042", laufzeit: "unbefristet", kuendigungsfrist: "drei Monate zum Monatsende" });
  assert.deepEqual(b.vertragAngaben("Sehr geehrte Frau Beispiel, anbei die Rechnung."), {}, "Gegenprobe: Brief ohne Vertragsangaben");
  gruen("Vertragsangaben: Nummer, Laufzeit, Kündigungsfrist (Gegenprobe: Brief ohne Angaben → leer)");
}

// ---------- Punkt 4: Briefname ----------
const ARBEIT = `Muster Logistik GmbH · Hafenstraße 4 · 20457 Hamburg
Herrn
Erik Beispiel
Lindenweg 3
21073 Hamburg
Arbeitsvertrag
zwischen der Firma Muster Logistik GmbH, Hafenstraße 4, 20457 Hamburg
und Herrn Erik Beispiel, Lindenweg 3, 21073 Hamburg
§ 1 Beginn des Arbeitsverhältnisses am 01.08.1999
Hamburg, den 30-07-99
Bankverbindung: Musterbank Hamburg · IBAN DE00 1234 5678 9000
Telefon 040 123456`;
const KUEND = `MUSTER TRANSPORTE
Industrieweg 9 · 30159 Hannover
Frau
Erika Beispiel
Ahornallee 7
30161 Hannover
Datum: 30.07.98
Kündigung Ihres Arbeitsverhältnisses
Sehr geehrte Frau Beispiel,
hiermit kündigen wir das Arbeitsverhältnis fristgerecht zum 31.10.1998.
Mit freundlichen Grüßen
Bankverbindung: Musterbank AG
Kto. 12345 BLZ 200 300 40`;
{
  const a = b.briefName(ARBEIT, { heute: H }), c = b.briefName(KUEND, { heute: H });
  assert.equal(a.titel, "Arbeitsvertrag · Muster Logistik GmbH"); assert.ok(a.sicher);
  assert.equal(c.titel, "Kündigung · Muster Transporte · zum 31.10.1998"); assert.ok(c.sicher);
  assert.ok(!/Erik|Erika|Musterbank/.test(a.titel + c.titel), "nie der eigene Name, nie die Bank");
  // eigener Name in „zwischen … und …“ an erster Stelle – Gegenpartei bleibt die Firma
  const umgekehrt = "Arbeitsvertrag\nzwischen Herrn Erik Beispiel, Lindenweg 3\nund der Muster Logistik GmbH, Hafenstraße 4";
  assert.equal(b.briefName(umgekehrt, { heute: H, eigene: ["Erik Beispiel"] }).gegenpartei, "Muster Logistik GmbH");
  const leer = b.briefName("Seite 3\nweiter im Text ohne Kopf", { heute: H });
  assert.ok(leer.titel === "Name?" && !leer.sicher, JSON.stringify(leer));
  assert.ok(!/^Brief\b/.test(leer.titel), "nie bloß „Brief n“");
  gruen(`Briefname: „${a.titel}“, „${c.titel}“; eigener Name/Bank nie; unsicher → „Name?“ (Gegenprobe ohne Kopf)`);
}

{
  // CI-Fund (lesbare-kopie): Betreff ohne bekanntes Art-Wort und Absender über der Absenderzeile – vorher „Finanzamt Probestadt“ allein bzw. kein Absender
  const fa = "Finanzamt Probestadt\nFinanzamt Probestadt · Steuerweg 5 · 12340 Probestadt\nFamilie Erika Muster\nBeispielweg 3\n12345 Probestadt\nProbestadt, 13.03.2026\nBetreff: Einkommensteuer 2025\nSehr geehrte Damen und Herren,";
  const bkk = "Beispiel BKK\nBeispiel BKK · Postfach 10 20 30 · 65432 Kassenstadt\nHerrn Ole Beispiel\nLindenallee 17\n23456 Musterdorf\nBetreff: Ihr Antrag auf Kostenübernahme";
  assert.equal(b.briefName(fa, { heute: H }).titel, "Einkommensteuer 2025 · Finanzamt Probestadt");
  assert.deepEqual(b.empfaengerNamen(bkk), ["Ole Beispiel"], "Absenderzeile beendet das Anschriftfeld nach oben");
  assert.equal(b.briefName(bkk, { heute: H }).titel, "Antrag · Beispiel BKK");
  assert.equal(b.dokumentArt("Rechnung Nr. 2026-105\nPosition Menge Preis"), "Rechnung", "Überschrift „Rechnung Nr. …“");
  gruen("Betreff ohne Art-Wort wird die Art („Einkommensteuer 2025 · Finanzamt Probestadt“), Absender über der Absenderzeile ist nicht „eigen“, „Rechnung Nr. …“ = Rechnung");
}

// ---------- Punkt 5: Absender ----------
{
  const t = "Stadtwerke Lindwurm GmbH\nPostfach 12 34 · 12345 Lindwurm\nHerrn Ole Brink\nKastanienweg 2\n12345 Lindwurm\nIhre Jahresabrechnung 2025\nSehr geehrter Herr Brink,\nanbei.\nBankverbindung: Musterbank Lindwurm\nIBAN DE12 3456";
  assert.equal(b.absenderFinden(t), "Stadtwerke Lindwurm GmbH");
  const nurFuss = "Sehr geehrter Herr Brink,\nanbei.\nBankverbindung: Musterbank Lindwurm\nTelefon 0123 4567\nIBAN DE12 3456";
  assert.equal(b.absenderFinden(nurFuss), "", "Gegenprobe: nur Bank-/Telefonzeilen → kein Absender (lieber leer)");
  assert.equal(b.absenderFinden(KUEND), "Muster Transporte", "erste Zeile des Absenderblocks, Schreibweise wiederhergestellt");
  assert.equal(b.schreibweise("MUSTER LOGISTIK GMBH"), "Muster Logistik GmbH"); assert.equal(b.schreibweise("AOK NORDWEST"), "AOK Nordwest");
  assert.equal(b.schreibweise("Muster Logistik GmbH"), "Muster Logistik GmbH", "Gegenprobe: normale Schreibweise bleibt");
  for (const z of ["Bankverbindung: Musterbank", "IBAN DE00 1234", "BIC MUSTDEFFXXX", "Telefon 040 123456", "Kto. 12345 BLZ 200 300 40", "Amtsgericht Musterstadt HRB 1234"]) assert.ok(b.NIE_ABSENDER.test(z), z);
  gruen("Absender: Fußzeile „Bankverbindung: Musterbank …“ → Firma aus dem Kopf; nur Bankzeilen → leer (Gegenprobe); MUSTER LOGISTIK GMBH → Muster Logistik GmbH");
}

// ---------- Punkt 6: Datum ----------
{
  assert.equal(b.datumNormal("30-07-99", H), "1999-07-30"); assert.equal(b.datumNormal("30.07.99", H), "1999-07-30"); assert.equal(b.datumNormal("5.3.27", H), "2027-03-05");
  assert.equal(b.datumNormal("30. Juli 1999", H), "1999-07-30"); assert.equal(b.datumNormal("31.02.2026", H), null, "kein 31. Februar");
  assert.equal(b.briefDatum(ARBEIT, H), "1999-07-30", "„Ort, den 30-07-99“");
  assert.equal(b.briefDatum(KUEND, H), "1998-07-30", "„Datum: 30.07.98“, nicht die Frist");
  assert.deepEqual(b.fristDaten(KUEND, H).map((f) => f.datum), ["1998-10-31"]);
  assert.ok(b.istNurFrist(KUEND, "1998-10-31", H) && !b.istNurFrist(KUEND, "1998-07-30", H));
  assert.equal(b.briefDatum("Kündigung zum 31.10.1998\nbitte bis 15.10.1998 bestätigen", H), null, "Gegenprobe: nur Fristen → kein Briefdatum");
  gruen("Datum: 30-07-99 / 30.07.99 → 30.07.1999; „Kündigung zum 31.10.1998“ ist Termin-Vorschlag, nie Briefdatum (Gegenprobe nur Fristen → leer)");
}
{
  // Anschluss der Akte (lib/stapel-vorschlag.ts): Titel, Absender, Datum, Termin aus dem Kern
  const { teilVorschlag } = await import("../lib/stapel-vorschlag.ts");
  const v = await teilVorschlag(KUEND, { name: "Stapel – Brief 2 von 5.pdf", heute: "2026-12-14" });
  assert.equal(v.titel, "Kündigung · Muster Transporte · zum 31.10.1998"); assert.equal(v.absender, "Muster Transporte"); assert.equal(v.datum, "1998-07-30");
  assert.ok(v.termine.some((t) => t.datum.startsWith("1998-10-31")), JSON.stringify(v.termine)); assert.ok(v.nameSicher);
  const w = await teilVorschlag("Seite 3\nweiter im Text ohne Kopf und ohne Angaben, nur Fließtext.", { name: "Stapel – Brief 3 von 5.pdf", heute: "2026-12-14" });
  assert.ok(w.titel === "Name?" && !w.nameSicher, JSON.stringify(w));
  gruen(`Anschluss der Akte: „${v.titel}“, Absender „${v.absender}“, Datum ${v.datum}, Termin 31.10.1998; ohne Angaben „Name?“ statt „Brief 3 von 5“`);
}

// ---------- Punkt 2: vorhandene Textschicht ----------
{
  const gut = "Sehr geehrte Frau Beispiel, mit diesem Schreiben erhalten Sie die Abrechnung für das Jahr 2025. Bitte prüfen Sie die Angaben und überweisen den Betrag bis zum 30.01.2026.";
  const muell = "ÿþ#$%& Ƒ‚ƒ„ …†‡ˆ‰ Š‹ŒŽ ‘’“” •–—˜™ š›œžŸ ¡¢£¤ ¥¦§¨ ©ª«¬ ®¯°± ²³´µ ¶·¸¹ º»¼½ ¾¿ÀÁ ÂÃÄÅ";
  const zufall = "xqzt vbnm rtzp kjhg wqrs plmk zzxv bnmq trew qwrt zxcv lkjh mnbv";
  assert.ok(u.textschichtTaugt(gut).taugt, JSON.stringify(u.textschichtTaugt(gut)));
  assert.ok(!u.textschichtTaugt(muell).taugt && !u.textschichtTaugt(zufall).taugt && !u.textschichtTaugt("").taugt, "Müll, Buchstabensalat, leer → selbst lesen");
  assert.deepEqual(u.textschichtUnsicher("Bitte die Rechn1ung prüfen und Kndtrwq zahlen").map((x) => x.s), [10, 31], "nur Wörter, die nicht wie Wörter aussehen");
  assert.deepEqual(u.textschichtUnsicher(gut), [], "Gegenprobe: gute Textschicht ohne Markierung");
  gruen("Textschicht: echte Wörter → übernehmen; Müll/Buchstabensalat/leer → selbst lesen; Unsicheres nur über das Wörterbuch (Gegenprobe: gute Zeile ohne Markierung)");
}

{
  // stapelAnalysieren: gute Textschicht → kein Aufruf der Texterkennung; Müll oder leer → nur diese Seite selbst lesen
  const ix = await import("../stapel-werkzeug/kern/index.ts");
  const GUT = "Sehr geehrte Frau Beispiel, mit diesem Schreiben erhalten Sie die Abrechnung für das Jahr 2025. Bitte prüfen Sie die Angaben.";
  const MUELL = "ÿþ#$%& Ƒ‚ƒ„ …†‡ˆ‰ Š‹ŒŽ ‘’“” •–—˜™ š›œžŸ ¡¢£¤ ¥¦§¨ ©ª«¬ ®¯°± ²³´µ ¶·¸¹";
  const leinwand = () => { const c = { width: 0, height: 0, getContext: () => ({ fillRect() {}, drawImage() {}, getImageData: (_x, _y, w, h) => { const d = new Uint8ClampedArray(w * h * 4).fill(255); for (let i = 0; i < d.length; i += 4 * 9) d[i] = d[i + 1] = d[i + 2] = 20; return { data: d }; } }), toDataURL: () => "data:image/jpeg;base64," }; return c; };
  const pdfjs = (texte) => ({ getDocument: () => ({ promise: Promise.resolve({ numPages: texte.length, destroy: async () => {}, getPage: async (i) => ({
    getViewport: ({ scale }) => ({ width: 600 * scale, height: 848 * scale }), render: () => ({ promise: Promise.resolve() }),
    getTextContent: async () => ({ items: texte[i - 1] ? [{ str: texte[i - 1], transform: [10, 0, 0, 10, 50, 700], width: 400 }] : [] }) }) }) }) });
  const lauf = async (textNutzen) => { const gelesen = []; const a = await ix.stapelAnalysieren(new Uint8Array(4), { pdfjs: pdfjs([GUT, MUELL, ""]), leinwand, textNutzen, ocr: async () => { gelesen.push("ocr"); return [{ text: "Erkannter Text der Seite", y: 10, x: 10, w: 50, h: 2 }]; } }); return { a, n: gelesen.length }; };
  const mit = await lauf(undefined), immer = await lauf(false);
  assert.equal(mit.n, 2, "Seite 1 (gute Textschicht) ohne Texterkennung, Seiten 2 und 3 mit");
  assert.ok(mit.a.seiten[0].textschicht && !mit.a.seiten[0].ocr && mit.a.seiten[1].ocr && mit.a.seiten[2].ocr, JSON.stringify(mit.a.seiten.map((x) => [x.textschicht, x.ocr])));
  assert.equal(immer.n, 3, "„Immer selbst lesen“: jede Seite");
  assert.ok(MUELL.length > 40, "Gegenprobe: alter Stand (> 40 Zeichen = übernehmen) hätte die Müll-Textschicht genommen");
  gruen("Textschicht im Lesen: gute Seite ohne Texterkennung, Müll und leer → Texterkennung nur dort (2 von 3); „Immer selbst lesen“ → 3 von 3; Gegenprobe alter Stand nahm Müll");
}

{
  // HS2 15.12.: schlecht gelesene Seite im automatischen Lauf EINMAL mit „Genau“ nachlesen; bleibt sie schlecht → Brief „bitte prüfen“
  const ix = await import("../stapel-werkzeug/kern/index.ts");
  const leinwand = () => ({ width: 0, height: 0, getContext: () => ({ fillRect() {}, drawImage() {}, getImageData: (_x, _y, w, h) => { const d = new Uint8ClampedArray(w * h * 4).fill(255); for (let i = 0; i < d.length; i += 4 * 9) d[i] = d[i + 1] = d[i + 2] = 20; return { data: d }; } }), toDataURL: () => "data:image/jpeg;base64," });
  const pdfjs = { getDocument: () => ({ promise: Promise.resolve({ numPages: 2, destroy: async () => {}, getPage: async () => ({ getViewport: ({ scale }) => ({ width: 600 * scale, height: 848 * scale }), render: () => ({ promise: Promise.resolve() }), getTextContent: async () => ({ items: [] }) }) }) }) };
  const zeile = (t, w) => ({ text: t, y: 10, x: 5, w: 80, h: 2, unsicher: w.map((x) => ({ s: t.indexOf(x), l: x.length })) });
  const schlecht = () => Array.from({ length: 8 }, (_, i) => zeile(`Wrot Kxabe Pluem ${10 + i},50 Euro`, ["Wrot", "Kxabe", "Pluem"]));
  const gut = () => [zeile("Sehr geehrte Frau Beispiel, anbei die Abrechnung.", [])];
  let nach = 0;
  const mit = await ix.stapelAnalysieren(new Uint8Array(4), { pdfjs, leinwand, ocr: async () => schlecht(), nachlesen: async () => { nach++; return gut(); } });
  assert.equal(nach, 2, "jede schlechte Seite genau einmal nachgelesen");
  assert.ok(mit.seiten.every((x) => x.nachgelesen && !x.schlecht), JSON.stringify(mit.seiten.map((x) => [x.nachgelesen, x.schlecht])));
  const ohne = await ix.stapelAnalysieren(new Uint8Array(4), { pdfjs, leinwand, ocr: async () => schlecht() });
  assert.ok(ohne.seiten.every((x) => x.schlecht === 24 && !x.nachgelesen), "Gegenprobe ohne Nachlesen: schlecht");
  const bleibt = await ix.stapelAnalysieren(new Uint8Array(4), { pdfjs, leinwand, ocr: async () => schlecht(), nachlesen: async () => schlecht() });
  assert.ok(bleibt.seiten.every((x) => x.schlecht && x.nachgelesen), "auch mit „Genau“ schlecht → bleibt schlecht");
  assert.deepEqual(ix.teilPruefen(bleibt, [0, 1]), ["Seite 1 schlecht gelesen", "Seite 2 schlecht gelesen"]);
  assert.deepEqual(ix.teilPruefen(mit, [0, 1]), [], "Gegenprobe: nach dem Nachlesen gut → nichts zu prüfen");
  const schon = await ix.stapelAnalysieren(new Uint8Array(4), { pdfjs, leinwand, ocr: async () => schlecht(), nachlesen: async () => null });
  assert.ok(schon.seiten.every((x) => x.schlecht && !x.nachgelesen), "schon mit „Genau“ gelesen (null): nicht noch einmal");
  gruen("Schlecht gelesene Seite: einmal mit „Genau“ nachgelesen (2 Seiten → 2 Aufrufe), danach gut; bleibt sie schlecht → „Seite n schlecht gelesen“ (bitte prüfen); Gegenprobe ohne Nachlesen: schlecht");
}

// ---------- Punkt 7: unsichere Wörter ----------
{
  u.woerterbuchLeeren(); const G = 63;
  assert.ok(!u.unsicherMarkieren("Beitragsrechnung", 40, G) && !u.unsicherMarkieren("Kundenservice", 40, G), "zusammengesetzt aus bekannten Teilen");
  assert.ok(u.unsicherMarkieren("Beitragsrechnunq", 40, G), "Gegenprobe: verlesenes Wort bleibt markiert");
  assert.ok(!u.unsicherMarkieren("i", 10, G) && !u.unsicherMarkieren("|", 10, G), "einzelner Buchstabe/Strich ist kein Wort");
  assert.ok(!u.unsicherMarkieren("(Rechnung)", 40, G) && u.unsicherMarkieren("(Rechnunq)", 40, G), "Satzzeichen abgetrennt");
  assert.ok(!u.wichtigesWort("Kunden/") && u.wichtigesWort("12/345") && u.wichtigesWort("100 €".split(" ")[1]), "Schrägstrich am Rand macht kein Wort wichtig");
  u.woerterbuchErgaenzen(["Probestadt"]); assert.ok(!u.unsicherMarkieren("Probestadt", 41, G)); u.woerterbuchLeeren(); assert.ok(u.unsicherMarkieren("Probestadt", 41, G));
  // schlecht gelesene Seite: nur wichtige Angaben bleiben markiert; gute Seite unverändert (Gegenprobe)
  const z = (text, w) => ({ text, unsicher: w.map((x) => ({ s: text.indexOf(x), l: x.length })) });
  const schlecht = Array.from({ length: 8 }, (_, i) => z(`Wrot Kxabe Pluem ${10 + i},50 Euro am 0${i + 1}.03.2026`, ["Wrot", "Kxabe", "Pluem", `${10 + i},50`]));
  const v = u.unsicherVerdichten(schlecht);
  assert.equal(v.schlecht, 32); assert.ok(v.zeilen.every((x) => x.unsicher?.length === 1 && /,50$/.test(x.text.slice(x.unsicher[0].s, x.unsicher[0].s + x.unsicher[0].l))), JSON.stringify(v.zeilen[0]));
  const gut = [z("Sehr geehrte Frau Beispiel, die Rechnunq liegt bei.", ["Rechnunq"]), z("Mit freundlichen Grüßen", [])];
  assert.deepEqual(u.unsicherVerdichten(gut), { zeilen: gut, schlecht: 0 }, "Gegenprobe: gute Seite bleibt, wie sie ist");
  gruen("Unsichere Wörter: zusammengesetzte bekannte Wörter, einzelne Zeichen, Satzzeichen am Rand, Wörterbuch des Lesens (Gegenproben: verlesen bleibt markiert)");
}

// ---------- 2.28.124: Formular-Datum in Kästchen, Trennstrich am Zeilenende (Klaus' Versicherungsnachweis; erfunden) ----------
{
  const formular = "Muster Post AG · Besoldungszentrum\nVersicherungsnachweis\nAusgestellt am\n24 | 02 | 97\nHerrn Tore Sandmoor\nBeschäftigung vom 01.01.1996 bis 31.12.1996";
  assert.equal(b.briefDatum(formular, H), "1997-02-24");
  assert.equal(b.briefDatum("Ausgestellt am 24 02 97", H), "1997-02-24");
  assert.equal(b.briefDatum("Datum der Ausstellung: 05|11|2003", H), "2003-11-05");
  assert.equal(b.briefDatum("Telefon 24 02 97 12", H), null); // Ziffern mit Leerzeichen ohne Datumswort bleiben kein Datum
  globalThis.__kaestchenDatumAlt = true; const alt = b.briefDatum(formular, H); delete globalThis.__kaestchenDatumAlt;
  assert.equal(alt, null);
  gruen("Formular: „Ausgestellt am“ + Datum in Kästchen „24 | 02 | 97“ (auch „24 02 97“, Wort darüber) → 24.02.1997; Ziffern ohne Datumswort nicht; Gegenprobe alter Stand: kein Datum");
  const werbe = "Muster Werbe-\ngesellschaft mbH\nHafenstr. 1\n24103 Kiel\n\nHerrn Tore Sandmoor\nLerchenstieg 14\n24937 Flensburg";
  assert.equal(b.absenderFinden(werbe), "Muster Werbegesellschaft mbH");
  assert.equal(b.absenderFinden("B&R Muster Logistik GmbH\nHafenstr. 1\n24103 Kiel"), "B&R Muster Logistik GmbH");
  globalThis.__trennstrichAlt = true; const altW = b.absenderFinden(werbe); delete globalThis.__trennstrichAlt;
  assert.notEqual(altW, "Muster Werbegesellschaft mbH");
  gruen(`Absender über Trennstrich am Zeilenende zusammengezogen („Muster Werbegesellschaft mbH“), „&“ bleibt; Gegenprobe alter Stand: „${altW}“`);
}

{ // 2.28.125 (DO über HS5): unverändert gespeichertes Vorschlagsdatum wird keine Vorgabe „von Hand“
  const f = { titel: "Steuerrückstände · Finanzamt Musterstadt", datum: "2026-12-17", vorschlag: "Steuerrückstände · Finanzamt Musterstadt", vorschlagDatum: "2026-12-17" };
  assert.deepEqual(b.kopfVorgabe(f), {});
  assert.deepEqual(b.kopfVorgabe({ ...f, datum: "2026-11-03" }), { datum: "2026-11-03" });
  assert.deepEqual(b.kopfVorgabe({ ...f, titel: "Mein Brief" }), { titel: "Mein Brief" });
  assert.deepEqual(b.kopfVorgabe(f, { datum: "2026-12-17" }), { datum: "2026-12-17" }); // schon von Hand gesetzt: bleibt
  assert.deepEqual(b.kopfVorgabe({ ...f, vorschlagDatum: "" }), { datum: "2026-12-17" }); // kein Vorschlag → eingetragenes Datum ist von Hand
  assert.deepEqual(b.kopfVorgabe({ ...f, datum: "17.12." }), {});
  const alt = b.kopfVorgabe(f, undefined, true);
  assert.deepEqual(alt, { datum: "2026-12-17" });
  gruen("Titel/Datum an der Schnittlinie: nur Geändertes wird Vorgabe von Hand; unverändert gespeichertes Vorschlagsdatum nicht; Gegenprobe alter Stand: Datum wurde Vorgabe");
}

{ // 2.28.138 (Fund Datei-Organizer an Gehaltsabrechnungen, erfundener Nachbau): der Spaltenkopf der Sozialversicherung ist nie Titel oder Absender
  const abrechnung = (kopf, firma = "") => `${firma}Herrn\nOle Probe\nLindenweg 4\n12345 Beispielstadt\nAbrechnung der Brutto/Netto-Bezüge für Mai 2004\n${kopf}\n30 1 1 1 1 30 1\nPersonalnummer 004711 Steuerklasse 3\nGesamt-Brutto 2.900,00\nNetto-Verdienst 2.003,85\nAuszahlung 1.879,85`;
  const koepfe = ["SV-Tage KV RV AV PV St-Tage SV-AG Anteil", "St-Tage SV-AG-Anteil", "SV - Tage KV RV AV PV St - Tage SV - AG Anteil", "KV RV AV PV", "SV-Tg. St-Tg. SV-AG-Anteil"], muell = /SV|St-?T|KV|AV|Anteil|Tage/;
  for (const k of koepfe) {
    const ohne = b.briefName(abrechnung(k), { heute: H }), mit = b.briefName(abrechnung(k, "Muster Lohnbau GmbH · Hafenstraße 6 · 12345 Beispielstadt\n"), { heute: H });
    assert.ok(!muell.test(ohne.titel) && ohne.gegenpartei === "" && !ohne.sicher, `${k}: ${JSON.stringify(ohne)}`);
    assert.equal(mit.gegenpartei, "Muster Lohnbau GmbH", k); assert.ok(!muell.test(mit.titel), mit.titel);
  }
  for (const x of ["AOK Nord", "VW AG", "DRK Kiel e.V.", "Muster Tage GmbH", "HNO Praxis Kiel", "Stadt Kiel"]) assert.equal(b.istTabellenkopf(x), false, x);
  globalThis.__tabellenkopfAlt = true; const alt = koepfe.map((k) => b.briefName(abrechnung(k), { heute: H })); delete globalThis.__tabellenkopfAlt;
  assert.ok(alt.some((x) => muell.test(x.titel) && x.sicher), JSON.stringify(alt));
  gruen(`Spaltenkopf der Sozialversicherung (fünf Schreibweisen) nie Titel oder Absender, Firma oben bleibt; Gegenprobe alter Stand: „${alt.find((x) => muell.test(x.titel) && x.sicher).titel}“ als sicher`);
}

console.log(`\nStapel benennen (2.28.120): ${n} grün`);
