// 2.28.146 Akten: Person › Bereich › Art (lib/akten-ordnung.ts), Ablegen ändert genau die Angabe des Ziels und gilt als von Hand – mit dem echten Speichercode.
// Gegenprobe (--gegenprobe, `__handSchutzAlt`): ohne den Schutz überschreibt die nächste Organizer-Übergabe Art, Absender und Person – muss rot werden. Alle Daten erfunden.
import assert from "node:assert/strict";
import { fs } from "./_akte-im-speicher.mjs";
if (process.argv.includes("--gegenprobe")) globalThis.__handSchutzAlt = true;
const vault = await import("../app/local-vault.ts"), O = await import("../lib/akten-ordnung.ts"), { buildDocumentLibraryItems } = await import("../lib/document-library.ts"), { regalKaesten } = await import("../lib/bibliothek-regal.ts"), { FAMILY_CATEGORIES } = await import("../lib/family-categories.ts");
const { angabenIndex } = await import("../lib/pro-angaben.ts"), { neuEinordnenPlan, notizWert } = await import("../lib/akte-vorbild.ts"), { dokumentBereich } = await import("../lib/document-library.ts"), { erkenneBetrifft, anschriftText } = await import("../lib/sortierkern/erkennen.ts");
const { readIndex, writeIndex } = vault.vaultInternalsForTests, am = "2026-12-01T08:00:00.000Z";
let gruen = 0, rot = 0; async function probe(n, f) { try { const x = await f(); console.log(`🟢 ${n}${x ? ` – ${x}` : ""}`); gruen++; } catch (e) { console.log(`🔴 ${n}: ${String(e.message).slice(0, 500)}`); rot++; } }
const person = (id, displayName, mehr = {}) => ({ id, recordType: "person", createdAt: am, updatedAt: am, status: "aktiv", source: "Probe", notes: null, data: { displayName, ...mehr } });
const fall = (id, title) => ({ id, recordType: "case", createdAt: am, updatedAt: am, status: "offen", source: "Probe", notes: null, data: { title, caseType: "Vorgang" } });
const rel = (fromId, toType, toId, relationType) => ({ id: `${fromId}-${toId}`, fromType: "document", fromId, toType, toId, relationType, createdAt: am, source: "Probe", notes: null });
const dok = (id, notes, category = "Archiv") => ({ id, originalName: `${id}.pdf`, titel: id, category, notes, documentDate: "2024-01-02", mimeType: "application/pdf", status: "bestätigt", createdAt: am, updatedAt: am, sensitive: false });

