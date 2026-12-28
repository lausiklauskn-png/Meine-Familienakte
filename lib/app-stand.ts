import type { KartenStand } from "../app/landkarte";

/**
 * Stand je Kasten der Landkarte (Klaus 07.11.2026, Sitzung 4; wie status.json im Sage-Protokoll).
 * Was hier nicht steht, ist fertig. Jede Bausitzung trägt hier ein, was sich mit ihrer Fassung ändert; die Hilfe umrahmt
 * Geändertes mit blauem Punkt „neu“, bis man den Kasten antippt (höchstens 14 Tage; bis 09.11. golden).
 * „selbst“: rot (einschalten) wird grün, sobald es auf diesem Gerät eingerichtet ist (Kennung wie in hilfeEingerichtet).
 */
export type StandEintrag = { stand: KartenStand; seit?: string; selbst?: "datentresor" | "fristen-kalender" | "app-glocke" };

export const APP_STAND: Readonly<Record<string, StandEintrag>> = {
  // 2.28.147: Gegenlesen mit KI (lib/gegenlesekern/ gemeinsam mit der Privaten Akte, lib/gegenlesen-akte.ts, app/gegenlesen.tsx, app/gegenlesen-dienst.ts), zweiter Betragsleser (Datei-Organizer d357abee), vier Befunde aus der Prüfung von 2.28.146 (scripts/run-befunde-147-tests.mjs)
  // 2.28.146: Akten Person › Bereich › Art (lib/akten-ordnung.ts, app/akten-ansicht.tsx), markieren, ziehen, Menü (app/unterlagen-ordnen.tsx), Seiten ordnen (app/seiten-ordnen.tsx, lib/pdf-seiten.ts), falsch herum liegende finden (lib/seitenfolge.ts), Einlesen in eine Akte mit Tresor-Originalen, Doppelte suchen
  // 2.28.145: jüngste vollständige Sicherung jeder Art, Datum und Zahl vorher, fehlende und beschädigte Dateien zurückholen (app/local-vault.ts), Hintergrundaufgabe der Pro-Apps für Sichern und Übergeben (app/arbeit-dienst.ts, public/native/pro-hintergrund.js), Organizer 0.4.62 mit schonDa
  // 2.28.145: Tresor-Paket mit Heilen halber Inhaltsverzeichnisse, Hinweis und „Briefe ohne Eintrag suchen“ (app/tresor-befund.tsx, lib/tresor-befund.ts)
  // 2.28.145: ausgeblendet – die ganze Akte in den gemeinsamen Tresor (app/akten-umzug.ts, UMZUG_FREI)
  // 2.28.144: Alltagswörter der Suche (lib/alltagswoerter.ts), Bedeutungssuche läuft mit und rechnet von selbst nach (app/bedeutung-suche.ts, app/bedeutung-aufbau.ts), Unterlagen auf den Bereichsseiten (lib/bereich-seiten.ts)
  // 2.28.144: Wiedererkennen nur über Prüfsumme und Herkunft (lib/organizer-aktualisieren.ts), Eingang-Befund (lib/eingang-befund.ts), Stand der Sicherung (lib/sicherung-stand.ts), Ampel „seit der letzten Sicherung neu“, Ausfall des Datenträgers, Platz auf dem Gerät (lib/zweiter-ort.ts, mitFrist in app/nativer-ordner.ts), Datenträgernamen (lib/datentraeger.ts)
  // 2.28.144: gemeinsamer Tresor (lib/gemeinsamer-tresor.ts, app/uebergabe-ort.ts, zweiter Platz im FamilienakteTresorPlugin), Schreibweisen je Person (lib/person-namen.ts), Testaufzeichnung (lib/testaufzeichnung.ts), Bedeutungsmodell in der gemeinsamen Ablage (app/bedeutung-pakete.ts)
  // 2.28.143: Tempo mit 600 Unterlagen (gemerkter Registerstand, Zusammenhänge in Stücken), Fristen-Sammler mit sofortiger Wirkung, Arbeitszeichen, keine Fristen aus Kontoauszügen, „Als Nächstes“ nach Tag, Vergleich „gleiche Person“
  // 2.28.143: Verknüpfungen (Absender, Person, Vorgang) im selben Register-Schreiben wie die Unterlage, Zahl läuft mit, „Ansehen“ zur Bibliothek, Nachtrag fehlender Vorgänge, Register-Vorgänge stellen sich bei Zusammenstoß an
  // 2.28.142: Übergabe vieler Dateien (Android SafOrdner: eine Abfrage je Ordner; Meldung sofort je Datei), gleicher Name + Größe ist kein Beweis mehr, Index mit Prüfsumme der gesendeten Bytes, Organizer 0.4.60
  // 2.28.141: Titel nach Schema (lib/titel-schema.ts: Übergabe mit „von Hand“, „Titel anpassen (n)“, Dateiname beim Teilen/Drucken), KI-Vorschläge im Stapel bleiben, Maske: Rollen nebeneinander, Organizer 0.4.59 mit gemeinsamem Namensbaustein (lib/sortierkern/namen.ts)
  // 2.28.140: Klauseln in Kredit- und Versicherungsverträgen sind keine Gesundheitsangabe (lib/gesundheit-ki.ts), Organizer 0.4.57 mit Sortier-Kern
  // 2.28.139: Text ändern und Workflow-PDF-Bausteine 1.0.33, „Text lesen (n)“, Maske für Listen, Tabellen, Dateinamen und Suchtreffer, Netz-Antwort nur bei offener Akte, Zwischenkopien räumen, Rechtstexte in den Einstellungen
  // 2.28.138: PDFs ohne Reste beim Weitergeben (app/pdf-rein.ts), Briefe nur mit eigenen Seiten (stapel-werkzeug/kern/eigene-seiten.ts), Workflow-PDF-Bausteine 1.0.32, Fensterränder an einer Stelle, Maske: Rufnummern und gespeicherte Nummern
  // 2.28.137: Maske und Wächter vor dem Senden – Wortteile einzeln, unsichtbare Zeichen trennen Namen, Doppelnamen-Hälften (lib/maske.ts, Schalter __leckTeileAus); Kalender: jede Folge einer Serie ein eigener Termin, Erledigtes bleibt erledigt (#470)
  // 2.28.136: Schutz vor Verlust beim Ausfüllen (app/ausfuell-entwurf.ts, #458); Maske auf allen KI-Wegen ganz (lib/maske.ts, lib/claudekern/lauf.ts); Stapel trennen behält jedes gezeichnete Bild (stapel-werkzeug/kern/index.ts)
  // 2.28.135: PDF-Arbeitsraum – Rückfrage beim Verlassen, Entwurf je Unterlage auf dem Gerät (app/wfpdf-entwurf.ts, #456)
  // 2.28.134: drittes Organizer-Ziel „Private Brain Pro“ über den Pro-Tresor (Fach eingang-private-brain); Organizer-Klon @ Datei-Organizer 0.4.50 (DO #217); Workflow PDF Basic 1.2.5 (82efe68) als Klon und Kern, Brücke mit DB.aendern
  // 2.28.133: unten frei – Meldungen, ✦ und Leisten über der Android-Navigationsleiste (#451); Organizer-Klon + Sortier-Kern unverändert @ Datei-Organizer 0.4.48
  // 2.28.132: erneute Organizer-Übergabe erkennt neu getrennte Briefe (Herkunft, #448); Organizer-Klon + Sortier-Kern @ Datei-Organizer 0.4.48 (DO #207–#212: halber Stapel, Herkunft, Lesen-Zeile, Gehalt 2004/Lexware, Vorschau 60 s, Neu auswerten, Nummern)
  // 2.28.131: Akte sortiert selbst (Vorbild-Abgleich, Neu einordnen, Person, #444), Personen für den Organizer (#443), Briefe speichern schnell + Restzeit mit Speicherphase (#445); Organizer-Klon @ Datei-Organizer 0.4.47 (DO #200–#205)
  // 2.28.130: Lesetempo (Hybrid „Schnell“ + „Genau“ für schlechte Seiten, „Rest ≈“, #438); Organizer-Klon + Sortier-Kern @ Datei-Organizer (DO #196 Vorbild-Abgleich, #197 Bank aus der BLZ)
  // 2.28.129: Werkstattrechnungen – Rechnungsnummer beim Trennen (#435), Person bei „Nachname, Vorname“, Betrieb statt Marke als Absender; Organizer-Klon + Sortier-Kern @ Datei-Organizer e8dac55 (DO #193, #194)
  // 2.28.128: Person und Absender ohne Rückfrage (Anschriftfeld, Kopf/Rücksendezeile/Fuß, Steckbrief); DO_RAHMEN.personImText + haushalt (#432); Organizer-Klon + Sortier-Kern @ Datei-Organizer a3c56f3 (DO #192)
  // 2.28.127: Stapel-Werkzeug – Trennstellen von Claude prüfen (#428); Organizer-Klon @ Datei-Organizer da998f5 (DO #190: stapel-werkzeug @ FA 181dc20)
  // 2.28.126: kurze Register-Änderungen wiederholen bei Konflikt (#425); Organizer-Klon @ Datei-Organizer e2f5b54 (DO #189: stapel-werkzeug @ FA 785cdbc, kopfVorgabe)
  // 2.28.125: erneute Organizer-Übergabe aktualisiert, Beträge mit Rolle, Organizer-Ziel Private Akte, Annahme aus der Privaten Akte, Titel/Datum nur von Hand (#423); Organizer-Klon + Sortier-Kern @ Datei-Organizer 39100e8 (DO #184–#186)
  // 2.28.124: Knopf antwortet sofort (#419), DO_RAHMEN.textNutzen, große Scans mit einer Kopie, Direkt mit Claude ohne stilles Ende und 64 000 Token, Annahme als eine Zeile, kein Übergabetag im Titel, Kästchen-Datum, Satzsuche, Vorgangschronologie mit Briefdatum (#419); Bibliothekszeile Titel zuerst, Eingangstitel und ehrliche Herkunft, Gehalt = Auszahlung, Titel-Reparatur (#420); Organizer-Klon + Sortier-Kern @ Datei-Organizer d8fada2 (DO #183)
  // 2.28.123: kurze Laufzeile, Stillstand erst nach 5 min echter Ruhe, Neu-Messen nach dem Aufwachen (#407), voller Text auf Festplatte/Netz/Paket (#408), Windows hält wach (#409), Steuer-ID mit Feldwort verdeckt (#410), Maske gehärtet mit Leck-Wächter aus der Akte (#413), Leck-Prüfung vor dem Senden auch für den Organizer und zweite Härtung (#416), Organizer „Direkt mit Claude“ über die Akte mit Tagesgrenze (#411), Kopfzeile beim Teil-für-Teil-Übergeben (#406), „Person = du“ im Organizer (#412), „20 · 30 · 50“ neben „Alle“ (#414), Kennungen im Kopier-Weg, Ausschlussverfahren, gesundheitZurKi (#415), Organizer-Klon 0.4.44 @ 25f730e (Kennungen-Liste, Rückfragen je Datei, Bestätigen nur nach allen Prüfschritten).
  // 2.28.122: Nachtlauf ohne requestAnimationFrame, Laufzeile mit Phase und Herzschlag (#389, #398), Organizer-Text ganz (#392), schlichte Zeilen im Stapel-Fenster (#393), wiederkehrende Kopfzeile trennt je Mitteilung/Monat (#394), große Dateien Brief für Brief (#395), Text bei Übergabe/neu getrennte Briefe durchsuchbar (#396), Genau im Hintergrund (#397), voller Text je Dokument (#399), Prüf-Wahl bleibt/„Alle“ setzt fest (#402), Bedeutungssuche aufbereiten im Hintergrund (#403), Gradle-Spiegel (#400).
  // 2.28.121: Akte robust bei vollem Speicher (#382: Speicher-Meldung mit „Organizer leeren“/„Neu versuchen“, Tresor-Pille sagt was fehlt, Roter Faden, Sicherung wiederfinden), KI und Namen (#383: Organizer-Bereich bleibt, „Art · Absender · Datum“, Angaben im Eingang/Bibliothek ändern, Brutto, Stammdaten in der Texterkennung), Oberfläche (#384: Punktschlange oben, Windows-Menü oben, gesperrte Knöpfe mit Grund, arbeitEntfernen, Stapel-Fenster Live-Liste/Titel an der Schnittlinie/„Alles automatisch“ im Organizer, kein Haken auf Handlungsknöpfen), Organizer 0.4.43 (#385).
  // 2.28.120: Stapel-Werkzeug – automatisch verarbeiten (Motor nachtlauf.ts, #377), Kern: Vertragstrennung, Briefname „Art · Gegenpartei“, Absender, Datum, Textschicht, weniger unsichere Wörter (#377); Aktivitätszeichen, Anhalten, Später während des Lesens, Gründe gesperrter Knöpfe, Genau-Nachlesen + „bitte prüfen“, „PDF mit Text“, WakeLock (#378); Organizer-Übernahme (#379).
  // 2.28.119: Sammelstand – Annahme aus dem Organizer (#372: Bestätigtes direkt in die Akte, Rahmen bleibt geladen, Rückmeldung je Datei), Paket 119 (#374: Ordnerwahl, Trennblatt, Korrekturfeld, KI in Stücken + Lernpaare, Trennen-KI, Genau/Schnell, AGB-Rückseiten, Hintergrund → Organizer, feste Maße), Rahmen-Seite (#375), Oberfläche 119 + feste Höhen (#373), Knopf-Regel (#371)
  // 2.28.118: Sammelstand – Kleinblöcke B1/B2/B7/B8/B11/B12 + Lernbericht, Maske Namensstellen, Stapel-Paket P1–P3, Datei-Organizer in der Akte (B3, Vollbild), Eingang-Kacheln (B5), Mehrere mit KI (B10), schlanker Kopf (B13).
  // 2.28.115: Stapel Einordnen (Vorschau, Ansehen, Stimmt umschaltbar, Mit KI einordnen), Später weitermachen/Angefangene Stapel (lib/stapel-kern/stand.ts), Ablage „Nur lesbare Kopien“, Scan-Ordner-Weg, Mit KI besser benennen (lib/ki-einordnen.ts), Absender-/Fristen-Filter, weniger unsichere Wörter (lib/stapel-kern/unsicher.ts), Tresor & Backup ohne Widersprüche, gescanntes PDF nie als Bytes an die KI, Eingangsschilder.
  // 2.28.114: Stapel prüfen – „✓ n Briefe bereit – Jetzt prüfen“ im Werkzeug und als Leiste oben (stapel-hintergrund: hintergrundFenster), Android-Mitteilung (FamilienakteArbeit.fertig), echte Ordnerwahl in der App (app/stapel-ordner.ts); unsichere Wörter an der Wort-Box der Erkennung, dick rot unterstrichen; Prüfen-Fenster mit fester Kopf- und Fußleiste.
  // 2.28.113: Workflow PDF Basic 1.2.2 (dff5a88) als Klon und Kern: automatische Prüfung beim Öffnen (≤ 60 Seiten), Scan-Suche, Lesekern Fassung 2.
  // 2.28.112: Lesekern aus Workflow PDF Pro (public/lesekern/, Pin PIN.json): Seiten putzen vor jeder Texterkennung, „Genau“ (PaddleOCR) / „Schnell“ (Tesseract) unter Einstellungen › Texterkennung; Wortebene für unsichere Wörter.
  // 2.28.111: Werkzeug „Stapel prüfen“ im Eingang (Bausitzung L): Stapel trennen (Trennblatt mit QR-Code sicher, sonst Vorschlag), je Brief einordnen, ablegen; Kern lib/stapel-kern.
  // 2.28.110: pb-mail auf Private Brain Pro 1.0.75 (Mail-Aufbewahrung: Papierkorb 7 Tage, Newsletter-Ablauf, Stern = behalten, Mail öffnen), Papierkorb-Fenster unter „Weitere Aktionen“.
  // 2.28.109: Vorgang als Arbeitsplatz (Bausitzung G #337): Werkzeuge oben, Weitergeben als PDF/ZIP, Mails zum Vorgang, Zusammen ansehen/Zusammenführen.
  // 2.28.108: Gerätetest 2.28.107 (Bausitzung E: KI-Sprung, Mikrofon, Sortierung Arbeit/Versicherung, Versicherungsfall, Bibliothek „Nach Jahr“, Vorgangsseite „Dazu gehört“) und Steuermappe S1+S2 (Bausitzung D).
  // 2.28.107: Gerätetest 2.28.106 – Startseite mit vier Kästen und Eingang, ⟳ Aktualisieren (Tresor, Kalender, Postfach), Bibliothek wie 2.28.105, Eingang-Seite ohne alte Kästen, Rahmen überall (Probe bei 320–1280px).
  // 2.28.106: Vereinfachen – Menü ohne Assistenz/Fuß/Versionshistorie, Bibliothek eine Seite mit Regal, „Vorgänge“, Startkasten mit Fristen, Fristen bei Ankunft aus allen Wegen bestätigen, Ablegen/Drucken, Beispiele nur Demo, pb-mail 1.0.74 (akte-zurueck), Speicherwechsel ohne Passwort, Bedeutungssuche hybrid, Mail öffnen an der Unterlage, Handy-Befunde 07.12.
  // 2.28.105: E-Mail im Handyformat (pb-mail-Klon auf Private Brain Pro 1.0.72, #309).
  // 2.28.104: Eingang = Bestand der Akte (Übernommen löschen, Zum Dokument, fehlt/aussortiert, Bereich/Titel), Beispiele nur in Demo/Bsp.-Akten, Kalender-Ende beim Holen, Tagesliste nach Inhalt, Knöpfe am Handy flach, Auto-Backup mit Grund, Notfallblatt mit Datum, Ausgang aus der Liste, Postfach mit „‹ Zurück“.
  // 2.28.102: Sicherung einfach – eine Karte „Deine Akte ist sicher“, „Mehr Möglichkeiten“, „Beheben“ an roten Meldungen, Seite „Einstellungen“.
  // 2.28.101: Auto-Backup-Fehler – eine Meldung mit Knopf „Ordner neu wählen“, „Anderen Ort wählen …“ an der Karte vorn, Satz wohin.
  // 2.28.100: Kalender – „Tag (n)“ bleibt, Tag greift beständig (zweiter Tipp, Balken, 2 Wochen); doppelte Kennungen getrennt, Zähler je Art nach dem Backup einlesen.
  // 2.28.99: Ein Eingabefenster am Kalender (Erinnerung · Tagebuch · Notiz, Art statt Schlüsselwort); ein Arbeitsplatz (Umzug in den Tresor, Backup-Ordner fest).
  // 2.28.98: Kalender – keine doppelten Termine (Holen, Backup, Abgleich), „Doppelte (n)“ zusammenführen, Farben aus Google und aus der Sicherung, Laufanzeige.
  // 2.28.97: Gerätetest 03.12. mittags – Eingang als Zeilen, Bestätigen mit Grund, Löschen, ähnlich in der Akte, Fingerabdruck-Liste im Tresor.
  // 2.28.96: Gerätetest 03.12. – Backup-Abbrechen im Pro-Tresor-Ordner, Passwort anzeigen, erledigte Termine verblasst im Kalender.
  // 2.28.95: Einrichten-Leiste, Aktenschrank mit Kästen, Kalender-Ansichten (von–bis, Farben, Vollbild), ein Wort je Sache.
  // 2.28.84: Organizer-Sortierung nie als Unterlage, Bestätigtes direkt abgelegt, Pakete über den Pro-Tresor.
  // 2.28.91: ✦ Wahl Maske/offen bleibt, Fenster und Knopf immer oben, Schlüssel bleibt auf dem Gerät (auch nach Update).
  // 2.28.90: ✦ „Gibt es Post?“ (Eingang ansehen, Ablegen als Vorschlag) und E-Mail suchen, lesen, Entwurf vorschlagen (Android).
  // 2.28.89: ✦ „Direkt mit Claude“ (eigener Schlüssel, Werkzeuge, Vorschläge als Karte); ✦-Fenster schwebend in drei Größen.
  // 2.28.83: große KI in Teilen zu 20, je Eingang 3000 Zeichen, Leck-Prüfung in einem Durchgang.
  // 2.28.82: Maske korrigiert (Vorname, OCR-Straßen, Kennzeichen); Firmen und Berufe sind beim KI-Sortieren kein Leck.
  // 2.28.81: Mit großer KI sortieren – fehlende nachfordern, Übernommenes ist fertig „von KI“; KI-Fenster kompakt; Pseudo-Fenster mit Rückfragen.
  // 2.28.80: ein Weg zur KI – ✦ und Eingang „Mit großer KI sortieren“ mit Rückfragen, „Was sieht die KI?“, „Wer ist wer?“, Rückweg-Prüfung.
  // Gerätetest 09.11. (2.28.51): Tresor in eigenem Ordner im Gerät; Karten live (Gerätezustand als Fläche).
  "tresor-einschritt": { stand: "fertig", seit: "2.28.51" },
  // Brücken 09.11. (2.28.50): Kurzfassung im Pro-Tresor, E-Mail-Anlagen beliebig tief, Antworten im eigenen Netz.
  // Rückmeldung 09.11. (2.28.49): Tagebuch mit Buch-Knopf, „Erinnerung“ statt „Notiz“, Brief beantworten verdeckt.
  "tagebuch": { stand: "fertig", seit: "2.28.49" },
  "notiz": { stand: "fertig", seit: "2.28.49" },
  "aus-antwort": { stand: "fertig", seit: "2.28.49" },
  // 2.28.71: Übernahme aus dem Datei-Organizer (organizer-index.json im Eingangsordner → Vorschlag im Prüf-Fenster).
  "datei-organizer": { stand: "fertig", seit: "2.28.84" },
  // 2.28.70: Sortier-Kern mit gelernter Art, Absender- und Frist-Wahl (Datei-Organizer, rekursive Verbesserung).
  // 2.28.69: Pseudo-Fenster – Aufträge gemerkt, „An KI“ an Unterlage/Auswahl/Eingang, Briefweg im Fenster, PDF-Seitenbild, ZIP.
  // 2.28.68: Knopf „Pseudo“ mit verbesserter Maske (lib/maske.ts auf Modul 25).
  "aus-pseudo": { stand: "fertig", seit: "2.28.83" },
  // 2.28.67: Eingang – Absender und Titel aus dem Sortier-Kern.
  // 2.28.65: Auto-Backup, Cloud-Ordner hereinholen, E-Mail-Wege (Private Brain als Empfang, Mail-App, Microsoft).
  "aus-zweiter-ort": { stand: "fertig", seit: "2.28.65" },
  "cloud-ordner": { stand: "fertig", seit: "2.28.65" },
  "mail-brain": { stand: "fertig", seit: "2.28.65" },
  // Microsoft: gebaut; braucht die Rechte Mail.Read/Mail.Send in Entra (e10) – bis dahin „einrichten“.
  "mail-ms": { stand: "aktivieren", seit: "2.28.65" },
  "mssend": { stand: "aktivieren", seit: "2.28.65" },
  "mailapp": { stand: "fertig", seit: "2.28.65" },
  // 2.28.85: E-Mail in der Akte – Postfach von Private Brain Pro (Android).
  "mail-imap": { stand: "fertig", seit: "2.28.85" },
  // E-Mail (Plan Sitzung 3, nicht gebaut)
  "mail-gmail": { stand: "geplant", seit: "2.28.35" },
  "pruefung": { stand: "geplant", seit: "2.28.35" },
  "befund": { stand: "geplant", seit: "2.28.35" },
  "echt": { stand: "geplant", seit: "2.28.35" },
  "programm": { stand: "geplant", seit: "2.28.35" },
  // Einrichten
  "datei-pro": { stand: "aktivieren" },
  "datentresor": { stand: "aktivieren", selbst: "datentresor" },
  // 2.28.52: Tresor-Leser in „Wo liegt was?“ (Pro-Verbund-Karte t-leser).
  "protresor": { stand: "aktivieren", seit: "2.28.52" },
  // Stufe D: Termine aus dem Kalender holen (beidseitig).
  "kalender": { stand: "aktivieren", selbst: "fristen-kalender", seit: "2.28.43" },
  // Stufe H: Glocken überstehen den Neustart des Geräts (Android plant sie von selbst neu).
  "glocke": { stand: "aktivieren", selbst: "app-glocke", seit: "2.28.53" },
  // Abgleich zwischen Geräten (Plan Punkt 10): die Übergabe einer Unterlage ist fertig, der Abgleich steht im Kastentext als geplant.
  // Stufe C: gemeinsame Festplatte – vorbereiten, verbinden, abgleichen; erkannt an der Kennung.
  // Stufe I: Paket per Teilen (verschlüsselte Datei mit den Änderungen seit dem letzten Paket).
  // 2.28.61: „Meine Geräte“ – dieses Gerät per Knopf benennen, andere erscheinen von selbst; alte Einzelübergabe ausgeblendet.
  "anderes-geraet": { stand: "fertig", seit: "2.28.61" },
  // Stufe A (Plan 08.11.): Sicherung einlesen führt in eine benutzte Akte zusammen.
  // Stufe B: verschlüsseltes Backup mit Notfallblatt, Erinnerung nach 7 Tagen, Papierkorb leeren.
  "sicherungsordner": { stand: "fertig", seit: "2.28.65" },
  "aus-sicherung": { stand: "fertig", seit: "2.28.41" },
  // Neugestaltung 2.28.39 (Punkt 2): ein Einstieg zum Ablegen im Kopf; Drucken nur noch über das Menü.
  "kopf-ablegen": { stand: "fertig", seit: "2.28.39" },
  // Ablaufprüfung 2.28.39: geänderte Wege golden markieren (Eingang mit Titel/Text/Sammelbestätigung, Frist mit Erinnerung
  // als Teil der Aufgabe, Suche nach Inhalt und Alltagswörtern, Personen anlegen, Glocke grün).
  // Stufe E: Eingangsordner in Blöcken zu 20, von selbst, ohne Zweitkopie, Speicherprüfung.
  "eingang": { stand: "fertig", seit: "2.28.97" },
  "vorschlag": { stand: "fertig", seit: "2.28.39" },
  // Stufe H: Original-Foto bleibt im Stapel erhalten; „Teilen“ an der Unterlage.
  "scan-stapel": { stand: "fertig", seit: "2.28.47" },
  "akte": { stand: "fertig", seit: "2.28.39" },
  "eintrag": { stand: "fertig", seit: "2.28.39" },
  "frist-neu": { stand: "fertig", seit: "2.28.39" },
  "aus-fristen": { stand: "fertig", seit: "2.28.39" },
  "aus-drucken": { stand: "fertig", seit: "2.28.39" },
};

/** Stand eines Kastens auf diesem Gerät. */
export function standVon(id: string, eingerichtet: ReadonlySet<string>): KartenStand {
  const e = APP_STAND[id];
  if (!e) return "fertig";
  if (e.stand === "aktivieren" && e.selbst && eingerichtet.has(e.selbst)) return "fertig";
  return e.stand;
}
