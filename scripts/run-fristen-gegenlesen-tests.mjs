// Probe „Fristen sicher“ (Bausitzung S4, Klaus 07.12.2026: „darf kein Fehler passieren“). Prüfstapel mit erfundenen Briefen:
// erste Lesung = Sortier-Kern (lib/sortierkern/, byte-gleich), zweite Lesung = lib/fristen-gegenlesen.ts, Abgleich = lib/fristen-sicher.ts.
// Alle Namen, Firmen und Daten sind erfunden. Gemessen wird: Treffer, Fehlalarme, übersehene – und vor allem „falsch grün“
// (beide Lesungen einig, aber falsch). Falsch grün und still übersehen müssen 0 sein.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fristenGegenlesen, briefdatumLesen, plusMonate, feiertage, keinWerktag, werktagDavor } from "../lib/fristen-gegenlesen.ts";
import { fristAbgleichen, fristVorlauf, fristenOhneBlick, fristenZuBestaetigen, fristPruefung, fristenLesen } from "../lib/fristen-sicher.ts";
import { kernFrist } from "../lib/sortier-vorschlag.ts";
import { soll as kalenderSoll } from "../lib/kalender.ts";
import { glockenZeiten } from "../lib/glocke.ts";
import { erkanntStand } from "../lib/fristen-sicher.ts";
import { organizerUebernahme, organizerSchluessel } from "../lib/organizer-uebernahme.ts";
import { ankunftsFristen, hinweisFrist, LESBAR_AB } from "../lib/fristen-ankunft.ts";
import { emailLesetext } from "../lib/central-intake.ts";

let count = 0;
const test = (name, fn) => { fn(); count++; console.log(`🟢 ${name}`); };

const brief = (absender, ort, datum, betreff, koerper) => `${absender} · Musterstraße 12 · 12345 ${ort}

Familie Beispiel
Lindenallee 5
12345 ${ort}

${ort}, ${datum}

${betreff}

Sehr geehrte Damen und Herren,

${koerper}

Bei Rückfragen erreichen Sie uns montags bis freitags unter der bekannten Rufnummer. Wir danken Ihnen für Ihr Vertrauen und
stehen Ihnen für Fragen gern zur Verfügung.

Mit freundlichen Grüßen
${absender}`;