await probe("Baum: Person › Bereich › Art; zusammen dieselben Zahlen wie die Kacheln der Bibliothek; „Ohne Bereich“/„Ohne Art“ zuletzt; Vorgänge und eigene Bereiche getrennt", async () => {
  const docs = [dok("a", "FaWoGa: Versicherungen · Dokumentart: Rechnung"), dok("b", "FaWoGa: Versicherungen"), dok("c", "FaWoGa: Hobby · Dokumentart: Vertrag"), dok("d", "Im Datei-Organizer eingeordnet: Auto & Mobilität · Art: Bescheid"), dok("e", "FaWoGa: Alter Bereich")];
  const records = [person("P1", "Erika Probe"), person("P2", "Max Probe"), { ...person("P3", "Weg"), status: "archiviert" }, fall("V1", "Antrag")], relations = [rel("a", "person", "P1", "betrifft"), rel("b", "person", "P1", "betrifft"), rel("c", "person", "P2", "betrifft"), rel("d", "case", "V1", "gehört zu")];
  const items = buildDocumentLibraryItems(docs, records, relations), b = O.aktenBaum(items, records, ["Hobby", "Leer"]), je = (k) => k.kinder.map((x) => `${x.name}:${x.ids.length}`).join();
  assert.deepEqual(b.personen.map((p) => [p.name, p.ids.length, je(p)]), [["Erika Probe", 2, "Versicherungen:2"], ["Max Probe", 1, "Hobby:1"]]); assert.equal(je(b.personen[0].kinder[0]), "Rechnung:1,Ohne Art:1"); assert.equal(je(b.ohne), "Auto & Mobilität:1,Ohne Bereich:1"); assert.equal(je(b.ohne.kinder[0]), "Bescheid:1");
  assert.deepEqual([b.eigene.map((x) => `${x.name}:${x.ids.length}`).join(), b.vorgaenge.map((x) => `${x.name}:${x.ids.length}`).join()], ["Hobby:1,Leer:0", "Antrag:1"]); assert.equal(b.ohne.kinder[1].ziel, null, "auf „Ohne Bereich“ lässt sich nichts legen");
  const kacheln = regalKaesten({ items, records, relations, eigene: ["Hobby", "Leer"], unterpunkte: {} }, []).filter((k) => k.art === "bereich").reduce((n, k) => n + k.anzahl, 0); assert.equal([...b.personen, b.ohne].flatMap((k) => k.kinder).reduce((n, k) => n + k.ids.length, 0), kacheln);
  const z = O.zielBaum(items, records, ["Hobby"]); assert.ok(z.ohne.kinder.length === FAMILY_CATEGORIES.length && z.ohne.kinder.some((k) => k.name === "Garten & Grundstück" && !k.ids.length)); assert.deepEqual(O.knotenFinden(z, "z/b:Versicherungen/a:Rechnung").ziel, { art: "art", bereich: "Versicherungen", dokumentart: "Rechnung" });
  assert.deepEqual(O.knotenWeg(b, "p:P1/b:Versicherungen/a:Rechnung").map((k) => k.name), ["Erika Probe", "Versicherungen", "Rechnung"]);
});
await probe("„gehören niemandem“: nur bei genau einer Person; Name in der Notiz oder im Anschriftfeld, der nicht passt, wird genannt; Schreibweisen und „Frau <Nachname>“ zählen als dieselbe", async () => {
  const lesen = (t) => erkenneBetrifft(anschriftText(t))?.wert || null, brief = (n, a) => `Musterfirma GmbH\n\n${n}\nBeispielweg 3\n12345 Musterstadt\n\n${a}\nanbei Ihre Unterlagen.`, p = person("P1", "Erika Probe", { auchAls: ["Erika Maria Probe"] });
  const l = [{ id: "a", titel: "a", notes: "Person: Bernd Fremdmann" }, { id: "b", titel: "b", text: brief("Herrn\nKonrad Andersmann", "Sehr geehrter Herr Andersmann,") }, { id: "c", titel: "c", text: brief("Frau\nErika Maria Probe", "Sehr geehrte Frau Probe,") }, { id: "d", titel: "d" }, { id: "e", titel: "e", notes: "Person: unbekannt" }, { id: "f", titel: "f" }];
  const r = O.ohnePersonListe(l, [p], new Set(["f"]), lesen); assert.equal(r.person.id, "P1"); assert.deepEqual(r.liste.map((x) => [x.id, x.anderer]), [["a", "Bernd Fremdmann"], ["b", r.liste[1].anderer], ["c", null], ["d", null], ["e", null]]); assert.match(r.liste[1].anderer, /Andersmann/);
  assert.equal(O.ohnePersonListe(l, [p, person("P2", "Max Probe")], new Set(), lesen).liste.length, 0, "bei mehreren Personen nie raten"); assert.equal(O.ohnePersonListe(l, [], new Set(), lesen).liste.length, 0);
});

const akte = async () => {
  const f = fs(); await writeIndex(f.root, await readIndex(f.root)); const file = new File(["Erfundener Brief"], "Brief.txt", { type: "text/plain", lastModified: 1 });
  const d = await vault.saveLocalDocument(f.root, file, { category: "Finanzen & Konten", documentDate: "2024-01-02", titel: "Brief", notes: "Im Datei-Organizer eingeordnet: Finanzen & Konten · Art: Rechnung · Absender: Musterfirma" });
  const i = await readIndex(f.root); i.records.push(person("PERS-000001", "Erika Probe"), person("PERS-000002", "Max Probe"), fall("VORG-000001", "Antrag")); await writeIndex(f.root, i); return { f, d, file };
};
const legen = async (f, id, z) => (await vault.dokumenteFelderSetzen(f.root, O.zielFelder(z).map((x) => ({ id, ...x })))), stand = async (f, id) => { const i = await readIndex(f.root); return { d: i.documents.find((x) => x.id === id), p: i.relations.filter((r) => r.fromId === id && r.toType === "person").map((r) => r.toId).join(), i }; };

