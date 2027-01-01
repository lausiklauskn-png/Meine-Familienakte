# Erklärvideo Familienakte

Klaus (2027-01-01, über HS-VIDEO): *„ähnlich wie Private Brain … Privatakte und Familienakte einmal als Video gestaltet. Genau mit
derselben Art und Weise, mit dem Finger, mit dem Erklären … Und am Anfang die Sequenz, was kann dieses Tool? … Dass wenn ich auf
Stopp drücke, genügend Zeit habe zum Stopp drücken, dann kann ich sehen, was diese App kann.“*

**Stand: Entwurf, nicht freigegeben.** Gedreht mit der Familienakte **2.28.161** (die veröffentlichte Fassung, Stand `main`).
Aufbau und Werkzeuge wie beim Erklärvideo der Privaten Akte (`Private-Akte/docs/erklaervideo`), Vorbild
`Workflow-PDF-Pro/docs/erklaervideo` und `Privat-Brain-Pro/docs/handbuchvideo` (Sitzung V2).

## Der Film

- **Anfang:** Titel, dann die Tafel „Was kann die Familienakte?“ mit sieben Punkten. Die Punkte kommen einzeln, danach steht
  die Tafel 9,4 s ganz still (zum Anhalten und Lesen).
- **Die sieben Punkte sind die Kapitel:** 1 Eine Akte für die ganze Familie · 2 Jede Person hat ihren Platz ·
  3 Ablegen und Einordnen · 4 Alles im Zusammenhang · 5 Lebensbereiche · 6 Familienkalender · 7 Sicher auf deinem Gerät.
- Jedes Kapitel beginnt mit einer Karte (Nummer, Titel, eine Zeile). Danach die echte App auf der Bühne: die Hand tippt echte
  Knöpfe, unten steht in einem Satz, was geschieht, links das Kapitel. An 13 Stellen fährt das Bild heran, damit die
  Schrift auch klein lesbar bleibt.
- **Länge 5:07**, 1920×1080, 30 Bilder/s, 37 Tipps. Die Fassung steht im Bild (Titel, Tafel, Kopf der App).
- **Was sie von der Privaten Akte unterscheidet, steht im Mittelpunkt:** mehrere Personen mit je eigenem Platz, Vorgänge, die
  Briefe, Termine und Geräte zusammenhalten, Lebensbereiche, ein Kalender für die Familie mit Warnung bei Überschneidung,
  Fristen nach Person gefiltert.

| Fassung | Datei | Größe | Bild | Ton |
| --- | --- | --- | --- | --- |
| 1080p | `familienakte-erklaervideo-1080p.mp4` | 20,5 MB | 1920×1080, Level 4.0, 408 kbit/s | AAC 117 kbit/s |
| 720p | `familienakte-erklaervideo-720p.mp4` | 13,8 MB | 1280×720, Level 3.1, 253 kbit/s | AAC 97 kbit/s |
| 480p | `familienakte-erklaervideo-480p.mp4` | 9,2 MB | 854×480, Level 3.1, 150 kbit/s | AAC 81 kbit/s |

Zusammen 43,4 MB. Auf der Videoseite (Depot `family-projekt.de-video`) liegen sie als `familienakte-erklaervideo-entwurf`
(720p), `…-entwurf-1080p` und `…-entwurf-480p`.

Alle: H.264 High, yuv420p, `+faststart`, AAC 48 kHz Stereo, Farben BT.709.

**Kapitel:** [`kapitel.json`](kapitel.json), im Format der Videoseite (`tools/video-aufnehmen.mjs --kapitel`): je Kapitel
`{ id, t, titel }`. Zehn Einträge: Titel · Überblick (die Tafel) · die sieben Kapitel · Schluss. `t` ist die Sekunde, in der
das Schild des Kapitels ganz dasteht; an jeder dieser Stellen liegt ein Schlüsselbild. Die Kennungen (`ueberblick`, `familie`,
`personen`, `ablegen`, `zusammenhang`, `lebensbereiche`, `kalender`, `sicher` …) bleiben bei einem Neuschnitt gleich, damit
Sprungadressen weiter stimmen.

## Neu bauen

