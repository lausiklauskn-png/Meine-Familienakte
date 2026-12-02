# Abschluss 01.12.2026 (abends): ✦ „Direkt mit Claude“ – Werkzeugliste, Sammlung 2.28.92

## Stundennachweis (gemessen)
Reflog/Commits: 21:02 bis 22:14 UTC = **1 h 12 min** in diesem Repo (dazu Private Brain Pro PR #185). Obergrenze; Pausen nicht abgezogen.

## Gebaut (Zweig `ccr-bd258e98-qxamn7`, PR #279 Entwurf, **nicht ausgegeben**, Fassung nicht erhöht)
- Vorschau `docs/vorschau/claude-fenster-2.28.92.html` (F1–F11; F4/F9 von Klaus danach geändert, Vorschau nicht nachgezogen).
- Briefe: `docs/BRIEF_SITZUNG_2026-12-02_PRIVATE-AKTE-CLAUDE-F1-F11.md`, `docs/BRIEF_SITZUNG_2026-12-02_WERKZEUGLISTE-CLAUDE.md` (für die Sitzung Private Akte und jede App mit dem Kern).
- Maske eng (F1): nur Personenangaben; Profil liest jetzt die Personen der Akte (`recordType` – vorher fand es keine, die breite Maske hatte das überdeckt); Empfängerzeile „An …“; Eingangs-Auszug behält Zeilen.
- Kern: 18 Werkzeuge, Haken in ✦ › „Werkzeuge“ (bisherige 11 an, 7 neue aus), Abweisung ausgeschalteter Aufrufe, Löschen nur auf Wunsch der Person, Bilder, `<offen>`.
- Fenster: Werkzeugliste, „Profil“, „Wer ist wer?“ mit „darf Claude sehen“, Gelb/Grün im Protokoll, Bilder (bis 4), Zeile „Offen: …“, Karten: Workflow PDF öffnen, aus der Akte nehmen, Mails verschieben / in die Akte / zum Löschen markieren (setzt nur Haken) / Papierkorb, E-Mail senden („Jetzt senden“ nur mit Haken + Tipp, genau ein Versuch), Entwurf mit Anlage.
- Proben: Kern 128, Akte 52, Maske grün, UI `claude-*` 6/6 (neu `claude-werkzeuge` 8), `ki-fenster-fliegend` grün. Gegenproben von Hand: Kern/Maske je rot; UI 3/3 rot.

## Offen
- Am Gerät ungeprüft; Senden/Verschieben/Haken nur mit gestelltem ProMail. „Offen“ nur für Unterlagen (Vorschau, Ausfüllen, Workflow PDF), nicht für die offene Mail.
- Private Brain Pro: Kern erst nach Merge der Familienakte nachziehen (Pin verlangt main). PR #185 (1.0.65, „An Familienakte senden“) Entwurf.
- Datenschutzseite (Bilder, Senden), Hilfe, `lib/fassungen.ts`, Vorschau F4/F9 nicht nachgezogen. Kimhub-Eintrag: macht Klaus später.

## Startauftrag
```
Repo Meine-Familienakte (Zweig ccr-bd258e98-qxamn7, PR #279), dazu Privat-Brain-Pro (PR #185).
Lies BRIEF_ABSCHLUSS_2026-12-01_CLAUDE-WERKZEUGLISTE-2.28.92.md.
1. Klaus fragen: Test 2.28.91 (Postfach mit Claude, Schlüssel nach Update, Update PBP 1.0.64)? PR #279 und #185 übernehmen?
2. Nach Ja: mergen, Kern in Privat-Brain-Pro nachziehen (tools/claudekern-nachziehen.mjs), Datenschutzseite/Hilfe nachziehen.
3. Ausgabe 2.28.92 / 1.0.65 nur auf Klaus' Wort.
```
