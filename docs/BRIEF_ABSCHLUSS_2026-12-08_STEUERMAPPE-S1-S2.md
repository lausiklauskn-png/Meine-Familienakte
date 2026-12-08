# Abschlussbrief Bausitzung D: Steuermappe S1 + S2 (08.12.2026)

Auftrag der Hauptsitzung (session_01PwFFRzJMrc95Zt59seSHmC), Plan `docs/PLAN_2026-12-08_STEUERMAPPE.md`, Vorlage
`docs/vorschau/steuermappe-2026-12-08.html` mit Klaus' Korrekturen (a)–(c). **PR #333, auf main (Squash `226ea1c`)**, CI `pruefung`,
`android`, `windows` grün. Fassung **nicht** erhöht, nichts veröffentlicht – die Hauptsitzung bündelt D + E zu **2.28.108**.

## Was gebaut ist

**S1 Sammeln**
- Merkmal „Für die Steuer“ an jeder Unterlage: `LocalDocument.steuer` (`stand` ja/nein, `jahr`, `kategorie`, `person`, `cent`, `absender`,
  `uebergeben`); Schreiben über `dokumentSteuerSetzen` (mit `beiKonfliktErneut`) und `saveLocalDocument(… steuer)`.
- Kern `lib/steuermappe.ts` (rein, Node-Probe): 10 Kategorien (Alltagswort · Fachbegriff), **Pauschbeträge nur in `PAUSCHBETRAEGE` je Jahr**
  (2022–2026, Stand 08.12., ohne Gewähr), Wörterliste + Sortier-Kern (`erkenneBetrag/Datum/Absender`) → `steuerVorschlag`: Steuerjahr nach
  Zahlungstag, „Jahr prüfen“ am Jahreswechsel, genanntes Jahr bei Lohnsteuer-/Jahresbescheinigungen, § 35a Lohnanteil statt Rechnungsbetrag.
- Vorschlag beim Ablegen im Prüf-Fenster (`SteuerAblegenZeile`: „Für die Steuer? … [Ja] ändern“), nachträglich an jeder Bibliothekszeile
  (`[data-bibliothek-steuer]`, Dialog `SteuerDialog`).
- Seite Dokumente › **Steuermappe** (`steuer`, `app/steuermappe.tsx`, `app/steuermappe.css`): Jahr (ab Werk Vorjahr), Situation als Chips
  (je Gerät `familienakte-steuer-situation-v1`), Stand mit Balken, Kacheln mit Summe und Status (Tipp öffnet nur diese Kategorie, Tipp-Text hinter ⓘ),
  „Fehlt noch“ (Vorjahr, „kommt über ELSTER“, typische Belege je Situation), „Zum Bestätigen“ (Ja / Nein / Andere Kategorie).
- Klaus' Korrekturen: (a) jede Zeile einzeilig mit „…“ (`.sm-flach`), Leeres über die ganze Breite; (b) alle Erklärsätze nur hinter ⓘ;
  (c) „Keine Steuerberatung“ nur im Haftungsausschluss (`public/datenschutz.html`). Suche findet „Steuermappe“ (`lib/family-search.ts`).

**S2 Weitergeben** (`app/steuermappe-ausgabe.ts`, nur vorhandene Bausteine)
- „Als PDF + Tabelle speichern“: ZIP mit Mappen-PDF (Übersicht `textAlsPdf` + PDF-Belege über `pdfsZusammenfuegen`), CSV (`;`, Komma, BOM),
  `steuermappe-<jahr>.json`, `Belege/NN_Kategorie/<sprechender Name>`.
- „An BookLedger geben“: je Beleg `proDateiWeitergeben(…, "bookledgerpro", "steuermappe-<jahr>")`, dann PDF, CSV, zuletzt die JSON; der
  Ausgang lässt CSV/JSON nur mit diesem Bezug zu (`app/pro-verbund.ts`). Nach der Übergabe merkt sich jeder Beleg seine Posten-Kennung (`ersetzt`).