```bash
npm ci                                            # im Depot
node docs/erklaervideo/beispiel-bauen.mjs         # ein erfundener Brief → _roh/beispiel/
node docs/erklaervideo/aufnahme.mjs               # baut dist/, wenn es fehlt (--bau baut neu), und dreht → _roh/quer/
node docs/erklaervideo/schnitt.mjs quer           # Musik, Tipp-Geräusche, drei Fassungen, kapitel.json
node docs/erklaervideo/pruefen.mjs quer --fassung=720   # Standbilder alle 3 s, Kapitelbilder, Messwerte
```

`aufnahme.mjs --dev` fährt das Drehbuch schnell durch und legt nur Standbilder ab (`_roh/dev/`), `--nur=kalender,sicher` dreht
einzelne Szenen. Gebraucht werden Node, Playwright mit Chromium und ffmpeg (libx264, aac); `_roh/` liegt nicht im Depot.

| Datei | Aufgabe |
| --- | --- |
| `drehbuch.mjs` | die Punkte der Tafel, die Vorbereitung und alle Szenen |
| `aufnahme.mjs` | startet App und Bühne, stellt das Nötige, nimmt Bild für Bild mit Zeitstempel auf |
| `beispiel-bauen.mjs` | ein erfundener Brief (PDF), der im Film abgelegt wird |
| `film.mjs` | Kennung der Dateien und Tonart der Musik |
| `buehne.html`, `zeiten.mjs`, `ton.mjs`, `musik.mjs`, `schnitt.mjs`, `pruefen.mjs` | dieselben Dateien wie beim Erklärvideo der Privaten Akte, Byte für Byte |
| `server.mjs`, `hand-*.png` | aus `Workflow-PDF-Pro/docs/erklaervideo` (Server leicht angepasst, Hand unverändert) |

Der Ordner besteht den Lint des Depots (`npx eslint docs/erklaervideo`). Nach dem Dreh sind dafür im Drehbuch nur ungenutzte
Namen entfernt worden; es läuft unverändert durch (`--dev`, alle Szenen, 37 Tipps).

## Was echt ist und was gestellt

Echt: die App selbst – die gebaute Web-Fassung aus `dist/`, wie sie veröffentlicht ist, im **Demo-Modus** der App (`?demo=1`).
Jeder Tipp ist ein echter Mausklick. Echt sind auch das Lesen des Briefs, der Vorschlag mit Bereich und Frist, das Ablegen, die
Suche, der Vorgang, die Lebensbereiche, der Kalender mit der Warnung und die Maske der KI.

Im Browser zeigt die App „Basic“ im Kopf: so heißt die Web-Fassung. „Pro“ steht nur in der Android- und der Windows-App.

Gestellt oder vorbereitet:

- **Alle Daten sind erfunden.** Die Familie „Lindqvist-Arenberg“ (Pustelblumenweg 7, 00917 Wolkenhain an der Fabel) ist die
  eingebaute Beispielfamilie der App. Dazu kommt ein erfundener Brief der „Stadtwerke Wolkenhain“ (`beispiel-bauen.mjs`).
- **Die Uhr der App** steht auf dem 14.01.2027, 10:12 Uhr, damit Fristen und Wochentage im Film stimmen.
- **Vor dem Dreh** (`VORHER` im Drehbuch) wird über die Oberfläche der App ein Termin angelegt: „Fußballtraining“ für Mattis am
  21.01.2027. Darum warnt der Kalender im Film. Der Merker „Wem gehört dieses Handy?“ wird danach gelöscht, damit die Frage im
  Film frisch kommt.
- **Dateiwahl:** die Datei kommt ohne das Fenster des Systems. Auswahlfelder werden ohne das Aufklappfenster des Systems
  gesetzt (`waehle` in `aufnahme.mjs`), weil die Aufnahme es nicht zeigen kann.
- Der Service Worker ist aus. Nichts geht ins Netz: jede fremde Adresse wird abgewiesen.
- Eine Ordnerwahl für ein Backup ist vorbereitet („USB-Stick“, ein Ordner im Browser), wird im Film aber nicht benutzt.

**Kein Backup im Film:** im Demo-Modus legt die App kein Backup an. Sie sagt es selbst: „In der Demo bleibt die Ablage im
getrennten lokalen Demobestand.“ Der Film zeigt darum nur das Fenster „Wie soll gesichert werden?“ (verschlüsselt mit Passwort,
dazu das Notfallblatt) und schließt es wieder.

