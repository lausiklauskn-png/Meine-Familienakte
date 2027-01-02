# Plan: Abgleich über einen Server für vier Apps (Vorbereitung, nichts gebaut)

Auftrag Klaus, 29.12.2026: gemeinsame Bibliothek von Mein Rezeptbuch und Mein Mixarium sowie Familienakte und Private
Akte über einen Server abgleichen. Jeder wählt: der Server von Family-Projekt oder ein eigener. Beim Server von
Family-Projekt ist alles vorgegeben, niemand muss etwas einstellen. Diese Wahl ist versteckt und nur für einzelne,
ausdrücklich zugelassene Personen. Der Server ist nur eine Brücke: nichts liegt dort länger als 7 Tage.

## Was es schon gibt (nachgelesen 29.12.2026)

| Teil | Stand |
|---|---|
| Server (Repo Datei-Post) mit `briefkasten.mjs` | Fächer mit verschlüsselten Teilen, Zugangscode, Widerruf, Koppeln über vier Ziffern und Prüfzahl. Heute nur für das Portemonnaie, Teile bis 4 MB, 40 MB je Fach, 5 Fächer je Zugang, Aufbewahrung **400 Tage** ab letzter Nutzung |
| App-Seite (Private Akte `src/abgleich.ts`, 0.9.75) | Verschlüsseln, Koppeln, Mischen mit Zähler; die Familienakte zieht sie gepinnt nach (2.28.149) |
| Rezeptbuch, Mixarium | Bibliothek aus Büchern (`Bibliothek/<Buch>.json`), Zusammenführen (`fuehreZusammen`) im gemeinsamen Kern; **kein** Abgleich zwischen Geräten |
| Familienakte | Zusammenführen zweier Akten (`lib/abgleich.ts`) für Sicherung, Paket und WLAN; **kein** Weg über einen Server |

Es wird also nichts neu erfunden: Server und Koppeln werden erweitert, das Mischen ist in jeder App da.

## Regeln

1. **Brücke, kein Speicher.** Jedes Gerät hat immer alles. Ein Teil verschwindet vom Server spätestens 7 Tage nach dem
   Hochladen. Vorher nur, wenn alle verbundenen Geräte es abgeholt haben.
2. **Verfallen ist nie Verlust.** Fehlt auf dem Server etwas, das ein Gerät noch braucht, meldet es das; das andere legt es
   beim nächsten Öffnen noch einmal hin. Abgeglichen wird, sobald beide Geräte innerhalb von 7 Tagen nacheinander offen sind.
3. **Verschlüsselt auf dem Gerät.** Der Server sieht Größe, Zeit und IP-Adresse, nie Inhalt, Namen oder Schlüssel.
4. **Jede Person hat ihr eigenes Fach.** Niemand sieht Daten eines anderen, auch der Betreiber nicht.
5. **Der versteckte Knopf ist nur Ordnung, kein Schutz.** Geschützt wird durch den Zugangscode: ohne Code nimmt der Server
   nichts an, auch wenn jemand den Knopf findet. Ein Code gilt für eine Person und alle vier Apps und ist jederzeit
   widerrufbar; der Widerruf löscht ihre Teile auf dem Server, nie etwas auf ihren Geräten.
6. **Nichts wird still überschrieben oder gelöscht.** Haben beide Geräte dasselbe geändert, wird gefragt.
7. Kein Schlüssel für eine KI und keine Zugangsdaten gehen je mit.

## Bedienung

- **„Handy und Tablet abgleichen“** (ab Werk aus), in allen vier Apps an derselben Stelle: Einstellungen › Sicherung.
- Sichtbare Wahl: **„Eigener Server“** mit Adresse und Zugangscode.
- **Langes Drücken auf die Überschrift** (etwa 3 Sekunden) zeigt zusätzlich **„Server von Family-Projekt“**. Adresse und alles
  Übrige sind vorgegeben, es fehlt nur der Zugangscode. Mit dem Einladungslink ist auch der schon ausgefüllt.
- Zweites Gerät: vier Ziffern und Prüfzahl, wie heute im Portemonnaie.
- Am Server gibt es für den Betreiber **„Person zulassen“**: Name (nur für ihn lesbar), Einladungslink, belegter Platz, „Zugang entziehen“.

## Eigener Server

Zuerst dieselbe Server-Software auf dem Server des Nutzers (Adresse und Zugangscode, sonst nichts). WebDAV (z. B. Nextcloud)
erst danach und nur in den Android- und Windows-Apps: Aus dem Browser lassen die meisten dieser Server fremde Seiten nicht zu.

## Schritte

| | Was | Wo |
|---|---|---|
| 1 | Aufbewahrung 7 Tage je Teil, Zugang je Person für alle Apps, Platzgrenze je Person, Einladungslink, Quittung je Gerät, „brauche ich noch einmal“ | Datei-Post |
| 2 | App-Seite als gemeinsamer Baustein mit einer Quelle und Pin; Serverwahl samt verstecktem Knopf | aus `src/abgleich.ts` der Privaten Akte |
| 3 | Bibliothek abgleichen: Bücher, Rezepte bzw. Getränke, Bilder. Klein und überschaubar, darum zuerst | Rezeptbuch, dann Mixarium |
| 4 | Verzeichnis der Akte: Einträge, Personen, Termine, Notizen | Familienakte, dann Private Akte |
| 5 | Unterlagen selbst (PDF, Fotos), in Portionen, die unter der Platzgrenze bleiben | Familienakte, dann Private Akte |

Vor Schritt 1 am Server messen, wie viel Platz frei ist. Danach richtet sich die Grenze je Person.

## Offen und zu beachten

- Das Portemonnaie sagt heute „nach 400 Tagen“ (App, Datenschutzseiten, Server). Mit 7 Tagen für alles ändern sich diese Texte.
- Die Datenschutzseiten aller vier Apps brauchen einen Abschnitt; Wortlaut nur mit Klaus' Ja. Mit dem ersten zugelassenen
  Freund liegen Daten einer anderen Person auf dem Server. Bei wenigen Freunden bleibt das überschaubar; für Kunden oder
  Firmen braucht es vorher eine rechtliche Prüfung.
- Gelöschtes: Heute löscht das Zusammenführen nie. Für den Abgleich braucht es eine Marke „herausgenommen“, wie im Portemonnaie,
  sonst kommt Gelöschtes vom anderen Gerät wieder.
- Laufende Nummern (PER-000001 …) sind je Gerät verschieden; der Abgleich erkennt Einträge an einer festen Kennung.
- Ein verlorenes Gerät: abmelden und den Schlüssel erneuern; das heutige Koppeln kennt noch keinen Schlüsselwechsel.
- Abgeglichen wird nur bei offener App.
- „Gemeinsame Bibliothek“: Bücher zwischen Personen teilen ist hier noch nicht enthalten (Frage an Klaus).
