# Abschluss: „Tresor & Backup“ einfach – Fassung 2.28.102 (04.12.2026, Nebensitzung F)

Auftrag: Brief im Repo Private-Akte `docs/BRIEF_SITZUNG_2026-12-05_SICHERUNG-EINFACH-BEIDE-REPOS.md`, Teil „Familienakte zuerst“ (Punkte 1–8).
Nicht zusammengeführt, nicht ausgegeben – das macht die Hauptsitzung.

## Gebaut

1. Eine Karte „Deine Akte ist sicher“: Ampel-Satz, „Hier arbeitest du“, „Hierhin wird gesichert“, „Jetzt sichern“, „Anderen Speicher wählen“.
2. Backup und Auto-Backup sind eine Sicherung; verschlüsselt und „Nur sichern“ fest. „Lesbar“ unter „Mehr Möglichkeiten“, „Synchron halten“ erst mit zweitem Gerät.
3. Gleicher Datenträger wie die Akte wird abgewiesen (Android-Baum-URI gegen Tresor-Ort, Windows-Laufwerk, dazu `tresorordner.json`).
4. Speicher nicht eingesteckt: ruhiger Hinweis, sichert beim Einstecken sofort; rot erst nach 7 Tagen.
5. Rote Sicherungs-Meldung mit „Beheben“: Sprung auf die Karte, nächster Knopf hervorgehoben, Satz daneben. Pille „Backup“ wird rot und springt genauso.
6. „Mehr Möglichkeiten“ (zu ab Werk): Einzelnes Backup, testen, einlesen, Notfallblatt, Geräte, Export, OneDrive/PC-USB, Tresor prüfen, Arbeitsplatz umziehen.
7. Neue Seite „Einstellungen“: Spracherkennung, Bedeutungssuche, Maske-Profile, Pro-Apps (Zusammenarbeit, Gerätetransport). Tresor auf der Seite nur Ort, Zustand, Sperren.
8. Regeln-Kästen hinter ⓘ.

## Proben

- `run-zweiter-ort-tests` 11 (3 neu: Ampel, Gegenprobe rot, Datenträger), `run-einrichten-tests` 5 (1 neu).
- UI `sicherung-einfach` 15 (neu, Werkstand), `zweiter-ort` 13 (angepasst).
- Gegenprobe: `sicherung-einfach` gegen main (2.28.101) – siehe PR.
- Angepasst (Karten liegen jetzt unter „Einstellungen“): `spracherkennung`, `spracheingabe-android`, `windows-mikrofon`, `private-meaning`, `bedeutung-browser`,
  `maske-profile`, `geraetetransport`, `pro-verbund`. Gerüst klappt „Mehr Möglichkeiten“ für alte Proben auf.

## Grenzen und Offenes

- Am Gerät ungeprüft (Volume-Kennung echter SD-Karten/SSDs, Einstecken erkennen).
- Im Browser ist der Datenträger nicht erkennbar; dort greift nur `tresorordner.json`.
- Der gemeinsame Ordnername aus dem Brief („z. B. Family_Projekt_de-Sicherung“) ist nicht eingeführt: es bleibt `Familienakte_Backup` (feste Regel 03.12.), bestehende Orte laufen weiter.
- „Einzelnes Backup erstellen“ (alter Weg, eigenes Passwort, eigener gemerkter Speicher) steht daneben unter „Mehr Möglichkeiten“.
- Hilfe-Themen, Landkarte und Datenschutzseite nennen noch „Auto-Backup“; nicht nachgezogen.
- Private Akte zieht nach (Klon `familienakte`, dann `fSicherung`).

## Stundennachweis

04.12.2026, Nebensitzung F: Lesen, Bau, Proben – rund 3 Stunden.

## Startauftrag

```
Lies CLAUDE.md. Fassung 2.28.102 („Tresor & Backup“ einfach) liegt als PR vor. Prüfe am Tablet: Karte „Deine Akte ist sicher“,
SSD abziehen (Hinweis statt rot), SD-Karte der Akte als Sicherungsspeicher wählen (wird abgewiesen), „Beheben“ aus einer roten Meldung.
Danach Hilfe-Themen und Landkarte auf die neuen Wörter nachziehen.
```
