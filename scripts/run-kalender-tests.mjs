// Kalender-Kern (Klaus 2026-11-05): ICS mit Erinnerung, stabile UID, Abgleich (anlegen/ändern/entfernen), Gesundheit mit echtem Titel.
// Läuft in fester Zeitzone Europe/Berlin, damit „9 Uhr“ prüfbar ist.
process.env.TZ = "Europe/Berlin";
const assert = (await import("node:assert/strict")).default;
const k = await import("../lib/kalender.ts");

let n = 0;
const gruen = (text) => { n++; console.log(`🟢 ${text}`); };

const frist = (extra = {}, data = {}) => ({ id: "FRIST-000007", recordType: "deadline", createdAt: "2026-11-05T10:00:00.000Z", updatedAt: "2026-11-05T10:00:00.000Z", status: "offen", source: "Manuelle Eingabe", notes: "Kundennummer 4711 – geheim", ...extra, data: { title: "Rechnung Stadtwerke bezahlen", dueAt: "2026-11-20", kalenderEintragen: true, ...data } });

// Eintrag: 9 Uhr Ortszeit, 30 Minuten, Erinnerungen 7 Tage und 1 Tag vorher (Vorgabe), früheste zuerst.
const e = k.kalenderEintrag(frist());
assert.equal(e.beginn, "2026-11-20T08:00:00.000Z");
assert.equal(e.ende, "2026-11-20T08:30:00.000Z");
assert.deepEqual(e.erinnerungen, [10080, 1440]);
assert.equal(e.titel, "Rechnung Stadtwerke bezahlen");
assert.ok(!e.beschreibung.includes("4711"), "Notizen gehen nie hinaus");
gruen("Eintrag: ohne Uhrzeit 9 Uhr Ortszeit, 30 Minuten, Vorgabe 7 Tage + 1 Tag vorher, keine Notizen");

const mitZeit = k.kalenderEintrag(frist({}, { dueTime: "14:30", erinnerungen: ["tag9", "1d"] }));
assert.equal(mitZeit.beginn, "2026-11-20T13:30:00.000Z");
assert.deepEqual(mitZeit.erinnerungen, [1440, 330], "am Tag 9 Uhr = 5 h 30 vor 14:30");
const frueh = k.kalenderEintrag(frist({}, { dueTime: "08:00", erinnerungen: ["tag9"] }));
assert.deepEqual(frueh.erinnerungen, [0], "vor 9 Uhr: Erinnerung zum Beginn");
const falscheZeit = k.kalenderEintrag(frist({}, { dueTime: "25:99" }));
assert.equal(falscheZeit.beginn, "2026-11-20T08:00:00.000Z");
gruen("Uhrzeit frei: „am Tag, 9 Uhr“ richtig umgerechnet, ungültige Zeit fällt auf 9 Uhr zurück");
const zwei = k.kalenderEintrag(frist({}, { erinnerungen: ["2d"] }));
assert.deepEqual(zwei.erinnerungen, [2880], "2 Tage vorher = 2880 Minuten (9 Uhr zwei Tage vorher)");
assert.deepEqual(k.kalenderEintrag(frist({}, { erinnerungen: ["1d", "2d", "7d"] })).erinnerungen, [10080, 2880, 1440]);
assert.deepEqual(k.ALLE_ERINNERUNGEN, ["7d", "2d", "1d", "tag9"]);
assert.equal(k.erinnerungsName("7d"), "1 Woche vorher");
assert.equal(k.erinnerungsName("5d"), "5 Tage vorher");
assert.deepEqual(k.kalenderEintrag(frist({}, { erinnerungen: ["5d", "9d", "tag9"] })).erinnerungen, [9 * 1440, 5 * 1440, 0], "frei gewählte Tage");
assert.deepEqual(k.erinnerungenOrdnen(["1d", "28d", "29d", "0d", "x", "1d", "tag9", "05d"]), ["28d", "1d", "tag9"], "1–28, keine doppelten, keine Unsinnswerte");
assert.ok(k.icsDatei([zwei]).includes("TRIGGER:-PT2880M"));
gruen("Erinnerung wählbar (Klaus 2026-11-05): Schnellwahl 1 Woche/2 Tage/1 Tag, frei 1–28 Tage vorher, kombiniert; ungültige verworfen; ICS-Alarm");

