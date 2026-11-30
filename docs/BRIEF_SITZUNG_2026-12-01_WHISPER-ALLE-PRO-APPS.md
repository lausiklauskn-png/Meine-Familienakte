# Brief: Whisper (Spracherkennung auf dem Gerät) in alle Pro-Apps (Klaus 30.11.2026)

## Auftrag (Klaus 30.11.2026, sinngemäß)

> „Wir ziehen jetzt in alle Pro-Apps der Reihe nach das Sprachmodell von Mein Mixarium und Mein Rezeptbuch nach, das von Whisper,
> genauso wie es da gebaut wurde. Der Bauplan steht im Sage-Protokoll. Zuerst die APK- und Windows-Apps, die Pro-Versionen. In einem
> Durchgang.“ Dazu: „der Test des Sprachmodells innerhalb der App“ und „klare Regeln für das Ablegen des Whisper-Modells, da, wo alle
> Apps zugreifen können, auf ein einziges Modell. Liegt es zum Beispiel auf der SD-Karte, kann jede Pro-App darauf zugreifen.“

**Jede App prüft vorher, ob das Modell schon da ist (Klaus 30.11.):** Jede beliebige Pro-App darf als erste herunterladen. Bevor eine
App lädt, sieht sie im gemeinsamen Ordner nach: Liegt die Stufe mit passender Prüfsumme dort, übernimmt sie sie ohne Download und
trägt sich in `LIESMICH.txt` ein. Nur wenn sie fehlt oder die Prüfsumme nicht stimmt, lädt die App selbst. Die anderen Apps sehen
danach „ist schon da“. Die Anzeige je Stufe heißt also „vorhanden (von {App} geladen)“ oder „Herunterladen“. Das gilt auch, wenn
gleichzeitig zwei Apps laden wollen: Es wird erst in einen Unterordner `.laedt-<App>` geschrieben, nach der Prüfsumme umbenannt. Liegt
die Stufe beim Umbenennen schon da, gewinnt die vorhandene, der eigene Download wird verworfen.

**Schon geladene Stufen umziehen (Klaus 30.11. abends am Tablet):** Rezeptbuch 0.21.0 und Mixarium 10.0.52 laden das Modell in den
eigenen Speicher der App, ohne Wahl des Ortes. Wird später „Ablage wählen“ getippt, zieht die App eine dort schon geladene Stufe in den
gemeinsamen Ordner um: erst kopieren, Prüfsumme, dann im App-Speicher löschen. Sie lädt nichts neu, und nichts liegt doppelt. Der Ort ist
frei wählbar: SD-Karte, interner Ordner, unter Windows auch eine andere Festplatte.

Ergänzt nach der Übergabe der Sitzung Rezeptbuch/Mixarium (30.11. abends); deren Punkte stehen unten in „Worauf achten“ und „Reihenfolge“.

Reihenfolge: zuerst **Pro für Android und Windows**, die PWAs danach (sie teilen sich unter derselben Adresse schon den Browser-Speicher).

## Bauplan, verbindlich (im Repo Sage-Protokol, zuerst lesen)

1. **`docs/components/21_spracheingabe.md`, Abschnitt „Dritter Weg: Erkennung auf dem Gerät (Whisper)“:**
   - drei Stufen mit festem Pin: Klein `onnx-community/whisper-base` int8 77 MB (ab 2 GB), Mittel `whisper-small` int8 249 MB (empfohlen,
     ab 4 GB), Groß `whisper-large-v3-turbo` int8 1085 MB (ab 8 GB, am Tab S6 „knapp“);
   - der Pin steht in der Adresse (`{model}/resolve/<revision>/`), SHA-256 von Encoder und Decoder wird nach dem Laden nachgerechnet;
   - Bibliothek transformers.js 4.3.2;
   - Pflichten: ab Werk Google, Stille geht nie ans Modell (`istStille`, 0,015), die eingestellte Sprache geht mit, Paschtu bleibt bei
     Google, Modell nur beim Sprechen im Speicher, Freigabe im Hintergrund, Hinweise ohne Neuzeichnen;
   - Geräte-Prüfung `speicherUrteil` (passt · knapp · zu wenig, „unbekannt“ statt raten);
   - Testfeld: Sprache, Beispielsatz, „Anderer Satz“, „Eigener Satz“, einmal sprechen → Google und jede geladene Stufe
     nebeneinander, mit Dauer, Trefferquote, Platz und „Diese Stufe nehmen“. **Nur gemessene Werte.**
