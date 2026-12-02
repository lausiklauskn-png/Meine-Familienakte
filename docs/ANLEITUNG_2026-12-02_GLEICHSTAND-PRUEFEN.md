# Anleitung: Gleichstand der gemeinsamen Bausteine prüfen (alle Apps)

Klaus 02.12.2026: „Da hier der Kern des Co-Piloten steht, gibt eine Anleitung, dass die anderen Apps nochmal prüfen, ob das 1:1
übernommen wurde, ob die gleich sind.“ Diese Datei liegt in der Familienakte; jede andere App-Sitzung liest sie und prüft ihren Stand.

## Wer ist die Quelle

| Baustein | Quelle (die „Endversion“) | wie andere Apps es bekommen |
|---|---|---|
| **Maske** (Namen verdecken, Rückweg) | **Familienakte** `main` | mit Pin: Familienbüro über `bin/maske-nachziehen.mjs`, Private Akte über ihren Klon `klone/familienakte`, Datei-Organizer `lib/maske/` |
| **Whisper-Sprachkern** | **Mein-Rezeptbuch** @ `43f935b` (Kern 0.36.0) | mit Pin in allen Apps (`sprachkern-nachziehen`) |
| **Spracheingabe neu** (Android ohne Fenster, Mikrofon wählen, Bluetooth) | **Familienbüro Pro** @ `5df95d1` (Fassung 0.1.7) | mit Pin: drei Dateien, SHA-256 in `Familienbuero-Pro/docs/BAUANLEITUNG_SPRACHEINGABE.md` |
| **KI-Kern** (Co-Pilot) | jede App ihr eigener (Klaus 01.12.) – Ausgangsstand Familienakte `lib/claudekern/` | **nicht** byte-gleich; abgeglichen werden die Entscheidungen F1–F12 (Werkzeugliste, Maske nur für Personen, KI löscht nie, zwei Stufen bei Senden/Papierkorb) |

Regel: Byte-gleiche Bausteine nie von Hand ändern. Verbesserungen entstehen in der Quelle und werden neu gezogen.

## Die Prüfsummen (Stand 02.12.2026)

### Maske – Familienakte `main` @ `186227a` (gleich mit `d0ca3f0`)

```
27e0c5651296deb7c50cd99bef432b484d18da717109b1c33268aeba19745306  lib/claude-tor.ts
dd73795c9a18734610a319e33038699cb3616344631ee89edcbe99292df5e5d3  lib/family-privacy.ts
8a93d2032122a16103b342ef545ee8edf701921aed1d174db2050ca333ec57ae  lib/ki-auftrag.ts
21f2479da7ddd30aa40a568951c77b609c20a2159f5500496e1c10ddc8751243  lib/maske-profil.ts
ef43798ec188d607779c533f4650064d789746e8eb4f25830fdc4804ef73205a  lib/maske.ts
44cb72d14bf96dc525af48c75d2d3d7fa35c16bc7a6a8925a2c5661e61175502  lib/namensmuster.ts
43712eb5032e43e88217c1351beb406154c46616db68f3283c7238e753d5a415  lib/pseudokern/rueckweg.ts
21044ebe1ae136be66f1c9a42af8967d0f6e9d149920d23ea91fe15a873e5dd2  lib/pseudokern/zeichen.ts
4036d50e2931c81287b6b101eb352a52fd73d9768885aa06dcbef183cc1537d3  lib/sortierkern/erkennen.ts
81b68eae61b07d2fd4128749feb2054888cc4372a84bd1b3f88962e2e549b833  lib/sortierkern/gehalt.ts
b624f0bb129f2f72d27fbea839b392a0a34c9b71c549170baf5e0075a12d2619  lib/sortierkern/kategorien.ts
91f4e65e279099747e2ecc75effaab325ef722e7a9ea9915f1481422619bf03a  lib/sortierkern/ki-sortieren.ts
038df2574879a0c4ebe061e1aa4b5672152e7a13082c8075b9e1dce49e20c75c  lib/sortierkern/lehrmodell.ts
2c8c6fa34d30b7a79bc52969119487ac7737d786276aec18270966dbdf421994  lib/sortierkern/typen.ts
8c3092babee80b8fce2c6607cc4c8ced4bbef4addf31a5f0f3de6ba5c92c2ad7  public/native/25_pseudonym.js
```

### Whisper-Sprachkern – Mein-Rezeptbuch @ `43f935b`

```
561e95125c8261e0c90d46e4a49f4b8d9bd84f31e90f9afcb99a433ecd0dac4b  sprache.mjs
627eac3bc620e659aad8f8574149d724b75080f5f62e69cf77f922f9abe3b3a4  spracherkennung.mjs
42259d19bd0869999fa1bcd5691bafe0c0934aa5e4bc8663634afac24a085526  modellablage.mjs
```

### Spracheingabe – Familienbüro Pro @ `5df95d1`

