// Eindeutige Kennungen (Kalender-Fehler 04.12.2026: Stift öffnet den falschen Termin, „Erledigt“ wirkt nicht).
const assert = (await import("node:assert/strict")).default;
const k = await import("../lib/kennungen.ts");
const a = await import("../lib/abgleich.ts");
const m = await import("../lib/family-data-model.ts");
let n = 0;
const gruen = (text) => { n++; console.log(`🟢 ${text}`); };
const leer = () => ({ documents: [], records: [], relations: [], memoryDrafts: [], linkDecisions: [], sequences: {}, auditLog: [] });
const frist = (id, createdAt, title, dueAt, status = "offen") => ({ id, recordType: "deadline", createdAt, updatedAt: createdAt, status, source: null, notes: null, data: { title, dueAt } });

// 1. Quelle: Backup einlesen bringt höhere Nummern mit; danach vergibt die Akte (z. B. beim Holen einer Google-Serie) keine belegte Nummer.
{
  const hier = leer(), dort = leer();
  hier.records = [frist("FRIST-000001", "2026-11-01T08:00:00Z", "Physiotherapie", "2026-12-01")];
  hier.sequences = { deadline: 1 };
  dort.records = [1, 2, 3, 4].map((i) => frist(`FRIST-00000${i}`, i === 1 ? "2026-11-01T08:00:00Z" : `2026-11-0${i}T08:00:00Z`, "Physiotherapie", `2026-12-0${i}`));
  dort.sequences = { deadline: 4 };
  const { akte } = a.abgleichAnwenden(a.abgleichPlanen(hier, dort));
  assert.deepEqual(akte.records.map((r) => r.id).sort(), ["FRIST-000001", "FRIST-000002", "FRIST-000003", "FRIST-000004"]);
  assert.ok((akte.sequences.deadline || 0) >= 4, `Zähler deadline steht bei ${akte.sequences.deadline}, belegt ist FRIST-000004`);
  const { id } = m.nextFamilyRecordId("deadline", akte.sequences);
  assert.ok(!akte.records.some((r) => r.id === id), `neue Kennung ${id} ist schon belegt`);
  gruen("Nach Backup einlesen: Zähler je Art hinter der höchsten Nummer, die nächste Frist bekommt eine freie Kennung");
}

// 2. Zähler nachziehen: auch ohne gespeicherten Zähler und mit altem Präfix-Schlüssel.
{
  const s = k.zaehlerNachziehen([frist("FRIST-000007", "x", "a", "2026-12-01"), { id: "PER-000003", recordType: "person" }, { id: "frei", recordType: "task" }], { FRIST: 9, deadline: 2 });
  assert.equal(s.deadline, 7); assert.equal(s.person, 3); assert.equal(s.FRIST, 9);
  gruen("zaehlerNachziehen: höchste vergebene Nummer je Art, fremde Kennungen bleiben unberührt");
}

// 3. Reparieren: zwei Einträge mit gleicher Kennung an verschiedenen Tagen → der zweite bekommt eine neue, Verknüpfungen gehen mit.
{
  const akte = { records: [
    frist("FRIST-000002", "2026-11-01T08:00:00Z", "Physiotherapie", "2026-12-04", "erledigt"),
    frist("FRIST-000003", "2026-11-01T08:00:00Z", "Zahnarzt", "2026-12-10"),
    frist("FRIST-000002", "2026-12-01T08:00:00Z", "Physiotherapie", "2026-12-17"),
  ], relations: [{ id: "rel-1", fromType: "deadline", fromId: "FRIST-000002", toType: "person", toId: "PER-000001", relationType: "betrifft" }], sequences: { deadline: 1 } };
  const u = k.doppelteKennungenTrennen(akte);
  assert.equal(u.length, 1); assert.equal(u[0].alt, "FRIST-000002"); assert.equal(u[0].neu, "FRIST-000004");
  assert.deepEqual(akte.records.map((r) => `${r.id}:${r.data.dueAt}`), ["FRIST-000002:2026-12-04", "FRIST-000003:2026-12-10", "FRIST-000004:2026-12-17"]);
  assert.equal(new Set(akte.records.map((r) => r.id)).size, 3);
  assert.equal(akte.sequences.deadline, 4);
  assert.deepEqual(akte.relations.map((v) => v.fromId).sort(), ["FRIST-000002", "FRIST-000004"]);
  assert.equal(new Set(akte.relations.map((v) => v.id)).size, 2);
  // Gleiche Eingabe → gleiches Ergebnis (die Akte repariert beim Lesen, gespeichert wird beim nächsten Schreiben).
  const nochmal = { records: structuredClone(akte.records), relations: [], sequences: {} };
  assert.equal(k.doppelteKennungenTrennen(nochmal).length, 0, "nach der Reparatur ist nichts mehr doppelt");
  gruen("Doppelte Kennung: der erste behält sie, der zweite bekommt die nächste freie Nummer, Verknüpfungen für beide");
}

// 4. Abgleich: auch ein älterer Stand mit doppelter Kennung kommt eindeutig heraus.
{
  const hier = leer(), dort = leer();
  hier.records = [frist("FRIST-000001", "2026-11-01T08:00:00Z", "A", "2026-12-01"), frist("FRIST-000001", "2026-11-02T08:00:00Z", "B", "2026-12-07")];
  const { akte } = a.abgleichAnwenden(a.abgleichPlanen(hier, dort));
  assert.equal(new Set(akte.records.map((r) => r.id)).size, akte.records.length);
  gruen("Abgleich: Ergebnis ohne doppelte Kennungen");
}
console.log(`\nEindeutige Kennungen: ${n} Proben grün.`);