// Sommerzeit: 9 Uhr bleibt 9 Uhr Ortszeit.
assert.equal(k.kalenderEintrag(frist({}, { dueAt: "2026-07-01" })).beginn, "2026-07-01T07:00:00.000Z");
gruen("Sommerzeit: 9 Uhr Ortszeit im Juli");

// Verknüpfte Erinnerung (Erinnerungsdatum im Formular) kommt als weitere Erinnerung um 9 Uhr dazu.
const rem = { id: "REM-000003", recordType: "reminder", createdAt: "x", updatedAt: "x", status: "offen", source: "FRIST-000007", notes: null, data: { title: "Erinnerung", remindAt: "2026-11-17" } };
const rel = [{ id: "R1", fromType: "reminder", fromId: "REM-000003", toType: "deadline", toId: "FRIST-000007", relationType: "erinnert an", createdAt: "x", source: null, notes: null }];
const mitRem = k.kalenderEintrag(frist(), { records: [frist(), rem], relations: rel });
assert.deepEqual(mitRem.erinnerungen, [10080, 4320, 1440]);
gruen("Erinnerungsdatum aus dem Formular wird zur zusätzlichen Erinnerung (3 Tage vorher, 9 Uhr)");

// Stabile UID: gleiche Frist → gleich; gleiche Nummer in einer neuen Akte → anders.
assert.equal(k.kalenderUid(frist()), k.kalenderUid(frist({ updatedAt: "2026-12-01T00:00:00.000Z" })));
assert.notEqual(k.kalenderUid(frist()), k.kalenderUid(frist({ createdAt: "2027-01-01T00:00:00.000Z" })));
assert.match(k.kalenderUid(frist()), /^fa-frist-000007-[0-9a-f]{8}@familienakte$/);
gruen("UID stabil je Frist, verschieden bei gleicher Nummer in neuer Akte");

// Gesundheit (Klaus 2026-11-05): echter Titel; Notizen nie; neutral nur auf ausdrücklichen Wunsch.
const g = frist({ source: "Hausarzt", notes: "Diagnose geheim QZX-Notiz" }, { title: "Rezept Physiotherapie abholen" });
assert.equal(k.terminGeschuetzt(g), true, "Gesundheitsbezug wird weiter erkannt (nur Auskunft)");
const ge = k.kalenderEintrag(g);
assert.equal(ge.titel, "Rezept Physiotherapie abholen", "echter Titel geht hinaus");
assert.equal(ge.geschuetzt, false);
// Merkzeichen ohne Ziffern: „4711“ stand einmal im Zeitstempel der ICS-Datei (Lauf um 09:47:11, 02.12.2026).
assert.ok(!/Diagnose|QZX-Notiz/.test(JSON.stringify([ge, k.googleEreignis(ge), k.graphEreignis(ge), k.icsDatei([ge])])), "Notizen nie");
const neutral = k.kalenderEintrag(g, { geschuetzt: true });
assert.equal(neutral.titel, "Frist");
assert.equal(k.kalenderEintrag(frist({ recordType: "task" }, { title: "Zahnarzt anrufen" }), { geschuetzt: true }).titel, "Aufgabe");
gruen("Gesundheit: echter Titel (Klaus 2026-11-05), Notizen nie in ICS/Google/Microsoft, neutral nur auf ausdrücklichen Wunsch");

// Abgleich.
const ziel = { anbieter: "google", kalenderId: "primary" };
const plan1 = k.abgleichPlan([frist(), frist({ id: "FRIST-000008" }, { kalenderEintragen: undefined }), rem], ziel);
assert.deepEqual(plan1.map((s) => [s.art, s.recordId]), [["anlegen", "FRIST-000007"]], "nicht angehakte Fristen werden nie still eingetragen");
const z = { anbieter: "google", kalenderId: "primary", eintragId: "abc", stand: e.stand, satz: e.satz, am: "2026-11-05" };
assert.deepEqual(k.abgleichPlan([frist({}, { kalender: [z] })], ziel).map((s) => s.art), ["gleich"]);
assert.deepEqual(k.abgleichPlan([frist({}, { kalender: [z], title: "Neu" })], ziel).map((s) => s.art), ["aendern"]);
assert.deepEqual(k.abgleichPlan([frist({ status: "erledigt" }, { kalender: [z] })], ziel).map((s) => s.art), ["entfernen"]);
assert.deepEqual(k.abgleichPlan([frist({ status: "zurückgestellt" }, { kalender: [z] })], ziel).map((s) => s.art), ["entfernen"]);
assert.deepEqual(k.abgleichPlan([frist({}, { kalender: [z], kalenderEintragen: false })], ziel).map((s) => s.art), ["entfernen"]);
assert.deepEqual(k.abgleichPlan([frist({}, { kalender: [z] })], { anbieter: "geraet", kalenderId: "3" }).map((s) => s.art), ["anlegen"], "anderer Kalender: eigener Eintrag, alter bleibt");
gruen("Abgleich: anlegen, gleich, ändern, entfernen bei erledigt/zurückgestellt/abgehakt; andere Kalender unberührt");

