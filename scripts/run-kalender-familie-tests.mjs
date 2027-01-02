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

// 2.28.170: Termine aus der Familiengruppe zählen mit, nach derselben Regel. GEGEN=gruppe rechnet ohne sie (bis 2.28.169), GEGEN=spanne nur nach dem Beginn am selben Tag.
if (process.env.GEGEN === "spanne") globalThis.__spanneAlt = true;
if (process.env.GEGEN === "gruppe") globalThis.__gruppeKollisionAlt = true;
{ const { uidVon } = await import("../lib/kennungen.ts"), T = "2026-11-22", gt = (uid, von, x = {}, meiner = false) => ({ uid, von, meiner, antworten: {}, termin: { titel: `T ${uid}`, tag: T, n: 1, von: "x", ...x } });
  const namen = { anna: "Anna Beispiel", bernd: "Bernd Beispiel" }, rechne = (s, o = {}) => { const r = o.recs || [], neu = { tag: T, zeit: o.zeit ?? "19:00", personen: o.wer || ["anna"] }; return k.gruppenUeberschneidungen({ termine: [], vonAnderen: [], vonMir: [], ...s }, r, [], neu, k.ueberschneidungen(r, [], neu), "anna", (p) => namen[p] || "").map((x) => [x.wer, x.titel, x.zeit]); };
  assert.deepEqual(rechne({ termine: [gt("oma1", "Oma", { zeit: "18:30" })] }), [["Oma", "T oma1", "18:30"]]);
  assert.deepEqual(rechne({ vonMir: [gt("ich1", "Anna", { zeit: "19:30" }, true)] }), [[null, "T ich1", "19:30"]]);
  gruen("Familiengruppe: Termin eines anderen zählt mit seinem Namen, eigener aus der anderen App als „du“");
  const weg = { ganztag: gt("a", "Oma"), mehrtagOhneZeit: gt("b", "Oma", { tag: "2026-11-21", bisTag: "2026-11-23" }), stunde: gt("c", "Oma", { zeit: "20:00" }), vortag: gt("d", "Oma", { tag: "2026-11-21", zeit: "19:00" }) };
  for (const [was, x] of Object.entries(weg)) { assert.deepEqual(rechne({ termine: [x] }), [], was); const r = termin("X", { fuer: ["anna"], dueAt: x.termin.tag, dueTime: x.termin.zeit, bisTag: x.termin.bisTag }); assert.equal(k.ueberschneidungen([r], [], { tag: T, zeit: "19:00", personen: ["anna"] }).length, 0, `Akte: ${was}`); }
  assert.deepEqual(rechne({ termine: [gt("f", "Oma", { zeit: "19:00" })] }, { zeit: "" }), []);
  assert.equal(rechne({ termine: [gt("g", "Oma", { bisTag: "2026-11-24", zeit: "19:00" })] }).length, 1);
  gruen("Ganztägig (auch über mehrere Tage) und ohne Uhrzeit warnt nie, genau wie innerhalb der Akte");
  // Zeiträume: [alter Termin, neuer Termin, Warnung?, Anzeige], je in der Akte und aus der Gruppe, und mit vertauschten Rollen
  const S = (tag, zeit, endeZeit, bisTag) => ({ tag, zeit, ...(endeZeit ? { endeZeit } : {}), ...(bisTag ? { bisTag } : {}) }), V = "2026-11-21", N = "2026-11-23", akteWarnt = (a, n) => k.ueberschneidungen([termin("X", { fuer: ["anna"], dueAt: a.tag, dueTime: a.zeit, bisTag: a.bisTag, endeZeit: a.endeZeit })], [], { ...n, personen: ["anna"] }).map((x) => x.wann), gruppeWarnt = (a, n) => k.gruppenUeberschneidungen({ termine: [gt("x", "Oma", a)], vonAnderen: [], vonMir: [] }, [], [], n, [], "anna", () => "").map((x) => x.wann);
  const FAELLE = [["mitten im Zeitraum", S(T, "14:00", "17:00"), S(T, "16:00"), "14:00–17:00"], ["Ende berührt Beginn", S(T, "14:00", "15:00"), S(T, "15:00"), null], ["kurz vor dem Ende", S(T, "14:00", "15:30"), S(T, "15:29"), "14:00–15:30"], ["neuer umschließt den alten", S(T, "15:00", "15:30"), S(T, "12:00", "18:00"), "15:00–15:30"], ["ohne Endzeit, 59 Minuten", S(T, "14:00"), S(T, "14:59"), "14:00"], ["ohne Endzeit, 60 Minuten", S(T, "14:00"), S(T, "15:00"), null],
    ["zweiter Tag eines mehrtägigen", S(V, "09:00", "17:00", N), S(T, "19:00"), "21.11. 09:00 bis 23.11. 17:00"], ["letzter Tag, vor dem Ende", S(V, "09:00", "17:00", N), S(N, "16:00"), "21.11. 09:00 bis 23.11. 17:00"], ["letzter Tag, nach dem Ende", S(V, "09:00", "17:00", N), S(N, "17:00"), null], ["mehrtägig ohne Endzeit: ganzer letzter Tag", S(V, "09:00", "", N), S(N, "22:00"), "21.11. 09:00 bis 23.11."], ["erster Tag, vor dem Beginn", S(V, "09:00", "17:00", N), S(V, "07:00"), null],
    ["über Mitternacht, 22 bis 2 Uhr", S(V, "22:00", "02:00"), S(T, "01:00"), "21.11. 22:00–02:00"], ["über Mitternacht, danach", S(V, "22:00", "02:00"), S(T, "02:00"), null], ["kurz vor und nach Mitternacht", S(V, "23:45"), S(T, "00:15"), "21.11. 23:45"], ["kurzer Termin, Beginn unter einer Stunde: warnt wie bisher", S(T, "14:30", "14:45"), S(T, "15:00"), "14:30–14:45"]];
  for (const [was, a, n, text] of FAELLE) { for (const [wo, f] of [["Akte", akteWarnt], ["Gruppe", gruppeWarnt]]) { assert.deepEqual(f(a, n), text ? [text] : [], `${wo}: ${was}`); assert.equal(f(n, a).length, text ? 1 : 0, `${wo}, vertauscht: ${was}`); } }
  gruen(`Echte Zeiträume: ${FAELLE.length} Fälle, in der Akte und aus der Gruppe, auch mit vertauschten Rollen`);
  // Alles, was bisher warnte, warnt weiter: die alte Regel daneben gerechnet, 20000 zufällige Paare
  let x = 170; const z = (n) => { x = (x * 1103515245 + 12345) % 2147483648; return Math.floor(x / 2147483648 * n); }, uhr = () => `${String(z(24)).padStart(2, "0")}:${String(z(12) * 5).padStart(2, "0")}`, paar = () => S([V, T, N][z(3)], z(6) ? uhr() : "", z(2) ? uhr() : "", z(4) ? "" : "2026-11-24"), min = (u) => Number(u.slice(0, 2)) * 60 + Number(u.slice(3)); let alt = 0;
  for (let i = 0; i < 20000; i++) { const a = paar(), n = paar(); if (a.zeit && n.zeit && a.tag === n.tag && Math.abs(min(a.zeit) - min(n.zeit)) < 60) { alt++; assert.equal(akteWarnt(a, n).length, 1, JSON.stringify([a, n])); } if (!a.zeit || !n.zeit) assert.equal(akteWarnt(a, n).length, 0); assert.equal(akteWarnt(a, n).length, akteWarnt(n, a).length, JSON.stringify([a, n])); }
  assert.ok(alt > 300, alt); gruen(`Alles, was bisher warnte, warnt weiter (${alt} von 20000 zufälligen Paaren)`);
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
