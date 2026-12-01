# Abschlussbrief 01.12.2026 – Plansitzung „Claude arbeitet mit der Akte“

Nur Plan und Vorführungen. An der App ist nichts geändert, nichts ausgegeben, Fassung nicht erhöht (2.28.88 hat inzwischen die Parallelsitzung „Mail-Teil“ belegt, #273).

## Ergebnis

- **Plan:** `docs/PLAN_2026-12-01_CLAUDE-ZUGANG.md` – ein Kern (Chat im ✦-Fenster mit Werkzeugen, Schleuse, Maske, Protokoll; schreiben
  nur als Vorschlag), drei Türen (API-Schlüssel · Abo über den eigenen Server · Windows-Konnektor), Spiegelklon bei Claude, verschlüsseltes
  Lager, kurze Wege für Mail (M1–M4, M3a), mehrere Apps über das gemeinsame Postfach (V1–V4), Brief an die Bausitzung.
- **Entschieden (Klaus 01.12.):** zuerst der API-Schlüssel in der Android-App; Familienakte und Private Brain Pro bekommen die
  API-Variante, der Datei-Organizer vorerst nicht; Windows-Konnektor parallel; Vorschau `docs/vorschau/sternchen-fenster-claude.html`
  („passt so“).
- **Vorgeführt mit erfundenen Daten** (Kopien in der Sitzung, nichts davon im Repo): Familienakte-Web mit der Beispielfamilie
  (Kfz-Versicherung zeigen, drei Test-Mails verarbeiten, Brief schreiben) und Private Brain Pro 1.0.62 (Mail einlesen, Antwortentwurf,
  als `.eml` herausgeben).

## Was die Vorführungen gezeigt haben (für „App ändern“, nichts davon behoben)

- Eingang: Frist „bis zum 31.12.2026“ nicht erkannt · unpassender Vorgang vorgeschlagen · Vertrag beim Ablegen nicht wählbar ·
  Mail mit einer Anweisung an einen Assistenten galt als „sicherer Vorschlag“.
- Korrespondenzzentrale: acht Schritte bis zum Schreibfenster. In Handybreite war „Erinnerung“ nicht auffindbar.
- Private Brain Pro: eine wieder eingelesene `.eml` mit `X-Unsent: 1` landet im Posteingang statt in den Entwürfen (Stufe M3a) ·
  Antwortentwurf ohne Zitat der ursprünglichen Mail.

## Nicht geprüft

- Alles am Gerät. Der Kern, die Türen, der Spiegel, das Lager: nichts gebaut.
- Kosten über die API: gerechnet aus der Preisliste, nicht gemessen.
- Private Brain Pro mit verbundenem Mailkonto (die Kopie hatte keines; ohne Anleitungsfilm gebaut, dessen Quelle war nicht erreichbar).
- Paket hin und zurück zwischen Klaus' APK und einer Kopie bei Claude; ob Entwürfe im Paket mitreisen.
- Anthropics Bedingungen für die Dauernutzung des Abos über einen Server (vor Tür 2 nachlesen).
- Eigene Konnektoren und Artefakt-Funktionen am Handy.

## Offen

- Fragen F1–F10 im Plan (zuerst F1 Gesundheit, F2 Vorgabe des Schalters, F9 Deckel je Tag, F10 Weg des Briefs an die Bausitzung).
- PR #272 (Entwurf, nur Doku). Die Prüfung `pruefung` scheiterte zweimal am Schritt „Vorhandenen Modell-Download …“ mit
  `HTTP 429` von Maven Central (auch auf `main`, nicht durch diesen PR). Abhilfe vorgeschlagen (Vorrat `work/model-deps` zwischenspeichern,
  längere Wartezeit), nicht gebaut – wartet auf Klaus' Wort.
- Ältere Briefe im Hauptordner sind nicht nach `docs/briefe-archiv/` verschoben und `CLAUDE.md` ist nicht gekürzt (parallele Sitzungen
  arbeiten an denselben Dateien; in einem Plan-PR nicht angefasst).
- Der Sitzungseintrag in KimHub fehlt (KimHub war in dieser Sitzung nur lesbar).

## Stundennachweis (gemessen)

| | UTC | Ortszeit |
|---|---|---|
| Sitzungsbeginn (erste Nachricht) | 11:13 | 12:13 |
| erster Commit | 12:05 | 13:05 |
| dieser Brief (Commit `bba3da9`) | 14:08 | 15:08 |

Spanne erste Nachricht bis zu diesem Brief: **2 h 55 min** (11:13 bis 14:08 UTC), davon vom ersten bis zum letzten Commit 2 h 03 min. Pausen sind nicht abgezogen. Alle Commits der Sitzung sind Doku (Zweig `ccr-14d13f41-hdn09d`).

## Startauftrag für die Bausitzung

```
Repo Meine-Familienakte. Lies CLAUDE.md, BRIEF_ABSCHLUSS_2026-12-01_PLAN-CLAUDE-ZUGANG.md und
docs/PLAN_2026-12-01_CLAUDE-ZUGANG.md. Entschieden (Klaus 01.12.2026): zuerst Tür 1 (eigener API-Schlüssel)
in der Android-App; die Vorschau docs/vorschau/sternchen-fenster-claude.html gilt („passt so“).
Baue K1: Kern im ✦-Fenster „Mit KI arbeiten“ › „Direkt mit Claude“ mit den Werkzeugen suchen,
unterlage_lesen, uebersicht; Schlüssel verschlüsselt auf dem Gerät; Schleuse (Prüfkern) und Maske vor
jedem Hinausgehen, Schalter „durch die Maske / offen“; Protokoll „Was hat Claude gesehen und getan“;
Kosten je Auftrag aus der Antwort der API. Schreiben nur als Vorschlag mit Bestätigen. Danach K2, K3
und V1 („Gibt es Post?“). Für die claude-API zuerst die Skill claude-api lesen.
Fragen F1–F3, F9, F10 mit Klaus klären. Keine Daten aus der Akte und kein Schlüssel in ein Repo.
Proben mit der Beispielfamilie; nichts ausgeben ohne Klaus' Wort.
```
