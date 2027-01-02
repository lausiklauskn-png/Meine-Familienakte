# Familientermine (ab Familienakte 2.28.166, Stand 01.01.2027)

Klaus 01.01.2027: „wenn ich unterwegs bin und nur den Notizblock benutze und mit jemandem einen Termin absprechen möchte … dass meine Familie auch sieht, welchen Termin ich gerade abgemacht habe und den sozusagen bestätigt oder zurückruft“.
Gilt für Familienakte, Private Akte und Notizblock. Der Rechenkern steht (`lib/familientermine.ts`), der Netzteil auch (`lib/familiengruppe.ts`: Schlüssel, Fach, Zettel holen und hinlegen, am echten Briefkasten geprüft), Anzeige und Speicher der Familienakte ebenso (`app/familientermine.ts`, `app/familie-teil.tsx`). Klaus 01.01.2027: „Ja, bau es mit dem Haken Familie“, und: nur wer die Zugangsdaten hat, soll Zugriff haben, die Termine bleiben in der Familiengruppe.

## Was man sieht
- Am Termin ein Haken **„Familie“** (ab Werk aus). Nur was ihn trägt, geht hinaus. Ein privater Termin nie.
- Bei den anderen steht der Termin im Kalender mit „von Anna“ und zwei Knöpfen: **Passt** · **Passt nicht** (dazu ein kurzer Satz, wer mag).
- Bei Anna steht am Termin, wer geantwortet hat. Ändert sie Tag, Uhrzeit oder Titel, gelten alte Antworten nicht mehr: „noch keine Antwort auf die Änderung“.

## Format `familientermine-1` (nie ändern, Neues nur als neue Nummer)
Eigenes Fach auf dem Server, eigener langer Schlüssel: die **Familiengruppe**. Der Server kann nichts lesen; wer den Schlüssel nicht hat, findet nicht einmal das Fach.

