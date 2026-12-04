# Abschluss 04.12.2026 – Kalender: Tag bleibt, doppelte Kennungen (Familienakte 2.28.100, Sitzung A)

Auftrag: Brief im Repo Private-Akte `docs/BRIEF_SITZUNG_2026-12-05_KALENDER-BEIDE-REPOS.md`, Sitzung A (Punkte A1–A6), Vorgeschichte
`docs/BRIEF_SITZUNG_2026-12-05_KALENDER-FEHLER-0.9.34.md` dort. Freibrief Klaus (weitergegeben): selbst zusammenführen und veröffentlichen, wenn CI und Proben grün sind.

## Was gebaut ist

- **A1 „Tag (n)“ bleibt.** Der gewählte Tag steht als Knopf da, solange er im gezeigten Zeitraum liegt. „Zeitraum“ und „Alle offenen“ schalten nur die Liste,
  „Tag“ schaltet zurück (`nurTag` + `tagListe` in `app/mein-kalender.tsx`). Blättern in einen anderen Zeitraum oder die Ansicht „Tag“ nehmen den Knopf weg.
- **A2 Tag greift beständig.** Drei Ursachen gefunden und behoben:
  1. Ein zweiter Tipp auf denselben Tag schaltete den Tag ab (Umschalter) – jetzt bleibt er.
  2. In Monat/2/3 Wochen liegen die Termin-Balken über den Tagesfeldern. Ein Tipp dort lief über `zeigeEintrag` und setzte den Tag zurück (genau Klaus' Bild:
     17 markiert, Liste „Zeitraum (15)“, kein Knopf „Tag“). Jetzt wählt der Tipp den Tag unter dem Finger (`getippterTag`, auch bei mehrtägigen Balken) und zeigt die Tagesliste.
  3. In „2/3 Wochen“ rückte der Zeitraum beim Tipp auf einen Tag der zweiten/dritten Woche weiter, das Zurücksetzen bei Zeitraumwechsel löschte den Tag. Jetzt hängt
     der Zeitraum an `bezug` (Blättern, „Heute“, Sprünge), der angetippte Tag verschiebt ihn nur, wenn er außerhalb liegt.
- **A3 Doppelte Kennungen – Quelle gefunden.** `abgleichPlanen` (Backup einlesen, gemeinsame Festplatte, Paket) schrieb den Zähler unter dem Präfix („FRIST“),
  `nextFamilyRecordId` liest ihn aber unter der Art („deadline“). Kamen Einträge mit höheren Nummern herein, vergab die Akte danach schon belegte Nummern –
  z. B. beim Holen einer Google-Serie (jede Wiederholung ein neuer Eintrag). Stift (`records.find`) und Erledigt (`updateLocalScheduleStatus`) trafen dann den
  ersten mit dieser Kennung: 17.12. → 04.12., derselbe Termin einmal erledigt, einmal offen.
  - (a) Zähler je Art: `zaehlerNachziehen` in `lib/kennungen.ts`, benutzt in `abgleichPlanen`.
  - (b) nie zwei gleiche Kennungen: `doppelteKennungenTrennen` am Ende von `abgleichAnwenden`; jedes Lesen des Registers (`readIndex`) zieht den Zähler nach.
  - (c) Reparatur vorhandener: beim Lesen (`kennungenEindeutig` in `app/local-vault.ts`) – der erste behält die Kennung, weitere bekommen die nächste freie
    Nummer ihrer Art, Verknüpfungen werden für den neuen Eintrag kopiert (welche zu wem gehörte, ist nicht mehr zu erkennen), Protokoll „Doppelte Kennung getrennt“.
    Gleiche Datei → gleiches Ergebnis; gespeichert wird mit dem nächsten Schreiben.
  - (d) React-Schlüssel der Liste eindeutig (`mitSchluessel`), Sprung zum Eintrag sucht Kennung + Tag.
- **Nachtrag vor der Ausgabe (Fund Sitzung B):** Tipp auf einen Tag im Monat, dann Ansicht „Tag“ – Kopf zeigte den alten Bezug, Liste den gewählten Tag. Behoben: beim
  Wechsel der Ansicht richtet sich `bezug` nach dem gewählten Tag (`useLayoutEffect` auf `ansicht`), `tagName` aus `von`. Probe-Schritt dazu (Gegenprobe @ cb8e2a1 rot).
  Die erste Ausgabe von #301 wurde dafür vor dem Veröffentlichen abgebrochen.
