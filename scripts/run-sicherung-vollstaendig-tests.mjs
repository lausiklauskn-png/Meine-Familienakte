// 2.28.145 (Auftrag 26.12.2026): „Backup einlesen“ nimmt die jüngste VOLLSTÄNDIGE Sicherung, egal welcher Art, und nennt Datum und Zahl; halbfertige nie. Eine leere oder
// veränderte Datei gilt beim Sichern nicht als vorhanden, und das Einlesen bringt sie zurück. Gegenprobe (--gegenprobe): alter Stand über __sicherungWahlAlt und
// __fehlendeNurPfadAlt – muss rot werden. Alle Daten erfunden.
import assert from "node:assert/strict";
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
    if (this.dir.fs.fail.delete(this.name)) throw new DOMException("Probe: Speicher voll", "QuotaExceededError");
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
if (process.argv.includes("--gegenprobe")) { globalThis.__sicherungWahlAlt = true; globalThis.__fehlendeNurPfadAlt = true; }
const vault = await import("../app/local-vault.ts"), marke = await import("../lib/zweiter-ort.ts");
const { readIndex, writeIndex } = vault.vaultInternalsForTests;
const W = "Me_Myself_and_I_Familienakte", PW = "Erfundenes-Passwort-1";
const brief = (n) => new File([`Erfundener Brief ${n}`], `Brief-${n}.txt`, { type: "text/plain", lastModified: 1 });
const eingabe = { category: "Archiv", documentDate: "2026-11-01", notes: null };
const akteMit = async (n) => { const f = fs(); for (let i = 1; i <= n; i++) await vault.saveLocalDocument(f.root, brief(i), eingabe); return f; };
const sichern = (f, ziel, createdAt, passwort = null, mehr = {}) => vault.writeFullFamilyBackup({ source: f.root, destination: ziel.root, appVersion: "2.28.145", createdAt, passwort, ...mehr });
const selbsttaetig = (erstellt) => { const m = marke.markeBauen({ kennung: "erfunden-1234", ziel: "zweit", erstellt, appVersion: "2.28.145", verschluesselt: false }); return { marke: { name: marke.MARKE_DATEI, anfang: JSON.stringify({ ...m, fertig: false }), fertig: JSON.stringify({ ...m, fertig: true }) } }; };
const dateien = (o) => [...o.inhalt.values()].flatMap((e) => e.kind === "directory" ? dateien(e) : [e]);
let gruen = 0, rot = 0;
async function probe(name, fn) { try { await fn(); console.log(`🟢 ${name}`); gruen++; } catch (e) { console.log(`🔴 ${name}: ${String(e.message).slice(0, 400)}`); rot++; } }

