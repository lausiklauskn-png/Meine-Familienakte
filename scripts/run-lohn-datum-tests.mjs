// 2.28.169: Gehalts-, Lohn-, Bezüge- und Rentenabrechnungen tragen ihren Abrechnungsmonat, nie Eintritt, Geburt oder „gültig ab“. Andere Dokumentarten bleiben, wie sie waren. Alles erfunden.
// GEGEN=1: alter Stand (`__lohnDatumAlt`) → muss rot werden. ZAHLEN=1 zeigt alt → neu je Abrechnung.
import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
if (process.env.GEGEN === "1") globalThis.__lohnDatumAlt = true; if (process.env.GEGEN === "2") globalThis.__keinTitelAlt = true; if (process.env.GEGEN === "3") globalThis.__lohnBriefAlt = true; /* 3: auch ein Brief, der sie nur erwähnt */ // 2: Renten-Meldung und Unterschrift gelten als Überschrift → rot
const { lohnDatum: L, mitLohnKopf, nurNieDatum } = await import("../lib/lohn-datum.ts"), { erkenneDokumentDatum: D } = await import("../lib/central-intake.ts"), { teilVorschlag } = await import("../lib/stapel-vorschlag.ts"), { schemaTitel } = await import("../lib/schema-name.ts"), { briefTitel } = await import("../lib/briefkopf-titel.ts");
const { datumVorschlaege, titelMitDatum } = await import("../lib/lohn-datum-berichtigen.ts"), { organizerUebernahme } = await import("../lib/organizer-uebernahme.ts");
let gruen = 0, rot = 0; const probe = async (n, f) => { try { await f(); gruen++; console.log(`🟢 ${n}`); } catch (e) { rot++; console.log(`🔴 ${n}: ${String(e.message).slice(0, 700)}`); } };
const WERTE = "Gesamt-Brutto 3.200,00\nLohnsteuer 410,00\nKrankenversicherung 250,00\nRentenversicherung 297,60\nAuszahlungsbetrag 2.230,00";
const PERSON = "Personal-Nr. 4711  Geburtsdatum 05.06.1980  Eintritt 01.04.2015\nSteuerklasse 1  gültig ab 01.01.2016  Konzerneintritt 01.02.2012\nTarif ab 01.03.2023";
// [Aufbau, Text, Datum]
export const ABRECHNUNGEN = [
  ["Brutto/Netto-Bezüge für März 2024", `Beispielwerk Nord GmbH\nAbrechnung der Brutto/Netto-Bezüge für März 2024\n${PERSON}\n${WERTE}`, "2024-03-31"],
  ["Verdienstabrechnung 03/2024", `Muster Logistik GmbH\nVerdienstabrechnung 03/2024\n${PERSON}\n${WERTE}`, "2024-03-31"],
  ["Abrechnungsmonat 202403", `Probe Handel AG\nEntgeltabrechnung\nEintrittsdatum: 01.04.2015  Abrechnungsmonat 202403\nGeburtsdatum: 05.06.1980\n${WERTE}`, "2024-03-31"],
  ["Zeitraum 01.03.2024–31.03.2024", `Gehaltsabrechnung\nErfundene Bau KG\nEintritt: 01.04.2015\nZeitraum 01.03.2024–31.03.2024\n${WERTE}`, "2024-03-31"],
  ["Zeitraum 01.03. - 31.03.2024", `Gehaltsabrechnung\nGeb.-Datum 05.06.1980\nAbrechnungszeitraum 01.03. - 31.03.2024\n${WERTE}`, "2024-03-31"],
  ["Zeitraum 16.02.2024 bis 15.03.2024", `Lohnabrechnung\nEintritt 01.04.2015\nLohnzeitraum: 16.02.2024 bis 15.03.2024\n${WERTE}`, "2024-03-31"],
  ["Zahltag im Monat", `Lohn- und Gehaltsabrechnung Februar 2024\nEintritt 01.04.2015\nZahltag: 27.02.2024\n${WERTE}`, "2024-02-27"],
  ["Zahltag im Monat danach", `Lohnabrechnung Februar 2024\nEintritt 01.04.2015\nAuszahlung am 10.03.2024\n${WERTE}`, "2024-02-29"],
  ["Druckdatum nebenan", `Entgeltabrechnung Mai 2023    Druckdatum: 26.05.2023\nEintritt 01.04.2015\n${WERTE}`, "2023-05-31"],
  ["Tabelle: Kopfzeile, Werte darunter", `Beispielwerk Nord GmbH\nVerdienstabrechnung\nPersonal-Nr.   Geburtsdatum   Steuerklasse   Eintritt\n4711           05.06.1980     1              01.04.2015\nMonat/Jahr\n11/2022\n${WERTE}`, "2022-11-30"],
  ["Eintritt ausgeschrieben vor dem Monat", `Verdienstabrechnung\nEintritt: 1. April 2015\nMonat: Juli 2021\n${WERTE}`, "2021-07-31"],
  ["Rückrechnung für einen anderen Monat", `Beispielwerk Nord GmbH\nRückrechnung für Januar 2024\nAbrechnung der Brutto/Netto-Bezüge für März 2024\n${PERSON}\n${WERTE}`, "2024-03-31"],
  ["Bezügemitteilung (öffentlicher Dienst)", `Landesamt Beispielstadt\nBezügemitteilung für den Monat Dezember 2019\nDienstzeitbeginn 01.08.1999\nBruttobezüge 4.100,00\nLohnsteuer 600,00\nAuszahlung 2.900,00`, "2019-12-31"],
  ["Betriebsrente", `Erfundene Pensionskasse\nRentenabrechnung 06/2020\nRentenbeginn: 01.07.2018\nGeburtsdatum: 05.06.1953\nMonatsrente brutto 640,00\nKrankenversicherung 92,00\nZahlbetrag 548,00`, "2020-06-30"],
  ["Versorgungsbezüge", `Abrechnung der Versorgungsbezüge\nfür September 2018\nVersorgungsbeginn 01.01.2010\nBrutto 2.100,00\nLohnsteuer 130,00\nÜberweisung 1.970,00`, "2018-09-30"],
  ["zweistelliges Jahr", `Lohnabrechnung 04/98\nEintritt 01.10.89\nBruttolohn 4.200,00 DM\nLohnsteuer 700,00 DM\nAuszahlung 2.600,00 DM`, "1998-04-30"],
  ["Englisch: Pay Slip March 2024", `Example Works Ltd\nPay Slip March 2024\nEmployee No 4711  Date of Birth 05/06/1980  Hire Date 01/04/2015\nGross Pay 3,200.00\nIncome Tax 410.00\nNet Pay 2,230.00`, "2024-03-31"],
  ["Englisch: Pay Period", `Example Works Inc\nEarnings Statement\nHire Date: 04/01/2015\nPay Period: 03/01/2024 - 03/31/2024\nPay Date: 03/28/2024\nGross 3,200.00\nFederal Tax 410.00\nNet Pay 2,230.00`, "2024-03-28"],
  ["Englisch: Payslip 2024-03", `Payslip 2024-03\nStart Date 2015-04-01\nGross Pay 3,200.00\nTax 410.00\nNet Pay 2,230.00`, "2024-03-31"],
  ["Texterkennung: Überschrift mit Fehlern", `Beispielwerk Nord GrnbH\nAbrechnunq der Brutto/Netto-Bezuge fur Marz 2O24\nPersonal-Nr. 47l1 Geb.-Datum O5.06.1980 Eintritt 0l.04.2015\n${WERTE}`, "2024-03-31"],
  ["Texterkennung: Gehaltsabrechnunq Dezernber", `Gehaltsabrechnunq Dezernber 2023\nEintritt 0l.04.2O15\n${WERTE}`, "2023-12-31"],
  ["Texterkennung: Verdienst abrechnung O3/2024", `Verdienst abrechnung O3/2024\nEintrittsdaturn 01.04.2015\n${WERTE}`, "2024-03-31"],
  ["Texterkennung: Ju1i", `Entge1tabrechnung Ju1i 2022\nEintritt 01.04.2015\n${WERTE}`, "2022-07-31"],
  ["Tabelle: Eintritt und Monat nebeneinander", `Probe Handel AG\nLohnabrechnung\nPers.-Nr.  Eintritt    Abr.-Monat  St.Kl.\n4711       01.04.2015  03/2024     1\n${WERTE}`, "2024-03-31"],
  ["Eintritt direkt vor dem Abrechnungsmonat", `Entgeltabrechnung\nEintritt 01.04.2015 Abrechnungsmonat: März 2024 gültig ab 01/2016\n${WERTE}`, "2024-03-31"],
  ["Monat in eigener Zeile, Tarif ab 03/2023", `Abrechnung der Brutto/Netto-Bezüge\nTarif ab 03/2023\nFormular Version 01/2019\n4711 Mara Testfeld\nfür März 2024            28.03.2024   Blatt 1\n${WERTE}`, "2024-03-31"],
  ["Ganze Seite in einer Zeile", `Beispielwerk Nord GmbH Musterweg 1 12345 Beispielstadt Abrechnung der Brutto/Netto-Bezüge für März 2024 ${PERSON.replace(/\n/g, " ")} ${WERTE.replace(/\n/g, " ")}`, "2024-03-31"],
  ["Nachberechnung steht in der Überschrift mit", `Gehaltsabrechnung März 2024 mit Nachberechnung Januar 2024\nEintritt 01.04.2015\n${WERTE}`, "2024-03-31"],
  ["Jahreswerte stören nicht", `Lohnabrechnung Mai 2024\nEintritt 01.04.2015\nJahreswerte 01.01.2024 - 31.05.2024 kumuliert\n${WERTE}`, "2024-05-31"],
  ["Anrede an alle über der echten Abrechnung", `Beispielwerk Nord GmbH\nSehr geehrte Mitarbeiterinnen und Mitarbeiter,\nGehaltsabrechnung März 2024\n${PERSON}\n${WERTE}`, "2024-03-31"],
  ["„An: …“ und „Liebe Kolleginnen“", `Beispielwerk Nord GmbH\nAn: Anna Erfunden\nLiebe Kolleginnen und Kollegen,\nLohnabrechnung 03/2024\n${PERSON}\n${WERTE}\nViele Grüße\nLohnbüro`, "2024-03-31"],
  ["Ohne Monat: nie der Eintritt, lieber das Datum des Papiers", `Gehaltsabrechnung\nEintrittsdatum: 01.04.2015\nGeburtsdatum: 05.06.1980\nDatum: 28.03.2024\n${WERTE}`, "2024-03-28"],
  ["Ohne Monat und nur Eintritt/Geburt: kein Datum", `Gehaltsabrechnung\nEintrittsdatum: 01.04.2015\nGeburtsdatum: 05.06.1980\n${WERTE}`, null],
];
const alt = (f) => { const v = globalThis.__lohnDatumAlt; globalThis.__lohnDatumAlt = true; try { return f(); } finally { if (v) globalThis.__lohnDatumAlt = v; else delete globalThis.__lohnDatumAlt; } };
if (process.env.ZAHLEN) for (const [n, t, soll] of ABRECHNUNGEN) console.log(`${D(t) === soll ? "  " : "!!"} ${n}: ${alt(() => D(t))} → ${D(t)} (soll ${soll})`);

