// Umzug der ganzen Akte (weiter ausgeblendet) gegen das echte Tresor-Paket: Kern app/local-vault.ts mit zwei echten Tresoren (Java, Kanon und Adapter der App).
// Hartes Ende an JEDER schreibenden Stelle auf beiden Seiten – im neuen Tresor beim Kopieren, im bisherigen beim Ablegen davor –, mit und ohne Umbenennen; dazu ein in
// 2.28.144 beschädigtes Inhaltsverzeichnis in beiden. Danach: jede Unterlage lesbar, nichts doppelt, nichts gelöscht, fremde Dateien und Briefe unberührt. Alle Daten erfunden.
// `--gegenprobe`: das Heilen im Adapter ausgeschaltet (Stand 2.28.144) → muss rot werden. Braucht java, läuft im Android-Job.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { tmpdir } from "node:os";
import path from "node:path";
import { fs } from "./_akte-im-speicher.mjs";
const GEGEN = process.argv.includes("--gegenprobe"), ziel = mkdtempSync(path.join(tmpdir(), "fa-umzug-klassen-")), basis = "android/app/src/main/java/de/familyprojekt/", test = "android/app/src/test/java/de/familyprojekt/familienakte/";
const adapter = path.join(ziel, "ProTresorAdapter.java"), quelle = readFileSync(`${basis}familienakte/ProTresorAdapter.java`, "utf8"), heilt = "        tresor.heilenErlauben();\n";
assert.ok(quelle.includes(heilt), "Der Adapter schaltet das Heilen ein"); writeFileSync(adapter, GEGEN ? quelle.replace(heilt, "") : quelle);
execFileSync("java", ["com.sun.tools.javac.Main", "-encoding", "UTF-8", "-d", ziel, ...readdirSync(`${basis}tresor`).filter((f) => f.endsWith(".java") && f !== "SafAblage.java").map((f) => `${basis}tresor/${f}`), adapter, `${test}UmzugZweiTresoreBruecke.java`], { stdio: ["ignore", "inherit", "pipe"] });
const java = spawn("java", ["-cp", ziel, "de.familyprojekt.familienakte.UmzugZweiTresoreBruecke"], { stdio: ["pipe", "pipe", "ignore"] }), wartend = [];
createInterface({ input: java.stdout }).on("line", (z) => wartend.shift()(JSON.parse(z)));
const ruf = (tun, a = {}) => new Promise((ja, nein) => { wartend.push((r) => r.fehler ? nein(Object.assign(new Error(r.fehler), { code: r.fehler })) : ja(r.ok)); java.stdin.write(`${JSON.stringify({ ...a, tun })}\n`); });
let appTot = false; globalThis.akteSchreibt = () => appTot;
const nativ = (tun) => async (a) => { try { return await ruf(tun, a); } catch (e) { if (e.message === "PROBE_TOT") appTot = true; throw e; } };
let A = "", B = "";
globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => "android", Plugins: { FamilienakteTresor: { zustand: async () => ({ status: "offen", id: A, uebergabeOrt: { id: B, status: "offen" } }), speichern: nativ("speichern"), lesen: nativ("lesen") } } };
const vault = await import("../app/local-vault.ts"), { readIndex, writeIndex } = vault.vaultInternalsForTests;
const ablegen = (f, i) => vault.saveLocalDocument(f.root, new File([`Erfundener Brief ${i}`], `Brief-${i}.txt`, { type: "text/plain", lastModified: 1 }), { category: "Archiv", documentDate: "2026-11-01", notes: null, titel: `Brief ${i}`, ...(i === 2 ? { textAuszug: "Text ".repeat(20), volltext: { text: "Voller Text 2 ".repeat(2000), quelle: "eingang" } } : {}) });
async function frisch(umbenennen = true, n = 3) { appTot = false; ({ a: A, b: B } = await ruf("frisch", { umbenennen })); const f = fs(); await writeIndex(f.root, await readIndex(f.root)); await vault.setProDocumentVault(f.root, A); for (let i = 1; i <= n; i++) await ablegen(f, i); return f; }
const ALT = JSON.parse(readFileSync("tests/daten/bestand-2.28.144.json", "utf8"));
/** Akte und Tresor, wie sie die veröffentlichte Fassung 2.28.144 geschrieben hat: 3 Unterlagen, 5 Dateien (dazu voller Text und Foto), 3 Briefe an die Private Akte, einer davon übernommen. */
async function frisch144(umbenennen = true) {
  appTot = false; ({ a: A, b: B } = await ruf("frisch", { umbenennen, bestand: ALT.tresor })); assert.equal(A, ALT.id); const f = fs();
  for (const [pfad, inhalt] of Object.entries(ALT.akte)) { const teile = pfad.split("/"), name = teile.pop(); let d = f.root; for (const t of teile) d = await d.getDirectoryHandle(t, { create: true }); (await d.getFileHandle(name, { create: true })).bytes = Buffer.from(inhalt, "base64"); }
  return f;
}
async function neustart() { await ruf("neustart"); appTot = false; }
const umziehen = (f) => vault.akteInTresorUmziehen(f.root, A, B);
const wo = async (f) => { const i = await readIndex(f.root), t = JSON.stringify(i.documents.map((d) => ({ ...d, storageLocations: null }))); return { a: t.split(`pro-tresor://${A}/`).length - 1, b: t.split(`pro-tresor://${B}/`).length - 1, n: i.documents.length, neu: i.proTresorId === B }; };
async function lesbar(f) { for (const d of (await readIndex(f.root)).documents) assert.equal(await (await vault.readLocalDocumentFile(f.root, d.id)).text(), `Erfundener ${d.titel}`); }
/** Alle Dateien von vorher sind noch da, Byte für Byte; im neuen Tresor steht jede Datei genau einmal in der Liste; Brief und fremde Datei unberührt. */
async function heil(f, vorher, dateien) {
  const b = await ruf("bestand", { wer: "b" }), a = await ruf("bestand", { wer: "a" });
  for (const [w, jetzt] of [["a", a], ["b", b]]) for (const [n, s] of Object.entries(vorher[w].dateien)) assert.equal(jetzt.dateien[n], s, `${w}: ${n} fehlt oder ist verändert`);
  assert.equal(b.liste.length, dateien, `Liste im neuen Tresor: ${b.liste}`); assert.equal(new Set(b.liste).size, dateien, `doppelt: ${b.liste}`); assert.deepEqual(await ruf("fremdeSicht"), { briefe: 1, eigene: 1, akte: dateien }); await lesbar(f); return { a, b };
}
const vorher = async () => ({ a: await ruf("bestand", { wer: "a", nurDateien: true }), b: await ruf("bestand", { wer: "b", nurDateien: true }) });
/** Fach mit Dateien, Schlüsseldatei verschwunden: ehrlicher Fehler, nie ein neuer Schlüssel (sonst wären alle Dateien darin für immer verloren). */
async function schluesselWeg(f, wer) { const vorher = await ruf("bestand", { wer, alles: true, nurDateien: true }), weg = await ruf("schluesselWeg", { wer }); return { vorher, zurueck: () => ruf("schluesselZurueck", { wer, daten: weg.daten }), pruefen: async () => { const j = (await ruf("bestand", { wer, alles: true, nurDateien: true })).dateien, v = { ...vorher.dateien }; delete v["Tresorordner/fach-familienakte.json"]; assert.deepEqual(j, v); } }; }
let gruen = 0, rot = 0;
async function probe(name, fn) { try { const x = await fn(); console.log(`🟢 ${name}${x ? ` – ${x}` : ""}`); gruen++; } catch (e) { console.log(`🔴 ${name}: ${String(e.stack).slice(0, 600)}`); rot++; } }

