# Brief: Vereinfachen – was noch offen ist (Hauptsitzung 07.12.2026, nach Klaus' Frage)

Klaus 07.12.: „Es ging nicht darum, die App abzuspecken, sondern die Funktionsweise so zu gestalten, dass die Nutzung sinnvoll ist –
keine doppelten Wege, logisch nachvollziehbar.“ Abgleich von `docs/PLAN_2026-12-02_VEREINFACHEN.md` und
`docs/VORSCHLAG_2026-12-02_WEGE-STARTSEITE.md` mit dem Code auf main (nur gelesen).

## Erledigt (03.12., 2.28.95–2.28.97)
Einrichten-Leiste, Aktenschrank-Kästen, schnelle Wege gekürzt (nur „E-Mail schreiben“), ein Wort je Sache (Tresor, Eingang, Backup,
Auto-Backup), Gesundheit ohne Abdeckung, Geräte abgleichen als ein Knopf, Kopfleiste selbst einrichten, Kalender-Ansichten,
E-Mail schreiben wartet bis 90 s. W2 „Arbeitsübersicht öffnen“ gibt es nicht mehr. Die Häkchen in der Liste des Plans sind nie gesetzt worden.

## Offen
1. **Assistenz → ✦ (W5).** Menü „Assistenz“ steht noch (`app/health-portal.tsx` Z. 243) mit „Assistenzzentrale“ („Gemeinsamer
   Familienakten-Kern – Was möchtest du klären?“, `app/assistant-center.tsx`) und „Anfragen & Antworten“ (Korrespondenz). Am 03.12. wurde
   entschieden „Assistenz bleibt als Bereich“ – Klaus versteht es so, dass der Co-Pilot ✦ die Assistenz ersetzt. Vorschlag: Menüpunkt
   „Assistenz“ fällt weg; „Was möchtest du klären?“ öffnet ✦ (mit gewähltem Vorgang); „Anfragen & Antworten“ wandert unter „Dokumente“
   (oder „Termine & Aufgaben“). Nichts geht verloren, nur ein Weg weniger. **Klaus' Ja abwarten** (Frage gestellt 07.12.).
2. **W1 „Zuletzt wichtig“ doppelt** (Kachel und Karte) – prüfen, ob noch zwei Listen mit demselben Namen.
3. **W3 „Abgleich durchführen“** – im Code nur noch als Kommentar; prüfen, ob irgendwo noch ein Knopf dazu steht.
4. **W4 „Erinnern lassen“** (10 Stellen) – soll dasselbe Eingabefenster wie die Glocke öffnen (`eingabeOeffnen`, 2.28.99); prüfen, ob
   alle Stellen das tun.
5. **„Bestand prüfen“** (22 Stellen) – altes Pilotwerkzeug (2.27.2), gleicht nichts ab; seit 2.28.97 nur `?experte=1`. Prüfen, dass es
   nirgends mehr sichtbar ist (Hilfe, Landkarte).
6. **Eingang vs. Dokumentenbibliothek** (Punkt 10 des Gerätetests 03.12.): zwei Wege zu denselben Unterlagen – zusammen mit dem Brief
   2026-12-08 Punkte 1–3, 15–17 (Übernommen ohne Dokument) ansehen.
7. **Wege-Prüfung als Probe:** jedes Ziel (Postfach, Eingang, Backup, Kalender, Tagebuch, ✦, Ablegen) von der Startseite in höchstens zwei
   Tipps; ein Knopf öffnet genau den Kasten. Eine UI-Probe, die das für alle Ziele zählt (Handy und Tablet), damit es nicht wieder wächst.
8. Plan-Liste abhaken (mit Fassung), damit sichtbar ist, was erledigt ist.

## Entschieden (Klaus 07.12.2026, abends)
9. **Beispiele nur noch in der Demo.** In der echten Akte gibt es keine Beispiele mehr – auch keinen Knopf „+ Bsp.-Akten“ außerhalb der Demo.
   Wer Beispiele sehen will, startet die Demo (Hilfe › Demo). Vorhandene Beispiele in echten Akten beim nächsten Start einmal herausnehmen
   (nur Einträge mit Beispiel-Herkunft, nie Eigenes; Grundlage „− Bsp.-Akten“ aus 2.28.104). Hilfe, Landkarte und `app/bsp-ecke.tsx`
   entsprechend anpassen. Probe + Gegenprobe.
