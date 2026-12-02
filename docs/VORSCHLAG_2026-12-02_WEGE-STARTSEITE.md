# Vorschlag: Wege auf der Startseite entwirren (Gerätetest 02.12.2026)

Klaus am Tablet (2.28.92): „Das ist verwirrend hoch 5.“ Nichts davon ist gebaut – erst Klaus' Ja je Punkt.

| # | Was Klaus gesehen hat | Ursache im Code | Vorschlag |
|---|---|---|---|
| W1 | „Zuletzt wichtig“ steht zweimal: Kachel im blauen Feld (führt zum Tagebuch-Eintrag) und Karte darunter (andere Liste) | Kachel = neuester Eintrag aus „Was ist heute passiert?“; Karte = `cockpit.priorities` | Kachel umbenennen in „Zuletzt eingetragen“ – oder die Kachel springt auf die Karte „Zuletzt wichtig“ und klappt sie auf |
| W2 | „Arbeitsübersicht öffnen“ führt ins Cockpit, dort heißt nichts „Zuletzt wichtig“ | zwei Namen für dieselbe Seite | Knopf heißt „Cockpit öffnen“ (wie oben rechts im blauen Feld) und springt dort auf „Prioritäten“ |
| W3 | „Abgleich durchführen“ (Kasten „Datentresor & Sicherung“) öffnet „Neue Unterlage ablegen“ bzw. die Eingangszentrale – „was bringt dieser Abgleich?“ | Rest des alten Online-Dokumentenwegs (`startComparison`, Status „hochgeladen → abgleich_offen“); für die lokale Akte gibt es dabei nichts abzugleichen | Knopf entfernen; „Datentresor prüfen“ (mit bleibendem Ergebnis, seit heute) übernimmt seinen Platz |
| W4 | „Erinnern lassen“ im Tagebuch-Eintrag öffnet ein eigenes Erinnerungsfenster; die Glocke oben kann dasselbe „etwas besser“ | zwei Fenster für eine Sache | „Erinnern lassen“ öffnet dasselbe Fenster wie die Glocke, mit dem Eintrag schon verknüpft |
| W5 | Assistenz › „Gemeinsamer Familienakten-Kern – Was möchtest du klären?“: unklar, wofür; dasselbe kann das ✦-Fenster | zweiter Eingang für dieselbe Frage | Kasten geht im ✦-Fenster auf: „Was möchtest du klären?“ öffnet ✦ mit dem Vorgang schon gewählt |
| W6 | „8 Schritte, bis ich eine E-Mail schreiben kann“ – „Ich möchte E-Mail schreiben, bring mich dahin“ | es gibt keinen Wegweiser | ✦-Fenster als Wegweiser, **ohne KI und ohne Netz**: Wunsch tippen oder sprechen („E-Mail schreiben“, „Unterlage ablegen“, „Sicherung machen“, „OneDrive“) → Liste der passenden Ziele aus dem Menü und den Kästen → ein Tipp springt hin und markiert. Mit Claude: dieselben Ziele als Vorschlag „Dorthin springen“ |

Gebaut am 02.12. (PR „Gerätetest 02.12.“): Einträge in „Zuletzt wichtig“ zeigen den echten Titel und springen zur Unterlage; jeder
„Bitte zuerst … verbinden“ springt direkt an den Kasten (Tablet: Pro-Tresor; OneDrive am Tablet: Cloud-Ordner).
