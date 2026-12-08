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
