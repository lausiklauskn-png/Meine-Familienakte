# Brief: ein Eingabefenster am Kalender – Private Akte übernimmt (04.12.2026)

Auftrag Klaus (über die Hauptsitzung): Glocke, Buch und Notizen öffnen dasselbe Eingabefenster mit der passenden Art; Chips schalten nur
die Art; Tagebuch ohne Schlüsselwort. Beide Kalender laufen gleich, **Quelle ist die Familienakte**.

## Was in der Familienakte gebaut ist

- Kern `lib/kalender-eingabe.ts` (keine Importe, kein Name der App): `EINGABE_ARTEN` (Wort, Platzhalter, Hinweis), `eingabeArt`,
  `EINGABE_OEFFNEN` + `eingabeOeffnen(art)` (Ereignis `kalender-eingabe:oeffnen`), `speicherPlan(art, text, schluessel, erinnerungsWunsch)`.
- Oberfläche: `app/notiz-knopf.tsx` (`NotizFensterHost`, Chips `data-notiz-art-wahl`, Überschrift `data-notiz-art`), Einstiege in
  `app/health-portal.tsx` (Kopf) und `app/mein-kalender.tsx` (`data-mk-notizen`, `data-mk-tagebuch`).
- Proben: `scripts/run-kalender-eingabe-tests.mjs`, UI `tests/ui/kalender-eingabe.test.mjs`.

## Für die Private Akte (nicht gebaut – diese Sitzung bekam keinen Zugang zum Repo)

1. `klone/kalender-eingabe/` (oder neben dem übrigen Familienakte-Klon): `lib/kalender-eingabe.ts` byte-gleich, Pin (Commit der
   Familienakte auf `main` + SHA-256) in `HERKUNFT.json`.
2. Nachzieh-Werkzeug nach dem Muster der übrigen Klone (`--quelle ../Meine-Familienakte`, `--pruefen` in `npm test`). Nie in der Kopie ändern.
3. `src/kalender-seite.tsx`: Notizen-Blatt, Buch und Glocke rufen `eingabeOeffnen("notiz" | "tagebuch" | "erinnerung")`; das Fenster hält die
   Art als Zustand, Chips (Glocke/Buch/Blatt, Linien-Symbole) schalten nur sie; `speicherPlan` entscheidet Tagebuch/Erinnerung/Notiz;
   Platzhalter aus `eingabeArtAngabe(art)`. Der Knopf „Tagebuch“ im Fenster, der zur Liste führte, entfällt.
4. Probe + Gegenprobe wie in der Familienakte.

Private Brain Pro kann denselben Kern mit demselben Werkzeug ziehen.