// [Name, Text, erwartete früheste Handlungsfrist (oder null), Art (nur zur Anzeige)]
const STAPEL = [
  ["01 Rechnung bis zum", brief("Stadtwerke Beispielstadt", "Beispielstadt", "03.02.2027", "Rechnung Nr. 4711", "für die Lieferung im Januar berechnen wir 86,40 €. Bitte überweisen Sie den Betrag bis zum 17.02.2027 auf das unten genannte Konto."), "2027-02-17"],
  ["02 zahlbar bis, Jahr zweistellig", brief("Malerbetrieb Pinsel", "Musterhausen", "15.02.2027", "Rechnung 2027-018", "für die Malerarbeiten im Flur berechnen wir 1.240,00 €. Der Betrag ist zahlbar bis 01.03.27 ohne Abzug."), "2027-03-01"],
  ["03 Mahnung mit alter Fälligkeit", brief("Versandhaus Beispiel", "Musterstadt", "01.02.2027", "Zahlungserinnerung", "unsere Rechnung vom 05.01.2027 war fällig am 19.01.2027. Leider konnten wir bisher keinen Zahlungseingang feststellen. Bitte zahlen Sie den offenen Betrag von 59,90 € spätestens bis zum 15.02.2027."), "2027-02-15"],
  ["04 innerhalb 14 Tagen nach Rechnungsdatum", brief("Elektro Funke", "Musterdorf", "10.03.2027", "Rechnung 3301", "wir berechnen für den Austausch der Steckdosen 312,00 €. Zahlbar innerhalb von 14 Tagen nach Rechnungsdatum ohne Abzug."), "2027-03-24"],
  ["05 Bescheid Widerspruch ein Monat", brief("Landkreis Beispiel – Jugendamt", "Kreisstadt", "15.03.2027", "Bescheid über den Kostenbeitrag", "hiermit setzen wir den Kostenbeitrag für die Betreuung ab dem 01.04.2027 auf monatlich 120,00 € fest.\n\nRechtsbehelfsbelehrung: Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden."), "2027-04-15"],
  ["06 Steuerbescheid Einspruch Monatsende", brief("Finanzamt Beispielstadt", "Beispielstadt", "31.01.2027", "Bescheid für 2025 über Einkommensteuer", "die Einkommensteuer wird festgesetzt auf 0,00 €. Eine Erstattung erfolgt auf Ihr Konto.\n\nRechtsbehelfsbelehrung: Der Bescheid kann mit dem Einspruch angefochten werden. Der Einspruch ist innerhalb eines Monats nach Bekanntgabe dieses Bescheids einzulegen."), "2027-02-28"],
  ["07 Kündigungsfrist zum Vertragsende", brief("Strom Beispiel AG", "Musterstadt", "10.05.2027", "Ihr Stromvertrag", "Ihr Vertrag hat folgende Eckdaten: Vertragsende: 31.12.2027. Die Kündigungsfrist beträgt 3 Monate zum Vertragsende. Wird nicht gekündigt, verlängert sich der Vertrag um ein Jahr."), "2027-09-30", "kuendigung"],
  ["08 drei Monate vor Ablauf", brief("Hausrat Beispiel Versicherung", "Versicherungsstadt", "02.02.2027", "Ihre Hausratversicherung", "der Vertrag verlängert sich jeweils um ein Jahr, wenn er nicht spätestens drei Monate vor Ablauf gekündigt wird. Ablauf der Vertragslaufzeit: 01.07.2027."), "2027-04-01", "kuendigung"],
  ["09 HU Monat/Jahr im Prüfbericht", brief("Prüfstelle Beispiel", "Prüfstadt", "12.03.2026", "Untersuchungsbericht Hauptuntersuchung", "die Hauptuntersuchung Ihres Fahrzeugs wurde durchgeführt am 12.03.2026 ohne Mängel. Die nächste Hauptuntersuchung ist fällig im 03/2028. Bitte vereinbaren Sie rechtzeitig einen Termin."), "2028-03-31", "hu"],
  ["10 HU-Plakette Monat ausgeschrieben", brief("Autohaus Beispiel", "Musterstadt", "05.04.2027", "Erinnerung Hauptuntersuchung", "wir möchten Sie daran erinnern, dass Ihre HU-Plakette im Mai 2027 abläuft. Gern übernehmen wir die Vorführung für Sie."), "2027-05-31", "hu"],
  ["11 Termin mit Uhrzeit", brief("Agentur für Beispiele", "Amtsstadt", "15.02.2027", "Einladung", "wir laden Sie zu einem persönlichen Termin am Dienstag, 09.03.2027 um 10:30 Uhr in unser Haus ein. Bitte bringen Sie Ihren Ausweis mit."), "2027-03-09", "termin"],
  ["12 Frist am Sonntag", brief("Sportverein Beispiel e.V.", "Vereinsdorf", "01.03.2027", "Beitragsrechnung", "der Jahresbeitrag von 96,00 € ist zu überweisen bis zum 14.03.2027. Vielen Dank für Ihre Treue zum Verein."), "2027-03-14"],
  ["13 Frist an Christi Himmelfahrt", brief("Musikschule Beispiel", "Musterstadt", "20.04.2027", "Anmeldung Sommerkurs", "für die Teilnahme am Sommerkurs senden Sie uns bitte das Anmeldeformular. Anmeldeschluss: 06.05.2027. Spätere Anmeldungen können wir leider nicht berücksichtigen."), "2027-05-06"],
  ["14 zwei Fristen im Brief", brief("Wohnungsbau Beispiel eG", "Musterstadt", "05.04.2027", "Ihre Wohnungsbewerbung", "bitte reichen Sie die fehlenden Unterlagen bis zum 20.04.2027 ein. Die Kaution ist fällig am 30.04.2027 und auf das Konto der Genossenschaft zu überweisen."), "2027-04-20"],
  ["15 Rechnungsdatum, Leistungsdatum, Zahlungsziel", brief("Fahrradladen Speiche", "Musterstadt", "01.06.2027", "Rechnung 77-12", "Rechnungsdatum: 01.06.2027 · Leistungsdatum: 28.05.2027\nInspektion und neue Kette: 149,00 €\nZahlungsziel: 15.06.2027"), "2027-06-15"],
  ["16 Abrechnungszeitraum, Lastschrift", brief("Wasserverband Beispiel", "Musterstadt", "20.01.2027", "Jahresabrechnung", "Abrechnungszeitraum vom 01.01.2026 bis 31.12.2026. Ihr Guthaben von 12,40 € verrechnen wir mit dem nächsten Abschlag. Der Abschlag wird wie bisher per Lastschrift eingezogen."), null],
  ["17 Information ohne Frist", brief("Bücherei Beispielstadt", "Beispielstadt", "02.05.2027", "Neues aus der Bücherei", "ab sofort können Sie bei uns auch Spiele ausleihen. Unsere Öffnungszeiten bleiben unverändert. Wir freuen uns auf Ihren Besuch."), null],
  ["18 Datum ohne Jahr über den Jahreswechsel", brief("Kita Sonnenschein", "Musterdorf", "20.12.2027", "Elternbrief", "für die Planung des neuen Jahres geben Sie bitte den Betreuungsbogen bis zum 10.01. im Gruppenraum ab. Frohe Feiertage!"), "2028-01-10"],
  ["19 Monat ausgeschrieben", brief("Bausparkasse Beispiel", "Musterstadt", "01.06.2027", "Ihr Bausparvertrag", "für die Zuteilung benötigen wir Ihre Unterschrift auf dem beiliegenden Formular. Bitte senden Sie es uns spätestens am 5. Juli 2027 zurück."), "2027-07-05"],
  ["20 ISO-Datum", brief("Beispiel Online GmbH", "Netzstadt", "03.08.2027", "Ihre Bestellung 55-123", "für die Rücksendung des Leihgeräts gilt: Frist: 2027-08-31. Bitte verwenden Sie das beiliegende Etikett für das Gerät."), "2027-08-31"],
  ["21 zwei Wochen nach Zugang", brief("Krankenkasse Beispiel", "Kassenstadt", "04.03.2027", "Ihre Familienversicherung", "für die Prüfung der Familienversicherung benötigen wir den Einkommensnachweis Ihres Kindes. Bitte reichen Sie ihn innerhalb von zwei Wochen nach Zugang dieses Schreibens ein."), "2027-03-18"],
  ["22 Unterlagen vor Widerspruchsfrist", brief("Stadt Beispiel – Bürgeramt", "Beispielstadt", "10.03.2027", "Bescheid Anwohnerparken", "Ihr Antrag wurde vorläufig bewilligt. Bitte senden Sie uns die Zulassungsbescheinigung bis zum 25.03.2027 in Kopie.\n\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden."), "2027-03-25"],
  ["23 nur Garantie", brief("Küchenstudio Beispiel", "Musterstadt", "14.07.2027", "Ihre neue Küche", "vielen Dank für Ihren Einkauf. Kaufdatum: 14.07.2027. Garantie bis 14.07.2029 auf alle Elektrogeräte."), null],
  ["24 Abbuchung ist keine Frist", brief("Telefon Beispiel GmbH", "Netzstadt", "01.03.2027", "Ihre Rechnung März", "der Rechnungsbetrag von 45,00 € wird am 15.03.2027 von Ihrem Konto abgebucht. Sie müssen nichts weiter tun."), null],
  ["25 Kündigungsbestätigung", brief("Zeitung Beispiel", "Druckstadt", "10.02.2027", "Bestätigung Ihrer Kündigung", "wir bestätigen Ihre Kündigung zum 31.03.2027. Bis dahin erhalten Sie die Zeitung wie gewohnt. Schade, dass Sie gehen."), null],
  ["26 abgelaufene Frist und neue in Tagen", brief("Inkasso Beispiel", "Musterstadt", "20.01.2027", "Letzte Mahnung", "die Zahlungsfrist ist am 10.01.2027 abgelaufen. Bitte zahlen Sie den Betrag von 129,00 € innerhalb von 7 Tagen, um weitere Kosten zu vermeiden."), "2027-01-27"],
  ["27 Arzttermin Etikett", brief("Praxis Dr. Beispiel", "Musterstadt", "01.04.2027", "Terminbestätigung", "Ihr Termin: Mo, 12.04.2027, 08:15 Uhr. Bitte bringen Sie Ihre Versichertenkarte und den Überweisungsschein mit."), "2027-04-12", "termin"],
  ["28 Schule bis Freitag, den", brief("Grundschule Beispiel", "Musterdorf", "08.03.2027", "Ausflug der Klasse 3b", "für den Ausflug benötigen wir Ihr Einverständnis. Bitte geben Sie den Abschnitt bis Freitag, den 19.03.2027 zurück."), "2027-03-19"],
  ["29 Kfz-Steuer Fälligkeit vor Einspruch", brief("Hauptzollamt Beispiel", "Zollstadt", "05.03.2027", "Kraftfahrzeugsteuerbescheid", "die Steuer ist fällig am 01.04.2027 und wird per Lastschrift eingezogen, sofern ein Mandat vorliegt, ansonsten bitte überweisen.\n\nRechtsbehelfsbelehrung: Gegen diesen Bescheid ist der Einspruch gegeben. Er ist innerhalb eines Monats nach Bekanntgabe einzulegen."), "2027-04-01"],
  ["30 Mieterhöhung Kalendermonat", brief("Hausverwaltung Beispiel", "Musterstadt", "15.01.2027", "Mieterhöhung nach § 558 BGB", "wir bitten Sie um Zustimmung zur Erhöhung der Nettokaltmiete. Bitte erteilen Sie Ihre Zustimmung bis zum Ablauf des zweiten Kalendermonats nach Zugang dieses Schreibens."), "2027-03-31"],
  ["31 binnen 4 Wochen", brief("Rentenversicherung Beispiel", "Rentenstadt", "01.09.2027", "Kontenklärung", "zur Klärung Ihres Versicherungskontos senden Sie uns den beiliegenden Fragebogen bitte binnen 4 Wochen ausgefüllt zurück."), "2027-09-29"],
  ["32 Anhörung eine Woche", brief("Bußgeldstelle Beispiel", "Amtsstadt", "06.09.2027", "Anhörung im Bußgeldverfahren", "Ihnen wird vorgeworfen, die zulässige Höchstgeschwindigkeit überschritten zu haben. Sie können sich innerhalb einer Woche nach Zugang zur Sache äußern."), "2027-09-13"],
  ["33 Mobilfunk Mindestlaufzeit", brief("Funk Beispiel GmbH", "Netzstadt", "01.08.2027", "Ihr Mobilfunkvertrag", "Mindestlaufzeit bis 14.11.2027. Die Kündigungsfrist beträgt einen Monat zum Ende der Mindestlaufzeit. Danach ist der Vertrag monatlich kündbar."), "2027-10-14", "kuendigung"],
  ["34 Fitnessstudio sechs Wochen", brief("Fitness Beispiel", "Musterstadt", "01.02.2027", "Ihre Mitgliedschaft", "Ihr Vertrag läuft bis zum 30.06.2027 und verlängert sich automatisch, wenn Sie nicht mit einer Frist von 6 Wochen zum Vertragsende kündigen."), "2027-05-19", "kuendigung"],
  ["35 muss eingegangen sein (Samstag)", brief("Elterngeldstelle Beispiel", "Amtsstadt", "01.06.2027", "Ihr Antrag auf Elterngeld", "es fehlen noch Angaben. Der vollständige Antrag muss spätestens am 31.07.2027 bei uns eingegangen sein."), "2027-07-31"],
  ["36 mitteilen bis", brief("Beitragsservice Beispiel", "Beitragsstadt", "28.04.2027", "Ihre Anmeldung", "wir bitten Sie, uns eine Änderung Ihrer Anschrift bis 12.05.2027 mitzuteilen."), "2027-05-12"],
  ["37 Gerichtstermin", brief("Amtsgericht Beispiel", "Gerichtsstadt", "10.05.2027", "Ladung", "in der Sache Beispiel gegen Muster wird Termin zur mündlichen Verhandlung bestimmt auf: 22.06.2027, 09:00 Uhr, Saal 3."), "2027-06-22", "termin"],
  ["38 Reisepass gültig bis", brief("Stadt Beispiel – Passstelle", "Beispielstadt", "03.03.2027", "Ihr Reisepass", "Ihr neuer Reisepass liegt zur Abholung bereit. Ihr bisheriger Reisepass ist gültig bis 03.03.2028."), null],
  ["39 Kündigung muss vorliegen", brief("Kabel Beispiel GmbH", "Netzstadt", "10.09.2027", "Ihr Kabelanschluss", "möchten Sie den Anschluss beenden, muss uns Ihre Kündigung spätestens zum 01.12.2027 vorliegen."), "2027-12-01", "kuendigung"],
  ["40 Angebot gilt bis", brief("Reisebüro Beispiel", "Musterstadt", "02.04.2027", "Ihr Angebot", "gern bieten wir Ihnen die Reise zum Preis von 1.890,00 € an. Dieses Angebot gilt bis zum 30.04.2027."), null],
  ["41 Nachzahlung 30 Tage nach Zugang", brief("Hausverwaltung Beispiel", "Musterstadt", "01.04.2027", "Nebenkostenabrechnung 2026", "aus der Abrechnung ergibt sich eine Nachzahlung von 214,50 €. Die Nachzahlung ist innerhalb von 30 Tagen nach Zugang dieser Abrechnung zu zahlen."), "2027-05-01"],
  ["42 Arbeitgeber Jahr zweistellig", brief("Beispiel Logistik GmbH – Personal", "Musterstadt", "03.02.2027", "Arbeitsunfähigkeit", "wir haben Ihre Krankmeldung erhalten. Bitte reichen Sie die Arbeitsunfähigkeitsbescheinigung bis 08.02.27 nach."), "2027-02-08"],
  ["43 Kur-Zeitraum und Bestätigung", brief("Kurklinik Beispiel", "Kurstadt", "01.02.2027", "Ihre Kur", "Ihre Kur findet vom 01.03.2027 bis 31.03.2027 statt. Bitte bestätigen Sie die Teilnahme bis zum 15.02.2027."), "2027-02-15"],
  ["44 HU-Bericht mit Datum und nächster HU", brief("Prüfstelle Beispiel", "Prüfstadt", "02.03.2025", "Prüfbericht", "HU-Bericht vom 02.03.2025. Ergebnis: ohne Mängel. Nächste HU: 03/27. Die Plakette wurde zugeteilt."), "2027-03-31", "hu"],
  ["45 Mail mit Termin", `Von: Tom Beispiel\nGesendet: Montag, 01.03.2027 10:12\nAn: Familie Beispiel\nBetreff: Besichtigung\n\nHallo zusammen,\nkönnen wir den Termin zur Besichtigung der Wohnung am 04.03.2027 um 14 Uhr machen? Ich bringe die Unterlagen mit, den Mietvertrag und die Hausordnung. Sagt mir bitte kurz Bescheid, ob das passt.\n\nViele Grüße\nTom`, "2027-03-04", "termin"],
  ["46 Fälligkeit mit Doppelpunkt", brief("Gartenbau Beispiel", "Musterdorf", "06.07.2027", "Rechnung 912", "für den Heckenschnitt berechnen wir 230,00 €.\nFälligkeit: 20.07.2027\nBitte geben Sie bei der Überweisung die Rechnungsnummer an."), "2027-07-20"],
];