- Format mit BookLedgerPro (PR #493) abgestimmt: `unterart` für Werbungskosten, `elster: true`, `fehlt[]`, steuerart-Liste
  → `docs/BRIEF_BOOKLEDGERPRO_2026-12-08_STEUERMAPPE-FORMAT.md`.
- S3 „Mit KI durchsehen“: nur deaktivierter Knopf mit ⓘ „kommt“.

## Proben
- `scripts/run-steuermappe-tests.mjs` 10 grün (in `build`/`check`); Gegenproben von Hand: Lohnanteil-Zweig aus → rot, „Nein“ übergangen → rot.
- UI `steuermappe` 15 grün (Demo + gestellter Pro-Tresor: Vorschlag im Prüf-Fenster, vier Übergaben, JSON zuletzt); Gegenprobe (a) altes Umbrechen → rot.
- UI `rahmen-ueberlauf` 17 grün (+ Steuermappe; Gegenprobe 5 Funde rot). Die Probe fand „ändern“ über der Kante bei 320px → behoben.
- `npm run build` grün; dazu bibliothek-regal, knoepfe-dokumente, zuordnung-pruefen, fingerabdruck-liste, pfad, suche-finden,
  eingang-uebernommen, hilfe-alle, auswahl-leiste, bibliothek-auge, knoepfe-assistenz, startseite-0812, neugestaltung-kopf grün.

## Grenzen / offen
- Am Gerät ungeprüft (Android, Windows, PWA).
- Sammelablage setzt kein Merkmal – solche Unterlagen erscheinen unter „Zum Bestätigen“.
- Vorschlag nur aus Titel und gelesenem Text (Bilder ohne OCR-Text bekommen keinen).
- Personen-Rolle: „steuerpflichtig“ nur der Handy-Besitzer, sonst „person“/„familie“.
- Pauschbeträge 2026 nach Stand 08.12.; bei neuer Rechtslage nur die Tabelle ändern.
- Für 2.28.108 bei der Hauptsitzung: `lib/fassungen.ts`, `lib/app-stand.ts`, Landkarte nicht nachgezogen; ältere Briefe nicht ins Archiv
  verschoben (parallele Sitzungen).

## Stundennachweis
- Bausitzung D am 08.12.2026: Lesen, Bau S1 + S2, Proben und Gegenproben, Brief an BookLedgerPro, Nachtrag nach der BLP-Rückmeldung,
  PR und CI bis 20:40 UTC. Beginn nicht genau erfasst; reine Arbeitszeit ca. 2,5 h, dazu ca. 1 h Warten auf die CI.

## Startauftrag für die nächste Sitzung

```
Familienakte: Steuermappe (PR #333, auf main) am Gerät prüfen und in 2.28.108 aufnehmen.
1. CLAUDE.md und docs/BRIEF_ABSCHLUSS_2026-12-08_STEUERMAPPE-S1-S2.md lesen.
2. Für 2.28.108 (mit Bausitzung E): Zeile in lib/fassungen.ts, Kasten in lib/app-stand.ts, nach Klaus' Wort veröffentlichen.
3. Gerätetest mit Klaus: Unterlage ablegen → „Für die Steuer?“ → Ja; Bibliothek-Knopf; Seite Steuermappe bei 320px;
   ZIP speichern (Android/Windows-Dateiausgabe); „An BookLedger geben“ mit echtem Pro-Tresor.
4. BookLedgerPro: Annahme istSteuermappe nach docs/BRIEF_BOOKLEDGERPRO_2026-12-08_STEUERMAPPE-FORMAT.md (dort PR #493) mit echter Mappe gegenprüfen.
5. Danach S3 „Mit KI durchsehen“ (Plan, Stufe S3) – erst Vorschau, dann Klaus' Ja.
```
