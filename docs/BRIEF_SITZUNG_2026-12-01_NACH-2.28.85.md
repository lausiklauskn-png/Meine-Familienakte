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

1. **Gerätetest 2.28.85 mit Klaus** (Android): Postfach öffnen, Konto (Telekom) verbinden, lesen, schreiben mit „Schreibhilfe“/KI,
   „In die Akte“, Internetschalter aus/an, „App ändern“. Befunde zuerst beheben.
2. **Gmail in der Akte:** bei Google einen OAuth-Client „Android“ für `de.familyprojekt.familienakte` anlegen (SHA-1 aus der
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
5. **E-Mail unter Windows** in der Familienakte (Java-Engine von Private Brain Pro, `windows/engine` dort). Erst prüfen, wie die Private
   Akte das macht (dort ebenfalls noch offen).
6. **Nachweise nachtragen** (aus `Datei-Organizer/docs/BRIEF_SITZUNG_2026-12-01_SAMMLUNG.md` Punkt 5): Familienakte
   `docs/VEROEFFENTLICHUNG-2.28.83.json`, Datei-Organizer `docs/VEROEFFENTLICHUNG-0.4.30.json`, Private Akte `docs/VEROEFFENTLICHUNG-0.9.16.md`
   (Läufe und Prüfsummen stehen dort).
7. **Private Akte:** Person/Akte umbenennen und entfernen (Unterlagen bleiben); Unterlagen per langem Druck auf Person/Akte ziehen.
   Erst Vorschau.
8. **Private Brain Pro:**
   - Werkzeug „Auskunft nach Art. 15“ (`BRIEF_SITZUNG_2026-11-29_AUSKUNFT-ART15.md`, Freibrief ohne Vorschau laut Brief). Danach über den
     Mail-Kern auch in Familienakte (Pin `public/apps/pb-mail/` nachziehen) und Private Akte (Klon).
   - Lokaler Assistent L0–L5 (`BRIEF_SITZUNG_2026-11-29_LOKALER-ASSISTENT.md`): L0 braucht Klaus' Ja zur Vorschau.
   - **Widerspruch „Einträge im Katalog“ (Klaus 30.11., Bilder vom Tablet, 1.0.61):** Übersicht zeigt 451, Explorer und Kategorien
     sind leer, der Tipp auf die Kachel führt in den leeren Explorer. Ursache (im Code nachgesehen): die Kachel zählt `CATALOG.length`
     (`index.html`, `kpiFiles`), also auch die Mails aus „Alle Konten“ (`r.mailIndex`); Explorer und Kategorien lassen genau diese
     bewusst weg (`assets/workspace.js`, `entries()`). Vorschlag: Kachel teilt in „Dateien“ und „Mails“ (je eigene Zahl, Tipp auf Mails
     → Mail › Alle Konten, auf Dateien → Explorer); gehört zu E10/E13. Erst Vorschau.
   - Einfachheit E1–E15 (`BRIEF_SITZUNG_2026-11-16_EINFACHHEIT-E1-E15.md`), offen seit 16.11.
9. **Spracherkennung in den übrigen Pro-Apps** (Sammlung Punkt 3: Datei-Organizer, Private Akte, dann Private Brain Pro, Workflow PDF Pro,
   BookLedgerPro), nachdem der Kern steht – byte-gleich mit Pin.
10. **Lokales großes Sprachmodell (LLM)** (Sammlung Punkt 4) – gehört zum Lokalen Assistenten, nach Whisper.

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
