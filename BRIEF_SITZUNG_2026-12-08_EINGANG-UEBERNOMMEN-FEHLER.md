# Notizen für die nächste Sitzung – Fehlerbehebung Familienakte (Klaus 07.12.2026, Tablet, Familienakte Pro 2.28.103, vier Bilder)

Weg: Startseite › Dokumente › Eingang („noch nicht abgelegt“).

1. **„Übernommen“ ohne „Löschen“.** Eintrag „data Röntgen Schulter“ (PDF, Gesundheit & Pflege, 309 KB), aufgeklappt: nur „An KI“ und
   „Gespeichert ✓ Zum Dokument ›“. Bei „Prüfung erforderlich“ gibt es „Zuordnung prüfen · Zurückstellen · An KI · Löschen“.
   Klaus will „Löschen“ auch bei Übernommenem (aus der Eingangsliste nehmen; klären: nur die Zeile oder auch die Unterlage – mit Rückfrage).
2. **„Zum Dokument ›“ führt ins Leere.** Sprung landet in Dokumente › Dokumentenbibliothek mit „0 Dokumente – Keine passenden Dokumente
   gefunden“ (Filter: Alle Bereiche, Alle Dokumentarten, Neueste zuerst). Das Dokument ist dort nicht zu sehen; Klaus: „unlogisch, ich wüsste
   nicht, ob das der richtige Ort ist“. Soll: direkt beim Dokument landen (Zeile aufgeklappt/markiert), sonst klar sagen, wo es liegt.
   Prüfen: zeigt die Bibliothek nach dem Sprung überhaupt den Bestand (0 Dokumente trotz übernommener Unterlagen – Gesundheit? Filter aus dem Sprung? Zustand nach 2.28.103)?
3. **Beobachtet auf den Bildern (nicht von Klaus benannt, prüfen):** „data Röntgen Schulter“ steht mehrfach als „Übernommen“ im Eingang
   (mindestens dreimal, gleiche Größe) – Doppelte im Eingang? · Übernommenes bleibt unbegrenzt in der Eingangsliste stehen.

Proben dazu: Eingang-Zeile „Übernommen“ hat Löschen; „Zum Dokument“ zeigt genau diese Unterlage (Gegenprobe: alter Stand rot).

# Teil 2 – Sicherung und Tresor (Klaus 07.12.2026, sechs Bilder: Private Akte 0.9.38, Familienakte 2.28.101, Dateien-App „Extreme SSD“)

Aus den Bildern gelesen (Hauptsitzung); Punkte mit „vermutet“ zuerst nachstellen.

**Private Akte**
4. **Altes Datum im Namen des Notfallblatts – Klaus hatte recht.** Als Speicher für die Sicherung war der alte Backup-Ordner
   `Privatakte_Backup_2026-12-03_10-59-09` gewählt. Das Notfallblatt heißt nach dem gewählten Ordner (`Notfallblatt_${r.name}.txt`,
   `app.js` `sich-blatt`, `kopie.einrichten` in `src/tresor.ts`) – also mit „2026-12-03“, obwohl am 07.12. angelegt. Soll: Name mit dem
   heutigen Datum, nicht mit dem Ordnernamen.
5. **Ein alter Backup-Ordner lässt sich als Speicher wählen.** Danach liegen im Ordner vom 03.12. neue Ordner `Private-Akte-Backup`,
   `Familienakte_Backup`, `Familienakte_Vollsicherung_…` und eine Datei von heute – Backup im Backup. Soll: Ordner, die selbst ein Backup
   sind (`Privatakte_Backup_…`, `Familienakte_Vollsicherung_…`), abweisen oder eine Ebene höher gehen.
6. **Ordner heißen in der Privaten Akte „Familienakte_…“** (vermutet: die Sicherung der Akte nimmt den festen Ordnernamen des Klons).
   Für Klaus nicht zu unterscheiden, was zu welcher App gehört. Prüfen und in der Akte einheitlich `Private-Akte-Backup` nehmen.
