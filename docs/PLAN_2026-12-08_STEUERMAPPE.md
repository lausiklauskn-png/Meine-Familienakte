# Plan: Steuermappe (Familienakte → BookLedgerPro) – Hauptsitzung 08.12.2026

Klaus 08.12.: Vorbereitung der privaten Steuererklärung. Belege eines Jahres sammeln, ordnen, auslesen, optional mit KI prüfen,
als **Steuermappe <Jahr>** an BookLedgerPro (BLP) geben und dort je Jahr einpflegen. Vorbild: bewährte Steuer-Apps, Einfachheit zuerst,
das Rad nicht neu erfinden. Privat, keine Konkurrenz zu großen Anbietern. Name fest: **Steuermappe**.
Vorschau: `docs/vorschau/steuermappe-2026-12-08.html` (https://claude.ai/artifact/PQo8srEHCpWEJVmfWiC91C).

## Was die bewährten Apps gemeinsam haben (Recherche 08.12., Quellen im Sitzungsverlauf)
WISO Steuer (Steuer-Box/Steuer-Scan), Taxfix (eine Frage je Bildschirm), Lohnsteuer kompakt/SteuerGo (Interview + Beleg-Feld mit
Auslesen), smartsteuer (Belege je Person), Mein ELSTER (Belegabruf: Lohn, Renten, KV/PV, Riester – Werbungskosten/Sonderausgaben nicht).
Übernehmen:
1. kurzes Einstiegs-Interview „Meine Situation“ → nur passende Kategorien sichtbar
2. Alltagswort groß, Fachbegriff klein darunter
3. Beleg einmal fotografieren → Betrag, Datum, Aussteller, Kategorie vorgeschlagen → ein Tipp bestätigt
4. Fortschritt je Kategorie, „fehlt noch“ aus dem Vorjahr
5. Doppelte erkennen (Fingerabdruck gibt es schon)
6. Steuerjahr nach Zahlungstag, Hinweis am Jahreswechsel
7. Pauschalen nennen (Arbeitnehmer-Pauschbetrag), Feld-Hinweise statt Paragraphen (§35a: nur Lohnanteil, nicht bar)
8. „kommt über ELSTER“ markieren (Lohnsteuerbescheinigung, KV/PV) – nichts selbst fotografieren
9. Zuordnung je Person (ich, Partner, Kind)
10. „Belege aufbewahren, nur auf Anforderung einreichen“
Nicht bauen: eigenen ELSTER-Versand (ERiC, Hersteller-ID, Haftung), Steuerberechnung/Erstattungsprognose, verbindliche
Einzelfall-Aussage („absetzbar: ja“). KI gibt nur allgemeine Einordnung, fester Satz „Keine Steuerberatung, nur Vorbereitung“.

## Kategorien (Alltagswort · Fachbegriff)
Lohn & Gehalt · Anlage N | Arbeit & Pendeln · Werbungskosten | Versicherungen & Vorsorge · Sonderausgaben/Vorsorgeaufwand |
Kinder · Anlage Kind | Haus & Handwerker · § 35a | Gesundheit · außergewöhnliche Belastungen | Spenden & Beiträge · Sonderausgaben |
Geldanlage · Anlage KAP | Vermietung · Anlage V (nur wenn in der Situation) | Briefe vom Finanzamt.
Rechtsgrenzen je Jahr prüfen (Pauschbeträge in einer Tabelle je Jahr, nicht im Code verstreut).

## Stufen in der Familienakte
- **S1 Sammeln (ohne KI):** Merkmal „Für die Steuer“ an jeder Unterlage (Jahr, Kategorie, Person, Betrag); Vorschlag beim Ablegen
  (Sortier-Kern + Wörterliste: Lohnsteuerbescheinigung, Handwerkerrechnung, Zuwendungsbestätigung …), ein Tipp bestätigt; Seite
  Dokumente › **Steuermappe <Jahr>** wie Vorschau (Situation, Stand, Kategorie-Kacheln, „fehlt noch“, „zum Bestätigen“).
- **S2 Weitergeben:** „An BookLedger geben“ und „Als PDF + Tabelle speichern“ (ZIP: Mappen-PDF mit Übersicht + Belege nach Kategorie,
  CSV, Einzelbelege mit sprechendem Namen – für jede Steuer-App per Beleg-Upload nutzbar).
- **S3 Mit KI durchsehen:** die ausgelesene Tabelle (nicht die Belege) verdeckt über die vorhandenen Wege (Abo kopieren/öffnen oder
  Co-Pilot ✦ mit Schlüssel); Antwort kommt als Vorschläge („typischerweise unter …“, „fehlt vermutlich: …“), je einzeln bestätigen.

## Übergabe an BLP (Format, an Vorhandenes angeknüpft)
Transport: Pro-Tresor-Fach `eingang-bookledgerpro`, Vertrag `familienakte-uebergabe/1` unverändert, je Datei eine Übergabe,
`bezug: "steuermappe-<jahr>"`. Daten: `steuermappe-<jahr>.json`, gebaut wie BLPs „Portemonnaie-Monat“ (Cent, positiv) mit den Begriffen
der geplanten „Geldkarte“:
```json
{ "art":"steuermappe","fassung":1,"quelle":"familienakte","jahr":2025,"erstellt":"…",
  "personen":[{"id":"p1","rolle":"steuerpflichtig"}],
  "posten":[{"id":"stabil","datum":"2025-03-14","cent":12900,"richtung":"aus","steuerart":"werbungskosten","anlage":"N",
     "unterart":"arbeitsmittel","person":"p1","absender":"…","text":"…","zuordnung":"privat-steuer",
     "beleg":{"dokumentId":"…","name":"….pdf","sha256":"…"}}],
  "summen":[{"anlage":"N","steuerart":"werbungskosten","cent":0}],
  "anlagen":{"mappePdf":{"name":"Steuermappe_2025.pdf","sha256":"…"},"tabelle":{"name":"Steuermappe_2025.csv","sha256":"…"}} }
```
Gleiche `id` = derselbe Posten; Korrektur als neuer Posten mit `ersetzt`. CSV nur zum Ansehen (`;`, Komma-Dezimal).

## BLP (Stand gelesen 08.12., Repo BookLedgerPro @ 0f82503)
Heute Betriebs-Buchhaltung (SKR03, EÜR, USt-VA, DATEV); Modus „Privat“ blendet nur aus – „Haushaltsbuch und Steuer-Zuordnung noch im
Bau“ (ROADMAP 7.3/7.4/7.5, Bauplan 2026-11-09 wartet auf Klaus' Ja). Beleg hat dort kein Datum/Betrag/Kategorie ohne Buchung.
**Vorschlag BLP einfach (Modus Privat):** keine Soll/Haben-Sprache; eine Ansicht **„Steuer <Jahr>“** = dieselben Kategorien wie die
Steuermappe, Summen je Anlage, Zeile-für-Zeile-Hilfe Anlage N/Werbungskosten (ROADMAP 7.4/8.5); Annahme `istSteuermappe` neben
`istPortemonnaieMonat`; Ablage als Jahresdatensatz mit verknüpften Belegen, keine doppelte Buchführung. Kein ELSTER-Versand (siehe oben).
Damit macht die Familienakte das Sammeln, BLP das Zusammenrechnen und die Ausfüllhilfe.

## Reihenfolge (Vorschlag)
1. Klaus: Vorschau ansehen, Ja/Änderungen. 2. Bausitzung D (Familienakte S1+S2, Probe+Gegenprobe). 3. Brief an BLP-Sitzung
(Annahme + Ansicht „Steuer <Jahr>“, dort nach Klaus' Ja zum Bauplan). 4. S3 KI danach.
