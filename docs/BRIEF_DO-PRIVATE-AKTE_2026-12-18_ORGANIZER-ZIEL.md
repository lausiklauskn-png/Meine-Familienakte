# Brief an die DO-Sitzung und die Private Akte (über HS5): Organizer-Ziel „Private Akte“ (18.12.2026)

Von: FA-Strang für HS5 (Auftrag FA-125 Teil 3, Klaus 18.12.2026). Gebaut auf Zweig `claude/fa-125` (PR #423), Familienakte nach 2.28.124,
nicht veröffentlicht. **Vorschlag – die Namen stimmt HS5 mit der DO-Sitzung ab; die Akte passt sich an, wenn die DO anders liefert.**

## Was die Akte im Rahmen anbietet (Brücke `public/apps/fa-organizer-bruecke.js`)

- `DO_RAHMEN.ziele` = `[{ id: "familienakte", name: "Familienakte", art: "akte" }, { id: "private-akte", name: "Private Akte", art: "akte", ueber: "pro-tresor" }]`
  (`DO_RAHMEN.ziel` bleibt wie bisher `{ name: "Familienakte", art: "akte" }`).
- `DO_RAHMEN.zielBereit(id)` → `Promise<{ ok: boolean, grund?: string }>`: für `"private-akte"` ok nur bei offenem gemeinsamem Pro-Tresor
  (Android-/Windows-App), sonst `grund` als fertiger Satz zum Anzeigen. Für `"familienakte"` immer `{ ok: true }`.
- `DO_RAHMEN.uebergeben({ ordner, index, dateien, fehlen, ziel })` – **neu nur `ziel`**: `"private-akte"` wählt das zweite Ziel; fehlt es
  (oder steht etwas anderes da), gilt wie bisher die Familienakte. Alles andere am Paket bleibt gleich.

## Was dann passiert

1. Die Akte kopiert jede Datei zu sich (wie bisher) und nimmt **nur im Organizer Bestätigtes** (`sicherheit.kategorie: "von dir"`, keine Felder
   „bitte prüfen“, nicht gesperrt/doppelt) – dieselbe Regel wie beim Ziel Familienakte. Unbestätigtes bleibt im Organizer (`je[].stand: "unbestaetigt"`).
2. Antwort `uebergeben(...)` → `{ ok, text, je: [{ pfad, name, stand: "angenommen" | "unbestaetigt" | "fehlt" | "fehler", text }] }` wie bisher.
3. Je bestätigter Datei **eine Pro-Übergabe** (Vertrag `familienakte-uebergabe/1`, `quelle: "familienakte"`, `ziel: "private-akte"`) ins
   Fach **`eingang-private-akte`** des Pro-Tresor-Kanons (`Uebergaben.java` kennt es schon), höchstens 20 MiB, nicht leer.
   `dokumentId` = `organizer:<erste 32 Hex der SHA-256>`; alle Dateien einer Übergabe tragen denselben **`bezug: "organizer-<Übergabe-Kennung>"`**.
4. **Zuletzt** `organizer-index.json` (`application/json`, `dokumentId: "organizer:index:<Übergabe-Kennung>"`, gleicher `bezug`) = der Index
   des Organizers **nur mit den übergebenen Dateien** (Format `datei-organizer-index`, Fassung 1, inkl. `betraege`, `titel`, `text` – wie geliefert).
   Wer ihn annimmt, findet die Dateien also schon im Eingang. Misslingt nur der Index, bleiben die Dateien ohne Vorschlag (kein Fehler je Datei).
5. Je Datei danach der Brief `do-rahmen-brief` mit `stand: "abgelegt"` („An die Private Akte übergeben (Pro-Tresor) – sie holt die Datei beim
   nächsten Öffnen ab.“) bzw. `"fehler"` mit Grund; **neu im Brief: `ziel`** (`"private-akte"` / `"familienakte"`).
6. In der Akte: EINE Zeile „An die Private Akte übergeben · k von n“, Leiste der Hülle „✓ n von m an die Private Akte übergeben (Pro-Tresor) …“.
   **Nichts** kommt in den Eingang der Familienakte.

## Für die Private Akte

Sie liest ihr Fach `eingang-private-akte` wie die übrigen Pro-Übergaben; Dateien mit gleichem `bezug` `organizer-…` gehören zusammen, der Eintrag
`organizer-index.json` mit diesem `bezug` trägt die Vorschläge je Datei (Abgleich über `pfad` = Dateiname, `groesse`). Quittieren wie gewohnt.

## Offen / Grenzen

- Die Oberfläche der Zielwahl baut die DO-Sitzung im Organizer (Haken für `DO_RAHMEN.ziele`); die Akte zeigt keine eigene Wahl.
- Im Browser (ohne Android-/Windows-App) gibt es keinen gemeinsamen Pro-Tresor → `zielBereit` sagt es, jede Datei kommt mit Grund zurück.
- „Liegt schon dort“ prüft die Akte für die Private Akte nicht (das entscheidet die Private Akte beim Annehmen; dieselbe Datei hat dieselbe `dokumentId`).
- Probe: UI `organizer-private-akte-125` 3 (gestellter Tresor; Gegenproben gesperrt / ohne Ziel), Kern `run-organizer-ziel-tests` 4. Am Gerät ungeprüft.
