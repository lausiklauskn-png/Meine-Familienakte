// Datensicherheit des Tresors (A2–A6): gestreamte Prüfsumme, Register-Konflikt statt verlorener Änderung,
// gemerkter Stammordner, Rücknahme bei fehlgeschlagenem Registerschreiben, Aufräumen beim Entfernen.
// Läuft in Node mit einem Dateisystem im Speicher, das die benutzten Teile der File-System-Access-API nachbildet.
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";

// Browser-Globale für app/local-vault.ts
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() };
Object.defineProperty(globalThis, "navigator", { value: { storage: {} }, configurable: true });
globalThis.window = globalThis; globalThis.indexedDB = {};

class FakeFile {
  constructor(name, dir) { this.kind = "file"; this.name = name; this.dir = dir; this.bytes = new Uint8Array(); this.lastModified = Date.now(); }
  async getFile() { const bytes = this.bytes; return new File([bytes], this.name, { lastModified: this.lastModified }); }
  async createWritable() {
    const parts = [];
    if (this.dir.fs.failWrites.has(this.name)) { this.dir.fs.failWrites.delete(this.name); throw Object.assign(new Error("Simulierter Schreibfehler"), { name: "QuotaExceededError" }); }
    return { write: async (data) => { parts.push(typeof data === "string" ? new TextEncoder().encode(data) : data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : new Uint8Array(data)); }, close: async () => { const total = parts.reduce((n, p) => n + p.length, 0); const out = new Uint8Array(total); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } this.bytes = out; this.lastModified = Date.now(); } };
  }
}
class FakeDir {
  constructor(name, fs) { this.kind = "directory"; this.name = name; this.fs = fs; this.entries = new Map(); }
  async getDirectoryHandle(name, options = {}) { let e = this.entries.get(name); if (!e) { if (!options.create) throw Object.assign(new Error("not found"), { name: "NotFoundError" }); e = new FakeDir(name, this.fs); this.entries.set(name, e); } if (e.kind !== "directory") throw Object.assign(new Error("mismatch"), { name: "TypeMismatchError" }); return e; }
  async getFileHandle(name, options = {}) { let e = this.entries.get(name); if (!e) { if (!options.create) throw Object.assign(new Error("not found"), { name: "NotFoundError" }); e = new FakeFile(name, this); this.entries.set(name, e); } if (e.kind !== "file") throw Object.assign(new Error("mismatch"), { name: "TypeMismatchError" }); return e; }
  async removeEntry(name) { if (!this.entries.has(name)) throw Object.assign(new Error("not found"), { name: "NotFoundError" }); this.entries.delete(name); }
  async *values() { yield* this.entries.values(); }
  async *keys() { yield* this.entries.keys(); }
  async *entries_() { yield* this.entries.entries(); }
  find(path) { return path.split("/").reduce((d, part) => (d && d.entries ? d.entries.get(part) ?? null : null), this); }
}
const newFs = () => { const fs = { failWrites: new Set() }; fs.root = new FakeDir("Testordner", fs); return fs; };

const { fileChecksum, Sha256Stream, LIMITS, saveLocalDocument, removeVaultEntries, vaultInternalsForTests, browserStorageKind, VaultRegisterError } = await import("../app/local-vault.ts");
const { readIndex, writeIndex } = vaultInternalsForTests;
let passed = 0; const fails = [];
const ok = (name) => { passed++; console.log(`🟢 ${name}`); };
const test = async (name, fn) => { try { await fn(); ok(name); } catch (error) { fails.push(name); console.log(`🔴 ${name}: ${error.message.slice(0, 200)}`); } };

