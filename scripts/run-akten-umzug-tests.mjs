// Umzug der ganzen Akte in den gemeinsamen Tresor (2.28.145, Punkt 4; ausgeblendet). Kern app/local-vault.ts mit zwei gestellten Tresoren A (bisher) und B (gemeinsam).
// Bedingungen: umgestellt wird nur, wenn ALLES kopiert und zurückgelesen ist · während des Kopierens Abgelegtes kommt mit · im alten Tresor ändert sich nichts ·
// hartes Ende an JEDER Stelle, voller Speicher, Karte weg, zweiter Versuch: jede Unterlage bleibt immer lesbar. Alle Daten erfunden.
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
    if (tot()) throw new Error("TOT"); if (this.dir.fs.fail.delete(this.name)) throw new DOMException("Probe: Speicher voll", "QuotaExceededError");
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
/** Hartes Ende: ab dem n-ten Schritt (nativer Aufruf oder Schreiben einer Datei) antwortet nichts mehr. */
const T = { schritt: 0, endeBei: Infinity, tresor: {}, voll: Infinity, weg: null, falsch: null, beim: null };
const tot = () => ++T.schritt >= T.endeBei;
const offen = (id) => { const t = T.tresor[id]; if (!t || T.weg === id) throw Object.assign(new Error("weg"), { code: "FA_TRESOR_NICHT_ERREICHBAR" }); return t; };
globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => "android", Plugins: { FamilienakteTresor: {
  zustand: async () => ({ status: "offen", id: "tresor-a", uebergabeOrt: { id: "tresor-b", status: T.weg === "tresor-b" ? "nicht_erreichbar" : "offen" } }),
  speichern: async (a) => { if (tot()) throw new Error("TOT"); const t = offen(a.vaultId), bytes = Buffer.from(a.data, "base64"), sha256 = summe(bytes), entryId = `e-${sha256.slice(0, 36)}`;
    if (a.vaultId === "tresor-b") { await T.beim?.(a); if (!t.has(entryId) && t.size >= T.voll) throw Object.assign(new Error("voll"), { code: "TRESOR_ORDNER_NICHT_ERREICHBAR" }); }
    t.set(entryId, T.falsch === a.name ? Buffer.from("halb") : bytes); return { vaultId: a.vaultId, entryId, sha256, size: bytes.length }; },
  lesen: async (a) => { if (tot()) throw new Error("TOT"); const b = offen(a.vaultId).get(a.entryId); if (!b) throw new Error("fehlt"); return { data: b.toString("base64") }; },
} } };
const vault = await import("../app/local-vault.ts"); const { readIndex, writeIndex } = vault.vaultInternalsForTests;
const frisch = async () => { Object.assign(T, { schritt: 0, endeBei: Infinity, tresor: { "tresor-a": new Map(), "tresor-b": new Map() }, voll: Infinity, weg: null, falsch: null, beim: null });
  const f = fs(); await writeIndex(f.root, await readIndex(f.root)); await vault.setProDocumentVault(f.root, "tresor-a");
  for (let i = 1; i <= 4; i++) await ablegen(f, i); return f; };
const ablegen = (f, i) => vault.saveLocalDocument(f.root, new File([`Erfundener Brief ${i}`], `Brief-${i}.txt`, { type: "text/plain", lastModified: 1 }), { category: "Archiv", documentDate: "2026-11-01", notes: null, titel: `Brief ${i}`,
  ...(i === 2 ? { textAuszug: "Text ".repeat(20), volltext: { text: `Voller Text ${i} `.repeat(2000), quelle: "eingang" } } : {}), ...(i === 3 ? { scanOriginals: [new File(["Erfundenes Foto"], "Foto.jpg", { type: "image/jpeg" })] } : {}) });
