// 2.28.157 (Befund 31.12.2026): Nummern des Gerätekalenders gelten nur auf ihrem Gerät. Reine Rechnung; der ganze Weg mit zwei Geräten steht in tests/ui/kalender-zwei-geraete-157.test.mjs. Alles erfunden.
// GEGEN=1 Nummern reisen wie bis 2.28.156 mit · GEGEN=2 Kalenderangaben zählen wieder als Unterschied · GEGEN=3 zusammengeratene Paare bleiben eins  → rot
import assert from "node:assert/strict";
const G = process.env.GEGEN || ""; if (G === "1") globalThis.__nummernAlt = true; if (G === "2") globalThis.__kalenderFrageAlt = true; if (G === "3") globalThis.__paareAlt = true; if (G === "4") globalThis.__spurAlt = true; /* 4: endgültig Gelöschtes ohne Abdruck → kommt auf dem zweiten Gerät wieder */
const S = await import("../lib/server-abgleich.ts"), N = await import("../lib/kalender-nummern.ts"), K = await import("../lib/kalender.ts"), E = await import("../lib/kalender-einlesen.ts"), D = await import("../lib/kalender-geraet.ts"), A = await import("../lib/abgleich.ts"), M = await import("../lib/kalender-erledigt.ts");
let gruen = 0, rot = 0; const probe = async (name, tun) => { D.kalenderGeraetSetzen(null); try { await tun(); gruen++; console.log(`🟢 ${name}`); } catch (e) { rot++; console.log(`🔴 ${name}: ${String(e.message).split("\n").slice(0, 14).join(" ").slice(0, 700)}`); } };
const kopie = (x) => JSON.parse(JSON.stringify(x)); let uhr = Date.parse("2026-12-01T08:00:00Z"); const zeit = () => new Date(uhr += 60000).toISOString();
const akte = (records) => ({ documents: [], records, relations: [], memoryDrafts: [], linkDecisions: [], sequences: {}, auditLog: [] });
/** Termin im Gerätekalender → Zeile, wie die App sie holt. `g` = Vermerk des Geräts */
const fremd = (nr, titel, tag, uhrzeit = "10:00", kal = "3") => ({ eintragId: nr, kalenderId: kal, titel, beginn: new Date(`${tag}T${uhrzeit}:00`).toISOString(), ende: new Date(new Date(`${tag}T${uhrzeit}:00`).getTime() + 3600000).toISOString(), ganztags: false });
const geholt = (id, t, g, mehr = {}) => { D.kalenderGeraetSetzen(g); const f = E.felderAus(t), q = E.quelleAus(t, "geraet", f, "Familie"), am = zeit(); D.kalenderGeraetSetzen(null); return { id, recordType: "deadline", status: "offen", source: "Kalender: Familie", notes: null, createdAt: am, updatedAt: am, ...mehr, data: { title: f.title, dueAt: f.dueAt, dueTime: f.dueTime, endeZeit: f.endeZeit, kalenderEintragen: true, kalenderQuelle: q, kalender: [{ anbieter: "geraet", kalenderId: t.kalenderId, eintragId: t.eintragId, stand: q.stand, am, ...(g ? { geraet: g } : {}) }], ...(mehr.data || {}) } }; };
const eigene = (id, titel, tag, nr, g, kal = "3") => { const am = zeit(); return { id, recordType: "deadline", status: "offen", source: null, notes: null, createdAt: am, updatedAt: am, data: { title: titel, dueAt: tag, kalenderEintragen: true, ...(nr ? { kalender: [{ anbieter: "geraet", kalenderId: kal, eintragId: nr, stand: "x", am, ...(g ? { geraet: g } : {}) }] } : {}) } }; };
const imKal = (t, beschreibung = "") => ({ kalenderId: t.kalenderId, titel: t.titel, beginn: t.beginn, ende: t.ende, ganztags: false, beschreibung, uid: "" });
/** Zwei Geräte über den Server; nach jeder Runde legt jedes seinen Stand neu hin */
const geraet = (id, a) => { const g = { id, akte: a, buch: S.buchNeu(id), offen: [] }; g.stand = () => { const l = S.lageVon(g.akte); S.nachtragen(g.buch, l); return kopie(S.faecher(g.akte, l, g.buch)); }; g.runde = (h) => { S.nachtragen(g.buch, S.lageVon(g.akte)); const r = S.zusammenfuehren(g.akte, g.buch, S.fernAus(h.id, h.id, Object.values(h.stand())), { dateiDa: () => true, antworten: g.antworten }); g.akte = r.akte; g.buch = r.buch; g.offen = r.offen; }; return g; };
const bis = (a, b, n = 4) => { for (let i = 0; i < n; i++) { a.runde(b); b.runde(a); } }, titel = (g) => g.akte.records.map((r) => r.data.title).sort();
const plan = (g, kal) => { D.kalenderGeraetSetzen(g.id); const p = K.abgleichPlan(g.akte.records, { anbieter: "geraet", kalenderId: kal }).filter((s) => s.art !== "gleich"); D.kalenderGeraetSetzen(null); return p; };