await test("A6: gestreamte SHA-256 stimmt mit node:crypto überein (klein, Blockgrenzen, 9 MB)", async () => {
  for (const size of [0, 1, 55, 56, 63, 64, 65, 1000, 9 * 1024 * 1024 + 17]) {
    const bytes = randomBytes(size);
    const sha = new Sha256Stream(); for (let i = 0; i < bytes.length; i += 70000) sha.update(bytes.subarray(i, i + 70000));
    assert.equal(sha.digestHex(), createHash("sha256").update(bytes).digest("hex"), `Größe ${size}`);
  }
});
await test("A6: fileChecksum nutzt für große Dateien den Strom, Ergebnis gleich", async () => {
  const bytes = randomBytes(LIMITS.inMemoryDigestBytes + 3);
  let progress = 0;
  const sum = await fileChecksum(new Blob([bytes]), (done) => { progress = done; });
  assert.equal(sum, createHash("sha256").update(bytes).digest("hex"));
  assert.equal(progress, bytes.length, "Fortschritt erreicht die Dateigröße");
  assert.equal(await fileChecksum(new Blob([bytes.subarray(0, 100)])), createHash("sha256").update(bytes.subarray(0, 100)).digest("hex"));
});
await test("A3: Register trägt eine Revision, die bei jedem Schreiben steigt", async () => {
  const fs = newFs(); const index = await readIndex(fs.root); assert.equal(index.revision, 0);
  await writeIndex(fs.root, index); assert.equal((await readIndex(fs.root)).revision, 1);
  await writeIndex(fs.root, await readIndex(fs.root)); assert.equal((await readIndex(fs.root)).revision, 2);
});
await test("A3: ein veralteter Stand (zweiter Tab, langer Lauf) wird mit REGISTER_CONFLICT abgewiesen, nichts überschrieben", async () => {
  const fs = newFs(); await writeIndex(fs.root, await readIndex(fs.root));
  const tabA = await readIndex(fs.root); const tabB = await readIndex(fs.root);
  tabA.auditLog.unshift({ id: "a", at: new Date().toISOString(), action: "Tab A", recordId: null, details: "" });
  await writeIndex(fs.root, tabA);
  tabB.auditLog.unshift({ id: "b", at: new Date().toISOString(), action: "Tab B", recordId: null, details: "" });
  await assert.rejects(() => writeIndex(fs.root, tabB), (error) => error instanceof VaultRegisterError && error.code === "REGISTER_CONFLICT" && /zweiten Fenster/.test(error.message));
  const now = await readIndex(fs.root);
  assert.equal(now.auditLog[0].action, "Tab A", "die Änderung aus Tab A bleibt erhalten");
  assert.equal(now.revision, 2);
});
await test("A3: ein Register ohne Revision (Altbestand) wird gelesen und beim ersten Schreiben auf Stand 1 gesetzt", async () => {
  const fs = newFs(); const dir = await (await fs.root.getDirectoryHandle("Me_Myself_and_I_Familienakte", { create: true })).getDirectoryHandle("00_Register", { create: true });
  const file = await dir.getFileHandle("Familienakte_Register.json", { create: true });
  const w = await file.createWritable(); await w.write(JSON.stringify({ version: 5, modelVersion: "2.28.1", updatedAt: new Date().toISOString(), documents: [], records: [], relations: [], memoryDrafts: [], linkDecisions: [], inventoryItems: [], inventoryLearningSignals: [], sequences: {}, auditLog: [] })); await w.close();
  const index = await readIndex(fs.root); assert.equal(index.revision, 0);
  await writeIndex(fs.root, index); assert.equal((await readIndex(fs.root)).revision, 1);
});
await test("A5: schlägt das Registerschreiben fehl, bleibt keine Dateileiche zurück", async () => {
  const fs = newFs(); await writeIndex(fs.root, await readIndex(fs.root));
  fs.failWrites.add("Familienakte_Register.json");
  const file = new File([new TextEncoder().encode("Probe")], "Probe_Garantie.txt", { type: "text/plain" });
  await assert.rejects(() => saveLocalDocument(fs.root, file, { category: "Käufe", documentDate: "2026-10-28", notes: null }));
  const folder = fs.root.find("Me_Myself_and_I_Familienakte/01_Dokumente/Käufe");
  assert.equal(folder ? [...folder.entries.keys()].filter((n) => n.endsWith("Probe_Garantie.txt")).length : 0, 0, "Datei wurde zurückgenommen");
  assert.equal((await readIndex(fs.root)).documents.length, 0);
  const saved = await saveLocalDocument(fs.root, file, { category: "Käufe", documentDate: "2026-10-28", notes: null });
  assert.ok(saved.id);
});
await test("A5: Entfernen nimmt Scan-Originale und Erinnerungsmedien mit", async () => {
  const fs = newFs(); await writeIndex(fs.root, await readIndex(fs.root));
  const png = new File([randomBytes(50)], "seite.png", { type: "image/png" });
  const pdf = new File([new TextEncoder().encode("%PDF-1.4 Probe")], "Scan.pdf", { type: "application/pdf" });
  const saved = await saveLocalDocument(fs.root, pdf, { category: "Wohnen", documentDate: null, notes: null, scanPageCount: 1, scanOriginals: [png] });
  assert.ok(fs.root.find(`Me_Myself_and_I_Familienakte/01_Dokumente/Wohnen/Scan-Originale/${saved.id}`), "Scan-Original liegt da");
  const media = await (await (await fs.root.getDirectoryHandle("Me_Myself_and_I_Familienakte")).getDirectoryHandle("03_Erinnerungsmedien", { create: true })).getDirectoryHandle("EVT-1", { create: true });
  await media.getFileHandle("foto.jpg", { create: true });
  const index = await readIndex(fs.root); index.records.push({ id: "EVT-1", recordType: "memory", status: "aktiv", data: {}, createdAt: "", updatedAt: "" }); await writeIndex(fs.root, index);
  const result = await removeVaultEntries(fs.root, new Set([saved.id, "EVT-1"]), "Probe");
  assert.equal(result.removedFiles, 1);
  assert.equal(fs.root.find(`Me_Myself_and_I_Familienakte/01_Dokumente/Wohnen/Scan-Originale/${saved.id}`), null, "Scan-Originale weg");
  assert.equal(fs.root.find("Me_Myself_and_I_Familienakte/03_Erinnerungsmedien/EVT-1"), null, "Erinnerungsmedien weg");
});
await test("A4: der zuerst gewählte Stammordner bleibt gewählt, auch wenn ein tieferes Register später voller ist", async () => {
  const fs = newFs(); localStorage.clear();
  await writeIndex(fs.root, await readIndex(fs.root));
  assert.equal(localStorage.getItem("mmi-vault-root-depth:Testordner"), "1", "Stammordner liegt eine Ebene unter dem gewählten Ordner");
  // Ein versehentlich verschachteltes, volleres Register darf den gewählten Stand nicht mehr verdecken.
  const nested = await (await (await fs.root.getDirectoryHandle("Me_Myself_and_I_Familienakte")).getDirectoryHandle("Me_Myself_and_I_Familienakte", { create: true })).getDirectoryHandle("00_Register", { create: true });
  const file = await nested.getFileHandle("Familienakte_Register.json", { create: true });
  const w = await file.createWritable(); await w.write(JSON.stringify({ version: 5, revision: 9, modelVersion: "2.28.1", updatedAt: new Date().toISOString(), documents: [], records: [{ id: "X", recordType: "person", status: "aktiv", data: {}, createdAt: "", updatedAt: "" }], relations: [], memoryDrafts: [], linkDecisions: [], inventoryItems: [], inventoryLearningSignals: [], sequences: {}, auditLog: [] })); await w.close();
  assert.equal((await readIndex(fs.root)).records.length, 0, "liest weiter den gemerkten Stammordner");
  localStorage.clear();
  assert.equal((await readIndex(fs.root)).records.length, 1, "ohne Merker gewinnt wie bisher der vollständigste Bestand (erste Wahl)");
  assert.equal(localStorage.getItem("mmi-vault-root-depth:Testordner"), "2");
});
await test("A2: Speicherwahl wird gemerkt und ohne Entscheidung als null gemeldet", async () => {
  localStorage.clear(); assert.equal(browserStorageKind(), null);
  localStorage.setItem("mmi-browser-speicher", "indexeddb"); assert.equal(browserStorageKind(), "indexeddb");
  localStorage.setItem("mmi-browser-speicher", "unsinn"); assert.equal(browserStorageKind(), null);
});
await test("A3: Löschen und Kalender-Vermerk zur selben Zeit – beide Änderungen kommen an, kein REGISTER_CONFLICT", async () => {
  const { createLocalScheduleBundle, deleteLocalScheduleRecord, updateLocalScheduleKalender, updateLocalScheduleStatus } = await import("../app/local-vault.ts");
  const fs = newFs();
  const anlegen = async (title) => { await createLocalScheduleBundle(fs.root, { recordType: "task", title, dueAt: "2030-01-15", references: [] }); return (await readIndex(fs.root)).records.find((r) => r.data.title === title).id; };
  const a = await anlegen("Erfundene Aufgabe A"), b = await anlegen("Erfundene Aufgabe B"), c = await anlegen("Erfundene Aufgabe C");
  // Wie in der App: der Abgleich im Hintergrund vermerkt etwas, während der Nutzer löscht und abhakt.
  await Promise.all([deleteLocalScheduleRecord(fs.root, a), updateLocalScheduleKalender(fs.root, [{ id: b, kalenderEintragen: true }]), updateLocalScheduleStatus(fs.root, c, "erledigt")]);
  const index = await readIndex(fs.root); const von = (id) => index.records.find((r) => r.id === id);
  assert.equal(von(a).status, "archiviert", "A ist gelöscht (ausgeblendet)");
  assert.equal(von(b).data.kalenderEintragen, true, "B trägt den Kalender-Haken");
  assert.equal(von(c).status, "erledigt", "C ist erledigt");
  assert.equal((index.papierkorb || []).length, 1, "A liegt einmal im Papierkorb");
});
// 2.28.169: mehrere Vorgänge auf einmal. Jede Regel mit Gegenprobe (Schalter wie bis 2.28.168 bzw. ohne Schutz).
const { vorgaengeErledigen, vorgaengeErledigtZurueck, vorgaengeZusammenfuehren, vorgangStatusSetzen, papierkorbWiederherstellen, sammelInPapierkorb } = await import("../app/local-vault.ts"), { aufgehoben } = await import("../lib/aufgehoben.ts");
const mitVorgaengen = async (n) => { const fs = newFs(), i = await readIndex(fs.root), t = "2026-01-01T00:00:00.000Z", fall = (k) => `VORG-${String(k).padStart(6, "0")}`;
  for (let k = 1; k <= n; k++) { i.records.push({ id: fall(k), recordType: "case", createdAt: t, updatedAt: t, status: k % 3 ? "aktiv" : "wartet_auf_antwort", source: "Probe", notes: null, data: { title: `Erfunden ${k}` } }); i.documents.push({ id: `DOK-${k}`, originalName: `Brief ${k}.pdf`, storedName: `b${k}`, storedPath: `x/b${k}`, mimeType: "application/pdf", sizeBytes: 9, checksum: `s${k}`, category: "Archiv", documentDate: null, notes: null, addedAt: t });
    i.relations.push({ id: `V-${k}`, fromType: "document", fromId: `DOK-${k}`, toType: "case", toId: fall(k), relationType: "gehört zu", createdAt: t, source: "Probe", notes: null }); }
  await writeIndex(fs.root, i); return { fs, fall, lesen: () => readIndex(fs.root) }; };