await probe("Jüngste vollständige, egal welcher Art: von Hand lesbar, verschlüsselt, selbsttätig – entschieden nach der Zeit in der Sicherung; Datum und Zahl stehen vorher da", async () => {
  const f = await akteMit(2), ssd = fs("SSD");
  const a = await sichern(f, ssd, "2026-12-20T10:00:00.000Z"), b = await sichern(f, ssd, "2026-12-22T10:00:00.000Z", PW);
  let art = await vault.sicherungArt(ssd.root); assert.equal(art.name, b.folderName); assert.ok(art.verschluesselt); assert.match(art.stand, /^Sicherung vom 22\.12\.2026.* · 2 Dateien$/);
  const c = await sichern(f, ssd, "2026-12-23T10:00:00.000Z", null, selbsttaetig("2026-12-23T10:00:00.000Z"));
  art = await vault.sicherungArt(ssd.root); assert.equal(art.name, c.folderName); assert.match(art.stand, /^Sicherung vom 23\.12\.2026.* · 2 Unterlagen$/); assert.match(art.hinweis, /3 Sicherungen gefunden/);
  assert.notEqual(a.folderName, c.folderName);
});
await probe("Selbsttätige, verschlüsselte Sicherungen (Fund der Privaten Akte 26.12.2026): im Kopf steht der Tag der Einrichtung – es zählt der Tag der Sicherung", async () => {
  const { tresorAnlegen } = await import("../lib/sicherung-krypto.ts"), fest = await tresorAnlegen(PW, { appVersion: "2.28.145", createdAt: "2026-11-11T10:00:00.000Z" });
  const f = await akteMit(2), ssd = fs("SSD"), auto = (am) => sichern(f, ssd, am, null, { tresorFest: { kopf: fest.kopf, daten: fest.daten }, ...selbsttaetig(am) });
  await auto("2026-12-19T10:00:00.000Z"); const hand = await sichern(f, ssd, "2026-12-20T10:00:00.000Z", PW), neu = await auto("2026-12-22T10:00:00.000Z");
  const art = await vault.sicherungArt(ssd.root); assert.equal(art.name, neu.folderName); assert.notEqual(art.name, hand.folderName); assert.equal(art.erstellt, "2026-12-22T10:00:00.000Z"); assert.equal(art.dateien, 2); assert.match(art.stand, /^Sicherung vom 22\.12\.2026/);
  assert.match((await vault.sicherungArt(neu && ssd.root.inhalt.get(neu.folderName))).stand, /^Sicherung vom 22\.12\.2026/, "auch wenn genau dieser Ordner gewählt ist");
});
for (const [wie, kaputt] of [
  ["Manifest leer (App endete beim Schreiben)", (o) => { o.inhalt.get("Vollsicherung_Manifest.json").bytes = new Uint8Array(); }],
  ["Manifest angefangen", (o) => { const m = o.inhalt.get("Vollsicherung_Manifest.json"); m.bytes = m.bytes.slice(0, m.bytes.length >> 1); }],
  ["Kennung sagt „nicht fertig“", (o) => { const m = o.inhalt.get("Zweiter_Ort.json"); m.bytes = Buffer.from(m.bytes.toString().replace('"fertig":true', '"fertig":false')); }],
  ["eine Datei fehlt", (o) => { const d = o.find("Dateien/01_Dokumente/Archiv"); d.inhalt.delete([...d.inhalt.keys()][0]); }],
  ["Verzeichnis fehlt", (o) => { o.inhalt.delete("Familienakte_Register.json"); }],
]) await probe(`Halbfertig wird übergangen: ${wie}`, async () => {
  const f = await akteMit(2), ssd = fs("SSD"); const alt = await sichern(f, ssd, "2026-12-20T10:00:00.000Z"), neu = await sichern(f, ssd, "2026-12-23T10:00:00.000Z", null, selbsttaetig("2026-12-23T10:00:00.000Z"));
  kaputt(ssd.root.inhalt.get(neu.folderName));
  const art = await vault.sicherungArt(ssd.root); assert.equal(art.name, alt.folderName); assert.match(art.hinweis, /1 unvollständige übergangen/);
  const p = await vault.sicherungProben(ssd.root, fs().root); assert.ok(p.ok, p.fehler.join()); assert.equal(p.ordner, alt.folderName);
  ssd.root.inhalt.delete(alt.folderName); await assert.rejects(() => vault.sicherungArt(ssd.root), /unvollständig .*nichts eingelesen/);
});
await probe("Verschlüsselt und halbfertig (eine Geheimdatei fehlt): übergangen, ohne das Passwort zu brauchen", async () => {
  const f = await akteMit(2), ssd = fs("SSD"); const alt = await sichern(f, ssd, "2026-12-20T10:00:00.000Z", PW), neu = await sichern(f, ssd, "2026-12-23T10:00:00.000Z", PW);
  const d = ssd.root.find(`${neu.folderName}/Dateien`); d.inhalt.delete([...d.inhalt.keys()][0]); assert.equal((await vault.sicherungArt(ssd.root)).name, alt.folderName);
});
await probe("Jüngste beschädigt (gleich viele Dateien, eine verändert): die nächstältere heile wird genommen und das steht da; danach wird genau diese eingelesen", async () => {
  const f = await akteMit(2), ssd = fs("SSD"); const alt = await sichern(f, ssd, "2026-12-20T10:00:00.000Z"), neu = await sichern(f, ssd, "2026-12-23T10:00:00.000Z");
  dateien(ssd.root.find(`${neu.folderName}/Dateien`))[0].bytes = Buffer.from("Kaputt");
  const leer = fs(), p = await vault.sicherungProben(ssd.root, leer.root); assert.ok(p.ok, p.fehler.join()); assert.equal(p.ordner, alt.folderName); assert.match(p.hinweis, /beschädigt und übergangen/);
  await sichern(await akteMit(1), ssd, "2026-12-24T10:00:00.000Z"); const r = await vault.sicherungEinlesen(p.handle, leer.root); assert.equal(r.ordner, alt.folderName); assert.equal((await readIndex(leer.root)).documents.length, 2);
});
const akteMitFoto = async () => { const f = await akteMit(3), index = await readIndex(f.root);
  const o = await (await f.root.find(W).getDirectoryHandle("03_Erinnerungsmedien", { create: true })).getDirectoryHandle("00_Unbehandelt", { create: true }), h = await o.getFileHandle("01_abcd1234_Foto.jpg", { create: true }); h.bytes = Buffer.from("Erfundenes Foto");
  index.memoryDrafts.push({ id: "MEMDRAFT-1", originalText: "Erfunden", captureType: "text", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", status: "offen", media: [{ id: "abcd1234-0000", name: "Foto.jpg", mimeType: "image/jpeg", sizeBytes: 15, kind: "foto", order: 0, storedPath: `${W}/03_Erinnerungsmedien/00_Unbehandelt/01_abcd1234_Foto.jpg` }] });
  await writeIndex(f.root, index); return f; };
const verletzen = async (f) => { const d = (await readIndex(f.root)).documents; const h = (x) => f.root.find(x.storedPath); h(d[0]).bytes = new Uint8Array(); h(d[1]).bytes = Buffer.from("Etwas ganz anderes"); f.root.find(`${W}/03_Erinnerungsmedien/00_Unbehandelt`).inhalt.get("01_abcd1234_Foto.jpg").bytes = new Uint8Array(); return d; };
await probe("Sichern: heile Akte meldet nichts; leere Datei, veränderte Datei und leeres Foto werden beim Namen genannt", async () => {
  const f = await akteMitFoto(), ssd = fs("SSD"); assert.deepEqual((await sichern(f, ssd, "2026-12-20T10:00:00.000Z")).fehlen, []);
  await verletzen(f); const r = await sichern(f, ssd, "2026-12-21T10:00:00.000Z"); assert.deepEqual(r.fehlen.map((x) => x.grund).sort(), ["anders", "leer", "leer"]); assert.ok(r.fehlen.some((x) => x.titel === "Foto Foto.jpg (leere Datei)"), JSON.stringify(r.fehlen));
});
await probe("Einlesen bei gleichem Register: leere und fehlende Dateien kommen zurück; eine veränderte bleibt und wird genannt (2.28.146, B2), auf Wunsch kommt sie zurück und die veränderte bleibt daneben liegen", async () => {
  const f = await akteMitFoto(), ssd = fs("SSD"); await sichern(f, ssd, "2026-12-20T10:00:00.000Z"); const d = await verletzen(f);
  const teile = d[2].storedPath.split("/"), name = teile.pop(); f.root.find(teile.join("/")).inhalt.delete(name);
  const p = await vault.sicherungProben(ssd.root, f.root); assert.equal(p.zusammen.zurueck, 3); assert.equal(p.zusammen.veraendert.length, 1); assert.equal(p.zusammen.veraendert[0].titel, d[1].titel || d[1].originalName);
  const r = await vault.sicherungEinlesen(p.handle, f.root); assert.equal(r.zusammengefuehrt.geheilt, 2); assert.equal(r.kopiert, 1); assert.equal(f.root.find(d[1].storedPath).bytes.toString(), "Etwas ganz anderes", "die veränderte Datei wurde ersetzt"); assert.ok(r.warnungen.some((w) => w.includes("Brief") && /blieb, wie es ist/.test(w)), r.warnungen.join());
  const z = await vault.sicherungEinlesen(p.handle, f.root, { [p.zusammen.veraendert[0].schluessel]: "dort" }); assert.equal(z.zusammengefuehrt.geheilt, 1); assert.ok(z.warnungen.some((w) => /liegt daneben als „.*_veraendert-/.test(w)), z.warnungen.join());
  for (const x of d) assert.match(await (await vault.readLocalDocumentFile(f.root, x.id)).text(), /^Erfundener Brief/); assert.equal(f.root.find(`${W}/03_Erinnerungsmedien/00_Unbehandelt/01_abcd1234_Foto.jpg`).bytes.toString(), "Erfundenes Foto");
  assert.ok(dateien(f.root).some((x) => /_veraendert-/.test(x.name) && x.bytes.toString() === "Etwas ganz anderes"), "veränderte Datei weg"); assert.deepEqual((await sichern(f, ssd, "2026-12-22T10:00:00.000Z")).fehlen, []);
});
await probe("Einlesen in die leere Akte brach ab (Dateien da, Register leer): der zweite Versuch läuft durch; eine fremde Datei wird nie überschrieben", async () => {
  const f = await akteMit(3), ssd = fs("SSD"); await sichern(f, ssd, "2026-12-20T10:00:00.000Z"); const ziel = fs(); await writeIndex(ziel.root, await readIndex(ziel.root));
  const pfade = (await readIndex(f.root)).documents.map((x) => x.storedPath); const lege = async (pfad, bytes) => { const t = pfad.split("/"), n = t.pop(); let o = ziel.root; for (const x of t) o = await o.getDirectoryHandle(x, { create: true }); (await o.getFileHandle(n, { create: true })).bytes = bytes; };
  await lege(pfade[0], f.root.find(pfade[0]).bytes); await lege(pfade[1], new Uint8Array()); await vault.sicherungEinlesen(ssd.root, ziel.root); assert.equal((await readIndex(ziel.root)).documents.length, 3); assert.ok(ziel.root.find(pfade[1]).bytes.length);
  const zwei = fs(); await writeIndex(zwei.root, await readIndex(zwei.root)); { const t = pfade[0].split("/"), n = t.pop(); let o = zwei.root; for (const x of t) o = await o.getDirectoryHandle(x, { create: true }); (await o.getFileHandle(n, { create: true })).bytes = Buffer.from("Fremd"); }
  await assert.rejects(() => vault.sicherungEinlesen(ssd.root, zwei.root), /nichts überschrieben/); assert.equal(zwei.root.find(pfade[0]).bytes.toString(), "Fremd");
});
console.log(`Sicherung: jüngste vollständige (2.28.145): ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