for (const [n, t, soll] of ABRECHNUNGEN) await probe(`${n} → ${soll}`, () => assert.equal(D(t), soll, `${L(t)?.stelle}`));
await probe("Zwölf Monate einer Firma: zwölf verschiedene Daten, alle im richtigen Monat", () => {
  const M = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"], d = M.map((m, i) => D(`Beispielwerk Nord GmbH\nAbrechnung der Brutto/Netto-Bezüge für ${m} ${2020 + (i % 3)}\n${PERSON}\n${WERTE}`));
  assert.equal(new Set(d).size, 12); d.forEach((x, i) => assert.equal(x.slice(0, 7), `${2020 + (i % 3)}-${String(i + 1).padStart(2, "0")}`));
});
await probe("„Stapel prüfen“ und der Titel aus dem Briefkopf nehmen denselben Monat", async () => {
  const t = ABRECHNUNGEN[0][1], kopf = mitLohnKopf({ absender: { wert: "Beispielwerk Nord GmbH" }, datum: { wert: "2015-04-01" } }, t);
  assert.equal(briefTitel(kopf), "Brief von Beispielwerk Nord GmbH, 31.03.2024"); assert.equal((await teilVorschlag(t, { heute: "2027-01-02" })).datum, "2024-03-31");
  const ohne = mitLohnKopf({ absender: { wert: "Beispielwerk Nord GmbH" }, datum: { wert: "2015-04-01" } }, ABRECHNUNGEN.at(-1)[1]); assert.equal(briefTitel(ohne), "Brief von Beispielwerk Nord GmbH");
});
await probe("Titel nach dem Schema nennt den Abrechnungsmonat, auch wenn der Eintritt ausgeschrieben davor steht", () => {
  const t = ABRECHNUNGEN[10][1]; assert.equal(schemaTitel({ art: "Gehaltsabrechnung", absender: "Beispielwerk Nord GmbH", datum: "2021-07-31", text: t }), "Gehaltsabrechnung · Beispielwerk Nord · Juli 2021");
  assert.equal(schemaTitel({ art: "Gehaltsabrechnung", absender: "Muster Logistik GmbH", datum: "2024-03-31", text: ABRECHNUNGEN[1][1] }), "Gehaltsabrechnung · Muster Logistik · März 2024");
});
await probe("Aus dem Organizer: das Eintrittsdatum wird beim Übernehmen zum Abrechnungsmonat, von dir Bestätigtes bleibt", () => {
  const t = ABRECHNUNGEN[1][1], eintrag = (mehr) => JSON.stringify({ format: "datei-organizer-index", fassung: 1, dateien: [{ pfad: "a.pdf", groesse: 10, name: "a.pdf", titel: "Gehaltsabrechnung · Muster Logistik · 01.04.2015", titelVonHand: false, kategorie: "Rente, Arbeit & Sozialversicherung", schriftstueck: "Abrechnung", absender: "Muster Logistik GmbH", datum: "2015-04-01", text: t, sicherheit: { kategorie: "von dir", datum: "sicher" }, ...mehr }] });
  const nehmen = (x) => [...organizerUebernahme(x, [{ name: "a.pdf", size: 10 }], ["Rente, Arbeit & Sozialversicherung"], "2027-01-02").vorschlaege.values()][0].fertig;
  const a = nehmen(eintrag({})); assert.equal(a.datum, "2024-03-31"); assert.equal(a.titel, "Gehaltsabrechnung · Muster Logistik · März 2024");
  const b = nehmen(eintrag({ sicherheit: { kategorie: "von dir", datum: "von dir" } })); assert.equal(b.datum, "2015-04-01");
});

