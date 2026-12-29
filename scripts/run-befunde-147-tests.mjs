// 2.28.147: vier Befunde aus der Prüfung von 2.28.146 – Einlesen nach dem Ordnen der Seiten, ersetzte Person, gemerkte Formularfelder, eigener Text in der Notiz.
// Echter Speichercode, alles erfunden. Jede Probe läuft zweimal: wie gebaut (grün) und mit dem alten Verhalten (muss rot sein).
import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import { fs } from "./_akte-im-speicher.mjs";
const vault = await import("../app/local-vault.ts"), P = await import("../lib/pdf-seiten.ts"), E = await import("../app/ausfuell-entwurf.ts"), { notizWert, notizSetzen } = await import("../lib/akte-vorbild.ts"), { readIndex, writeIndex } = vault.vaultInternalsForTests;
const fenster = {}; new Function("window", "self", "globalThis", "document", readFileSync(new URL("../public/wfpdf/pdf-lib.min.js", import.meta.url), "utf8")).call(fenster, fenster, fenster, fenster); const L = fenster.PDFLib || globalThis.PDFLib;
let gruen = 0, rot = 0;
const probe = async (name, schalter, f) => {
  try { await f(); if (!schalter) { console.log(`🟢 ${name} (war auch vorher heil, ohne Gegenprobe)`); gruen++; return; } let alt = true; globalThis[schalter] = true; try { await f(); } catch (e) { if (e.code !== "ERR_ASSERTION") throw e; alt = false; } finally { delete globalThis[schalter]; } assert.equal(alt, false, "Gegenprobe blieb grün: die Probe misst nichts"); console.log(`🟢 ${name}`); gruen++; }
  catch (e) { delete globalThis[schalter]; console.log(`🔴 ${name}: ${String(e.stack).slice(0, 700)}`); rot++; }
};
const SEITEN = ["Seite eins Apfel", "Seite zwei Birne", "Seite drei Kirsche"], LANG = SEITEN.map((s) => `${s} `.repeat(600).trim()), rechne = (o) => (b) => P.pdfSeitenOrdnen(b, o, L), W = "Me_Myself_and_I_Familienakte";
async function pdf() { const d = await L.PDFDocument.create(); for (let i = 1; i <= 3; i++) d.addPage([200 + i, 300]); return new Uint8Array(await d.save()); }
const akte = async () => {
  const f = fs(); await writeIndex(f.root, await readIndex(f.root));
  const d = await vault.saveLocalDocument(f.root, new File([await pdf()], "Brief.pdf", { type: "application/pdf", lastModified: 1 }), { category: "Archiv", documentDate: "2026-11-01", notes: "FaWoGa: Archiv\nMein eigener Satz · Absender: Musterfirma", titel: "Brief", textAuszug: LANG.join("\f").slice(0, 20000), volltext: { text: LANG.join("\f"), quelle: "eingang" } });
  const i = await readIndex(f.root), m = { createdAt: d.addedAt, updatedAt: d.addedAt, source: "Probe", notes: null }; for (const [id, displayName] of [["PERS-000001", "Erika Probe"], ["PERS-000002", "Max Probe"], ["PERS-000003", "Ida Probe"]]) i.records.push({ id, recordType: "person", status: "aktiv", data: { displayName }, ...m });
  i.records.push({ id: "FRIST-000001", recordType: "deadline", status: "offen", data: { title: "Frist", dueAt: "2027-01-15", fristPruefung: { stand: "erkannt", seite: 1 } }, ...m });
  i.relations.push({ id: "r1", fromType: "deadline", fromId: "FRIST-000001", toType: "document", toId: d.id, relationType: "betrifft", createdAt: d.addedAt, source: "Probe", notes: null }, { id: "p1", fromType: "document", fromId: d.id, toType: "person", toId: "PERS-000001", relationType: "betrifft", createdAt: d.addedAt, source: "Probe", notes: null }); await writeIndex(f.root, i);
  return { f, id: d.id };
};
const sichern = async (f, name = "SSD") => { const z = fs(name); await vault.writeFullFamilyBackup({ source: f.root, destination: z.root, appVersion: "2.28.147", createdAt: "2026-12-28T10:00:00.000Z" }); return z; };
const stand = async (f, id) => { const i = await readIndex(f.root), d = i.documents.find((x) => x.id === id), b = new Uint8Array(await (await vault.readLocalDocumentFile(f.root, id)).arrayBuffer());
  return { d, i, seiten: (await L.PDFDocument.load(b)).getPages().map((p) => p.getWidth() - 200).join(""), text: (await vault.dokumentVolltext(f.root, d)).text.split("\f").map((t) => 1 + SEITEN.findIndex((s) => t.startsWith(s))).join(""), frist: i.records.find((r) => r.id === "FRIST-000001").data.fristPruefung.seite, texte: [...(f.root.find(`${W}/01_Dokumente/Volltext`)?.inhalt.keys() || [])], personen: i.relations.filter((r) => r.fromId === id && r.toType === "person").map((r) => r.toId).sort().join() }; };

