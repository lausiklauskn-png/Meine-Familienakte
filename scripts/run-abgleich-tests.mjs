// Stufe A (Plan 08.11.2026): Zusammenführen zweier Akten-Stände – reine Regeln.
const assert = (await import("node:assert/strict")).default;
const a = await import("../lib/abgleich.ts");
let n = 0;
const gruen = (text) => { n++; console.log(`🟢 ${text}`); };
const leer = () => ({ documents: [], records: [], relations: [], memoryDrafts: [], linkDecisions: [], sequences: {}, auditLog: [] });
const rec = (id, createdAt, title, updatedAt = createdAt) => ({ id, recordType: "deadline", createdAt, updatedAt, status: "offen", source: null, notes: null, data: { title } });
const doc = (id, checksum, name, updatedAt = "2026-11-01T10:00:00Z") => ({ id, checksum, originalName: name, storedPath: `Familienakte/01_Dokumente/${id}.pdf`, updatedAt });

// Fingerabdruck hängt nicht an der Reihenfolge der Felder.
assert.equal(a.fingerabdruck({ a: 1, b: [1, { c: 2, d: 3 }] }), a.fingerabdruck({ b: [1, { d: 3, c: 2 }], a: 1 }));
assert.notEqual(a.fingerabdruck({ a: 1 }), a.fingerabdruck({ a: 2 }));
assert.equal(a.fingerabdruck({ a: 1, b: undefined }), a.fingerabdruck({ a: 1 }));
gruen("Fingerabdruck: gleiche Inhalte gleich, unabhängig von der Feldreihenfolge");

// Nur dort neu → kommt dazu; nur hier → bleibt; nichts wird gelöscht.
{
  const hier = leer(), dort = leer();
  hier.records = [rec("FRI-000001", "2026-11-01T08:00:00Z", "Zahnarzt")];
  dort.records = [rec("FRI-000001", "2026-11-01T08:00:00Z", "Zahnarzt")];
  dort.documents = [doc("d-neu", "sum-1", "Rechnung.pdf")];
  hier.documents = [doc("d-alt", "sum-2", "Vertrag.pdf")];
  const plan = a.abgleichPlanen(hier, dort);
  assert.equal(plan.konflikte.length, 0); assert.equal(plan.zaehlung.neu, 1); assert.equal(plan.zaehlung.gleich, 1); assert.equal(plan.zaehlung.nurHier, 1);
  const { akte } = a.abgleichAnwenden(plan);
  assert.deepEqual(akte.documents.map((d) => d.id).sort(), ["d-alt", "d-neu"]);
  assert.equal(akte.records.length, 1);
  gruen("Neues kommt dazu, Gleiches bleibt einmal, nur hier Vorhandenes bleibt (nichts gelöscht)");
}

// Ohne gemerkten Stand: Unterschied = Frage, Vorschlag die jüngere Änderung; ohne Wahl bleibt hier.
{
  const hier = leer(), dort = leer();
  hier.records = [rec("FRI-000002", "2026-11-01T08:00:00Z", "Termin 10 Uhr", "2026-11-02T09:00:00Z")];
  dort.records = [rec("FRI-000002", "2026-11-01T08:00:00Z", "Termin 11 Uhr", "2026-11-03T09:00:00Z")];
  const plan = a.abgleichPlanen(hier, dort);
  assert.equal(plan.konflikte.length, 1); assert.equal(plan.konflikte[0].vorschlag, "dort");
  assert.equal(a.abgleichAnwenden(plan).akte.records[0].data.title, "Termin 10 Uhr", "ohne Wahl bleibt hier");
  assert.equal(a.abgleichAnwenden(plan, { [plan.konflikte[0].schluessel]: "dort" }).akte.records[0].data.title, "Termin 11 Uhr");
  gruen("Ohne gemerkten Stand: beide verschieden → Frage, Vorschlag jüngere Änderung, ohne Wahl bleibt hier");
}