2. **`docs/BAUREGEL_WHISPER_ABLAGE.md`: gemeinsame Ablage, ein Modell für alle Apps:**
   - Android: Knopf „Ablage wählen“ öffnet die Ordnerwahl von Android (`ACTION_OPEN_DOCUMENT_TREE`, dauerhafte Erlaubnis, keine
     Sonderrechte); jede App wählt einmal denselben Ordner;
   - die App lädt dorthin und liest von dort über einen kleinen Android-Baustein, der die Dateien der WebView unter einer eigenen Adresse
     bereitstellt. Keine Kopie in den App-Speicher, nichts als base64 über die Capacitor-Brücke;
   - Ordner **wortgleich in allen Apps**: `Whisper-Sprachmodelle/` mit `LIESMICH.txt`, `Klein (whisper-base)/`, `Mittel (whisper-small)/`,
     `Groß (whisper-large-v3-turbo)/`, Inhalt wie unter `…/resolve/<revision>/` bei Hugging Face;
   - findet eine App dort eine Stufe mit passender Prüfsumme, ist sie sofort da, ohne Download;
   - `LIESMICH.txt`: was das ist, welche Apps ihn benutzen (jede trägt sich ein), Größe je Stufe, gefahrlos löschbar;
   - Deinstallieren lässt den Ordner stehen (gewollt). Der Hinweis dazu steht dauerhaft da. Der Mülleimer fragt, wenn eine andere App
     eingetragen ist;
   - Windows: ein gewählter Ordner im Dateisystem, gleiche Namen, gleiche `LIESMICH.txt`;
   - Prüfsumme beim Laden und ein kurzer Start je APK bleiben Pflicht.
   - Stand: Die Erkennung ist gebaut und gemessen in Mein Rezeptbuch Pro v0.21.0 und Mein Mixarium Pro v10.0.52 (APK und Windows,
     dort mit `RECORD_AUDIO`/`MODIFY_AUDIO_SETTINGS` über `paket/android/nachbessern.mjs`). **Die gemeinsame Ablage ist noch nicht gebaut**
     (Bauregel „geplant“).
   - Rezeptbuch und Mixarium haben Whisper im **Küchen-Kern**. Für die übrigen Apps sieht die Bauregel Whisper als dritte Engine
     „geraet“ **in Modul 21** vor (neben `browser` und `eu`). Modul 21 **nie in einer App ändern**: erst in Sage bauen, dann mit Pin nachziehen.
   - Stufen, Revisions und Prüfsummen stehen in `STUFEN` im Küchen-Kern. Von dort übernehmen, nicht neu abschreiben. Eine fremd
     abgelegte Datei im gemeinsamen Ordner wird nur nach Prüfsumme benutzt.
3. **Vorlage für den Code:** Küchen-Kern `kern/oberflaeche/spracherkennung.mjs` (Rechnungen ohne DOM, Laden, Aufnahme) und
   `neu/spracherkennung.mjs` in Mein Rezeptbuch und Mein Mixarium (Gruppe, Testfeld). Proben dort: `test/kern-spracherkennung.test.js`,
   `tests/smoke_spracherkennung.mjs`, `tests/smoke_neu_spracherkennung.mjs`, Gegenprobe `tests/gegenprobe_neu_spracherkennung.py`.
   Die Dateien **byte-gleich mit Pin übernehmen**, wie die anderen Bausteine, nie abschreiben.

## Vorher klären (erster Schritt der Sitzung, nur nachsehen)

- Stand in Mein Rezeptbuch und Mein Mixarium: Läuft Whisper in deren **APK** am Galaxy Tab S6? Die Bauregel sagt: erst danach in die
  übrigen Pro-Apps. Ist die gemeinsame Ablage dort schon gebaut? Sonst wird sie **einmal** gebaut, als gemeinsamer Baustein mit Pin für
  alle Apps: das Android-Plugin für den Ordner und den Dateizugriff der WebView, dazu die Windows-Seite.
- **Nicht zweimal bauen:** Vorhandene Lader für Modelle erweitern statt daneben neu bauen:
  - Familienakte: `app/browser-modelle.ts`, nativ `FamilyModels` / `FamilienakteModelsPlugin`;
  - Private Brain Pro: `native/pro-geraet.js`, `ProMeaning`, `SemanticModel`;
  - Datei-Organizer: Geräteprüfung `src/arbeit.ts`.
