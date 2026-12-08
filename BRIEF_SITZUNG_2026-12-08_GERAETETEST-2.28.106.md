# Brief: Gerätetest 2.28.106 am Tablet (Hauptsitzung 08.12.2026)

Klaus hat 2.28.106 „Vereinfachen“ am Tablet geprüft. Ziel bleibt: jedes Ziel in 1 bis höchstens 3 Schritten, ein Wort je Sache,
kein doppelter Weg. **Stand: Sammlung, Klaus bringt noch Punkte.** Gebaut wird erst nach Klaus' „los“. Nächste freie Fassung: 2.28.107.

## Funde

1. **Startseite › „Neu in der Akte“ › Eintrag öffnet nicht den Eintrag.** Ein Tipp auf ein neues, geschütztes Gesundheitsdokument
   landet auf der Übersicht „Gesundheit & Arbeit“ (Kacheln). Das Dokument ist dort nicht zu sehen. Soll: der Tipp öffnet genau das Dokument.
   *Ursache (gelesen, nicht nachgestellt):* `neuOeffnen` in `app/health-portal.tsx` ruft für alles, was kein Dokument ist,
   `oeffne("record", id, item.sensitive)` → `datensatzZiel` → `zielFuerDatensatz(…, { geschuetzt: true })` gibt nur
   `{ section: "health" }` zurück, **ohne Kennung** (`lib/menu-optimization.ts`). Gilt genauso für „Als Nächstes“.
   Der Eintrag war vermutlich ein geschützter Datensatz zum Dokument, nicht das Dokument selbst.

2. **„… und 48 weitere – alle in der Dokumentenbibliothek“, die Bibliothek zeigt 11.** *Ursache (gelesen):* „Neu in der Akte“ zählt
   nicht Dokumente, sondern **Neuigkeiten** (`buildFamilyNewsItems` in `lib/family-news.ts`): je Dokument „neu aufgenommen“ **und**
   „eingearbeitet“ (zwei Zeilen), dazu alle neuen Datensätze (Fristen, Aufgaben, Erinnerungen, Notizen, Vorgänge …) **und** „erledigt“
   als weitere Zeile. Der Satz verweist trotzdem auf die Bibliothek. Die Startseite zählt also anderes, als der Satz verspricht.
   Bausitzung prüft zusätzlich, ob wirklich keine Dokumente in der Bibliothek fehlen (Zahl Kachel „Unterlagen“ gegen Bibliothek).

3. **Bibliothek, Kasten „Neueste / gerade in Arbeit“** (`app/bibliothek-regal.tsx`): „gerade in Arbeit“ ist unklar – es ist nur eine
   Ansicht. Kärtchen sind Knöpfe, der Text läuft über den Rand. Vorschau und „+ Unterpunkt“ gehen.

4. **Rahmen überall:** bei jeder Fensterbreite (Tablet, geteiltes Fenster, DeX) bleibt Schrift im Rahmen. Beispiele: Kärtchen in
   „Neueste“ und „Als Nächstes“ auf der Startseite (Titel abgeschnitten bzw. über den Rand).

5. **Bibliothek unten: drei Kästen zu einem.** „Dokumente durchsuchen“ (Suchfeld, Mikrofon, „Alle ansehen“, „Neue Unterlage“),
   „Liste mit Filtern / Alle Unterlagen“ (Bereich, Dokumentart, Von, Bis, Sortierung) und „Gefilterter Bestand / n Dokumente“ werden
   EIN Kasten. Filter klein (aufklappbar), Sortierung direkt am Bestand.

6. **Zwei Suchen auf einer Seite:** oben „In der Familienakte suchen“ (ganze Akte), unten „Dokumente durchsuchen“ (nur Bibliothek).
   Für Klaus nicht unterscheidbar. Ein Weg: eine Suche je Seite, klar benannt.

