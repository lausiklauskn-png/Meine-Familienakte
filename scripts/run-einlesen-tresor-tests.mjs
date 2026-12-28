// 2.28.146 (B1, unabhängige Prüfung 26.12.2026): „Backup einlesen“ in eine volle Akte, deren Originale im Pro-Tresor liegen, legte alle Originale zusätzlich in
// den Aktenordner (01_Dokumente/Pro-Tresor); danach brach jede lesbare Sicherung ab, die verschlüsselte trug sie doppelt. Gegenprobe (--gegenprobe): alter Stand
// über __einlesenTresorAlt – muss rot werden. Echter Speichercode, gestellte native Brücke, alle Daten erfunden.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { fs } from "./_akte-im-speicher.mjs";
if (process.argv.includes("--gegenprobe")) globalThis.__einlesenTresorAlt = true;
const summe = (b) => createHash("sha256").update(b).digest("hex");
const nativ = { status: "offen", id: "tresor-a", dateien: new Map() };
let huelle;
const offen = (v) => { if (nativ.status !== "offen" || v !== nativ.id) throw new Error("FA_TRESOR_GESPERRT_ODER_FREMD"); };
globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => "windows", Plugins: { FamilienakteTresor: huelle = {
  zustand: async () => ({ status: nativ.status, id: nativ.id }),
  speichern: async (a) => { offen(a.vaultId); const bytes = Buffer.from(a.data, "base64"), sha256 = summe(bytes), entryId = `e-${summe(Buffer.from(JSON.stringify([a.documentId, a.name, a.mime, a.date, sha256]))).slice(0, 36)}`;
    nativ.dateien.set(`${a.vaultId}/${entryId}`, bytes); return { vaultId: a.vaultId, entryId, sha256, size: bytes.length }; },
  lesen: async (a) => { offen(a.vaultId); const bytes = nativ.dateien.get(`${a.vaultId}/${a.entryId}`); if (!bytes) throw new Error("fehlt"); return { data: bytes.toString("base64") }; },
} } };
const vault = await import("../app/local-vault.ts");
const { readIndex, writeIndex } = vault.vaultInternalsForTests;
const W = "Me_Myself_and_I_Familienakte", PW = "Erfundenes-Passwort-1", lang = "Erfundener langer Text eines Briefes. ".repeat(400);
const brief = (n) => new File([`Erfundener Brief ${n}`], `Brief-${n}.txt`, { type: "text/plain", lastModified: 1 });
const akte = async (n, tresor = true) => { const f = fs(); await writeIndex(f.root, await readIndex(f.root)); if (tresor) await vault.setProDocumentVault(f.root, "tresor-a");
  for (let i = 1; i <= n; i++) await vault.saveLocalDocument(f.root, brief(i), { category: "Archiv", documentDate: "2026-11-01", notes: null }); return f; };
const sichern = (f, ziel, createdAt, passwort = null) => vault.writeFullFamilyBackup({ source: f.root, destination: ziel.root, appVersion: "2.28.146", createdAt, passwort });
const dateien = (o, p = "") => o ? [...o.inhalt.values()].flatMap((e) => e.kind === "directory" ? dateien(e, `${p}${e.name}/`) : [`${p}${e.name}`]) : [];
const imOrdner = (f) => dateien(f.root.find(`${W}/01_Dokumente`));
let gruen = 0, rot = 0;
async function probe(name, fn) { try { await fn(); console.log(`🟢 ${name}`); gruen++; } catch (e) { console.log(`🔴 ${name}: ${String(e.message).slice(0, 500)}`); rot++; } }