- Heutige Mikrofone, an die „Auf dem Gerät“ als dritte Erkennung neben Google kommt:
  - Familienakte: `FamilienakteSpeechPlugin` (Androids Sprachfenster) und `native/familienakte-android.js`;
  - Private Brain Pro: `ProSpeech`, unter Windows SAPI;
  - Private Akte: `ProSpeech` aus dem Klon Private Brain Pro;
  - Datei-Organizer: `DoSpeechPlugin`, unter Windows kein Mikrofon;
  - Workflow PDF Pro und BookLedgerPro nachsehen.
  - **Achtung:** Die Erkennung auf dem Gerät braucht eine echte Aufnahme in der WebView. Dafür kommen `RECORD_AUDIO` und
    `MODIFY_AUDIO_SETTINGS` ins Manifest. Bisher haben die Apps **bewusst kein** Mikrofon-Recht (Androids Sprachfenster hört zu).
    Das ist eine sichtbare Änderung (Android fragt nach dem Mikrofon) und braucht Klaus' Ja, bevor sie in eine App kommt.

## Messung am Tab S6 (Klaus 30.11.2026, 20:46–21:08; Schritt a erledigt)

Gemessen in Mein Mixarium Pro 10.0.0-vor52 (APK), Galaxy Tab S6 mit DeX, „Gerätespeicher laut Browser: 4 GB · passt“. Klaus hat Bilder
vom Testfeld geschickt.

- **Mittel herunterladen:** 249 MB, rund 6 bis 8 Minuten. Danach „geladen · belegt 252 MB“. Der Ort war nicht wählbar, das Modell liegt im
  Speicher der App, im Ordner „Downloads“ war nichts.
- **Mittel erkennt gut, aber langsam:** je Satz 38 bis 67 s vom Ende des Sprechens bis zum Text. Beispiele:
  - „Für 4 Gläser 200 Milliliter Ananassaft, 2 Zentiliter Limettensaft und 6 Minzblätter 30 Sekunden shaken.“ → 65,9 s, 53 % und
    67,1 s, 67 %;
  - „Zwei Barlöffel Holunderblütensirup …“ → 65,6 s, 58 %.
  **Für den Alltag zu langsam.** Klein wurde nicht gemessen. Zu prüfen: WebGPU, Mehrstrang (Isolation), kürzere Aufnahme, Klein als
  Vorgabe am Tab S6.
- **Google: in jedem Versuch „Google hat nichts erkannt“.** Fehler im Testfeld bzw. im Google-Weg der APK. Vermutlich hört Google nicht
  dieselbe Aufnahme oder bekommt das Mikrofon nicht, während die App selbst aufnimmt. Muss vor dem Nachziehen behoben sein.
- **Die Trefferquote rechnet falsch:** „Im Metten saft Sirup mit Eiswürfeln und Bakadirum auf Kokosblocken zur Kasirop Basis.“ gegen
  „Limettensaftsirup mit Eiswürfeln und Bacardi Rum auf Kokosflockenzuckersirup Basis“ ergab **0 %**, obwohl „mit“, „Eiswürfeln“,
  „und“, „auf“ und „Basis“ stimmen. Ein anderer Satz bekam bei 38,2 s ebenfalls 0 %. Vermutlich vergleicht die Rechnung Wörter an fester
  Stelle statt nach Vorkommen. Die Rechnung im Küchen-Kern prüfen (Proben `test/kern-spracherkennung.test.js`) und mit diesen Sätzen
  als Fall nachstellen.
- **Im Suchfeld (Klaus 30.11. abends):** Whisper erkennt dort besser als im Testfeld, aber es dauert lange. Dabei ist **nichts zu
  sehen**: kein „erkennt …“, keine Bewegung. Eine Anzeige mit laufender Zeit muss an jedes Mikrofon, nicht nur ins Testfeld.
  **Google ging in der Suche schnell.** „Google hat nichts erkannt“ ist also ein Fehler des Testfelds, nicht des Google-Wegs. Klaus nimmt
  vorerst Google. Das passt zur Bauregel: ab Werk Google, „Auf dem Gerät“ nur als Wahl. Die Langsamkeit liegt vermutlich am Tab S6
  (4 GB, wasm ohne Grafikchip).
