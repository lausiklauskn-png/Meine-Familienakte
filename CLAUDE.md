# CLAUDE.md — Meine Familienakte

Diese Datei liest jede Sitzung zuerst. Was hier steht, gilt für jede Arbeit in diesem Repo.
Sie enthält nur den aktuellen Stand und die festen Regeln. Ältere Briefe und Zwischenstände liegen in
`docs/briefe-archiv/` (Klaus 2026-11-04: archivieren statt löschen); die Veröffentlichungsnachweise in
`docs/VEROEFFENTLICHUNG-<fassung>.json`.

**Feste Regel „Ein Arbeitsplatz, zwei Fragen“ (Klaus 03.12.2026, gilt für alle Pro-Apps; Plan und Kette im Repo Privat-Brain-Pro
`docs/PLAN_2026-12-03_EIN-ARBEITSPLATZ-ZWEI-FRAGEN.md`, `docs/KETTE_2026-12-03_EIN-ARBEITSPLATZ.md`):** Ein Gerät, ein Arbeitsplatz. Jede Kopie
auf einem anderen Datenträger. Von Gerät zu Gerät über das Backup. Der Nutzer wählt nur den **Speicher**, nie einen Ordner.
„Wo arbeitest du?“ → Tresor einrichten (die App findet `Family-Projekt`/`Family_Projekt_de` am Inhalt oder legt ihn an); die Akte schreibt
ihre Originale nur in ihren Unterordner, das Fach „Familienakte“ (Register und kleine Arbeitsstände bleiben im Aktenordner der App).
„Wohin sicherst du?“ → fester Ordner **`Familienakte_Backup`** auf dem gewählten Speicher (`lib/backup-ordner.ts`); Backup, Auto-Backup
(zweiter Ort, nur Einrichtungen ab jetzt: `fest`) und Einlesen gehen dorthin; Einlesen nimmt das jüngste Backup dort oder direkt im
gewählten Ordner (`sicherungFinden`) und **ergänzt nur** (gleiche Kennung bzw. gleiche Prüfsumme = derselbe Eintrag, `lib/abgleich.ts`).
Jede App liest nur ihr eigenes Backup. **Android-Freigaben:** keine `releasePersistableUriPermission` ohne `Freigaben.inGebrauch`
(`Freigaben.java`: Tresor, Modellablage, jeder gemerkte Ordner; Probe in `check:android`). Erklärtexte hinter ⓘ (`InfoPopover` zeigt
jetzt das i im Kreis), keine Kästen im Kasten.

**Feste Regel „Auf dem Knopf steht, was passiert“ (Klaus 10.12.2026, über die Leitsitzung M; Präzisierung und Eingrenzung am selben Tag mit Klaus, abgestimmt mit HS2):**
„Was ich beim Klicken auf einen Knopf erwarte, muss auf dem Knopf stehen – nicht, was gerade ist.“ Klaus' Beispiel: Bedienung Deutsch, oben ein Knopf „DE“ –
„Wieso sollte ich auf Deutsch klicken, wenn es schon Deutsch ist?“
- **Gilt für Knöpfe mit zwei Zuständen – ein Weg hin, ein Weg zurück:** Deutsch/English, Schloss auf/zu, Glocke an/aus, verbinden/trennen. Alle anderen Knöpfe
  bleiben, wie sie sind.
- **Anzeigen zeigen, wie es ist; Knöpfe sagen, was der Druck bewirkt.** Den Zustand tragen Farbe, Schild oder Symbol; der Text auf dem Knopf nennt Handlung
  oder Ziel. Vorbild ist die Einrichten-Leiste oben: rot = fehlt (Druck erledigt es), grün „✓ Tresor“ = in Ordnung. Falsch: ein Umschalt-Knopf, dessen Text den
  Ist-Zustand nennt („Deutsch“, wenn schon deutsch; „Verbunden“; „App-Glocke an“).
- **Schlösser:** Ist die Akte offen, zeigt der Sperr-Knopf 🔓 und als Text „Jetzt sperren“; gesperrt 🔒 „Entsperren“ (Kopf und Pro-Tresor-Karte).
  Ohne Pro-Tresor gibt es kein Schloss: „Ausloggen“.
- **Verbindungen sind keine Schlösser:** OneDrive- und PC-/USB-Ordner – Schild rot „nicht verbunden“ / grün „verbunden“ + Ordnername, Knöpfe „… verbinden“ bzw.
  „Verbindung trennen“ ohne Schloss (`[data-onedrive-trennen]`, `[data-usb-trennen]`; Trennen vergisst nur die Freigabe, Dateien bleiben).
- **Weitere Zwei-Zustands-Knöpfe:** „App-Glocke ausschalten/einschalten“ (im Notiz-Fenster „Nicht mehr in der App läuten“/„Auch in der App läuten“),
  ✦ „Gesundheit freigeben/verdecken“; Sprachknopf zeigt die Zielsprache (bei mehr als zwei Sprachen „🌐 Sprache“ mit Liste, aktive mit Haken).
- **Kein Symbol täuscht einen Zustand vor** (gilt für jeden Knopf): kein geschlossenes Schloss, solange offen ist; kein Haken auf einem Knopf, der erst
  wählt oder prüft („Aufnahme prüfen“ 👁, „Dateien auswählen“ Zeiger).
- **Bleiben, wie sie sind:** echte Schalter mit Ein/Aus-Optik (z. B. „Pseudo“ grün an / rot aus, im Code `data-schalter-optik`) und Auswahlreihen mit
  hervorgehobener aktiver Wahl („durch die Maske · offen“, Kalender-Ansichten, Texterkennung Genau/Schnell).
Wächter `scripts/run-knopf-ziel-tests.mjs` (in build/check): Beschriftung, die nur zwischen zwei Zustandswörtern wechselt; Schloss gegen den Zustand; Haken
auf Handlungs-Knöpfen (eigener Schritt); OneDrive/USB „Verbindung trennen“ ohne Schloss – je mit Gegenprobe. Probe UI `knopf-ziel` (Glocke, Sperr-Knopf
offen/gesperrt, Gegenproben), `knoepfe-sicherheit` (Trennen ohne Löschen).
Die Akte hat keinen Sprachknopf; der Klon `public/apps/workflow-pdf` bekommt seinen mit Workflow PDF Basic 1.2.4 (nie von Hand ändern).

## Feste Höhen und Maße (verbindlich)

**Dauerregel (Klaus 14.12.2026 über HS2: „immer noch zu hoch“, er will es nie wieder sagen müssen; gilt für alle Sitzungen und alle Apps; ersetzt das Knopfmaß 32/36).** Grundlage: WCAG 2.2 verlangt als Zielgröße mindestens 24×24 px, kompakte Apps (Mail, Dateimanager) nutzen 28–32 px. **Die einzige Quelle der Werte sind die Variablen in `app/globals.css` (`:root`)** – nie eine Höhe als Zahl in eine Regel schreiben; die `!important`-Regeln aus B12 lesen dieselben Variablen (eine Quelle, nichts arbeitet gegeneinander).

| Was | Variable | Maß bei 100 % Schrift |
| --- | --- | --- |
| Knopf (jeder, in jeder Breite) | `--knopf-hoehe` | 28 px hoch, Schrift 13 px (`--knopf-schrift`), Polster `0 10px` (`--knopf-pad`) |
| Hauptknopf – nur der EINE je Ansicht (`.knopf-haupt`) | `--knopf-hoehe-haupt` | 32 px |
| Symbolknopf (`.icon-button`) | `--knopf-hoehe`, `--knopf-symbol` | 28×28 px, Symbol 16 px |
| Feld und Auswahl (einzeilig, auch Inline-Felder wie Korrektur, Name ändern) | `--feld-hoehe` | 28 px |
| Suchfeld | `--such-hoehe` | 32 px |
| Chip und Etikett | `--chip-hoehe`, `--chip-schrift` | 22 px, Schrift 12 px |
| Listenzeile einzeilig / zweizeilig | `--zeile-hoehe`, `--zeile-hoehe-2` | 36 px / 52 px, Polster 4–6 px |
| Lücke zwischen Knöpfen | `--knopf-luecke` | 6 px |
| Polster in Karten / Abstand zwischen Karten | `--karte-pad`, `--karte-luecke` | 10 px (höchstens 8–12) / höchstens 8 px |

- **In Listen und Leisten ist kein Element höher als 32 px.**
- **Breite:** Knöpfe sind so breit wie ihr Inhalt, nie auf die volle Breite gezogen.
- **Schrift:** 13 px, Gewicht höchstens 600, Rand 1 px, Polster `0 10px`.
- **Unterschiedliche Höhen nur nach Funktion** (normal, Haupt, Symbol, Feld, Suche, Chip, Liste) – sonst keine.
- **Der gewonnene Platz rückt auf – Abstände dürfen nicht wachsen:** Lücke zwischen Knöpfen 6 px, Polster in Karten höchstens 8–12 px, Abstand zwischen Karten höchstens 8 px, **keine festen Mindesthöhen (`min-height`)** für Karten, Leisten oder Container, die leeren Raum erzeugen.
- **Alles wächst mit der Schrift („A··A“ in der Kopfleiste, 85–150 %):** jedes Maß (Höhe, Polster, Lücke, Chip, Liste) steht in `rem` bzw. über die Variablen – **nie als feste px**; bei 100 % gelten genau 28/32/22/36/52 px, bei 150 % 42/48/33/54/78 px. Bei der größten Stufe: kein Text abgeschnitten, kein Überlauf, kein Umbruch mitten im Wort. Passt ein Knopftext am Handy nicht, wird der TEXT kürzer (`.nur-breit`/`.nur-schmal`, voller Name im `aria-label`); passt in der Bibliothekszeile das Datum nicht neben die Symbolknöpfe, entfällt es dort (Container-Abfrage in rem).
- **Listenkarten:** nur Name + EINE Unterzeile; der Rest hinter ⓘ, Auge/Aufklappen oder Tooltip.
- **Eine Abweichung** braucht eine Begründung im Code-Kommentar (CSS-Block „Feste Höhen und Maße“ am Ende von `app/globals.css`) **und** einen Eintrag in der Ausnahmeliste der Probe (`AUSNAHMEN` bzw. `ABSTAND_AUSNAHMEN` in `tests/ui/_feste-hoehen.mjs`, je Eintrag Auswahl + Grund). Heutige Ausnahmen: Kacheln (keine Knöpfe), Tagesfeld und Raster im Kalender, Knoten im Ablaufbild, Logo/Name, schwebender ✦-Knopf, Griff der Seitenleiste; Menüeinträge (so breit wie die Leiste, ≤ 32 px); Listenzeilen als Ganzes antippbar (≤ 52 px bzw. 36 px); Textlinks (Breite der Spalte, Höhe der Textzeile); mehrzeilige Textfelder. Felder über dem PDF beim Ausfüllen (`.af-feld`) folgen dem Formularfeld im Dokument.
- **Probe (blockiert den Merge):** UI `feste-hoehen` (54 Schritte) läuft mit allen UI-Proben im PR-Lauf (Job `pruefung`). Bei 360×740 und 1280×800, je bei 100 % und bei A··A 150 %, auf allen Hauptansichten (Start, Eingang mit Einträgen – zu und aufgeklappt –, Bibliothek mit ganzer Liste und Dokumentkarte, Vorgänge Liste und offener Vorgang, Kalender & Fristen, Tresor & Backup, Einstellungen, Steuermappe): `festeHoehenPruefen` (JEDER sichtbare `button`/`input`/`select`/Chip: Höhe mal Schriftfaktor, Symbolmaß, Schrift, Gewicht, Rand, Breite ≤ Inhalt + Polster, Text nicht abgeschnitten), `zeilenPruefen` (Listenzeilen), `abstaendePruefen` (Polster, Kartenabstand, Knopflücke, Mindesthöhe durch Wegnehmen geprüft), `schriftPruefen` (kein seitlicher Überlauf, kein Wort mitten im Wort umgebrochen, nichts abgeschnitten ohne „…“). Dazu die Seitenhöhe bei 360 px gegen main f558e97 (`tests/ui/_seitenhoehe.mjs`): Start 864 → 574 px, Bibliothek 2016 → 1825 px, Eingang 1093 → 583 px – die Probe verlangt „kürzer als main“. **Gegenproben in der Probe:** 40-px-Knopf · Knopf über die volle Breite · Karte mit künstlicher Mindesthöhe · 24-px-Abstand · bei 150 % ein Knopf mit fester px-Höhe – jede wird rot. Jede neue Ansicht und jedes neue Fenster in dieser Probe ergänzen.
- **Grenze heute:** gemessen werden die Hauptansichten, nicht jedes Fenster (Dialoge bekommen die Maße über die allgemeinen Regeln für `.button`, `.icon-button`, Felder, sind aber nicht einzeln gemessen). `.knopf-haupt` ist als Klasse da, aber noch an keinem Knopf gesetzt – alle Knöpfe sind 28 px. Fließtext, der seine Größe vom `body` (16 px) erbt, wächst mit A··A wie bisher nicht mit (nur was in rem steht). Das Stapel-Werkzeug (`stapel-werkzeug/`, eigenes CSS, z. B. das Korrekturfeld für unsichere Wörter) und der Organizer-Klon (Pin) nehmen die Variablen bzw. bringen eigene mit; ihre Fenster misst diese Probe nicht.

## Zustände (verbindlich)

**Dauerregel (Klaus 14.12.2026 über HS2, gilt für alle Sitzungen und alle Apps):**
- Ein **offener Pflicht-Schritt** ist ROT bzw. Warnfarbe **mit Fragezeichen** – zum Beispiel „Bestätigen?“, „Backup?“ – und antippbar.
- Erst wenn er **erledigt** ist: GRÜN mit ✓.
- **Grün mit Haken nie für etwas Unerledigtes** (auch nicht als Symbol einer Handlung, die noch aussteht).
- Wenig Text – Farbe und Zeichen reichen.
- Ein **gesperrter Knopf führt beim Antippen zum offenen Schritt** (nicht stumm, nicht nur ein Tooltip).

**Zeichen für den Stand (Konvention, von der Probe geprüft):** ein ✓ – als Text oder als Haken-Symbol – steht nur an etwas Erledigtem; am Element oder einem Vorfahren steht dann eine Marke: `data-erledigt`, `data-stand="gruen"`, `aria-pressed="true"`, `aria-checked="true"` oder eine der Zustandsklassen (`.success`, `.gut`, `.erledigt`, `.mk-fertig`, Statusmeldung `role="status"`). Offene Schritte tragen `.frage` (Warnfarbe) bzw. `.badge.warning` / `data-stand="rot"` und enden mit „?“. „Erledigt setzen“ ist ein leerer Kreis (`Circle`), danach ein grüner Haken (`CheckCircle2` mit `.erledigt-zeichen`). Neutrales („kommt über ELSTER“) bekommt einen Pfeil „→“, keinen Haken.

**Gesperrte Knöpfe – Baustein `app/gesperrt.ts`:** `sperrKnopf(sperre, onClick, title)` mit `Sperre = { grund, ziel? }` (Ziel = Stelle auf der Seite oder Funktion). Der Knopf bekommt `aria-disabled` (nicht `disabled` – das schluckt den Tipp), sieht gesperrt aus (gestrichelt), nennt den Grund im `title` und zeigt ihn beim Antippen 4 s als Blase (`[data-gesperrt-grund]`), dann führt er zum offenen Schritt. `AktionsLeiste` und `AuswahlLeiste` nehmen `sperre` je Aktion. Echtes `disabled` nur für „läuft gerade“. Eingesetzt an den Hauptwegen: Eingang „Ablegen“ (ohne Tresor → Einrichten-Pille; Angehaktes braucht „Prüfen?“ → dorthin), Eingang „Prüfen“ während des Lesens, offener Vorgang „Notiz speichern“ (→ Notizfeld), „Mit KI bearbeiten“ › „Übernehmen (0)“ (→ erster Haken). **Offen für 2.28.120:** die übrigen 329 `disabled`-Stellen in 58 Dateien (größte: `health-portal` 61, `laufwerk-karte` 22, `claude-chat` 17, `kalender-karte` 15, `pseudo-knopf` 13, `maske-profile` 11, `ausfuellen-dialog` 10, `pro-tresor-anschluss` 10); „Weiter“ (Stapel-Werkzeug) und „Übergeben“ (Organizer) gehören dem Hauptstrang. Die Probe hält die Zahl fest – sie darf nicht wachsen.

**Umgebaut am 14.12.2026 (Entscheidungen HS2):** Einrichten-Leiste „Tresor?“, „Backup?“, „KI-Schlüssel?“, „Auto-Backup?“ (grün ✓ nach Erledigung) · Eingang: Stand „Prüfen?“ in Warnfarbe (gespeichert bleibt „Prüfung erforderlich“); „Ablegen“ trägt das Ablage-Symbol (Ordner mit Pfeil) + Zahl statt ✓, am Handy `aria-label` „Ablegen (n)“ · „Erledigt setzen“ am offenen Vorgang, in „Dazu gehört“, in der Fristenliste und in Mein Kalender: Kreis ○, erledigt grüner Haken · Steuermappe: „→ kommt über ELSTER“ · Fristen „Erkannt – bitte bestätigen“: „Stimmt?“ in Warnfarbe auf gelbem Grund (war grün), danach Meldung „✓ Frist bestätigt“ · Knopf „Frist oder Aufgabe bestätigt anlegen“ ohne ✓. **Probe UI `zustaende` 27** (360 und 1280: alle Hauptansichten ohne Haken an Unerledigtem oder auf Aktionsknöpfen, „Prüfen?“/„Stimmt?“/Pillen mit „?“, Kreis → Haken → wieder offen, gesperrtes „Ablegen“ und „Notiz speichern“ führen zum offenen Schritt; Gegenprobe in der Probe: drei künstliche Verstöße erkannt; Gegenprobe alter Stand main f558e97: 17 von 27 rot). Passt schon: „Deine Akte ist sicher“ nur bei Stufe gut, „✓ Tresor eingerichtet“ erst danach.

