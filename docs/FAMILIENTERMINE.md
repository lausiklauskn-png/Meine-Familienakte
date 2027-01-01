# Familientermine (Entwurf 1, 01.01.2027)

Klaus 01.01.2027: „wenn ich unterwegs bin und nur den Notizblock benutze und mit jemandem einen Termin absprechen möchte … dass meine Familie auch sieht, welchen Termin ich gerade abgemacht habe und den sozusagen bestätigt oder zurückruft“.
Gilt für Familienakte, Private Akte und Notizblock. **Noch nicht gebaut.** Offen ist Klaus' Antwort, ob nur freigegebene Termine zu sehen sind (Vorschlag: ja).

## Was man sieht
- Am Termin ein Haken **„Familie“** (ab Werk aus). Nur was ihn trägt, geht hinaus. Ein privater Termin nie.
- Bei den anderen steht der Termin im Kalender mit „von Anna“ und zwei Knöpfen: **Passt** · **Passt nicht** (dazu ein kurzer Satz, wer mag).
- Bei Anna steht am Termin, wer geantwortet hat. Ändert sie Tag, Uhrzeit oder Titel, gelten alte Antworten nicht mehr: „noch keine Antwort auf die Änderung“.

## Format `familientermine-1` (nie ändern, Neues nur als neue Nummer)
Eigenes Fach auf dem Server. Name, Ausweis und Schlüssel kommen mit HKDF (Kennwort `familientermine-1`) aus dem langen Schlüssel des gemeinsamen Portemonnaies. Wer das teilt, braucht keine neue Verbindung. Die bestehenden Formate `private-akte-abgleich-1`, `notizblock-abgleich-1`, `kueche-abgleich-1` bleiben, wie sie sind.

Jedes Gerät schreibt **nur seinen eigenen Zettel** `g:<Gerät>`, so überschreibt niemand einen anderen:

```
{ v: 1, geraet, person, app,
  termine:   { <uid>: { n, titel, tag: "2027-03-04", zeit: "10:00"|null, bisTag, endeZeit, von: <person>, weg?: 1 } },
  antworten: { "<uid>|<person>": { zu: <n>, wort: "passt"|"passt-nicht", satz?, m } } }
```

- `uid`: feste Kennung des Termins (`uidVon`), auf allen Geräten derselben Person gleich. Stehen mehrere Zettel zum selben Termin da, gilt das höchste `n`; bei gleichem `n` und anderem Inhalt der Inhalt mit dem kleineren Fingerabdruck. Uhren entscheiden nie.
- `n` zählt bei jeder Änderung von Titel, Tag oder Zeit hoch (immer eins mehr als das höchste, das man kennt). Eine Antwort gilt nur für ihr `zu`. Ebenso zählt `m` die Antworten einer Person.
- **Fehlt ein Termin, ist er nicht gelöscht** (sieben Tage Ablauf). Nur `weg: 1` nimmt ihn bei den anderen weg. Haken „Familie“ weg = `weg: 1`.
- Hinaus gehen Titel, Tag, Uhrzeit, Name. Nie Notizen, Ort, Dokumente, Verknüpfungen.

## Nicht doppelt
- Ein fremder Familientermin wird **kein eigener Eintrag** der Akte und geht nicht mit den Briefen auf die eigenen anderen Geräte; die holen ihn selbst.
- In den Kalender des Geräts kommt er nur nach „Passt“, mit der Kennung aus seiner `uid`. Steht dort schon ein Eintrag mit dieser Kennung, entsteht kein zweiter, und keine App liest ihn als neuen Termin zurück.
- Termine, die selbst aus einem Gerätekalender geholt wurden (`geraet-…`), lassen sich freigeben, behalten aber ihre Herkunft.

## Proben, die es geben muss
Zwei Personen mit je zwei Geräten: freigeben, antworten, ändern (Antwort verfällt), Haken weg, Ablauf nach acht Tagen (nichts verschwindet), privat (geht nie hinaus, auch nicht nach dem Umschalten), beide ändern zugleich, derselbe Termin im Gerätekalender nur einmal.
