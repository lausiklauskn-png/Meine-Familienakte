// 2.28.65: Auto-Backup – Aufbewahrung, eigene Kennung, Fälligkeit. Reine Regeln; der Ablauf mit echten
// Ordnern läuft in der UI-Probe `zweiter-ort` (Browser-Dateispeicher), der native Löschbefehl in SicherungEntfernenTest (JUnit).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const z = await import("../lib/zweiter-ort.ts");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const K = "11111111-2222-3333-4444-555555555555";
const m = (erstellt, kennung = K, ziel = "zweit") => z.markeBauen({ kennung, ziel, erstellt, appVersion: "2.28.65", verschluesselt: true });
const name = (t) => `Familienakte_Vollsicherung_${t.replace(/[:.]/g, "-")}_verschluesselt`;
const a = "2026-11-10T08:00:00.000Z", b = "2026-11-11T08:00:00.000Z", c = "2026-11-12T08:00:00.000Z";
const da = [{ name: name(a), marke: m(a) }, { name: name(b), marke: m(b) }, { name: name(c), marke: m(c) }];

assert.deepEqual(z.aufraeumen(da, K, name(c), 1).sort(), [name(a), name(b)].sort());
gruen("Zweiter Ort: genau eine bleibt – die neue; beide älteren eigenen werden entfernt");
assert.deepEqual(z.aufraeumen(da, K, name(c), 2), [name(a)]);
assert.deepEqual(z.BEHALTEN, { zweit: 1, geraet: 1 }); // 2.28.144: Hauptspeicher fast voll – auch auf dem Gerät nur die neueste
gruen("Aufbewahrung zählt richtig (mit 2 bliebe die davor); auf beiden Seiten gilt jetzt genau eine");
assert.deepEqual(z.aufraeumen(da.slice(0, 2), K, name(c), 1).sort(), [name(a), name(b)].sort());
assert.deepEqual(z.aufraeumen([], K, name(c), 2), []);
gruen("Die neue Sicherung wird nie entfernt, auch wenn sie in der Liste fehlt");

const fremd = [
  { name: "Fotos", marke: null },
  { name: name(a), marke: null },                       // eigene Form, aber keine Kennungsdatei (z. B. Backup von Hand)
  { name: name(b), marke: m(b, "99999999-0000-0000-0000-000000000000") }, // anderes Gerät / andere Einrichtung
  { name: "Familienakte_Vollsicherung_x", marke: m(a) }, // Kennung passt, Name nicht
];
assert.deepEqual(z.aufraeumen([...fremd, { name: name(c), marke: m(c) }], K, name(c), 1), []);
gruen("Gegenprobe: fremde Ordner, Sicherungen ohne Kennungsdatei oder mit fremder Kennung bleiben immer");

assert.equal(z.markeLesen(JSON.stringify(m(a))).kennung, K);
assert.equal(z.markeLesen("{}"), null); assert.equal(z.markeLesen("kein json"), null);
assert.equal(z.markeLesen(JSON.stringify({ ...m(a), format: "anderes" })), null);
assert.throws(() => z.markeBauen({ kennung: "../x", ziel: "zweit", erstellt: a, appVersion: "x", verschluesselt: false }));
gruen("Kennungsdatei: nur eigenes Format gilt; ungültige Kennung wird abgelehnt");

const fp = "s1", jetzt = Date.parse("2026-11-12T12:00:00Z");
const l = (zeit, f = fp, ok = true) => ({ zeit, ordner: "x", ok, fingerabdruck: f });
assert.equal(z.jetztFaellig({ letzte: null, letzteGelungen: null, fingerabdruck: fp, hatDaten: true, jetzt }), true);
assert.equal(z.jetztFaellig({ letzte: null, letzteGelungen: null, fingerabdruck: fp, hatDaten: false, jetzt }), false);
assert.equal(z.jetztFaellig({ letzte: l("2026-11-10T00:00:00Z"), letzteGelungen: l("2026-11-10T00:00:00Z"), fingerabdruck: fp, hatDaten: true, jetzt }), false, "nichts geändert");
assert.equal(z.jetztFaellig({ letzte: l("2026-11-10T00:00:00Z", "alt"), letzteGelungen: l("2026-11-10T00:00:00Z", "alt"), fingerabdruck: fp, hatDaten: true, jetzt, abstand: "tag" }), true, "geändert, über einen Tag her");
assert.equal(z.jetztFaellig({ letzte: l("2026-11-12T08:00:00Z", "alt"), letzteGelungen: l("2026-11-12T08:00:00Z", "alt"), fingerabdruck: fp, hatDaten: true, jetzt, abstand: "tag" }), false, "geändert, aber heute schon gesichert");
assert.equal(z.jetztFaellig({ letzte: l("2026-11-12T08:00:00Z", fp, false), letzteGelungen: null, fingerabdruck: fp, hatDaten: true, jetzt }), false, "Fehlschlag heute: erst morgen wieder von selbst");
gruen("Von selbst nur bei Änderung, bei „jeden Tag“ höchstens einmal am Tag; nach einem Fehler nicht in Schleife");

