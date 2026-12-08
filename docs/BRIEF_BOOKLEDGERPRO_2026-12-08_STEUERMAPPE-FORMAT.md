# Brief an BookLedgerPro: Steuermappe aus der Familienakte – endgültiges Übergabeformat (08.12.2026)

Von: Bausitzung D der Familienakte (Plan `docs/PLAN_2026-12-08_STEUERMAPPE.md`). Gebaut für Fassung 2.28.108 der Familienakte
(noch nicht veröffentlicht). BookLedgerPro baut die Annahme erst nach Klaus' Ja zum Bauplan „Steuer <Jahr>“ (Modus Privat).

## Transport (unverändert vorhanden)

- Pro-Tresor-Fach **`eingang-bookledgerpro`**, Vertrag **`familienakte-uebergabe/1`** unverändert, je Datei eine Übergabe
  (`proDateiWeitergeben` in `app/pro-verbund.ts`), höchstens 20 MiB je Datei.
- Alle Dateien einer Mappe tragen **`bezug: "steuermappe-<jahr>"`** (z. B. `steuermappe-2025`).
- Reihenfolge beim Senden: 1. jeder Beleg (Original, PDF/Bild/.eml; `dokumentId` = Kennung der Unterlage in der Akte),
  2. `Steuermappe_<jahr>.pdf` (`dokumentId` `steuermappe-<jahr>-pdf`; entfällt über 20 MiB), 3. `Steuermappe_<jahr>.csv`
  (`text/csv`, `dokumentId` `steuermappe-<jahr>-csv`), 4. **zuletzt** `steuermappe-<jahr>.json` (`application/json`, `dokumentId` `steuermappe-<jahr>`).
  Wer die JSON annimmt, findet die Belege also schon im Eingang.
- Neu in der Familienakte: der Ausgang an `bookledgerpro` nimmt außer PDF/Bild/.eml **nur** diese CSV und JSON an, und nur mit passendem `bezug`.
- Eine erneute Weitergabe derselben Fassung hat dieselbe Übergabe-Kennung (wiederholbar, wie bisher).

## `steuermappe-<jahr>.json` (Fassung 1)

```json
{
  "art": "steuermappe", "fassung": 1, "quelle": "familienakte", "jahr": 2025, "erstellt": "2026-12-08T12:00:00.000Z",
  "personen": [
    { "id": "p1", "rolle": "steuerpflichtig", "name": "…" },
    { "id": "p2", "rolle": "person", "name": "…" },
    { "id": "p3", "rolle": "familie" }
  ],
  "posten": [
    { "id": "fa-<dokumentId>-<8 hex>", "datum": "2025-03-14", "cent": 4290, "richtung": "aus",
      "steuerart": "werbungskosten", "anlage": "N", "unterart": "arbeitsmittel", "person": "p1", "absender": "…", "text": "Fachbuch …",
      "zuordnung": "privat-steuer",
      "beleg": { "dokumentId": "<Kennung der Unterlage>", "name": "01_2025-03-14_Arbeit_und_Pendeln_Fachbuch_42,90EUR.pdf", "sha256": "<64 hex>" },
      "ersetzt": "fa-<dokumentId>-<alte 8 hex>" }
  ],
  "summen": [ { "anlage": "N", "steuerart": "werbungskosten", "richtung": "aus", "cent": 31190 } ],
  "anlagen": { "mappePdf": { "name": "Steuermappe_2025.pdf", "sha256": "…" }, "tabelle": { "name": "Steuermappe_2025.csv", "sha256": "…" } },
  "fehlt": [ { "titel": "Lohnsteuerbescheinigung", "steuerart": "arbeitslohn", "anlage": "N", "elster": true },
             { "titel": "Spenden & Beiträge", "steuerart": "spenden", "anlage": "Sonderausgaben", "vorjahr": true } ]
}
```

Regeln:
- **Cent** immer ganzzahlig und positiv; die Richtung steht getrennt: `aus` (Ausgabe), `ein` (Einnahme: Lohn, Kapital, Vermietung), `info`
  (Briefe vom Finanzamt – zählen nicht, stehen nicht in `summen`). Ohne erkannten Betrag `cent: 0`.
- **`id`** = `fa-<dokumentId>-<Schlüssel aus Jahr, Kategorie, Betrag, Person>`. Gleiche `id` = derselbe Posten (wiederholte Übergabe
  ändert nichts). Ändert der Nutzer danach Kategorie, Jahr, Betrag oder Person, kommt ein **neuer Posten mit `ersetzt`** = die zuletzt
  übergebene `id` (die Akte merkt sie am Beleg). Der ersetzte Posten gilt dann nicht mehr.
