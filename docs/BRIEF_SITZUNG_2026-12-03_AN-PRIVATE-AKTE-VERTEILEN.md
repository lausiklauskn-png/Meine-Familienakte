# Brief 03.12.2026 an die Sitzung Private Akte – Aufträge zusammenführen und verteilen

Von: Sitzung „Familienakte vereinfachen“ (Repo Meine-Familienakte). Diese Sitzung bleibt nur noch für den Abgleich offen.
An: Sitzung Private Akte, die alle Aufträge sammelt und auf einzelne Bausitzungen verteilt.

## 1. Stand Familienakte

- **2.28.96 veröffentlicht 03.12.** Android (`android-v2.28.96`), Windows (`windows-v2.28.96`), beide auf family-projekt.de; Pro-Marktplatz (`v2.28.96`).
  Nachweis `docs/VEROEFFENTLICHUNG-2.28.96.json`. Nächste freie Fassung **2.28.97**.
- **Stand zum Nachziehen:** `main` @ `1a116f1`. Das gilt für beide Startaufträge der Privaten Akte: die Änderungen aus 2.28.96 und den
  **ganzen Kalender**. Die Kalender-Dateien sind `lib/kalender-ansicht.ts`, `lib/kalender*.ts`, `app/mein-kalender.tsx`, `app/farb-wahl.tsx`, `app/termin-bearbeiten.tsx`.
  Neu in 2.28.96: Erledigtes und Zurückgestelltes bleiben verblasst am Tag, mit „Wieder öffnen“. Die Liste steht direkt unter dem Kalender,
  die Ansichten-Leiste lässt sich einklappen. Probe `tests/ui/geraetetest-0312.test.mjs`.
- Weitere Neuerungen aus 2.28.96: „Jetzt dran“ heißt „Als Nächstes“; `PasswortZeigen` steht an allen Passwortfeldern; „So fängst du an“ lässt sich ausblenden;
  „Abbrechen“ beim Backup im Pro-Tresor-Ordner öffnet die Ordnerwahl neu. Nichts davon ist am Gerät geprüft.

## 2. Aufträge zum Verteilen

### A. Bausitzung Familienakte 2.28.97 (Repo Meine-Familienakte)

Klaus' Gerätetest vom 03.12. mittags, Eingangszentrale. Alles steht im Plan `docs/PLAN_2026-12-02_VEREINFACHEN.md` › „Gerätetest 03.12. mittags“:

1. Knöpfe an der Eingangszeile („Zuordnung prüfen“, „Zurückstellen“, „An KI“) flacher und kleiner, auch bei großer Schrift.
2. „Zuordnung prüfen“ scrollt nicht ganz nach oben.
3. Löschen fehlt, an der Eingangszeile und im Prüf-Fenster, z. B. für eine zu große Datei (93-MB-Setup, „Gerät schafft 20 MB“).
4. Ein neuer Lebensbereich oder eine neue Dokumentenart, beim Prüfen eingetippt (z. B. „Newsletter“), wird nicht angelegt. Newsletter sollen später nach Ablauf sortiert werden.
5. „Lebensbereich“ und „Bereich“ wirken doppelt. Klaus: nicht ändern.
6. **Fehler:** „Zuordnung stimmt“ angehakt, aber „Bestätigen“ geht nicht, und nach Zurück sind die Eingaben weg. **Diesen Punkt zuerst bearbeiten.**
7. Alle Kästen der Eingangszentrale einklappbar. Offen bleibt nur der Kasten, zu dem man gesprungen ist. Die Wege zum Postfach bleiben, wie sie sind.
8. Jeder Eingang als eine Zeile, ein Tipp klappt sie auf.
9. Was der Datei-Organizer schon eingeordnet hat, zeigt kein „Prüfung erforderlich“, sondern „vom Organizer eingeordnet“, mit dem Vorschlag sichtbar daneben.
10. Zwei Wege zu denselben Unterlagen (Eingangszentrale und „Stapel noch einordnen“): prüfen, ob beides eins werden kann.
11. „Bestand prüfen“ aus dem Menü nehmen. Es ist das alte Pilotwerkzeug 2.27.2, und seine Knöpfe gehen am Tablet nicht. Altbestand läuft über den Datei-Organizer. Den Code still liegen lassen.
12. Doppelungen am Eingang: Genau gleiche Dateien erkennt der Eingang schon über die Prüfsumme. Neu ist „ähnlich wie … in der Akte“ mit Ansehen, „Beide behalten“ und Löschen.
    - 12a: Die Fassungs-Erkennung des Organizers (`lib/pdfkennung.ts`) byte-gleich mit Pin übernehmen. Ohne PDF über Absender, Datum und Titel vergleichen.
    - 12b: Die Akte schreibt eine verschlüsselte **Fingerabdruck-Liste** ins Tresor-Fach. Je Unterlage enthält sie SHA-256, PDF-Herkunftskennung, Absender, Datum und Titel, aber keinen Inhalt.
    - 12c: Jedes Gerät hat seinen eigenen Tresor. Die Liste gilt je Gerät und wird nach „Geräte abgleichen“ neu geschrieben. Die externe Festplatte dient als Abgleich-Ort, nicht als einziger Tresor.

Startauftrag steht im Abschlussbrief `BRIEF_ABSCHLUSS_2026-12-03_GERAETETEST-2.28.96.md`. Danach eigenständig veröffentlichen:
die Tags heißen `android-v…` und `windows-v…`, jeweils mit `server=ja`, danach der Marktplatz.

### B. Datei-Organizer (Repo Datei-Organizer)

- Gegenstück zu 12b: Der Organizer liest beim Einlesen **nur** die Fingerabdruck-Liste der Akte aus dem Tresor, nicht die Akte selbst.
  Er markiert „schon in der Akte“ (geht nicht mit) und „ähnlich wie … in der Akte“ (Beide behalten / Weglassen), mit derselben Bedienung wie bei seinen eigenen Doppelten.
- Das Format der Liste legen beide Seiten gemeinsam fest. Vorschlag: Die Familienakte legt es fest und schreibt es in einen Brief an den Organizer.
- Seine `lib/pdfkennung.ts` wird von der Familienakte gepinnt. Sie darf sich ändern, die Familienakte zieht dann nach.

### C. Private Akte selbst

- Kalender aus der Familienakte @ `1a116f1` übernehmen (Startauftrag schon gegeben).
- „Bestand prüfen“ gibt es in der Privaten Akte nicht, und es soll auch nicht nachgebaut werden.
- Geräteabgleich (dort für später geplant, „runder Knopf mit zwei Pfeilen“): auf den Wegen der Familienakte aufbauen,
  also Festplatte, eigenes Netz und Paket mit Zusammenführen. Die Fingerabdruck-Liste aus 12b gilt dann auch für die Private Akte.
- Die Eingangspunkte 1–12 betreffen auch den Eingang der Privaten Akte, soweit sie den Klon nutzt. Nach 2.28.97 nachziehen.

## 3. Offen

- Klaus' Bild „mehrere Fehlermeldungen hintereinander“ kam nicht an.
- Nichts aus 2.28.95 und 2.28.96 ist am Gerät geprüft.
