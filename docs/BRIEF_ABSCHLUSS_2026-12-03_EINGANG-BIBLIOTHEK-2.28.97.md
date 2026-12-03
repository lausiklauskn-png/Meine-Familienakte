# Abschluss Bausitzung 03.12.2026 abends – Eingang, ähnlich in der Akte, Fingerabdruck-Liste, Bibliothek als Zeilen, Fassung 2.28.97

Auftrag (Klaus, Freibrief): Plan `docs/PLAN_2026-12-02_VEREINFACHEN.md` › „Gerätetest 03.12. mittags“ (Punkte 1–12c) in der Reihenfolge von S1
(Repo Private-Akte `docs/PLAN_2026-12-03_VERTEILUNG.md`), dazu die rote Kalender-Meldung, zusammenführen und veröffentlichen. Datei-Organizer und
Private Akte nur gelesen. Während der Sitzung dazu (Klaus' Bilder aus der Privaten Akte): Dokumentenbibliothek nur als Zeilen.

## Was gebaut ist

1. **Punkt 6 (zuerst, Ursache gefunden):** „Bestätigen“ war bei einer Datei über der Gerätegrenze still gesperrt (Punkt 3, Windows-Setup 93 MB),
   „Zurück“ verwarf das Formular. Jetzt ist „Bestätigen“ immer antippbar und sagt den Grund (rot, ins Bild gerollt); Eingaben bleiben je Datei als
   Entwurf, bis gespeichert ist (`PRUEF_ENTWUERFE` in `app/health-portal.tsx`, Schlüssel Name|Größe|Zeit, nur in der Sitzung).
2. **Punkt 3:** Löschen im Prüf-Fenster, am Kasten „zu groß“ („Aus dem Eingang löschen“) und an jeder aufgeklappten Eingangszeile.
3. **Punkt 4:** ein beim Prüfen eingetippter Lebensbereich oder eine neue Dokumentenart bleibt (`app/eigene-wahl.ts`), steht danach zur Wahl und
   als Lebensbereich auf der Startseite (auch ohne Unterlage).
4. **Punkte 8, 1, 2:** jeder Eingang eine Zeile (Titel · Art · Bereich · Größe · Stand), Tipp klappt auf, kleine Knöpfe; „Alle Zeilen aufklappen“
   wird gemerkt. Das Prüf-Fenster öffnet ganz oben.
5. **Punkt 7:** alle Kästen der Eingangszentrale einklappbar (ab Werk zu bis auf „Eingänge prüfen“); ein Sprung öffnet den Ziel-Kasten.
6. **Punkt 9:** vom Datei-Organizer Eingeordnetes zeigt „vom Organizer eingeordnet“ und dessen Vorschlag statt „Prüfung erforderlich“.
7. **Punkt 10:** „Stapel (noch einordnen)“ heißt „Stapel scannen“ (Stapel = Kamera, Eingang = Prüfen); zusammengelegt nicht.
8. **Punkt 11:** „Bestand prüfen“ nur noch im Expertenmodus (Menü und Fuß); in der Eingangszentrale der Satz „Alten Ordner sortieren → Datei-Organizer“.
9. **Punkt 12a – Pin:** `lib/pdfkennung/pdfkennung.ts` byte-gleich aus dem Datei-Organizer, Pin `lib/pdfkennung/HERKUNFT.json`:
   Commit **`b391aaa44df79b1c9539e34eefc3ed5dd4260369`** (letzte Änderung der Datei; gleich auf Organizer-main `d37e179`),
   SHA-256 `bdf72500bc5500f89785a1d3d5e0f9f7d09337881058751a58cc4a51d14eb62d`. Nur über `node tools/pdfkennung-nachziehen.mjs [--quelle ../Datei-Organizer]`;
   `--pruefen` läuft in `check:herkunft`. **Nie von Hand ändern.**
10. **Punkt 12:** „ähnlich wie … in der Akte“ am Eingang (`lib/aehnlich-in-akte.ts`): gleiche PDF-Herkunft, anderer Inhalt = „andere Fassung“;
    ohne PDF-Kennung: gleiches Datum, Absender nicht verschieden, Titel ähnlich. Knöpfe Ansehen · Beide behalten · Löschen.
11. **Punkte 12b/12c – Format der Fingerabdruck-Liste** (genau wie im Plan der Privaten Akte, nur Felder, nichts umbenannt):
    ```json
    { "format": "fingerabdruecke", "fassung": 1, "app": "familienakte", "geraet": "<Gerätekennung>", "stand": "2026-12-03T17:00:00Z",
      "eintraege": [ { "sha256": "…", "pdfKennung": "…", "absender": "…", "datum": "JJJJ-MM-TT", "titel": "…", "groesse": 12345 } ] }
    ```
    `pdfKennung`, `absender`, `datum` nur, wenn bekannt. Kein Inhalt, keine Bsp.-Akten, nichts Aussortiertes. Ort: Tresor-Fach `familienakte`,
    Dokument `fingerabdruecke-familienakte-<gerät>`, Datei `fingerabdruecke-familienakte.json` (`lib/fingerabdruecke.ts`, `app/fingerabdruck-liste.ts`).
    Geschrieben nur bei offenem Pro-Tresor und geändertem Inhalt, gebündelt höchstens alle 30 s (auch nach „Geräte abgleichen“, weil sich dann der
    Bestand ändert). **Das Tresor-Paket kann nicht ersetzen:** jede neue Liste ist ein neuer Eintrag unter demselben Dokument – der Leser (Datei-Organizer)
    nimmt je Gerät den neuesten (`stand`). Je Gerät ein Tresor, je Gerät eine Liste (12c).
12. **Rote Meldung „Browser-Datentresor nicht erreichbar“ (Kalender):** die Schreibprobe hieß immer `.schreibprobe`; scheiterte `removeEntry`
    (zweites Fenster, Datei noch offen), galt der ganze Tresor als unerreichbar. Jetzt eigener Name je Probe und Aufräumen ohne Fehler
    (`probeAufraeumen` in `app/local-vault.ts`).
13. **Dokumentenbibliothek wie die Private Akte (Klaus' Bilder 03.12. abends):** nur noch Zeilen, Kartenansicht und Pfeil weg; das Auge klappt die
    Unterlage schlank und in voller Breite auf (ohne großes Vorschaubild); „Direkter Treffer“ als aufgeklappte Zeile; Stift = Bereich ändern für diese
    Unterlage, Mülleimer = „Aus der Akte nehmen“ (Rückfrage, zurückholbar unter „Aussortiert“).
14. Fassung **2.28.97**, PR #292 auf main (`41f7ac6`), **veröffentlicht 03.12.** Android, Windows (beide `server=ja`, Update-Server von außen geprüft),
    Marktplatz `v2.28.97`; Downloads anonym per SHA-256 geprüft, Nachweis `docs/VEROEFFENTLICHUNG-2.28.97.json`. Nächste freie Fassung 2.28.98.

## Proben

Neu: UI `geraetetest-0312-mittags` (13), `fingerabdruck-liste`, `browser-tresor-probe`, `bibliothek-auge` (je Desktop und Handy);
`run-aehnlich-tests` (22, in `build`/`check` hinter der Pflichtkette). Gegenproben von Hand, je rot: Entwurf weg · Expertenfilter weg · PDF-Kennung
aus · Feldreihenfolge geändert · Schreiber der Liste aus · alte Schreibprobe · Vorschaubild in der Zeile sichtbar.
Angepasst an die neue Bedienung (nicht abgeschaltet): Gerüst klappt Eingangszeilen für ältere Proben auf (`eingangOffenSkript` in `tests/ui/_harness.mjs`),
`bestand-sichtbar`/`knoepfe-leer`/`hilfe-alle` (Bestand prüfen im Expertenmodus), `dateieingang` (Bestätigen bei Übergröße sagt den Grund, Löschen da),
`uebergabe-vorschlaege` (Entwurf bleibt nach Schließen), `pro-dokumente` (Liste zählt nicht als Unterlage), `pro-tresor`/`pro-verbund`/`knoepfe-dokumente`
(Auge statt Karten-Umschalter), `eingang-sichern`/`android`/`windows` (neue Zeile).
CI auf dem letzten Stand von PR #292 (`ac7a07a`) ganz grün: `pruefung` (alle UI-Proben, Fachproben, Lint), Android-Hülle, Produktproben im
Emulator (API 31, 35), WebView, Windows, Abgleich. `android` scheiterte einmal an Maven Central (HTTP 429), nach einem Neustart grün.

## Prüfliste für deinen Test (Tablet, Pro-App)

- [ ] Eingang: große Datei (z. B. Setup) → „Bestätigen“ sagt, warum nicht; „Aus dem Eingang löschen“ nimmt sie weg.
- [ ] „Zuordnung stimmt“ + Bestätigen legt ab; Angaben ändern, „Zurück“, wieder öffnen → Angaben noch da.
- [ ] Neuer Lebensbereich „Newsletter“ beim Prüfen → steht danach auf der Startseite und in der Auswahl.
- [ ] Eingänge als Zeilen, Tipp klappt auf; Kästen der Eingangszentrale klappen; Prüf-Fenster beginnt oben.
- [ ] Organizer-Übergabe: „vom Organizer eingeordnet“ mit dessen Vorschlag.
- [ ] Gleiche PDF in neuer Fassung → „ähnlich wie … in der Akte“, Ansehen/Beide behalten/Löschen.
- [ ] Pro-Tresor offen, etwas ablegen → nach ≤30 s liegt `fingerabdruecke-familienakte.json` im Fach `familienakte` (Tresor-Leser).
- [ ] Kalender in zwei Fenstern/Tabs der Web-App → keine rote Meldung „Browser-Datentresor nicht erreichbar“.
- [ ] Dokumentenbibliothek: nur Zeilen; Auge klappt schlank auf; Stift → Bereich ändern; Mülleimer → Aussortiert, zurückholen.
- [ ] „Bestand prüfen“ nicht mehr im Menü (nur `?experte=1`).

## Grenzen

Am Gerät ungeprüft. Der Datei-Organizer liest die Liste noch nicht (dortige Sitzung). „Bearbeiten“ an der Zeile = Bereich ändern (Person über die
Auswahl-Leiste); einen Titel ändern gibt es für Unterlagen weiterhin nicht. Nach dem Ablegen zeigt die Zeile noch den Bereich des Plans, bis sie verschwindet.

## Stundennachweis

03.12.2026, eine Sitzung (Claude): Punkt 6 suchen und beheben, Punkte 3/4/8/1/2/7/9/10/11, 12a–12c, Browser-Tresor, Proben und Gegenproben,
Bibliothek nach Klaus' Bildern, CI, Zusammenführen, Veröffentlichen, Nachweis und Brief – zusammen rund 5 Stunden.

## Startauftrag für die nächste Sitzung

```
Familienakte, nach 2.28.97 (veröffentlicht 03.12., nicht erneut auslösen; nächste 2.28.98). Lies CLAUDE.md und
docs/BRIEF_ABSCHLUSS_2026-12-03_EINGANG-BIBLIOTHEK-2.28.97.md. Klaus' Rückmeldung zur Prüfliste abarbeiten. Offen: Bild „mehrere
Fehlermeldungen hintereinander“ (kam nicht an); Datei-Organizer liest die Fingerabdruck-Liste (dortige Sitzung, Format im Brief);
Titel einer Unterlage ändern gibt es noch nicht. Ältere Briefe nach docs/briefe-archiv/.
```