// Eigener Kalender je Eintrag (Klaus 2026-11-05): Vorauswahl ist der aus den Einstellungen; eigene Wahl beim selben Anbieter.
const wahl = { anbieter: "google", kalenderId: "arbeit@group", name: "Arbeit" };
const pw = k.abgleichPlan([frist({}, { kalenderWahl: wahl })], ziel);
assert.deepEqual(pw.map((s) => [s.art, s.kalenderId]), [["anlegen", "arbeit@group"]]);
assert.deepEqual(k.abgleichPlan([frist()], ziel).map((s) => s.kalenderId), ["primary"], "ohne eigene Wahl: Kalender aus den Einstellungen");
const umzug = k.abgleichPlan([frist({}, { kalender: [z], kalenderWahl: wahl })], ziel).map((s) => [s.art, s.kalenderId]);
assert.deepEqual(umzug, [["entfernen", "primary"], ["anlegen", "arbeit@group"]], "Kalender gewechselt: im alten weg, im neuen an");
assert.deepEqual(k.abgleichPlan([frist({}, { kalenderWahl: { ...wahl, anbieter: "microsoft" } })], ziel).map((s) => s.kalenderId), ["primary"], "Wahl eines anderen Anbieters gilt nicht");
gruen("Eigener Kalender je Eintrag: Vorauswahl aus den Einstellungen, Wechsel räumt den alten Termin weg, fremder Anbieter fällt zurück");

const liste = k.zuordnungSetzen([z, { ...z, anbieter: "ics", kalenderId: "datei" }], { ...z, eintragId: "neu" }, ziel);
assert.equal(liste.length, 2); assert.equal(liste.find((x) => x.anbieter === "google").eintragId, "neu");
assert.equal(k.zuordnungSetzen(liste, null, ziel).length, 1);
gruen("Zuordnung am Datensatz: ersetzt nur den eigenen Kalender, Entfernen lässt andere stehen");

// ICS.
const ics = k.icsDatei([e, mitZeit], { jetzt: new Date("2026-11-05T12:00:00Z"), abgesagt: [{ uid: "fa-frist-000001-00000000@familienakte", sequenz: 5 }] });
assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
assert.ok(!/[^\r]\n/.test(ics), "nur CRLF");
assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 3);
assert.equal((ics.match(/BEGIN:VALARM/g) || []).length, 4);
assert.ok(ics.includes("DTSTART:20261120T080000Z"));
assert.ok(ics.includes("TRIGGER:-PT10080M") && ics.includes("TRIGGER:-PT1440M"));
assert.ok(ics.includes(`UID:${e.uid}`) && ics.includes("STATUS:CANCELLED"));
assert.ok(ics.split("\r\n").every((zeile) => new TextEncoder().encode(zeile).length <= 75), "Zeilen höchstens 75 Oktette");
const lang = k.kalenderEintrag(frist({}, { title: "Ä".repeat(80) + "; Komma, Strich\\" }));
const langIcs = k.icsDatei([lang]);
assert.ok(langIcs.split("\r\n").every((zeile) => new TextEncoder().encode(zeile).length <= 75));
const entfaltet = langIcs.replace(/\r\n /g, "");
assert.ok(entfaltet.includes("SUMMARY:" + "Ä".repeat(80) + "\\; Komma\\, Strich\\\\"));
gruen("ICS: VCALENDAR mit VEVENT, VALARM je Erinnerung, UTC-Zeiten, Absage, CRLF, Faltung ohne geteilte Umlaute, Escapes");

