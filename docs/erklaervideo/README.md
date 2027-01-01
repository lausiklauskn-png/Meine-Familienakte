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

| Beginn | Kennung | Titel | App-Seite |
| --- | --- | --- | --- |
| 0:00.0 (0 s) | `titel` | Titel | – |
| 0:03.7 (3.7 s) | `ueberblick` | Überblick | – |
| 0:34.7 (34.7 s) | `familie` | Familie | Startseite |
| 0:59.6 (59.6 s) | `personen` | Personen | Familie & Personen |
| 1:30.8 (90.8 s) | `ablegen` | Ablegen | Ablegen, Eingang |
| 2:13.5 (133.5 s) | `suche` | Finden | Suche |
| 2:55.1 (175.1 s) | `zusammenhang` | Vorgänge | Vorgang (ein offener Vorgang) |
| 3:30.7 (210.7 s) | `lebensbereiche` | Lebensbereiche | Lebensbereiche |
| 3:58.7 (238.7 s) | `laeuft-noch` | Läuft noch | Läuft noch |
| 4:35.5 (275.5 s) | `kalender` | Kalender | Kalender & Fristen |
| 5:34.0 (334 s) | `sicher` | Sicher | Tresor & Backup |
| 6:17.6 (377.6 s) | `co-pilot` | Co-Pilot | Mit KI arbeiten (✦) |
| 6:55.2 (415.2 s) | `schluss` | Schluss | – |

Die Liste steht in [`kapitel.json`](kapitel.json), im Format der Videoseite. `t` ist die Sekunde, in der das Schild ganz dasteht; dort
liegt ein Schlüsselbild. Die Kennungen bleiben bei einem Neuschnitt gleich. Neu sind `suche`, `laeuft-noch` und `co-pilot`.

**Länge 7:01**, 30 Bilder/s, 53 Tipps.

| Fassung | Größe | Bild | Ton |
| --- | --- | --- | --- |
| 1080p | 27,5 MB | 1920×1080, Level 4.0, 401 kbit/s | AAC 114 kbit/s |
| 720p (Hauptfassung) | 22,2 MB | 1280×720, Level 3.1, 316 kbit/s | AAC 97 kbit/s |
| 480p | 14,1 MB | 854×480, Level 3.1, 171 kbit/s | AAC 89 kbit/s |

Zusammen 63,8 MB (Grenze 65). H.264 High, yuv420p, `+faststart`, BT.709. Auf der Videoseite: `familienakte-erklaervideo-entwurf`
(720p), `…-entwurf-1080p`, `…-entwurf-480p`.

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

## Musik

Zwei fertige Stücke: **A** (ruhig, 104 Schläge/min) und **W** (schneller, 128 Schläge/min), mit Higgsfield erzeugt, von Klaus
bezahlt und freigegeben. **Die Dateien und ihre Adressen liegen in keinem Depot.** `MUSIK_ORDNER=…` nennt den Ordner mit `A.mp3` und `W.mp3`.

| Teil | im Film | Wechsel |
| --- | --- | --- |
| A von vorn | 0:00 bis 2:14 | blendet über den letzten Takt aus |
| W ab 45,26 s (Taktlinie) | 2:14,2 bis 4:35 | setzt auf dem Schild „Finden“ ein, endet von selbst |
| A ab Takt 36 | 4:35,8 bis Ende | kehrt auf dem Schild „Kalender“ zurück; der Schlussakkord fällt auf die Schlusskarte |

Nie liegen zwei Stücke laut übereinander (A setzt zwei Schläge nach dem letzten Schlag von W ein, W klingt dann aus). Aus A sind zwei
Takte Pause herausgenommen. Gemessen: −17,3 bis −17,4 LUFS, Spitze höchstens −2,2 dBFS, keine stille Stelle.

## Geprüft und nicht geprüft

Geprüft am fertigen Film: Länge und Format jeder Fassung · keine schwarzen Bilder, keine Tonlöcher (alle drei) · die Übersicht steht 8 s
still · alle 13 Kapitelstellen zeigen das fertige Schild · Standbilder alle 4 s der 720p-Fassung angesehen.

Nicht geprüft: auf einem echten Tablet oder Handy angesehen · die Mischung angehört · die installierte Android- oder Windows-App.

## Beim Drehen gefunden

- **Backup gleich nach dem Start:** einmal stand nach der ersten Sicherung „Seit der letzten Sicherung hat sich etwas geändert“,
  obwohl niemand etwas geändert hatte. Vermutlich schrieb die App nach dem Start noch selbst etwas in die Akte. Mit 9 s
  Wartezeit vor dem Kapitel (herausgeschnitten) kam es in vier Läufen nicht wieder.
- **Notfallblatt:** das Häkchen „Ich habe das Notfallblatt gedruckt …“ steht weit links vom Text, dazwischen ist viel Leerraum.
- **Akte zu einem Ding:** unter „Dazu gehört“ beim Auto stehen auch Unterlagen ohne Bezug zum Auto (Beleg der Brille, Stromabrechnung),
  vermutlich über dieselbe Person verknüpft.
- Der Screencast liefert Bilder manchmal vertauscht; `zeiten.mjs` ordnet sie nach ihrer Zeit. Steht ein Bild still, kommt kein neues;
  `aufnahme.mjs` hält darum das echte Ende fest.
