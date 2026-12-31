// Aktenregister + echter Speichercode, gestellte native Brücke. Kryptografie separat in den JVM-Proben.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const merk = new Map();
globalThis.localStorage = { getItem: (k) => merk.get(k) ?? null, setItem: (k, v) => merk.set(k, String(v)), removeItem: (k) => merk.delete(k) };
Object.defineProperty(globalThis, "navigator", { value: { storage: {} }, configurable: true });
globalThis.window = globalThis; globalThis.indexedDB = {};
globalThis.FileReader = class {
  readAsDataURL(blob) { blob.arrayBuffer().then((bytes) => { this.result = `data:application/octet-stream;base64,${Buffer.from(bytes).toString("base64")}`; this.onload?.(); }).catch(() => this.onerror?.()); }
};
class Datei {
  constructor(name, dir) { this.kind = "file"; this.name = name; this.dir = dir; this.bytes = new Uint8Array(); }
  async getFile() { return new File([this.bytes], this.name); }
  async createWritable() {
    if (this.dir.fs.fail.delete(this.name) || (this.dir.fs.registerVoll && /Register/.test(this.name))) throw new DOMException("Probe: Speicher voll", "QuotaExceededError");
    const parts = [];
    return { write: async (v) => parts.push(typeof v === "string" ? Buffer.from(v) : v instanceof Blob ? new Uint8Array(await v.arrayBuffer()) : v),
      close: async () => { this.bytes = Buffer.concat(parts.map((p) => Buffer.from(p))); } };
  }
}
class Ordner {
  constructor(name, fs) { this.kind = "directory"; this.name = name; this.fs = fs; this.inhalt = new Map(); }
  async getDirectoryHandle(name, o = {}) { let e = this.inhalt.get(name); if (!e && o.create) { e = new Ordner(name, this.fs); this.inhalt.set(name, e); } if (!e) throw new DOMException("fehlt", "NotFoundError"); assert.equal(e.kind, "directory"); return e; }
  async getFileHandle(name, o = {}) { let e = this.inhalt.get(name); if (!e && o.create) { e = new Datei(name, this); this.inhalt.set(name, e); } if (!e) throw new DOMException("fehlt", "NotFoundError"); assert.equal(e.kind, "file"); return e; }
  async removeEntry(name) { if (!this.inhalt.delete(name)) throw new DOMException("fehlt", "NotFoundError"); }
  async *values() { yield* this.inhalt.values(); }
  find(path) { return path.split("/").reduce((d, part) => d?.inhalt?.get(part) ?? null, this); }
}
function fs(name = "Erfundene Akte") { const f = { fail: new Set() }; f.root = new Ordner(name, f); return f; }
const summe = (b) => createHash("sha256").update(b).digest("hex");
const nativ = { status: "offen", id: "tresor-a", auszuege: [], dateien: new Map(), aufrufe: 0, falsch: false, kaputt: false };
function offen(vaultId) { if (nativ.status !== "offen" || vaultId !== nativ.id) throw new Error("FA_TRESOR_GESPERRT_ODER_FREMD"); }
globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => "windows", Plugins: { FamilienakteTresor: {
  zustand: async () => ({ status: nativ.status, id: nativ.id }),
  speichern: async (a) => {
    offen(a.vaultId); nativ.aufrufe++; nativ.auszuege.push(a.auszug ?? null);
    const bytes = Buffer.from(a.data, "base64"), sha256 = summe(bytes);
    const entryId = `e-${summe(Buffer.from(JSON.stringify([a.documentId, a.name, a.mime, a.date, sha256]))).slice(0, 36)}`;
    nativ.dateien.set(`${a.vaultId}/${entryId}`, bytes);
    return { vaultId: nativ.falsch ? "fremd" : a.vaultId, entryId, sha256, size: bytes.length };
  },
  lesen: async (a) => { offen(a.vaultId); const bytes = nativ.dateien.get(`${a.vaultId}/${a.entryId}`); if (!bytes) throw new Error("fehlt"); return { data: (nativ.kaputt ? Buffer.from(bytes).fill(0) : bytes).toString("base64") }; },
} } };
const vault = await import("../app/local-vault.ts");
const { readIndex, writeIndex } = vault.vaultInternalsForTests;
const eingabe = { category: "Archiv", documentDate: "2026-11-01", notes: null };
const datei = () => new File(["Erfundener Pro-Brief 123"], "Erfundener-Pro-Brief.txt", { type: "text/plain", lastModified: 1 });
async function vorbereitet() { const f = fs(); await writeIndex(f.root, await readIndex(f.root)); await vault.setProDocumentVault(f.root, "tresor-a"); return f; }
let gruen = 0, rot = 0;
async function probe(name, fn) {
  nativ.id = "tresor-a"; nativ.status = "offen"; nativ.dateien.clear(); nativ.auszuege = []; nativ.aufrufe = 0; nativ.falsch = false; nativ.kaputt = false;
  try { await fn(); console.log(`🟢 ${name}`); gruen++; } catch (e) { console.log(`🔴 ${name}: ${e.stack}`); rot++; }
}
await probe("Pro-Ablage: freiwillig je Arbeitsstand, vorhandene Dateien bleiben", async () => {
  const f = fs(), anderer = fs("Andere Akte");
  const alt = await vault.saveLocalDocument(f.root, new File(["Alt"], "Alt.txt"), eingabe);
  await vault.setProDocumentVault(f.root, "tresor-a");
  const neu = await vault.saveLocalDocument(f.root, datei(), eingabe);
  assert.ok(neu.storedPath.startsWith("pro-tresor://tresor-a/"));
  assert.equal(await (await vault.readLocalDocumentFile(f.root, neu.id)).text(), await datei().text());
  assert.ok(f.root.find(alt.storedPath), "altes Original bleibt");
  assert.equal([...f.root.find("Me_Myself_and_I_Familienakte/01_Dokumente/Archiv").inhalt.keys()].filter((n) => n.includes("Pro-Brief")).length, 0, "keine interne Zweitkopie");
  const separat = await vault.saveLocalDocument(anderer.root, datei(), eingabe);
  assert.ok(!separat.storedPath.startsWith("pro-tresor:"), "anderer Arbeitsstand bleibt unabhängig");
});
await probe("Pro-Ablage: gesperrt, entfernt oder anderer Tresor erzeugt keinen Ersatz", async () => {
  for (const status of ["gesperrt", "nicht_erreichbar", "offen"]) {
    const f = await vorbereitet(); nativ.status = status; if (status === "offen") nativ.id = "tresor-b";
    await assert.rejects(() => vault.saveLocalDocument(f.root, datei(), eingabe), /zu diesem Akten-Arbeitsstand/);
    assert.equal((await readIndex(f.root)).documents.length, 0);
    assert.equal(nativ.aufrufe, 0); assert.equal(f.root.find("Me_Myself_and_I_Familienakte/01_Dokumente"), null);
    nativ.id = "tresor-a"; nativ.status = "offen";
  }
});
await probe("Pro-Ablage: falsche Bestätigung und veränderte Bytes werden abgewiesen", async () => {
  const f = await vorbereitet(); nativ.falsch = true;
  await assert.rejects(() => vault.saveLocalDocument(f.root, datei(), eingabe), /nicht passend bestätigt/);
  assert.equal((await readIndex(f.root)).documents.length, 0);
  nativ.falsch = false; const saved = await vault.saveLocalDocument(f.root, datei(), eingabe);
  nativ.kaputt = true;
  await assert.rejects(() => vault.readLocalDocumentFile(f.root, saved.id), /stimmt nicht/);
});
await probe("Pro-Ablage: Registerabbruch behält Quelle und native Fassung, Wiederholung ohne Duplikat", async () => {
  const f = await vorbereitet(), quelle = datei(); f.fail.add("Familienakte_Register.json");
  await assert.rejects(() => vault.saveLocalDocument(f.root, quelle, eingabe));
  assert.equal((await readIndex(f.root)).documents.length, 0);
  assert.equal(nativ.dateien.size, 1); assert.equal(await quelle.text(), "Erfundener Pro-Brief 123");
  const saved = await vault.saveLocalDocument(f.root, quelle, eingabe);
  assert.equal(nativ.dateien.size, 1); assert.equal((await readIndex(f.root)).documents.length, 1);
  assert.equal(await (await vault.readLocalDocumentFile(f.root, saved.id)).text(), await quelle.text());
});
await probe("Pro-Ablage: Backup mit Scan-Originalen ist ohne Pro-Anschluss wiederherstellbar", async () => {
  const f = await vorbereitet(), ziel = fs("Sicherungen"), restore = fs("Leerer Test");
  const saved = await vault.saveLocalDocument(f.root, datei(), { ...eingabe, scanOriginals: [new File(["Erfundenes Bild"], "Seite.png", { type: "image/png" })] });
  const backup = await vault.writeFullFamilyBackup({ source: f.root, destination: ziel.root, appVersion: "2.28.14" });
  assert.equal(backup.manifest.files.length, 2, "Dokument und Scan-Original gesichert");
  assert.equal(await vault.readProDocumentVault(f.root), "tresor-a", "Quelle bleibt gebunden");
  nativ.status = "gesperrt"; nativ.dateien.clear();
  await vault.restoreFullFamilyBackup({ backup: await ziel.root.getDirectoryHandle(backup.folderName), emptyTarget: restore.root });
  const docs = (await readIndex(restore.root)).documents;
  assert.equal(await vault.readProDocumentVault(restore.root), null, "Sicherung braucht keinen fremden Anschluss");
  assert.ok(!docs[0].storedPath.startsWith("pro-tresor:"));
  assert.equal(await (await vault.readLocalDocumentFile(restore.root, saved.id)).text(), await datei().text());
  assert.ok(restore.root.find(docs[0].scanOriginalsPath), "Scan-Original wiederhergestellt");
});
await probe("Backup meldet Fortschritt (Plan 02.12.2026 P1): Schlüssel, jede Datei n von gesamt, Register", async () => {
  const f = await vorbereitet(), ziel = fs("Fortschritts-Sicherung");
  await vault.saveLocalDocument(f.root, datei(), { ...eingabe, scanOriginals: [new File(["Erfundenes Bild"], "Seite.png", { type: "image/png" })] });
  const stand = [];
  const backup = await vault.writeFullFamilyBackup({ source: f.root, destination: ziel.root, appVersion: "2.28.94", passwort: "erfundenes-Passwort-12", fortschritt: (x) => stand.push({ ...x }) });
  assert.equal(stand[0].phase, "schluessel", "zuerst der Schlüssel");
  const d = stand.filter((x) => x.phase === "dateien" && x.n > 0);
  assert.equal(d.length, backup.manifest.files.length, "jede gesicherte Datei gemeldet");
  assert.deepEqual(d.map((x) => x.n), d.map((_, i) => i + 1), "fortlaufend gezählt");
  assert.ok(d.every((x) => x.gesamt >= x.n && x.gesamt === d.at(-1).gesamt), "gesamt bleibt fest und ist nie kleiner als n");
  assert.equal(stand.at(-1).phase, "register", "zuletzt das Register");
  const still = await vault.writeFullFamilyBackup({ source: f.root, destination: fs("Ohne-Fortschritt").root, appVersion: "2.28.94", fortschritt: () => { throw new Error("Anzeige kaputt"); } });
  assert.equal(still.manifest.files.length, backup.manifest.files.length, "eine kaputte Anzeige stört die Sicherung nicht");
});
await probe("Pro-Ablage: Entfernen löscht nur Aktenverweis, keine kanonischen Originale", async () => {
  const f = await vorbereitet(); const saved = await vault.saveLocalDocument(f.root, datei(), eingabe);
  const r = await vault.removeVaultEntries(f.root, new Set([saved.id]));
  assert.equal(r.retainedProOriginals, 1); assert.equal(r.removedFiles, 0); assert.equal(nativ.dateien.size, 1);
});
await probe("Pro-Einzug: ausgewählte Datei, Registerabbruch, Wiederaufnahme und ursprünglicher Bestand", async () => {
  const f = fs(); const alt = await vault.saveLocalDocument(f.root, datei(), eingabe);
  const ursprung = alt.storedPath;
  f.fail.add("Familienakte_Register.json");
  await assert.rejects(() => vault.copyLocalDocumentToPro(f.root, alt.id, "tresor-a"));
  assert.equal((await readIndex(f.root)).documents[0].storedPath, ursprung);
  assert.ok(f.root.find(ursprung)); assert.equal(nativ.dateien.size, 1);
  const neu = await vault.copyLocalDocumentToPro(f.root, alt.id, "tresor-a");
  assert.match(neu.storedPath, /^pro-tresor:/); assert.ok(f.root.find(ursprung)); assert.equal(nativ.dateien.size, 1);
  assert.equal(await (await vault.readLocalDocumentFile(f.root, neu.id)).text(), await datei().text());
  assert.ok(neu.storageLocations.some((l) => l.path === ursprung), "Rückverweis zur alten Quelle bleibt");
});
await probe("Pro-Sicherung: bewusst gewählte getrennte Ablage und keine Scheinsicherung im selben Tresor", async () => {
  const f = await vorbereitet(), ziel = fs("Getrennte Sicherung");
  const saved = await vault.saveLocalDocument(f.root, datei(), eingabe);
  const r = await vault.copyMissingDocuments(f.root, ziel.root);
  assert.equal(r.copiedDocuments, 1);
  nativ.status = "gesperrt";
  assert.equal(await (await vault.readLocalDocumentFile(ziel.root, saved.id)).text(), await datei().text());
  nativ.status = "offen";
  const schein = fs("Zweite Aktenansicht");
  await vault.setProDocumentVault(schein.root, "tresor-a");
  await vault.setProDocumentVault(f.root, null); // vorhandenes Original liegt trotzdem noch im Tresor A
  await assert.rejects(() => vault.compareVaults(f.root, schein.root), /denselben Pro-Tresor/);
  assert.equal((await readIndex(schein.root)).documents.length, 0);
});
await probe("Pro-Prüfung: Verweis und Aktenregister müssen denselben Inhalt beschreiben", async () => {
  const f = await vorbereitet(); const saved = await vault.saveLocalDocument(f.root, datei(), eingabe);
  let index = await readIndex(f.root); index.documents[0].checksum = "0".repeat(64); await writeIndex(f.root, index);
  await assert.rejects(() => vault.readLocalDocumentFile(f.root, saved.id), /nicht dieselbe Originaldatei/);
  index = await readIndex(f.root); index.documents[0].checksum = saved.checksum; index.documents[0].sizeBytes++; await writeIndex(f.root, index);
  { const b = await vault.writeFullFamilyBackup({ source: f.root, destination: fs("Sicherung").root, appVersion: "2.28.160" }); assert.deepEqual(b.fehlen.map((x) => x.id), [saved.id], "passt der Verweis nicht zum Verzeichnis, gilt die Datei als fehlend, nie als gesichert"); }
  assert.equal(nativ.dateien.size, 1, "beschädigte Metadaten verändern keine Originale");
});
await probe("Pro-Herkunft: Register und Backup erhalten Bezug; falsche Originalbytes werden vor Ablage abgelehnt", async () => {
  const f = await vorbereitet(), file = datei(), ziel = fs("Herkunfts-Sicherung"), restore = fs("Herkunfts-Wiederherstellung");
  const m = { vertrag: "familienakte-uebergabe/1", id: "transfer-17", quelle: "private-brain", ziel: "familienakte", dokumentId: "doc-17", name: file.name, mime: file.type, groesse: file.size, sha256: summe(Buffer.from(await file.arrayBuffer())), bezug: "vorher-9" };
  await assert.rejects(() => vault.saveLocalDocument(f.root, file, { ...eingabe, proUebergabe: { ...m, sha256: "0".repeat(64) } }), /Herkunft passt nicht/);
  assert.equal(nativ.aufrufe, 0); assert.equal((await readIndex(f.root)).documents.length, 0);
  await vault.saveLocalDocument(f.root, file, { ...eingabe, proUebergabe: m });
  const backup = await vault.writeFullFamilyBackup({ source: f.root, destination: ziel.root, appVersion: "2.28.14" });
  await vault.restoreFullFamilyBackup({ backup: await ziel.root.getDirectoryHandle(backup.folderName), emptyTarget: restore.root });
  assert.deepEqual((await readIndex(restore.root)).documents[0].proUebergabe, m);
  const neu = await vault.saveLocalDocument(f.root, new File(["Bearbeitete Fassung"], "Bearbeitet.txt"), { ...eingabe, proBezug: m.id });
  assert.equal(neu.proBezug, m.id); assert.equal(neu.proUebergabe, undefined);
});
// ---- Abgleich des Tresors selbst (Tresor & Backup „Jetzt Abgleich durchführen“, 2026-11-03) ----
await probe("Tresor-Abgleich: Tresor prüft sich selbst – vorhanden, verändert, fehlend, nichts geschrieben", async () => {
  const f = fs("Browser-Tresor");
  const a = await vault.saveLocalDocument(f.root, new File(["Erfundener Brief A"], "Brief-A.txt"), eingabe);
  const b = await vault.saveLocalDocument(f.root, new File(["Erfundener Brief B"], "Brief-B.txt"), eingabe);
  const c = await vault.saveLocalDocument(f.root, new File(["Erfundener Brief C"], "Brief-C.txt"), eingabe);
  let r = await vault.checkVaultHoldings(f.root);
  assert.equal(r.registerState, "valid"); assert.equal(r.documentCount, 3); assert.equal(r.confirmed, 3);
  assert.deepEqual([r.missing, r.changed, r.proNotCheckable], [[], [], 0]);
  f.root.find(b.storedPath).bytes = Buffer.from("Erfundener Brief X"); // gleiche Größe, anderer Inhalt
  const parts = c.storedPath.split("/"); const name = parts.pop(); await f.root.find(parts.join("/")).removeEntry(name);
  const registerVorher = Buffer.from((f.root.find("Me_Myself_and_I_Familienakte/00_Register/Familienakte_Register.json") ?? assert.fail("Register fehlt")).bytes).toString("hex");
  r = await vault.checkVaultHoldings(f.root);
  assert.equal(r.confirmed, 1); assert.deepEqual(r.changed, ["Brief-B.txt"]); assert.deepEqual(r.missing, ["Brief-C.txt"]);
  assert.equal(Buffer.from((f.root.find("Me_Myself_and_I_Familienakte/00_Register/Familienakte_Register.json") ?? assert.fail("Register fehlt")).bytes).toString("hex"), registerVorher, "Abgleich schreibt nichts");
  assert.ok(f.root.find(a.storedPath), "Original A bleibt");
});
await probe("Tresor-Abgleich: Pro-Originale nur bei entsperrtem passendem Tresor lesen, sonst ehrlich „nicht prüfbar“", async () => {
  const f = await vorbereitet(); await vault.saveLocalDocument(f.root, datei(), eingabe);
  let r = await vault.checkVaultHoldings(f.root);
  assert.equal(r.confirmed, 1); assert.equal(r.proNotCheckable, 0);
  nativ.status = "gesperrt"; let gelesen = 0; const lesen = globalThis.Capacitor.Plugins.FamilienakteTresor.lesen;
  globalThis.Capacitor.Plugins.FamilienakteTresor.lesen = async (x) => { gelesen++; return lesen(x); };
  try { r = await vault.checkVaultHoldings(f.root); } finally { globalThis.Capacitor.Plugins.FamilienakteTresor.lesen = lesen; }
  assert.equal(r.confirmed, 0); assert.equal(r.proNotCheckable, 1); assert.deepEqual([r.missing, r.changed], [[], []]); assert.equal(gelesen, 0);
  nativ.status = "offen"; nativ.kaputt = true;
  r = await vault.checkVaultHoldings(f.root);
  assert.equal(r.changed.length, 1, "veränderte Pro-Bytes werden gemeldet");
});
await probe("Selbstanalyse-Schutz bleibt, produktive Meldung verordnet keinen „SOFTWARE TESTORDNER“", async () => {
  localStorage.removeItem("familienakte-bestand-v1"); // ein anderes, neues Gerät: sonst gälte der leere Speicher (richtig) als Verlust
  const f = fs("Browser-Tresor"); await writeIndex(f.root, await readIndex(f.root));
  f.root.queryPermission = async () => "granted"; f.root.isSameEntry = async (o) => o === f.root;
  const fehler = await vault.scanInventoryFolder({ source: f.root, register: f.root }).then(() => null, (e) => e);
  assert.ok(fehler, "dieselbe Quelle wie Register wird weiterhin abgewiesen");
  assert.match(fehler.message, /derselbe Ordner/);
  assert.doesNotMatch(fehler.message, /SOFTWARE TESTORDNER/);
  assert.equal((await readIndex(f.root)).inventoryItems.length, 0, "keine Selbstanalyse");
});
await probe("Pro-Tresor-Meldungen: fremder Tresor, falscher Ordner, Unterordner verständlich", async () => {
  const pt = await import("../app/pro-tresor.ts");
  assert.equal(pt.proTresorMeldung("FA_TRESOR_FREMDE_KENNUNG"), "Anderer Tresor verbunden – bitte den Ordner wählen, in dem tresorordner.json liegt.");
  assert.match(pt.proTresorMeldung("FA_TRESOR_NICHT_VORHANDEN"), /keine tresorordner\.json.*kein neuer Tresor angelegt/);
  assert.match(pt.proTresorMeldung("FA_TRESOR_UNTERORDNER"), /Ordner im Tresor.*Ebene höher/);
  assert.equal(pt.proTresorCode({ code: "FA_TRESOR_UNTERORDNER", message: "x" }), "FA_TRESOR_UNTERORDNER");
  assert.equal(pt.proTresorCode("FA_TRESOR_NICHT_VORHANDEN"), "FA_TRESOR_NICHT_VORHANDEN");
  assert.equal(pt.proTresorCode(new Error("Abbruch")), "");
});
await probe("Kurzfassung im Inhaltsverzeichnis: Titel · Bereich · Datum und Textanfang, Gesundheit ohne Text", async () => {
  const f = await vorbereitet();
  await vault.saveLocalDocument(f.root, datei(), { category: "Einkäufe, Rechnungen & Garantien", documentDate: "2026-10-14", notes: null,
    titel: "Rechnung Musterhandel", textAuszug: "Musterhandel GmbH  Rechnung Nr. 4711\nKundennummer 815 Betrag 12,80 EUR" });
  const k = nativ.auszuege.at(-1);
  assert.match(k, /^Rechnung Musterhandel · Einkäufe, Rechnungen & Garantien · 14\.10\.2026\n/);
  assert.match(k, /Kundennummer 815 Betrag 12,80 EUR/);
  await vault.saveLocalDocument(f.root, new File(["Erfundene Apotheke"], "Apotheke.txt", { type: "text/plain" }), { category: "Gesundheit & Pflege", documentDate: "2026-10-20", notes: "Blutdruck",
    titel: "Rechnung Muster-Apotheke", textAuszug: "Medikament Erfundin 5 mg, Diagnose erfunden" });
  assert.equal(nativ.auszuege.at(-1), "Rechnung Muster-Apotheke · Gesundheit & Pflege · 20.10.2026", "Gesundheit: kein Text, keine Notiz");
  const kf = await import("../lib/tresor-kurzfassung.ts");
  const lang = kf.tresorKurzfassung({ titel: "Lang", category: "Archiv", textAuszug: "Wort ".repeat(600) });
  assert.ok(lang.length <= 1000 && lang.endsWith("…"), "auf 1000 Zeichen gekürzt");
  assert.equal(kf.tresorKurzfassung({ originalName: "Arztbrief.pdf", category: "Korrespondenz", textAuszug: "Befund" }), "Arztbrief · Korrespondenz", "Gesundheitswort im Titel schützt auch außerhalb des Bereichs");
});
// ---------- Ein Arbeitsplatz, zwei Fragen (Klaus 03.12.2026) ----------
await probe("Umzug in den Tresor: kopieren, zurücklesen, erst dann umstellen; alte Datei bleibt, Kaputtes bleibt am alten Ort", async () => {
  const f = fs();
  const a = await vault.saveLocalDocument(f.root, datei(), eingabe);
  const b = await vault.saveLocalDocument(f.root, new File(["Zweiter erfundener Brief"], "Zweiter.txt", { type: "text/plain" }), eingabe);
  f.root.find(b.storedPath).bytes = Buffer.from("verändert"); // Quelle passt nicht mehr zum Register
  assert.equal(vault.ausserhalbDesTresors((await readIndex(f.root)).documents).length, 2);
  const stand = [];
  const r = await vault.originaleInTresorUmziehen(f.root, "tresor-a", (n, g) => stand.push([n, g]));
  assert.equal(r.kopiert, 1); assert.equal(r.fehler.length, 1); assert.match(r.fehler[0], /stimmt nicht mit dem Aktenregister/); assert.equal(r.uebrig, 1);
  const docs = (await readIndex(f.root)).documents;
  assert.match(docs.find((d) => d.id === a.id).storedPath, /^pro-tresor:\/\/tresor-a\//);
  assert.equal(docs.find((d) => d.id === b.id).storedPath, b.storedPath, "nicht geprüft kopiert → unverändert");
  assert.ok(f.root.find(a.storedPath), "alte Datei bleibt im bisherigen Aktenordner");
  assert.equal(await (await vault.readLocalDocumentFile(f.root, a.id)).text(), await datei().text());
  assert.equal(await vault.readProDocumentVault(f.root), "tresor-a", "neue Originale gehen künftig in den Tresor");
  assert.deepEqual(stand.at(-1), [2, 2], "Fortschritt bis zum Ende");
});
await probe("Umzug in Schwüngen: endet er mittendrin, bleibt das Umgestellte; der zweite Versuch holt nur den Rest, nichts doppelt, „geändert“ bleibt", async () => {
  const f = fs(), n = vault.UMZUG_SCHWUNG + 7; for (let i = 0; i < n; i++) await vault.saveLocalDocument(f.root, new File([`Erfundener Brief Nummer ${i}`], `Brief-${i}.txt`, { type: "text/plain" }), eingabe);
  const vorher = new Map((await readIndex(f.root)).documents.map((d) => [d.id, d.updatedAt])), halt = new AbortController();
  await assert.rejects(() => vault.originaleInTresorUmziehen(f.root, "tresor-a", (i) => { if (i === vault.UMZUG_SCHWUNG + 2) halt.abort(); }, halt.signal), (e) => e.name === "AbortError" && e.kopiert === vault.UMZUG_SCHWUNG + 3 && e.uebrig === 4);
  let docs = (await readIndex(f.root)).documents; assert.equal(vault.ausserhalbDesTresors(docs).length, 4); const aufrufe = nativ.aufrufe;
  const r = await vault.originaleInTresorUmziehen(f.root, "tresor-a"); assert.equal(r.kopiert, 4); assert.equal(r.uebrig, 0); assert.ok(nativ.aufrufe - aufrufe <= 4 * 3, `${nativ.aufrufe - aufrufe} Aufrufe für vier Briefe`);
  docs = (await readIndex(f.root)).documents; assert.equal(new Set(docs.map((d) => d.storedPath)).size, n); for (const d of docs) { assert.equal(d.updatedAt, vorher.get(d.id)); assert.ok(d.storedPath.startsWith("pro-tresor://")); } assert.equal(await (await vault.readLocalDocumentFile(f.root, docs[0].id)).text(), (await (await vault.readLocalDocumentFile(f.root, docs[0].id)).text()));
});
await probe("Speicher voll beim zweiten Schwung: die Meldung nennt, was schon im Tresor ist, und danach fehlt nur der Rest", async () => {
  const f = fs(), n = vault.UMZUG_SCHWUNG + 7; for (let i = 0; i < n; i++) await vault.saveLocalDocument(f.root, new File([`Erfundener Brief ${i}`], `Brief-${i}.txt`, { type: "text/plain" }), eingabe);
  await assert.rejects(() => vault.originaleInTresorUmziehen(f.root, "tresor-a", (i) => { if (i === vault.UMZUG_SCHWUNG + 2) f.registerVoll = true; }), (e) => { assert.equal(e.kopiert, vault.UMZUG_SCHWUNG, e.message); assert.equal(e.uebrig, 7); assert.ok(!e.tresorZu); return true; });
  f.registerVoll = false; assert.equal(vault.ausserhalbDesTresors((await readIndex(f.root)).documents).length, 7); assert.equal((await vault.originaleInTresorUmziehen(f.root, "tresor-a")).kopiert, 7);
});
await probe("Backup nach dem Umzug: jede Unterlage genau einmal (Brief, voller Text, Scan-Bild); Loses, Verändertes und Fremdes kommt mit; gezählt werden Unterlagen; Zurückholen ist vollständig", async () => {
  for (const passwort of [null, "erfundenes-Passwort-12"]) {
    const f = fs(), ids = []; for (let i = 0; i < 6; i++) ids.push((await vault.saveLocalDocument(f.root, new File([`Erfundener Umzugsbrief ${i} ${"x".repeat(i)}`], `Brief-${i}.txt`, { type: "text/plain" }), eingabe)).id);
    const ordner = f.root.find("Me_Myself_and_I_Familienakte/01_Dokumente"), alle = (o, p = "") => [...o.inhalt.values()].flatMap((x) => x.kind === "directory" ? alle(x, `${p}${x.name}/`) : [[`${p}${x.name}`, x]]);
    { const reg = await readIndex(f.root), d = reg.documents.find((x) => x.id === ids[0]), scans = await (await ordner.getDirectoryHandle("Scan-Originale", { create: true })).getDirectoryHandle(d.id, { create: true }), b = await scans.getFileHandle("Seite-1.jpg", { create: true }); b.bytes = Buffer.from("Erfundenes Scanbild"); d.scanOriginalsPath = `Me_Myself_and_I_Familienakte/01_Dokumente/Scan-Originale/${d.id}`; await writeIndex(f.root, reg); }
    const lang = "Voller Text eines erfundenen Briefs. ".repeat(400); for (const id of ids.slice(0, 3)) assert.ok(await vault.dokumentVolltextSetzen(f.root, id, `${lang}${id}`, "genau"));
    const vorUmzug = alle(ordner).length, r = await vault.originaleInTresorUmziehen(f.root, "tresor-a"); assert.equal(r.uebrig, 0); assert.equal(alle(ordner).length, vorUmzug, "der alte Aktenordner bleibt unberührt");
    // danach: ein neuer Brief im Tresor, eine alte Datei von außen verändert, eine lose Datei ohne Eintrag
    const alt = alle(ordner).find(([p]) => p.includes(ids[1].slice(0, 8)) && /Brief-1/.test(p)); alt[1].bytes = Buffer.from("Von Hand geändert"); (await ordner.getFileHandle("Lose Notiz.txt", { create: true })).bytes = Buffer.from("Lose");
    const ziel = fs(`Ziel-${passwort ? "v" : "l"}`), stand = [], b = await vault.writeFullFamilyBackup({ source: f.root, destination: ziel.root, appVersion: "2.28.159", passwort, fortschritt: (x) => stand.push({ ...x }) }); assert.deepEqual(b.fehlen, []);
    const pfade = b.manifest.files.map((x) => x.path), summen = b.manifest.files.map((x) => x.checksum); assert.equal(new Set(summen).size, summen.length, `doppelt: ${pfade.join(" | ")}`); for (const id of ids) assert.equal(pfade.filter((p) => p.includes("/Pro-Tresor/") && p.includes(id) && !p.includes("Scan-Originale")).length, 1);
    assert.ok(summen.includes(summe(Buffer.from("Von Hand geändert"))) && summen.includes(summe(Buffer.from("Lose"))) && summen.includes(summe(Buffer.from("Erfundenes Scanbild")))); assert.equal(pfade.filter((p) => p.includes("/Volltext/")).length, 3); assert.equal(pfade.length, 6 + 3 + 1 + 2);
    const ende = stand.at(-1); assert.equal(ende.briefeGesamt, 6); assert.equal(ende.briefe, 6); assert.equal(ende.n, 12); assert.equal(ende.gesamt, 12); assert.equal(ende.bytes, ende.bytesGesamt);
    const zurueck = fs("Zurueck"); await vault.sicherungEinlesen(await ziel.root.getDirectoryHandle(b.folderName), zurueck.root, {}, undefined, passwort ? { passwort } : undefined); const docs = (await readIndex(zurueck.root)).documents; assert.equal(docs.length, 6);
    for (const [i, id] of ids.entries()) assert.equal(await (await vault.readLocalDocumentFile(zurueck.root, id)).text(), `Erfundener Umzugsbrief ${i} ${"x".repeat(i)}`); assert.ok(zurueck.root.find(docs.find((d) => d.id === ids[0]).scanOriginalsPath)); for (const id of ids.slice(0, 3)) assert.equal((await vault.dokumentVolltext(zurueck.root, docs.find((d) => d.id === id))).text, `${lang}${id}`);
  }
});
await probe("Eine Datei im Tresor ist nicht lesbar: der Rest wird gesichert; liegt eine heile alte Kopie da, geht die mit, sonst steht sie als fehlend da (Brief, Scan-Bild). Ist der Tresor ganz zu, endet die Sicherung wie bisher", async () => {
  const f = fs(), ids = []; for (let i = 0; i < 4; i++) ids.push((await vault.saveLocalDocument(f.root, new File([`Erfundener Brief im Tresor ${i}`], `Tresor-${i}.txt`, { type: "text/plain" }), eingabe)).id);
  const ordner = f.root.find("Me_Myself_and_I_Familienakte/01_Dokumente"); { const reg = await readIndex(f.root), d = reg.documents.find((x) => x.id === ids[3]), s = await (await ordner.getDirectoryHandle("Scan-Originale", { create: true })).getDirectoryHandle(d.id, { create: true }); (await s.getFileHandle("1.jpg", { create: true })).bytes = Buffer.from("Erfundenes Scanbild A"); d.scanOriginalsPath = `Me_Myself_and_I_Familienakte/01_Dokumente/Scan-Originale/${d.id}`; await writeIndex(f.root, reg); }
  await vault.originaleInTresorUmziehen(f.root, "tresor-a"); const reg = await readIndex(f.root), von = (id) => reg.documents.find((d) => d.id === id), kaputt = (pfad) => { const e = pfad.split("/")[3].split("?")[0]; const k = [...nativ.dateien.keys()].find((x) => x.endsWith(`/${e}`)); assert.ok(k, pfad); nativ.dateien.delete(k); };
  // Brief 0: im Tresor weg, alte Kopie heil · Brief 1: im Tresor weg, alte Kopie verändert · Scan-Bild von Brief 3: im Tresor weg, alte Kopie gelöscht
  kaputt(von(ids[0]).storedPath); kaputt(von(ids[1]).storedPath); kaputt(von(ids[3]).proScanOriginals[0]); const alle = (o) => [...o.inhalt.values()].flatMap((x) => x.kind === "directory" ? alle(x) : [[x, o]]);
  for (const [x, o] of alle(ordner)) { if (Buffer.from(x.bytes).toString() === "Erfundener Brief im Tresor 1") x.bytes = Buffer.from("verändert"); if (Buffer.from(x.bytes).toString() === "Erfundenes Scanbild A") o.inhalt.delete(x.name); }
  const ziel = fs("Ziel"), b = await vault.writeFullFamilyBackup({ source: f.root, destination: ziel.root, appVersion: "2.28.160" }); assert.deepEqual(b.fehlen.map((x) => x.id).sort(), [ids[1], ids[3]].sort(), JSON.stringify(b.fehlen)); assert.match(b.fehlen.find((x) => x.id === ids[3]).titel, /Scan-Bild 1/);
  const summen = b.manifest.files.map((x) => x.checksum); for (const i of [0, 2, 3]) assert.equal(summen.filter((x) => x === summe(Buffer.from(`Erfundener Brief im Tresor ${i}`))).length, 1); assert.ok(summen.includes(summe(Buffer.from("verändert"))), "die veränderte alte Datei kommt als lose mit");
  assert.equal((await readIndex(f.root)).letzteVollsicherung ?? null, null, "keine ganze Sicherung"); nativ.status = "gesperrt"; await assert.rejects(() => vault.writeFullFamilyBackup({ source: f.root, destination: fs("Zu").root, appVersion: "2.28.160" }));
});
await probe("Unterbrochene Sicherung fortgesetzt: nur der Rest wird geschrieben; dazwischen Gelöschtes, Geändertes und Neues stimmt; Beschädigtes wird neu geschrieben; Zurückholen ist vollständig, übrig Gebliebenes ist leer", async () => {
  const { tresorAnlegen } = await import("../lib/sicherung-krypto.ts"), t = await tresorAnlegen("erfundenes-Passwort-12", { appVersion: "2.28.160", createdAt: "2026-12-31T10:00:00.000Z" }), tresorFest = { kopf: t.kopf, daten: t.daten };
  const f = fs(), ids = []; for (let i = 0; i < 12; i++) ids.push((await vault.saveLocalDocument(f.root, new File([`Erfundener Brief zum Fortsetzen ${i}`], `Weiter-${i}.txt`, { type: "text/plain" }), eingabe)).id);
  const ssd = fs("SSD"), halt = new AbortController(), marke = (fertig) => ({ name: "Zweiter_Ort.json", anfang: JSON.stringify({ fertig: false }), fertig: JSON.stringify({ fertig }) }), schreiben = (o) => vault.writeFullFamilyBackup({ source: f.root, destination: ssd.root, appVersion: "2.28.160", passwort: null, tresorFest, marke: marke(true), ...o });
  await assert.rejects(() => schreiben({ abbruch: halt.signal, fortschritt: (x) => { if (x.phase === "dateien" && x.n === 7) halt.abort(); } }), /angehalten/); const name = [...ssd.root.inhalt.keys()][0], ordner = ssd.root.find(`${name}/Dateien`), da = [...ordner.inhalt.keys()]; assert.equal(da.length, 7);
  const vorher = new Map([...ordner.inhalt].map(([n, x]) => [n, summe(x.bytes)])); ordner.inhalt.get(da[1]).bytes = ordner.inhalt.get(da[1]).bytes.subarray(0, 30);
  const reg = await readIndex(f.root), weg = reg.documents[0]; reg.documents = reg.documents.filter((d) => d.id !== weg.id); await writeIndex(f.root, reg); { const teile = weg.storedPath.split("/"), n = teile.pop(); await f.root.find(teile.join("/")).removeEntry(n); } const neu = await vault.saveLocalDocument(f.root, new File(["Nach dem Abbruch dazugekommen"], "Neu.txt", { type: "text/plain" }), eingabe);
  const phasen = [], b = await schreiben({ fortsetzen: name, fortschritt: (x) => phasen.push(x.phase) }); assert.equal(b.folderName, name); assert.equal(ssd.root.inhalt.size, 1); assert.ok(phasen.includes("nachlesen"));
  const dateien = b.manifest.files.map((x) => x.datei); assert.equal(dateien.length, 12); assert.equal(new Set(dateien).size, 12); const gleich = [...ordner.inhalt].filter(([n, x]) => vorher.has(n) && summe(x.bytes) === vorher.get(n)).length; assert.ok(gleich >= 5, `${gleich} unverändert übernommen`);
  for (const [n, x] of ordner.inhalt) if (!dateien.includes(n)) assert.equal(x.bytes.length, 0, `${n} ist übrig und nicht leer`); assert.equal(JSON.parse(Buffer.from(ssd.root.find(`${name}/Zweiter_Ort.json`).bytes)).fertig, true);
  const zurueck = fs("Zurueck"); await vault.sicherungEinlesen(await ssd.root.getDirectoryHandle(name), zurueck.root, {}, undefined, { passwort: "erfundenes-Passwort-12" }); const docs = (await readIndex(zurueck.root)).documents; assert.equal(docs.length, 12); assert.ok(!docs.some((d) => d.id === weg.id));
  for (const [i, id] of ids.entries()) if (id !== weg.id) assert.equal(await (await vault.readLocalDocumentFile(zurueck.root, id)).text(), `Erfundener Brief zum Fortsetzen ${i}`); assert.equal(await (await vault.readLocalDocumentFile(zurueck.root, neu.id)).text(), "Nach dem Abbruch dazugekommen");
  // anderer Schlüssel: nichts davon wird wiederverwendet
  const t2 = await tresorAnlegen("anderes-Passwort-34", { appVersion: "2.28.160", createdAt: "2026-12-31T11:00:00.000Z" }), alt = new Set([...ordner.inhalt].map(([, x]) => summe(x.bytes))), c = await schreiben({ fortsetzen: name, tresorFest: { kopf: t2.kopf, daten: t2.daten } }); for (const x of c.manifest.files) assert.ok(!alt.has(summe(ordner.inhalt.get(x.datei).bytes)));
});
await probe("Geholter Brief: Tresor offen und zugeordnet → gleich dorthin; zu, fremd oder zu groß → Aktenordner wie bisher", async () => {
  const f = fs(), a = await vault.saveLocalDocument(f.root, datei(), eingabe); await vault.setProDocumentVault(f.root, "tresor-a"); const d = { ...a, id: "geholt-1", storedPath: "" };
  const x = await vault.dokumentDateiAblegen(f.root, d, datei()); assert.match(x.storedPath, /^pro-tresor:\/\/tresor-a\//); assert.equal(x.storageType, "external"); assert.equal(x.checksum, a.checksum);
  nativ.status = "gesperrt"; const y = await vault.dokumentDateiAblegen(f.root, d, datei()); assert.ok(!y.storedPath.startsWith("pro-tresor:"), y.storedPath); assert.ok(f.root.find(y.storedPath)); nativ.status = "offen";
  nativ.kaputt = true; const z = await vault.dokumentDateiAblegen(f.root, d, datei()); assert.ok(f.root.find(z.storedPath)); nativ.kaputt = false;
});
await probe("Umzug in den Tresor: stimmt das Zurückgelesene nicht, wird nichts umgestellt (Gegenprobe)", async () => {
  const f = fs(); const a = await vault.saveLocalDocument(f.root, datei(), eingabe);
  nativ.kaputt = true;
  const r = await vault.originaleInTresorUmziehen(f.root, "tresor-a");
  assert.equal(r.kopiert, 0); assert.equal(r.fehler.length, 1); assert.match(r.fehler[0], /stimmt nicht/);
  assert.equal((await readIndex(f.root)).documents[0].storedPath, a.storedPath);
});
await probe("Umzug in den Tresor: gesperrt oder fremder Tresor ändert nichts", async () => {
  const f = fs(); const a = await vault.saveLocalDocument(f.root, datei(), eingabe);
  nativ.status = "gesperrt";
  await assert.rejects(() => vault.originaleInTresorUmziehen(f.root, "tresor-a"), /entsperren/);
  nativ.status = "offen";
  await assert.rejects(() => vault.originaleInTresorUmziehen(f.root, "tresor-b"), /entsperren/);
  assert.equal((await readIndex(f.root)).documents[0].storedPath, a.storedPath); assert.equal(nativ.aufrufe, 0);
});
await probe("Backup: nur Speicher wählen – fester Ordner „Familienakte_Backup“, Einlesen findet das jüngste darin", async () => {
  const { festerBackupOrdner, BACKUP_ORDNER, zielAnzeige } = await import("../lib/backup-ordner.ts");
  assert.equal(BACKUP_ORDNER, "Familienakte_Backup");
  const f = fs(); await vault.saveLocalDocument(f.root, datei(), eingabe);
  const ssd = fs("Erfundene SSD");
  const fest = await festerBackupOrdner(ssd.root);
  assert.equal(fest.name, "Familienakte_Backup"); assert.equal(await festerBackupOrdner(fest), fest, "gewählter Backup-Ordner bleibt er selbst");
  assert.equal(zielAnzeige({ name: "Erfundene SSD", ort: null, seit: "" }), "Erfundene SSD › Familienakte_Backup");
  const alt = await vault.writeFullFamilyBackup({ source: f.root, destination: ssd.root, appVersion: "2.28.97", createdAt: "2026-12-01T10:00:00.000Z" });
  const neu = await vault.writeFullFamilyBackup({ source: f.root, destination: fest, appVersion: "2.28.97", createdAt: "2026-12-03T10:00:00.000Z" });
  assert.ok(ssd.root.find(`Familienakte_Backup/${neu.folderName}`), "Backup liegt im festen Ordner");
  const art = await vault.sicherungArt(ssd.root);
  assert.equal(art.name, neu.folderName, "jüngstes Backup – auch wenn es im festen Ordner liegt");
  assert.notEqual(art.name, alt.folderName);
  assert.equal((await vault.sicherungArt(fest)).name, neu.folderName, "auch den festen Ordner selbst wählen geht");
  const probe = await vault.sicherungProben(ssd.root, fs("Leer").root);
  assert.ok(probe.ok, probe.fehler.join(" · "));
  await assert.rejects(() => vault.sicherungArt(fs("Leere Karte").root), /kein Backup der Familienakte/);
});
await probe("2.28.144: Private Akte sichert unter eigenem Namen (Ordner, Verzeichnis), liest ihre alten Backups weiter; die Familienakte nimmt es nie (Gegenprobe)", async () => {
  const b = await import("../lib/backup-ordner.ts"), f = fs(), ssd = fs("Erfundene SSD"); await vault.saveLocalDocument(f.root, datei(), eingabe);
  const schreiben = (createdAt, passwort) => vault.writeFullFamilyBackup({ source: f.root, destination: ssd.root, appVersion: "2.28.144", createdAt, passwort });
  const alt = await schreiben("2026-12-01T10:00:00.000Z"); assert.match(alt.folderName, /^Familienakte_Vollsicherung_/);
  try {
    b.backupNamenSetzen("private-akte");
    assert.equal((await vault.sicherungArt(ssd.root)).name, alt.folderName, "nur das alte da → es wird gelesen");
    const neu = await schreiben("2026-11-01T10:00:00.000Z"), geheim = await schreiben("2026-12-02T10:00:00.000Z", "Erfundenes-Passwort-1");
    assert.match(neu.folderName, /^Private-Akte_Vollsicherung_/); assert.ok(ssd.root.find(`${neu.folderName}/Private-Akte_Register.json`) && !ssd.root.find(`${neu.folderName}/Familienakte_Register.json`)); assert.ok(ssd.root.find(`${geheim.folderName}/Private-Akte_Register.fav`));
    await vault.sicherungNachpruefen(ssd.root, neu.folderName, null);
    const p = await vault.sicherungProben(ssd.root, fs("Leer").root, { passwort: "Erfundenes-Passwort-1" }); assert.ok(p.ok, p.fehler.join(" · ")); assert.equal((await vault.sicherungArt(ssd.root)).name, geheim.folderName, "eigener Name geht vor");
  } finally { b.backupNamenSetzen("familienakte"); }
  assert.equal((await vault.sicherungArt(ssd.root)).name, alt.folderName, "Gegenprobe: die Familienakte nimmt ihr eigenes, nicht das jüngere der Privaten Akte");
});
await probe("Einlesen ergänzt nur: dasselbe Backup zweimal, gleiche Datei unter anderer Kennung – keine Doppelung", async () => {
  const quelle = fs(); await vault.saveLocalDocument(quelle.root, datei(), eingabe);
  await vault.saveLocalDocument(quelle.root, new File(["Noch ein erfundener Brief"], "Noch.txt", { type: "text/plain" }), eingabe);
  const karte = fs("Erfundene Karte");
  const { festerBackupOrdner } = await import("../lib/backup-ordner.ts");
  await vault.writeFullFamilyBackup({ source: quelle.root, destination: await festerBackupOrdner(karte.root), appVersion: "2.28.97" });
  const ziel = fs("Anderes Gerät");
  await vault.saveLocalDocument(ziel.root, datei(), { ...eingabe, allowDuplicate: true }); // dieselbe Datei, eigene Kennung
  for (let i = 0; i < 2; i++) {
    const r = await vault.sicherungEinlesen(karte.root, ziel.root);
    assert.equal(r.ok, true);
  }
  const docs = (await readIndex(ziel.root)).documents;
  assert.equal(docs.length, 2, `zwei verschiedene Dateien, keine Doppelung (ist ${docs.length})`);
  assert.equal(new Set(docs.map((d) => d.checksum)).size, 2);
});
console.log(`Pro-Tresor Dokumente: ${gruen} grün · ${rot} rot`);
process.exitCode = rot ? 1 : 0;
