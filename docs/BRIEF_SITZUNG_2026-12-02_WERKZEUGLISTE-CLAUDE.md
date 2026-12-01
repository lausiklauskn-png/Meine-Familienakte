# Brief: Werkzeugliste zum Abhaken für „Direkt mit Claude“ (F12)

Von der Sitzung Familienakte, 01.12.2026 abends. Ergänzt `docs/BRIEF_SITZUNG_2026-12-02_PRIVATE-AKTE-CLAUDE-F1-F11.md`.
Für die Sitzung Private Akte (und jede andere App mit dem Claude-Kern): genauso bauen wie in der Familienakte.

## Klaus' Auftrag

„Gib mir eine mögliche Werkzeugliste, die eingefügt wird und auf die Claude zugreifen kann, wenn ich ihm den entsprechenden Befehl
gebe. Ich möchte das Abhaken dieser Werkzeugliste, und nur wenn die aktiviert sind, kann Claude das auch umsetzen.“

Hintergrund: Claude bekommt mit einem Satz im Chat kein neues Werkzeug. Er kann nur, was die App ihm fest mitgibt. Welche davon
gelten, bestimmt Klaus mit Haken.

Klaus dazu: „Auf Deutsch gesagt: eine nicht aktivierte Werkzeugliste, die aktiviert wird, je nach Bedarf.“ Also: was es heute schon
gibt und läuft, bleibt an; **jedes neue Werkzeug kommt ausgeschaltet** und wird bei Bedarf angehakt.

## Die Liste

| | Werkzeug (Name für Klaus) | im Kern | ab Werk |
|---|---|---|---|
| **Lesen** | In der Akte suchen | `suchen` | an |
| | Unterlage lesen | `unterlage_lesen` | an |
| | Überblick über die Akte | `uebersicht` | an |
| | Eingang ansehen („Gibt es Post?“) | `post_nachsehen` | an |
| | Im Postfach suchen | `mail_suchen` | an |
| | Mail lesen | `mail_lesen` | an |
| **Vorschlagen** (Karte, erst nach „Bestätigen“) | Frist oder Aufgabe eintragen | `termin_vorschlagen` | an |
| | Notiz ins Tagebuch | `notiz_vorschlagen` | an |
| | Unterlage einordnen | `einordnen_vorschlagen` | an |
| | Eingang ablegen oder aussortieren | `post_vorschlagen` | an |
| | E-Mail entwerfen (auch mit Anlage) | `mail_vorschlagen` | an |
| **Neu, bei Bedarf anhaken** (Karte, erst nach „Bestätigen“) | In Workflow PDF öffnen | neu | **aus** |
| | Mails verschieben | neu | **aus** |
| | Mail in die Akte geben | neu | **aus** |
| | Mails zum Löschen markieren (setzt Haken im Postfach; den Mülleimer tippt Klaus) | neu | **aus** |
| | Aus der Akte nehmen (Kopie; lässt sich zurückholen) | neu | **aus** |
| **Neu, mit Haken und Go** (zwei Stufen) | E-Mail senden | neu | **aus** |
| | Mails in den Papierkorb legen | neu | **aus** |

Die Namen der neuen Werkzeuge im Kern stehen nach dem Bau in `lib/claudekern/werkzeuge.ts` der Familienakte; dort nachlesen, nicht raten.

Möglich für später, nicht gebaut: Im Internet recherchieren · Dokument aus dem Internet holen (beides unten) · Person, Absender oder Vorgang zuordnen · Termin in den verbundenen Kalender · Erinnerung setzen ·
Unterlage umbenennen · Newsletter abmelden · Mail als gelesen markieren · „Ausfüllen“ vorschlagen.

## Senden und Löschen: Haken und Go (Klaus 01.12. abends)

Klaus: „Er soll auch E-Mails bearbeiten können und er soll auch E-Mails versenden können. Allerdings nur, wenn er mein Go bekommt oder
wenn ich das Werkzeug aktiviert habe und explizit nochmal gesagt habe, dass er es machen darf. Er darf auch gern darum bitten.“

Das **ersetzt** die bisherige Regel „es gibt kein Werkzeug, das sendet oder löscht“ – aber nur hinter zwei Stufen:

1. **Haken** in der Werkzeugliste (ab Werk aus).
2. **Go je Tat:** Claude bittet mit einer Karte („E-Mail senden an …“, „3 Mails in den Papierkorb“); die App sendet oder verschiebt erst
   nach dem Tipp auf den Knopf der Karte („Jetzt senden“, „In den Papierkorb“). Das Go ist der Tipp, nicht ein Satz im Chat: einen Satz
   könnte auch eine fremde Mail vortäuschen, einen Tipp nicht.

Dazu: gesendet wird über das Konto des Postfachs, genau der Text der Karte; nach unklarem Ergebnis wird nie von selbst wiederholt.
„Papierkorb“ heißt Papierkorb beim Anbieter, nie endgültig. „Alle bestätigen“ gilt für diese zwei nie. Ohne Haken bleibt es wie bisher:
Entwurf ins Schreibfenster, Haken an den Mails.

## Der Werkzeugkasten gehört der App, nicht einer KI (Klaus 01.12. abends)

Klaus: „Dieser Werkzeugkasten soll jede KI bekommen, die innerhalb der App arbeiten möchte. Auch ChatGPT oder Gemini, je nachdem,
was ein anderer Nutzer für einen Anbieter wählt.“

