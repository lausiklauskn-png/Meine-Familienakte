# Akte ohne Portemonnaie abgleichen (ab 2.28.170, Stand 02.01.2027)

Klaus: Tablet und Computer gleichen die Familienakte ab, aber ohne Portemonnaie; das Portemonnaie teilt er getrennt zwischen Tablet und Handy, mit eigenem QR-Code. Seither sind Akte (Briefe, Termine, Notizen) und Portemonnaie **zwei Verbindungen**. Code: `plan` in `lib/verbinden-qr.ts`, `app/server-abgleich.ts`, `app/verbinden-qr.tsx`, Karte `app/server-abgleich-karte.tsx`.

## Format
- **Übergabe** (`Paket.akte`, nur nach dem Ja am gebenden Gerät): `{ w, f, s, k }` = Schlüssel der Akte (32 Byte hex, aus langem Schlüssel und Code gerechnet, Einweg), Folge, eigener Server oder leer, Kennzeichen des Codes.
- **Auf dem Gerät:** ein Eintrag `<Akte>|akte` in der Datenbank des Abgleichs (`FamilienakteServer1`), hinter einem Riegel, den der Browser nicht herausgibt. Das gebende Gerät bekommt ihn nach dem Ja des anderen ebenfalls. Gibt es ihn, kommt der Schlüssel der Akte von dort, sonst wie immer aus Portemonnaie und Code (`quelle`).
- **Auf dem Server:** derselbe Platz wie bisher. Wer schon mit „alles“ verbunden ist, merkt nichts, und nichts geht neu hinaus.
- **Begrüßung:** `akte` (Kennzeichen des Abgleichs, leer = aus), `eigen`. **Zettel:** `geld` (Kennzeichen „dasselbe Portemonnaie“, nur innerhalb dieser Akte vergleichbar, leer = keines).

## Regeln
- ⛔ **Nie den Code mitgeben.** Er kann zugleich der Gerätecode des Portemonnaies sein und öffnete es. Ebenso nie dessen langen Schlüssel oder Fach.
- ⛔ **Nie zwei Akten mischen.** Gleichen beide Geräte ihre Akte schon ab, aber nicht miteinander, sagt die App das. Ein neuer Code entsteht nur, wenn der Server eben geantwortet hat und kein anderes Gerät einen hat.
- **Wer gibt?** Jede der zwei Verbindungen hat ihre Richtung; zeigen sie auseinander, gibt das Gerät, das den QR-Code zeigt. Haben beide ein eigenes Portemonnaie und kann nur eines zu seiner Familiengruppe dazuholen, geht diese vor (wie vor 2.28.170): das andere gehört oft einem anderen Menschen.
- **Verknüpfungen von Buchung und Beleg** gehen nur zwischen Geräten mit demselben Portemonnaie. Sonst schickt die App sie nicht und legt Empfangenes (von älteren Geräten) ohne sie ab. ⛔ Nur weglassen, nie als gelöst vermerken. Kommt später dasselbe Portemonnaie dazu, werden die Stände noch einmal geholt (`Merk.geld`).
- **Bons von einem Gerät ohne gemeinsames Portemonnaie** bekommen beim Ablegen den Vermerk „fremd“ im Haushaltsbuch: nie gefragt, nie gezählt, von Hand wählbar. Abgelegte Bons und Kontoauszüge sind Unterlagen und gehen mit, samt Notiz mit Betrag; das steht vor dem Ja.
- **Beenden:** die Akte in „Tresor & Backup“, das Portemonnaie im Portemonnaie. Keines schaltet das andere ab.
- **Familiengruppe:** kommt über den Zettel der eigenen Geräte. Eine beginnen kann nur ein Gerät mit Portemonnaie-Verbindung.

## „Für alle Geräte beenden“ am Portemonnaie
Der Server hängt den Platz der Akte an das Portemonnaie, neben dem er angelegt wurde, und beendet ihn mit, für immer. Die App sagt es vorher mit den Namen der Geräte. Danach rechnen alle Geräte mit eigener Verbindung denselben nächsten Platz (`folge`): das erste, das wieder ein Portemonnaie hat, legt ihn von selbst an, die anderen finden ihn beim nächsten „Jetzt abgleichen“, beim erneuten Scannen oder spätestens nach einem Tag. Bis dahin steht in der Karte, was zu tun ist. Von selbst wird ein beendeter Platz höchstens einmal am Tag gefragt, denn der Server zählt jede solche Frage als Fehlversuch und sperrt sonst den ganzen Anschluss. Geräte, die über „alles“ verbunden sind (ohne eigene Verbindung), müssen neu verbunden werden wie bisher.

## Ältere Fassungen
Fehlt `akte` in der Begrüßung, gelten genau die bisherigen Rollen, „Nur Familienakte“ wird nicht angeboten, und wo es nötig wäre, sagt die App „ältere Fassung, aktualisieren“. Ältere Geräte im selben Abgleich laufen weiter. Sie warnen nicht vor „Für alle Geräte beenden“.

## Grenzen
- Ein Bon aus einem fremden Portemonnaie, der über ein drittes Gerät weiterreist, kann dort nach sieben Tagen einmal eine Frage auslösen.
- Ein Gerät ganz ohne Portemonnaie-Verbindung kann einen Platz nutzen, aber keinen anlegen.

Proben: `scripts/run-verbinden-qr-tests.mjs`, `scripts/run-server-abgleich-tests.mjs`, `tests/ui/nur-akte-170.test.mjs`, `tests/ui/nur-akte-alt-170.test.mjs` (`ALT_DIST` = Bau der vorigen Fassung), Gestell `tests/ui/_verbinden-geraete.mjs`.
