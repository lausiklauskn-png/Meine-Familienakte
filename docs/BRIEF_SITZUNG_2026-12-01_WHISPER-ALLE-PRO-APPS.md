# Brief: Whisper (Spracherkennung auf dem Gerät) in alle Pro-Apps (Klaus 30.11.2026)

## Auftrag (Klaus 30.11.2026, sinngemäß)

> „Wir ziehen jetzt in alle Pro-Apps der Reihe nach das Sprachmodell von Mein Mixarium und Mein Rezeptbuch nach, das von Whisper,
> genauso wie es da gebaut wurde. Der Bauplan steht im Sage-Protokoll. Zuerst die APK- und Windows-Apps, die Pro-Versionen. In einem
> Durchgang.“ Dazu: „der Test des Sprachmodells innerhalb der App“ und „klare Regeln für das Ablegen des Whisper-Modells, da, wo alle
> Apps zugreifen können, auf ein einziges Modell. Liegt es zum Beispiel auf der SD-Karte, kann jede Pro-App darauf zugreifen.“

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

## Reihenfolge der Apps (je eigener Zweig und PR, kleine geprüfte Stücke)

1. **Familienakte Pro** (Android, Windows): Gruppe „Spracherkennung“ in den Einstellungen im Design der Akte, Ablage wählen, Stufen,
   Testfeld.
2. **Private Brain Pro:** dort leben `ProSpeech` und der Lader der Bedeutungsmodelle.
3. **Private Akte Pro:** Sie nimmt ProSpeech aus dem Klon Private Brain Pro und bekommt den Weg über den Klon. Danach hier nur nachziehen.
4. **Datei-Organizer Pro**, dann **Workflow PDF Pro** und **BookLedgerPro** (nachsehen, wo es dort ein Mikrofon gibt).
5. Danach die PWAs aller Apps, wo es geht. Nicht gekonnt wird gemessen und benannt, nicht geschätzt.

In jeder App gilt:
- Aussehen und Themen der jeweiligen App;
- Erklärtexte hinter ⓘ, **anfangs zu, auch nach einem Update**. Klaus 30.11. zu Workflow PDF in der Private Akte: nach dem Update stand
  die Hilfe offen; das soll beim nächsten Mal von selbst mit gemacht werden;
- **im Testfeld nur gemessene Werte**.

## Proben je App

- Rechnungen (Stille, Urteil, Trefferquote) mit Sabotage-Gegenprobe;
- Ablage: Ordner gewählt, `LIESMICH.txt` wortgleich, zweite App findet die Stufe ohne Download, falsche Prüfsumme wird gelöscht und
  gemeldet;
- Testfeld mit gestellter Aufnahme;
- `test-native`/Gradle in der CI;
- ein echter Start je APK.

**Am Gerät messen:** Laden, Dauer, Trefferquote am Tab S6, Stufe Groß als „knapp“. Ohne Messung steht nichts in der App.

## Veröffentlichen

Nur auf Klaus' Wort. Geänderte Pro-Apps gesammelt als je eine neue Fassung ausgeben, Android vor Windows (der Update-Server verträgt
keine gleichzeitigen Uploads).

## Startauftrag zum Einfügen

```
Neue Sitzung (Repos Meine-Familienakte, Privat-Brain-Pro, Private-Akte, Datei-Organizer; Sage-Protokol, Mein-Rezeptbuch, Mein-Mixarium
lesend dazuholen). Lies zuerst im Repo Meine-Familienakte docs/BRIEF_SITZUNG_2026-12-01_WHISPER-ALLE-PRO-APPS.md, dann in Sage-Protokol
docs/components/21_spracheingabe.md („Dritter Weg“) und docs/BAUREGEL_WHISPER_ABLAGE.md. Zieh Whisper (Spracherkennung auf dem Gerät)
in alle Pro-Apps für Android und Windows nach, genau wie in Mein Rezeptbuch und Mein Mixarium, mit Testfeld und gemeinsamer Ablage
„Whisper-Sprachmodelle“ für alle Apps (z. B. auf der SD-Karte). Zuerst nachsehen und mir kurz den Stand sagen (läuft es in der APK von
Rezeptbuch/Mixarium, ist die gemeinsame Ablage dort gebaut), das Mikrofon-Recht in der APK braucht mein Ja. Dann der Reihe nach bauen,
je App ein PR. Veröffentlichen nur auf mein Wort. Codex ist raus. Bitte sparsam mit Tokens arbeiten.
```