// Mit gemerktem Stand: nur eine Seite geändert → still; beide geändert → Frage.
{
  const start = leer();
  start.records = [rec("AUF-000001", "2026-11-01T08:00:00Z", "Einkaufen"), rec("AUF-000002", "2026-11-01T08:00:00Z", "Anrufen"), rec("AUF-000003", "2026-11-01T08:00:00Z", "Packen")];
  const basis = a.basisAus(start);
  const hier = structuredClone(start), dort = structuredClone(start);
  hier.records[0].data.title = "Einkaufen (hier geändert)";
  dort.records[1].data.title = "Anrufen (dort geändert)";
  hier.records[2].data.title = "Packen A"; dort.records[2].data.title = "Packen B";
  const plan = a.abgleichPlanen(hier, dort, basis);
  assert.equal(plan.zaehlung.uebernommen, 1); assert.equal(plan.konflikte.length, 1); assert.equal(plan.konflikte[0].id, "AUF-000003");
  const { akte, basis: neueBasis } = a.abgleichAnwenden(plan, {}, basis);
  assert.deepEqual(akte.records.map((r) => r.data.title), ["Einkaufen (hier geändert)", "Anrufen (dort geändert)", "Packen A"]);
  assert.equal(neueBasis["records:AUF-000002"], a.fingerabdruck(akte.records[1]));
  gruen("Mit gemerktem Stand: nur hier → bleibt, nur dort → still übernommen, beide → Frage");
}

// Gleiche laufende Nummer, andere Anlagezeit = verschiedene Einträge; Verweise wandern mit.
{
  const hier = leer(), dort = leer();
  hier.records = [rec("PER-000001", "2026-11-01T08:00:00Z", "Anna")];
  hier.sequences = { PER: 1 };
  dort.records = [rec("PER-000001", "2026-11-05T08:00:00Z", "Bert")];
  dort.relations = [{ id: "rel-1", fromType: "document", fromId: "d-1", toType: "person", toId: "PER-000001", relationType: "betrifft", createdAt: "2026-11-05T08:00:00Z", source: null, notes: null }];
  dort.documents = [doc("d-1", "sum-x", "Ausweis.pdf")];
  const plan = a.abgleichPlanen(hier, dort);
  assert.equal(plan.umbenannt["PER-000001"], "PER-000002"); assert.equal(plan.konflikte.length, 0);
  const { akte } = a.abgleichAnwenden(plan);
  assert.deepEqual(akte.records.map((r) => `${r.id}:${r.data.title}`), ["PER-000001:Anna", "PER-000002:Bert"]);
  assert.equal(akte.relations[0].toId, "PER-000002", "Verknüpfung zeigt auf den umbenannten Eintrag");
  assert.equal(akte.sequences.person, 2, "Zähler (je Art, wie nextFamilyRecordId ihn liest) steht hinter der neuen Nummer");
  gruen("Gleiche Nummer, andere Anlagezeit → neue Nummer, Verknüpfungen und Zähler mitgeführt");
}

// Dieselbe Datei zweimal abgelegt (gleiche Prüfsumme, andere Kennung) → einmal, Verweise auf die vorhandene.
{
  const hier = leer(), dort = leer();
  hier.documents = [doc("d-hier", "sum-gleich", "Brief.pdf")];
  dort.documents = [doc("d-dort", "sum-gleich", "Brief (Handy).pdf")];
  dort.relations = [{ id: "rel-2", fromType: "document", fromId: "d-dort", toType: "case", toId: "VOR-000001", relationType: "gehört zu", createdAt: "x", source: null, notes: null }];
  const plan = a.abgleichPlanen(hier, dort);
  const { akte } = a.abgleichAnwenden(plan);
  assert.equal(akte.documents.length, 1); assert.equal(akte.relations[0].fromId, "d-hier");
  assert.ok(plan.liste.some((z) => z.art === "gleich-datei"));
  gruen("Gleiche Prüfsumme unter anderer Kennung → dieselbe Datei, Verknüpfung auf die vorhandene");
}

// Archiviert bleibt archiviert, wenn nur eine Seite es geändert hat; Protokolle werden vereinigt.
{
  const start = leer(); start.documents = [doc("d-a", "s", "Alt.pdf")]; const basis = a.basisAus(start);
  const hier = structuredClone(start), dort = structuredClone(start);
  hier.documents[0].aussortiert = { am: "2026-11-07T10:00:00Z", vorherPfad: "x", verschoben: false };
  hier.auditLog = [{ id: "l1", at: "2026-11-07T10:00:00Z" }]; dort.auditLog = [{ id: "l2", at: "2026-11-08T10:00:00Z" }, { id: "l1", at: "2026-11-07T10:00:00Z" }];
  const { akte } = a.abgleichAnwenden(a.abgleichPlanen(hier, dort, basis), {}, basis);
  assert.ok(akte.documents[0].aussortiert, "Archivierung geht nicht verloren");
  assert.deepEqual(akte.auditLog.map((e) => e.id), ["l2", "l1"]);
  gruen("Archivierung auf einer Seite bleibt erhalten; Protokolle vereinigt, jüngstes oben");
}

