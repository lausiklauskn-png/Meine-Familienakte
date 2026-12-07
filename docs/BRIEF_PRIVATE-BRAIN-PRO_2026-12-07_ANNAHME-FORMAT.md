# Brief an Private Brain Pro (Sitzung „Arbeitstisch“): so nimmt die Familienakte an (07.12.2026)

Auftrag (Klaus 04.12.2026, festgelegt): „Familienakte nimmt an wie die Private Akte“ – Mails mit Anhängen und Dateien aus Private Brain.
Die Annahme-Seite der Familienakte ist gebaut (Zweig `claude/annahme-private-brain`). Private Brain sendet diese Nachrichten noch nicht;
dieser Brief legt das Format fest, gegen das dort gebaut wird. Kern mit allen Prüfungen: `lib/akte-annahme.ts` (ohne Importe, darf kopiert werden).

## 1. Im Rahmen der Akte (Postfach `public/apps/pb-mail/`)

Alle Nachrichten per `postMessage`, nur gleiche Adresse (`location.origin`), nur zwischen Rahmen und Fenster darüber.

| Richtung | `typ` | Inhalt |
| --- | --- | --- |
| Rahmen → Akte | `akte-bereit` | leer; die Akte antwortet mit `akte-hallo` (kommt auch von selbst beim Laden des Rahmens) |
| Akte → Rahmen | `akte-hallo` | `{ akte: "Familienakte", fassung: 1, bereiche: string[] }` – Name für den Knopf („An Familienakte“), Bereiche als Kategorien |
| Rahmen → Akte | `akte-ablegen` | `{ id, mail?, teile[] }` – **ein Paket je Mail** |
| Akte → Rahmen | `akte-abgelegt` | `{ id, ok, akte, text, teile: [{ name, ok, bereich?, stand: "eingang" \| "nicht-angenommen", grund? }] }` |
| Akte → Rahmen | `akte-mail-oeffnen` | `{ konto, ordner, messageId, betreff }` – Rückweg „Mail öffnen ›“; bitte genau diese Mail zeigen, sonst die Kopie im Tresor |

`akte-ablegen`:
- `id`: Text, höchstens 100 Zeichen (die Antwort trägt sie zurück).
- `mail` (freiwillig): `{ konto, ordner, messageId, von, betreff, datum }` – nur diese Textfelder; `datum` als ISO-Zeit. Für den Rückweg braucht es
  `messageId` oder `konto` + `ordner` + `betreff`.
- `teile`: 1 bis 30 Einträge `{ name, typ, bytes: Uint8Array, bereich?, titel?, datum?, absender?, text? }`; je Teil höchstens 20 MB.
  Anhänge einzeln; die Mail selbst nur, wenn sie das Schriftstück ist (dann als `.eml`, Typ `message/rfc822`).
- Unbrauchbare Teile (leer, zu groß, ohne Namen) lässt die Akte aus und nennt sie in der Antwort; der Rest kommt an.

Was die Familienakte daraus macht: **jeder Teil wird ein eigener Eingang** mit Vorschlag (Bereich) und Herkunft „aus Mail von …, Datum“.
Sie legt nichts ungefragt ab – geprüft und abgelegt wird im Eingang (Filter „Nur aus Private Brain Pro“). `stand` ist deshalb `eingang`;
Private Brain markiert dann „in der Akte · <Bereich>“ bzw. „im Eingang der Familienakte“.

Der alte Weg `fa-pbmail-eingang` (ganze Mail als `.eml`) bleibt bestehen, bis das Postfach nachgezogen ist.

## 2. Über den Pro-Tresor (Private Brain als eigene App)

Wie bisher: jede Datei eine Übergabe ins Fach `eingang-familienakte`, dazu die Begleitdatei `familienakte-uebergabe.json`
(`vertrag: "familienakte-uebergabe/1"`, `quelle: "private-brain"`, höchstens 30 Einträge, 64 KiB). Zuordnung über `name` + `sha256`.
Das gilt für Mails **und** für Dateien, die in Private Brain hinzugefügt wurden. Neu je Eintrag (freiwillig):

```json
{ "name": "Abschlag-November.pdf", "sha256": "…", "lebensbereich": "Wohnen", "dokumentart": "Rechnung", "hinweis": "…",
  "mail": { "konto": "…", "ordner": "INBOX", "messageId": "<…>", "von": "Stadtwerke <werk@beispiel.invalid>", "betreff": "Abschlag", "datum": "2026-11-12T08:00:00Z" } }
```

`mail` trägt Herkunft und Rückweg; mehrere Anhänge derselben Mail tragen dieselbe `mail`. Andere Felder werden nicht gelesen.

## 3. Was hier noch fehlt (ehrlich)

- Private Brain sendet `akte-bereit`/`akte-ablegen` noch nicht und kennt `akte-hallo`/`akte-mail-oeffnen` noch nicht: der Weg ist in der
  Familienakte mit gestellten Nachrichten geprüft (UI `akte-annahme`), nicht mit dem echten Postfach.
- Nach dem Zusammenführen dort: Hauptsitzung nennt den main-Commit, dann `node tools/pbmail-nachziehen.mjs --stand <Commit>` hier.
- Der Rückweg steht am Eingang; an der abgelegten Unterlage steht die Herkunft als Text in der Notiz, noch ohne Knopf.
- Derselbe Anhang aus mehreren Mails: die Akte meldet „ähnlich/dasselbe“ über ihre vorhandene Prüfung, führt die Rückwege aber nicht zusammen.
