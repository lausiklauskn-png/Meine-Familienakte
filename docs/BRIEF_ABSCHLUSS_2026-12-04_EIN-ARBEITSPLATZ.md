# Abschluss 04.12.2026 – Ein Arbeitsplatz, zwei Fragen (Familienakte, Welle B, Ende dieser Kette)

Auftrag: Klaus 03.12.2026, Sitzungskette „Ein Arbeitsplatz“ (Plan und Kette im Repo Privat-Brain-Pro:
`docs/PLAN_2026-12-03_EIN-ARBEITSPLATZ-ZWEI-FRAGEN.md`, `docs/KETTE_2026-12-03_EIN-ARBEITSPLATZ.md`). Gearbeitet ohne Rückfragen auf frischem
`origin/main` (bd81d3f). PR #296 („Kalender einlesen und Doppelte“, 2.28.98) war offen und wurde nicht angefasst; Kalender-/Einlesen-Code
dort nur gelesen. **Keine Fassung erhöht, nichts veröffentlicht.**

## Regel (steht jetzt oben in `CLAUDE.md`)

Ein Gerät, ein Arbeitsplatz. Jede Kopie auf einem anderen Datenträger. Von Gerät zu Gerät über das Backup. Der Nutzer wählt nur den
Speicher, nie einen Ordner.

## Was gebaut ist

1. **Eigener Unterordner im Tresor / „In den Tresor umziehen“.** Die Familienakte hatte schon ihr eigenes Fach „Familienakte“ im
   gemeinsamen Tresor (Tresor-Paket), aber vorhandene Originale blieben im Aktenordner der App, wenn man den Tresor erst später einrichtete.
   Neu: an der Karte „Gemeinsamer Pro-Tresor“ ein ruhiger Hinweis „n Originale liegen noch außerhalb des Tresors“ mit
   **„In den Tresor umziehen“** (`originaleInTresorUmziehen`, `ausserhalbDesTresors` in `app/local-vault.ts`). Ablauf: jedes Original (und
   seine Scan-Bilder) kopieren → zurücklesen und per Größe/SHA-256 prüfen (`proOriginalLesen`) → erst danach stellt **ein** Register-Schreiben
   die geprüften Dokumente um, und neue Originale gehen künftig in den Tresor. Was nicht geprüft kopiert werden konnte, bleibt unverändert am
   alten Ort und wird mit Grund genannt. Die alten Dateien bleiben im Aktenordner, bis der Nutzer sie löscht. Register und kleine Arbeitsstände
   bleiben im Aktenordner der App (Speicherwege-Regel vom 01.11.; das Backup deckt sie ab).
2. **Backup nur mit Speicherwahl, fester Ordner.** Man wählt den Speicher (irgendein Ordner darauf genügt); die App legt
   **`Familienakte_Backup`** an und sichert nur dorthin (`lib/backup-ordner.ts`, `festerBackupOrdner`). Anzeige „Speicher › Familienakte_Backup“,
   „Anderen Speicher wählen“, Erklärung „anderer Datenträger“ hinter ⓘ. Liegt der gewählte Ordner im Tresor, fragt die App nach (Arbeitsplatz ≠
   Backup). Das **Auto-Backup** (zweiter Ort) nimmt den festen Ordner für Einrichtungen ab jetzt (`fest` in `app/zweiter-ort.ts`); ältere
   Einrichtungen sichern weiter dorthin, wo ihre Sicherungen liegen. Dafür erlaubt der native Aufräum-Befehl (`sicherungEntfernen`, Android
   und Windows) jetzt auch `Familienakte_Backup/Familienakte_Vollsicherung_…` – weiter nur mit Kennungsdatei und passender Kennung.
3. **Einlesen ohne Doppelungen.** „Sicherung einlesen“ / „Wiederherstellung testen“: nur den Speicher wählen – `sicherungFinden` sucht dort und
   in `Familienakte_Backup` und nimmt das jüngste Backup. Zusammenführen war schon kennungsfest (`lib/abgleich.ts`: gleiche Kennung = derselbe
   Eintrag, Dokumente mit gleicher Prüfsumme = dieselbe Datei); neu belegt durch eine Probe: dasselbe Backup zweimal in eine Akte, die dieselbe
   Datei unter anderer Kennung hat → keine Doppelung.