test("Prüfstapel hat mindestens 40 Briefe", () => assert.ok(STAPEL.length >= 40));

// ---------- Messung ----------
// Zweiter Stapel: scripts/fristen-stapel-fremd.json, 30 Briefe, blind geschrieben (ohne Kenntnis der Regeln). Vor den Korrekturen
// gemessen: Gegenlesung 27/30, Kern 17/30, 1 falsch grün (Ladung: Stellungnahmefrist „vom … bis zum …“ als Zeitraum verworfen),
// 1 still übersehen (Einspruchsfrist „beträgt einen Monat“), 1 Fehlalarm (Einwendungen gegen eine abgebuchte Telefonrechnung).
const FREMD = JSON.parse(readFileSync(new URL("./fristen-stapel-fremd.json", import.meta.url), "utf8")).map((b) => [b.name, b.text, b.frist]);
function messen(titel, stapel) {
  const zaehler = { kernRichtig: 0, kernFalsch: 0, kernUebersehen: 0, gegenRichtig: 0, gegenFalsch: 0, gegenUebersehen: 0,
    gruenRichtig: 0, falschGruen: 0, rotMitRichtigemWert: 0, rotFehlalarm: 0, rotOhneRichtigenWert: 0, stillRichtig: 0, stillUebersehen: 0 };
  const zeilen = [];
  for (const [name, text, soll] of stapel) {
    const k = kernFrist(text); const kern = k ? k.datum : null;
    const lesung = fristenGegenlesen(text, { heute: "2025-01-01" });
    const gegen = lesung.fristen[0]?.datum || null;
    const bewerte = (wert, praefix) => { if (wert === soll) zaehler[`${praefix}Richtig`]++; else if (soll && !wert) zaehler[`${praefix}Uebersehen`]++; else zaehler[`${praefix}Falsch`]++; };
    bewerte(kern, "kern"); bewerte(gegen, "gegen");
    const b = fristAbgleichen(k ? { datum: k.datum, zitat: k.grund } : null, lesung, "kern", "2025-01-01");
    let urteil;
    if (!b) urteil = soll ? "stillUebersehen" : "stillRichtig";
    else if (!b.rot) urteil = b.vorschlag === soll ? "gruenRichtig" : "falschGruen";
    else if (!soll) urteil = "rotFehlalarm";
    else urteil = [b.erste?.datum, b.zweite?.datum].includes(soll) ? "rotMitRichtigemWert" : "rotOhneRichtigenWert";
    zaehler[urteil]++;
    zeilen.push({ name, soll, kern, gegen, urteil });
  }
  const n = stapel.length, mitFrist = stapel.filter((b) => b[2]).length;
  console.log(`\n${titel}: ${n} Briefe, ${mitFrist} mit Frist, ${n - mitFrist} ohne.`);
  console.log(`Kern allein:    richtig ${zaehler.kernRichtig}, falsch ${zaehler.kernFalsch}, übersehen ${zaehler.kernUebersehen}`);
  console.log(`Gegenlesung:    richtig ${zaehler.gegenRichtig}, falsch ${zaehler.gegenFalsch}, übersehen ${zaehler.gegenUebersehen}`);
  console.log(`Zusammen:       grün richtig ${zaehler.gruenRichtig} · rot mit richtigem Wert ${zaehler.rotMitRichtigemWert} · rot Fehlalarm ${zaehler.rotFehlalarm} · rot ohne richtigen Wert ${zaehler.rotOhneRichtigenWert} · still richtig ${zaehler.stillRichtig} · FALSCH GRÜN ${zaehler.falschGruen} · STILL ÜBERSEHEN ${zaehler.stillUebersehen}`);
  for (const z of zeilen.filter((z) => process.env.FRISTEN_ALLE || !["gruenRichtig", "stillRichtig"].includes(z.urteil))) console.log(`   ${z.urteil.padEnd(22)} ${z.name}: soll ${z.soll ?? "–"} · Kern ${z.kern ?? "–"} · Gegenlesung ${z.gegen ?? "–"}`);
  console.log("");
  test(`${titel}: kein Brief ist falsch grün (beide Lesungen einig, aber falsch)`, () => assert.equal(zaehler.falschGruen, 0, JSON.stringify(zeilen.filter((z) => z.urteil === "falschGruen"))));
  test(`${titel}: keine Frist wird still übersehen`, () => assert.equal(zaehler.stillUebersehen, 0, JSON.stringify(zeilen.filter((z) => z.urteil === "stillUebersehen"))));
  test(`${titel}: rot ohne richtigen Wert kommt nicht vor`, () => assert.equal(zaehler.rotOhneRichtigenWert, 0, JSON.stringify(zeilen.filter((z) => z.urteil === "rotOhneRichtigenWert"))));
  test(`${titel}: höchstens ein Fehlalarm`, () => assert.ok(zaehler.rotFehlalarm <= 1, JSON.stringify(zeilen.filter((z) => z.urteil === "rotFehlalarm"))));
  test(`${titel}: die zweite Lesung allein trifft mindestens 90 %`, () => assert.ok(zaehler.gegenRichtig / n >= 0.9, `${zaehler.gegenRichtig}/${n}`));
}
test("Fremder Stapel hat 30 Briefe", () => assert.equal(FREMD.length, 30));
messen("Eigener Prüfstapel", STAPEL);
messen("Blinder Prüfstapel", FREMD);

