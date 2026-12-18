# Brief an BookLedgerPro: Beträge mit Rolle in der Steuermappe (18.12.2026)

Von: FA-Strang für HS5 (Auftrag FA-125 Teil 2, Klaus 18.12.2026). Gebaut auf Zweig `claude/fa-125` (PR #423), Familienakte nach 2.28.124,
noch nicht veröffentlicht. Ergänzt `docs/BRIEF_BOOKLEDGERPRO_2026-12-08_STEUERMAPPE-FORMAT.md` – **Transport, Fassung (`"fassung": 1`) und alle
bisherigen Felder bleiben unverändert**; neu sind nur zusätzliche, optionale Felder. Wer sie nicht kennt, kann sie überlesen.

## Woher die Beträge kommen

Der Datei-Organizer liefert je Datei im Index `betraege: [{ rolle, cent, quelle, sicher, haupt? }]` (Hauptbetrag `haupt: true`, sonst der erste).
Die Akte speichert sie am Dokument (`LocalDocument.betraege`, Hauptbetrag vorn) und zeigt den Hauptbetrag mit Rolle („Auszahlung 1.799,85 €“).
Ein alter Index mit nur `betrag` („1.799,85 €“) ergibt **einen** Hauptbetrag mit Rolle `"betrag"` (= ohne Rolle).

## `steuermappe-<jahr>.json` – neue Felder je Posten

```json
{ "id": "fa-<dokumentId>-<8 hex>", "datum": "2025-05-02", "cent": 45000, "richtung": "aus", "steuerart": "haushaltsnah", "anlage": "Haushaltsnahe Aufwendungen",
  "rolle": "lohnanteil",
  "betraege": [ { "rolle": "rechnungsbetrag", "cent": 119000, "haupt": true }, { "rolle": "lohnanteil", "cent": 45000 } ],
  "…": "alle übrigen Felder wie bisher" }
```

- **`cent` bleibt der maßgebliche Betrag des Postens** (positiv, Richtung getrennt) – wie bisher, auch für `summen`.
- **`rolle`** (optional): die Rolle genau dieses Betrags `cent` – nur, wenn derselbe Cent-Wert in den Beträgen der Unterlage steht.
- **`betraege`** (optional): alle Beträge der Unterlage mit Rolle, Hauptbetrag zuerst mit `"haupt": true`; Cent immer positiv, ganze Zahl.
  Höchstens 12. Fehlen Beträge an der Unterlage, fehlen beide Felder ganz (kein leeres Feld).
- Beim Vorschlag „Für die Steuer“ nimmt die Akte bei Handwerkern (§ 35a) den Betrag mit Rolle `lohnanteil`, sonst den Hauptbetrag
  (nicht bei Lohn und Finanzamt); Klaus kann ihn im Dialog ändern – dann steht in `cent` sein Wert und `rolle` fehlt, wenn er keiner Rolle entspricht.

## Rollen-Wörter

Kleingeschrieben, höchstens 30 Zeichen. **Festgelegt von HS5 mit der DO-Sitzung (18.12.2026):** `auszahlung` Auszahlung · `zu-zahlen` Zu zahlen ·
`erstattung` Erstattung · `nachzahlung` Nachzahlung · `offen` Offen · `brutto` Brutto · `netto` Netto · `verpflegung` Verpflegung ·
`retoure` Retoure · `mwst` MwSt. · `gebuehr` Gebühr · `beitrag` Beitrag · `sonstiges` Sonstiges. Genau ein Hauptbetrag (`haupt: true`);
das alte `betrag` ist der Hauptbetrag. Zusätzlich kennt die Akte `lohnanteil` (§ 35a), `rechnungsbetrag`, `gesamt`, `vorauszahlung`, `miete`,
`nebenkosten`, `rate`, `zuzahlung`, `eigenanteil`, `steuer` und `betrag` (= ohne Rolle, alter Index). Andere Wörter reisen unverändert mit
(bitte als Text anzeigen, nicht abweisen).

## `Steuermappe_<jahr>.csv` – zwei Spalten hinten dran

`…;Betrag;Beleg;Betragsart;Alle Beträge` – „Betragsart“ = Wort der Rolle von `Betrag` (leer, wenn unbekannt), „Alle Beträge“ =
`Rechnungsbetrag 1.190,00 €; Lohnanteil 450,00 €` (Semikolon in Anführungszeichen). Die ersten zehn Spalten sind unverändert.

## Probe

`scripts/run-betraege-tests.mjs` (in build/check): Index → Ablage → erneute Übergabe → Steuermappe; JSON mit `rolle`/`betraege`, CSV-Spalten,
Gegenprobe ohne Beträge = keine neuen Felder. UI `betraege-125` (Karte 360/1280, Gegenprobe alter Index).
