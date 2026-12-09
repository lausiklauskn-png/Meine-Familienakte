# Stapel-Labor (Test) – was es ist und wie man es wieder entfernt

Bausitzung N, 09.12.2026. Klaus: „ein separates Tool … um eventuell Fehler auszumerzen. Das soll aber identisch sein mit dem,
was wir einbauen … zusätzlich, dass wir sie später löschen können.“

## Was es ist

- Eigene kleine Seite (PWA mit eigenem Manifest und Service Worker) unter **`apps/stapel-labor/index.html`** der Akte.
- Öffnen: **Einstellungen › Über die App › „Stapel-Labor (Test)“**. Am Handy über ⋮ „Zum Startbildschirm hinzufügen“ auch als eigenes Symbol.
- Rechnet mit **demselben Kern** wie „Stapel prüfen“ der Akte: `app/stapel-trennen.ts` → `lib/stapel-kern/` (dieselbe pdf.js,
  pdf-lib, Texterkennung und derselbe Briefkopf-Leser, weil die Seite ihre Basis auf die Akte setzt). Keine eigene Logik.
- Ablauf: PDFs wählen → Seiten-Miniaturen mit Schnitten (sicher = Trennblatt, Vorschlag = Briefanfang, mit Grund; an-/abwählbar,
  eigene Schnitte setzbar) → je Brief Datum, Absender, Titel, Bereich, Art, Termine mit Textstelle → getrennte PDFs herunterladen/teilen,
  Prüfbericht als Text oder JSON. „Stimmt nicht“ an jedem Schnitt und Feld (mit freiwilliger Notiz) steht im Bericht.
- Masse (Klaus 09.12.): „Ordner wählen“ (alle PDFs darin, auch Unterordner) und viele PDFs auf einmal, Datei für Datei; Fortschritt mit Balken,
  „Abbrechen“ (die gerade laufende Datei liest zu Ende, der Rest bleibt ungelesen und steht so im Bericht), Laufzeit je 100 Seiten je Stapel und gesamt;
  Übersicht mit „Alle bestätigen“ und Filter „nur unsichere“ (unsicher = ein Schnitt nur Vorschlag/von Hand/abgewählt, ein „Stimmt nicht“, Fehler).
  Grenzen liegen im Kern: Texterkennung (Scans) liest dort bis Seite 60; Abbrechen mitten in einer Datei braucht ein Abbruchsignal im Kern (bei Sitzung L angefragt).
- Nichts wird in die Akte abgelegt, nichts hochgeladen; der Bericht enthält keinen Brieftext und keine Dateien.

## Teile

| Teil | Ort |
| --- | --- |
| Quelle (Seite, Stil, Manifest, Symbole, Service-Worker-Vorlage, eigene Vite-Konfiguration) | `stapel-labor/` |
| Bau | `package.json` › `build`: `vite build -c stapel-labor/vite.config.ts` (nach `vite build`, vor `build-pwa.mjs`) → `dist/apps/stapel-labor/` |
| Link | `app/health-portal.tsx`, Funktion `Einstellungen`, Zeile mit `data-stapel-labor-link` |
| Probe | `tests/ui/stapel-labor.test.mjs` |

## Entfernen (3 Schritte)

1. Ordner `stapel-labor/`, diese Datei und `tests/ui/stapel-labor.test.mjs` löschen.
2. In `package.json` (Skript `build`) das Stück ` && vite build -c stapel-labor/vite.config.ts` streichen.
3. In `app/health-portal.tsx` die zwei Zeilen mit `data-stapel-labor-link` (Kommentar + Link) streichen.

Danach `npm run build`. Der Stapel-Kern (`lib/stapel-kern/`) und „Stapel prüfen“ in der Akte bleiben unberührt.
Auf Geräten, die das Labor einmal geöffnet hatten, bleibt sein Service Worker liegen, bis die Website-Daten gelöscht werden; er stört die Akte nicht (eigener Bereich `apps/stapel-labor/`).