// Nutzlast je Anbieter.
const goo = k.googleEreignis(e);
assert.deepEqual(goo.reminders, { useDefault: false, overrides: [{ method: "popup", minutes: 10080 }, { method: "popup", minutes: 1440 }] });
assert.equal(goo.start.dateTime, e.beginn);
const gr = k.graphEreignis(e);
assert.equal(gr.reminderMinutesBeforeStart, 10080, "Microsoft: die früheste Erinnerung");
assert.equal(gr.start.dateTime, "2026-11-20T08:00:00"); assert.equal(gr.start.timeZone, "UTC");
const ger = k.geraetEreignis(e, "Europe/Berlin");
assert.equal(ger.beginn, Date.parse("2026-11-20T08:00:00Z")); assert.deepEqual(ger.erinnerungen, [10080, 1440]);
gruen("Nutzlast: Google (Erinnerungen popup), Microsoft (eine, früheste), Gerät (Millisekunden, Zeitzone)");

assert.equal(k.kalenderEintrag(frist({}, { dueAt: "" })), null);
assert.equal(k.kalenderEintrag(rem), null);
assert.deepEqual(k.erinnerungsMinuten(["7d", "7d", "1d"], "09:00", [99999, -5]), [40320, 10080, 1440]);
assert.deepEqual(k.erinnerungsMinuten(["9d", "7d", "5d", "3d", "2d", "1d"], "09:00"), [10080, 7200, 4320, 2880, 1440], "bei mehr als 5 bleiben die nächsten am Termin (1 Tag vorher fällt nie weg)");
gruen("Grenzen: ohne Datum kein Eintrag, Erinnerungen doppelt/negativ/über 28 Tage bereinigt");

// Kalender-Konten: öffentliche Client-IDs in der richtigen Form; nirgends im Repo ein Google-Client-Geheimnis.
const { KALENDER_KONTEN } = await import("../lib/kalender-konten.ts");
for (const [name, id] of [["Google Web", KALENDER_KONTEN.google.webClientId], ["Google Desktop", KALENDER_KONTEN.google.desktopClientId]]) {
  assert.ok(id === "" || /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(id), `${name}: Client-ID hat nicht die Form …apps.googleusercontent.com`);
}
assert.ok(KALENDER_KONTEN.microsoft.clientId === "" || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(KALENDER_KONTEN.microsoft.clientId), "Microsoft: Client-ID ist keine GUID");
const { spawnSync } = await import("node:child_process");
// git grep: 0 = Treffer, 1 = keiner, sonst Fehler (dann nicht still grün).
const suche = spawnSync("git", ["grep", "-lI", "-e", "GOCSPX-[A-Za-z0-9_-]\\{10,\\}", "--", ".", ":!node_modules"], { encoding: "utf8" });
assert.ok(suche.status === 0 || suche.status === 1, "git grep lief nicht: " + (suche.stderr || suche.error));
const geheim = suche.status === 0 ? suche.stdout.trim() : "";
assert.equal(geheim, "", "Google-Client-Geheimnis im Repo: " + geheim);
gruen(`Kalender-Konten: Client-IDs in richtiger Form (Google Web ${KALENDER_KONTEN.google.webClientId ? "eingetragen" : "leer"}), kein Client-Geheimnis im Repo`);

// Kurzfristige Erinnerungen (Klaus 2026-11-05): zur Uhrzeit, 15 Min., 1 Std. vorher; Reihenfolge und Minuten.
assert.deepEqual(k.erinnerungenOrdnen(["0m", "tag9", "1d", "60m", "15m", "99x"]), ["1d", "60m", "15m", "0m", "tag9"]);
assert.deepEqual(k.erinnerungsMinuten(["0m", "15m", "1d"], "20:00"), [1440, 15, 0]);
assert.equal(k.erinnerungsName("0m"), "zur Uhrzeit"); assert.equal(k.erinnerungsName("60m"), "1 Std. vorher"); assert.equal(k.erinnerungsName("15m"), "15 Min. vorher");
assert.ok(!k.istErinnerung("1440m") && !k.istErinnerung("-5m"), "Minuten nur unter einem Tag");
gruen("Erinnerung zur Uhrzeit und Minuten vorher: richtig sortiert und in Minuten umgerechnet");