```
9a3d4b275e280c983fabc958aa188166b896b5208e77725f44ec02f374328253  handy/vorlagen/AndroidDiktatPlugin.java.vorlage  (vor dem Einsetzen von {appId})
3617ab15b477dc7b23a7e2847d7d702f6e6dac7e64f7af691c158fcc66374b96  lib/sprache/android-diktat.ts
f137a585c0b82b8c25e9542ea2840ba7b46290f740b74950e7fe2f7ec3aa8349  lib/sprache/mikrofon.ts
```

Achtung: `5df95d1` liegt im Familienbüro noch auf dem Zweig `ccr-f2dcc058-8ae9ms`, nicht auf `main`. Sobald es dort auf `main` ist,
gelten die Prüfsummen weiter (gleiche Dateien); ändert das Familienbüro nach Klaus' Gerätetest etwas, gelten die neuen.

## So prüfst du (in deinem Repo)

1. Die eigene Prüfung laufen lassen, wenn es sie gibt: `--pruefen` des Nachziehwerkzeugs (Familienakte: `npm run check:herkunft`,
   Familienbüro: `node bin/maske-nachziehen.mjs --pruefen`, `node bin/sprachkern-nachziehen.mjs --pruefen`, Private Akte:
   `node tools/klon-nachziehen.mjs familienakte --pruefen`, `node tools/sprachkern-nachziehen.mjs --pruefen`).
2. Danach die Datei selbst gegen die Liste oben halten – die eigene Prüfung vergleicht nur mit dem eigenen Pin, nicht mit der Quelle:
   ```
   sha256sum <deine Kopie von lib/maske.ts>    # muss ef43798e… sein
   ```
3. Weicht etwas ab: **nicht von Hand angleichen**, sondern mit dem Werkzeug von der Quelle neu ziehen, Proben laufen lassen, Fassung
   nach den Regeln deiner App.

## Stand je App, soweit von hier aus zu sehen (02.12.2026)

| App | Maske | Sprachkern | Spracheingabe |
|---|---|---|---|
| Familienakte | Quelle ✓ | `43f935b` ✓ | `5df95d1` ✓ (Zweig `ccr-bd258e98-qxamn7`, kommt mit 2.28.93) |
| Familienbüro Pro | Pin `d0ca3f0` = Quelle ✓ | `43f935b` ✓ | Quelle |
| Private Akte | **alt**: Klon `familienakte` @ `ed73a08`, `lib/maske.ts` = `4d73cd4e…` → Klon nachziehen | `43f935b` ✓ | fehlt (eigene Sitzung) |
| Private Brain Pro | über den Datei-Organizer (`assets/maske/`, als JS übersetzt) – dort prüfen, ob dessen `lib/maske.ts` = `ef43798e…` | `43f935b` ✓ | fehlt (Brief `Familienbuero-Pro/docs/BRIEF_SPRACHEINGABE_PRIVATE-BRAIN_2026-12-02.md`) |
| Datei-Organizer | `lib/maske/` prüfen | – | fehlt |
| Rezeptbuch, Mixarium | – | Quelle bzw. Pin | fehlt |

## Wie die Familienakte die Spracheingabe angeschlossen hat (zum Vergleich)

- Bausteine nur über `tools/spracheingabe-nachziehen.mjs [--quelle ../familienbuero-pro] [--stand <commit>]`, Pin
  `lib/sprache/HERKUNFT.json`, `--pruefen` läuft in `check:herkunft`.
- `MainActivity` meldet `AndroidDiktatPlugin` an; Manifest fragt `android.speech.RecognitionService` ab (RECORD_AUDIO und
  MODIFY_AUDIO_SETTINGS waren schon da).
- Eigener Klebstoff `app/android-erkennung.ts`: eine Hülle in der Form der Browser-Spracherkennung, damit alle Mikrofon-Knöpfe
  unverändert bleiben. Wahl „Android“ in eigenem Schlüssel `familienakte-android-diktat-v1` neben der Wahl des Sprachkerns
  (der kennt nur google/geraet); ab Werk an, wo die App es kann. Mikrofon-Wahl in `fb-mikrofon` (Schlüssel des Bausteins).
- Karte „Spracherkennung“: Chips Google · Android · Auf dem Gerät, Zeile Mikrofon, Testknopf Android.
- Probe `tests/ui/spracheingabe-android.test.mjs` (gestelltes Plugin; Gegenprobe ohne Weiche rot).

## Startauftrag (je App)

```
Repo <App>. Lies CLAUDE.md, dann Meine-Familienakte/docs/ANLEITUNG_2026-12-02_GLEICHSTAND-PRUEFEN.md.
Prüfe Maske, Whisper-Sprachkern und Spracheingabe gegen die Prüfsummen dort (erst das eigene --pruefen, dann sha256sum gegen die Liste).
Was abweicht, mit dem Werkzeug von der Quelle neu ziehen – nie von Hand. Proben laufen lassen, Ergebnis je Baustein melden.
Keine Daten und kein Schlüssel in ein Repo.
```
