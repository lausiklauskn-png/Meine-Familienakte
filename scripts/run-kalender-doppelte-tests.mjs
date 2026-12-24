// Klaus 03.12.2026: doppelte Termine, Farben in der Sicherung, Einlesen ohne Doppelte. Gegenprobe von Hand: termineEntdoppeln in lib/abgleich.ts aus → Proben 5 und 6 rot.
const assert = (await import("node:assert/strict")).default;
const notFound = (name) => new DOMException(`Nicht gefunden: ${name}`, "NotFoundError");
class MemoryFileHandle {
  kind = "file";
  data = new Uint8Array();
  constructor(name) { this.name = name; }
  async getFile() { return new File([this.data], this.name, { type: this.name.endsWith(".json") ? "application/json" : "application/octet-stream" }); }
  async createWritable() {
    return {
      write: async (value) => {
        const blob = typeof value === "string" ? new Blob([value]) : value instanceof Blob ? value : new Blob([value]);
        this.data = new Uint8Array(await blob.arrayBuffer());
      },
      close: async () => {},
    };
  }
}
class MemoryDirectoryHandle {
  kind = "directory";
  entries = new Map();
  constructor(name) { this.name = name; }
  async queryPermission() { return "granted"; }
  async requestPermission() { return "granted"; }
  async isSameEntry(other) { return this === other; }
  async getDirectoryHandle(name, options = {}) {
    const existing = this.entries.get(name);
    if (existing?.kind === "directory") return existing;
    if (existing || !options.create) throw notFound(name);
    const directory = new MemoryDirectoryHandle(name);
    this.entries.set(name, directory);
    return directory;
  }
  async getFileHandle(name, options = {}) {
    const existing = this.entries.get(name);
    if (existing?.kind === "file") return existing;
    if (existing || !options.create) throw notFound(name);
    const file = new MemoryFileHandle(name);
    this.entries.set(name, file);
    return file;
  }
  async removeEntry(name, options = {}) {
    const existing = this.entries.get(name);
    if (!existing) throw notFound(name);
    if (existing.kind === "directory" && existing.entries.size && !options.recursive) throw new DOMException("Ordner nicht leer", "InvalidModificationError");
    this.entries.delete(name);
  }
  async *values() { yield* this.entries.values(); }
}
const V = await import("../app/local-vault.ts");
const D = await import("../lib/kalender-doppelte.ts");
const E = await import("../lib/kalender-einlesen.ts");
const A = await import("../lib/abgleich.ts");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const lebend = async (h) => (await V.readLocalVaultData(h)).records.filter((r) => (r.recordType === "task" || r.recordType === "deadline") && r.status !== "archiviert");
const anlegen = (h, title, farbe = null, zeit = "09:00", extra = {}) => V.createLocalScheduleBundle(h, { recordType: "task", title, dueAt: "2026-12-10", dueTime: zeit, farbe, references: [], ...extra });

// 1. Erkennen: gleicher Titel (Groß/klein, Leerzeichen), Tag, Uhrzeit; andere Uhrzeit nicht.
{
  const h = new MemoryDirectoryHandle("T1");
  await anlegen(h, "Zahnarzt Dr. Weiß", "gruen"); await new Promise((r) => setTimeout(r, 5));
  await anlegen(h, "  zahnarzt dr. weiß ", null, "09:00", { notes: "Karte mitnehmen" }); await anlegen(h, "Zahnarzt Dr. Weiß", null, "10:00");
  const g = D.doppelteTermine(await lebend(h));
  assert.equal(g.length, 1); assert.equal(g[0].ids.length, 2);
  assert.equal(D.doppelteTermine(await lebend(h), [g[0].schluessel]).length, 0, "„Beide behalten“ gemerkt → kommt nicht wieder");
  gruen("Doppelte erkannt (Titel ohne Groß/Leerzeichen, Tag, Uhrzeit); andere Uhrzeit bleibt; „Beide behalten“ kommt nicht wieder");
  // 2. Zusammenführen: älterer bleibt, bekommt Notiz; der andere im Papierkorb, wiederherstellbar.
  const [alt, jung] = g[0].ids;
  const r = await V.kalenderDoppelteZusammenfuehren(h, [{ behalten: alt, weg: [jung] }]);
  assert.equal(r.zusammen, 1);
  const nach = await lebend(h);
  assert.ok(nach.some((x) => x.id === alt) && !nach.some((x) => x.id === jung));
  assert.equal(nach.find((x) => x.id === alt).notes, "Karte mitnehmen"); assert.equal(nach.find((x) => x.id === alt).data.farbe, "gruen");
  const korb = await V.papierkorbLesen(h); assert.ok(korb.some((k) => k.recordIds.includes(jung)));
  await V.papierkorbWiederherstellen(h, korb.find((k) => k.recordIds.includes(jung)).id);
  assert.ok((await lebend(h)).some((x) => x.id === jung));
  gruen("Zusammenführen: der ältere bleibt mit Farbe und bekommt die Notiz; der andere liegt im Papierkorb und lässt sich wiederherstellen");
}

// 3. Einlesen aus dem Kalender: schon vorhandener Termin wird nicht neu angelegt; im selben Lauf doppelt nur einmal.
{
  const hier = [{ id: "TASK-000001", recordType: "task", createdAt: "2026-11-01T08:00:00Z", updatedAt: "x", status: "offen", source: null, notes: null, data: { title: "Elternabend", dueAt: "2026-11-25", dueTime: "19:00" } }];
  const beginn = new Date(2026, 10, 25, 19, 0).toISOString();
  const plan = E.einlesePlan(hier, [{ eintragId: "g1", kalenderId: "primary", titel: "Elternabend", beginn, ganztags: false }, { eintragId: "g2", kalenderId: "arbeit", titel: "Sport", beginn, ganztags: false }, { eintragId: "g3", kalenderId: "x", titel: "sport", beginn, ganztags: false }], "google", { heute: "2026-11-15" });
  const arten = plan.map((s) => s.art);
  assert.deepEqual(arten, ["doppelt", "anlegen", "doppelt"], JSON.stringify(arten));
  gruen("Einlesen: vorhandener Termin → nicht neu angelegt, im selben Lauf doppelter nur einmal");
}

