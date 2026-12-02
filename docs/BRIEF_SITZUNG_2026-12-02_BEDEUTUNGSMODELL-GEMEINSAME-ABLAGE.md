# Brief: Bedeutungsmodell in der gemeinsamen Ablage (alle Stufen, alle Pro-Apps)

Klaus 02.12.2026 nachts (Bild vom Tablet, Familienakte 2.28.91): beim Laden von „Groß – multilingual-e5-large“ stand kein „Speichern“,
und es war unklar, wo das Modell liegt. Antwort: im eigenen Speicher der App, nicht auf SD, nicht im Tresor. Klaus: „so oder so gleich
in der nächsten Sitzung einbauen“.

## Ziel

1. Ein geladenes Bedeutungsmodell (Klein, Mittel, Groß) liegt **einmal** in der gemeinsamen Ablage `KI-Modelle/Bedeutungsmodelle/`
   (z. B. auf der SD-Karte), nicht in jeder App einzeln.
2. Jede Pro-App **sieht dort zuerst nach**, bevor sie lädt; liegt es da (Fingerabdrücke stimmen), wird nichts geladen.
3. Neu geladene Modelle gehen gleich in die Ablage, wenn eine gewählt ist; sonst wie heute in den App-Speicher.
4. Auf der Karte steht, wo das Modell liegt („in der Ablage“ / „nur in dieser App“) und ein Knopf zum Umziehen.

## Stand (gelesen, nicht geändert)

- Familienakte: Lader `android/app/src/main/java/de/familyprojekt/privatebrain/pro/FamilyModels.java` (Stufen klein/mittel/gross,
  Kopf sagt „Family-owned adapter; SemanticModel … stay canonical“ – vor dem Bau klären, ob er byte-gleich aus Private Brain Pro
  kommt oder eigen ist; CLAUDE.md sagt „byte-gleich“), Plugin `FamilienakteModelsPlugin.java`, Pins `public/native/meaning-models.json`,
  Oberfläche `app/private-meaning-runtime.ts`, `app/browser-modelle.ts`, Sicherheitscenter „Private Bedeutungssuche“.
  Windows: `windows/java/.../FamilyModelsEngine.java` (keine Ablage, Speicher der WebView).
- Ablage: Plugin `ModellAblagePlugin.java` (aus Mixarium-Vorlage, Pin `native/modellablage-herkunft.json`), Kern
  `lib/sprachkern/modellablage.mjs` (`BEDEUTUNG_ORDNER = "Bedeutungsmodelle"`, byte-gleich aus Mein Rezeptbuch – **nie von Hand**),
  Anschluss `app/spracherkennung.ts` (`bedeutungImApp`, `bedeutungInAblage`, `bedeutungTeilen` – heute **nur e5-small** und nur als
  zusätzliche Kopie), Karte `app/spracherkennung-karte.tsx`.
- Private Brain Pro: `SemanticModel.java`/`ProSemanticPlugin.java` (e5-small, sieht seit 1.0.62 in `Bedeutungsmodelle/` nach),
  `ProMeaningPlugin.java` (Mittel/Groß, nur App-Speicher, Pins `tools/native/meaning-models.json`).
- Private Akte: Lader der Familienakte im Klon, OPFS; nicht an die Ablage angeschlossen.

## Bauplan

1. **Ordnerlayout festlegen** wie beim Whisper-Teil: `Bedeutungsmodelle/<Modellname>/` je Stufe, LIESMICH-Eintrag. Ist das im Sprachkern
   schon vorgesehen? Sonst Änderung im Rezeptbuch (Quelle), dann `tools/sprachkern-nachziehen.mjs`.
2. **Lader liest zuerst aus der Ablage** (Familienakte `FamilyModels`, PBP `ProMeaning`): Fingerabdrücke aus den Pins prüfen, bei Abweichung
   nicht benutzen und es sagen. Gilt eine Datei als Byte-Kopie aus PBP, Änderung zuerst dort bauen und nachziehen.