for (const alt of [false, true]) for (const um of GEGEN ? [false] : [true, false]) { // mit Umbenennen entsteht nie ein halbes Verzeichnis: dort zeigt die Gegenprobe nichts
  const wie = `${um ? "" : " (Speicher ohne Umbenennen)"}${alt ? ", Bestand aus 2.28.144" : ""}`, dateien = alt ? 5 : 4;
  await probe(`Neuer Tresor${wie}: hartes Ende an jeder schreibenden Stelle des Umzugs → alles oder nichts umgestellt, jede Unterlage lesbar; der zweite Versuch läuft durch, nichts doppelt`, async () => {
    let k = 0, geheilt = 0, nichts = 0, fach = 0, anlegen = 0;
    for (; ; k++) {
      const f = await (alt ? frisch144(um) : frisch(um)), v = await vorher(), aAlles = await ruf("bestand", { wer: "a", alles: true, nurDateien: true }); await ruf("scharf", { wer: "b", bis: k }); const r = await umziehen(f).catch((e) => e), s = await ruf("stellen"); if (!s.tot) { assert.equal(r.dateien, dateien, String(r)); await heil(f, v, dateien); break; }
      await neustart(); const w = await wo(f); assert.ok(w.a === 0 || w.b === 0, `Stelle ${k}: halb umgestellt ${JSON.stringify(w)}`); await lesbar(f);
      if (/fach-familienakte\.json$/.test(s.bei)) anlegen++;
      // Grenze nur auf Speichern ohne Umbenennen: Dort wird die Schlüsseldatei eines NEUEN Fachs direkt geschrieben. Dasselbe gilt für das allererste Verzeichnis (keines davor).
      // Endet die App genau dabei, bleibt der Umzug aus – die Akte arbeitet heil weiter.
      const erster = !um && /\/verzeichnis\/familienakte\/familienakte\/v-0+1-/.test(s.bei); if ((erster || /\/fach-familienakte\.json$/.test(s.bei)) && await umziehen(f).then(() => false, (e) => /nichts umgestellt/.test(e.message) && /beschädigt oder nicht lesbar/.test(e.message))) { fach++; assert.equal((await wo(f)).neu, false); await lesbar(f); await ruf("handgriff", { pfad: s.bei }); }
      if (w.a) { nichts++; await umziehen(f).catch((e) => { throw new Error(`Stelle ${k} (${s.bei}): ${e.message}`); }); }
      assert.equal((await wo(f)).a, 0, `Stelle ${k}`); const { b } = await heil(f, v, dateien); if (b.hinweise.length) geheilt++;
      assert.deepEqual((await ruf("bestand", { wer: "a", alles: true, nurDateien: true })).dateien, aAlles.dateien, "Der bisherige Tresor hat sich verändert");
    }
    assert.ok(k > 20 && nichts > 0 && anlegen >= 3, `nur ${k} Stellen, ${anlegen} beim Anlegen`); if (um) assert.equal(fach, 0, "ein neues Fach darf nie halb entstehen"); if (!um) assert.ok(geheilt > 0, "ohne Umbenennen muss geheilt werden"); return `${k} Stellen, davon ${anlegen} beim Anlegen des Fachs, ${geheilt} geheilt und gemeldet, ${fach}-mal bleibt der Umzug aus (Akte heil)`;
  });
  if (alt) continue;
  await probe(`Bisheriger Tresor${wie}: hartes Ende an jeder Stelle beim Ablegen vor dem Umzug → die anderen bleiben lesbar, dann zieht alles um, nichts doppelt`, async () => {
    let k = 0, geheilt = 0;
    for (; ; k++) {
      const f = await frisch(um), v = await vorher(); await ruf("scharf", { wer: "a", bis: k }); await ablegen(f, 4).catch(() => undefined); const s = await ruf("stellen"); if (!s.tot) break;
      await neustart(); await lesbar(f); assert.equal((await wo(f)).n, 3, `Stelle ${k}`); await ablegen(f, 4); if ((await ruf("bestand", { wer: "a" })).hinweise.length) geheilt++;
      const liste = (await ruf("bestand", { wer: "a" })).liste; assert.equal(new Set(liste).size, liste.length, `im bisherigen doppelt: ${liste}`); await umziehen(f); { const w = await wo(f); assert.ok(w.a === 0 && w.n === 4 && w.neu, JSON.stringify(w)); } await heil(f, v, 5);
    }
    assert.ok(k > 5, `nur ${k} Stellen`); if (!um) assert.ok(geheilt > 0); return `${k} Stellen, davon ${geheilt} geheilt und gemeldet`;
  });
}
await probe("In beiden Tresoren ein halbes Inhaltsverzeichnis aus 2.28.144: der Umzug läuft durch, beide werden gemeldet, nichts fehlt, nichts doppelt", async () => {
  const g = await frisch(), v = await vorher();
  // Im neuen liegt schon eine halbe Liste von einem früheren Versuch, im bisherigen brach das letzte Ablegen ab (steht darum nicht im Register der Akte).
  await ruf("speichern", { vaultId: B, documentId: "rest-1", name: "Rest-1.txt", mime: "text/plain", date: 1, data: "QQ==" }); await ruf("speichern", { vaultId: B, documentId: "rest-2", name: "Rest-2.txt", mime: "text/plain", date: 1, data: "Qg==" });
  await ruf("speichern", { vaultId: A, documentId: "neu-9", name: "Neu-9.txt", mime: "text/plain", date: 1, data: "Qw==" });
  await ruf("halbieren", { wer: "a" }); await ruf("halbieren", { wer: "b" }); await lesbar(g); await umziehen(g); const { a, b } = await heil(g, v, 5);
  assert.equal(a.hinweise.length, 1); assert.equal(b.hinweise.length, 1); assert.equal(b.hinweise[0].art, "abgeschnitten");
});
await probe("Bestand aus 2.28.144 im Alltag: öffnen, ablegen, sichern, senden, umziehen – nichts fehlt, nichts doppelt", async () => {
  const f = await frisch144(), v = await vorher(); assert.deepEqual(await ruf("passwort"), { dateien: 5, eingang: 1, profile: 1 }); await lesbar(f); assert.deepEqual((await ruf("bestand", { wer: "a" })).hinweise, []);
  await ablegen(f, 4); assert.equal((await ruf("bestand", { wer: "a" })).liste.length, 6);
  const ssd = fs("SSD"), b = await vault.writeFullFamilyBackup({ source: f.root, destination: ssd.root, appVersion: "2.28.145", createdAt: "2026-12-26T10:00:00.000Z" }); assert.deepEqual(b.fehlen, []);
  const eins = (await ruf("brief", { vaultId: A, n: 1 })).id, noch = (await ruf("brief", { vaultId: A, n: 1 })).id; assert.equal(eins, noch); await ruf("brief", { vaultId: A, n: 4 });
  assert.deepEqual(await ruf("fremdeSicht", { wer: "a" }), { briefe: 3, eigene: 0, akte: 6 }); await umziehen(f); await heil(f, v, 6); assert.deepEqual(await ruf("fremdeSicht", { wer: "a" }), { briefe: 3, eigene: 0, akte: 6 });
});
await probe("Schlüsseldatei des Fachs „Familienakte“ fehlt, Dateien liegen darin (bisheriger Tresor und neuer nach einem Umzug): verständlicher Fehler, nie ein neuer Schlüssel; kommt die Datei zurück, ist alles wieder da", async () => {
  const f = await frisch144(), w = await schluesselWeg(f, "a"); for (let i = 0; i < 2; i++) await assert.rejects(ablegen(f, 8), (e) => e.code === "TRESOR_FACH_SCHLUESSEL_FEHLT"); await assert.rejects(umziehen(f), /nichts umgestellt/); await w.pruefen(); await w.zurueck(); await lesbar(f);
  await ruf("scharf", { wer: "b", bis: 30 }); await umziehen(f).catch(() => undefined); assert.ok((await ruf("stellen")).tot); await neustart(); const n = await schluesselWeg(f, "b"); // im neuen Tresor liegt schon ein Teil
  for (let i = 0; i < 2; i++) await assert.rejects(umziehen(f), /fehlt die Schlüsseldatei eines Ordners.*/); await n.pruefen(); assert.equal((await wo(f)).neu, false); await lesbar(f); await n.zurueck(); await umziehen(f); await lesbar(f); assert.equal((await wo(f)).a, 0);
});
await probe("Bestand aus 2.28.144 mit halbem Inhaltsverzeichnis: öffnet, meldet es, zieht um", async () => {
  const f = await frisch144(), v = await vorher(); await ruf("speichern", { vaultId: A, documentId: "neu-9", name: "Neu-9.txt", mime: "text/plain", date: 1, data: "Qw==" }); await ruf("halbieren", { wer: "a" });
  assert.equal((await ruf("bestand", { wer: "a" })).hinweise.length, 1); await lesbar(f); await umziehen(f); await heil(f, v, 5);
});
await probe("Im neuen Tresor liegt nur Fremdes im Ordner „Familienakte“ (desktop.ini, eine Rechnung): stört nicht und bleibt liegen; der Umzug läuft durch, auch nach einem Abbruch beim Anlegen", async () => {
  for (const bis of [null, 0, 2, 4]) { const f = await frisch144(); for (const n of ["desktop.ini", "Rechnung.pdf", "Alt/notiz.txt"]) await ruf("datei", { wer: "b", pfad: `Familienakte/${n}`, inhalt: "fremd" }); const v = await vorher(); if (bis !== null) { await ruf("scharf", { wer: "b", bis }); await umziehen(f).catch(() => undefined); assert.ok((await ruf("stellen")).tot); await neustart(); } await umziehen(f); await heil(f, v, 5); }
});
for (const [was, pfad, inhalt, satz] of [["liegt im Ordner „Familienakte“ schon eine Datei des Tresors, aber die Schlüsseldatei fehlt", "Familienakte/Dokumente/x/0a4967d3-e565-4f29-89ad-1a3ba609ebe4.fpt", "erfunden", /fehlt die Schlüsseldatei eines Ordners/], ["liegt im Ordner „Familienakte“ eine verschlüsselte Datei im Format von Private Brain (.pbv), aber die Schlüsseldatei fehlt", "Familienakte/alt/erfunden.pbv", "erfunden", /fehlt die Schlüsseldatei eines Ordners/], ["ist die Schlüsseldatei aus einer älteren Fassung halb", "Tresorordner/fach-familienakte.json", '{"format":"familyprojekt-treso', /beschädigt oder nicht lesbar/]])
  await probe(`Im neuen Tresor ${was}: der Umzug bleibt aus, sagt es verständlich und ändert nichts – auch beim zweiten Versuch`, async () => {
    const f = await frisch144(); await ruf("datei", { wer: "b", pfad, inhalt }); const a = await ruf("bestand", { wer: "a", alles: true, nurDateien: true }), b = await ruf("bestand", { wer: "b", nurDateien: true });
    for (let i = 0; i < 2; i++) { const e = await umziehen(f).then(() => null, (x) => x); assert.ok(e && satz.test(e.message) && /nichts umgestellt/.test(e.message) && !/TRESOR_/.test(e.message), String(e?.message)); }
    assert.deepEqual((await ruf("bestand", { wer: "a", alles: true, nurDateien: true })).dateien, a.dateien); assert.deepEqual((await ruf("bestand", { wer: "b", nurDateien: true })).dateien, b.dateien); const w = await wo(f); assert.ok(w.b === 0 && !w.neu); await lesbar(f);
  });
java.stdin.end(); rmSync(ziel, { recursive: true, force: true });
console.log(`Umzug mit echten Tresoren${GEGEN ? " (Gegenprobe ohne Heilen)" : ""}: ${gruen} grün · ${rot} rot`);
if (GEGEN) { if (!rot) { console.log("Gegenprobe blieb grün – die Probe prüft nichts"); process.exit(1); } process.exit(0); } process.exit(rot ? 1 : 0);