await probe("Bereich, Art und Person ablegen: genau diese Angaben ändern sich, der Absender bleibt; Bibliothek, Notiz, Übergabe an Pro-Apps und Sicherung kennen sie", async () => {
  const { f, d } = await akte(); await legen(f, d.id, { art: "art", bereich: "Auto & Mobilität", dokumentart: "Vertrag" }); await legen(f, d.id, { art: "person", id: "PERS-000001", name: "Erika Probe" }); const { d: n, p, i } = await stand(f, d.id);
  assert.deepEqual([n.category, notizWert(n.notes, "FaWoGa"), notizWert(n.notes, "Dokumentart"), notizWert(n.notes, "Absender"), p], ["Auto & Mobilität", "Auto & Mobilität", "Vertrag", "Musterfirma", "PERS-000001"]);
  const it = buildDocumentLibraryItems([n], i.records, i.relations)[0]; assert.deepEqual([it.area, it.documentType, /auto & mobilit/i.test(it.searchable) && /vertrag/i.test(it.searchable) && /erika probe/i.test(it.searchable)], ["Auto & Mobilität", "Vertrag", true]);
  const u = JSON.parse(angabenIndex(n, dokumentBereich(n), { name: "x", groesse: 1, sha256: "0" })).dateien[0]; assert.deepEqual([u.kategorie, u.schriftstueck, u.absender], ["Auto & Mobilität", "Vertrag", "Musterfirma"]);
  const ziel = fs("SSD"), neu = fs(); await vault.writeFullFamilyBackup({ source: f.root, destination: ziel.root, appVersion: "2.28.146", createdAt: "2026-12-28T10:00:00.000Z" }); 
  await vault.sicherungEinlesen(ziel.root, neu.root, {}); const s = await stand(neu, d.id); assert.deepEqual([s.d.category, s.d.notes, s.p], [n.category, n.notes, "PERS-000001"]); assert.deepEqual((await vault.vorbildUnterlagen(neu.root))[0].vonHand, { bereich: true, art: true, person: true }, "„von Hand“ reist mit der Sicherung");
});
await probe("Von Hand Gesetztes bleibt: neue Übergabe aus dem Organizer (Bereich, Art, Absender, Person) und „Neu einordnen“ ändern es nicht; anderes kommt an", async () => {
  const { f, d, file } = await akte(); await legen(f, d.id, { art: "art", bereich: "Auto & Mobilität", dokumentart: "Vertrag" }); await legen(f, d.id, { art: "person", id: "PERS-000001", name: "Erika Probe" }); await vault.dokumenteFelderSetzen(f.root, [{ id: d.id, feld: "absender", wert: "Autohaus Beispiel" }]);
  const r = await vault.dokumentAusOrganizerAktualisieren(f.root, file, { titel: "Neuer Titel", category: "Finanzen & Konten", documentDate: "2024-03-04", notes: "Im Datei-Organizer eingeordnet: Finanzen & Konten · Art: Mahnung · Absender: Andere Firma · Archivnummer: A-7" }, { ids: ["PERS-000002"], quellen: ["Datei-Organizer"] }); assert.ok(r);
  const { d: n, p } = await stand(f, d.id); assert.deepEqual([dokumentBereich(n), n.category, notizWert(n.notes, "Dokumentart"), notizWert(n.notes, "Absender"), p], ["Auto & Mobilität", "Auto & Mobilität", "Vertrag", "Autohaus Beispiel", "PERS-000001"]); assert.deepEqual([n.titel, n.documentDate, notizWert(n.notes, "Archivnummer")], ["Neuer Titel", "2024-03-04", "A-7"]);
  const u = await vault.vorbildUnterlagen(f.root); u[0].text = "Musterbank AG\nKontoauszug\nSehr geehrter Herr Max Probe,\n".repeat(5); assert.deepEqual(neuEinordnenPlan(u, [d.id]).filter((v) => v.feld !== "titel"), []);
});
await probe("Rückgängig: alles wie vorher; hat seitdem etwas anderes die Notiz ergänzt, bleibt das stehen; danach gilt nichts mehr als von Hand", async () => {
  const { f, d } = await akte(), vor = await stand(f, d.id), r = await legen(f, d.id, { art: "art", bereich: "Auto & Mobilität", dokumentart: "Vertrag" }); await vault.dokumenteFelderZurueck(f.root, r.rueck); const n = await stand(f, d.id); assert.deepEqual([n.d.notes, n.d.category, n.p], [vor.d.notes, vor.d.category, vor.p]); assert.equal((await vault.vorbildUnterlagen(f.root))[0].vonHand, undefined);
  const r2 = await legen(f, d.id, { art: "bereich", bereich: "Motorrad" }); const i = await readIndex(f.root); i.documents[0].notes += " · Notiz von mir"; await writeIndex(f.root, i); await vault.dokumenteFelderZurueck(f.root, r2.rueck); const m = await stand(f, d.id); assert.equal(m.d.notes, `${vor.d.notes} · Notiz von mir`); assert.equal(m.d.category, vor.d.category);
});
await probe("Schon am Ziel: nichts geschrieben, zählt nicht als von Hand; Vorgang kommt dazu und geht mit Rückgängig wieder", async () => {
  const { f, d } = await akte(), r = await legen(f, d.id, { art: "bereich", bereich: "Finanzen & Konten" }); await vault.dokumenteFelderZurueck(f.root, r.rueck.filter((x) => x.protokoll?.length));
  const v = await vault.dokumenteInVorgang(f.root, [d.id, "gibt-es-nicht"], "VORG-000001"); assert.equal(v.n, 1); assert.equal((await vault.dokumenteInVorgang(f.root, [d.id], "VORG-000001")).n, 0); await vault.verknuepfungenNachtragZurueck(f.root, v.rueck); assert.ok(!(await stand(f, d.id)).i.relations.some((x) => x.toId === "VORG-000001")); await assert.rejects(vault.dokumenteInVorgang(f.root, [d.id], "VORG-9"));
});
console.log(`Akten-Ordnung: ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
