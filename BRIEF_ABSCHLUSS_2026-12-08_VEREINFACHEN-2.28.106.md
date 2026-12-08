# Abschluss 08.12.2026 – Hauptsitzung „Familienakte vereinfachen“, Fassung 2.28.106

Plan: `docs/PLAN_2026-12-07_HS-VEREINFACHEN.md`. Ziel: einfacher bedienen, ohne etwas wegzunehmen – ein Wort je Sache, ein Weg, nichts doppelt.
Klaus hat die Entscheidungen der Sitzungen freigegeben („Oben hast du mein Passt“) und das Wort zur Ausgabe gegeben (Android, Windows, PWA).

## Was in 2.28.106 steckt (Sammelzweig `claude/familienakte-bedienung-vereinfachen-9yu7fl`, PR #312)

| Sitzung | Inhalt | PR |
|---|---|---|
| S1 Menü & Bereiche | Assistenz → ✦ (mit Vorgang), Fuß weg, Versionshistorie/„Unterlagen & Quellen“ weg, Menüleiste einklappbar, „Neu in der App“; Dokumentenbibliothek als eine Seite (Neueste, gerade in Arbeit, Regal, Liste), eigene Bereiche und Unterpunkte, umbenennen | #316 (über #320) |
| S2 Start & Termine | „Vorgänge“ statt Cockpit, Kalender und Fristen ein Ort, Startkasten „Neue Unterlagen“ mit erkannten Fristen; Kalender am Handy einzeilig; Gesamtstand-Reparaturen der Proben | #320 |
| S3 Ablegen & Drucken | ein Ablegen-Dialog, „Unterlage drucken“, Kasten „Drucker“ in den Einstellungen | Sammelzweig |
| S4 Fristen sicher | Frist mit Textstelle, zweite Lesung (`run-fristen-gegenlesen-tests`), erst nach „Stimmt“ in den Kalender; jeder Eingangsweg, Mail-Anhänge einzeln, Postfach 30 Tage | #317 (über #320) |
| S5 Wegemessung | unsichtbar, Expertenmodus, Wege-Bericht; Probe `wege` | Sammelzweig |
| S8 Beispiele | Beispiele nur in der Demo; Postfach schließt auf `akte-zurueck` | #319 (über #320) |
| S9 Datei-Organizer | Sortier-Kern auf d52bb30 (0.4.38, Fundstelle der gelernten Frist), Organizer bleibt für Nutzer ohne Akte | Sammelzweig `6f46798` |
| S10 Private Akte | Abgleich Kerne/Kalender; Private Akte 0.9.41 dort veröffentlicht, Sortier-Kern d52bb30 erst mit 0.9.42 (Sache der Privaten Akte) | Repo Private-Akte #212 |
| S11 Sicherung | anderer Speicher ohne neues Passwort, alter Fehlschlag ruhig, kein Backup im Backup, Orte über `akte-hallo` (nur Android) | #321 |
| S12 Suche & Mail | Bedeutungssuche hybrid (BM25 + Vektor, RRF) wie die Private Akte, nie leer; „Mail öffnen ›“ an der Unterlage (`mailHerkunft`) | #322 |
| HS | pb-mail 1.0.74 (`akte-zurueck`), Handy-Befunde 07.12. abends abgehakt (`docs/vorschau/geraetetest-2026-12-07-abends/BEFUNDE.md`), Fassung 2.28.106 | – |

Sortier-Proben gehalten: `run-organizer-uebernahme-tests` 13, `run-ki-sortieren-eingang-tests` 38, `run-uebergabe-vorschlaege-tests` 21, UI `eingang-pruefung` 16.
Volle CI auf #320 (03f6a7b, = Sammelzweig vor der Fassungsnummer) grün: pruefung, android, windows, webview, models, abgleich, product 31/35
(product 31 pixel_c einmal neu gestartet: `keyDispatchingTimedOut` im Emulator, beim zweiten Lauf grün).

