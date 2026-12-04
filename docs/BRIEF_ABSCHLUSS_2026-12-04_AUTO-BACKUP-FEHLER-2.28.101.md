# Abschluss 04.12.2026 – Auto-Backup-Fehler leichter beheben (Familienakte 2.28.101)

Auftrag: Abgleich-Sitzung nach Klaus' Test am Tablet (04.12. 16:00: „Oh Mann, wie sollen andere drauf kommen?“). Fehler „Backup FamAkte nicht erreichbar“
bzw. „kam beim Zurücklesen nicht unverändert an“; der Weg zum neuen Ordner lag hinter „Mehr“, oben standen zwei lange rote Kästen ohne Knopf.

## Was gebaut ist

1. **Eine Meldung statt zwei:** ein Fehlschlag (selbsttätig oder „Jetzt sichern“) meldet `fehlerMeldung` in `app/zweiter-ort-karte.tsx` – „Auto-Backup nach „Ort“
   ist nicht erreichbar / ging nicht.“ plus der Satz, wohin. Die Meldung trägt `issue: "auto-backup"`, eine neue derselben Art ersetzt die alte; eine gelungene
   Sicherung ersetzt sie durch einen Hinweis, der von selbst geht.
2. **Knopf in der Meldung:** Meldungen können einen Knopf tragen (`knopf: { text, ereignis }` in `lib/ui-activity.ts`, gezeichnet in `app/ui-activity.tsx`, am Handy
   unter dem Text). „Ordner neu wählen“ sendet `ORT_NEU_WAEHLEN`; `app/health-portal.tsx` springt zu „Tresor & Backup“ › Auto-Backup und `zweiterOrtNeuAnfordern()`
   öffnet dort die Ordnerwahl (bei „verschlüsselt“ danach das Passwort wie beim Einrichten).
3. **An der Karte:** bei Fehler steht „Anderen Ort wählen …“ vorn neben „Jetzt sichern“ (Hauptknopf), darunter `WOHIN`: „Neuer Ort: ein anderer Datenträger als der
   Pro-Tresor – USB-Stick oder Tabletspeicher, keine Cloud.“ Unter „Mehr“ bleibt der Knopf zusätzlich.

## Proben

- UI `zweiter-ort` 14 grün (3 neu: eine Meldung mit Ort/Satz/Knopf, Knopf an der Karte vorn, Sprung aus einer anderen Seite öffnet die Wahl). Gegenprobe mit altem
  Stand der fünf Dateien: 4 der neuen/angepassten Schritte rot (dazu 2 Folgefehler „Synchron halten“, weil die Seite woanders stand).
- Grün: `npm run check`, tsc, eslint (0 Fehler), UI `pro-tresor`, `uebersichtlich`, `vereinfachen-0212`, `kopieren`, `person-kontakt`, `geraetetest-0212`,
  `zurueck-und-hinweise`, `geraetetransport`, `eingang-sichern`, `eingang-pruefung`, `ein-arbeitsplatz`, `einrichten`.

## Ausgabe

PR #303 → main `0380ecf`. Veröffentlicht 04.12.: Android (Lauf 47379003478), Windows (47379008022), beide `server=ja` mit Prüfung von außen grün,
Marktplatz `v2.28.101` (47383071641). Downloads anonym geladen, SHA-256 = SHA256SUMS; Nachweis `docs/VEROEFFENTLICHUNG-2.28.101.json`.
Zugleich Nachweis 2.28.100 (`docs/VEROEFFENTLICHUNG-2.28.100.json`).

## Benannte Grenzen

- Am Gerät ungeprüft. Ob die Ordnerwahl nach dem Sprung im Browser ohne zweiten Tipp aufgeht, hängt an der Nutzergeste (Android-App: eigenes Fenster, kein Problem);
  geht sie nicht auf, steht der Knopf „Anderen Ort wählen …“ vorn an der Karte.
- Der Grund des Fehlers steht nicht mehr in der Meldung, nur in der Karte („Letzte Sicherung nicht gelungen: …“).

## Stundennachweis

04.12.2026, Teil derselben Sitzung wie 2.28.100: rund 1 Stunde.

## Startauftrag für die nächste Sitzung in diesem Repo

```
Lies CLAUDE.md. Stand: 2.28.101 (Auto-Backup-Fehler mit Knopf) ist ausgegeben, nicht erneut auslösen; nächste 2.28.102.
Warte auf Klaus' Gerätetest am Tablet: Auto-Backup-Ort abziehen → oben eine Meldung mit „Ordner neu wählen“ → Wahl öffnet sich → USB/Tabletspeicher wählen.
```
