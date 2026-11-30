# Brief nächste Sitzung: offene Punkte nach Familienakte 2.28.85 (Stand 30.11.2026)

Klaus ist kein Programmierer: Deutsch, Schritt für Schritt, Knöpfe statt Befehle.
**Qualität vor Menge (Klaus 30.11.):** Die Sitzung entscheidet selbst, wie viel sie schafft. Wird es zu viel, schreibt sie einen Brief
für die nächste Sitzung und hört sauber auf, statt sich zu quälen. Jede sichtbare Änderung erst als Vorschau; veröffentlichen nur auf
Klaus' Wort. Codex ist raus. Sparsam mit Tokens. Mein Rezeptbuch und Mein Mixarium laufen in einer eigenen Sitzung
(`docs/BRIEF_SITZUNG_2026-12-01_WHISPER-REZEPTBUCH-MIXARIUM.md`) – hier nicht anfassen.

## Was in der Sitzung 30.11. entstand (Familienakte PR #260, Fassung 2.28.85)

- „App ändern“: Vorschläge merken, bündeln, verdeckt teilen (`lib/app-vorschlaege.ts`, `app/app-vorschlaege.tsx`).
- **E-Mail in der Akte (Android):** Postfach von Private Brain Pro unverändert unter `public/apps/pb-mail/` (Pin, `tools/pbmail-nachziehen.mjs`),
  Vollbild (`app/postfach.tsx`), Aussehen der Akte (`public/apps/fa-pbmail-thema.css`), „In die Akte“ → Eingang (`fa-pbmail-bruecke.js`).
  MainActivity erbt von der aus Private Brain Pro, nur ProMail/ProLinks zugelassen; Internetschalter gilt auch für Mail (`FamilyNetz.java`);
  Windows/Modell-Probe nehmen ihr eigenes `windows/java/.../AppNetwork.java`. Einzelheiten in `CLAUDE.md` (Abschnitt „E-Mail in der Akte“).

## Offene Punkte (Reihenfolge = Vorschlag)

1. **Gerätetest 2.28.85 mit Klaus** (Android; Klaus 30.11.: Postfach läuft am Tablet mit T-Online und info@family-projekt.de;
   Gmail brach ab, weil der Google-Eintrag „Android“ fehlte – Anleitung im Chat gegeben, Paket `de.familyprojekt.familienakte`,
   SHA-1 `DA:70:27:EC:DD:76:9C:F1:60:F4:25:3C:52:19:C1:4A:2F:30:58:51`; Gmail hat im Postfach keinen App-Passwort-Weg). Weiter prüfen: Postfach öffnen, Konto (Telekom) verbinden, lesen, schreiben mit „Schreibhilfe“/KI,
   „In die Akte“, Internetschalter aus/an, „App ändern“. Befunde zuerst beheben.
2. ~~**Gmail in der Akte:**~~ **Erledigt 30.11.:** Klaus hat den Google-Eintrag „Android“ angelegt; Gmail läuft in der Akte mit der richtigen Anzahl Mails. Ursprünglich: bei Google einen OAuth-Client „Android“ für `de.familyprojekt.familienakte` anlegen (SHA-1 aus der
   Signier-Identität, Lauf „Dauerhafte Familienakte-Signieridentität“ › check). Nur mit Klaus, Schritt für Schritt. Bis dahin Gmail mit
   App-Passwort.
3. **„Alle Konten“ legt ein Verzeichnis auf dem Gerät an** (Kopfzeilen und Text der letzten 12 Monate, wie in Private Brain Pro). Klaus hatte
   „gelesene Mails nur beim Anbieter“ gesagt, wollte aber das Postfach 1:1 mit „Alle Konten“/„Nach Absender“/„Aufräumen“. Einmal fragen,
   ob das so bleibt; sonst `native-mail-index.js` aus `public/apps/pb-mail/index.html` nehmen (dann fallen diese drei weg).
4. **Spracherkennung auf dem Gerät (Whisper) in der Familienakte** – Vorschau `docs/vorschau/spracherkennung-geraet.html`, Klaus' Ja mit
   Entscheidungen: ab Werk Google, „Auf dem Gerät“ wählbar sobald eine Stufe geladen ist; Stufen Klein/Mittel (empfohlen, Tab S6)/Groß
   (am Tablet „knapp“); Speicherort App oder SD; Erklärtexte hinter „i“ im Kreis; Testfeld mit festem Satz, **nur echte Messwerte**.
   Lader und Gerätecheck der Bedeutungs-Modelle wiederverwenden (`FamilyModels.java`, `app/browser-modelle.ts`). Den Kern einmal bauen
   (gemeinsam mit der Rezeptbuch/Mixarium-Sitzung abstimmen: dort entsteht der dritte Weg in Sage Modul 21 – nicht doppelt bauen;
   zuerst `git log` in Sage-Protokol, Mein-Rezeptbuch lesen). Android, dann Windows, dann PWA.
