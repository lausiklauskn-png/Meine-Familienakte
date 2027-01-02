// Kalender je Person (Klaus 20.11.2026): wer gehört zu einem Termin, fest/vorläufig/abgelehnt, privat = „belegt“, Überschneidung.
const assert = (await import("node:assert/strict")).default;
const k = await import("../lib/kalender-familie.ts");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const termin = (id, data = {}) => ({ id, recordType: "task", status: "offen", createdAt: "", updatedAt: "", source: "", notes: null, data: { title: id, dueAt: "2026-11-22", ...data } });
const rel = (from, to) => ({ id: from + to, fromType: "task", fromId: from, toType: "person", toId: to, relationType: "betrifft", createdAt: "", source: null, notes: null });

const a = termin("T1", { fuer: ["anna", "bernd"], von: "anna", vorlaeufig: true });
assert.deepEqual(k.personenVon(a, []), ["anna", "bernd"]);
assert.deepEqual(k.personenVon(termin("T2"), [rel("T2", "clara")]), ["clara"]);
gruen("Personen eines Termins: für, von, Verknüpfung „betrifft“");

assert.equal(k.gehoertMir(a, [], "anna"), true); assert.equal(k.gehoertMir(a, [], "clara"), false);
assert.equal(k.gehoertMir(termin("T3"), [], "clara"), true); assert.equal(k.gehoertMir(a, [], null), true);
gruen("Mein Kalender: eigene Termine und solche ohne Person; ohne Besitzer alles");

assert.equal(k.terminStand(a), "vorläufig");
assert.equal(k.terminStand(termin("T4", { ...a.data, antworten: { bernd: "passt" } })), "fest");
assert.equal(k.terminStand(termin("T5", { ...a.data, antworten: { bernd: "passt-nicht" } })), "abgelehnt");
assert.equal(k.terminStand(termin("T6")), "fest");
gruen("Stand: vorläufig → fest, wenn alle passt sagen; passt nicht lehnt ab");

assert.equal(k.darfAntworten(a, "bernd"), true); assert.equal(k.darfAntworten(a, "anna"), false); assert.equal(k.darfAntworten(a, "clara"), false);
gruen("Antworten dürfen nur Mitgemeinte, nicht wer angelegt hat");

const p = termin("T7", { fuer: ["anna"], von: "anna", privat: true });
assert.equal(k.nurBelegt(p, [], "bernd"), true); assert.equal(k.nurBelegt(p, [], "anna"), false); assert.equal(k.nurBelegt(a, [], "bernd"), false);
gruen("Privat: die anderen sehen nur „belegt“");

const recs = [termin("F", { fuer: ["bernd"], von: "bernd", dueTime: "18:30" }), termin("G", { fuer: ["bernd"], dueTime: "21:00" })];
const ue = k.ueberschneidungen(recs, [], { tag: "2026-11-22", zeit: "19:00", personen: ["anna", "bernd"] });
assert.equal(ue.length, 1); assert.equal(ue[0].record.id, "F"); assert.equal(ue[0].person, "bernd");
assert.equal(k.ueberschneidungen(recs, [], { tag: "2026-11-23", zeit: "19:00", personen: ["bernd"] }).length, 0);
assert.equal(k.ueberschneidungen(recs, [], { tag: "2026-11-22", zeit: "", personen: ["bernd"] }).length, 0);
gruen("Überschneidung: selbe Person, selber Tag, unter einer Stunde");

