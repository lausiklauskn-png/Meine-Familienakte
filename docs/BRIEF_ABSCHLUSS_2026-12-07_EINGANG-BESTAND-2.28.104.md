# Abschluss Bausitzung 07.12.2026 – Eingang, Bibliothek, Beispiele, Kalender-Ende → Fassung 2.28.104

Auftrag: Brief `BRIEF_SITZUNG_2026-12-08_EINGANG-UEBERNOMMEN-FEHLER.md` (Klaus 07.12., Tablet/Handy, 2.28.103), Punkte 1–20
(Familienakte 1–3, 10–20; Private Akte 4–9). Punkte 21–25 (E-Mail im Handyformat) gehören der E-Mail-Sitzung in Privat-Brain-Pro.
Freibrief Klaus 07.12.2026: bauen, prüfen, zusammenführen, veröffentlichen.

## Was gebaut ist (Familienakte 2.28.104)

| Punkt | Befund | Gebaut | Probe (Gegenprobe alter Stand) |
|---|---|---|---|
| 1 | „Übernommen“ ohne „Löschen“ | Löschen an jeder Zeile; bei Übernommenem nur die Zeile, Rückfrage sagt „die abgelegte Unterlage bleibt in der Akte“ (aus der Akte nehmen = Bibliothek) | UI `eingang-uebernommen` (rot) |
| 2 | „Zum Dokument ›“ ins Leere | Sprung ignoriert gemerkte Filter, scrollt zum Treffer; fehlt das Dokument: Karte „nicht in der Akte“ bzw. „aus der Akte genommen“ | UI (rot) |
| 3 | dieselbe Unterlage mehrfach, Übernommenes bleibt ewig | gleiche Datei (Name+Größe) kommt nicht zweimal hinein, solange sie wartet; doppelte „Übernommen“ auf dasselbe Dokument und Erledigtes > 30 Tage gehen beim Laden aus der Liste; Knopf „Erledigte aus der Liste nehmen“ | Kern `run-eingang-bestand-tests`, UI (rot) |
| 10 | „Auto-Backup … ging nicht“ ohne Grund | Meldung nennt den Grund (`fehlschlagText`), geworfene Fehler des Auto-Backups kommen als Meldung statt nur in die Konsole | `run-zweiter-ort-tests` (+1) |
| 11 | zwei verschiedene Tresor-Orte | geprüft, kein Code: die Akte nimmt einen Ordner nur mit passender Tresor-Kennung (`pruefeOrt`); „Meine Familienakte“ ist also ein echter Tresor-Hauptordner mit anderem Namen. Ob es derselbe Tresor wie in der Privaten Akte ist: Kennung unter „Mehr“ vergleichen. Die Private Akte zeigt die Datenträger-Nummer nicht an – deshalb sieht der Ort anders aus | – |
| 12 | Gemerkter Ausgang lässt sich nicht schließen | „Aus der Liste nehmen“ (nur der Merker auf dem Gerät), Satz am grauen Knopf „geht erst, wenn der Pro-Tresor entsperrt ist“ | UI `pro-verbund` (+1) |
| 13 | sechs Vollsicherungen, gleichnamige Notfallblätter | Notfallblatt-Name trägt Tag und Uhrzeit (`notfallblattDateiname`). Die sechs `Familienakte_Vollsicherung_…` sind nach dem Code einzelne Backups („Einzelnes Backup erstellen“ legt jedes Mal einen Ordner an); das Auto-Backup behält nur eine eigene (Kennungsdatei) | `run-sicherung-krypto-tests` (+1) |
| 14 | Beispiele in der echten Akte | Ursache: `app/health-data.json` (Ella, Mattis, „Gesundheitskontakt Nord“) stand fest auf den Gesundheits-Seiten – unabhängig vom Bestand. Jetzt nur in der Demo oder solange Bsp.-Akten geholt sind; sonst leere Seite mit Weg zur Bibliothek; Export ohne Beispiele. „− Bsp.-Akten“ nimmt alles mit Beispiel-Herkunft (Einträge, Belege, Kontakte, Termine, Verknüpfungen) | UI `beispiele-heraus` (rot) |
| 15 | alte „Übernommen“ fehlen in der Bibliothek | Zeile sagt „nicht mehr in der Akte“ (Bestand geladen), kein toter Sprung; „Neu ablegen“ nur, wenn die Datei noch erreichbar ist (Eingangsordner) – sonst „bitte neu in den Eingang ziehen“ | UI (rot) |
| 16 | Bereich im Eingang ≠ Bibliothek | Übernommenes zeigt Bereich (gleiche Regel wie die Bibliothek: gewählter Lebensbereich vor Kategorie, `dokumentBereich`) und Titel des Dokuments. Gefunden dabei: „Bereich ändern“ in der Bibliothek setzte nur `category`, angezeigt wird aber der Lebensbereich aus der Notiz („FaWoGa: …“) – die Änderung blieb unsichtbar; jetzt zieht `dokumenteBereichSetzen` den Lebensbereich mit | UI (rot) |
| 17 | Bibliothek zeigt rohe Dateinamen | Ursache: alter Sichtschutz – Gesundheit wurde ohne Titel abgelegt (`sammelDaten`, Prüfdialog). Jetzt mit Titel und Textauszug; fehlende Titel werden einmal aus dem Eingang nachgetragen (`dokumenteTitelNachtragen`). Wortlaut „War schon in der Akte ✓“ | Kern (titelNachtragen) |
| 18 | Kalender holen ohne „bis“ | `felderAus` liefert `bisTag`/`endeZeit` (ganztags Ende minus ein Tag), Anlegen/Ändern speichert sie, schon geholte bekommen das Ende einmal nachgetragen (Schritt `ergaenzen`, Eigenes bleibt); Rückweg geht mit echtem Ende hinaus | `run-kalender-einlesen-tests` +3 (rot) |
| 19 | Knöpfe im Termin-Fenster am Handy zu groß | flach in einer Reihe (≤ 40 px) | UI `kalender-handy-liste` (rot: 71 px) |
| 20 | Tagesliste 500 px bei einem Eintrag | Ursache: gezogene Höhe setzte `height`, das Raster streckte die eine Zeile (bei Klaus' Bild nachgestellt: 482 px Zeile). Jetzt Höhe nach Inhalt, Obergrenze freier Platz/gezogene Höhe | UI (rot) |
| (6, Wunsch Private Akte) | fester Backup-Ordner nur „Familienakte_Backup“ | `backupOrdnerSetzen("Private-Akte-Backup")` (nur bekannte Namen; Familienakte ruft es nie), nativer Löschbefehl Android/Windows erlaubt auch `Private-Akte-Backup/…` | `run-backup-ordner-tests`, JUnit `SicherungEntfernenTest` (CI) |
| (neu) | Klaus 15:36: Mail im Vollbild, nur „‹ Zurück“ | Postfach-Rahmen der Akte: flache Zeile mit „‹ Zurück“, Hinweise per Tipp weg. Den Kopf in Private Brain Pro selbst nicht angefasst – als Punkt 26 an die Hauptsitzung/E-Mail-Sitzung | – |

## Nicht gebaut

- **Punkte 4–9 (Private Akte 0.9.39):** `add_repo` für `lausiklauskn-png/Private-Akte` wurde in dieser Sitzung zweimal von der Freigabe-Prüfung abgewiesen; laut Hauptsitzung übernimmt eine eigene Sitzung (session_01PwFFS4zXwF3xoEsofW1fFF) die Punkte. Für Punkt 6 liegt hier `backupOrdnerSetzen` bereit. Für Punkt 4 (Notfallblatt-Name) liegt das Muster hier in `notfallblattDateiname` (lib/sicherung-krypto.ts).
- **Klon der Privaten Akte (Kalender):** aus demselben Grund nicht nachgezogen.
- **Punkt 14, Entscheidung für Klaus:** Beispiele ganz aus der echten Akte (auch „+ Bsp.-Akten“ abschaffen, nur Demo)? Gewählt wurde der sichere Weg: nur Beispiele weg, nie Eigenes; „+ Bsp.-Akten“ bleibt.
- **Punkt 10, Android-Freigabe:** ob die Freigabe des Ordners „Backup FamAkte“ verloren ging, lässt sich nur am Gerät sehen; die Meldung nennt jetzt den Grund.

## Ältere Proben

Neu gelaufen und grün: `eingang-pruefung` 16, `postfach` 5, `akte-annahme` 10, `claude-mail` 7, `kalender-ansichten` 9, `kalender-einlesen` 8, `kalender-tag-kennung` 11,
`mein-kalender` 17, `zweiter-ort` 13, `sicherung-einfach` 15, `bsp-akten` 9, `knoepfe-assistenz` 22, `knoepfe-leer` 24, `suche-finden` 15, `geraetetest-0312-mittags` 13,
`organizer-uebernahme` 7, `kalender-liste` 4, `kalender-doppelte` 4, `kalender-eingabe` 6, `ein-arbeitsplatz` 8, `pro-verbund` 10, `datenschutz` 5, `uebersichtlich` 15; `check:android` 28.
**In der CI rot, behoben:** `bsp-akten-pro` Schritt 2 war schon auf main rot (Lauf zu 73fadad abgebrochen, daher unbemerkt): der eine Schreibversuch war die
Fingerabdruck-Liste `fingerabdruecke-familienakte.json` (2.28.97, gewollt), kein Beispiel-PDF – die Probe zählt sie jetzt nicht mehr mit. `dateieingang` „Dublette im SELBEN
Stapel“ legte eine noch wartende Datei ein zweites Mal hinein, was Punkt 3 jetzt verhindert – die Probe nimmt denselben Inhalt unter neuem Namen (Absicht der Probe bleibt).

## Ungeprüft (Gerät)

Alles am Tablet/Handy: Löschen/„nicht mehr in der Akte“ mit Klaus' echten alten Einträgen, Titel-Nachtrag, Kalender-Ende mit Google/Microsoft/Gerätekalender (nur gestellte Termine), Rückweg in den Kalender, Knöpfe/Liste am echten Gerät, Notfallblatt-Name auf SD/SSD, Postfach-Kopf.

## Stundennachweis

| Zeit (UTC) | Was |
|---|---|
| 13:05–13:20 | Brief, CLAUDE.md, Repos (Private-Akte abgewiesen, Meldung) |
| 13:20–14:05 | Punkte 1–3, 15–17 (Kern, Oberfläche, Probe) |
| 14:05–14:20 | Postfach „‹ Zurück“ (Klaus' Nachricht) |
| 14:20–14:40 | Punkte 10–13 |
| 14:40–15:00 | Punkt 14 |
| 15:00–15:25 | Punkte 18–20, Gegenproben |
| 15:25–17:10 | Proben gesamt, CI-Funde (dateieingang, bsp-akten-pro, Bereich ändern), Merge main |
| 17:10–17:50 | Merge, Ausgabe Android/Windows/Marktplatz, Nachweis, Private Brain Pro 1.0.73 |

## Ausgabe

- PR #308 squash-gemergt → main f346b19 (CI grün; ein Android-Job wegen Maven Central 429 einmal neu gestartet).
- **2.28.104 veröffentlicht 07.12.2026:** `android-v2.28.104` (Lauf 47875900047), `windows-v2.28.104` (47875904463), beide `server=ja`, Server-Schritt grün;
  Marktplatz `v2.28.104` (47879896593). Downloads anonym gegen SHA256SUMS geprüft; Nachweis `docs/VEROEFFENTLICHUNG-2.28.104.json`. **Nicht erneut ausgeben; nächste 2.28.105.**
- Private Brain Pro: Kalender-Rahmen auf f346b19 nachgezogen (PR #207, Fassung 1.0.73) – Bauhinweis: aus einem Arbeitsbaum der Familienakte ohne `node_modules` bauen.

## Danach in derselben Sitzung (Klaus' Wort)

- **Private Brain Pro 1.0.73** (PR #207: Kalender-Rahmen auf FA f346b19; Versionsbump inkl. `windows/pruefung/upgrade.mjs` Version **und** Versionscode) –
  veröffentlicht Android `v1.0.73`, Windows `windows-v1.0.73`, Marktplatz; Nachweis dort `docs/VEROEFFENTLICHUNG-1.0.73.md` (#209). Erste Ausgabeläufe rot,
  weil vor Ende der main-Prüfung gestartet – Ausgabe erst nach grüner main-CI auslösen.
- **Familienakte 2.28.105** (PR #311: pb-mail-Klon auf PBP 1.0.72 aus #309, Fassung, CI-Zeitgrenze 60 → 75 min) – veröffentlicht Android, Windows, Marktplatz;
  Nachweis `docs/VEROEFFENTLICHUNG-2.28.105.json`. **Nächste freie Fassung 2.28.106.**
- Offen benannt: „‹“ auf der Ordner-Ebene des Postfachs erreicht die Navigation der Akte nicht (`akte-zurueck` von pb-mail an `app/postfach.tsx`).

## Startauftrag nächste Sitzung

```
Lies CLAUDE.md und docs/BRIEF_ABSCHLUSS_2026-12-07_EINGANG-BESTAND-2.28.104.md.
1) Private Akte (0.9.39 ist draußen, ohne Punkt 6): Klon auf Familienakte 2.28.105 nachziehen, backupOrdnerSetzen("Private-Akte-Backup"),
   Kalender-Ende mitnehmen → 0.9.40 (macht die Private-Akte-Sitzung).
   Postfach: „‹“ auf der Ordner-Ebene → Nachricht akte-zurueck von pb-mail an app/postfach.tsx (Quelle Private Brain Pro).
2) Klaus fragen: Beispiele ganz aus der echten Akte (nur Demo)?
3) Gerätetest 2.28.104 mit Klaus: Eingang „Übernommen“, Bibliothek, Kalender holen (mehrtägig), Tagesliste am Tablet.
```
