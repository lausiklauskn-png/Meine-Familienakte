# Fehlerliste Gerätetest 02.12.2026 (Fassung 2.28.93, Tablet, geteilter Bildschirm)

Vor dem Bau: jeden Punkt gegen den aktuellen Stand auf `main` prüfen – was schon behoben ist, streichen; was sich
geändert hat, anpassen. Reihenfolge ist ein Vorschlag.

1. **Workflow PDF für Gesundheitsunterlagen gesperrt.** `data_Röntgen_Schulter.pdf` → „In Workflow PDF öffnen“ tut nichts,
   oben zweimal rot „Fehlgeschlagen: Diese Unterlage wird im geschützten Ausfülldialog bearbeitet.“ Ursache: `inWorkflowPdf`
   in `app/health-portal.tsx` (~Z. 1100) sperrt per `isSensitiveHealthText` – Rest des Gesundheits-Sichtschutzes, der seit
   30.11. weg ist (gesperrt bleibt nur der KI-Weg). Freigeben. Dazu: gleiche Meldung nicht doppelt (`lib/ui-activity.ts`
   fasst nur gleiche `issue` zusammen, nicht gleichen Text).
2. **„An Pro-App geben“ → Workflow PDF Pro: nichts kommt an.** Meldung ok, in Workflow PDF Pro (aktuell, aktualisiert) kein
   Dokument. Weg: `proDateiWeitergeben` (`app/pro-verbund.ts`) → Übergabe im Pro-Tresor; Abholen in Workflow PDF Pro prüfen
   (anderes Repo). Hier: erst „angekommen“ melden, wenn quittiert (`proAusgangPruefen`), sonst „liegt im Tresor, wartet“.
3. **Bibliothek: ein Dokument füllt die ganze Seite.** Nach Tipp auf eine Unterlage steht sie mehrfach untereinander:
   INFO-Kasten, „Ausgewähltes Dokument / Direkter Treffer“ (große Karte), leerer Kasten, „Vollständige Dokumentansicht“ mit
   fünf Filtern, „Gefilterter Bestand“ mit derselben Zeile. Karte: lange Angaben-Zeile, sechs Knöpfe über vier Zeilen,
   kein Vorschaubild, Vorschau nur über ein Herz-Symbol, das keiner errät. Klaus: „Ich will mit dem Dokument arbeiten:
   Ansicht, wo es liegt, was ich damit machen kann – an einer Stelle.“ Ziel wie Dateien-/Mail-Apps: **Liste + Detail**
   (schmal: Tipp → eigene Seite, Zurück zur Liste; breit: nebeneinander). Detail: Name, eine Zeile Schlagworte, große
   Vorschau, eine Knopfreihe (Workflow PDF · Ausfüllen · Teilen · An Pro-App · Mehr), Ort/Angaben eingeklappt. Filter
   hinter einem Knopf. Erst HTML-Vorschau, Klaus' Ja, dann bauen.
4. **Tipp auf „neu“ führt nicht zur Unterlage; „Im neuen Fenster“ tut nichts.** Landet in einer reinen Leseansicht.
   „Im neuen Fenster“ nutzt vermutlich `window.open` (`app/file-viewer.tsx`) – in der APK wirkungslos. Jeder Sprung zu einer
   Unterlage soll im Detail aus Punkt 3 landen; „neues Fenster“ in der APK nativ oder ausblenden.
5. **Nach dem Weitergeben direkt zur Ziel-App.** Wer Workflow PDF Pro wählt, erwartet, dass es aufgeht – mindestens ein
   Knopf „Workflow PDF Pro öffnen“ und an der Unterlage „Stand: im Tresor / angekommen“. Hängt an 2, gehört ins Detail (3).
6. **„Ausfüllen“ ist nicht Workflow PDF.** Es ist der eigene Dialog `app/ausfuellen-dialog.tsx`: „Felder erkennen“ findet
   keine, Textfeld/Datum gehen, Feld löschen umständlich, kein Markieren. Klarer benennen („Schnell ausfüllen“), Löschen
   mit einem Tipp; Markieren nicht doppelt bauen, sondern über Workflow PDF (nach 1) – prüfen, ob der Klon es kann.
