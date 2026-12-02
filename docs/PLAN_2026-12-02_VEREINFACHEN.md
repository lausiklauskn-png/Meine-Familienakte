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