// ---------- andere Dokumentarten ----------
const ANDERE = [
  ["Anschreiben in einer Zeile", "Muster Steuerberatung Beispielweg 3 12345 Beispielstadt, den 12.04.2024 Sehr geehrte Frau Testfeld, mit diesem Schreiben übergeben wir Ihre Gehaltsabrechnung für März 2024. Brutto 3.200,00 Netto 2.230,00 und Lohnsteuer stimmen.\nMit freundlichen Grüßen"],
  ["Anschreiben", "Muster Steuerberatung\nBeispielstadt, den 12.04.2024\nAnbei senden wir die Lohnabrechnung für März 2024.\nBrutto, Netto, Lohnsteuer und Sozialversicherung sind geprüft."],
  ["Rechnung vom Lohnbüro", "Lohnbüro Beispiel\nRechnung Nr. 4711\nRechnungsdatum 05.04.2024\nLohnabrechnung März 2024, 5 Personen\nNetto 100,00\nUmsatzsteuer 19,00\nBrutto 119,00"],
  ["Heizkostenabrechnung", "Hausverwaltung Probe\nHeizkostenabrechnung 01.01.2023 - 31.12.2023\nDatum: 14.05.2024\nAuszahlung 120,00\nNetto 900,00 Brutto 1.000,00"],
  ["Telefonabrechnung", "Mobilfunk Probe\nTelefonabrechnung März 2024\nDatum 02.04.2024\nNetto 20,00 Brutto 23,80 Auszahlung"],
  ["Lohnsteuerbescheinigung", "Ausdruck der elektronischen Lohnsteuerbescheinigung für 2023\nDatum: 04.01.2024\nBruttoarbeitslohn 38.400,00\nEinbehaltene Lohnsteuer 4.920,00\nRentenversicherung\nEintritt 01.04.2015"],
  ["Meldebescheinigung", "Meldebescheinigung zur Sozialversicherung\nDatum: 05.01.2024\nBeschäftigungszeit 01.01.2023 - 31.12.2023\nEntgelt brutto 38.400\nRentenversicherung"],
  ["Arbeitsvertrag", "Arbeitsvertrag\nBeispielstadt, den 15.02.2015\nBeginn 01.04.2015\nBrutto 3.200,00 monatlich, Auszahlung zum Monatsende, Lohnsteuer, Rentenversicherung"],
  ["Rentenbescheid", "Erfundene Rentenversicherung\nRentenbescheid\nDatum 03.05.2018\nRentenbeginn 01.07.2018\nMonatsrente brutto 640,00 netto 548,00 Krankenversicherung"],
  ["Kontoauszug", "Muster Sparkasse\nKontoauszug 3/2024\nvom 01.03.2024 bis 31.03.2024\nLohn/Gehalt Beispielwerk Nord 2.230,00\nAuszahlung 100,00"],
  ["Kreditantrag", "Erfundene Sparbank AG\nDarlehensvertrag Nr. 4711\nDatum 05.10.2026\nEffektiver Jahreszins 5,90 %\nGehaltsabrechnung September 2026 geprüft, Brutto, Netto, Sozialversicherung"],
];
await probe(`${ANDERE.length} andere Dokumentarten mit Lohnwörtern: keine Abrechnung, Datum wie vorher`, () => { for (const [n, t] of ANDERE) { assert.equal(L(t), null, n); assert.equal(D(t), alt(() => D(t)), n); } });
/** Alle längeren Texte in den vorhandenen Proben (Zeichenketten und Vorlagen mit Zeilenumbruch): nur Abrechnungen dürfen ein anderes Datum bekommen. */
await probe("Vorhandene Proben-Texte alt gegen neu: nur Abrechnungen ändern sich", async () => {
  const { readdirSync } = await import("node:fs"), texte = new Set(), lesen = (d) => { for (const f of readdirSync(new URL(d, import.meta.url))) if (/\.(mjs|json)$/.test(f) && !/lohn-datum/.test(f)) { const s = readFileSync(new URL(d + f, import.meta.url), "utf8"); for (const m of s.matchAll(/"((?:[^"\\\n]|\\.){40,})"|`((?:[^`\\]|\\.){40,})`/g)) { const t = (m[1] ?? m[2]).replace(/\\n/g, "\n").replace(/\\t/g, "\t").replace(/\\"/g, '"'); if (/\d{4}/.test(t) && /\n/.test(t)) texte.add(t); } } };
  lesen("./"); lesen("../tests/ui/"); let gleich = 0; const anders = [], falsch = [];
  for (const t of texte) { const a = alt(() => D(t)), n = D(t); if (a === n) { gleich++; continue; } anders.push([a, n]); if (!/(?:lohn|gehalts?|entgelt|verdienst|bez(?:ü|ue)ge|renten)[\p{L}]*-?\s*(?:ab|be)rechnung|bezügemitteilung|abrechnung der (?:brutto|bezüge)|pay\s?slip/iu.test(t)) falsch.push([a, n, t.slice(0, 120)]); }
  console.log(`   ${texte.size} Texte: ${gleich} gleich, ${anders.length} anders (${anders.map(([a, n]) => `${a} → ${n}`).join(", ").slice(0, 300)})`); assert.ok(texte.size > 200, texte.size); assert.deepEqual(falsch, []);
});

