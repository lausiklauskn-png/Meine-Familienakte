// Einrichten-Leiste (Plan 02.12.2026 Punkt 9): Backup-Regel, Pillen, „fertig“, Schließen-Frage.
const assert = (await import("node:assert/strict")).default;
const k = await import("../lib/einrichten.ts");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const jetzt = Date.parse("2026-12-03T10:00:00Z");
assert.equal(k.backupNoetig(null, null, jetzt), false);
assert.equal(k.backupNoetig(null, "2026-12-01T00:00:00Z", jetzt), true);
assert.equal(k.backupNoetig("2026-11-20T00:00:00Z", "2026-12-01T00:00:00Z", jetzt), false); // frisch
assert.equal(k.backupNoetig("2026-10-01T00:00:00Z", "2026-12-01T00:00:00Z", jetzt), true);  // alt + geändert
assert.equal(k.backupNoetig("2026-10-01T00:00:00Z", "2026-09-01T00:00:00Z", jetzt), false); // alt, nichts geändert
gruen("Backup rot nur ohne Backup der letzten 30 Tage und mit Änderung");
const e = { tresor: "offen", backupMoeglich: true, backupNoetig: true, sprache: true, ki: false, auto: false, geraete: false, weg: {} };
const l = k.schritte(e);
assert.deepEqual(l.map((s) => s.id), ["tresor", "backup", "sprache", "ki", "auto", "geraete"]);
assert.equal(l.find((s) => s.id === "geraete").stand, "grau");
assert.equal(k.schritte({ ...e, weg: { ki: true } }).find((s) => s.id === "ki").stand, "grau");
assert.equal(k.schritte({ ...e, tresor: "gesperrt" })[0].wort, "Tresor entsperren");
gruen("Pillen: Reihenfolge, grau per langem Druck, Geräte grau bis gewählt");
assert.equal(k.zeigen(l, false, true).pillen.some((s) => s.id === "backup"), false);
assert.equal(k.zeigen(l, false, true).alleBereit, false);
assert.deepEqual(k.zeigen(l, true, false).pillen.map((s) => s.id), ["backup"]);
const ok = k.schritte({ ...e, backupNoetig: false, ki: true, auto: true });
assert.equal(k.zeigen(ok, false, false).alleBereit, true);
gruen("„Nein, heute nicht“ blendet aus, zählt nicht als erledigt; nach „fertig“ nur Pflicht, die fehlt");
assert.equal(k.beimSchliessenFragen({ backupNoetig: true, auto: false, heuteNicht: false }), true);
assert.equal(k.beimSchliessenFragen({ backupNoetig: true, auto: true, heuteNicht: false }), false);
assert.equal(k.beimSchliessenFragen({ backupNoetig: true, auto: false, heuteNicht: true }), false);
gruen("Beim Schließen fragen nur bei Änderung und ohne Auto-Backup");
// Sicherung einfach (04.12.2026): ein Sicherungsfehler färbt die Pille „Backup“ rot, auch wenn gerade gesichert wurde.
assert.equal(k.schritte({ ...e, backupNoetig: false, backupFehler: true }).find((x) => x.id === "backup").stand, "rot");
assert.equal(k.schritte({ ...e, backupNoetig: false }).find((x) => x.id === "backup").stand, "gruen");
gruen("Sicherungsfehler macht „Backup“ rot (Gegenprobe ohne Fehler grün)");
console.log(`Einrichten: ${n} grün`);
