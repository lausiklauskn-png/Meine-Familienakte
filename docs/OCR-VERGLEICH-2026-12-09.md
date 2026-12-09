# Texterkennung (OCR) und Stapeltrennung: Vergleich, 09.12.2026

Auftrag von Klaus über die Hauptsitzung: Epson erkennt Scans „fast zu 100 %“. Können wir eine ähnliche Qualität erreichen, auf dem Gerät und
ohne Internet? Nachfrage am selben Tag: Ein ganzer Stapel geht als eine PDF hinein, wird erst gelesen und dann in einzelne Unterlagen getrennt.
Stimmt diese Reihenfolge? Folgeauftrag (Klaus: „Ja, beide messen lassen“): PaddleOCR und Google ML Kit mit demselben Messstand messen, dazu die Zeit für 100 Seiten.
Messstand: `tools/ocr-vergleich/` (Anleitung `LIESMICH.md`). Gemessen wurde nur mit erfundenen Unterlagen. An den Apps ist nichts geändert.

## Kurz gesagt

1. **Epson** liest auf dem PC (ScanSmart, „Durchsuchbares PDF“) mit einer **eingekauften Texterkennung von Kofax**, der früheren OmniPage-Linie.
   Ältere Epson-Pakete enthielten ABBYY FineReader Sprint. Beides ist gekauft und lässt sich nicht in unsere Apps einbauen.
   **Smart Panel auf dem Handy** speichert laut Epson nur JPEG, PNG oder PDF ohne Textschicht. Der Scanner allein kann ebenfalls kein durchsuchbares PDF.
2. Der einfachste Weg zu Epson-Qualität: **am PC mit ScanSmart „Durchsuchbares PDF“ scannen.** Die Familienakte nimmt dann Epsons Text
   und liest nur Seiten ohne Text selbst (`dokumentTextLesen` → `pdfText`: Textschicht zuerst, Texterkennung erst unter 20 Zeichen).
3. **Gemessener Sieger: PaddleOCR (mobil) mit vorherigem Putzen der Seite.** Es macht 1,4 % falsche Zeichen statt 9,8 % heute
   und findet 74 von 74 Feldern statt 72. Auch der blasse Kassenbon wird lesbar (8–11 % statt 40 %). Pro Seite ist es so schnell wie Tesseract (≈3 s, ein Rechenkern).
   Die Modelle sind 12,6 MB groß, die Lizenz ist Apache-2.0, nichts geht ins Internet. Es läuft in Web, Android und Windows (onnxruntime).
   **ML Kit** (Google) liegt nach dem Putzen bei 2,3 % und findet 72 von 74 Feldern. Es läuft aber nur unter Android, ist nicht offen und
   **schickt Nutzungsdaten an Google**. Abschalten lässt sich das offiziell nicht. Deshalb ist ML Kit nicht empfohlen.
4. **Unser Tesseract wird mit einem besseren Modell nicht besser.** „best“ bringt nichts, und die Fließkomma-Fassung läuft in tesseract.js gar nicht
   (Abbruch in allen vier WASM-Kernen). Auch mehr Auflösung macht es schlechter: 300 dpi ist schlechter als heute, 400 dpi noch schlechter.
   Etwas besser wird es mit einer **Vorverarbeitung**: Farbmuster entfernen, Papier ausgleichen, gerade ziehen. Die Seitengröße von heute (1800 px Breite) bleibt.
5. **Stapel: ja, die Reihenfolge stimmt:** erst alles als eine PDF, dann jede Seite lesen, dann trennen. Getrennt wird am Text
   („Seite 2 von 2“, gleiche Nummer, neuer Briefkopf). Leere Rückseiten werden vorher an der Tinte erkannt und gar nicht gelesen.
   Im Test: **8 von 8 Unterlagen richtig getrennt** mit Tesseract und mit PaddleOCR, ohne Text nur 4 von 8.
6. Umbauen an **einer Stelle**: ein gemeinsamer Lesekern in Workflow PDF (dort liegt Tesseract schon). Die Familienakte, BookLedgerPro
   und der Datei-Organizer ziehen ihn byte-gleich nach, wie das Tresor-Paket.

## Gesamttabelle (alle gemessenen Wege)

Dieselben 16 erfundenen Scanseiten und 74 Felder wie unten unter „Messung“.
- **Zeit/Seite:** ein Rechenkern, 100 Seiten nacheinander auf dem Server (`stapel-zeit.mjs`).
  Bei ML Kit ist es ein Android-Emulator in GitHub Actions (x86, ohne Grafikbeschleunigung), kein Handy. Ein echtes Handy ist nicht gemessen.