// ---------- Bausteine ----------
test("Briefdatum: „Ort, Datum“ und Etikett", () => {
  assert.equal(briefdatumLesen(STAPEL[0][1]), "2027-02-03");
  assert.equal(briefdatumLesen("Rechnung\nRechnungsdatum: 01.06.2027\nZahlungsziel: 15.06.2027"), "2027-06-01");
});
test("Monate rechnen nach § 188 BGB (Monatsende bleibt Monatsende)", () => {
  assert.equal(plusMonate("2027-01-31", 1), "2027-02-28");
  assert.equal(plusMonate("2027-12-31", -3), "2027-09-30");
  assert.equal(plusMonate("2027-03-15", 1), "2027-04-15");
  assert.equal(plusMonate("2028-02-29", 12), "2029-02-28");
});
test("Feiertage und Wochenende (Ostern 2027 am 28.03.)", () => {
  const f = feiertage(2027);
  assert.equal(f.get("2027-03-26"), "Karfreitag"); assert.equal(f.get("2027-05-06"), "Christi Himmelfahrt"); assert.equal(f.get("2027-05-17"), "Pfingstmontag");
  assert.equal(keinWerktag("2027-03-14"), "Sonntag"); assert.equal(keinWerktag("2027-03-15"), null);
  assert.equal(werktagDavor("2027-03-29"), "2027-03-25", "Ostermontag → Karfreitag → Gründonnerstag");
});
test("Hinweis nennt Sonntag und Feiertag", () => {
  const l = fristenGegenlesen(STAPEL[11][1]); assert.match(l.fristen[0].hinweis, /Sonntag/);
  const h = fristenGegenlesen(STAPEL[12][1]); assert.match(h.fristen[0].hinweis, /Himmelfahrt/);
});
test("Vorlauf Kündigung: Werktag, Postweg und 14 Tage davor", () => {
  const v = fristVorlauf("kuendigung", "2027-09-30");      // Donnerstag
  assert.equal(v.handelnBis, "2027-09-30"); assert.equal(v.abschicken, "2027-09-27"); assert.equal(v.erinnerungAm, "2027-09-13");
  assert.match(v.text, /spätestens am 27\.09\.2027 Kündigung abschicken/);
});
test("Vorlauf Widerspruch an einem Sonntag: sicher am Freitag davor", () => {
  const v = fristVorlauf("widerspruch", "2027-03-14");
  assert.equal(v.handelnBis, "2027-03-12"); assert.equal(v.abschicken, "2027-03-09"); assert.equal(v.erinnerungAm, "2027-02-26");
  assert.match(v.text, /kein Werktag/);
});
test("Vorlauf bei unbekannter Art: wie „allgemein“, kein Absturz (Oberfläche 119, Nebenfund)", () => {
  const fremd = fristVorlauf("frist", "2027-09-30"), allgemein = fristVorlauf("allgemein", "2027-09-30");
  assert.deepEqual(fremd, allgemein);
});
test("Vorlauf nie in der Vergangenheit", () => {
  const v = fristVorlauf("kuendigung", "2027-02-10", "2027-02-05");
  assert.equal(v.erinnerungAm, "2027-02-05"); assert.match(v.text, /knapp/);
});
test("Abgleich: gleich = grün mit Vorschlag; abweichend = rot ohne Vorschlag, früherer Tag", () => {
  const l = fristenGegenlesen(STAPEL[0][1]);
  const g = fristAbgleichen({ datum: "2027-02-17", zitat: "bis zum 17.02.2027" }, l, "kern");
  assert.equal(g.abgleich, "gleich"); assert.equal(g.rot, false); assert.equal(g.vorschlag, "2027-02-17");
  const a = fristAbgleichen({ datum: "2027-02-24" }, l, "ki");
  assert.equal(a.abgleich, "abweichend"); assert.equal(a.rot, true); assert.equal(a.vorschlag, null); assert.equal(a.frueherer, "2027-02-17"); assert.equal(a.weg, "ki");
  const nur = fristAbgleichen(null, fristenGegenlesen(STAPEL[4][1]), "kern");
  assert.equal(nur.abgleich, "nur-zweite"); assert.equal(nur.art, "widerspruch"); assert.equal(nur.weg, "gegenlesen");
  const leer = fristAbgleichen({ datum: "2027-05-01" }, fristenGegenlesen(STAPEL[16][1]), "organizer");
  assert.equal(leer.abgleich, "nur-erste"); assert.equal(leer.rot, true);
  assert.equal(fristAbgleichen(null, fristenGegenlesen(STAPEL[16][1]), "kern"), null);
});
test("Textstelle (Zitat) ist immer dabei; Seite nur mit Seitenwechsel", () => {
  const b = fristenLesen(STAPEL[6][1], null, "kern");
  assert.match(b.zitat, /3 Monate zum Vertragsende/); assert.equal(b.seite, null);
  const zweiSeiten = `Seite eins mit viel Text über den Vertrag und die Bedingungen, damit es lang genug ist.\fSeite zwei.\nBitte senden Sie die Unterlagen bis zum 20.04.2027 zurück.`;
  const s = fristenLesen(zweiSeiten, null, "kern", "2027-01-01", "2027-04-01");
  assert.equal(s.zweite.seite, 2);
});
test("Ohne Blick: KI-Frist wird „erkannt“, zusätzliche Widerspruchsfrist kommt dazu, früherer Tag gilt", () => {
  const text = STAPEL[21][1];                       // Unterlagen bis 25.03., Widerspruch bis 10.04.
  const a = fristenOhneBlick(text, [{ title: "Frist: Anwohnerparken", dueAt: "2027-03-26" }], "ki", "Anwohnerparken", { heute: "2027-03-11", jetzt: "2027-03-11T10:00:00Z" });
  assert.equal(a.length, 2, JSON.stringify(a));
  assert.equal(a[0].dueAt, "2027-03-25"); assert.equal(a[0].fristPruefung.stand, "erkannt"); assert.equal(a[0].fristPruefung.abgleich, "abweichend");
  assert.equal(a[0].fristPruefung.erste, "2027-03-26"); assert.equal(a[0].fristPruefung.zweite, "2027-03-25");
  assert.equal(a[1].dueAt, "2027-04-10"); assert.match(a[1].title, /Widerspruch möglich bis/); assert.equal(a[1].fristPruefung.weg, "gegenlesen");
  assert.ok(a[1].reminderAt < "2027-04-10");
});
test("Ohne Blick: angehakt und einig = bestätigt; angehakt und uneinig = erkannt", () => {
  const ok = fristenOhneBlick(STAPEL[0][1], [{ dueAt: "2027-02-17" }], "kern", "Rechnung", { heute: "2027-02-04", jetzt: "x", angehakt: true });
  assert.equal(ok[0].fristPruefung.stand, "bestaetigt");
  const nein = fristenOhneBlick(STAPEL[0][1], [{ dueAt: "2027-02-18" }], "kern", "Rechnung", { heute: "2027-02-04", jetzt: "x", angehakt: true });
  assert.equal(nein[0].fristPruefung.stand, "erkannt"); assert.equal(nein[0].dueAt, "2027-02-17");
});
test("Ohne Blick: abgelaufene Frist wird nicht angelegt", () => {
  assert.deepEqual(fristenOhneBlick(STAPEL[0][1], [{ dueAt: "2027-02-17" }], "organizer", "x", { heute: "2027-03-01", jetzt: "x" }), []);
});
test("Zahl für den Startkasten: nur offene, erkannte Fristen", () => {
  const b = fristenLesen(STAPEL[0][1], { datum: "2027-02-17" }, "kern");
  const erkannt = { fristPruefung: fristPruefung(b, "erkannt", "t") }, bestaetigt = { fristPruefung: fristPruefung(b, "bestaetigt", "t") };
  const records = [
    { recordType: "deadline", status: "offen", data: erkannt }, { recordType: "task", status: "offen", data: erkannt },
    { recordType: "deadline", status: "erledigt", data: erkannt }, { recordType: "deadline", status: "offen", data: bestaetigt },
    { recordType: "deadline", status: "offen", data: { title: "von Hand" } }, { recordType: "document", status: "offen", data: erkannt },
  ];
  assert.equal(fristenZuBestaetigen(records), 2);
  assert.equal(bestaetigt.fristPruefung.bestaetigtAm, "t"); assert.equal(erkannt.fristPruefung.bestaetigtAm, undefined);
});