// 4. Farben in der Sicherung: Backup → leere Akte und → volle Akte, Farben wie vorher.
{
  const src = new MemoryDirectoryHandle("Q"), ziel = new MemoryDirectoryHandle("Z");
  await anlegen(src, "Zahnarzt", "gruen"); await anlegen(src, "Kita", "blau"); await anlegen(src, "Steuer", "rot");
  const b = await V.writeFullFamilyBackup({ source: src, destination: ziel, appVersion: "x", createdAt: new Date().toISOString() });
  const leer = new MemoryDirectoryHandle("L"); await V.sicherungEinlesen(await ziel.getDirectoryHandle(b.folderName), leer);
  const farben = (await lebend(leer)).map((r) => r.data.farbe).sort();
  assert.deepEqual(farben, ["blau", "gruen", "rot"]);
  gruen("Farben: Backup → leere Akte einlesen → alle Farben wie vorher (nicht alle rot)");
  // 5. Anderes Gerät mit demselben Termin (ohne Farbe): nichts doppelt, Farbe ergänzt.
  const b2 = new MemoryDirectoryHandle("B"); await anlegen(b2, "Zahnarzt"); await anlegen(b2, "Einkauf");
  await V.sicherungEinlesen(await ziel.getDirectoryHandle(b.folderName), b2);
  const t = await lebend(b2);
  assert.equal(t.filter((r) => r.data.title === "Zahnarzt").length, 1, `Zahnarzt doppelt: ${t.map((r) => r.data.title).join(", ")}`);
  assert.equal(t.find((r) => r.data.title === "Zahnarzt").data.farbe, "gruen");
  assert.equal(t.length, 4);
  gruen("Backup aus anderer Akte: derselbe Termin kommt nicht doppelt dazu, die Farbe wird ergänzt, Neues kommt dazu");
  // 6. Abgleich-Rechnung direkt: dieselbe Regel für Festplatte und Paket.
  const plan = A.abgleichPlanen({ documents: [], records: [{ id: "TASK-000001", recordType: "task", createdAt: "a", status: "offen", data: { title: "X", dueAt: "2026-12-01" } }], relations: [], memoryDrafts: [], linkDecisions: [] },
    { documents: [], records: [{ id: "TASK-000009", recordType: "task", createdAt: "b", status: "offen", data: { title: "x", dueAt: "2026-12-01", farbe: "mint" } }], relations: [{ id: "r", fromId: "PER-1", toId: "TASK-000009", relationType: "betrifft" }], memoryDrafts: [], linkDecisions: [] });
  const { akte } = A.abgleichAnwenden(plan, {});
  assert.equal(akte.records.length, 1); assert.equal(akte.records[0].data.farbe, "mint"); assert.equal(akte.relations[0].toId, "TASK-000001");
  gruen("Abgleich (Sicherung, Festplatte, Paket): Verknüpfung wandert zum vorhandenen Termin, Farbe ergänzt");
}
// 7. Bug Klaus 04.12.2026: alles gelöscht, Kalender neu verbunden, „Jetzt holen“ – nichts kam, weil die gelöschten Termine (Papierkorb) ihre Herkunft behielten.
{
  const h = new MemoryDirectoryHandle("B7");
  const beginn = new Date(2026, 11, 7, 9, 0).toISOString();
  const t = { eintragId: "dev-1", kalenderId: "cal", titel: "Zahnarzt", beginn, ganztags: false };
  const plan1 = E.einlesePlan((await V.readLocalVaultData(h)).records, [t], "geraet", { heute: "2026-11-01" });
  await V.kalenderTermineEinlesen(h, plan1, "geraet", "My calendar");
  const id = (await lebend(h))[0].id;
  await V.deleteLocalScheduleRecord(h, id);
  assert.equal((await lebend(h)).length, 0);
  const alle = (await V.readLocalVaultData(h)).records;
  assert.equal(E.einlesePlan(alle, [t], "geraet", { heute: "2026-11-01" })[0].art, "gleich", "automatischer Lauf holt Gelöschtes nicht zurück");
  const plan2 = E.einlesePlan(alle, [t], "geraet", { geloeschteNeu: true, heute: "2026-11-01" });
  assert.equal(plan2[0].art, "anlegen", `„Jetzt holen“: ${plan2[0].art}`);
  await V.kalenderTermineEinlesen(h, plan2, "geraet", "My calendar");
  const nach = await V.readLocalVaultData(h);
  assert.equal((await lebend(h)).length, 1);
  const alt = nach.records.find((r) => r.id === id);
  assert.ok(!alt.data.kalenderQuelle && !(alt.data.kalender || []).some((k) => k.eintragId === "dev-1"), "gelöschter Termin hält den Kalendereintrag nicht mehr");
  assert.equal(E.einlesePlan(nach.records, [t], "geraet", { heute: "2026-11-01" })[0].art, "gleich", "danach erkennt der automatische Lauf den neuen Termin");
  gruen("Gelöscht, Kalender neu verbunden: „Jetzt holen“ holt den Termin zurück, der automatische Lauf nicht; der gelöschte gibt den Kalendereintrag frei");
}
console.log(`\nDoppelte Termine und Farben: ${n} Proben grün.`);
