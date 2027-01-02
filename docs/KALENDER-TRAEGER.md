# Wer den Kalender der Familienakte trägt

Klaus, 01.01.2027: „Ich möchte gern, dass das synchron läuft, dass die nicht nochmal in irgendeiner App einen Fehler finde.“
**Quelle ist dieses Repo.** Eine Kalender-Korrektur gilt erst als erledigt, wenn jede Zeile den neuen Stand trägt und den Fall selbst prüft.

| Träger | Was | Weg | Stand | Probe des Falls |
|---|---|---|---|---|
| Familienakte | alles | Quelle | 2.28.167 (nie eine Kopie des Nutzers überschreiben: `eigenerEintrag` in `app/kalender-abgleich.ts`) | `tests/ui/kalender-fremd-165`, `kalender-eigene-166`, `kalender-kopie-167` |
| Private Brain Pro | Ansicht, Abgleich, Android-Baustein | `tools/kalender-rahmen-bauen.mjs`, `tools/native/geraetekalender-nachziehen.mjs` | 1.0.88 | `tools/test-kalender.mjs` |
| Private Akte | Ansicht, Abgleich, Android-Baustein | Klon | 0.9.89 | Kalender-Proben dort |
| Private Brain in der Privaten Akte | Klon von Private Brain Pro | Klon | mit 0.9.89 | dieselben |
| Notizblock | Android-Baustein gepinnt; Abgleich eigener Code (anderes Datenformat) | `tools/kalender-plugin.mjs` | 1.0.6 | `tests/kalender.test.mjs`, GEGEN=16–18 |

Nach jeder Änderung an `lib/kalender*.ts`, `app/kalender*.ts(x)` oder `FamilienakteKalenderPlugin.java`: den festen Commit und die Probe an alle Träger geben und hier den Stand nachführen, sobald sie ihn melden.
