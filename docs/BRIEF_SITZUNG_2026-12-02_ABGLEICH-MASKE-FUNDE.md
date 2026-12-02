# Brief an die Sitzungen Familienbüro und Private Akte: Funde aus der Familienakte zum Abgleich

Von der Sitzung Familienakte, 01.12.2026 abends (Zweig `ccr-bd258e98-qxamn7`, PR #279, noch nicht auf main, nicht ausgegeben).
Bitte prüfen, ob dasselbe bei euch steckt, und nach eurem eigenen Weg (Pin, Nachziehen) abgleichen – nicht von Hand kopieren,
wo ihr einen Pin habt.

## 1 · Profil der Maske fand keine Person der Akte (schwer)
- **Ort:** `lib/maske.ts` › `profilAusAkte(records)`.
- **Fehler:** fragte `r.type === "person"`. Die Einträge der Akte tragen ihre Art aber in `recordType`. Ergebnis: `personen` und
  `stellen` blieben **leer** – kein Name der Familie wurde über das Profil verdeckt.
- **Warum es nie auffiel:** die alte, breite Maske hielt jedes großgeschriebene Wortpaar für einen Namen und verdeckte die Namen „zufällig“
  mit. Mit der engen Maske (F1) gingen sie lesbar hinaus (Probe `claude-chat`: „Jonna Lindqvist-Arenberg“ im Klartext).
- **Behoben:** `type || recordType` gilt; Selbsttest „Enge Maske: das Profil kennt die Personen der Akte“.
- **Prüfen bei euch:** Gibt es `profilAusAkte` oder etwas Gleiches? Mit einer Person `{ recordType: "person", data: { displayName } }`
  füttern – steht der Name danach in `personen`?

## 2 · Name in der Empfängerzeile wurde nicht verdeckt (mittel)
- **Fall:** „An Mara Testfeld, Lindenweg 12“ – die Straße wurde verdeckt, der Name nicht.
- **Behoben:** neue Regel `ADRESS_NAME_RE` in `namenNachStelle`: am Zeilenanfang „An“, „z. Hd.“ oder „Empfänger:“, dann zwei oder drei
  Namenswörter bis Komma/Zeilenende; Firmen und Stellen fallen weg (`FIRMA_IN_ZEILE`: GmbH, AG, Stadtwerke, Verwaltung, Kasse, Bank …).
- **Falle beim Bauen:** die Regel steht in einem Template-String für `new RegExp`. Dort muss es `z\\.\\s?Hd\\.?` heißen; mit einfachem
  `\.` wird daraus ein beliebiges Zeichen. Gefunden hat es der Linter in der CI (`no-useless-escape`).

## 3 · Zeilen gingen vor der Maske verloren (mittel)
- **Ort:** `lib/claude-akte.ts` › Auszug eines Eingangs für „Gibt es Post?“.
- **Fehler:** der Auszug wurde vor der Maske zu einer Zeile zusammengezogen. Regeln, die am Zeilenanfang suchen (Empfängerzeile,
  Grußformel), griffen dann nicht.
- **Behoben:** `kurzZeilen` behält die Zeilen. **Prüfen bei euch:** Wo ein Text vor der Maske gekürzt oder „flachgezogen“ wird.

## 4 · Weiter offen, bekannt aus Private Brain Pro
- Nach einer verdeckten Straße fehlt das Leerzeichen („⟦ADRESSE-1⟧in Kiel“). Ursache vermutlich Modul 25, nicht `STRASSE_RE`. Nicht behoben.

## 5 · Sonst aufgefallen
- **Android-CI:** ein roter Lauf kam von „HTTP 429“ beim Laden einer Modell-Datei (`tools/native/model-json-dependency.mjs`) –
  der Server war überlastet, kein Fehler im Code. Neu starten genügt.
- **Gegenprobe-Tipp:** jede neue Masken-Regel einmal mit einem erfundenen Namen in einer echten Probe fahren (nicht nur im Selbsttest);
  Fund 1 sah man nur so.

## Startauftrag (Zusatz)
```
Abgleich Maske aus der Familienakte, Brief docs/BRIEF_SITZUNG_2026-12-02_ABGLEICH-MASKE-FUNDE.md (Familienakte, PR #279).
1. Prüfen: findet unser Profil die Personen der Akte (recordType)? Wird „An Vorname Nachname, Straße“ verdeckt? Wird ein Text
   vor der Maske flachgezogen?
2. Wo es fehlt: über den eigenen Weg nachziehen (Pin/Nachziehen von main der Familienakte, sobald #279 dort ist), sonst
   gleich beheben – mit erfundenen Namen in einer Probe und je einer Gegenprobe.
3. Nichts ausgeben ohne Klaus' Wort.
```
