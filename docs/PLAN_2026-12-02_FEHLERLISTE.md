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

## Reihenfolge (wird mit jedem neuen Punkt neu gesetzt)

1. F1 – blockiert eine Grundfunktion, klein, klare Ursache.
