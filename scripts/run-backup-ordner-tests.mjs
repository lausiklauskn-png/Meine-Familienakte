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
console.log("🟢 Fester Backup-Ordner: ab Werk Familienakte_Backup, einstellbar nur auf bekannte Namen\nBackup-Ordner: 1 Probe grün");