// Eigene Erinnerungszeit (Klaus 2026-11-05): Tag und Uhrzeit frei, z. B. 12:30 am Vortag eines 15-Uhr-Termins.
assert.equal(k.erinnerungsName("@2026-11-11T12:30"), "Mi., 11.11., 12:30 Uhr");
const eig = k.kalenderEintrag(frist({}, { dueAt: "2026-11-12", dueTime: "15:00", erinnerungen: ["@2026-11-11T12:30", "0m"] }));
assert.deepEqual(eig.erinnerungen, [1590, 0], "eigene Zeit = 26 h 30 min vorher, dazu zur Uhrzeit");
assert.ok(!k.istErinnerung("@2026-11-11T25:00"), "ungültige Uhrzeit fällt weg");
const remZ = { id: "REM-000009", recordType: "reminder", createdAt: "2026-11-05", updatedAt: "2026-11-05", status: "offen", source: "FRIST-000007", notes: null, data: { remindAt: "2026-11-19T12:30" } };
const relZ = [{ id: "r9", fromType: "reminder", fromId: "REM-000009", toType: "deadline", toId: "FRIST-000007", relationType: "erinnert an", createdAt: "2026-11-05", source: "x", notes: null }];
assert.ok(k.kalenderEintrag(frist({}, { erinnerungen: [] }), { records: [remZ], relations: relZ }).erinnerungen.includes(20 * 60 + 30), "Erinnerungsdatum mit Uhrzeit 12:30 statt fest 9 Uhr");
gruen("Eigene Erinnerungszeit (Tag + Uhrzeit) und Erinnerungsdatum mit Uhrzeit statt fest 9 Uhr");