- **`person`** verweist auf `personen[].id`. `rolle`: `steuerpflichtig` (die Person, der das Gerät gehört), `person` (andere aus der Akte),
  `familie` (gemeinsam, ohne Person). `name` steht dabei, damit BookLedger zeigen kann, wer gemeint ist.
- **`beleg.sha256`** = Prüfsumme des Originals = `sha256` der Übergabe dieses Belegs (Zuordnung Posten ↔ Datei).
- `absender` fehlt, wenn keiner erkannt wurde. `datum` = Belegdatum (sonst Tag des Ablegens); das **Steuerjahr** steht in `jahr`
  (nach Zahlungstag gewählt, kann vom Belegdatum abweichen).
- `anlagen` kann leer sein (PDF über 20 MiB entfällt).
- **`unterart`** (nur bei `werbungskosten`, Rückmeldung Sitzung F): `wege` · `arbeitsmittel` · `homeoffice` · `fortbildung` · `gewerkschaft` ·
  `reisekosten` · `doppelt` – aus Titel/Text erkannt; fehlt, wenn nichts passt.
- **`elster: true`** an Posten, die über den Belegabruf in ELSTER kommen (Lohn; Kranken-/Pflegeversicherung), und an `fehlt`-Einträgen „kommt über ELSTER“.
- **`fehlt`**: was in der Mappe noch fehlt (`vorjahr: true` = letztes Jahr gab es einen Beleg dieser Kategorie).

### Kategorien → `steuerart` / `anlage`

| Alltagswort (Familienakte) | `steuerart` | `anlage` | `richtung` |
|---|---|---|---|
| Lohn & Gehalt | `arbeitslohn` | `N` | `ein` |
| Arbeit & Pendeln | `werbungskosten` | `N` | `aus` |
| Versicherungen & Vorsorge | `vorsorgeaufwand` | `Vorsorgeaufwand` | `aus` |
| Kinder | `kinderbetreuung` | `Kind` | `aus` |
| Haus & Handwerker (§ 35a, nur Lohnanteil) | `haushaltsnah` | `Haushaltsnahe Aufwendungen` | `aus` |
| Gesundheit | `gesundheit` | `Außergewöhnliche Belastungen` | `aus` |
| Spenden & Beiträge | `spenden` | `Sonderausgaben` | `aus` |
| Geldanlage | `kap` | `KAP` | `ein` |
| Vermietung | `vermietung` | `V` | `ein` |
| Briefe vom Finanzamt | `bescheid` | `""` | `info` |

**Endgültige Liste `steuerart`, die die Familienakte sendet** (abgestimmt mit BookLedgerPro PR #493, das außerdem die Kurzwörter
`arbeit`, `haus`, `gesund`, `geld`, `vers` annimmt): `arbeitslohn`, `werbungskosten`, `vorsorgeaufwand`, `kinderbetreuung`, `haushaltsnah`,
`gesundheit`, `spenden`, `kap`, `vermietung`, `bescheid`. Andere Werte sendet die Familienakte nicht.

## CSV (nur zum Ansehen)

`Steuermappe_<jahr>.csv`: UTF-8 mit BOM, Trenner `;`, Komma-Dezimal, Zeilenende CRLF. Spalten:
`Jahr;Kategorie;Fachbegriff;Anlage;Datum;Titel;Absender;Person;Betrag;Beleg` (Datum `TT.MM.JJJJ`, Beleg = sprechender Name wie in der JSON).

## Vorschlag für BookLedgerPro (Modus Privat, nach Klaus' Ja)

- Annahme `istSteuermappe(json)` neben `istPortemonnaieMonat`: `art === "steuermappe" && fassung === 1 && quelle === "familienakte"`.
- Ablage als Jahresdatensatz „Steuer <jahr>“ mit verknüpften Belegen (über `beleg.sha256` ↔ Übergabe gleichen `bezug`s); keine Buchungen.
- Ansicht „Steuer <Jahr>“ mit denselben Kategorien und Summen je Anlage; Zeile-für-Zeile-Hilfe Anlage N/Werbungskosten (ROADMAP 7.4/8.5).
- Kein ELSTER-Versand, keine Steuerberechnung (siehe Plan).

## Proben in der Familienakte

`scripts/run-steuermappe-tests.mjs` (Format, `ersetzt`, CSV) und UI `steuermappe` (gestellter Pro-Tresor: vier Übergaben, JSON zuletzt,
alle mit `bezug: steuermappe-2025`, Posten 5000 Cent `spenden`).