// ---------- schon Abgelegtes: nur Vorschläge ----------
const u = (o) => ({ id: "a", titel: "Gehaltsabrechnung · Muster Logistik · 01.04.2015", notes: "Art: Abrechnung · Absender: Muster Logistik GmbH", documentDate: "2015-04-01", text: ABRECHNUNGEN[1][1], ...o });
await probe("Nachtrag: Eintrittsdatum → Abrechnungsmonat mit Textstelle; der Titel zieht mit, angehakt weil bewiesen", () => {
  const [v] = datumVorschlaege([u({})]); assert.equal(v.alt, "2015-04-01"); assert.equal(v.neu, "2024-03-31"); assert.equal(v.stelle, "Verdienstabrechnung 03/2024"); assert.equal(v.sicher, true); assert.equal(v.titelNeu, "Gehaltsabrechnung · Muster Logistik · März 2024");
});
await probe("Nachtrag: das Druckdatum aus einem anderen Monat und ein fehlendes Datum kommen ohne Haken; derselbe Monat kommt nicht vor", () => {
  const druck = "Lohnabrechnung Februar 2024\nDatum: 05.03.2024\n" + WERTE; const [a] = datumVorschlaege([u({ text: druck, documentDate: "2024-03-05", titel: "Lohn" })]); assert.equal(a.neu, "2024-02-29"); assert.equal(a.sicher, false); assert.equal(a.titelNeu, null);
  const [b] = datumVorschlaege([u({ documentDate: null, titel: "Lohn" })]); assert.equal(b.alt, null); assert.equal(b.neu, "2024-03-31"); assert.equal(b.sicher, false);
  assert.deepEqual(datumVorschlaege([u({ documentDate: "2024-03-28" }), u({ documentDate: "2024-03-31" })]), []);
});
await probe("Nachtrag: von Hand Gesetztes nie, auch kein Tag, der nirgends im Text steht; andere Arten nie", () => {
  assert.deepEqual(datumVorschlaege([u({ hand: { datum: true } }), u({ documentDate: "2019-09-09" }), ...ANDERE.map(([, t]) => u({ text: t, notes: "", documentDate: "2015-04-01" }))]), []);
  const [v] = datumVorschlaege([u({ hand: { titel: true } })]); assert.equal(v.titelNeu, null);
});
await probe("Titel: nur das alte Datum wird ersetzt, bei Abrechnungen durch den Monat; der Rest bleibt", () => {
  assert.equal(titelMitDatum("Brief von Muster Logistik GmbH, 01.04.2015", "2015-04-01", "2024-03-31"), "Brief von Muster Logistik GmbH, 31.03.2024"); assert.equal(titelMitDatum("Gehaltsabrechnung · Mara Testfeld · April 2015", "2015-04-01", "2024-03-31"), "Gehaltsabrechnung · Mara Testfeld · März 2024"); assert.equal(titelMitDatum("Mein Lohn", "2015-04-01", "2024-03-31"), null);
});
await probe("Nur hinter Eintritt, Geburt, „gültig ab“: bewiesen falsch; steht das Datum auch woanders, nicht", () => { const t = ABRECHNUNGEN[0][1]; for (const d of ["2015-04-01", "1980-06-05", "2016-01-01", "2012-02-01", "2023-03-01"]) assert.equal(nurNieDatum(t, d), true, d); assert.equal(nurNieDatum(`${t}\nDatum: 01.04.2015`, "2015-04-01"), false); });
await probe("Renten-Meldung ans Finanzamt und Unterschrift „gez. …, Entgeltabrechnung“: keine Abrechnung, das Datum des Schreibens bleibt", () => {
  const l = "Gesamtbrutto 3.000,00\nLohnsteuer 300,00\nKrankenversicherung 90,00\nAuszahlungsbetrag 2.100,00 Steuerklasse 1";
  assert.equal(L(`Beispielversicherung\nRentenbezugsmitteilung für das Jahr 2025\nMusterstadt, 14.02.2026\nFür Januar 2025 bis Dezember 2025 wurden gemeldet:\n${l}`), null);
  assert.equal(L(`Muster GmbH\nMusterstadt, 12.03.2026\nanbei die Bescheinigung für Januar 2024.\ngez. Muster, Entgeltabrechnung\n${l}`), null);
  assert.equal(L(`Muster GmbH\nEntgeltabrechnung März 2024\n${l}`)?.datum, "2024-03-31"); });
