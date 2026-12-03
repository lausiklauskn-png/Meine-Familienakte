# Plan 02.12.2026 – Familienakte vereinfachen (aus der Plansitzung mit der Privaten Akte)

Klaus 02.12.: „In der Familienakte die Wege kürzen. Nicht 8 Klicks bis zum E-Mail-Postfach. Nicht viele verschiedene Worte für eine
einzige Sache. Immer direkt zu dem Kasten springen, der gewählt wurde.“ Vorbild ist die Einfachheit der Privaten Akte – nicht alles muss
gleich sein. Der ganze Plan der Sitzung: Repo Private-Akte `docs/PLAN_2026-12-02_RUECKMELDUNG.md`.
Gebaut wird erst nach Klaus' Ja, Sichtbares zuerst als Vorschau.

## Regeln für jede Änderung
1. **Kurze Wege:** höchstens zwei Tipps von der Startseite zu jedem Ziel (Postfach, Eingang, Backup, Kalender, Tagebuch).
2. **Ein Wort für eine Sache** – überall dasselbe, in Knöpfen, Hilfe, Meldungen.
3. **Direkter Sprung:** jeder Knopf öffnet genau den gewählten Kasten (aufgeklappt, im Bild), nicht eine Seite, auf der man weitersucht.
4. Nichts Doppeltes: gibt es einen Weg schon, kommt kein zweiter dazu.

## Liste der Verbesserungsvorschläge (wächst; abhaken mit Datum/PR)
- [ ] **Abgleich zwischen Geräten** (6 Wege): gemeinsame Festplatte als eigene Karte und alte Einzelübergabe ausblenden; „Synchron
      halten“ bleibt der eine Ordner-Weg; Cloud-Ordner hereinholen zum Import/Eingang; später ein Knopf „Gerätesynchronisation“ wie in der
      Privaten Akte (Bewertung im Plan der Privaten Akte, Punkt 3).
- [ ] **Startseite, schnelle Wege** (2.28.93: E-Mail schreiben, Postfach, Post ansehen, Fristen & Termine, Neue Unterlage, Tagebuch,
      Assistenz): auf das Nötige kürzen; was in der Kopfleiste schon steht, nicht noch einmal.
- [ ] **E-Mail:** Postfach in einem Tipp; „E-Mail schreiben“ öffnet direkt das Schreibfenster – heute Fehler „Das Schreibfenster ließ
      sich nicht öffnen“ (Bild 02.12., 2.28.93; `public/apps/fa-pbmail-bruecke.js`, Nachricht `fa-pbmail-entwurf`).
- [ ] **Ein Wort je Sache** – Kandidaten (prüfen, eins wählen): Datentresor / Pro-Tresor / Tresor / Sicherheitscenter · Eingang /
      Eingangszentrale / Post ansehen · Sicherung / Vollsicherung / Backup / zweiter Ort · Tagebuch / Erinnerungsprotokoll · Assistenz / ✦ /
      Mit KI arbeiten.
- [ ] **Backup mit Fortschritt** (Plan PA Punkt 1): Fortschritts-Rückruf in `writeFullFamilyBackup`, Anzeige „Unterlage x von y“, Ordner
      „Backups“ vorschlagen, Warnung im Tresor-Ordner, abgebrochenes Backup melden. Kommt per Pin in die Private Akte.
- [ ] **Tagebuch per Sprache** (Plan PA Punkt 5): „Tagebucheintrag …“, „Eintrag ins Tagebuch“, „was habe ich heute gemacht“ im
      Erinnerungs-Fenster → Reiter Tagebuch (`erinnerungAusText`, `lib/family-memory.ts`).
