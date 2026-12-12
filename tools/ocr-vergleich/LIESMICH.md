# Messstand Texterkennung und Stapeltrennung

Nur zum Messen, nicht Teil der App. Alle Briefe, Namen, Nummern und Beträge sind erfunden.
Ergebnis und Empfehlung: `docs/OCR-VERGLEICH-2026-12-09.md`.

```bash
cd tools/ocr-vergleich
npm install                      # tesseract.js 7.0.0 (wie in den Apps), @napi-rs/canvas, pdf-lib
node modelle-holen.mjs           # fast / best / tessdata + best-int (braucht combine_tessdata: apt install tesseract-ocr)
node briefe-bauen.mjs            # 8 Unterlagen × 2 Stufen (mittel, stark) als 300-dpi-Scan → ausgabe/briefe/
node messen.mjs                  # alle Verfahren → ausgabe/ergebnis.md, ergebnis.json (einzelne: node messen.mjs A_heute,L_heute_vor)
node stapel-bauen.mjs            # ein Scannerdurchgang als EINE PDF (14 Seiten, 8 Unterlagen, 2 leere Rückseiten)
node stapel-trennen.mjs ausgabe/stapel/stapel-mittel.pdf --verfahren neu --wahrheit ausgabe/stapel/stapel-mittel.json   # heute | neu | paddle
node stapel-zeit.mjs 100         # Zeit für 100 Seiten, ein Rechenkern
```

ML Kit läuft nicht hier, sondern im Emulator: GitHub-Ablauf `.github/workflows/ocr-vergleich-mlkit.yml` (Projekt `mlkit-probe/`, Bilder aus
`mlkit-bilder.mjs`). Die Auswertung steht im Protokoll des Laufs (Zeilen `SEITE …`, `ERGEBNIS-JSON …`); `mlkit-auswerten.mjs` rechnet dieselben Maße.

`stapel-trennen.mjs` geht auch mit einer eigenen Scanner-PDF (ohne `--wahrheit`): es schreibt je erkannte Unterlage eine PDF
(Seiten 1:1 aus dem Original), `bericht.json` (warum getrennt wurde) und `text.txt`. Echte Unterlagen nie ins Repo legen.

| Datei | Zweck |
|---|---|
| `ocr-kern.mjs` | Vorverarbeitung (Farbmuster weg, Papier ausgleichen, gerade ziehen, Sauvola, Skalieren) und Zeilen wie `ocrZeilen` der Apps – reines JS auf Canvas-Pixeln, läuft so auch im Browser |
| `briefe-bauen.mjs` | erfundene Briefe setzen und wie einen Scan verschlechtern (Papier, Muster, Wasserzeichen, Thermodruck, Schräglage, Rauschen, Unschärfe, JPEG) |
| `messen.mjs` | Zeichenfehler (CER), Wortfehler, Feldtreffer, Zeit je Verfahren; `P_/Q_` zum Vergleich mit dem echten Tesseract-Programm (Fließkomma-Modell) |
| `paddle.mjs` | PaddleOCR über onnxruntime ohne OpenCV: Zeilen finden (DB), gerade ausschneiden, lesen (CTC), Lesereihenfolge |
| `stapel-bauen.mjs`, `stapel-trennen.mjs` | Stapel als eine PDF → lesen → trennen → bewerten |

`modelle/` und `ausgabe/` stehen nicht im Repo (`.gitignore`).
