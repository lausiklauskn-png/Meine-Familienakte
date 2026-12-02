# Abschluss 02.12.2026 (Nacht): Bedeutungsmodell in der gemeinsamen Ablage – Schritte 1–4 und 8

Auftrag: `docs/BRIEF_SITZUNG_2026-12-02_BEDEUTUNGSMODELL-GEMEINSAME-ABLAGE.md` (liegt auf dem Zweig von PR #279).
Nichts ausgegeben, keine Fassung erhöht, nichts zusammengeführt (das Zusammenführen im Rezeptbuch wurde in der Sitzung nicht freigegeben).

## Erledigt

| Repo | PR (Entwurf) | Inhalt |
|---|---|---|
| Mein-Rezeptbuch | #570 | Kern 0.38.0: `paket('bedeutung-klein/mittel/gross')`, Ordner `Bedeutungsmodelle/Xenova/multilingual-e5-<small/base/large>/`, LIESMICH mit allen drei Stufen |
| Meine-Familienakte | #280 | `FamilyModels` liest geprüft aus der Ablage, lädt dann nur die Bibliothek, `nurAblage` (Umzug), Karte „Private Bedeutungssuche“ mit Ort, Umzug-Knopf, Umzug nach Download, Mülleimer fragt nach anderen Apps |
| Privat-Brain-Pro | #186 | ProMeaning (Mittel/Groß) dasselbe über `GeteilteStufe`; Lücke e5-small ohne Bibliothek geschlossen; Einstellungen mit Ort und Umzug |

- **Geklärt (Brief „zuerst klären“):** `FamilyModels.java` ist eine eigene Datei der Akte; byte-gleich aus Private Brain Pro ist nur `SemanticModel.java`.
- **Klaus' „Groß“ (Punkt 8):** in der Familienakte „In die gemeinsame Ablage legen“ tippen (oder Ablage in Spracherkennung wählen) → Kopie, Prüfsumme, erst dann
  im App-Speicher geräumt. Kein zweiter Download. Danach findet Private Brain Pro (mit #186) die Stufe in der Ablage und lädt nur die Bibliothek (rund 20 MB).

## Proben
- Rezeptbuch `npm test` 467 grün (2 neu, Gegenprobe ein Byte → „falsch“).
- Familienakte `tools/native/test-models.mjs` 47 (22 neu; 3 Gegenproben rot), UI `bedeutung-ablage` 4 (Gegenproben 3 rot / 1 rot), `spracherkennung` 9,
  `bedeutung-browser` 6, `check:android` 26, `check:herkunft`, `tsc` grün.
- Private Brain Pro `test-geteilte-stufe` 16 (3 Gegenproben rot), `test-modellablage-paket` 14 (ein Wächter bewusst nachgezogen).
- **Nicht gelaufen:** Gradle (nur CI), Gerät, echte Modelle; PBP `test-meaning`/`test-spracherkennung` (brauchen `www/`).

## Offen (Reihenfolge)
1. Rezeptbuch #570 zusammenführen, dann in Akte und PBP den Kern auf den main-Stand nachziehen (`--stand`/`--commit` = Merge-Commit).
2. #280 und #186 nach grüner CI zusammenführen. Danach in der Akte `node tools/pbmail-nachziehen.mjs` (bringt `GeteilteStufe` und die neue MainActivity von PBP mit).
3. **Private Akte (Schritt 5):** Klon `privat-brain-pro` nachziehen (`klon-quellen.mjs` nimmt das ganze Paket, `GeteilteStufe` ist dabei), Lader der Familienakte im Klon an die
   Ablage anschließen – eigener Brief.
4. **Postfach nach Bedeutung (Schritt 6):** prüfen, was `MailIndex` in PBP kann; ohne Netz, ohne KI; dort bauen, dann `pb-mail` nachziehen.
5. **Dokumente nach Bedeutung (Schritt 7):** Workflow PDF hat noch keine Suche.
6. **Windows (Schritt 9):** `FamilyModelsEngine` (Akte) und `DesktopService` (PBP) haben keine Ablage-Wahl – eigener Modellordner; ob dieselbe Ordnerlogik dort gewünscht ist, entscheidet Klaus. Nicht gebaut.
7. **Windows-Ausgabe (Schritt 10):** nur auf Klaus' Wort.

## Benannte Grenzen
- „Gleich in die Ablage“ = erst App-Speicher, dann geprüfter Umzug (kurz doppelter Platz).
- Das erste Lesen nach der Ablagewahl rechnet die Prüfsumme (Groß 562 MB) einmal; danach gemerkt nach Pfad/Größe/Datum.
- Apps mit Kern ≤ 0.37 schreiben die LIESMICH nur mit Klein zurück („geladen von“ für Mittel/Groß fällt aus dem Text, die Dateien bleiben).
- Mixarium-Briefkasten (`docs/ABGLEICH_REZEPTBUCH.md`) aus der Sitzung nicht erreichbar – nicht gelesen, nicht ergänzt.

## Stundennachweis
Eine Nachtsitzung am 02.12.2026; Dauer nicht gemessen (kein Zeitstempel in der Sitzung festgehalten).

## Startauftrag
```
Neue Sitzung, Repo Meine-Familienakte. Lies CLAUDE.md und BRIEF_ABSCHLUSS_2026-12-02_BEDEUTUNGSMODELL-ABLAGE.md.
Hole Mein-Rezeptbuch, Privat-Brain-Pro und Private-Akte dazu (add_repo).
1. Stand der PRs Mein-Rezeptbuch #570, Meine-Familienakte #280, Privat-Brain-Pro #186 prüfen; nach Klaus' Wort zusammenführen,
   Sprachkern in Akte und PBP auf den main-Stand des Rezeptbuchs nachziehen.
2. Private Akte an die Ablage anschließen (Schritt 5), dann Postfach nach Bedeutung (Schritt 6).
Nichts ausgeben ohne Klaus' Wort. Klone und Pins nie von Hand ändern.
```
