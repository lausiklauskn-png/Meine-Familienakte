# Übergabe: Umbau des Erklärvideos Familienakte

Von Sitzung V4 an V8 (01.01.2027). Klaus hat Ja gesagt: **die Familienakte „genauso wie die Private Akte“**.
Vorbild ist der fertige Film der Privaten Akte (Videoseite `private-akte-erklaervideo-entwurf`, Bauquellen im Depot
Private-Akte, Zweig `claude/erklaervideo-2027`, `docs/erklaervideo`, dort auch die README mit allen Messwerten).
Hier ist noch nichts umgebaut. Der Film auf der Videoseite (2.28.161, neue Musik) bleibt, bis der neue fertig ist.

## Was schon hier liegt

- `buehne.html`, `schnitt.mjs`, `stuecke.mjs`, `ton.mjs`, `zeiten.mjs`, `pruefen.mjs`, `server.mjs`: Byte für Byte wie bei der
  Privaten Akte. Sie können schon alles: `B.eroeffnung` (sieben Punkte einzeln, dann Übersicht), Schild mit Zeichen
  (`B.kapitelKarte('📥', …)`, `B.kapitel('📥', …)`), `?fahrt=0.9`, Güte je Fassung, Nachschärfen, Musik A/W/A, Schnitte.
- `vorlage-private-akte/*.txt`: Kopien von `aufnahme.mjs`, `drehbuch.mjs`, `film.mjs`, `modell-holen.mjs` der Privaten Akte,
  nur zum Abschreiben (Endung `.txt`, damit der Lint sie nicht prüft). Am Ende des Umbaus löschen.
- `aufnahme.mjs`, `drehbuch.mjs`, `film.mjs` hier sind noch der alte Stand.

## Was in `aufnahme.mjs` hier fehlt (aus der Vorlage holen)

1. `import * as FILM from './film.mjs'`, `FAHRT`, `FAHRT_MS`, in der Bühnen-Adresse `&fahrt=`, in `nah`/`fern` statt 1150.
2. `auslassen(tun, { vor, nach })` und `schnitte` in `zeiten.json`.
3. `S.sag` und die gestellte Spracherkennung (Vorab-Skript mit der Klasse `Erk`), `S.mitModell`.
4. Der `fetch`-Umschlag für das Sprachmodell und `starteServer(…, { '/modell/': MODELL })`.
   ⚠ Die Bedingung im Umschlag prüft den Pfad der App (`/app/`, nicht `/klone/`); hier an die Adresse der Familienakte anpassen.
5. Das Postfach (`postfach.mjs`, Route auf Private Brain) nur, wenn die Familienakte ein Postfach zeigen soll. Vorher klären.

In `film.mjs`: `FAHRT = 0.9`, `FAHRT_SPAREN = 0.4`, `CRF = { 1080: 24, 720: 22, 480: 23.5 }`, `SCHAERFEN = 0.4`,
`KARTE_RESERVE = 0.3`, `TON = { 480: '88k' }`, Musikplan neu (unten). `CRF_PLUS` kann dann weg.

## Plan des Films

Gedreht wird die **veröffentlichte Fassung** (am 01.01.2027 abends: 2.28.164; vorher `git fetch origin main` und den Zweig
auf main bringen). „Geräte verbinden“ mit QR-Code nur zeigen, wenn es in der Demo wirklich geht; sonst weglassen und nennen.

**Eröffnung** „Was kann die Familienakte?“: sieben Punkte einzeln (`[Zeichen, Wort, Zeile]`), je 2,4 s, dann alle sieben
5,6 s still. Keine Fassung, kein Kleintext auf den Karten. Vorschlag für den Wortlaut:

| Zeichen | Wort | Zeile |
| --- | --- | --- |
| 🏠 | Eine Akte | Für die ganze Familie |
| 👪 | Personen | Jede hat ihren Platz |
| 📥 | Ablegen | Die App liest den Brief und findet die Frist |
| 🔎 | Finden | Eine Suche für alles |
| 🧩 | Vorgänge | Was zusammengehört, bleibt zusammen |
| 🗓️ | Kalender | Termine für mehrere, mit Warnung |
| 🔒 | Sicher | Ohne Konto, ohne Cloud, verschlüsselt |

(📅 zeigt ein Datum im Bild und ✉️ ist blass: nicht nehmen. 🗓️ und 📬 gehen.)

**Kapitel.** Jedes mit eigenem Schild (Zeichen, Titel, eine Zeile), Beginn auf der Startseite (`heim` hinter dem Schild),
kein Satz, der nur mit dem Kapitel davor Sinn ergibt. Vorhandene Kennungen bleiben, neue kommen dazu:

