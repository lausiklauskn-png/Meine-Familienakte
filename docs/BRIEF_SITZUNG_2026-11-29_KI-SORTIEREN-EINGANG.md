# Brief: Eingang der Familienakte mit großer KI sortieren, pseudonymisiert (Stand 28.11.2026)

Klaus ist kein Programmierer: Deutsch, Schritt für Schritt, bei jedem Befehl sagen, auf welcher Maschine er läuft.

## Auftrag (Klaus 2026-11-28, gekürzt)

*„Könnte man Datei-Organizer und PseudoDoc verbinden in der Familienakte, sodass der Datei-Organizer den PseudoDoc-Bauplan
integriert oder mit ihm verschmilzt? Dass er Dateien, die hier hineinkommen, erst PseudoDoc — halt nur diesen Hin- und
Rückweg.“* — *„Vor allen Dingen meine ich den in der Familienakte integrierten Datei-Organizer … ich weiß nicht, inwieweit er
integriert ist.“*

## Wie weit der Organizer hier integriert ist (nachgesehen 28.11.2026, `origin/main` 1276e58)

| Teil | Wo | Stand |
|---|---|---|
| **Sortier-Kern**, 16 Dateien byte-gleich | `lib/sortierkern/`, Pin `HERKUNFT.json` (Organizer @ `7c69419`, 21.11. = neuester Kern dort) | im Eingang: `lib/sortier-vorschlag.ts` → `siebe()`, ab 200 Zeichen Text Bereich, Absender, Frist |
| Übernahme eines Organizer-Ordners | `lib/organizer-uebernahme.ts`, `scanSelectedInbox` in `app/health-portal.tsx` | liest `organizer-index.json` |
| Discovery-Seite | `public/discovery/`, Pin | in der Hilfe |
| **Die Organizer-App selbst** (Siebe Klick für Klick, Baum) | — | **nicht drin** |

## Wie weit PseudoDoc hier integriert ist

| Teil | Wo | Stand |
|---|---|---|
| Maske (Platzhalter) | `lib/maske.ts` über Modul 25 | **Quelle ist hier**; PseudoDoc übernimmt sie mit Pin (`bausteine.json` dort) |
| Pseudo-Fenster, Aufträge, Zurückführen | `app/pseudo-knopf.tsx`, `lib/pseudo-auftraege.ts`, `app/pseudo-auftrag-speicher.ts` | eigene Fassung „nach dem Muster PseudoDoc“ (2.28.69) |
| Pseudo-Kern von PseudoDoc (Auftrag über viele Dateien, Pakete, **Rückweg-Prüfung**, Bereinigen) | PseudoDoc `lib/pseudo/` | **nicht drin** |

**Daraus folgt:** Die Bausteine liegen alle schon hier oder nebenan; es fehlt die Verbindung im Eingang. Es wird **nicht** die
ganze Organizer-App eingebaut und kein drittes Pseudo-Fenster.

## Was gebaut wird

Im Eingang (`health-portal.tsx`, dort wo der Kern heute Vorschläge macht) ein Knopf **„Mit großer KI sortieren“** für die
Dateien, die gerade hereingekommen sind:

1. **Hinweg:** jede Datei geht zuerst durch das Pseudonymisieren (Maske hier, gleiche Platzhalter über alle Dateien des Stapels).
   Firmen- und Behördennamen bleiben stehen, Personendaten gehen weg. Hinaus geht nur Text, nie die Originaldatei.
2. **Auftrag:** Bereiche der Familienakte (feste Liste) und die Fachregel des Organizers (`docs/FACHREGEL.md` dort, mit Pin) plus Antwortformat.
3. **Weg zur KI:** wie im Pseudo-Fenster heute (Zwischenablage + Seite öffnet sich; Claude, ChatGPT, Gemini; Mistral nur mit
   eigenem Schlüssel wie heute). Kein neuer Netzweg.
4. **Rückweg:** Sortierplan zurück (je Datei-Kennung `bereich`, `zweitbereich`, `fristen`, `begruendung`, `sicher`), echte
   Angaben wieder hinein, **mit der Rückweg-Prüfung** (Platzhalter übrig/erfunden/fehlt, neue Links, unsichtbare Zeichen).
