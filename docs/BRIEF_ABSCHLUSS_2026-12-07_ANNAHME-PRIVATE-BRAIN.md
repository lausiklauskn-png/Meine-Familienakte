# Abschluss: Annahme aus Private Brain Pro (07.12.2026, Nebensitzung F, Teil 2)

Auftrag: Abschnitte „Danach auch: Familienakte zieht nach“ der Briefe Kalender und Arbeitstisch (Repo Privat-Brain-Pro, Zweig
`claude/umzug-beiseite`) und die Festlegung „Familienakte nimmt an wie die Private Akte“. Nicht zusammengeführt, nicht ausgegeben,
keine Fassung erhöht (vergibt die Hauptsitzung).

## Gebaut

- Protokoll-Kern `lib/akte-annahme.ts`: `akte-hallo`, `akte-ablegen`, `akte-abgelegt`, `akte-mail-oeffnen`; Prüfung, Herkunftssatz.
- Postfach-Rahmen (`app/postfach.tsx`): meldet sich beim Rahmen, nimmt ein Paket je Mail an, jeder Anhang ein eigener Eingang mit Vorschlag
  und Herkunft; Antwort an den Rahmen; Meldung im Kopf; das Postfach bleibt offen.
- Eingang: Marke „aus Private Brain“, „aus Mail von …“ mit „Mail öffnen ›“, Filter „Nur aus Private Brain Pro (n)“.
- Pro-Tresor: Begleitdatei darf je Eintrag `mail` tragen (Herkunft und Rückweg), gilt für Mails und Dateien.
- Kalender: nichts nachzuziehen (kommt hier aus dem eigenen Original).
- Format für die Gegenseite: `docs/BRIEF_PRIVATE-BRAIN-PRO_2026-12-07_ANNAHME-FORMAT.md`.

## Proben

- `run-akte-annahme-tests` 6 (neu, mit Gegenprobe: unbrauchbare Pakete abgewiesen), `run-uebergabe-vorschlaege-tests` 21 (1 neu).
- UI `akte-annahme` 8 (neu; Gegenprobe: Paket ohne Datei → `ok: false`, nichts im Eingang; gegen main alle Schritte rot, weil die Akte nicht antwortet).

## Offen

- pb-mail-Nachzug (`tools/pbmail-nachziehen.mjs --stand <Commit>`), sobald die Hauptsitzung den main-Commit von Private Brain Pro nennt.
- Private Brain sendet die neuen Nachrichten noch nicht; der Weg ist nur mit gestellten Nachrichten geprüft.
- Rückweg an der abgelegten Unterlage nur als Text in der Notiz; Zusammenführen der Rückwege bei gleichem Anhang aus mehreren Mails fehlt.
- Am Gerät ungeprüft.

## Stundennachweis

07.12.2026, Nebensitzung F: Lesen der Briefe, Bau, Proben – rund 2 Stunden.

## Startauftrag

```
Lies CLAUDE.md und docs/BRIEF_PRIVATE-BRAIN-PRO_2026-12-07_ANNAHME-FORMAT.md. Sobald Private Brain Pro die Arbeitstisch-Arbeit auf main hat:
node tools/pbmail-nachziehen.mjs --quelle ../Privat-Brain-Pro --stand <Commit>, dann npm run check:herkunft, UI postfach, akte-annahme,
pro-verbund, email-wege. Prüfen: „An Familienakte“ sendet akte-ablegen mit Anhängen einzeln, „Mail öffnen ›“ zeigt die Mail.
```