// Erinnerungswunsch aus dem Text (Notiz und Memory): heute/morgen/in 5 Stunden/Wochentag/Datum; vergangene Ereignisse nicht.
const m = await import("../lib/family-memory.ts");
const jetzt = new Date(2026, 10, 5, 18, 42);
const ea = (t) => JSON.stringify(m.erinnerungAusText(t, jetzt));
assert.equal(ea("erinnere mich heute um 20 Uhr daran dass ich noch Jens anrufen muss"), JSON.stringify({ wunsch: true, dueAt: "2026-11-05", dueTime: "20:00" }));
assert.equal(ea("Erinnere mich morgen noch einmal"), JSON.stringify({ wunsch: true, dueAt: "2026-11-06", dueTime: null }));
assert.equal(ea("Erinnere mich übermorgen um 18 Uhr, Blumen gießen"), JSON.stringify({ wunsch: true, dueAt: "2026-11-07", dueTime: "18:00" }));
assert.equal(ea("Erinnere mich Übermorgen"), JSON.stringify({ wunsch: true, dueAt: "2026-11-07", dueTime: null }));
assert.equal(ea("erinnere mich in 5 Stunden noch einmal"), JSON.stringify({ wunsch: true, dueAt: "2026-11-05", dueTime: "23:42" }));
assert.equal(ea("in einer halben Stunde erinnern"), JSON.stringify({ wunsch: true, dueAt: "2026-11-05", dueTime: "19:12" }));
assert.equal(ea("am Montag um 9:30 Zahnarzt nicht vergessen"), JSON.stringify({ wunsch: true, dueAt: "2026-11-09", dueTime: "09:30" }));
assert.equal(ea("erinnere mich um 8 Uhr"), JSON.stringify({ wunsch: true, dueAt: "2026-11-06", dueTime: "08:00" }));
assert.equal(ea("denk dran am 12.11. Rechnung"), JSON.stringify({ wunsch: true, dueAt: "2026-11-12", dueTime: null }));
// Gesprochene Daten (Klaus 09.11.: Uhrzeit kam an, das Datum nicht – es stand „heute“ da).
assert.equal(ea("Erinnere mich am 15. November um 10 Uhr Zahnarzt"), JSON.stringify({ wunsch: true, dueAt: "2026-11-15", dueTime: "10:00" }));
assert.equal(ea("erinnere mich am fünfzehnten November"), JSON.stringify({ wunsch: true, dueAt: "2026-11-15", dueTime: null }));
assert.equal(ea("erinnere mich am 15.11 um 10 Uhr"), JSON.stringify({ wunsch: true, dueAt: "2026-11-15", dueTime: "10:00" }));
assert.equal(ea("erinnere mich am 15. 11. um 9"), JSON.stringify({ wunsch: true, dueAt: "2026-11-15", dueTime: "09:00" }));
assert.equal(ea("erinnere mich am 3. Januar"), JSON.stringify({ wunsch: true, dueAt: "2027-01-03", dueTime: null }));
assert.equal(ea("erinnere mich am zwanzigsten um 9"), JSON.stringify({ wunsch: true, dueAt: "2026-11-20", dueTime: "09:00" }));
assert.equal(ea("erinnere mich am einundzwanzigsten Dezember um 15:30"), JSON.stringify({ wunsch: true, dueAt: "2026-12-21", dueTime: "15:30" }));
assert.equal(ea("erinnere mich Dienstag um 10 Uhr"), JSON.stringify({ wunsch: true, dueAt: "2026-11-10", dueTime: "10:00" }));
assert.equal(ea("erinnere mich um 10.30 Uhr"), JSON.stringify({ wunsch: true, dueAt: "2026-11-06", dueTime: "10:30" }), "„um 10.30 Uhr“ ist eine Uhrzeit, kein Datum");
assert.equal(ea("erinnere mich am 1.12.2026 um 8"), JSON.stringify({ wunsch: true, dueAt: "2026-12-01", dueTime: "08:00" }));
assert.equal(m.erinnerungsTitel("Erinnere mich am 15. November um 10 Uhr Zahnarzt anrufen"), "Zahnarzt anrufen");
assert.equal(m.erinnerungsTitel("Erinnere mich Dienstag um 10 Uhr Oma anrufen"), "Oma anrufen");
gruen("Gesprochene Daten: „15. November“, „fünfzehnten November“, „15.11“ ohne Punkt, „am zwanzigsten“, Wochentag allein; 10.30 Uhr bleibt Zeit");
// Klaus 18.11.2026: „am nächsten Tag“ stand auf heute, „um halb drei“ ergab keine Uhrzeit.
assert.equal(ea("Erinnere mich am nächsten Tag um 14 Uhr an den Zahnarzt"), JSON.stringify({ wunsch: true, dueAt: "2026-11-06", dueTime: "14:00" }));
assert.equal(ea("erinnere mich tags darauf"), JSON.stringify({ wunsch: true, dueAt: "2026-11-06", dueTime: null }));
assert.equal(ea("Erinnere mich nächsten Donnerstag um halb drei an den Termin"), JSON.stringify({ wunsch: true, dueAt: "2026-11-12", dueTime: "14:30" }));
assert.equal(ea("erinnere mich morgen um halb 8"), JSON.stringify({ wunsch: true, dueAt: "2026-11-06", dueTime: "07:30" }));
assert.equal(ea("erinnere mich morgen um halb eins"), JSON.stringify({ wunsch: true, dueAt: "2026-11-06", dueTime: "12:30" }));
assert.equal(ea("erinnere mich am nächsten Dienstag"), JSON.stringify({ wunsch: true, dueAt: "2026-11-10", dueTime: null }), "„nächsten Dienstag“ bleibt der Wochentag");
assert.equal(ea("Die halbe Torte um 15 Uhr holen, nicht vergessen"), JSON.stringify({ wunsch: true, dueAt: "2026-11-06", dueTime: "15:00" }), "„halbe“ ohne „um halb“ ist keine Uhrzeit");
gruen("„am nächsten Tag“, „tags darauf“ = der Tag nach heute; „um halb drei“ = 14:30, „um halb 8“ = 07:30");
assert.equal(m.erinnerungAusText("Wir waren heute beim Arzt", jetzt), null);
assert.equal(m.erinnerungAusText("nur ein Satz", jetzt), null);
assert.equal(m.erinnerungsTitel("Erinnere mich heute um 20 Uhr, Jens anzurufen"), "Jens anzurufen");
assert.equal(m.erinnerungsTitel("Heute war ein ruhiger Tag."), "Heute war ein ruhiger Tag.");
gruen("Erinnerungswunsch aus dem Text: heute, morgen, in 5 Stunden, halbe Stunde, Wochentag, Datum; Vergangenes bleibt ohne");

const glocke = (await import("../lib/glocke.ts")).runGlockeSelfTest();
for (const e of glocke.ergebnisse) assert.ok(e.ok, `Glocke: ${e.name}`);
gruen(`App-Glocke: ${glocke.ergebnisse.map((e) => e.name).join(" · ")}`);

