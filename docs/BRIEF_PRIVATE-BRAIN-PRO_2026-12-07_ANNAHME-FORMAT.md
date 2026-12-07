# Annahme aus Private Brain Pro: welches Format die Familienakte annimmt (07.12.2026)

Es gilt das Protokoll von Private Brain Pro (dort `docs/ARBEITSTISCH.md`, `assets/akte.js`, Zweig `claude/n2-arbeitstisch`, PR #204) –
festgelegt von der Hauptsitzung. Die Familienakte hat sich daran angeglichen; ein eigenes Format gibt es nicht.
Kern mit allen Prüfungen hier: `lib/akte-annahme.ts`.

## Im Rahmen (Postfach `public/apps/pb-mail/`)

| Nachricht | Richtung | Was die Familienakte tut |
| --- | --- | --- |
| `akte-bereit` `{ app, protokoll }` | Private Brain → Akte | antwortet mit `akte-hallo` (sendet es auch von selbst beim Laden des Rahmens) |
| `akte-hallo` | Akte → Private Brain | `{ akte: "familienakte", name: "Familienakte", protokoll: 1, bereiche[], orte[] }`; `orte` = Android-Freigaben (zweiter Ort, gemerkte Laufwerke), nur `content://`, höchstens 20 |
| `akte-ablegen` `{ id, quelle, dateien[] }` | Private Brain → Akte | je `datei` (File) ein **eigener Eingang** mit Vorschlag (`bereich`) und Hinweis (`titel`, `datum`, `absender`, `notiz`); `herkunft` der Mail als Herkunft |
| `akte-abgelegt` `{ id, ok, text }` | Akte → Private Brain | `ok: true`, sobald die Dateien im Eingang gespeichert sind; sonst `ok: false` mit Satz |

- Grenzen der Akte: höchstens 30 Dateien je Nachricht, je Datei 20 MB; leere Dateien und solche ohne brauchbaren Namen werden ausgelassen
  und im `text` gezählt, der Rest kommt an (`ok: true`). Ohne eine einzige brauchbare Datei: `ok: false`.
- **Die Familienakte legt nicht selbst in den Bereich ab.** „Abgelegt“ heißt hier: liegt im Eingang mit Vorschlag; geprüft und abgelegt
  wird dort (Filter „Nur aus Private Brain Pro“). Der `text` sagt das („… liegen im Eingang der Familienakte …“).
- Rückweg „Mail öffnen ›“: die Akte öffnet ihren Postfach-Rahmen mit `#pb-mail=<JSON a,f,v,u,m>` (UID als Zahl). Aus `rueckweg` liest sie
  nur den Anker, nie die Adresse.

## Über den Pro-Tresor (Private Brain als eigene App)

Je Datei eine Übergabe `familienakte-uebergabe/1`, dazu eine `familienakte-uebergabe.json`. Die Einträge dürfen neben `lebensbereich`,
`dokumentart`, `vorgang`, `hinweis` jetzt `titel`, `datum` (`JJJJ-MM-TT`) und `herkunft` (`art: "mail"`, `von`, `betreff`, `datum`,
`messageId`, `rueckweg`) tragen. `titel` und `datum` stehen im Hinweis des Vorschlags, `herkunft` als Herkunft mit Rückweg.

## Offen

- Bis zum Nachzug (`node tools/pbmail-nachziehen.mjs --stand <Commit>`) sendet das Postfach im Rahmen die Nachrichten nicht; geprüft ist
  mit Nachrichten in der Form von Private Brain (UI `akte-annahme`).
- Der Rückweg steht am Eingang; an der abgelegten Unterlage steht die Herkunft als Text in der Notiz, noch ohne Knopf.
- `validity`/`uid` kommen über den Pro-Tresor nur mit, wenn sie im `rueckweg` stehen.