7. **Klaus' Frage: Wird beim Öffnen von selbst im Tresor nachgesehen, was von anderen Apps oder aus Mails kam?**
   *Stand (gelesen, nicht am Gerät):*
   - **Abholen aus dem Tresor-Fach `eingang-familienakte`** (Private Brain Pro als eigene App, Datei-Organizer, andere Pro-Apps):
     `useMailBrainAuto` in `app/email-wege-karte.tsx` – 8 s nach dem Start, jede Minute, beim Zurückkehren in die App und beim
     Entsperren des Tresors. **Aber nur, wenn unter „E-Mail-Wege“ der Empfang „Private Brain“ gewählt ist** (Vorgabe) und der Haken
     „Von selbst abholen“ an ist. Wer „E-Mail in der Akte“ (`eigen`) oder Microsoft wählt, dem holt die App **nichts mehr von selbst** ab –
     auch nicht vom Datei-Organizer. Dann zählt der Startkasten „Neue Unterlagen“ die Übergaben nur (`proEingangLesen`), geholt werden sie
     erst mit dem Knopf. **Lücke:** Abholen aus dem Tresor hängt an der Mail-Wahl, gehört aber zu allen Apps.
   - Ohne entsperrten Pro-Tresor wird nichts geholt und nichts gezählt (gewollt).
   - **Private Brain im Postfach der Akte (intern):** nichts zum Abholen – „An Familienakte“ legt jede Datei sofort als eigenen Eingang an.
   - **Mails allgemein:** einmal am Tag (S4) liest die App das Postfach (Posteingang aller Konten, 30 Tage) nur auf Fristen; nur in der
     Android-App mit Postfach. Mails selbst kommen nur über „An Familienakte“, Teilen oder Microsoft „Mails holen …“ in den Eingang.
   *Vorschlag:* Abholen aus dem Tresor immer von selbst, unabhängig von der Mail-Wahl (eigener Schalter höchstens in den Einstellungen);
   kurze Meldung „n aus dem Tresor in den Eingang geholt“. Probe + Gegenprobe (Wahl „eigen“ → wird trotzdem geholt).

8. **Kalender synchron von selbst, dazu ein kleiner Knopf „Aktualisieren“ (Klaus 08.12.).** Abgleich soll automatisch laufen wie das
   Abholen der Dateien. Dazu ein kleiner Knopf mit Strich-Symbol (Pfeile im Kreis, ohne Text) **oben**, leicht erreichbar – beim Kalender
   neben „Notizen“, nicht ganz unten unter „Kalender verbinden › Termine holen“. Fragen wie bisher, wenn hier und im Kalender geändert
   wurde (das war in Ordnung). Derselbe Knopf überall, wo sich etwas aktualisieren lässt, sinnvoll gesetzt: Startseite = Neues aus dem
   Tresor holen (Fund 7), Kalender = holen und abgleichen; ggf. in der Kopfleiste (Container der Kopfleiste, wie die anderen Knöpfe
   einrichtbar).
   *Stand (gelesen):* `useKalenderAutoAbgleich` (`app/kalender-karte.tsx`) schreibt Änderungen der Akte von selbst hinaus. **Holen** aus
   dem Kalender läuft von selbst nur, wenn „Termine holen“ eingeschaltet ist (`einst.einlesen.an`), beim Start und höchstens alle
   15 Minuten; beim Zurückkehren in die App nicht sofort. Gibt es Unterschiede, kommt nur die Meldung „in ‚Kalender verbinden‘ ›
   ‚Termine holen‘ entscheiden“ – also ganz unten. Kein Knopf oben.
   *Vorschlag:* Holen ab Werk an, sobald ein Kalender verbunden ist; zusätzlich beim Zurückkehren in die App. Knopf ⟳ oben am Kalender
   (neben Notizen) = holen + abgleichen sofort; bei Unterschieden öffnet er die bekannten Fragen direkt (kein Weg nach unten).
   Kopfleiste: ein ⟳ „Aktualisieren“, das je Seite das Passende tut (Startseite: Tresor abholen; Kalender: synchronisieren), drehend,
   solange es läuft. Vorsicht: in der PWA gibt es schon ⟳ für „neue Fassung laden“ (`PwaAktualisieren`) – nicht zwei gleiche Zeichen
   mit verschiedener Bedeutung; Bausitzung legt fest, welches Zeichen was heißt. Probe + Gegenprobe.

