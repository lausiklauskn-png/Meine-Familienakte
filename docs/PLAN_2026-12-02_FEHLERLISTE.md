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

### F6 – Bibliothek: ein Dokument füllt die ganze Seite (Liste + Detail statt gestapelter Kästen)
- **Gesehen (geteilter Bildschirm, halbe Breite):** nach dem Tipp auf eine Unterlage steht dieselbe Unterlage mehrfach
  untereinander: Suche · „INFO Datensparsame Dokumentvorschau“ · „Ausgewähltes Dokument / Direkter Treffer“ (große Karte) ·
  leerer Kasten · „Vollständige Dokumentansicht“ mit fünf Filtern · „Gefilterter Bestand“ mit derselben Unterlage als Zeile.
  Die große Karte: lange Angaben-Zeile („Lebensbereich: … · Dokumentart: … · Datenschutz: … · Eingang: …“), Speicherort,
  dann sechs Knöpfe über vier Zeilen (Pfad kopieren · Teilen · Ziel-App + Weitergeben · Schließen · In Workflow PDF öffnen ·
  Ausfüllen). Kein Vorschaubild; Vorschau nur über das Herz, das niemand als Vorschau erkennt.
- **Klaus:** „Ich habe die App geöffnet, will darin arbeiten.“ Tippe ich auf mein letztes Dokument, will ich **dieses**
  Dokument: Ansicht, wo es liegt, was ich damit machen kann – an einer Stelle, nicht in mehreren Kästen.
- **Wie es andere machen (Dateien-Apps, Mail, Drive):** Liste und Detail. Breit: Liste links, Detail rechts. Schmal
  (halber Bildschirm, Handy): Tipp öffnet das Detail als eigene Seite, „Zurück“ führt zur Liste an dieselbe Stelle.
  Im Detail oben Name und eine Zeile Schlagworte, darunter **groß die Vorschau** (PDF erste Seite, Bild), eine Knopfreihe
  mit Symbolen (Öffnen/Workflow PDF · Ausfüllen · Teilen · An Pro-App · Mehr …), Speicherort und Angaben eingeklappt.
- **Vorhaben:**
  - Bibliothek = Suche + Filterzeile (Filter hinter einem Knopf „Filter“) + Liste. Kein „Direkter Treffer“-Kasten über
    der Liste; ein Treffer ist in der Liste markiert und sein Detail offen.
  - Ein Detail (eine Komponente), das jeder Sprung zu einer Unterlage öffnet: „neu“, Suche, Cockpit, Vorgang (erledigt F2 mit).
  - INFO-Kasten „Datensparsame Dokumentvorschau“ und der leere Kasten fallen weg (Erklärung hinter „?“).
  - Vorschaubild in der Zeile (klein) und im Detail (groß); Tipp darauf = Vollansicht. Das Herz als Platzhalter entfällt.
  - Erst als HTML-Vorschau (schmal und breit) zeigen, Klaus' Ja, dann bauen.

## Reihenfolge (wird mit jedem neuen Punkt neu gesetzt)

1. **F1** – Grundfunktion gesperrt, klein, Ursache klar. Danach ist Workflow PDF der Weg zum Bearbeiten (wichtig für F5).
2. **F3** – Daten gehen scheinbar verloren; braucht einen Blick in Workflow PDF Pro. Hier zuerst ehrliche Meldung.
3. **F6 + F2** – Bibliothek als Liste + Detail; der Sprung zur Unterlage (F2) landet im Detail. Größter Gewinn im Alltag.
   Vorschau zuerst (kann noch in dieser Plansitzung entstehen), Bau danach in einem Zug.
4. **F4** – Knopf zur Ziel-App und Stand der Übergabe; gehört ins neue Detail, baut auf F3 auf.
5. **F5** – Benennung und Komfort; Markieren kommt mit F1 über Workflow PDF.