## Entscheidungen der HS (benannt)
- `knoepfe-start`: Der Test-Chromium stürzte in der CI nach vielen Seitenwechseln ab (bekannt seit 2.28.65). Die drei Beispieldaten-Schritte laufen wortgleich in der eigenen Probe `knoepfe-start-beispiele` mit frischem Browser – nichts abgeschwächt.
- Suche: Gesundheitstreffer stehen mit Titel wie alle anderen (keine Abdeckung, Klaus 30.11.).
- Plan: „S6/S7“ der Welle 2 heißen jetzt W2-A (KI im Postfach) und W2-B (Gesundheit echte Einträge); die Geräteprüfung heißt GP.

## Grenzen
- **Am Gerät ungeprüft:** alles aus 2.28.106, auch die Handy-Befunde (nur Proben in 412 px).
- **Geräteprüfung (GP) nur teilweise:** Ziel/Übersetzung API 36, Proben in Handybreite, Emulator API 31/35, Windows-Bau grün. Offen: Ziel API 37, Fold 7 innen (830 px) und Aufklappen mitten in der Arbeit, geteilter Bildschirm, Windows 11 bei 150/200 %, Startzeit/Bundle-Messung.
- Bedeutungssuche: mit Ersatz-Vektoren in der Probe nur „nicht schlechter“ belegt; mit dem echten e5-Modell 10/10 (S12).
- `FamilienakteTresor.orte`/`akte-hallo.orte` nur Android.
- Postfach „‹“ auf der Ordner-Ebene schließt jetzt über `akte-zurueck` (pb-mail 1.0.74).

## Prüfliste für Klaus (Fold 7 und Windows 11)
1. Menü: Dokumente › Dokumentenbibliothek, eigener Bereich + Unterpunkt anlegen, umbenennen.
2. Neue Post (PDF, Foto, Mail mit Anhang) → Startkasten zeigt die erkannte Frist mit Textstelle → „Stimmt“ → im Kalender.
3. Kalender außen (412 px) und innen (830 px), Aufklappen mitten in einem offenen Fenster.
4. Postfach: „‹“ aus der Ordnerebene zurück in die Akte, „An Familienakte“, an der abgelegten Unterlage „Mail öffnen ›“.
5. Tresor & Backup: „Anderen Speicher wählen“ – kein neues Passwort.
6. Unterlage drucken (Android-Druckdienst, Windows).
7. Windows 11 bei 150 %/200 % Skalierung, Fenster andocken.

## Stundennachweis
Hauptsitzung 07.12.2026 17:30 bis 08.12.2026 rund 07:00 (mit Wartezeiten auf CI und Sitzungen), Steuerung von S1–S5, S8–S12.

## Startauftrag nächste Sitzung
```
Repo Meine-Familienakte. Lies CLAUDE.md und BRIEF_ABSCHLUSS_2026-12-08_VEREINFACHEN-2.28.106.md.
2.28.106 ist veröffentlicht (Android, Windows, PWA, Marktplatz; Nachweis docs/VEROEFFENTLICHUNG-2.28.106.json) – nicht erneut ausgeben, nächste Fassung 2.28.107.
Aufgabe: Klaus' Rückmeldung vom Gerät zur Prüfliste im Brief abarbeiten; danach Geräteprüfung GP (Plan docs/PLAN_2026-12-07_HS-VEREINFACHEN.md)
und Welle 2 (W2-A KI im Postfach, W2-B Gesundheit echte Einträge) nur nach Klaus' Ja. Wege-Bericht am 29.12. abfragen.
Byte-gleiche Kerne nur über die Nachzieh-Werkzeuge; keine Probe abschwächen.
```

## Ausgabe (08.12.)
PR #312 nach main (01e6570), Android `android-v2.28.106` (Lauf 48010065536), Windows `windows-v2.28.106` (48010068901), beide mit Update-Server,
Marktplatz `v2.28.106` (48012041113), PWA über Pages (48010020224, version.json 2.28.106). Downloads ohne Anmeldung gegen SHA256SUMS geprüft;
Nachweis `docs/VEROEFFENTLICHUNG-2.28.106.json`. **Nicht erneut ausgeben; nächste 2.28.107.**
