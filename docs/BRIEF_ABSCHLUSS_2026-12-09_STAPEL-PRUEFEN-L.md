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

## Startauftrag (für die nächste Sitzung)

```
Lies CLAUDE.md (Abschnitt „Fassung 2.28.111 – Werkzeug ‚Stapel prüfen‘“) und docs/BRIEF_ABSCHLUSS_2026-12-09_STAPEL-PRUEFEN-L.md.
Nimm Klaus' Befunde aus dem Gerätetest von „Stapel prüfen“ auf; Regeln des Briefanfangs nur in lib/stapel-kern/erkennung.ts ändern,
mit Gegenprobe in scripts/run-stapel-trennen-tests.mjs und voller Messung STAPEL_VOLL=1 node tests/ui/stapel-trennen.test.mjs.
```