// 2.28.170: Termine aus der Familiengruppe zählen mit, nach derselben Regel. GEGEN=gruppe rechnet wie bis 2.28.169.
if (process.env.GEGEN === "gruppe") globalThis.__gruppeKollisionAlt = true;
{ const { uidVon } = await import("../lib/kennungen.ts"), T = "2026-11-22", gt = (uid, von, x = {}, meiner = false) => ({ uid, von, meiner, antworten: {}, termin: { titel: `T ${uid}`, tag: T, n: 1, von: "x", ...x } });
  const namen = { anna: "Anna Beispiel", bernd: "Bernd Beispiel" }, rechne = (s, o = {}) => { const r = o.recs || [], neu = { tag: T, zeit: o.zeit ?? "19:00", personen: o.wer || ["anna"] }; return k.gruppenUeberschneidungen({ termine: [], vonAnderen: [], vonMir: [], ...s }, r, [], neu, k.ueberschneidungen(r, [], neu), "anna", (p) => namen[p] || "").map((x) => [x.wer, x.titel, x.zeit]); };
  assert.deepEqual(rechne({ termine: [gt("oma1", "Oma", { zeit: "18:30" })] }), [["Oma", "T oma1", "18:30"]]);
  assert.deepEqual(rechne({ vonMir: [gt("ich1", "Anna", { zeit: "19:30" }, true)] }), [[null, "T ich1", "19:30"]]);
  gruen("Familiengruppe: Termin eines anderen zählt mit seinem Namen, eigener aus der anderen App als „du“");
  const weg = { ganztag: gt("a", "Oma"), mehrtag: gt("b", "Oma", { tag: "2026-11-21", bisTag: "2026-11-23", zeit: "19:00" }), stunde: gt("c", "Oma", { zeit: "20:00" }), vortag: gt("d", "Oma", { tag: "2026-11-21", zeit: "19:00" }) };
  for (const [was, x] of Object.entries(weg)) { assert.deepEqual(rechne({ termine: [x] }), [], was); const r = termin("X", { fuer: ["anna"], dueAt: x.termin.tag, dueTime: x.termin.zeit, bisTag: x.termin.bisTag }); assert.equal(k.ueberschneidungen([r], [], { tag: T, zeit: "19:00", personen: ["anna"] }).length, 0, `Akte: ${was}`); }
  assert.deepEqual(rechne({ termine: [gt("e", "Oma", { zeit: "00:15" })] }, { zeit: "23:45" }), []); assert.deepEqual(rechne({ termine: [gt("f", "Oma", { zeit: "19:00" })] }, { zeit: "" }), []);
  assert.equal(rechne({ termine: [gt("g", "Oma", { bisTag: "2026-11-24", zeit: "19:00" })] }).length, 1);
  gruen("Ganztägig, ohne Uhrzeit, mehrtägig, Mitternacht: genau wie innerhalb der Akte");
  const hier = termin("TASK-000001", { title: "Zahnarzt", fuer: ["anna"], von: "anna", dueTime: "18:30" }), uid = uidVon("records", hier);
  assert.deepEqual(rechne({ vonAnderen: [gt(uid, "Anna", { titel: "Zahnarzt", zeit: "18:30" })] }, { recs: [hier] }), []);
  assert.deepEqual(rechne({ vonMir: [gt("andere-app", "Anna", { titel: "zahnarzt ", zeit: "18:30" }, true)] }, { recs: [hier] }), []);
  assert.deepEqual(rechne({ termine: [gt("oma2", "Oma", { titel: "Zahnarzt", zeit: "18:30" })] }, { recs: [hier] }), [["Oma", "Zahnarzt", "18:30"]]);
  gruen("Nicht doppelt: gleiche Kennung oder in beiden Apps eingetragen; gleicher Titel bei jemand anderem bleibt");
  const ohnePerson = termin("TASK-000002", { title: "Kuchen", dueTime: "18:30" }), u2 = uidVon("records", ohnePerson), g2 = [gt(u2, "Oma", { titel: "Kuchen", zeit: "18:30" })];
  assert.deepEqual(rechne({ vonAnderen: g2 }, { recs: [ohnePerson] }), [["Oma", "Kuchen", "18:30"]]); assert.deepEqual(rechne({ vonAnderen: g2 }, { recs: [{ ...ohnePerson, status: "erledigt" }] }), []);
  assert.deepEqual(rechne({ vonAnderen: g2 }, { recs: [{ ...ohnePerson, data: { ...ohnePerson.data, privat: true, von: "bernd" } }] }), [["Oma", null, "18:30"]]);
  gruen("Steht er auch in dieser Akte: Name aus der Gruppe, Erledigtes zählt nicht, hier Privates ohne Titel"); }

const e = k.familienEingabe({ fuer: ["anna", "anna", ""], vorlaeufig: false, privat: true, antworten: {} });
assert.deepEqual(e, { fuer: ["anna"], privat: true });
assert.deepEqual(k.antwortSetzen({ antworten: { x: "passt" } }, "x", null).antworten, {});
gruen("Eingabe gesäubert, Antwort zurücknehmen");
console.log(`Kalender je Person: ${n} grün`);
