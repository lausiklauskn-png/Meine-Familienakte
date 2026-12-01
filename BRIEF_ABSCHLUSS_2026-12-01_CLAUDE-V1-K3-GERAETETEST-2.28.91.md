# Abschlussbrief 01.12.2026 – Direkt mit Claude: K1 bis K3, V1, Private Brain Pro, erster Gerätetest

Zweiter und letzter Brief dieser Sitzung (der erste, K1/K2, liegt unter `docs/briefe-archiv/`).

## Ergebnis

| Was | Wo | Stand |
|---|---|---|
| K1 Direkt mit Claude, K2 Vorschläge, Modellwahl, ✦-Fenster schwebend | Familienakte #274 | **2.28.89 veröffentlicht** (Android, Windows, Marktplatz) |
| V1 „Gibt es Post?“, K3 Mail suchen/lesen/Entwurf | Familienakte #276 | **2.28.90 veröffentlicht** |
| Eil-Korrektur aus Klaus' Gerätetest | Familienakte #277 | **2.28.91 veröffentlicht** (Nachweis `docs/VEROEFFENTLICHUNG-2.28.91.json`) |
| ✦ „Mit KI arbeiten“ (Kopieren für jede KI · Direkt mit Claude), Kern mit Pin | Private Brain Pro #182 | **1.0.64 veröffentlicht** |
| Update aus der App repariert (Liste auf family-projekt.de), Rückfall auf GitHub | Private Brain Pro #183 | auf main; Liste für 1.0.64 liegt auf dem Server; Rückfall kommt mit 1.0.65 |
| Brief „ein Co-Pilot in der Private Akte“ | Private-Akte #136 | auf main (`docs/BRIEF_SITZUNG_2026-12-02_MIT-KI-ARBEITEN-COPILOT.md`) |

**Erster echter Lauf:** Klaus hat am Abend am Tablet mit eigenem Schlüssel gefragt (Opus 5.5, Haiku 5.5, Maske und offen, Gesundheit
gesperrt, „Gibt es Post?“). „Direkt mit Claude“ läuft gegen die echte Schnittstelle. Die Zeile „nie gegen die echte Schnittstelle
gelaufen“ gilt damit nicht mehr; die Mail-Werkzeuge (Postfach suchen, lesen, Entwurf) sind am Gerät noch nicht bestätigt.

## Was der Gerätetest gezeigt hat (alles in 2.28.91 behoben)

1. Die Wahl „durch die Maske / offen“ sprang nach jedem Abschicken zurück – sie bleibt jetzt, bis man umstellt.
2. ✦-Fenster und ✦-Knopf lagen unter dem offenen Postfach und unter „Ausfüllen“ – sie liegen jetzt über allem.
3. Der Schlüssel war nach dem Update weg (hing am offenen Pro-Tresor) – er bleibt jetzt verschlüsselt im Speicher der App.
4. Es war nicht zu sehen, dass Claude rechnet – drei große drehende Punkte mit Zeit an der Stelle der Antwort.
5. Die Kosten sahen falsch addiert aus (jeder Auftrag aufgerundet auf 0,01 €) – kleine Beträge stehen mit drei Stellen da.
6. Private Brain Pro 1.0.63 konnte das Update nicht laden: im Manifest stand der Schlüssel für den Server, die Liste wurde aber nur
   beim falschen Kanal hochgeladen. Behoben im Ablauf; die Liste für 1.0.64 ist nachgeliefert.

## Prüfliste am Gerät (2.28.91) – zuerst testen, Befunde gehen vor

Gebaut und mit gestellten Daten geprüft, am Tablet noch nicht bestätigt. Jede Zeile einmal durchgehen; was nicht stimmt, wird vor
allem Neuen behoben.

1. **Immer vorn:** ✦-Knopf und ✦-Fenster bleiben sichtbar und bedienbar auf der Startseite, bei offenem Postfach, in der Ansicht einer
   Unterlage (Auge/Vorschau), in „Ausfüllen“, in Workflow PDF und über jedem anderen Fenster – klein, normal und im Vollbild. Das
   Gespräch bleibt dabei dasselbe.