7. **Darstellung „Tresor & Sicherung“ kaputt, wenn das ⓘ offen ist:** der Text hinter ⓘ („Neuer Ort: ein anderer Datenträger …“) steht in der
   Beschriftungs-Spalte, die Werte daneben („in der App auf diesem Gerät · 14 Unterlagen“, „Private-Akte-Kopie“) laufen Buchstabe für
   Buchstabe senkrecht, die Knöpfe rutschen aus dem Fenster. Mit geschlossenem ⓘ stimmt die Karte.
8. **Rote Meldung „Sicherung auf ‚Private-Akte-Kopie‘ nicht gelungen: … nicht erreichbar“** – laut 0.9.37 soll „nicht eingesteckt“ nur ein
   Hinweis sein (rot erst nach 7 Tagen). Prüfen, ob die 7 Tage um waren oder die Regel nicht greift; die SSD war zu der Zeit vermutlich
   eingesteckt (Freigabe verloren?). Der Name „Private-Akte-Kopie“ ist das alte Wort (heute „Sicherung“/„Auto-Backup“).
9. **„Anderen Speicher wählen“ verlangt ein neues Passwort (zweimal)** und erzeugt ein neues Notfallblatt – für Klaus überraschend
   (ein Wechsel des Ortes, kein neues Geheimnis). Prüfen, ob der Wechsel mit dem vorhandenen Passwort/Schlüssel gehen kann.

**Familienakte**
10. **„Fehlgeschlagen: Auto-Backup nach ‚Backup FamAkte‘ ging nicht“ ohne Grund** – die Meldung nennt nicht, warum (nicht erreichbar?
    Freigabe? gleicher Datenträger?). Der Ordner liegt auf der „Extreme SSD“, die laut Dateien-App eine Minute später da war. Grund in die
    Meldung; prüfen, ob die Android-Freigabe des Ordners verloren ging (beide Apps meldeten denselben Fehler am selben Tag).
11. **Zwei verschiedene Pro-Tresor-Orte:** Familienakte zeigt „SD/USB (3039-3234)/Meine Familienakte“, Private Akte „SD/USB/Family_Projekt_de“.
    Klaus: „war nur eine Zuordnung“, er arbeitet noch daran – trotzdem prüfen, ob die Familienakte einen Ordner ohne Tresor-Kennung als
    Tresor annimmt und warum die Anzeige des Ortes in beiden Apps verschieden aussieht.
12. **„Gemerkter Ausgang: data_Röntgen_Schulter.pdf → Workflow PDF Pro: weitergegeben – Zielbestätigung offen“** bleibt stehen, Knopf
    „Zielbestätigung prüfen“ grau (Tresor gesperrt). Kein Weg, den Eintrag zu schließen.
13. **Im Ordner „Backup FamAkte“ liegen sechs `Familienakte_Vollsicherung_…`** nebeneinander, dazu zwei gleichnamige
    `Notfallblatt_Backup FamAkte…` vom 03.12. – prüfen, ob das Auto-Backup dort wirklich nur eine behält (oder ob es einzelne Backups sind),
    und ob Notfallblätter gleichen Namens einander überschreiben oder verwechselt werden können (Name ohne Datum).

# Teil 3 – Beispieldokumente heraus (Klaus 07.12.2026, Bild: Gesundheit & Arbeit › Diagnosen, AU & ICD-Codes, 2.28.103)

14. **Klaus: „Alle Beispieldokumente herausnehmen.“** In seiner echten Akte stehen Beispiele: „Jährlicher Vorsorgetermin Ella –
    Beispieleintrag“, „Neue Brille Mattis – Beispielbeleg“, „Impfpass Ella aktualisiert – Beispiel“, darunter „Gesundheitskontakt Nord ist
    als Beispielkontakt hinterlegt“. Zu klären und zu bauen: (a) warum liegen Bsp.-Akten im eigenen Bestand (Regel: „keine automatischen
    Beispiele im eigenen Bestand“; über „+ Bsp.-Akten“ selbst geholt oder von selbst?); (b) ein klarer Weg „Alle Beispiele entfernen“, der
    wirklich alles nimmt (Einträge, Belege, Kontakte, Termine) und nichts Eigenes; (c) feste Beispiel-Sätze der Seite („… als Beispielkontakt
    hinterlegt“) dürfen ohne Beispiele nicht stehen bleiben. Klaus' Wunsch ggf. weiter fassen: Beispiele gar nicht mehr in der echten Akte,
    nur noch in der Demo – mit ihm klären.