test("Erkannte Frist: nicht in den verbundenen Kalender, Glocke erinnert ans Bestätigen; nach Bestätigung wie jede Frist", () => {
  const b = fristenLesen(STAPEL[0][1], { datum: "2027-02-24" }, "ki");
  const rec = (stand) => ({ id: "FRIST-1", recordType: "deadline", status: "offen", createdAt: "x", updatedAt: "x", source: "x", notes: null,
    data: { title: "Frist: Stadtwerke", dueAt: "2030-02-17", kalenderEintragen: true, erinnerungen: ["1d"], fristPruefung: fristPruefung(b, stand, "t") } });
  const erkannt = rec("erkannt"), fest = rec("bestaetigt");
  assert.equal(erkanntStand(erkannt.data), "rot"); assert.equal(erkanntStand(fest.data), null);
  assert.equal(kalenderSoll(erkannt), false, "erkannt geht nicht hinaus");
  assert.equal(kalenderSoll(fest), true, "bestätigt geht hinaus");
  const g1 = glockenZeiten([erkannt]), g2 = glockenZeiten([fest]);
  assert.ok(g1.length && g1.every((z) => /^Frist bitte bestätigen: /.test(z.titel)), JSON.stringify(g1));
  assert.ok(g2.length && g2.every((z) => z.titel === "Frist: Stadtwerke"));
});