for (const vorherGeordnet of [false, true]) for (const wahl of ["dort", "hier"]) await probe(`Sicherung ${vorherGeordnet ? "nach" : "vor"} dem Ordnen, gewählt „${wahl === "dort" ? "aus der Sicherung" : "bleibt, wie hier"}“: Seiten, Text und Fundstelle passen zusammen, keine Textdatei bleibt übrig`, wahl === "dort" ? "__folgeAngleichAlt" : null, async () => {
  const { f, id } = await akte(); let ssd; const o = [2, 0, 1];
  if (vorherGeordnet) { const r = await vault.dokumentSeitenOrdnen(f.root, id, o, rechne(o)); ssd = await sichern(f); await vault.dokumentSeitenZurueck(f.root, r); } else { ssd = await sichern(f); await vault.dokumentSeitenOrdnen(f.root, id, o, rechne(o)); }
  const p = await vault.sicherungProben(ssd.root, f.root), k = p.zusammen.konflikte.find((x) => x.bereich === "documents"); await vault.sicherungEinlesen(p.handle, f.root, { [k.schluessel]: wahl });
  const s = await stand(f, id), ziel = (wahl === "dort") === vorherGeordnet ? "312" : "123"; assert.deepEqual([s.seiten, s.text, s.frist, s.texte.length], [ziel, ziel, ziel.indexOf("1") + 1, 1], JSON.stringify([s.seiten, s.text, s.frist, s.texte]));
});
await probe("Person von Hand ersetzt, dann die Sicherung von davor eingelesen: die alte Person kommt nicht dazu (auch bei Änderungen aus älteren Fassungen); eine dazugenommene schon; nach „Rückgängig“ wieder die alte", "__personErsetztAlt", async () => {
  for (const aelter of [false, true]) {
    const { f, id } = await akte(), ssd = await sichern(f), r = await vault.dokumenteFelderSetzen(f.root, [{ id, feld: "person", wert: "PERS-000002" }]);
    if (aelter) { const i = await readIndex(f.root); for (const e of i.auditLog) delete e.ersetzt; await writeIndex(f.root, i); }
    const p = await vault.sicherungProben(ssd.root, f.root); await vault.sicherungEinlesen(p.handle, f.root); assert.equal((await stand(f, id)).personen, "PERS-000002", aelter ? "ältere Fassung" : "");
    await vault.dokumenteFelderZurueck(f.root, r.rueck); const q = await vault.sicherungProben(ssd.root, f.root); await vault.sicherungEinlesen(q.handle, f.root); assert.equal((await stand(f, id)).personen, "PERS-000001");
  }
  const { f, id } = await akte(); await vault.dokumenteFelderSetzen(f.root, [{ id, feld: "person", wert: "PERS-000002" }], undefined, { personDazu: true }); const ssd = await sichern(f); const i = await readIndex(f.root); i.relations = i.relations.filter((x) => x.toId !== "PERS-000002"); await writeIndex(f.root, i);
  const p = await vault.sicherungProben(ssd.root, f.root); await vault.sicherungEinlesen(p.handle, f.root); assert.equal((await stand(f, id)).personen, "PERS-000001,PERS-000002");
});
await probe("Rückgängig nimmt nur die eigene Änderung an der Person zurück: danach Ersetztes und Dazugenommenes bleibt; ein Rückgängig für den Bereich fasst Personen nicht an", "__personZurueckAlt", async () => {
  const setzen = (f, id, feld, wert, o) => vault.dokumenteFelderSetzen(f.root, [{ id, feld, wert }], undefined, o);
  { const { f, id } = await akte(), r = await setzen(f, id, "person", "PERS-000002"); await setzen(f, id, "person", "PERS-000003"); await vault.dokumenteFelderZurueck(f.root, r.rueck); assert.equal((await stand(f, id)).personen, "PERS-000003"); }
  { const { f, id } = await akte(), r = await setzen(f, id, "person", "PERS-000002"); await setzen(f, id, "person", "PERS-000003", { personDazu: true }); await vault.dokumenteFelderZurueck(f.root, r.rueck); assert.equal((await stand(f, id)).personen, "PERS-000001,PERS-000003"); }
  { const { f, id } = await akte(), r = await setzen(f, id, "bereich", "Motorrad"); await setzen(f, id, "person", "PERS-000003"); await vault.dokumenteFelderZurueck(f.root, r.rueck); const s = await stand(f, id); assert.deepEqual([s.personen, s.d.category], ["PERS-000003", "Archiv"]); }
  { const { f, id } = await akte(), r = await setzen(f, id, "person", "PERS-000002"); await vault.dokumenteFelderZurueck(f.root, r.rueck); assert.equal((await stand(f, id)).personen, "PERS-000001"); }
});
await probe("„Später ausfüllen“: gemerkte Felder und ein offener Entwurf ziehen beim Ordnen mit ihrer Seite und mit Rückgängig zurück; danach Eingetragenes bleibt", "__ausfuellFelderAlt", async () => {
  const feld = (n, page) => ({ id: n, page, type: "text", label: n, x: 1, y: 1, w: 9, h: 2, value: n, herkunft: "hand", geprueft: true }), lage = (x) => x.map((y) => `${y.id}${y.page}`).join(), { f, id } = await akte(), o = [2, 0, 1];
  await vault.setLocalDocumentAusfuellen(f.root, id, { stand: "offen", felder: [feld("a", 0), feld("b", 2)], seiten: [1, 2, 3].map((w) => ({ t: [], w, h: 1 })), geaendertAm: "2026-12-28" });
  const q = { vaultId: "v", dokumentId: id, checksum: "c" }; E.ausfuellEntwurfSchreiben(q, [feld("a", 0), feld("b", 2)]);
  const r = await vault.dokumentSeitenOrdnen(f.root, id, o, rechne(o)), n = (await stand(f, id)).d; assert.deepEqual([lage(n.ausfuellen.felder), n.ausfuellen.seiten.map((x) => x.w).join(""), lage(E.ausfuellEntwurfLesen(q, undefined, n.seitenFolge).felder)], ["a1,b0", "312", "a1,b0"]);
  E.ausfuellEntwurfSchreiben(q, [feld("c", 1)], undefined, n.seitenFolge); await vault.setLocalDocumentAusfuellen(f.root, id, { ...n.ausfuellen, felder: [...n.ausfuellen.felder, feld("c", 1)] });
  await vault.dokumentSeitenZurueck(f.root, r); const z = (await stand(f, id)).d; assert.deepEqual([lage(z.ausfuellen.felder), z.ausfuellen.seiten.map((x) => x.w).join(""), lage(E.ausfuellEntwurfLesen(q, undefined, z.seitenFolge).felder)], ["a0,b2,c0", "123", "c0"]);
  await vault.dokumentSeitenOrdnen(f.root, id, o, rechne(o)); await vault.originalWiederherstellen(f.root, id); assert.equal(lage((await stand(f, id)).d.ausfuellen.felder), "a0,b2,c0"); E.ausfuellEntwurfLoeschen(q);
});
await probe("Eigener Text unter „FaWoGa: …“ bleibt beim Bereichswechsel, bei der Sammelaktion, beim Umbenennen und beim Entfernen der Marke", "__notizMarkeAlt", async () => {
  const { f, id } = await akte(), notiz = async () => (await stand(f, id)).d.notes, soll = (b) => `FaWoGa: ${b}\nMein eigener Satz · Absender: Musterfirma`;
  await vault.dokumenteFelderSetzen(f.root, [{ id, feld: "bereich", wert: "Motorrad" }]); assert.equal(await notiz(), soll("Motorrad")); await vault.dokumenteBereichSetzen(f.root, [id], "Auto & Mobilität"); assert.equal(await notiz(), soll("Auto & Mobilität"));
  const i = await readIndex(f.root); i.aktenBereiche = { eigene: ["Auto & Mobilität"], unterpunkte: {} }; await writeIndex(f.root, i); await vault.eigenenBereichUmbenennen(f.root, "Auto & Mobilität", "Fahrzeuge"); assert.equal(await notiz(), soll("Fahrzeuge"));
  assert.equal(notizSetzen(soll("X"), "FaWoGa", null), "Mein eigener Satz · Absender: Musterfirma"); assert.equal(notizWert(notizSetzen("Satz\nArt: Alt", "Art", "Neu"), "Art"), "Neu"); assert.equal(notizSetzen("Dokumentart: A · Art: B", "Art", "C"), "Dokumentart: A · Art: C");
});
console.log(`Befunde 2.28.147: ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
