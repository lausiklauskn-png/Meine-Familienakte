// 07.12.2026 (Wunsch der Privaten Akte, Brief 2026-12-08 Punkt 6): fester Backup-Ordner je App, nur bekannte Namen.
const assert = (await import("node:assert/strict")).default;
const b = await import("../lib/backup-ordner.ts");
assert.equal(b.BACKUP_ORDNER, "Familienakte_Backup"); assert.match(b.SPEICHER_HINWEIS, /„Familienakte_Backup“/);
assert.equal(b.zielAnzeige({ name: "SSD" }), "SSD › Familienakte_Backup");
b.backupOrdnerSetzen("Private-Akte-Backup");
assert.equal(b.BACKUP_ORDNER, "Private-Akte-Backup"); assert.match(b.SPEICHER_HINWEIS, /„Private-Akte-Backup“/);
assert.equal(b.zielAnzeige({ name: "SSD" }), "SSD › Private-Akte-Backup");
assert.throws(() => b.backupOrdnerSetzen("Irgendwas"));
assert.equal(b.BACKUP_ORDNER, "Private-Akte-Backup");
// 2.28.144: Namen im Backup je App
const z = await import("../lib/zweiter-ort.ts"), k = await import("../lib/sicherung-krypto.ts");
const FA = "Familienakte_Vollsicherung_2026-12-25_12-00_verschluesselt", PA = "Private-Akte_Vollsicherung_2026-12-25_12-00_verschluesselt";
assert.equal(b.BACKUP_NAMEN.sicherung, "Familienakte_Vollsicherung_"); assert.equal(b.registerNamen("fav")[0], "Familienakte_Register.fav");
assert.ok(b.eigenesBackup(FA) && !b.eigenesBackup(PA), "die Familienakte liest nur ihr eigenes Backup");
assert.ok([FA, PA].every((n) => z.istSicherungsName(n) && z.istBackupName(n)), "erkannt werden beide"); assert.ok(!z.istSicherungsName("Fremd_Vollsicherung_2026-12-25_12-00"));
const marke = (ziel) => z.markeBauen({ kennung: "11111111-2222", ziel, erstellt: "2026-12-25T11:00:00.000Z", appVersion: "x", verschluesselt: true });
assert.equal(z.juengsteEinrichtung([{ name: PA, marke: marke("zweit") }]), null, "fremde Einrichtung wird nicht übernommen"); assert.match(marke("zweit").hinweis, /Sicherung der Familienakte\./);
b.backupNamenSetzen("private-akte");
assert.equal(b.BACKUP_NAMEN.sicherung, "Private-Akte_Vollsicherung_"); assert.deepEqual(b.registerNamen("json"), ["Private-Akte_Register.json", "Familienakte_Register.json"]);
assert.ok(b.eigenesBackup(PA) && b.eigenesBackup(FA), "ihre alten Backups unter dem früheren Namen bleiben lesbar"); assert.ok(b.backupZeit(PA) === b.backupZeit(FA));
assert.match(marke("zweit").hinweis, /Sicherung der Privaten Akte\./); assert.equal(z.juengsteEinrichtung([{ name: PA, marke: marke("zweit") }])?.name, PA);
assert.match(k.notfallblattText({ ordner: PA, erstellt: "2026-12-25T11:00:00.000Z", appVersion: "x", notfall: "AAAA" }), /Private Akte installieren/);
assert.deepEqual(z.aufraeumen([{ name: FA.replace("12-00", "11-00"), marke: marke("zweit") }, { name: PA, marke: marke("zweit") }], "11111111-2222", PA, 1), [FA.replace("12-00", "11-00")], "das letzte Backup unter dem alten Namen geht nach dem ersten unter dem neuen");
assert.throws(() => b.backupNamenSetzen("toString")); assert.throws(() => b.backupNamenSetzen("fremd"));
console.log("🟢 Namen im Backup: ab Werk Familienakte; Private Akte eigener Ordner-, Verzeichnis- und App-Name, alte Backups weiter lesbar; Gegenprobe fremde Namen abgewiesen");
console.log("🟢 Fester Backup-Ordner: ab Werk Familienakte_Backup, einstellbar nur auf bekannte Namen\nBackup-Ordner: 2 Proben grün");