4. **Fehler aus Private Brain Pro 1.0.67 gesucht – hier gefunden.** Zwei Stellen gaben eine Android-Ordnerfreigabe zurück, ohne zu prüfen, ob
   ein anderer Teil denselben Ordner benutzt:
   - `FamilienakteTresorPlugin.ungenutztFreigeben` (Abbruch der Tresor-Wahl, falsches Passwort, Wechsel des Tresors): gab z. B. den Ordner
     zurück, den Backup, zweiter Ort, gemeinsame Festplatte, Eingangsordner oder Modellablage benutzten.
   - `ModellAblagePlugin` (Vorlage aus Mein-Mixarium): gab beim Wechsel der Ablage die alte Freigabe ohne Prüfung zurück – liegt die Ablage
     im Tresor-Ordner, verlor der Tresor den Zugriff.
   Behoben mit `Freigaben.java` (wie `freigabeInGebrauch` in Privat-Brain-Pro PR #194): `inGebrauch` kennt Tresor, Modellablage und jeden
   dauerhaft gemerkten Ordner (eingetragen in `ordnerMerken`/`ordnerOeffnen`, ältere Orte beim nächsten Öffnen); die Tresor-Wahl gibt
   außerdem nie einen Ort zurück, der schon **vor** der Wahl freigegeben war. Die Modellablage bekommt die Prüfung als benannte Abweichung 4
   im Erzeuger `tools/native/modellablage-plugin.mjs` (Vorlage unverändert, Pin neu erzeugt). `ProVaultPlugin` (Kopie aus Private Brain Pro)
   ist in der Akte nicht angemeldet – dort nichts zu tun.
5. **ⓘ statt „?“.** `InfoPopover` zeigt jetzt das i im Kreis (wirkt überall in der App). An den geänderten Stellen stehen Erklärungen nur noch
   hinter ⓘ, Hinweise als ruhige Zeile statt Kasten (Umzug, Empfehlung „Neue Originale im Ordner Familienakte“, „Nur den Speicher wählen“).
6. **PWA/Web:** dieselben Wege (Backup in `Familienakte_Backup`, Einlesen vom Speicher, ⓘ) gelten im Browser (Chrome/Edge mit Ordnerwahl).
   Einen Pro-Tresor gibt es dort nicht, also auch keinen Umzug.

## Proben

- `scripts/run-pro-tresor-dokumente-tests.mjs` 21 (5 neu): Umzug mit einer kaputten Quelle, Umzug mit falsch Zurückgelesenem (nichts
  umgestellt), gesperrt/fremder Tresor, fester Backup-Ordner + jüngstes Backup, zweimal Einlesen ohne Doppelung. **Gegenproben** von Hand:
  ohne Rücklesen → rot; ohne Suche im festen Ordner → 2 rot.
- UI `ein-arbeitsplatz` 8 (neu, Android-Hülle gestellt): Backup nur Speicher, ⓘ, Einlesen vom Speicher, Hinweis ohne Kasten, Gegenprobe
  „kaputt zurückgelesen → nichts umgestellt“, Umzug (32 Originale kopiert und zurückgelesen), ⓘ der Ablage, keine Seitenfehler.
- `check:android` 28 (2 neu: jede `releasePersistableUriPermission` hinter `Freigaben.inGebrauch`; Tresor/Ordner-Plugin verdrahtet).
  **Gegenprobe:** alte ModellAblagePlugin.java → rot („ModellAblagePlugin.java:187“). JUnit `FreigabenTest` (läuft nur in der CI/Gradle).
- `run-zweiter-ort-tests` (Namensmuster mit `Familienakte_Backup/`), `npm run check` grün, `check:herkunft` grün, `tsc` grün.
- UI angepasst und grün: `vollsicherung` 6, `sicherung-verschluesselt` 9, `geraetetest-0212`, `geraetetest-0312`, `zweiter-ort`,
  `pro-tresor`, `pro-tresor-einrichten`, `cloud-ordner` (Stand im PR).

## Benannte Grenzen

- Nichts am Gerät, Java nur in der CI kompiliert. Ob Android auf dem Tablet die Freigabe nach dem Umzug/Abbruch behält, ist ungeprüft.
- Ob der Backup-Speicher wirklich ein **anderer Datenträger** ist, prüft die App nicht (der Browser verrät es nicht); sie sagt es im ⓘ und
  fragt nach, wenn der gewählte Ordner der Tresor selbst ist.
- Hilfe-Themen, Landkarte (`lib/app-stand.ts`) und `lib/fassungen.ts` nicht nachgezogen (keine neue Fassung).
- Ältere Backups in einem früher gewählten Ordner bleiben dort; Einlesen findet sie weiter (gewählter Ordner und `Familienakte_Backup`).

## Bedarf an byte-gleichen Kernen anderer Repos (hier nicht geändert)

- **Mein-Mixarium** `paket/android/ModellAblagePlugin.java.vorlage`: beim Wechsel der Ablage die alte Freigabe nur zurückgeben, wenn die App
  sie nicht anderweitig benutzt (Haken für eine App-eigene Prüfung, z. B. eine überschreibbare Methode `freigabeInGebrauch(String)`). Die Akte
  setzt es bis dahin als Abweichung 4 im Erzeuger ein.
- **Workflow-PDF-Pro, Tresor-Paket** (`Hauptordner`): wie vom Datei-Organizer gemeldet – ein `Family_Projekt_de` ohne `tresorordner.json` gilt
  als ANLEGEN_DARIN; der Name beim Anlegen ist hier weiter `Family-Projekt` (Klaus' Tablet hat `Family_Projekt_de`; gefunden wird am Inhalt).
- **Private Brain Pro** (`ProVaultPlugin` als Kopie in der Akte, nicht angemeldet): nichts nötig.

## Stundennachweis

04.12.2026, eine Sitzung: Plan/Kette lesen, Architektur prüfen, Android-Freigaben, Backup-Ordner, Umzug, ⓘ, Proben, PR – rund 2,5 Stunden.

## Kette

Familienakte fertig – PR siehe unten (Nummer im PR-Titel und im Abschlussbericht der Sitzung). Diese Sitzung ist das Ende ihrer Kette und
startet keine weitere; die Sitzung „Ein Arbeitsplatz: Privat-Brain-Pro“ startet danach Private-Akte.

## Startauftrag für die nächste Sitzung in diesem Repo

```
Familienakte, frisch von origin/main, CLAUDE.md lesen. Gerätetest „Ein Arbeitsplatz“ (04.12.2026) auswerten, sobald Klaus Bilder schickt:
Tresor › „In den Tresor umziehen“, Backup auf SSD/USB (Ordner Familienakte_Backup), Sicherung einlesen vom Speicher, Modellablage im
Tresor-Ordner wechseln (Tresor bleibt erreichbar?), Tresor-Wahl abbrechen (Backup-Ordner bleibt erreichbar?). Keine Fassung erhöhen ohne
Klaus' Wort; PR #296 (2.28.98) vorher klären.
```
