# Abschlussbrief Bausitzung L: Werkzeug „Stapel prüfen“ (09.12.2026)

Auftrag der Hauptsitzung (session_01PwFFRzJMrc95Zt59seSHmC): Klaus scannt mit dem Epson ES-580W (Smart Panel → SD-Karte/Scans, 300 dpi, ohne
Textschicht, „leere Seiten überspringen“ an); ein Stapel mehrerer Briefe landete bisher als EINE Unterlage. Nachträge der Hauptsitzung:
eigenes Werkzeug im Eingang als geführter Ablauf (Klaus testet es separat), Kern framework-frei an einer Stelle (für das Prüf-Werkzeug der
Sitzung N und die Übertragung durch Leitsitzung M). **Fassung 2.28.111 gesetzt, nicht veröffentlicht** (macht die Hauptsitzung).

## Was gebaut ist

- **Eingang › „Stapel prüfen“** (`app/stapel-pruefen.tsx`): 1 Wählen (PDF oder PDFs aus dem Eingang, „Trennblatt drucken“) · 2 Trennen
  (Bildchen, Schnitte: Trennblatt = sicher, sonst „vorgeschlagen“; Tipp setzt/entfernt) · 3 Einordnen (je Brief Titel, Bereich, Datum, Absender,
  Termine mit Textstelle; „Stimmt“, „Alle bestätigen“) · 4 Ablegen („n Briefe abgelegt, m Termine eingetragen“, Sprung je Brief).
- **Kern** `lib/stapel-kern/` – `erkennung.ts` ohne Importe (QR-Leser für das eigene Trennblatt, leere Seite, Briefanfang mit Punkten je Merkmal),
  `index.ts` (`stapelAnalysieren`, `stapelZerlegen`, `teilVorschlag`, `schnittListe`, `teilText`). Anschluss der Akte: `app/stapel-trennen.ts`.
- **Trennblatt** `public/trennblatt-familienakte.pdf` (QR „FA-TRENNBLATT-1“, erzeugt mit `tools/trennblatt-erzeugen.mjs`).
- Nur vorhandene Wege: Teile werden Eingänge (`stapelTeil`), Fristen-Ankunft (S4) liest sie, `fristBestaetigen` trägt ein, `sammelAblegen`
  mit `vorgaben` legt ab. Aufgeteilter Eingang: „in n Briefe aufgeteilt“ + **„Zurückholen“**; seine noch „erkannten“ Fristen → Papierkorb.
  Original-PDF unverändert. Gelesener Text wird weitergereicht – keine zweite Texterkennung, keine 5-Seiten-Grenze im Stapel (bis 60 Seiten).

## Messung (erfundene Briefe, im Browser als Bild-PDF „gescannt“, echte Texterkennung der App)

| | Schnitte richtig | falsche | Stapel ganz richtig |
|---|---|---|---|
| mit Trennblatt | 10/10 (alle „sicher“) | 0 | 8/8 |
| ohne Trennblatt (Vorschlag) | 10/10 | 0 | 8/8 |

Gegenproben grün: Einzelbriefe (dreiseitig, zweiseitig ohne Seitenzahl, Brief mit Anlage) bleiben ganz; Trennblatt auf dem Kopf; leere Rückseiten;
fremder QR-Code (Rechnung) ist kein Trennblatt (Kern-Probe, 0,56 gegen Schwelle 0,85). **Grenze:** Probe-Briefe sind sauber gesetzt – echte Post
trifft ohne Trennblatt seltener; darum bleibt es ein Vorschlag. Am Gerät ungeprüft.

## Was Klaus am Gerät testet

1. Eingang › „Stapel prüfen“ › „Trennblatt drucken“ – einseitig drucken.
2. 3–4 Briefe mit Trennblättern dazwischen scannen (Smart Panel, wie immer), PDF im Werkzeug wählen: stimmen die grünen Schnitte?
3. Denselben Stapel ohne Trennblatt: stimmen die gelben Vorschläge? Falsches per Tipp korrigieren.
4. Einordnen: Titel, Bereich, Datum, Absender, Termine prüfen → „Stimmt“ → Ablegen. Liegen die Briefe richtig, steht der Termin im Kalender?
5. Einen Stapel aus dem Eingang aufteilen und „Zurückholen“ probieren.
6. „Im Hintergrund vorbereiten“: Fenster geht zu, weiterarbeiten; kommt die Meldung „n Briefe bereit zum Prüfen“, öffnet „Prüfen“ bei Schritt 2?
7. PDF-Leser im Schritt Trennen: durchscrollen, Wort suchen (gelb), „Seite 37“ eintippen, „Springen …“ zu einem Brief, Zoom (zwei Finger), Seite drehen, eine Seite weglassen und zurückholen.
8. Unsichere Wörter: gelb unterstrichenes Wort antippen, ändern, ✓; „Alle als richtig“.
9. Ablegen mit „Zusätzlich als lesbare Kopie speichern“ auf SD-Karte: Datei am PC öffnen – Name, durchsuchbarer Text, Eigenschaften (Titel, Verfasser)?
10. Android: Bildschirm aus während ein großer Stapel liest – läuft es weiter?

## Nachträge 09.12. abends (alle in #345, main 880a9dd8b6f328d18f922ad489e216815db91221)

- Hintergrund: `app/stapel-hintergrund.ts`, Meldung mit Knopf „Prüfen“.
- PDF-Leser: `app/pdf-leser.tsx` + `app/pdf-leser.css` (wiederverwendbar, Labor N nutzt ihn), Weglass-Vorschläge `wegVorschlagen` im Kern, Drehung in `stapelZerlegen`.
- Lesbare Kopie: `lib/stapel-kern/lesbar.ts`, `app/lesbare-kopie.ts`.
- Unsichere Wörter: `ocrZeilen` liefert `unsicher` (Tesseract < 70); später Lesekern von P (Workflow PDF Pro PR #103) mit `data.unsicherSchwelle`.
- Proben: Kern 12, UI stapel-trennen 12, stapel-masse 7, pdf-leser 10, lesbare-kopie 6, unsichere-woerter 7.

## Startauftrag (für die nächste Sitzung)

```
Lies CLAUDE.md (Abschnitt „Fassung 2.28.111 – Werkzeug ‚Stapel prüfen‘“) und docs/BRIEF_ABSCHLUSS_2026-12-09_STAPEL-PRUEFEN-L.md.
Nimm Klaus' Befunde aus dem Gerätetest von „Stapel prüfen“ auf; Regeln des Briefanfangs nur in lib/stapel-kern/erkennung.ts ändern,
mit Gegenprobe in scripts/run-stapel-trennen-tests.mjs und voller Messung STAPEL_VOLL=1 node tests/ui/stapel-trennen.test.mjs.
```