for (const pw of [null, PW]) await probe(`${pw ? "Verschlüsselte" : "Lesbare"} Sicherung in dieselbe volle Akte: keine Kopie im Aktenordner, Originale bleiben im Tresor, nächste Sicherung läuft und trägt jeden Brief einmal`, async () => {
  const f = await akte(3), ssd = fs("SSD"); await sichern(f, ssd, "2026-12-20T10:00:00.000Z", pw);
  await vault.saveLocalDocument(f.root, brief(4), { category: "Archiv", documentDate: "2026-11-02", notes: null });
  const vorher = imOrdner(f), p = await vault.sicherungProben(ssd.root, f.root, { passwort: pw });
  assert.equal(p.zusammen.zaehlung.konflikte, 0, `Unterschiede: ${JSON.stringify(p.zusammen.konflikte.map((k) => Object.keys(k.hier).filter((x) => JSON.stringify(k.hier[x]) !== JSON.stringify(k.dort[x]))))}`);
  const r = await vault.sicherungEinlesen(p.handle, f.root, {}, undefined, { passwort: pw });
  assert.deepEqual(imOrdner(f), vorher); assert.equal(r.kopiert, 0);
  const d = (await readIndex(f.root)).documents; assert.equal(d.length, 4); assert.ok(d.every((x) => x.storedPath.startsWith("pro-tresor:")));
  const neu = await sichern(f, fs("SSD 2"), "2026-12-21T10:00:00.000Z", pw); assert.deepEqual(neu.fehlen, []); assert.equal(neu.manifest.files.length, 4); assert.equal(new Set(neu.manifest.files.map((x) => x.checksum)).size, 4);
});
await probe("Reste eines früheren Einlesens im Aktenordner (2.28.145 und älter): die lesbare Sicherung bricht nicht mehr ab, die verschlüsselte trägt nichts doppelt; ein anderer Rest bekommt einen eigenen Namen", async () => {
  const f = await akte(2), d = (await readIndex(f.root)).documents, o = await (await f.root.find(W).getDirectoryHandle("01_Dokumente", { create: true })).getDirectoryHandle("Pro-Tresor", { create: true });
  (await o.getFileHandle(`${d[0].id}_${d[0].originalName}`, { create: true })).bytes = Buffer.from(await (await vault.readLocalDocumentFile(f.root, d[0].id)).arrayBuffer());
  (await o.getFileHandle(`${d[1].id}_${d[1].originalName}`, { create: true })).bytes = Buffer.from("Ältere erfundene Fassung");
  for (const pw of [null, PW]) { const ziel = fs("SSD"), b = await sichern(f, ziel, "2026-12-22T10:00:00.000Z", pw); assert.deepEqual(b.fehlen, []); assert.equal(b.manifest.files.length, 3); assert.equal(new Set(b.manifest.files.map((x) => x.path)).size, 3);
    const leer = fs(); await vault.sicherungEinlesen(ziel.root, leer.root, {}, undefined, { passwort: pw }); for (const x of d) assert.match(await (await vault.readLocalDocumentFile(leer.root, x.id)).text(), /^Erfundener Brief/); }
});
await probe("Voller Text und Scan-Bilder im Tresor: kein Unterschied gemeldet, nichts kommt dazu", async () => {
  const f = fs(); await writeIndex(f.root, await readIndex(f.root)); await vault.setProDocumentVault(f.root, "tresor-a");
  const d = await vault.saveLocalDocument(f.root, brief(1), { category: "Archiv", documentDate: "2026-11-01", notes: null, scanOriginals: [new File(["Erfundenes Bild"], "Seite.png", { type: "image/png" })] });
  await vault.dokumentVolltextSetzen(f.root, d.id, lang, "genau"); assert.ok((await readIndex(f.root)).documents[0].volltext.pfad.startsWith("pro-tresor:"));
  const ssd = fs("SSD"); await sichern(f, ssd, "2026-12-20T10:00:00.000Z"); const vorher = imOrdner(f), p = await vault.sicherungProben(ssd.root, f.root); assert.equal(p.zusammen.zaehlung.konflikte, 0); assert.equal(p.zusammen.zaehlung.neu, 0);
  await vault.sicherungEinlesen(p.handle, f.root); assert.deepEqual(imOrdner(f), vorher); assert.equal((await vault.dokumentVolltext(f.root, (await readIndex(f.root)).documents[0])).text.trim(), lang.trim());
});
await probe("Ältere Sicherung (Vermerk in `source`): auch damit gilt keine Unterlage als „unterscheidet sich“", async () => {
  const f = await akte(2), ssd = fs("SSD"), b = await sichern(f, ssd, "2026-12-20T10:00:00.000Z"), o = ssd.root.inhalt.get(b.folderName), reg = o.inhalt.get("Familienakte_Register.json"), man = o.inhalt.get("Vollsicherung_Manifest.json");
  const x = JSON.parse(reg.bytes.toString()); for (const d of x.documents) d.source = "Sicherung aus gemeinsamem Pro-Tresor"; reg.bytes = Buffer.from(JSON.stringify(x, null, 2)); const m = JSON.parse(man.bytes.toString()); m.registerChecksum = summe(reg.bytes); man.bytes = Buffer.from(JSON.stringify(m));
  const p = await vault.sicherungProben(ssd.root, f.root); assert.ok(p.ok, p.fehler.join()); assert.equal(p.zusammen.zaehlung.konflikte, 0);
});
await probe("Original fehlt im Tresor: es kommt aus der Sicherung zurück und wird genannt; die heilen bleiben im Tresor. Fällt der Tresor mittendrin weg: Abbruch, Register unverändert. Tresor zu: gesagt, nichts kopiert", async () => {
  const f = await akte(3), ssd = fs("SSD"); await sichern(f, ssd, "2026-12-20T10:00:00.000Z"); const d = (await readIndex(f.root)).documents, id = new URL(d[1].storedPath).pathname.slice(1), rette = nativ.dateien.get(`tresor-a/${id}`);
  nativ.status = "gesperrt"; const p = await vault.sicherungProben(ssd.root, f.root), zu = await vault.sicherungEinlesen(p.handle, f.root); nativ.status = "offen"; assert.ok(zu.warnungen.some((w) => /Tresor ist zu/.test(w))); assert.deepEqual(imOrdner(f), []);
  const lesen = huelle.lesen, stand = (await readIndex(f.root)).revision; huelle.lesen = async () => { nativ.status = "nicht_erreichbar"; throw new Error("weg"); };
  await assert.rejects(() => vault.sicherungEinlesen(p.handle, f.root), /nicht erreichbar/); huelle.lesen = lesen; nativ.status = "offen"; assert.equal((await readIndex(f.root)).revision, stand); assert.deepEqual(imOrdner(f), []);
  nativ.dateien.delete(`tresor-a/${id}`); const r = await vault.sicherungEinlesen(p.handle, f.root); assert.equal(r.kopiert, 1); assert.ok(r.warnungen.some((w) => /nicht lesbar und liegt jetzt/.test(w)), r.warnungen.join());
  const n = (await readIndex(f.root)).documents; assert.equal(n.filter((x) => x.storedPath.startsWith("pro-tresor:")).length, 2); for (const x of n) assert.match(await (await vault.readLocalDocumentFile(f.root, x.id)).text(), /^Erfundener Brief/); nativ.dateien.set(`tresor-a/${id}`, rette);
});
for (const tresor of [true, false]) await probe(`„Aus der Sicherung“ gewählt, dort andere Fassung der Datei (${tresor ? "Original im Tresor" : "Original im Aktenordner"}): die Unterlage zeigt die Datei der Sicherung, die hiesige bleibt liegen`, async () => {
  const f = await akte(1, tresor), ssd = fs("SSD"), b = await sichern(f, ssd, "2026-12-20T10:00:00.000Z"), o = ssd.root.inhalt.get(b.folderName), reg = o.inhalt.get("Familienakte_Register.json"), man = o.inhalt.get("Vollsicherung_Manifest.json");
  const x = JSON.parse(reg.bytes.toString()), m = JSON.parse(man.bytes.toString()), neu = Buffer.from("Andere erfundene Fassung"); let ordner = o.inhalt.get("Dateien"); for (const t of m.files[0].path.split("/")) ordner = ordner.inhalt.get(t); ordner.bytes = neu;
  Object.assign(m.files[0], { checksum: summe(neu), sizeBytes: neu.length }); Object.assign(x.documents[0], { checksum: summe(neu), sizeBytes: neu.length }); reg.bytes = Buffer.from(JSON.stringify(x, null, 2)); m.registerChecksum = summe(reg.bytes); man.bytes = Buffer.from(JSON.stringify(m));
  const p = await vault.sicherungProben(ssd.root, f.root); assert.equal(p.zusammen.konflikte.length, 1); const id = x.documents[0].id, alt = (await readIndex(f.root)).documents[0].storedPath;
  await vault.sicherungEinlesen(p.handle, f.root, { [p.zusammen.konflikte[0].schluessel]: "dort" });
  assert.equal(await (await vault.readLocalDocumentFile(f.root, id)).text(), "Andere erfundene Fassung"); if (!tresor) assert.match(f.root.find(alt).bytes.toString(), /^Erfundener Brief/); assert.deepEqual((await sichern(f, fs("SSD 2"), "2026-12-21T10:00:00.000Z")).fehlen, []);
});
console.log(`Einlesen bei Originalen im Tresor (2.28.146): ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