- **Putzen:** Farbmuster entfernen, Papier ausgleichen, gerade ziehen (`ocr-kern.mjs`).

| Verfahren | Fehlerrate Ø (mittel / stark) | Wortfehler | Feldtreffer | Kassenbon | Zeit/Seite | 100 Seiten | Größe | Lizenz | Datenabfluss | läuft wo |
|---|---|---|---|---|---|---|---|---|---|---|
| Tesseract heute (fast deu, 1800 px) | 9,8 % (6,6 / 13,0) | 11,7 % | 72/74 | 40–44 % | 3,0 s | 5 min | 1,5 MB + 3,9 MB Kern | Apache-2.0 | keiner | Web, Android, Windows (heute in den Apps) |
| Tesseract + Putzen | 8,9 % (6,6 / 11,3) | 10,8 % | 72/74 | 36–43 % | 2,4 s | 4 min | wie oben | Apache-2.0 | keiner | Web, Android, Windows |
| PaddleOCR mobil | 4,6 % (2,4 / 6,8) | **2,9 %** | **74/74** | 7–8 % | 2,7 s | 4,5 min | 12,6 MB + onnxruntime | Apache-2.0 | keiner | Web (onnxruntime-web), Android, Windows |
| **PaddleOCR mobil + Putzen** | **1,4 % (1,1 / 1,6)** | 3,5 % | **74/74** | 8–11 % | 3,1 s | 5 min | 12,6 MB + onnxruntime | Apache-2.0 | keiner | Web, Android, Windows |
| PaddleOCR server + Putzen | 1,3 % (1,0 / 1,5) | 2,7 % | 74/74 | 7–10 % | ≈ 33 s | ≈ 55 min (hochgerechnet) | 95,9 MB | Apache-2.0 | keiner | zu groß und zu langsam fürs Handy |
| ML Kit v2 Latin (gebündelt) | 6,8 % (4,8 / 8,9) | 8,7 % | 72/74 | 9–10 % | 6,7 s (Emulator) | 11,4 min (Emulator) | ≈ 4 MB je Schrift (Google) | ML Kit Terms, nicht offen | **Nutzungsdaten an Google** | nur Android |
| ML Kit + Putzen | 2,3 % (2,3 / 2,4) | 9,5 % | 72/74 | 10–11 % | 6,5 s (Emulator) | – | wie oben | wie oben | wie oben | nur Android |

- PaddleOCR besteht aus drei Teilen:
  - Zeilenfinder PP-OCRv4 mobil (4,7 MB, aus dem Paket `rapidocr_onnxruntime` 1.4.4)
  - Lese-Netz `latin_PP-OCRv5_mobile_rec` (7,9 MB, ONNX-Umwandlung `huggingface.co/monkt/paddleocr-onnx`, kennt ä ö ü ß € §)
  - die Rechnung dazwischen ohne OpenCV in reinem JS (`paddle.mjs`)
- Gemessen ist PaddleOCR mit onnxruntime-node. **Im Browser und am Handy (onnxruntime-web, WASM) ist es nicht gemessen.** Dort ist es vermutlich langsamer.
  Das Laufzeitpaket von onnxruntime-web ist ≈ 15 MB groß (3,8 MB gepackt).
- Den Wortfehler nach dem Putzen treiben vor allem Satzzeichen und zusammengezogene Wörter. Bei ML Kit liegt er höher als bei PaddleOCR, obwohl die Zeichen-Fehlerrate niedrig ist:
  ML Kit trennt Wörter öfter anders.
- Verpasste Felder:
  - Tesseract: beide Male die IBAN im unscharfen Bußgeldbescheid
  - ML Kit: die Kontoauszug-Nummer, einmal den Betrag in der Police (ohne Putzen) bzw. einmal die IBAN der Krankenkasse (mit Putzen)
  - PaddleOCR: keines

**ML Kit: welche Daten an Google gehen** (Quellen: developers.google.com/ml-kit/android-data-disclosure und /ml-kit/terms, nur über Suchauszüge gelesen;
Drittquellen github.com/juliansteenbakker/mobile_scanner/issues/553, github.com/nverkhachoyan/tuck/issues/159):
- **Was:** Geräteangaben (Hersteller, Modell, Android-Fassung), App-Angaben (Paketname, Fassung), Leistungswerte (z. B. Rechenzeit) und
  API-Einstellungen (z. B. Bildformat und -größe), „für Diagnose und Nutzungsanalyse“. Die Bilder und der erkannte Text bleiben laut Google auf dem Gerät.