/** Briefe, die eine Abrechnung nur erwähnen (Fund HS-WPP 2, 02.01.2027): sie behalten ihr Briefdatum */
const ERWAEHNT = [["Jobcenter fordert an", "Jobcenter Musterstadt\nMusterstadt, 12.02.2026\nSehr geehrte Frau Beispiel,\nbitte reichen Sie ein:\n- Gehaltsabrechnung Januar 2026\n- Nachweis Brutto und Netto, Lohnsteuer, Krankenversicherung\nMit freundlichen Grüßen"], ["Arbeitgeber legt bei", "Muster GmbH\n12.04.2026\nBetreff: Ihre Gehaltsabrechnung März 2026\nBrutto 3.200,00 EUR, Netto 2.100,00 EUR, Lohnsteuer 300,00 EUR"], ["Finanzamt: es fehlt", "Finanzamt Musterstadt\n20.01.2026\nGehaltsabrechnung Dezember 2025\nfehlt. Brutto, Netto und Lohnsteuer sind nachzuweisen.\nFrist 20.02.2026"],
  ["E-Mail", "Von: lohn@example.invalid\nAn: mara@example.invalid\nGesendet: 05.05.2026\nEntgeltabrechnung April 2026\nBrutto 3.200,00 Netto 2.100,00 Lohnsteuer 300,00"], ["Kita", "Kita Sonnenschein\n03.03.2026\nLiebe Eltern,\nLohnabrechnung Februar 2026\nbitte mit Brutto, Netto und Lohnsteuer abgeben, Beitrag 120,00 EUR oder 180,00 EUR\nViele Grüße"], ["Vermieter", "Hausverwaltung Muster\n09.09.2026\nGuten Tag,\nVerdienstabrechnung August 2026\nbrauchen wir mit Brutto 3.000,00 und Netto 2.000,00, Lohnsteuer"]];
const ZEITRAUM = `Muster GmbH\nEntgeltabrechnung\nAbrechnungszeitraum\nVon: 01.03.2024 Bis: 31.03.2024\nEintritt 01.04.2015\nGesamtbrutto 3.200,00\nLohnsteuer 410,00\nKrankenversicherung 250,00\nAuszahlungsbetrag 2.230,00`;
await probe(`${ERWAEHNT.length} Briefe, die eine Abrechnung nur erwähnen: das Briefdatum bleibt; „Von: 01.03.2024“ im Zeitraum stört nicht`, () => { const f = ERWAEHNT.filter(([, t]) => L(t) !== null || D(t) !== alt(() => D(t))).map(([n]) => n); assert.deepEqual(f, []); assert.equal(L(ZEITRAUM)?.datum, "2024-03-31"); });
console.log(`${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