2. **Wahl bleibt:** „offen“ wählen, abschicken, Fenster schließen und öffnen, App neu starten – es steht weiter „offen“ (und umgekehrt).
3. **Schlüssel bleibt:** einmal neu eintragen; danach App schließen, Tresor gesperrt lassen, nächstes Update einspielen – der
   Schlüssel ist noch da.
4. **„Claude rechnet“** ist deutlich zu sehen (drei drehende Punkte, Zeit), auch im kleinen Fenster; kleine Beträge stehen mit drei
   Stellen da und passen zur Tagessumme.
5. **E-Mail:** Postfach öffnen, im ✦-Fenster „Such im Postfach nach …“ – Claude findet Mails und liest eine; „E-Mail schreiben“ –
   die Karte öffnet nach dem Tipp das Schreibfenster mit dem Entwurf; gesendet wird nur mit dem eigenen Tipp auf „Senden“.
6. **„Gibt es Post?“** mit einer echten Mail: im Postfach „In die Akte“, dann fragen – Claude schlägt Bereich (und Frist) vor,
   „Bestätigen“ legt ab; „Aussortieren“ lässt sich zurücknehmen.
7. **Vorschläge:** eine Frist, eine Notiz, ein anderer Bereich – bestätigen, in der Akte nachsehen, „Rückgängig“.
8. **Gesundheit:** bleibt gesperrt, bis das Ja für diesen Auftrag kommt.
9. **Private Brain Pro:** Update über die Versionsnummer lädt 1.0.64; ✦-Knopf da und versetzbar; „Kopieren und einfügen“ (Claude,
   ChatGPT, Gemini); „Direkt mit Claude“ (dafür „Nur EU-Anbieter zulassen“ ausschalten), Entwurf einer Mail ins Schreibfenster.

## Klaus' Sammlung für die nächste Fassung (2.28.92) – nicht gebaut, erst Vorschau

1. **Maske enger fassen:** nur Angaben zu Personen verdecken (Namen, Anschrift, Telefon, Konto, Nummern); Bereiche, Titel, Betreff,
   Firmen und Behörden bleiben lesbar. Beleg vom Tablet: in der Liste der Bereiche stand „⟦NAME-1⟧ / Befund“.
2. **„Profil“ neben „durch die Maske / offen“:** springt zu Sicherheitscenter › „Profile für die Maske“; das Fenster bleibt offen.
3. **„Wer ist wer?“ im ✦-Fenster** (geht nie hinaus): Name 1 = …, Konto 1 = …; je Zeile „darf Claude sehen“ (dauerhaft freigeben, etwa
   den eigenen Namen und das eigene Konto zum Ausfüllen). Unter „Was hat Claude gesehen?“ Verdecktes deutlich gelb.
4. **Bilder** per Einfügen oder Hineinziehen ins ✦-Fenster (gehen unverdeckt hinaus, mit Hinweis).
5. **Spracherkennung ohne Google:** Claudes Schnittstelle nimmt keine Sprache an; der Weg ist „Auf dem Gerät“ (Whisper) – kurzer Weg
   vom ✦-Fenster dorthin.
6. **Claude kennt, was offen ist** (Unterlage in Vorschau/„Ausfüllen“/Workflow PDF, die offene Mail) und schlägt vor „in Workflow PDF
   öffnen“ / „in eine E-Mail legen“ und springt nach dem Tipp dorthin.
7. **Im Postfach, direkt aus dem geöffneten Postfach** (dasselbe Fenster, dasselbe Gespräch): Mails verschieben, sortieren und „in die
   Akte geben“ als Vorschlag-Karten. **Löschen nur auf ausdrückliche Anweisung** („diese und jene Mails löschen“) und nur genau die
   genannten – nie von sich aus; mehr erst, wenn Klaus es ausdrücklich erweitert. Jede Tat erst nach „Bestätigen“ an der Karte.
8. **Private Brain Pro 1.0.65:** ausgewählte Mails › „Weitere Aktionen“ › „An Familienakte senden“ (ganz als `.eml` mit Anhängen über den
   Pro-Tresor); ✦-Knopf am Gerät prüfen.
9. **Private Akte:** dasselbe als **ein** Co-Pilot für alle Tools (Brief dort, Gesamtplan 3a).

