# Brief an die Sitzung Private Akte: ✦ „Direkt mit Claude“ – Anpassungen F1 bis F11

Von der Sitzung Familienakte, 01.12.2026 abends. Klaus hat die Vorschau gesehen und entschieden. Dieser Brief nennt die
Entscheidungen, damit die Private Akte (ein Co-Pilot für alle Tools, Brief dort
`docs/BRIEF_SITZUNG_2026-12-02_MIT-KI-ARBEITEN-COPILOT.md`) dasselbe bekommt.

- Vorschau (Handy und Tablet, sechs Punkte): Familienakte `docs/vorschau/claude-fenster-2.28.92.html`,
  als Seite https://claude.ai/artifact/GZ979XRNvzRHrnzKFnwsBr
- Gebaut wird in der Familienakte auf dem Zweig `ccr-bd258e98-qxamn7` (PR #279). **Stand beim Schreiben dieses Briefs: noch
  nichts davon ist gebaut.** Vor dem Nachziehen den Stand auf main der Familienakte lesen (CLAUDE.md dort).

## Was Klaus entschieden hat

| | Entscheidung |
|---|---|
| F1 | **Maske enger:** verdeckt wird nur, was zu einer Person gehört – Name und Vorname, Anschrift, Telefon, E-Mail-Adresse, Konto, Nummern (Steuer, Kasse, Ausweis, Kennzeichen), Geburtsdatum. **Lesbar bleiben** Bereiche, Titel, Betreff, Firmen, Behörden, Beträge, Daten. Ein Name gilt als Name, wenn Akte oder Profil ihn kennen oder eine Anrede bzw. ein Feldwort davor steht. Zwei großgeschriebene Wörter gelten nicht mehr von selbst als Name (Beleg vom Tablet: „⟦NAME-1⟧ / Befund“ in der Liste der Bereiche). Benannte Grenze, von Klaus angenommen: ein fremder Name ohne Anrede, den die Akte nicht kennt, bleibt lesbar. |
| F2 | Die enge Maske gilt für **alle KI-Wege**, nicht nur für das ✦-Fenster (eine Maske). |
| F3 | **„Profil“** steht neben „durch die Maske / offen“ und öffnet die Seite der Masken-Profile; Fenster und Gespräch bleiben. **„Wer ist wer?“** im Fenster zeigt je Platzhalter, was dahinter steht (bleibt auf dem Gerät, geht nie hinaus), je Zeile **„darf Claude sehen“**. Die Freigabe gilt dauerhaft, bis man sie zurücknimmt, und nur für „Direkt mit Claude“ (nicht für den Kopierweg zu anderen KIs). |
| F4 | **Geändert gegenüber der Vorschau:** Angaben aus Gesundheit lassen sich freigeben – mit Befehl an Claude und mit Erlaubnis. Es bleibt also beim Ja je Auftrag wie bisher; in „Wer ist wer?“ gibt es keine zusätzliche Sperre für Gesundheit. (Klaus: „Das muss auch möglich sein. Habe ich vorhin auch geschafft.“) |
| F5 | Unter „Was hat Claude gesehen und getan?“ ist Verdecktes **kräftig gelb**, selbst Freigegebenes grün unterlegt; ein Tipp auf Gelb zeigt nur auf dem Gerät, was dahinter steht. |
| F6 | **Bilder** per Einfügen, Hineinziehen oder Büroklammer, bis vier je Frage. Sie gehen unverdeckt hinaus; es reicht der gelbe Hinweis vor dem Senden, keine zusätzliche Rückfrage. Die App verkleinert das Bild und zeichnet es neu (ohne Aufnahmeort und Gerät). Das Protokoll hält fest, wie viele Bilder hinausgingen, nicht das Bild. |
| F7 | Zeile **„Offen: …“** über der Eingabe (Unterlage in der Vorschau, im Ausfüllen, in Workflow PDF, die offene Mail). Von selbst an, mit ✕ abwählbar. Claude erfährt zuerst nur Titel, Art, Bereich; den Inhalt liest Claude erst auf die Frage, mit Prüfung und Maske wie bisher. |
| F8 | Karten **„in Workflow PDF öffnen“** und **„in eine E-Mail legen“** (Schreibfenster mit Text und der Unterlage als Anlage). Erst nach dem Tipp springt die App dorthin; gesendet wird nur mit dem eigenen Tipp auf „Senden“. |
| F9 | **Löschen – geändert gegenüber der Vorschau (Klaus 01.12. abends):** Claude löscht nie. **Im Postfach:** sagt Klaus „lösche …“ (zum Beispiel „alle Newsletter“), setzt die App nur die **Haken** an den Mails, die Claude dafür hält. Klaus sieht drüber und tippt selbst auf den Mülleimer – das ist die zweite Kontrolle. **In der Akte** (ohne offenes Postfach): „E-Mails löschen“ meint die Kopien in der Akte; sie werden aus der Akte genommen, die Originale im Postfach bleiben unberührt. |
| F10 | Verschoben wird nur in Ordner, die es schon gibt; Claude legt keinen Ordner an. |
| F11 | Höchstens 20 Mails je Auftrag (verschieben, in die Akte geben, markieren). |

**F12 – Werkzeugliste zum Abhaken** (Klaus 01.12. abends, nach der Vorschau): eigener Brief
`docs/BRIEF_SITZUNG_2026-12-02_WERKZEUGLISTE-CLAUDE.md`. Nur angehakte Werkzeuge gehen an Claude; jedes neue Werkzeug kommt ausgeschaltet.

Weiter gilt unverändert: Claude schlägt nur vor; geändert wird an genau einer Stelle nach dem Tipp an der Karte; gesendet wird nie
von der App; was Warnungen trägt oder nicht geprüft ist, geht nicht hinaus; der Schlüssel steht in keiner Meldung.

## Woher es kommt (nicht nachbauen, nachziehen)

- **Kern** `lib/claudekern/` der Familienakte ist die Quelle (Werkzeuge, Vorschläge, Bilder, Protokoll). Private Brain Pro zieht ihn
  mit `tools/claudekern-nachziehen.mjs` und Pin nach; die Private Akte nimmt denselben Weg, den sie für den Kern schon hat oder
  nach ihrem Co-Pilot-Brief bekommt. Nie von Hand ändern.
- **Maske** `lib/maske.ts` der Familienakte ist die Quelle der engen Maske (über den Datei-Organizer bzw. den vorhandenen Pin).
- **Eigener Anschluss der Privaten Akte:** Fenster, „Wer ist wer?“, Zeile „Offen: …“, die Wege zu ihren Tools und die Haken im
  Postfach. Das Postfach ist dasselbe wie in Private Brain Pro; die Haken setzt die Familienakte über ihre eigene Brücken-Datei
  (`public/apps/fa-pbmail-bruecke.js`), ohne `pb-mail/` zu ändern.

## Proben und Grenzen

- Proben mit erfundenen Daten und gestellter Schnittstelle (Familienakte `tests/ui/_claude.mjs`), dazu je Zusicherung eine Gegenprobe.
- Keine Daten aus der Akte und kein Schlüssel in ein Repo oder in den Chat.
- Nichts ausgeben ohne Klaus' Wort. Sitzungseintrag nach Kimhub.

## Startauftrag

```
Repo Private-Akte, dazu Meine-Familienakte und Kimhub. Lies in der Familienakte CLAUDE.md (oberster Abschnitt zur Sammlung 2.28.92)
und docs/BRIEF_SITZUNG_2026-12-02_PRIVATE-AKTE-CLAUDE-F1-F11.md, dazu im eigenen Repo docs/BRIEF_SITZUNG_2026-12-02_MIT-KI-ARBEITEN-COPILOT.md.
1. Prüfen, was davon in der Familienakte schon auf main ist. Nur von main nachziehen (Kern lib/claudekern/, Maske lib/maske.ts), mit Pin.
2. F1–F11 im Co-Piloten der Privaten Akte anschließen: enge Maske für alle KI-Wege · „Profil“ und „Wer ist wer?“ mit „darf Claude sehen“
   (Gesundheit bleibt mit Ja je Auftrag freigebbar) · Gelb im Protokoll · Bilder (bis vier, mit Hinweis) · Zeile „Offen: …“ und die Wege
   „in Workflow PDF öffnen“ / „in eine E-Mail legen“ · im Postfach verschieben und in die Akte geben als Karten; „löschen“ setzt nur
   die Haken, den Mülleimer tippt Klaus selbst; in der Akte nimmt „löschen“ nur die Kopie aus der Akte.
3. Proben mit erfundenen Daten, Claude gestellt, je Zusicherung eine Gegenprobe. Nichts ausgeben ohne Klaus' Wort.
4. Sitzungseintrag am Ende nach Kimhub.
```