- **Wie oft und wohin:** laut einer Drittquelle etwa alle 15 Minuten an `firebaselogging.googleapis.com` (Google-Bibliothek „datatransport“).
- **Abschalten:** offiziell nicht. Inoffiziell lässt es sich über Eingriffe ins Manifest unterdrücken; das muss bei jedem Update neu geprüft werden.
  Wer die App verteilt, muss die Nutzer laut den Bedingungen darüber informieren.

## Was die Apps heute tun

| Stelle | Modell | Seitengröße | Sonst |
|---|---|---|---|
| Familienakte `app/wfpdf-kern.ts` `ocrZeilen` + `app/ki-auftrag-dialog.tsx` `dokumentTextOcr` | tessdata_fast `deu` (1,5 MB, geprüft: byte-gleich mit tessdata_fast) | PDF-Seite auf **1800 px Breite** (A4 ≈ 218 dpi) | nur LSTM (OEM 1), PSM 3, Zeilen unter 30 % Sicherheit fallen weg, **nur die ersten 5 Seiten** (`OCR_SEITEN`) |
| Workflow PDF `scanner.js` (Kamera-Scan) | `deu` (Sprache wählbar) | 200 dpi, Knopf „Genauer erkennen (300 dpi)“ | wie oben |
| Workflow PDF `pruefer-anhang.js` (Prüfkern) | `deu+eng+rus` | lange Kante höchstens 3000 px | Zeilen unter 60 % fallen weg, höchstens 10 Seiten |
| Textschicht | Familienakte nimmt eine vorhandene Textschicht zuerst (`dokumentTextLesen`), Prüfkern ebenso | | BookLedgerPro `scanPdf.js` und Datei-Organizer: hier nicht prüfbar (andere Repos) |

Stapel heute (`docs/STAPEL.md`): Ein PDF vom Scanner geht **unverändert als eine Unterlage** durch. Eine automatische Trennung gibt es in keiner
der Apps. Workflow PDF teilt nur nach Seitenzahl für die Übersetzung.

## Messung

16 Seiten: 8 erfundene Unterlagen in den Stufen „mittel“ und „stark“, jeweils als 300-dpi-JPEG in einer Bild-PDF, wie sie Smart Panel liefert.
Die Unterlagen: ein Steuerbescheid auf grauem Papier, eine Rechnung mit Tabelle (8 pt), Farbband und Wasserzeichen, eine Krankenkasse mit grünem Sicherheitsmuster,
ein blasser Thermo-Kassenbon, eine Mahnung auf gelbem Papier mit rotem „KOPIE“, eine Police mit 7-pt-Kleingedrucktem auf Punktraster,
ein Bußgeldbescheid unscharf in Graustufen und ein Kontoauszug mit Farbstreifen.
Jede Seite hat 0,5–2° Schräglage, Rauschen, Staub und JPEG-Kompression („stark“: mehr von allem, JPEG 70 %).

- **Fehlerrate (CER):** falsche Zeichen ÷ alle Zeichen. Sie hängt auch an der Lesereihenfolge, etwa bei Spalten.
  **Wortfehler:** Anteil der Wörter, die fehlen, Reihenfolge egal.
- **Feldtreffer:** Datum, Betrag, Aktenzeichen, IBAN und Frist stehen wörtlich im erkannten Text (74 Felder).
- **Zeit:** auf dem Server, 4 Seiten gleichzeitig auf 4 Kernen. Die Werte taugen nur zum Vergleich untereinander, am Handy dauert es länger (nicht gemessen).
- Gleiche Fassung wie in den Apps: tesseract.js 7.0.0, nur LSTM.