const remUmzug = (await import("../lib/erinnerung-umzug.ts")).runErinnerungsUmzugSelfTest();
for (const e of remUmzug.ergebnisse) assert.ok(e.ok, `Umzug: ${e.name}`);
gruen(`Erinnerung in die Aufgabe (Umzug 2.28.39): ${remUmzug.ergebnisse.map((e) => e.name).join(" · ")}`);
assert.equal(k.erinnerungAusDatum("2026-11-18"), "@2026-11-18T09:00");
assert.equal(k.erinnerungAusDatum("2026-11-18T10:30"), "@2026-11-18T10:30");
assert.deepEqual(k.erinnerungenVerschieben(["1d", "@2026-11-28T10:00"], -2), ["1d", "@2026-11-26T10:00"]);
assert.equal(k.tageZwischen("2026-11-30", "2026-12-02"), 2);
gruen("Erinnerungsdatum als eigene Zeit, zieht beim Verschieben mit");

// Plan 02.12.2026 P5: „Tagebucheintrag …“ gesagt → Tagebuch statt Erinnerung, Schlagwort fällt weg.
const tb = (t) => m.tagebuchAusText(t);
assert.deepEqual(tb("Tagebucheintrag heute war ich beim Arzt"), { tagebuch: true, rest: "Heute war ich beim Arzt" });
assert.deepEqual(tb("Mach mir bitte einen Tagebucheintrag, wir waren im Zoo"), { tagebuch: true, rest: "Wir waren im Zoo" });
assert.deepEqual(tb("Eintrag ins Tagebuch – Oma hat angerufen"), { tagebuch: true, rest: "Oma hat angerufen" });
assert.equal(tb("Was habe ich heute gemacht? Garten").tagebuch, true);
assert.equal(tb("Erinnere mich morgen ans Tagebuch").tagebuch, false, "Erinnerungswunsch geht vor");
assert.equal(tb("Ein Tagebuch kaufen").tagebuch, false, "nur ein Wort im Satz ist kein Auftrag");
assert.equal(tb("Termin beim Arzt morgen um 9").tagebuch, false);
gruen("Tagebuch per Sprache: Schlagwort erkannt, Erinnerung geht vor");

// 2.28.166 (Funde HS-WPP 2): an einem eigenen Eintrag nur schreiben, was sich geändert hat; Notizen und eigene Erinnerungen des Nutzers bleiben
{ const e = { recordId: "r", uid: "u", titel: "Chor", beschreibung: "GEHEIM", satz: "s", beginn: "2027-01-09T14:00:00.000Z", ende: "2027-01-09T14:30:00.000Z", erinnerungen: [60], geschuetzt: false, sequenz: 1, stand: "x", kennungen: ["a"] }, z = { anbieter: "google", kalenderId: "k", eintragId: "1", stand: "y", zeit: "z1", wahl: "w1", erinnert: [360], satz: "s", kennung: "a", am: "" };
  const was = (o, zeit = "z1", wahl = "w1", unsere = true) => k.wasFehlt({ ...z, ...o }, e, zeit, wahl, async () => unsere);
  assert.deepEqual([await was({ erinnert: [60] }), await was({}), await was({}, "z1", "w1", false), await was({}, "z1", "w2", false), await was({}, "z2"), await was({}, "z2", "w1", false), await was({ satz: "alt" }), await was({ wahl: undefined }), await was({ kennung: "b", erinnert: [60] })], ["", "erinnerungen", "", "erinnerungen", "beides", "zeit", null, null, null]);
  for (const teil of ["zeit", "erinnerungen", "beides"]) { const l = [k.googleEreignis({ ...e, teil }, true), k.graphEreignis({ ...e, teil }), k.geraetEreignis({ ...e, teil }, "Europe/Berlin")], text = JSON.stringify(l); assert.ok(!/GEHEIM|description|"body"|visibility|showAs/.test(text), text); assert.equal(/reminders/.test(text) && /isReminderOn/.test(text) && /"erinnerungen":\[60\]/.test(text), teil !== "zeit"); assert.equal("summary" in l[0] && "subject" in l[1], teil !== "erinnerungen"); }
  assert.deepEqual(k.googleEreignis({ ...e, teil: "zeit" }, true).start, { dateTime: e.beginn, date: null }); assert.equal(k.graphEreignis({ ...e, teil: "zeit" }).isAllDay, false);
  gruen("Eigener Eintrag: hinaus geht nur Zeit oder Erinnerung, nie die Beschreibung; eigene Erinnerungen des Nutzers bleiben, eine hier geänderte geht immer hinaus"); }

console.log(`Kalender-Kern: ${n} grün · 0 rot`);
