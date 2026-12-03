# Abschluss 03.12.2026 – Gerätetest → Fassung 2.28.96 (veröffentlicht)

## Ergebnis

- PR #290 auf `main` (`1a116f1`), alle Prüfungen grün (pruefung, android, windows, webview, abgleich, zwei Produktläufe).
- **Veröffentlicht 03.12.** Android (`android-v2.28.96`), Windows (`windows-v2.28.96`), beide mit `server=ja` und grünem Schritt
  „Auf family-projekt.de hochladen und von außen prüfen“, Pro-Marktplatz (`v2.28.96`). Downloads ohne Anmeldung per SHA-256 geprüft,
  Nachweis `docs/VEROEFFENTLICHUNG-2.28.96.json`. **Nicht erneut auslösen; nächste 2.28.97.**
- Hinweis für die nächste Ausgabe: die Tags heißen `android-vX.Y.Z` und `windows-vX.Y.Z` (ein Lauf mit `v2.28.96` wurde bei „Tag prüfen“ abgewiesen).

## Inhalt 2.28.96

Backup im Pro-Tresor-Ordner (Abbrechen öffnet die Ordnerwahl neu) · „Passwort anzeigen“ an allen Passwort-/Schlüsselfeldern · Einrichten-Leiste
ohne kurzes Rot · Kalender: erledigt/zurückgestellt bleiben verblasst am Tag, „Wieder öffnen“, Liste direkt unter dem Kalender, Ansichten-Leiste
einklappbar · „So fängst du an“ › „Ausblenden“ · „Jetzt dran“ heißt „Als Nächstes“. Probe `geraetetest-0312` (10). Am Gerät ungeprüft.

## Für die Private Akte

Stand zum Nachziehen (Änderungen 2.28.96 und der ganze Kalender: `lib/kalender-ansicht.ts`, `app/mein-kalender.tsx`, `app/farb-wahl.tsx`,
`lib/kalender*.ts`): `main` @ `1a116f1`.

## Offen / Sammlung für 2.28.97 (nicht gebaut)

Plan `docs/PLAN_2026-12-02_VEREINFACHEN.md` › „Gerätetest 03.12. mittags“, Punkte 1–12c: Eingang als Zeilen, Knöpfe flacher, Löschen im Eingang,
neuer Lebensbereich/Dokumentenart wird nicht angelegt, „Zuordnung stimmt“/Bestätigen kaputt und Eingaben weg nach Zurück, Organizer-Eingeordnetes
ohne „Prüfung erforderlich“, Kästen der Eingangszentrale einklappbar, „Bestand prüfen“ aus dem Menü, „ähnlich wie … in der Akte“ mit der
PDF-Kennung des Organizers, Fingerabdruck-Liste im Tresor für den Organizer. Klaus' Bild „mehrere Fehlermeldungen hintereinander“ kam nicht an.

## Stundennachweis

Sitzung 03.12.2026 vormittags bis mittags, rund 3 Stunden (Bau 2.28.96, Proben, CI, Veröffentlichung, Rückfragen zum Eingang).

## Startauftrag

```
Familienakte, Bausitzung 2.28.97. Lies CLAUDE.md und im Plan docs/PLAN_2026-12-02_VEREINFACHEN.md den Abschnitt
„Gerätetest 03.12. mittags“ (Punkte 1–12c). Zuerst den Fehler „Zuordnung stimmt“ + Bestätigen im Prüf-Fenster (Punkt 6) finden und beheben,
dann Löschen im Eingang (3), neuer Lebensbereich/Dokumentenart (4), Eingang als aufklappbare Zeilen (8, 1, 2), Kästen der Eingangszentrale
einklappbar (7), Organizer-Eingeordnetes (9), „Bestand prüfen“ aus dem Menü (11). 12a–12c: erst Brief an den Datei-Organizer und PDF-Kennung
mit Pin. Proben grün, Fassung 2.28.97, eigenständig veröffentlichen (Tags android-v…/windows-v…, server=ja, danach Marktplatz).
```
