# Plan der Hauptsitzung „HS Familienakte“ – Bedienung vereinfachen (07.12.2026)

Auftrag Klaus 07.12.: vereinfachen, nicht abspecken – keine doppelten Wege, ein Wort je Sache, ein sinnvoller Weg zu jedem Ziel
(nicht stur „3 Klicks“). Grundlage: `docs/PLAN_2026-12-02_VEREINFACHEN.md`, `docs/VORSCHLAG_2026-12-02_WEGE-STARTSEITE.md`,
`BRIEF_SITZUNG_2026-12-08_VEREINFACHEN-REST.md` (Zweig `ccr-6e4e8ce8-goo79d`). Vorschlagsliste 1–12 und Klaus' Antworten im Chat der HS.

## Stand der Abstimmung (Klaus' Antworten 07.12.)

| # | Punkt | Stand |
|---|---|---|
| 1 | Menü „Assistenz“ → ✦ | Ja |
| 2 | Gesundheits-Unterseiten | bleiben; bekommen später **echte Einträge** (ICD/AU automatisch ausgelesen, je Person zugeordnet oder nachgefragt) → Welle 2 |
| 3 | Wohnen/Fahrzeuge/Käufe | **anders als vorgeschlagen:** Bereiche und Unterpunkte bleiben und werden **erweiterbar** (eigener Bereich „Hobby“, mehrere „Arbeit“, Unterpunkte je Bereich hinzufügen/umbenennen) |
| 4 | Doppelte Seiten | Fuß darf doppelt bleiben (Gestaltung, wie Private Akte); „Unterlagen & Quellen“/„Gesamtes Verzeichnis“ → **offen (A1)** |
| 5 | Hilfe | Versionshistorie weg; „Neu“ nur bei grundlegend Neuem; Systemprüfung → **offen (A2)** |
| 6 | Offene Listen | Startkasten bleibt als Blickfang; Cockpit heißt **„Vorgänge“** (Name „Cockpit“ bleibt als Option offen) |
| 7 | Tagebuch-Block Startseite | Ja (ein Eingabefenster) |
| 8 | Ablegen/Scannen | Ja; der Startkasten „Neue Unterlagen“ bleibt als Blickfang (siehe B2); **neu:** Drucker prüfen |
| 9 | E-Mail ein Schreibweg | Ja |
| 10 | KI | **anders:** KI-Knopf direkt im Schreibfenster des Postfachs; ✦ bleibt klein → **offen (A3)** |
| 11 | Brief-Reste | erledigt |
| 12 | Wege-Probe | **erweitert:** Wegemessung im Expertenmodus (nur Klicks/Wege, kein Inhalt) |
| neu | Fristen aus Unterlagen | „darf kein Fehler passieren“ – doppelt gelesen, gegengelesen, lieber mehr Zeit/Geld |

### Entschieden 07.12. abends (Klaus)
- **Fuß (Menü unten) ganz weg.** Rechtlich Nötiges (Datenschutz, Impressum) und Fassung wandern in Hilfe/Einstellungen.
- **„Unterlagen & Quellen“ weg** (Rest der Beispielakte, führt nur zur Bibliothek).
- **Systemprüfung weg** aus Menü/Fuß (Selbstprüfung der Daten; Bedienung misst die Wegemessung; „Tresor prüfen“/„Wiederherstellung testen“ bleiben). Die CI nutzt sie weiter.
- **Versionshistorie weg;** Fähnchen nur bei grundlegend Neuem, danach in der Hilfe „Neu in der App“.
- **Blaue Menüleiste bleibt wie heute** (keine Design-Wahl); einklappbar, ab Werk offen, je Gerät gemerkt; am Handy wie bisher hinter dem Menü. Kopfleiste (Strich-Symbole) bleibt.
- **Expertenmodus:** Schalter ganz unten in den Einstellungen (nicht Versionszeile – ein Tipp dort sucht Updates).
- **KI:** KI-Knopf im Schreibfenster des Postfachs; ✦ unten = Assistent, der die offene Seite liest, Fragen beantwortet und bedient (z. B. sortieren). Pseudo-Fenster geht darin auf.
- **Verzeichnis und Dokumentenbibliothek werden EINE Seite „Dokumentenbibliothek“** (Klaus, spät: „ein Ordner weniger“); Menüpunkt „Gesamtes Verzeichnis“ entfällt, Startkasten „Unterlagen“ führt dorthin. Aufbau: oben „Neueste / gerade in Arbeit“, darunter das Regal, darunter die Liste mit Filtern. Das Regal: Übersicht aller **Inhalte** (nicht Kopie des Menüs) – je Akte/Lebensbereich ein halb offener Kasten mit Anzahl und den neuesten Einträgen, Tipp öffnet die nächste Ebene (Person → ihre Gesundheit …), „alle n ›“ öffnet die Bibliothek gefiltert; aus Daten erzeugt, kein Baum mit Linien. Vorschau zuerst (S1).