3. **Laden in die Ablage** (Familienakte, PBP): ist eine Ablage gewählt, schreibt der Download dorthin; Umzug vorhandener Modelle mit Prüfen,
   dann im App-Speicher löschen (wie `umziehen` bei Whisper).
4. **Anzeige:** Karte „Private Bedeutungssuche“ nennt den Ort; Knopf „In die gemeinsame Ablage legen“; Mülleimer fragt, ob andere Apps es nutzen.
5. **Private Akte:** Klon nachziehen und dort anschließen (eigene Sitzung oder Brief).

## Dazu (Klaus 02.12.2026 nachts, ausdrücklich)

6. **Postfach mit Bedeutungssuche:** im Postfach der Akte (`public/apps/pb-mail/`, Klon Private Brain Pro) sollen Mails nach Bedeutung
   gefunden werden – mit dem Modell auf dem Gerät, **ohne KI** (kein Netz, kein Claude). Prüfen, was der Mail-Index von Private Brain Pro
   dafür schon kann (Vektoren je Mail?); fehlt es, dort bauen und nachziehen, nicht in der Akte von Hand.
7. **Dokumente nach Bedeutung suchen, wo es eine Suche gibt:** Akte (gibt es), Workflow PDF (Bibliothek, sobald es dort eine Suche gibt),
   Private Brain in der Akte. Ein Modell für alle, aus der Ablage. Sortieren bleibt beim Sortier-Kern (kein Bedeutungsmodell).
8. **Das schon geladene Modell bleibt:** Klaus hat am Tablet „Groß – multilingual-e5-large“ geladen. Kein zweiter Download – beim ersten
   Start der neuen Fassung wird es (nach Prüfung) in die Ablage umgezogen oder dort gefunden.
9. **Windows gleichwertig:** alles, was hier gebaut und eingebunden ist (Bedeutungssuche in Akte und Postfach, Claude-Werkzeuge, Whisper),
   muss in der Windows-App gehen – mit eigenem Modellordner, wenn es dort keine Ablage-Wahl gibt. Was in Windows nicht geht, beim Namen nennen.
10. **Danach Windows-Ausgabe** der Familienakte (Klaus: „parallel die Windows-Veröffentlichung“): nur auf sein Wort, mit Prüfung der
    installierten App (`windows-release.yml`, `server=ja`, Download per SHA-256 nachprüfen, Nachweis).

## Proben

- Java: Lader findet Modell in der Ablage, falscher Fingerabdruck wird abgewiesen (Gegenprobe ein Byte → rot).
- UI: Karte zeigt Ort, Umzug, kein zweiter Download (gestellte Ablage).
- Gradle nur in der CI. Am Tablet: Groß laden mit Ablage auf SD, dann Private Brain Pro öffnen – kein zweiter Download.

## Grenzen, die bleiben

- Windows und PWA ohne Ablage (Speicher der WebView/OPFS).
- Ohne gewählte Ablage alles wie heute.

## Startauftrag

```
Lies CLAUDE.md und docs/BRIEF_SITZUNG_2026-12-02_BEDEUTUNGSMODELL-GEMEINSAME-ABLAGE.md (Repo Meine-Familienakte).
Hole Privat-Brain-Pro und Mein-Rezeptbuch dazu (add_repo). Kläre zuerst: ist FamilyModels.java byte-gleich aus Private Brain Pro oder eigen?
Ist im Sprachkern ein Ordner je Bedeutungsmodell vorgesehen? Dann bauen nach dem Bauplan (Ablage zuerst lesen, in die Ablage laden,
Umzug, Anzeige des Orts, Postfach und Dokumente nach Bedeutung, Windows gleichwertig), in der Quelle zuerst, dann nachziehen. Proben mit Gegenprobe. Keine Daten aus der Akte, kein Schlüssel in
Repo oder Chat. Nichts ausgeben ohne Klaus' Wort. Kein Kimhub-Eintrag (Klaus macht das später).
```