// Befund S9 (Datei-Organizer): der „fertig“-Weg legte Fristen fest an. Jetzt fest nur bei sicherheit.frist „von dir“, sonst „erkannt“.
const orgIndex = (sicherheitFrist) => JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2027-02-04T08:00:00.000Z", app: "Datei-Organizer", hinweis: "", lernregeln: [], verlauf: [],
  dateien: [{ pfad: "Rechnung Stadtwerke.pdf", name: "Rechnung Stadtwerke.pdf", groesse: 1200, pruefstand: "frei", gesiebt_bis: "Inhalt", dringlichkeit: "keine", nummern: [], kurzfassung: "", paperless: { tags: [] },
    kategorie: "Wohnen", schriftstueck: "Rechnung", frist: "2027-02-17", gruende: { frist: "„bis zum 17.02.2027 auf das unten genannte Konto“" },
    sicherheit: { kategorie: "von dir", schriftstueck: "sicher", frist: sicherheitFrist } }] });
const orgFertig = (sicherheitFrist) => organizerUebernahme(orgIndex(sicherheitFrist), [{ name: "Rechnung Stadtwerke.pdf", size: 1200 }], ["Wohnen"], "2027-02-04").vorschlaege.get(organizerSchluessel({ name: "Rechnung Stadtwerke.pdf", size: 1200 })).fertig;
test("Organizer „fertig“: Frist „von dir“ bestätigt → fest, mit Fundstelle aus gruende.frist", () => {
  const f = orgFertig("von dir");
  assert.equal(f.fristen[0].vonDir, true); assert.match(f.fristen[0].zitat, /17\.02\.2027/);
  const a = fristenOhneBlick(STAPEL[0][1], f.fristen, "organizer", "Rechnung", { heute: "2027-02-04", jetzt: "t" });
  assert.equal(a.length, 1); assert.equal(a[0].fristPruefung.stand, "bestaetigt"); assert.equal(a[0].dueAt, "2027-02-17"); assert.match(a[0].fristPruefung.zitat, /17\.02\.2027/);
});
test("Organizer „fertig“ (Gegenprobe): Frist nur „sicher“ → „erkannt“, Ablage selbst bleibt fertig", () => {
  const f = orgFertig("sicher");
  assert.ok(f, "Ablage ohne zusätzlichen Tipp bleibt"); assert.equal(f.fristen[0].vonDir, false);
  const a = fristenOhneBlick(STAPEL[0][1], f.fristen, "organizer", "Rechnung", { heute: "2027-02-04", jetzt: "t" });
  assert.equal(a[0].fristPruefung.stand, "erkannt"); assert.equal(a[0].fristPruefung.weg, "organizer");
});
test("Organizer „von dir“, zweite Lesung sieht anderen Tag: fester Tag bleibt, der andere kommt als „erkannt“ dazu", () => {
  const a = fristenOhneBlick(STAPEL[0][1], [{ title: "Frist: Rechnung", dueAt: "2027-02-24", vonDir: true }], "organizer", "Rechnung", { heute: "2027-02-04", jetzt: "t" });
  assert.deepEqual(a.map((x) => [x.dueAt, x.fristPruefung.stand]), [["2027-02-24", "bestaetigt"], ["2027-02-17", "erkannt"]]);
});
test("Große KI „Alles übernehmen“: Frist ohne Haken nie fest", () => {
  const a = fristenOhneBlick(STAPEL[0][1], [{ title: "Frist: Rechnung", dueAt: "2027-02-17" }], "ki", "Rechnung", { heute: "2027-02-04", jetzt: "t" });
  assert.equal(a[0].fristPruefung.stand, "erkannt"); assert.equal(a[0].fristPruefung.abgleich, "gleich");
});

