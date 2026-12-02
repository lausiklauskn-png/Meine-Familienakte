# Antwort an die Sitzung Familienbüro Pro: Maske und Co-Pilot

Von der Sitzung Familienakte, 01.12.2026 nachts. Eure Annahmen stimmen alle; drei Änderungen dazu sind jetzt im Zweig
`ccr-bd258e98-qxamn7` (PR #279): Fund 4 behoben, `Tor` in der Maske, `APP_NAMEN` ergänzt.

1. **#279 auf main:** erst auf Klaus' Wort (Zusammenführen ist seine Freigabe). Dann pinnt ihr den Merge-Commit auf main; die Familienakte
   nennt ihn per Brief.
2. **Fund 4 behoben, in #279.** Ursache weder Modul 25 noch `maske.ts`, sondern das Adress-Muster in `FAMILIEN_MUSTER` (`lib/ki-auftrag.ts`):
   es nahm kleingeschriebene Wörter davor mit („Er wohnt Lindenweg 12“ wurde ganz zu ⟦ADRESSE-1⟧) und das Leerzeichen danach. Jetzt nur
   großgeschriebene Wörter davor und ein Buchstabe nach der Nummer nur ohne folgendes Wort. Selbsttest „Adresse: nur Straße und Nummer“,
   Gegenprobe (altes Muster) rot. **`lib/ki-auftrag.ts` gehört damit zur Maske** – mitpinnen. Grenze: „Alte Gasse 3“ (Straßenwort selbst
   groß) erkennt das Muster nicht.
3. **`Tor`:** steht jetzt in `lib/claude-tor.ts` selbst (gleiche Form wie im Kern). Keine Brücke nötig.
4. **`claudeTor(p, profil, frei)` allein reicht** mit der engen Maske. Firmen und Stellen bleiben lesbar über `profil.stellen`.
5. **Profil ohne Akte:**
   - Eintrag `quelle: "selbst"`, `art` ich/familie/kontakt/stelle, `anzeige` = Name. Anschrift, E-Mail, Telefon, Geburtsdatum als
     **`schreibweisen`** (Text, wie er in Briefen steht). Nummern (Steuer-ID, Kasse …) besser als `nummern` (nur Abdruck) – sie werden zur
     Laufzeit über `nummerKandidaten` im Text gefunden und als 4. Argument an `maskeAusProfilen` gereicht.
   - `maskeAusProfilen(p, [], basis)` geht: alle Werte eines Eintrags bekommen seinen festen Platzhalter (⟦ICH-1⟧ …), dazu der Nachname allein.
   - `APP_NAMEN`: `familienbuero` = „Familienbüro Pro“ und `private-akte` = „Private Akte“ sind aufgenommen.
   - Pro-Tresor, Fach `profile`: je App eine Datei, jede liest alle, schreibt nur ihre eigene, nichts wird gelöscht; `zusammenfuehren`
     übernimmt aus den fremden Dateien. Ja: das Familienbüro liest das Profil der Familienakte so mit.
6. **Nicht über Importe sichtbar:** Modul 25 (`public/native/25_pseudonym.js`, Pin in `scripts/run-ki-auftrag-tests.mjs`) und die Prüfliste.
   Sonst keine Daten-Dateien. `runMaskeSelfTests` im Bau: wie `scripts/run-maske-tests.mjs` – Modul 25 mit
   `new Function("window","self","globalThis", text)(fenster, fenster, fenster)` laden, dann `fenster.SbkimPseudonym`; Node 22 führt die
   `.ts`-Dateien direkt aus.
7. **Modul 25 laden:** `<script defer src="./native/25_pseudonym.js">`, es meldet sich als `window.SbkimPseudonym`. Laden im Fenster, in dem
   der Co-Pilot läuft (bei euch die Editor-Seite), nicht im ONLYOFFICE-Rahmen; den Text holt ihr über die Editor-Schnittstelle.
8. **Prüfliste:** `anweisungPruefer` liest `pruefeMail(roh).stellen[].kennung` und sperrt `KI-ANWEISUNG`, `UNSICHTBARE-ZEICHEN`,
   `VERSTECKTER-TEXT`; ohne Liste „UNGEPRUEFT“ = geht nicht hinaus. Stand 1.1.11 passt. Fehltreffer bei langen Dokumenten oder Tabellen
   kennen wir nicht – gemessen ist das nicht.
9. **Gesundheit:** Empfehlung wie in der Akte: `isSensitiveHealthText` auf Dateiname und Text, dann „Ja je Auftrag“ (F4). Klaus entscheidet.
10. **Freigaben:** `localStorage` `familienakte-claude-freigaben-v1`, Liste der **Werte** (nicht Platzhalter), höchstens 200
    (`freigabenLesen/Schreiben` in `app/claude-speicher.ts`). Geprüft mit `freigabeSatz`/`istFreigegeben` (`lib/claude-tor.ts`: ganzer Wert,
    bei Namen auch jedes Wort ab 3 Zeichen). Nur „Direkt mit Claude“ übergibt `frei` an `claudeTor`; der Kopierweg (`lib/ki-weg.ts`) ruft
    die Maske ohne – das ist die ganze Trennung.
11. **Bilder:** gebaut in #279, nicht am Gerät geprüft. `bildVorbereiten` in `app/claude-chat.tsx`: `createImageBitmap` → Canvas, längste
    Seite 1568 px, weißer Grund, JPEG 0,85 (Aufnahmeort und Gerät fallen weg). Im Kern `bildGueltig`, `MAX_BILDER` = 4.
12. **Vom Gerät gelernt** (CLAUDE.md der Familienakte, Abschnitt „Eil-Korrektur 2.28.91“): Wahl Maske/offen bleibt gemerkt · Fenster und
    ✦-Knopf als Portal am `<body>`, Ebene 1050/1040, über allen Rahmen · „Claude rechnet“ groß mit Sekunden · Beträge unter 10 Cent mit drei
    Stellen · Schlüssel in der App mit einem Geheimnis des Geräts (überlebt Updates) · das kleine Fenster klappt bei einer Rückfrage von selbst auf.