5. **Bestätigen:** die Vorschläge erscheinen genau da, wo heute die Kern-Vorschläge stehen, mit Kennzeichen „große KI“ neben
   „Kern“. Klaus ändert und bestätigt; erst dann wird eingeordnet und eine Frist angelegt.
6. **Lernen:** jede Bestätigung und Korrektur wird ein Lehrfall für den Sortier-Kern, nur auf dem Gerät (Tresor).

## Bauweise (verbindlich)

- **Eine Quelle je Teil:** Plan-Format, Prüfung des Plans und Rückweg-Prüfung entstehen **im Datei-Organizer bzw. in PseudoDoc**
  als Kern ohne Oberfläche und kommen mit Pin hierher (`tools/sortierkern-nachziehen.mjs` erweitern). Die Oberfläche baut die
  Familienakte in ihrem Design. Die Maske bleibt hier die Quelle.
- **Der Plan ist Daten, nie Anweisung.** Nur erwartete Felder, Bereiche nur aus der festen Liste, alles andere verworfen und gemeldet.
- **Lehrfälle nie in ein Repo**, auch nicht pseudonymisiert.
- Das Pseudo-Fenster bleibt; es bekommt die Rückweg-Prüfung über denselben Kern (gleicher Schritt, kein zweiter Weg).

## Reihenfolge (Schätzung, keine Messung)

| Stufe | Inhalt | Erfolgsmerkmal | Stunden |
|---|---|---|---|
| F0 | Vorschau Knopf im Eingang + Vorschlagsliste „große KI“; **Klaus' Ja** | Ja | 2–4 |
| F1 | Kern nachziehen (Plan-Format, Plan-Prüfung, Rückweg-Prüfung), sobald Organizer S1 und PseudoDoc-Kern bereitstehen | Pins grün | 4–8 |
| F2 | Hinweg aus dem Eingang über die Maske, Auftrag, Klick zur KI | erfundener Stapel geht pseudonymisiert hinaus, keine echten Angaben im Text (Probe) | 10–15 |
| F3 | Rückweg, Vorschläge im Eingang, Bestätigen, Frist anlegen | Stapel sortiert eingeordnet, Fristen angelegt | 10–20 |
| F4 | Lehrfälle aus Korrekturen | Lehrfälle im Tresor, Kern nutzt sie | 8–15 |
| | **zusammen** | | **34–62 h** |

Reihenfolge im Netz: zuerst Organizer S0a–S2 (dort entsteht das Plan-Format), dann hier F1–F3. F0 geht sofort.

## Benannte Grenzen

- Pseudonymisiert ist nicht anonym; für Unterlagen anderer Familienmitglieder braucht es deren Einverständnis.
- Gesundheitsdaten (Art. 9) gehen nur pseudonymisiert hinaus und nur auf Klaus' Tipp.
- Bekannte Masken-Lücke (Telefonnummer mit Satzpunkt, 14.11.) vor F2 prüfen.
- Nächste freie Fassung 2.28.80; nichts ausgeben ohne Klaus' Wort.

## Startauftrag zum Einfügen (neue Sitzung im Repo Meine-Familienakte)

```
Lies CLAUDE.md und docs/BRIEF_SITZUNG_2026-11-29_KI-SORTIEREN-EINGANG.md. Baue im Eingang der Familienakte den Weg „Mit großer
KI sortieren“: neue Dateien erst pseudonymisieren (Maske hier), mit Bereichen und Fachregel an eine große KI (Klick wie im
Pseudo-Fenster), Sortierplan zurück mit Rückweg-Prüfung, Vorschläge im Eingang neben denen des Kerns, ich bestätige.
Zuerst F0 als Vorschau-Link und warte auf mein Ja. Plan-Format und Prüfungen kommen mit Pin aus Datei-Organizer und PseudoDoc,
nichts nachbauen. Kein neuer Netzweg, Lehrfälle nur auf dem Gerät. Frisch von origin/main, selbst mergen, nichts ausgeben
ohne mein Wort. Am Ende Abschlussbrief, Kimhub-Eintrag und Brief für die nächste Stufe.
```