- **Ursache „Google hat nichts erkannt“ im Testfeld (Klaus 30.11. abends):** Oben war nur eines wählbar, Google oder „Auf dem Gerät“.
  Google und Whisper hören also nicht dieselbe Aufnahme. Unter Android hat das Mikrofon nur einer zur Zeit, und Google nimmt keine
  fertige Aufnahme an, nur das laufende Mikrofon. **„Einmal sprechen, alle nebeneinander“ geht so nicht.** Umbau: Das Testfeld misst
  nacheinander, denselben Satz zweimal sprechen (erst Google, dann jede geladene Stufe). Darüber steht der Hinweis „zweimal sprechen“.
- **Nachtest (Klaus 30.11. abends):** Auch mit „Google“ allein gewählt hat das Testfeld **nicht Google, sondern das Modell** gemessen. Das
  Testfeld beachtet die Wahl oben nicht, der Google-Weg läuft dort nie. Vor dem Umbau „nacheinander“ zuerst nachsehen, warum Google im
  Testfeld nicht aufgerufen wird. In der Suche selbst geht Google. Probe dazu: Testfeld mit „Google“ → es muss die Google-Erkennung
  laufen, nicht Whisper.
- **App ging nach der Mikrofon-Erlaubnis kurz zu:** Nach „Bei Nutzung der App zulassen“ schloss sich das Mixarium und musste neu
  geöffnet werden, danach verhielt sich Google anders. Vermutlich baut Android die Seite bei der Erlaubnis neu auf. Prüfen und abfangen
  (Zustand merken, nach der Rückkehr weitermachen), bevor das Mikrofon-Recht in weitere Apps kommt.
- **Bedeutungssuche lädt ein eigenes Modell:** beim ersten Suchen „Sprachmodell wird geladen: … von 129 MB“, danach „Sinn-Suche wird
  vorbereitet: 12 von 20 Getränken“ (79 s). Die Eingabe ging schnell, die Treffer stimmten. **Auch dieses Modell gehört in die gemeinsame
  Ablage** (Ordner z. B. `Bedeutungsmodelle/` neben `Whisper-Sprachmodelle/`, gleiche Regeln: vorher prüfen, ob schon da, nur nach
  Prüfsumme benutzen). Sonst lädt jede Pro-App auch das neu. In der Familienakte und in Private Brain Pro gibt es dafür schon Lader
  (`FamilyModels`, `ProMeaning`), die bisher in den eigenen Speicher laden.

## Reihenfolge

a) **Am Tab S6 messen** (erledigt 30.11., siehe „Messung am Tab S6“; offen: Klein messen, Google-Weg und Trefferquote reparieren): Läuft Whisper in der WebView der neuen APKs (Rezeptbuch v0.21.0, Mixarium v10.0.52)? Wie schnell
   sind Klein und Mittel? Ohne diese Messung nicht weiterbauen.
b) **Gemeinsame Ablage einmal bauen**, in Rezeptbuch und Mixarium: Android-Baustein, „Ablage wählen“, `LIESMICH.txt`, die Prüfung
   „schon da?“ vor jedem Download (oben). Dann in Sage `docs/BAUREGEL_WHISPER_ABLAGE.md` auf „gebaut“ setzen und die Engine „geraet“ in
   Modul 21 bauen.
c) **Danach jede Pro-App** mit Whisper nach der Bauregel, gemeinsamem Ordner, Mikrofon-Erlaubnis und Testfeld, je eigener Zweig und PR:
   1. Familienakte: an `browser-modelle.ts`/`FamilyModels` anbauen. Hier ist „Auf dem Gerät“ der eigentliche Weg, denn
      `webkitSpeechRecognition` lief in der WebView nicht (2.28.78).
   2. Private Brain Pro: an `pro-geraet.js`/`meaning-models.json` anbauen.
   3. Private Akte: über den Klon Private Brain Pro.
   4. Datei-Organizer Pro, Workflow PDF Pro, BookLedgerPro.
   5. Danach die PWAs. Dort gibt es keine Ordnerwahl, sie behalten den gemeinsamen Cache Storage `transformers-cache` unter
      `lausiklauskn-png.github.io`.