9. **Startseite: nur 4 Kästen im Aktenschrank, in einer Reihe (Klaus 08.12., Bild alt 2.28.104 gegen neu 2.28.106).** Wie in 2.28.104:
   **Termine & Fristen · E-Mails · Eingang · Unterlagen.** „Neue Unterlagen“ und „Neu in der Akte“ sind für Klaus dasselbe → beide fallen
   weg, an ihre Stelle kommt wieder EIN Kasten **„Eingang“**. Heute (2.28.106) stehen 5 Kästen, der fünfte bricht am Tablet in eine
   zweite Zeile um. Was „Neue Unterlagen“ zählte (wartende Eingänge, Übergaben im Tresor, erkannte Fristen zum Bestätigen,
   `neueUnterlagenZaehlen`), zählt jetzt „Eingang“; der Tipp führt in den Eingang. Damit entfällt auch die Zählung „… und 48 weitere“
   (Fund 2) in ihrer heutigen Form. Die vier Kästen bleiben in jeder Breite in einer Reihe (Fund 4).
   *Nebenbei im alten Bild (2.28.104):* rote Meldung „Fehlgeschlagen: Kalender holen: Das Register wurde zwischenzeitlich … geändert
   (Stand 93 statt 92)“ – Kalender-Holen und ein anderer Schreibvorgang kamen sich in die Quere. Bausitzung A prüft, ob das in 2.28.106
   noch auftreten kann (`beiKonfliktErneut` deckt das Holen evtl. nicht ab).

10. **Eingang-Seite: „Cloud-Ordner hereinholen“ zugeklappt zu hoch, ohne Pfeil (Klaus 08.12., Bild Tablet 2.28.106).** Zugeklappt soll er
    höchstens so hoch sein wie „Lokale Unterlagen“ und wie die anderen den Aufklapp-Pfeil ▸ neben der Überschrift tragen.
    *Stand (gelesen):* `app/cloud-ordner-karte.tsx` hat `data-klapp="cloud"`, aber noch die alte Kopfzeile `security-card-heading`
    (ⓘ ganz rechts, kein ▸) und die Kartenhöhe von `security-action-card` – nicht der Aufbau der übrigen Kästen (E-Mail, Lokale
    Unterlagen, Online-Altbestand). Gleich mitprüfen: „Übernommene Unterlagen“ zeigt ebenfalls keinen ▸; „E-Mail“ hat zugeklappt noch eine
    Trennlinie und einen Satz. Ziel: alle Kästen der Eingang-Seite zugeklappt gleich (Überschrift ▸ ⓘ, rechts die Zahl), gleiche Höhe.
    Probe: Höhe jedes zugeklappten Kastens ≤ „Lokale Unterlagen“, jeder hat ▸.

11. **Eingang-Seite: „Übernommene Unterlagen“, „Lokale Unterlagen“, „Online-Altbestand“ sind doppelt (Klaus 08.12.).** Klaus: was übernommen
    ist, steht ohnehin in der Bibliothek; der Knopf ruft dasselbe wie oben in der Kopfleiste. *Stand (gelesen, `app/health-portal.tsx`
    um Z. 4621–4625, Teil `compact` der alten Dokumentenansicht):* „Übernommene Unterlagen“ ist nur ein Satz mit „Einzelne Unterlage
    prüfen“ (= `onUpload`, derselbe Weg wie „Ablegen“ in der Kopfleiste) und „Neu laden“; „Lokale Unterlagen (11 lokal)“ listet alle
    Unterlagen der Akte = Bibliothek; „Online-Altbestand (0 online)“ ist ein Rest von vor dem lokalen Tresor (2.3.0).
    *Vorschlag:* alle drei Kästen von der Eingang-Seite nehmen. Statt dessen eine Zeile „11 Unterlagen in der Akte – zur Bibliothek ›“.
    „Neu laden“ entfällt (⟳ aus Fund 8). **Online-Altbestand ganz weg (geprüft 08.12.):** einen Online-Speicher gibt es nicht mehr –
    `app/browser-uploads.ts` (`listBrowserUploads`) liefert immer `[]`, der Kasten zeigt also immer „0 online“; Kasten, „Online-Altbestand
    lokal sichern“ und ⓘ-Text entfernen (die Liste `documents` bleibt leer; ob sie ganz aus dem Code kann, entscheidet die Bausitzung mit Probe). **„Sicherer Ablauf“ ebenfalls weg (Klaus 08.12.):** der Kasten erklärt die Stände „Abgleich offen / geprüft /
    eingearbeitet“ des alten Online-Hochladens und einen Gesundheits-Hinweis („keine Diagnose …“); das Prüfen vor dem Ablegen macht der Eingang
    ohnehin selbst (nichts wird ungefragt abgelegt). Der Gesundheits-Satz gehört, falls nötig, in Hilfe/Datenschutz, nicht auf die Eingang-Seite.
    Damit bleibt auf der Eingang-Seite nur, was noch zu tun ist: Eingänge prüfen, E-Mail, Cloud-Ordner und die Zeile zur Bibliothek.

