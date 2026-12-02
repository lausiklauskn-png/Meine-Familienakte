# Fehlerliste aus dem Gerätetest 02.12.2026 (Fassung 2.28.93)

Plansitzung: Klaus nennt, was ihm auffällt; Claude nimmt es auf und legt die Reihenfolge fest.
Gebaut wird in einer eigenen Sitzung (nächste freie Fassung 2.28.94).

## Aufgenommen

### F1 – Gesundheitsunterlage lässt sich nicht in Workflow PDF öffnen, Meldung doppelt und irreführend
- **Gesehen:** Dokumentenbibliothek, `data_Röntgen_Schulter.pdf` (Gesundheit & Pflege). Oben zweimal rot
  „Fehlgeschlagen: Diese Unterlage wird im geschützten Ausfülldialog bearbeitet.“
- **Ursache:** `inWorkflowPdf` in `app/health-portal.tsx` (Zeile ~1100) sperrt jede Gesundheitsunterlage
  (`isSensitiveHealthText`) und wirft dafür diesen Satz als Fehler. Das ist ein Rest aus der Zeit des
  Gesundheits-Sichtschutzes; seit 30.11. gilt „keine Abdeckung in der App“ – gesperrt bleibt nur der **KI-Weg**.
  Workflow PDF arbeitet auf dem Gerät, ist kein KI-Weg.
- **Doppelt:** `lib/ui-activity.ts` legt gleiche Meldungen ohne `issue` übereinander (zwei Tipps = zwei Zeilen).
- **Vorhaben:** (a) Gesundheitsunterlagen öffnen sich in Workflow PDF wie jede andere; KI-Knöpfe dort bleiben
  für Gesundheit gesperrt (prüfen, ob der Klon eigene KI-Wege hat). (b) Gleicher Meldungstext ersetzt den alten,
  statt eine zweite Zeile zu machen. Proben: UI mit Gesundheits-PDF → Workflow PDF öffnet; zweimal tippen → eine Meldung.

- **Nachtrag Klaus:** auch der Knopf „Direkt in Workflow PDF öffnen“ an der Karte tut nichts sichtbar – gleiche Ursache.
  Über die Auswahl-Leiste („ausgewählte Unterlagen weitergeben“ → Workflow PDF) geht das interne Workflow PDF auf.

### F2 – Tipp auf „neu“ führt nicht zur Unterlage; „Im neuen Fenster“ tut nichts
- **Gesehen:** Röntgen-Unterlage als „neu“ angetippt → Ansicht, in der man nur lesen kann; nicht zur Unterlage gesprungen,
  die gemeint war. „Im neuen Fenster öffnen“: kein Ergebnis. „Schließen“ geht.
- **Vermutung:** „Im neuen Fenster“ läuft über `window.open` (`app/file-viewer.tsx`, Kommentar Z. 29); in der APK öffnet das
  nichts (wie bei HTML vor 2.28.77). Der Sprung „neu“ → Unterlage prüfen (`app/sprung.ts`).
- **Vorhaben:** Tipp führt zur Unterlage in der Bibliothek mit ihren Knöpfen; „Im neuen Fenster“ in der APK über den nativen
  Weg (PDF dann in Androids „Öffnen mit“) oder dort ausblenden.

### F3 – „An Pro-App geben“ → Workflow PDF Pro: nichts kommt an
- **Gesehen:** Workflow PDF Pro gewählt, „weiterleiten“, Meldung ok. In Workflow PDF Pro (aktuelle Fassung, Aktualisieren)
  ist kein Dokument da.
- **Weg heute:** `proDateiWeitergeben` (`app/pro-verbund.ts`) legt die Datei als Übergabe in den Pro-Tresor
  (`proTresorUebergaben.senden`); Workflow PDF Pro muss sie dort abholen. Ob es das tut und wo sie dort erscheint, ist in
  diesem Repo nicht zu sehen → in Workflow PDF Pro nachsehen (Abholen beim Start? nur mit entsperrtem Tresor?).
- **Vorhaben:** Ursache auf beiden Seiten finden; die Meldung hier sagt erst „angekommen“, wenn Workflow PDF Pro quittiert hat
  (`proAusgangPruefen` gibt es schon), sonst „liegt im Tresor, wartet auf Workflow PDF Pro“.

### F4 – Nach dem Weitergeben die Ziel-App gleich öffnen und zeigen, wo es liegt
- **Klaus:** Wer Workflow PDF Pro wählt, erwartet, dass es sich mit der Unterlage öffnet. Mindestens ein Tipp, „wo man das findet“.
- **Vorhaben:** nach dem Weitergeben Knopf „Workflow PDF Pro öffnen“ (Android: App starten über ihr Paket) und eine Zeile
  „Stand: im Tresor / angekommen“ an der Unterlage. Hängt an F3.

### F5 – „Ausfüllen“ ist ein eigenes kleines Werkzeug, kein PDF-Bearbeiter
- **Gesehen:** „Ausfüllen“ öffnet den internen Dialog; „Felder erkennen“ findet keine; Textfeld setzen, Datum, Feld löschen
  gehen (Löschen umständlich). Markieren fehlt.
- **Antwort auf Klaus' Frage:** „Ausfüllen“ ist `app/ausfuellen-dialog.tsx` der Akte, **nicht** Workflow PDF und nicht
  Workflow PDF Pro. Darum kein Markieren.
- **Vorhaben:** Knopf deutlich benennen („Schnell ausfüllen“), Feld löschen mit einem Tipp; Markieren nicht doppelt bauen,
  sondern über Workflow PDF (nach F1) – prüfen, ob der Klon Markieren hat.

### F6 – Karte der Unterlage verschwendet Platz, keine Vorschau
- **Gesehen (geteilter Bildschirm, halbe Breite):** Titel, „Lebensbereich: Gesundheit & Pflege · Dokumentart … · Datenschutz …
  · Eingang …“ als lange Zeilen; sechs Knöpfe über vier Zeilen; kein Vorschaubild. Vorschau nur über das Herz-Symbol,
  das niemand als Vorschau erkennt.
- **Vorhaben:** Angaben kürzen (Bereich/Art als Schlagwort, Rest hinter „?“ oder „Mehr“), Knöpfe in eine Zeile
  (`KnopfLeiste`, Seltenes hinter „…“), Vorschaubild links (erste Seite/Bild) – Tipp darauf öffnet die Vorschau.
  Erst als HTML-Vorschau zeigen (Oberflächenregel).

## Reihenfolge (wird mit jedem neuen Punkt neu gesetzt)

1. **F1** – Grundfunktion gesperrt, klein, Ursache klar. Danach ist Workflow PDF der Weg zum Bearbeiten (wichtig für F5).
2. **F3** – Daten gehen scheinbar verloren; braucht einen Blick in Workflow PDF Pro. Hier zuerst ehrliche Meldung.
3. **F2** – Tipp führt ins Leere; trifft jeden Weg zu einer Unterlage.
4. **F4** – baut auf F3 auf.
5. **F6** – Gestaltung, braucht Vorschau und Klaus' Ja; danach in einem Zug bauen.
6. **F5** – Benennung und Komfort; Markieren kommt mit F1 über Workflow PDF.