d) Bei Gelegenheit: Modul 18 (Tool-PWA) in Rezeptbuch und Mixarium ist eine Fassung zurück (Sage PFLEGE-LISTE #38). Klein, mit Probenlauf.

## Worauf achten (aus Rezeptbuch/Mixarium, jede Zeile hat dort etwas gekostet)

- **Pin:** Die Revision steht in der Adresse, denn transformers.js 4.3.2 reicht `revision` nicht an `config.json` weiter (gemessen).
  SHA-256 der zwei großen Dateien prüfen, bei Abweichung löschen und es sagen.
- **Hinweise während des Diktats** dürfen die Seite nicht neu zeichnen. Im Mixarium schrieb Whisper sonst in ein ersetztes Feld
  (behoben mit `meldeLeise`).
- **Wörter:** Knopf „Herunterladen“ (nicht „Laden“), Spalten „Erkennung“ und „Trefferquote“ (nicht „Weg“, „Treffer“).
- **Kontrast** in jeder Farbe, hell, dunkel und mit hohem Kontrast messen (Vorlage `tests/smoke_neu_spracherkennung.mjs` im Mixarium;
  dort waren Knöpfe in zwei Themen zu schwach).
- **Die Gruppe in den Einstellungen braucht `min-width:0`**, sonst läuft die Seite am Handy quer (gemessen 56 px).
- Am Handy ohne SD-Slot einen internen Ordner wählen, z. B. `Dokumente/Whisper`.
- **Quelle:** Hugging Face und jsDelivr direkt. Ein eigener Server davor wie bei Modul 03 wäre möglich, mit denselben Pins.
- Klaus: „nicht groß testen“. Trotzdem sind Prüfsumme beim Laden und ein kurzer Start je APK Pflicht. Stufe Groß ist nirgends gemessen
  und bleibt „knapp“.

In jeder App gilt:
- Aussehen und Themen der jeweiligen App;
- Erklärtexte hinter ⓘ, **anfangs zu, auch nach einem Update**. Klaus 30.11. zu Workflow PDF in der Private Akte: nach dem Update stand
  die Hilfe offen; das soll beim nächsten Mal von selbst mit gemacht werden;
- **im Testfeld nur gemessene Werte**.

## Proben je App

- Rechnungen (Stille, Urteil, Trefferquote) mit Sabotage-Gegenprobe;
- Ablage: Ordner gewählt, `LIESMICH.txt` wortgleich, zweite App findet die Stufe ohne Download, falsche Prüfsumme wird gelöscht und
  gemeldet; zwei Apps laden gleichzeitig → nur eine Stufe bleibt, die andere übernimmt sie;
- Testfeld mit gestellter Aufnahme;
- `test-native`/Gradle in der CI;
- ein echter Start je APK.

**Am Gerät messen:** Laden, Dauer, Trefferquote am Tab S6, Stufe Groß als „knapp“. Ohne Messung steht nichts in der App.

## Veröffentlichen

Nur auf Klaus' Wort. Geänderte Pro-Apps gesammelt als je eine neue Fassung ausgeben, Android vor Windows (der Update-Server verträgt
keine gleichzeitigen Uploads).

## Startauftrag zum Einfügen

```
Neue Sitzung (Repos Mein-Rezeptbuch, Mein-Mixarium, Sage-Protokol, Meine-Familienakte, Privat-Brain-Pro, Private-Akte, Datei-Organizer).
Lies zuerst im Repo Meine-Familienakte docs/BRIEF_SITZUNG_2026-12-01_WHISPER-ALLE-PRO-APPS.md, dann in Sage-Protokol
docs/components/21_spracheingabe.md („Dritter Weg“) und docs/BAUREGEL_WHISPER_ABLAGE.md. Ziel: Whisper (Spracherkennung auf dem Gerät)
in allen Pro-Apps für Android und Windows, mit Testfeld und EINER gemeinsamen Ablage „Whisper-Sprachmodelle“ (z. B. SD-Karte): jede App
prüft vorher, ob das Modell schon da ist, und lädt nur, wenn nicht. Reihenfolge laut Brief: a) mein Messen am Tab S6, b) gemeinsame
Ablage in Rezeptbuch/Mixarium bauen und in Sage auf „gebaut“ setzen, c) dann jede Pro-App, je ein PR. Das Mikrofon-Recht in einer App
braucht mein Ja. Veröffentlichen nur auf mein Wort. Codex ist raus. Bitte sparsam mit Tokens arbeiten.
```