- [ ] **Kalender-Seite:** Kästen einklappbar, Notizen/Tagebuch als Knöpfe oben (Plan PA Punkt 7) – prüfen, ob es in der Familienakte passt.
- [ ] **Einrichten-Leiste wie in der Privaten Akte** (Klaus 02.12., Bild: Familienakte 2.28.93 Startseite mit aufgeklapptem Kasten
      „Datentresor & Sicherung“): der Kasten „Datentresor & Sicherung“ auf der Startseite entfällt. Stattdessen oben über dem Suchfeld schmale
      Pillen (schmaler, nicht so fett wie in der Privaten Akte): rot = noch nicht eingerichtet, grün = läuft. Tipp öffnet genau den
      zugehörigen Kasten zum Ändern; danach wird die Pille grün; sind alle grün, verschwindet die Leiste und man ist wieder auf der
      Startseite. Vorlage: `einrichtenLeiste`/`einrSchritte` in `app.js` der Privaten Akte (0.9.23). Schritte hier: Datentresor, Backup,
      Spracherkennung, KI-Schlüssel, Auto-Backup (zweiter Ort).
- [ ] **Leiste oben selbst einrichten** (Plan PA Punkt 10): Knöpfe verschiebbar, aus dem Menü in die Kopfleiste ziehen (z. B. Drucker,
      Schriftgröße), dort mit eigener Farbe, im Menü Standardfarbe; je Gerät gemerkt.
- [ ] **Gesundheit nicht extra schützen** (Klaus 02.12.: „Das sind meine persönlichen Daten … muss ich nicht verbergen, auch nicht vor
      Blicken hinter meinem Rücken. Es sei denn, ich mache die Maske drüber, weil ich mit KI arbeite“). Noch vorhanden (Befund 02.12.,
      2.28.93): Kasten „Gesundheitsinhalt geschützt“ statt der Einzelheiten im Dossier (`protected-dossier`, health-portal.tsx ~2804),
      Hinweis „Gesundheitsbezug: Anzeige … datensparsam“ (~2534), „Datensparsame Dokumentvorschau“ ohne Miniaturen bei Gesundheit/Behörde/
      Finanzen (~4348), Hilfe-Thema „Wie werden Gesundheitsangaben geschützt?“ und Sätze „Gesundheit bleibt im geschützten Bereich“.
      **Gebaut 02.12.:** Hinweis „Datensparsame Dokumentvorschau“ weg, Dossier-Titel offen, Gesundheit geht in Workflow PDF wie jede
      Unterlage. **KI (Klaus 02.12.: „Die Sperre ergibt keinen Sinn … ein Button, Gesundheitsakten werden priorisiert verdeckt, man kann sie
      wegklicken“):** keine Rückfrage je Auftrag mehr; im ✦-Fenster der Schalter „Gesundheit verdeckt / frei“ (ab Werk verdeckt, je Gerät
      gemerkt, `GESUNDHEIT_SCHALTER` in `lib/claude-akte.ts`). Frei = Gesundheit geht wie alles andere durch die Maske. Gilt auch für
      „Mit KI benennen“ beim Ausfüllen.

## Bausitzung 03.12.2026 – Entscheidungen (Claude entschieden, Freibrief)

Brief `docs/BRIEF_SITZUNG_2026-12-03_FAMILIENAKTE-VEREINFACHEN.md`, Vorbild die Private Akte (nur gelesen, `main` @ `c32b455`).

1. **Kalender (Punkt 15b–e der Privaten Akte, P7)** – gebaut wie in der Vorschau mit Klaus' Ja. Ansichten-Leiste links ab 900 px Kartenbreite
   (gemessen an der Karte, nicht am Fenster: die Akte hat eine Seitenleiste), darunter eine Reihe mit kurzen Wörtern. „Alle offenen (n)“
   als zweiter Chip neben „Zeitraum (n)“ statt eines eigenen Fensters; `meinKalenderOeffnen(tag, id, true)` öffnet gleich alle (15b) –
   **Zeile für die Private Akte:** ihr Aktenschrank-Knopf „Alle n im Kalender ansehen“ kann `?alle=1` bzw. `meinKalenderOeffnen(undefined, undefined, true)` nutzen.
   P7 in der Familienakte: der Kalender liegt auf „Fristen und Aufgaben“; Notizen und Tagebuch (mit „letzter Eintrag: TT.MM.“) als Knöpfe
   oben neben der Glocke, „Kalender verbinden“ ganz unten. Die Karten der Seite sind schon einklappbar (`KlappLeiste`).