const bild = (i) => JSON.stringify([i.records.map((r) => [r.id, r.status, r.data, r.notes]), i.relations.map((r) => r.id).sort(), i.documents]);
await test("Vorgänge: 175 auf einmal erledigt = EIN Schreiben, Dokumente und Verknüpfungen gleich; „Rückgängig“ holt jeden Stand zurück; eine Sicherung davor gilt als enthalten", async () => {
  const { fs, fall, lesen } = await mitVorgaengen(175), vor = await lesen(), ids = Array.from({ length: 175 }, (_, k) => fall(k + 1)); await new Promise((g) => setTimeout(g, 5)); const { n, rueck } = await vorgaengeErledigen(fs.root, ids), nach = await lesen();
  assert.equal(n, 175); assert.equal(nach.revision, vor.revision + 1); assert.ok(nach.records.every((r) => r.status === "erledigt")); assert.deepEqual(nach.relations, vor.relations); assert.deepEqual(nach.documents, vor.documents); assert.ok(aufgehoben(vor, nach), "das Protokoll nennt alle");
  await new Promise((g) => setTimeout(g, 5)); assert.deepEqual(await vorgaengeErledigtZurueck(fs.root, rueck), { n: 175, geaendert: 0 }); const z = await lesen(); assert.equal(bild(z), bild(vor)); assert.equal(z.revision, vor.revision + 2);
  await vorgaengeErledigen(fs.root, ids); await assert.rejects(() => vorgaengeErledigen(fs.root, ids), /nichts mehr offen/);
});
await test("Vorgänge: „Rückgängig“ lässt inzwischen Geändertes stehen (Stand, Titel, Notiz, Verknüpfung) – Gegenprobe ohne Schutz: der neue Stand ist weg", async () => {
  const lauf = async (alt) => { const { fs, fall, lesen } = await mitVorgaengen(5), { rueck } = await vorgaengeErledigen(fs.root, [1, 2, 3, 4].map(fall));
    await vorgangStatusSetzen(fs.root, fall(1), "in_bearbeitung"); await vorgangStatusSetzen(fs.root, fall(2), "offen"); await vorgangStatusSetzen(fs.root, fall(2), "erledigt");
    const i = await lesen(), r = i.records.find((x) => x.id === fall(3)); r.data.title = "Neu benannt"; r.notes = "neu"; r.updatedAt = new Date().toISOString(); await writeIndex(fs.root, i);
    globalThis.__vgRueckAlt = alt; try { const e = await vorgaengeErledigtZurueck(fs.root, rueck), d = await lesen(); return { ...e, stand: d.records.map((x) => x.status).join(), titel: d.records[2].data.title, notiz: d.records[2].notes }; } finally { globalThis.__vgRueckAlt = false; } };
  assert.deepEqual(await lauf(false), { n: 2, geaendert: 2, stand: "in_bearbeitung,erledigt,wartet_auf_antwort,aktiv,aktiv", titel: "Neu benannt", notiz: "neu" });
  assert.notEqual((await lauf(true)).stand, "in_bearbeitung,erledigt,wartet_auf_antwort,aktiv,aktiv");
});
await test("Zusammenführen: alle Dokumente hängen danach am bleibenden; „Rückgängig“ stellt Vorgänge UND Verknüpfungen genau zurück, Neues bleibt – Gegenprobe bis 2.28.168: sie hängen an beiden", async () => {
  const lauf = async (alt) => { const { fs, fall, lesen } = await mitVorgaengen(4), vor = await lesen(), r = await vorgaengeZusammenfuehren(fs.root, fall(1), [fall(2), fall(3)]), nach = await lesen();
    assert.equal(nach.relations.filter((x) => x.toId === fall(1)).length, 3); assert.deepEqual(nach.documents, vor.documents); assert.equal(nach.records.filter((x) => x.status === "archiviert").length, 2);
    nach.relations.push({ ...vor.relations[3], id: "NEU", toId: fall(1) }); await writeIndex(fs.root, nach);
    await new Promise((g) => setTimeout(g, 5)); globalThis.__vgZusammenAlt = alt; try { await papierkorbWiederherstellen(fs.root, r.rueck); } finally { globalThis.__vgZusammenAlt = false; }
    const z = await lesen(), enthalten = aufgehoben(nach, z); assert.ok(z.relations.some((x) => x.id === "NEU")); z.relations = z.relations.filter((x) => x.id !== "NEU"); return { gleich: bild(z) === bild(vor), enthalten, korb: (z.papierkorb || []).length }; };
  assert.deepEqual(await lauf(false), { gleich: true, enthalten: true, korb: 0 }); assert.equal((await lauf(true)).gleich, false);
});
await test("Zusammenführen zweimal hintereinander (2→1, 1→3): in jeder Reihenfolge zurückgeholt ist alles wie vorher", async () => {
  for (const folge of [[0, 1], [1, 0]]) { const { fs, fall, lesen } = await mitVorgaengen(3), vor = bild(await lesen()), r = [(await vorgaengeZusammenfuehren(fs.root, fall(1), [fall(2)])).rueck, (await vorgaengeZusammenfuehren(fs.root, fall(3), [fall(1)])).rueck];
    for (const k of folge) await papierkorbWiederherstellen(fs.root, r[k]); assert.equal(bild(await lesen()), vor, `Reihenfolge ${folge}`); }
});
await test("Wegräumen: die Dokumente bleiben unverändert, auch ihre Mappe; nur die Vorgänge gehen", async () => {
  const { mappenRechnen } = await import("../lib/mappen.ts"), { fs, fall, lesen } = await mitVorgaengen(3), vor = await lesen(); await sammelInPapierkorb(fs.root, "vorgang", [1, 2, 3].map(fall), "Probe"); const nach = await lesen();
  assert.deepEqual(nach.documents, vor.documents); assert.ok(nach.records.every((r) => r.status === "archiviert"));
  const wo = (i) => [...mappenRechnen(i.documents.map((d) => ({ id: d.id, area: d.category, title: d.originalName, date: null, source: d }))).platz].map(([id, p]) => `${id}:${p.mappe}`); assert.deepEqual(wo(nach), wo(vor)); assert.equal(wo(nach).length, 3, "jede Unterlage hat eine Mappe");
});
await test("A6: Größengrenzen stehen an einer Stelle", async () => {
  assert.equal(LIMITS.documentBytes, 20 * 1024 * 1024); assert.equal(LIMITS.mediaVideoBytes, 200 * 1024 * 1024);
});
console.log(`Datensicherheit des Tresors: ${passed} bestanden · ${fails.length} fehlgeschlagen${fails.length ? ` (${fails.join(" | ")})` : ""}`);
process.exit(fails.length ? 1 : 0);