| Verfahren | Fehlerrate Ø (mittel / stark) | Wortfehler | Feldtreffer | Zeit/Seite | Modellgröße | Aufwand | Lizenz |
|---|---|---|---|---|---|---|---|
| **A Heute:** fast deu, 1800 px | 9,8 % (6,6 / 13,0) | 11,7 % | 72/74 | 5,5 s | 1,5 MB | – | Apache-2.0 |
| **L Heute + Vorverarbeitung** (Farbe, Papier, gerade) | **8,9 % (6,6 / 11,3)** | **10,8 %** | **72/74** | **4,4 s** | 1,5 MB | klein | Apache-2.0 |
| F fast + Vorverarbeitung, 300 dpi | 10,5 % (6,6 / 14,5) | 13,2 % | 71/74 | 8,5 s | 1,5 MB | klein | Apache-2.0 |
| B fast, volle 300 dpi | 13,8 % (11,0 / 16,6) | 14,7 % | 69/74 | 7,4 s | 1,5 MB | – | Apache-2.0 |
| C best-int deu, 300 dpi | 14,6 % (12,1 / 17,1) | 15,5 % | 70/74 | 7,8 s | 2,1 MB | klein | Apache-2.0 |
| D best-int deu+eng, 300 dpi | 14,4 % (11,6 / 17,2) | 14,3 % | 72/74 | 8,7 s | 7,3 MB | klein | Apache-2.0 |
| E tessdata (best ganzzahlig + alt) deu | 14,6 % (12,1 / 17,1) | 15,5 % | 70/74 | 9,4 s | 15,4 MB | klein | Apache-2.0 |
| G best-int + Vorverarbeitung, 300 dpi | 10,6 % (6,4 / 14,8) | 13,8 % | 71/74 | 8,0 s | 2,1 MB | klein | Apache-2.0 |
| H wie G + Sauvola (schwarz/weiß) | 14,2 % (9,5 / 18,8) | 17,7 % | 69/74 | 6,8 s | 2,1 MB | klein | Apache-2.0 |
| I wie G + Hochskalieren auf 400 dpi | 17,7 % (16,6 / 18,7) | 20,8 % | 70/74 | 14,2 s | 2,1 MB | klein | Apache-2.0 |
| J wie G mit PSM 6 (ein Block) | 19,0 % (17,9 / 20,2) | 20,0 % | 71/74 | 8,3 s | 2,1 MB | klein | Apache-2.0 |
| P Vergleich: echtes Tesseract 5.3.4, best (Fließkomma), 300 dpi | 13,9 % (11,6 / 16,2) | 14,2 % | 70/74 | 18,9 s | 8,6 MB | nativ | Apache-2.0 |
| Q wie P + Vorverarbeitung | 11,0 % (6,8 / 15,3) | 13,2 % | 71/74 | 22,5 s | 8,6 MB | nativ | Apache-2.0 |

Einzelschritte der Vorverarbeitung (best-int, 300 dpi, Vergleich C = 14,6 %):

| Schritt | Fehlerrate Ø (mittel / stark) |
|---|---|
| nur gerade ziehen | 9,1 % (8,5 / **9,7**) |
| nur Papier ausgleichen | 10,9 % (7,5 / 14,4) |
| nur Farbmuster entfernen | 15,6 % (8,9 / 22,4) |

Gerade ziehen stimmt auf 0,02° genau (Projektionsprofil, 16 von 16 Seiten; nur beim blassen Bon ohne Papierausgleich lag es daneben).

Was man daraus ablesen kann (16 Seiten sind wenig: Unterschiede unter etwa 2 Prozentpunkten sind nicht sicher):

- **Mehr Auflösung schadet:** 1800 px (≈218 dpi) ist besser als 300 dpi, und 300 dpi ist besser als 400 dpi. Beim Verkleinern glätten sich Rauschen und Papierstruktur.
  Der Knopf „Genauer erkennen (300 dpi)“ in Workflow PDF sollte darum an echten Scans nachgemessen werden.
- **Ein besseres Modell bringt nichts:** best-int, tessdata und sogar das Fließkomma-Modell im echten Tesseract (P) liegen gleichauf mit fast oder darunter.
  Sie sind dafür größer und langsamer. tessdata_best (Fließkomma) **läuft in tesseract.js nicht** („missing function DotProductSSE“ in allen vier Kernen).
- **Schwarz/weiß (Sauvola) und PSM 6 schaden.** „Nur Farbmuster entfernen“ hilft allein nicht. Zusammen mit dem Papierausgleich hilft es bei Sicherheitsmustern und Farbstreifen.
- **Die Felder sind schon heute fast sicher:** 72 von 74 bei A und L. Bei allen Verfahren fehlt die IBAN des unscharfen Bußgeldbescheids.
  Den blassen Thermobon liest kein Verfahren gut (35–45 % Fehler). Die Beträge kommen beim mittleren Bon an (21 Preise erkannt), stehen aber
  nach den Warennamen statt daneben. Bei „stark“ fehlen sie meist.