## Entschieden: Bibliothek (Klaus 08.12., „genau so“)

Vorschau `docs/vorschau/bibliothek-2026-12-08.html` (https://claude.ai/artifact/DfegqotxX63gnrDzoqpj1V) ist die Vorlage für Funde 3, 5, 6:
alter Aufbau aus 2.28.105 zurück – **Kasten „Dokumente durchsuchen“** (Suchfeld, „Alle ansehen“, „+ Neue Unterlage“), darin eine schmale
Zeile **Sortierung** + Knopf **„Filter ▸“** (klappt Bereich, Person, Dokumentart, Von, Bis auf) · **„Neueste Dokumente“** als Zeilen
(KI, Auge, Stift, Mülleimer), zuklappbar · **„Dokumentbereiche“** als Kacheln; Tipp auf eine Kachel öffnet darunter NUR diesen Bereich
(„Aktuelle Dokumente“, zuklappbar), „Alle aufklappen“ öffnet alle · „Alle ansehen“, Suchwort oder Filter zeigt die ganze Liste mit
Ankreuzfeldern („n von N Unterlagen“), Sortierung gilt überall. Kein Wort „Regal“ und kein „Neueste / gerade in Arbeit“ mehr; „+ Eigener
Bereich“ und „+ Unterpunkt“ (2.28.106) bleiben, klein am Rand. Die Kästen „Liste mit Filtern“ und „Gefilterter Bestand“ entfallen als
eigene Kästen. **Oben „In der Familienakte suchen“ bleibt** (Klaus); am Handy ohne das Wort davor, flacher.
Unterschied der zwei Suchen (für Hilfe/ⓘ): oben = ganze Akte (Orte, Personen, Termine, Fristen, Notizen, Vorgänge, Unterlagen, dazu
Bedeutungssuche), ersetzt die Seite durch Treffer; unten = filtert nur die Unterlagen dieser Seite an Ort und Stelle.

**Klaus 08.12.: In der Bibliothek muss JEDE Unterlage der Akte stehen, nichts darf fehlen.** Die zwei Suchen unterscheiden sich nur darin,
dass oben auch Nicht-Unterlagen (Termine, Personen …) gefunden werden – nicht in der Menge der Unterlagen. Nicht in der Bibliothek sind nur:
was noch im Eingang wartet (noch nicht abgelegt) und was „aus der Akte genommen“ wurde (Aussortiert, zurückholbar). Probe: Zahl im Kasten
„Unterlagen“ = Zahl „Alle ansehen“ in der Bibliothek = Unterlagen-Treffer der Suche oben (mit Beispieldaten, auch mit Unterlagen aus dem
Pro-Tresor und aus Mails); Gegenprobe.

## Entschieden: Startseite (Klaus 08.12., „in Ordnung so“)

Vorschau `docs/vorschau/startseite-2026-12-08.html` (https://claude.ai/artifact/5jkQxiQgJKrx4qPbPe5r88) ist die Vorlage für Fund 9 und den
Startseiten-Teil von Fund 8: vier Kästen **Termine & Fristen · E-Mails · Eingang · Unterlagen** in EINER Reihe, „E-Mail schreiben“
darunter, **⟳ Aktualisieren** im blauen Feld neben „Vorgänge“ (holt Tresor, gleicht Kalender ab, sieht ins Postfach; Meldung
„n aus dem Tresor in den Eingang geholt …“). Eingang klappt seine Liste mit Herkunfts-Schildchen auf (Tresor/Mail/Ordner/Frist) und
„Zum Eingang – prüfen und ablegen ›“. **Klaus' Regeln zur Schrift:** die Zahlen stehen auf allen Kästen auf einer Linie, gleich groß;
alle Überschriften gleich groß; passt ein Wort nicht, erst kleiner (nicht unter 11px), dann kürzer („Termine & Fristen“ →
„Termine/Fristen“ → „Termine“, „E-Mails“ → „Mails“, „Unterlagen“ → „Akte“ nur im Notfall); nichts bricht mitten im Wort um, nichts geht
über die Kante – auch am kleinen Handy (320px) und bei 5 Kästen (dann alle kleiner, weiter eine Reihe). „n neu“ = Zahl groß, „neu“ klein.
Die Vorschau setzt das mit einer Messung im Skript um (`passen()`); in der App so oder gleichwertig, mit UI-Probe bei 320/380/640/1000px.

## Vorschlag Bausitzungen (nach „los“)

- **A „Startseite“ (Funde 1, 2, Startseiten-Teil von 4):** „Neu in der Akte“ zählt und zeigt nur, was es sagt (Vorschlag: je Sache
  eine Zeile, Dokumente und Einträge getrennt benannt; Verweis passend). Jeder Tipp öffnet genau den Eintrag, auch Geschütztes
  (Gesundheit mit Kennung, nach Freigabe). Probe + Gegenprobe. Dazu Fund 7 (Abholen aus dem Tresor unabhängig von der Mail-Wahl) und Fund 8 (Kalender synchron, Knopf ⟳ oben) und Fund 9 (4 Kästen, „Eingang“).
- **B „Bibliothek“ (Funde 3, 5, 6, 10, 11, Bibliotheks-Teil von 4):** Neueste umbenennen, Kärtchen im Rahmen; Suche, Filter, Bestand ein Kasten;
  eine Suche je Seite. Probe + Gegenprobe.
- **C „Rahmen“ (Fund 4, ganze App):** eine UI-Probe, die bei mehreren Breiten (Handy, Tablet hoch/quer, halbes Fenster, DeX)
  jede Karte/jeden Knopf auf Überlauf prüft; gefundene Stellen beheben. Kann nach A und B laufen, damit sie sich nicht kreuzen.

A und B berühren beide `app/health-portal.tsx` → nacheinander oder sauber getrennt. Fassung erhöht nur die letzte Sitzung (2.28.107).

## Nachtrag: Gerätetest 2.28.107 (Klaus 08.12. abends) – für 2.28.108
1. Pseudo-Fenster: Tipp auf „KI“ an einer Bibliothekszeile markiert, scrollt aber nicht zum Fenster „Zur KI“ → hinspringen.
2. „Was soll die KI tun?“: Mikrofon (folgt der Spracheingabe aus den Einstellungen).
3. Dasselbe Feld mehrzeilig und größer ziehbar.
   (Geklärt: Mülleimer im Pseudo-Fenster nimmt nur aus der Liste, löscht nichts aus der Akte. API-Weg bleibt im Co-Piloten ✦, kein dritter Weg im Pseudo-Fenster.)
4. Sortierung: Gehaltsabrechnung, Arbeitsvertrag, Kündigung, Zeugnis → „Arbeit & Arbeitgeber“; Police, Versicherungsschein, Beitragsrechnung,
   Widerrufsbelehrung → „Versicherungen“ (Probe mit Beispielbriefen; Demo legt die Gehaltsabrechnung unter „Versicherungen“ – Ursache klären).
5. Versicherungsfall als Vorgang (Art „Versicherungsfall“, verknüpft mit Versicherung, Fahrzeug, Gegenseite; Unterlagen mit Dokumentart
   „Versicherungsfall“; Vorschlag beim Ablegen „gehört zum Versicherungsfall …?“; Suche „Kfz-Versicherung“ findet Verträge + Fall).
6. Bibliothek: Sortierung „Nach Jahr“ (Jahresblöcke nach Datum der Unterlage, „ohne Jahr“ extra, aufklappbar) und Filter „Jahr“.
7. Steuermappe: eigener Plan `docs/PLAN_2026-12-08_STEUERMAPPE.md` (Bausitzung D nach Klaus' Ja zur Vorschau).
