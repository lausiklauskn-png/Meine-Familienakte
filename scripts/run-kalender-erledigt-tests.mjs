// 2.28.122 Punkt 7 (HS4 nach Klaus' Test: abgehakte Termine kamen beim Holen wieder): Erledigt-Merker. Je Fall die Gegenprobe mit dem
// alten Stand (globalThis.__erledigtMerkerAus) – dort entsteht der Termin wieder offen bzw. geht „erledigt“ verloren.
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
const M = await import("../lib/kalender-erledigt.ts");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const termine = async (h) => (await V.readLocalVaultData(h)).records.filter((r) => r.recordType === "task" || r.recordType === "deadline");
const offene = async (h) => (await termine(h)).filter((r) => !["erledigt", "archiviert", "zurückgestellt"].includes(r.status) && !r.data.geloeschtAm);
/** das Register selbst (readLocalVaultData gibt die Merker nicht heraus) */
async function register(h) {
  const suche = async (d) => { for (const e of d.entries.values()) { if (e.kind === "file" && e.name === "Familienakte_Register.json") return JSON.parse(await (await e.getFile()).text()); if (e.kind === "directory") { const x = await suche(e); if (x) return x; } } return null; };
  return suche(h);
}
const alt = async (fn) => { globalThis.__erledigtMerkerAus = true; try { return await fn(); } finally { delete globalThis.__erledigtMerkerAus; } };
const beginn = new Date(2026, 11, 18, 9, 0).toISOString();
const fremd = (eintragId, titel = "Zahnarzt Dr. Weiß", extra = {}) => ({ eintragId, kalenderId: "cal", titel, beginn, ganztags: false, ...extra });
/** holt Termine wie die App: planen mit der Liste, übernehmen gegen den frischen Stand (mit Merkern) */
async function holen(h, liste, anbieter, optionen = {}) {
  const plan = E.einlesePlan((await V.readLocalVaultData(h)).records, liste, anbieter, { heute: "2026-12-15", ...optionen }); // die Geschichte der Proben spielt vor dem Termin am 18.12.
  const z = await V.kalenderTermineEinlesen(h, plan, anbieter, "Probe");
  return { plan, z };
}
/** Akte mit einem aus Google geholten Termin, der abgehakt und danach (Google hat ihn entfernt) „im Kalender gelöscht“ wurde */
async function abgehakt(name, { archivieren = true } = {}) {
  const h = new MemoryDirectoryHandle(name);
  await holen(h, [fremd("g1")], "google");
  const id = (await termine(h))[0].id;
  await V.updateLocalScheduleStatus(h, id, "erledigt");
  if (archivieren) await holen(h, [{ eintragId: "g1", kalenderId: "cal", titel: "", beginn: "", ganztags: false, geloescht: true }], "google");
  return { h, id };
}