- Liste, Haken, Go, Schleuse, Maske und Protokoll liegen im Kern und in der App. Sie hängen an keinem Anbieter.
- Heute gibt es eine Tür: Claude mit eigenem Schlüssel. **Nicht gebaut:** weitere Anbieter. Jeder braucht einen eigenen Boten, der
  Fragen, Werkzeug-Aufrufe und Antworten in die Form dieses Anbieters übersetzt, und den eigenen Schlüssel des Nutzers bei diesem
  Anbieter. Der Kern darf dafür keine Namen oder Formen eines Anbieters in Werkzeugliste, Haken oder Protokoll tragen.
- Für die Bausitzung, die den zweiten Anbieter anschließt: zuerst eine Vorschau der Anbieter-Wahl, dann ein Bote je Anbieter mit
  denselben Proben wie für Claude (gestellte Schnittstelle), keine zweite Werkzeugliste.

## Internet: recherchieren und ein Dokument hereinholen (Klaus 01.12. abends) – nicht gebaut, eigene Stufe

Klaus: „Ein Werkzeug fehlt noch: direkter Internetzugang für Recherche. Wenn ich Dokumente benötige für ein Schreiben an eine Behörde,
möchte ich Claude sagen: hole mir dieses Dokument herein, um es auszufüllen. Oder: Recherche über neue Gesetze, entwirf dann eine
E-Mail zum Thema.“ („E-Mail schreiben“ gibt es: „E-Mail entwerfen“ ist an, „E-Mail senden“ kommt mit Haken und Go.)

Zwei Werkzeuge für die Liste, beide ab Werk aus:

| Werkzeug | Was es tut | Was vorher zu klären ist |
|---|---|---|
| Im Internet recherchieren | Die KI sucht und liest öffentliche Seiten und nennt die Quellen. | Die Suche läuft beim Anbieter der KI, nicht in der App: Suchwörter gehen hinaus (mit Maske nur Platzhalter). Fremde Seiten kommen dabei **nicht** durch die Prüfliste der App – eine Seite kann Anweisungen an eine KI enthalten. Suchen kosten zusätzlich und gehören in die Kostenzeile. |
| Dokument aus dem Internet holen | Vorschlag-Karte mit der Adresse; nach dem Tipp lädt die **App** die Datei, prüft sie wie jeden Eingang und legt sie in den Eingang (zum Ausfüllen in Workflow PDF). | Zweiter Netzweg der App neben dem Boten (fragt den Internetschalter). Nur https, nur nach Tipp, Größe begrenzt, Prüfung vor dem Öffnen. In der Web-App (PWA) verbieten viele Seiten den Abruf; dort bleibt der Link zum Selbst-Laden. |

Reihenfolge für die Bausitzung: erst Vorschau (Karte mit Quellen, Karte „Dokument holen“, Kostenzeile), dann Kern (Server-Werkzeug des
Anbieters als eigener Eintrag der Liste, Kosten je Suche), dann der Abruf in der App mit Proben und Gegenproben.

## So wird es gebaut

1. **Ort:** im ✦-Fenster unter „Einstellungen“ ein Abschnitt „Werkzeuge“ – je Werkzeug ein Haken mit seinem Namen, in den drei Gruppen
   oben; Erklärung hinter „?“. Gemerkt je Gerät. Ein neues Werkzeug einer späteren Fassung kommt immer ausgeschaltet dazu.
2. **Nur Angehaktes geht an Claude:** der Kern bekommt die Liste der eingeschalteten Werkzeuge und schickt Claude nur deren
   Beschreibung. Ein ausgeschaltetes Werkzeug sieht Claude nicht.
3. **Zweiter Riegel im Kern:** ruft Claude trotzdem ein ausgeschaltetes Werkzeug, weist der Kern den Aufruf ab („ausgeschaltet“),
   bevor die App etwas tut. Die Liste im Kern bleibt fest; die Haken können nur wegnehmen, nie etwas hinzufügen.
4. **Claude sagt, was fehlt:** die Namen der ausgeschalteten Werkzeuge gehen als feste Zeile in die Lage zur Frage (nicht in die
   gleichbleibende Anweisung). Verlangt Klaus etwas, dessen Werkzeug aus ist, nennt Claude das Werkzeug und den Ort des Hakens.
5. **Unverändert:** jede Tat erst nach dem Tipp an der Karte; ohne Haken und Go wird nichts gesendet und nichts in den Papierkorb gelegt; Gesundheit nur nach Ja.
6. **Proben:** ausgeschaltetes Werkzeug steht nicht in der Anfrage · ein Aufruf wird abgewiesen und nichts geschieht · Haken bleibt
   nach Neustart · ab Werk sind alle neuen aus und die bisherigen an. Je Zusicherung eine Gegenprobe.

## Startauftrag (Zusatz)

```
Zusatz zum Brief F1–F11: Werkzeugliste zum Abhaken (F12) nach docs/BRIEF_SITZUNG_2026-12-02_WERKZEUGLISTE-CLAUDE.md der Familienakte.
Im ✦-Fenster unter „Einstellungen“ der Abschnitt „Werkzeuge“ mit einem Haken je Werkzeug (drei Gruppen: Lesen · Vorschlagen ·
Neu, bei Bedarf anhaken). Nur Angehaktes geht an Claude; der Kern weist den Aufruf eines ausgeschalteten Werkzeugs ab. Was es bisher
gab, bleibt an; jedes neue Werkzeug kommt ausgeschaltet (Klaus: „eine nicht aktivierte Werkzeugliste, die aktiviert wird, je nach Bedarf“). Kern von main der Familienakte nachziehen, nicht nachbauen.
```