## Stapel: erst lesen, dann trennen

Testdatei: **ein** Durchgang als PDF (`stapel-bauen.mjs`) mit 14 Seiten und 8 Unterlagen. Darin stecken ein Bescheid mit „Seite 2 von 2“, eine Rechnung mit AGB-Seite
ohne jeden Hinweis, eine Police mit Folgeseite (nur gleiche Versicherungsnummer), ein Kontoauszug „Blatt 2 von 2“ und zwei leere Rückseiten mit
leicht durchscheinender Schrift (Duplex).

Regeln (`stapel-trennen.mjs`, je Seite):
1. Kaum Tinte (unter 0,15 % dunkle Punkte am rohen Bild) → leere Rückseite. Sie wird nicht gelesen und nicht mitgezählt.
2. „Seite/Blatt n von m“: Bei n > 1 gehört die Seite zur vorigen Unterlage, bei n = 1 beginnt eine neue.
3. Dieselbe Nummer wie auf der vorigen Seite (Aktenzeichen, Steuer-, Kunden-, Versicherungsnummer, IBAN) und kein voller Briefkopf → gehört zur vorigen Unterlage.
4. Briefkopf mit mindestens 2 von 4 Zeichen (PLZ + Ort oben, Datum oben, Anrede, Titelwort wie Rechnung/Bescheid/Mahnung) → neue Unterlage. Sonst gehört die Seite zur vorigen.

| | richtige Unterlagen | Grenzen | falsche Grenzen | leere Seiten erkannt | Zeit (14 Seiten, Server) |
|---|---|---|---|---|---|
| ohne Text: jede Seite eine Unterlage | 4/8 | – | – | 0/2 | – |
| ohne Text: alles eine Unterlage (heute bei Scanner-PDF) | 0/8 | – | – | – | – |
| Lesen wie heute + Regeln | 8/8 (mittel und stark) | 8/8 | 0 | 2/2 | 36–41 s |
| Lesen mit Vorverarbeitung + Regeln | 8/8 (mittel und stark) | 8/8 | 0 | 2/2 | 28–33 s |
| PaddleOCR mobil + Putzen + Regeln | 8/8 (mittel und stark) | 8/8 | 0 | 2/2 | 41–43 s |

**Grenze:** Die Regeln sind an genau diesem Stapel entstanden. Bevor sie in eine App gehen, braucht es einen zweiten, unabhängig gebauten Stapel und
einen Durchgang mit echten ES-580W-Scans auf Klaus' Gerät. Dabei dürfen keine echten Unterlagen ins Repo. Schwierig bleiben Briefe ohne Seitenzahl, deren zweite Seite
mit einem eigenen Kopf beginnt, sowie Anlagen wie Formulare hinter einem Anschreiben. Darum: **Trennung immer als Vorschlag zeigen** (Schnitt zwischen
Seiten, mit Grund) und erst nach dem Tipp übernehmen.

## Andere Wege (nur gelesen, nicht gemessen)

| Weg | Wo | Größe | Netz | Lizenz | Aufwand |
|---|---|---|---|---|---|
| Epson ScanSmart „Durchsuchbares PDF“ (Kofax) | nur PC | – | offline | gekauft, nur Epson-Programm | keiner: die Apps nehmen die Textschicht schon zuerst |
| Google ML Kit Text Recognition v2 | Android, native Brücke | **gemessen (Emulator), siehe Gesamttabelle** | Bilder bleiben auf dem Gerät, das SDK **sendet aber Nutzungsdaten** | Google ML Kit Terms (kein Open Source) | mittel |
| Windows.Media.Ocr | Windows (Tauri/Rust, `windows`-Crate `Media_Ocr`) | in Windows enthalten; deutsches Sprachpaket nachinstallieren | offline | Teil von Windows | mittel; laut Microsoft „nur mit Paketidentität“, größte Bildkante begrenzt (Wert unbestätigt) |
| PaddleOCR (ONNX) | alle Apps | **gemessen, siehe Gesamttabelle** | offline | Apache-2.0 / MIT | mittel: Zeilen und Lesereihenfolge sind in `paddle.mjs` schon gebaut |
| docTR / OnnxTR | alle Apps | 8–96 MB je Modell | offline | Apache-2.0 | groß; Standardmodelle kennen **kein ä, ö, ß** |

