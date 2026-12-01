# Abschlussbrief 01.12.2026 – „Direkt mit Claude“ K1 und K2

Gebaut im Zweig `ccr-92cf006b-atypxo`, PR #274 (Entwurf). **Nicht zusammengeführt, nicht ausgegeben, Fassung nicht erhöht.**
Die Web-App geht mit `main` von selbst hinaus – zusammenführen nur auf Klaus' Wort. Die nächste freie Fassung nach der Ausgabe der
anderen Sitzung (2.28.88) wäre 2.28.89.

## Ergebnis

- **K1:** ✦ „Mit KI arbeiten“ › „✦ Direkt mit Claude“ mit dem eigenen API-Schlüssel. Claude sieht in der Akte nach (`suchen`,
  `unterlage_lesen`, `uebersicht`). Vor jedem Hinausgehen: Prüfkern („sauber“), Prüfliste, Maske. Schalter „durch die Maske / offen“
  (offen gilt für einen Auftrag). Gesundheit nur nach Ja je Auftrag. Schlüssel und Protokoll verschlüsselt auf dem Gerät. Kosten je
  Auftrag aus der Antwort; Grenzen 0,50 € je Auftrag und 5 € je Tag, änderbar; ist eine erreicht, fragt die App.
- **K2:** Claude schlägt Termin (Frist/Aufgabe), Notiz und Einordnen vor. Die App zeigt eine Karte; erst „Bestätigen“ ändert die Akte,
  danach gibt es „Rückgängig“. Der Kern hat keinen Weg, etwas zu ändern.
- **Modellwahl oben** (Klaus in der Sitzung): Opus 5.5 · gründlich / Sonnet 5.5 · ausgewogen / Haiku 5.5 · günstig; ein Wechsel beginnt
  ein neues Gespräch. Ab Werk Opus 5.5.
- **✦-Fenster schwebend** (Klaus in der Sitzung): am Kopf ziehen, drei Größen (klein = nur die Eingabe wie der kleine Copilot ·
  normal, am Desktop an der Ecke ziehbar · Vollbild), kein dunkler Schleier, die Seite dahinter bleibt bedienbar; der ✦-Knopf lässt
  sich versetzen. Platz und Größe merkt sich das Gerät.
- **Links direkt zur Schlüssel-Seite:** Anthropic im Claude-Fenster, Mistral im Pseudo-Fenster.
- Klaus' Antworten F1–F3, F9, F10 stehen im Plan („Entschieden für K1“). Bilder: `docs/vorschau/direkt-mit-claude-k1/` (neun Stück,
  Handybreite, Beispielfamilie, Antworten gestellt). Einzelheiten und Dateien: `CLAUDE.md`.

## Proben

- `npm run build` grün (alle Fachprüfungen, darin `run-claudekern-tests` 82 und `run-claude-akte-tests` 22)
- Oberfläche: `claude-chat` 14, `claude-vorschlag` 10, `claude-schluessel` 6, `ki-fenster-fliegend` 11; Nachbarn `ki-weg` 5, `app-vorschlaege` 5
- Gegenproben von Hand (Fehler einbauen, Probe muss rot werden): K1 Kern 22/22, Akte 8/8, Oberfläche 3 von 4 (der Internetschalter ist
  doppelt gesichert); K2 Kern und Akte 15/15, Oberfläche 3/3

## Nicht gebaut, nicht geprüft

- **K3 (Mail), V1 („Gibt es Post?“) und der Kern in Private Brain Pro** sind nicht gebaut. K3 braucht für „Entwurf ins Schreibfenster“
  zuerst eine Stelle in Private Brain Pro (Plan M3a); für Private Brain Pro ist zu entscheiden, wie die App ohne Bauschritt das SDK lädt.
- **Nie gegen die echte Schnittstelle und nie am Gerät gelaufen** (kein Schlüssel in der Sitzung). Kosten eines echten Auftrags nicht gemessen.
- Die Maske verdeckt mehr als nötig (in der Beispiel-Abrechnung auch die Hausverwaltung; erfundene Titel gelten als Namen). Sicher, aber
  Claudes Antworten werden dadurch ungenauer. Der Chat nimmt das Profil aus der Akte, nicht die festen Platzhalter der Maske-Profile.
