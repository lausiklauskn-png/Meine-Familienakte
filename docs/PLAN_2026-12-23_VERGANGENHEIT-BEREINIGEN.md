# Plan: Git-Vergangenheit bereinigen (Klaus 23.12.2026)

**Stand (23.12.2026):** vorbereitet, noch nicht ausgeführt, ruht bis zur Entscheidung von Klaus über die Hauptsitzung. 2.28.140 ist veröffentlicht. Eine Cloud-Sitzung kann Marken und erledigte Zweige auf GitHub nicht ändern; der letzte Schritt (Hochladen) braucht einen anderen Weg. Nie nur einen Teil umschreiben: `main`, Marken und Zweige gehören zusammen.
**Gilt nur für dieses Repo.** Datei-Organizer und Private Akte haben eigene Pläne (Leitung HS5).

Worum es geht, steht absichtlich nicht hier: dieses Repo ist öffentlich. Die Einzelheiten hat Klaus als eigene Datei bekommen.

## Voraussetzungen
1. 2.28.140 ist veröffentlicht, der Nachweis liegt auf `main`.
2. Der heutige Stand aller Dateien ist sauber (in #476 enthalten).
3. Klaus hat bestätigt. HS5 hat allen Sitzungen gesagt, dass sie solange nichts pushen.

## Ablauf (macht die Bausitzung allein)
1. Sicherung des alten Stands anlegen (privat, nie auf GitHub) und Klaus geben.
2. Vorher messen: Releases (Dateien, Größen, SHA-256), Download ohne Anmeldung, Update-Server für Android und Windows.
3. Betroffene Commits mit `git filter-repo --replace-text` neu schreiben, nur ab dem ersten betroffenen Commit. Alle übrigen Commits und Tags behalten ihre SHA.
4. Prüfen: keine Fundstelle in `main` und Tags, gleiche Zahl der Commits, gleiche Autoren und Zeiten, gleicher Inhalt aller übrigen Dateien.
5. `main` und die betroffenen Tags überschreiben. Erledigte Zweige mit der Fundstelle löschen; vor jedem Löschen prüfen, dass ihr PR geschlossen ist und nichts Offenes daran hängt.
6. Nachher messen wie in 2. Nichts darf sich geändert haben.
7. Nachweise und Regeltexte nennen danach den neuen Commit. Die Zuordnung alt → neu kommt nicht ins Repo; HS5 und Klaus bekommen sie direkt.
8. Die anderen Apps ziehen ihre Pins nach. Alle Sitzungen klonen neu.

**Abbruch:** Stimmt eine Prüfung nicht, wird nichts gepusht. Stimmt nach dem Push etwas nicht, kommt der alte Stand aus der Sicherung zurück.

## Antrag bei GitHub
Den Antrag kann nur Klaus stellen (sein Konto). Der Text ist vorbereitet; die Bausitzung setzt nach Schritt 5 den neuen Commit ein, Klaus fügt ihn ein und sendet ab. Er ist freiwillig und kann warten.

## Probelauf (23.12.2026, nur örtlich)
Geändert werden genau die betroffenen Commits und Tags, sonst nichts; Autoren, Zeiten und Texte bleiben gleich. Eine Rückgabe an GitHub wurde nur geprüft, nicht ausgeführt.