// Zweimal hintereinander zusammenführen ändert nichts mehr (stabil).
{
  const hier = leer(), dort = leer();
  hier.records = [rec("FRI-000001", "t1", "A")]; dort.records = [rec("FRI-000001", "t2", "B")]; dort.documents = [doc("d", "s", "X.pdf")];
  const erst = a.abgleichAnwenden(a.abgleichPlanen(hier, dort));
  const zweit = a.abgleichPlanen(erst.akte, dort, erst.basis);
  assert.equal(zweit.konflikte.length, 0); assert.equal(zweit.zaehlung.neu, 0);
  const wieder = a.abgleichAnwenden(zweit, {}, erst.basis);
  assert.equal(a.fingerabdruck(wieder.akte.records), a.fingerabdruck(erst.akte.records));
  gruen("Zweiter Abgleich mit demselben Stand: keine Frage, nichts Neues, Ergebnis unverändert");
}

// Stufe C: gerätelokale Felder (Pfad, Speicherart) sind kein Unterschied; beim Übernehmen bleibt der eigene Pfad.
{
  const start = leer(); start.documents = [doc("d-1", "s1", "Brief.pdf")]; const basis = a.basisAus(start);
  const hier = structuredClone(start), dort = structuredClone(start);
  dort.documents[0].storedPath = "Familienakte/01_Dokumente/Anders/d-1.pdf"; dort.documents[0].storageType = "external";
  const p1 = a.abgleichPlanen(hier, dort, basis);
  assert.equal(p1.konflikte.length, 0); assert.equal(p1.zaehlung.gleich, 1, "anderer Pfad ist kein Unterschied");
  dort.documents[0].titel = "Brief vom Amt"; dort.documents[0].updatedAt = "2026-11-02T10:00:00Z";
  const p2 = a.abgleichPlanen(hier, dort, basis);
  assert.equal(p2.zaehlung.uebernommen, 1);
  const { akte } = a.abgleichAnwenden(p2, {}, basis);
  assert.equal(akte.documents[0].titel, "Brief vom Amt"); assert.equal(akte.documents[0].storedPath, "Familienakte/01_Dokumente/d-1.pdf", "eigener Pfad bleibt");
  assert.equal(akte.documents[0].storageType, undefined, "fremde lokale Felder kommen nicht mit");
  gruen("Gerätelokale Felder: anderer Pfad kein Unterschied; Titel wird übernommen, eigener Pfad bleibt");
}

