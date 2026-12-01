# Brief: Seite „Was kann die App?“ für jede Pro-App

Klaus 01.12.2026 abends: eine kurze, anschauliche Seite je App, die zeigt, was sie kann – zum Weitergeben (an Jens) und später in der
App selbst (noch nicht einbauen). „Kurze Texte, nicht viel Pipapo, einfach nur was sie kann.“

## Gebaut (Sitzung Familienakte, nicht in einer App eingebaut)

| App | Datei | Seite |
|---|---|---|
| Familienakte | `Meine-Familienakte/docs/vorschau/was-kann-die-familienakte.html` | https://claude.ai/artifact/UsX2q9eB8hr8pNS4aUpy1A |
| Private Akte | `Private-Akte/docs/was-kann-die-private-akte.html` | https://claude.ai/artifact/SxcWr9PNW64LcHvCHdr497 |
| Familienbüro | `Familienbuero-Pro/docs/was-kann-das-familienbuero.html` | https://claude.ai/artifact/Wo79jG3y49WPeZ6kGZKzy3 |
| Private Brain Pro | `Privat-Brain-Pro/docs/was-kann-private-brain-pro.html` | https://claude.ai/artifact/HL6xQu13BjpPXPFPuKHs63 |

Die drei letzten erzeugt `Meine-Familienakte/tools/was-kann/bau.py` aus je einer kleinen Datei (`private-akte.py`, `familienbuero.py`,
`pbp.py`) mit dem Stil der Familienakte-Seite. Die Seiten haben die anderen Sitzungen nicht gesehen: **bitte nachprüfen und berichtigen.**

## So ist sie gebaut

- **Eine HTML-Datei**, ohne Bauschritt, hell und dunkel, Handy und Tablet. Schrift Fraunces (Überschriften) und Source Sans 3.
- **Oben:** Titel „Was kann …?“, ein Satz, drei Kästchen **Ohne KI · KI mit Maske · KI offen** (je ein Satz).
- **Zeichen:** ✓ kann sie heute · ◷ gebaut, kommt mit der nächsten Fassung · ○ geplant. Nichts als ✓, was nicht ausgegeben ist.
- **Baum in vier Ästen** (Linie links, Ästchen zu jedem Punkt, Gruppen klappen auf):
  1. Ohne KI – alles auf dem Gerät
  2. Mit KI, durch die Maske
  3. Mit KI, offen
  4. Zusammen mit anderen Apps
  dazu „Wo sie läuft“. Knöpfe „Alles aufklappen / zuklappen“.
- **Texte:** je Punkt eine Zeile, Name des Werkzeugs fett, keine Erklärung dahinter. Keine Personennamen, keine Daten aus der Akte.

## Auftrag an die Sitzung der jeweiligen App

```
Seite „Was kann <App>?“ nach docs/BRIEF_SITZUNG_2026-12-02_WAS-KANN-DIE-APP.md der Familienakte.
1. Die vorbereitete Seite im eigenen Repo (docs/was-kann-….html) gegen den eigenen Stand prüfen: stimmt jeder Haken?
   ✓ nur, was ausgegeben ist; ◷ gebaut, nicht ausgegeben; ○ geplant. Fehlendes ergänzen, Falsches berichtigen.
2. Kurz halten: je Punkt eine Zeile, keine Erklärtexte. Stil und Aufbau der Familienakte-Seite behalten.
3. Seite als Artefakt neu veröffentlichen (gleiche Adresse aus dem Brief). In die App erst auf Klaus' Wort einbauen.
```