2. **Einrichten-Leiste** – Pillen Tresor · Backup · Spracherkennung · KI-Schlüssel · Auto-Backup · **Geräte abgleichen** (grau, bis gewählt;
   Punkt 7). Spracherkennung grün, sobald das Gerät diktieren kann (wie in der Privaten Akte), sonst grau. Tresor rot auch, wenn die Akte
   nur im Speicher des Browsers liegt. In der Demo keine Leiste. Beim Schließen fragen: Android = Zurück am Anfang der Seiten
   (`familienakte:am-anfang`), Windows = Fenster schließen (`onCloseRequested`, Recht `core:window:allow-destroy`); „Nein, heute nicht“
   gilt für die Sitzung. Der Kasten „Datentresor & Sicherung“ und mit ihm „Akte aktualisieren“ fallen von der Startseite (Ablegen steht im Kopf).
3. **Startseite** – vier Kästen im blauen Feld: Termine & Fristen (klappt auf, rollt in sich), E-Mails (Postfach), Eingang, Unterlagen
   (springt in die Dokumente – ein Tipp statt Aufklappen, die Bibliothek ist die Liste). Das Zahlenband (Objekte, Vorgänge, nächste
   Aufgabe/Frist) fällt weg: Termine stehen im Kasten, Vorgänge hinter „Cockpit · n offen“. „Jetzt dran“ bleibt (Klaus' Ja vom 02.12.).
   Von den sieben schnellen Wegen bleibt nur „E-Mail schreiben“ – Postfach, Ablegen, Kalender, Tagebuch und ✦ stehen im Kopf.
   Kästen, Aktenschrank/Lebensbereiche und Lebensbereiche selbst lange drücken und ziehen (gemerkt), Lebensbereiche sortierbar
   (A–Z ab Werk). Seitenleiste 34 px je Zeile.
4. **E-Mail** – Befund: die Brücke wartete nur 20 s auf „Verfassen“, das erst nach dem Laden der Konten erscheint. Jetzt bis 90 s,
   „Postfach lädt …“ nach 2 s, ohne Konto „Noch kein Postfach eingerichtet“. Postfach und Schreiben je ein Tipp (Kopf, Kasten, „E-Mail schreiben“).
5. **Ein Wort je Sache** – Tresor (statt Datentresor), Eingang (statt Eingangszentrale), Backup (statt Vollsicherung/vollständige Sicherung),
   Auto-Backup (statt Sicherung an einem zweiten Ort), Seite „Tresor & Backup“ (statt Sicherheitscenter / Sicherheit & lokaler Tresor),
   Tagebuch, ✦ „Mit KI arbeiten“. Umgestellt mit einer Liste fester Ersetzungen samt Artikel (die/der → den/des …), alte Fassungshinweise
   bleiben wörtlich. „Assistenz“ bleibt als Bereich (Korrespondenz), der Weg zur KI heißt überall ✦.
6. **Gesundheit** – keine Abdeckung mehr in der Bestandsvorschau, Cockpit-Karte ohne „Geschützter Fachbereich“, Hilfe-Thema heißt
   „Gesundheit und KI“ (in der App kein Sonderweg, zur KI der Schalter). Die Kennung `gesundheit-schutz` bleibt (Sprungziele).
7. **Geräte abgleichen** – ein Knopf auf „Tresor & Backup“ und als Pille; ein Tipp schaltet Meine Geräte, Festplatte, Netz und Paket frei.

**Vermerk Klaus 02.12.2026 abends:** Als Erstes die Private Akte wegen der eigenen Kopfleiste (Plan Punkt 10, dort Punkt 10 „Leiste oben selbst
einrichten“) prüfen und einen Entwurf machen – Klaus will sehen, was Claude sich dabei gedacht hat. Stand Private Akte (`main` @ `c32b455`): nur
geplant („Vorschau zuerst“), nicht gebaut, keine Vorschau. Entwurf der Familienakte: `docs/vorschau/kopfleiste-2026-12-03.html` (nicht gebaut).

**Abgleich mit der Privaten Akte, Zweig `ccr-9c318bd5-kltcn0` (02.12. spät, noch nicht auf main/ausgegeben):** dort gebaut P10 Leiste selbst einrichten
(`pa_leiste_v1`, Überlauf hinter ⋯, „Leiste zurücksetzen“ nur nach eigener Änderung), P4 „E-Mails n neu“, P5/P7 Tagebuch/Kalender-Kästen, P1 Backup
mit den Bausteinen dieses Klons. **Übernommen (Claude entschieden):** „n neu“ am Kasten E-Mails (`app/mail-neu.ts`, gleiche Regel: ProMail, INBOX,
höchstens alle 15 Min., ohne Internet keine Zahl). Der Kopfleisten-Entwurf folgt ihrem Verhalten. **Für die Private Akte von hier:** Kalender
(Ansichten, von–bis, Farben, Vollbild, `meinKalenderOeffnen(…, true)`) und die Frage beim Schließen unter Windows (`onCloseRequested` in JS mit Recht
`core:window:allow-destroy` – keine Rust-Änderung nötig).

**Kopfleiste gebaut (Klaus 02.12. abends: Entwurf „abgesegnet“, Antworten im Gespräch; danach Freibrief „Fragen selbst beantworten“):**
Wörter unter den Zeichen am PC/Tablet immer, **am Handy (bis 600 px) keine Wörter und höchstens drei Knöpfe oben**, damit Name und
Versionszeile (Tipp = Update) ganz sichtbar bleiben. **Nicht bunt:** oben alle Knöpfe wie bisher mit gleichem Hover (das grüne Leuchten an
„Ablegen“ entfällt); im Menü nicht aktivierte **weiß**, aktivierte, die oben nicht hinpassen, **hellgrau** (statt Punkt). Das Menü öffnet ein
**Pfeil** (⋯ sah am Handy aus wie das Menü der Navigation), es ist klein (5 Spalten). Kästen der Startseite lassen sich nach oben ziehen
und bleiben dort (Termine & Fristen, E-Mails = Post, Eingang, Unterlagen). Ab Werk oben: Erinnerung · Kalender · Ablegen · Post · Netz ·
Schrift · Discovery (am Handy Erinnerung · Kalender · Ablegen – die meistgebrauchten; Post und Internet hinter dem Pfeil); im Menü Tagebuch, Mit KI arbeiten, Drucken, Tresor & Backup, Spracherkennung, Fristen,
Eingang, Unterlagen, Hilfe, Abmelden (nur Menü), „Installieren“ (Web-App). Tagebuch-Zeichen überall das aufgeschlagene Buch (zwei gleiche
Seiten, Klaus: das schmale Buch sah aus wie „Felder teilen“); das Verzeichnis hat dafür das Baum-Zeichen. Merker `familienakte-kopfleiste-v1`.
Code: `app/kopfleiste.tsx`, Ziehen über `app/ordnen.ts` (Gruppen `kopf`, `kopfmenue`, `ak`). Probe `kopfleiste-einrichten`.

## Gerätetest 03.12.2026 (Klaus, 2.28.95 am Tablet) → Fassung 2.28.96 (Claude entschieden, Freibrief)

1. **Backup im Ordner des Pro-Tresors:** „Abbrechen“ an der Rückfrage vergisst den gemerkten Ordner und öffnet sofort die Ordnerwahl neu
   (`sicherungszielVergessen`, Schleife in `runFullBackupMit`); wer in der Ordnerwahl abbricht, bricht das Backup ab – nichts wird geschrieben.
   Vorher blieb der Pro-Tresor-Ordner gemerkt und dieselbe Frage kam bei jedem Backup wieder.
2. **Einrichten-Leiste kein kurzes Rot:** die Leiste merkt ihren letzten Stand über den Seitenwechsel (`zusatzZuletzt`) und zeigt den
   Tresor erst, wenn sein Zustand 1,5 s stabil ist („offen“ sofort, `useTresorStabil`). Klaus' Bild zu „mehrere Fehlermeldungen
   hintereinander“ kam nicht an – **offen**.
3./4. **„Passwort anzeigen“** als ein Baustein (`PasswortZeigen` in `app/ui-controls.tsx`): Kästchen direkt am Wort, Hinweis darunter über die
   volle Breite. An allen Passwort- und Schlüsselfeldern: Backup, Einlesen/Wiederherstellung (vorher schon), Festplatte, zweiter Ort,
   „Ausfüllen“-Zugang (3 Felder), Claude-Schlüssel („Schlüssel anzeigen“), Mistral-Schlüssel im Pseudo-Fenster.
5. **Liste unter dem Kalender:** im Vollbild nimmt der Kalender nur seine Höhe (höchstens 75 %), die Liste den Rest; kein fester 3:2-Anteil mehr.
6. **Ansichten-Leiste einklappbar:** kleiner Doppelpfeil links im Kalenderkopf (`data-mk-leiste-pfeil`), gemerkt je Gerät
   (`familienakte-kalender-leiste-zu`); zu = der Kalender bekommt die ganze Breite.
7./9./10. **Erledigt und zurückgestellt bleiben im Kalender:** an ihrem Tag verblasst (Balken 38 %, Zeile 55 %, „· erledigt“ /
   „· zurückgestellt“), nicht in der roten Tageszahl, nicht unter „Überfällig“, nicht in „Alle offenen“, keine Glocke (die Glocke plant nur
   Offenes). In der Zeile statt des Hakens „Wieder öffnen“. Gelöscht (Papierkorb) und archiviert = weg. „Jetzt dran“ nimmt Zurückgestelltes
   jetzt auch bei Gewährleistung/Vertrag/Ereignis heraus (`lib/family-cockpit.ts`). „Mehrfach überfällig“ waren verschiedene offene Termine –
   die lassen sich jetzt abhaken, ohne aus dem Kalender zu verschwinden.
8. **„So fängst du an“ › „Ausblenden“** oben rechts im Kasten nimmt ihn ganz weg (zählt wie „alle drei überspringen“); „Überspringen“ je
   Schritt bleibt.

Probe neu `geraetetest-0312` (10). Am Gerät ungeprüft.
11. **„Jetzt dran“ → „Als Nächstes“** (Klaus 03.12.: klang nach „der Termin ist genau jetzt“; sein Ja zu „Als Nächstes“): sichtbare Überschrift
    im blauen Feld (`.hero-jetzt-kopf`, Hinweis nennt überfällig/heute/bald fällig/wartet/neu), Hilfe-Texte nachgezogen.

## Gerätetest 03.12. mittags (Klaus, 2.28.95 am Tablet, Eingangszentrale) → gebaut in 2.28.97 (Bausitzung 03.12. abends, Stand unten)

1. Eingang-Zeile: Knöpfe „Zuordnung prüfen“, „Zurückstellen“, „An KI“ zu hoch und zu groß (Klaus mit großer Schrift) – flacher, kleiner, nebeneinander.
2. „Zuordnung prüfen“ scrollt nicht ganz nach oben (Fenster-Kopf abgeschnitten).
3. Löschen fehlt: zu große Datei (z. B. Windows-Setup 93 MB, „Dieses Gerät schafft sicher 20 MB“) – nur „Abbrechen“, kein „Aus dem Eingang löschen“; auch im Prüf-Fenster kein Löschen. Gehört an Zeile und an das Prüf-Fenster.
4. Neuer Lebensbereich / neue Dokumentenart beim Prüfen eintippen (Bsp. „Newsletter“): wird nicht angelegt – erscheint nicht unter den Lebensbereichen, keine neue Dokumentenart. Newsletter sollen später nach Ablaufdatum sortiert/aufgeräumt werden.
5. „Lebensbereich“ und „Bereich“ im Prüf-Fenster wirken doppelt – Klaus: „brauchst du nicht ändern“ (nur notiert).
6. Haken „Zuordnung stimmt“ gesetzt, aber „Bestätigen“ funktioniert nicht; nach Zurückgehen ist alles wieder weg (Eingaben gehen verloren).
7. Eingangszentrale (Dokumente › Eingang): alle Kästen einklappbar (Neue Unterlagen erfassen, Eingänge prüfen, E-Mails/E-Mail-Wege, Eingangsordner, Cloud-Ordner …), wie die Klapp-Karten der Startseite; offen bleibt nur der Kasten, zu dem man von einer anderen Seite gesprungen ist. Wege zum Postfach bleiben wie sie sind (Klaus: „Lass es so. Nur einklappbar.“).
8. Eingänge prüfen: jeder Eingang nur eine Zeile (Titel, Art, Bereich, Größe, Stand), Tipp klappt auf → dann Zuordnung prüfen/Zurückstellen/An KI/Löschen. Bei 100 Eingängen sonst zehnmal scrollen.
9. Was über den Datei-Organizer schon eingeordnet kam (bestätigt), soll nicht „Prüfung erforderlich“ zeigen, sondern ehrlich: eingeordnet vom Organizer, ggf. „noch ansehen?“. Klaus' offene Frage: ist die Einordnung richtig? → sichtbar machen, was der Organizer vorgeschlagen hat, damit ein Blick reicht.
10. Zwei Wege zu denselben Unterlagen (Eingangszentrale vs. Dokumentenbibliothek/„Stapel noch einordnen“) verwirren – beim Bau prüfen, ob „Stapel noch einordnen“ und „Eingänge prüfen“ eins werden können.
11. „Bestand prüfen“ (Dokumente): altes FaWoGa-Pilotwerkzeug (2.27.2, 12.10.) zum einmaligen Durchsehen eines großen alten Ordners; Knöpfe brauchen die Ordnerwahl des Browsers (am Tablet tot), Info-Kasten „Testbestand/ZIP-Ausgangsdatei“ ist Pilot-Rest. Private Akte hat es nicht – dort kommt Altbestand über den Datei-Organizer. Vorschlag: aus dem Menü nehmen, in der Eingangszentrale ein Satz „Alten Ordner sortieren → Datei-Organizer“; Code bleibt still liegen (Proben/Systemprüfung beachten).
12. Doppelungen: Gleiches erkennt der Eingang schon (Prüfsumme, „Nicht doppelt abgelegt“), der Organizer lässt eigene Doppelte im Ordner. Neu: „ähnlich wie … in der Akte“ am Eingang (Absender+Datum+Titel), Knopf Vergleichen, dazu Löschen (Punkt 3). Ersetzt den Dubletten-Teil von „Bestand prüfen“.
12a. Fassungs-Erkennung aus dem Datei-Organizer (`lib/pdfkennung.ts`, PDF-/ID gleiche Herkunft, anderer Inhalt = „ähnlich: Fassung“) byte-gleich mit Pin übernehmen; am Eingang „ähnlich wie … in der Akte“ mit Auge, „Beide behalten“, Löschen – gleiche Bedienung wie im Organizer. Ohne PDF: Absender+Datum+Titel.
12b. Abgleich vor der Übergabe über den Tresor: Akte legt eine verschlüsselte Fingerabdruck-Liste ins Tresor-Fach (je Unterlage SHA-256, PDF-Herkunftskennung, Absender/Datum/Titel – kein Inhalt), nach jedem Ablegen aktuell. Organizer liest nur diese Liste: „schon in der Akte“ (geht nicht mit) / „ähnlich wie … in der Akte“ (Beide behalten / Weglassen). Kein Vollzugriff des Organizers auf die Akte. Eingangsprüfung 12a bleibt zweite Sicherung. Brief an Datei-Organizer.
12c. Je Gerät ein Tresor; Fingerabdruck-Liste gilt je Gerät, wird nach „Geräte abgleichen“ neu geschrieben. Tresor auf externer Festplatte möglich, aber nur erreichbar, wenn sie dranhängt – Rat: Festplatte als gemeinsamer Abgleich-Ort, nicht als einziger Tresor.

**Gebaut in 2.28.97 (Bausitzung 03.12. abends, Freibrief):**
- **6** Ursache: „Bestätigen“ war bei einer Datei über der Gerätegrenze (Punkt 3) still gesperrt; Zurück verwarf das Formular. Jetzt immer antippbar, die Meldung sagt den Grund (`data-fehlt`) und wird ins Bild gerollt; Eingaben bleiben je Datei als Entwurf in der Sitzung (`PRUEF_ENTWUERFE`, Name|Größe|Zeit), bis gespeichert ist.
- **3** Löschen im Prüf-Fenster und am Kasten „zu groß“ (`onLoeschen` → `eingaengeLoeschen`), dazu an jeder aufgeklappten Zeile. **4** eigene Bereiche/Arten bleiben (`app/eigene-wahl.ts`, `familienakte-eigene-wahl-v1`), stehen danach zur Wahl und als Lebensbereich auf der Startseite (auch mit 0 Unterlagen).
- **8, 1** jeder Eingang eine Zeile (`.queue-zeile`), Tipp klappt auf, Knöpfe klein; „Alle Zeilen aufklappen“ gemerkt. **2** Prüf-Fenster öffnet oben. **7** alle Kästen der Eingangszentrale einklappbar (`KlappLeiste` mit `vorgabeZu`, Sprung öffnet den Ziel-Kasten).
- **9** Organizer-Eingeordnetes: „vom Organizer eingeordnet“ mit dessen Vorschlag. **10** „Stapel (noch einordnen)“ heißt „Stapel scannen“ (Stapel = Kamera, Eingang = Prüfen); zusammengelegt nicht. **11** „Bestand prüfen“ nur im Expertenmodus (Menü und Fuß), Satz „Alten Ordner sortieren → Datei-Organizer“ in der Eingangszentrale.
- **12a** `lib/pdfkennung/pdfkennung.ts` byte-gleich, Pin `lib/pdfkennung/HERKUNFT.json` (Datei-Organizer @ `b391aaa`, gleich auf main `d37e179`), nur über `tools/pdfkennung-nachziehen.mjs`, `--pruefen` in `check:herkunft`. **12** `lib/aehnlich-in-akte.ts`: gleiche PDF-Herkunft = „Fassung“, sonst Datum gleich + Absender nicht verschieden + Titel ähnlich; am Eingang „ähnlich wie … in der Akte“ mit Ansehen, Beide behalten, Löschen.
- **12b/12c** `lib/fingerabdruecke.ts`, `app/fingerabdruck-liste.ts`: Liste im Format der Privaten Akte (`format: "fingerabdruecke"`, `fassung: 1`, `app`, `geraet`, `stand`, `eintraege[]` mit sha256, pdfKennung, absender, datum, titel, groesse), je Gerät, ohne Bsp.-Akten und Aussortiertes, nur bei offenem Tresor und geändertem Inhalt. Das Tresor-Paket kann nicht ersetzen: jede neue Fassung ist ein neuer Eintrag unter `Dokumente/fingerabdruecke-familienakte-<gerät>/`, Name `fingerabdruecke-familienakte.json` – Leser nehmen je Gerät den neuesten.
- **Dokumentenbibliothek (Klaus 03.12. abends, Bilder Private Akte zum Vergleichen):** nur noch Zeilen, Kartenansicht und Pfeil weg; Auge klappt die Karte schlank auf (ohne Vorschaubild, eine Spalte), „Direkter Treffer“ als aufgeklappte Zeile; Stift = Bereich ändern für diese Unterlage, Mülleimer = „Aus der Akte nehmen“ (zurückholbar). Probe `bibliothek-auge`.
- **Kalender-Meldung „Browser-Datentresor nicht erreichbar“:** die Schreibprobe des Browser-Tresors hieß immer `.schreibprobe`; scheiterte `removeEntry` (zweiter Tab, noch offene Datei), galt der ganze Tresor als nicht erreichbar. Jetzt eigener Name je Probe, Aufräumen ohne Fehler (`probeAufraeumen` in `app/local-vault.ts`).

Vorschläge von Claude, noch ohne Bau: „Bestand prüfen“ ist das alte Pilotwerkzeug (2.27.2) und gleicht keine Tresore ab; Abgleich Handy/PC = „Geräte abgleichen“ (Festplatte, eigenes Netz, Paket). Die Private Akte hat „Bestand prüfen“ nicht und noch keinen Geräteabgleich (Plan 02.12.: später ein runder Knopf).