**Wer dazugehört**
- Den Schlüssel würfelt das erste Gerät, an dem jemand „Familie“ anhakt. Dabei fragt die App einmal und nennt die Namen: **„Anna und Bert teilen dein Portemonnaie. Sollen sie Termine mit dem Haken ‚Familie‘ sehen?“** · **Ja** · **Nein, nur per QR-Code**. Nichts ist vorgewählt (Fund HS-GELD: das Heft bekommt jeder, der das Portemonnaie teilt, auch ein Freund mit „Nur Portemonnaie“).
- Bei „Ja“ reist er im gemeinsamen Portemonnaie-Heft als eigenes Ding `x:familie` mit EINEM Feld (Fach und verschlossener Schlüssel zusammen, sonst mischte das Heft zwei Gruppen). Wer später dazukommt, bekommt ihn dann auch: das steht beim Verbinden unter „Nur Portemonnaie“. Bei „Nein“ steht im Heft nichts.
- **⛔ Das „Ja“ gilt nur für dieses Portemonnaie** (Fund HS-WPP 2, 01.01.2027). Gespeichert wird sein Kennzeichen, nicht bloß „ja“; nur in genau dieses Heft kommt die Gruppe. Verband sich Berts Gerät später mit Carlas Portemonnaie, schrieb es sonst Annas Gruppe dort hinein. Ein „Ja“ ohne Kennzeichen gilt als Nein. Eine beendete Gruppe im Heft macht der neuen Platz, eine andere nur im Augenblick des eigenen Wechsels; Namen kommen nur dazu, nie weg.
- **Name schon in der Gruppe?** Wer ihn neu tippt, wird gefragt: „Bist du das?“ Sonst bekäme er eine neue Kennung, und seine alten Termine gehörten niemandem mehr.
- Die eigenen Geräte mit dem Briefe-Code bekommen ihn immer, auf diesem Weg. Nach „Beenden“ des Portemonnaies ist das Heft weg; jede App merkt sich die Gruppe darum selbst.
- **⛔ Kein Gerät wechselt von selbst die Gruppe** (Fund HS-WPP 2, 01.01.2027: sonst sähen zwei Familien gegenseitig alles). Kennt ein eigenes Gerät oder das Portemonnaie-Heft eine andere Gruppe, bietet die App sie nur an, mit Namen: „Wechseln“ · „Nein“. Ebenso beim QR-Code. Am Termin steht „Die Familiengruppe sieht ihn nicht · Zeigen“. Selbst verlassene, ersetzte und abgelehnte Fächer merkt sich jedes Gerät (`ersetzt`, `nein`, beides Listen) und nimmt sie nie von selbst wieder, auf ausdrücklichen Tipp oder QR-Code schon; beendete (`tot`) gar nicht mehr. `wegHinterlassen`, `weiter` und `geltendeGruppe` im Netzteil werden nicht benutzt: keine App darf ihnen ohne Frage folgen.
- **⛔ Der Haken gilt EINER Gruppe** (zweiter Fund HS-WPP 2, 01.01.2027). Beim Tippen schreibt die App sofort das Fach der Gruppe an den Termin: `familie` = `{ frei, fach, marke }`. Es reist mit ihm auf die eigenen Geräte. Hinaus geht er nur an genau dieses Fach, auf jedem Gerät; fehlt es oder ist das Gerät in einer anderen Gruppe, geht nichts hinaus. `eigeneSetzen` verlangt darum `fach` an jedem Termin und in der Lage. Ohne das zeigte ein eigenes Tablet in Annas Gruppe einen Termin, der nur für Carla gedacht war. „Zeigen“ schreibt das neue Fach und lässt die alte Marke weg; in der bisherigen Gruppe verschwindet der Termin, sobald dort ein eigenes Gerät abgleicht.
- **⛔ Zurückgenommen heißt leer** (Fund HS-WPP 2, 02.01.2027; bis 2.28.167 blieben Titel und Tag bis dreißig Tage nach dem Termin im Zettel, auch für später Dazugekommene): `weg` behält nur Kennung, Nummer und als Ablauf das Jahresende (`tag`), Titel „!“, weil ältere Fassungen beides verlangen. Empfänger leeren auch, was sie schon gespeichert haben, den Satz in Antworten darauf und ältere Zettel eines anderen Geräts derselben Person (`geleert`). Früher Zurückgenommenes geht nach dem Update einmal geleert neu hinaus. Proben gegen die echten Fassungen 2.28.166 und .167 (`scripts/alt/`).
- **⛔ Was ein Gerät selbst zuletzt gesagt hat, darf es ändern; was ein anderes Gerät derselben Person sagte, nicht schon deshalb, weil es hier anders steht** (2.28.169, ersetzt `nochEinGeraet`). Der Kern merkt sich je Termin die Fassung der Gruppe, die zuletzt mit dem Eintrag hier übereinstimmte (`gesagt` im Buch, nur Nummer und Abdruck, nur auf dem Gerät). Steht dort noch genau sie, hier aber etwas anderes, geht die Änderung hinaus. Steht dort eine andere, bleibt sie. Damit wechselt ein kopierter Termin auch zwischen zwei Seiten, die beide für sich Briefe abgleichen, nicht mehr hin und her. `frisch` zählt nur noch, solange hier nichts gemerkt ist; ohne Briefe-Abgleich gibt die App `einzeln` mit, dann gilt es nur für Termine, die kein anderes Gerät derselben Person führt.
- **⛔ Ausdrücklich zurückgenommen scheitert nie daran:** Haken weg, gelöscht, privat. Aber nur einmal; zeigt ihn danach ein anderes eigenes Gerät ausdrücklich wieder, bleibt er.
- **Wer die Gruppe verlässt und wiederkommt**, bekommt eine neue Gerätekennung. Die App hebt `gesagt` je Gruppe auf (`frueher`) und gibt es dem neuen Buch mit; sonst sähen die anderen einen Termin weiter, den man inzwischen einer anderen Gruppe gezeigt hat (Fund der Notizblock-Sitzung).
- **Antwort ohne Termin:** Räumt der Urheber ihn zuerst weg, bleibt die Antwort noch dreißig Tage (`offen`), falls er nur noch nicht angekommen ist, dann geht sie samt Satz.
- **Bevor eine App ihre Termine leert** (Private Akte, „Akte leeren“), ruft sie `familieAllesZurueck`. Kommt `fertig: false` zurück (kein Netz), muss sie vorher sagen, dass `zahl` Termine bei den anderen stehen bleiben. Die Familienakte hat keinen solchen Knopf.
- **⛔ Eine laufende Runde darf einen Wechsel nie zurückdrehen:** Jedes Schreiben nach einer Antwort des Servers prüft, ob das Gerät noch in derselben Gruppe ist.
- **Haben beim QR-Code beide Geräte eine Gruppe**, gibt das Gerät, das den Code zeigt (Klaus: „wo ich den Code generiere, das ist das Ausgangsgerät“). Das geht auch, wenn beide sonst schon verbunden sind.
- **Verlassen** geht an jedem Gerät für sich („Gruppe ›“ am Haken). Was die anderen schon sehen, bleibt bei ihnen.
- Beim Verbinden mit QR-Code kommt eine dritte Wahl dazu: **„Nur Familientermine“**. So sieht jemand die Termine, aber kein Geld und keine Briefe.
- **Wer bist du?** Beim ersten Haken oder der ersten Antwort fragt jede App einmal: die Namen aus der Gruppe oder „jemand Neues“. Daraus kommt die Personen-Kennung (`pid`), auf allen Geräten und Apps eines Menschen dieselbe. Der Name ist nur Anzeige.
- Am Haken steht, wer es sieht: „Familie (Anna, Bert)“. Ohne Gruppe führt der Haken zum Verbinden, es geht nichts hinaus.
- **Andere herausnehmen** gibt es in der ersten Fassung nicht als Knopf. Ehrlich wirken kann es nur bei jemandem mit „Nur Familientermine“ (neue Gruppe für die anderen). Wer das Portemonnaie teilt, bekäme jeden neuen Schlüssel gleich wieder: dafür muss zuerst das Portemonnaie getrennt werden. Das steht hinter ⓘ.

