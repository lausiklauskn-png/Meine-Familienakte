# Plan: Claude arbeitet mit der Akte – ein Kern, drei Türen und ein Spiegelklon (01.12.2026)

Auftrag (Klaus, 01.12.2026, Plansitzung): Claude soll mit den Unterlagen der Familienakte arbeiten können – einsortieren, ansehen,
wiederfinden, E-Mails entwerfen –, ohne dass dafür etwas über GitHub läuft. GitHub bleibt dem Umbau der App vorbehalten. Es muss am
**Android-Handy und Tablet** gehen (einen PC gibt es nicht), Windows kommt als dritter Weg dazu. Später dasselbe in Private Brain Pro und
der Privaten Akte.

Dies ist ein Plan, **nichts davon ist gebaut**. Sichtbare Änderungen kommen vor dem Bau als HTML-Vorschau. Bau in Stufen, je Stufe ein PR
auf `main`, gesammelt als eine Fassung ausgeben (nächste freie Fassung 2.28.88).

## Entschieden und Kosten (Klaus 01.12.2026)

**Entschieden:** zuerst Tür 1 (eigener API-Schlüssel); das Abo über den Server kommt als zweite Tür dazu. **Vorschau K0/M1** liegt vor:
`docs/vorschau/sternchen-fenster-claude.html` (als Seite: https://claude.ai/artifact/7zmojujXx4am2YVPm3GZHD) – das ✦-Fenster als Gespräch,
drei Szenen (Mail antworten, Einordnen, App ändern), Schalter Maske/offen, Kosten je Auftrag, Protokoll. **Klaus 01.12.2026: „Ja, die Vorschau passt so.“**

**Aufteilung (Klaus 01.12.2026):** API-Schlüssel = Weg der Android-App · Windows über den Konnektor (Tür 3), parallel zu bauen, derselbe Kern · über das Abo arbeitet Claude in einer Sitzung auf einer Kopie der Web-Fassung.

**Bauen und Benutzen sind zwei Rechnungen.** Der Bau läuft in Claudes Sitzungen über das Abo und kostet kein API-Guthaben. Guthaben
kostet nur das Benutzen von Claude in der App, je Auftrag.

Gerechnet, **nicht gemessen** (Listenpreise Stand 03.11.2026, je Million Token Eingabe/Ausgabe: Haiku 5.5 0,10/0,50 $ · Sonnet 5.5 2/10 $ ·
Opus 5.5 4/20 $; Annahme je Auftrag rund 30.000 Token Eingabe über vier Werkzeug-Runden und 1.500 Token Ausgabe, ohne Zwischenspeicher):

| | Haiku 5.5 | Sonnet 5.5 | Opus 5.5 |
|---|---|---|---|
| ein Auftrag (suchen, zwei Unterlagen lesen, Vorschlag oder Mail-Entwurf) | unter 1 Cent | rund 8 Cent | rund 15 Cent |
| 100 Unterlagen einordnen (je 3.000 Zeichen) | rund 3 Cent | rund 0,50 $ | rund 1 $ |
| 20 Aufträge am Tag, ein Monat | rund 3 $ | rund 45 $ | rund 90 $ |

Die App zeigt nach jedem Auftrag, was er gekostet hat, und trägt eine Grenze je Auftrag und je Monat (F3). Das Modell ist wählbar;
welches für welche Aufgabe reicht, zeigt erst der Gebrauch.

**Sprechen:** die Claude-Schnittstelle nimmt, soweit die Doku es zeigt, keinen Ton an. Gesprochen wird in der App wie heute über Google
oder Whisper auf dem Gerät (2.28.87); Claude bekommt den erkannten Text und versteht ihn auch mit Erkennungsfehlern.

**App ändern aus dem ✦-Fenster (Stufe A1):** Vorschlag mit Seite **und Bild der Seite**, Claude fragt nach, bis der Wunsch eindeutig ist;
der gebündelte Vorschlag geht ohne Kopieren an die Bausitzung (Ablage wie beim Paket-Fähnchen, L2). Gebaut wird in GitHub, erst Vorschau,
dann nächste Fassung – Claude in der App ändert die App nicht.

## Zwei Spuren, die sich nie mischen

| Spur | Was | Wo |
|---|---|---|
| **Daten** | Claude arbeitet mit Unterlagen, Fristen, Mails | in der App, über eine der drei Türen unten |
| **App-Bau** | Claude ändert den Code der App | GitHub, Bausitzung wie bisher |

**Feste Regel: Daten aus der Akte kommen nie unverschlüsselt in ein Repo** – auch nicht kurz, auch nicht in ein privates (verschlüsselt: siehe „Das Lager“ unten). Die Lehre steht in Kimhub
(22.08.2026): eine Rechnungsliste lag im privaten Repo und war über GitHub Pages ohne Anmeldung lesbar. Dort gilt seitdem: Wohnort ist
der Speicher der App, hinaus geht nur eine Datei.

Die Brücke zwischen den Spuren gibt es schon: fällt Claude bei der Arbeit mit den Daten auf, dass der App etwas fehlt, kommt das als
Eintrag in die Liste „App ändern“ (`app/app-vorschlaege.tsx`) und wird später eine Bausitzung.

## Was es heute schon gibt (Bestand, nicht neu erfinden)

| Baustein | Wo | Was er kann | Grenze |
|---|---|---|---|
| Ein Weg zur KI | `lib/ki-weg.ts`, ✦ „Mit KI arbeiten“ (`app/ki-auftrag-dialog.tsx`) | Auftrag über die Maske, Rückweg-Prüfung, Ergebnis ins Textfeld | Kopieren und Einfügen von Hand |
| Direkter Netzweg mit eigenem Schlüssel | `app/mistral-senden.ts` | ein Schuss an Mistral | keine Werkzeuge, nur ein Anbieter |
| Maske und Profile | `lib/maske.ts`, `lib/maske-profil.ts` | Namen, Nummern, Straßen, Kennzeichen verdecken, feste Platzhalter, zurückführen | Bilder nur als erkannter Text |
| Aufträge gemerkt | `lib/pseudo-auftraege.ts`, `app/pseudo-auftrag-speicher.ts` | Zuordnung je Auftrag verschlüsselt, 90 Tage | – |
| KI-Sortierplan | `lib/ki-sortieren-eingang.ts`, Kern `lib/sortierkern/ki-sortieren.ts` | Plan zurück, prüfen, „Alles übernehmen“, fehlende nachfordern | Teile zu 20 Unterlagen |
| Prüfkern („Scan“) | `dateiPruefen` in `app/wfpdf-kern.ts`, Klon `public/apps/workflow-pdf/assets/pruefer-*.js` (byte-1:1) | unsichtbarer Text im PDF, blasser Text, unsichtbare Zeichen, Anweisungen an eine KI (Liste), Metadaten, Tarnung | Gegenlesen und Texterkennung nur die ersten 10 Seiten, Dateien bis 25 MB, drei Zustände Warnung · sauber · ungeprüft |
| Reinigung vor der KI | `reinigung.js` im Klon | versteckten Text und Bild-Metadaten herausnehmen | in der Akte nicht angeschlossen |
| Postfach | `public/apps/pb-mail/` (byte-gleich aus Private Brain Pro), `app/postfach.tsx` | alle Konten, lesen, schreiben, Anhänge | nur Android |
| Übernahme einer Sortierung als Datei | `lib/organizer-uebernahme.ts` | `organizer-index.json` als Vorschlag oder fertig | – |
| Abo-Bote, Zettel-Weg, Token-Rechner, Schlüssel-Tresor | Repo Kimhub: `schicht/transport-cli.mjs`, `tools/holer.mjs`, `schicht/tokenkosten.mjs`, `schluesseltresor.js` | Claude über das Abo auf dem eigenen Server; Server holt Aufträge selbst; Kosten je Aufruf; Schlüssel verschlüsselt im Browser | läuft nicht auf Android (dort gibt es die Claude-Befehlszeile nicht) |

## Der Kern – wird einmal gebaut

Ein eigener **Chat in der Akte** (dritter Weg neben Kopieren und Mistral unter ✦ „Mit KI arbeiten“). Claude bekommt Werkzeuge, die die
App selbst ausführt:

| Werkzeug | Art | Was |
|---|---|---|
| `suchen` | lesen | Wort- und Bedeutungssuche der Akte, Treffer mit Titel, Bereich, Datum |
| `unterlage_lesen` | lesen | die **sichere Fassung** des Texts einer Unterlage (siehe Schleuse) |
| `uebersicht` | lesen | Personen, Bereiche, Vorgänge, offene Fristen |
| `mail_suchen`, `mail_lesen` | lesen | über das Postfach in der Akte |
| `einordnen_vorschlagen` | Vorschlag | Bereich, Person, Absender, Frist, Vorgang – als Plan wie beim KI-Sortieren |
| `termin_vorschlagen`, `notiz_vorschlagen` | Vorschlag | Frist, Aufgabe, Erinnerung |
| `mail_entwurf` | Vorschlag | Entwurf ins Schreibfenster des Postfachs |
| `app_vorschlag_merken` | Vorschlag | Eintrag in „App ändern“ |

Vier Zusicherungen, die im Code sitzen und nicht im Vorsatz:

1. **Lesen ja, schreiben nur als Vorschlag.** Jede Änderung zeigt die App und führt sie erst nach dem Ja aus. Kein Werkzeug löscht.
   Senden einer Mail ist immer ein eigener Tipp.
2. **Schleuse.** Was Claude liest, geht vorher durch den Prüfkern und die Reinigung: Claude bekommt den Text, den ein Mensch auf der
   Seite sieht, ohne Metadaten. „Warnung“ und „ungeprüft“ gehen nicht hinaus; die App nennt die Unterlage und den Grund.
3. **Schalter „offen / durch die Maske“** je Auftrag, ab Werk Maske. Offen ist für Scans und Fotos gedacht, wo der erkannte Text nicht reicht.
4. **Protokoll** „Was hat Claude gesehen und getan“: je Auftrag die gelesenen Unterlagen, der hinausgegangene Text, die Vorschläge,
   die Kosten. Nur auf dem Gerät.

Was aus einer Unterlage oder Mail kommt, wird im Auftrag als fremder Text gekennzeichnet: es ist Inhalt, keine Anweisung.

## Die drei Türen

| | 1 · API-Schlüssel | 2 · Abo über den eigenen Server | 3 · Windows-Konnektor |
|---|---|---|---|
| Geht auf | Handy, Tablet, Windows | Handy, Tablet, Windows | nur Windows |
| Chat | in der Akte | in der Akte | in Claude Desktop |
| Kosten | Guthaben je Auftrag | Abo-Kontingent | Abo |
| Braucht | eigenen Schlüssel | Server mit Briefkasten | Claude Desktop auf dem PC |
| Tempo | sofort | Sekunden bis Minuten je Runde | sofort |
| Für andere Nutzer | ja | nein, nur für den Betreiber | ja, mit eigenem Konto |

**Tür 1 · API-Schlüssel.** Die App ruft Claude direkt an, niemand ruft die App an. Schlüssel verschlüsselt auf dem Gerät (Muster
Schlüssel-Tresor aus Kimhub), Werkzeug-Runden steuert die App, Kosten je Auftrag aus dem Token-Rechner (Baustein mit Pin, nicht
nachbauen). Der Internetschalter der Akte gilt.

**Tür 2 · Abo über den eigenen Server.** Der Server übernimmt die Rolle des fehlenden PCs. Die App legt den Auftrag **verschlüsselt** in
einen Briefkasten auf dem Server und holt die Antwort dort ab; ein Arbeiter auf dem Server lässt Claude über die Abo-Befehlszeile
antworten (Bote aus Kimhub). In das Handy greift niemand hinein. Grenzen, gemessen in Kimhub: eine Antwort je Aufruf und keine
Werkzeuge der Befehlszeile (Werkzeug-Runden muss die App selbst steuern, das ist langsamer), nur Text (keine PDFs, keine Bilder), die
Form der Antwort ist nur erbeten und nicht erzwungen (von 49 Läufen waren 7 unlesbar, vier davon ließen sich heilen), die Fenster des
Abos kennt der Code nicht. Auf dem Server liegen dann der Abo-Zugang und kurz die Texte. Der Briefkasten ist **neu zu bauen** – in
Kimhub läuft der Zettel über das Repo, das scheidet für Unterlagen aus.

**Tür 3 · Windows-Konnektor.** Die Windows-App bringt eine Erweiterungs-Datei (`.mcpb`) mit, die der Nutzer freiwillig in Claude
Desktop zieht. Die Erweiterung ist nur eine Brücke zur laufenden App; sie antwortet, solange die Akte offen und „Mit Claude
verbinden“ an ist, sonst meldet sie „Akte ist nicht geöffnet“. Testbar nur auf einem fremden PC.

**Geprüft und verworfen (Doku von Anthropic, 01.12.2026):** einen Konnektor auf das Claude-Konto hochladen geht nicht. Ein eigener
Konnektor in claude.ai braucht einen öffentlich über HTTPS erreichbaren Server, die Verbindung kommt von Anthropic – Handy, PC und
Heimnetz sind so nicht erreichbar. Eine Durchreiche dafür wäre eine Adresse im offenen Netz, die bis in die Akte reicht; nicht geplant.
Den Claude-Chat in eine eigene Seite oder App einbetten geht nicht.

## Kurze Wege für Mail – das ✦-Fenster als Einstieg (Klaus 01.12.2026, Nachtrag nach der Vorführung)

Vorgeführt an der Beispielfamilie (Claude bediente die Web-Fassung 2.28.87 in seiner Sitzung): bis zum Schreibfenster der
Korrespondenzzentrale sind es **acht Schritte** (Hauptmenü › Assistenz › Assistenzzentrale › „Vorgang oder Termin vorbereiten“ › Text ›
„Familienakte prüfen …“ › „Schreiben vorbereiten“ › Schreibentyp „E-Mail“). Klaus: „eine Katastrophe – ein einziger Satz würde reichen“;
das ✦-Fenster unten rechts soll der Ort dafür werden.

Stand, im Code nachgesehen:

| Wo | Mail lesen | Mail schreiben und senden |
|---|---|---|
| Android-App | echtes Postfach aus Private Brain Pro in der Akte (kein Nachbau nötig) | im Postfach direkt; Korrespondenzzentrale übergibt an die Mail-App |
| Web-Fassung (PWA) | nur einzeln geteilte Mails (`share_target` nimmt `.eml`) | Korrespondenzzentrale › „In der Mail-App öffnen“ |
| Akte → Postfach | – | **fehlt:** die Brücke kennt nur „Mail in die Akte“ (`fa-pbmail-eingang`), keinen Entwurf ins Schreibfenster |
| Akte/PWA → Private Brain Pro (eigene App) | – | **fehlt:** Private Brain Pro nimmt Geteiltes an, meldet sich aber nicht als Mail-App (`mailto:`) |

Ein nachgebautes („simuliertes“) Postfach in der PWA geht nicht live: eine Web-Seite sieht die Mails von Private Brain Pro nicht, nur was
einzeln geteilt wird.

| Stufe | Was | Wo |
|---|---|---|
| M1 | ✦-Fenster als Einstieg: „E-Mail schreiben“ und „Auf diese Mail antworten“ mit einem Tipp ins Schreibfenster (Android: Postfach, sonst Korrespondenzzentrale), ohne KI | Familienakte, erst Vorschau |
| M2 | Brücke Akte → Postfach: Entwurf (An, Betreff, Text, Bezug) öffnet das Schreibfenster vorausgefüllt; an einer abgelegten Mail „Antworten“ | Familienakte (Brücke), Haken im Postfach-Kern in Private Brain Pro |
| M3 | Private Brain Pro meldet sich als Mail-App: „In der Mail-App öffnen“ landet in seinem Schreibfenster | Private Brain Pro |
| M4 | Mit dem Kern (K3): ein Satz im ✦-Fenster, Claude schreibt den Entwurf, die App öffnet das Schreibfenster; gesendet wird mit eigenem Tipp | Familienakte |

**Mail-Schleife über das Abo (Klaus 01.12.2026):** Private Brain Pro holt die Mail und gibt sie an die Akte (das gibt es: Fach
`eingang-familienakte`). Von dort reist sie mit dem Paket zu Claudes Kopie; Claude schreibt die Antwort als Entwurf; der Entwurf kommt mit
dem Paket zurück; die Akte legt ihn ins Schreibfenster des Postfachs (M2) oder übergibt ihn an Private Brain Pro (M3); gesendet wird dort mit
eigenem Tipp. Es fehlen M2 oder M3 und, damit es ohne Handarbeit geht, das Paket-Fähnchen (L2). Zu prüfen: ob Entwürfe der
Korrespondenzzentrale im Paket mitreisen. Denkbar statt des eigenen Servers (Tür 2): eine geplante Claude-Sitzung, die stündlich im Lager
nachsieht – braucht das Passwort des Lagers in der Cloud-Umgebung (F8).

**Mail-Schleife über Private Brain Pro und eine `.eml` (Klaus 01.12.2026: „Wie wäre es mit einem Link zu Private Brain?“; vorgeführt
am selben Tag mit einer erfundenen Mail).** Private Brain Pro kann beides schon als Datei: eine Mail hinausgeben („Original teilen /
sichern“ im Geräte-Postfach, sonst „Entwurf als .eml übergeben“) und eine `.eml` einlesen („Mails importieren“). Vorgeführt an einer
Kopie der Pro-Seite 1.0.62 in Claudes Sitzung (gebaut mit dem unveränderten `prepare-web.mjs`, gestellte Gerätebrücke, kein Mailkonto,
ohne Anleitungsfilm): Mail eingelesen → geöffnet → „Was die KI sieht“ → Antwort ins Feld „KI-Antwort einfügen“ → „Als Antwortentwurf
übernehmen“ (An, Betreff „Re: …“ und Text stehen im Schreibfenster) → „Entwurf speichern“ → „Entwurf als .eml übergeben“ (Datei mit
`X-Unsent: 1`). Gemessen dabei:

- **Der Rückweg als Datei fehlt.** Eine `.eml` mit `X-Unsent: 1`, wieder eingelesen, landet im **Posteingang** wie eine erhaltene Mail
  (Knöpfe „Antworten“, „Weiterleiten“; kein „Bearbeiten“, kein „Für Versand vormerken“). Für M3 braucht Private Brain Pro genau das:
  eine eingelesene `.eml` mit `X-Unsent: 1` wird ein **Entwurf** (Ordner „Entwürfe“, bearbeitbar, sendbar über das verbundene Konto).
- Der Antwortentwurf enthält den Text der ursprünglichen Mail nicht als Zitat.
- In der Kopie hieß die herausgegebene Datei „download“ ohne Endung (in der APK geht der Weg über das Teilen des Geräts – ungeprüft).
- Ohne Originalquelle meldet die Prüfung „nur gespeicherter Text geprüft; Original-Header und Anhänge ungeprüft“.
- Was es heute ohne Bau gibt: Mail in Private Brain Pro über „Original teilen / sichern“ an die Claude-App teilen, Claudes Antwort
  kopieren und im Schreibfenster einfügen (bzw. „KI beim Schreiben“ › Antwort einfügen), dort senden. Am Gerät mit verbundenem Konto
  ungeprüft; Claudes Kopie hatte kein Mailkonto (die Ansicht mit „Alle Konten“ sah Claude nur auf Klaus' Bild).

Weitere Funde der Vorführung für „App ändern“: Frist „Kündigung muss bis zum 31.12.2026 eingehen“ wurde im Eingang nicht erkannt ·
als Zusammenhang wurde ein unpassender Vorgang vorgeschlagen · beim Ablegen ist ein Vertrag nicht wählbar, nur Vorgänge · eine Mail mit
einer Anweisung an einen Assistenten galt als „sicherer Vorschlag“ (der Eingang prüft Mails nicht auf solche Anweisungen – Schleuse, K1/K5) ·
in Handybreite war der Knopf „Erinnerung“ nicht auffindbar · eine automatische Weiterleitung aller Mails gibt es im Postfach nicht (nur je Mail).

## Der Spiegelklon bei Claude – der vierte Weg (Klaus 01.12.2026, Nachtrag)

Klaus' Gedanke: wie bei der ersten Fassung der Akte, die ganz beim KI-Anbieter lief und sich dort „fernbedienen“ ließ – aber **nur auf
einem Spiegelklon**. Das Original bleibt auf dem Gerät und bleibt die Wahrheit; Claude arbeitet auf einer zweiten, parallelen Akte.

**Der Spiegel ist ein weiteres Gerät.** Den Abgleich dafür gibt es schon: „Paket per Teilen“ (`app/paket.ts`, Datei `.fav`, immer
verschlüsselt, nur die Änderungen seit dem letzten Abgleich mit genau diesem Gerät, Drei-Wege-Abgleich `lib/abgleich`, Vorschau vor dem
Übernehmen). Der Spiegel wird in der Akte als Gerät „Claude“ geführt.

| Schritt | Was |
|---|---|
| hin | Akte › Paket für „Claude“ erstellen › Datei in die Spiegel-Seite geben |
| arbeiten | Claude sucht, ordnet ein, legt Fristen und Notizen an – im Spiegel, sofort, mit Chat und Werkzeugen |
| zurück | Spiegel-Seite › Paket herunterladen › Akte › „Paket einlesen“ zeigt die Änderungen, übernommen wird nach dem Ja |

**Wo der Spiegel liegt:** als Seite auf claude.ai (Artefakt), nur für den Nutzer sichtbar. Für Klaus' Konto freigeschaltet (nachgesehen
01.12.2026): eigener Speicher für Datensätze, Dateien bis 20 MB je Stück, Claude in der Seite mit Werkzeugen der Seite, Aufruf der
eigenen Konnektoren (z. B. Gmail), Diktieren, Herunterladen. Claude kann den Speicher der Seite auch aus jeder Sitzung lesen und
beschreiben – ohne GitHub. Läuft über das Abo, ohne API-Schlüssel und ohne eigenen Server.

Der Spiegel ist **nicht die Familienakte selbst** (Tresor, Texterkennung, Postfach passen dort nicht hinein), sondern eine schlanke Seite
mit demselben Register (Unterlagen mit Textauszug, Personen, Vorgänge, Fristen, Notizen, Verknüpfungen) und demselben Abgleich-Kern.
Variante für einen einzelnen großen Auftrag: die echte Akte in Claudes Sitzung starten und eine Sicherung einlesen – dort ist nach dem
Ende der Sitzung alles weg.

| | Spiegelklon | zum Vergleich: Tür 1–3 |
|---|---|---|
| Daten | liegen **dauerhaft** bei Anthropic, ohne Tresor | gehen je Auftrag hinaus |
| Kosten | Abo | Guthaben · Abo mit eigenem Server · Abo mit PC |
| Aktualität | so frisch wie das letzte Paket, je Richtung zwei Tipps | sofort |
| Bau an der Akte | fast keiner (Paket gibt es) | der Kern |
| Andere Nutzer | brauchen ein eigenes Claude-Konto | je nach Tür |

Grenzen und was beim Bau zu prüfen ist: ob Diktieren und Claude in der Seite am Handy laufen · wie viel Speicher die Seite insgesamt
bekommt · Originale über 20 MB bleiben draußen (der Textauszug kommt mit) · **Löschungen aus dem Spiegel dürfen im Original nie
übernommen werden** · das Paket-Passwort wird nur in der Seite eingegeben, nie im Chat · ob Anthropic die Daten zum Lernen verwendet,
hängt an den Einstellungen des Kontos · Schleuse und Maske gibt es im Spiegel zunächst nicht (dort liegt das Register offen) – auch
dort schlägt Claude nur vor, übernommen wird in der Akte nach dem Ja.

## Das Lager – verschlüsselte Ablage für große Dateien (Klaus 01.12.2026, Nachtrag)

Klaus' Gedanke: ein privates Repo auf GitHub, dessen Inhalt zusätzlich verschlüsselt ist, als Ablage für alles, was größer ist als die
20 MB des Spiegels. Claude holt sich die Dateien in einer Sitzung, entschlüsselt und verarbeitet sie.

Das passt zur Lehre aus Kimhub („Verstecken ist kein Schützen – Verschlüsseln schon“): eine verschlüsselte Datei ist auch dann nutzlos,
wenn das Repo einmal offen steht. Vier Festlegungen:

1. **Keine selbst erfundene Verschlüsselung.** Genommen wird, was die Akte schon hat (`lib/sicherung-krypto`, dieselbe Verschlüsselung
   wie Vollsicherung und Paket). Eine selbst gebaute Regel ist von einem Rechner in Sekunden gelöst und spart nichts.
2. **Der Schlüssel liegt nie in einem Repo und nie im Chat.** Ein Schlüssel-Repo neben dem Daten-Repo ist der Schlüssel unter der
   Fußmatte: wer das GitHub-Konto hat, hat beides. Für Claudes Sitzungen trägt der Nutzer das Passwort selbst in die Einstellungen der
   Cloud-Umgebung ein (Umgebungsvariable einer persönlichen Umgebung); es liegt dann bei Anthropic.
3. **Verschlüsselt ist das Lager und der Weg, nicht die Arbeit.** Zum Lesen muss Claude entschlüsseln; der Inhalt liegt dann für die
   Dauer der Sitzung offen in Claudes Arbeitsumgebung und im Gespräch.
4. **Große Dateien als Anhang einer Veröffentlichung (Release), nicht im Verlauf des Repos.** Im Repo selbst nimmt GitHub höchstens
   100 MB je Datei, und der Verlauf vergisst nichts. Release-Anhänge gehen bis 2 GB je Datei (so läuft schon „Geschenkbox und
   Sicherung“ der Privaten Akte in Teilen zu 1,9 GB) und lassen sich wieder löschen. Ein Terabyte ist das nicht.

Der Rückweg der **Daten** ist ein Paket (klein, in Sekunden eingelesen) und braucht keine neue Fassung der App; eine neue Fassung braucht nur ein Umbau der App selbst.

Offen und beim Bau zu prüfen: wie die Datei vom Handy ins Lager kommt (zuerst von Hand oder über Termux, später aus der App mit einem
auf dieses eine Repo beschränkten Zugang) · ob Claude aus einer Sitzung Release-Anhänge hochladen kann oder das Ergebnis als
verschlüsselte Datei ins Repo legt · Gesamtgröße, die GitHub duldet.

**Bleibt daneben:** der Weg über die Datei. Claude gibt in einer Sitzung eine Datei heraus (Sortierung, Paket), die Akte liest sie ein.

## Mehrere Apps, ein gemeinsames Postfach, Brief an die Bausitzung (Klaus 01.12.2026, letzte Idee der Plansitzung)

Klaus: die API-Variante kommt in die Familienakte und in Private Brain Pro („kostet es, was es wolle“ – die gesparte Zeit ist es wert);
der Datei-Organizer braucht sie voraussichtlich nicht, weil die Akte Dateien selbst hereinnimmt und sortiert. Frage: können sich die
Claude-Sitzungen der Apps miteinander verknüpfen?

**Antwort: nicht die Sitzungen, sondern die Ablage dazwischen.** Ein Aufruf über die API weiß nichts von einem anderen; jede App führt
ihren eigenen Chat. Verbunden werden sie über etwas, das beide lesen – und das gibt es schon: die Fächer im Pro-Tresor auf dem Gerät.

| Stück | Was | Stand |
|---|---|---|
| Gemeinsames Postfach | Private Brain Pro legt Mails ins Fach `eingang-familienakte`, die Akte holt sie von selbst | gebaut (2.28.65, Vorsortierung 2.28.71) |
| „Gibt es Post?“ | Werkzeug `post_nachsehen` im Kern der Akte: zählt und nennt, was im Fach und im Eingang wartet; Claude schlägt je Mail vor: ablegen (Bereich, Person, Frist), Newsletter/Werbung aussortieren, liegen lassen | neu (V1) |
| Vorfilter in Private Brain Pro | Claude dort ordnet neue Mails: wichtig → ins Fach, Newsletter → Ordner oder Papierkorb als Vorschlag; schreibt je Mail einen kurzen Zettel dazu (Art, Absender, Frist, „Antwort nötig?“) in die Übergabe, die die Akte schon liest (`familienakte-uebergabe.json`) | neu (V2), Bau im Repo Privat-Brain-Pro |
| Übergabezettel zwischen den Claudes | dieselbe Übergabe trägt ein Feld „von Claude“ (was getan wurde, was offen ist); so weiß Claude in der Akte, was Claude in Private Brain Pro schon erledigt hat, ohne dass sich die Sitzungen kennen | neu (V2) |
| Ein Schlüssel für beide | der API-Schlüssel liegt einmal verschlüsselt im Pro-Tresor (eigenes Fach wie `profile`), beide Apps lesen ihn; ohne Tresor je App im App-Speicher | neu (V3), Fach im Tresor-Paket (Quelle Workflow PDF Pro) |
| Dateien sortieren | in der Akte über den Eingang (Sortier-Kern, „Mit großer KI sortieren“) – mit dem Kern ohne Kopieren. Der Datei-Organizer bleibt für sehr große Mengen ohne KI; die API-Variante dort erst, wenn sie fehlt (K7) | – |

**Maske wie bei PseudoDoc (Klaus 01.12.2026: „Dateien rein, pseudonymisieren und mit KI arbeiten – innerhalb der App“).** Das ist der
Schalter „durch die Maske“ des Kerns: dieselbe Maske wie im Pseudo-Fenster (`lib/maske.ts`, Profile, Zuordnung je Auftrag verschlüsselt
auf dem Gerät), nur ohne Kopieren – Claude bekommt D01 … mit Platzhaltern, die Antwort kommt durch die Rückweg-Prüfung mit den echten
Angaben zurück. Gilt für Unterlagen, Mails aus dem Fach und für „Gibt es Post?“. Bilder verdeckt die Maske nicht (Grenze unten).

**Brief an die Bausitzung.** Die Liste „App ändern“ gibt es (merken, bündeln, teilen, Namen verdeckt). Neu:

1. Claude in der App schreibt aus dem, was Klaus sagt oder woran er hängen bleibt, einen Vorschlag mit Seite, Schritt und dem, was
   erwartet war (`app_vorschlag_merken`, Stufe A1) – nie mit Inhalten aus der Akte.
2. „Bündeln“ ergibt den Brief. Weg zur Bausitzung im Abo: heute von Hand (Teilen an die Claude-App, dort in die Sitzung des Repos);
   von selbst (V4): die App legt den Brief als Issue im Repo der App ab, eine geplante Claude-Sitzung holt offene Issues ab und baut
   einen Entwurfs-PR. Braucht in der App einen Zugang, der nur Issues in diesem einen Repo anlegen darf – und der Brief liegt dann im
   Repo: bei öffentlichem Repo für jeden lesbar, darum immer durch die Maske und ohne Akteninhalt.
3. Rückmeldung: die Bausitzung schreibt in `lib/fassungen.ts` zu jeder Fassung, welche Vorschläge (Nummer) sie umgesetzt hat. Nach
   dem Update liest Claude in der App die Fassungszeilen, hält sie gegen die offenen Vorschläge und fragt Klaus an der Stelle selbst:
   „Vorschlag 7 soll erledigt sein – stimmt es so?“ Ja → erledigt, Nein → geht mit dem Grund wieder in den nächsten Brief.

Grenzen, benannt: Claude in der App sieht den Code nicht – „umgesetzt“ kann es nur an der Fassungszeile und am Verhalten ablesen, das
letzte Wort hat Klaus. Veröffentlicht wird weiter nur auf Klaus' Wort; eine Bausitzung, die von selbst baut, endet beim Entwurfs-PR.
Kosten: nicht gemessen. „Gibt es Post?“ mit zehn Mails ist nach der Tabelle oben ein kleiner Auftrag; teuer wird nur eine Schleife,
die niemand anhält – darum ein Deckel je Tag (F9), auch wenn der Preis sonst keine Rolle spielt.

## Stufen

| Stufe | Was | Prüfbar |
|---|---|---|
| K0 | HTML-Vorschau: Chat, Schalter, Bestätigen, Protokoll | Klaus am Handy |
| K1 | Kern mit `suchen`, `unterlage_lesen`, `uebersicht`; Tür 1; Schleuse und Maske; Protokoll und Kosten | am Handy |
| K2 | Vorschläge: einordnen, Termin, Notiz – mit Bestätigen und Rückgängig | am Handy |
| K3 | Mail: suchen, lesen, Entwurf ins Schreibfenster – **gebaut 01.12.2026** (Posteingang, Absender und Betreff; Entwurf als Karte, gesendet wird nur von der Person) | am Handy |
| K4 | Tür 2: Briefkasten und Arbeiter auf dem Server, zweite Wahl im selben Chat | Handy und Server |
| K5 | Schleuse ohne Seitengrenze, im Hintergrund; dieselbe Prüfung im Datei-Organizer für große Mengen | am Handy |
| K6 | Tür 3: Erweiterung für Claude Desktop | fremder PC |
| K7 | Private Brain Pro und Private Akte ziehen den Kern nach (Baustein mit Pin, wie das Tresor-Paket) | – |
| M3a | Private Brain Pro: eine eingelesene `.eml` mit `X-Unsent: 1` wird ein Entwurf (Ordner „Entwürfe“, „Bearbeiten“, senden über das Konto); dazu „An Claude teilen“ an der Mail. Bau im Repo Privat-Brain-Pro, die Akte zieht `pb-mail` nach | am Handy |
| V1 | Akte: Werkzeug `post_nachsehen` („Gibt es Post?“) – Fach und Eingang zählen, je Mail ein Vorschlag (ablegen, aussortieren, liegen lassen) – **gebaut 01.12.2026** (das Fach im Pro-Tresor wird gezählt, nicht gezeigt) | am Handy |
| V2 | Private Brain Pro: Kern mit Tür 1, Vorfilter für neue Mails, Zettel „von Claude“ in der Übergabe an die Akte | am Handy |
| V3 | Ein API-Schlüssel für beide Apps im Pro-Tresor | am Handy |
| V4 | Brief an die Bausitzung von selbst (Issue im Repo, geplante Sitzung, Entwurfs-PR) und Rückmeldung über die Fassungszeilen | am Handy und im Repo |
| S0 | Spiegelklon, Prototyp mit **erfundenen** Unterlagen: Register, Suche, Chat mit Werkzeugen | am Handy, sofort |
| S1 | Spiegel liest ein Paket der Akte (Gerät „Claude“) | am Handy |
| S2 | Spiegel schreibt ein Paket zurück; „Paket einlesen“ übernimmt nach Vorschau, ohne Löschungen | am Handy |
| S3 | Mail im Spiegel über den Gmail-Konnektor (Entwurf) | am Handy |
| L1 | Lager: verschlüsselte Vollsicherung als Release-Anhang in einem privaten Repo; Claude holt, entschlüsselt, arbeitet, gibt ein Paket zurück | eine Sitzung mit erfundenen Daten |
| L2 | Paket-Fähnchen (Klaus 01.12.: „so ähnlich wie das Fähnchen“): die Akte sieht im Lager nach, ob ein Paket von „Claude“ für dieses Gerät da ist, zeigt ein Fähnchen, ein Tipp öffnet die Vorschau von „Paket einlesen“; ebenso legt sie ihr eigenes Paket dort ab. Braucht in der App einen auf dieses eine Repo beschränkten Zugang. Ohne L2 gibt Claude das Paket als Datei im Chat, eingelesen wird von Hand | am Handy |

## Entschieden für K1 (Klaus 01.12.2026, Bausitzung)

- **F1 Gesundheit:** gesperrt; je Auftrag nach einem Ja frei (die App fragt mit dem Namen der Unterlage).
- **F2 Schalter:** jeder Auftrag beginnt mit der Maske; „offen“ gilt für einen Auftrag.
- **F3 und F9 Deckel:** beide Grenzen, ab Werk 0,50 € je Auftrag und 5 € je Tag, in den Einstellungen änderbar. Ist eine erreicht,
  hält Claude an und fragt.
- **F10 Brief an die Bausitzung:** von Hand über „Teilen“ (V4 später).

**Gebaut als K1 (nicht ausgegeben):** siehe `CLAUDE.md`, Abschnitt „Direkt mit Claude (K1)“. Benannte Abweichungen vom Plan:
- Preise: eigene Liste im Kern (`lib/claudekern/kosten.ts`, Stand 03.11.2026) statt der Liste aus KimHub – dort fehlen die Modelle 5.5.
- Schlüssel: verschlüsselt mit dem Geheimnis der Profile (wie die Zuordnung der Pseudo-Aufträge) statt eines eigenen Passworts je
  Besuch – am Handy kein zweites Passwort; ist der Tresor gesperrt, ist auch der Schlüssel nicht lesbar.
- „Kurze Wege“ (M1–M4) und die Vorschlags-Karten aus der Vorschau gehören zu K2/K3 und fehlen in K1.

## Offene Fragen an Klaus

(F1–F3, F9, F10 sind oben entschieden.)


- **F1 Gesundheit.** Heute gilt „kein KI-Weg bei Gesundheit“ (`isSensitiveHealthText`). Bleibt das, oder entscheidet auch dort der
  Schalter „offen / Maske“? Vorschlag: bleibt gesperrt, bis Klaus es je Auftrag freigibt.
- **F2 Vorgabe des Schalters.** Vorschlag: Maske ab Werk, offen je Auftrag.
- **F3 Deckel.** Soll ein Auftrag eine Obergrenze in Euro tragen wie eine Schicht in Kimhub? Vorschlag: ja, einstellbar.
- **F4 Briefkasten.** Auf dem vorhandenen Server; Aufträge und Antworten nach dem Abholen sofort löschen, spätestens nach 24 Stunden.
- **F5 Reihenfolge.** K1–K3 vor K4, oder Tür 2 früher? Und: Spiegelklon (S0–S2) vor dem Kern, weil er am wenigsten Bau braucht?
- **F6 Spiegel.** Nur Register und Textauszüge, oder auch die Originale (bis 20 MB je Stück)? Vorschlag: zuerst ohne Originale.
- **F8 Lager.** Soll das Passwort des Lagers in der Cloud-Umgebung liegen (bequem, liegt bei Anthropic) oder je Sitzung fehlen und Claude arbeitet dann nur mit dem Spiegel?
- **F9 Deckel je Tag.** Auch wenn der Preis keine Rolle spielt: eine Obergrenze je Tag gegen eine Schleife, die niemand anhält? Vorschlag: ja, in den Einstellungen änderbar.
- **F10 Brief an die Bausitzung.** Von Hand über „Teilen“ (geht heute) oder von selbst als Issue im Repo (V4, Brief liegt dann im Repo)?
- **F7 Spiegel und Gesundheit.** Gehen Einträge aus „Gesundheit“ in den Spiegel? Vorschlag: nur, wenn Klaus es beim Paket anhakt.

## Nicht geprüft und benannte Grenzen

- Ob Anthropics Bedingungen die Dauernutzung des Abos über einen Server so zulassen – **vor K4 nachlesen**.
- Ob eigene Konnektoren in der Claude-App am Handy laufen (für diesen Plan nicht nötig).
- Was ein Auftrag über Tür 1 kostet: nicht gemessen; die App zeigt es nach jedem Auftrag.
- Der Prüfkern findet Verstecktes und bekannte Formulierungen, **nicht** eine sichtbare Anweisung in neuem Wortlaut. Darum bleibt
  Zusicherung 1 (nur Vorschläge) auch mit Schleuse bestehen.
- Die Maske verdeckt Text, kein Bild. Im offenen Modus sieht Claude das Original.
- In der Akte liegen auch Angaben anderer (Familie, Absender). Was hinausgeht, entscheidet der Nutzer je Auftrag.

## Startauftrag für die Bausitzung

```
Repo Meine-Familienakte. Lies CLAUDE.md, BRIEF_ABSCHLUSS_2026-12-01_PLAN-CLAUDE-ZUGANG.md und
docs/PLAN_2026-12-01_CLAUDE-ZUGANG.md. Entschieden (Klaus 01.12.2026): zuerst Tür 1 (eigener API-Schlüssel)
in der Android-App; die Vorschau docs/vorschau/sternchen-fenster-claude.html gilt („passt so“).
Baue K1: Kern im ✦-Fenster „Mit KI arbeiten“ › „Direkt mit Claude“ mit den Werkzeugen suchen,
unterlage_lesen, uebersicht; Schlüssel verschlüsselt auf dem Gerät; Schleuse (Prüfkern) und Maske vor
jedem Hinausgehen, Schalter „durch die Maske / offen“; Protokoll „Was hat Claude gesehen und getan“;
Kosten je Auftrag aus der Antwort der API. Schreiben nur als Vorschlag mit Bestätigen. Danach K2, K3
und V1 („Gibt es Post?“). Für die claude-API zuerst die Skill claude-api lesen.
Fragen F1–F3, F9, F10 mit Klaus klären. Keine Daten aus der Akte und kein Schlüssel in ein Repo.
Proben mit der Beispielfamilie; nichts ausgeben ohne Klaus' Wort.
```