### Noch abzustimmen (Stand vor dem Abend)
- **A1** „Unterlagen & Quellen“ (zeigt in der echten Akte nur einen Knopf zur Bibliothek) und „Gesamtes Verzeichnis“ (wiederholt das Menü) aus dem Menü nehmen, im Fuß lassen?
- **A2** Systemprüfung = interne Selbstprüfung (30 Prüfbereiche: Register, Sicherung, Eingang, Suche, Verknüpfungen …), liest nur. Für Nutzer ohne Nutzen → nur Expertenmodus?
- **A3** KI im Postfach: `public/apps/pb-mail/` ist byte-gleich aus Private Brain Pro (Pin). Ein „Mit KI schreiben“-Knopf im Schreibfenster muss **dort** gebaut und hierher nachgezogen werden (Abstimmung mit der Sitzung Private Brain Pro). Bleiben Pseudo-Fenster und „An KI“ an den Zeilen daneben bestehen?
- **A4** „Was gibt’s Neues?“ zeigt heute **neue Unterlagen und Vorgänge der eigenen Akte** (Zeitraum), nicht Neuheiten der App. Vorschlag: das wandert in den Startkasten („neu seit …“), die Seite entfällt; Neuheiten der App nur als Fähnchen nach einem Update, wenn die Fassung in `lib/fassungen.ts` als `grundlegend` markiert ist.
- **A5** Expertenmodus in der APK einschalten: heute nur `?experte=1` (Adresse, in der APK nicht erreichbar). Vorschlag: siebenmal auf die Versionszeile tippen (wie Android-Entwickleroptionen), Schalter in Einstellungen.

## Sortierung schützen (Klaus 07.12.)
Übernahme aus dem Datei-Organizer, Sortieren mit KI und der Sortier-Kern dürfen nicht leiden – eher schlanker, nie umständlicher.
`lib/sortierkern/`, `lib/pdfkennung/`, `lib/pseudokern/` bleiben byte-gleich. Jede Sitzung lässt vor dem PR die Sortier-Proben laufen
(`run-organizer-uebernahme-tests`, `run-ki-sortieren-eingang-tests`, `run-document-intake-tests`, `run-uebergabe-vorschlaege-tests`,
`check:herkunft`, UI `organizer-uebernahme`, `ki-sortieren-eingang`, `pro-organizer`, `pro-uebergabe`, `eingang-pruefung`).
Die HS lässt sie nach dem Zusammenführen auf dem Sammelzweig noch einmal laufen und vergleicht mit `main` (gleiche Zahlen grün).

## Bausitzungen (Welle 1, parallel)

Regeln für alle: eigener Zweig `claude/hs-<kürzel>` von `main`, je Sitzung ein Entwurfs-PR, **keine Fassung erhöhen, nichts ausgeben**,
Byte-gleiche Bausteine nie anfassen, nur die betroffenen Proben laufen lassen (`node tests/run-ui.mjs <filter>`, betroffene
`scripts/run-*-tests.mjs`), volle CI läuft im PR. Sichtbares Neues zuerst als HTML-Vorschau nur, wo unten „Vorschau“ steht.
Abschlussbrief je Sitzung kurz (Gebaut · Proben · Grenzen · Dateien). `app/health-portal.tsx` ist der Engpass: jede Sitzung ändert
dort nur ihre benannten Stellen; die HS führt nacheinander zusammen.