// ---------- Bei Ankunft, je Eingangsweg (Klaus 07.12.: keine Frist darf übersehen werden) ----------
const ANWALT = brief("Kanzlei Beispiel & Partner", "Kanzleistadt", "04.10.2030", "Forderung Elektro Gruber ./. Beispiel",
  "namens und in Vollmacht unserer Mandantin fordern wir Sie auf, den offenen Betrag von 1.312,40 € bis spätestens zum 21.10.2030 auf unser Anderkonto zu überweisen. Nach fruchtlosem Fristablauf werden wir ohne weitere Ankündigung gerichtliche Schritte einleiten.");
const ocrStoerung = (t) => t.replace(/ü/g, "u ̈").replace(/(\S{25})\s/g, "$1\n").replace(/ä/g, "a").replace(/ö/g, "o");   // Zeilenbruch und Umlaute wie aus der Texterkennung
const MAIL_ROH = `From: Kanzlei Beispiel <info@kanzlei-beispiel.example>\r\nTo: familie@beispiel.example\r\nSubject: Forderung\r\nDate: Fri, 04 Oct 2030 09:12:00 +0200\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n${ANWALT}`;
const opt = { heute: "2030-10-05", jetzt: "2030-10-05T08:00:00Z" };
const WEGE = [
  ["Post, Scan-PDF (Texterkennung)", [{ name: "Scan Kanzlei.pdf", text: ANWALT }], []],
  ["Post, Foto (Texterkennung mit Störungen)", [{ name: "Foto Kanzlei.jpg", text: ocrStoerung(ANWALT) }], []],
  ["E-Mail, Mailtext", [{ name: "Forderung.eml", text: emailLesetext(MAIL_ROH) }], []],
  ["E-Mail, Anhang PDF (Mailtext ohne Frist)", [{ name: "Anschreiben.eml", text: "Sehr geehrte Familie, anbei unser Schreiben als PDF. Mit freundlichen Grüßen, Kanzlei Beispiel" }, { name: "Anhang Forderung.pdf", text: ANWALT }], []],
  ["Datei-Organizer, Index ohne Frist", [{ name: "Forderung.pdf", text: ANWALT }], []],
  ["Private Brain Pro, Annahme", [{ name: "Forderung (aus Mail).pdf", text: ANWALT }], [{ dueAt: "2030-10-21", weg: "app" }]],
  ["Pro-Tresor-Übergabe", [{ name: "Forderung.pdf", text: ANWALT }], []],
];
let wegeTreffer = 0;
for (const [weg, teile, mit] of WEGE) {
  test(`Ankunft – ${weg}: Frist 21.10.2030 „erkannt – bitte bestätigen“ mit Textstelle`, () => {
    const e = ankunftsFristen(teile, mit, "Forderung", opt);
    const f = e.fristen.find((x) => x.dueAt === "2030-10-21");
    assert.ok(f, JSON.stringify(e)); assert.equal(f.fristPruefung.stand, "erkannt"); assert.ok(f.fristPruefung.zitat.length > 5);
    assert.deepEqual(e.nichtPruefbar, teile.filter((t) => t.text.trim().length < LESBAR_AB).map((t) => t.name));
    wegeTreffer++;
  });
}
test("Ankunft – Mail-Anhang: die Frist nennt den Anhang als Fundstelle", () => {
  const e = ankunftsFristen(WEGE[3][1], [], "Anschreiben", opt);
  assert.equal(e.fristen[0].teil, "Anhang Forderung.pdf"); assert.match(e.fristen[0].title, /aus Anschreiben/);
});
test("Ankunft (Gegenprobe) – Scan ohne lesbaren Text: nicht still, „Frist nicht prüfbar“", () => {
  const e = ankunftsFristen([{ name: "Scan leer.pdf", text: "  \n " }], [], "Scan leer", opt);
  assert.equal(e.fristen.length, 0); assert.deepEqual(e.nichtPruefbar, ["Scan leer.pdf"]);
});
test("Ankunft (Gegenprobe) – Brief ohne Frist: keine Frist, kein Alarm", () => {
  const e = ankunftsFristen([{ name: "Info.pdf", text: STAPEL[16][1] }], [], "Info", opt);
  assert.equal(e.fristen.length, 0); assert.equal(e.nichtPruefbar.length, 0);
});
// Klaus 10.12.2026 (GTÜ-Bericht): „HU fällig 31.01.2051“ kam aus einer Gerätenummer – mehr als 10 Jahre voraus ist keine Frist.
test("Ankunft – Frist mehr als 10 Jahre voraus (aus einer Gerätenummer) wird nicht angelegt; Gegenprobe: 2032 bleibt", () => {
  const brief = (j) => `Prüfbericht Hauptuntersuchung\nPrüfgerät Nr. 3101${j}\nNächste Hauptuntersuchung fällig bis 31.01.${j}\nBitte rechtzeitig einen Termin vereinbaren.`;
  const weit = ankunftsFristen([{ name: "Bericht.pdf", text: brief(2051) }], [], "Bericht", opt);
  const nah = ankunftsFristen([{ name: "Bericht.pdf", text: brief(2032) }], [], "Bericht", opt);
  assert.ok(!weit.fristen.some((f) => f.dueAt.startsWith("2051")), JSON.stringify(weit.fristen.map((f) => f.dueAt)));
  assert.deepEqual(nah.fristen.map((f) => f.dueAt), ["2032-01-31"], "Gegenprobe: eine Frist in 2 Jahren bleibt");
});
test("Ankunft – mitgebrachte Frist ersetzt die eigene Lesung nicht (unlesbarer Text → rot, beide Wege)", () => {
  const e = ankunftsFristen([{ name: "Scan.pdf", text: "" }], [{ dueAt: "2030-10-21", weg: "organizer" }], "Scan", opt);
  assert.equal(e.fristen[0].fristPruefung.abgleich, "nur-erste"); assert.deepEqual(e.nichtPruefbar, ["Scan.pdf"]);
  const z = ankunftsFristen([{ name: "Brief.pdf", text: ANWALT }], [{ dueAt: "2030-10-28", weg: "organizer" }], "Brief", opt);
  assert.deepEqual(z.fristen.map((x) => x.dueAt).sort(), ["2030-10-21"], "die eigene, frühere Lesung bleibt; Abweichung ist rot");
  assert.equal(z.fristen[0].fristPruefung.abgleich, "gleich");
});
test("Organizer-Hinweis „Frist: TT.MM.JJJJ“ wird als mitgebrachte Lesung erkannt", () => {
  assert.equal(hinweisFrist("Absender: X · Frist: 21.10.2030 · Betrag: 5 €"), "2030-10-21"); assert.equal(hinweisFrist("ohne"), null);
});
test("Fundquote über alle Eingangswege: 7 von 7", () => assert.equal(wegeTreffer, WEGE.length));

