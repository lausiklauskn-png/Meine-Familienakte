# Gerätetest 07.12.2026 abends (Handy, Familienakte Pro 2.28.103)

Bilder von Klaus, aufgenommen mit 2.28.103 (vor 2.28.104/105). Jede Zeile in der Fassung 2.28.106 gegen den neuen Stand prüfen: behoben → abhaken, sonst bauen.

| Bild | Befund | Soll | Stand 2.28.106 |
|---|---|---|---|
| 1–4 | Postfach: Hinweis „Noch kein Postfach eingerichtet – bitte erst ein Konto verbinden“, obwohl Konten verbunden sind und Mails angezeigt werden | Hinweis nur, wenn wirklich kein Konto da ist (erst nach fertig geladenem Postfach entscheiden) | ✓ `4e0ee07`: Hinweis erst nach fertig geladenem Postfach, kein falsches „kein Postfach“ |
| 3–4 | Postfach: „Das Schreibfenster ließ sich nicht öffnen – bitte im Postfach ‚Verfassen‘ tippen“ steht dauerhaft im Kopf | nur nach echtem Fehlschlag, verschwindet per Tipp/nach kurzer Zeit; Ursache (Zeitlimit zu kurz?) prüfen | ✓ `4e0ee07`: Entwurf auch im Handyformat/bei offenem Schreibfenster, Hinweise gehen von selbst |
| 1–4 | Postfach-Kopf hoch: „E-Mail“ umbricht, großer „Schließen“-Knopf | flache Zeile „‹ Zurück“ (2.28.105) – prüfen | ✓ 2.28.104/105: flache Zeile „‹ Zurück“; dazu „‹“ in pb-mail 1.0.74 (`akte-zurueck`, `6245060`) |
| 1–4 | Ordnerzeile abgeschnitten („Ent…“), Kontowahl abgeschnitten | im Handyformat vollständig erreichbar (PB 1.0.72 in 2.28.105) – prüfen | ✓ pb-mail im Handyformat (PB 1.0.72 in 2.28.105, 1.0.74 jetzt) |
| 1 | graue senkrechte Leiste mit „•••“ und Notensymbol liegt über der Mail-Liste | darf den Inhalt nicht verdecken; Herkunft klären (Kopfleisten-Griff? Ton?) | ✓ `b1324db`: Griff der Seitenleiste im Seitenrand, verdeckt nichts |
| 5–8 | grauer Griff am rechten Rand mitten auf dem Bildschirm, liegt über Kalender und Liste | darf nichts verdecken (an den Rand, kleiner oder nur bei Bedarf) | ✓ `b1324db`: Griff im Seitenrand |
| 5 | Kopfleisten-Menü „Lange drücken und nach oben ziehen“ und das Schriftgrößen-Fenster (100 %) liegen übereinander, Schriftfenster links abgeschnitten | immer nur ein Fenster offen, ganz im Bild | ✓ `b1324db`: Schriftfeld nur allein und ganz im Bild |
| 5 | Startseite: Knopf „Cockpit“ | heißt „Vorgänge“ (S2) | ✓ `5055c89`: „Vorgänge“ |
| 6 | Kalender: „Heute“ bricht um („Heut/e“), „Dezember 2026“ zweizeilig, Pfeil-Reihe zu eng | eine Zeile, Knöpfe kompakter (Fold 7 außen 412 px) | ✓ `ada2431`: Kopf einzeilig bei 412 px (Probe) |
| 7 | Tagesliste: Eintrag zeigt vom Titel nur „D“ und „Fr“, vier Knöpfe (✓, Stift, Papierkorb, Auge) nehmen die Zeile | Titel lesbar; Knöpfe am Handy hinter „›“/in zweiter Zeile | ✓ `ada2431`: Knöpfe als zweite Zeile, Titel lesbar |
| 8 | Fenster „Frist“: ✦-Knopf liegt über dem Fenster unten | ✦ verdeckt keine Eingaben (ausweichen oder im Fenster verbergen) | ✓ `b1324db`/`8099b65`: ✦ weicht offenen Fenstern aus (Probe ki-fenster-fliegend) |
| 9 | Vergleich Private Brain Pro: Postfach dort mit Mikrofon im Suchfeld, ruhiger Kopf | Vorbild für das Postfach in der Akte | ✓ Postfach der Akte ist der byte-gleiche Klon von Private Brain Pro (1.0.74) – gleiche Suche, gleicher Kopf |

Alle Zeilen am Gerät noch ungeprüft (nur Proben in Handybreite).