5. **E-Mail unter Windows** in der Familienakte (Java-Engine von Private Brain Pro, `windows/engine` dort). Gmail braucht dort einen
   Google-Eintrag vom Typ „Desktop“ (ohne Fingerabdruck); prüfen, ob der vorhandene „Private Brain Pro Windows“ (Projekt `privat-brain-pro`)
   mitbenutzt werden kann, sonst mit Klaus einen eigenen anlegen.
   **Mit prüfen (Klaus 30.11.): Mail unter Windows in allen Pro-Apps.** Private Brain Pro Windows hat Mail nativ (Java-Engine, Google-Eintrag
   „Desktop“ seit 23.10.) – mit Klaus am PC bestätigen (Telekom, info@, Gmail). Private Akte Pro Windows nimmt Private Brain laut deren
   `CLAUDE.md` noch als Web-Seite (Mail nur über eigenen Mail-Dienst, keine Geräte-Mail) – dort fehlt die Windows-Mail wie in der
   Familienakte; beide auf demselben Weg nachziehen (einmal bauen, dann in beide). Erst prüfen, wie die Private
   Akte das macht (dort ebenfalls noch offen).
6. **Nachweise nachtragen** (aus `Datei-Organizer/docs/BRIEF_SITZUNG_2026-12-01_SAMMLUNG.md` Punkt 5): Familienakte
   `docs/VEROEFFENTLICHUNG-2.28.83.json`, Datei-Organizer `docs/VEROEFFENTLICHUNG-0.4.30.json`, Private Akte `docs/VEROEFFENTLICHUNG-0.9.16.md`
   (Läufe und Prüfsummen stehen dort).
7. **Private Akte:** Person/Akte umbenennen und entfernen (Unterlagen bleiben); Unterlagen per langem Druck auf Person/Akte ziehen.
   Erst Vorschau.
   **Private Akte Pro vollständig (Klaus 30.11.: „von vornherein so vorgesehen“):** APK und Windows-App mit allem drum und dran; eng
   integriert sind Workflow PDF, Private Brain (mit Mail), Portemonnaie und Datei-Organizer – unter Windows fehlt davon heute die
   Geräte-Mail (Private Brain dort nur als Web-Seite, siehe Punkt 5); jedes integrierte Tool in beiden Fassungen prüfen und Lücken nennen.
   **Familienbüro ist nicht integriert** (eigene App, AGPL). In der Privaten Akte dafür eine Karte „Familienbüro“: kurz erklärt, was es
   ist, mit Bildern, Links zum Herunterladen (Pro: APK und Windows, dazu die Web-App), wer will, holt es sich. Wer mit einem anderen
   Büro-Programm arbeitet, kann stattdessen dieses in der Privaten Akte verknüpfen – so wie heute das Familienbüro verknüpft ist
   (`RAHMEN`/Aufruf in `app.js` der Privaten Akte nachsehen). Erst Vorschau.
8. **Private Brain Pro:**
   - Werkzeug „Auskunft nach Art. 15“ (`BRIEF_SITZUNG_2026-11-29_AUSKUNFT-ART15.md`, Freibrief ohne Vorschau laut Brief). Danach über den
     Mail-Kern auch in Familienakte (Pin `public/apps/pb-mail/` nachziehen) und Private Akte (Klon).
   - Lokaler Assistent L0–L5 (`BRIEF_SITZUNG_2026-11-29_LOKALER-ASSISTENT.md`): L0 braucht Klaus' Ja zur Vorschau.
   - Einfachheit E1–E16: eigener Plan unten (Abschnitt „Plan Einfachheit“).
9. **Spracherkennung in den übrigen Pro-Apps** (Sammlung Punkt 3: Datei-Organizer, Private Akte, dann Private Brain Pro, Workflow PDF Pro,
   BookLedgerPro), nachdem der Kern steht – byte-gleich mit Pin.
10. **Lokales großes Sprachmodell (LLM)** (Sammlung Punkt 4) – gehört zum Lokalen Assistenten, nach Whisper.

## Plan Einfachheit E1–E16 (Private Brain Pro, Stand 1.0.61 am 30.11. geprüft)