| Sitzung | Inhalt | Dateien (Schwerpunkt) | Modell |
|---|---|---|---|
| **S1 Menü & Bereiche** | 1 Assistenz → ✦ (Kasten „Was möchtest du klären?“ öffnet ✦ mit Vorgang; Korrespondenz bleibt erhalten unter Dokumente/Vorgang) · 3 **Bereiche erweiterbar**: Unterpunkte je Bereich = gespeicherte Filter, „+ Unterpunkt“, umbenennen, eigene Bereiche im Menü (an `app/eigene-wahl.ts`/Lebensbereiche anschließen); **Vorschau zuerst** · 4/5 nach A1/A2 · Versionshistorie weg | `topNavigation`, `PreparedArea`, `Directory`, `VersionHistory` in `app/health-portal.tsx`, `app/assistant-center.tsx`, `lib/menu-optimization.ts`, `app/hilfe-ordnung.tsx` | Opus |
| **S2 Start & Termine** | 6 Cockpit → „Vorgänge“ (nur Vorgänge, Objektakten, Ausfüllen, Rückfragen; „Was ist wichtig/To-do“ entfällt, steht im Startkasten/Kalender) · Kalender und „Fristen und Aufgaben“ ein Ort · 7 Block „Was ist heute passiert?“ weg, „Erinnern lassen“ öffnet `eingabeOeffnen` · **B2 Startkasten „Neue Unterlagen“**: Eingang + noch nicht abgeholte Übergaben im Pro-Tresor (Datei-Organizer, Private Brain Pro) + aus Unterlagen erkannte Fristen · A4 | `Overview`, `InteractiveCockpit`, `ReminderCenter`, `MemoryCenter` in `app/health-portal.tsx`, `app/memory-bearbeiten.tsx`, `app/pro-*.ts` (nur lesen) | Opus |
| **S3 Ablegen & Drucken** | 8 ein Ablegen-Dialog überall („Fotografieren: eine Seite / mehrere (Stapel)“; „Stapel scannen“ kein eigener Menüpunkt) · **Drucker prüfen:** heute druckt nur „Seite drucken“ (Android `FamilienakteDruckPlugin` → Druckdienst, Windows `window.print`); fehlt: **Unterlage drucken** (PDF/Bild aus der Vorschau), Kasten „Drucker“ in Einstellungen mit Sprung in Androids Druckeinstellungen (`Settings.ACTION_PRINT_SETTINGS`; USB/WLAN/Netz/Bluetooth kommen dort über Druckdienst-Plugins wie Mopria/Hersteller) und Windows (`ms-settings:printers`); Bericht, was am Gerät zu prüfen ist | `app/ablegen-knopf.tsx`, `app/stapel*.tsx`, `app/file-viewer.tsx`, `FamilienakteDruckPlugin.java`, `windows/src-tauri` | Sonnet |
| **S4 Fristen sicher** | Jede aus einer Unterlage erkannte Frist (TÜV, Kündigung, Vertrag, Bescheid) trägt die **Textstelle** und gilt erst nach Bestätigung · zweite unabhängige Lesung (Kern `erkenneFristen` + Briefkopf/Datumsregeln; mit KI-Sortierung zusätzlich deren Frist) – weichen sie ab: rot „bitte gegenlesen“ · Kündigungsfrist rechnet Termin **und** Vorlauf (Erinnerung so früh, dass die Kündigung noch geht) · Prüfstapel mit erfundenen Briefen, Messung Treffer/Fehler. Byte-gleicher Sortier-Kern bleibt unverändert (Anschluss in `lib/sortier-vorschlag.ts`) | `lib/sortier-vorschlag.ts`, `lib/fristen-*.ts` (neu), Prüf-Fenster in `app/central-intake-center.tsx`/`UploadDialog`, Proben | Opus |
| **S5 Wegemessung** | 12 Expertenmodus (A5) · Schalter „Wege mitmessen“ (ab Werk aus, endet von selbst nach 60 Tagen) · erfasst nur: Seite, Knopf-Kennung (`data-*`/Beschriftung), Zeit, Sprung, Abbruch, Wiederholung, Fehlermeldung (Kennung, kein Text mit Daten) – **kein Inhalt, keine Dateinamen, keine Namen** · Ringpuffer im App-Speicher (höchstens 30 Tage) · „Wege-Bericht teilen“ (JSON) · Auswertung: Wege mit vielen Schritten, Hin-und-her, wiederholte Fehlschläge (z. B. Backup-Ordner nicht gefunden) · dazu die UI-Probe „Wege zählen“ (Postfach, Eingang, Backup, Kalender, Tagebuch, ✦, Ablegen; Handy und Tablet) | `app/wege-messung.ts` (neu), `app/einstellungen`, `tests/ui/wege.mjs` (neu) | Sonnet |

