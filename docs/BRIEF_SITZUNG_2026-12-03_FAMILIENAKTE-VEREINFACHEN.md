# Brief für die Bausitzung Familienakte (ab 03.12.2026) – vereinfachen nach dem Vorbild der Privaten Akte, Kalender fertig

**Nur Repo Meine-Familienakte.** Die Private Akte hat eine eigene, gleichzeitige Sitzung (Brief `Private-Akte/docs/BRIEF_SITZUNG_2026-12-03_BAU-NACH-PLANSITZUNG.md`).
Im Repo Private-Akte hier **nichts ändern**. Arbeitszweig: `claude/privatakte-calendar-improvements-zvsxqb` (PR #286, `main` ist schon hineingeführt).

## Klaus' Linie (02.12.2026 spät)

**Die Private Akte ist das Vorbild, nicht die Familienakte.** Die Familienakte wird verbessert, indem sie übernimmt, was in der Privaten Akte
besser gelöst ist – Gedanke und Bedienung, nicht der Code (die Private Akte ist eine eigene Hülle in reinem JavaScript). Nur wenige Dinge sind
in der Familienakte besser; die bleiben. Regeln aus `docs/PLAN_2026-12-02_VEREINFACHEN.md`: höchstens 2 Tipps bis zu jedem Ziel, ein Wort je
Sache, jeder Knopf springt direkt zum gewählten Kasten, kein zweiter Weg. Keine Erklärsätze (Erklärungen nur hinter „?“).

**Freibrief** wie im Brief der Privaten Akte: selbstständig, ohne Rückfragen, eigene Entscheidungen in `docs/PLAN_2026-12-02_VEREINFACHEN.md`
schreiben („Claude entschieden, Freibrief“), fertige geprüfte Stücke auf `main` (je Stück ein PR), **veröffentlichen erst auf Klaus' Wort**;
am Ende Fassung 2.28.95, signierte Test-APK ohne Veröffentlichen (`android-release.yml` mit `nur_anhang = ja`). Token sparen, nicht an der Qualität.
Sortier-Kern und byte-gleiche Bausteine nie von Hand; `check:herkunft` vor jedem Merge. Keine Codex-Prüfungen.

## Vorbild in der Privaten Akte – wo man nachsieht (nur lesen)

Repo Private-Akte (`main` @ `c32b455`), Datei `app.js` / `app.css` – gezielt mit grep lesen, nicht ganz:
`einrichtenLeiste`, `einrSchritte`, `backupNoetig` (Einrichten-Leiste, Backup-Regeln), `aktenschrank`, `akReihe` (Kästen), Abschnitt „Ordnen durch Ziehen“,
`bereicheOrdnen` (Bereiche sortieren), `seitenleisteZeigen` + CSS `.seitenleiste-knoepfe` (enge Seitenleiste), `frageImFenster`, Export-Ablauf `art === 'export'`.
Plan mit Klaus' Worten: `Private-Akte/docs/PLAN_2026-12-02_RUECKMELDUNG.md` (Punkte 1–20). Vorschauen: `Private-Akte/docs/vorschau/`.

## Abgleich – Antworten auf die Fragen aus dem Stand 2.28.94

| Frage | Antwort (Private Akte, Stand 02.12. spät) |
|---|---|
| Backup mit Fortschritt per Pin in der Privaten Akte? | **Ja.** Klon `familienakte` @ `fa5c607`; die Akte zeigt „Datei n von N“, warnt beim Tresor-Ordner, meldet abgebrochene Backups. |
| „Gerätesynchronisation“ als ein Knopf? | **Nein**, auch dort nicht gebaut (P3 „später“). Keine Vorlage – hier selbst entscheiden (ein Knopf öffnet die Wahl Festplatte/Netz/Paket). |
| Einrichten-Leiste (9) | **Gebaut** und Vorbild: Pillen Tresor · Backup · Spracherkennung · KI-Schlüssel · **Auto-Backup**; rot/grün/grau, lange drücken = grau (nicht bei Pflicht); jede Pille springt **direkt** (Backup → Passwort-Fenster, Auto-Backup → einrichten); Backup rot nur ohne Backup der letzten 30 Tage **und** mit Änderung; „Nein, heute nicht“ = für die Sitzung weg; „✓ Alles bereit“, dann weg. |
| Eigene Kopfleiste (10) | **Nicht gebaut**, in keiner App. Die Private Akte baut sie zuerst (ihr Punkt 9); hier erst danach übernehmen. |
| Tagebuch per Sprache (2) | **Gleich** – die Private Akte nimmt `NotizKnopf`/`tagebuchAusText` über den Klon. Reiter „Erinnerung \| Tagebuch“ fehlt dort noch (wartet auf den Kalender unten). |
| Gesundheit | **Gleich**: keine Abdeckung in der App; zur KI nur der Schalter „Gesundheit verdeckt / frei“ (Co-Pilot der Akte nutzt `GESUNDHEIT_SCHALTER`). |

## Die Liste – der Reihe nach

### 1 · Kalender fertig bauen (PR #286) – Quelle auch für die Private Akte
Plan `Private-Akte/docs/PLAN_2026-12-02_RUECKMELDUNG.md` Punkt 15b–e, Vorschau mit Klaus' Ja: `Private-Akte/docs/vorschau/kalender-ansichten-2026-12-02.html`
(https://claude.ai/artifact/ATc68bgRanpge5zYujXYEb). Stand: Kern `lib/kalender-ansicht.ts` + Probe (6 grün), Datenfelder `bisTag`/`endeZeit`/`farbe`,
Oberfläche `app/mein-kalender.tsx` halb (rot: UI-Probe `erinnerung-aufgabe`). Fertig machen: CSS (`.mk-*` in `app/globals.css`), Farbwahl und von–bis in
`NeuerEintrag` und `app/termin-bearbeiten.tsx`, Handy ohne Text in den Balken, Vollbild, Liste je Zeitraum (rollt in sich), „Alle im Kalender ansehen“ zeigt alles,
UI-Proben anpassen und neue (Ansichten, Balken über Tage, 20 Farben in zwei vollen Reihen, Vollbild). Dann **P7** (Vorschau
`Private-Akte/docs/vorschau/kalender-kaesten-2026-12-02.html`): Kästen einklappbar, Notizen und Tagebuch als Knöpfe oben, „Kalender verbinden“ unten,
Tagebuch-Kasten „letzter Eintrag: …“. **Danach #286 zusammenführen** und der Privaten Akte melden (Brief-Zeile im Plan), damit sie den Klon nachzieht.

### 2 · Einrichten-Leiste wie in der Privaten Akte (Plan Familienakte Punkt 9)
Ersetzt den Kasten „Datentresor & Sicherung“ auf der Startseite. Regeln wie oben (Abgleich). „Zweiter Ort“/„Kopie“ heißt **„Auto-Backup“**.
Backup-Fenster mit „Nein, heute nicht“; **beim Schließen fragen** (Android: zweites Zurück; Windows: Fenster schließen) – nur bei Änderung und ohne Auto-Backup.

### 3 · Startseite wie der Aktenschrank der Privaten Akte (Punkt 5)
Die 7 schnellen Wege kürzen: was im Kopf steht, nicht noch einmal. Kasten „Alles Wichtige an einem Ort“ mit Kästen (Termine & Fristen – klappt auf und
rollt in sich, E-Mails → Postfach direkt, Eingang, Unterlagen), Kästen lange drücken und ziehen (gemerkt), Lebensbereiche sortierbar (A–Z, Nächste Frist,
Meiste Unterlagen, Zuletzt abgelegt, Eigene) und ziehbar. Seitenleiste enger (34 px je Zeile).

### 4 · E-Mail (Punkt 6)
Postfach in einem Tipp; „E-Mail schreiben“ öffnet direkt das Schreibfenster. Fehler „Das Schreibfenster ließ sich nicht öffnen“ suchen
(`app/postfach.tsx`, `public/apps/fa-pbmail-bruecke.js`, Nachricht `fa-pbmail-entwurf`). Hinweis aus der Privaten Akte: dort lag es daran, dass das Postfach
von Private Brain noch verborgen war (`PBLiveMail.entwurf` gibt dann `false`) – erst ins Postfach (`#mail`), dann den Entwurf.

### 5 · Ein Wort je Sache (Punkt 7) – Wörter der Privaten Akte nehmen
Tresor (nicht Datentresor/Sicherheitscenter für dieselbe Sache) · Eingang (nicht Eingangszentrale/Post ansehen) · **Backup** (von Hand) und **Auto-Backup**
(zweiter Ort) statt Sicherung/Vollsicherung · Tagebuch · „Mit KI arbeiten“ (✦). Entscheidung in den Plan schreiben, Proben mitziehen.

### 6 · Gesundheit: Reste entfernen (Punkt 4/11)
`app/health-portal.tsx`: „Gesundheitsinhalt geschützt“/„Vertrauliche Einzelheiten bleiben geschützt“ (protected-dossier), Satz „Gesundheitsbezug … datensparsam“,
Cockpit-Karte „Geschützter Fachbereich“, Hilfe-Thema und Hilfe-Sätze dazu. Nur der KI-Schalter bleibt.

### 7 · Gerätesynchronisation als ein Knopf (Lücke aus Punkt 3)
Ohne bestehenden Abgleich lässt sich heute keiner einrichten. Ein Knopf „Geräte abgleichen“ (z. B. in der Einrichten-Leiste grau, bis gewählt) öffnet die Wahl.

### 8 · Am Ende
Fassung 2.28.95, Test-APK ohne Veröffentlichen, `CLAUDE.md` nachziehen, Abschlussbrief mit Prüfliste für Klaus' Test und Startauftrag.

## Startauftrag (für Klaus)

```
Bausitzung Familienakte. Nur Repo Meine-Familienakte (die Private Akte hat eine eigene Sitzung). Lies zuerst
docs/BRIEF_SITZUNG_2026-12-03_FAMILIENAKTE-VEREINFACHEN.md auf dem Zweig claude/privatakte-calendar-improvements-zvsxqb (PR #286) und arbeite ihn
der Reihe nach ab – mit Freibrief: selbstständig, ohne Rückfragen, Entscheidungen in den Plan, Repo Private-Akte nur lesen, fertige geprüfte
Stücke auf main zusammenführen. Die Private Akte ist das Vorbild. Veröffentlichen erst auf mein Wort; bis dahin Test-APK ohne Veröffentlichen.
Token sparen, aber nicht an der Qualität. Durcharbeiten bis alles erledigt ist, dann Abschlussbrief mit Prüfliste für meinen Test.
```
