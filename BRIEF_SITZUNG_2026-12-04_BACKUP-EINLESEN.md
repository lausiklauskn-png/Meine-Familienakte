# Nächster Auftrag: „Backup einlesen“ – Laufanzeige und doppelte Termine (Klaus 03.12.2026, abends)

Gerätetest am Tablet (DeX) in der **Private Akte Pro 0.9.30**: ein verschlüsseltes Backup der Familienakte eingelesen.
Klaus: „Beim Backup einlesen ist wieder kein Aktivitätsanzeige … Nur der Text. Wenn es mehrere größere Dateien sind, dann denkt
man, es ist abgestürzt. Des Weiteren werden auch Termine mit hereingezogen … Es werden Doppeltermine angelegt. Was natürlich nicht
sein kann. … Notiere das, ist das nächste für den nächsten Auftrag.“ (Bilder hat Klaus; nicht ins öffentliche Repo, sie zeigen
persönliche Termine.)

## 1. Laufanzeige beim Einlesen

- Nach „Prüfen und hereinholen“ sofort drei drehende Punkte (wie die Ladezeile der Pro-Apps), dazu „Datei n von N“ und ein
  Balken – schon während der Schlüssel aus dem Passwort gerechnet wird (PBKDF2 600 000 dauert am Tablet Sekunden).
- Knopf während des Laufs gesperrt, Fenster bleibt offen, am Ende ein Satz mit dem Ergebnis.
- Gilt für Private Akte und Familienakte (gleicher Weg). **Private Brain Pro 1.0.67** zeigt die Ladezeile mit Prozent erst nach
  dem Öffnen des Schlüssels – dieselbe Lücke (Kopf lesen, Schlüssel rechnen) dort mit schließen (`native/native-sicherung.js`, `einlesen`).

## 2. Keine doppelten Termine (und keine doppelten Einträge)

- Befund: „Termine & Fristen“ zeigte nach dem Einlesen 33 statt 16 – jeder Termin zweimal. „Was schon in der Akte liegt, wird
  nicht überschrieben“ führt bisher dazu, dass das Gleiche **zusätzlich** angelegt wird.
- Soll: gleiche Termine beim Einlesen erkennen und nicht neu anlegen – zuerst über die Kennung (`id`), sonst über Titel +
  Zeitpunkt (+ Ort). Ebenso Einträge und Bezüge; Dokumente über die Prüfsumme.
- Schon entstandene Doppel: ein Schritt „Doppelte Termine zusammenführen“ (zeigen, Klaus bestätigt, dann entfernen; der mit
  Notizen bzw. der ältere bleibt).
- Probe: dasselbe Backup zweimal einlesen → Anzahl bleibt gleich; Gegenprobe ohne die Prüfung → rot.

## 3. Farben der Termine gehen beim Backup verloren

- Klaus (Nachtrag 22:19): „Und die Farbzuordnung wurde auch nicht gespeichert beim Backup.“ Im Kalender (2 Wochen) stehen nach
  dem Einlesen alle Termine einheitlich rot (dazu jeder doppelt, siehe Punkt 2) – vorher hatten sie ihre Farben.
- Soll: die Farbe je Termin bzw. je Kategorie/Kalender gehört in die Vollsicherung und kommt beim Einlesen mit zurück
  (auch die Zuordnung Kategorie → Farbe, falls sie getrennt gespeichert ist, z. B. in den Einstellungen statt am Termin).
- Probe: Termine mit verschiedenen Farben sichern, in eine leere Akte einlesen → gleiche Farben; Gegenprobe ohne die Farbe → rot.

## Wo

Einlesen der Vollsicherung in der Familienakte (`app/local-vault.ts`, Gegenstück zu `writeFullFamilyBackup`); die Private Akte
übernimmt es von dort. Erst in der Familienakte beheben, dann in die Private Akte nachziehen. Private Brain Pro betrifft nur Punkt 1
(es legt nur fehlende Katalog-Einträge und Originale nach Fingerabdruck zurück, Termine hat es nicht).

Abgelegt von der Sitzung Private Brain Pro (03.12.); dieselbe Fassung liegt in Privat-Brain-Pro (PR 193). Die Private Akte übernimmt die Behebung von hier.

## Erste Spur im Code (nur gelesen, nichts geändert)

- `sicherungEinlesen` → bei nicht leerer Akte `sicherungZusammenfuehren` → `abgleichPlanen` (`lib/abgleich.ts`). Dokumente werden
  dort auch über die **Prüfsumme** als gleich erkannt (`gleich-datei`), **Einträge/Termine nur über die `id`**. Hat derselbe Termin
  in Akte und Sicherung verschiedene Kennungen (z. B. zweimal aus demselben Kalender eingelesen oder auf zwei Geräten angelegt),
  kommt er doppelt herein. Hier fehlt ein zweiter Vergleich über den Inhalt (Titel + Zeitpunkt + Art).
- Farbe: Termine tragen `farbe` am Eintrag (`istFarbe`, `lib/kalender-ansicht.ts`); Personenfarben stehen getrennt
  (`PERSONEN_FARBEN`, `lib/kalender-familie.ts`). Prüfen, welche der beiden fehlt – liegt eine Zuordnung nur im App-Speicher des
  Geräts (Einstellungen), gehört sie in die Sicherung. Am Bild sind alle Termine rot, auch künftige; auszuschließen ist, dass das
  nur die Darstellung „fällig/doppelt“ ist.

## Reihenfolge (Klaus 03.12.2026, abends)

„Wenn die Fehler in Familienakte und in Private Brain behoben sind, kann auch in Privatakte das nachgezogen werden. Und zwar der
komplette Kalender, wenn er richtig läuft.“

1. In der Familienakte beheben (Punkte 1–3) und in Private Brain Pro die Laufanzeige (Punkt 1); beides geprüft und grün.
2. Erst dann in der Privaten Akte nachziehen – nicht nur das Einlesen, sondern **den ganzen Kalender** der Familienakte
   (Ansicht, Farben, Termine & Fristen, Erinnerungen, Einlesen/Abgleich), sobald er dort richtig läuft.
3. **Mit allen dazugehörigen Einstellungen, 1:1** (Klaus: „Mit den dazugehörigen Einstellungen, ne? Alles übernehmen, 1:1.“) –
   App-Glocke, Ton und Dauer, Ansichten (Tag/Woche/2 Wochen …), Farben, Kalender verbinden usw.; keine eigene Fassung in der
   Privaten Akte, sondern derselbe Stand wie in der Familienakte.