Nicht gezeigt, weil es hier nicht echt ginge oder zu einer anderen App gehört: Pro-Tresor, Android-Teile, Abgleich über den
Server, Kalender verbinden (Google, Microsoft), Post, Geld, Organizer, Workflow PDF, Sprechen, Suche nach Bedeutung.

## Musik

Eigene Musik aus Code (`musik.mjs`), dieselbe Machart wie bei der Privaten Akte, hier in D-Dur (zwei Halbtöne höher, damit
jede App etwas anders klingt): gezupfte Saiten, Holz- und Glockenstäbe, Fläche, Bass, leise Trommel und Rassel. Auf den Film
geschnitten: zu jedem Punkt der Tafel ein Glockenton, jedes Kapitel beginnt auf einem Taktanfang, zum Schluss klingt ein Akkord
aus. Keine fremden Aufnahmen, keine fremden Rechte. Lautheit −18,6 LUFS, Spitze höchstens −1,1 dBFS.

⚠ **Die Musik ist nur gemessen, nicht angehört.** Ob sie gefällt, muss Klaus hören.

## Größen

Auf der Videoseite ist wenig Platz: beide Erklärvideos (Private Akte und Familienakte) zusammen höchstens 90 MB. Die Oberfläche
der Familienakte ist kleinteiliger und braucht bei gleicher Güte mehr Daten. Darum rechnet dieser Film eine halbe Stufe
sparsamer (`CRF_PLUS = 0.5` in `film.mjs`: crf 24,5 · 24 · 24,5). Wie bei der Privaten Akte bekommt eine Kamerafahrt (1,1 s,
jedes Bild ganz neu) nur die halbe Datenrate (`FAHRT_SPAREN`, x264-Zonen aus den Marken `zoom:…`).

## Geprüft und nicht geprüft

Geprüft am fertigen Film (`pruefen.mjs`, Standbilder alle 3 s angesehen): Länge und Format jeder Fassung (H.264 High, Level, yuv420p,
30 Bilder/s) · keine schwarzen Bilder · kein stiller Ton, Ton bis zum Ende · Lautheit −18,6 LUFS, Spitze höchstens −1,1 dBFS ·
die Tafel steht 9,4 s still · jede der zehn Kapitelsekunden landet auf dem fertigen Schild und auf einem Schlüsselbild ·
die Hand trifft die Knöpfe · die Oberfläche ist 2.28.161 · in 480p sind Tafel, Karten, Erklärband und die herangezoomten
Stellen gut lesbar; die kleinste Schrift der App in der Gesamtansicht ist in 480p nicht mehr lesbar (dafür die Zoom-Stellen).

Nicht geprüft: auf einem echten Tablet oder Handy angesehen · die Musik angehört · die installierte Android- oder Windows-App
(gedreht ist die Web-Fassung im Browser).

## Beim Drehen gefunden

- Nichts, was wie ein Fehler der App aussah.
- Der erfundene Brief wurde richtig gelesen: Bereich „Energie & Versorgung“ erkannt, die Frist 29.01.2027 vorgeschlagen und
  nach dem Anhaken mit dem Dokument verknüpft angelegt.
- Die Warnung im Kalender kam wie beschrieben: „Mattis hat da schon „Fußballtraining“ (18:30).“
- **Vertauschte Bilder:** diese Aufnahme lief mit 60 Bildern je Sekunde, und 19 von 6 959 Bildern kamen in vertauschter
  Reihenfolge an. Der erste Schnitt nahm sie der Reihe nach: der Film lief an jeder solchen Stelle etwas nach, am Ende 0,4 s,
  und die Kapitelsprünge landeten mitten im Übergang. Jetzt ordnet `zeiten.mjs` die Bilder nach ihrer Zeit. Am Film
  nachgesehen: alle zehn Kapitelstellen zeigen das fertige Schild.
- Bei 60 Bildern je Sekunde endet der Übergang zur Kapitelkarte ein, zwei Bilder später als gerechnet. Mit 0,1 s Reserve
  blieb an zwei Kapitelstellen ein schmaler Streifen am Rand. Dieser Film rechnet darum mit 0,2 s (`KARTE_RESERVE`).
- Die Schlusskarte steht ganz still; dann schickt der Screencast kein Bild mehr. Bei dieser Aufnahme ist das Ende darum
  nachgetragen (`ende` in `zeiten.json`: Schlussmarke plus 5,9 s, so lange steht die Karte im Drehbuch). `aufnahme.mjs` hält das
  Ende jetzt selbst fest.
