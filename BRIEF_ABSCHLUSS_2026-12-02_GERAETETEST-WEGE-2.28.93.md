# Abschluss 02.12.2026 – Gerätetest, schnelle Wege, Spracheingabe, Fassung 2.28.93

Sitzung vom 01.12.2026 abends bis 02.12.2026 mittags. Kein KimHub-Eintrag (Klaus: „Kein Eintrag im KimHub“).

## Stundennachweis (gemessen)

| | Zeit (UTC) |
|---|---|
| Beginn: Arbeitsbeginn am Zweig (Reflog `checkout … ccr-bd258e98-qxamn7`) | 01.12.2026 21:02 |
| Ende: letzter Commit dieser Sitzung (dieser Brief) | 02.12.2026, siehe Commit dieses Briefs |
| Spanne bis zum Nachweis-Commit 12:28 | **15 h 26 min** |

Gemessen ist der Zeitraum vom ersten Handgriff bis zum letzten Commit, über alle Repos dieser Sitzung (Familienakte, Private Akte,
Familienbüro, Private Brain Pro). Pausen sind nicht abgezogen; was vor dem ersten Handgriff lag, hinterlässt keine Spur und fehlt.

## Was getan ist

**Ausgegeben (Klaus' Wort):**
- **Familienakte 2.28.92** (PR #279, Nachweis `docs/VEROEFFENTLICHUNG-2.28.92.json`): Werkzeugliste für Claude, enge Maske, Bilder,
  Karten, Hilfe „Was kann die Familienakte?“.
- **Private Brain Pro 1.0.65** („An Familienakte senden“ für markierte Mails, auch in „Alle Postfächer“; Nachweis dort).
- **Familienakte 2.28.93** (PR #282, Quelle `ac84af2`, Nachweis `docs/VEROEFFENTLICHUNG-2.28.93.json`): Android (signiert, Update-Server),
  Windows (Update-Server), Marktplatz. Downloads ohne Anmeldung geladen, gleich SHA256SUMS:
  - APK: https://github.com/lausiklauskn-png/Meine-Familienakte/releases/download/android-v2.28.93/Familienakte-android-v2.28.93.apk
  - Windows: https://github.com/lausiklauskn-png/Meine-Familienakte/releases/download/windows-v2.28.93/Familienakte-Windows-2.28.93-x64-setup.exe

**Inhalt 2.28.93:**
- Gerätetest 02.12.: Wiederherstellung testen und Datentresor prüfen mit bleibendem Ergebnis, Sicherung in den gemerkten Ordner, Ordnername
  in Ortszeit, Notfallblatt, letzte drei Claude-Gespräche, „Neue Unterlage“ mit mehreren Dateien und Ordnern.
- Entwurf Wege 1–6: schnelle Wege unter dem blauen Feld, „Jetzt dran“ im blauen Feld (Karte „Zuletzt wichtig“ weg), Suche findet Orte
  zuerst („Krankenakten“, „Postfach“), Briefumschlag = Postfach (großes KI-Fenster über ✦), Tagebuch-Reiter an der Glocke, ✦ „Dorthin“.
- Spracheingabe aus dem Familienbüro (Pin `lib/sprache/HERKUNFT.json`, Familienbüro @ `5df95d1`): Android ohne Fenster, Pausen, Mikrofon
  wählbar (Bluetooth).
- Windows-Mikrofon (Klaus: SAPI schlecht, angeschlossene Mikrofone nicht angesprochen): der Weg heißt „Windows“, die Karte rät zu „Auf dem
  Gerät“ (Whisper mit gewähltem Mikrofon); das gewählte Mikrofon gilt jetzt in jedem Feld (`whisperKonstruktor` → `mikrofonVorschalten`).

**Sonst:**
- Anleitung für alle Apps: `docs/ANLEITUNG_2026-12-02_GLEICHSTAND-PRUEFEN.md` (Maske, Whisper-Sprachkern, Spracheingabe mit Prüfsummen).
- Private Akte: Plan `docs/PLAN_2026-12-02_KI-KERN-MIT-PIN.md` berichtigt (Zweig `ccr-6e2a80e9-szv3nf` dort, Commit `f501d4ec`):
  Sprachkern der Familienakte steht auf `43f935b`; Werkzeugliste/„ausgeschaltet“/Bilder sind hier schon gebaut, es fehlen nur
  `anbieter.ts` und die Trennung Kern/App-Teil. Familienbüro kann den gemeinsamen Kern nach Schritt 1 übernehmen (Werkzeugliste bleibt App-Teil).
- Seite „Was kann die App?“ als Vorlage in Private Akte und Familienbüro gelegt (Haken dort in eigener Sitzung prüfen).

## Proben

- 2.28.93 auf PR-Stand `70e29a2`: pruefung, android, windows, webview, transport, product (31, 35) grün.
- Neu: `geraetetest-0212` 16, `spracheingabe-android` 5, `windows-mikrofon` 6 (Gegenprobe 3 rot).
- Nachgezogen (vom eigenen Umbau überholt): `hilfe-alle` (Skizze ohne „Zuletzt wichtig“), `sicherung-einlesen`, `sicherung-warnung`
  (Vorab-Frage, Helfer `einlesenStarten`), `vollsicherung` (Titel der Ordnerwahl „wird gemerkt“).
- Release Android: erster Versuch scheiterte am Gradle-Download (classpath), zweiter grün.

## Offen

- **Alles am Gerät ungeprüft:** schnelle Wege, Orte-Suche, Postfach am Briefumschlag, Tagebuch-Reiter, „Dorthin“, Android-Diktat ohne Fenster
  mit Bluetooth, Windows: „Auf dem Gerät“ mit gewähltem Mikrofon (WebView2-Mikrofon-Erlaubnis ungeprüft).
- **SAPI mit Mikrofonwahl** (Vorlage Private Brain Pro `windows/src-tauri/src/speech.rs`) nicht übernommen – nur falls Klaus es will.
- **Private Brain im Rahmen der Akte** bekommt die neue Spracheingabe erst, wenn der Zweig `ccr-6e2a80e9-szv3nf` in Private Brain Pro
  (Commit `90552e1`) auf main ist; dann `node tools/pbmail-nachziehen.mjs` (AndroidDiktat ist in der Akte schon angemeldet).
- **Private Akte:** Klon `familienakte` trägt eine alte Maske (`lib/maske.ts` = `4d73cd4e…`) → nachziehen; Spracheingabe fehlt dort.
- **KI-Kern Schritt 1** (Plan in der Privaten Akte): `anbieter.ts` und Trennung Kern/App-Teil in `lib/claudekern/`.
- PR #283 (Nachweis 2.28.93 und dieser Brief) zusammenführen, sobald grün.

## Startauftrag für die nächste Sitzung

```
Repo Meine-Familienakte. Lies CLAUDE.md und BRIEF_ABSCHLUSS_2026-12-02_GERAETETEST-WEGE-2.28.93.md.
2.28.93 ist ausgegeben (nicht erneut auslösen; nächste freie Fassung 2.28.94).
1. Klaus' Gerätetest 2.28.93 aufnehmen (Tablet: schnelle Wege, Orte-Suche, Postfach am Briefumschlag, Diktat ohne Fenster mit
   Bluetooth; PC: Spracherkennung „Auf dem Gerät“ mit gewähltem Mikrofon). Befunde der Reihe nach beheben, Proben mit der
   Beispielfamilie, Claude gestellt (tests/ui/_claude.mjs).
2. Danach Schritt 1 des Plans KI-Kern (Private Akte docs/PLAN_2026-12-02_KI-KERN-MIT-PIN.md): anbieter.ts und Trennung Kern/App-Teil
   in lib/claudekern/, Proben run-claudekern-tests grün halten.
3. Ist der Spracheingabe-Zweig in Private Brain Pro auf main: node tools/pbmail-nachziehen.mjs, Proben postfach und check:herkunft.
Keine Daten aus der Akte und kein Schlüssel in ein Repo oder in den Chat. Nichts ausgeben ohne Klaus' Wort. Kein KimHub-Eintrag ohne Klaus.
```