const java = readFileSync(new URL("../android/app/src/main/java/de/familyprojekt/familienakte/FamilienakteOrdnerPlugin.java", import.meta.url), "utf8");
const win = readFileSync(new URL("../windows/java/de/familyprojekt/familienakte/FamilyFolders.java", import.meta.url), "utf8");
const muster = z.SICHERUNG_NAME.source.replace(/^\^|\$$/g, "");
for (const [wo, text] of [["Android", java], ["Windows", win]]) {
  // Ein Arbeitsplatz (03.12.2026): auch im festen Backup-Ordner „Familienakte_Backup/…“ (ein Ordner tiefer, sonst gleich).
  assert.ok(text.includes(`Pattern.compile("((Familienakte_Backup|Private-Akte-Backup)/)?${muster.replace(/\\/g, "\\\\")}")`), `${wo}: Namensmuster weicht ab`);
  assert.ok(text.includes('"familienakte-zweiter-ort\\""') && text.includes(`"${z.MARKE_DATEI}"`), `${wo}: prüft die Kennungsdatei nicht`);
}
assert.ok(/sicherungEntfernen/.test(readFileSync(new URL("../windows/src-tauri/src/pro_tresor.rs", import.meta.url), "utf8")));
gruen("Nativer Löschbefehl: gleiches Namensmuster und Kennungsprüfung in Android und Windows, in der Rust-Freigabe eingetragen");

assert.match(z.zustandSatz({ eingerichtet: false, letzte: null, letzteGelungen: null, jetzt }), /Noch kein zweiter Ort/);
assert.match(z.zustandSatz({ eingerichtet: true, name: "OneDrive", letzte: l("2026-11-12T08:00:00Z", fp, false), letzteGelungen: null, jetzt }), /nicht gelungen/);
assert.match(z.zustandSatz({ eingerichtet: true, name: "OneDrive", letzte: l("2026-11-12T08:00:00Z"), letzteGelungen: l("2026-11-12T08:00:00Z"), jetzt }), /heute/);
gruen("Zustand in einer Zeile");

