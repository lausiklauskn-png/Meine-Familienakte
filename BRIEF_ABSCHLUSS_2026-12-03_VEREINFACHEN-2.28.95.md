# Abschluss Bausitzung 03.12.2026 – Familienakte vereinfachen, Fassung 2.28.95

Brief: `docs/BRIEF_SITZUNG_2026-12-03_FAMILIENAKTE-VEREINFACHEN.md` (Punkte 1–8, alle abgearbeitet). Vorbild die Private Akte (nur gelesen).
Entscheidungen mit Freibrief: `docs/PLAN_2026-12-02_VEREINFACHEN.md` › „Bausitzung 03.12.2026 – Entscheidungen“.

## Was gebaut ist

1. **Kalender fertig** (PR #288, enthält den Entwurf aus #286): Ansichten Tag · Woche · 2 Wochen · 3 Wochen · Monat · Jahr (Wahl gemerkt),
   Termin „von – bis“ als Balken über mehrere Tage, 20 Farben in zwei vollen Reihen (beim Eintragen und im Stift), Vollbild (Knopf mit den
   vier Ecken, Esc schließt), darunter die Liste genau des gezeigten Zeitraums (rollt in sich) oder „Alle offenen“. Notizen und Tagebuch
   („letzter Eintrag: …“) oben im Kalender, „Kalender verbinden“ ganz unten auf der Seite.
2. **Einrichten-Leiste** oben auf der Startseite statt „Datentresor & Sicherung“: Tresor · Backup · Spracherkennung · KI-Schlüssel · Auto-Backup ·
   Geräte abgleichen. Rot fehlt, grün läuft, grau nicht nötig; lange drücken = grau (nicht bei Tresor und Backup). Jede Pille springt direkt.
   Backup rot nur ohne Backup der letzten 30 Tage **und** mit Änderung; im Backup-Fenster „Nein, heute nicht“. Beim Schließen fragt die App
   (Android: Zurück auf der ersten Seite; Windows: Fenster schließen) – nur bei fälligem Backup und ohne Auto-Backup.
3. **Startseite als Aktenschrank:** vier Kästen (Termine & Fristen klappt auf und rollt in sich · E-Mails → Postfach · Eingang · Unterlagen).
   Von den sieben schnellen Wegen bleibt „E-Mail schreiben“ (der Rest steht im Kopf). Kästen und die Blöcke Aktenschrank/Lebensbereiche
   lange drücken und ziehen (gemerkt), Lebensbereiche sortierbar (A–Z, Nächste Frist, Meiste Unterlagen, Zuletzt abgelegt, Eigene).
   Seitenleiste enger (34 px je Zeile).
4. **E-Mail:** Ursache „Das Schreibfenster ließ sich nicht öffnen“ – die Brücke wartete nur 20 s auf „Verfassen“, das erst nach dem Laden der
   Konten erscheint. Jetzt bis 90 s mit „Postfach lädt …“; ohne Konto „Noch kein Postfach eingerichtet“.
5. **Ein Wort je Sache:** Tresor, Eingang, Backup, Auto-Backup, Seite „Tresor & Backup“, Tagebuch, ✦ „Mit KI arbeiten“.
6. **Gesundheit:** keine Abdeckung mehr in der Bestandsvorschau, Cockpit ohne „Geschützter Fachbereich“, Hilfe-Thema „Gesundheit und KI“.
7. **Geräte abgleichen:** Knopf auf „Tresor & Backup“ und Pille in der Leiste; ein Tipp schaltet Meine Geräte, Festplatte, Netz und Paket frei.
8. **Kopfleiste selbst einrichten** (Plan Punkt 10, Klaus' Ja zum Entwurf `docs/vorschau/kopfleiste-2026-12-03.html`): lange drücken und ziehen,
   Pfeil-Menü mit dem Rest, Kästen der Startseite nach oben ziehbar, am Handy höchstens drei oben (Erinnerung · Kalender · Ablegen) ohne
   Wörter, nicht bunt (Menü weiß, aktiviert hellgrau), Tagebuch-Zeichen = aufgeschlagenes Buch. Dazu „E-Mails n neu“ wie in der Privaten Akte.
9. Fassung **2.28.95**, PR #288 auf main (`5ec322b`), **veröffentlicht 03.12.** (Android, Windows, Update-Server, Marktplatz; Nachweis
   `docs/VEROEFFENTLICHUNG-2.28.95.json`, Downloads anonym per SHA-256 geprüft). Nächste freie Fassung 2.28.96.

## Proben

CI auf dem letzten Stand von PR #288 (`c85717d`) ganz grün: `pruefung` (alle 142 UI-Proben, Fachproben, Lint), Android-Hülle,
Android-Produktproben im Emulator (API 31 und 35), WebView, Windows, Geräteübergabe-Gegenproben, Abgleich.
Neu: UI `kalender-ansichten` (9), `kopfleiste-einrichten` (7); `run-einrichten-tests` (4), `run-bereiche-ordnen-tests` (1).
Unterwegs behoben, nicht aus dieser Arbeit: die Gegenprobe „native Ausgabe ignoriert Prüfsumme“ hing am Zeichensatz der Java-Ausgabe
(„ä“ als „?“), und Maven Central drosselte die CI (HTTP 429) – die Probe-Hilfe lädt jetzt geduldiger und auch von Googles Spiegel
(gleiche Prüfsumme). Bei Klaus' Weg „Im Kalender ›“ aus dem Cockpit hing der Sprung an einem Zeitgeber (450 ms); jetzt der gemeinsame Sprungweg.

## Prüfliste für deinen Test (Tablet/Handy, Pro-App)

Startseite
1. Oben die Pillen: Tresor, Backup, Spracherkennung, KI-Schlüssel, Auto-Backup, Geräte abgleichen. Jede antippen – landet sie direkt am Ziel?
   (Backup öffnet gleich das Passwort-Fenster mit „Nein, heute nicht“; KI-Schlüssel das ✦-Fenster „Direkt mit Claude“.)
2. Eine nicht nötige Pille (z. B. KI-Schlüssel) lange drücken → grau. Sind alle grün/grau: „✓ Alles bereit“, dann ist die Leiste weg.
3. Blaues Feld: vier Kästen. „Termine & Fristen“ klappt auf und rollt in sich; „Alle n im Kalender ansehen“ zeigt alle offenen.
   „E-Mails“ öffnet das Postfach (mit „n neu“, wenn ungelesene da sind), „Eingang“, „Unterlagen“ springen direkt.
4. Einen Kasten lange drücken und an eine andere Stelle ziehen; Aktenschrank und Lebensbereiche am Kopf lange drücken und tauschen.
5. Lebensbereiche: Auswahl „A–Z / Nächste Frist / Meiste Unterlagen / Zuletzt abgelegt / Eigene“; einen Bereich ziehen → „Eigene“.
Kopfleiste
6. Pfeil oben rechts öffnet das kleine Menü. Einen Knopf (z. B. Drucken) lange drücken und nach oben ziehen; einen oben nach unten ins Menü.
7. Einen Kasten der Startseite (z. B. Eingang) nach oben in die Leiste ziehen – bleibt er dort?
8. Handy: höchstens drei Knöpfe oben, ohne Wörter; Name und „Pro 2.28.95“ ganz lesbar; was oben gewählt ist, aber nicht passt, steht im Menü grau.
9. Zurück auf der ersten Seite (Android): fragt nach einem Backup, wenn eins fällig ist und kein Auto-Backup läuft; Windows: Fenster schließen.
Kalender
10. Ansichten Tag · Woche · 2 Wo. · 3 Wo. · Monat · Jahr; darunter die Liste des Zeitraums; „Alle offenen“.
11. Neuer Termin mit „Bis Tag“ (z. B. drei Tage) und einer Farbe → Balken über die Tage; im Stift Farbe und „bis“ ändern.
12. Vollbild (vier Ecken), Esc/Knopf schließt. Notizen und Tagebuch oben im Kalender; „Kalender verbinden“ ganz unten.
Sonst
13. „E-Mail schreiben“: öffnet das Schreibfenster (erst „Postfach lädt …“, ohne Konto ein Satz dazu).
14. Wörter: Tresor, Eingang, Backup, Auto-Backup, „Tresor & Backup“ – stolpert ein Satz?
15. Gesundheit: Unterlagen-Vorschau ohne Abdeckung; im Cockpit „Gesundheit und Leistung“ ohne „Geschützter Fachbereich“.

## Offen / benannte Grenzen

- Nichts davon am Gerät geprüft. Die Frage beim Schließen unter Windows hängt am Tauri-Ereignis `onCloseRequested` (nie am echten Fenster gesehen).
- Die Wort-Umstellung lief über eine feste Ersetzungsliste; einzelne Sätze in Erklärtexten können holpern.
- „Unterlagen“ springt in die Dokumente statt aufzuklappen (Entscheidung im Plan).
- Die Private Akte kann ihren Klon nachziehen: Kalender (Zeile im Plan), `meinKalenderOeffnen(tag, id, true)` für „Alle … ansehen“.

## Startauftrag (nächste Sitzung)

```
Bausitzung Familienakte. Lies CLAUDE.md und BRIEF_ABSCHLUSS_2026-12-03_VEREINFACHEN-2.28.95.md. Als Erstes: die Private Akte wegen
der eigenen Kopfleiste prüfen (ihr Plan Punkt 10) und Klaus' Rückmeldung zum Entwurf docs/vorschau/kopfleiste-2026-12-03.html aufnehmen. Dann nimm Klaus' Rückmeldung aus dem
Gerätetest von 2.28.95 auf (Prüfliste im Brief), behebe, was nicht passt, und sammle es für 2.28.96. Veröffentlichen nur auf Klaus' Wort.
```