const wo = async (f) => { const i = await readIndex(f.root), je = (id) => JSON.stringify(i.documents.map((d) => ({ ...d, storageLocations: null }))).split(`pro-tresor://${id}/`).length - 1; return { a: je("tresor-a"), b: je("tresor-b"), n: i.documents.length, neu: i.proTresorId, offen: !!i.aktenUmzug }; };
/** Jede Unterlage lässt sich öffnen, mit richtigem Inhalt – samt vollem Text und Scan-Foto. */
const alleLesbar = async (f, n) => { const i = await readIndex(f.root); assert.equal(i.documents.length, n); for (const d of i.documents) { assert.equal(await (await vault.readLocalDocumentFile(f.root, d.id)).text(), `Erfundener ${d.titel}`); if (d.volltext) assert.match(await vault.dokumentVolltext(f.root, d).then((x) => typeof x === "string" ? x : JSON.stringify(x)), /Voller Text 2/); } };
const umziehen = (f, o) => vault.akteInTresorUmziehen(f.root, "tresor-a", "tresor-b", o), abschluss = (f, neu = async () => {}) => vault.aktenUmzugAbschliessen(f.root, neu);
const stand = (id) => JSON.stringify([...T.tresor[id]].map(([k, b]) => [k, summe(b)]));
let gruen = 0, rot = 0;
async function probe(name, fn) { try { const x = await fn(); console.log(`🟢 ${name}${x ? ` – ${x}` : ""}`); gruen++; } catch (e) { console.log(`🔴 ${name}: ${String(e.stack).slice(0, 700)}`); rot++; } }

await probe("Alles zieht um (Original, voller Text, Scan-Foto), danach zeigt kein Verweis mehr auf den alten; neue Unterlagen gehen in den neuen; der alte ist unverändert", async () => {
  const f = await frisch(), vorher = stand("tresor-a"), geaendert = (await readIndex(f.root)).documents.map((d) => d.updatedAt).join(); const w = await wo(f); assert.equal(w.a, 10, JSON.stringify(w)); const r = await umziehen(f); assert.deepEqual(r, { dateien: 6, unterlagen: 4 });
  assert.deepEqual(await wo(f), { a: 0, b: 10, n: 4, neu: "tresor-b", offen: true }); assert.equal(stand("tresor-a"), vorher); assert.equal((await readIndex(f.root)).documents.map((d) => d.updatedAt).join(), geaendert); await alleLesbar(f, 4);
  await ablegen(f, 5); assert.equal((await wo(f)).a, 0); T.weg = "tresor-a"; await alleLesbar(f, 5);
});
await probe("Hartes Ende an jeder Stelle: danach ist jede Unterlage lesbar, umgestellt ist alles oder nichts, der alte Tresor unverändert; der zweite Versuch läuft durch", async () => {
  let n = 0, nichts = 0, alles = 0; const probelauf = await frisch(); const s0 = T.schritt; await umziehen(probelauf); const schritte = T.schritt - s0;
  for (let k = 1; k <= schritte + 1; k++) {
    const f = await frisch(), vorher = stand("tresor-a"); T.endeBei = T.schritt + k; await umziehen(f).catch(() => undefined); T.endeBei = Infinity; n++;
    const w = await wo(f); assert.ok((w.a === 10 && w.b === 0 && w.neu === "tresor-a" && !w.offen) || (w.a === 0 && w.b === 10 && w.neu === "tresor-b" && w.offen), `Stelle ${k}: ${JSON.stringify(w)}`); if (w.a) nichts++; else alles++;
    await alleLesbar(f, 4); assert.equal(stand("tresor-a"), vorher); if (w.a) await umziehen(f); assert.deepEqual(await wo(f), { a: 0, b: 10, n: 4, neu: "tresor-b", offen: true }); await alleLesbar(f, 4);
  }
  assert.ok(nichts > 10 && alles >= 1); return `${n} Stellen, davon ${nichts} „nichts umgestellt“`;
});
for (const [wie, an] of [["Speicher voll nach 3 Dateien", () => { T.voll = 3; }], ["Karte weg nach 2 Dateien", () => { let n = 0; T.beim = () => { if (++n > 2) { T.weg = "tresor-b"; throw Object.assign(new Error("weg"), { code: "FA_TRESOR_NICHT_ERREICHBAR" }); } }; }], ["eine Datei kommt verändert an", () => { T.falsch = "Brief-3.txt"; }], ["ein Original im alten Tresor ist nicht lesbar", () => { T.tresor["tresor-a"].delete([...T.tresor["tresor-a"].keys()][0]); }]])
  await probe(`${wie}: nichts wird umgestellt, die Meldung sagt es; danach geht der zweite Versuch`, async () => {
    const f = await frisch(), heil = new Map(T.tresor["tresor-a"]); an(); await assert.rejects(umziehen(f), /nicht fertig: \d+ von 6 .*nichts umgestellt.*arbeitet weiter/); assert.deepEqual(await wo(f), { a: 10, b: 0, n: 4, neu: "tresor-a", offen: false });
    Object.assign(T, { voll: Infinity, weg: null, falsch: null, beim: null }); T.tresor["tresor-a"] = heil; await alleLesbar(f, 4); assert.equal((await umziehen(f)).dateien, 6); await alleLesbar(f, 4);
  });
