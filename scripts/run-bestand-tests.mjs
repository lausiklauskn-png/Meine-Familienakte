// Leerer Speicher und verlorenes Verzeichnis (29.12.2026). Bis 2.28.150: fehlte nur Familienakte_Register.json, begann die Akte still neu, und sechs Schreibvorgänge verdrängten alle
// guten Registersicherungen, obwohl die Dateien noch dalagen. Echter Speichercode, Akte im Arbeitsspeicher, alle Daten erfunden.
// Gegenprobe (--gegenprobe): alter Stand über __bestandAlt – muss rot werden.
import assert from "node:assert/strict";
import { fs } from "./_akte-im-speicher.mjs";
globalThis.akteZeiten = true; globalThis.__rettungPausen = [10, 20, 40]; globalThis.addEventListener ??= () => {}; globalThis.removeEventListener ??= () => {}; globalThis.dispatchEvent ??= () => true;
if (process.argv.includes("--gegenprobe")) globalThis.__bestandAlt = true;
const b = await import("../lib/bestand.ts"), vault = await import("../app/local-vault.ts"); const { readIndex, writeIndex } = vault.vaultInternalsForTests;
const W = "Me_Myself_and_I_Familienakte", R = `${W}/00_Register`, HAUPT = "Familienakte_Register.json";
let gruen = 0, rot = 0;
const probe = async (name, fn) => { try { await fn(); console.log(`🟢 ${name}`); gruen++; } catch (e) { console.log(`🔴 ${name}: ${String(e.message).slice(0, 300)}`); rot++; } };
const brief = (n) => new File([`Erfundener Brief ${n}`], `Brief-${n}.txt`, { type: "text/plain" });
const warten = (ms) => new Promise((r) => setTimeout(r, ms));
/** Alles, was daliegt, ist „von gestern“ – frisch Geschriebenes zählt sonst (richtig) nicht als Verlust. */
const altern = (o) => { for (const e of o.inhalt.values()) { if (e.kind === "directory") altern(e); else e.zeit = Date.now() - 864e5; } };
const neueAkte = async (n, name = "Browser-Tresor") => { localStorage.removeItem("familienakte-bestand-v1"); const f = fs(name); await writeIndex(f.root, await readIndex(f.root)); for (let i = 1; i <= n; i++) { await vault.saveLocalDocument(f.root, brief(i), { category: "Sonstiges", documentDate: "2026-11-01", notes: null }); await warten(2); } altern(f.root); return f; };
/** Neu gestartet: derselbe Ordner, ein neuer Griff – nichts im Arbeitsspeicher gemerkt. */
const neuGestartet = (f) => { const g = fs(f.root.name); g.root.inhalt = f.root.inhalt; return g; };
const termin = async (h, i) => { const x = await readIndex(h); x.records.push({ id: `task-${i}`, recordType: "task", status: "offen", createdAt: "2026-12-29T10:00:00.000Z", updatedAt: "2026-12-29T10:00:00.000Z", data: { title: `Erfundener Termin ${i}`, dueAt: "2099-01-05" } }); x.auditLog.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), action: "Termin angelegt", details: "" }); await writeIndex(h, x); };
const sicherungen = (f) => [...f.root.find(`${R}/Sicherungen`).inhalt.values()].map((x) => JSON.parse(Buffer.from(x.bytes).toString()).documents.length);
const dateien = (f) => { const s = []; const lauf = (o, p) => { for (const e of o.inhalt.values()) { if (e.kind === "directory") lauf(e, `${p}${e.name}/`); else s.push(p + e.name); } }; lauf(f.root.find(`${W}/01_Dokumente`), ""); return s.sort(); };
const code = (p) => p.then(() => "ging", (e) => e.code || e.message);