// Sicherung einfach (04.12.2026): Ampel, Datenträger.
{
  const J = Date.parse("2026-12-04T16:00:00");
  const ok = (iso) => ({ zeit: iso, ordner: "x", ok: true, fingerabdruck: "f" });
  const weg = (iso) => ({ zeit: iso, ordner: "", ok: false, grund: "nicht da", fingerabdruck: "f", nichtErreichbar: true });
  assert.equal(z.sicherungsAmpel({ eingerichtet: false, letzte: null, letzteGelungen: null, jetzt: J }).stufe, "leer");
  assert.equal(z.sicherungsAmpel({ eingerichtet: true, name: "SSD", letzte: ok("2026-12-04T10:00:00"), letzteGelungen: ok("2026-12-04T10:00:00"), jetzt: J }).stufe, "gut");
  const h = z.sicherungsAmpel({ eingerichtet: true, name: "SSD", letzte: weg("2026-12-04T15:00:00"), letzteGelungen: ok("2026-12-02T10:00:00"), geraetOk: "2026-12-04T15:00:00", jetzt: J });
  assert.equal(h.stufe, "hinweis"); assert.match(h.satz, /nicht eingesteckt – sichert beim nächsten Einstecken\. Auf dem Gerät ist gesichert/);
  gruen("SSD steckt nicht, letzte Sicherung 2 Tage alt: ruhiger Hinweis, kein Rot");
  const r = z.sicherungsAmpel({ eingerichtet: true, name: "SSD", letzte: weg("2026-12-04T15:00:00"), letzteGelungen: ok("2026-11-26T10:00:00"), jetzt: J });
  assert.equal(r.stufe, "rot"); assert.equal(r.ziel, "jetzt"); assert.match(r.satz, /seit 8 Tagen/);
  const f = z.sicherungsAmpel({ eingerichtet: true, name: "SSD", letzte: { ...ok("2026-12-04T15:00:00"), ok: false, grund: "kam nicht unverändert an" }, letzteGelungen: ok("2026-12-04T10:00:00"), jetzt: J });
  assert.equal(f.stufe, "rot"); assert.equal(f.ziel, "anderer");
  gruen("Gegenprobe: länger als 7 Tage nicht gesichert oder echter Fehler → rot mit nächstem Klick");
  // 2.28.115 Block H: fehlender Zugriff (erster Versuch vor „Zulassen“) heißt beim Namen so – kein „nicht gelungen: NotAllowedError …“
  for (const grund of ["NotAllowedError: The request is not allowed", "Zugriff verweigert", "Ordner nicht freigegeben"]) {
    const zg = z.sicherungsAmpel({ eingerichtet: true, name: "Backup FamAkte", letzte: { ...ok("2026-12-04T15:00:00"), ok: false, grund }, letzteGelungen: null, jetzt: J });
    assert.equal(zg.satz, "Zugriff auf „Backup FamAkte“ fehlt – bitte zulassen."); assert.equal(zg.ziel, "jetzt");
  }
  assert.ok(!z.zugriffFehlt("kam nicht unverändert an") && !z.zugriffFehlt(undefined), "Gegenprobe: echter Schreibfehler ist kein Zugriffsfehler");
  assert.ok(!z.zugriffFehlt("„Stick“ ist gerade nicht erreichbar (Stick, SD-Karte oder Netz nicht da, oder die Freigabe fehlt)."), "Gegenprobe: nicht eingesteckt bleibt der ruhige Hinweis");
  gruen("Zugriff fehlt → „Zugriff auf „Backup FamAkte“ fehlt – bitte zulassen.“, nächster Klick „Jetzt sichern“; Gegenprobe Schreibfehler bleibt Fehler");
  assert.equal(z.datentraeger("content://com.android.externalstorage.documents/tree/3039-3234%3AFamilienakte_Backup"), "3039-3234");
  assert.equal(z.datentraeger("SD/USB (3039-3234)/Family_Projekt_de"), "3039-3234");
  assert.equal(z.datentraeger("Gerät/Family-Projekt"), "primary");
  assert.equal(z.datentraeger("content://com.android.externalstorage.documents/tree/primary%3ADownload"), "primary");
  assert.ok(z.gleicherDatentraeger("content://com.android.externalstorage.documents/tree/3039-3234%3ASicherung", "SD/USB (3039-3234)/Family_Projekt_de"));
  assert.ok(!z.gleicherDatentraeger("content://com.android.externalstorage.documents/tree/1A2B-3C4D%3ASicherung", "SD/USB (3039-3234)/Family_Projekt_de"));
  assert.ok(!z.gleicherDatentraeger(null, "SD/USB (3039-3234)/x"));
  assert.ok(z.gleicherDatentraeger("E:\\Backup", "e:\\Tresor"));
  gruen("Gleicher Datenträger wird erkannt (SD-Karte der Akte), anderer und unbekannter nicht");
}
{
  // Brief 2026-12-08 Punkt 10: „Auto-Backup … ging nicht“ ohne Grund (Klaus 07.12.).
  assert.equal(z.fehlschlagText({ grund: "Der gewählte Ordner ist nicht mehr erreichbar." }), "ging nicht: Der gewählte Ordner ist nicht mehr erreichbar");
  assert.equal(z.fehlschlagText({}), "ging nicht (ohne Angabe eines Grundes)");
  assert.equal(z.fehlschlagText({ nichtErreichbar: true, grund: "x" }), "ist nicht erreichbar");
  gruen("Fehlschlag nennt immer den Grund (oder sagt, dass keiner da ist)");
}
{
  // S11 Punkt 2 (Klaus 07.12.2026, Vorbild Private Akte 0.9.39 `letzteLesen`): ein „nicht erreichbar“ aus einer Fassung vor 2.28.102 hat nur den
  // Satz, keine Marke. Nach dem Update stand es rot da; jetzt ruhiger Hinweis, solange die letzte gelungene Sicherung jünger als 7 Tage ist.
  const J = Date.parse("2026-12-07T12:00:00");
  const alt = { zeit: "2026-12-07T09:00:00", ordner: "", ok: false, fingerabdruck: "f", grund: "„SSD“ ist gerade nicht erreichbar (Stick, SD-Karte oder Netz nicht da, oder die Freigabe fehlt). Die Sicherung auf dem Gerät läuft trotzdem." };
  const gelungen = { zeit: "2026-12-05T10:00:00", ordner: "x", ok: true, fingerabdruck: "f" };
  assert.equal(z.letzteLesen(alt).nichtErreichbar, true);
  const a2 = z.sicherungsAmpel({ eingerichtet: true, name: "SSD", letzte: alt, letzteGelungen: gelungen, jetzt: J });
  assert.equal(a2.stufe, "hinweis"); assert.match(a2.satz, /nicht eingesteckt/);
  // Gegenprobe: ein echter Fehler ohne „nicht erreichbar“ bleibt rot; Gelungenes und null bleiben unverändert.
  const echt = { ...alt, grund: "kam beim Zurücklesen nicht unverändert an" };
  assert.equal(z.letzteLesen(echt).nichtErreichbar, undefined);
  assert.equal(z.sicherungsAmpel({ eingerichtet: true, name: "SSD", letzte: echt, letzteGelungen: gelungen, jetzt: J }).stufe, "rot");
  assert.equal(z.letzteLesen(null), null); assert.equal(z.letzteLesen(gelungen), gelungen);
  gruen("Alter Fehlschlag „nicht erreichbar“ ohne Marke: ruhiger Hinweis statt Rot; echter Fehler bleibt rot");
}
{
  // S11 Punkt 3 (Vorbild Private Akte 0.9.39 `istBackupOrdner`): kein Backup im Backup.
  for (const n2 of ["Familienakte_Vollsicherung_2026-12-03T10-00-00Z_verschluesselt", "familienakte_vollsicherung_x", "Privatakte_Backup_2026-12-03_1012"]) assert.ok(z.istBackupName(n2), n2);
  for (const n2 of ["Familienakte_Backup", "SSD", "Private-Akte-Backup", "Sicherungen", "Familienakte"]) assert.ok(!z.istBackupName(n2), n2);
  assert.match(z.BACKUP_IM_BACKUP("Familienakte_Vollsicherung_1"), /selbst ein Backup.*Speicher wählen/);
  gruen("Backup-Ordner am Namen erkannt (Vollsicherung, Backup der Privaten Akte); der feste Ordner und ein Speicher sind keiner");
}
{
  // 2.28.144: grün nur, wenn seit dem BEGINN der letzten Sicherung nichts dazukam oder sich änderte.
  const J = Date.parse("2026-12-25T08:00:00"), g = { zeit: "2026-12-24T19:32:00", ordner: "x", ok: true, dateien: 64, fingerabdruck: "2026-12-24T18:10:00.000Z|64|900" };
  const vor = "2026-12-24T18:00:00.000Z", waehrend = "2026-12-24T18:15:00.000Z", danach = "2026-12-24T23:00:00.000Z", basis = { eingerichtet: true, name: "Extreme SSD › Familienakte_Backup", letzte: g, letzteGelungen: g, jetzt: J };
  const st = (fingerabdruck, hinzugefuegt) => z.seitSicherung(g, { fingerabdruck, hinzugefuegt });
  assert.equal(z.sicherungsAmpel({ ...basis, stand: st(g.fingerabdruck, [vor]) }).stufe, "gut");
  const neu = z.sicherungsAmpel({ ...basis, stand: st("2026-12-24T23:10:00.000Z|620|2000", [vor, ...Array(556).fill(danach)]) });
  assert.equal(neu.stufe, "hinweis"); assert.equal(neu.ziel, "jetzt"); assert.match(neu.satz, /^556 Unterlagen seit der letzten Sicherung \(gestern 19:32\) neu · Jetzt sichern$/);
  assert.match(z.sicherungsAmpel({ ...basis, stand: st("2026-12-24T18:20:00.000Z|65|901", [vor, waehrend]) }).satz, /^1 Unterlage seit/, "während des Laufs hinzugekommen zählt als neu, obwohl der Lauf später endete");
  assert.match(z.sicherungsAmpel({ ...basis, stand: st("2026-12-24T23:10:00.000Z|64|901", [vor]) }).satz, /hat sich etwas geändert · Jetzt sichern$/);
  assert.equal(z.sicherungsAmpel(basis).stufe, "gut", "Gegenprobe: ohne den heutigen Stand (alter Weg) bleibt es grün");
  { const alt = { ...g, zeit: "2026-12-16T07:00:00" }, s = { ...basis, letzte: alt, letzteGelungen: alt }, r = z.sicherungsAmpel({ ...s, stand: st("2026-12-24T23:10:00.000Z|620|2000", [danach]) }); // 2.28.153: ohne gescheiterten Lauf (Tresor beim Verlassen immer zu)
    assert.equal(r.stufe, "rot"); assert.match(r.satz, /^Seit 9 Tagen nicht gesichert\. 1 Unterlage seit/); assert.notEqual(z.sicherungsAmpel({ ...s, stand: st(g.fingerabdruck, [vor]) }).stufe, "rot", "nichts geändert: ruhig");
    const nie = (tage) => z.sicherungsAmpel({ eingerichtet: true, name: "SSD", letzte: null, letzteGelungen: null, angelegt: new Date(J - tage * 864e5).toISOString(), jetzt: J }); assert.equal(nie(1).stufe, "hinweis"); assert.equal(nie(9).stufe, "rot"); assert.match(nie(9).satz, /seit 9 Tagen keine Sicherung dort/); }
  gruen("Ampel: 556 Unterlagen seit dem Beginn der letzten Sicherung neu → nicht grün; nur geändert → auch nicht; Gegenprobe ohne Stand grün");
}
{
  // 2.28.144: Datenträger fällt während der Sicherung weg.
  const J = Date.parse("2026-12-25T10:40:00"), gestern = { zeit: "2026-12-24T19:32:00", ordner: "x", ok: true, fingerabdruck: "f" }, weg = { zeit: "2026-12-25T10:20:00", ordner: "", ok: false, grund: "weg", fingerabdruck: "g", nichtErreichbar: true };
  const e = { eingerichtet: true, name: "Extreme SSD › Familienakte_Backup", letzteGelungen: gestern, geraetOk: "2026-12-25T10:36:00", jetzt: J };
  const a = z.sicherungsAmpel({ ...e, letzte: { ...weg, ausgefallen: true } });
  assert.equal(a.stufe, "rot"); assert.equal(a.ziel, "jetzt"); assert.match(a.satz, /^„Extreme SSD“ war während der Sicherung nicht mehr erreichbar – bitte einstecken und noch einmal sichern\. Auf dem Gerät ist gesichert \(heute 10:36\)\.$/);
  assert.equal(z.sicherungsAmpel({ ...e, letzte: weg }).stufe, "hinweis", "Gegenprobe: nur nicht eingesteckt bleibt der ruhige Hinweis");
  gruen("Mitten im Lauf weggefallen → rot, bleibend, mit Datenträgernamen; Gegenprobe nur nicht eingesteckt bleibt ruhig");
}
{
  // 2.28.144: halbfertige Sicherungen (Marke fertig: false) zählen nie und gehen beim nächsten gelungenen Lauf.
  const J = Date.parse(c) + 5 * 60e3, halb = (t, k) => ({ name: name(t), marke: { ...m(t, k), fertig: false } }), fertig = (t) => ({ name: name(t), marke: { ...m(t), fertig: true } });
  assert.deepEqual(z.aufraeumen([halb(a), fertig(c)], K, name(c), 1, [], J), [name(a)]);
  assert.deepEqual(z.aufraeumen([fertig(a), halb(b)], K, "", 2, [], J), [name(b)], "die letzte gute bleibt, die halbfertige belegt keinen Platz in der Zählung");
  const eben = "2026-11-12T07:50:00.000Z";
  assert.deepEqual(z.aufraeumen([halb(eben), fertig(c)], K, name(c), 1, [], J), [], "gerade erst begonnen, vielleicht von einem anderen Gerät");
  assert.deepEqual(z.aufraeumen([halb(eben), fertig(c)], K, name(c), 1, [eben], J), [name(eben)], "von hier begonnen → sofort");
  assert.deepEqual(z.aufraeumen([halb(a, "99999999-0000-0000-0000-000000000000"), fertig(c)], K, name(c), 1, [a], J), [], "fremde Einrichtung nie");
  assert.equal(z.juengsteEinrichtung([halb(c), fertig(a)])?.name, name(a)); assert.equal(z.juengsteEinrichtung([halb(c)]), null);
  assert.ok(z.platzReicht(null, 5e9) && z.platzReicht(7e9, 2e9) && !z.platzReicht(7e9, 2.1e9));
  gruen("Halbfertige: nie als Einrichtung erkannt, nie statt einer guten behalten, eigene sofort und ältere nach einer Stunde entfernt; Platz mit 5 GB Reserve");
}
{
  const e = { kennung: K, ort: "a", name: "SSD", angelegt: a }, v = (geraet, x = {}) => ({ name: name(a), marke: { ...m(a), ...(geraet ? { geraet } : {}), ...x } });
  assert.ok(z.gleicheEinrichtung(e, { ...e })); for (const x of [{ angelegt: b }, { ort: "b" }, { kennung: "x" }]) assert.ok(!z.gleicheEinrichtung(e, { ...e, ...x })); assert.ok(!z.gleicheEinrichtung(e, null));
  assert.ok(z.vonDiesemGeraet(v("ich"), "ich") && !z.vonDiesemGeraet(v("du"), "ich", name(a)) && z.vonDiesemGeraet(v(), "ich", name(a)) && !z.vonDiesemGeraet(v(), "ich", undefined));
  const J = Date.parse(a); assert.ok(!z.halbfertigDarfWeg(v("du"), "ich", J + 2 * 3600e3) && z.halbfertigDarfWeg(v("du"), "ich", J + 25 * 3600e3) && z.halbfertigDarfWeg(v("ich"), "ich", J));
  gruen("Ergebnis nur an derselben Einrichtung; Sicherung eines anderen Geräts mit gleicher Kennung gilt nie als eigene");
}
{ // Unabhängige Prüfung 25.12.2026: 2 Unterlagen im Register, 1 Datei im Ordner → „1 geprüft“ und grün, die ältere Sicherung mit der Datei wurde gelöscht
  const J = Date.parse("2026-12-25T12:00:00"), gut = { zeit: "2026-12-25T10:00:00", ordner: "x", ok: true, fingerabdruck: "f", dateien: 1 }, e = { eingerichtet: true, name: "SSD", letzte: gut, letzteGelungen: gut, stand: { geaendert: false, neu: 0 }, jetzt: J };
  const l2 = { ...gut, fehlen: 2, fehlenNamen: ["Brief A", "Brief B"] }, a2 = z.sicherungsAmpel({ ...e, letzte: l2, letzteGelungen: l2 });
  assert.equal(a2.stufe, "rot"); assert.equal(a2.ziel, "fehlen"); assert.match(a2.satz, /2 Originale fehlen in deiner Akte: „Brief A“, „Brief B“\. Ältere Sicherungen bleiben darum liegen\.$/); assert.ok(!/✓/.test(a2.satz));
  { const g = { ...gut, fehlen: 1, fehlenNamen: ["Brief A"] }, m = (zurueckgelegt) => z.sicherungsAmpel({ ...e, letzte: g, letzteGelungen: g, zurueckgelegt }), t = Date.parse(g.zeit); assert.equal(m(null).stufe, "rot"); assert.equal(m(new Date(t - 1000).toISOString()).stufe, "rot"); const b = m(new Date(t + 1000).toISOString()); assert.equal(b.stufe, "hinweis"); assert.match(b.satz, /Jetzt sichern$/); } // 2.28.145 N4
  assert.equal(z.fehlenSatz(["A (leere Datei)"], 1), "1 Original ist beschädigt in deiner Akte: „A (leere Datei)“."); assert.match(z.fehlenSatz(["A (Datei verändert)", "B"], 2), /^2 Originale fehlen oder sind beschädigt in deiner Akte/); // 2.28.145
  assert.match(z.fehlenSatz(["A", "B", "C"], 5), /^5 Originale fehlen in deiner Akte: „A“, „B“, „C“ und 2 weitere\.$/); assert.match(z.fehlenSatz(["A"], 1), /^1 Original fehlt/);
  assert.equal(z.sicherungsAmpel(e).stufe, "gut", "Gegenprobe: fehlt nichts, bleibt es grün");
  gruen("Fehlende Originale: nie grün, Zahl und Namen stehen da");
  const v = (fehlt, fertig = true) => ({ name: name(a), marke: { ...m(a), fertig, ...(fehlt ? { fehlt } : {}) } });
  assert.equal(z.bleibtWegenFehlender(v(""), "h1"), true, "die vollständige bleibt"); assert.equal(z.bleibtWegenFehlender(v("h2"), "h1"), true, "andere Dateien fehlten – bleibt");
  assert.equal(z.bleibtWegenFehlender(v("h1"), "h1"), false, "genau dieselben fehlten – darf weg"); assert.equal(z.bleibtWegenFehlender(v(""), ""), false, "nichts fehlt – wie bisher"); assert.equal(z.bleibtWegenFehlender(v("", false), "h1"), false, "halbfertige wie bisher");
  gruen("Fehlen Originale, bleibt jede ältere Sicherung – außer ihr fehlten genau dieselben");
  const n0 = z.sicherungsAmpel({ ...e, stand: null }); assert.equal(n0.stufe, "hinweis"); assert.match(n0.satz, /konnte nicht geprüft werden/); assert.ok(!/✓|sicher –/.test(n0.satz));
  gruen("Heutiger Stand nicht lesbar: nicht grün, sondern „konnte nicht geprüft werden“ (Gegenprobe: mit lesbarem Stand grün)");
}
{
  // 29.12.2026: knapper Hauptspeicher – 700 MB Kopie passte nach der alten Regel, brachte das Gerät aber unter die Schwelle, bei der Android den Speicher der App räumt.
  assert.equal(z.PLATZ_RESERVE, 5e9); assert.ok(!z.platzReicht(2.8e9, 0.7e9), "knappster Augenblick: alte und neue Kopie liegen zugleich da"); assert.ok(z.platzReicht(5.7e9, 0.7e9) && !z.platzReicht(5.69e9, 0.7e9));
  assert.match(z.platzHinweis(1.94e9, null, "2026-12-29"), /^Auf diesem Gerät sind nur noch 1,9 GB frei\. Bitte Platz schaffen, sonst kann Android Daten der App löschen\.$/);
  assert.equal(z.platzHinweis(1.9e9, "2026-12-29", "2026-12-29"), null); assert.ok(z.platzHinweis(1.9e9, "2026-12-28", "2026-12-29")); assert.equal(z.platzHinweis(5e9, null, "x"), null); assert.equal(z.platzHinweis(null, null, "x"), null);
  gruen("Wenig Platz: 5 GB Reserve auch im knappsten Augenblick; Hinweis unter 5 GB, einmal am Tag, nie wenn nicht messbar");
}
{
  // 29.12.2026: unter Last begann das Auto-Backup alle paar Minuten von vorn und schrieb jedes Mal die volle Kopie auf das Gerät.
  const J = Date.parse("2026-12-29T21:00:00Z"), vorhin = { zeit: "2026-12-29T20:40:00Z", ordner: "", ok: false, fingerabdruck: "a|600|1", nichtErreichbar: true }, faellig = (letzte) => z.jetztFaellig({ letzte, letzteGelungen: null, fingerabdruck: "b|600|1", hatDaten: true, jetzt: J, pause: z.abstandNach(letzte, true) });
  assert.equal(faellig(vorhin), true, "nur nicht eingesteckt gewesen: sofort nachholen"); assert.equal(faellig({ ...vorhin, ausgefallen: true }), false, "mitten im Schreiben weg: nicht gleich wieder von vorn"); assert.equal(faellig({ ...vorhin, ausgefallen: true, zeit: "2026-12-29T19:59:00Z" }), true, "nach einer Stunde schon"); assert.equal(z.abstandNach(vorhin, false), undefined);
  const k = { zeit: "x", ordner: "K", ok: true, fingerabdruck: "a|600|1" }; assert.ok(z.kopieAktuell(k, "a|600|1") && !z.kopieAktuell(k, "b|600|1") && !z.kopieAktuell({ ...k, ok: false }, "a|600|1") && !z.kopieAktuell({ ...k, fehlen: 1 }, "a|600|1") && !z.kopieAktuell(undefined, "a|600|1"));
  gruen("Kein Kreislauf: nach einem Ausfall mitten im Schreiben erst nach einer Stunde wieder; unveränderte Kopie auf dem Gerät gilt weiter");
}
{
  const J = Date.parse("2026-12-29T21:00:00Z"), v = (beginn, schritt = "zweit") => ({ beginn, schritt, auto: true }), weg = { zeit: "2026-12-29T18:00:00Z", ordner: "", ok: false, fingerabdruck: "x", nichtErreichbar: true };
  assert.equal(z.vonSelbstErlaubt(v("2026-12-29T20:37:00Z"), null, J), false, "vor 23 Minuten begonnen, nicht beendet"); assert.equal(z.vonSelbstErlaubt(v("2026-12-29T20:37:00Z", "geraet"), weg, J), false, "auch wenn der Speicher wieder da ist"); assert.equal(z.vonSelbstErlaubt(v("2026-12-29T16:59:00Z"), null, J), true, "nach vier Stunden wieder"); assert.equal(z.vonSelbstErlaubt(null, weg, J), true); assert.equal(z.vonSelbstErlaubt(null, { ...weg, ausgefallen: true, zeit: "2026-12-29T20:30:00Z" }, J), false); assert.equal(z.vonSelbstErlaubt(v("2027-01-01T00:00:00Z"), null, J), true, "Uhr verstellt: nie für immer gesperrt");
  assert.equal(z.versuchLesen("kaputt"), null); assert.equal(z.versuchLesen('{"beginn":"x","schritt":"zweit"}'), null); assert.deepEqual(z.versuchLesen(JSON.stringify(v("2026-12-29T20:37:00Z"))), v("2026-12-29T20:37:00Z"));
  const gut = { zeit: "2026-12-29T20:00:00Z", ordner: "x", ok: true, fingerabdruck: "f" }, e = { eingerichtet: true, name: "SSD", letzte: gut, letzteGelungen: gut, jetzt: J }; assert.deepEqual(z.sicherungsAmpel({ ...e, unterbrochen: true }), { stufe: "hinweis", ziel: "jetzt", satz: "Die letzte Sicherung wurde unterbrochen · Jetzt sichern" }); assert.equal(z.sicherungsAmpel(e).stufe, "gut");
  gruen("Unterbrochener Lauf: von selbst erst nach vier Stunden wieder, ruhige Zeile statt Neustart bei jedem Öffnen");
}
{
  const m = (o = {}) => ({ format: "familienakte-zweiter-ort", kennung: "erfunden-0001", ziel: "zweit", erstellt: "2026-12-29T20:02:00Z", appVersion: "p", verschluesselt: true, hinweis: "", geraet: "hier", stand: "s1", fertig: true, ...o }), a = { kennung: "erfunden-0001", geraet: "hier", verschluesselt: true, stand: "s1" }, da = (o) => z.schonDort([{ name: "x", marke: m(o) }], a).length;
  assert.equal(da(), 1); for (const o of [{ fertig: false }, { fertig: undefined }, { stand: "s2" }, { stand: undefined }, { kennung: "erfunden-0002" }, { geraet: "anderes" }, { geraet: undefined }, { ziel: "geraet" }, { verschluesselt: false }, { fehlt: "f" }]) assert.equal(da(o), 0, JSON.stringify(o));
  assert.deepEqual(z.schonDort([{ name: "a", marke: m() }, { name: "b", marke: m({ erstellt: "2026-12-29T21:02:00Z" }) }, { name: "fremd", marke: null }], a).map((x) => x.name), ["b", "a"]); assert.equal(z.markeBauen({ kennung: "erfunden-0001", ziel: "zweit", erstellt: "x", appVersion: "p", verschluesselt: true, stand: "s1" }).stand, "s1");
  gruen("Derselbe Speicher neu gewählt: nur eine fertige, vollständige Sicherung dieses Geräts, dieser Einrichtung und dieses Stands zählt");
}
{
  const J = Date.parse("2026-12-29T21:00:00Z"), vor = (t) => ({ zeit: new Date(J - t * 864e5).toISOString(), ordner: "x", ok: true, fingerabdruck: "f" }), e = (o) => ({ eingerichtet: true, name: "SSD", letzte: vor(1), letzteGelungen: vor(1), jetzt: J, ...o });
  assert.equal(z.sicherungsAmpel(e({ unterbrochen: true, letzte: vor(20), letzteGelungen: vor(20) })).stufe, "rot"); assert.match(z.sicherungsAmpel(e({ unterbrochen: true, letzte: vor(20), letzteGelungen: vor(20) })).satz, /^Seit 20 Tagen nicht gesichert\. Die letzte Sicherung wurde unterbrochen · Jetzt sichern$/); assert.equal(z.sicherungsAmpel(e({ unterbrochen: true, letzte: null, letzteGelungen: null, angelegt: vor(20).zeit })).stufe, "rot");
  const weg = { ...vor(0), ok: false, nichtErreichbar: true }; assert.deepEqual(z.sicherungsAmpel(e({ unterbrochen: true, letzte: weg, letzteGelungen: vor(20) })), z.sicherungsAmpel(e({ letzte: weg, letzteGelungen: vor(20) })), "ein vorhandenes Rot bleibt, wie es ist"); assert.equal(z.sicherungsAmpel(e({ unterbrochen: true, letzte: { ...weg, ausgefallen: true } })).stufe, "rot"); assert.equal(z.sicherungsAmpel(e({ unterbrochen: true })).stufe, "hinweis");
  const p = z.sicherungsAmpel(e({ pausiert: true })); assert.equal(p.stufe, "hinweis"); assert.match(p.satz, /viel weniger Unterlagen als in der letzten Sicherung/); assert.equal(z.sicherungsAmpel(e({ pausiert: true, letzte: vor(9), letzteGelungen: vor(9) })).stufe, "rot");
  gruen("„Unterbrochen“ und „sichert nicht von selbst“ sind ruhig, überdecken aber nie ein Rot und werden nach sieben Tagen selbst rot");
}
{
  // 2.28.152 (Gerätebefund 30.12.2026): der gesperrte Tresor auf der SD-Karte stand als Fehler der SSD da, und „Beheben“ führte zu „Anderen Speicher wählen“.
  for (const [c, q] of [["FA_TRESOR_GESPERRT", "gesperrt"], ["TRESOR_GESPERRT", "gesperrt"], ["FA_TRESOR_NICHT_ERREICHBAR", "weg"], ["FA_TRESOR_FREIGABE_FEHLT", "weg"], ["TRESOR_ORDNER_NICHT_ERREICHBAR", "weg"], ["TRESOR_BESCHAEDIGT", "sonst"], ["TRESOR_DATEI_FEHLT", "sonst"], ["FA_ORDNER_NICHT_ERREICHBAR", null], ["", null]]) assert.equal(z.quelleVonCode(c), q, c);
  const J = Date.parse("2026-12-30T08:19:00Z"), vor = (h) => new Date(J - h * 36e5).toISOString(), gut = { zeit: vor(12), ordner: "x", ok: true, fingerabdruck: "f" }, rot = (q, o = {}) => ({ zeit: vor(0), ordner: "", ok: false, fingerabdruck: "g", quelle: q, grund: z.quelleSatz(q), ...o }), e = (letzte, letzteGelungen = gut) => z.sicherungsAmpel({ eingerichtet: true, name: "SSD", letzte, letzteGelungen, jetzt: J });
  assert.equal(e(rot("gesperrt")).stufe, "hinweis"); assert.equal(e(rot("gesperrt")).ziel, "tresor"); assert.equal(e(rot("weg")).stufe, "hinweis"); assert.equal(e(rot("sonst")).stufe, "rot"); for (const q of ["gesperrt", "weg", "sonst"]) { assert.notEqual(e(rot(q)).ziel, "anderer"); assert.doesNotMatch(e(rot(q)).satz, /SSD/); }
  const lange = e(rot("gesperrt"), { ...gut, zeit: vor(24 * 9) }); assert.equal(lange.stufe, "rot", "nach sieben Tagen ohne Sicherung doch rot"); assert.match(lange.satz, /^Seit 9 Tagen nicht gesichert\./);
  const alt = z.letzteLesen({ zeit: vor(0), ordner: "", ok: false, fingerabdruck: "g", grund: "Der gewählte Pro-Tresor ist nicht verfügbar. Quelle bleibt erhalten." }); assert.equal(alt.quelle, "weg"); assert.ok(!alt.nichtErreichbar, "der Satz spricht vom Tresor, nicht vom Speicher"); assert.ok(!z.letzteLesen(rot("weg")).nichtErreichbar);
  assert.equal(z.abstandNach(rot("gesperrt"), false), z.NACH_AUSFALL_MS); assert.equal(z.abstandNach(gut, false), undefined);
  assert.ok(!z.ruhigGenug(J - 9 * 6e4, J) && z.ruhigGenug(J - 10 * 6e4, J));
  gruen("Tresor zu oder weg: eigener Satz, ruhig, nie „Anderen Speicher wählen“; von selbst erst nach zehn Minuten Ruhe");
}
{ // 2.28.160: unterbrochene Sicherung fortsetzen
  const h = (t, x = {}) => ({ name: name(t), marke: { ...m(t), geraet: "G1", fertig: false, ...x } }), wahl = (l, v = true) => z.fortsetzbar(l, { kennung: K, geraet: "G1", verschluesselt: v }).map((x) => x.name);
  assert.deepEqual(wahl([h(a), h(b)]), [name(b), name(a)], "die jüngste zuerst"); assert.deepEqual(wahl([h(a)], false), [], "lesbare beginnen neu");
  for (const x of [{ fertig: true }, { geraet: "G2" }, { geraet: undefined }, { verschluesselt: false }, { ziel: "geraet" }, { kennung: "99999999-2222-3333-4444-555555555555" }]) assert.deepEqual(wahl([h(a, x)]), [], JSON.stringify(x)); assert.deepEqual(wahl([{ name: name(a), marke: null }, { name: "Fremder Ordner", marke: h(a).marke }]), []);
  const J = Date.parse("2026-12-31T13:00:00Z"), l = (min, x = {}) => ({ zeit: new Date(J - min * 6e4).toISOString(), ordner: "", ok: false, fingerabdruck: "x", nichtErreichbar: true, ausgefallen: true, ...x });
  assert.equal(z.vonSelbstErlaubt(null, l(20), J), false, "von vorn: eine Stunde Pause"); assert.equal(z.vonSelbstErlaubt(null, l(20, { weiter: true }), J), true); assert.equal(z.vonSelbstErlaubt(null, l(1, { weiter: true }), J), false); assert.equal(z.abstandNach(l(1, { weiter: true }), true), z.NACH_AUSFALL_WEITER_MS); assert.equal(z.abstandNach(l(1), true), z.NACH_AUSFALL_MS);
  assert.match(z.ausgefallenSatz("SSD", true), /dort weiter, wo sie stehen blieb\.$/); assert.doesNotMatch(z.ausgefallenSatz("SSD"), /weiter/);
  gruen("Unterbrochene Sicherung: fortgesetzt wird nur die eigene, verschlüsselte, angefangene; von selbst nach zwei Minuten statt einer Stunde");
}
console.log(`\n${n} Gruppen grün.`);