await probe("Anhalten: nichts umgestellt, kein Erfolg gemeldet", async () => { const f = await frisch(), c = new AbortController(); let n = 0; T.beim = () => { if (++n === 3) c.abort(); }; await assert.rejects(umziehen(f, { abbruch: c.signal }), /Von dir angehalten/); assert.equal((await wo(f)).a, 10); });
await probe("Während des Kopierens abgelegt: die neue Unterlage kommt mit (auch wenn sie nach der letzten Datei kommt)", async () => {
  for (const bei of [1, 6]) { const f = await frisch(); let n = 0; T.beim = async () => { if (++n === bei) { await ablegen(f, 7); } }; const r = await umziehen(f); T.beim = null; assert.equal(r.unterlagen, 5); assert.equal((await wo(f)).a, 0); await alleLesbar(f, 5); }
});
await probe("Ablegen, das vor dem Umstellen begann und erst danach ins Register schreibt: der Nachzügler wird beim Abschließen geholt, der Umzug gilt erst dann als fertig", async () => {
  const f = await frisch(); await umziehen(f); const spaet = await readIndex(f.root); spaet.proTresorId = "tresor-a"; await writeIndex(f.root, spaet); await ablegen(f, 8); const w = await wo(f); assert.equal(w.a > 0, true); const i = await readIndex(f.root); i.proTresorId = "tresor-b"; await writeIndex(f.root, i);
  let arbeitsplatz = 0; assert.equal(await abschluss(f, async () => { arbeitsplatz++; }), false); assert.equal(arbeitsplatz, 1); assert.deepEqual(await wo(f), { a: 0, b: w.a + w.b, n: 5, neu: "tresor-b", offen: true }); await alleLesbar(f, 5);
  const j = await readIndex(f.root); j.aktenUmzug.am = new Date(Date.now() - 11 * 60_000).toISOString(); await writeIndex(f.root, j); assert.equal(await abschluss(f), true); assert.equal((await wo(f)).offen, false); assert.equal(await abschluss(f), true);
});
await probe("Letzter Schritt scheitert (neuer Tresor wird nicht Arbeitsplatz): alles bleibt lesbar, der Merker steht, der nächste Versuch schließt ab", async () => {
  const f = await frisch(); await umziehen(f); await assert.rejects(abschluss(f, async () => { throw new Error("nicht gespeichert"); }), /nicht gespeichert/); assert.equal((await wo(f)).offen, true); await alleLesbar(f, 4); assert.equal(await abschluss(f), false);
});
await probe("Eine Sicherung trägt den Merker nicht weiter", async () => { const f = await frisch(); await umziehen(f); const ssd = fs("SSD"); const b = await vault.writeFullFamilyBackup({ source: f.root, destination: ssd.root, appVersion: "2.28.145", createdAt: "2026-12-26T10:00:00.000Z" }); const r = JSON.parse(ssd.root.find(`${b.folderName}/Familienakte_Register.json`).bytes.toString()); assert.equal("aktenUmzug" in r, false); assert.equal(r.documents.length, 4); assert.deepEqual(b.fehlen, []); });
console.log(`Umzug der Akte: ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
