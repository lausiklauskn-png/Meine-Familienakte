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
      Vorschlag: alles in der App lesbar wie jede andere Unterlage; nur auf dem Weg zur KI die Maske. Offen bei Klaus: die heutige
      KI-Sperre „Gesundheit gesperrt, je Auftrag nach Ja“ (`lib/claude-akte.ts`, ✦-Fenster) – fallen lassen (nur Maske) oder behalten?