Reihenfolge des Zusammenführens: S5 → S3 → S4 → S1 → S2 (kleine Berührung zuerst). Danach ein Sammelzweig, volle CI, Plan-Liste
abhaken, Fassung **2.28.106** (2.28.105 war schon an pb-mail im Handyformat vergeben), Ausgabe auf Klaus' Wort 07.12.

**Stand 08.12.:** S1–S5 zusammengeführt, dazu S8 (Beispiele nur Demo), S9 (Datei-Organizer/Sortier-Kern d52bb30), S10 (Abgleich Private Akte, dort 0.9.41), S11 (Sicherung), S12 (Bedeutungssuche, Mail öffnen) und die Handy-Befunde 07.12. abends (`docs/vorschau/geraetetest-2026-12-07-abends/BEFUNDE.md`). Volle CI grün. Geräteprüfung (GP, unten) nur teilweise, siehe dort.

## Welle 2 (nach Welle 1 und Klaus' Ja)
- **W2-A KI im Postfach (A3):** Brief an die Sitzung Private Brain Pro („Mit KI schreiben“ im Schreibfenster: Mail mit Anhängen durch die Maske, Auftrag
  sprechen/tippen, Kopieren oder an Claude, Antwort zurück ins Schreibfenster; am Handy eigenes Fenster), danach `tools/pbmail-nachziehen.mjs`.
  ✦ in der Akte bleibt das kleine Fenster (Textfeld, Mikrofon, Kopieren, an KI).
- **W2-B Gesundheit echte Einträge (2):** ICD-/AU-Erkennung aus Unterlagen, je Person zugeordnet (erkannt → Vorschlag, bei Unsicherheit Rückfrage),
  Seiten Diagnosen/AU/Krankenkasse/Arbeit/Anträge aus echten Daten. Eigener Plan und Vorschau.
- Auswertung der Wegemessung nach zwei bis vier Wochen → nächste Vereinfachungsrunde.

## Kosten sparen
- Jede Sitzung bekommt nur ihren Brief und die genannten Dateien, nicht die ganze Vorgeschichte; CLAUDE.md liest sie ohnehin.
- Mechanisches (S3, S5) mit Sonnet; Entwurf/Abwägung (S1, S2, S4) mit Opus.
- Keine vollen UI-Läufe lokal; die CI im PR prüft alles einmal. Vorschauen nur für S1 (Bereiche erweiterbar) und W2-A.
- HS fragt die Sitzungen nur über ihren Abschlussbrief/PR ab, kein Mitlesen der Abläufe.

### Ausgangswerte der Sortier-Proben auf main (07.12.2026, vor Welle 1)
`run-organizer-uebernahme-tests` 13 · `run-ki-sortieren-eingang-tests` 38 · `run-document-intake-tests` grün · `run-uebergabe-vorschlaege-tests` 21 ·
`check:herkunft` grün · UI `organizer-uebernahme` 7 · `ki-sortieren-eingang` 7 · `pro-organizer` 2 · `pro-uebergabe` 9 · `eingang-pruefung` 16 – alle 0 rot.