Grundlage: Privat-Brain-Pro `BRIEF_SITZUNG_2026-11-16_EINFACHHEIT-E1-E15.md` (Klaus' Antworten je Punkt), Übersicht als Bild:
Familienakte-Sitzung 30.11. (`einfachheit-e1-e15.html`, nicht im Repo). Seit 16.11. ist **kein** Einfachheit-Punkt gebaut worden
(git log Privat-Brain-Pro). Geprüft am Code 30.11.: **noch aktuell** E4 („weitergeben“ 6×, „An Pro-App …“, „ablegen“), E5 („Tresorordner“
noch sichtbar, z. B. „Tresorordner sperren“, „In den Tresorordner legen“), E6 (getrennte Knöpfe „An Familienakte“, „An BookLedgerPro“,
„Original teilen“), E7 (Mond noch eigener Ort), E10 (Überschrift „Explorer“ unter dem Reiter „Dateien“, Bild 30.11.), E11 (Start heißt
noch „Was möchtest du finden?“ ohne Bubbles). **Nicht einzeln nachgeprüft, vermutlich offen:** E1, E2, E3, E8, E9, E12–E15 – vor dem
Bau in der App nachsehen und im Plan abhaken, was es nicht mehr gibt.

**Neu E16 (Klaus 30.11., Bilder vom Tablet):** Übersicht „Einträge im Katalog 451“, Explorer und Kategorien leer, Tipp auf die Kachel
führt in den leeren Explorer. Ursache: die Kachel zählt `CATALOG.length` (`index.html`, `kpiFiles`) samt Mails aus „Alle Konten“
(`r.mailIndex`), Explorer/Kategorien lassen sie bewusst weg (`assets/workspace.js`, `entries()`). Vorschlag: Kachel geteilt „Dateien n ·
Mails m“, Tipp auf Mails → Mail › Alle Konten, auf Dateien → Dateien.

**Klaus 30.11.: einverstanden mit diesem Plan und allen Vorschlägen (E1–E16, auch E16); „Ja“ heißt: Vorschlag angenommen.**
Eine Vorschau braucht es nur noch, wo die Sitzung selbst entscheidet (E2, die Bubble-Variante bei E11) – sonst gleich bauen.

Reihenfolge (je Schritt: bauen → Probe rot/grün + Gegenprobe;
keine Funktion geht verloren; DE/EN/RU/PL; gepinnte Bausteine nicht hier ändern):
1. Wörter: E4 „Teilen“, E5 „Pro-Tresor“ (Ort/Name von selbst), E10 „Dateien“/„Mail“.
2. E16 Kachel Dateien/Mails (klein, sofort sichtbar).
3. Dateien und Kategorien: E1, E2 (Sitzung entscheidet, Sortierung nicht verletzen), E3.
4. Teilen: E6 mit E13 (ein Knopf mit Zielwahl, jede Rückmeldung mit Grund).
5. Einstellungen: E7 (Mond/Sonne hinein), E8, E9, E12.
6. Start: E11 „Was möchtest du tun?“ mit Bubbles.
7. Fleiß: E14 Übersetzen, E15 Tastatur/Vorlesen.
Danach Private Brain Pro 1.0.62 ausgeben (nur auf Klaus' Wort) und den Klon in der Privaten Akte sowie die Mail-Seite der
Familienakte (`tools/pbmail-nachziehen.mjs`) nachziehen.

## Hinweise aus dieser Sitzung

- `waitForFunction(async …)` wartet nicht – in UI-Proben in einer Schleife abfragen.
- Der Prüflauf „pruefung“ dauert rund 40 min; jeder neue Stand startet ihn neu – Nebensachen (Briefe, Vorschauen) erst nach einer Ausgabe einchecken.
- Die Mail-Seite ist vom Lint ausgenommen (`eslint.config.js`) wie die übrigen Klone.
- Neue Pro-Plugins: Namen gegen die der Akte prüfen (ProNetwork/ProDevice/ProSpeech gibt es doppelt; die Akte gewinnt über `registerPlugin`).

## Startauftrag zum Einfügen

```
Neue Sitzung (Repos Meine-Familienakte, Privat-Brain-Pro, Private-Akte, Datei-Organizer).
Lies im Repo Meine-Familienakte docs/BRIEF_SITZUNG_2026-12-01_NACH-2.28.85.md und arbeite die offenen Punkte der Reihe nach ab.
Qualität vor Menge: entscheide selbst, wie viel du schaffst; wenn es zu viel wird, schreib einen Brief für die nächste Sitzung.
Sichtbares erst als Vorschau. Veröffentlichen nur auf mein Wort. Codex ist raus. Mein Rezeptbuch und Mixarium laufen woanders.
Sparsam mit Tokens.
```