- „offen“ schickt Text, keine Bilder oder PDFs. Gelesen werden die ersten 10 Seiten eines PDFs, höchstens 40.000 Zeichen. Nur Wortsuche.
- Ein bestätigter Termin geht nicht in den verbundenen Kalender und trägt keine Erinnerung. „Rückgängig“ gilt, solange das Fenster offen ist.
- Lehnt das Modell eine Frage ab, antwortet bei Opus und Sonnet ein Ersatzmodell von Anthropic (`fallbacks: "default"`); bei Haiku nicht.
- Landkarte, Hilfe, `lib/app-stand.ts`, `lib/fassungen.ts` nicht nachgezogen (kommt mit der Ausgabe).
- Prüflauf `pruefung` am PR: beim letzten Nachsehen noch nicht fertig.

## Braucht Klaus' Ja (sichtbarer Wortlaut)

1. Die zwei Hälften oben im ✦-Fenster: „Kopieren und einfügen“ | „✦ Direkt mit Claude“.
2. Die neue Zeile in der Datenschutzerklärung zu „Direkt mit Claude“ (Anthropic, Anbieter in den USA, nur mit eigenem Schlüssel).
3. Die Kurzwörter an der Modellwahl (gründlich / ausgewogen / günstig) und ob Opus 5.5 die Vorgabe bleibt.
4. Die Texte der Karten (Vorschlag · Frist …, Bestätigen, Verwerfen, Rückgängig).
5. Das schwebende Fenster: ohne dunklen Schleier, ein Tipp daneben schließt nicht mehr (nur ✕) – so gewollt?

## Stundennachweis (gemessen)

| | UTC | Ortszeit |
|---|---|---|
| Sitzungsbeginn (erste Nachricht) | 14:11 | 15:11 |
| Erste Fassung dieses Briefs (K1, K2) | 15:51 | 16:51 |
| Ergänzt nach dem schwebenden Fenster | 16:13 | 17:13 |

Ein Block ohne Lücke über 30 Minuten, aus dem Sitzungsverlauf. Darin liegen Wartezeiten auf Antworten. Klaus' eigene Angabe geht vor.

## Startauftrag für die nächste Sitzung

```
Repo Meine-Familienakte, dazu Privat-Brain-Pro und Kimhub. Lies CLAUDE.md (Abschnitte „Direkt mit Claude (K1)“ und „Vorschläge von
Claude (K2)“), BRIEF_ABSCHLUSS_2026-12-01_DIREKT-MIT-CLAUDE-K1-K2.md und docs/PLAN_2026-12-01_CLAUDE-ZUGANG.md.
Stand: K1 und K2 liegen im PR #274 (Entwurf, Zweig ccr-92cf006b-atypxo), nicht zusammengeführt, nicht ausgegeben.
1. Klaus' Antworten zu den vier Wortlaut-Punkten im Abschlussbrief einholen; auf sein Wort #274 zusammenführen und als 2.28.89 ausgeben.
2. Mit Klaus' Schlüssel am Gerät prüfen (er trägt ihn selbst in der App ein, nie im Chat): eine Frage, ein Vorschlag, Kosten ablesen.
3. V1 bauen: Werkzeug post_nachsehen („Gibt es Post?“) – Eingang und Pro-Tresor-Fach zählen, je Stück ein Vorschlag als Karte.
4. K3 bauen: Mail suchen und lesen über ProMail; für „Entwurf ins Schreibfenster“ zuerst M3a im Repo Privat-Brain-Pro.
5. Private Brain Pro: den Kern lib/claudekern/ mit Pin nachziehen (TS und erzeugtes JS wie beim Pseudo-Kern); vorher entscheiden,
   wie die App ohne Bauschritt das SDK lädt.
Keine Daten aus der Akte und kein Schlüssel in ein Repo. Proben mit der Beispielfamilie, Claude gestellt (tests/ui/_claude.mjs).
Nichts ausgeben ohne Klaus' Wort. Sitzungseintrag am Ende nach Kimhub.
```