// 1. Anderer Anbieter: derselbe Termin kommt über Microsoft (eigene Kennung) – nie wieder offen
{
  const { h, id } = await abgehakt("E1");
  const r = await holen(h, [fremd("m-77")], "microsoft");
  assert.equal(r.plan[0].art, "erledigt"); assert.equal(r.z.erledigt, 1); assert.equal(r.z.angelegt, 0);
  assert.equal((await offene(h)).length, 0); assert.equal((await termine(h)).find((x) => x.id === id).status, "erledigt", "„im Kalender gelöscht“ ändert erledigt nicht mehr in archiviert");
  const g = await abgehakt("E1alt").then(async ({ h: h2 }) => alt(async () => { await holen(h2, [{ eintragId: "g1", kalenderId: "cal", titel: "", beginn: "", ganztags: false, geloescht: true }], "google"); return holen(h2, [fremd("m-77")], "microsoft").then(async (x) => ({ x, offen: (await offene(h2)).length })); }));
  assert.equal(g.offen, 1, "Gegenprobe alter Stand: kommt offen zurück");
  gruen("Abgehakt (Google), dort entfernt, kommt über Microsoft → „schon erledigt“, nichts angelegt, bleibt erledigt – Gegenprobe alter Stand: 1 offener Termin entsteht neu");
}
// 2. Geänderte Kennung beim selben Anbieter (z. B. Serie neu angelegt): nie wieder offen
{
  const { h } = await abgehakt("E2");
  const r = await holen(h, [fremd("g1-neu-2026")], "google");
  assert.equal(r.plan[0].art, "erledigt"); assert.equal((await offene(h)).length, 0);
  const g = await alt(async () => { const { h: h2 } = await abgehakt("E2alt"); await holen(h2, [fremd("g1-neu-2026")], "google"); return (await offene(h2)).length; });
  assert.equal(g, 1);
  gruen("Geänderte Kennung bei Google → „schon erledigt“ – Gegenprobe alter Stand: 1 offen");
}
// 3. Geänderter Titel, Datensatz nicht mehr da (nur der Merker im Register blieb): über die Kennung erkannt; „Jetzt holen“ holt Gelöschtes zurück
{
  const merker = [{ k: ["google:g1"], s: D.terminSchluessel("Zahnarzt Dr. Weiß", "2026-12-18", "09:00"), id: "DEADLINE-000009", am: "2026-12-01T10:00:00Z" }];
  const felder = E.felderAus(fremd("g1", "Zahnarzt Dr. Weiß – verschoben?"));
  assert.deepEqual(M.erledigtTreffer([], merker, "google", fremd("g1"), felder), { recordId: null });
  assert.equal(M.erledigtTreffer([], merker, "google", fremd("g9"), E.felderAus(fremd("g9", "Friseur"))), undefined, "anderer Termin: kein Treffer");
  assert.equal(await alt(() => M.erledigtTreffer([], merker, "google", fremd("g1"), felder)), undefined, "Gegenprobe alter Stand");
  // mit echtem Register: gelöscht (Papierkorb) → der automatische Lauf legt nicht an, „Jetzt holen“ nach dem Neuverbinden schon (Klaus 04.12.2026)
  const { h, id } = await abgehakt("E3", { archivieren: false });
  await V.deleteLocalScheduleRecord(h, id);
  const r1 = await holen(h, [fremd("g1-x", "Zahnarzt Dr. Weiß")], "google");
  assert.equal(r1.z.angelegt, 0, JSON.stringify(r1.z));
  const r2 = await holen(h, [fremd("g1-x", "Zahnarzt Dr. Weiß")], "google", { geloeschteNeu: true });
  assert.equal(r2.z.angelegt, 1, "„Jetzt holen“ holt Gelöschtes weiter zurück");
  gruen("Nur noch der Merker (Datensatz weg), Titel bei Google geändert → über die Kennung erkannt (Gegenprobe alter Stand: kein Treffer); gelöscht: automatischer Lauf legt nicht an, „Jetzt holen“ schon");
}
// 4. Doppelte zusammenführen: offen (älter, bleibt) + erledigt → der behaltene ist erledigt
{
  const h = new MemoryDirectoryHandle("E4");
  await V.createLocalScheduleBundle(h, { recordType: "task", title: "Elternabend", dueAt: "2026-12-10", dueTime: "19:00", references: [] }); await new Promise((r) => setTimeout(r, 5));
  await V.createLocalScheduleBundle(h, { recordType: "task", title: "elternabend", dueAt: "2026-12-10", dueTime: "19:00", references: [] });
  const [a, b] = D.doppelteTermine((await termine(h)).filter(D.lebenderTermin))[0].ids;
  await V.updateLocalScheduleStatus(h, b, "erledigt");
  await V.kalenderDoppelteZusammenfuehren(h, [{ behalten: a, weg: [b] }]);
  assert.equal((await termine(h)).find((x) => x.id === a).status, "erledigt"); assert.equal((await offene(h)).length, 0);
  const g = await alt(async () => { const h2 = new MemoryDirectoryHandle("E4alt");
    await V.createLocalScheduleBundle(h2, { recordType: "task", title: "Elternabend", dueAt: "2026-12-10", dueTime: "19:00", references: [] }); await new Promise((r) => setTimeout(r, 5));
    await V.createLocalScheduleBundle(h2, { recordType: "task", title: "elternabend", dueAt: "2026-12-10", dueTime: "19:00", references: [] });
    const [a2, b2] = D.doppelteTermine((await termine(h2)).filter(D.lebenderTermin))[0].ids; await V.updateLocalScheduleStatus(h2, b2, "erledigt");
    await V.kalenderDoppelteZusammenfuehren(h2, [{ behalten: a2, weg: [b2] }]); return (await offene(h2)).length; });
  assert.equal(g, 1);
  gruen("Doppelte offen + erledigt zusammengeführt → der behaltene ist erledigt – Gegenprobe alter Stand: offen, „erledigt“ lag im Papierkorb");
}
// 5. Backup: hier offen, in der Sicherung erledigt (andere Kennung) → erledigt; hier erledigt+archiviert, Sicherung offen → nicht wieder offen
async function backupFall(aus) {
  const run = async () => {
    const quelle = new MemoryDirectoryHandle("Q"), ziel = new MemoryDirectoryHandle("Z"), hier = new MemoryDirectoryHandle("H");
    await V.createLocalScheduleBundle(quelle, { recordType: "task", title: "Kita-Fest", dueAt: "2026-12-12", dueTime: "15:00", references: [] });
    await V.createLocalScheduleBundle(quelle, { recordType: "task", title: "Steuer", dueAt: "2026-12-20", dueTime: "10:00", references: [] });
    const qs = await termine(quelle); await V.updateLocalScheduleStatus(quelle, qs.find((x) => x.data.title === "Kita-Fest").id, "erledigt");
    const b = await V.writeFullFamilyBackup({ source: quelle, destination: ziel, appVersion: "x", createdAt: new Date().toISOString() });
    // hier: dieselben Termine mit eigenen Kennungen – Kita-Fest offen, Steuer erledigt und archiviert („im Kalender gelöscht“)
    await V.createLocalScheduleBundle(hier, { recordType: "deadline", title: "Kita-Fest", dueAt: "2026-12-12", dueTime: "15:00", references: [] });
    await V.createLocalScheduleBundle(hier, { recordType: "deadline", title: "Steuer", dueAt: "2026-12-20", dueTime: "10:00", references: [] });
    const st = (await termine(hier)).find((x) => x.data.title === "Steuer"); await V.updateLocalScheduleStatus(hier, st.id, "archiviert");
    await V.sicherungEinlesen(await ziel.getDirectoryHandle(b.folderName), hier);
    const t = await termine(hier);
    return { kita: t.filter((x) => x.data.title === "Kita-Fest").map((x) => x.status), offenSteuer: (await offene(hier)).filter((x) => x.data.title === "Steuer").length };
  };
  return aus ? alt(run) : run();
}
{
  const neu = await backupFall(false), vorher = await backupFall(true);
  assert.deepEqual(neu.kita, ["erledigt"], JSON.stringify(neu)); assert.equal(neu.offenSteuer, 0, JSON.stringify(neu));
  assert.ok(vorher.kita.includes("offen") && vorher.offenSteuer === 1, `Gegenprobe: ${JSON.stringify(vorher)}`);
  gruen(`Backup einlesen: hier offen + Sicherung erledigt → erledigt (ein Termin); hier archiviert + Sicherung offen → nicht wieder offen – Gegenprobe alter Stand: ${JSON.stringify(vorher)}`);
}
// 6. Merker-Pflege: Wieder öffnen nimmt den Merker weg (Holen legt dann nicht „erledigt“ ab), Merker eines verschwundenen Datensatzes bleibt
{
  const { h, id } = await abgehakt("E6", { archivieren: false });
  let m = (await register(h)).kalenderErledigt || [];
  assert.ok(m.some((x) => x.id === id && x.k.includes("google:g1")), JSON.stringify(m));
  await V.updateLocalScheduleStatus(h, id, "offen");
  m = (await register(h)).kalenderErledigt || [];
  assert.ok(!m.some((x) => x.id === id), "wieder geöffnet → kein Merker");
  const r = await holen(h, [fremd("m-1")], "microsoft");
  assert.notEqual(r.plan[0].art, "erledigt");
  const gepflegt = M.merkerPflegen([{ k: ["google:weg"], s: null, id: "DEAD-9", am: "2026-01-01" }], []);
  assert.equal(gepflegt.length, 1);
  gruen("Merker: beim Abhaken gesetzt (mit Kennung google:g1), „Wieder öffnen“ nimmt ihn weg, Merker eines verschwundenen Datensatzes bleibt");
}
// 7. Normale Termine: Neues kommt weiter herein (keine Überreaktion)
{
  const { h } = await abgehakt("E7");
  const r = await holen(h, [fremd("g2", "Friseur")], "google");
  assert.equal(r.z.angelegt, 1); assert.equal(r.z.erledigt, 0);
  gruen("Gegenprobe Überreaktion: ein anderer Termin (Friseur) kommt neu herein");
}
console.log(`\nKalender Erledigt-Merker: ${n} Proben grün.`);