# Teil 4 – Alte „Übernommen“-Einträge fehlen in der Bibliothek (Klaus 07.12.2026, 14:42, zwei Bilder, 2.28.103)

15. **Klaus: früher eingefügte Dokumente stehen im Eingang als „Übernommen“, sind aber nicht in der Dokumentenbibliothek.** Neu eingefügte
    kommen an (Bibliothek zeigt 11 Dokumente, Zuordnung und Termine im Kalender laut Klaus „sehr gut“). Im Eingang stehen daneben viele ältere
    Einträge „Übernommen“ (u. a. Gutachten, Fragebogen, eine Werbe-Mail .eml, „data Röntgen Schulter“ zweimal), die in der Bibliothek fehlen;
    „Zum Dokument ›“ führt dann ins Leere (= Punkt 2). Zu klären: zeigen die alten Eingänge auf Dokumente, die es nicht mehr gibt
    (aus der Akte genommen, anderer Tresor/Arbeitsplatz nach „In den Tresor umziehen“, Backup eingelesen)? Eingang und Bibliothek müssen
    denselben Bestand zeigen: ein „Übernommen“ ohne vorhandenes Dokument muss das sagen („Dokument nicht mehr in der Akte“) und sich
    löschen oder neu ablegen lassen (= Punkt 1).
16. **Bereich im Eingang ≠ Bereich in der Bibliothek:** dieselbe Unterlage (Schweigepflichtentbindung) steht im Eingang unter
    „Auto & Mobilität“, in der Bibliothek unter „Gesundheit & Pflege“. Der Eingang soll den Bereich zeigen, unter dem wirklich abgelegt wurde.
17. **Titel:** Bibliothek zeigt bei drei Unterlagen den rohen Dateinamen („…_ausg_….pdf“, „ohne Datum“), der Eingang einen lesbaren Titel.
    „Nicht doppelt abgelegt ✓“ steht an einem Eintrag, der zweimal in der Liste steht – Wortlaut prüfen.

# Teil 5 – Kalender holen nimmt das Ende nicht mit (Klaus 07.12.2026, Handy, 2.28.103)

18. **Klaus: „Vorhandene Fristen und Termine aus dem anderen Kalender holen“ nimmt die Daten nicht vollständig mit – „bis“-Datum fehlt,
    Balken („Striche“) im Kalender sind nicht durchgehend.** Ursache im Code gefunden (Hauptsitzung, nur gelesen): die Anbieter lesen das Ende
    (`ende` in `FremdTermin`, `app/kalender-anbieter.ts` Google/Microsoft; Gerätekalender prüfen), aber beim Einlesen wird es nirgends zu
    `bisTag`/`endeZeit` des Termins (`lib/kalender-einlesen.ts` nutzt `ende` nur für `fremdStand`; kein `bisTag` im Einlese-Weg). Zu bauen:
    Ende → `bisTag` (mehrtägig; ganztags: Ende bei Google/Microsoft/ICS ist der Tag DANACH, also minus 1 Tag) und `endeZeit` (mit Uhrzeit);
    schon geholte Termine beim nächsten Holen nachtragen (Stand ändert sich nicht → eigener Nachtrag nötig); Rückweg prüfen (Termin mit
    `bisTag` hinaus: `lib/kalender.ts` `e.ende`). Probe mit mehrtägigem Termin, Gegenprobe. Danach Klone Private Akte und Private Brain Pro nachziehen.
19. **Knöpfe „Löschen · Abbrechen · Speichern“ im Fenster Termin/Erinnerung am Handy zu groß** (Klaus: „immer noch“). Flacher, eine Reihe.

# Teil 6 – Tagesliste im Kalender viel zu hoch (Klaus 07.12.2026, 15:17, Tablet, 2.28.103)

20. **Mein Kalender, Liste unter dem Kalender („Tag (1)“):** der Kasten mit EINEM Eintrag ist rund 500 px hoch (gemerkte/gezogene Höhe bzw.
    Höhe „nach freiem Platz“), der Eintrag steht mittig in viel Leerraum; selbst kleiner gezogen bleibt er zu hoch. Soll: Höhe folgt dem Inhalt
    (ein Eintrag = eine Zeile in Standardhöhe wie andere Zeilen/Knöpfe), höchstens bis zum freien Platz, dann rollen. Am Handy stimmt es schon.