await probe("Zurückschreiben nur, wenn dort noch steht, was zuletzt gesehen oder geschrieben wurde (2.28.165)", () => {
  const t = fremd("7", "Zahnarzt", "2027-02-03"), q = E.quelleAus(t, "geraet", E.felderAus(t), "Familie"), im = (x, kal = "3") => ({ ...imKal(x), kalenderId: kal });
  assert.equal(N.geholtSteht(q, im(t)), true); assert.equal(N.geholtSteht(q, undefined), false, "nicht mehr da"); assert.equal(N.geholtSteht(q, im(t, "4")), false, "anderer Kalender");
  assert.equal(N.geholtSteht(q, im({ ...t, titel: "Turnen" })), false, "anderer Titel"); assert.equal(N.geholtSteht(q, im(fremd("7", "Zahnarzt", "2027-02-03", "11:00"))), false, "andere Zeit");
  const neu = fremd("7", "Zahnarzt", "2027-02-03", "12:00"); assert.equal(N.geholtSteht({ ...q, geschrieben: E.zeitStand(neu) }, im(neu)), true, "selbst geschrieben"); assert.equal(N.geholtSteht({ ...q, geschrieben: E.zeitStand(neu) }, im(t)), false, "im Kalender auf die alte Zeit zurückgestellt"); assert.equal(N.geholtSteht({ ...q, eintragId: "7#123" }, im(neu)), false, "Folge einer Serie, dort geändert");
  const punkt = { ...t, ende: t.beginn }, qp = E.quelleAus(punkt, "geraet", E.felderAus(punkt), "Familie"); assert.equal(N.geholtSteht(qp, { ...im(punkt), ende: null }), true, "ohne Ende");
});
await probe("Eine Frist mit Kalendernummer kommt an, die Nummer nicht; das andere Gerät löscht und ändert nichts Fremdes, auch wenn sie erledigt ist", () => {
  const T = geraet("T", akte([eigene("FRIST-000001", "Einspruch abschicken", "2027-02-10", "812", "T")])), H = geraet("H", akte([])); bis(T, H);
  assert.deepEqual(titel(H), ["Einspruch abschicken"]); for (const [wo, was] of [["auf dem Server", Object.values(T.stand())], ["am anderen Gerät", H.akte]]) assert.ok(!/"812"|:812\b/.test(JSON.stringify(was)), `Nummer steht ${wo}`); /* nur als ganzer Wert: „812“ steckt zufällig auch in Zeiten und Kennungen */
  assert.deepEqual(plan(H, "5").map((s) => s.art), ["anlegen"]); assert.equal(T.akte.records[0].data.kalender[0].eintragId, "812");
  T.akte.records[0].status = "erledigt"; T.akte.records[0].updatedAt = zeit(); bis(T, H); assert.equal(H.akte.records[0].status, "erledigt"); assert.deepEqual(plan(H, "5"), []); assert.deepEqual(plan(T, "3").map((s) => [s.art, s.zuordnung.eintragId]), [["entfernen", "812"]]);
});
await probe("Beide am selben Konto: dieselben 48 Termine mit anderen Nummern werden ohne Frage eins, jedes Gerät behält seine Nummern", () => {
  const tage = Array.from({ length: 48 }, (_, i) => new Date(Date.UTC(2027, 0, 5 + i)).toISOString().slice(0, 10)), t = tage.map((d, i) => geholt(`FRIST-${String(i + 1).padStart(6, "0")}`, fremd(String(100 + i), `Termin Probe ${i}`, d), "T")), h = tage.map((d, i) => geholt(`FRIST-${String(48 - i).padStart(6, "0")}`, fremd(String(100 + 47 - i), `Termin Probe ${i}`, d, "10:00", "5"), "H", { source: "Kalender: Mein Kalender", data: { farbe: "gruen" } }));
  const T = geraet("T", akte(t)), H = geraet("H", akte(h)); bis(T, H); assert.equal(T.offen.length + H.offen.length, 0, `${T.offen.length}/${H.offen.length} Fragen`); assert.equal(T.akte.records.length, 48); assert.equal(H.akte.records.length, 48); assert.deepEqual(titel(T), titel(H));
  for (const r of H.akte.records) { const i = Number(r.data.title.split(" ")[2]); assert.equal(r.data.kalenderQuelle.eintragId, String(147 - i)); assert.equal(r.data.kalenderQuelle.kalenderId, "5"); } for (const r of T.akte.records) assert.equal(r.data.kalenderQuelle.eintragId, String(100 + Number(r.data.title.split(" ")[2])));
  assert.deepEqual([plan(T, "3"), plan(H, "5")], [[], []]);
});
await probe("Gleiche Nummer, ganz verschiedene Termine: es bleiben zwei, keiner geht verloren", () => {
  const T = geraet("T", akte([geholt("FRIST-000001", fremd("7", "Turnen vom Tablet", "2027-01-05"), "T")])), H = geraet("H", akte([geholt("FRIST-000001", fremd("7", "Geburtstag Oma Probe", "2027-01-09"), "H")])); bis(T, H);
  for (const g of [T, H]) { assert.deepEqual(titel(g), ["Geburtstag Oma Probe", "Turnen vom Tablet"]); assert.equal(g.offen.length, 0); }
  D.kalenderGeraetSetzen("H"); const liste = E.fehlendeTermine(H.akte.records, [fremd("7", "Geburtstag Oma Probe", "2027-01-09")], "geraet", "3", { von: new Date("2026-12-20"), bis: new Date("2027-12-20") }); assert.deepEqual(liste, [], "der Termin des Tablets gälte am Handy als gelöscht"); assert.deepEqual(plan(H, "3"), []);
});
await probe("Schon mit 2.28.156 zusammengeratene Paare werden wieder zwei, ohne Frage; ein wirklich verschieden geänderter Termin wird weiter gefragt", () => {
  const a = geholt("FRIST-000001", fremd("7", "Turnen vom Tablet", "2027-01-05")), b = geholt("FRIST-000001", fremd("7", "Geburtstag Oma Probe", "2027-01-09")), T = geraet("T", akte([a])), H = geraet("H", akte([b])), u = S.uidVon("records", a); H.akte.records[0].ursprung = u; H.buch.gleich[S.uidVon("records", b)] = u; T.stand(); H.stand(); // so lag es nach dem ersten Abgleich
  bis(T, H); for (const g of [T, H]) { assert.deepEqual(titel(g), ["Geburtstag Oma Probe", "Turnen vom Tablet"], g.id); assert.equal(g.offen.length, 0); assert.equal(new Set(g.akte.records.map((r) => r.id)).size, 2); }
  const c = geholt("FRIST-000001", fremd("9", "Zahnarzt", "2027-02-01"), "T"), T2 = geraet("T", akte([c])), H2 = geraet("H", akte([kopie(c)])); bis(T2, H2); T2.akte.records[0].data.title = "Zahnarzt Dr. Probe"; H2.akte.records[0].data.dueAt = "2027-02-03"; for (const g of [T2, H2]) g.akte.records[0].updatedAt = zeit(); bis(T2, H2);
  assert.equal(T2.offen.length, 1); assert.deepEqual(T2.offen[0].worin.map((x) => x.feld).sort(), ["dueAt", "title"]);
});
await probe("Alte, gemischte Nummern: nur was im Kalender wirklich dieser Termin ist, wird übernommen; alles andere fällt weg, vorher wird nichts benutzt", () => {
  const meiner = fremd("44", "Zahnarzt", "2027-02-12", "10:00", "5"), l = [geholt("FRIST-000001", meiner), geholt("FRIST-000002", fremd("900", "Elternabend", "2027-02-14")), eigene("FRIST-000003", "Einspruch abschicken", "2027-02-10", "812"), eigene("FRIST-000004", "Steuer Probe", "2027-02-20", "813", undefined, "5"), geholt("FRIST-000005", fremd("60", "Turnen", "2027-02-02"))];
  l[3].data.kalenderWahl = { anbieter: "geraet", kalenderId: "3", name: "Familie" };
  D.kalenderGeraetSetzen("H"); assert.deepEqual(K.abgleichPlan(l, { anbieter: "geraet", kalenderId: "5" }).filter((s) => s.art === "entfernen" || s.art === "aendern"), [], "ungeprüfte Nummer benutzt");
  assert.deepEqual(N.offeneNummern(l).filter(Boolean).sort(), ["44", "60", "812", "813", "900"]);
  // am Handy: 44 ist der Zahnarzt, 900 gibt es nicht, 812 ist eine Hochzeit, 813 trägt die Akte, 60 ist ein anderes Turnen (andere Uhrzeit)
  const da = new Map([["44", imKal(meiner)], ["812", imKal(fremd("812", "Hochzeit", "2027-02-10", "09:00", "3"))], ["813", imKal(fremd("813", "Steuer Probe", "2027-02-20", "09:00", "5"), "Aus der Familienakte (FRIST-000009).")], ["60", imKal(fremd("60", "Turnen", "2027-02-02", "18:00"))]]);
  const r = N.nummernKlaeren(l, da, [{ id: "8", name: "Familie" }]); assert.equal(r.eigen, 2); assert.deepEqual(r.weg.map((x) => x.eintragId).sort(), ["60", "60", "812", "900", "900"]); assert.deepEqual(N.offeneNummern(l), []);
  assert.equal(K.kalenderFelder(l[0]).kalenderQuelle.eintragId, "44"); assert.equal(K.kalenderFelder(l[1]).kalenderQuelle, undefined); assert.equal(K.kalenderFelder(l[3]).kalenderWahl.kalenderId, "8");
  assert.deepEqual(K.abgleichPlan([l[1], l[4]], { anbieter: "geraet", kalenderId: "5" }).filter((s) => s.art !== "gleich"), [], "ein geholter Termin würde neu eingetragen"); assert.ok(K.geholterTermin(l[1]), "geholt bleibt geholt, nie „überfällig“");
  assert.deepEqual(M.kennungenVon(l[1]), []);
});
await probe("Überschriebener Eintrag (falsche Nummer, fremder Inhalt): er ändert den echten Termin nicht, und der echte kommt beim Holen wieder", () => {
  const x = geholt("FRIST-000001", fremd("7", "Turnen vom Tablet", "2027-01-05")), echt = [fremd("7", "Geburtstag Oma Probe", "2027-01-09"), fremd("21", "Turnen vom Tablet", "2027-01-05")]; D.kalenderGeraetSetzen("H");
  N.nummernKlaeren([x], new Map(echt.map((t) => [t.eintragId, imKal(t)])), []); assert.deepEqual(K.abgleichPlan([x], { anbieter: "geraet", kalenderId: "3" }).filter((s) => s.art !== "gleich"), []);
  const p = E.einlesePlan([x], echt, "geraet", { heute: "2026-12-31" }); assert.deepEqual(p.map((s) => [s.art, s.termin.titel, s.recordId]), [["anlegen", "Geburtstag Oma Probe", undefined], ["doppelt", "Turnen vom Tablet", "FRIST-000001"]]);
});
await probe("Über den Abgleich geänderte geholte Termine schreibt dieses Gerät nie in seinen Kalender; hier geänderte schon; ist es ein ganz anderer Termin, geht die Nummer weg", () => {
  const lauf = (neu) => { const c = geholt("FRIST-000001", fremd("9", "Geburtstag Oma Probe", "2027-02-01"), "T"), T = geraet("T", akte([c])), H = geraet("H", akte([kopie(c)])); bis(T, H); Object.assign(H.akte.records[0].data, neu); H.akte.records[0].updatedAt = zeit(); const amHandy = plan(H, "3"); bis(T, H); assert.equal(T.akte.records[0].data.title, neu.title); return { T: plan(T, "3").length, n: K.kalenderFelder(T.akte.records[0]).kalenderQuelle?.eintragId, amHandy: amHandy.length }; };
  assert.deepEqual(lauf({ title: "Turnen Probe" }), { T: 0, n: "9", amHandy: 0 }); assert.deepEqual(lauf({ title: "Turnen Probe", dueAt: "2027-02-05" }), { T: 0, n: undefined, amHandy: 0 });
  const c = geholt("FRIST-000001", fremd("9", "Geburtstag Oma Probe", "2027-02-01"), "T"), T = geraet("T", akte([c])); T.akte.records[0].data.title = "Geburtstag Oma Probe (80)"; assert.deepEqual(plan(T, "3").map((s) => [s.art, s.zuordnung.eintragId]), [["aendern", "9"]]);
});
await probe("Vom anderen Gerät versehentlich archiviert: steht der Termin hier noch im Kalender, gilt er wieder", () => {
  const t = fremd("44", "Zahnarzt", "2027-02-12"), l = [geholt("FRIST-000001", t, undefined, { status: "archiviert" }), geholt("FRIST-000002", t, undefined, { status: "archiviert", data: { geloeschtAm: "2026-12-30" } })]; D.kalenderGeraetSetzen("T"); const r = N.nummernKlaeren(l, new Map([["44", imKal(t)]]), []); assert.deepEqual(r.wieder, ["FRIST-000001"]); assert.deepEqual(l.map((x) => x.status), ["offen", "archiviert"]);
  // am anderen Gerät ist die Nummer weg: das Holen findet ihn an Titel, Tag und Uhrzeit; ein wirklich gelöschter mit eigener Nummer bleibt archiviert
  const x = geholt("FRIST-000003", t, undefined, { status: "archiviert" }), y = geholt("FRIST-000004", t, "H", { status: "archiviert" }); D.kalenderGeraetSetzen("H"); N.nummernKlaeren([x], new Map(), []); assert.equal(x.status, "archiviert"); const h = fremd("91", "Zahnarzt", "2027-02-12"); assert.deepEqual(E.einlesePlan([x], [h], "geraet", { heute: "2026-12-31" }).map((s) => [s.art, s.recordId]), [["doppelt", "FRIST-000003"]]);
  assert.deepEqual(E.einlesePlan([y], [h], "geraet", { heute: "2026-12-31" }).map((s) => s.art), ["erledigt"]);
});
await probe("Eine Frist vom anderen Gerät wartet zwei Stunden, bevor dieses Gerät sie selbst einträgt; die Wartezeit reist nicht weiter", () => {
  const T = geraet("T", akte([eigene("FRIST-000001", "Steuer Probe", "2027-02-10", "42", "T")])), H = geraet("H", akte([])); bis(T, H); const r = H.akte.records[0], am = Date.parse(r.data.kalenderAnkunft); assert.ok(N.wartetNoch(r, am + 60_000)); assert.ok(!N.wartetNoch(r, am + N.WARTEN_MS + 1)); assert.ok(!JSON.stringify(H.stand()).includes("kalenderAnkunft")); assert.equal(T.akte.records[0].data.kalenderAnkunft, undefined); assert.equal(T.offen.length + H.offen.length, 0);
});
await probe("Kennung im Eintrag: auf beiden Geräten gleich, je Frist und je App verschieden; ein Eintrag gehört nie zwei Fristen", () => {
  const a = eigene("FRIST-000001", "Miete Probe", "2027-02-01", undefined, undefined), b = eigene("FRIST-000002", "Miete Probe", "2027-02-01"), T = geraet("T", akte([a, b])), H = geraet("H", akte([eigene("FRIST-000001", "Anderes", "2027-05-05")])); bis(T, H);
  const k = (g) => g.akte.records.filter((r) => r.data.title === "Miete Probe").map((r) => K.fristKennungen(r)[0]).sort(); assert.equal(new Set(k(T)).size, 2); assert.deepEqual(k(H), k(T)); const ab = k(T); D.kalenderAppSetzen("private-akte"); const pa = k(T); D.kalenderAppSetzen("familienakte"); assert.ok(!pa.some((x) => ab.includes(x)));
  const e = K.abgleichPlan([a], { anbieter: "geraet", kalenderId: "3" })[0].eintrag; assert.equal(K.kennungAus(e.beschreibung), K.fristKennungen(a)[0]); assert.equal(K.kennungAus(K.abgleichPlan([a], { anbieter: "google", kalenderId: "3" })[0].eintrag.beschreibung), null);
  // zwei Fristen zeigen auf denselben Eintrag, oder er trägt die Kennung einer anderen: nur die richtige bekommt ihn
  D.kalenderGeraetSetzen("H"); const nr = (r, n) => { r.data.kalender = [{ anbieter: "geraet", kalenderId: "3", eintragId: n, stand: "x", am: "" }]; return r; }, da = (text) => new Map([["5", imKal(fremd("5", "Miete Probe", "2027-02-01", "09:00"), text)]]);
  let l = [nr(kopie(a), "5"), nr(kopie(b), "5")]; assert.equal(N.nummernKlaeren(l, da("Aus der Familienakte (FRIST-000001)."), []).eigen, 1); l = [nr(kopie(a), "5"), nr(kopie(b), "5")]; N.nummernKlaeren(l, da(`Aus der Familienakte (FRIST-000001). Kennung ${K.fristKennungen(b)[0]}`), []); assert.deepEqual(l.map((r) => r.data.kalender.length), [0, 1]);
  l = [nr(kopie(a), "5")]; l[0].data.dueAt = "2027-03-01"; assert.equal(N.nummernKlaeren(l, da("Aus der Familienakte (FRIST-000001)."), []).eigen, 0, "die Miete vom März ist nicht die vom Februar");
});
await probe("„In den Kalender eintragen“ am anderen Gerät erst später gesetzt: auch dann wartet dieses Gerät; hier selbst gesetzt nicht", () => {
  const a = eigene("FRIST-000001", "Steuer Probe", "2027-02-10"); a.data.kalenderEintragen = false; const T = geraet("T", akte([a])), H = geraet("H", akte([])); bis(T, H); assert.ok(!N.wartetNoch(H.akte.records[0])); const h = kopie(H.akte.records[0]); h.data.kalenderEintragen = true; assert.ok(!N.wartetNoch(h));
  T.akte.records[0].data.kalenderEintragen = true; T.akte.records[0].updatedAt = zeit(); bis(T, H); assert.ok(N.wartetNoch(H.akte.records[0])); assert.equal(T.offen.length + H.offen.length, 0);
});
await probe("Am Tablet abgehakt, am Handy noch offen, beim ersten Verbinden: erledigt gilt, ohne Frage", () => {
  const T = geraet("T", akte([geholt("FRIST-000001", fremd("7", "Zahnarzt", "2027-01-05"), "T", { status: "erledigt" })])), H = geraet("H", akte([geholt("FRIST-000003", fremd("9", "Zahnarzt", "2027-01-05"), "H")])); bis(T, H); for (const g of [T, H]) { assert.equal(g.offen.length, 0); assert.ok(g.akte.records.every((r) => r.status === "erledigt"), JSON.stringify(g.akte.records.map((r) => r.status))); }
});
await probe("Google und Microsoft: ihre Kennungen gelten überall und reisen weiter; „dort gelöst“ löst auch hier", () => {
  const q = { anbieter: "google", kalenderId: "k", eintragId: "abc", stand: "1", standLokal: "2", am: "x" }, x = { id: "a", data: { title: "T", kalenderQuelle: q, kalender: [q] } }; assert.equal(N.ohneNummern(x), x);
  const g = { anbieter: "geraet", kalenderId: "3", eintragId: "7", stand: "1", standLokal: "2", am: "x", geraet: "H" }, h = { id: "a", data: { title: "T", kalenderQuelle: g, kalender: [g] } }; assert.deepEqual(N.mitNummern(x, h).data.kalender.map((z) => z.anbieter), ["google", "geraet"]); assert.equal(N.mitNummern(x, h).data.kalenderQuelle, g);
  assert.deepEqual(N.mitNummern({ id: "a", data: { title: "T", kalenderQuelle: null, kalender: [] } }, x).data, { title: "T", kalenderQuelle: null, kalender: [] }); assert.equal(N.mitNummern({ id: "a", data: { title: "T" } }, x).data.kalenderQuelle, q);
});
await probe("Abgleich über Festplatte und Paket: Nummern sind kein Unterschied, ein vor 2.28.157 gemerkter Stand gilt weiter", () => {
  const a = geholt("FRIST-000001", fremd("7", "Zahnarzt", "2027-01-05"), "T"), b = kopie(a); b.data.kalenderQuelle.eintragId = "9"; b.data.kalender[0].eintragId = "9"; assert.equal(A.abgleichPlanen(akte([a]), akte([b])).konflikte.length, 0);
  const alt = { "records:FRIST-000001": A.fingerabdruck(a) }, c = kopie(b); c.data.title = "Zahnarzt neu"; const p = A.abgleichPlanen(akte([a]), akte([c]), alt); assert.equal(p.konflikte.length, 0); const r = A.abgleichAnwenden(p, {}, alt).akte.records[0]; assert.equal(r.data.title, "Zahnarzt neu"); assert.equal(r.data.kalenderQuelle.eintragId, "7");
});
await probe("Endgültig gelöscht, bevor das zweite Gerät abglich: dort wird derselbe geholte Termin nicht neu angelegt; Titel und Tag stehen nirgends; später verschoben fragt niemand nach (2.28.169)", () => {
  const a = geholt("FRIST-000001", fremd("7", "Zahnarzt", "2027-01-05"), "T"), b = kopie(a); b.data.kalenderQuelle.eintragId = "9"; b.data.kalender = []; a.data.geloeschtAm = "2026-12-20T10:00:00.000Z"; const vorher = M.merkerPflegen([], [a]); M.leeren(a, "2026-12-20T11:00:00.000Z"); const merker = M.merkerPflegen(vorher, [a]);
  const x = N.mitNummern(kopie(a), b), ohne = kopie(x); delete ohne.data.kalenderQuelle; const plan = (r, d) => E.einlesePlan([r], [d], "geraet", { heute: "2026-12-20", erledigt: M.merkerPflegen([], [r]) }).map((s) => s.art);
  for (const r of [x, ohne]) assert.ok(!plan(r, fremd("9", "Zahnarzt", "2027-01-05")).includes("anlegen"), JSON.stringify([plan(r, fremd("9", "Zahnarzt", "2027-01-05")), r]));
  assert.ok(!/Zahnarzt|2027-01-05/.test(JSON.stringify([a, merker])), JSON.stringify([a, merker])); const q = kopie(a); assert.deepEqual(plan(q, fremd("7", "Zahnarzt", "2027-01-15")), ["gleich"]); });
console.log(`Kalender auf zwei Geräten: ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