**Feste Regel „Knopfmaß“ (HS2 10.12.2026 nach Klaus' Foto „Stapel trennen“ am Handy, gilt für alle Sitzungen/Apps):** **Maße seit 14.12.2026 nur noch aus „Feste Höhen und Maße (verbindlich)“ oben** (Knopf 28 px, Schrift 13 px, Polster 0 10px; die früheren 32/36 px gelten nicht mehr); `--knopf-luecke` 6 px, `--knopf-schritt-hoehe` 28 px (Schrittleiste); Symbol 16 px, Radius 8 px, line-height 1.2. Alle echten Knöpfe (`.button`, `.fa-knopf` für Neues, `.compact-button`, `.icon-button` quadratisch – mit Wort in der Kopfleiste breiter –, Scanner `.knopf`) nehmen dieses Maß; Kacheln (z. B. Quellen im Eingang `.intake-source`) sind keine Knöpfe (Umbau im Block B5). Knopftext bricht nie um (nowrap) – passt er nicht, wird der TEXT kürzer, nie der Knopf höher; Erklärungen nur hinter ⓘ (bzw. als `title`). Reihen nebeneinander, Lücke `--knopf-luecke`, umbrechend; bei 360 px höchstens zwei Reihen je Gruppe; Knopfreihen zusammen ≤ 25 % der Fensterhöhe; Tippfläche nur über Abstand. Das Stapel-Paket und andere Sitzungen nutzen nur diese Variablen. Probe UI `knopfmass` (360×740 und 1280×800: Eingang, Stapel prüfen, Scanner, Tresor & Backup, Steuer-Fenster).

**Feste Regel „Handy kompakt“ = Knopfmaß-Zusatz „Handy“ (Klaus 10.12.2026 an Fotos der Dokument- und Eingangskarte, über HS2; gilt für alle Sitzungen/Apps):** Am Handy (≤ 600 px) so wenig Leerraum wie möglich. **Vorbild: Bibliothekszeile** (kompakte quadratische `icon-button` KI · Auge · Stift · Workflow · Papierkorb mit Tooltip) – dieselben Klassen für alle Aktionsleisten, gebaut als `AktionsLeiste` (`app/aktions-leiste.tsx`, Probe-Marke `[data-aktionszeile]`): **bekannte Handlungen nur als quadratischer Symbolknopf** 28×28 (siehe „Feste Höhen“), Symbol 16 px, `aria-label` + `title` (Teilen, Drucken, Löschen, Zurück, Vor, Aktualisieren, Bearbeiten, Kopieren, Herunterladen, Suchen, Schließen, Öffnen, Ansehen); der **Hauptknopf** mit (am Handy ggf. kürzerem) Wort; **weniger bekannte Handlungen im Menü „⋯ Mehr“** mit Text (z. B. In Workflow PDF, Ausfüllen, Zurückstellen, An KI, Beide behalten); **alle Aktionen einer Karte in EINER Zeile**, keine Zusatzzeile. Ab 601 px Symbol + Text. Chips/Etiketten 12–13 px, keine Riesen-Großbuchstaben, eine Zeile, sonst „…“. Pfad unter „Gespeichert in“ normale Schrift (kein Monospace), 13 px, höchstens 2 Zeilen, ganzer Pfad hinter ⓘ. ⓘ überall 22 px (Tippfläche über unsichtbaren Rand). Erklärungen nur hinter ⓘ (auch in Karten: `[data-eingang-erklaerung]`), nichts doppelt, kein Haken öffnet eigene Spalte/Reihe. **Prüfliste Handy (Pflicht):** kein Text bricht mitten im Wort · keine Erklärung offen · Aktionen in einer Zeile · keine Karte höher als 40 % des Bildschirms · nichts wiederholt sich · keine Riesen-Großbuchstaben. **Automatische Probe** `tests/ui/_aktionszeile.mjs` (`aktionszeilenPruefen`): bei ≤ 600 px jede Aktionszeile ≤ 40 px hoch, nichts läuft über, kein sichtbarer Knopf außer dem Hauptknopf breiter als 33 %, jeder Knopf mit Namen; Gegenprobe in `b8-bibliothek` (absichtlich fetter Knopf wird erkannt). **Merge-Regel HS2:** ein PR mit sichtbarer Oberfläche wird erst gemergt, wenn HS2 Fotos 360×740 und 1280×800 jeder geänderten Ansicht hat und „ok“ sagt. Wort-Kürzung am Handy über `.nur-breit`/`.nur-schmal`. **Zusatz 14.12.2026 (Klaus' Gerätetest, HS2) – gilt für ALLE Größen:** Eine Aktion, die ein eigenes Fenster öffnet, ist ein Link oder Knopf, nie eine eigene Karte · eine leere Liste ist eine schmale Zeile, keine Karte · Hinweise und Statusmeldungen sind eine kleine Zeile (12–13 px, normale Schrift), Details hinter ⓘ · Dateinamen sind fette Textlinks, einzeilig mit „…“, keine Knöpfe · Symbole stehen links neben dem Titel, nicht darüber (Karten-Überschrift = schlichte Zeile: Symbol, Titel, ⓘ dahinter; kein Kasten). **R4 KI-Knöpfe und Fehlermeldungen:** kein KI-Knopf tut still nichts; ein gesperrter Knopf nennt den Grund im `title`/ⓘ; Fehlermeldungen sagen was, warum und was zu tun ist, und dieselbe Meldung steht nur einmal da (`appendActivity` in `lib/ui-activity.ts` ersetzt die gleichlautende).

**Feste Regel „Erste Bildschirmseite“ (Klaus 14.12.2026 über HS2, gilt für alle Apps):** Auf jeder Startansicht sind alle Knöpfe und Bereiche ohne Scrollen sichtbar, wenn es geht – lieber Container kürzen (Startseite: „Als Nächstes“ höchstens zwei, kein Kopftext im blauen Feld, Knöpfe im Knopfmaß, Chips brechen um). Probe-Baustein `tests/ui/_erste-seite.mjs` (`ersteSeitePruefen(page, wurzel)`: jeder sichtbare Knopf, jedes Feld, jede Überschrift liegt im Fenster; letzte Knopfreihe im Sichtbereich) bei 1280×800 und 360×740; Gegenprobe: ein absichtlich zu hoher Kasten wird erkannt, alter Stand rot.

**Feste Regel „Fortschritt“ (HS2 10.12.2026, gilt für alle Apps):** je Vorgang genau EIN benannter Fortschrittsbalken (Name sagt, was läuft; kein bloßes Drehen – ohne bekannte Menge läuft ein Streifen), am Ort des Vorgangs; nie zwei Anzeigen für denselben Vorgang übereinander (kein Balken plus „… läuft“-Meldung, kein Drehsymbol plus Balken). Läuft ein Vorgang im Hintergrund (sein Fenster ist zu oder er hat keins), steht er als je eine benannte Zeile oben in der Hülle. Baustein: `Fortschritt` und `HintergrundZeilen` in `app/fortschritt.tsx`, Speicher `lib/hintergrund.ts` (`vorgangMelden({ id, name, n?, gesamt?, text? })`, `vorgangEnde(id)`; dieselbe Kennung = dieselbe Zeile); von außen per Ereignis `familienakte:vorgang` oder aus einem Rahmen derselben Herkunft per `postMessage({ typ: "fa-vorgang", id, name, n?, gesamt?, text?, ende? })` (Kennung bekommt `rahmen:` vorn).

**Annahme aus dem Organizer (FA-Hauptstrang, HS2 14.12.2026, P0 + E5/E6/R5 aus Klaus' Gerätetest 2.28.118; für 2.28.119, nicht veröffentlicht):** **Ursache P0:** „‹ Akte“ hängte den Organizer-Rahmen aus (Neuladen) – einzeln hineingelegte Dateien hält der Organizer nur im Arbeitsspeicher → weg; die Annahme reichte das File-Objekt des Rahmens nur weiter (am Tablet an die Dateiauswahl gebunden) → „fehlte“ / „Arbeitsdatei des Eingangs ist nicht erreichbar“. **Jetzt:** der Rahmen bleibt nach dem ersten Öffnen geladen und wird nur versteckt (`OrganizerSeite sichtbar`, `[data-organizer-halter]`; `data-organizer-seite` nur, solange sichtbar); die Akte liest jede Datei vollständig zu sich (`dateiKopieren` in `app/organizer-annahme.ts`), BEVOR sie antwortet; Unlesbares steht mit Namen in der Meldung + „Neu hinzufügen“ (`[data-organizer-neu-hinzufuegen]`, Nachricht `fa-organizer-zeigen`). **E5/E6:** nur im Organizer Bestätigtes (Index „von dir“ → `fertig`) geht in die Akte (über den Eingang direkt `sammelAblegen` mit allen Prüfungen), Unbestätigtes bleibt im Organizer – nichts fließt in den Eingang ab (`organizerRahmenAntwort` neu: „n Dateien werden abgelegt … m bleiben hier“). **R5:** Antwort je Datei: `fa-organizer-angenommen` trägt `je: [{ pfad, name, stand: angenommen|unbestaetigt|fehlt|fehler, text }]`, danach je Datei `fa-organizer-brief` (`abgelegt`|`fehler`, Brücke → Ereignis `do-rahmen-brief`); was sich nicht ablegen lässt, verlässt den Eingang und geht mit verständlichem Grund an die Zeile zurück (`grundFuerOrganizer`, ohne „✎“); Leiste „✓ n von m in der Familienakte abgelegt“. Herkunft je Eingangskennung (`herkunftMerken`), nie am Datei-Objekt. **Nebenfund:** Sammel-Ablegen gab die Original-Fotos eines Scans nicht mit (nur „Ablegen“ einzeln) – jetzt `scanOriginals` auch dort. Handy: Meldung in eigener Zeile unter der Leiste. Proben UI `organizer-klon` 21 (P0 mit Gegenprobe Neuladen → 4 statt 6 Dateien rot; Übergabe mit gelöschter Datei; Inhalt in der Akte lesbar; R5 doppelt; 300 unbestätigt → 0 im Eingang), `eingang-kacheln` 12 (bestätigte Seiten mit Original direkt in die Akte; Gegenprobe ohne Begleitdatei; alter Stand ohne `scanOriginals` 0 Originale rot), `run-organizer-uebernahme-tests` 19. **Offen:** Nachrichten-/Feldnamen werden mit dem Rahmen-Vertrag der DO-Sitzung abgeglichen; Gerätetest im Android-WebView/Emulator nicht gebaut (Ursache im Browser nachgestellt). Fotos `docs/vorschau/organizer-in-akte/annahme-1280/360.png`.
**Bausitzung „FA-Kleinblöcke“ – Oberfläche 119 (HS2 14.12.2026 nach Klaus' Gerätetest am Tablet und Handy; EIN Zweig `claude/oberflaeche-119`, für 2.28.119, Fassung nicht erhöht, nichts veröffentlicht):**
**a „Mail öffnen ›“ an der erkannten Frist** (Termine › „Erkannt – bitte bestätigen“; Klaus: Fenster „blinkt kurz auf und schließt sich wieder“): **am Prüfrechner nicht nachgestellt** (Finger, Tablet-Breite, drei langsame Konten, „Alle Postfächer“ – Fenster und Mail bleiben offen; `pb-mail` sendet „akte-zurueck“ nur nach Tipp auf „‹“, die Android-Hülle schließt nichts). Gebaut, was sich belegen lässt: Wächter in `public/apps/fa-pbmail-bruecke.js` (liest `#pb-mail=` vor `akte.js`; geht die geöffnete Mail ohne Zutun wieder zu, öffnet er sie EINMAL neu; meldet `fa-pbmail-rueckweg` „offen“/„zu“/„fehlt“ an den Rahmen), `app/postfach.tsx` zeigt bei „zu“ einmal den Grund (`[data-postfach-rueckweg]`, Stand an `[data-postfach-mail]`); liegt die Mail nicht mehr im Postfach, bleibt das Fenster offen und das Postfach nennt den Grund. Der Rahmen holt den Fokus nicht mehr bei jedem Neuzeichnen auf „Zurück“ (Wirkung hing an `onClose`). Geht das Fenster in den ersten 6 s nach „Mail öffnen ›“ zu, zählt der Lernbericht nur, wodurch (`postfach.frueh-zu.knopf|esc|zurueck|postfach`) – damit zeigt Klaus' nächster Lernbericht die Ursache. Probe UI `mail-oeffnen-frist` 14 (360 mit Finger und 1280; Gegenprobe ohne Wächter `__faRueckwegWaechterAus`: Mail bleibt zu). Nebenfund (nur mit erfundenen Daten gesehen): eine Frist mit unbekannter `fristPruefung.art` ließ die ganze Seite abstürzen („Die Seite konnte nicht angezeigt werden“) – `fristVorlauf` nimmt Unbekanntes jetzt wie „allgemein“ (`run-fristen-gegenlesen-tests` 45).
**b Handy-Startseite:** Kopftext im blauen Feld weg (Überschrift nur noch für Vorleser), „Vorgänge · n offen“, ⟳ und „E-Mail schreiben“ im Knopfmaß, „Als Nächstes“ höchstens zwei, Lebensbereiche brechen um (rollten waagerecht), Suchzeile und Mikrofon 32 px. Startseiten-Prüfsumme neu (`START_PAGE_REFERENCE_SHA256`). 360×740: alles ohne Scrollen sichtbar.
**c Handy-Kopf (gehört ab 14.12. dieser Sitzung):** Symbolleiste mittig zwischen Name und Menüknopf; aufgeklappte Leiste hängt am Bildschirm (8 px Rand, vorher am Pfeil → am Gerät links abgeschnitten), Kacheln gleich breit (gegen `width: auto !important` des Knopfmaßes für Knöpfe mit Wort). Der Kopf schneidet am Handy waagerecht ab (`.masthead { overflow-x: clip }`): wird das Fenster schmaler, misst die Leiste erst nach 150 ms neu, bis dahin ragte die mittige Reihe rechts hinaus und die Seite ließ sich schieben (CI-Fund Probe `private-meaning`, 390 px).
**d Einstellungen-Karten** (Spracherkennung, Texterkennung, Private Bedeutungssuche, Drucker, Profile): Überschrift = schlichte Zeile, Symbol links, ⓘ dahinter (die Grundregel `.app-shell :is(h1…h4)` macht sonst einen Kasten); Texterkennung = Umschalter „Genau | Schnell“ in der Titelzeile (`.umschalter`, `.titel-mit-wahl`; „PaddleOCR“/„Tesseract“ im Tooltip und hinter ⓘ).
**e** Regel „Erste Bildschirmseite“ (oben). **f** Bibliothekszeile: „An KI“ = Symbolknopf ✦ in der Farbe der Nachbarn mit Namen „An KI“ (war blasslila „KI“, sah gesperrt aus; `.an-ki-knopf` dort nicht mehr); gleiche Meldung nur einmal; „Die Arbeitsdatei des Eingangs ist nicht erreichbar.“ heißt jetzt `EINGANG_DATEI_FEHLT` (was, warum, was tun) – die Ursache nach der Organizer-Übergabe klärt der Hauptstrang. **g** Regeln oben unter „Handy kompakt“.
**Auftrag 3 (Liste aus #366):** Chip „ähnlich wie …“ kürzt mit „…“ · eigener Punkt zwischen Bereich und Art der Dokumentkarte · `AktionsLeiste` jetzt auch am offenen Vorgang (`[data-vorgang-werkzeuge]`: Weitergeben · Mail · Erledigt · „⋯ Mehr“, vorher 7 Knöpfe in 4 Reihen), an den Rückfragen der Vorgangsliste (Verknüpfen · › · „⋯ Mehr“) und bei „Tresor & Backup“ › Mehr Möglichkeiten (Backup erstellen · „⋯ Mehr“). Fristenliste und Steuermappe hatten bei 360 px keine mehrzeilige Knopfgruppe; Stapelkarten nicht angefasst (Abgrenzung: Hauptstrang). **Scanner (B2) und Fortschritt (B7) gegen „Handy kompakt“ geprüft:** Fortschritt passt (schmale benannte Zeilen). Der Scanner hat unten vier Textknöpfe in zwei Reihen (PDF herunterladen · Teilen · Als Bilder (ZIP) · Weiter zur Prüfung) – „eine Zeile, bekannte Handlungen als Symbol“ ist dort nur mit einer Änderung an `scanner.js` (Workflow PDF, Pin) möglich, nicht über `scanner.css`; offen.
**Nachtrag HS2 14.12.:** (1) **Feste Regel „Alle-Haken“ (Klaus, gilt für alle Apps):** jede Liste mit Haken hat EINEN Haken oben wie im Mail-Programm – Tipp = alle an, noch einmal = alle aus; bei Teilauswahl Zwischenzustand (Strich, `aria-checked="mixed"`), der nächste Tipp wählt alle; daneben „(n gewählt)“ und direkt „✦ Mit KI bearbeiten (n)“. Baustein `AuswahlLeiste` (`app/auswahl-leiste.tsx`, Eingang, Bibliothek, Aussortiert): **keine Karte, EINE Zeile** `[☑ Alle (n)] [✦ KI (n)] [Hauptaktion] [⋯] [ⓘ]` (HS2 nach den Fotos 14.12.); „Auswahl aufheben“ gibt es nicht mehr – das macht der Haken; Aktion mit `vorn: true` steht direkt neben der Zahl, `kurz` ist die Beschriftung am Handy, alles Seltene steht dort unter „⋯ Mehr“ (`MehrMenue` aus `app/aktions-leiste.tsx`), der Erklärsatz (`hinweis`, jetzt Text) hinter ⓘ – am Handy als „Was passiert hier?“ im ⋯-Menü. Eingang am Handy ebenfalls EINE Reihe `[☑ Alle (2)] [✦ KI (2)] [✓ 2] [⋯]`: „Ablegen“ ist dort nur ✓ mit Zahl (`kurz`, Name `kurzName` „Ablegen (2)“ als aria-label/title), ab 601 px der volle Text. Die Zeile schwebt beim Scrollen unten mit (sticky) und ist darum deckend, aber schmal (≤ 44 px). Der Haken der Eingangskarte sitzt am Handy an der ersten Titelzeile (lag bei einzeiligem Titel über dem Schild darunter). **Bibliothekszeile am Handy zweizeilig:** oben Haken + Titel über die ganze Breite, darunter Datum links und die Symbolknöpfe rechts (`[data-aktionszeile]`, von der Aktionszeilen-Probe mitgeprüft). **Spracherkennung:** kein zweites „Google“ oben rechts, Stufen als schlanke Zeilen („Mittel · empfohlen · 249 MB [Laden]“, Modellname im Tooltip), „wird wählbar, sobald …“ hinter ⓘ und als Grund (`title`) am gesperrten Knopf. Probe UI `auswahl-leiste` 11 (+4: Bibliothek, Eingang, Handy-Zeile Bibliothek, Handy-Reihe Eingang; Gegenprobe alter Stand: beide Alle-Haken-Schritte rot), `spracherkennung` 9, angepasst `aussortiert`, `geraete-ehrlich` (öffnen am Handy erst „⋯ Mehr“). (2) **Aktionszeilen-Probe über alle Ansichten:** UI `aktionszeilen` (Eingang, Bibliothek, Vorgänge Liste/offen, Fristen, Tresor & Backup, Steuermappe; 360×740 und 1280×800; `aktionszeilenPruefen` + `knopfgruppenPruefen` „höchstens zwei Reihen“; Gegenprobe je Ansicht: fetter Testknopf erkannt). (3) **Lernbericht, fremde Zählwerte:** `lernFremdAnnehmen` (`lib/lernbericht.ts`) / `lernFremdZaehlen(meldung)` (`app/lern-zaehler.ts`): nur `{ abschnitt: "organizer", schluessel, anzahl }` (auch als Liste ≤ 60), Schlüssel nur aus der festen Liste `LERN_FREMD_SCHLUESSEL.organizer` (22 Kennungen: `dateien.*`, `vorschlag.*`, `korrektur.*`, `ki.*`, `kategorie.neu`, `regel.gelernt`, `rueckgaengig`), Anzahl ganze Zahl 1…1 000 000; die Brücke verdrahtet der Hauptstrang. `run-lernbericht-tests` 5 (Gegenprobe ohne feste Liste rot).
**Nachtrag „Feste Höhen und Maße“ (Klaus über HS2, 14.12. nachmittags; Regel oben):** Variablen in `:root` (Knopf 28, Haupt 32, Feld 28, Suche 32, Chip 22/12 px, Zeile 36/52), CSS-Block „Feste Höhen und Maße“ am Ende von `app/globals.css` (Gewicht 600, Rand 1 px, `width: fit-content`, Felder/Auswahlen 28 px außer `.af-feld`, Suchfeld ein Rahmen, alle Chip-Arten 22 px, Menüeinträge 32 px, Kalender-Umschalter 28 px, Hinweiszeile „Kopieren“ 28 px statt 42). **Listenkarten = Name + eine Unterzeile:** Vorgangszeile zeigt nur noch die nächste Aufgabe/Frist (Status und „zuletzt“ stehen hinter dem Auge), Objektakte Zähler im Tooltip, Zeitleiste/„Was ist noch offen?“/„Dazu gehört“ als Zeilen mit der Art klein vorn; Bibliothekszeile 36 px (Handy 52 px), Fristen- und Kalenderliste 52 px; Eingang: „bereit · prüfen · zurückgestellt“ eine Reihe statt drei Kästen; Zähler am offenen Vorgang und Bezüge der Dokumentkarte als Chips. **Nach den Fotos (HS2 14.12. spät):** Eingang – Erklärkasten „Kontrollierte Übernahme“ steht hinter dem ⓘ von „Eingänge prüfen“; die Großbuchstaben-Zeile „Gemeinsame Warteschlange“ entfällt, der Titel ist eine schlichte Zeile mit ⓘ direkt dahinter; „Zeilen zuklappen“ ist ein Symbolknopf ganz rechts in der Auswahlzeile (`AuswahlLeiste` nimmt `zusatz`; Marke `[data-eingang-alle-auf]` bleibt, Text nur noch als Name) · Startkästen (Termine · E-Mails · Eingang · Unterlagen): am Handy Bezeichnung und Zahl nebeneinander in EINER Zeile, 28 px hoch (war 66 px); ab 481 px Reihenbreite zwei Zeilen ohne Leerraum (Bezeichnung, darunter Zahl und Unterzeile nebeneinander; `min-height` 88 px entfällt). **Zusätze (HS2 14.12.):** Maße in rem (wachsen mit A··A), Abstände rücken auf (Karten-Polster 10 px, zwischen Karten 8 px, keine Mindesthöhen), lange Knopftexte am Handy kürzer („Erinnerung · Frist · Aufgabe“, „Gerät, Modelle“; voller Name im `aria-label`). Probe UI `feste-hoehen` 54 (100 % und A··A 150 %; fünf Gegenproben; vor dem Umbau 11–136 Funde je Ansicht; Seitenhöhe 360 px gegen main: Start 864 → 574, Bibliothek 2016 → 1825, Eingang 1093 → 583 px), `knopfmass` auf 28 px umgestellt; Fotos `docs/vorschau/feste-hoehen/` (`node tests/ui/_fotos-feste-hoehen.mjs`).
Proben UI `oberflaeche-119` 22 (360×740 und 1280×800; Gegenprobe alter Stand main `443f46e`: 14 rot), `aktionszeilen` 16, `mail-oeffnen-frist` 14, `auswahl-leiste` 11, `run-ui-activity-tests` +1, `run-context-linking-tests` an die AktionsLeiste angepasst; `npm run check` grün (Stand vor Alle-Haken/Spracherkennung, danach nur in der CI); CI auf `3e4ea49`: 211 von 212 UI-Proben grün, rot nur `private-meaning` (Kopf, siehe c) – behoben, lokal 12 grün, dazu `oberflaeche-119`, `kopfleiste-einrichten`, `kopf-schlank`, `neugestaltung-kopf`, `rahmen-ueberlauf` wiederholt; Fotos `docs/vorschau/oberflaeche-119/` (`node tests/ui/_fotos-119.mjs`). Am Gerät ungeprüft.

**Fassung 2.28.118 – Sammel-PR (HS2 10.12.2026, Klaus: eine APK heute; Fassung gesetzt in allen Versionsdateien, `lib/fassungen.ts`, `lib/app-stand.ts`; main `443f46e`; **veröffentlicht 11.12. Android und Windows durch HS2 (kein Marktplatz/PWA-Tag), Nachweis `docs/VEROEFFENTLICHUNG-2.28.118.json`, nicht erneut ausgeben; nächste 2.28.119**):** enthält #355, #357, #358 (Kleinblöcke B2/B7/B11/B12), #353 (Maske Namensstellen), #356/#359/#362 (Stapel-Paket P1–P3), #363 (B3 Organizer), #364 (B5 Eingang-Kacheln + Organizer-Vollbild), #365 (B10), #368 (B13 Kopf), #366 (B8 Bibliothek), #367 (Lernbericht). Nicht drin (→ 2.28.119): gemeinsamer Baustein `ordnerWaehlen()` (Android SAF), Link „Stapel prüfen“ statt eigener Karte, KI-Texterkennung im Stapel-Fenster, „Im Hintergrund vorbereiten“ in den Organizer statt in den Eingang, DO-Nachzug/B3-Pin.

**Bausitzung 2.28.120 Hauptstrang A – Kern ohne Oberfläche (HS2 15.12.2026 nach Klaus' Tablet-Test der 119; Zweig `claude/nachtlauf-120`, Fassung nicht erhöht, nichts veröffentlicht; Grundsatz Nachtlauf: alles bleibt in der Liste des Organizers, in die Akte nur mit EINEM Klick am Ende):**
**Nachtlauf-Motor** `stapel-werkzeug/nachtlauf.ts` (`nachtlauf`, `stapelKennung` = SHA-256, `nachtlaufText` „Datei 4 von 97 · Seite 12 von 40 · Name.pdf“): Stapel für Stapel ohne Warten, hält nie an (unlesbarer Stapel = Fehlerzeile, der nächste kommt), nachts „Genau“ (danach die Wahl von vorher, über `lesart`), Wachhalten über `wach` (Leiste „… verarbeitet n von m“), Stand im Speicher der App (`speicher`), Fortsetzen nach Abbruch/Neustart/Update ohne Neuwahl (`quellen()` = gemerkter Ordner, `weiterWennOffen` – nicht, wenn der Nutzer angehalten hat), Erledigtes per SHA-256 übersprungen, im angefangenen Stapel ab der ersten ungelesenen Seite (gemerkte Seiten der Lese-Dienste), „Anhalten“ nach der aktuellen Datei (`haltWunsch`, sofort sichtbar), `quittieren` behält die Kennungen. `organizerHintergrund` läuft jetzt darüber (Ergebnis trägt `nachtlauf`; neue Optionen `speicher`, `quellen`, `lesart`, `wach`, `leiste`); `vorschlagTeile`/`VorgangZeile` liegen in `nachtlauf.ts`. Probe `run-nachtlauf-tests` 4 (in build/check; Stand 30/97 + 2 erledigte Stapel → Start bei Stapel 3 ab Seite 31, Gegenprobe ohne Stand: alle vier).
**Kern** `stapel-werkzeug/kern/benennen.ts` (ohne Importe): `briefName` „Dokumentart · Gegenpartei (· Kernangabe)“ (Art aus Überschrift/Betreff, Gegenpartei aus „zwischen … und …“, sonst Absender; nie der eigene Name – Empfänger im Anschriftfeld `empfaengerNamen` oder `eigene` –, nie die Bank der Bankverbindung; unsicher → „Name?“, `titelSchlecht` kennt es), `absenderFinden` (`NIE_ABSENDER`: Bank, Konto, BLZ, IBAN, BIC, Telefon, Fax, Mail, Register, Fußzeilen; erste Zeile des Absenderblocks; `schreibweise` GROSS → „Muster Logistik GmbH“), `datumNormal` (30-07-99 → 1999-07-30), `briefDatum` nur aus „Datum:/Bestätigt/Ort, den/den“, `fristDaten`/`istNurFrist` („Kündigung zum 31.10.1998“ = Termin-Vorschlag, nie Briefdatum), `vertragAngaben` (Nummer, Laufzeit, Kündigungsfrist → `TeilVorschlag.zusatz`). **Vertragstrennung** in `erkennung.ts`: `Merkmale.vertrag/vertragNr/datum/klein`, `schnittPunkte(…, vertrag)`: Vertragskopf = Anfang, AGB/Bedingungen/Widerruf/Kündigungsrecht/Anlagen/Paragraphen gehören dazu (kein Schnitt bei Anrede/Gruß), neuer Vertrag bei neuem Kopf mit anderer Nummer, anderem Datum, Anschrift/Anrede oder anderer Vertragsart. **Textschicht** (`textschichtTaugt`, `textschichtUnsicher` in `unsicher.ts`): Anteil echter Wörter; taugt → übernehmen ohne eigene Texterkennung, Müll/leer → nur diese Seite selbst lesen; `StapelWerkzeuge.textNutzen` (Akte: `familienakte-stapel-text-nutzen-v1`, Schalter folgt in B). **Unsichere Wörter:** einzelne Zeichen nie, Satzzeichen am Rand abgetrennt, zusammengesetzte Wörter aus bekannten Teilen, Wörterbuch des Lesens über den ganzen Stapel (`woerterbuchErgaenzen`) plus bestätigte Wörter je Gerät (`familienakte-stapel-woerter-v1`, Dienste-Option `woerter`), schlecht gelesene Seite (`unsicherVerdichten`, ≥ 15 und ≥ 12 %) behält nur wichtige Angaben (Ziffern) und trägt `StapelSeite.schlecht`. Messung `unsichere-messung` (Teststapel 3 Seiten Stufe 1,5, 503 Wörter): **im Leser 159 → 37 markiert**, alle 13 falsch gelesenen Ziffern-Angaben markiert; Stufe 0,7 unverändert 6. Anschluss der Akte `lib/stapel-vorschlag.ts` (Titel, Absender, Datum, Termine aus dem Kern; `nameSicher`). Proben `run-stapel-benennen-tests` 10 (in build/check, je Punkt Gegenprobe), `run-stapel-trennen-tests` 17 (Wörterbuch-Gegenprobe angepasst). Am Gerät ungeprüft.

**Fassung 2.28.119 – Sammel-PR (HS2 14.12.2026; Zweig `claude/sammel-2-28-119`; Fassung gesetzt in allen Versionsdateien, `lib/fassungen.ts`, `lib/app-stand.ts`; nicht veröffentlicht):** enthält Annahme aus dem Organizer (#372, schon auf main), Paket 119 (#374, schon auf main), Rahmen-Seite (#375, inkl. `lernen` → `lernFremdZaehlen`: nur der Zuwachs des ganzen Organizer-Stands, `familienakte-organizer-lern-stand-v1`), Oberfläche 119 + „Feste Höhen und Maße“ (#373 @ 05d33dc), Knopf-Regel (#371 @ f1805d5) und als letzten Commit den B3-Pin auf den DO-Stand 0.4.42.

**Rahmen-Seite des Organizers (FA-Hauptstrang, DO-Vertrag 14.12.2026; Zweig `claude/organizer-rahmen`, nicht veröffentlicht):** Die Akte stellt beim Laden von `app/organizer-seite.tsx` `window.FamilienakteRahmen` bereit (`ocr` = Lesekern der Akte mit ihrer Wahl Genau/Schnell, `nativ`, `ordnerWaehlen` über `ordnerHolen`); die Brücke legt daraus die freiwilligen Haken an `DO_RAHMEN`: `ziel` {Familienakte, akte} (E4), `fortschritt` → postMessage `fa-vorgang` = EINE B7-Zeile `rahmen:<id>` (R6), `ocr` (R9; der DO blendet seine Karte „Texterkennung“ aus), `ordnerWaehlen` nur in der App (sonst eigene Wahl des DO), dazu `schrift` (A··A-Faktor, Ereignis `do-rahmen-schrift`). Neue Speicher des DO (DateiOrganizerDateien1/StapelLesen1/StapelStand1, do-ziel-v1 …) werden von der allgemeinen Regel der Brücke umbenannt (Probe). `lernen` → `lernFremdZaehlen` folgt mit #373 im Sammel-PR. UI `organizer-klon` 25.

**Paket 119 – Meister-Paket `stapel-werkzeug/` (HS2 14.12.2026, Punkte 1–12; Zweig `claude/paket-119`, Fassung nicht erhöht, nichts veröffentlicht; DO zieht danach genau einmal nach):**
**1** EIN Baustein Ordnerwahl `stapel-werkzeug/ordner-waehlen.ts` (`ordnerWaehlen`: nativ → `showDirectoryPicker` → `webkitdirectory`, Unterordner bis 5 Ebenen, versteckte Dateien nicht; `eingabeLesen`), Akte `app/ordner-quelle.ts` (FamilyFolders); umgestellt: Ablegen › Ordner, Stapel prüfen, Pseudo-Fenster, Hochladen-Dialog. UI `ordnerwahl` 10. **2** Trennblatt drucken nie still: Druckweg der App, sonst als PDF teilen/herunterladen, Hinweis. **3** Korrekturfeld schwebt an der Wort-Box (darunter, unten auf der Seite darüber), Fokus ohne Seitensprung. **4** Knopfleiste klebt unten (Regeln jetzt im Paket-CSS). **5** Leer gebliebene Seite: Leser zeichnet die Zielseite nach jedem Sprung, beobachtet neue Seitenlisten, wiederholt einen Zeichenfehler und zeigt „Seite neu zeichnen“ (`[data-leser-neu-zeichnen]`) – Ursache bei Klaus nicht nachgestellt. **6** Gesperrtes „Ablegen“ nennt den Grund mit „Ordner wählen“/„ohne Kopie ablegen“ (`[data-stapel-ablegen-grund]`). **7** „Mit KI bearbeiten“ für große Mengen (`ki-bearbeiten.ts`): Stücke zu 12 (`KI_STUECK`), EIN Balken „Teil 3 von 9“, jedes Stück sofort zurück (`jeStueck`), Anhalten behält Fertiges, Teile mit Klartext gehen nicht hinaus; ohne Schlüssel Kopier-Aufträge mit Zählung (`KiKopierFenster auftraege`); „Alles in einem Zug“ (`kiAlles`: Texterkennung prüfen + einordnen + benennen); EIN Haken „Alle“ wie im Mail-Programm (`aria-checked="mixed"`, „(n gewählt)“); „Alle übernehmen (n)“ je Karte (geschützte nicht); **Lernpaare** (`kern/unsicher.ts` `lernpaarMerken`/`lernpaareAnwenden`): übernommene Berichtigung → Paar nur auf dem Gerät (`familienakte-stapel-lernpaare-v1`), die Texterkennung wendet es beim nächsten Lesen an (Dienste-Option `lernpaare`), verworfen/geschützt nie; B10 (`app/ki-mehrere.tsx`) mit denselben Stücken. Kern `run-stapel-ki-tests` 9 (100 Teile in 9 Stücken ohne Klarnamen, Abbruch nach Stück 3 behält 36), UI `stapel-ki-bearbeiten` 20, `stapel-lernpaare` 3 (echte Texterkennung, Gegenprobe ohne Paar), `ki-mehrere` 6. Nicht gebaut: KI im Schritt Trennen (Modus organizer hat keine KI). **8** Texterkennung Genau/Schnell im Fenster (Anschluss `lesart`, synchron mit Einstellungen), UI `lesekern` 6. **9** „Im Hintergrund vorbereiten“ im Modus organizer (`stapel-werkzeug/hintergrund.ts` `organizerHintergrund`): Teile nach Vorschlag über `uebergeben` in die Liste, nicht in den Eingang; B7-Zeile wird am Ende Meldung mit Link (`lib/hintergrund.ts` `fertig`/`link`, Ziel nur als Kennwort, `VORGANG_ZIEL`; „Im Organizer ansehen“ öffnet den Datei-Organizer). UI `stapel-hintergrund-organizer` 9. **10** Rückseiten nur mit AGB/Datenschutz/Rechtstexten (`kleingedrucktArt`, mind. 3 Fachbegriffe, kein Briefanfang): ab Werk an den Brief davor angehängt, „Weglassen“ wählbar, Wahl je Art gemerkt (`familienakte-stapel-kleingedruckt-v1`, `stapel-werkzeug/lernen.ts`). UI `stapel-kleingedruckt` 12 (Gegenprobe ohne Erkennung: 3 Briefe). **11** Hinweise als kleine Zeile; Dateinamen fette einzeilige Textlinks in die Vorschau (Anschluss `oeffnen`). **12** Probe „Zusammenführen“ war in der CI rot („[]“): las die Reihenfolge vor dem Zeichnen – wartet jetzt auf die Einträge. Fotos `docs/vorschau/paket-119/`. Am Gerät ungeprüft.

**Bausitzung „FA-Kleinblöcke“ (HS2, 10.12.2026; für 2.28.116, Fassung nicht erhöht, nichts veröffentlicht):**
**B1 Auto ↔ Motorrad** (`lib/fahrzeug-erkennung.ts`, ohne Importe): Fahrzeuge der Akte haben Vorrang – steht ihr Kennzeichen (eigenes Feld oder Notiz „Kennzeichen: …“) oder ihr eigener Name im Text, entscheidet ihre Art, auch gegen den Sortier-Kern (nur zwischen Auto/Motorrad bzw. aus Archiv/Korrespondenz; Versicherung, Rechnung … bleiben); sonst Auto vor Motorrad, nur ganze Wörter („Fahrzeug“/„Kfz“/„TÜV“ sagen nicht welches; „Motorrad…“ als Wortanfang zählt). „strada“/„motoria“ sind raus (Eingang `lib/document-intake.ts`, Tagebuch `lib/family-memory.ts`). Probe `run-fahrzeug-tests` 8 (in build/check; Gegenprobe alter Stand 6 rot).
**B2 Kleinkram:** Scanner „Formular scannen“ (nur `public/wfpdf-fa/scanner.css`, `scanner.js` unverändert): die BLP-Zeile lenkte `--ink`/`--line` auf `--text`/`--border`, die es in der Akte nicht gibt → „Aus der Galerie“ hatte weiße Schrift; jetzt Farben der Akte. Gesperrte Knöpfe eigene Farben (≥ 7:1, gestrichelt) statt `opacity .5`, dazu ⓘ „Erst eine Seite aufnehmen …“ (`app/scan-hinweis.ts`, hängt sich nach jedem Neuzeichnen des Fußes wieder an; `__scanHinweisAus` nur für die Gegenprobe). Leere Leiste/Werkzeug/Hinweis ausgeblendet (kein Streifen über „Name“). Fenster „Für die Steuer“: an der Kopfzeile verschiebbar (`useVerschiebbar`, `familienakte_steuer_fenster_lage_v1`), Felder schlanker, Knopfreihe über die ganze Breite; in allen Fenstern brechen Knöpfe als Ganzes um (`.modal-actions` `flex-wrap`, `.modal .modal-actions .button` `overflow-wrap: break-word` statt `anywhere` – „Abbre-chen“). UI `b2-kleinkram` 18 (1280 und 360 px; Gegenprobe alter Stand 14 rot), Fotos `docs/vorschau/fa-kleinbloecke/`.
**B7 Fortschritt** (Regel oben): Baustein `app/fortschritt.tsx` + `lib/hintergrund.ts`; umgestellt: Sicherung (vorher „Sicherung läuft …“-Meldungen ohne Balken → Zeile „Sicherung“ mit n von N), Backup prüfen, Eingang lesen, Demo vorbereiten, Auto-Backup (nur wenn es wirklich sichert; von Hand: Balken an der Karte statt Meldung), Tresor-Umzug, Bestand prüfen und Reparaturdurchlauf (Drehsymbol + Balken → ein Balken), `LaufAnzeige` (Kalender holen, Sicherung einlesen, Doppelte: drehende Punkte → Balken/Streifen; `data-lauf-anzeige` bleibt). Nicht umgestellt: Stapel-Hintergrund (Stapel-Paket der anderen Sitzung, meldet künftig über `vorgangMelden`), Knopf „Wird abgelegt … n von N“ (Zähler im Knopf, kein zweiter Balken). Proben `run-hintergrund-tests` 4 (in build/check), UI `fortschritt` 10 (drei Vorgänge gleichzeitig inkl. Rahmen per postMessage bei 1280/360, keiner überlagert; echte Sicherung: genau ein Balken, keine Meldung dazu; Gegenprobe alter Stand 7 rot), angepasst `kalender-einlesen` (Balken = `[role=progressbar][aria-valuenow]`).
**B8 Bibliothek + Eingangszeile** (nach Klaus’ Fotos 10.12. und HS2-Vorgaben nachgeschärft, Regel „Handy kompakt“): **Dokumentkarte** (`DocumentLibraryCard`): Bereich/Art als kleine Links in einer Zeile, Datum · Stand · Datei in EINER Zeile, Beschreibung einzeilig ohne Bereich/Art (`beschreibungOhneDoppel`), Pfad normale Schrift ≤ 2 Zeilen (ganzer Pfad hinter ⓘ) mit Kopier-Symbol (`app/datei-ort.tsx`, 2,5 s Haken, `data-datei-ort-kopieren="kopiert"`), Titel farbig + unterstrichen; Aktionen = `AktionsLeiste`: am Handy Teilen/Drucken als Symbol, In Workflow PDF/Ausfüllen/In Pro-Tresor übernehmen/An Pro-App unter „⋯ Mehr“ (`ProUebergabeKnopf startOffen`), ab 601 px alle mit Text; `pro-dokument-knopf.tsx` entfällt. **Eingangskarte**: Titel allein (15 px, aufgeklappt ≤ 2 Zeilen mit „…“), Stand · Angaben · „ähnlich wie …“ (nur einmal, als Schild) in der Unterzeile `[data-eingang-unterzeile]`; Erklärungen (sicherer Vorschlag/Grund, „Inhalt wurde … gelesen“, Zusammenhang/E-Mail, Vorschläge anderer Apps, Organizer, ähnlich …, voller Name) hinter ⓘ (`[data-eingang-erklaer-knopf]`, Inhalt bleibt im Dokument); sichtbar bleiben Frist-Hinweise, Mail-Herkunft, Fehler, „nicht mehr in der Akte“; Aktionen in EINER Zeile: „Zuordnung prüfen“ (am Handy „Prüfen“) · Auge (Ähnliche ansehen) · Zum Dokument (›) · Papierkorb · „⋯ Mehr“ (Beide behalten, Zurückstellen, Weiterbearbeiten, An KI, Zurückholen, Anlagen prüfen) · ⓘ; Haken 20 px ohne eigene Spalte (sitzt vor der Titelzeile). Am Handy: Dokumentkarte ≈ 190 px, Eingangskarte aufgeklappt 175 px (24 % von 740). „Brief n von m“ nicht doppelt (steht es im Titel, trägt der Titel `data-stapel-teil`). Suchkasten der Bibliothek über die ganze Breite; `SuchFeld` nimmt `kurz` (kürzere Platzhalter, `platzhalterWahl`) – Bibliothek „Titel, Person, Aktenzeichen …“ (obere Suchzeile unverändert, gehört B13). „Doppelte rote Tresor-Meldung“: mit gesperrtem Pro-Tresor im Eingang nicht nachgestellt. UI `b8-bibliothek` 20 (1280 und 360 px; Gegenprobe B8 vor den Fotos 6 rot, alter Stand 12 rot), angepasst `eingang-schilder`, `meine-geraete`, `dateieingang`/`eingang-pruefung` (Erklärung aus dem Dokument statt sichtbar), `uebergabe-vorschlaege`, `aussortiert`/`auswahl-leiste`/`knoepfe-dokumente` (Suche über `#bibliothek-suche`); Fotos `docs/vorschau/fa-kleinbloecke/b8-*`.
**Lernbericht (Hilfe › App verbessern):** ein schlanker Knopf „Lernbericht erstellen“ mit ⓘ (`app/lernbericht-karte.tsx`), danach Bericht + „Kopieren“ / „Als Datei teilen“ (`Lernbericht-Familienakte-JJJJ-MM-TT.txt`) / „Zurücksetzen“. Abschnitte Texterkennung · Stapeltrennung · Sortieren (Organizer) · Bedienung. **Nur Zählwerte**: Kern `lib/lernbericht.ts` (ohne Importe; `lernWerteSaeubern`: Schlüssel nur feste Kennungen ≤ 40 Zeichen, keine Dateiendungen, keine Ziffernfolgen ≥ 4, Werte nur Zahlen ≥ 0; höchstens 60 je Abschnitt, Bericht ≤ 8000 Zeichen). Zählwerte `app/lern-zaehler.ts` (`lernZaehlen`, App-Speicher `familienakte-lernen-v1`): Texterkennung aus `app/lesekern.ts` (Seiten schnell/genau, Ersatz, leer ungeputzt nachgelesen), Bedienung = geöffnete Seiten (`go()`, nur die Kennung der Seite); Stapel über den Schlüssel `familienakte-stapel-lernen-v1` des Stapel-Pakets (dort `stapelLernenLesen`, noch nicht auf main – nach dessen Merge über `lernQuelleSetzen` anbinden); Organizer später über die Brücke (`lernQuelleSetzen("organizer", …)`). Proben `run-lernbericht-tests` 4 (in build/check; Gegenprobe ohne Säubern rot), UI `lernbericht` 12 (1280/360; Gegenprobe ohne Säubern 2 rot: Satz/Dateiname im Bericht); Fotos `docs/vorschau/fa-kleinbloecke/lernbericht-*`.
**B11 Pro-Tresor-Unterordner je Bereich:** Originale gehen von selbst (ohne Ordnerwahl) nach `Familienakte/Dokumente/<Bereich>/<Kennung>/<uuid>.fpt` statt `Dokumente/<Kennung>/` – Bereich wie in der Bibliothek (`dokumentBereich`), Ordnername im **Klartext wie der Bereich** (Klaus 10.12.2026: „Gesundheit & Pflege“; nur was kein Dateisystem verträgt – `< > : " / \ | ? *`, Steuerzeichen, Punkt/Leerzeichen am Rand, CON/NUL … – wird ersetzt bzw. bereinigt; Dateinamen bleiben unlesbar); Fahrzeuge: `Fahrzeuge/Auto` bzw. `Fahrzeuge/Motorrad` nur mit verknüpftem Fahrzeug der Akte (Verknüpfung im Register oder beim Ablegen mitgegeben), sonst `Fahrzeuge` (Regel `lib/tresor-ordner.ts`). Gilt für neue Ablagen, Umzug in den Tresor, Kopie in einen anderen Tresor und Rückgabe aus Workflow PDF (samt Scan-Bildern). Nativ: der Kanon nahm Unterpfade schon an; nur der FA-eigene `ProTresorAdapter` (Android und Windows teilen ihn) nimmt `ordner` (`ordnerPruefen`: höchstens zwei Teile nach derselben Regel, sonst `FA_DOKUMENT_ORDNER_UNGUELTIG`), Plugin/Engine reichen ihn durch. Gelesen wird weiter über die Eintragskennung; alte Ablagen bleiben, wo sie sind; ändert sich der Bereich später, wandert das Original nicht mit. Proben `run-tresor-ordner-tests` 4 (in build/check, mit unzulässigen Zeichen und Gerätenamen), Java `test-pro-tresor` (+ Unterordner im Klartext mit „&“/Komma/Umlaut, Wiederholung, 13 ungültige Namen) und `test-pro-tresor-engine` grün, UI `tresor-ordner` 5 (Umzug der Beispielfamilie: Fahrzeugschein → `Fahrzeuge/Auto`, Impfpass → `Gesundheit & Pflege`, 10 Ordner; Gegenprobe alter Stand 3 rot).
**B12 Knopfmaß:** Regel oben; Probe UI `knopfmass` 12 (Gegenprobe 10 rot), `geraetetest-0212` prüft den Kopier-Knopf jetzt im Knopfmaß statt ≥ 48 px.

**B13 Schlanker Kopf (FA-Hauptstrang, HS2/Klaus 10.12.2026 „schlank wie in PA Pro“; nicht veröffentlicht):** Kopf eine Zeile (Logo 34 px, „FAMILIENAKTE“ + Fassung klein, Symbolknöpfe mit kleinem Wort, ⋯); **Bereiche ab 901 px in einer Seitenleiste links** (`.main-navigation` fest, 56 px nur Symbole – ab Werk –, aufgeklappt 224 px mit Text, gemerkt `familienakte-seitenleiste-auf-v1`; alter Merker `familienakte-menueleiste-zu-v1` wird gelöscht; Symbole `BEREICH_SYMBOL`; Untermenü als Fenster rechts daneben); ≤ 900 px hinter dem Menüknopf (Liste mit Symbol + Wort, keine Großbuchstaben). Suche eine Zeile ohne Kasten (Wort „In der Familienakte suchen“ weg, ⓘ hinter dem Feld, ein Feld statt zwei Rahmen); Zurück/Vor + Pfad eine Zeile 12 px, am Handy nur Zurück + letzter Teil; Seitentitel ohne Kasten. Bibliothek-Kacheln nach Platz (`auto-fill` 230 px), Wörter nie zerrissen. **Messung** UI `kopf-schlank` 5: Kopf + Suche + Pfad bei 1280×800 bis 134 px (17 % ≤ 18 %), bei 360×740 bis 130 px (18 % ≤ 20 %) – alter Stand 306 px (38 %) bzw. 164 px (22 %), rot; alle 40 Menüziele öffnen dieselbe Seite wie vorher (Aufnahme vor dem Umbau `tests/ui/kopf-schlank-routen.json`, Helfer `tests/ui/_menue-routen.mjs`). Angepasst: `menue-s1` (Seitenleiste statt „Menü“-Leiste), `menue-breite` (Untermenü neben der Leiste), `neugestaltung-kopf` (Namen per textContent), `pfad` (Handy nur letzter Teil). **Grenze:** 601–900 px (Tablet hochkant) behält den Menüknopf – mit Seitenleiste brachen dort Wörter in den Karten. Fotos `docs/vorschau/kopf-schlank/`.

**B10 Mehrere Unterlagen mit KI (FA-Hauptstrang, HS2 10.12.2026; nicht veröffentlicht):** Eingang und Bibliothek › Auswahl › „✦ Mit KI bearbeiten (n)“ (`[data-auswahl-aktion=kimehr]`) → Fenster `app/ki-mehrere.tsx` auf dem Weg von P3 (`kiSortieren` aus `stapel-werkzeug/ki-bearbeiten.ts`): umkehrbare Maske der Akte, direkt mit eigenem Claude-Schlüssel Unterlage für Unterlage (EIN Balken „KI ordnet ein“, Anhalten), sonst Kopier-Weg mit Grund. Knopf nie still: ohne gelesenen Text, Maske, Schlüssel → Grund steht da. Vorschläge je Zeile mit Haken: Bereich (vorausgewählt, wenn er sich ändert), Titel (nur bei nichtssagendem Titel vorausgewählt), Frist (nie vorausgewählt). Eingang: wird Vorschlag „von KI“ am Eingang (`uebergabeVorschlag`, Quelle `große KI`), abgelegt wird wie sonst nach Prüfen; Bibliothek: `dokumenteBereichSetzen`, `dokumenteTitelSetzen`, Frist als Termin mit Verknüpfung. Anschluss der Akte jetzt in `app/akte-ki.ts` (`akteKi`, auch vom Stapel genutzt). **Maske:** Fund – „Liebe Vorname Nachname,“ ohne Akte-Profil ging lesbar hinaus → `ANREDE_NAME_RE` in `lib/maske.ts` (Liebe/Lieber/Hallo/Guten Tag/Moin/Sehr geehrte… + zwei groß geschriebene Wörter vor Komma/Ausrufezeichen/Zeilenende; „Sehr geehrte Damen und Herren“ nie). Proben UI `ki-mehrere` 6 (ohne Schlüssel Kopier-Weg mit Grund, Pseudonymisierung geprüft an 3 gestellten Anfragen, ein Balken, Frist nie vorausgewählt, Gegenprobe Abbrechen ändert nichts, Bibliothek ohne Text → Grund, mit Text → Bereich/Titel/Frist übernommen, 360 px ohne Überlauf), Kern `run-maske-tests` (Selbsttest erweitert, Gegenprobe ohne Regel rot: „Kora Lindqvist“ lesbar). Fotos `docs/vorschau/ki-mehrere/`.

**B5 Eingang-Kacheln (FA-Hauptstrang, HS2 10.12.2026; nicht veröffentlicht):** „Neue Unterlagen erfassen“ = `app/eingang-kacheln.tsx`: alle Kacheln gleich groß (gleiche Spalten/Zeilen), gemeinsame Schrift 14→11 px bis jedes Wort passt (`kachelnPassen`, sehr schmal rückt der Rand zusammen `data-eng`), Umbruch nur an Leerzeichen, Handy 3 nebeneinander ohne Untertext (360×740: 21 % statt 81 %). Kachel „Datei-Organizer / Stapel prüfen“ (`[data-kachel=organizer]`) öffnet den Organizer – **HS2: genau eine Kachel, keine zweite Stapel-Kachel**; das Stapel-Werkzeug der Akte öffnet nur noch über „Angefangene Stapel“, „n Briefe bereit“ und das Ereignis `familienakte:stapel-pruefen-oeffnen` (so auch alle Stapel-Proben), bis der Organizer das Paket trägt. „Stapel direkt übernehmen“, der Organizer-Satz und die Seite „Stapel scannen“ (`app/stapel-seite.tsx`) entfallen; `active === "stapel"` springt in den Organizer. Ablegen › Fotografieren › Mehrere Seiten: gerade ziehen (`app/stapel-organizer.ts`, Balken „Blätter gerade ziehen“), dann über die Brücke in den Organizer (Nachricht `fa-organizer-dateien`, wie hineingezogen). **Original-Foto geht mit (HS2/Klaus 10.12.):** im Organizer steht nur das gerade PDF; das Foto liegt als Begleitdatei im Gerät (`FamilienakteOrganizerBegleit1`, Name+Größe, 30 Tage) und hängt sich bei „An die Familienakte übergeben“ wieder an (`begleitAnhaengen` → Scan-Originale wie bisher); unsichere Blätter heißen „(Ecken prüfen)“. **Eingang am Handy (Klaus' Foto 10.12.):** flacher Kopf (eine Zeile, Erklärung hinter ⓘ), Ablagefläche ≤ 600 px nur ein Knopf, „Hilfe“-Zeile weg – die Kacheln enden bei 360×740 bei 532 px statt 1032 px. Alte Parkliste `FamilienakteStapel1` kommt beim Start einmal in den Eingang (mit Original-Fotos), Meldung übersteht das Neuladen beim ersten Start (sessionStorage, 3 s). Proben UI `eingang-kacheln` 13 (2000/1280/360, Kacheln sichtbar ohne Scrollen + Gegenprobe alter Kopf, Original-Foto als Begleitdatei bis in die Akte + Gegenprobe ohne Begleitdatei, Pflichtprobe Parkliste, Gegenproben altes CSS 81 %, ohne Schrift-Anpassung Wort über der Kante); angepasst `eingang-sichern` (Abbruch-Probe jetzt über die Parkliste), `unterlage-drucken`, `teilen-original`, `knopfmass`, Stapel-Proben; entfernt `stapel`, `stapel-pruefen` (alte Seite). Fotos `docs/vorschau/eingang-kacheln/`.

**B3 Datei-Organizer in der Akte (FA-Hauptstrang, HS2 10.12.2026; Fassung nicht gesetzt, nicht veröffentlicht):** Klon `public/apps/organizer/` = `app/` des Datei-Organizers @ `083423e` (0.4.41) **byte-gleich, nie von Hand ändern, nur `node tools/organizer-app-nachziehen.mjs --quelle ../Datei-Organizer --stand <commit>`** (Pin `public/apps/organizer.herkunft.json`, `--pruefen` in `check:herkunft`); ohne Discovery, Service Worker, Pseudonymisierer und eigenen Lesekern (17,2 MB; der Lesekern muss byte-gleich `public/lesekern/` sein, sonst bricht das Werkzeug ab). Nur `index.html` trägt die Abweichung (Brücke zuerst, `fa-organizer-thema.css` zuletzt). Brücke `public/apps/fa-organizer-bruecke.js`: Datenbanken → `FamilienakteOrganizer1`/`FamilienakteOrganizer-…`, Merker `do-…` → `fa_do-…`, kein Service Worker, Skripte `vendor/lesekern/` → `public/lesekern/`, Capacitor des Hauptfensters geliehen, `FamilyFolders` mit „Zuletzt“ über `ordnerMerken`/`ordnerOeffnen` der Akte (Liste `fa_organizer_ordner_v1`; „vergessen“ nimmt nur den Eintrag, nie eine Freigabe zurück; Arbeits-/Backup-Ordner und Sicherung-Löschen fehlen bewusst), `DO_RAHMEN` „Familienakte“ → Nachricht `fa-organizer-uebergabe`. Seite `app/organizer-seite.tsx` (Dokumente › Datei-Organizer, Ablegen › Datei-Organizer): Übergabe geht über `queueCentralIntakeFiles` in den Eingang, Index flach gemacht (`lib/organizer-rahmen.ts`: Unterordner → Dateiname, gleicher Name zweimal = ohne Sortierung); im Organizer Bestätigtes legt der Eingang wie bisher selbst ab (`organizerFertig`). Fortschritt: der Organizer zeigt seinen eigenen benannten Balken im Rahmen (am Ort des Vorgangs), die Akte meldet keinen zweiten. Proben UI `organizer-klon` 11 (Speicher, Lesekern, Zuletzt merken/wieder/vergessen, Übergabe aus Unterordnern, 300 Dateien, Größe; Gegenproben ohne Merk-Aufrufe → kein „Zuletzt“, ohne Capacitor → Browser-Auswahl, ohne Brücke → `DateiOrganizer1` und Lesekern 404), Kern `run-organizer-uebernahme-tests` 14 (+1, Gegenprobe ungeflacht). Fotos `docs/vorschau/organizer-in-akte/`. Am Gerät ungeprüft. **Vollbild-Werkzeug (Klaus 10.12. am Tablet; HS2 verbindlich, Hülle aus der Privaten Akte 0.9.43 `app.js` `fRahmen`/`rahmenZu`, `app.css` `.rahmenfenster`/`.fkopf`):** der Organizer liegt über der ganzen Akte (`createPortal`, `.pro-verbund-rahmen.organizer-vollbild`), die Akte darunter ist unsichtbar (`html.organizer-offen #root { visibility: hidden }`, nur ihre Fenster wie die Glocke dürfen darüber). Oben eine flache Leiste „Datei-Organizer · Dateien sortieren, dann an die Akte übergeben“ (Unterzeile ≤ 520 px weg) · Meldung der Übergabe (`[data-organizer-meldung]`) · Glocke (`NotizKnopf`) · „‹ Akte“ (`[data-organizer-zurueck]`, auch Esc/Geräte-Zurück) → **Startseite**; der Organizer behält seinen Stand (eigener Speicher). Darunter sofort seine Reiter (Ordner · Sortieren · Finden · Verlauf · Familienakte · Hilfe) und der Inhalt; `fa-organizer-thema.css` nimmt die doppelte Überschrift („Ordner“) weg, setzt die Reiter links (am Handy wischbar) und am Handy weniger Luft. Einstieg: Kopfleisten-Knopf **„Organizer“** (`[data-kl-knopf=organizer]`, ab Werk nach „Ablegen“, Tooltip „Dateien hineingeben – ganze Dateien oder Ordner, öffnet den Datei-Organizer“) und die Eingangskachel. Akte darunter `inert` + `aria-hidden` (außer solange eines ihrer Fenster offen ist, z. B. die Glocke). Handy ≤ 600 px (HS2): Reiter nur als Symbol (Name als `title`/`aria-label` von der Brücke), der aktive mit Text, alle 6 ganz sichtbar; „Leiste einklappen“ (^) weg, nur „Weitere Knöpfe“ (⌄); Karte „Stapel prüfen“ eine Zeile Knopf + ⓘ. UI `organizer-klon` 19 (+ Handy-Reiter mit Gegenprobe 1280 unverändert, 30× Tab nie in der Akte, nach „‹ Akte“ wieder per Tab bedienbar): 360×740 Leiste 39 px, Leisten bis 86 px (12 % ≤ 15 %), Ablage ab 151 px (20 % ≤ 25 %); 1280×800 Leisten 11 %, Ablage 23 %; alle 6 Reiter erreichbar ohne Umbruch; „‹ Akte“ → Startseite; Zustand bleibt („Scans-Probe · 2 Dateien“ vorher = nachher); Gegenproben: Klasse weg → FA-Menü und Suche sichtbar, alter Seiten-Einbau beginnt bei 479 px → rot. Angepasst `kopfleiste-einrichten` (ab Werk mit „organizer“), Systemprüfung (Eingang-Kopf `data-eingang-kopf` statt „Gemeinsame Verarbeitung“). Fotos `organizer-vollbild-1280/360.png`.

**Fassung 2.28.115 (Bausitzung L, Plan an die Hauptsitzung 10.12.2026, Blöcke A–H; Fassung gesetzt in allen Versionsdateien, `lib/fassungen.ts`, `lib/app-stand.ts`; main `9039984`; **veröffentlicht 10.12. Android und Windows (Marktplatz/PWA auf Klaus' Wunsch vorerst nicht), Nachweis `docs/VEROEFFENTLICHUNG-2.28.115.json`, nicht erneut ausgeben; nächste 2.28.116**):**
**A Einordnen:** je Karte Vorschau der ersten Seite (`[data-stapel-mini]`) und „Ansehen“ (`[data-stapel-ansehen]` → PDF-Leser nur mit den Seiten dieses Briefs, `[data-stapel-ansicht]`; Seiten/Datei/Drehung je Brief in `herkunft`); „Stimmt“ ist ein Umschalter (zurücknehmen immer möglich), oben „Alle bestätigen (n)“ (nur fertig gelesene) und „Alle zurücknehmen (n)“ (`[data-stapel-alle-zuruecknehmen]`), je nur wenn sinnvoll; „Alle als richtig“ (unsichere Wörter) lässt sich zurücknehmen (`stapelAlleRichtigZurueck`, `[data-stapel-alle-richtig-zurueck]`). UI `stapel-einordnen` 6 (Gegenprobe alter Stand 5 rot), `unsichere-woerter` 12. **B Absender/Fristen ohne KI:** `absenderSaeubern` in `lib/briefkopf-titel.ts` (gilt für Eingang und Stapel, in `briefTitel` und `briefAngaben`): Telefon-, Fax-, Mail-, Bank-, Register-, Fuß- und Systemzeilen sowie Einzelwörter wie „Deutsche“/„Dienststelle“ sind nie Absender (lieber leer), „Dienststelle … beim DEKRA e.V.“ → „DEKRA“; `fristenOhneBlick` legt keine Frist mehr als 10 Jahre voraus an („HU fällig 31.01.2051“ aus einer Gerätenummer). Proben in `run-ausfuellen-tests` (+4, Gegenprobe ohne Filter rot) und `run-fristen-gegenlesen-tests` 44 (+1, Gegenprobe ohne Grenze rot). **C Mit KI einordnen:** Schritt Einordnen › „✦ Mit KI einordnen“ (`[data-stapel-ki-einordnen]`, nur bei unbestätigten Karten) = der vorhandene Weg „Mit großer KI sortieren“ (`KiSortierenEingang` mit `onEinordnen`: Maske, Datei/Kopieren, Plan zurück mit Rückweg-Prüfung); zurück kommen Bereich und Absender als Vorschlag, Marke „von KI“ (`[data-stapel-von-ki]`), „Stimmt“ bleibt aus; der Titel wird nur ersetzt, wenn er nichtssagend ist (`titelSchlecht` in `lib/stapel-kern/lesbar.ts`: leer, Dateiname, Zeitstempel vorn, „Brief n von m“, „Scan 12“) → „Absender – Art – TT.MM.JJJJ“ (`kiTitel`). Art nur aus der festen Liste des Sortier-Kerns. Fund dabei: die Anschrift „Familie Vorname Nachname“ ging unverdeckt an die KI – `lib/maske.ts` verdeckt sie jetzt (`FAMILIE_NAME_RE`, Selbsttest „Anschrift „Familie …““, Gegenprobe rot). UI `stapel-ki-einordnen` 4 (Gegenprobe alter Stand 3 rot). **Logik ohne Oberfläche in `lib/ki-einordnen.ts`** (`karteEinordnen`, `benennenVorschlag`; Hauptsitzung 10.12.: wiederverwendbar für das spätere gemeinsame Werkzeug Datei-Organizer + Stapeltrennung). **C2 Mit KI besser benennen:** Eingang › „✦ Mit KI besser benennen (n)“ (`[data-eingang-besser-benennen]`, nur übernommene Briefe, Dokument noch da, Text gelesen, Titel nichtssagend) → derselbe KI-Weg → Fenster „Besser benennen“ (`app/besser-benennen.tsx`: alt durchgestrichen, neu änderbar, Haken je Zeile, nichts ohne „Umbenennen“) → `dokumenteTitelSetzen` (Protokoll „Titel geändert“ alt → neu) und lesbare Kopie umbenennen (`kopieUmbenennen`: Name und PDF-Titel; welche Kopie zu welchem Dokument gehört merkt das Gerät `familienakte-lesbare-kopie-namen-v1`, nur Kopien ab 2.28.115). `lesbarName` lässt keine Strich-Reste mehr stehen. Proben UI `stapel-besser-benennen` 6 (Gegenprobe ohne C2 3 rot), Kern `run-stapel-trennen-tests` 13, `run-ki-sortieren-eingang-tests` 43 (+5). Am Gerät ungeprüft. **Fund Klaus 10.12. (Tablet 2.28.114):** ein gescannter Brief (PDF nur mit Seitenbild, z. B. Teil aus „Stapel prüfen“) ging über „An KI“ als rohe PDF-Bytes („%PDF-1.7 … stream …“) hinaus – `dokumentText` (`app/ki-auftrag-dialog.tsx`) fiel bei leerer pdf.js-Ausgabe auf `inventoryTextHint` zurück, das Zeichenfolgen aus der Datei liest, die Texterkennung lief nicht. Bei PDF jetzt nur pdf.js, leer = Texterkennung. „Nur kopieren“ im Pseudo-Fenster zeigt 2,5 s „Kopiert“. UI `pseudo-scan-pdf` 3 (Gegenprobe alter Stand: rohe Bytes, kein „Kopiert“ → 2 rot), `pseudo-knopf` 22. **F Eingangsliste:** alle Schilder einer Eingangszeile lagen in derselben Rasterzelle übereinander („Prüfung erforderlich“ über „Brief 1 von 4“, Klaus' Foto 1280 px) – jetzt nebeneinander in `.queue-zeile-schilder` (≤ 640 px eigene Zeile); dabei gefunden: am Handy (≤ 560 px) war der Text einer aufgeklappten Zeile 0 px breit (Knöpfe `grid-column: 3 / -1` in einer unsichtbaren dritten Spalte) → `1 / -1`. UI `eingang-schilder` 3 (1280 und 360 px, misst jedes Schild gegen Schild, Text und Rand; Gegenprobe alter Stand 2 rot), Fotos `docs/vorschau/eingang-schilder-2.28.115/`. **D Später weitermachen:** „Später weitermachen“ (`[data-stapel-spaeter]`) in Wählen, Trennen und Einordnen merkt den Stand und schließt; oben im Eingang Karte „Angefangene Stapel“ (`[data-angefangene-stapel]`, „Weitermachen“/„Verwerfen“ – Verwerfen löscht nur den Stand), über einen Neustart. **Zustand getrennt von der Oberfläche** (Hauptsitzung 10.12., für das spätere gemeinsame Stapel-Paket): Form und Regeln `lib/stapel-kern/stand.ts` (`StapelStand`, `standZeile`, `standAufraeumen` nur filtern – beim Start ist der Eingang evtl. leer –, `standAbgelaufen` 60 Tage), Speicher `app/stapel-stand.ts` (IndexedDB `FamilienakteStapelStand1`, gewählte Dateien als Blob, Ereignis `familienakte:stapel-stand`); `stapel-pruefen.tsx` nimmt `fortsetzen` (Schritt, Schnitte/Weglassen/Drehen des gezeigten Stapels, geplante davor, Karten, Vorschaubild; „Ansehen“ erst wieder nach neuem Lesen). Ablage-Wahl im Schritt Einordnen (`[data-stapel-ablage]`): „In die Akte“ (ab Werk) oder „Nur lesbare Kopien in einen Ordner (z. B. „Scans“)“ – nicht in die Akte, keine Termine, Briefe im Eingang „Nicht übernommen“ mit Hinweis. UI `stapel-spaeter` 7 (zweimal Neuladen; Gegenprobe ohne D: Abbruch), Kern `run-stapel-trennen-tests` 14. **E Scan-Ordner-Weg** (Klaus: „von dort muss später alles wieder gehen“): eine wieder eingelesene lesbare Kopie (Ersteller „Familienakte · lesbare Kopie“) bringt Titel, Absender, Bereich und Briefdatum mit (`lesbareAngabenLesen` in `lib/stapel-kern/lesbar.ts`; Briefdatum = Erstelldatum genau 12:00, sonst Scan-Datum → kein Briefdatum); Nachtrennen ging schon (Kopie trägt die Textschicht, der Vorschlag trennt neu); „Teilen“ je Karte (`[data-stapel-teilen]`, `dateiTeilen`, Name der lesbaren Kopie). UI `stapel-scans` 5 (Gegenprobe ohne E 2 rot). **G Weniger unsichere Wörter** (Kern `lib/stapel-kern/unsicher.ts`, Anschluss `ocrZeilen` in `app/wfpdf-kern.ts`): bekannte Wörter (Grundliste `GRUNDWOERTER` + Seiten-Wörterbuch `seitenWoerter`, ab 85 % sicher auf derselben Seite) werden nicht markiert – ab 4 Buchstaben immer, kürzere ab mittlerer Sicherheit (Grenze − 25); Angaben mit Ziffern (Datum, Betrag, Nummer) erst ab 80 % sicher (`WICHTIG_AB`, auch über der Grenze des Lesekerns – falsch gelesene Daten kamen mit 66–78 %); verwechselte Zeichen (Klaus 10.12.: „O und 0, 1 und T, B und 3“, Nachtrag „W als VV“) `zeichenBerichtigen`: in Zahlen O→0, T/I/l→1, in Wörtern 0 zwischen Buchstaben → O, „VV“ → „W“ nur wenn ein bekanntes Wort entsteht, B/3/8 nie geraten; Berichtigtes und Zweifel immer markiert; Kennzeichen/IBAN/Zeichen/VVaG unangetastet. Messung UI `unsichere-messung` (verrauschte Probe-Scans Stufe 1,5, Originaltext bekannt): **Fehlalarme 28,7 % → 9,0 %, Treffer 85,0 % → 86,4 %**, alle falsch gelesenen Ziffern-Angaben markiert; Gegenprobe Filter aus (`__unsicherFilterAus`) 28,7 %. Proben, die Markierungen mit `__unsicherUnter` erzwingen (`unsichere-woerter`, `stapel-stelle`), schalten den Filter ab. Kern `run-stapel-trennen-tests` 15. Formmerkmale der Zeichen (0 eckig, O rund) im Modell: später HS2. **H Tresor & Backup:** Karte (`app/zweiter-ort-karte.tsx`) während der Sicherung nur „Sicherung läuft …“ (Titel, Zustand; „auf dem Gerät …“ und Beheben-Satz ausgeblendet); Titel „Deine Akte ist sicher“ nur bei Stufe gut, sonst „Sicherung“; fehlender Zugriff beim Namen „Zugriff auf „…“ fehlt – bitte zulassen.“ (`zugriffFehlt`/`zugriffSatz` in `lib/zweiter-ort.ts`, nie bei „nicht erreichbar“); Pro-Tresor gesperrt → „Pro-Tresor gesperrt – zuerst entsperren.“ (`[data-sicherung-tresor-zu]`), Sprung zu `[data-pro-tresor-entsperren]` mit Hervorhebung, verschwindet nach dem Entsperren (Karte fragt alle 2,5 s nach und meldet Wechsel per `familienakte:pro-tresor`). UI `sicherung-widerspruch` 6 (Gegenprobe alter Stand 5 rot), Kern `run-zweiter-ort-tests` 15.

**Fassung 2.28.114 – Stapel-Fehler aus Klaus' Tablet-Test 2.28.112 (Bausitzung L, 10.12.2026, Auftrag der Hauptsitzung; #348, enthält 2.28.113; **veröffentlicht 10.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.114.json`, nicht erneut ausgeben; nächste 2.28.115**):**
**Ursache „40-Seiten-Stapel im Hintergrund → alles weg“:** war das Werkzeug offen, als der Hintergrund fertig wurde, blieb es bei „1 Wählen · Weiter (0)“ (`hintergrundUebernehmen` lief nur beim Öffnen), die Meldung „n Briefe bereit“ ging nach 8 s weg, der Eingang zeigt Stapel-Teile erst nach dem Ablegen – das Ergebnis lag ungenutzt im Speicher (nur bis zum Schließen der App; die gelesenen Seiten bleiben in `FamilienakteStapelLesen1`). Jetzt: im offenen Werkzeug groß „✓ n Briefe bereit – Jetzt prüfen“ (`[data-stapel-bereit]`, springt zu „2 Trennen“ ohne neues Lesen); Fenster zu → Leiste oben auf jeder Seite (`[data-stapel-bereit-leiste]`, bleibt bis zum Öffnen; „Jetzt prüfen“/„Prüfen“ springt erst zur Seite Eingang) und in der Android-App eine Mitteilung (`FamilienakteArbeit.fertig` → `ArbeitDienst.fertigMelden`, Kanal `familienakte_fertig`, Antippen öffnet die App; nicht bei offenem Werkzeug, `hintergrundFenster`). **„Ordner wählen …“** in der Android- und Windows-App = echte Ordnerwahl über `FamilyFolders` (`app/stapel-ordner.ts`: alle PDFs auch in Unterordnern bis 3 Ebenen, nach Pfad sortiert, Ordner gemerkt `familienakte-stapel-ordner-v1` → Knopf „„Scans“ wieder einlesen“); im Browser weiter `webkitdirectory`. Probe UI `stapel-bereit` 7 (Gegenprobe alter Stand 5 rot). **Unsichere Wörter (Punkt 4):** Ursache des Versatzes nach rechts/unten: die Lage wurde aus dem Buchstabenanteil der Zeile geschätzt (`trefferRahmen`) – bei Zeilen mit großen Lücken (Tabellen im TÜV-Bericht: „Hersteller … CarUnion“) weit daneben; Lesekern skaliert in der Akte nicht (kein `breite`), Drehung rechnet er zurück. Jetzt trägt jedes unsichere Wort die Wort-Box der Erkennung (`unsicher[].b` in %, `ocrZeilen` in `app/wfpdf-kern.ts`; gemerkte Seiten von vorher: weiter geschätzt), der Leser nimmt sie (`wortRahmen`). Darstellung: dicker roter Strich (5 px, `#d40000`, heller Rand) unter dem Wort wie die Rechtschreibprüfung; Hinweis-Blase an der Markierung aus (`data-ohne-hinweis` in `app/kurzhinweise.ts`), sie lag über dem Eingabefeld. Seiten, die 2.28.112 schon gelesen und gemerkt hat (unsichere Wörter ohne Box), liest der Stapel einmal neu (`veraltet` in `app/stapel-trennen.ts`, neue Einträge tragen `wb: 1`). UI `unsichere-woerter` 12 (Lage ±2 px am Seitenbild bei drei Zoomstufen, gedrehter Seite, schief gescanntem Blatt 2,5° oben/unten und gewölbtem Blatt – oben gerade, unten ≈ 3° ansteigend; Putzen dreht nur als Ganzes, keine örtliche Verzerrung, angezeigt bleibt das Original – Geradedrehen des Lesekerns rechnet richtig zurück; Gegenprobe alter Stand rot). **Prüfen-Fenster (Punkt 5):** feste Kopfleiste (Schritte, Stapel-Zeile, Werkzeugleiste des Lesers) und Fußleiste (Haupthandlungen), nur Miniaturen/Seiten scrollen; Handy kompakte Knöpfe (CSS „Klaus 10.12.2026 (40 Seiten)“ in `app/globals.css`). UI `stapel-fenster` 6 (1280 und 360 px, 41 Seiten; Gegenprobe alter Stand 4 rot). **Rücksprung auf Seite 1 (Punkt 6):** Ursache: bei aktiver Suche sprang der Leser nach jeder Bestätigung zum ersten Treffer (Seiten geändert → Treffer neu → „zeige Treffer“); jetzt nur bei neuem Suchwort oder nächster/voriger (`zeigeTrefferRef` in `app/pdf-leser.tsx`). Beim Korrigieren gingen die Wort-Boxen der übrigen Wörter der Zeile verloren (`wortKorrigieren` behält `b`). Bestätigungen standen schon sofort in den gemerkten Seiten; neu: letzte Stelle je Stapel (`familienakte-stapel-stelle-v1`), beim Wiederöffnen dort weiter. UI `stapel-stelle` 5 (Gegenprobe alter Stand: Sprung Seite 7 → 1, rot). Warum bei Klaus oben bestätigte Wörter wieder markiert waren, ist nicht nachgestellt (in der Probe bleiben sie bestätigt, auch nach Neuladen). **Grenze:** wird die App während des Lesens beendet, ist der Auftrag weg (die gelesenen Seiten bleiben gemerkt, neu wählen liest schnell weiter). Am Gerät ungeprüft.

**Fassung 2.28.113 (Bausitzung L, 10.12.2026, Auftrag der Hauptsitzung; auf main 3be9a08, **nicht einzeln veröffentlicht** – ging mit 2.28.114 hinaus (veröffentlicht 10.12.), kein eigener Nachweis; „Was ist neu“ steht im Eintrag 2.28.114):** Klon `public/apps/workflow-pdf` und Kern `public/wfpdf` auf Workflow PDF Basic 1.2.2 @ `dff5a88` (automatische Prüfung beim Öffnen bis 60 Seiten, ab 61 die Frage; Scan-Suche; Lesekern Fassung 2 auch im Klon). Nur über `tools/wfpdf-app-nachziehen.mjs` und `tools/wfpdf-nachziehen.mjs`. Am Gerät ungeprüft.

**Fassung 2.28.112 – Lesekern aus Workflow PDF Pro (Bausitzung L, 09.12.2026 abends, Auftrag der Hauptsitzung; Fassung gesetzt; **veröffentlicht 10.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.112.json`, nicht erneut ausgeben; nächste 2.28.113**):**
`public/lesekern/` byte-gleich aus Workflow PDF Pro `native/lesekern/` @ `83eb1f5` (Lesekern Fassung 2: Befund der Akte „fast leere Seite wurde schwarz geputzt → kein Text“ behoben, `schwarzBis` 215) (Seiten putzen `seite-putzen.js`, PaddleOCR `paddle-leser.js` + `modelle/` + `onnxruntime/`, rund 27 MB; Herkunft `HERKUNFT.json`, Pin `PIN.json`) – **nie von Hand ändern, nur `node tools/lesekern-nachziehen.mjs --quelle ../Workflow-PDF-Pro --stand <commit>`**, `--pruefen` läuft in `check:herkunft`.
Anschluss `app/lesekern.ts`: `lesekernAnbinden()` vor dem Laden von Tesseract (`ocrWorker` in `app/wfpdf-kern.ts`) → jede Erkennung der Akte (Stapel prüfen, Eingang, Ausfüllen …) putzt die Seite und liest mit „Genau“ (PaddleOCR) oder „Schnell“ (Tesseract), Rückfall auf Tesseract; Prüfkern (`pruefer-anhang.js`) ausgenommen. Einstellungen › **Texterkennung** (`app/texterkennung-karte.tsx`, `familienakte-texterkennung-v1`): ab Werk überall „Schnell“, „Genau“ wählbar (Hauptsitzung 09.12.: **kein COOP/COEP** in der Akte – Rahmen, Anmeldefenster – → PaddleOCR rechnet mit einem Faden, ≈ 4× so lang; Regel wie in Workflow PDF Pro; ⓘ: „Genau liest fast fehlerfrei, braucht aber etwa viermal so lange.“). Unsichere Wörter nehmen jetzt `data.unsicherSchwelle` des Lesekerns (Tesseract 0,63, Paddle 0,52). Rückfall der Akte bleibt als zweite Absicherung: liefert die geputzte Seite keinen Text, liest dieselbe Seite einmal ungeputzt (`mitRueckfall`/`rueckfallAnbinden` an `window.Tesseract`, gilt für jede Erkennung). Proben `briefkopf-titel` und `dateieingang` warten im Prüf-Fenster auf „Text gelesen“ (Putzen braucht in der CI länger). Tesseract bekommt `user_defined_dpi 300` (sonst Konsolenmeldung „Estimating resolution“). PWA: `lesekern/modelle` und `onnxruntime` erst beim Gebrauch im Vorrat. Probe UI `lesekern` 5 (Schnell putzt, Genau liest mit PaddleOCR – im Test 2 Seiten in 14 s, Gegenprobe Putzen aus). Klon `public/apps/workflow-pdf` und Kern `public/wfpdf` nachgezogen auf Workflow PDF Basic 1.2.1 @ `65c815d` (Scan-Suche beim Öffnen) (mit `tools/wfpdf-app-nachziehen.mjs`; bringt eigenen Lesekern und „Stapel prüfen“ der Basic-App mit – weitere rund 27 MB im Paket, byte-gleich, im PWA-Vorrat ebenfalls erst beim Gebrauch). Am Gerät ungeprüft.

**Fassung 2.28.111 – Werkzeug „Stapel prüfen“ (Bausitzung L, 09.12.2026; Klaus: „Ja, bau die automatische Trennung ein … wie zuverlässig?“, dann über die Hauptsitzung: eigenes Werkzeug, geführter Ablauf, Tests separat; Fassung gesetzt; **veröffentlicht 09.12. Android, Windows, PWA, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.111.json`, nicht erneut ausgeben; nächste 2.28.112**):**
Eingang › Knopf **„Stapel prüfen“** (`[data-stapel-pruefen-start]`, `app/stapel-pruefen.tsx`, erst beim Öffnen geladen) – vier Schritte mit Leiste: **1 Wählen** (PDF wählen oder PDFs aus dem Eingang, „Trennblatt drucken“) ·
**2 Trennen** (Bildchen, Schnitte dazwischen: Trennblatt = sicher/grün, sonst „vorgeschlagen“/gelb gestrichelt, Tipp setzt/entfernt; Trennblatt und leere Nachbarseite fallen weg) ·
**3 Einordnen** (je Brief Karte: Titel, Bereich, Datum, Absender, erkannte Termine mit Textstelle und Tag; „Stimmt“ / „Alle bestätigen“) · **4 Ablegen** („n Briefe abgelegt, m Termine eingetragen“, Sprung je Brief).
Nur vorhandene Wege: Teile werden Eingänge (`queueCentralIntakeFiles` mit `teil`, Feld `stapelTeil`), Termine kommen aus der Fristen-Ankunft (S4) und werden mit `fristBestaetigen` eingetragen
(abgewählte → Papierkorb), abgelegt wird über `sammelAblegen` mit `vorgaben` (Bereich als „FaWoGa: …“, Titel, Datum, „Absender: …“). Ein aufgeteilter Eingang bleibt als „Nicht übernommen“ mit
`aufgeteilt` stehen („in n Briefe aufgeteilt“, **„Zurückholen“** `[data-stapel-zurueck]`); seine erkannten Fristen gehen beim Aufteilen in den Papierkorb (keine Doppelten). Original-PDF unverändert.
Gelesener Text wird weitergereicht (`stapelText` in `dokumentTextLesen`): keine zweite Texterkennung, keine Grenze von 5 Seiten mehr für Stapel (alle Seiten gelesen).
**Kern an EINER Stelle (auch für das Prüf-Werkzeug der Sitzung N): `lib/stapel-kern/`** – `erkennung.ts` (ohne Importe: `trennblattImBild` sucht die drei QR-Ecken und vergleicht den Datenteil mit dem
festen Muster `FA-TRENNBLATT-1`, fremder QR ≈ 0,56, Schwelle 0,85; `leerSeite`; `schnitteVorschlagen` mit Punkten je Seite: „Seite x von n“, „- 2 -“, Anrede, Anschriftfeld mit PLZ, Datum oben, Betreff/Zeichen,
Gruß auf der Vorseite, anderer Briefkopf; ab 4 Punkten Schnitt) und `index.ts` (`stapelAnalysieren`, `stapelZerlegen`, `teilVorschlag`, `schnittListe`, `teilText`; pdf.js/pdf-lib/Texterkennung werden hineingegeben).
Anschluss der Akte: `app/stapel-trennen.ts`. Trennblatt `public/trennblatt-familienakte.pdf`, erzeugt mit `tools/trennblatt-erzeugen.mjs` (`--pruefen` vergleicht das Muster). Hilfe nur hinter ⓘ (`STAPEL_HILFE`).
**Masse (Klaus 09.12. über die Hauptsitzung: „in 30ern oder mehr Dokumenten … nicht Einzelblätter“; Folge-PR nach #342):** `stapelAnalysieren` liest EINMAL Seite für Seite (Textebene, sonst
Texterkennung sofort für diese Seite; Leinwände freigegeben), keine Seitengrenze, Fortschritt „Seite 37 von 120 · Brief 9“, `abbrechen` oder `signal` (AbortSignal) → `StapelAbgebrochen`, `vorher`/`seiteFertig` zum Fortsetzen;
die Akte merkt jede gelesene Seite in IndexedDB `FamilienakteStapelLesen1` (frei nach dem Anlegen, `stapelVergessen`) und hält Android mit `arbeitDienst` wach. Werkzeug: „Ordner wählen …“
(`[data-stapel-ordner]`, alle PDFs, nach Name), „Alle übrigen übernehmen (n)“ (`[data-stapel-rest]`), „Abbrechen“ (`[data-stapel-abbrechen]`), Einordnen mit Zähler „n bestätigt“ und „nur unsichere“
(`[data-stapel-nur-unsicher]`: ohne Trennblatt, Datum/Absender fehlt, allgemeiner Bereich, Termin uneinig). UI `stapel-masse` 5 (Ordner 32 PDFs, Stapel 40 Briefe/107 Seiten mit Abbruch bei Seite 43 und Fortsetzen ab 48, alles abgelegt;
in der CI 12/12), Laufzeit mit Texterkennung `STAPEL_MASSE_OCR=1` (gemessen 09.12. am Prüfrechner: 107 gescannte Seiten in 83 s, ≈ 78 s je 100 Seiten, JS-Speicher danach 116 MB; am Tablet nicht gemessen, dort deutlich langsamer).
Proben `run-stapel-trennen-tests` 9 (Kern, im Bau), UI `stapel-trennen` 12 (erfundene Briefe im Browser als Bild-PDF ohne Textschicht „gescannt“, echte Texterkennung;
**Messung 09.12.: mit Trennblatt 10/10 Schnitte sicher, 0 falsche, 8/8 Stapel ganz richtig; ohne Trennblatt (Vorschlag) 10/10, 0 falsche, 8/8** – einseitige, zweiseitige ohne Seitenzahl, „Seite x von n“, „- 2 -“,
Anlage, Rechnung ohne Anrede, gleicher Absender hintereinander; Gegenproben: Einzelbriefe bleiben ganz, Trennblatt auf dem Kopf, leere Rückseiten; ganzer Ablauf 3 Briefe/3 Termine, Zurückholen, Handy 390 und Tablet 2000×1125 ohne Überlauf).
**PDF-Leser im Schritt „Trennen“ (Klaus 09.12. über die Hauptsitzung: „wie ein PDF-Reader … durchscrollen … Trennung stimmt“, „überflüssige Seiten gleich dort löschen“, „einfacher, aber vollwertiger PDF-Leser“):** wiederverwendbare Komponente `app/pdf-leser.tsx` mit eigenem `app/pdf-leser.css` (Farben als `var(--x, Ersatz)`, Grundform der Knöpfe über `:where`; Seiten aus einem Stapel: `leserSeiten`/`bildVerhaeltnis` in `app/stapel-trennen.ts`) (`PdfLeser`, für Labor N und später alle Apps): EIN Scrollband (Tablet ≈ halbe Breite, Handy volle Breite), gezeichnet nur Seiten nahe der Sicht (`zeichne`-Rückruf, in der Akte `stapelSeiteZeichnen`), Kopf in einer Zeile: Miniaturen · Wortsuche über die erkannten Zeilen (`suchen`, Markierung aus der Zeilenlage `x/y/w/h` der Texterkennung bzw. Textebene, „3 von 17“, Enter = nächster) · „Seite [37] von 120“ · Sprungmarken („Brief 9 · Absender · Datum“) · Zoom −/+/Breite, Doppeltipp, Spreizen · Drehen je Seite. Anwendungsteile über `vorSeite`/`seitenZusatz`/`kopfZusatz`. Stapel: Spalt = Schnitt (durchgezogen sicher, gestrichelt Vorschlag mit Grund hinter ⓘ), Kopf „Brief 3 von 12 · 2 unsicher · nächste unsichere · 3 Seiten weggelassen“, Mülleimer je Seite mit Rückgängig, Knopf „Trennung stimmt – weiter zum Einordnen“. Kern: `wegVorschlagen` (Trennblatt, leer, fast leer < 0,6 % dunkel ohne Text, doppelt eingezogen = Abdruck 16×16 fast gleich und gleicher Text; Beilage/Werbung nur Hinweis), `dunkelAnteil`, `seitenAbdruck`, `StapelAnalyse.wegGrund/beilage`, `stapelZerlegen(…, drehung)`. Proben `run-stapel-trennen-tests` 11 (+2: Weglassen mit Gegenprobe, Drehen mit Gegenprobe), UI `pdf-leser` 10 (123 Seiten, Suchwort auf Seite 89 gefunden und sichtbar markiert, Gegenprobe „0 Treffer“, Sprung Seite/Brief, Weglassen/Rückgängig, Drehen geht in die Teile, Zoom, Handy 390 Kopf eine Zeile), `stapel-trennen` angepasst (alle leeren Rückseiten jetzt vorab weggelassen). **Lesbare Kopie (Klaus 09.12. über die Hauptsitzung):** Schritt Ablegen: Schalter „Zusätzlich als lesbare Kopie speichern“ (`[data-stapel-kopie]`, ab Werk aus, Hinweis „nicht verschlüsselt“ hinter ⓘ), Ordner gemerkt (`app/lesbare-kopie.ts`, Kennung `lesbare-kopie`, Wahl `familienakte-lesbare-kopie-v1`), „Uhrzeit anhängen“; Name je Karte sichtbar/änderbar (`data-feld=dateiname`). Kern `lib/stapel-kern/lesbar.ts` (ohne Importe): `lesbarName` (JJJJ-MM-TT_Absender_Titel.pdf, Briefdatum sonst Scan-Datum, Absender ohne Rechtsform, Datum/Absender nicht doppelt im Titel, nur sichere Zeichen, ≤ 100), `nameSaeubern`, `eindeutigerName` (_2, _3), `lesbareKopie` (Titel, Verfasser, Betreff, Stichwörter: Zeichen und Termine, Erstelldatum; unsichtbare Textschicht aus den erkannten Zeilen). Datei und Text werden VOR dem Ablegen geholt (danach gibt der Eingang seine Arbeitsdatei frei). Gilt auch für „als ein Dokument“. Proben Kern (+1 mit Gegenproben), UI `lesbare-kopie` 6 (gescannter Stapel, Namen, verbotene Zeichen, Metadaten, pdf.js findet Text, zweiter Lauf _2, Gegenprobe Schalter aus). **Unsichere Wörter:** `ocrZeilen` liefert je Zeile `unsicher` (Tesseract-Wortsicherheit < 70, `UNSICHER_UNTER`; Proben heben die Grenze über `globalThis.__unsicherUnter`), der PDF-Leser unterstreicht gelb (`onWort`, `onAlleRichtig`), Feld mit ✓/×, Zeile „n unsichere Wörter · nächstes · Alle als richtig“; Korrektur über `wortKorrigieren` (Kern) / `stapelKorrigieren` in den gelesenen Text und die gemerkten Seiten. UI `unsichere-woerter` 7 (Gegenproben: × ändert nichts, Suche vorher 0 Treffer; Korrektur steht in der Textschicht der lesbaren Kopie). Wortlage der Hauptsitzungs-Idee „Lesekern von P“ noch nicht angeschlossen (Tesseract bis dahin); KI-Korrekturlesen nur vorgemerkt. **Im Hintergrund (Klaus' Prüffrage 09.12.):** „Im Hintergrund vorbereiten“ (`[data-stapel-hintergrund]`, `app/stapel-hintergrund.ts`) holt die Dateien, schließt das Fenster und liest alle gewählten Stapel weiter (Lesen, Texterkennung, Trennen, Vorschläge; kein Beobachten von Ordnern, nur nach Tipp); am Ende Meldung „n Briefe bereit zum Prüfen“ mit Knopf „Prüfen“ (Ereignis `familienakte:stapel-pruefen-oeffnen`) → Werkzeug öffnet bei Schritt 2 aus dem Zwischenspeicher (Probe: 54 ms). Läuft noch einer, zeigt Schritt 1 den Stand (`[data-stapel-im-hintergrund]`), kein zweiter Auftrag. `stapelLesen` bedient mehrere Zuhörer je Stapel. UI `stapel-masse` jetzt 7. In der CI nur 3 Stapel je Art (Zeit), voll mit `STAPEL_VOLL=1`. **Grenze:** die Probe-Briefe sind sauber gesetzt; echte Post (Logos, Tabellen, schwacher Druck) trifft ohne Trennblatt seltener – darum nur Vorschlag.
Eine Probe-Lücke: ob der Termin danach „bestätigt“ in der Akte steht, liest die Probe nur über die Meldung „n Termine eingetragen“. **Für die Private Akte übertragbar:** `lib/stapel-kern/` (byte-gleich), `app/stapel-trennen.ts`,
`app/stapel-pruefen.tsx` (Anschluss an deren Eingang anpassen), `public/trennblatt-familienakte.pdf`, `tools/trennblatt-erzeugen.mjs`, Proben. Am Gerät ungeprüft.

**Fassung 2.28.110 – Mail-Aufbewahrung aus Private Brain Pro 1.0.75 (Bausitzung K, 09.12.2026; Klaus: „dass alles nachgezogen wurde von Private Brain“; Fassung gesetzt; **veröffentlicht 09.12. Android, Windows, PWA, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.110.json`, nicht erneut ausgeben; nächste 2.28.111**):**
`public/apps/pb-mail/` @ Private Brain Pro `dbc0cca` (Vertrag dort `docs/MAIL-AUFBEWAHRUNG.md`): neu `native-mail-aufbewahrung.js` (in der Liste von `tools/pbmail-nachziehen.mjs`, `index.html` lädt sie VOR `native-mail-index.js`),
dazu `MailAufbewahrung.java` und geänderte `ProMailPlugin`/`ProVaultPlugin`/`ProSharePlugin`/`ProTresorordner`/`TresorEinzug` (Klon, Akte lässt weiter nur ProMail/ProLinks zu). Im Rahmen ist `PBAkte.imRahmen()` wahr → keine Tresor-Kopien aus der Akte.
**Papierkorb-Fenster** in `apps/fa-pbmail-bruecke.js` (+ CSS in `fa-pbmail-thema.css`): „Weitere Aktionen“ › „Papierkorb von Private Brain (n)“ – Zeilen einzeilig mit „…“, Grund + „im Papierkorb bis …“, Wiederherstellen/Endgültig entfernen,
„Alle wiederherstellen (n)“, „Papierkorb leeren (n)“ (eine Rückfrage), Tage 7/14/30 mit ⓘ (`einstellungZeile`). Probe UI `pbmail-papierkorb` (Gegenprobe: Abbrechen lässt liegen; ohne Skript rot).
**Grenzen:** das eingebaute Private Brain hat keinen Katalog über die Sitzung hinaus (`CATALOG` ohne Speicher) – der Papierkorb zeigt nur, was seit dem Öffnen hineinkam; `ProVault` fehlt in der Akte → keine Marken der anderen Apps und nur
die Sperre im Speicher der Seite (Aufräumen läuft trotzdem; BookLedger-Marken sieht nur Private Brain Pro selbst). `markeSetzen("private-brain", …)` nicht nötig: die Akte liest das Fach „Private Brain“ nicht (nur ihren Eingang); Private Brain gibt beim Senden
an die Akte selbst den Stern (`mailAbgelegt`), im Rahmen über `r.akte`. Gradle nur CI, am Gerät ungeprüft.

**Bausitzung G „Vorgang weitergeben + Mails zum Vorgang“ (09.12.2026, Brief `BRIEF_SITZUNG_2026-12-08_G-VORGANG-WEITERGEBEN.md` Punkte 1–4; für 2.28.109, Fassung nicht erhöht, nichts veröffentlicht):**
Kern `lib/vorgang.ts` (rein): Haken-Liste `buendelListe` (Unterlagen + Mails nach Datum, sprechende Namen `01_2026-11-04_Titel.pdf`), `deckblattText` (Übersicht, Fristen, Zeitleiste), `vorgangAuge`
(Absender, Zeichen, nächste Frist, Zahl Unterlagen/Mails), `verwandteVorgaenge`, `vorgangVorschlag` (alle offenen Vorgänge: Zeichen 4 · gleicher Absender 3 · Name 3, ab 3, Gleichstand = keiner;
Versicherungsfall zuerst), `mailSuchbegriffe`/`mailPasst`/`nameIn` (Namen ohne Klammerzusatz/Rechtsform), `zusammenfuehrenPlan`, `zusammenZeitleiste`, `gegenseiteMail`. **4 Arbeitsplatz:** ist ein Vorgang offen,
zeigt „Vorgänge“ nur ihn (keine Listen/Objektakten/Rückfragen), Werkzeuge oben `[data-vorgang-werkzeuge]`: Weitergeben · Unterlage · Ausfüllen (Wahl der PDFs, `app/vorgang-werkzeuge.tsx`; Workflow PDF kehrt über
`zurueckZiel` in denselben Vorgang zurück) · Mail (Entwurf an die Gegenseite) · Passende Mails (nur mit Postfach) · Frist/Aufgabe (gleich verknüpft) · Tagebuch · Erledigt/Wieder öffnen mit Rückgängig
(`vorgangStatusSetzen`); andere Vorgänge nur als Links „Hängt zusammen mit“; Mails in der Zeitleiste als „Mail“. Liste: Auge `[data-vorgang-auge]`, Haken → „Zusammen ansehen“ (Kennzeichen A/B, gemeinsame Zeitleiste)
und „Zusammenführen …“ (Rückfrage, `vorgaengeZusammenfuehren`: Verknüpfungen auf den bleibenden, alte archiviert im Papierkorb `art: "vorgang"`, Karte unter Vorgänge nur wenn nicht leer). **1 Weitergeben**
(`app/vorgang-weitergeben.tsx`, `app/vorgang-ausgabe.ts`): Haken je Eintrag, „Ein PDF“ (Deckblatt + PDFs, Mail als Text-PDF, Foto über `bildAlsPdf` in `app/stapel.ts`) oder „ZIP“ (`00_Deckblatt.pdf` + Einzeldateien);
Drucken (immer PDF) · Teilen · Speichern über die Bausteine der Steuermappe. **2 Mails:** Annahme aus pb-mail fragt im Rahmen „Zu welchem Vorgang?“ (`annahmeVorgaengeSetzen` in `app/postfach.tsx`, Vorschlag aus Absender/Betreff;
`akte-abgelegt` erst nach der Wahl; ohne offene Vorgänge wie bisher), `UebergabeVorschlag.vorgangId` → Prüf-Fenster vorgewählt, Sammelablage verknüpft; „Passende Mails“ (`app/vorgang-mails.tsx`, Weg von `app/claude-mail.ts`,
365 Tage) holt die Mail als .eml mit Herkunft in den Eingang, Vorgang gewählt. **3 Sortieren:** Prüf-Fenster „Gehört zum Vorgang „…“?“ für alle Vorgänge (`[data-kontext-vorgang-vorschlag]`, Absender aus dem Briefkopf/der Mail).
Pfad am Handy kürzt mit „…“. Proben `run-vorgang-tests` 10 (in build/check), UI `vorgang-arbeitsplatz` 10, `vorgang-mails` 5, `rahmen-ueberlauf` +4 Ansichten und Gegenprobe Vorgangsseite; angepasst `rueckmeldung-a` (Name im Titel statt Liste), `akte-annahme` und `postfach` (antworten „Ohne Vorgang“ auf die Frage),
`kontext-auswahl` (neuer Satz). **Grenzen:** am Gerät ungeprüft; „Passende Mails“ nimmt nicht direkt ab, sondern legt in den Eingang (nichts ungefragt); Zusammenführen-Rückholen lässt die übernommenen Verknüpfungen am
bleibenden Vorgang; PDF nur aus PDF/Mail/Bild (Office/HTML nur im ZIP); Mail-Entwurf ohne Anlage.

**Bausitzung E (08.12.2026, Nachtrag Gerätetest 2.28.107 Punkte 1–6 im Brief `BRIEF_SITZUNG_2026-12-08_GERAETETEST-2.28.106.md`; Fassung nicht erhöht, geht mit D in 2.28.108):**
**1** „KI“ an einer Bibliothekszeile springt zum Kasten „Zur KI“ (`zurKiZeigen` in `app/pseudo-knopf.tsx`, statt nach oben). **2+3** „Was soll die KI tun?“ = `VoiceTextarea`
(Mikrofon nach der Spracheingabe der Einstellungen, mehrzeilig, `resize: vertical`). **4** Ursache: die Demo schreibt für „Rente, Arbeit & Sozialversicherung“ keinen FaWoGa-Vermerk,
die Bibliothek riet aus „Sozial**versicherung**“ (Dokumentart) „Versicherungen“ (ebenso der Teilzeitantrag). Jetzt `lib/sortier-woerter.ts` (Gehalts-/Lohnabrechnung, Arbeitsvertrag,
Arbeits-/Zwischenzeugnis, Kündigung des Arbeitsverhältnisses → Arbeit; Versicherungsschein, Police, Beitragsrechnung, Widerrufsbelehrung → Versicherungen) im Eingang ohne Text
(`classifyFile`) und in der Bibliothek (`areaFor`, Sozial-/Renten-/Kranken-/Pflegeversicherung zählen nicht). Der Sortier-Kern (Pin) ordnet alle Beispielbriefe schon richtig, unverändert.
„Kündigung“ allein bleibt bei Verträgen. **5** Versicherungsfall = Vorgang (`case`) mit Art „Versicherungsfall“ (Vorschlag im Feld Art); dann Auswahl Versicherung/Vertrag · Fahrzeug/Objekt ·
Gegenseite → Verknüpfungen (`lib/versicherungsfall.ts`, `app/familie-anlegen.tsx`); Dokumentart „Versicherungsfall“ (Schadenmeldung im Eingang); Prüf-Fenster „Gehört zum Versicherungsfall „…“?“
(`versicherungsfallVorschlag`, nur offene Fälle, verknüpft erst nach „Verknüpfen“); Suche findet Vorgänge über die Namen des Verknüpften (`vorgangSuchZusatz` in `app/portal-suche.ts`).
**6** Bibliothek: Sortierung „Nach Jahr“ (Jahresblöcke nach Datum der Unterlage, neuestes offen, „Ohne Jahr“ zuletzt, `[data-bibliothek-jahrblock]`) und Filter „Jahr“ (`[data-bibliothek-jahr]`;
`nachJahr`/`jahrVon` in `lib/document-library.ts`). Proben `run-sortier-woerter-tests` 9, `run-versicherungsfall-tests` 7 (beide in build/check), UI `geraetetest-2-28-107` 11
(Gegenprobe alter Pseudo-Stand: Sprung und Feld rot). **Nachtrag 7–9 (Vorgangsseite, über die Hauptsitzung):** **7** „Dazu gehört“ (ⓘ) als Zeilen in einer Spalte, Art klein vorn;
Tipp öffnet direkt (Unterlage → Vorschau, Frist/Aufgabe → `TerminBearbeiten`, Person/Objekt/Vorgang → eigene Seite), kein Kasten `.dossier-auf` mehr (landete im Raster nebenan); „erledigt“ als ✓ an der Zeile.
**8** „Zuordnung prüfen“ = Fenster `app/zuordnung-fenster.tsx` (je Zeile ✓ stimmt · Verbindung lösen · anderer Vorgang – lösen/umhängen nur bei Unterlage/Tagebuch; „Könnte dazugehören“ aus den
Zusammenhängen und gleichem Absender, `passendeUnterlagen`); Notiz: „Notiz …“/„Notiz speichern“. **9** Tipp auf einen offenen Vorgang öffnet seine Seite (nicht mehr „Vorgang ändern“), Ändern = Stift am Titel
(`[data-dossier-stamm-aendern]`); Art eines Vorgangs als Auswahl (`VorgangArt`, „Eigene …“ öffnet ein Feld). Objektakten öffnen weiter das Fenster. UI `geraetetest-2-28-107` 17 (Gegenprobe alter Stand 4 rot; dazu „Nach Jahr“ mit „Für die Steuer“ im Rahmen, Desktop und Handy);
angepasst `rueckmeldung-a`, `rueckmeldung-b`, `erinnerung-aufgabe`, `anlegen`, `knoepfe-cockpit`, `pfad`, `sprungweg`, `zurueck-und-hinweise` (Zurück landet jetzt am angetippten Vorgang, markiert – Rücksprung statt alter Scrollhöhe). Am Gerät ungeprüft.
**Steuermappe S1 + S2 (Bausitzung D, 08.12.2026, für 2.28.108; Plan `docs/PLAN_2026-12-08_STEUERMAPPE.md`, Vorlage `docs/vorschau/steuermappe-2026-12-08.html` mit Klaus'
Korrekturen; Fassung nicht erhöht, nichts veröffentlicht):** Merkmal **„Für die Steuer“** an der Unterlage (`LocalDocument.steuer`: `stand` ja/nein, `jahr`, `kategorie`, `person`,
`cent`, `absender`, `uebergeben`; `dokumentSteuerSetzen` in `app/local-vault.ts`, `saveLocalDocument(… steuer)`). Kern `lib/steuermappe.ts` (rein): 10 Kategorien (Alltagswort · Fachbegriff,
`steuerart`/`anlage`/`richtung`, `unterart` für Werbungskosten, `elster`, `fehlt` – Rückmeldung BookLedgerPro PR #493), **Pauschbeträge nur in `PAUSCHBETRAEGE` je Jahr** (2022–2026, Stand 08.12.), Wörterliste + Sortier-Kern (`erkenneBetrag/Datum/Absender`) für
`steuerVorschlag` (Steuerjahr nach Zahlungstag, „Jahr prüfen“ am Jahreswechsel, § 35a Lohnanteil statt Rechnungsbetrag), `mappeBauen` (Kacheln, Stand, „Fehlt noch“ aus Vorjahr
und „kommt über ELSTER“, „Zum Bestätigen“), `steuermappeJson`/`steuerCsv`/`belegName`. Seite Dokumente › **Steuermappe** (`steuer`, `app/steuermappe.tsx` + `app/steuermappe.css`):
Jahr wählbar (ab Werk Vorjahr), Situation als Chips (je Gerät `familienakte-steuer-situation-v1`), Kacheln, Tipp öffnet nur diese Kategorie, Ja/Nein/Andere Kategorie; alle
Erklärsätze hinter ⓘ, jede Zeile einzeilig mit „…“ (`.sm-flach`); „Keine Steuerberatung“ nur im Haftungsausschluss (`public/datenschutz.html`). Vorschlag beim Ablegen im
Prüf-Fenster (`SteuerAblegenZeile`; Sammelablage ohne – dort über „Zum Bestätigen“), Knopf an jeder Bibliothekszeile (`[data-bibliothek-steuer]`). **S2** (`app/steuermappe-ausgabe.ts`):
„Als PDF + Tabelle speichern“ = ZIP (Mappen-PDF: Übersicht `textAlsPdf` + PDF-Belege über `pdfsZusammenfuegen`; CSV; JSON; `Belege/NN_Kategorie/…`), „An BookLedger geben“ = je
Beleg `proDateiWeitergeben(…, "bookledgerpro", "steuermappe-<jahr>")`, dann PDF, CSV, zuletzt `steuermappe-<jahr>.json` (Ausgang lässt CSV/JSON nur mit diesem Bezug zu).
Format für BookLedgerPro: `docs/BRIEF_BOOKLEDGERPRO_2026-12-08_STEUERMAPPE-FORMAT.md`. S3 „Mit KI durchsehen“ nur als deaktivierter Knopf mit ⓘ. Proben `run-steuermappe-tests` 10 (in build/check;
Gegenprobe Lohnanteil-Zweig aus / „Nein“ ignoriert → rot), UI `steuermappe` 15 (Demo + gestellter Pro-Tresor; (a)-Gegenprobe altes Umbrechen → mehrzeilig), `rahmen-ueberlauf` 17
(+ Steuermappe; Gegenprobe 5 Funde; fand „ändern“ über der Kante bei 320px → behoben). **Grenzen:** am Gerät ungeprüft; BookLedgerPro nimmt die JSON noch nicht an;
Vorschlag nur aus Titel/Text (keine Bilder ohne OCR-Text); Personen-Rolle nur „steuerpflichtig“ = Handy-Besitzer, sonst „person“.

**Fassung 2.28.109 (09.12.2026, Hauptsitzung: Bausitzung G „Vorgang als Arbeitsplatz“ #337; Fassung gesetzt in allen Versionsdateien, `lib/fassungen.ts`, `lib/app-stand.ts`; **veröffentlicht 09.12. Android, Windows, PWA, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.109.json`, nicht erneut ausgeben; nächste 2.28.110**).**

**Fassung 2.28.108 (08.12.2026, Hauptsitzung: Bausitzung E „Gerätetest 2.28.107“ #332 und D „Steuermappe S1+S2“ #333; Fassung gesetzt in allen Versionsdateien, `lib/fassungen.ts`, `lib/app-stand.ts`; **veröffentlicht 09.12. Android, Windows, PWA, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.108.json`, nicht erneut ausgeben; nächste 2.28.109**). Einzelheiten in den Abschnitten der Bausitzungen D und E.**

**Fassung 2.28.107 (08.12.2026, Gerätetest 2.28.106: Bausitzungen A „Startseite“ #325, B „Bibliothek“ #326, C „Rahmen“; Brief `BRIEF_SITZUNG_2026-12-08_GERAETETEST-2.28.106.md`; **veröffentlicht 08.12. Android, Windows, PWA, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.107.json`, nicht erneut ausgeben; nächste 2.28.108**):**
Fassung gesetzt in `package.json`, `package-lock.json`, `windows/package*.json`, `Cargo.toml`, `tauri.conf.json`, `android/app/build.gradle`; Zeile oben in `lib/fassungen.ts` (A+B+C), Kommentar in `lib/app-stand.ts`
(`windows/src-tauri/Cargo.lock` steht seit 2.28.97 unverändert – wie bisher nicht nachgezogen).
**Bausitzung C „Rahmen“ (Fund 4):** neue UI-Probe `rahmen-ueberlauf` (15): Demo, Startseite (auch „Termine & Fristen“ und „Eingang“ aufgeklappt), Menü offen, Bibliothek (+ „Alle ansehen“), Eingang,
Kalender & Fristen, Vorgänge, Tresor & Backup, Einstellungen, Hilfe je bei 320/380/640/1000/1280px; misst JEDES sichtbare Textelement: Seite schiebt seitlich · Text über die Kante seines Kastens ·
abgeschnitten ohne „…“ (gewolltes Scrollen `overflow-x: auto/scroll`, „…“-Kürzung und versteckte Texte ausgenommen; `data-rahmen-frei` nimmt eine Stelle bewusst aus) · Wort mitten im Wort umgebrochen
(Wörter mit `-/_.@:` ausgenommen) · harter Zeilenwechsel im Text. `RAHMEN_BERICHT=1` listet alle Funde. Behoben (nur CSS, Block „Fund 4“ am Ende von `app/globals.css`): Ende flacher Zeilen
(`.flach-e`) bekommt „…“ statt abgeschnitten zu werden (Fristenliste, Startkasten „Termine“), „Lebensbereiche“ brach bei 320px im Wort (Auswahl rückt in neue Zeile), Eingang-Zeile „n Unterlagen in der Akte –
zur Bibliothek“ ging über den Rand, Vorgänge › Zuordnungen: lange Dateinamen sprengten die Karte (`minmax(0,1fr)`, `min-width: 0`). Gegenprobe in der Probe: altes CSS an Vorgänge (4 Funde) und Kalender (2 Funde) → rot, ohne → 0.
**Nachbesserung A:** `akPassen` geht nie unter 11px; passt selbst das kürzeste Wort nicht, rücken die Kästen dichter (`.ak-reihe[data-dicht]`: Rand 2px, Lücke 2px) – 5 Kästen bei 320px jetzt 11,5px statt 9px
(`startseite-0812` 13, Schritt verlangt ≥ 11px; alter Stand gab 9px). **Aus B „Titel mit Zeilenwechsel“:** nicht nachgestellt – ein Titel mit „\n“ erscheint in Startseite und Bibliothek einzeilig (`anfangEnde` glättet);
die Rahmen-Probe meldet künftig jeden sichtbaren harten Zeilenwechsel. Am Gerät ungeprüft.

**Bausitzung B „Bibliothek“ (08.12.2026, Brief `BRIEF_SITZUNG_2026-12-08_GERAETETEST-2.28.106.md` Funde 3, 5, 6, 10, 11 + „Entschieden: Bibliothek“, Vorlage
`docs/vorschau/bibliothek-2026-12-08.html`; Fassung nicht erhöht, nicht veröffentlicht – geht in 2.28.107):** Bibliothek wieder wie 2.28.105: Kasten „Dokumente durchsuchen“
(`[data-bibliothek-suche]`) mit Zeile Sortierung + „Filter ▸“ (Bereich, Person, Art, Von, Bis), „Neueste Dokumente“ als Zeilen (zuklappbar), „Dokumentbereiche“ als Kacheln
(`[data-bereich-kachel]`, Tipp öffnet NUR diesen Bereich `[data-bereich-offen]`, „Alle aufklappen“; Unterpunkte als Schildchen mit Stift, „+ Unterpunkt“, eigene Bereiche
umbenennen/entfernen klein am Rand; Kacheln aus `regalKaesten` ohne den Personen-Kasten – damit steht „Familie & Personen“ nicht mehr neben „Familie & persönliche Dokumente“).
Ganze Liste (`[data-bibliothek-liste]`, „n von N Unterlagen“, Ankreuzfelder) nur nach „Alle ansehen“, Suchwort oder Filter; Sortierung gilt überall. Regal, „Neueste / gerade in Arbeit“,
„Liste mit Filtern“, „Gefilterter Bestand“ weg (`app/bibliothek-regal.tsx` hat nur noch die Dialoge). Beide Suchen mit ⓘ (`SUCHE_HILFE`), oben am Handy ohne das Wort davor.
**Eingang-Seite:** „Übernommene/Lokale Unterlagen“, „Online-Altbestand“ (+ „lokal sichern“), „Sicherer Ablauf“ und die Liste `Inbox` sind weg, dafür `[data-eingang-bibliothek]`
„n Unterlagen in der Akte – zur Bibliothek ›“; Cloud-Ordner und E-Mail zugeklappt wie die übrigen Kästen (Überschrift ▸ ⓘ, rechts Zahl). Zählung geprüft: Startkasten = „Alle ansehen“
= Dokumente-Treffer der Suche „Unterlagen“, auch mit Übergabe aus dem Tresor und Unterlage aus einer Mail. Proben UI `bibliothek-regal` 26 (neu geschrieben), `eingang-seite-einfach` 8
(neu; Gegenprobe alter Cloud-Kasten 2 rot); angepasst (Liste der Eingang-Seite → Bibliothek, gemeinsame Hilfe `tests/ui/_bibliothek.mjs`): `bereiche-akte`, `knoepfe-assistenz`, `knoepfe-dokumente`, `pfad`, `suche-finden`, `auswahl-leiste`, `aussortiert`, `bibliothek-auge`, `dateieingang`, `zurueck-und-hinweise`, `ausfuellen*`, `datumsfenster`, `formular-scannen`, `mail-ansicht`, `verkleinern`, `workflow-pdf-bruecke`, `workflow-pdf-raum`, `run-system-check`, `run-menu-optimization-tests`. Am Gerät ungeprüft.

**Bausitzung A „Startseite“ (08.12.2026, für 2.28.107, Brief `BRIEF_SITZUNG_2026-12-08_GERAETETEST-2.28.106.md` Funde 1, 2, 7, 8, 9; Fassung nicht erhöht, nichts veröffentlicht):**
**Fund 9:** Aktenschrank = vier Kästen Termine & Fristen · E-Mails · **Eingang** · Unterlagen in EINER Reihe (Spaltenzahl = Kästen, keine 2-Spalten-Regel mehr); „Neue Unterlagen“ und
„Neu in der Akte“ (samt Besuchs-Merker, `besuchGrenze`/`neuSeit`) weg. „Eingang“ zählt wie bisher `neueUnterlagenZaehlen` und klappt `[data-ak-eingang-liste]` auf (`eingangZeilen` in
`lib/neue-unterlagen.ts`, Schildchen Tresor/Mail/Ordner/Datei/Frist, „Zum Eingang – prüfen und ablegen ›“). **Schrift** (`app/start-aktualisieren.tsx`: `AkTitel` mit kürzeren Fassungen,
`akPassen` misst wie die Vorschau `passen()`; ResizeObserver + MutationObserver): Überschriften gleich groß, erst kleiner bis 11px, dann kürzer; Zahlen gleich groß unten auf einer Linie;
schmal (≤480px Reihe) ohne Unterzeile. Startseiten-Prüfsumme neu (`START_PAGE_REFERENCE_SHA256`). **Fund 1:** `zielFuerDatensatz` gibt auch Geschütztem die Kennung (Kalender/Bibliothek/
Vorgänge/Tagebuch mit Ziel statt „Gesundheit & Arbeit“ ohne Kennung). **Fund 2:** geprüft – Kasten „Unterlagen“ = Akte = Bibliothek „Alle ansehen“ (Beispielakte 32 = 32 = 32).
**Fund 7:** Abholen aus dem Pro-Tresor läuft unabhängig von der Mail-Wahl (nur der Haken „Aus dem Pro-Tresor von selbst abholen“, jetzt bei jeder Wahl sichtbar); Meldung
„n aus dem Tresor in den Eingang geholt.“ (`tresorGeholtText`); `proEingangAbholen` teilt einen laufenden Lauf. **Fund 8:** Kalender-Holen ab Werk an, sobald verbunden (`mitHolenVorgabe`,
einmal gespeichert; „aus“ bleibt aus), auch beim Zurückkehren in die App (≥1 min Abstand); Unterschiede → Meldung „Jetzt entscheiden“ bzw. bei ⟳ direkt die bekannten Fragen
(`KalenderFragenHost`, Ereignis `KALENDER_FRAGEN`). **⟳ Aktualisieren** (`AktualisierenKnopf`, `[data-aktualisieren]`) im blauen Feld neben „Vorgänge“ (Tresor + Kalender + Postfach,
`jetztAktualisieren` in `health-portal`, `mailNeuJetzt`) und am Kalender neben „Notizen“ (nur Kalender). PWA-Knopf „Neue Fassung laden“ trägt jetzt die Wolke (`CloudDownload`) – ⟳ heißt nur
noch „Aktualisieren“. **Nebenbefund Fund 9:** „Kalender holen: Register zwischenzeitlich geändert“ – `kalenderTermineEinlesen` lief ohne `beiKonfliktErneut`; jetzt mit (ein Schreiben am Ende,
Wiederholung liest neu). Proben: `run-menu-optimization-tests` (+5: Fund 1 mit Kennung, Gegenprobe = alter Stand `{section:"health"}`), `run-cockpit-tests` (`eingangZeilen`), UI
`startseite-0812` 13 (neu; 1000/640/380/320px und 5 Kästen, Gegenprobe ohne Messung 4 Titel über der Kante), `aktualisieren-tresor-kalender` 15 (neu; Fund 7 Wahl „eigen“ holt, Gegenprobe Haken aus; Fund 8 Vorgabe an/aus, ⟳ öffnet Fragen, PWA-Wolke; Konflikt: alter Stand 10 von 15 Holen abgebrochen, neu 0), angepasst `start-termine` 10, `geraetetest-0212` 16, `kalender-einlesen` 8 (Holen jetzt ab Werk an), `pwa-aktualisieren` 6 (endet jetzt mit `process.exit`). **Grenzen:** am Gerät ungeprüft; 5 Kästen bei 320px gehen unter
11px (9px), weil selbst die kürzesten Wörter sonst nicht passen; „nach Freigabe“ bei Gesundheit gibt es nicht (keine Abdeckung seit 30.11.) – Geschütztes öffnet direkt; Kopfleisten-⟳ (je Seite) nicht gebaut.

**Fassung 2.28.106 „Vereinfachen“ (08.12.2026, Hauptsitzung mit S1–S5, S8–S12; Plan `docs/PLAN_2026-12-07_HS-VEREINFACHEN.md`; Abschluss mit Prüfliste und Startauftrag
`BRIEF_ABSCHLUSS_2026-12-08_VEREINFACHEN-2.28.106.md`; **veröffentlicht 08.12. Android, Windows, PWA, Marktplatz**; Nachweis `docs/VEROEFFENTLICHUNG-2.28.106.json`, nicht erneut ausgeben; nächste 2.28.107):**
Menü ohne Assistenz (→ ✦ mit Vorgang), ohne Fuß, Versionshistorie, „Unterlagen & Quellen“; Menüleiste einklappbar; Systemprüfung/Wegemessung nur im Expertenmodus (Einstellungen).
**Dokumentenbibliothek eine Seite** (Neueste, gerade in Arbeit, Regal, Liste; eigene Bereiche + Unterpunkte, umbenennen). **„Vorgänge“** statt Cockpit, Kalender und Fristen ein Ort,
Startkasten „Neue Unterlagen“ mit erkannten Fristen. **Fristen sicher** (S4): jede Ankunft (Eingang, Ordner, Pro-Tresor, Mail und jeder Anhang einzeln, Postfach 30 Tage) wird gelesen;
Frist sofort sichtbar mit Textstelle, Stand `erkannt` → nach „Stimmt“ `bestaetigt` und in den Kalender; zweite Lesung (`run-fristen-gegenlesen-tests`), uneinig = „bitte gegenlesen“.
Ein Ablegen-Dialog, „Unterlage drucken“, Kasten „Drucker“. Beispiele nur in der Demo (Gerüst wartet an `data-akte-beispiele`/`data-demo-beispiele`). Wegemessung unsichtbar
(`app/wege-messung.ts`, Probe `wege`; Bericht am 29.12. abfragen). Sortier-Kern Datei-Organizer d52bb30 (0.4.38). Sicherung: anderer Speicher ohne neues Passwort, kein Backup im Backup.
Bedeutungssuche hybrid wie die Private Akte (`lib/bedeutung-rang.ts`), Unterlagen aus Mails mit „Mail öffnen ›“ (`mailHerkunft`). pb-mail 1.0.74: „‹“ schließt über `akte-zurueck`.
Handy-Befunde 07.12. abends abgehakt (`docs/vorschau/geraetetest-2026-12-07-abends/BEFUNDE.md`). **Proben-Hinweis:** `knoepfe-start-beispiele` läuft mit frischem Browser (Absturz des
Test-Chromium nach vielen Seitenwechseln); der Verlaufs-Zurück-Knopf trägt `aria-disabled`, nie `disabled` (schluckte die Maus-Zurück-Taste). **Grenzen:** am Gerät ungeprüft; Geräteprüfung GP
nur teilweise (offen: API 37, Fold 7 innen/Aufklappen, Windows-Skalierung, Startzeit).

**Fassung 2.28.105 (07.12.2026, Klaus' Freigabe über die Hauptsitzung; **veröffentlicht 07.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.105.json`, nicht erneut ausgeben; nächste 2.28.106**; CI-Zeitgrenze der Prüfung jetzt 75 min):** bringt den pb-mail-Klon auf Private Brain Pro 1.0.72 (PR #309, Postfach im Handyformat: Ebenen Ordner → Mails → Mail, ein Zurück, Vollbild, einklappbare Ordner, `mail-ebenen.css`) in die Apps; sonst unverändert gegenüber 2.28.104. **Offen (nur benannt):** „‹“ auf der Ordner-Ebene des Postfachs erreicht die Navigation der Akte nicht – bräuchte eine Nachricht `akte-zurueck` von pb-mail an den Rahmen (`app/postfach.tsx`); bis dahin schließt „‹ Zurück“ im Kopf des Rahmens.

**Eingang, Bibliothek, Beispiele, Kalender aus Klaus' Test 07.12.2026 (Brief `docs/briefe-archiv/BRIEF_SITZUNG_2026-12-08_EINGANG-UEBERNOMMEN-FEHLER.md` Punkte 1–3, 10–20; Fassung **2.28.104**; **veröffentlicht 07.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.104.json`, nicht erneut auslösen; nächste 2.28.105**; Abschluss `docs/BRIEF_ABSCHLUSS_2026-12-07_EINGANG-BESTAND-2.28.104.md`; Punkte 4–9 Private Akte NICHT gebaut – Repo in dieser Sitzung nicht freigegeben; 21–25 E-Mail eigene Sitzung):**
**Eingang = Bestand der Akte** (Kern `lib/eingang-bestand.ts`): „Übernommen“ zeigt Bereich und Titel des Dokuments in der Akte (`bestand` an `CentralIntakeCenter`), „Löschen“ auch bei Übernommenem (nur die Zeile, Rückfrage sagt es), fehlt das Dokument: „nicht mehr in der Akte“ (kein „Zum Dokument“; „Neu ablegen“ nur, wenn die Datei noch erreichbar ist – nach dem Ablegen hebt der Eingang sie nicht auf), aussortiert: Hinweis. Dieselbe Datei (Name+Größe) kommt nicht zweimal in den Eingang, solange sie wartet (`schonImEingang`); Übernommenes läuft wie bisher über „Mögliche Dublette“. Bereich im Eingang nach der Regel der Bibliothek (`dokumentBereich`); „Bereich ändern“ zieht jetzt auch den Lebensbereich in der Notiz („FaWoGa: …“) mit – vorher blieb es unsichtbar. Erledigtes nach 30 Tagen und doppelte „Übernommen“ auf dasselbe Dokument gehen beim Laden aus der Liste (`eingangAufraeumen`), Knopf „Erledigte aus der Liste nehmen“. „Nicht doppelt abgelegt ✓“ heißt „War schon in der Akte ✓“. **Bibliothek:** „Zum Dokument ›“ ignoriert gemerkte Filter, scrollt zum Treffer (`[data-bibliothek-treffer]`), fehlt es: Karte `[data-bibliothek-fehlt]`. **Titel:** Gesundheit bekommt Titel und Textauszug (alter Sichtschutz in `sammelDaten` und Prüfdialog weg), fehlende Titel werden einmal aus dem Eingang nachgetragen (`dokumenteTitelNachtragen`).
**Beispiele (Punkt 14):** `app/health-data.json` (Ella, Mattis, „Gesundheitskontakt Nord … Beispielkontakt“) erscheint nur in der Demo oder solange Bsp.-Akten geholt sind (`searchBeispiele`); sonst `OhneBeispiele` mit Weg zur Bibliothek, Export ohne Beispiele (`GESUNDHEIT_LEER`). „− Bsp.-Akten“ (Hinweis oben) nimmt alles mit Beispiel-Herkunft heraus. Ob Beispiele ganz aus der echten Akte verschwinden sollen (auch „+ Bsp.-Akten“), entscheidet Klaus.
**Kalender:** Holen nimmt das Ende mit (`felderAus`: `bisTag`, `endeZeit`; ganztags Ende minus ein Tag), schon geholte Termine ohne Ende bekommen es einmal nachgetragen (Schritt `ergaenzen`, Eigenes wird nie überschrieben); Tagesliste: Höhe nach Inhalt, gezogene Höhe/freier Platz nur Obergrenze (`maxHeight`, `align-content: start`); Termin-Fenster am Handy: Knöpfe flach in einer Reihe. **Sicherung:** Fehlschlag nennt den Grund (`fehlschlagText`), geworfene Fehler des Auto-Backups kommen als Meldung; Notfallblatt-Name mit Tag und Uhrzeit (`notfallblattDateiname`); gemerkter Ausgang „Aus der Liste nehmen“ (`proAusgangVergessen`). **Backup-Ordner je App** (Wunsch der Privaten Akte, Punkt 6): `backupOrdnerSetzen("Private-Akte-Backup")` in `lib/backup-ordner.ts` (nur bekannte Namen, die Familienakte ruft es nie auf), nativer Löschbefehl (`SICHERUNG_NAME` Android/Windows) erlaubt auch `Private-Akte-Backup/…`; Probe `run-backup-ordner-tests`, JUnit `SicherungEntfernenTest` (+2/+2). **Postfach** (Klaus 07.12. 15:36): flache Kopfzeile mit „‹ Zurück“, Hinweise per Tipp weg (Kopf IN pb-mail ist Sache der E-Mail-Sitzung, als Punkt 26 gemeldet).
Proben `run-eingang-bestand-tests` 4 (neu), `run-kalender-einlesen-tests` 8 (+3), `run-zweiter-ort-tests` 12 (+1), `run-sicherung-krypto-tests` 7 (+1); UI `eingang-uebernommen` 8, `beispiele-heraus` 6, `kalender-handy-liste` 3 (alle neu; Gegenprobe alter Stand 6/2/2 rot), `pro-verbund` 10 (+1). Am Gerät ungeprüft.

**„Tresor & Backup“ einfach (Klaus 04.12.2026 am Tablet: „Wie kommt Otto Normalverbraucher auf die Idee, da aufs ‚Mehr‘ zu klicken?“; Brief im Repo Private-Akte
`docs/BRIEF_SITZUNG_2026-12-05_SICHERUNG-EINFACH-BEIDE-REPOS.md`, Teil Familienakte; Fassung **2.28.102**, ausgegeben mit 2.28.103):**
Oben EINE Karte „Deine Akte ist sicher“ (`app/zweiter-ort-karte.tsx`, weiter `[data-zweiter-ort]`): Ampel-Satz (`sicherungsAmpel` in `lib/zweiter-ort.ts`: gut · hinweis · rot · leer),
„Hier arbeitest du“ (Ort des Pro-Tresors, `ortFreundlich`), „Hierhin wird gesichert“, Knöpfe „Jetzt sichern“ und „Anderen Speicher wählen“. „Backup“ und „Auto-Backup“ sind diese eine
Sicherung: verschlüsselt und „Nur sichern“ fest; „Lesbar“ und „Synchron halten“ (nur mit zweitem Gerät oder Schalter `familienakte-abgleich-zeigen`) unter **„Mehr Möglichkeiten“**
(`MehrMoeglichkeiten`, `<details data-mehr-moeglichkeiten>`, ab Werk zu, Merker `familienakte-mehr-moeglichkeiten-v1`; dort auch Einzelnes Backup, Wiederherstellung testen, Sicherung einlesen,
Notfallblatt, Geräte-Abgleich, Export, OneDrive/PC-USB, Tresor prüfen, Arbeitsplatz umziehen mit Warnsatz, Regeln hinter ⓘ). **Nicht eingesteckt = ruhiger Hinweis** (`letzte.nichtErreichbar`;
die App sieht leise nach und sichert beim Einstecken sofort), **rot erst nach 7 Tagen** (`ROT_TAGE`) oder bei echtem Fehler. **Gleicher Datenträger wie die Akte wird abgewiesen**
(`datentraeger`/`gleicherDatentraeger`: Android-Baum-URI, Tresor-Anzeige „SD/USB (…)“, Windows-Laufwerk; dazu `tresorordner.json`; Fehler `GleicherSpeicher`). **Jede rote Sicherungs-Meldung
hat „Beheben“** (`SICHERUNG_BEHEBEN`): springt auf die Karte, hebt den nächsten Knopf hervor (`hierZumZiel`), Satz daneben (`[data-sicherung-beheben]`); keine Ordnerwahl von selbst mehr
(ersetzt „Ordner neu wählen“ aus 2.28.101). Pille „Backup“ wird bei rot rot (`backupFehler` in `lib/einrichten.ts`) und springt genauso; eine gelungene Auto-Sicherung zählt als Backup.
**Neue Seite „Einstellungen“** (`einstellungen`, Fuß und Menü Hilfe): Spracherkennung, Bedeutungssuche, Profile für die Maske, darunter „Pro-Apps“ (Zusammenarbeit/Pro-Eingang/Gemerkter
Ausgang/Zielbestätigung = `ProTresorAnschluss teil="proapps"`, Gerätetransport). `ProTresorAnschluss` hat Teile `kurz` (Seite: Ort, Zustand, Sperren) · `mehr` · `proapps`.
Fester Ordner bleibt `Familienakte_Backup` (kein neuer gemeinsamer Ordnername; bestehende Orte laufen unverändert weiter). **Proben-Hinweis:** das Gerüst klappt „Mehr Möglichkeiten“ für alle
Proben auf (`eingangOffenSkript`); Werkstand mit `probe-werkstand`. Proben `run-zweiter-ort-tests` 11 (3 neu), `run-einrichten-tests` 5, UI `sicherung-einfach` 15 (neu), `zweiter-ort` 13 (angepasst).
Dazu (Wunsch der Privaten Akte): `internetAus` in `app/kalender-anbieter.ts` wertet eine Hülle ohne `PBNetwork` als „Internet an“.
Grenzen: Datenträger im Browser nicht erkennbar (nur `tresorordner.json`); „Einzelnes Backup erstellen“ (alter Weg mit eigenem Passwort) bleibt daneben bestehen. Am Gerät ungeprüft.

**Auto-Backup-Fehler leichter beheben (Klaus 04.12.2026 am Tablet: „Oh Mann, wie sollen andere drauf kommen?“, über die Abgleich-Sitzung; Fassung **2.28.101**):**
Ein Fehlschlag ist oben EINE kurze Meldung (`fehlerMeldung` in `app/zweiter-ort-karte.tsx`, `issue: "auto-backup"` ersetzt die vorige) mit Ort, Satz „anderer
Datenträger als der Pro-Tresor – USB-Stick oder Tabletspeicher, keine Cloud“ (`WOHIN`) und Knopf „Ordner neu wählen“. Meldungen können jetzt einen Knopf tragen
(`knopf: { text, ereignis }` in `lib/ui-activity.ts`, `app/ui-activity.tsx`); hier: `ORT_NEU_WAEHLEN` → `health-portal` springt zu „Tresor & Backup“ und
`zweiterOrtNeuAnfordern()` öffnet an der Karte die Ordnerwahl. An der Karte steht bei Fehler „Anderen Ort wählen …“ vorn neben „Jetzt sichern“ (nicht nur hinter „Mehr“).
Probe UI `zweiter-ort` 14 (3 neu; Gegenprobe alter Stand 4 rot). Am Gerät ungeprüft.

**Kalender-Fehler aus Klaus' Test (04.12.2026, Sitzung A des Briefs im Repo Private-Akte `docs/BRIEF_SITZUNG_2026-12-05_KALENDER-BEIDE-REPOS.md`; Fassung **2.28.100**; Abschluss `docs/BRIEF_ABSCHLUSS_2026-12-04_KALENDER-KENNUNGEN-2.28.100.md`):**
**Tag (A1/A2):** `app/mein-kalender.tsx` trennt den angetippten Tag (`tag`) vom Bezug des Zeitraums (`bezug`); „Tag (n)“ bleibt, solange der Tag im Zeitraum liegt
(`nurTag` + `tagListe`), „Zeitraum“/„Alle offenen“ schalten nur die Liste. Ursachen: zweiter Tipp schaltete ab · Tipp auf einen Balken (liegt über den Tagesfeldern)
setzte den Tag zurück → jetzt wählt er den Tag darunter (`getippterTag`) · „2/3 Wochen“ rückte beim Tipp in Woche 2 weiter. **Kennungen (A3/A4):** Ursache gefunden –
`abgleichPlanen` merkte den Zähler unter dem Präfix („FRIST“) statt der Art („deadline“), nach Backup einlesen/Festplatte/Paket vergab die Akte belegte Nummern
(z. B. beim Holen einer Google-Serie) → Stift/Erledigt trafen den ersten. Kern `lib/kennungen.ts` (`zaehlerNachziehen`, `doppelteKennungenTrennen`: erster behält,
weitere bekommen die nächste freie Nummer, Verknüpfungen als Kopie für beide, Protokoll „Doppelte Kennung getrennt“); angewendet in `readIndex` (deterministisch,
gespeichert mit dem nächsten Schreiben) und am Ende von `abgleichAnwenden`. React-Schlüssel eindeutig (`mitSchluessel`). Proben `run-kennungen-tests` 4 (Gegenprobe
alter Abgleich rot), UI `kalender-tag-kennung` 11 (Gegenprobe alter Stand rot; Ansichtswechsel nach Fund der Sitzung B; erledigt blass am Tag), angepasst `kalender-liste` (7a, 7c), `run-abgleich-tests` (Zähler je Art).
**Frage 5 entschieden (Klaus 04.12., nach Korrektur):** erledigte und zurückgestellte bleiben in der Tagesliste, blass (`li.mk-fertig`), „damit man sieht, was man vor Tagen gemacht hat“; mehrtägige bleiben – so war es schon, nichts geändert; Probe-Schritt dazu. Am Gerät ungeprüft.

**Annahme aus Private Brain Pro (Klaus 04.12.2026, festgelegt: „Familienakte nimmt an wie die Private Akte“; Zweig `claude/annahme-private-brain`, PR #306, Fassung **2.28.103**, **veröffentlicht 07.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.103.json`, nicht erneut auslösen; nächste 2.28.104**; nächste Sitzung: `docs/briefe-archiv/BRIEF_SITZUNG_2026-12-08_EINGANG-UEBERNOMMEN-FEHLER.md`):**
Es gilt das Protokoll von Private Brain Pro (dort `docs/ARBEITSTISCH.md`, `assets/akte.js`): `akte-bereit` → `akte-hallo` `{ akte: "familienakte", name, bereiche, orte }` →
`akte-ablegen` `{ id, quelle, dateien: [{ datei: File, bereich, titel, datum, absender, text, notiz, herkunft }] }` → `akte-abgelegt` `{ id, ok, text }`. Kern `lib/akte-annahme.ts`
(ohne Importe; höchstens 30 Dateien je 20 MB). `app/postfach.tsx` nimmt an: **jede Datei wird ein eigener Eingang** mit Vorschlag (`UebergabeVorschlag`, Quelle „Private Brain Pro“,
Bereich) und Mail-Herkunft (`vorschlag.mail` aus `herkunft`); nichts wird ungefragt abgelegt. Im Eingang (`app/central-intake-center.tsx`): Marke „aus Private Brain“, Zeile
„aus Mail von …“ mit „Mail öffnen ›“ (`mailOeffnen` → Postfach-Rahmen mit `#pb-mail=<JSON a,f,v,u,m>`, `rueckwegAnker`; aus `rueckweg` wird nur der Anker gelesen), Filter
„Nur aus Private Brain Pro (n)“. Über den Pro-Tresor wie bisher je Datei eine Übergabe; die Begleitdatei darf je Eintrag `titel`, `datum`, `herkunft` tragen (`lib/uebergabe-vorschlaege.ts`).
Was die Akte annimmt: `docs/BRIEF_PRIVATE-BRAIN-PRO_2026-12-07_ANNAHME-FORMAT.md`. Proben `run-akte-annahme-tests` 6, `run-uebergabe-vorschlaege-tests` 21 (1 neu), UI `akte-annahme` 10.
**Mail-Teil nachgezogen (07.12.2026):** `public/apps/pb-mail/` @ Private Brain Pro `8e01226` (main, 1.0.71, Arbeitstisch); `tools/pbmail-nachziehen.mjs` nimmt jetzt `assets/akte.js`,
`assets/akte-mail.js`, `assets/arbeitstisch.css` mit; `pb-mail/index.html` lädt beide Skripte vor `live-mail.js`. Im Postfach heißt der Knopf wie in Private Brain **„An Familienakte“**
(die Brücke benennt nicht mehr um): an der offenen Mail das Fenster mit den Anhängen einzeln (PDF/Dokumente an, Logos aus, „Mail selbst als Unterlage“), in der Liste still je Mail;
„Mail öffnen ›“ öffnet die Mail über `#pb-mail=` (`PBAkte.rueckwegOeffnen`). Meldet sich die Akte nicht, bleibt der alte Weg (.eml über `fa-pbmail-eingang`). Mit dem Stand kamen acht
Java-Dateien von Private Brain Pro dazu (u. a. `ProSicherungPlugin`, `FremdeOrte`; die Akte lässt weiter nur `ProMailPlugin`/`ProLinksPlugin` zu). Proben UI `akte-annahme` 10 (2 neu mit dem
echten Fenster; Gegenprobe ohne die Skripte 3 rot), `postfach` 5, `pro-verbund`, `email-wege`, `claude-mail`, `claude-post`, `mail-ansicht`, `check:herkunft`, `check:android` 28 grün; Gradle nur CI.
**Grenzen:** `orteMelden` (Freigaben der Akte an Private Brain) läuft hier ins Leere, weil `ProVault` in der Akte nicht zugelassen ist; Rückweg an der abgelegten Unterlage nur als Text in der Notiz. Am Gerät ungeprüft.

**Ein Eingabefenster am Kalender (Klaus 04.12.2026, über die Hauptsitzung; Fassung **2.28.99** mit „Ein Arbeitsplatz“ (#297), PR #299; **veröffentlicht 04.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.99.json`, nicht erneut auslösen; nächste 2.28.100**; Brief für die Private Akte `docs/BRIEF_SITZUNG_2026-12-04_KALENDER-EINGABE-PRIVATE-AKTE.md`):**
Glocke (Kopf), Buch (Kopf, Mein Kalender) und Notizen (Mein Kalender) öffnen DASSELBE Fenster (`NotizFensterHost` in `app/notiz-knopf.tsx`, einmal an der
Seite; Einstieg nur über `eingabeOeffnen(art)`) mit Erinnerung/Tagebuch/Notiz vorgewählt. Chips mit Linien-Symbol schalten nur die Art, kein Seitenwechsel;
Tagebuch speichert ohne Schlüsselwort (Platzhalter „Was war heute?“), „Tagebucheintrag …“ bleibt als Abkürzung; Notiz ohne Erinnerung, außer „erinnere mich …“.
Zur Tagebuch-Liste nur der Link „Alle Tagebucheinträge ›“. **Kern `lib/kalender-eingabe.ts`** (ohne Importe; Quelle für Private Akte und später Private Brain Pro –
dort nur byte-gleich mit Pin, nie in der Kopie ändern). Proben `run-kalender-eingabe-tests` 8, UI `kalender-eingabe` 6 (Gegenprobe ohne Änderung 5 rot); angepasst
`geraetetest-0212`, `kopfleiste-einrichten`. Am Gerät ungeprüft.

**Ein Arbeitsplatz (04.12.2026, Welle B der Kette, PR #297; nicht ausgegeben, Fassung nicht erhöht; Abschluss `docs/BRIEF_ABSCHLUSS_2026-12-04_EIN-ARBEITSPLATZ.md`):**
„In den Tresor umziehen“ an der Karte „Gemeinsamer Pro-Tresor“ (`originaleInTresorUmziehen` in `app/local-vault.ts`: kopieren, zurücklesen
per Prüfsumme, erst dann EIN Register-Schreiben; Kaputtes bleibt am alten Ort; alte Dateien bleiben liegen) · Backup nur Speicher, fester
Ordner `Familienakte_Backup` (Android/Windows-Löschbefehl des zweiten Orts erlaubt `Familienakte_Backup/…`) · Fehler aus Private Brain Pro
1.0.67 gefunden und behoben: Tresor-Wahl und Modellablage gaben Freigaben zurück, die Backup/Modellablage/Tresor am selben Ordner brauchten
(`Freigaben.java`; Modellablage über benannte Abweichung 4 in `tools/native/modellablage-plugin.mjs`). Proben: `run-pro-tresor-dokumente-tests`
+5, UI `ein-arbeitsplatz` 8 (neu), `check:android` +2, JUnit `FreigabenTest`; angepasst `vollsicherung`, `sicherung-verschluesselt`,
`geraetetest-0212`, `geraetetest-0312`, `zweiter-ort`. Am Gerät ungeprüft.

**Kalender einlesen, beide Repos (03.12.2026 spät, Sitzungsbrief der Privaten Akte `docs/BRIEF_SITZUNG_2026-12-04_KALENDER-EINLESEN-BEIDE-REPOS.md`) → Fassung 2.28.98 (PR #296; **veröffentlicht 04.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.98.json`, nicht erneut auslösen; nächste 2.28.99**):**
**Doppelte Termine:** Kern `lib/kalender-doppelte.ts` (gleich = gleiche Herkunft beim Anbieter oder Titel ohne Groß/Leerzeichen + Tag + Uhrzeit; behalten ab Werk der ältere,
er bekommt Notiz/Farbe/Erinnerungen/Herkunft). Holen (`einlesePlan` Schritt `doppelt`) legt Vorhandenes nicht neu an. **Backup einlesen/Festplatte/Paket:** Klaus fand Doppelte in der
Privaten Akte; hier nachgestellt (Backup aus anderer Akte mit demselben Termin → doppelt), behoben in `abgleichAnwenden` → `termineEntdoppeln` (gilt für alle Wege).
„Doppelte (n)“ in Mein Kalender (`app/doppelte-termine.tsx`, „Beide behalten“ in `familienakte-doppelt-beide-v1`, von außen `doppelteOeffnen()`), der andere in den Papierkorb
(`kalenderDoppelteZusammenfuehren`). **Farben:** Google `colorId`/Kalenderfarbe → nächste der 20 Farben (`naechsteFarbe`); Backup-Zusammenführen ergänzt fehlende Farbe.
Backup-Runde selbst verlor keine Farben (nachgestellt). **Laufanzeige** `app/lauf-anzeige.tsx` (Punkte sofort, „n von N“, Balken): Kalender holen, Sicherung einlesen.
Proben: `run-kalender-doppelte-tests` 6 (Gegenprobe ohne Entdoppeln rot), UI `kalender-doppelte` 4, `kalender-einlesen` 8. Grenzen: Farbe nur von Google; Probe-Ansicht vor dem
Einlesen zählt Entdoppeltes noch als „kommt dazu“. Am Gerät ungeprüft.

**Bausitzung 03.12.2026 abends → Fassung 2.28.97 (Klaus' Freibrief; **veröffentlicht 03.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.97.json`, nicht erneut auslösen; nächste 2.28.98**; PR #292; Abschluss `docs/BRIEF_ABSCHLUSS_2026-12-03_EINGANG-BIBLIOTHEK-2.28.97.md`):**
Gerätetest 03.12. mittags gebaut: „Bestätigen“ sagt den Grund (Übergröße), Eingaben bleiben je Datei (`PRUEF_ENTWUERFE`), Löschen im Eingang/Prüf-Fenster,
eigene Bereiche/Arten bleiben (`app/eigene-wahl.ts`), Eingang als Zeilen (`.queue-zeile`), Kästen einklappbar, „vom Organizer eingeordnet“, „Stapel scannen“,
„Bestand prüfen“ nur `?experte=1`. **`lib/pdfkennung/` byte-gleich aus dem Datei-Organizer (Pin b391aaa, nur `tools/pdfkennung-nachziehen.mjs`, in `check:herkunft`;
nie von Hand ändern)**; „ähnlich wie … in der Akte“ (`lib/aehnlich-in-akte.ts`); Fingerabdruck-Liste `fingerabdruecke-familienakte.json` im Tresor-Fach `familienakte`
je Gerät (`lib/fingerabdruecke.ts`, Format im Brief; Paket hängt nur an, Leser nimmt je Gerät den neuesten). Browser-Tresor: eigene Schreibprobe (`probeAufraeumen`).
**Dokumentenbibliothek nur Zeilen** wie die Private Akte (Klaus' Bilder): Auge klappt schlank auf, Stift = Bereich ändern, Mülleimer = Aus der Akte nehmen; Kartenansicht weg.
**Proben-Hinweis:** das Gerüst (`launchBrowser` in `tests/ui/_harness.mjs`) klappt Eingangszeilen und Eingangs-Kästen für alle Proben auf (`eingangOffenSkript`);
wer den Werkstand prüft, setzt `probe-werkstand`. Am Gerät ungeprüft.

**Gerätetest 03.12.2026 → Fassung 2.28.96 (Klaus: „eigenständig veröffentlichen“; **veröffentlicht 03.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.96.json`, nicht erneut auslösen; nächste 2.28.97**; Entscheidungen im Plan `docs/PLAN_2026-12-02_VEREINFACHEN.md` › „Gerätetest 03.12.2026“):**
Backup im Pro-Tresor-Ordner: „Abbrechen“ öffnet die Ordnerwahl neu (`sicherungszielVergessen`) · `PasswortZeigen` (`app/ui-controls.tsx`) an allen
Passwort-/Schlüsselfeldern · Einrichten-Leiste ohne kurzes Rot (`zusatzZuletzt`, `useTresorStabil`) · Kalender: erledigt/zurückgestellt bleiben verblasst
am Tag (`fertig` in `app/mein-kalender.tsx`, „Wieder öffnen“), Liste direkt unter dem Kalender, Ansichten-Leiste mit Pfeil einklappbar · „So fängst du an“
› „Ausblenden“ · „Jetzt dran“ heißt „Als Nächstes“ (Überschrift im blauen Feld). Probe `geraetetest-0312` (10). Offen: Klaus' Bild „mehrere Fehlermeldungen hintereinander“ kam nicht an. Am Gerät ungeprüft.

**Gerätetest 03.12.2026 mittags (Klaus, 2.28.95 am Tablet) → gebaut in 2.28.97 (siehe oben)** (Plan `docs/PLAN_2026-12-02_VEREINFACHEN.md` › „Gerätetest 03.12. mittags“):
Eingang: jeder Eingang eine Zeile, Tipp klappt auf · Knöpfe flacher · „Zuordnung prüfen“ scrollt ganz hoch · Löschen im Eingang und im Prüf-Fenster · neuer
Lebensbereich/neue Dokumentenart beim Prüfen wird nicht angelegt · „Zuordnung stimmt“ + Bestätigen geht nicht, Eingaben weg nach Zurück · Organizer-Eingeordnetes ohne
„Prüfung erforderlich“ · alle Kästen der Eingangszentrale einklappbar · „Bestand prüfen“ aus dem Menü (Altbestand → Datei-Organizer) · „ähnlich wie … in der Akte“
(PDF-Kennung des Organizers mit Pin) · Fingerabdruck-Liste der Akte im Tresor für den Organizer (Brief dorthin).

**Bausitzung 03.12.2026 „vereinfachen“ (Fassung 2.28.95 – **veröffentlicht 03.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.95.json`, nicht erneut auslösen; nächste 2.28.96**; Brief `docs/BRIEF_SITZUNG_2026-12-03_FAMILIENAKTE-VEREINFACHEN.md`, Entscheidungen im Plan
`docs/PLAN_2026-12-02_VEREINFACHEN.md` › „Bausitzung 03.12.2026“; PR #288 Kalender, danach Startseite/Wörter):** Vorbild die Private Akte.
**Kalender** (`lib/kalender-ansicht.ts`, `app/mein-kalender.tsx`, `app/farb-wahl.tsx`): Tag · Woche · 2/3 Wochen · Monat · Jahr, von–bis (`bisTag`, `endeZeit`),
20 Farben (`farbe`), Vollbild, Liste je Zeitraum oder „Alle offenen“ (`meinKalenderOeffnen(tag, id, true)`), Notizen/Tagebuch oben, „Kalender verbinden“ unten.
**Einrichten-Leiste** (`lib/einrichten.ts`, `app/einrichten-leiste.tsx`) statt Kasten „Datentresor & Sicherung“: Tresor · Backup · Spracherkennung · KI-Schlüssel ·
Auto-Backup · Geräte abgleichen; Backup rot nur ohne Backup der letzten 30 Tage und mit Änderung; Frage beim Schließen (`familienakte:am-anfang`, Tauri
`onCloseRequested`, Recht `core:window:allow-destroy`). **Aktenschrank** auf der Startseite: Kästen Termine & Fristen · E-Mails · Eingang · Unterlagen, Ziehen
(`app/ordnen.ts`, Merker `familienakte-reihe-*-v1`), Lebensbereiche sortierbar (`lib/bereiche-ordnen.ts`). **Ein Wort je Sache:** Tresor, Eingang, Backup,
Auto-Backup, Seite „Tresor & Backup“ (feste Ersetzungsliste; technische Namen wie `Familienakte_Vollsicherung_…` bleiben). E-Mail: Brücke wartet bis 90 s auf
„Verfassen“. Gesundheit ohne Reste. „Geräte abgleichen“ als Knopf. Proben: neu `kalender-ansichten` (9), `run-einrichten-tests`, `run-bereiche-ordnen-tests`.
**Kopfleiste selbst einrichten** (`app/kopfleiste.tsx`, Klaus' Ja 02.12.): lange drücken/ziehen, Pfeil-Menü, am Handy max. 3 oben ohne Wörter,
nicht bunt (Menü weiß/aktiviert hellgrau), Kästen der Startseite nach oben ziehbar; Probe `kopfleiste-einrichten`. „E-Mails n neu“ (`app/mail-neu.ts`).
PR #288 auf main (`5ec322b`), Abschluss mit Prüfliste und Startauftrag: `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-12-03_VEREINFACHEN-2.28.95.md`. Am Gerät ungeprüft. **Proben-Hinweis:** die UI-Proben bauen `dist` nur, wenn es fehlt (`UI_BUILD=1` erzwingt) und bündeln `app/local-vault.ts`/`app/sample-family.ts`
aus dem Quelltext – nach Änderungen erst `npx vite build && node scripts/build-pwa.mjs`, sonst Mischstand.

**Plansitzung 02.12.2026 mit der Privaten Akte (PR #285, Fassung 2.28.94 – **veröffentlicht 02.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.94.json`, nicht erneut auslösen; nächste 2.28.95**; Plan `docs/PLAN_2026-12-02_VEREINFACHEN.md`,
Gesamtplan im Repo Private-Akte `docs/PLAN_2026-12-02_RUECKMELDUNG.md`):** Familienakte vereinfachen – kurze Wege, ein Wort je Sache, direkter Sprung, nichts doppelt;
Bauphase: Familienakte und Private Akte arbeiten zusammen (Pins bleiben), später muss die Private Akte ohne Familienakte gehen. Gebaut: Backup mit Fortschritt
(`writeFullFamilyBackup` `fortschritt`, Warnung im Pro-Tresor-Ordner `istProTresorOrdner`, abgebrochenes Backup `backupAbgebrochen`) · Abgleich-Karten (Meine Geräte,
Festplatte, Netz, Paket) nur noch, wenn eingerichtet (`LaufwerkKarteWennEingerichtet`, Proben-Schalter `familienakte-abgleich-zeigen`), Cloud-Ordner in der Eingangszentrale ·
„Tagebucheintrag …“ im Erinnerungs-Fenster (`tagebuchAusText`, Stimmung) · **Gesundheit:** in der App kein Sonderweg mehr; zur KI ein Schalter „Gesundheit verdeckt / frei“
im ✦-Fenster statt der Rückfrage je Auftrag (`GESUNDHEIT_SCHALTER` in `lib/claude-akte.ts`, ab Werk verdeckt; gilt auch für „Mit KI benennen“). Proben grün (siehe PR). Am Gerät ungeprüft.

**Gerätetest 02.12.2026 → Fassung 2.28.93 (PR #282; Klaus: „Du kannst 1 bis 6 bauen“, „abschließend als echte APK und Windows hochladen“) – **veröffentlicht 02.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.93.json`, nicht erneut auslösen; nächste 2.28.94**:**
Wiederherstellung testen/Datentresor prüfen mit bleibendem Ergebnis, Sicherung in den gemerkten Ordner (`app/sicherungsziel.ts`), Ordnername in Ortszeit,
Schrittfolge, Notfallblatt, OneDrive/PC-USB am Tablet mit Weg statt totem Knopf, jeder „Bitte zuerst …“ springt an den Kasten, letzte drei Claude-Gespräche,
„Neue Unterlage“ mehrere Dateien/Ordner, „Kopiert“ an den Knöpfen. **Entwurf Wege 1–6** (`docs/vorschau/entwurf-wege-2026-12-02.html`): schnelle Wege unter dem
blauen Feld, „Jetzt dran“ im blauen Feld (Karte „Zuletzt wichtig“, „Arbeitsübersicht öffnen“, „Abgleich durchführen“ weg), Suche findet Orte zuerst
(`orteSuchen` in `app/portal-suche.ts`), Briefumschlag = Postfach / großes KI-Fenster über ✦ › „Großes Fenster“ (`grossesKiFenster`), Tagebuch-Reiter an der
Glocke, ✦ als Wegweiser „Dorthin“ (`app/wegweiser.tsx`). **Spracheingabe aus dem Familienbüro** (Pin `lib/sprache/HERKUNFT.json`, Familienbuero-Pro @ 5df95d1,
nur `tools/spracheingabe-nachziehen.mjs`, in `check:herkunft`): AndroidDiktat ohne Fenster, Mikrofon wählen; Klebstoff `app/android-erkennung.ts`.
Prüf-Anleitung für alle Apps: `docs/ANLEITUNG_2026-12-02_GLEICHSTAND-PRUEFEN.md`. **Windows-Mikrofon (Klaus 02.12.: SAPI schlecht, angeschlossene Mikrofone nicht angesprochen; Claude entschieden):** der erste Weg heißt
in der Windows-App „Windows“ (SAPI, nur Standardmikrofon), die Karte rät zu „Auf dem Gerät“ (Whisper in WebView2 mit gewähltem Mikrofon);
`whisperKonstruktor` schaltet die Mikrofon-Wahl jetzt in jedem Feld vor (vorher nur nach Besuch der Karte). SAPI mit Mikrofonwahl (wie Private
Brain Pro `speech.rs`) nicht übernommen. Proben `geraetetest-0212` 16, `spracheingabe-android` 5, `windows-mikrofon` 6. Am Gerät ungeprüft. **Abschluss mit Startauftrag:** `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-12-02_GERAETETEST-WEGE-2.28.93.md`.

**✦ Werkzeugliste und Sammlung 2.28.92 (01.12.2026 abends, PR #279 – **veröffentlicht 02.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.92.json`, nicht erneut auslösen; nächste 2.28.93**):** Abschluss `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-12-01_CLAUDE-WERKZEUGLISTE-2.28.92.md`.
Claude bekommt nur angehakte Werkzeuge (✦ › „Werkzeuge“; bisherige 11 an, 7 neue aus); Senden/Papierkorb nur mit Haken **und** Tipp an der Karte;
„löschen“ im Postfach setzt nur Haken; enge Maske (Profil liest jetzt `recordType`). Briefe für die Private Akte: `docs/BRIEF_SITZUNG_2026-12-02_*`.

**Whisper und gemeinsame Ablage (Nachtsitzung 01.12.2026, Fassung 2.28.87 – **veröffentlicht 01.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.87.json`, nicht erneut auslösen; nächste 2.28.88**; erledigt den Brief `docs/BRIEF_SITZUNG_2026-12-01_WHISPER-ALLE-PRO-APPS.md`):**
- **Sprachkern byte-gleich** aus Mein Rezeptbuch @ `43f935b` (Kern 0.36.0): `lib/sprachkern/{sprache,spracherkennung,modellablage}.mjs`, Pin `HERKUNFT.json`, nur über
  `node tools/sprachkern-nachziehen.mjs [--quelle ../Mein-Rezeptbuch] [--stand …]`; `--pruefen` läuft in `check:herkunft` (CI). Die `*.d.mts` daneben sind
  eigene Typ-Hüllen (nicht gepinnt). **Nie von Hand ändern.**
- **Android-Plugin „ModellAblage“** erzeugt aus der Vorlage im Mixarium @ `76326c5` (`tools/native/modellablage-plugin.mjs`, Pin `native/modellablage-herkunft.json`,
  `--pruefen` in `check:herkunft`). Benannte Abweichungen: kein eigener WebViewClient – `MainActivity` ruft `ModellAblagePlugin.abfangen(uri)` im WebViewClient
  (neben den Mail-Links von Private Brain Pro) **und** im ServiceWorkerClient; **kein COOP/COEP** (Rahmen und Anmeldefenster der Akte) → Whisper rechnet in der APK
  auf einem Kern. Manifest: `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS` (Klaus' Freigabe; ersetzt die alte Regel „kein Mikrofon-Recht“), Gradle `androidx.webkit`.
- **Sicherheitscenter › Karte „Spracherkennung“** (`app/spracherkennung-karte.tsx`, Logik `app/spracherkennung.ts`): Google ab Werk (= das heutige Mikrofon,
  in der APK Androids Sprachfenster), „Auf dem Gerät“ ab einer Stufe, Klein/Mittel/Groß mit Herunterladen/Mülleimer, „Dieses Gerät“, Ablage (nur APK, Satz zu
  `KI-Modelle`, LIESMICH, Umzug aus dem App-Speicher), Testfeld (Google über `createDictationSession` = Weg des Diktats, Whisper bis „Fertig“, nur gemessene Werte).
  Wahl in `familienakte-spracherkennung-v1`, Weiter-Merker `familienakte-sr-weiter-v1`.
- **Alle Mikrofone** (`DictationButton` in `app/ui-controls.tsx`): bei „Auf dem Gerät“ Whisper als Einmal-Erkennung, Erlaubnis vorab über das Plugin, „Modell lädt /
  erkennt … N s“ mit drei Punkten (`app/denkt.ts`, am DOM, ohne Neuzeichnen). Ein zweiter Tipp beendet nur die Aufnahme (`whisperRef`), sonst ging der Satz verloren.
- **Benannte Grenzen:** Internetschalter aus + Modell in dieser Sitzung noch nicht geladen → Mikrofon bleibt bei Google (transformers.js 4.3.2 kommt von jsDelivr) ·
  Bedeutungsmodell: der Lader `FamilyModels` (byte-gleich aus Private Brain Pro) liest nur aus dem App-Speicher; die Akte legt e5-small nur **zusätzlich** in die
  Ablage (`Bedeutungsmodelle/…`, für die anderen Apps), „erst dort nachsehen“ braucht erst eine Änderung in Private Brain Pro · Windows: kein „Ablage wählen“,
  Whisper im Speicher der WebView (wie die PWA) · Google im Testfeld des Browsers: Ergebnisse nach „Fertig“ kommen nicht mehr an (Sitzung hängt die Rückrufe ab).
- Proben: UI `spracherkennung` 9 grün (Gegenprobe: Whisper aus · Knopf beendet Sitzung · ohne fail-soft · ohne LIESMICH-Eintrag → je rot); `check:android` 26 grün;
  Pin-Gegenprobe (ein Byte) rot. Am Tab S6 nicht gemessen.
- Signierter Bau ohne Veröffentlichen: `android-release.yml` mit `nur_anhang = ja` (kein Tag, kein Release, kein Server; APK als Lauf-Anhang).

**Direkt mit Claude (K1, Bausitzung 01.12.2026; PR #274, Fassung 2.28.89 – **veröffentlicht 01.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.89.json`, nicht erneut auslösen** (Klaus: „Ja zu allen Punkten, bitte mergen und ausgeben“)):**
- ✦ „Mit KI arbeiten“ hat oben zwei Hälften: „Kopieren und einfügen“ (wie bisher, Vorgabe) und „✦ Direkt mit Claude“ (eigener
  API-Schlüssel, `app/claude-chat.tsx`, nach der Vorschau `docs/vorschau/sternchen-fenster-claude.html`; Bilder der gebauten Fassung
  `docs/vorschau/direkt-mit-claude-k1/`). Klaus' Antworten F1–F3, F9, F10 stehen im Plan („Entschieden für K1“).
- **Kern** `lib/claudekern/` (ohne DOM, ohne Netz; für Private Brain Pro gedacht, K7/V2): `lauf.ts` (ein Auftrag: Frage durch die Maske,
  Werkzeuge, jedes Stück durch Prüfliste und Maske, Grenzen mit Rückfrage, Protokoll; bei Abbruch wird das Gespräch zurückgesetzt),
  `werkzeuge.ts` (`suchen`, `unterlage_lesen`, `uebersicht` – nur lesend, Eingabe wird selbst geprüft), `kosten.ts` (Preise Stand
  03.11.2026, 1 $ zählt wie 1 €, Grenzen ab Werk 0,50 € je Auftrag und 5 € je Tag), `schluessel.ts` (AES-GCM, HKDF aus dem Geheimnis
  der Profile). SDK `@anthropic-ai/sdk` 1.15.0, Modell ab Werk `claude-opus-5-5` (wählbar Sonnet 5.5, Haiku 5.5), Strom, adaptives Denken.
- **Anschluss** `lib/claude-tor.ts` (Maske der Akte, Stellen lesbar, Rückweg-Prüfung; Prüfliste `pruefer-mail.js`: KI-Anweisung,
  unsichtbare Zeichen, versteckter Text → geht nicht hinaus; ohne Liste „ungeprüft“ → geht nicht hinaus), `lib/claude-akte.ts`
  (Suche über `family-search`, Kennungen U1 … je Gespräch, Gesundheit gesperrt), `app/claude-werkzeuge.ts` (Prüfkern `dateiPruefen` muss
  „sauber“ melden; PDF: die ersten 10 Seiten, höchstens 40.000 Zeichen), `app/claude-bote.ts` (**einziger Netzweg**, fragt den
  Internetschalter), `app/claude-speicher.ts` (Schlüssel und Protokoll verschlüsselt; Basic und Demo: nur für die Sitzung; seit 2.28.91 bleibt der Schlüssel in der Pro-App auch bei gesperrtem Tresor, siehe oben).
- **Regeln:** K1 schreibt nichts in die Akte. „offen“ galt bis 2.28.90 für einen Auftrag, seit 2.28.91 bleibt die Wahl (siehe oben). Der Schlüssel steht in keiner Meldung und in keinem
  Protokoll. Antworten werden nicht gespeichert; das Protokoll hält, was hinausging (Zahlen, Platzhalter, Kosten), höchstens 50 Aufträge.
- Proben: `run-claudekern-tests` 66, `run-claude-akte-tests` 15 (beide in `npm run build`/`check`), UI `claude-chat` 13 (Anthropic
  gestellt, Beispielfamilie), `claude-schluessel` 6. Gegenproben von Hand: Kern 22/22, Akte 8/8 rot; UI 3 von 4 (der Internetschalter ist
  doppelt gesichert: `claude-bote` und das Tor in `native-network.js`).
- **Benannte Grenzen:** nie gegen die echte Schnittstelle und nie am Gerät gelaufen (kein Schlüssel in der Sitzung), Kosten nicht
  gemessen · die Maske verdeckt in der Beispiel-Abrechnung zu viel (auch die Hausverwaltung) · der Chat nimmt das Profil aus der Akte,
  nicht die festen Platzhalter der Maske-Profile · „offen“ schickt Text, keine Bilder/PDFs · nur Wortsuche · Gespräch nicht gespeichert ·
  ohne Antwort greift der Rückfall des Anbieters auf ein anderes Modell (`fallbacks: "default"`, nicht bei Haiku) · Landkarte, Hilfe,
  `lib/app-stand.ts`, `lib/fassungen.ts` nicht nachgezogen · Datenschutzseite trägt eine neue Zeile (Klaus' Ja 01.12.).

**Vorschläge von Claude (K2, Bausitzung 01.12.2026; im selben PR #274, in 2.28.89):**
- Drei weitere Werkzeuge im Kern (`lib/claudekern/werkzeuge.ts`, Liste `VORSCHLAG`): `termin_vorschlagen` (Frist oder Aufgabe, Tag als
  JJJJ-MM-TT, Uhrzeit und Unterlage freiwillig), `notiz_vorschlagen`, `einordnen_vorschlagen`. **Der Kern führt sie nicht aus:** aus
  einem Aufruf wird ein Eintrag in `Ergebnis.vorschlaege` (nur bei „fertig“; höchstens 5 je Auftrag; mit Maske kommen die echten Angaben
  vorher zurück, erfundene Platzhalter werden abgewiesen). Die App prüft jeden Vorschlag gegen die Akte, ohne etwas zu ändern
  (`vorschlagAufloesen` in `lib/claude-akte.ts`: Kennung bekannt, Bereich vorhanden – Claude erfindet keinen –, nichts aus Gesundheit
  heraus). Feste Sätze der App gehen lesbar hinaus (`grund`), Angaben aus der Akte nur durch die Maske (`daten`).
- **Geändert wird an genau einer Stelle:** `bestaetigen()` in `app/claude-chat.tsx`, ausgelöst vom Tipp auf „Bestätigen“ an der Karte
  (`VorschlagKarte`: Vorschlag · Frist/Aufgabe/Notiz/Einordnen → Erledigt mit „Rückgängig“, oder Verworfen). Die Schreibwege reicht
  `app/health-portal.tsx` herein (`Schreiber`: `createLocalScheduleBundle`, `createLocalMemoryBundle`, `dokumenteBereichSetzen`, Quelle
  „Vorschlag von Claude, bestätigt“); Rückgängig = Termin in den Papierkorb, Notiz löschen, alter Bereich. Ohne offenen Tresor keine
  Vorschläge. Claude erfährt in der nächsten Frage nur „V1 bestätigt, V2 verworfen …“. Das Protokoll nennt Vorschläge und was bestätigt
  oder zurückgenommen wurde (`protokollNachtragen`).
- Proben: `run-claudekern-tests` 82, `run-claude-akte-tests` 22, UI `claude-vorschlag` 10 (neu; liest über Claudes eigene Suche, ob
  etwas in der Akte steht), `claude-chat` 13, `claude-schluessel` 6; gestellte Schnittstelle in `tests/ui/_claude.mjs`. Gegenproben von
  Hand: Kern/Akte 15/15 rot, Oberfläche 3/3 rot (Karte bestätigt sich nicht von selbst, Rückgängig nimmt zurück, Verwerfen trägt nichts ein).
- **Modellwahl oben (Klaus 01.12.: „eine Auswahl lassen … Opus 5.5 für schwierigere Aufgaben“):** neben dem Schalter steht die Auswahl
  Opus 5.5 · gründlich / Sonnet 5.5 · ausgewogen / Haiku 5.5 · günstig (`modellWaehlen`); ein Wechsel mitten im Gespräch beginnt ein
  neues. Ab Werk Opus 5.5 – ob ein günstigeres Modell die Vorgabe wird, entscheidet Klaus.
- **Benannte Grenzen:** ein Termin geht nicht in den verbundenen Kalender und trägt keine Erinnerung (im Stift nachtragen) · „Rückgängig“
  gilt, solange das Fenster offen ist · Vorschläge für Person, Absender, Vorgang gibt es nicht · die Maske hält auch erfundene Titel für
  Namen (Claude sieht dann ⟦NAME-n⟧; auf der Karte steht der echte Text) · nicht am Gerät, nicht gegen die echte Schnittstelle.

**✦-Fenster schwebend (Klaus 01.12.2026 in der Bausitzung: „zu einem Flying Widget … beiseite räumen, um etwas zu sehen“, „groß und klein
ziehen … Vollbild“, „so klein, dass man nur noch das Spracheingabefeld hat“ wie der kleine Copilot; im selben PR #274, in 2.28.89):**
- `app/fliegend.tsx`: `useVerschiebbar` (am Griff ziehen, Platz je Gerät gemerkt, Doppeltipp setzt zurück; nach rechts/unten bleiben
  72 px im Bild, nach links 240 px, weil rechts im Kopf die Knöpfe stehen), `useFensterGroesse` (Stufen **klein · normal · voll**, am
  Desktop in „normal“ an der Ecke ziehbar über CSS `resize`, Maß gemerkt; Höhe als `--ki-h` für das Gespräch), `KiKnopf` (der ✦-Knopf
  lässt sich versetzen, bleibt ganz im Bild; Ziehen öffnet nichts).
- `app/ki-auftrag-dialog.tsx`: das Fenster „Mit KI arbeiten“ hat **keinen dunklen Schleier mehr**, die Seite dahinter bleibt bedienbar;
  geschlossen wird nur mit ✕ (ein Tipp daneben schließt nicht). Kopf = Griff (`.ki-griff`), drei Knöpfe für die Stufen. Wird es an
  seinem Platz größer (klein → normal), kommt es von selbst ganz ins Bild (`einholen`).
- **Klein** (`klein` in `app/claude-chat.tsx`): nur Kopf, eine Zeile Stand (letzte Antwort, „Claude sieht nach …“ oder „n Vorschläge
  warten“) und die Eingabe mit Mikrofon. Braucht Claude ein Ja (Gesundheit, Grenze), klappt das Fenster von selbst auf. Im Kopierweg
  zeigt „klein“ nur den Kopf.
- **Links zur Schlüssel-Seite** (Klaus: „wie bei meinem Rezeptbuch … immer wichtig“): Anthropic `SCHLUESSEL_SEITE` in
  `lib/claudekern/schluessel.ts` (beim Eintragen und in den Einstellungen), Mistral im Pseudo-Fenster neben dem Schlüsselfeld.
- Probe UI `ki-fenster-fliegend` 11 (ziehen, Grenzen, gemerkter Platz, Vollbild, Maß, klein mit Frage/Vorschlag/Rückfrage, Knopf
  versetzen, Finger am Handy). Am Gerät ungeprüft. Gilt nur für dieses Fenster; die übrigen Dialoge der Akte sind unverändert.

**Gerätetest am Tablet, Eil-Korrektur 2.28.91 (Klaus 01.12.2026 abends, erster Lauf von „Direkt mit Claude“ mit echtem Schlüssel in
2.28.89/2.28.90; **veröffentlicht 01.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.91.json`, nicht erneut
auslösen; nächste 2.28.92**; Abschluss mit Startauftrag `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-12-01_CLAUDE-V1-K3-GERAETETEST-2.28.91.md`):**
- **Die Wahl „durch die Maske“ / „offen“ bleibt, bis man sie umstellt** – auch nach dem Abschicken, nach dem Schließen des Fensters und
  nach einem Neustart (`modusLesen`/`modusSchreiben` in `app/claude-speicher.ts`, je Gerät `familienakte-claude-modus-v1`; ab Werk Maske).
  Ersetzt Klaus' frühere Antwort „jeder Auftrag beginnt mit Maske“ (er am Gerät: „Blödsinn … die Auswahl muss auch offen bleiben“).
  Gesundheit bleibt je Auftrag nach Ja.
- **✦-Fenster und ✦-Knopf immer oben:** beide hängen jetzt direkt am `<body>` (Portal in `app/ki-auftrag-dialog.tsx`, `KiKnopf` in
  `app/fliegend.tsx`), Ebene 1050/1040 – über Vollbild-Rahmen (Postfach, Discovery: 90), „Ausfüllen“ (90), Vorschau (110) und den
  Dialogen (120/130); darunter bleiben nur Hinweisblasen, Pseudo-Vollbild und die Abmeldeseite. Vorher verdeckte das offene Postfach beide.
- **Der Schlüssel bleibt auf dem Gerät, auch nach einem Update:** in der Pro-App liegt er verschlüsselt im Speicher der App, mit einem
  Geheimnis dieses Geräts (`familienakte_claude_geraet_v1`, Paket `k: "geraet"`), nicht mehr hinter dem Pro-Tresor (Klaus: der Schlüssel war
  nach dem Update weg; „hier ist es gar nicht nötig“). Eine Ablage von 2.28.89/90 (Geheimnis der Profile) wird beim ersten Lesen umgezogen;
  ist der Tresor dafür gesperrt, steht „Tresor entsperren“ direkt am Hinweis (`proTresor.entsperren()`). Schutz = der eigene Speicher der
  App. Das Protokoll hängt weiter am Geheimnis der Profile. Basic und Demo: weiter nur bis zum Schließen.
- **„Claude rechnet“ groß:** drei drehende Punkte (34 px) mit laufender Zeit im Gespräch an der Stelle der kommenden Antwort (`Rechnet` in
  `app/claude-chat.tsx`, `.cl-rechnet`), im kleinen Fenster Punkte in der Stand-Zeile (Klaus: der kleine Text war nicht zu sehen).
- **Beträge unter 10 Cent mit drei Stellen** (`eurGenau`): jeder Auftrag stand aufgerundet mit „0,01 €“ da, die Tagessumme zählte die genauen
  Beträge – zwölf Aufträge und „heute: 0,04 €“ sahen falsch gerechnet aus. Gerechnet wurde richtig; die Grenzen zeigen weiter zwei Stellen.
- **Erster echter Lauf:** Klaus hat am 01.12. abends mit eigenem Schlüssel am Tablet gefragt (Opus 5.5 und Haiku 5.5, Maske und offen,
  Gesundheit gesperrt) – „Direkt mit Claude“ läuft gegen die echte Schnittstelle. Mail-Werkzeuge (2.28.90) am Gerät noch nicht bestätigt.
- Datenschutzseite: der Satz zu „offen“ und zum Ablageort des Schlüssels ist nachgezogen (Klaus' Blick offen).
- Proben: UI `claude-chat` 14 (Wahl bleibt), `ki-fenster-fliegend` 13 (2 neu: immer oben, gemessen gegen sechs Ebenen; „Claude rechnet“ groß), `claude-schluessel` 7
  (gesperrt lesbar, Umzug nach „Tresor entsperren“), dazu `claude-vorschlag`, `claude-post`, `claude-mail`, `ki-weg` grün.
- **Klaus' Sammlung für die Fassung danach (nicht gebaut; vollständig und in Reihenfolge im Abschlussbrief):** die Maske soll nur Angaben
  zu Personen verdecken, nicht Begriffe der App (Beleg: Bereichsname als ⟦NAME-1⟧) · Knopf „Profil“ neben Maske/offen und Liste „Wer ist
  wer?“ mit „darf Claude sehen“ · Verdecktes im Protokoll gelb · im Postfach Mails verschieben, sortieren, in die Akte geben als Vorschlag –
  **löschen nur auf ausdrückliche Anweisung und nur die genannten Mails** · Bilder per Einfügen oder Hineinziehen ins ✦-Fenster (gehen unverdeckt, mit
  Hinweis) · kurzer Weg vom ✦-Fenster zur Spracherkennung „Auf dem Gerät“ (Claudes Schnittstelle nimmt keine Sprache an; Google soll nicht
  anspringen) · Claude kennt, was gerade offen ist (Unterlage in der Vorschau, in „Ausfüllen“, in Workflow PDF, die offene Mail) und schlägt
  vor „in Workflow PDF öffnen“ / „in eine E-Mail legen“ und springt nach dem Tipp dorthin · der Datei-Organizer ist in der Familienakte nicht
  eingebaut (nur sein Sortier-Kern) · dasselbe Werkzeug als ein Co-Pilot in der Privaten Akte: Brief dort
  `docs/BRIEF_SITZUNG_2026-12-02_MIT-KI-ARBEITEN-COPILOT.md`.

**„Gibt es Post?“ (V1) und Mail (K3) im ✦-Fenster (Klaus 01.12.2026: „Danach bitte K3 und V1 bauen“; PR #276, Fassung **2.28.90** –
**veröffentlicht 01.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.90.json`, nicht erneut auslösen**):**
- **Kern** (`lib/claudekern/`): drei weitere lesende Werkzeuge – `post_nachsehen` (Eingang), `mail_suchen`, `mail_lesen` (Postfach) – und
  zwei weitere Vorschläge – `post_vorschlagen` (Eingang ablegen mit Bereich, Person, Frist – oder aussortieren) und `mail_vorschlagen`
  (Entwurf einer E-Mail). Die Liste ist fest: sechs lesende, fünf Vorschläge. **Es gibt kein Werkzeug, das sendet, ablegt oder löscht.**
  Post-Vorschläge haben eine eigene Grenze (20 je Auftrag, die anderen 5). Die App darf einen Vorschlag bei der Prüfung ergänzen
  (Empfänger einer Antwort), aber weder Nummer noch Art vertauschen.
- **Eingang** (`lib/claude-akte.ts` `postNachsehen`, `postVorschlagAufloesen`): gezeigt wird, was wartet (nicht Abgelegtes, nicht
  Aussortiertes), je Eingang P1 … mit Datei-Art, Mailkopf, vermutetem Bereich, vermuteter Frist (nur der Tag) und 300 Zeichen Auszug –
  durch Prüfliste und Maske des Kerns. Gesundheit und „besonders geschützt“: nur „gesperrt“, kein Vorschlag möglich. Dazu die Zahl der
  noch nicht abgeholten Übergaben im Pro-Tresor (`proEingangLesen`; ohne Tresor „nicht lesbar“, keine geratene Null). Bereich: einer
  der Akte oder der, den die App für diesen Eingang selbst vermutet; Person nur, wenn es sie gibt.
- **Bestätigen** (weiter die einzige Stelle: `bestaetigen()` in `app/claude-chat.tsx`): ablegen = `sammelAblegen` mit `KiAblage`
  (Quelle „Vorschlag von Claude, bestätigt“, kein Rückgängig – die Unterlage lässt sich aus der Akte nehmen); aussortieren = Stand
  „Nicht übernommen“ mit Rückgängig, nichts wird gelöscht. Bei zwei und mehr offenen Karten „Alle n Eingänge bestätigen“.
  Kurze Wege über der Eingabe: „Gibt es Post?“ (fragt gleich) und „E-Mail schreiben“ (füllt das Feld vor).
- **Mail** (`app/claude-mail.ts`, nur wo es das Postfach gibt = Android-App): die App holt aus dem Hauptfenster über `ProMail` die
  Kopfzeilen des Posteingangs jedes Kontos (höchstens 300 je Konto, Zeitraum in Tagen) und filtert Absender und Betreff
  (`mailTreffer`, M1 …); `mail_lesen` holt den Text über `indexText` (nichts gilt als gelesen). Gesundheit im Betreff: gesperrt, je
  Auftrag nach Ja frei. Ohne Postfach sagt das Werkzeug es.
- **Entwurf:** Karte „E-Mail“ (An, Betreff, Text; bei einer Antwort setzt die App den Absender der Mail ein). „Im Schreibfenster
  öffnen“ → Android: `PostfachRahmen` mit `entwurf`, die Brücke `public/apps/fa-pbmail-bruecke.js` (eigene Datei der Akte) öffnet
  „Verfassen“ und trägt die Felder ein (Nachricht `fa-pbmail-entwurf`); sonst `inMailAppOeffnen` (Mail-App des Geräts). **Gesendet wird
  nie von der Akte** – nur mit dem eigenen Tipp auf „Senden“ dort. `public/apps/pb-mail/` ist unverändert (Pin).
- **Maske** (`lib/maske.ts`): Rufnummer ohne Stichwort direkt vor dem Satzende („Rückruf 0170 1234567.“) wurde nicht verdeckt – gefunden
  an der Mail-Probe, behoben (Regel nur für 0…/+… mit mindestens neun Ziffern, nicht in IBAN). Die festen Beschriftungen der neuen
  Werkzeuge sind einzelne, klein geschriebene Wörter, weil die Maske Wortpaare in Großschreibung für Namen hält.
- Proben: `run-claudekern-tests` 103, `run-claude-akte-tests` 52, `run-maske-tests` (+1), UI `claude-post` 9, `claude-mail` 7 (ProMail
  gestellt), dazu `claude-chat` 14, `claude-vorschlag`, `claude-schluessel`, `ki-fenster-fliegend`, `postfach`, `ki-weg` grün.
  Gegenproben von Hand: Kern/Akte/Maske 28 von 28 rot, Oberfläche 5 von 5 rot.
- **Benannte Grenzen:** nie gegen die echte Schnittstelle, nie am Gerät, nie mit echtem Postfach · mit Maske sieht Claude Betreff und
  Absender oft nur als Platzhalter (Wortpaare), der Text bleibt lesbar; auf der Karte steht alles echt · gesucht wird nur im
  Posteingang, nur Absender und Betreff · der Auszug eines Eingangs geht durch die Prüfliste, nicht durch den Prüfkern der Datei ·
  Anhänge einer Mail liest Claude nicht · Entwurf ohne Anhänge, nur „An“ (kein Cc) · außerhalb von Android kürzt die Mail-App-Adresse
  den Text auf 1800 Zeichen · Übergaben im Pro-Tresor werden nur gezählt, nicht gezeigt · Datenschutzseite: die Zeile zu Claude nennt
  jetzt auch Eingang und Postfach (Klaus' Blick offen).

**Plan Claude-Zugang (Klaus 01.12.2026; K1, K2, K3 und V1 gebaut, siehe oben):** Claude arbeitet mit den Unterlagen über einen Chat in der Akte – ein Kern
(Werkzeuge, Schleuse, Maske, Protokoll; schreiben nur als Vorschlag), drei Türen (API-Schlüssel · Abo über den eigenen Server · Windows-Konnektor),
dazu ein Spiegelklon als Seite auf claude.ai, abgeglichen über „Paket per Teilen“ als Gerät „Claude“. Große Dateien: verschlüsseltes Lager als Release-Anhang in einem privaten Repo. Daten nie unverschlüsselt in ein Repo, Schlüssel nie in ein Repo. Kurze Wege für Mail über das ✦-Fenster (M1–M4). Entschieden: zuerst der API-Schlüssel; Vorschau `docs/vorschau/sternchen-fenster-claude.html` (Klaus 01.12.: „passt so“). Dazu (letzte Idee): Familienakte und Private Brain Pro bekommen die API-Variante, verbunden über das gemeinsame Postfach im Pro-Tresor („Gibt es Post?“), Brief an die Bausitzung aus „App ändern“. [Plan mit Stufen K0–K7, M1–M4, M3a, V1–V4, S0–S3, L1–L2 und Fragen F1–F10](docs/PLAN_2026-12-01_CLAUDE-ZUGANG.md); Abschluss der Plansitzung: `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-12-01_PLAN-CLAUDE-ZUGANG.md`; Abschluss der Bausitzung: `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-12-01_CLAUDE-V1-K3-GERAETETEST-2.28.91.md` (mit Startauftrag; der erste Teil liegt unter `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-12-01_DIREKT-MIT-CLAUDE-K1-K2.md`).

**Mail-Teil nachgezogen (01.12.2026, Gesamtplan der Privaten Akte 2.3/3.1; Fassung 2.28.88 – **veröffentlicht 01.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.88.json`, nicht erneut auslösen; nächste 2.28.89**):** `public/apps/pb-mail/` @ Private Brain Pro
`40ec8b0` (main nach PR #180 dort, 1.0.63): „Alle Postfächer“ statt „Alle Konten“ (auch in der Karte „E-Mail-Wege“), gelöschte Mails verlassen das Verzeichnis (Klaus: Verzeichnis
12 Monate bleibt), „KI beim Schreiben“ mit der Maske dieser Akte. `tools/pbmail-nachziehen.mjs` nimmt dafür `assets/maske/*.js` mit; mit dem Stand kommen
`MainActivity`/`ProSemanticPlugin`/`ModellAblageZugang` aus 1.0.62 (Ablage nur per Reflexion, hier aus). Proben UI `postfach` 5, `pro-verbund` 9, `email-wege`,
`run-mail-wege-tests`, `check:herkunft` grün; Gradle nur CI. **Offen:** nach einer Straße fehlt im verdeckten Text das Leerzeichen („⟦ADRESSE-1⟧in Kiel“,
gefunden in Private Brain Pro; Ursache vermutlich Modul 25, nicht `STRASSE_RE`).

**Nächste Sitzung (Klaus 28.11.2026): Eingang mit großer KI sortieren, pseudonymisiert** – Sortier-Kern und Maske sind hier, die Organizer-App nicht; es fehlt die Verbindung im Eingang (Hinweg über die Maske, Sortierplan zurück mit Rückweg-Prüfung, bestätigen). [Bauplan F0–F4](docs/BRIEF_SITZUNG_2026-11-29_KI-SORTIEREN-EINGANG.md).

**Codex ist raus (Klaus 28.11.2026):** keine Codex-Prüfungen, Codex-Kommentare an PRs nicht abwarten und nicht als Befund behandeln, auch der
Briefkasten `docs/fremdpruefung/` ruht. Ersetzt die beiden Codex-Regeln unter „Weitere feste Regeln“.

**Mit großer KI sortieren (28.11.2026, nicht ausgegeben, Fassung nicht erhöht):** Eingang › Auswahl › „Mit großer KI sortieren“
(`app/ki-sortieren-eingang.tsx`, `lib/ki-sortieren-eingang.ts`): Hinweg über die Maske (Firmen/Stellen lesbar), Klick zur KI oder Datei,
Plan zurück mit Rückweg-Prüfung, Vorschläge „große KI“ am Eingang, Bestätigen im Prüf-Fenster, Lehrfälle `fa-lehrfaelle` im App-Speicher.
Kern mit Pin: `lib/sortierkern/ki-sortieren.ts` (Datei-Organizer), `lib/pseudokern/` (PseudoDoc), beide über `tools/sortierkern-nachziehen.mjs`.
Pseudo-Fenster zeigt die Rückweg-Prüfung. Maske: Telefon am Satzende. Proben `run-ki-sortieren-eingang-tests` (11), UI `ki-sortieren-eingang`.
Kette und Offenes: Datei-Organizer `docs/BRIEF_SITZUNG_2026-11-29_KETTE-PSEUDO-KI-SORTIEREN.md`. Am Gerät ungeprüft.
**Alles übernehmen (28.11. abends, Fassung 2 des Kerns, nicht ausgegeben):** Plan nach Vorgang gruppiert mit Summen rein/raus (`nachVorgang`), „Alles übernehmen“ legt hoch/mittel direkt ab (`kiAblage` → `sammelAblegen(…, ki)`: Bereich, Notiz mit Art/Betrag, Fristen, Absender als Organisation – vorhandene gleichen Namens, sonst neu –, betrifft nur an vorhandene Personen), „niedrig“ bleibt Vorschlag (gelb „prüfen“); Vorgang (case) nur mit Haken „als Vorgang anlegen“. Proben `run-ki-sortieren-eingang-tests` 16, UI `ki-sortieren-eingang` 6 (Organisation/Vorgang im Register nur im Code, nicht in der UI-Probe gelesen).
**Ein Weg zur KI, Fassung 2.28.80 (28.11. nachts, nicht ausgegeben):** Kern nachgezogen (`rueckfragen`); Eingang-Fenster mit „KI fragt erst nach“ (ab Werk an, `fa-ki-rueckfragen`), „Was sieht die KI?“, „Wer ist wer?“ (Fragen lesbar), Auge an der Plan-Zeile. ✦ „Mit KI arbeiten“ (`app/ki-auftrag-dialog.tsx`) auf denselben Weg: `lib/ki-weg.ts` (Maske + Firmen lesbar, Sortier-Auftrag bei „Sortieren“, Rückweg-Prüfung), wofür Brief/E-Mail/Sortieren/Dokumentation/App, mehrere Dateien D01 …, Ergebnis zurück ins zuletzt benutzte Textfeld (`letztesFeld` in `health-portal.tsx`), sonst kopieren/Entwurf; gemerkte KI-Sitzungen entfallen. Proben `run-ki-sortieren-eingang-tests` 24, UI `ki-weg` (neu), `ki-sortieren-eingang`. Am Gerät ungeprüft.
**Übernommen = fertig (Klaus 29.11. nach dem Gerätetest im Datei-Organizer, nicht ausgegeben, Fassung nicht erhöht):** Kern nachgezogen (Datei-Organizer @ `ef65bb4`: Plan mit allen Kennungen, Quelle „ki“). Im Eingang-Fenster merkt sich die Akte, welche Kennungen einen Plan hatten; „Fehlende nachfordern (n)“ kopiert eine Nachfrage nur mit Kennungen, der Nachtrag kommt zu den Zeilen dazu (`fehlendeKennungen`, `nachforderText`, `planErgaenzen`). „Alles übernehmen“ legt **alles Angehakte** ab („niedrig“ bleibt ab Werk ohne Haken, angehakt = fertig); die Notiz heißt „Von KI eingeordnet: …“ ohne „Sicherheit“/FaWoGa. Sichtbare Herkunft „von KI“ (Prüf-Fenster, Eingangszeile, Quelle im Cockpit), gespeichert bleibt `QUELLE_GROSSE_KI`. Schon Übernommenes geht nicht noch einmal in den Auftrag. Organizer-Index „von dir“ (dort auch für KI-Übernahmen) gilt hier weiter als bestätigt. Proben `run-ki-sortieren-eingang-tests` 31, `run-organizer-uebernahme-tests` 8, UI `ki-sortieren-eingang` 7.

**Pseudo-Fenster auf dem einen Weg (29.11.2026, nicht ausgegeben, Fassung nicht erhöht):** unter „1 Zur KI“ Haken „KI fragt erst nach“ (gleicher
Merker `fa-ki-rueckfragen` wie Eingang und ✦), „Was sieht die KI?“ (genau der kopierte Auftrag) und „Wer ist wer?“ (nur auf dem Gerät). Mistral
(ein Schuss über die Schnittstelle) bekommt den Satz nicht. Mail-Versand braucht keinen eigenen KI-Schritt: ✦ schreibt ins zuletzt benutzte Textfeld.
UI `pseudo-knopf` 22 grün, Gegenprobe (Satz weg) 2 rot mit Namen. Am Gerät ungeprüft.

**Maske korrigiert (Klaus 29.11.2026, Gerätetest mit echten Unterlagen im Datei-Organizer; nicht ausgegeben, Fassung nicht erhöht):** `lib/maske.ts` verdeckt jetzt (1) jeden Teil eines mehrteiligen Namens überall, auch den Vornamen allein und vor einem früher gelernten Nachnamen (`namensTeile`, ohne Anrede-/Feld-/Firmenwörter und ohne „darf bleiben“), (2) Straßen aus der Texterkennung („M ä rchenweg14“: `ocrUmlauteZusammen`, tolerantes `STRASSE_RE`), (3) Kfz-Kennzeichen ⟦KENNZEICHEN-n⟧ (`kennzeichenFunde`: mit Feldwort auch „XY AB 1234 XY C 1932“, „XY SW3065“; ohne nur mit Trenner; nicht „SGB V 12“, „KW 12“, „DIN EN 1234“). Leck-Prüfung `leckSuchen` nur als Wort (auch gebeugt „Testfelds“; „Anna“ in „Annahme“ ist keins). Eingang „Mit großer KI sortieren“ wie Datei-Organizer #105: Sortier-Kern @ c65ca3b (abgeschnittene Antwort, `auftrag`-Nummer), was die Prüfung noch findet wird bis zu dreimal mit verdeckt (Firma mit dem Namen fällt aus „lesbar“), der Rest steht als Liste „Nicht an die KI gegangen“ mit Knopf „Diese Angaben auch verdecken und neu erstellen“. Proben `run-maske-tests` (+6), `run-ki-sortieren-eingang-tests` 37. Datei-Organizer und Private Akte ziehen nach.

**Sortierung aus dem Datei-Organizer einzeln hereingegeben (Klaus 30.11.2026, Bild 2.28.83; nicht ausgegeben, Fassung nicht erhöht):** eine
`organizer-index.json` (auch „organizer-index (1).json“, erkannt am Inhalt `format: datei-organizer-index`, `organizerIndexText`) über
Teilen, Dateiauswahl oder Ziehen ist nie ein Eingang: ihre Angaben gehen als Vorschlag an die mitgebrachten Dateien und an schon wartende
Eingänge ohne Vorschlag (`organizerSortierungAnwenden` in `queueCentralIntakeFiles`), allein ohne Treffer kurzer Hinweis
(`ORGANIZER_INDEX_ALLEIN`). Schon als Eingang gelandete Sortierungen werden beim Laden einmal angewendet und aus der Warteschlange genommen.
Proben `run-organizer-uebernahme-tests` 13, UI `organizer-uebernahme` (Gegenprobe ohne Erkennung 2 rot).
**Bestätigt = fertig und Pro-Tresor (Klaus 30.11.):** im Organizer „von dir“ bestätigte Kategorie ohne offenes Feld, nicht gesperrt →
`organizerFertig` (KiAblage, Quelle „Datei-Organizer“) am Eingang, ein Effekt legt nach dem Lesen über `sammelAblegen` ab; kommende Frist mit
Erinnerung 3 Tage vorher, abgelaufene nur als „Frist war“ in der Notiz; Unsicheres bleibt im Eingang. Pro-Tresor: Quelle `datei-organizer`
(Tresor-Paket Workflow PDF Pro @ 13911c8), Sortierung als eigene Übergabe → `app/pro-organizer.ts` (merken, quittieren, abgleichen, Reihenfolge egal).
Proben `run-organizer-uebernahme-tests` 13, UI `organizer-uebernahme` 7 (Gegenprobe ohne „fertig“ rot), `pro-organizer` 2.

**„App ändern“ – Vorschläge merken, bündeln, teilen (Klaus 30.11.2026, Vorschau `docs/vorschau/app-aendern-vorschlaege.html` „genau so“; nicht ausgegeben, Fassung nicht erhöht):**
✦ „Mit KI arbeiten“ › „App ändern“: „Als Vorschlag merken“ (Zeit, Seite; Feld wird leer), Liste mit Haken/Stift/Papierkorb im Speicher der App
(`fa-app-vorschlaege-v1`, nicht im Tresor), „Bündeln (n)“ → nummerierter Block (änderbar) → Teilen …/Kopieren/Als Datei/An KI; beim Hinausgeben
verdeckt die Maske Namen (nur verdecken, ohne Maske geht nichts hinaus), danach grau „geteilt am …“. `lib/app-vorschlaege.ts`, `app/app-vorschlaege.tsx`.
Proben `run-app-vorschlaege-tests` (Gegenprobe ohne Verdecken rot), UI `app-vorschlaege` 5. Am Gerät ungeprüft.

**Mail lesbar, keine Abdeckung (Klaus 30.11.2026 abends, nach dem Gerätetest 2.28.85; PR #263, nicht ausgegeben):** Links aus Mails öffnen den Browser
(`FamilyMailLinks.java` fängt `/_pb_mail_link/` ab – die Hülle ersetzt den WebViewClient von Private Brain Pro), „In die Akte“ holt die Mail über
`PBMailDevice.original`. Eingang: `.eml` = Mailkopf + lesbarer Text (`emailLesetext`, `emailAngaben` in `lib/central-intake.ts`), Prüf-Fenster und
Sammelablage nehmen Absender/Betreff/Datum aus dem Mailkopf, nicht aus dem Briefkopf-Leser. Mail-Ansicht in der Dokumentvorschau (`MailAnsicht` in
`app/file-viewer.tsx`: Kopf, Text, Anhänge) mit „Als PDF ablegen“ (PDF-Fassung neben der .eml, verknüpft „PDF-Fassung“). **Keine Abdeckung in der
App:** „Geschützter Eingang“, verdeckte Ausweisnummern und der Gesundheits-Sichtschutz (Klaus: „Gesundheitsschutz auch weg“) sind weg – `protectedFamilyLabel`/
`-Summary` geben den Text zurück, Cockpit (`buildSensitiveIds` leer), Bibliothek, Suche, Bestandsvorschau ohne Abdeckung. Bleibt: kein KI-Weg bei Gesundheit
(`isSensitiveHealthText` beim Ausfüllen, Kalender-Notizen nach draußen). Fassung **2.28.86, ausgegeben 30.11.** (Nachweis `docs/VEROEFFENTLICHUNG-2.28.86.json`, nicht erneut ausgeben). UI `mail-ansicht` (neu), `postfach`, `uebersichtlich`.

**Ausgegeben 30.11. als Fassung 2.28.85 (Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.85.json`, nicht erneut ausgeben; nächste 2.28.86):** „App ändern“ und E-Mail in der Akte (unten). **Nächste Sitzung:** `docs/BRIEF_SITZUNG_2026-12-01_NACH-2.28.85.md`; Rezeptbuch/Mixarium eigene Sitzung `docs/BRIEF_SITZUNG_2026-12-01_WHISPER-REZEPTBUCH-MIXARIUM.md`.

**E-Mail in der Akte (Klaus 30.11.2026, Ja 1–3: zuerst Android, Gmail bis zum eigenen Google-Zugang mit App-Passwort, nur gelesene Mails bleiben beim Anbieter; „das komplette E-Mail-Programm 1:1, mit allem drum und dran“; nicht ausgegeben, Fassung nicht erhöht):**
Das Postfach von Private Brain Pro (Konten, „Alle Konten“, Ordner, Liste, Lesen, Schreiben mit „Schreibhilfe“/KI und Maske, Anhänge, Prüfung,
Anordnung, „Nach Absender“, „Aufräumen“, Strichsymbole) läuft unverändert als schlanke Seite `public/apps/pb-mail/` (byte-gleich, Pin `HERKUNFT.json`,
nur über `node tools/pbmail-nachziehen.mjs --quelle ../Privat-Brain-Pro`, `--pruefen` in `check:herkunft`; `pb-stil.css` = die `<style>`-Blöcke seiner
Hauptseite wortgleich). Eigene Teile der Akte: `pb-mail/index.html`, `apps/fa-pbmail-bruecke.js` (Capacitor des Hauptfensters, kein Katalog,
„An Familienakte“ heißt „In die Akte“ und legt die .eml über Nachricht `fa-pbmail-eingang` in den Eingang), `apps/fa-pbmail-thema.css` (Vollbild,
Katalog/Import/„Exportiert“ aus), `app/postfach.tsx` (Vollbild-Rahmen), Wahl „E-Mail in der Akte“ in `app/email-wege-karte.tsx` (nur wo `ProMail` da ist).
Android: `MainActivity` erbt von der MainActivity aus Private Brain Pro (ProMail holt Gmail darüber), `registerPlugin` lässt von dort nur
`ProMailPlugin`/`ProLinksPlugin` zu (ProNetwork/ProDevice/ProSpeech heißen in beiden Apps gleich – die der Akte gelten), danach eigener Worker-Weg;
`FamilyModels.setOffline(context, …)` stellt den Internetschalter auch für die Mail. Gradle: android-mail/activation 1.6.8, play-services-auth 22.0.0.
Proben UI `postfach` 5 (Gegenprobe ohne Brücke rot), `email-wege`, `run-mail-wege-tests`. **Ungeprüft:** Gradle nur in der CI, alles am Gerät;
Gmail: OAuth-Client „Android“ für `de.familyprojekt.familienakte` (SHA-1 `DA:70:27:EC:…:58:51`) von Klaus am 30.11. angelegt – am Tablet bestätigt: Gmail, T-Online und info@family-projekt.de laufen.
Windows (Java-Engine von Private Brain Pro) noch nicht gebaut.

## Aktueller Stand (20.11.2026, Fassung 2.28.75 – übersichtlich)

- **2.28.75 Familienakte übersichtlich (Klaus 19.11., Freibrief; Brief im Repo Private-Akte
  `docs/BRIEF_SITZUNG_2026-11-20_FAMILIENAKTE-UEBERSICHTLICH.md`; Abschluss `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-11-20_UEBERSICHTLICH-2.28.75.md`):**
  Startseite aus einklappbaren Karten (`app/klapp-karte.tsx`, ab Werk zu, gemerkt `fa_klapp`), Lebensbereiche als kleine Knöpfe
  (`ChipRaster`), Cockpit als flaches Band, keine Systemprüfung und keine gelbe Sicherungs-Leiste auf der Startseite; Hinweis-Zeilen
  gehen nach 8 s von selbst. Kopf: „Neu“ und „Pseudo“ heraus, Tagebuch-Knopf heraus, Schrift/Discovery/Installieren/Abmelden in jeder
  Breite hinter „‹“. **Familie & Personen** = `app/personen-ansicht.tsx` (links Personen + „Familie gemeinsam“, rechts Steckbrief und
  „Alles zu …“ über `buildCockpitDossier`). **Steckbrief im Kern:** `lib/person-steckbrief.ts`, `updateLocalPersonSteckbrief`
  (Person-Daten `ausweise[]`, `eintraege[]`, zusätzlich; Fotos der Ausweise = Unterlage mit Verknüpfung „betrifft“). Suche: Person →
  „Alles zu …“ plus Verknüpftes; zusammengesetzte Wörter werden einmal zerlegt (`app/portal-suche.ts`). Netz (Mycel) nur noch im Fuß.
  Assistenz ohne Briefweg (steht am Briefumschlag). **Merken (Klaus 19.11.):** „Pseudo“ kommt später in den E-Mail-Bereich;
  Versionshistorie kommt später weg. Startseiten-Referenz-Hash in `lib/menu-optimization.ts` neu gesetzt. Am Gerät ungeprüft.

- **2.28.77 HTML-Dateien (Klaus 21.11., Bilder vom Tablet aus der Privaten Akte: „Erkannter Text“ war Code, Absender „doctype html>“, „Öffnen“
  und „Teilen“ boten nur „Speichern“; „Prüf bei der Familienakte, ob das dasselbe Problem ergibt“):** dasselbe hier – der Eingang las HTML roh
  (`extractDocumentIntakeTextHint`), die Vorschau zeigte Code, „Öffnen“ in der APK ging über `window.open`. Jetzt: `lib/sortierkern/htmltext.ts`
  byte-gleich aus dem Datei-Organizer (0.4.24, in `tools/sortierkern-nachziehen.mjs` aufgenommen) – Eingang und Vorschau (`app/file-viewer.tsx`)
  nehmen nur den lesbaren Text; „Öffnen“ in der Android-App gibt Dateien, die die App nicht selbst zeigt (HTML, Office …), an Androids „Öffnen mit“
  (`dateiOeffnenNativ` in `app/teilen.ts`, `teilenFertig` mit `oeffnen: true` in `FamilienakteSharePlugin.java`); PDF, Bilder, Text bleiben in der
  eigenen Vorschau. Schon abgelegte HTML-Dateien behalten ihren alten Auszug. Proben `run-document-intake-tests` (1 neu), UI `teilen-original` (2 neu).
  Fassung 2.28.77 (Klaus: „Pro-Variante draußen … APK, PWA“). Am Gerät ungeprüft.
  **Ausgegeben 21.11. als Android, Windows und PWA, Nachweis `docs/VEROEFFENTLICHUNG-2.28.77.json`, nicht erneut ausgeben.**

- **2.28.78 Diktat in Workflow PDF in der App (Klaus 24.11., Galaxy Z Fold 7 / Android 17: Mikrofon „nicht erkannt“; Klaus: „Ja, bitte
  ausgeben“; enthält auch die dichteren Ordnerbäume #230; **ausgegeben 24.11. als Android, Windows und PWA, Nachweis
  `docs/VEROEFFENTLICHUNG-2.28.78.json`, nicht erneut ausgeben**):** Die Akte selbst diktiert über Androids Sprachfenster (`native/familienakte-android.js`, kein Mikrofon-Recht – Absicht).
  Der Klon von Workflow PDF im Rahmen nahm aber die Spracherkennung der WebView, die es dort nicht gibt. Jetzt übernimmt die Brücke
  (`public/apps/fa-wfpdf-bruecke.js`, Punkt 0) das Sprachfenster der Akte, sobald die Marke `FamilienakteDiktat` oben steht; im Browser
  unverändert. UI `workflow-pdf-diktat` (5, Gegenprobe rot), `workflow-pdf` (4 Proben) grün. Am Gerät ungeprüft. Gegenstück Private Akte PR #95.

- **Baum-Schaubilder dichter (Klaus 21.11., Bild aus der Privaten Akte: „Abstand zwischen den Ästen viel zu groß … in allen Apps nachziehen“;
  nicht ausgegeben, Fassung nicht erhöht, kommt über Pages):** die Familienakte hat keinen Datei-Explorer, nur die Ordnerbäume der Hilfe
  (`.ordnerbaum` in `app/globals.css`: „Akten sichern“, Benutzerabnahme, Ablaufbilder). Abstand je Ast 2 statt 6 px, Liste 3 statt 6 px.
  Der Fehler der Akte (leerer Pfeil mit 22 px Innenabstand) gab es hier nicht. UI `hilfe-alle` 30, `aktensicherung` 20 grün.

- **2.28.76 Kalender je Person (Klaus 20.11., Vorschau `docs/vorschau/kalender-person-familie.html`, sein Ja: „so bauen, privat-Schalter passt“):**
  das Handy gehört einer Person (`app/handy-besitzer.ts`, je Gerät `familienakte-ich-v1`; Frage „Wem gehört dieses Handy?“ in „Mein
  Kalender“, Name im Titel antippbar). „Mein Kalender“ = „Kalender von …“: ihre Termine und solche ohne Person. Eintragen mit fest/vorläufig,
  „Für wen noch“, privat (geht nicht in den verbundenen Kalender) und Hinweis bei Überschneidung (selbe Person, selber Tag, unter 1 h).
  „Offene Fristen und Aufgaben“ = ganze Familie: Filter und Farbe je Person, Namen in der Zeile, private Termine der anderen nur „belegt“,
  Mitgemeinte antworten „passt“/„passt nicht“ (vorläufig → fest, wenn alle passt; passt nicht = durchgestrichen). Kern
  `lib/kalender-familie.ts` (Felder `fuer`, `von`, `vorlaeufig`, `privat`, `antworten` in den Daten des Termins), Speichern
  `createLocalScheduleBundle(… familie)`, `updateLocalScheduleFamilie`. Proben `run-kalender-familie-tests` (7), UI `kalender-person` (7).
  **Nicht gebaut:** Abgleich der Termine zwischen den Handys (nächster Schritt: über den vorhandenen Netz-/Cloud-Ordner-Abgleich, nur Termine,
  von selbst); Antworten/„vorläufig“ ändern im Stift; Privat-Schalter nachträglich. Am Gerät ungeprüft.
  **Ausgegeben 20.11. (Klaus' Wort) als Android, Windows und PWA, Nachweis `docs/VEROEFFENTLICHUNG-2.28.76.json`, nicht erneut ausgeben.**
  Abschlussbrief `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-11-20_KALENDER-JE-PERSON-2.28.76.md`; danach (⟳, Sitzungsende) `BRIEF_ABSCHLUSS_2026-11-20_PWA-AKTUALISIEREN.md`.

- **Knopf „Aktualisieren“ in der PWA (Klaus 20.11.: „da ich nicht immer Hard Reload machen kann“; nach 2.28.76, Fassung nicht erhöht,
  kommt über Pages):** ⟳ im Kopf nur in der Web-App (`PwaAktualisieren` in `app/update-fahne.tsx`), auch am Handy ohne „‹“; Tipp =
  `FamilienakteApp.aktualisieren()` (Service Worker holt die neue Fassung und lädt neu, sonst „Du verwendest die aktuelle Fassung …“).
  In Android/Windows nicht (dort Versionszeile und Fähnchen). Probe UI `pwa-aktualisieren` (5).

- **Fuß flach (Klaus 20.11., Bild vom Tablet: „der dicke blaue Balken nimmt Arbeitsfläche weg, so flach wie möglich“; nicht ausgegeben,
  Fassung nicht erhöht):** der Fuß ist eine Zeile (rund 40 statt 420 px), seitlich zu schieben: Name und Fassung, alle Links wie bisher
  (`.footer-directory button`, `[data-fuss-netz]`, Impressum), ohne Überschriften und ohne den Satz „Originalunterlagen bleiben verbindlich …“.
  Nur `app/globals.css`, eine Zeile in `app/health-portal.tsx`, Prüfung in `scripts/run-system-check.mjs` umgestellt. Proben `npm run build`,
  UI `datenschutz`, `rundgang`, `kopieren`, `neugestaltung-kopf`, `uebersichtlich`, `netz-mycel`, `zurueck-und-hinweise` grün. Am Gerät ungeprüft.

## Aktueller Stand (16.11.2026, nach 2.28.71)

- **Android-Update auf älteren Handys (Klaus 16.11.; PR #212 Entwurf, Fassung 2.28.73 vorbereitet, nicht übernommen, nicht ausgegeben;
  Brief `BRIEF_ABSCHLUSS_2026-11-16_ANDROID-UPDATE-2.28.73.md`):** Update über die Versionszeile endete auf Android 9/10 vermutlich immer
  mit `UPDATE_ZERTIFIKAT`, weil `getPackageArchiveInfo` dort für eine APK-Datei kein `signingInfo` liefert. `FamilienakteUpdatesPlugin.archiv()`
  holt das Zertifikat dann über `GET_SIGNATURES`. Klaus' Wort: in die nächste Fassung und ausgeben. Nicht am Gerät; ältere Installationen
  einmal von Hand über die App installieren; in den anderen Pro-Apps (Vorlage BookLedgerPro) nicht nachgezogen.

- **Fassung 2.28.71 ausgegeben (16.11.; #199, #200, #203; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.71.json`), nicht erneut
  ausgeben.** Enthält die drei folgenden Punkte (Übernahme aus dem Datei-Organizer, Vorsortierung aus Private Brain Pro mit Kern @ `e4205fa`,
  Discovery @ `b3517cc` mit Fernrohr im Kopf). **Erste Ausgabe mit Discovery im Paket: APK 20,4 → 82,0 MB, Windows 34,6 → 96,5 MB.**
  Abgestimmt mit der Sitzung Private Brain Pro über `BRIEF_ABGLEICH_2026-11-16_PRIVATE-BRAIN-PRO.md` (vor Übernahmen und Ausgaben dort lesen
  und eintragen). Geschenkbox Version 36 (Familienakte 2.28.71, Datei-Organizer 0.4.12, Organizer-Landkarte auf dem Stand).
  Offene Punkte der Übernahme (Unterordner, Frist als Vorgabe): Datei-Organizer `docs/BRIEF_SITZUNG_2026-11-16_OFFENE-PUNKTE-LANDKARTE.md`.

- **Übernahme aus dem Datei-Organizer (Klaus 16.11., Freibrief ohne Vorschau: „passt ins Design, keine Doppelung, an der passenden Stelle“;
  #203, in Fassung 2.28.71):** liegt im Eingangsordner die `organizer-index.json` des Datei-Organizers, reisen seine
  Angaben (Bereich, Art, Absender, Datum, Frist, Betrag, Archivnummer; „von dir bestätigt“/„noch unsicher“) als `UebergabeVorschlag` mit –
  dieselbe Karte „Vorschläge aus …“ im Prüf-Fenster wie bei anderen Apps, kein neuer Knopf. Der Index ist keine Unterlage (`scanDirectory`);
  was der Organizer als doppelt markiert hat, bleibt im Ordner, wenn das Gegenstück dort liegt; Gesperrtes kommt mit Warnung. Nur Dateien
  direkt im Ordner (Name + Größe), nichts wird ohne Tipp übernommen. Kern `lib/organizer-uebernahme.ts`, Anschluss `scanSelectedInbox` in
  `app/health-portal.tsx`. Proben `scripts/run-organizer-uebernahme-tests.mjs` (6), UI `organizer-uebernahme` (4). Landkarte: Kasten
  „Aus dem Datei-Organizer“. Nicht am Gerät; die Frist des Organizers steht nur im Hinweis, sie wird nicht als Frist angelegt.

- **Neue Kategorie aus dem Datei-Organizer (Klaus 16.11.; nicht ausgegeben, geht in 2.28.72):** eine im Organizer von Hand angelegte Kategorie
  (dort „+ Neue Kategorie erstellen …“, im Index „von dir“ oder „gelernt“) reist als Lebensbereich im Vorschlag mit, auch wenn die Akte sie
  nicht kennt; der Hinweis nennt „Neuer Bereich aus dem Organizer“. Sie entsteht erst mit „Vorschläge in das Formular übernehmen“ und dem
  Ablegen (eigener Lebensbereich wie von Hand eingetragen). Gleicher Name in anderer Schreibweise = vorhandener Bereich, kein zweiter.
  Vom Kern geratene unbekannte Bereiche bleiben draußen. Probe `run-organizer-uebernahme-tests` (7).

- **Vorsortierung aus Private Brain Pro (Klaus 16.11.; #199 aus der Sitzung Private Brain Pro, in Fassung 2.28.71; Gegenstück Private Brain Pro ab 1.0.53):**
  Private Brain Pro legt nach der Mail eine zweite Übergabe `familienakte-uebergabe.json` ins Fach `eingang-familienakte` (Einordnung aus
  dem Sortier-Kern). Sie wird **nie ein Dokument oder Eingang**: merken, quittieren, über Name + SHA-256 der Mail als Vorschlag zuordnen
  (`lib/pro-begleitdatei.ts`, `app/pro-begleit.ts`; Abzweig in `proEingangAufnehmen`; Prüfung nur `begleitdateiLesen`/`uebergabeVorschlaege`).
  Reihenfolge egal; geprüfte oder abgelegte Mails bleiben unverändert; ohne passende Mail entfällt sie nach 30 Tagen; unlesbare werden
  quittiert und nicht verwendet. Anzeige wie „Vorschläge der anderen App“, Quelle fest „Private Brain Pro“. Dieselbe Datei aus einer
  anderen App läuft wie bisher. Proben `run-uebergabe-vorschlaege-tests` (20), UI `pro-uebergabe`, `pro-verbund`. Nativ unverändert. Nicht am Gerät.

- **Discovery in der Hilfe (Klaus 15.11.: „Da wo der Sortierkern drin ist, Discovery nachziehen“; Zweig `claude/discovery-hilfe`, nicht ausgegeben,
  Fassung nicht erhöht):** Hilfe-Thema „Discovery“ direkt hinter „Pro-App-Verbund (Vorschau)“ (`app/discovery-hilfe.tsx`, Ordnung in
  `lib/hilfe-ordnung.ts`); „Discovery öffnen“ zeigt die Seite des Datei-Organizers („so lernte der Sortier-Kern“) im selben Vollbild-Rahmen
  wie die Verbund-Karte (Schließen, Esc, Android-Zurück; kein neues Fenster). Die Seite liegt byte-gleich unter `public/discovery/`
  (seit 16.11. 43 Dateien, rund 60 MB: Seite, three.js r128, Filme, Standbilder, 15 Tonspuren; Datei-Organizer @ `b3517cc` = Stand 0.4.12 (16.11.: Leiste des Intro-Videos antippbar, Übersicht behält das Baum-Bild, Knopf „Intro“, Start immer mit der Übersicht), mit neuer Kiosk-Szene, Film bei „Führung starten“, Untertiteln, Zugabe-Murmel; Pin `HERKUNFT.json`; **macht APK und Windows-Paket um rund 55 MB größer**; dazu das Fernrohr in der Kopfleiste, `DiscoveryKnopf`, bis 900 px hinter „‹“) – **nie von Hand
  ändern, nur `node tools/discovery-nachziehen.mjs [--quelle ../Datei-Organizer]`** (`--pruefen` vergleicht; auch in `check:herkunft`).
  Worker (`scripts/build-pwa.mjs`): Film und Tonspuren nicht im Installations-Vorrat, sie kommen beim Gebrauch hinein; Ausschnitte
  (Range) bedient der Worker aus dem Vorrat als 206. APK und Windows tragen alles im Paket. Probe UI `discovery`. Nicht am Gerät.

- **Fassung 2.28.70 ausgegeben (15.11.; #191/#192; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.70.json`), nicht erneut ausgeben. Sortier-Kern nachgezogen (Klaus' Ja):** Datei-Organizer @ `4ce27d2` (rekursive Verbesserung: gelernte Art,
  Absender- und Frist-Wahl; dort an zwei unabhängigen Welten gesichert besser als 0.4.4). `tools/sortierkern-nachziehen.mjs` kennt die neuen
  Dateien (`artmodell*.ts`, `absenderwahl*.ts`, `fristwahl*.ts`). Hier gemessen an Welt 4 (Datei-Organizer `pruefstapel-stadt-4`):
  Bereich 79,0 → 82,5 %, Absender 63,5 → 65,0 %. Paket +≈0,6 MB (Art-Modell als Daten).

- **Fassung 2.28.69 ausgegeben (14.11. abends; #186; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.69.json`;
  Brief `BRIEF_ABSCHLUSS_2026-11-14_PSEUDO-RESTARBEITEN.md`), nicht erneut ausgeben. Enthält Stufe C, das Pseudo-Fenster nach PseudoDoc und:** Zuordnung je Auftrag verschlüsselt (`lib/pseudo-auftraege.ts`, `app/pseudo-auftrag-speicher.ts`;
  Schlüssel aus dem Profil, 90 Tage, „✓ erledigt“), „An KI“ (`anKi()`) an Bibliothekszeile, Auswahl-Leisten und Eingang, Briefweg der
  Assistenz nur noch Einstieg ins Fenster (Mistral mit eigenem Schlüssel jetzt im Fenster, einziger Netzweg `app/mistral-senden.ts`;
  Beträge/Daten bleiben jetzt lesbar), PDF-Seitenbild mit Kästen (`app/pseudo-pdf-seite.tsx`, `lib/pdf-kaesten.ts`), ZIP
  (`lib/zip-schreiben.ts`) und Austauschordner, Kontraste der KI-Knöpfe kräftiger (Klaus 14.11.). Vorschau
  `docs/vorschau/pseudo-auftraege-2.28.69.html`. Proben `run-pseudo-auftraege-tests`, UI `pseudo-auftraege`, `rueckmeldung-d` umgestellt.

- **Stufe C (14.11., ausgegeben mit 2.28.69, Brief `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-11-14_MASKE-PROFILE-STUFE-C.md`): Profile für die Maske.**
  Fach `profile` im Tresor-Paket (Quelle Workflow PDF Pro #77, `Profile.java`, Ordner „Maske-Profile“, gemeinsam: je App eine Datei, alle
  lesen, nichts gelöscht), nativ `profilLesen`/`profilSchreiben`. Kern `lib/maske-profil.ts` (verknüpft mit der Akte, Schreibweisen,
  Nummern nur HMAC, feste Platzhalter ⟦ICH-1⟧/⟦FAMILIE-n⟧/⟦KONTAKT-n⟧/⟦STELLE-n⟧, Übernehmen, Korrigieren), Speicher
  `app/maske-profil-speicher.ts` (Tresor offen → Fach; gesperrt → nichts; Pro ohne Tresor → App-Speicher; Basic → nichts), Profilseite
  `app/maske-profile.tsx` im Sicherheitscenter, Pseudo-Fenster merkt Korrekturen ins Profil. Vorschau `docs/vorschau/maske-profile-stufe-c.html`.
  Proben `run-maske-profil-tests`, UI `maske-profile`. Nicht am Gerät.
- **Pseudo-Fenster nach dem Muster PseudoDoc (14.11., #184, ausgegeben mit 2.28.69; Vorschau `docs/vorschau/pseudo-ansicht-kompakt.html`):**
  Klaus: einfach, Handy zuerst, kleine Knöpfe, eine Zeile je Datei, Ansicht im Dokument, **ein** KI-Knopf mit Wahl (blass mit Verlauf, gute
  Kontraste), alle Erklärungen hinter „?“. `app/pseudo-knopf.tsx`: Kopf mit dem PseudoDoc-Zeichen (`public/pseudo/pseudodoc.svg`, byte-gleich,
  Pin `native/HERKUNFT.json`), „1 Zur KI · 2 Zurück“, Zeile D01 … mit ⚑/👁/✎/mit/🗑, Ansicht (KI sieht/Original, markieren = verdecken,
  antippen = darf bleiben, ⚑ springt), Bild abdecken (schwarz, ohne Metadaten), „Alle zu einer Datei“, Dateinamen nur D01 ….
  **Briefumschlag** im Kopf (`BriefKnopf`): „Brief mit KI schreiben“ öffnet das Fenster mit Antwortbrief und Textfeld. PseudoDoc
  (Repo `PseudoDoc`, https://lausiklauskn-png.github.io/PseudoDoc/) ist das Muster; Bedienung dort und hier gleich halten.

- **Fassung 2.28.68 ausgegeben (14.11.; #181; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.68.json`), nicht erneut ausgeben.
  Knopf „Pseudo“ im Kopf (Klaus 14.11.: grün „an“, rot „aus“; am Handy liegt „Neu“ dafür hinter „‹“):** an = Fenster
  „Pseudonymisieren“ (`app/pseudo-knopf.tsx`): Dateien (Text, PDF, Foto/Scan mit OCR, `.eml` mit Anhängen) oder Text → Fassung mit Marke
  `⟦PSEUDONYMISIERT v1⟧`, Kopieren, Textdatei, Zurückführen. Maske `lib/maske.ts` = Schicht über Modul 25 (das byte-gleich bleibt):
  Steuer-ID, KVNR, RV-Nr., Ausweis mit Prüfziffer, USt-IdNr., Geburtsdatum, ICD mit Gruppe; Daten, Beträge, Firmen, Organisationen der
  Akte bleiben; kein Netzweg (Probe `run-maske-tests`). Basic speichert keine Profile. **Plan** `docs/PLAN_PSEUDONYMISIEREN.md` (Marktanalyse,
  Stufen B–H, Entscheidungen P1–P15 mit Klaus' Freibrief 14.11.), Vorschau `docs/vorschau/pseudonymisieren-plan.html`. **Bauplan Modul 25
  Gen. 3** liegt in Sage (`docs/components/25_pseudonym-gen3-bauplan.md`, Sage #1165) – Ausgangslage für alle weiteren Verbesserungen;
  `lib/maske.ts` wird durch Gen. 3 mit Pin ersetzt, sobald Sage sie gebaut hat. Brief `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-11-14_PSEUDO-2.28.68.md`.
  Offen: Austauschordner, Bezugsdokumente, „Alles pseudonymisieren“, Bilder schwärzen, danach Pro-Apps.

- **Fassung 2.28.67 ausgegeben (13.11.; #176; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.67.json`), nicht erneut ausgeben.**
  Absender kommt im Eingang aus dem Sortier-Kern (`mitKernAbsender`, nur bei gelesenem Text), Titel weiter nur aus dem Briefkopf-Baustein
  (`briefTitel(kopfRoh)`; der erste Versuch „Brief von …“ aus dem Kern-Absender ersetzte bei Nicht-Briefen den Dateinamen, CI rot, behoben).
  Nachweis mit drei Einordnern (Datei-Organizer `docs/PRUEFSTAPEL-FAMILIE-K3-REGELN.md`): Absender 45 → 97 % (gesichert), Bereich 77 → 83 %
  (p = 0,06, nur Richtung). Brief `BRIEF_ABSCHLUSS_2026-11-13_AUSGABE-2.28.67.md`. Offen: Übernahme aus dem Datei-Organizer (Blöcke kommen
  dazu, nichts überschreiben; Doppelte anzeigen, bei gleichem Fingerabdruck zusammenführen; erst Vorschau).

- **Fassung 2.28.66 ausgegeben (13.11.; #174; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.66.json`), nicht erneut ausgeben.
  Sortier-Kern eingebaut (Klaus 13.11.):** Der Kern des Datei-Organizers liegt
  byte-gleich unter `lib/sortierkern/` (Pin `HERKUNFT.json`, nur über `node tools/sortierkern-nachziehen.mjs`, geprüft von
  `check:herkunft`; **nie von Hand ändern**). Anschluss `lib/sortier-vorschlag.ts`: ab 200 Zeichen gelesenem Text entscheidet der Kern
  den Bereich (`buildDocumentIntakePlan`) und liest die Frist (`erkenneFristen`); ohne Text alles wie bisher. **Ersetzt „Dateiname
  zuerst“ (31.10./01.11.) für Stücke mit Text.** Nachweis an sechs fremden Stapeln (Datei-Organizer
  `docs/PRUEFSTAPEL-VERMIETERIN-REGELN.md`, „Einbau in die Familienakte“): Bereich 38–57 % → 77–87 %, Frist 51 % → 86 %.
  Offen: Absender/Titel aus dem Kern, Zweitfach, eigene Muster des Nutzers (erst Vorschau), Gerätetest.

- **Plan Bilder** `docs/PLAN_2026-11-12_BILDER.md` (Klaus 12.11.; Brief `BRIEF_ABSCHLUSS_2026-11-12_PLAN-BILDER.md`): Fotos als eigene Art mit
  Metadaten (Aufnahme, Gerät, Einstellungen, Ort), Nacharbeit im Hintergrund (erst ablegen, dann OCR/Prüfung), Kennzeichen →
  Fahrzeug, Barcodes mit Prüfung nur bei Code-Fund, Teilen ohne Ort. Nichts gebaut; Fragen F1–F8 an Klaus offen, dann Vorschau.
- **Plan Datei-Organizer** (Arbeitsname war Sortiersieb) `docs/PLAN_2026-11-12_DATEI-ORGANIZER.md` (Verweis; Plan im Repo Datei-Organizer, `docs/PLAN.md`) (Klaus 12.11.): Prüf- und Sortierwerkzeug neben Auslieferungs- und Sende-Prüfer;
  Eingangsordner, dann Klick für Klick feiner (Art → Kopf → Kategorie/Nummern → Absender → Inhalt), nur Teile lesen, schnelle
  Modelle statt Sprachmodell, lernt aus Korrekturen, Verlauf mit Rückgängig. Klaus 12.11.: eigene App, alles in einem Ordner mit selbstsortierendem Baum (Sichten), Ordner wird in die Familienakte nur übernommen und dort automatisch zugeordnet. Lehrer = Claude Haiku 5.5 über Server oder freigegebenen Ordner, nie über das Repo. **Fassung 0.1.0 dort gebaut** (12.11., PR #1 Entwurf: Kern, Oberfläche im Familienakte-Design, 101 erfundene Testdateien, Archivnummern erst wenn nichts mehr zu prüfen ist); Index-Übernahme hier noch nicht gebaut. S11 entschieden: Weg A über den Hetzner-Server (KimHub `schicht/api.mjs`) mit Schlüssel und Pseudonymisierung; S3–S6 entschieden wie vorgeschlagen; S8 offen, Repo `Datei-Organizer` angelegt, Plan, Regeln und Vorschau (Stufe A) dort auf Zweig claude/familienakte-bildintegration-il59yw; Zweck: Vorarbeit für andere Programme und KI (Steckbrief, Text, Abschnitte für Vektoren).
- **Fassung 2.28.65** (#171 mit #170; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.65.json`; Brief
  `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-11-12_CLOUD-ORDNER-2.28.65.md`): **Sicherung an einem zweiten Ort** (`app/zweiter-ort*.ts(x)`, `lib/zweiter-ort.ts`;
  selbsttätig bei Änderung höchstens einmal am Tag, verschlüsselt/lesbar, dort 1, auf dem Gerät 2 im App-Ordner `sicherungen`; erst
  schreiben und `sicherungNachpruefen`, dann alte eigene entfernen – nur mit Kennungsdatei `Zweiter_Ort.json`; nativ nur über
  `sicherungEntfernen`, Android/Windows/Rust, JUnit `SicherungEntfernenTest`), **„Synchron halten“** (Festplatte im selben Ordner mit
  demselben Kopf, `laufwerkVorbereiten(…, kopfVorhanden)`), **Cloud-Ordner hereinholen** (`app/cloud-ordner*.ts(x)`, `lib/cloud-ordner.ts`;
  Kopie statt Verweis, Herkunft, neue Fassung, Trennen, Pakete vom Handy → `familienakte:paket-datei`), **E-Mail-Wege** (Kasten in der
  Eingangszentrale `app/email-wege-karte.tsx`; Private Brain Pro holt die Familienakte von selbst aus `eingang-familienakte`; Mail-App
  mit Anlagen `FamilienakteShare.mailOeffnen`; Microsoft-Postfach mit derselben Anmeldung wie der Kalender plus `Mail.Read`/`Mail.Send`;
  Versand in der Korrespondenz `app/mail-versand.tsx`; eigenes Mail-Programm nur vorbereitet). Altes „OneDrive verbinden“ unverändert.
  **Proben-Hinweis:** Test-Chromium stürzt bei `queryPermission` an einem aus IndexedDB geholten OPFS-Ordner ab – die App hält den
  gewählten Ordner darum zusätzlich für die Sitzung.
- **Fassung 2.28.61** (#164; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.61.json`): **Meine Geräte**
  (`app/meine-geraete.tsx`: dieses Gerät per Knopf Handy/Tablet/PC/Laptop benennen, andere erscheinen von selbst), Paket an ein neues
  Gerät ohne Namensfeld, alte Einzelübergabe nur bei gespeicherten Übergaben (Proben-Schalter `familienakte-alte-einzeluebergabe`),
  **Dateiort** an jeder Unterlage (`app/datei-ort.tsx`, `lib/datei-ort.ts`, Windows `fa_ordner_zeigen`), Erklärungen hinter dem „?“.
- **Fassung 2.28.60** (#161; Nachweis `docs/VEROEFFENTLICHUNG-2.28.60.json`): **Bsp.-Akten** in der Hilfe unter „Demo“ (rotes Dreieck
  `app/bsp-ecke.tsx`, nie in den Pro-Tresor, Vollsicherung ohne sie, sobald eigene Einträge da sind). Hinweisblase schließt beim Sprung.
- **Fassung 2.28.64** (#165; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.64.json`; 2.28.62 und 2.28.63 nie ausgegeben und darin aufgegangen): Schriftgröße „A··A“ im Kopf (`app/schrift-knopf.tsx` auf `public/native/pro-bedienung.js`, byte-gleich aus Private Brain Pro), Textdurchsicht A–E, Rechtstexte (`public/datenschutz.html`), Systemprüfung (Stand der Fassung), Sicherheitsseite kürzer, Startfläche ohne Logo, rote Kästen der Landkarte (Klaus Ja 1–3: gesperrter
  Pro-Tresor gelb „Entsperren“, Akte nur im App-Speicher gelb „Tresor einrichten“/„Ordner wählen“, „Demo verlassen“ am Demo-Kasten),
  Knopf wieder „+ Bsp.-Akten“/„− Bsp.-Akten“ (Klaus: „Bsp.“ allein ist nicht zu erraten). Ausgegeben 11.11.; Geschenkbox Version 20. Nächster Bau: 2.28.65 nach dem Startbrief Cloud-Ordner.

- **Fassung 2.28.59** (#163; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.59.json`): **Android-Ordner** – Capacitors
  `PluginCall.getLong` nimmt nur `Long`, kleine Zahlen kommen als `Integer` → Ersatzwert. `FamilienakteOrdnerPlugin` las so
  offset/laenge/size; jedes Schreiben/Lesen über die Ordnerwahl (Vollsicherung, gemeinsame Festplatte, Eingangsordner) scheiterte
  am Gerät („Größe -1 statt 0“). Jetzt `zahl()`; JUnit `OrdnerZahlTest`. Die UI-Proben stellen die Hülle in JS nach und sahen das nie.
  **Neue Java-Plugins: nie `call.getLong` für kleine Zahlen.** Am Tablet bestätigt (11.11.): Pro-Tresor auf SD-Karte eingerichtet
  (`SD/USB (3039-3234)/Family_Projekt_de`), neue Originale verschlüsselt im Tresor.
- **Fassung 2.28.58** (#160; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.58.json`), aus dem Gerätetest 11.11.:
  verschlüsselte Vollsicherung auf SD-Karte brach ab („kam beim Zurücklesen nicht unverändert an“, Ordner leer). `FamilienakteOrdnerPlugin`
  prüft jetzt Länge und SHA-256 selbst (`pruefenMitGeduld`, bis zu vier Versuche) statt `COLUMN_SIZE`; Fehler tragen einen Grund
  („Größe … statt …“), `app/nativer-ordner.ts` zeigt ihn. Probe `scripts/run-ordner-fehler-tests.mjs`. Am Tablet ungeprüft.
- **Cloud-Ordner:** entschieden (Klaus 11.11.), Bau in 2.28.65 nach `BRIEF_SITZUNG_2026-11-11_CLOUD-ORDNER-2.28.65.md`; Jens' Antwort nicht mehr nötig (alles als Wahl in der App).
- **Fassung 2.28.57** (#158; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.57.json`): **Tooltips** (Klaus 10.11.:
  „einfach nur Tooltips“): Maus/Stift über einem Knopf zeigt nach 0,5 s eine eigene Blase (`app/kurzhinweise.ts`), auch in der
  Android-WebView (zeigt `title` nie – Ursache des Befunds); kein langer Druck mehr, Finger-Tipp löst sofort aus; nur wo der Hinweis
  mehr sagt als die Beschriftung. Haken „Tooltips an Knöpfen anzeigen“ mit „?“ (ein-/ausschaltbar). **Landkarte**: Zahl in jedem
  Legenden-Kästchen, keine Trefferliste; eigene Datei `docs/landkarte/Familienakte-Landkarte.html` (`node tools/landkarte-datei.mjs`,
  Einstieg `app/landkarte-allein.tsx`), in der Geschenkbox als `familienakte-landkarte.html` neben `pro-verbund.html` (beim
  Neuveröffentlichen mitgeben; `tools/geschenkbox-datei.mjs` nimmt beide). „Nur Neues prüfen“ statt „Inkrementell“; „Neu“ › E-Mail
  öffnet die E-Mail-Karte (Probe `neu-knopf-ziele`). Vorschau `docs/vorschau/kurzhinweise-2.28.57.html`.
- **Cloud-Ordner:** gebaut in 2.28.65 (siehe oben). Offen bei Klaus: altes „OneDrive verbinden“ wegfallen lassen oder „Akte liegt in
  OneDrive (alt)“ nennen; Rechte `Mail.Read`/`Mail.Send` in Entra – Plan mit Anleitung `docs/PLAN_2026-11-12_MICROSOFT-MAIL-ENTRA.md` (Termin bei Jens).
- **Fassung 2.28.56** (#155; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.56.json`; Brief
  `BRIEF_ABSCHLUSS_2026-11-10_NUR-LAUFWERK-2.28.56.md`): **Tresor einrichten – nur Laufwerk wählen** (Ordnerwahl öffnet am gemerkten Tresor
  oder oben auf dem Gerätespeicher, `EXTRA_INITIAL_URI`; kein Namensfenster, „Family-Projekt“, bei Belegung „Family-Projekt 2…9“; nur
  `FamilienakteTresorPlugin.java`). Alle Pro-Apps finden den Tresor am Inhalt (`tresorordner.json`), nicht am Namen. **Adresse
  `?ansicht=landkarte`** öffnet die Landkarte der App direkt (Merker in `sessionStorage` übersteht das Neuladen beim ersten Besuch); die
  Geschenkbox nutzt sie. Geschenkbox mit Knopf „Als eine Datei speichern“ (Download-Freigabe). Seit 14.11.: zusätzlich die HTML-Datei direkt im Chat (siehe feste Regeln).
- **Fassung 2.28.55** (#153; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.55.json`; Brief
  `BRIEF_ABSCHLUSS_2026-11-10_GERAETETEST-2.28.53.md`): **Meldungen klarer** – info heißt „Hinweis“, Zwischenstände (`laeuft: true`)
  weichen der nächsten Meldung (`lib/ui-activity.ts`); Ordnerfehler übersetzt (`app/nativer-ordner.ts` `uebersetzt`/`ordnerFehlerText`).
  **Pro-Tresor-Karte kürzer** (Vorschau `docs/vorschau/tresor-karte-kurz-2.28.55.html`, Klaus Ja 1–5): Zustand und Ort in einer Zeile,
  „✓ Tresor eingerichtet“, Abbruch als ruhiger Hinweis, Kennung und Seltenes hinter „Mehr“ (`data-pro-tresor-mehr`). Punkt 5 (übrige
  Karten der Sicherheitsseite) offen. **Geschenkbox als eine Datei**: `node tools/geschenkbox-datei.mjs` →
  `docs/geschenk/Geschenkbox-Pro-Apps.html` (Verbund-Karte als eigene Seite im iframe, byte-gleich).
- **Fassung 2.28.54** (#151; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.54.json`; Brief
  `BRIEF_ABSCHLUSS_2026-11-10_GERAETETEST-2.28.53.md`): **Landkarte der App** – Fäden sitzen wieder an ihren Kästen (Chip-Lage relativ
  zur Gruppe statt zu `.lk-chips`, Neurechnen bei jeder Größenänderung), **Legende als Knöpfe** (`KartenLegende fuer=…`, Ereignis
  `fa-landkarte-filter`; Tipp hebt alle Kästen/Wege einer Art hervor). Probe `app-landkarte` (Fäden oben/unten, Legende).
- **Fassung 2.28.53** (#150; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.53.json`; Brief
  `BRIEF_ABSCHLUSS_2026-11-10_GERAETETEST-2.28.53.md`), aus Klaus' Gerätetest 10.11.: **Zuordnung prüfen** folgt der eigenen Wahl
  (Kartenfarbe, Titel, Marke „bestätigt/von dir angepasst/bitte prüfen“), Haken **„Zuordnung stimmt“** übernimmt alle Vorschläge,
  ohne Vorgänge Hinweis statt leerer Liste (`app/health-portal.tsx`, Probe `zuordnung-pruefen`). **Papierkorb** für Erinnerungen,
  Aufgaben, Fristen und Notizen mit Zurückholen (`app/local-vault.ts` `index.papierkorb`, `app/papierkorb-karte.tsx`; höchstens 200).
  **Glocke „Probe hören“** nutzt in der APK den Android-Kanal mit dem gewählten Ton (`FamilienakteGlockePlugin.probe`).
  Geschenkbox `docs/geschenk/geschenkbox-pro.html` mit Abschnitt „Landkarten“ (Artefakt XeUMGuSZ49FzsJYjwQznM7; die Verbund-Karte liegt dort
  als eigene Datei `pro-verbund.html`, damit Android sie nicht in der installierten Familienakte öffnet – beim Neuveröffentlichen mitgeben).
- **Fassung 2.28.52** (#148 mit #147; Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.52.json`; Brief
  `BRIEF_ABSCHLUSS_2026-11-10_VERBUND-OHNE-ORANGE.md`): **Tresor-Leser** in „Wo liegt was?“ (`app/tresor-leser-knopf.tsx`, Datei
  byte-gleich aus Workflow PDF Pro unter `public/tresor-leser/`, Pin im `check:herkunft`; Probe `tresor-leser`), **Update-Fähnchen ohne
  Tipp** (`stillPruefenEinrichten`, Probe `update-fahne-auto`), **Pro-Verbund-Karte ohne Orange** (BookLedgerPro a705ed5). Zugleich
  ausgegeben mit derselben Karte: BookLedgerPro 0.1.14, Private Brain Pro 1.0.48, Workflow PDF Pro 1.0.16. Nächster Brief:
  `BRIEF_SITZUNG_2026-11-10_VERBUND-GEPLANTE-PUNKTE.md` (graue/rote Wege der Karte).
- **Fassung 2.28.51** (#144, Android, Windows, PWA; Nachweis `docs/VEROEFFENTLICHUNG-2.28.51.json`; Brief
  `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-11-09_AUSGABE-2.28.51.md`): Gerätetest Galaxy S21 – Tresor einrichten in einem eigenen Ordner im Gerätespeicher
  (Ordner mit Fachnamen wie „Familienakte“ direkt im Gerät, ohne Tresorspuren, gilt als Speicher; darin entsteht „Family-Projekt“;
  SD/USB und tiefere Ordner weiter abgewiesen; `ProTresorAdapter`, `Hauptordner.java` unverändert), Meldung unter dem Zustand,
  „Wo liegt was?“ hinter dem „?“. **Hilfekarten live** (`lib/live-zustand.ts`, `app/live-zustand.ts`; Vorschau
  `docs/vorschau/live-zustand-2.28.50.html`): Fläche = Gerätezustand (grün/rot/gelb/grau), Rahmen = Baustand (blau fertig, lila
  gestrichelt im Bau, grau gestrichelt geplant), „neu“ als blauer Punkt, „Beheben ›“, Demo-Band; Zugänge über „Neu“ › „Landkarte
  öffnen“ und Symbol „Akten sichern“. Proben `live-karten`, `scripts/run-live-zustand-tests.mjs`.
- **Fassung 2.28.50** (#145, ausgegeben ohne eigenen Nachweis): Kurzfassung je Dokument im Pro-Tresor (`lib/tresor-kurzfassung.ts`),
  E-Mail-Anlagen beliebig tief, im eigenen Netz antworten (ab Werk aus). Windows-Datei 2.28.50 kam nicht auf family-projekt.de
  (Server-Job nie angelegt), mit 2.28.51 überholt.
- **Pro-App-Verbund (Vorschau)** (#146): Hilfe-Thema mit der Karte `public/pro-verbund/pro-verbund.html`, byte-gleich aus
  BookLedgerPro (Pin `pro-verbund.herkunft.json`, Commit a705ed5; `check:herkunft`). **Karte nie hier ändern, nur in BookLedgerPro pflegen.**

- **Plan Rückmeldung** `docs/PLAN_2026-11-09_GERAETETEST-RUECKMELDUNG.md` (Klaus 09.11., Bilder vom Handy mit 2.28.37): **A–D gebaut**
  (#142, Fassung **2.28.49**; Brief `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-11-09_RUECKMELDUNG-A-D.md`; Vorschau C/D `docs/vorschau/tagebuch-assistenz-2.28.49.html`,
  alle sieben Fragen Ja). A: Cockpit öffnet Bearbeitbares als Fenster (`StammBearbeitenFenster` in `app/familie-anlegen.tsx`,
  `TerminBearbeiten` mit „Ganze Akte ansehen ›“), Startkopf deckend. B als Bausteine: `InfoZeile`, `SuchFeld`, `HinweisText`
  (`lib/hinweis-text.ts`, jedes „?“) in `app/ui-controls.tsx`, Schlagwort-CSS, `FlachText ganz`, `quelleAnzeige`. C: Kopf
  „Erinnerung“ + „Buch“, ein Erfassungsblock mit Stimmung (`STIMMUNGEN`, `lib/family-memory.ts`) und Person, „Aus deinem Tagebuch“
  beim Termin; „Memory“ nicht mehr sichtbar (gespeicherte Quelle „Tagebuch & Erinnerungsprotokoll“ bleibt). D: Assistenz mit drei Wegen,
  Briefweg verdeckt (`app/brief-antwort.tsx`, `lib/brief-antwort.ts` auf `lib/ki-auftrag.ts`/Modul 25; Mistral EU, Direktlink),
  PDF `lib/text-pdf.ts`. Nachträge: gesprochenes Datum bei der Erinnerung (`erinnerungAusText`); „Ausloggen“ schließt die App
  (`app/anmelde-knopf.tsx`, Android `FamilienakteAppPlugin`, Windows-Recht `core:window:allow-close`, im Browser Abmeldeseite).
  **Ausgegeben** als APK, Windows und PWA (Nachweis `docs/VEROEFFENTLICHUNG-2.28.49.json`). **E (Gerätetest 2.28.48) offen.**
- **Plan Abgleich** `docs/PLAN_2026-11-08_ABGLEICH.md` (Klaus 08.11., **Freibrief**: ohne Rückfrage umsetzen, Fragen selbst nach
  Logik und Benutzerfreundlichkeit entscheiden). **Alle Stufen A–I gebaut und auf main** (Sitzung 7, 08./09.11.): A Zusammenführen
  (2.28.40, #131) · B verschlüsselte Vollsicherung mit Notfallblatt, Papierkorb leeren, Erinnerung nach 7 Tagen (2.28.41, #132) ·
  C gemeinsame Festplatte mit Kennung (`app/laufwerk.ts`, `app/laufwerk-karte.tsx`; 2.28.42, #133) · D Kalender beidseitig
  (`lib/kalender-einlesen.ts`; 2.28.43, #134) · E Eingangsordner in Blöcken zu 20 (`lib/eingang-bloecke.ts`, Android `ArbeitDienst`;
  2.28.44, #135) · F Abgleich im eigenen Netz (`NetzDienst.java` Android/Windows byte-gleich, `app/netz-laufwerk.ts`, Koppeln per Code;
  2.28.45, #136) · G Bedeutungssuche in der PWA (`app/browser-modelle.ts`, OPFS; 2.28.46, #137) · H Original-Foto im Stapel, „Teilen“
  (`app/teilen.ts`), Glocke nach Neustart (`StartEmpfaenger`; 2.28.47, #138) · I Paket per Teilen (`app/paket.ts`; 2.28.48, #139).
  **Fassung 2.28.48** als APK, Windows und PWA ausgegeben (Nachweis `docs/VEROEFFENTLICHUNG-2.28.48.json`). Vier CI-Funde in Java
  (NewApi: `Instances.DIRTY`, Kanal ab API 26, `URLDecoder`/`toString(Charset)` ab API 33) und drei Proben-Wettläufe behoben
  (`waitForFunction(async)` wartet nicht; Eingang zeigt den Titel statt des Dateinamens). Ersetzt Punkt 10 und die Fragen u–z.
- **Plan** `docs/PLAN_2026-11-07.md` (#116, von Klaus bestätigt): drei Bausitzungen – 1 Hilfe (2.28.33, erledigt), 2 Daten (2.28.34, erledigt bis auf Punkt 10), 3 E-Mail (2.28.35: Plan und Hilfe-Thema, Senden/Abholen nicht gebaut). **Punkt 10** (Abgleich zwischen den Geräten): nur Vorschlagsrunde, `docs/vorschau/daten-2.28.34.html` (https://claude.ai/artifact/2wECZ4S96eYLgL9mKkXhDN), Fragen u–z an Klaus offen, nichts gebaut.
- **Fassung 2.28.39** (Android, Windows, PWA; #129; Bericht `docs/vorschau/pruefung-ablauf-2026-11-08.html`, Vorschauen
  `zusammenhang-2.28.39.html` A–E und `neugestaltung-2.28.39.html` zehn Punkte, alle von Klaus mit Ja): Ablaufprüfung mit elf
  KI-Prüfern (Bereiche, drei Nutzerrollen, Orientierung, Regeln), danach gebaut. **Erinnerung ist Teil der Aufgabe** (kein zweiter
  Datensatz; Umzug alter Einträge beim Start `lib/erinnerung-umzug.ts`), Detail klappt im Cockpit auf, „Erledigt“ mit Rückgängig.
  **Ein Sprungweg** `app/sprung.ts` (einmal zum Ziel, markieren), Pfad = gegangener Weg `app/vorgang-offen.tsx`. Eingang speichert
  Titel/Datum/Textauszug (`textAuszug`), übernimmt erkannte Fristen, Startseite nimmt alle Dateien; Sammelbestätigung und gemeinsame
  **Auswahl-Leiste** (`app/auswahl-leiste.tsx`: Alle, Einzelabwahl, „Auswahl aufheben“), „Aus der Akte nehmen“ mit Zurückholen
  (`app/sammel-ablage.ts`, Aussortiert), Knopf „Ablegen“ im Kopf (`app/ablegen-knopf.tsx`). Suche: Alltagswörter, Monate, Daten,
  UND, Synonyme (`lib/family-search-text.ts`), Treffer als Zeilen nach Art, Seiten zu 50 (`app/seiten.tsx`); **Bibliothek als
  Zeilen** (`DocumentLibraryZeile`, Auge klappt die volle Karte mit allen Knöpfen auf, Kartenansicht wählbar); Fristenliste mit
  Suche und Filtern. Personen/Organisationen/Objekte/Vorgänge anlegen (`app/familie-anlegen.tsx`), Namen statt Kennnummern.
  Startseite „So fängst du an“ (`app/erste-schritte.tsx`), Menügruppe „Termine & Aufgaben“ (**neun Hauptbereiche**), ein Cockpit,
  Update-Fähnchen statt ⟳ (`app/update-fahne.tsx`). Glocke grün wenn an, aus = keine Meldung in der Android-Leiste; Erlaubnis für
  Meldungen fragt Android erst beim ersten geplanten Termin. Geräte/Hilfe ehrlich (kein Abgleich behauptet). **Proben suchen
  Einträge am Titel** (Liste zeigt den Titel, nicht den Dateinamen); Karten-Knöpfe in der Zeilenansicht hinter `[data-bibliothek-auge]`;
  Android-Produktproben erteilen POST_NOTIFICATIONS vorab (`FamilyDemoFixture.allowNotifications`); die Produktprobe
  „Private Bedeutungssuche“ läuft nur bei bestimmten Pfaden – bei Android-Änderungen von Hand starten.
- **Ältere Fassungen 2.28.27–2.28.38** (alle als APK, Windows und PWA ausgegeben; Einzelheiten in `lib/fassungen.ts`, den Nachweisen
  und `docs/briefe-archiv/`): Kalender, Glocke, Notiz (2.28.27–2.28.32), Hilfe neu mit Sprung/Rücksprung (2.28.33), Dateigröße je
  Gerät, Vollsicherung in frei gewählten Ordner, Sicherung einlesen, Demo-Kopie (2.28.34, `docs/SICHERUNG-VERGLEICH.md`), E-Mail-Karte
  (2.28.35, `docs/landkarte/`), Landkarte der App mit **Stand je Kasten in `lib/app-stand.ts` – bei jeder Fassung eintragen** (2.28.36),
  Hilfe-Themen als Bild, Vorschaufenster (2.28.37), Listenzeilen mit `KnopfLeiste`, Kopfleiste (2.28.38).
  Proben-Hinweise: `step()` wertet einen zurückgegebenen Text als grün, deshalb `soll()`; Seitentitel sind keine Sprungziele.
- **Fassungen und Nachweise:** `docs/VEROEFFENTLICHUNG-<fassung>.json` für 2.28.118, 2.28.115, 2.28.114, 2.28.112, 2.28.111, 2.28.110, 2.28.109, 2.28.108, 2.28.107, 2.28.106, 2.28.105, 2.28.104, 2.28.103, 2.28.99, 2.28.98, 2.28.97, 2.28.96, 2.28.95, 2.28.94, 2.28.93, 2.28.92, 2.28.91, 2.28.90, 2.28.89, 2.28.88, 2.28.87, 2.28.86, 2.28.85, 2.28.84, 2.28.82, 2.28.81, 2.28.80, 2.28.79, 2.28.78, 2.28.77, 2.28.76, 2.28.74, 2.28.71, 2.28.70, 2.28.69, 2.28.68, 2.28.67, 2.28.66, 2.28.65, 2.28.64, 2.28.61, 2.28.60, 2.28.59, 2.28.58, 2.28.57, 2.28.56, 2.28.55, 2.28.54, 2.28.53, 2.28.52, 2.28.51, 2.28.49, 2.28.48, 2.28.39 … 2.28.22
  (2.28.50 ausgegeben, aber ohne eigenen Nachweis; 2.28.40–2.28.47 waren Zwischenstände). Keine davon erneut ausgeben;
  **nächste freie Fassung 2.28.119** (2.28.118 = Sammel-PR #369: Kleinblöcke, Stapel-Paket, Datei-Organizer in der Akte, Eingang-Kacheln, Kopf; veröffentlicht 11.12. Android und Windows, Nachweis `docs/VEROEFFENTLICHUNG-2.28.118.json`; 2.28.116 und 2.28.117 nie veröffentlicht, in 2.28.118 aufgegangen) (2.28.115 = Stapel Einordnen/KI/Später weitermachen, weniger unsichere Wörter, Tresor & Backup, veröffentlicht 10.12. Android und Windows, Nachweis `docs/VEROEFFENTLICHUNG-2.28.115.json`) (2.28.114 = Stapel-Fehler + Workflow PDF 1.2.2 aus 2.28.113, veröffentlicht 10.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.114.json`; 2.28.113 = Workflow PDF 1.2.2, #347, nie einzeln veröffentlicht, geht in 2.28.114; 2.28.112 = Lesekern, veröffentlicht 10.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.112.json`; 2.28.111 = Stapel prüfen, veröffentlicht 09.12. Android, Windows, PWA, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.111.json`) (2.28.110 = Mail-Aufbewahrung aus Private Brain Pro 1.0.75, veröffentlicht 09.12., Nachweis `docs/VEROEFFENTLICHUNG-2.28.110.json`; 2.28.109 = Vorgang als Arbeitsplatz, veröffentlicht 09.12., Nachweis `docs/VEROEFFENTLICHUNG-2.28.109.json`; 2.28.108 = Steuermappe + Gerätetest 2.28.107, veröffentlicht 09.12., Nachweis `docs/VEROEFFENTLICHUNG-2.28.108.json`; 2.28.107 = Gerätetest 2.28.106: Startseite vier Kästen, Bibliothek wie 2.28.105, Rahmen, veröffentlicht 08.12. Android, Windows, PWA, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.107.json`; 2.28.106 = Vereinfachen, veröffentlicht 08.12. Android, Windows, PWA, Nachweis `docs/VEROEFFENTLICHUNG-2.28.106.json`; 2.28.105 = pb-mail im Handyformat (Private Brain Pro 1.0.72), **veröffentlicht 07.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.105.json`**; 2.28.104 = Eingang/Bibliothek/Beispiele/Kalender-Ende aus Klaus' Test 07.12., **veröffentlicht 07.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.104.json`, nicht erneut ausgeben**; 2.28.103 = Annahme aus Private Brain Pro, ausgegeben 07.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.103.json`; 2.28.102 = „Tresor & Backup“ einfach, ausgegeben mit 2.28.103; 2.28.101 = Auto-Backup-Fehler mit Knopf „Ordner neu wählen“, 04.12.; 2.28.100 = Kalender: Tag bleibt, doppelte Kennungen getrennt, 04.12.; 2.28.99 = ein Eingabefenster am Kalender und „Ein Arbeitsplatz“, ausgegeben 04.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.99.json`; 2.28.98 = Kalender einlesen ohne Doppelte, ausgegeben 04.12., Nachweis `docs/VEROEFFENTLICHUNG-2.28.98.json`; 2.28.97 = Eingang aus dem Gerätetest, ähnlich in der Akte, Fingerabdruck-Liste, Bibliothek als Zeilen, ausgegeben 03.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.97.json`; 2.28.96 = Gerätetest 03.12.: Kalender behält Erledigtes, „Als Nächstes“, Passwort anzeigen, ausgegeben 03.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.96.json`; 2.28.95 = vereinfachen: Einrichten-Leiste, Aktenschrank, Kopfleiste, Kalender-Ansichten, ausgegeben 03.12., Nachweis `docs/VEROEFFENTLICHUNG-2.28.95.json`; 2.28.94 = Plansitzung 02.12.: Backup mit Fortschritt, Abgleich-Karten nur wenn eingerichtet, Tagebucheintrag per Sprache, Schalter „Gesundheit verdeckt / frei“; 2.28.93 = Gerätetest 02.12., schnelle Wege, Spracheingabe aus dem Familienbüro; 2.28.92 = Werkzeugliste, enge Maske, Bilder, Karten, Hilfe „Was kann“, ausgegeben 02.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.92.json`; 2.28.91 = Eil-Korrektur aus dem Gerätetest: Wahl Maske/offen bleibt, ✦ immer oben, Schlüssel bleibt auf dem Gerät, ausgegeben 01.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.91.json`, auch am Release `v2.28.91`; 2.28.90 = „Gibt es Post?“ und Mail im ✦-Fenster, ausgegeben 01.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.90.json`, auch am Release `v2.28.90`; 2.28.89 = Direkt mit Claude, Vorschläge, ✦-Fenster schwebend, ausgegeben 01.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.89.json`, auch am Release `v2.28.89`; 2.28.88 = Mail-Teil nachgezogen: „Alle Postfächer“, gelöschte Mails, neue Maske, ausgegeben 01.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.88.json`, auch am Release `v2.28.88`; 2.28.87 = Whisper und gemeinsame Ablage, ausgegeben 01.12. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.87.json`, auch am Release `v2.28.87`; 2.28.86 = Mail lesbar, keine Abdeckung, ausgegeben 30.11. Android, Windows, Marktplatz, Nachweis `docs/VEROEFFENTLICHUNG-2.28.86.json`; 2.28.85 = E-Mail in der Akte und „App ändern“, ausgegeben 30.11. Android, Windows, PWA, Nachweis `docs/VEROEFFENTLICHUNG-2.28.85.json`, auch am Release `v2.28.85`; 2.28.84 = Organizer-Sortierung fertig ablegen, Pro-Tresor vom Datei-Organizer, ausgegeben 30.11. Android, Windows, PWA, Nachweis `docs/VEROEFFENTLICHUNG-2.28.84.json`, auch am Release `v2.28.84`; 2.28.83 = große KI in Teilen zu 20, Ausgabe auf Klaus' Wort 30.11.; 2.28.82 = Maske korrigiert, Firmen/Berufe kein Leck beim KI-Sortieren, ausgegeben 29.11. abends Android, Windows, PWA, Nachweis `docs/VEROEFFENTLICHUNG-2.28.82.json`, auch am Release `v2.28.82`; 2.28.81 = fehlende nachfordern, Übernommenes fertig „von KI“, KI-Fenster kompakt, ausgegeben 29.11. Android, Windows, PWA, Nachweis `docs/VEROEFFENTLICHUNG-2.28.81.json`, auch am Release `v2.28.81`; 2.28.80 = ein Weg zur KI, ausgegeben 29.11. Android, Windows, PWA, Nachweis `docs/VEROEFFENTLICHUNG-2.28.80.json`, auch am Release `v2.28.80` für den Pro-Marktplatz; 2.28.79 = Symbole Pro dunkel/Basic hell, 26.11.; 2.28.78 = Diktat in Workflow PDF, 24.11.; 2.28.77 = HTML-Dateien, 21.11.; 2.28.76 = Kalender je Person und flacher Fuß, 20.11.) (2.28.62 und 2.28.63 nie ausgegeben). **Klaus 11.11.: nicht nach jedem Umbau veröffentlichen** – Änderungen
  sammeln, Proben laufen lassen, gesammelt als eine Fassung ausgeben (ersetzt „jede neue Funktion gleich ausgeben“ vom 06.11.).
  Neue Fassung oben in `lib/fassungen.ts` eintragen. Die Versionszeile zeigt die technische Fassung aus `package.json`;
  `APP_VERSION` 2.28.1 in `app/health-portal.tsx` bleibt interner Prüf-, Hilfe- und Changelog-Stand.
- **Kalender:** Kern `lib/kalender.ts`, Glocke `lib/glocke.ts`, Oberfläche `app/kalender-karte.tsx`, `app/mein-kalender.tsx`,
  `app/termin-bearbeiten.tsx`, Notiz `app/notiz-knopf.tsx`; Einrichtung `docs/KALENDER-EINRICHTUNG.md` (Google veröffentlicht,
  Microsoft-App eingerichtet, Herausgeber nicht verifiziert). Gesundheitsfristen gehen mit echtem Titel hinaus, Notizen nie.
- **Namen:** Web-App (PWA, Browser) = „Familienakte Basic“ (`public/manifest.webmanifest`), native Apps
  (Android `strings.xml`, Windows `tauri.conf.json`) = „Familienakte Pro“. Nicht wieder angleichen. Die Anzeige
  Basic/Pro im Kopf folgt `APP_VARIANTE` (seit 2.28.23 in der Zeile der Versionsnummer).
- **Updates:** Tipp auf die Versionszeile prüft in Android und Windows den Update-Server family-projekt.de
  (Ausgabe mit `server=ja`); die PWA aktualisiert sich über Pages.
- **Oberfläche:** Kein Personenname in sichtbaren Texten (Klaus 2026-11-04: „Nutzer“). Erklärungen kurz, in Punkten, hinter
  Fragezeichen; Ablaufbilder/Ordnerbäume über `app/ablaufbild.tsx`. Neue Entwürfe erst als HTML-Vorschau zeigen.
- **Demo (Klaus 2026-11-04, 07.11.):** aus = oben nichts von „Demo“, Start hinten in der Hilfe; an = roter Knopf „DEMO ▾“ hinter
  dem Namen mit Menü (verlassen · bei Kopie „Übernehmen …“ · zurücksetzen · löschen). Mit eigenen Daten Kopie, sonst Beispielfamilie. Proben über `tests/ui/_demo.mjs`.
- **Kim-sync** gehört nicht in die Familienakte (Klaus 2026-11-04); die Geräteübergabe nennt nur einen frei wählbaren Weg.
- **Gemeinsamer Tresor:** Workflow-PDF-Pro #67 (main 066498d) verdrahtet „Tresor einrichten – nur Speicher wählen“ (Hauptordner
  finden/anlegen, ein Passwort, Lies-mich, Speichern in den Tresor gesperrt). Das Paket liegt byte-gleich in Familienakte,
  BookLedgerPro, Private Brain Pro. Ein-Schritt-Weg verdrahtet in Familienakte #92 (`ProTresorAdapter.einrichten`,
  `FamilienakteTresorPlugin.einrichten`) und BookLedgerPro #454, beide auf main, nicht veröffentlicht; Private Brain Pro #130 auf main (Klaus' Freibrief 05.11.), nicht veröffentlicht.
  Tresor-Leser (HTML auf der Karte, ohne Installation, nur lesend) Workflow-PDF-Pro #68, seit 2.28.52 in der Familienakte eingebaut.
  Geschenkbox mit den veröffentlichten Downloads: `docs/geschenk/geschenkbox-pro.html` (https://claude.ai/artifact/XeUMGuSZ49FzsJYjwQznM7, Version 36 (16.11.) mit 2.28.71, Datei-Organizer 0.4.12, Discovery als Weg über den Fernrohr-Knopf mit Bild der Kopfleiste (Klaus 16.11.: keine Videos in die Box, nur der Verweis – so bekommt man immer die neueste Fassung) und Sage·Protokol; vor dem Neuveröffentlichen den Live-Stand lesen – andere Sitzungen ziehen dort ihre Apps nach). Klaus will danach alle Pro-Apps neu installieren
  und frische Tresorräume anlegen.
- **Aktensicherung (Klaus 2026-11-05):** Hilfe → „Akten sichern – Plan zum Abhaken“, Orte als Baum, rot/grün/grau je Gerät gemerkt,
  Kästen mit › springen zur Akte bzw. Sicherheitscenter (`app/aktensicherung-hilfe.tsx`). Ordner im Dateimanager öffnen kann die App nicht.
- Aktuelle Briefe im Hauptordner (ältere unter `docs/briefe-archiv/`):
  - `BRIEF_ABSCHLUSS_2026-11-16_ANDROID-UPDATE-2.28.73.md` (Android-Update unter Android 9/10, 2.28.73 vorbereitet, Startauftrag Ausgabe)
  - Nächste Sitzung (Repo Datei-Organizer): `docs/BRIEF_SITZUNG_2026-11-14_NEEDS-RUECKWAERTSTEST.md` (Rückwärtstest Workflow Needs, nichts ändern)
  - `BRIEF_ABSCHLUSS_2026-11-14_PSEUDO-RESTARBEITEN.md` (letzter Stand: Pseudo-Restarbeiten, Startauftrag Gerätetest/Stufe E-Rest)
  - Vorheriger: `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-11-14_MASKE-PROFILE-STUFE-C.md` (Stufe C)
  - Vorheriger: `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-11-14_PSEUDO-2.28.68.md` (2.28.68)
  - `BRIEF_SITZUNG_2026-11-11_CLOUD-ORDNER-2.28.65.md` (nächster Bau: Sicherung an einem zweiten Ort, Nur sichern/Synchron halten, Cloud-Ordner hereinholen; Klaus: keine Vorschau nötig)
  - `BRIEF_ABSCHLUSS_2026-11-12_PLAN-BILDER.md` (Plan Bilder, Fragen F1–F8)
  - Vorheriger: `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-11-11_GESAMMELT-2.28.64.md` (2.28.57 bis 2.28.64)
  - `BRIEF_CODEX_2026-11-04_NACH-2.28.24.md` (Abstimmung mit Codex: welche Dateien Claude gehören)
  - `BRIEF_ABSCHLUSS_2026-11-04_PDF-ARBEITSRAUM.md`, `BRIEF_ABSCHLUSS_2026-11-04_PDF-FUNKTIONSABGLEICH.md` (Codex)

## Offen

- **Erinnerung aus dem Text (Klaus 18.11., aus der Sitzung „Kalender und Notizen“ der Privaten Akte; nicht ausgegeben, Fassung nicht
  erhöht):** `erinnerungAusText` (`lib/family-memory.ts`) kennt jetzt „am nächsten Tag“, „am folgenden Tag“, „tags darauf“ (der Tag nach
  heute – stand vorher auf heute) und „um halb drei“ (14:30; eine Stunde vor 7 gilt als Nachmittag, „um halb 8“ = 07:30). Ein Satz nur
  mit Uhrzeit ohne „erinnere“ ergibt weiter keinen Vorschlag (so entschieden 05.11.). Probe `run-kalender-tests` (Kalender-Kern 22).
  Die Private Akte zieht ihren Klon danach nach. Am Gerät ungeprüft.
- **Löschen im Kalender meldete „Register wurde zwischenzeitlich geändert“ (Klaus 17.11., Tablet 2.28.73; #218, **Fassung 2.28.74 ausgegeben
  17.11. als Android, Windows und PWA, Nachweis `docs/VEROEFFENTLICHUNG-2.28.74.json`, nicht erneut ausgeben**; 2.28.72 und 2.28.73 sind ausgegeben (Tags vorhanden, Nachweise fehlen);
  dazu Papierkorb: beim Wiederherstellen ist nur die angetippte Zeile gesperrt, Klaus' Ja 17.11.):** Lesen–Ändern–Schreiben am Register ist
  nicht ein Schritt; schrieb der Kalender-Abgleich im Hintergrund zur selben Zeit wie Löschen/Abhaken/Ändern, wurde einer von beiden mit
  `REGISTER_CONFLICT` abgewiesen (Löschen dann ohne jede Meldung). Jetzt wiederholen `deleteLocalScheduleRecord`,
  `updateLocalScheduleStatus`, `updateLocalScheduleTermin`, `updateLocalScheduleKalender`, `deleteLocalMemoryRecord`,
  `papierkorbWiederherstellen`, `papierkorbEndgueltig` den Vorgang mit frischem Stand
  (`beiKonfliktErneut` in `app/local-vault.ts`, höchstens viermal). Probe `run-vault-safety-tests` (1 neu, Gegenprobe rot). Am Gerät
  ungeprüft; die übrigen Register-Vorgänge (rund 100 Stellen) haben denselben Aufbau und sind nicht umgestellt.
  **Eigentliche Ursache (Klaus' Bilder 17.11.: Stand 1439 → 2108 → 2447 in sechs Minuten):** ein aus dem Kalender geholter Termin, in der
  Akte geändert, wurde endlos hinausgeschrieben – `standLokal` der `kalenderQuelle` ändert sich erst beim Einlesen, der Plan blieb
  „aendern“, jeder Lauf schrieb Kalender, Register und Sicherung (rund drei Mal je Sekunde). Jetzt: `abgleichPlan` schreibt nur, wenn
  die Zuordnung nicht schon diesen Stand trägt (`lib/kalender.ts`); dazu eine Sicherung in `useKalenderAutoAbgleich`
  (`zuletztGelaufen`: derselbe Plan läuft nach fehlerfreiem Lauf nicht von selbst noch einmal). Probe `run-kalender-einlesen-tests`
  (1 neu, Gegenprobe rot). Am Gerät ungeprüft; ob bei Klaus genau dieser Termin die Schleife auslöste, ist aus den Bildern geschlossen.
- **Pseudo-Fenster, Kopieren (Klaus 16.11., nicht ausgegeben, Fassung nicht erhöht; Brief `BRIEF_ABSCHLUSS_2026-11-16_PSEUDO-KOPIEREN.md`):**
  Meldung unter den Knöpfen statt über der Liste, erst kopieren dann Auftrag sichern (Ersatzweg `textKopieren`), Austauschordner in
  Android/Windows über `nativenOrdnerWaehlen`. Am Gerät ungeprüft (43 PDFs: Grenze der Android-Zwischenablage rund 1 MB).
- **2.28.71 am Gerät ungeprüft:** Eingangsordner mit `organizer-index.json` (Vorschlag im Prüf-Fenster, Doppelte bleiben im Ordner), Vorsortierung
  aus Private Brain Pro mit echtem Tresor (auch: nimmt Windows eine Übergabe mit `application/json` an?), Update über die Versionszeile bei 82 MB.
  Neue Meldungen der Vorsortierung nur Deutsch, von Klaus noch nicht gesehen.
- **Discovery am Gerät ungeprüft:** Rahmen in APK und Windows (Ton, Film, 3D im Rahmen, Android-Zurück), PWA ohne Netz nach dem ersten Ansehen.
- **2.28.69 / Pseudo-Fenster am Gerät ungeprüft:** Ansicht mit langem PDF (Seitenbild), Markieren am Handy (Finger), Bild abdecken mit dem Finger,
  KI-Knopf mit Internet an, Zwischenablage Text+Bild am Handy, Aufträge nach Neustart mit echtem Tresor, Mistral mit echtem Schlüssel,
  Austauschordner unter Windows (Android-WebView kann keine Ordnerwahl → nur ZIP), „An KI“ an echten Unterlagen/Mails.
- **Stufe C am Gerät ungeprüft:** Profilseite mit echtem Tresor (Android/Windows), Korrigieren ins Profil, Übernehmen aus einer anderen Pro-App
  (dort gibt es noch keine Profile). Workflow PDF Pro #77 (Fach `profile`) danach auch in BookLedgerPro und Private Brain Pro nachziehen.
- **2.28.68 am Gerät ungeprüft:** Pseudo-Knopf an echten Unterlagen (OCR, Mail mit Anhängen), Kopf am Handy mit „Neu“ hinter „‹“.
- **2.28.67 am Gerät ungeprüft:** Absender und Titel an echten Unterlagen.
- **2.28.66 am Gerät ungeprüft:** Vorschlag für Bereich und Frist an echten Unterlagen; Geschenkbox und `lib/app-stand.ts` nicht nachgezogen.
- **2.28.65 am Gerät ungeprüft:** zweiter Ort auf OneDrive-Ordner/Stick/SD (Freigabe nach Neustart, Löschen alter Sicherungen auf SD),
  Cloud-Ordner unter Windows mit OneDrive-Platzhaltern, Paket vom Handy über die OneDrive-App bis zum PC, Mail-App mit Anlagen am Handy,
  Private Brain → Familienakte mit echtem Tresor, Microsoft-Mail (erst nach den Rechten in Entra).
- **2.28.59 am Gerät ungeprüft:** Vollsicherung auf SD-Karte/USB, Eingangsordner, gemeinsame Festplatte in der APK.
- **2.28.57 am Gerät ungeprüft:** Tooltips mit Maus am Tablet (DeX/Fenster) und unter Windows, Zahlen in der Legende.
- **2.28.56 am Gerät ungeprüft:** Ordnerwahl mit Startort, „Family-Projekt 2“, Pro-Apps im selben Tresor, Direktlink zur Landkarte.
- **2.28.55 am Gerät ungeprüft:** Meldungen oben (Hinweis, verschwindet), kurze Tresor-Karte, „Mehr“.
- **2.28.54 am Gerät ungeprüft:** Fäden der Landkarte am Tablet mit großer Schrift, Legenden-Knöpfe.
- **2.28.53 am Gerät ungeprüft:** Papierkorb (Löschen → Zurückholen → endgültig), Glocken-Probe mit gewähltem Ton, Haken
  „Zuordnung stimmt“ und Kartenfarbe nach eigener Wahl.
- **2.28.52 am Gerät ungeprüft:** Tresor-Leser mit echtem Tresor auf SD/USB (Ordnerwahl, Öffnen im Handy-Browser), Update-Fähnchen
  beim Zurückholen der App, Zusammenspiel der Pro-Apps im selben Tresor (alle gelben Wege der Karte). BookLedger Basic seit 11.11. mit der neuen Karte (#45).
- **2.28.51 am Gerät ungeprüft:** Tresor im Ordner „Familienakte“ (SAF-Freigabe), Live-Zustände der Karten (alles nur gestellt).
- **Baustand hinter Schalter (Klaus 09.11.):** Der Rahmen „Baustand“ bleibt sichtbar, solange intern getestet wird; danach hinter einen
  versteckten Schalter bzw. eine Eingabe nur für Entwickler.
- **2.28.49 am Gerät ungeprüft:** weiße Fläche (A1) ist eine Vermutung (Galaxy S21 nachstellen), Cockpit-Fenster, Kopf mit Buch am
  Handy, Tagebuch-Block, gesprochenes Datum, Ausloggen (APK beendet sich?), Briefweg mit echter KI/echtem Mistral-Schlüssel nie benutzt.
- **2.28.48 am Gerät ungeprüft (alle Stufen B–I):** verschlüsselte Vollsicherung und Notfallblatt am Handy (PBKDF2 ein bis zwei
  Sekunden), gemeinsame Festplatte (Android-SAF-Freigabe, Windows-Laufwerkssuche, Erkennen an der Kennung), Kalender holen (Google,
  Microsoft, Gerätekalender), Eingangsordner mit Android-Dauer-Meldung, Netz-Abgleich im echten WLAN/LAN/USB (Port 48200/48201),
  Bedeutungssuche in Chrome/Edge mit echtem Modell-Download, Teilen-Fenster und Boot-Empfänger, Paket per Teilen zwischen zwei echten
  Geräten. Proben nur mit gestellter Hülle. Stufe-G-Modell in der Probe nie echt geladen.
- Android-Produktprobe (Emulator) zweimal an der Infrastruktur gescheitert (TrichromeLibrary/Emulator-Download), nach Neustart grün.
- 2.28.39 am Gerät ungeprüft (Klaus' Ausgangsfall!): Erinnerung als Teil der Aufgabe, Sprungweg und Pfad, Sammelbestätigung,
  Auswahl-Leiste, „Aus der Akte nehmen“ auf Android/Windows/Pro-Tresor, Glocke grün und Entfernen der Meldung, Erlaubnis-Frage beim
  ersten geplanten Termin, Update-Fähnchen nativ, „So fängst du an“. Umzug alter Erinnerungen nur mit Testdaten geprüft.
- Aus dem Bericht offen: Gesundheitsschutz je Nutzer wählbar (Klaus f1) als Einstellung; Stufe 3 (Abgleich zweier Akten = Punkt 10)
  erst nach Antworten u–z; Verschlüsselung beim Mailversand gibt es nicht (nur der Pro-Tresor verschlüsselt).
- Gerätetest 2.28.37 (Klaus 08.11.): Vollbild in Ordnung; Drehen am Galaxy S21 in Ordnung, am Galaxy Tab S6 nicht – dort lief
  Samsung DeX (dreht nie), Rückmeldung ohne DeX offen; Wischen der Landkarte in Ordnung. Ungeprüft: F11, Vorschaufenster (▣).
- 2.28.38 am Gerät ungeprüft: Aufklappleiste in den Listen und im Kopf, Stift an Erinnerungen, Hilfe-Kasten, geteilter Bildschirm
  am Tablet (Android-Abstand zu den Systemleisten), „Installieren“ bei installierter Web-App.
- Ältere UI-Proben mit `cond ? true : text` auf `soll()` umstellen (`step()` wertet Text als grün). Vorschaufenster Weg B
  (echte Stelle mit Beispielfamilie) nur, falls die Skizze zu abstrakt ist.
- E-Mail: Entscheidungen von Klaus und Jens aus der E-Mail-Karte abwarten, dann bauen (zuerst Anhang-Prüfung, echtes PDF mit
  einem Tipp, Mail-App öffnen; danach Microsoft mit Entra-Rechten Mail.Read/Mail.Send; Gmail-Abholen auslassen).
- 2.28.35 am Gerät ungeprüft: Knopf „Neu“. APK 2.28.34 von Klaus grob geprüft: in Ordnung.
- Gerätefälle am Tablet: die sechs Fälle aus #70/#75 (Tresor-Plan), SD-Verweis/Freigabe und Neustart, fehlende
  Speicherbestätigung. Keine SD-Pfad-Reparatur oder Geräteprüfung behaupten, die nicht stattgefunden hat.
- Ältere zusätzliche Android-Tresor-Paar-Abnahme (Workflow PDF Pro, BookLedgerPro) nicht vollständig geprüft;
  Maßstab `docs/PRO-VERBUND-PRUEFSTAND.md`, Berichte `docs/pro-verbund-nachweise.json`. Keine vollständige
  Gesamtabnahme behaupten, keine fehlgeschlagenen Prüfungen abschalten. Workflow-PDF-Pro PR #59 bleibt Entwurf.
- Eigene Berichte und ungeprüfte Nutzergeräte; Tablet-Rückmeldung zu 2.28.23/2.28.24 und zum Demo-Knopf. Drucken über den
  Android-Druckdienst ist am Gerät ungeprüft.
- Kalender am Gerät: Mein Kalender, App-Glocke, Kamera in der Notiz und die Android-Benachrichtigung (2.28.28) am Handy
  von Klaus bestätigt (06.11.); Einklappen, Löschen und Ton-Einstellung (2.28.29) sowie die neue Anordnung (2.28.30–2.28.32) ungeprüft (Android kann im Ruhemodus um Minuten verschieben; nach Neustart erst beim Öffnen neu geplant); Google-Prüfvideo und
  Microsoft-Herausgeberprüfung (MPN-ID) offen.
- CI-Prüfung `pruefung` 19–30 min, Grenze seit 2.28.33 45 min; KimHub #441 (Einträge 405–408) noch Entwurf. Lokal (Sitzungsbehälter) ist die UI-Probe `pro-dokumente` rot, auch auf unverändertem main (Browser schließt beim Neuladen), in der CI grün.
- 2.28.33 am Gerät ungeprüft: Seitenleiste neben der Android-Randgeste, Rücksprung, rote/grüne Rahmen, Hilfe-Suche.
- 2.28.34 am Gerät ungeprüft: Android-Ordnerdialog (SAF) und APK beilegen, Windows-Ordnerdialog (Swing) und Lies-mich, Verkleinern
  an echten Kamerafotos, Einlesen nach Neuinstallation, Demo-Kopie mit großem Bestand. Einlesen in eine volle Akte (Zusammenführen)
  und Erinnerung „lange nicht gesichert“ gibt es nicht (siehe `docs/SICHERUNG-VERGLEICH.md`).
- PWA-Updates nach Codex #89.

## Veröffentlichen

- Kein Release ohne Klaus' Wort. Freigaben gelten für den jeweils genannten Auftrag.
- Vor jeder Ausgabe die tatsächlichen Releases prüfen. **Eine bereits veröffentlichte Fassung nie erneut ausgeben**;
  für eine neue Ausgabe die Fassung erhöhen (`package.json`, `package-lock.json`, `windows/package*.json`,
  `windows/src-tauri/Cargo.toml`, `windows/src-tauri/tauri.conf.json`, `android/app/build.gradle`).
- Android (`android-release.yml`) und Windows (`windows-release.yml`) nur von `main`, mit `server=ja`, bestehenden
  Kennungen und Signieridentitäten. Danach öffentliche Downloads anonym per SHA-256 nachprüfen und in
  `docs/VEROEFFENTLICHUNG-<fassung>.json` festhalten. Zusammenführen und App-Veröffentlichung sind getrennte Schritte.
- Fertige, geprüfte Stücke auf `main` zusammenführen (Klaus 2026-11-01): eigener Zweig, je Stück ein PR.
  Einschränkungen der Prüfungen offen benennen. Parallel geschriebene Übergaben vor dem Merge erneut lesen.

## Feste Regel: keine Forschung in diesem Repo (Klaus 2026-10-31)

Klaus: „Forschungsaufträge, Forschungseinträge haben in Familienakte nichts zu suchen. KimHub ist die Quelle, wo es hinkommt,
maximal noch Sage-Protokoll-Abgleich, da sind die Aufträge für die Forschung. Aber da kommen auch keine Forschungseinträge hin,
sondern nur KimHub.“

- **Forschungseinträge** (Befunde, Erkenntnisse, Forschungs-Paragraphen) kommen **nur nach KimHub**
  (`Kimhub/forschung/messungen/`, Dateien `familienakte-…`). **Forschungsaufträge** stehen in KimHub, höchstens noch im
  Sage-Protokoll-Abgleich (dort keine Einträge).
- In der Familienakte entsteht **nichts davon**: keine Dateien unter `docs/forschung/`, kein Abschnitt „Forschung“ in Briefen,
  Abschlussbriefen oder PR-Beschreibungen, kein Verweis „Forschung § …“. Ein Befund wird hier nur so weit beschrieben,
  wie er für den Bau nötig ist (Grenzen, Proben). Sitzungszeiten ebenfalls nur in KimHub.
- Ist KimHub nicht in der Sitzung, das Repo `lausiklauskn-png/Kimhub` holen und den Eintrag dort ablegen.

## Weitere feste Regeln

- **Geschenkbox immer als eine HTML-Datei geben, nie als ZIP (Klaus 14.11.2026: „keine ZIP mehr, die HTML-Datei, 600 KB ist nicht so groß“).**
  Nach jeder Änderung `node tools/geschenkbox-datei.mjs` und `docs/geschenk/Geschenkbox-Pro-Apps.html` direkt im Chat als einzelne Datei
  mitgeben (nicht gebündelt mit anderen Dateien), dazu das Artefakt mit dem Knopf „Als eine Datei speichern“ neu veröffentlichen.
  Ersetzt den Satz „kein Chat-Anhang, der wird als ZIP verpackt“ (2.28.56).

- Oberfläche und Wortlaut des Freundes nur mit Klaus' Ja je sichtbarer Änderung. Beispieldaten erfunden.
- Keine Schlüssel, PINs, Passwörter oder Chefcodes in Dateien oder im Chat.
- **Codex-Prüfungen auslassen (Klaus 09.11.):** Codex ist nicht mehr aktiv, der Zugang ist gesperrt. Kein „@codex review“ anstoßen,
  Codex-Kommentare (auch „Failed“/„usage limits“) nicht abwarten und nicht als Befund behandeln.
- **Codex als unabhängiger Prüfer (Klaus 12.11.):** Codex ordnet Prüfstapel unabhängig ein und entwirft eigene Vorgehensweisen. Einzige
  Verbindung ist der Briefkasten `docs/fremdpruefung/` (`VERBINDUNG.md`, `STAND.md`); Klaus gibt das Zeichen. Dort nie Lösungen oder
  Messergebnisse ablegen. Das hebt den Punkt darüber nicht auf: kein „@codex review“ an Pull Requests.
- Eigene Dateien und eigene Altbriefe bevorzugt erhalten; Beispiele nur nach belegter Herkunft bereinigen.
  Keine automatischen Beispiele im eigenen Bestand (Demo hat einen eigenen Bestand).
- Byte-1:1-Bausteine nie von Hand ändern: Workflow PDF über `tools/wfpdf-nachziehen.mjs` (Pins `public/wfpdf/HERKUNFT.json`),
  App-Klon über `tools/wfpdf-app-nachziehen.mjs` (Pins `public/apps/HERKUNFT.json`, Patch `tools/wfpdf-app-patch.mjs`),
  Pro-Ausgabe über `tools/pro-ausgabe-nachziehen.mjs`, übrige über `native/HERKUNFT.json` (`npm run check:herkunft`),
  Modul 25 per Pin in `scripts/run-ki-auftrag-tests.mjs`. PDF-Kern seit 28.11.2026 1.1.11 (Workflow-PDF 40d0bc9: Erklärtexte hinter ⓘ, Update-Fähnchen), Ausgabepin 1ea49db erhalten. ⚠ `npm run update:pdf` hält bei Änderungen an CSS/HTML an (Designschutz); eine von Klaus gewollte Änderung wird dann mit `tools/wfpdf-app-nachziehen.mjs` und `tools/wfpdf-nachziehen.mjs` direkt übernommen.
- Jede Sitzung endet mit einem Abschlussbrief (`BRIEF_ABSCHLUSS_<Datum>_….md`) mit Stundennachweis und Startauftrag als
  Codeblock. Ältere Briefe dabei nach `docs/briefe-archiv/` verschieben und diese Datei auf den aktuellen Stand kürzen.

## Speicherwege (Klaus, 2026-11-01)

- Klaus nutzt vor allem die Android-APK. Dokumente sollen auf Wunsch im vorhandenen Pro-Tresor auf der SD-Karte liegen;
  dafür die bestehende Technik aus Workflow-PDF-Pro, Private Brain Pro und BookLedgerPro wiederverwenden.
- **SD-Karte ist optional.** Gerätespeicher, ein freigegebener Ordner auf dem Rechner und andere Laufwerke müssen möglich bleiben.
  Ein gewählter, gerade nicht erreichbarer Speicher wird nicht still durch einen anderen ersetzt.
- Dauerhafte Dokumente, vorläufige Arbeitskopien, kleine JSON-Arbeitsstände und Suchvektoren unterscheiden. Keine dauerhafte interne
  Zweitsammlung aller PDFs. Vektoren gehören zum jeweiligen Dokument-/Textstand und Embedding-Modell; Modelle nicht vermischen.
  Vorhandene Geräteprüfung und Modellwahl nutzen, keine zweite unabhängige Lösung erfinden.
- Die gemeinsamen Fächer `familienakte` / `eingang-familienakte` sind über den nativen Adapter angeschlossen.
- Selbstanalyse-Schutz und Originale bewahren.

## Technische Wegweiser

- **PDF-Updates:** `npm run update:pdf` lädt die Quellen und prüft; `-- --anwenden` übernimmt mit Designschutz beide Kopien.
  Gemeinsamer Quellstand mit Pro zwingend. Automatische Entwurfs-PRs: `.github/workflows/pdf-abgleich.yml`.
  Ablauf und Grenzen: `docs/PDF-FUNKTIONSABGLEICH.md`. Nie die installierte App oder Nutzerdokumente als Quellordner verwenden.

- **Workflow PDF (Klon):** `public/apps/workflow-pdf/` byte-1:1; Brücke `public/apps/fa-wfpdf-bruecke.js` **nie umgehen**
  (eigene DB `FamilienakteWFPDF1`, kein Worker, ⟳ ohne fremde Vorräte); Seite `app/workflow-pdf-seite.tsx`.
  Tesseract/Scanic liegen nur im Klon (`vendorBasis()`).
- **Stapel:** `app/stapel*.ts(x)`, `docs/STAPEL.md` (Zusammenfügen `pdfsZusammenfuegen`, Filter/Schärfe `StapelEinst`).
- **Briefkopf im Eingang:** Rechnung in `lib/briefkopf-titel.ts`, `briefkopf.js` byte-1:1 im Klon (`public/apps/workflow-pdf/assets/`),
  Titel in `lib/central-intake.ts`. Prüfbericht nur auf manuelle Wahl.
- **Paket für den Freund:** `tools/paket/bilder-aufnehmen.mjs` und `tools/paket/paketseite.py`
  (Aufruf siehe `docs/briefe-archiv/BRIEF_ABSCHLUSS_2026-11-01_BRIEFKOPF-UND-PAKET.md`); die Datei liegt nicht im Repo.
- **Proben:** `npm run build` (inkl. Fachprüfungen), `npm run check`, `node tests/run-ui.mjs [filter]`.