Die bestehenden Formate `private-akte-abgleich-1`, `notizblock-abgleich-1`, `kueche-abgleich-1` bleiben, wie sie sind. Ein älteres Gerät im Portemonnaie-Heft übergeht das neue Feld.

Jedes Gerät schreibt **nur seinen eigenen Zettel** `g:<Gerät>`, so überschreibt niemand einen anderen:

```
{ v: 1, geraet, pid, name, app, z: <zählt jedes Schreiben>,
  termine:   { <uid>: { n, von: <pid>, titel, tag, zeit?, bisTag?, endeZeit?, weg?: 1 } },
  antworten: { <uid>: { zu: <n>, m, wort: "passt"|"passt-nicht", satz? } } }
```

Was gilt, rechnet allein `lib/familientermine.ts`; die Regeln stehen dort oben. `uid`: in den Akten `uidVon`, im Notizblock `<id>@notizblock`.

## Regeln für Speicher und Netz
- **Einschalten:** eine App, die den Kalender der Familienakte mitnimmt, ruft beim Start `familieFuer("<eigene Datenbank>")`; ohne das fehlen Haken und Anzeige. Sie braucht `familieLesen`/`familieSetzen` am Zugang des Portemonnaies, das Ereignis `familienakte:familie-jetzt` und die Runde aus `app/server-abgleich-karte.tsx`.
- **Marke am Termin:** jede App speichert am eigenen Termin ein Feld `familie` = `{ frei, fach, marke }`. Es reist mit dem eigenen Abgleich. An der Marke erkennt ein Gerät mit altem Stand, dass es nichts Neues weiß. Die Marken aus `eigeneSetzen` gehören in dasselbe Schreiben wie die Änderung.
- **Haken hier, auf dem anderen eigenen Gerät zurückgenommen** (`haengt`): die App zeigt „Auf einem anderen Gerät zurückgenommen · Wieder zeigen“, sie zeigt ihn nie von selbst wieder.
- **Feste Reihenfolge jeder Runde, in allen drei Apps** (Fund Notizblock-Bausitzung, alle Verschränkungen nachgerechnet): 1. Zettel der Gruppe holen. 2. Den eigenen Abgleich ganz durchführen, holen und ablegen. 3. `eigeneSetzen` auf dem Stand aus 2; `frisch` nur, wenn 1 und 2 in dieser Folge ohne Fehler liefen, und `einzeln`, wenn es keine verbundenen eigenen Geräte gibt. 4. Erst dann den eigenen Zettel hinlegen. Scheitert das eigene Ablegen, wartet auch der Zettel. Ohne verbundene eigene Geräte entfällt 2. Was sich nach 2 ändert, gehört in die nächste Runde. So lag alles, was in der Gruppe zu sehen ist, vorher schon im eigenen Fach.
- **Zettel auffrischen:** jedes Gerät legt seinen Zettel spätestens alle zwei Tage neu hin, auch ohne Änderung. Sonst sieht jemand, der später dazukommt, nichts.
- **`pid`** reist im eigenen Abgleich und in `x:familie` mit (Namen und Kennungen der Gruppe), damit „Wer bist du?“ auch dann alle nennt, wenn gerade kein Zettel da liegt.
- **Falsch getippt:** „Ich bin jemand anderes“ → `personWechseln`, danach `eigeneSetzen` mit allen angehakten als `getippt`.
- **Geräte-Kennung und Buch nie in die Sicherung:** nach dem Zurückholen würfelt das Gerät eine neue.
- Führen zwei Menschen dieselbe Akte, blendet die Anzeige fremde Termine aus, deren `uid` es hier schon gibt (`hier`).

