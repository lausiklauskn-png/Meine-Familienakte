# Brief: Spracherkennung auf dem Gerät (Whisper) in Mein Rezeptbuch und Mein Mixarium (Klaus 30.11.2026)

Klaus ist kein Programmierer: Deutsch, Schritt für Schritt, Knöpfe statt Befehle. Qualität vor Menge: die Sitzung entscheidet selbst,
wie viel sie schafft, und schreibt bei Bedarf einen Brief für die nächste Sitzung, statt sich zu quälen.

## Auftrag (Klaus 30.11.2026, gekürzt)

„Rezeptbuch und Mixarium mit dem Modell für die Spracherkennung ausstatten … frei wählen, ob Google oder ein internes Modell …
das mittlere Modell sollte machbar sein und da können wir testen, wie gut das ist. Ein Testfeld in den Einstellungen mit
verschiedenen Einstellungen, Spracheingabe über das Mikrofon, dann sehen wir, welches Modell am besten und flüssigsten funktioniert.
Gibt es bei Mixarium keinen Einstellungsmodus, machen wir einen.“

## Ausgangslage (nachgesehen 30.11.2026)

- Repos: `lausiklauskn-png/Mein-Rezeptbuch`, `lausiklauskn-png/Mein-Mixarium` (beide öffentlich; mit `add_repo` und `access: "push"`
  anhängen). Beide haben Einstellungen in `index.html` und Pakete für Android und Windows (`paket/android`, `paket/windows`).
- Mikrofon kommt in beiden aus **Sage-Protokol Modul 21** (`sbkim/21_spracheingabe.js`, in beiden byte-gleich): Wege `browser`
  (Web Speech, meist Google) und `eu` (Google Cloud EU mit eigenem Schlüssel). Eine Erkennung auf dem Gerät gibt es nicht.
  **Modul 21 nie in den Apps ändern** – neuer Weg kommt in Sage-Protokol und wird mit Pin nachgezogen (Regeln in den `CLAUDE.md`).
- Vorsicht Android: in der Familienakte lief `webkitSpeechRecognition` in der WebView nicht (2.28.78). Vorher prüfen, ob das in den
  Android-Paketen von Rezeptbuch/Mixarium genauso ist – dann ist „Auf dem Gerät“ dort der eigentliche Weg.
- Plan und Zahlen: Datei-Organizer `docs/BRIEF_SITZUNG_2026-12-01_SAMMLUNG.md` Punkt 3, Private Brain Pro
  `docs/PLAN_2026-10-27_ANALYSE-MODELLE-SORTIERUNG-KI.md` Abschnitt 2. Lader und Gerätecheck gibt es schon für die Bedeutungs-Modelle
  (Private Brain Pro `native/pro-geraet.js`, `tools/native/meaning-models.json`; Familienakte `app/browser-modelle.ts`,
  `FamilyModels.java`) – **daran anbauen, nichts zweites daneben.**