- **A4 Überfällig abhaken** wirkt wieder (war Punkt A3: der Haken traf den gleichnamigen erledigten Eintrag). Eigene Probe.
- **A6** Fassung 2.28.100 an allen Stellen, `lib/fassungen.ts`, `lib/app-stand.ts`, `CLAUDE.md`.

## Proben

- `scripts/run-kennungen-tests.mjs` 4 grün (in `build`/`check`); Gegenprobe mit altem `lib/abgleich.ts`: rot („Zähler deadline steht bei 1, belegt ist FRIST-000004“).
- UI `kalender-tag-kennung` 11 grün (neu): A1, A2 zweiter Tipp + 2 s, A2 Balken, A2 2 Wochen, A3 Stift, A3 Erledigt, A4 Überfällig, Register eindeutig, Konsole.
  Gegenprobe mit altem Stand von `app/mein-kalender.tsx`, `app/local-vault.ts`, `lib/abgleich.ts`: 8 rot (A3-Stift/Erledigt am alten Stand rot als Folgefehler des
  fehlenden Knopfs „Tag“; A4 und Register zeigen den Kennungsfehler direkt: 64 Einträge, 62 Kennungen).
- Angepasst: `kalender-liste` (7a: „Zeitraum“ statt zweiter Tipp; 7c misst nach „Zeitraum“), `run-abgleich-tests` (Zähler je Art statt „PER“ – die alte Probe hielt den Fehler fest).
- Grün: `npm run check`, `tsc`, eslint, UI `kalender-liste` 4, `kalender-ansichten` 9, `geraetetest-0312`, `mein-kalender` 17, `kalender-doppelte` 4, `kalender-einlesen` 8,
  `kalender-person` 7, `kalender-eingabe` 6, `kalender` 26, `vollsicherung` 6, `sicherung-verschluesselt` 9, `zweiter-ort` 11, `laufwerk` 8, `paket` 8, `ein-arbeitsplatz` 8.

## Benannte Grenzen

- Am Gerät ungeprüft. Ob bei Klaus genau der Zähler-Fehler die Doppelten erzeugte, ist aus Bildern und Code geschlossen (Physio-Reihe aus Google nach Backup einlesen).
- Die Reparatur kopiert Verknüpfungen an beide Einträge; eine Erinnerung „erinnert an“ hängt dann an beiden.
- Andere Kennungen (Dokumente, Verknüpfungen) werden nicht repariert. Die Private Akte hat eigene Einlese-Wege (`sicherung.importieren`) – dort prüft Sitzung B.
- `windows/src-tauri/Cargo.lock` steht weiter auf 2.28.97 (war schon vorher nicht nachgezogen).

## Frage 5 – entschieden und gebaut (Klaus 04.12.)

„Tag ist eigentlich nur die Dinge, die an dem Tag noch offen sind.“ Die Tagesliste („Tag (n)“) zeigt keine erledigten Einträge mehr; im Zeitraum und im
Kalenderfeld bleiben sie verblasst. Zurückgestellte bleiben blass in der Tagesliste, mehrtägige bleiben („die laufen ja an dem Tag“). Probe-Schritt in
`kalender-tag-kennung` (11 grün; Gegenprobe ohne die Änderung rot), `geraetetest-0312` angepasst (prüft den erledigten Termin jetzt im Zeitraum).

## Stundennachweis

04.12.2026, eine Sitzung: Briefe lesen, Ursachen suchen (Tag, Kennungen), Kern + Anschluss, Proben mit Gegenproben, Fassung, PR, Ausgabe – rund 2,5 Stunden.

## Startauftrag für die nächste Sitzung in diesem Repo

```
Lies CLAUDE.md. Stand: 2.28.100 (Kalender: Tag bleibt, doppelte Kennungen getrennt) ist ausgegeben, nicht erneut auslösen; nächste 2.28.101.
Warte auf Klaus' Antwort zu Frage 5 (erledigte/mehrtägige Einträge am Tag zeigen?) und auf seinen Gerätetest von 2.28.100
(Tag antippen, Balken antippen, 2 Wochen, Stift/Haken an einer Physio-Reihe nach Backup einlesen, „Doppelte Kennung getrennt“ im Protokoll).
```