// 2.28.154: dieselbe Sicherung mehrmals einlesen. Die Buchungen eines Kontoauszugs haben alle dieselbe Anlagezeit, und beim Umnummerieren wandert die Kontonummer im Eintrag mit.
// GEGEN=1 vergleicht nur den Inhalt (Stand vor der Berichtigung) → rot
if (process.env.GEGEN === "1") globalThis.__frueherAlt = true;
for (const alt of [false, true]) {
  const zeit = "2026-12-01T08:00:00.000Z", satz = (id, recordType, createdAt, data) => ({ id, recordType, createdAt, updatedAt: createdAt, status: "aktiv", source: null, notes: null, data });
  const buchung = (id, c, konto, text, cent) => satz(id, "payment", c, { portemonnaie: true, konto, title: text, cent, schluessel: `${konto.slice(-8)}|${text}|${cent}` });
  const dort = leer(); dort.records = [satz("KONTO-000001", "account", zeit, { portemonnaie: true, name: "Girokonto A" }), ...["Strom", "Gehalt", "Miete"].map((t, i) => buchung(`ZAHL-00000${i + 1}`, zeit, "KONTO-000001", t, 100 * (i + 1)))];
  const start = leer(); start.records = [satz("KONTO-000001", "account", "2026-11-01T08:00:00.000Z", { portemonnaie: true, name: "Girokonto C" }), buchung("ZAHL-000001", "2026-11-01T08:00:00.000Z", "KONTO-000001", "Eis", 300)];
  let akte = a.abgleichAnwenden(a.abgleichPlanen(start, structuredClone(dort))).akte; const bild = () => akte.records.map((r) => `${r.id} ${r.data.konto || ""} ${r.data.name || r.data.title}`).sort(), erst = bild();
  assert.equal(akte.records.length, 6, "zwei Konten, vier Buchungen");
  if (alt) akte = { ...akte, records: akte.records.map((r) => { const o = { ...r }; delete o.ursprung; return o; }) }; // zusammengeführt mit einer Fassung vor 2.28.154: keine feste Kennung
  else { const s = akte.records.find((r) => r.data.title === "Strom"); s.data = { ...s.data, notiz: "von Hand" }; s.updatedAt = "2026-12-20T08:00:00.000Z"; } // inzwischen von Hand ergänzt
  for (let i = 0; i < 3; i++) akte = a.abgleichAnwenden(a.abgleichPlanen(akte, structuredClone(dort)), {}).akte;
  assert.deepEqual(bild(), erst, "noch dreimal dieselbe Sicherung: nichts doppelt, nichts weg");
  if (!alt) assert.equal(akte.records.find((r) => r.data.title === "Strom").data.notiz, "von Hand", "die eigene Ergänzung bleibt");
  gruen(`Dieselbe Sicherung viermal eingelesen, Buchungen mit gleicher Anlagezeit${alt ? " (zuerst mit einer älteren Fassung)" : ""}: jede Buchung steht genau einmal da`);
}

// 2.28.155 (Fund der Durchsicht): „dort“ heißt „das andere Gerät zählt“ und bleibt auf dem Gerät, das es vermerkt hat. Paket, Festplatte und „Sicherung einlesen“ gehen alle durch diese Rechnung.
{
  const satz = (id, zeit, gesehen, offen = {}) => ({ id, recordType: "object", createdAt: zeit, updatedAt: zeit, status: "aktiv", source: null, notes: null, data: { haushaltsbuch: true, faecher: [], regelmaessig: [], weg: [], gelernt: {}, namen: {}, gesehen, offen, anker: {}, start: { am: "2026-12-01", zeit: "2026-12-01T08:00:00Z" } } });
  const nach = (neuer) => { const tablet = leer(), handy = leer(); tablet.documents = [doc("bon-frage", "s1", "a.txt"), doc("bon-neu", "s2", "b.txt"), doc("bon-gezaehlt", "s3", "c.txt")]; handy.documents = [...structuredClone(tablet.documents).map((d) => (d.id === "bon-neu" ? { ...d, id: "bon-neu-handy" } : d)), doc("bon-dritt", "s4", "d.txt")];
    tablet.records = [satz("OBJ-000001", "2026-12-02T08:00:00Z", { "bon-gezaehlt": "PAY-000001" }, { "bon-frage": { grund: "Wie bezahlt?" } })]; handy.records = [satz("OBJ-000001", neuer ? "2026-12-09T08:00:00Z" : "2026-12-01T09:00:00Z", { "bon-frage": "dort", "bon-neu-handy": "dort", "bon-gezaehlt": "dort", "bon-dritt": "dort" })];
    const plan = a.abgleichPlanen(tablet, handy), { akte } = a.abgleichAnwenden(plan), b = akte.records.filter((r) => r.data.haushaltsbuch); assert.equal(b.length, 1); return b[0].data; };
  for (const neuer of [true, false]) { const b = nach(neuer); assert.deepEqual(b.offen, { "bon-frage": { grund: "Wie bezahlt?" } }, "die offene Frage bleibt"); assert.deepEqual(b.gesehen, { "bon-gezaehlt": "PAY-000001", "bon-dritt": "dort" }, "Gezähltes bleibt gezählt, Ungezähltes zählt hier noch; nur was es hier nicht gab, bleibt beim anderen Gerät"); }
  gruen("Zusammenführen nimmt „das andere Gerät zählt“ nicht mit herüber: offene Frage und ungezählter Bon bleiben, gleich welches Buch jünger ist");
}

console.log(`\nAbgleich: ${n} Proben grün.`);