- Vorschau für die Familienakte (Klaus' Ja 30.11. zur Richtung): Familienakte `docs/vorschau/spracherkennung-geraet.html`
  (Wahl Google/Gerät, Stufen, Speicherort, Testfeld mit Vergleich). Dieselbe Bedienung in Rezeptbuch und Mixarium.

## Entschieden (Klaus 30.11.2026 zur Vorschau der Familienakte – gilt auch hier)

1. Ab Werk Google; „Auf dem Gerät“ wählbar, sobald eine Stufe geladen ist.
2. Testfeld mit festem Beispielsatz (dazu „Anderer Satz“ aus einer festen Liste).
3. Stufe „Groß“ am Tablet anbieten, als „knapp“ markiert.
4. **Im Testfeld nur echte Messwerte** (Dauer, Trefferquote, Speicher) aus dem laufenden Modul – keine geschätzten oder erfundenen Zahlen
   anzeigen; was nicht gemessen ist, bleibt leer bzw. „nicht gemessen“. Die Zahlen in der Vorschau waren nur Platzhalter.
5. **Design und Themen der jeweiligen App** (Klaus 30.11.): Wahl, Stufen und Testfeld sehen in Mein Rezeptbuch und Mein Mixarium aus
   wie deren übrige Einstellungen – Schrift, Farben, Knöpfe – und folgen dem dort gewählten Thema (hell/dunkel und Farbthemen), auch
   wenn das Testfeld geöffnet ist. Keine fremden Farben aus der Familienakte oder Private Brain; mit jedem Thema prüfen (Bild je Thema).
6. **In allen Fassungen, wo es geht** (Klaus 30.11.): Pro-Fassungen für Android und Windows **und** die PWA (Web-App) beider Apps.
   Android/Windows nativ, PWA über den Browser (WebGPU/wasm). Wo eine Fassung es nicht kann (zu wenig Speicher, Browser ohne
   passende Technik), bleibt Google und die App sagt es; das wird gemessen und im Brief festgehalten, nicht geschätzt.
7. Erklärtexte (z. B. Arbeitsspeicher, Rückfall auf Google) hinter einem kleinen Info-Knopf „i“ im Kreis, auf- und zuklappbar.

## Was gebaut wird

1. **Wahl in den Einstellungen:** „Spracherkennung fürs Mikrofon: Google · Auf dem Gerät“. Google bleibt Rückfall (zu wenig Speicher,
   Modell nicht geladen).
2. **Stufen nach Gerätecheck:** Klein = Whisper base (≈ 80 MB, ≈ 300 MB RAM), **Mittel = Whisper small quantisiert (≈ 250 MB,
   ≈ 0,6–1 GB RAM; Ziel Galaxy Tab S6)**, Groß = large-v3-turbo (PC, ≈ 1,5–2,5 GB RAM). Alle Zahlen geschätzt – messen.
   Laden einmal (fortsetzbar, SHA-256-Pin, Internetschalter gilt), Ablage App-Speicher oder wahlweise SD.
3. **Arbeitsspeicher:** nur laden, wenn diktiert wird bzw. die App vorne ist und genug frei ist; im Hintergrund freigeben; vorher
   freien Speicher prüfen, sonst Google mit Hinweis. Sprache der App mitgeben, Stille vorher erkennen (keine erfundenen Wörter).
4. **Testfeld in den Einstellungen:** Beispielsatz (Rezept- bzw. Getränke-Wortschatz, z. B. Mengen, Zutaten, Zeiten) oder eigener Satz,
   einmal sprechen, jede geladene Stufe und Google nebeneinander: erkannter Text, Dauer, Trefferquote zum Satz; „Diese Stufe nehmen“.
   Fehlt im Mixarium ein Einstellungsbereich, einen anlegen (im Stil der App, erst als Vorschau zeigen).
5. Technik-Vorschlag (prüfen): Browser/PWA über transformers.js (Whisper ONNX, WebGPU/wasm); Android/Windows nativ über whisper.cpp
   oder sherpa-onnx. Ein Kern, byte-gleich mit Pin in beide Apps (über Sage Modul 21 als dritter Weg „geraet“).

## Ablauf

0. Kurz prüfen (Stand in beiden Repos, Modul 21, Android-WebView), Befund an Klaus.
1. Vorschau Einstellungen + Testfeld für beide Apps (HTML), Klaus' Ja.
2. Bauen: zuerst Mein Rezeptbuch (Android-Pro, Windows-Pro, PWA), messen am Tablet mit Klaus, dann Mixarium in denselben drei Fassungen.
3. Proben grün, Gegenprobe, PR je Repo. Veröffentlichen nur auf Klaus' Wort. Codex ist raus.

## Startauftrag zum Einfügen

```
Neue Sitzung (Repos Mein-Rezeptbuch, Mein-Mixarium, Sage-Protokol; zum Nachsehen Meine-Familienakte, Privat-Brain-Pro).
Lies im Repo Meine-Familienakte docs/BRIEF_SITZUNG_2026-12-01_WHISPER-REZEPTBUCH-MIXARIUM.md und arbeite ihn ab:
Spracherkennung auf dem Gerät (Whisper, mittleres Modell quantisiert) neben Google, mit Testfeld in den Einstellungen.
Erst kurzer Befund und Vorschau, dann bauen. Qualität vor Menge; wenn nötig Brief für die nächste Sitzung schreiben.
Veröffentlichen nur auf mein Wort. Codex ist raus. Sparsam mit Tokens.
```