Quellen: epson.com/ScanSmart („Kofax OCR engine“) · epson.eu FAQ KA-01307 (Smart Panel: JPEG/PNG/PDF) ·
developers.google.com/ml-kit/terms und /android-data-disclosure · learn.microsoft.com/uwp/api/windows.media.ocr ·
paddleocr.ai (Browser-SDK) · github.com/felixdittrich92/OnnxTR.

## Empfehlung in Stufen

**Schnell (Tage):**
1. **Am PC mit ScanSmart „Durchsuchbares PDF“ scannen.** Dann gilt Epsons Text, in der Familienakte ohne Umbau. Am Handy mit Smart Panel bleibt es eine Bild-PDF.
2. **Gemeinsamer Lesekern mit „Seite putzen“:** Farbmuster entfernen, Papier ausgleichen, gerade ziehen. Das hilft jedem Leser: Tesseract 9,8 → 8,9 %,
   PaddleOCR 4,6 → 1,4 %, ML Kit 6,8 → 2,3 %. Bis Stufe 3 bleibt Tesseract (fast `deu`, ~1800 px) der Leser.
   **Nicht** umstellen auf best-Modelle, 300 oder 400 dpi, Schwarz/Weiß oder PSM 6.
3. **Stapeltrennung als Vorschlag** im selben Kern: leere Rückseiten weg, Seiten lesen, Schnitte vorschlagen. Die Grenze von 5 gelesenen Seiten
   (`OCR_SEITEN`) gilt dann je Unterlage, nicht für den ganzen Stapel.

**Mittel (empfohlen, 1–2 Wochen):**
4. **PaddleOCR mobil als Leser im gemeinsamen Kern**, mit onnxruntime-web: Zeilenfinder PP-OCRv4 mobil + `latin_PP-OCRv5_mobile_rec`, zusammen 12,6 MB.
   Im Test 1,4 % statt 9,8 % falscher Zeichen, alle 74 Felder, Kassenbon lesbar. Lizenz Apache-2.0, kein Netz.
   Tesseract bleibt als Rückfall, falls onnxruntime auf einem Gerät nicht startet.
   **Vorher messen:** dieselben Seiten im Browser und am Tab S6 (Zeit, Speicher), und die Paketgröße (+≈ 16 MB gepackt, bei 82 MB APK).
5. Zweiter Prüfstapel und echte ES-580W-Scans (nur auf dem Gerät), um Trennregeln und Leser an Echtem abzusichern.

**Nicht empfohlen:**
- **ML Kit:** gut, aber nicht besser als PaddleOCR, nur Android, nicht offen, und es schickt Nutzungsdaten an Google.
  Das passt nicht zu „nichts ins Internet“.
- **PaddleOCR server** (96 MB, ≈ 10× langsamer) bringt gegenüber mobil + Putzen nichts.
- Windows.Media.Ocr wurde nicht gemessen; mit PaddleOCR in allen Apps braucht es keinen eigenen Windows-Weg.

## Wo umbauen: eine Stelle für alle Apps

Tesseract liegt nur in Workflow PDF (`vendor/tesseract/`). Die Familienakte nutzt den byte-gleichen Klon (`tools/wfpdf-app-nachziehen.mjs`).
Darum gehört der Kern **nach Workflow PDF**, als eigene Datei neben `scanner.js` (z. B. `assets/ocr-kern.js`).
Er bietet zwei Teile: `WFP.Ocr.lesen(canvas)` (Putzen + Leser, zuerst Tesseract, später PaddleOCR mit onnxruntime-web und den Modellen unter `vendor/`)
und `WFP.Ocr.stapelTrennen(seiten)` (Leerseiten, Schnitte mit Grund).
Die Rechnung dafür steht in `tools/ocr-vergleich/ocr-kern.mjs`, `paddle.mjs` und `stapel-trennen.mjs`. Sie ist reines JS auf Canvas-Pixeln und läuft so im Browser.
Danach rufen ihn auf: in Workflow PDF `scanner.js` und `pruefer-anhang.js`; in der Familienakte `ocrZeilen` (`app/wfpdf-kern.ts`) und `dokumentTextOcr`
(`app/ki-auftrag-dialog.tsx`), der Stapel (`app/stapel.ts`) und der Eingang. BookLedgerPro (`scanPdf.js`) und der Datei-Organizer ziehen dieselbe Datei
mit Pin nach, wie das Tresor-Paket. Nie in einer Kopie ändern.
