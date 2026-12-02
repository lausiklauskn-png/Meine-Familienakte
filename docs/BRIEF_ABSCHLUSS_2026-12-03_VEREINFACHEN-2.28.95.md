# Abschluss Bausitzung 03.12.2026 – Familienakte vereinfachen, Fassung 2.28.95

Brief: `docs/BRIEF_SITZUNG_2026-12-03_FAMILIENAKTE-VEREINFACHEN.md` (Punkte 1–8, alle abgearbeitet). Vorbild die Private Akte (nur gelesen).
Entscheidungen mit Freibrief: `docs/PLAN_2026-12-02_VEREINFACHEN.md` › „Bausitzung 03.12.2026 – Entscheidungen“.

## Was gebaut ist

1. **Kalender fertig** (PR #288, enthält den Entwurf aus #286): Ansichten Tag · Woche · 2 Wochen · 3 Wochen · Monat · Jahr (Wahl gemerkt),
   Termin „von – bis“ als Balken über mehrere Tage, 20 Farben in zwei vollen Reihen (beim Eintragen und im Stift), Vollbild (Knopf mit den
   vier Ecken, Esc schließt), darunter die Liste genau des gezeigten Zeitraums (rollt in sich) oder „Alle offenen“. Notizen und Tagebuch
   („letzter Eintrag: …“) oben im Kalender, „Kalender verbinden“ ganz unten auf der Seite.
2. **Einrichten-Leiste** oben auf der Startseite statt „Datentresor & Sicherung“: Tresor · Backup · Spracherkennung · KI-Schlüssel · Auto-Backup ·
   Geräte abgleichen. Rot fehlt, grün läuft, grau nicht nötig; lange drücken = grau (nicht bei Tresor und Backup). Jede Pille springt direkt.
   Backup rot nur ohne Backup der letzten 30 Tage **und** mit Änderung; im Backup-Fenster „Nein, heute nicht“. Beim Schließen fragt die App
   (Android: Zurück auf der ersten Seite; Windows: Fenster schließen) – nur bei fälligem Backup und ohne Auto-Backup.
3. **Startseite als Aktenschrank:** vier Kästen (Termine & Fristen klappt auf und rollt in sich · E-Mails → Postfach · Eingang · Unterlagen).
   Von den sieben schnellen Wegen bleibt „E-Mail schreiben“ (der Rest steht im Kopf). Kästen und die Blöcke Aktenschrank/Lebensbereiche
   lange drücken und ziehen (gemerkt), Lebensbereiche sortierbar (A–Z, Nächste Frist, Meiste Unterlagen, Zuletzt abgelegt, Eigene).
   Seitenleiste enger (34 px je Zeile).
4. **E-Mail:** Ursache „Das Schreibfenster ließ sich nicht öffnen“ – die Brücke wartete nur 20 s auf „Verfassen“, das erst nach dem Laden der
   Konten erscheint. Jetzt bis 90 s mit „Postfach lädt …“; ohne Konto „Noch kein Postfach eingerichtet“.
5. **Ein Wort je Sache:** Tresor, Eingang, Backup, Auto-Backup, Seite „Tresor & Backup“, Tagebuch, ✦ „Mit KI arbeiten“.
6. **Gesundheit:** keine Abdeckung mehr in der Bestandsvorschau, Cockpit ohne „Geschützter Fachbereich“, Hilfe-Thema „Gesundheit und KI“.
7. **Geräte abgleichen:** Knopf auf „Tresor & Backup“ und Pille in der Leiste; ein Tipp schaltet Meine Geräte, Festplatte, Netz und Paket frei.
8. Fassung **2.28.95**, CLAUDE.md nachgezogen.

## Proben

ERGEBNIS_PROBEN

## Prüfliste für deinen Test (Tablet/Handy, Pro-App)

PRUEFLISTE

## Offen / benannte Grenzen

- Nichts davon am Gerät geprüft. Die Frage beim Schließen unter Windows hängt am Tauri-Ereignis `onCloseRequested` (nie am echten Fenster gesehen).
- Eigene Kopfleiste (Plan Punkt 10) nicht gebaut – die Private Akte baut sie zuerst.
- Die Private Akte kann ihren Klon nachziehen: Kalender (Zeile im Plan), `meinKalenderOeffnen(tag, id, true)` für „Alle … ansehen“.

## Startauftrag (nächste Sitzung)

```
Bausitzung Familienakte. Lies CLAUDE.md und docs/BRIEF_ABSCHLUSS_2026-12-03_VEREINFACHEN-2.28.95.md. Als Erstes: die Private Akte wegen
der eigenen Kopfleiste prüfen (ihr Plan Punkt 10) und Klaus' Rückmeldung zum Entwurf docs/vorschau/kopfleiste-2026-12-03.html aufnehmen. Dann nimm Klaus' Rückmeldung aus dem
Gerätetest von 2.28.95 auf (Prüfliste im Brief), behebe, was nicht passt, und sammle es für 2.28.96. Veröffentlichen nur auf Klaus' Wort.
```
