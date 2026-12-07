// Eingang und Bibliothek zeigen denselben Bestand (Brief 2026-12-08 Punkte 1–3, 15–17).
const assert = (await import("node:assert/strict")).default;
const b = await import("../lib/eingang-bestand.ts");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const doc = (id, o = {}) => [id, { id, titel: `Titel ${id}`, bereich: "Wohnen", aussortiert: false, eigenerTitel: true, ...o }];
const bestand = new Map([doc("D1"), doc("D2", { aussortiert: true }), doc("D3", { eigenerTitel: false, titel: "data_Roentgen.pdf" })]);
const e = (id, o = {}) => ({ id, status: "Übernommen", savedDocumentId: "D1", addedAt: "2026-12-07T10:00:00Z", file: { name: "a.pdf", size: 10 }, analysis: { title: "Röntgen Schulter" }, ...o });

assert.deepEqual(b.eingangDokument(e("1"), bestand), { stand: "da", titel: "Titel D1", bereich: "Wohnen" });
assert.deepEqual(b.eingangDokument(e("2", { savedDocumentId: "D2" }), bestand), { stand: "aussortiert", titel: "Titel D2" });
assert.deepEqual(b.eingangDokument(e("3", { savedDocumentId: "WEG" }), bestand), { stand: "fehlt" });
assert.deepEqual(b.eingangDokument(e("4", { savedDocumentId: null }), bestand), { stand: "fehlt" });
assert.equal(b.eingangDokument(e("5", { status: "Prüfung erforderlich" }), bestand), null);
assert.equal(b.eingangDokument(e("6"), null), null, "ohne geladenen Bestand kein Urteil");
gruen("Übernommen: Dokument da (mit echtem Bereich/Titel), aus der Akte genommen oder fehlt; ohne Bestand kein Urteil");

const q = [e("a"), e("b", { status: "Prüfung erforderlich", file: { name: "b.pdf", size: 5 } }), e("c", { savedDocumentId: "WEG", file: { name: "c.pdf", size: 7 } }), e("d", { status: "Nicht übernommen", file: { name: "d.pdf", size: 1 } })];
assert.equal(b.schonImEingang({ name: "a.pdf", size: 10 }, q), null, "übernommen: geht über „Mögliche Dublette“");
assert.equal(b.schonImEingang({ name: "b.pdf", size: 5 }, q)?.id, "b");
assert.equal(b.schonImEingang({ name: "b.pdf", size: 6 }, q), null);
assert.equal(b.schonImEingang({ name: "d.pdf", size: 1 }, q), null);
gruen("Dieselbe Datei kommt nicht zweimal in den Eingang solange sie wartet; Übernommenes läuft über „Mögliche Dublette“");

const jetzt = new Date("2026-12-08T00:00:00Z");
const weg = b.eingangAufraeumen([
  e("alt", { addedAt: "2026-10-01T00:00:00Z", savedDocumentId: "D9" }),
  e("altNein", { status: "Nicht übernommen", addedAt: "2026-10-01T00:00:00Z" }),
  e("altOffen", { status: "Prüfung erforderlich", addedAt: "2026-10-01T00:00:00Z" }),
  e("x1", { addedAt: "2026-12-01T00:00:00Z" }), e("x2", { addedAt: "2026-12-05T00:00:00Z" }), e("x3", { addedAt: "2026-12-03T00:00:00Z" }),
  e("y", { savedDocumentId: "D3" }),
], jetzt);
assert.deepEqual([...weg].sort(), ["alt", "altNein", "x1", "x3"]);
gruen("Aufräumen: Erledigtes nach 30 Tagen, doppelte „Übernommen“ auf dasselbe Dokument (neuester bleibt); Offenes nie");

const t = b.titelNachtragen([e("t1", { savedDocumentId: "D3" }), e("t2"), e("t3", { savedDocumentId: "D3", analysis: { title: "anders" } })], bestand, (i) => i.analysis.title);
assert.deepEqual(t, [{ id: "D3", titel: "Röntgen Schulter" }]);
assert.deepEqual(b.titelNachtragen([e("t4", { savedDocumentId: "D3", analysis: { title: "a.pdf" } })], bestand, (i) => i.analysis.title), []);
gruen("Titel nachtragen nur für Dokumente ohne eigenen Titel, einmal je Dokument, nie den Dateinamen");
console.log(`Eingang-Bestand: ${n} Proben grün`);
