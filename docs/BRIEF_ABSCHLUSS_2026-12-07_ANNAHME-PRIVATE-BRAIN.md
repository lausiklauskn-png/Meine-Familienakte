# Abschluss: Annahme aus Private Brain Pro (07.12.2026, Nebensitzung F, Teil 2)

Auftrag: Abschnitte „Danach auch: Familienakte zieht nach“ der Briefe Kalender und Arbeitstisch (Repo Privat-Brain-Pro, Zweig
`claude/umzug-beiseite`) und die Festlegung „Familienakte nimmt an wie die Private Akte“. Nicht zusammengeführt, nicht ausgegeben,
keine Fassung erhöht (vergibt die Hauptsitzung).

## Gebaut

- Protokoll-Kern `lib/akte-annahme.ts` nach dem Format von Private Brain Pro (`docs/ARBEITSTISCH.md` dort): `akte-bereit`, `akte-hallo`, `akte-ablegen`, `akte-abgelegt`; Prüfung, Herkunftssatz, Rückweg-Anker `#pb-mail=…`.
- Postfach-Rahmen (`app/postfach.tsx`): meldet sich beim Rahmen, nimmt ein Paket je Mail an, jeder Anhang ein eigener Eingang mit Vorschlag
  und Herkunft; Antwort an den Rahmen; Meldung im Kopf; das Postfach bleibt offen.
- Eingang: Marke „aus Private Brain“, „aus Mail von …“ mit „Mail öffnen ›“, Filter „Nur aus Private Brain Pro (n)“.
- Pro-Tresor: Begleitdatei darf je Eintrag `titel`, `datum`, `herkunft` tragen (Herkunft und Rückweg), gilt für Mails und Dateien.
- Kalender: nichts nachzuziehen (kommt hier aus dem eigenen Original).
- Was die Akte annimmt (angeglichen an Private Brain Pro): `docs/BRIEF_PRIVATE-BRAIN-PRO_2026-12-07_ANNAHME-FORMAT.md`.

## Proben

- `run-akte-annahme-tests` 6 (neu, mit Gegenprobe: unbrauchbare Pakete abgewiesen), `run-uebergabe-vorschlaege-tests` 21 (1 neu).
- UI `akte-annahme` 8 (neu; Gegenprobe: Paket ohne Datei → `ok: false`, nichts im Eingang; gegen main alle Schritte rot, weil die Akte nicht antwortet).

## Nachzug des Mail-Teils (07.12.2026, Fassung 2.28.103)

- `public/apps/pb-mail/` @ Private Brain Pro `8e01226` (main, 1.0.71). `tools/pbmail-nachziehen.mjs` nimmt `assets/akte.js`, `assets/akte-mail.js`,
  `assets/arbeitstisch.css` mit; `pb-mail/index.html` lädt beide Skripte vor `live-mail.js`.
- Der Knopf im Postfach heißt „An Familienakte“ (die Brücke benennt nicht mehr um). An der offenen Mail: Fenster mit den Anhängen einzeln.
  In der Liste: still je Mail. Meldet sich die Akte nicht, bleibt der alte Weg (.eml in den Eingang).
- Proben: UI `akte-annahme` 10 (2 neu mit dem echten Fenster von Private Brain; Gegenprobe ohne die beiden Skripte 3 rot), `postfach` 5,
  `pro-verbund`, `email-wege`, `claude-mail`, `claude-post`, `mail-ansicht`, `pro-uebergabe`, `check:herkunft`, `check:android` 28, `npm run build` grün.

## Offen

- Mit dem Stand kamen acht Java-Dateien von Private Brain Pro dazu; Gradle läuft nur in der CI.
- `orteMelden` (Freigaben der Akte an Private Brain) läuft hier ins Leere: `ProVault` ist in der Akte nicht zugelassen.
- Rückweg an der abgelegten Unterlage nur als Text in der Notiz; Zusammenführen der Rückwege bei gleichem Anhang aus mehreren Mails fehlt.
- „Mail öffnen ›“ mit echtem Postfach und alles Übrige am Gerät ungeprüft.

## Stundennachweis

07.12.2026, Nebensitzung F: Lesen der Briefe, Bau, Proben – rund 2 Stunden; Nachzug und Proben rund 1 Stunde.

## Startauftrag

```
Lies CLAUDE.md (Abschnitt „Annahme aus Private Brain Pro“). Am Tablet mit 2.28.103 prüfen: Postfach › Mail mit Anhängen › „An Familienakte“
(PDF an, Logo aus) › Eingang zeigt je Anhang eine Zeile „aus Private Brain“ › „Mail öffnen ›“ zeigt genau diese Mail. Was nicht stimmt,
als Befund mit Bild festhalten; nichts ausgeben ohne Klaus' Wort.
```
