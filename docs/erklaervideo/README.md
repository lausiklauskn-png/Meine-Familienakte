# Erklärvideo Familienakte

Klaus (2027-01-01, über HS-VIDEO): *„ähnlich wie Private Brain … Privatakte und Familienakte einmal als Video gestaltet. Genau mit
derselben Art und Weise, mit dem Finger, mit dem Erklären … Und am Anfang die Sequenz, was kann dieses Tool? … Dass wenn ich auf
Stopp drücke, genügend Zeit habe zum Stopp drücken, dann kann ich sehen, was diese App kann.“*

**Stand: Entwurf, nicht freigegeben.** Gedreht mit der Familienakte **2.28.164** (die veröffentlichte Fassung, Stand `main`).
Zweite Fassung: auf Klaus' Wunsch umgebaut wie das Erklärvideo der Privaten Akte (`Private-Akte/docs/erklaervideo`).
Vorschaubild: [`vorschau.jpg`](vorschau.jpg) (die Übersicht, 640×360).

## Der Film

- **Eröffnung:** Titel, dann „Was kann die Familienakte?“: sieben Punkte einzeln und groß, danach alle sieben zusammen, still
  zum Anhalten. Kein Kleintext, keine Fassung auf den Karten.
- **Zehn Kapitel**, jedes für sich verständlich: eigenes Schild (Zeichen, Titel, eine Zeile), Beginn auf der Startseite, ruhiges
  Ende. Die App soll später auf jeder Seite nur das passende Kapitel zeigen; das ganze Video steht in der Hilfe.
- Die Hand tippt echte Knöpfe, ein Band unten sagt in einem Satz, was geschieht, wichtige Stellen kommen näher.

@@TABELLE@@

## Neu bauen

```bash
npm ci                                            # im Depot
node docs/erklaervideo/beispiel-bauen.mjs         # ein erfundener Brief → _roh/beispiel/
node docs/erklaervideo/aufnahme.mjs               # baut dist/, wenn es fehlt (--bau baut neu), und dreht → _roh/quer/
MUSIK_ORDNER=/pfad node docs/erklaervideo/schnitt.mjs quer   # Musik, Tipp-Geräusche, drei Fassungen, kapitel.json
node docs/erklaervideo/pruefen.mjs quer --fassung=720   # Standbilder alle 3 s, Kapitelbilder, Messwerte
```

`aufnahme.mjs --dev` fährt das Drehbuch schnell durch und legt nur Standbilder ab (`_roh/dev/`), `--nur=kalender,sicher` dreht
einzelne Szenen. `schnitt.mjs --nur-ton` lässt das Bild der vorhandenen Fassungen, wie es ist, und legt nur den Ton neu hinein
(so kam die neue Musik in den Film). Gebraucht werden Node, Playwright mit Chromium und ffmpeg (libx264, aac); `_roh/` und die
Musikstücke liegen nicht im Depot. In `_roh/quer/` bleiben die Spuren einzeln liegen: die Bilder mit ihren Zeiten, `klicks.wav`
(nur die Tipp-Geräusche), `musik.wav` (nur die Musik), `ton.wav` (beides, wie im Film).

| Datei | Aufgabe |
| --- | --- |
| `drehbuch.mjs` | die sieben Punkte der Eröffnung, die Kapitel, die Vorbereitung und alle Szenen |
| `aufnahme.mjs` | startet App und Bühne, stellt das Nötige, nimmt Bild für Bild mit Zeitstempel auf |
| `beispiel-bauen.mjs` | ein erfundener Brief (PDF), der im Film abgelegt wird |
| `film.mjs` | Kennung der Dateien, feste Kapitel-Kennungen, Güte je Fassung, Kamerafahrt, Plan der Musik |
| `buehne.html`, `zeiten.mjs`, `ton.mjs`, `stuecke.mjs`, `pruefen.mjs`, `server.mjs` | Byte für Byte wie beim Erklärvideo der Privaten Akte |
| `schnitt.mjs` | wie dort, mit einer Zeile mehr: `KENNUNGEN` in `film.mjs` hält die Kennung eines Kapitels fest, auch wenn sein kurzer Name anders heißt (`Finden` → `suche`, `Vorgänge` → `zusammenhang`) |
| `hand-*.png` | aus `Workflow-PDF-Pro/docs/erklaervideo`, unverändert |

Der Ordner besteht den Lint des Depots (`npx eslint docs/erklaervideo`).

## Was echt ist und was gestellt

Echt: die App selbst, die gebaute Web-Fassung aus `dist/`, wie sie veröffentlicht ist. Jeder Tipp ist ein echter Mausklick. Echt
sind auch das Lesen des Briefs, der Vorschlag mit Bereich und Frist, das Ablegen, die Suche, der Vorgang, der Kalender mit der
Warnung, das Backup mit Passwort, Notfallblatt und Prüfung und die Maske der KI. Im Browser zeigt die App „Basic“ im Kopf: so
heißt die Web-Fassung.

Gestellt oder vorbereitet:

- **Alle Daten sind erfunden.** Die Familie „Lindqvist-Arenberg“ ist die eingebaute Beispielfamilie der App (`?demo=1`). Dazu
  kommt ein erfundener Brief der „Stadtwerke Wolkenhain“ (`beispiel-bauen.mjs`).
- **Sprechen (Kapitel „Finden“):** der Test-Browser hat keine Spracherkennung. Was „gesprochen“ wird, gibt das Drehbuch vor; die
  Anzeige der App und die Suche sind echt. Nur in diesem Kapitel steht der Internetschalter der App auf „an“ (das Mikrofon des
  Browsers braucht ihn); hinaus geht nichts, jede fremde Adresse wird abgewiesen.
- **Kapitel „Sicher“ läuft ohne Demo**, weil die App in der Demo kein Backup anlegt: eine eigene kleine Akte mit demselben
  erfundenen Brief, vor dem Dreh über die Oberfläche angelegt (`VORHER`). Darum fehlt dort der rote Knopf „DEMO“. Der
  „USB-Stick“ ist ein Ordner im Browser; das Fenster des Systems zur Ordnerwahl ist nicht zu sehen. Das Passwort und der
  Notfallschlüssel im Bild gehören nur zu dieser Probe-Akte.
- **Die Uhr der App** steht auf dem 14.01.2027, 10:12 Uhr, damit Fristen und Wochentage stimmen.
- **Vor dem Dreh** wird ein Termin „Fußballtraining“ für Mattis am 21.01.2027 angelegt. Darum warnt der Kalender im Film.
- **Dateiwahl und Auswahlfelder** ohne die Fenster des Systems, weil die Aufnahme sie nicht zeigen kann.
- **Herausgeschnitten:** das Neuladen der App hinter den Schildern „Sicher“ und „Co-Pilot“.

Im Fenster der KI stehen die Namen der KI-Anbieter, wie die App sie zeigt (Claude, ChatGPT, Gemini).

Nicht gezeigt: **Geräte verbinden mit QR-Code** (2.28.164: in der Demo abgeschaltet, braucht einen Freischaltcode, einen Server und
ein zweites Gerät), **Suche nach Bedeutung** (die App schaltet sie in der Demo ab), Pro-Tresor, Android-Teile, Kalender
verbinden, Post, Geld, Organizer, Workflow PDF.

@@REST@@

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