// 2.28.143 (Gerätetest 2.28.142: offene Fristen zu Briefen, die Jahre zurückliegen)
const { fristBrief, aelterAls } = await import("../lib/fristen-sicher.ts");
const heute24 = { heute: "2026-12-24", jetzt: "2026-12-24T10:00:00Z" }, ORG = { ...heute24, briefdatum: null, jahrRaten: false };
const tage = (text, o, weg = []) => fristenOhneBlick(text, weg, "organizer", "Brief", o).map((f) => f.dueAt);
test("2.28.143: „bis 15.03.“ aus einem alten Brief wird nie der 15.03.2027 – weder mit bekanntem noch mit unlesbarem Briefdatum; Gegenprobe alter Stand", () => {
  const ohne = "Muster GmbH\nRechnung\nZahlbar bis 15.03.\n", mit = "Muster GmbH\nOrt, den 02.02.2015\nZahlbar bis 15.03.\n";
  assert.deepEqual(tage(ohne, ORG), []); assert.deepEqual(tage(ohne, { ...heute24, briefdatum: "2015-02-02", jahrRaten: false }), []); assert.deepEqual(tage(mit, ORG), []);
  assert.deepEqual(tage(ohne, ORG, [{ dueAt: "2027-03-15", zitat: "Zahlbar bis 15.03." }]), [], "auch die Lesung des Organizers ergänzt das Jahr");
  globalThis.__fristJahrAlt = true; assert.deepEqual(tage(ohne, ORG), ["2027-03-15"]); globalThis.__fristJahrAlt = false;
});
test("2.28.143: nichts geht verloren – ausgeschriebenes Jahr aus altem Brief bleibt erkannt, neuer Brief ohne Jahr bleibt, andere Wege ohne Briefdatum bleiben", () => {
  const vertrag = "Ort, den 02.02.2015\nDie Kündigung muss spätestens bis zum 30.09.2030 eingehen.", neu = "Muster GmbH\nOrt, den 10.12.2026\nZahlbar bis 15.01.\n";
  const [f] = fristenOhneBlick(vertrag, [], "organizer", "Vertrag", { ...ORG, briefdatum: "2015-02-02", nie: false, klausel: false });
  assert.equal(f.dueAt, "2030-09-30"); assert.equal(f.fristPruefung.stand, "erkannt"); assert.equal(f.fristPruefung.briefdatum, "2015-02-02"); assert.ok(!f.fristPruefung.jahrErgaenzt);
  assert.deepEqual(tage(neu, ORG), ["2027-01-15"]); assert.deepEqual(tage("Muster GmbH\nZahlbar bis 15.03.\n", heute24), ["2027-03-15"], "Eingang per Foto oder Mail: Datum unlesbar, Frist bleibt");
  assert.deepEqual(tage("Muster GmbH\nZahlbar bis 15.03.\n", ORG, [{ dueAt: "2027-03-15", vonDir: true }]), ["2027-03-15"], "im Organizer selbst bestätigt");
  assert.deepEqual(tage(vertrag.replace("2030", "2016"), ORG), [], "vergangen: keine offene Frist");
});
test("2.28.143: Herkunft einer schon gespeicherten Frist – Briefdatum aus der Unterlage, ergänztes Jahr aus der Textstelle", () => {
  const r = (zitat) => ({ data: { dueAt: "2027-03-15", fristPruefung: { stand: "erkannt", weg: "gegenlesen", zitat, zweiteZitat: "" } } }), notes = "Im Datei-Organizer eingeordnet: Wohnen · Art: Rechnung";
  assert.deepEqual(fristBrief(r("zahlbar bis 15.03."), { documentDate: "2015-02-02", notes }, "2026-12-24"), { alt: true, ergaenzt: true, briefdatum: "2015-02-02", nie: false, klausel: false });
  assert.deepEqual(fristBrief(r("zahlbar bis 15.03.2027"), { documentDate: "2015-02-02", notes }, "2026-12-24"), { alt: true, ergaenzt: false, briefdatum: "2015-02-02", nie: false, klausel: false });
  assert.equal(fristBrief(r("zahlbar bis 15.03."), { documentDate: null, notes }, "2026-12-24").alt, true, "Organizer, Datum unbekannt, Jahr geraten");
  assert.equal(fristBrief(r("zahlbar bis 15.03."), { documentDate: null, notes: "FaWoGa: Wohnen" }, "2026-12-24").alt, false, "anderer Weg: nie als alt geraten");
  assert.equal(fristBrief({ data: { dueAt: "2027-03-15" } }, { documentDate: "2015-02-02" }, "2026-12-24"), null, "feste Frist");
  assert.equal(aelterAls("2025-12-23", "2026-12-24"), true); assert.equal(aelterAls("2025-12-24", "2026-12-24"), false);
});

console.log(`\n${count} Fristen-Proben grün.`);
