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

## Vorschlag Bausitzungen (nach „los“)

- **A „Startseite“ (Funde 1, 2, Startseiten-Teil von 4):** „Neu in der Akte“ zählt und zeigt nur, was es sagt (Vorschlag: je Sache
  eine Zeile, Dokumente und Einträge getrennt benannt; Verweis passend). Jeder Tipp öffnet genau den Eintrag, auch Geschütztes
  (Gesundheit mit Kennung, nach Freigabe). Probe + Gegenprobe.
- **B „Bibliothek“ (Funde 3, 5, 6, Bibliotheks-Teil von 4):** Neueste umbenennen, Kärtchen im Rahmen; Suche, Filter, Bestand ein Kasten;
  eine Suche je Seite. Probe + Gegenprobe.
- **C „Rahmen“ (Fund 4, ganze App):** eine UI-Probe, die bei mehreren Breiten (Handy, Tablet hoch/quer, halbes Fenster, DeX)
  jede Karte/jeden Knopf auf Überlauf prüft; gefundene Stellen beheben. Kann nach A und B laufen, damit sie sich nicht kreuzen.

A und B berühren beide `app/health-portal.tsx` → nacheinander oder sauber getrennt. Fassung erhöht nur die letzte Sitzung (2.28.107).
