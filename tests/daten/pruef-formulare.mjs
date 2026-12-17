// Erfundene Formulare der unabhängigen Prüf-Sitzung (17.12.2026) – Proben der Maske auf allen Wegen (Auftrag, Übersicht, Texterkennung prüfen).
export const SID_OK = "12 345 678 903", SID_FALSCH = "12 345 678 901";
export const RV_OK = "12 120361 S 517", RV_FALSCH = "12 120361 S 513";
export const IBAN_OK = "DE60 1234 5678 0012 3456 78";
export const FORMULARE = [
  { name: "1 Lohnsteuerkarte 1996", profil: ["Tore Sandmoor"],
    text: `Lohnsteuerkarte 1996
Gemeinde und AGS
Beispielhausen 01 0 59 999
Finanzamt und Nr.
Beispielstadt 2114
Geburtsdatum
12.03.61
I. Allgemeine Besteuerungsmerkmale
Steuerklasse   Kinder unter 18 Jahren: Zahl der Kinderfreibeträge   Kirchensteuerabzug
drei           1,0                                                   ev
Herrn
Tore Sandmoor
Lerchenstieg 14
24999 Beispielhausen
(Datum) 20.09.1995
Gemeindebehörde Beispielhausen
II. Änderungen der Eintragungen im Abschnitt I
III. Für die Berechnung der Lohnsteuer sind vom Arbeitslohn als steuerfreier Betrag abzuziehen:
IV. Lohnsteuerbescheinigung für das Kalenderjahr 1996
1. Dauer des Dienstverhältnisses vom - bis 01.01. - 31.12.
2. Zeiträume ohne Anspruch auf Arbeitslohn Anzahl "U"
3. Bruttoarbeitslohn einschl. Sachbezüge ohne 9. und 10.   61.250,00 DM
4. Einbehaltene Lohnsteuer von 3.   9.812,00
5. Einbehaltener Solidaritätszuschlag von 3.   735,90
6. Einbehaltene Kirchensteuer des Arbeitnehmers von 3.   883,08
Anschrift des Arbeitgebers (lohnsteuerliche Betriebsstätte) Firmenstempel, Unterschrift
Krähenwinkel Maschinenbau GmbH, Industriestraße 4, 24999 Beispielhausen
Finanzamt, an das die Lohnsteuer abgeführt wurde (Name und vierstellige Nr.)
Beispielstadt 2114`,
    hart: ["Tore", "Sandmoor", "Lerchenstieg 14", "Lerchenstieg", "12.03.61"], weich: ["24999 Beispielhausen"],
    lesbar: ["Lohnsteuerkarte", "Steuerklasse", "Kinderfreibeträge", "Kirchensteuerabzug", "Lohnsteuerbescheinigung", "Bruttoarbeitslohn", "Einbehaltene Lohnsteuer", "Solidaritätszuschlag", "Kirchensteuer", "Finanzamt", "Krähenwinkel Maschinenbau GmbH", "Dienstverhältnisses", "Arbeitslohn", "61.250,00"] },
  { name: "2 Ausdruck eLStB 2019", profil: ["Tore Sandmoor"],
    text: `Ausdruck der elektronischen Lohnsteuerbescheinigung für 2019
Nachstehende Daten wurden maschinell an die Finanzverwaltung übertragen.
Krähenwinkel Maschinenbau GmbH, Industriestraße 4, 24999 Beispielhausen
Herrn
Tore Sandmoor
Lerchenstieg 14
24999 Beispielhausen
Datum: 14.02.2020
eTIN: SNDMTORE61C12F
Identifikationsnummer: ${SID_OK}
Personalnummer: 00417
Geburtsdatum: 12.03.1961
Transferticket: et12345678901234567
Dem Lohnsteuerabzug wurden im Kalenderjahr zugrunde gelegt:
Steuerklasse/Faktor 3 gültig vom 01.01. - 31.12.
Zahl der Kinderfreibeträge 1,0 gültig vom 01.01. - 31.12.
Steuerfreier Jahresbetrag gültig vom
Kirchensteuermerkmale ev gültig vom 01.01. - 31.12.
Anschrift und Steuernummer des Arbeitgebers:
Krähenwinkel Maschinenbau GmbH
Industriestraße 4
24999 Beispielhausen
Steuernummer: 21 290 12345
1. Bescheinigungszeitraum vom - bis 01.01. - 31.12.
2. Zeiträume ohne Anspruch auf Arbeitslohn Anzahl "U"
3. Bruttoarbeitslohn einschl. Sachbezüge ohne 9. und 10. 48.312,40
4. Einbehaltene Lohnsteuer von 3. 5.214,00
5. Einbehaltener Solidaritätszuschlag von 3. 0,00
6. Einbehaltene Kirchensteuer des Arbeitnehmers von 3. 469,26
22. Arbeitgeberanteil zur gesetzlichen Rentenversicherung 4.493,05
23. Arbeitnehmeranteil zur gesetzlichen Rentenversicherung 4.493,05
25. Arbeitnehmerbeiträge zur gesetzlichen Krankenversicherung 3.816,68
26. Arbeitnehmerbeiträge zur sozialen Pflegeversicherung 736,76
27. Arbeitnehmerbeiträge zur Arbeitslosenversicherung 603,91
Finanzamt, an das die Lohnsteuer abgeführt wurde (Name und vierstellige Nr.)
Beispielstadt 2114`,
    hart: ["Tore", "Sandmoor", "Lerchenstieg 14", "Lerchenstieg", "SNDMTORE61C12F", SID_OK, "12.03.1961", "00417"], weich: ["24999 Beispielhausen"],
    lesbar: ["Lohnsteuerbescheinigung", "Finanzverwaltung", "Steuerklasse", "Kinderfreibeträge", "Kirchensteuermerkmale", "Bruttoarbeitslohn", "Einbehaltene Lohnsteuer", "Einbehaltener Solidaritätszuschlag", "Einbehaltene Kirchensteuer", "Arbeitgeberanteil zur gesetzlichen Rentenversicherung", "Arbeitnehmerbeiträge zur gesetzlichen Krankenversicherung", "Pflegeversicherung", "Arbeitslosenversicherung", "Finanzamt", "Krähenwinkel Maschinenbau GmbH", "Identifikationsnummer", "Bescheinigungszeitraum", "48.312,40"] },
  { name: "3 Meldebescheinigung DEÜV", profil: ["Tore Sandmoor"],
    text: `Meldebescheinigung zur Sozialversicherung
Bescheinigung nach § 25 DEÜV für den Arbeitnehmer
Krähenwinkel Maschinenbau GmbH · Industriestraße 4 · 24999 Beispielhausen
Betriebsnummer des Arbeitgebers 12345678
Versicherungsnummer
${RV_OK}
Personalnummer
00417
Name, Vorname
Sandmoor, Tore
Geburtsname
Rabenhorst
Straße, Hausnummer
Lerchenstieg 14
PLZ, Wohnort
24999 Beispielhausen
Geburtsdatum
12.03.1961
Geburtsort
Quittenbach
Staatsangehörigkeit
000
Grund der Abgabe
50 Jahresmeldung
Beschäftigungszeit von 01.01.2019 bis 31.12.2019
Personengruppe 101
Beitragsgruppe 1111
Tätigkeitsschlüssel 251 12 2 4 1
Beitragspflichtiges Bruttoarbeitsentgelt 48.312 EUR
Einzugsstelle: Schirmchen Krankenkasse`,
    hart: ["Sandmoor", "Tore", "Rabenhorst", "Lerchenstieg 14", "Lerchenstieg", RV_OK, "12.03.1961", "Quittenbach", "00417"], weich: ["24999 Beispielhausen"],
    lesbar: ["Meldebescheinigung", "Sozialversicherung", "DEÜV", "Jahresmeldung", "Beitragsgruppe", "Personengruppe", "Bruttoarbeitsentgelt", "Krähenwinkel Maschinenbau GmbH", "Schirmchen Krankenkasse", "Versicherungsnummer", "Beschäftigungszeit", "Staatsangehörigkeit"] },
  { name: "4 BZSt Zuteilung IdNr", profil: ["Malve Quittenbaum"],
    text: `Bundeszentralamt für Steuern
53221 Bonn
Frau
Malve Quittenbaum
Am Krähenteich 3
24999 Beispielhausen
Datum: 01.08.2008
Zuteilung der Identifikationsnummer nach § 139b der Abgabenordnung (AO)
Sehr geehrte Frau Quittenbaum,
das Bundeszentralamt für Steuern hat Ihnen die Identifikationsnummer 98 765 432 106 zugeteilt. Sie wird für steuerliche Zwecke verwendet und ist lebenslang gültig.
Beim Bundeszentralamt für Steuern sind zu Ihrer Person folgende Daten gespeichert:
01: Familienname
QUITTENBAUM
02: Frühere Namen
DISTELKAMP
03: Vornamen
Malve Friedlinde
04: Doktorgrad
05: Ordensname/Künstlername
06: Tag und Ort der Geburt
03.04.1958 Musterhausen
07: Geschlecht
weiblich
08: Gegenwärtige oder letzte bekannte Anschrift
Am Krähenteich 3
24999 Beispielhausen
09: Zuständige Finanzbehörden
Beispielstadt
Mit freundlichen Grüßen
Ihr Bundeszentralamt für Steuern`,
    hart: ["Malve", "Quittenbaum", "QUITTENBAUM", "DISTELKAMP", "Friedlinde", "Am Krähenteich 3", "98 765 432 106", "03.04.1958", "Musterhausen"], weich: ["24999 Beispielhausen"],
    lesbar: ["Bundeszentralamt für Steuern", "Identifikationsnummer", "Abgabenordnung", "Familienname", "Vornamen", "Doktorgrad", "Geschlecht", "Finanzbehörden", "weiblich"] },
  { name: "5 Lohnabrechnung Fax-Kopfzeile", profil: ["Tore Sandmoor"],
    text: `14/11 2003 09:41 FAX 0431 5557788 STEUERBUERO DISTELKAMP -> 04321 998877 S. 01/02
Krähenwinkel Maschinenbau GmbH, Industriestraße 4, 24999 Beispielhausen
Abrechnung der Brutto-Netto-Bezüge für November 2003
Pers.-Nr. 00417  Abt. 12  Eintritt 01.04.1995
Herrn
Tore Sandmoor
Lerchenstieg 14
24999 Beispielhausen
Geb.-Datum 12.03.61  StKl 3  Ki.Frbtr. 1,0  Konf. ev  Krankenkasse Schirmchen BKK
SV-Nummer ${RV_OK}   Steuer-ID ${SID_OK}
Lohnart Bezeichnung Betrag
1000 Gehalt 3.850,00
2100 Überstundenzuschlag 25% 120,00
Gesamtbrutto 3.970,00
Steuer-Brutto 3.970,00  Lohnsteuer 512,33  Kirchensteuer 46,10  SolZ 28,17
KV-Beitrag 281,87  RV-Beitrag 387,08  AV-Beitrag 129,03  PV-Beitrag 33,75
Nettoverdienst 2.551,67
Auszahlungsbetrag 2.551,67
Bank: Sparkasse Beispielhausen  BLZ 123 456 78  Kto 1234567
Überweisung an: Tore Sandmoor`,
    hart: ["Tore", "Sandmoor", "Lerchenstieg 14", "Lerchenstieg", "12.03.61", RV_OK, SID_OK, "1234567", "00417", "04321 998877"], weich: ["24999 Beispielhausen", "123 456 78", "0431 5557788", "DISTELKAMP"],
    lesbar: ["Abrechnung", "Brutto-Netto-Bezüge", "Gesamtbrutto", "Lohnsteuer", "Kirchensteuer", "Nettoverdienst", "Auszahlungsbetrag", "Überstundenzuschlag", "Krähenwinkel Maschinenbau GmbH", "Gehalt", "3.970,00", "2.551,67"] },
  { name: "6 Bezügemitteilung Konto/BLZ", profil: ["Jesper Brinkholm"],
    text: `Landesamt für Besoldung und Versorgung Beispielland
Postfach 12 34, 24100 Beispielstadt
Herrn Amtsrat
Jesper Brinkholm
Am Krähenteich 3
24999 Beispielhausen
Bezügemitteilung Nr. 03/1998 für März 1998
Personalnummer 0 123 456 7   Geburtsdatum 15.08.1952   Familienstand verh.
Besoldungsgruppe A 12   Stufe 9   Steuerklasse 3   Kinderfreibeträge 2,0
Grundgehalt 6.212,40 DM
Ortszuschlag 1.011,20 DM
Bruttobezüge 7.223,60 DM
Lohnsteuer 1.102,50 DM
Nettobezüge 6.019,00 DM
Ihre Bezüge werden überwiesen auf das Konto 0012345678 bei der Kreissparkasse Beispielhausen (BLZ 123 456 78).
Bankleitzahl Kontonummer Geldinstitut
123 456 78 0012345678 Kreissparkasse Beispielhausen`,
    hart: ["Jesper", "Brinkholm", "Am Krähenteich 3", "0 123 456 7", "15.08.1952", "0012345678"], weich: ["24999 Beispielhausen", "123 456 78"],
    lesbar: ["Landesamt für Besoldung und Versorgung", "Bezügemitteilung", "Besoldungsgruppe", "Steuerklasse", "Kinderfreibeträge", "Grundgehalt", "Ortszuschlag", "Bruttobezüge", "Lohnsteuer", "Nettobezüge", "Familienstand", "6.212,40"] },
  { name: "7 Lebenslauf Fließform", profil: ["Ilka Wolkenstein", "Tjark Wolkenstein"],
    text: `Lebenslauf
Persönliche Daten
Name: Ilka Wolkenstein, geb. Rabenhorst
Anschrift: Lerchenstieg 14, 24999 Beispielhausen
Telefon: 04321 998877
E-Mail: ilka.wolkenstein@example.org
geboren am 3. April 1958 in Musterhausen
Familienstand: verheiratet mit Tjark Wolkenstein, zwei Kinder (Enno, geb. 1982, und Friedlinde, geb. 1985)
Staatsangehörigkeit: deutsch
Schulbildung
1964 – 1968 Grundschule Musterhausen
1968 – 1977 Gymnasium Beispielstadt, Abitur
Beruflicher Werdegang
1977 – 1980 Ausbildung zur Industriekauffrau bei der Krähenwinkel Maschinenbau GmbH
1980 – 1995 Sachbearbeiterin Lohnbuchhaltung, Stadtwerke Beispielstadt GmbH
seit 1995 Leiterin Personalabrechnung, Schirmchen Versicherung AG
Beispielhausen, den 12.03.1999
Ilka Wolkenstein`,
    hart: ["Ilka", "Wolkenstein", "Rabenhorst", "Lerchenstieg 14", "Lerchenstieg", "04321 998877", "ilka.wolkenstein@example.org", "3. April 1958", "Tjark", "Enno", "Friedlinde"], weich: ["24999 Beispielhausen", "Musterhausen"],
    lesbar: ["Lebenslauf", "Schulbildung", "Beruflicher Werdegang", "Industriekauffrau", "Lohnbuchhaltung", "Personalabrechnung", "Krähenwinkel Maschinenbau GmbH", "Stadtwerke Beispielstadt GmbH", "Schirmchen Versicherung AG", "Familienstand", "Staatsangehörigkeit", "Gymnasium"] },
  { name: "8 Lebenslauf Tabelle", profil: ["Ilka Wolkenstein"],
    text: `Lebenslauf
Name
Ilka Wolkenstein
Geburtsname
Rabenhorst
Geburtsdatum
03.04.1958
Geburtsort
Musterhausen
Straße
Lerchenstieg 14
Wohnort
24999 Beispielhausen
Telefon
04321 998877
Beruf
Industriekauffrau
Arbeitgeber
Schirmchen Versicherung AG`,
    hart: ["Ilka", "Wolkenstein", "Rabenhorst", "03.04.1958", "Musterhausen", "Lerchenstieg 14", "Lerchenstieg", "04321 998877"], weich: ["24999 Beispielhausen"],
    lesbar: ["Lebenslauf", "Geburtsname", "Geburtsdatum", "Geburtsort", "Industriekauffrau", "Schirmchen Versicherung AG", "Beruf", "Arbeitgeber"] },
];