| Kennung | Titel | App-Seite | Inhalt |
| --- | --- | --- | --- |
| `titel` | Titel | – | Titelkarte ohne Fassung |
| `ueberblick` | Überblick | – | Eröffnung |
| `familie` | Familie | Startseite | alles Wichtige, „Als Nächstes“, Lebensbereiche als Kacheln |
| `personen` | Personen | Familie & Personen | Platz je Person, Ella: Steckbrief, Unterlagen, Termine, Tagebuch |
| `ablegen` | Ablegen | Ablegen | Brief lesen, Vorschlag Bereich und Frist, Person, ablegen erst nach Ja |
| `suche` (neu) | Finden | Suche | eine Suche für alles, Treffer nach Art; wenn es in der Demo geht: Suche nach Bedeutung (Weg 2), Sprechen |
| `zusammenhang` | Vorgänge | Knopf Zusammenhang, Vorgang | was zusammengehört, was noch offen ist. Beginnt NICHT mehr mit der Suche |
| `lebensbereiche` | Lebensbereiche | Lebensbereiche | ein Bereich, Käufe und Garantien |
| `laeuft-noch` (neu) | Läuft noch | Läuft noch | offene Vorgänge, Akten zu Auto, Wohnung, Geräten |
| `kalender` | Kalender | Kalender | wem gehört das Handy, neuer Termin, für wen noch, Warnung, vorläufig, Fristen der Familie |
| `sicher` | Sicher | Backup | nur auf dem Gerät, Backup verschlüsselt, Notfallblatt. Endet dort |
| `co-pilot` (neu) | Co-Pilot | KI ✦ | nur mit Maske: „Was sieht die KI?“, „Wer ist wer?“. Erster Satz ohne „Und“ |
| `schluss` | Schluss | – | Schlusskarte |

`laeuft-noch` darf auch in `lebensbereiche` bleiben, wenn es dort als eigener, klar eingeleiteter Teil steht; dann die
Kennung weglassen. Das entscheidet, wer dreht. Im alten Film fehlt ein echtes Backup (die Demo sichert nicht): prüfen, ob
2.28.164 das in der Demo kann, sonst so sagen wie bisher.

## Bauen, proben, rechnen

```bash
npm ci
node docs/erklaervideo/beispiel-bauen.mjs
node docs/erklaervideo/aufnahme.mjs --bau --dev                # App bauen (dist/), alle Szenen schnell, Standbilder in _roh/dev/
node docs/erklaervideo/aufnahme.mjs --dev --nur=ablegen        # eine Szene proben; *-FEHLER.jpg ansehen
node docs/erklaervideo/aufnahme.mjs                            # ganze Aufnahme → _roh/quer/ (dauert so lang wie der Film)
MUSIK_ORDNER=<Ordner> node docs/erklaervideo/schnitt.mjs quer  # drei Fassungen, je rund 10 Minuten Rechenzeit
node docs/erklaervideo/pruefen.mjs quer --fassung=720 --alle=4 # Bögen und kapitel.jpg ansehen
npx eslint docs/erklaervideo                                   # muss ohne Meldung durchlaufen
```

Vorab zu holen:

- **Musik:** zwei Dateien `A.mp3` und `W.mp3` (erzeugt mit Higgsfield, von Klaus bezahlt). Sie liegen in keinem Depot und
  ihre Adressen stehen nirgends im Depot. Die Hauptsitzung (HS-VIDEO 2) gibt sie heraus. `schnitt.mjs --ohne-musik` geht ohne.
- **Sprachmodell** (nur für die Suche nach Bedeutung): `modell-holen.mjs` aus der Vorlage, 155 MB, Modell von
  family-projekt.de, Bibliothek aus dem npm-Paket. ⚠ Der Pfad zu den Pins (`meaning-models.json`) ist dort der Klon der
  Privaten Akte; hier liegt die Datei unter `public/native/`.

Musikplan rechnen (nach der Aufnahme, aus den Marken in `zeiten.json`): Schlussakkord von A auf die Marke `schluss`.
A-Einsatz = `schluss − (Akkord − Takt·2,3077)`, W endet zwei W-Schläge davor mit seinem letzten Schlag (185,885 s),
W beginnt an einer Taktlinie (20,885 + n·1,875 s). Beide Wechsel auf ein Kapitelschild legen (Marke −1 bis +2,5 s).
Das erste A muss vor 186,8 s enden. Mit zwei herausgenommenen Takten liegt der Akkord bei Takt 96, mit einem bei Takt 97.
Das fertige Beispiel steht in `vorlage-private-akte/film.mjs.txt`.

## Stolperstellen

- Der Screencast schickt nur Bilder, wenn sich etwas ändert. Ein Schnitt lässt die Bilder dazwischen weg.
- Die Bühne zeigt die App mit 960 × 600 × 1,333 (anders als die Private Akte). So lassen.
- Schild mit Zeichen: `kapitelAnfang` bekommt den Namen statt der Nummer (Vorlage), `KARTEN` mit `[Zeichen, Titel, Zeile, kurzer Name]`.
- AAC bei 80 kbit/s schwang an einem Schlag von W über 0 dBFS: `TON = { 480: '88k' }` und die Spitze mit `pruefen.mjs` ansehen.
- Nur den Ton tauschen: `schnitt.mjs quer --nur-ton`, das Bild bleibt Bit für Bit gleich (mit MD5 der Bildspur prüfen).
- Kapitel mit `--ersetzen --kapitel` im Video-Depot, alle drei Größen in einem PR, frisch von main; nur die Hauptsitzung merged.
  Solange die Längen der drei Fassungen verschieden sind, ist `tests/smoke.mjs` rot: erst nach der dritten prüfen.
- Vorschaubild auf der Videoseite mit `--vorschau-bei` auf die Übersicht legen (dort, wo alle sieben stehen).
- Pushes stoßen hier lange Prüfläufe an. Mit der Hauptsitzung absprechen.
- Keine echten Namen, Adressen, Dokumente. Nichts in der App ändern, nichts in der App verlinken.
