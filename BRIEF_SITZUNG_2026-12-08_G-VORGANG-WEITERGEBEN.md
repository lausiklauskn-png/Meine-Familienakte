# Bausitzung G – Vorgang weitergeben + Mails zum Vorgang (Klaus 08.12.2026: „Ja, genau so machen.“)

Start erst, wenn E (Punkte 2.28.108, inkl. Vorgangsseite 7–9) und D (Steuermappe, PDF/ZIP-Bündel) auf main sind. Fassung 2.28.109.

## 1. Vorgang weitergeben (ein Knopf oben auf der Vorgangsseite)
- **Drucken:** ein PDF – Deckblatt (Übersicht, Fristen, Zeitleiste), danach alle Unterlagen und Mails nach Datum.
- **Teilen:** an Anwalt/Helfer – als ein PDF oder ZIP mit Einzeldateien (sprechende Namen).
- **Speichern:** dasselbe als Datei.
- Vorher Liste mit Haken: einzelnes abwählen.
- Bausteine wiederverwenden: Bündel der Steuermappe (D), `pdfsZusammenfuegen`, `lib/zip-schreiben.ts`, „Unterlage drucken“, `app/teilen.ts`. Nichts neu erfinden.

## 2. Mails zum Vorgang
- Postfach „An Familienakte“ (pb-mail, Annahme `lib/akte-annahme.ts`): Frage „Zu welchem Vorgang?“ – Mail + Anhänge landen im Vorgang. pb-mail ist byte-gleich (Pin) → Auswahl auf Seite der Akte (Eingang/Prüf-Fenster bzw. Annahme), oder Brief an Private Brain Pro.
- Vorgangsseite: „Passende Mails suchen“ – Postfach nach Absender/Aktenzeichen (Weg wie `app/claude-mail.ts` `mailTreffer`), Treffer vorschlagen, Tipp nimmt auf (als .eml + Anhänge, `mailHerkunft`).
- Mails in der Zeitleiste zwischen den Briefen.

## 3. Sortieren
- Neue Post/Mails mit gleichem Absender oder Aktenzeichen: beim Ablegen Vorschlag „Gehört zum Vorgang …?“ (E baut das für Versicherungsfälle – auf alle Vorgänge ausweiten).

## Regeln
Texte nie über den Rand, keine Zusatzzeilen; Erklärungen nur hinter ⓘ; Probe + Gegenprobe; keine echten Namen im Repo.

## 4. Vorgang als eigener Arbeitsplatz (Klaus 08.12. abends)
- Liste „Offene Vorgänge“: an jeder Zeile ein **Auge** – klappt schlank auf (Absender, Aktenzeichen, nächste Frist, Zahl der Unterlagen/Mails), um zu sehen, ob es der richtige ist. Tipp auf die Zeile öffnet die Vorgangsseite (Grundlage baut E, Punkt 9).
- **Vorgangsseite = Arbeitsplatz nur für diesen einen Vorgang:** nichts Ablenkendes daneben (keine anderen Vorgänge, keine Objektakten/Rückfragen-Kästen). Alles, was zum Vorgang gehört: Unterlagen, Mails, Fristen, Aufgaben, Notizen, Personen, Zeitleiste.
- **Andere Vorgänge** nur als Links („hängt zusammen mit …“).
- **Mehrere zusammen ansehen:** in der Liste Vorgänge anhaken → „Zusammen ansehen“ zeigt sie auf einer Seite (Zeitleiste gemeinsam, je Eintrag Kennzeichen des Vorgangs); **Zusammenführen** macht aus mehreren einen (mit Rückfrage, Verknüpfungen bleiben, alter Vorgang → Papierkorb mit Zurückholen).
- **Werkzeuge oben auf der Vorgangsseite:** Weitergeben (Punkt 1), Bearbeiten (Stift), Ansehen, **in Workflow PDF ausfüllen** (Unterlage des Vorgangs direkt im Ausfüllen/Workflow PDF öffnen, Ergebnis kommt in denselben Vorgang zurück), Unterlage hinzufügen, Mail schreiben (Entwurf an Gegenseite), Frist/Aufgabe anlegen. Ziel: Vorgang vorbereiten, weiterführen, abschließen („erledigt“ mit Rückgängig).
