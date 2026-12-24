// 2.28.143: welche Verknüpfungen fehlen nach einer abgebrochenen Übergabe (lib/verknuepfung-nachtrag.ts)? Alles erfunden.
import assert from "node:assert/strict";
import { fehlendeVerknuepfungen, nachtragGruppen, nachtragSatz } from "../lib/verknuepfung-nachtrag.ts";
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const org = "Im Datei-Organizer eingeordnet: Wohnen · Art: Rechnung · Absender: Muster Energie";
const dok = (id, notes = org, mehr = {}) => ({ id, originalName: `${id}.pdf`, titel: `Rechnung ${id}`, notes, ...mehr });
const fall = (id, title, status = "aktiv") => ({ id, recordType: "case", status, createdAt: "2026-01-01", data: { title } });
const rel = (fromId, toType, toId, relationType) => ({ id: `${fromId}-${toId}`, fromType: "document", fromId, toType, toId, relationType });
const akte = (x) => ({ documents: [], records: [], relations: [], auditLog: [], linkDecisions: [], ...x });
const JA = new Set(["mieterhöhung 2025"]), fehlend = (a, e, neu = JA) => fehlendeVerknuepfungen(a, e, neu);
const ein = (...ids) => new Map(ids.map((i) => [i, "Mieterhöhung 2025"]));

{ const l = fehlend(akte({ documents: [dok("a"), dok("b"), dok("c")], relations: [rel("a", "case", "F1", "gehört zu"), rel("a", "organisation", "O1", "Absender"), rel("b", "organisation", "O1", "Absender")], records: [fall("F1", "Mieterhöhung 2025")] }), ein("a", "b"));
  assert.deepEqual(l, [{ id: "b", titel: "Rechnung b", vorgang: "Mieterhöhung 2025", absender: null }, { id: "c", titel: "Rechnung c", vorgang: null, absender: "Muster Energie" }]);
  assert.equal(nachtragSatz(l), "1 Brief ist noch keinem Vorgang zugeordnet · bei 1 Brief fehlt die Verknüpfung zum Absender");
  assert.deepEqual(nachtragGruppen(l).map((g) => [g.name, g.eintraege.length]), [["Mieterhöhung 2025", 1], ["Nur der Absender fehlt", 1]]);
  gruen("Nur Fehlendes: Vorgang aus der Eingangsliste, Absender aus der Notiz; Satz und Gruppen stimmen"); }
{ const basis = { documents: [dok("a")], relations: [rel("a", "organisation", "O1", "Absender")] };
  assert.equal(fehlend(akte(basis), ein("a")).length, 1);
  for (const [action, details] of [["Zusammenhang gelöst", "a ↔ F1: Nur die Verbindung wurde entfernt"], ["Zusammenhang abgelehnt", "a soll bei unverändertem Kontext nicht erneut"], ["Nachtrag zurückgenommen", "a ↔ Vorgang/Absender: wieder entfernt"]])
    assert.equal(fehlend(akte({ ...basis, auditLog: [{ action, recordId: "x", details }] }), ein("a")).length, 0, action);
  gruen("Von Hand Gelöstes, Abgelehntes und Zurückgenommenes wird nie wieder angeboten (Gegenprobe: ohne Protokoll 1)"); }
{ const d = { documents: [dok("a")], relations: [rel("a", "organisation", "O1", "Absender")] };
  assert.equal(fehlend(akte({ ...d, records: [fall("F1", "mieterhöhung  2025", "erledigt")] }), ein("a")).length, 0);
  assert.equal(fehlend(akte({ ...d, records: [fall("F1", "Mieterhöhung 2025", "erledigt"), fall("F2", "Mieterhöhung 2025")] }), ein("a")).length, 1);
  gruen("Gibt es den Vorgang nur noch erledigt oder archiviert, entsteht kein zweiter; ein offener gleichen Namens wird benutzt"); }
{ assert.equal(fehlend(akte({ documents: [dok("a", "FaWoGa: Wohnen · Absender: Muster Energie"), dok("b", org, { aussortiert: { am: "x" } }), dok("c", null)] }), ein("b")).length, 0);
  assert.equal(nachtragSatz([]), "");
  gruen("Unterlagen, die nicht aus dem Organizer kamen, und Aussortiertes bleiben außen vor"); }
console.log(`Verknüpfungen nachtragen: ${n} grün`);