# Teil 7 – E-Mail im Handyformat wie Telekom Mail (Klaus 07.12.2026, 10 Bilder der Telekom-Mail-App im schmalen Fenster)

Gebaut wird im **Privat-Brain-Pro** (Quelle des Postfachs, `assets/live-mail.js`, `native/*`), danach `public/apps/pb-mail/` hier und der Klon
der Privaten Akte nachziehen. Eigene Teile der Akte: `apps/fa-pbmail-bruecke.js`, `apps/fa-pbmail-thema.css`, `app/postfach.tsx`.
Klaus: „Übernimm, was technisch machbar und einfach zu handhaben ist. Das von Telekom ist eine sehr gute Lösung für die Handyansicht.“

21. **Kopf des Postfachs in der Akte zu hoch:** die Zeile mit „Schließen“ und der Information ist dreimal so hoch wie die Felder darunter.
    Soll: eine flache Zeile; „Schließen“ = Pfeil „‹ zurück“ zur Familienakte; Meldungen (Hinweis, Fehler) flach in ein bis zwei Zeilen,
    verschwinden nach Tipp darauf.
22. **Schmal (Handy, geteiltes Fenster): drei Ebenen statt geteiltem Bildschirm** (Klaus bevorzugt das): Ordnerliste (Posteingang, Entwürfe,
    Spam, Gesendet, Papierkorb, eigene Ordner, je mit Zahl) → Liste der Mails → Mail im Vollbild. Oben nur: „‹“ zurück, „3 von 42“,
    Weiterleiten-Pfeil, „⋯“ (Verschieben, Löschen, Spam melden, Als ungelesen, Drucken); Absender-Zeile aufklappbar (Von/An); Antworten als
    runder Knopf unten rechts; auf der Ordner-Ebene dort „Neue Mail“. Dreimal zurück = wieder bei der Ordnerliste/Navigation. ☰ = Konten,
    Einstellungen, Hilfe.
23. **Schreiben im Vollbild:** oben ✕, Konto, Senden, „⋯“ (Entwurf speichern …); An mit Cc/Bcc, Betreff mit Büroklammer, darunter der ganze
    Platz für den Text; Anhänge unten. Heute ist das Schreibfeld im Handyformat zu klein zum Schreiben.
24. **Breit (Tablet/PC), Anordnung nebeneinander/übereinander/„Ordner anzeigen“:** Ordnerspalte minimierbar (Klick oder zusammenschieben →
    nur Strich-Symbole, Klick öffnet wieder), auch wenn „Ordner anzeigen“ gewählt ist; in „übereinander“ dasselbe für die Leiste oben
    (Symbole kleiner, ohne Text). Die Liste der Mails oben nur halb so hoch (rund drei Mails rollen), damit mehr von der Mail zu sehen ist –
    ebenso beim Schreiben.
25. **Weniger in der Anzeige oben**, Zurück-Knöpfe wie bei Telekom (ein Pfeil, immer an derselben Stelle). Erst Vorschau/Vorschläge für
    Klaus (schmal: Weg 22; Alternative: geteilte Ansicht mit kleinerer Liste), dann bauen.
26. **Mail-Reiter als echtes Vollbild (Klaus 07.12., 15:36, Bild Private Brain Pro 1.0.71 am Handy):** im Mail-Reiter wird der ganze Kopf
    (App-Name/Version, ←/→/☰ und die Reiterleiste Dateien/Mail/…/Kalender/Einstellungen) ausgeblendet; sichtbar ab der Konto-/Postfach-Zeile,
    mit nur EINEM „‹ Zurück“, der in die Ansicht mit Navi-Leiste zurückführt. Gilt für Private Brain Pro und die Klone (Familienakte,
    Private Akte). Den eigenen Postfach-Rahmen der Familienakte (`app/postfach.tsx`: „Schließen“ → „‹ Zurück“, flache Kopfzeile) zieht die
    Bausitzung 2.28.104 gleich mit; der Kopf in pb-mail selbst gehört der E-Mail-Sitzung.