## Benannte Grenzen

- Für die fünf Änderungen der 2.28.91 sind keine Gegenproben einzeln gefahren (die Proben selbst sind grün; für den Update-Rückfall
  in Private Brain Pro gibt es eine).
- Der Schlüssel ist jetzt durch den eigenen Speicher der App geschützt, nicht mehr durch das Passwort des Pro-Tresors (Klaus' Wort).
- 2.28.90 und 2.28.91 wurden von main ausgegeben, sobald der Inhalt (Baum) dem vollständig grün geprüften PR-Stand entsprach; der
  main-Lauf von 2.28.90 war danach ebenfalls grün.
- Ob das Update in Private Brain Pro 1.0.63 jetzt über die Versionsnummer lädt, kann nur Klaus am Tablet bestätigen (der Server ist
  aus der Sitzung nicht erreichbar; der Ablauf hat die Liste selbst von außen nachgeprüft).
- Datenschutzseite: zwei Sätze nachgezogen („offen“ bleibt; Ablageort des Schlüssels) – Klaus' Blick offen.

## Stundennachweis (gemessen)

| | UTC | Ortszeit |
|---|---|---|
| Sitzungsbeginn (erste Nachricht) | 14:11 | 15:11 |
| K1, K2, schwebendes Fenster (erster Brief) | 16:13 | 17:13 |
| 2.28.89 veröffentlicht und geprüft | 18:06 | 19:06 |
| 2.28.90 und Private Brain Pro 1.0.64 veröffentlicht | 19:25 | 20:25 |
| 2.28.91 veröffentlicht und geprüft, dieser Brief | 20:45 | 21:45 |

Ein Block von 6 Stunden 34 Minuten ohne Lücke über 30 Minuten, aus dem Sitzungsverlauf. Darin liegen Wartezeiten auf Prüf- und
Ausgabe-Läufe (zusammen rund zweieinhalb Stunden), in denen Klaus am Tablet getestet und Befunde geschickt hat. Klaus' eigene Angabe
geht vor.

## Startauftrag für die nächste Sitzung

```
Repo Meine-Familienakte, dazu Privat-Brain-Pro und Kimhub. Lies CLAUDE.md (Abschnitt „Gerätetest am Tablet, Eil-Korrektur 2.28.91“
mit Klaus' Sammlung) und BRIEF_ABSCHLUSS_2026-12-01_CLAUDE-V1-K3-GERAETETEST-2.28.91.md.
Stand: Familienakte 2.28.91 und Private Brain Pro 1.0.64 sind veröffentlicht; „Direkt mit Claude“ läuft bei Klaus am Tablet.
1. Mit Klaus die „Prüfliste am Gerät (2.28.91)“ aus dem Brief durchgehen (immer vorn – auch in der Ansicht einer Unterlage und bei
   offenem Postfach; Wahl bleibt; Schlüssel bleibt; „Claude rechnet“; Mail suchen, lesen, Entwurf; „Gibt es Post?“; Update von
   Private Brain Pro). Was dabei nicht stimmt, zuerst beheben.
2. Vorschau (HTML, Handy und Tablet) für die Sammlung, in dieser Reihenfolge: Maske enger fassen · Knopf „Profil“ und Liste
   „Wer ist wer?“ mit „darf Claude sehen“ · gelbe Markierung im Protokoll · Bilder einfügen · offene Unterlage/Mail als Zusammenhang
   mit „in Workflow PDF öffnen“ / „in eine E-Mail legen“ · Mail-Vorschläge (löschen, verschieben, in die Akte).
3. Nach Klaus' Ja bauen (Kern lib/claudekern/ ist die Quelle; danach in Privat-Brain-Pro mit tools/claudekern-nachziehen.mjs nachziehen).
4. Private Brain Pro 1.0.65: „An Familienakte senden“ für ausgewählte Mails; Update-Rückfall ist schon auf main.
Keine Daten aus der Akte und kein Schlüssel in ein Repo oder in den Chat. Proben mit der Beispielfamilie, Claude gestellt
(tests/ui/_claude.mjs). Nichts ausgeben ohne Klaus' Wort. Sitzungseintrag am Ende nach Kimhub.
```