## Grenzen der ersten Fassung (benannt, auch hinter ⓘ)
- **Fremde Familientermine stehen nur in den Apps, nie im Kalender des Geräts.** Sonst stünde derselbe Termin in einem gemeinsamen Google-Kalender zweimal, und ältere Fassungen holten ihn als neuen Termin zurück. Der eigene Termin geht wie bisher in den eigenen Kalender. Kommt das später, steht vorher fest: die Kennung nur aus der `uid`, auch am Eintrag dessen, der ihn angelegt hat, und der Satz, an dem alle Apps ihn erkennen.
- Das Fach der Gruppe hängt auf dem Server am Portemonnaie dessen, der sie begonnen hat. Beendet er sein Portemonnaie **für alle**, endet auch die Gruppe (Server: „beendet“). Die Termine bleiben auf jedem Gerät; die App sagt es, fragt den Server nicht weiter und bietet „Neu beginnen“ an.
- Fremde Termine erinnern nicht. „Passt nicht“ nach „Passt“ ändert nur die Antwort.
- Serien haben keinen Haken „Familie“; ein einzelner Termin daraus schon, wenn er für sich steht.
- Ein fremder Familientermin wird kein eigener Eintrag und reist nicht mit den Briefen.
- Im Notizblock haben aus dem Gerätekalender geholte Termine (`geraet-…`) keinen Haken: ihre Nummer gilt nur auf einem Gerät.

## Proben, die es geben muss
Zwei Personen mit je zwei Geräten: freigeben, antworten, ändern (Antwort verfällt), Haken weg, Ablauf nach acht Tagen (nichts verschwindet), privat (geht nie hinaus, auch nicht nach dem Umschalten), beide ändern zugleich, derselbe Termin im Gerätekalender nur einmal.

## Gemeinsame Akte (2.28.167, Fund HS-Notizblock)

- Ohne Marke geht ein Termin nur hinaus, wenn er **auf diesem Gerät** angehakt wurde. Sonst steht „Die Familiengruppe sieht ihn nicht · Zeigen“ da. Vorher zeigte in einer gemeinsamen Akte das Gerät des einen den Termin des anderen als seinen, und die Antworten kamen nie bei dem an, der ihn eingetragen hat.
- „Ich bin jemand anderes“ nimmt nur Termine mit, die die eigene Marke tragen.
- Gehört der Termin in der Gruppe jemand anderem, steht an der Zeile „gezeigt von …“ mit den Antworten. Das gilt auch, wenn jemand trotz gleichem Namen „Nein, jemand anderes“ gewählt hat: Die alten Termine bleiben unter der alten Person. Wer das nicht wollte, verlässt die Gruppe auf diesem Gerät und wählt beim Wiederkommen den alten Namen.
- Das Feld am Termin ist unverändert; Apps mit und ohne diese Regel vertragen sich.

## Dieselbe Person in zwei Apps (2.28.168, Fund HS-GELD)

Zwischen Familienakte und Privater Akte gehen Briefe und Termine nie. Wer beide nutzt und in der zweiten seinen eigenen Namen wählt, sieht dort seine Termine aus der ersten mit „von dir“ und den Antworten, nur zum Lesen
(`vonMir` in `familieStand`). Steht der Eintrag in dieser Akte, auch archiviert, gilt nur er. Geprüft mit echter Familienakte und echter Privater Akte: Private-Akte `tests/beide-akten-0991.cjs`.