await probe("Verzeichnis fehlt: die Akte gilt nicht als neu, Lesen und Schreiben weisen ab, Registersicherungen und Dateien bleiben", async () => {
  const f = await neueAkte(12); f.root.find(R).inhalt.delete(HAUPT); const g = neuGestartet(f), vorher = sicherungen(g);
  assert.equal(await code(readIndex(g.root)), "REGISTER_FEHLT"); for (let i = 0; i < 7; i++) assert.equal(await code(termin(g.root, i)), "REGISTER_FEHLT");
  assert.ok(Math.max(...sicherungen(g)) >= 11, `Registersicherungen: ${sicherungen(g)}`); assert.deepEqual(sicherungen(g), vorher); assert.equal(dateien(g).length, 12);
});
await probe("Zurückholen: letzter Stand aus der Registersicherung und die eine Datei, die er nicht kennt; nichts verschoben, nichts gelöscht, danach schreibt die Akte wieder", async () => {
  const f = await neueAkte(12); f.root.find(R).inhalt.delete(HAUPT); const g = neuGestartet(f), vorher = dateien(g), s = sicherungen(g).length, lage = await vault.registerRettung(g.root);
  assert.equal(lage.fehlt, true); assert.equal(lage.stand.unterlagen, 11); assert.equal(lage.dateien, 1); assert.equal(vault.rettungLage(), "offen");
  const r = await vault.registerZurueckholen(g.root); assert.deepEqual([r.unterlagen, r.dateien], [11, 1]); assert.equal(vault.rettungLage(), "frei");
  const x = await readIndex(g.root); assert.equal(x.documents.length, 12); for (const d of x.documents) assert.match(await (await vault.readLocalDocumentFile(g.root, d.id)).text(), /^Erfundener Brief \d+$/);
  assert.deepEqual(dateien(g), vorher); assert.ok(sicherungen(g).length >= s); await termin(g.root, 1); assert.equal((await readIndex(g.root)).records.length, 1);
});
await probe("Schon passiert: ein fast leeres Verzeichnis mit neuen Terminen, daneben volle Stände. Beim ersten Schreiben ist Schluss; Zurückholen behält die Termine", async () => {
  const f = await neueAkte(12); globalThis.__bestandAlt = true; f.root.find(R).inhalt.delete(HAUPT); await termin(f.root, 1); await termin(f.root, 2); if (!process.argv.includes("--gegenprobe")) delete globalThis.__bestandAlt; altern(f.root); localStorage.removeItem("familienakte-bestand-v1");
  const g = neuGestartet(f), roh = JSON.stringify([...g.root.find(R).inhalt.keys()]); assert.equal((await readIndex(g.root)).documents.length, 0); assert.equal(await code(termin(g.root, 3)), "REGISTER_RETTUNG"); assert.equal(JSON.stringify([...g.root.find(R).inhalt.keys()]), roh);
  const l = await vault.registerRettung(g.root); assert.equal(l.fehlt, false); assert.equal(l.stand.unterlagen, 11); await vault.registerZurueckholen(g.root);
  const x = await readIndex(g.root); assert.equal(x.documents.length, 12); assert.deepEqual(x.records.map((r) => r.id).sort(), ["task-1", "task-2"]); assert.equal(await code(termin(g.root, 3)), "ging");
});
await probe("Alle vollen Stände verdrängt (sieben Schreibvorgänge der alten Fassung): die Dateien selbst werden gefunden und wieder aufgenommen, mit Name, Tag, Bereich und demselben Volltext", async () => {
  const f = await neueAkte(4), lang = "Erfundener langer Text. ".repeat(400), d0 = (await readIndex(f.root)).documents[0]; await vault.dokumentVolltextSetzen(f.root, d0.id, lang, "genau");
  globalThis.__bestandAlt = true; f.root.find(R).inhalt.delete(HAUPT); for (let i = 0; i < 7; i++) { await termin(f.root, i); await warten(2); } if (!process.argv.includes("--gegenprobe")) delete globalThis.__bestandAlt; altern(f.root); localStorage.removeItem("familienakte-bestand-v1");
  assert.deepEqual(sicherungen(f), [0, 0, 0, 0, 0]); const g = neuGestartet(f), l = await vault.registerRettung(g.root); assert.equal(l.stand, null); assert.equal(l.dateien, 4);
  const r = await vault.registerZurueckholen(g.root); assert.deepEqual([r.unterlagen, r.dateien], [0, 4]); const x = await readIndex(g.root); assert.equal(x.documents.length, 4); assert.equal(x.records.length, 7);
  assert.ok(x.documents.every((d) => d.category === "Sonstiges" && d.documentDate === "2026-11-01" && /^Brief-\d\.txt$/.test(d.originalName))); const t = await vault.dokumentVolltext(g.root, x.documents.find((d) => d.id === d0.id)); assert.equal(String(t?.text ?? t).trim(), lang.trim());
});
await probe("Eine PDF mit geordneten Seiten wurde bei leerem Verzeichnis weggeräumt: ihr Original gilt mit der ursprünglichen Seitenfolge, nichts zählt als verloren", async () => {
  const f = await neueAkte(3), x = await readIndex(f.root), d = x.documents[0], echt = { ...d }; Object.assign(d, { original: { pfad: d.storedPath, name: d.originalName, mimeType: d.mimeType, sizeBytes: d.sizeBytes, checksum: d.checksum, am: "2026-12-01T10:00:00.000Z" }, storedPath: `${W}/01_Dokumente/Sonstiges/PDF_${d.id.slice(0, 8)}_${"a".repeat(24)}.pdf`, checksum: "b".repeat(64), sizeBytes: 99, seitenFolge: [1, 0], textAuszug: "Seite zwei\fSeite eins" });
  await writeIndex(f.root, x); await termin(f.root, 1); f.root.find(R).inhalt.delete(HAUPT); altern(f.root); const g = neuGestartet(f), z = await vault.registerZurueckholen(g.root); assert.deepEqual([z.unterlagen, z.dateien, z.urspruenglich, z.ohneDatei], [3, 0, 1, 0]);
  const n = (await readIndex(g.root)).documents.find((y) => y.id === d.id); assert.equal(n.storedPath, echt.storedPath); assert.equal(n.checksum, echt.checksum); assert.equal(n.seitenFolge, undefined); assert.equal(n.original, undefined); assert.equal(n.textAuszug, "Seite eins\fSeite zwei"); assert.match(await (await vault.readLocalDocumentFile(g.root, d.id)).text(), /^Erfundener Brief/); assert.match(b.geholtSatz(z), /ursprüngliche Seitenfolge/);
});
await probe("Abbruch zwischen TEMP und Ersetzen: die TEMP-Datei ist der jüngste Stand, kommt zurück und wird nie als alter Rest weggeräumt", async () => {
  const f = await neueAkte(5), o = f.root.find(R); o.inhalt.set("Familienakte_Register_TEMP_x.json", o.inhalt.get(HAUPT)); o.inhalt.get(HAUPT).name = "Familienakte_Register_TEMP_x.json"; o.inhalt.delete(HAUPT); o.inhalt.delete("Sicherungen");
  const g = neuGestartet(f), l = await vault.registerRettung(g.root); assert.equal(l.stand.unterlagen, 5); assert.equal(l.dateien, 0); await vault.registerZurueckholen(g.root); assert.equal((await readIndex(g.root)).documents.length, 5); assert.ok(o.inhalt.has("Familienakte_Register_TEMP_x.json"));
});
await probe("Registersicherungen: ein leeres verdrängt nie das volle, auch wenn die Akte ohne Nachfrage weiterschreibt; von Hand Gelöschtes verschwindet dagegen wie bisher", async () => {
  const jetzt = "2026-12-29T12:00:00.000Z", z = (n, am) => ({ name: `r-${am}`, n, am });
  assert.deepEqual(b.registerWeg([z(12, "2026-12-28"), z(11, "2026-12-27")], 0, undefined), ["r-2026-12-27"]); assert.deepEqual(b.registerWeg([z(12, "2026-12-28")], 0, jetzt), ["r-2026-12-28"]); assert.deepEqual(b.registerWeg([z(12, "2026-12-28")], 11, undefined), ["r-2026-12-28"]); assert.deepEqual(b.registerWeg([z(null, "2026-12-28")], 3, undefined), []);
  const f = await neueAkte(6), ids = (await readIndex(f.root)).documents.map((d) => d.id); await vault.dokumenteAussortieren(f.root, ids); await vault.dokumenteEndgueltigLoeschen(f.root, ids); for (let i = 0; i < 6; i++) { await termin(f.root, i); await warten(2); }
  assert.deepEqual(sicherungen(f), [0, 0, 0, 0, 0], "nach eigenem Löschen bleibt kein alter Stand mit den gelöschten Unterlagen liegen"); assert.equal(await vault.registerRettung(neuGestartet(f).root), null);
});
await probe("Verzeichnis nur kurz nicht da (andere App schreibt viel): keine 0, kein Schreiben, keine Rettung; kommt es wieder, geht es von selbst weiter – auch noch nach der Meldung", async () => {
  const f = await neueAkte(6), o = f.root.find(R), haupt = o.inhalt.get(HAUPT), weg = () => o.inhalt.delete(HAUPT), da = () => o.inhalt.set(HAUPT, haupt); let g = neuGestartet(f);
  weg(); setTimeout(da, 35); assert.equal(await vault.registerRettung(g.root), null); assert.equal(vault.rettungLage(), "frei"); assert.equal((await readIndex(g.root)).documents.length, 6);
  weg(); g = neuGestartet(f); const l = await vault.registerRettung(g.root); assert.equal(l.fehlt, true); assert.equal(await code(termin(g.root, 1)), "REGISTER_FEHLT"); let frei = false; vault.rettungAbwarten(g.root).then(() => { frei = true; }); da(); await warten(150); assert.equal(vault.rettungLage(), "frei"); assert.ok(!b.bestandLesen(localStorage.getItem("familienakte-bestand-v1")).verloren); await warten(20); assert.ok(frei || !globalThis.window.addEventListener.length);
  weg(); g = neuGestartet(f); await vault.registerRettung(g.root); da(); const z = await vault.registerZurueckholen(g.root); assert.equal(z.wiederDa, true); assert.equal((await readIndex(g.root)).documents.length, 6); assert.match(b.geholtSatz(z), /wieder da/);
});
await probe("Dateispeicher ganz leer: die Akte gilt nicht als neu und schreibt nichts; eine Sicherung lässt sich trotzdem einlesen, danach ist sie frei", async () => {
  const f = await neueAkte(5), ssd = fs("SSD"); await vault.writeFullFamilyBackup({ source: f.root, destination: ssd.root, appVersion: "2.28.151", passwort: null }); const g = fs("Browser-Tresor"); assert.equal((await vault.registerRettung(fs("Browser-Tresor").root)).fehlt, true, "auch ohne jeden Ordner");
  assert.equal(await code(termin(g.root, 1)), "REGISTER_FEHLT"); const l = await vault.registerRettung(g.root); assert.deepEqual([l.fehlt, l.stand, l.dateien, l.vorher], [true, null, 0, 5]);
  const p = await vault.sicherungProben(ssd.root, g.root); const r = await vault.sicherungEinlesen(p.handle, g.root); assert.equal(r.kopiert, 5); assert.equal((await readIndex(g.root)).documents.length, 5); assert.equal(vault.rettungLage(), "frei"); assert.equal(await code(termin(g.root, 1)), "ging");
});
await probe("Verzeichnis voll aus einem älteren Backup, daneben Dateien von vor dem Verlust: gleiche Inhalte zählen nicht, nur die zwei neuen werden angeboten, von Hand Sortiertes bleibt", async () => {
  const f = await neueAkte(6), ssd = fs("SSD"); await vault.writeFullFamilyBackup({ source: f.root, destination: ssd.root, appVersion: "2.28.149", passwort: null }); for (const i of [7, 8]) await vault.saveLocalDocument(f.root, brief(i), { category: "Sonstiges", documentDate: "2026-12-28", notes: null, titel: `Erfundener Titel ${i}` });
  const s = f.root.find(`${W}/01_Dokumente/Sonstiges`), eins = [...s.inhalt.values()][0], kopie = fs("x").root; await (await (await kopie.getFileHandle("2026-11-01_abcdef12_Brief-1.txt", { create: true })).createWritable()).close(); const k = kopie.inhalt.get("2026-11-01_abcdef12_Brief-1.txt"); k.bytes = eins.bytes; s.inhalt.set(k.name, k); // derselbe Inhalt unter anderem Namen
  globalThis.__bestandAlt = true; f.root.find(R).inhalt.delete(HAUPT); f.root.find(R).inhalt.delete("Sicherungen"); await termin(f.root, 1); const p = await vault.sicherungProben(ssd.root, f.root); await vault.sicherungEinlesen(p.handle, f.root, {}, p.zusammen?.revision); const x = await readIndex(f.root); assert.equal(x.documents.length, 6); x.documents[2].category = "Archiv"; x.documents[2].titel = "Von Hand"; await writeIndex(f.root, x); if (!process.argv.includes("--gegenprobe")) delete globalThis.__bestandAlt; altern(f.root); localStorage.removeItem("familienakte-bestand-v1");
  const g = neuGestartet(f), roh = JSON.stringify(await readIndex(g.root)); assert.equal(await vault.registerRettung(g.root), null); assert.equal(vault.rettungLage(), "frei"); const n = await vault.nachtragPruefen(g.root); assert.equal(n?.dateien, 2); assert.equal(JSON.stringify(await readIndex(g.root)), roh, "nachsehen ändert nichts");
  assert.deepEqual(await vault.nachtragAufnehmen(g.root), { dateien: 2, mitEintrag: 0 }); const y = await readIndex(g.root); assert.equal(y.documents.length, 8); assert.deepEqual([y.documents.find((d) => d.id === x.documents[2].id)].map((d) => [d.category, d.titel])[0], ["Archiv", "Von Hand"]); assert.equal(await vault.nachtragPruefen(g.root), null);
});
await probe("Dieselbe Lage mit einem früheren Stand daneben: die neuen Dateien bringen Titel und Zuordnung mit; „So lassen“ fragt nicht wieder", async () => {
  const f = await neueAkte(6), h = await readIndex(f.root); await vault.saveLocalDocument(f.root, brief(7), { category: "Archiv", documentDate: "2026-12-28", notes: "Erfundene Notiz", titel: "Erfundener Titel 7" }); const alt = await readIndex(f.root); h.revision = alt.revision; h.auditLog = [{ id: "anders", at: "2026-12-29T10:00:00.000Z", action: "Backup eingelesen", details: "" }];
  globalThis.__bestandAlt = true; await writeIndex(f.root, h); if (!process.argv.includes("--gegenprobe")) delete globalThis.__bestandAlt; altern(f.root); localStorage.removeItem("familienakte-bestand-v1"); let g = neuGestartet(f); assert.equal(await vault.registerRettung(g.root), null); assert.equal((await vault.nachtragPruefen(g.root))?.dateien, 1);
  await vault.nachtragLassen(g.root); assert.equal(await vault.nachtragPruefen(neuGestartet(f).root), null); assert.deepEqual(await vault.nachtragAufnehmen(g.root), { dateien: 1, mitEintrag: 1 }); const d = (await readIndex(g.root)).documents.find((q) => q.titel === "Erfundener Titel 7"); assert.deepEqual([d.category, d.notes], ["Archiv", "Erfundene Notiz"]);
});
await probe("Kein Fehlalarm: neue Akte, gewöhnliche Akte, gerade laufendes erstes Ablegen; die Lage ist erst „ungeklärt“ und dann „frei“", async () => {
  localStorage.removeItem("familienakte-bestand-v1"); const f = fs("Browser-Tresor"); assert.equal(await vault.registerRettung(f.root), null); await Promise.all([1, 2, 3].map((i) => vault.saveLocalDocument(f.root, brief(i), { category: "Sonstiges", documentDate: "2026-11-01", notes: null }).catch(() => null)));
  assert.ok((await readIndex(f.root)).documents.length >= 1); const g = await neueAkte(3); localStorage.removeItem("familienakte-bestand-v1"); assert.equal(await vault.registerRettung(neuGestartet(g).root), null); assert.equal(vault.rettungLage(), "frei"); await vault.rettungAbwarten(g.root);
  const { execFileSync } = await import("node:child_process"); const lage = execFileSync(process.execPath, ["--input-type=module", "-e", `await import("${new URL("./_akte-im-speicher.mjs", import.meta.url)}"); const v = await import("${new URL("../app/local-vault.ts", import.meta.url)}"); console.log(v.rettungLage());`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); assert.equal(lage, "ungeklaert");
});
await probe("„Das stimmt so“: nichts wird gelöscht, die Akte schreibt wieder und fragt nach dem Neustart nicht noch einmal", async () => {
  const f = await neueAkte(5); f.root.find(R).inhalt.delete(HAUPT); const g = neuGestartet(f), s = dateien(g).length; assert.equal((await vault.registerRettung(g.root)).fehlt, true); await vault.bestandBestaetigen(g.root); assert.equal(await code(termin(g.root, 1)), "ging"); assert.equal(dateien(g).length, s);
  localStorage.removeItem("familienakte-bestand-v1"); assert.equal(await vault.registerRettung(neuGestartet(g).root), null);
});
await probe("Merker: weniger durch Löschen ist gewollt, weniger ohne Schreiben ein Verlust; dann sichert nichts von selbst, und keine Sicherung von davor darf weg", async () => {
  const T = (n) => `2026-12-29T0${n}:00:00.000Z`; let m = b.bestandGeschrieben(null, 0, 12, T(1)); m = b.bestandGeschrieben(m, 12, 11, T(2)); assert.equal(m.weniger, T(2)); assert.ok(!m.verloren); assert.ok(b.darfSelbstSichern(11, m, 12));
  const v = b.bestandGeschrieben(b.bestandGeschrieben(null, 0, 12, T(1)), 0, 0, T(3)); assert.deepEqual(v.verloren, { n: 12, am: T(3) }); assert.ok(!b.darfSelbstSichern(0, v, null)); assert.ok(!b.darfSelbstSichern(0, null, 12)); assert.ok(b.darfSelbstSichern(12, v, null), "nach dem Zurückholen wieder");
  const alt = (x) => b.altePasst({ neu: 0, alt: 12, altErstellt: T(2), bestand: v, ...x }); assert.equal(alt({}), false); assert.equal(alt({ neu: 20 }), false, "auch viele neue Unterlagen ersetzen die alte Sicherung nicht"); assert.equal(alt({ neu: 20, altErstellt: T(4) }), true); assert.equal(alt({ bestand: null }), false); assert.equal(alt({ neu: 12, bestand: m }), true); assert.equal(alt({ neu: 0, alt: null, bestand: null }), false);
  assert.equal(b.zahlAusFingerabdruck("2026|64|900"), 64); assert.equal(b.zahlAusFingerabdruck("f"), null); assert.equal(b.zurueckgeholt(v, 12), true); assert.equal(b.zurueckgeholt(v, 3), false);
});
console.log(`\nLeerer Speicher: ${gruen} grün, ${rot} rot`); process.exit(rot ? 1 : 0);