### Präzisierungen 07.12. spät (Klaus)
- **Fristen (S4):** erkannt → sofort sichtbar als Frist „erkannt – bitte bestätigen“ (Startkasten, Fristenliste, Kalender der App blass mit „?“, Glocke erinnert ans Bestätigen) → nach Bestätigen feste Frist im Kalender mit Erinnerungen und im verbundenen Kalender. Zwei Lesungen uneinig = rot „bitte gegenlesen“.
- **Wegemessung (S5):** unsichtbar im Hintergrund. Bericht „aussagekräftig“ ab 14 Tagen seit Start, 7 Nutzungstagen, 1.000 Klicks und 30 erreichten Zielen → einmaliger Hinweis „Wege-Bericht fertig“: grün „unauffällig“ oder Verbesserungsvorschläge (Ziel > 4 Schritte im Mittel · Hin-und-her ≥ 3 in 2 Min. · gleiche Fehlermeldung ≥ 2 in 10 Min. · Abbruchquote > 30 % · Menü ≥ 5 Mal ohne Wahl). Zweiter Bericht nach 30 Tagen, Ende nach 60 Tagen. HS fragt am 29.12. nach dem Bericht (geplante Erinnerung).

### GP Geräteprüfung (Klaus 07.12.: neuestes Android, Galaxy Z Fold 7, Windows 11 – „dass das System schnittig läuft“)
Läuft auf dem Sammelzweig nach dem Zusammenführen von S1–S5 (prüft den Endstand, nicht fünf Zwischenstände). Modell Sonnet.
- **Android 16/17:** Ziel heute `targetSdk 36` (Android 16), `compileSdk 36`. Prüfen und, wo nötig, nachziehen: Android 17 (API 37) als Ziel, sobald die Werkzeuge es tragen; Rand-zu-Rand-Darstellung (seit Ziel 35 Pflicht: Kopf/Fuß nicht unter Statusleiste und Gestenleiste); vorausschauendes Zurück (seit Ziel 36 an: Android-Zurück in Rahmen, Fenstern, Postfach, Discovery); **große Bildschirme:** ab Ziel 36 ignoriert Android auf Geräten ≥ 600 dp feste Ausrichtung und Größe – die App muss jede Größe und jeden Wechsel tragen.
- **Galaxy Z Fold 7:** UI-Proben in beiden Bildschirmen (Außen etwa 412 × 960, innen etwa 830 × 750 CSS-Pixel), Aufklappen mitten in der Arbeit (Größenwechsel ohne Datenverlust, offene Fenster bleiben), geteilter Bildschirm, Hoch/Quer; Fehler zuerst bei Kopfleiste, Kalender, ✦-Fenster, Postfach, Ablegen-Dialog.
- **Windows 11:** Windows-Bau und Proben in der CI (Runner `windows-latest` ist Windows Server, nicht Windows 11 – das wird benannt), WebView2-Fassung, Fenstergrößen inkl. Andocken, hohe Skalierung (150/200 %), Drucken (S3), Mikrofonwahl.
- **Tempo:** Startzeit bis bedienbar und Bundle-Größe vorher/nachher messen (Proben-Browser mit Drossel „mittleres Handy“), Wegemessung darf nicht bremsen.
- **Am Gerät:** Prüfliste für Klaus (Fold 7 und Windows 11), weil echte Geräte hier nicht laufen; nichts als geprüft melden, was nur gestellt war.
- **Stand 08.12. (2.28.106):** keine eigene Sitzung gelaufen. Erledigt: Ziel und Übersetzung `targetSdk`/`compileSdk` 36; Proben in Handybreite 412 px (Kalender-Kopf, Bibliothek-Regal, ✦ weicht aus, Schriftfeld), Emulator-Proben API 31/35 grün, Windows-Bau grün. **Offen:** Ziel API 37, Fold-7-Innenbildschirm (830 px) und Aufklappen mitten in der Arbeit, geteilter Bildschirm, Windows hohe Skalierung, Startzeit/Bundle-Messung – Prüfliste für Klaus im Abschlussbrief 08.12.
