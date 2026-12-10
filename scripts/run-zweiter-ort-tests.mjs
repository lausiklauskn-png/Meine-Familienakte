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
gruen("Gerät: zwei bleiben (neue und davor), die dritte wird entfernt");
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
assert.equal(z.jetztFaellig({ letzte: l("2026-11-10T00:00:00Z", "alt"), letzteGelungen: l("2026-11-10T00:00:00Z", "alt"), fingerabdruck: fp, hatDaten: true, jetzt }), true, "geändert, über einen Tag her");
assert.equal(z.jetztFaellig({ letzte: l("2026-11-12T08:00:00Z", "alt"), letzteGelungen: l("2026-11-12T08:00:00Z", "alt"), fingerabdruck: fp, hatDaten: true, jetzt }), false, "geändert, aber heute schon gesichert");
assert.equal(z.jetztFaellig({ letzte: l("2026-11-12T08:00:00Z", fp, false), letzteGelungen: null, fingerabdruck: fp, hatDaten: true, jetzt }), false, "Fehlschlag heute: erst morgen wieder von selbst");
gruen("Von selbst nur bei Änderung, höchstens einmal am Tag; nach einem Fehler nicht in Schleife");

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
  assert.equal(z.ortFreundlich("SD/USB (3039-3234)/Family_Projekt_de"), "SD-Karte/USB · Family_Projekt_de");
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
console.log(`\n${n} Gruppen grün.`);
