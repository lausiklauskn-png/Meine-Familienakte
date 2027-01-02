// Bausitzung G (08.12.2026): Vorgang als Arbeitsplatz – Weitergeben (Haken-Liste, Namen, Deckblatt), Auge, Zusammenführen,
// Vorschlag „Gehört zum Vorgang …?“, Mails zum Vorgang. Erfundene Beispiele; je Regel eine Gegenprobe.
import assert from "node:assert/strict";
import { offenerVorgangNamens, buendelListe, deckblattText, gegenseiteMail, mailPasst, mailSuchbegriffe, nummernIn, sprechenderName, verwandteVorgaenge, vorgangAuge, vorgangVorschlag, zusammenfuehrenPlan, zusammenZeitleiste } from "../lib/vorgang.ts";
import { VERSICHERUNGSFALL } from "../lib/versicherungsfall.ts";

const rec = (id, recordType, data, status = "aktiv", notes = null) => ({ id, recordType, createdAt: "", updatedAt: "", status, source: null, notes, data });
const rel = (id, fromType, fromId, toType, toId, relationType = "gehört zu") => ({ id, fromType, fromId, toType, toId, relationType, createdAt: "", source: null, notes: null });
const fall = rec("VORG-1", "case", { title: "Nebenkosten Lindenweg" }, "offen");
const anderer = rec("VORG-2", "case", { title: "Reparatur Waschmaschine" }, "offen");
const fertig = rec("VORG-3", "case", { title: "Kfz alt" }, "erledigt");
const hv = rec("ORG-1", "organisation", { name: "Hausverwaltung Kiesel", email: "post@kiesel.example" });
const frist = rec("FRIST-1", "deadline", { title: "Widerspruch einlegen", dueAt: "2026-12-20" }, "offen");
const records = [fall, anderer, fertig, hv, frist];
const docs = [
  { id: "D1", originalName: "abrechnung.pdf", titel: "Abrechnung 2025", documentDate: "2026-11-04", notes: "Absender: Hausverwaltung Kiesel · Aktenzeichen: NK-2025-117" },
  { id: "D2", originalName: "Antwort.eml", mimeType: "message/rfc822", mailHerkunft: { von: "Kiesel <post@kiesel.example>", betreff: "Ihr Widerspruch NK-2025-117", datum: "2026-11-20T10:00:00Z" } },
  { id: "D3", originalName: "foto.jpg", titel: null, documentDate: null, addedAt: "2026-12-01T08:00:00Z" },
  { id: "D4", originalName: "weg.pdf", titel: "Aussortiert", aussortiert: { am: "x" } },
  { id: "D5", originalName: "garantie.pdf", titel: "Garantie", documentDate: "2026-10-01" },
];
const relations = [rel("R1", "document", "D1", "case", "VORG-1"), rel("R2", "document", "D2", "case", "VORG-1"), rel("R3", "document", "D3", "case", "VORG-1"), rel("R4", "document", "D4", "case", "VORG-1"),
  rel("R5", "case", "VORG-1", "organisation", "ORG-1", "Gegenseite"), rel("R6", "deadline", "FRIST-1", "case", "VORG-1"), rel("R7", "document", "D5", "case", "VORG-2"), rel("R8", "document", "D1", "case", "VORG-2", "betrifft")];
let count = 0;
const test = (name, fn) => { fn(); count++; console.log(`🟢 ${name}`); };

test("Weitergeben: Liste nach Datum, Mail erkannt, Aussortiertes nicht dabei, sprechende Namen", () => {
  const l = buendelListe("VORG-1", relations, docs);
  assert.deepEqual(l.map((e) => e.id), ["D1", "D2", "D3"]);
  assert.equal(l[1].art, "mail"); assert.equal(l[1].titel, "Ihr Widerspruch NK-2025-117");
  assert.equal(l[0].dateiname, "01_2026-11-04_Abrechnung_2025.pdf");
  assert.equal(l[2].dateiname, "03_2026-12-01_foto.jpg");
  // Gegenprobe: ohne Datum zuletzt, ohne_Datum im Namen
  assert.equal(sprechenderName(7, { titel: "Brief: an/die Kasse?", datum: null }, "x.PDF"), "07_ohne_Datum_Brief_an_die_Kasse.pdf");
});
test("Deckblatt: Übersicht, Beteiligte, Zeichen, Frist, Zeitleiste nur der gewählten", () => {
  const l = buendelListe("VORG-1", relations, docs);
  const t = deckblattText(fall, records, relations, docs, [l[0], l[1]], new Date("2026-12-09T12:00:00Z"));
  assert.match(t, /^Vorgang: Nebenkosten Lindenweg/); assert.match(t, /Hausverwaltung Kiesel/); assert.match(t, /NK-2025-117/);
  assert.match(t, /20\.12\.2026 · Frist: Widerspruch einlegen/); assert.match(t, /01\. 04\.11\.2026 · Unterlage: Abrechnung 2025/); assert.match(t, /02\. .*Mail:/);
  assert.ok(!/foto/.test(t), "abgewählte Unterlage steht nicht im Deckblatt");
});
test("Auge: Absender, Zeichen, nächste Frist, Zahl Unterlagen/Mails", () => {
  const a = vorgangAuge("VORG-1", records, relations, docs);
  assert.ok(a.absender.includes("Hausverwaltung Kiesel")); assert.deepEqual(a.aktenzeichen, ["NK-2025-117"]);
  assert.deepEqual(a.naechsteFrist, { titel: "Widerspruch einlegen", datum: "2026-12-20" }); assert.equal(a.unterlagen, 2); assert.equal(a.mails, 1);
  assert.deepEqual(nummernIn("Kundennummer 12 und Aktenzeichen: 4-B-77/26."), ["4-B-77/26"], "zu kurze Nummer (12) zählt nicht");
});
test("Verwandte Vorgänge: über dieselbe Unterlage; erledigte bleiben Links, archivierte nicht", () => {
  assert.deepEqual(verwandteVorgaenge("VORG-1", records, relations).map((r) => r.id), ["VORG-2"]);
  assert.deepEqual(verwandteVorgaenge("VORG-1", records, relations.filter((r) => r.id !== "R8")).map((r) => r.id), [], "Gegenprobe: ohne gemeinsame Unterlage keiner");
});
test("Vorschlag „Gehört zum Vorgang …?“: Zeichen und gleicher Absender; Gegenprobe ohne Bezug, bei Gleichstand und bei erledigtem Vorgang", () => {
  assert.equal(vorgangVorschlag({ text: "Mahnung zu NK-2025-117" }, records, relations, docs), null, "Unterlage in zwei Vorgängen → Gleichstand, kein Vorschlag");
  const relations2 = relations.filter((r) => r.id !== "R8");
  const v = vorgangVorschlag({ text: "Mahnung zu NK-2025-117", absender: "" }, records, relations2, docs);
  assert.equal(v?.fall.id, "VORG-1"); assert.ok(v.gruende.some((g) => /Zeichen/.test(g)));
  const a = vorgangVorschlag({ text: "Schreiben", absender: "Hausverwaltung Kiesel GmbH" }, records, relations2, docs);
  assert.equal(a?.fall.id, "VORG-1"); assert.ok(a.gruende.some((g) => /Absender/.test(g)));
  assert.equal(vorgangVorschlag({ text: "Rechnung Bäckerei Krume", absender: "Bäckerei Krume" }, records, relations2, docs), null);
  const nurErledigt = records.map((r) => r.id === "VORG-1" ? { ...r, status: "erledigt" } : r);
  assert.equal(vorgangVorschlag({ text: "Mahnung zu NK-2025-117" }, nurErledigt, relations2, docs), null, "erledigter Vorgang wird nicht vorgeschlagen");
});
test("Vorschlag: Versicherungsfall bleibt bei seinen Regeln (zuerst)", () => {
  const vf = rec("VORG-9", "case", { title: "Parkrempler", caseType: VERSICHERUNGSFALL }, "offen");
  const v = vorgangVorschlag({ text: "Schadenmeldung", dokumentart: "Versicherungsfall" }, [...records, vf], relations, docs);
  assert.equal(v?.fall.id, "VORG-9"); assert.equal(v.versicherungsfall, true);
});
test("Mails zum Vorgang: Suchbegriffe, Treffer über Absender oder Zeichen, fremde Mail nicht", () => {
  const b = mailSuchbegriffe("VORG-1", records, relations, docs);
  assert.equal(mailPasst({ von: "Kiesel <post@kiesel.example>", betreff: "Hallo" }, b), "Absender Kiesel");
  assert.equal(mailPasst({ von: "x@y.example", betreff: "Re: NK-2025-117" }, b), "Zeichen NK-2025-117");
  assert.equal(mailPasst({ von: "Newsletter <news@shop.example>", betreff: "Angebote" }, b), null);
  // Klammerzusatz und Rechtsform zählen nicht; ein einzelnes gemeinsames Wort reicht nicht (Gegenprobe)
  assert.equal(mailPasst({ von: "Reparaturdienst Schraubenglück <service@x.example>", betreff: "Auftrag" }, { namen: ["Reparaturdienst Schraubenglück (erfunden) GmbH"], nummern: [] }), "Absender Reparaturdienst Schraubenglück (erfunden) GmbH");
  assert.equal(mailPasst({ von: "Reparaturdienst Blitz <b@x.example>", betreff: "Auftrag" }, { namen: ["Reparaturdienst Schraubenglück (erfunden)"], nummern: [] }), null);
});
test("Zusammenführen: Verknüpfungen zeigen auf den bleibenden, keine Doppelten, keine auf sich selbst", () => {
  const p = zusammenfuehrenPlan("VORG-1", ["VORG-2"], relations);
  assert.deepEqual(p.alt.map((r) => r.id).sort(), ["R7", "R8"]);
  assert.deepEqual(p.neu.map((r) => `${r.fromId}>${r.toId}:${r.relationType}`), ["D5>VORG-1:gehört zu", "D1>VORG-1:betrifft"]);
  const selbst = zusammenfuehrenPlan("VORG-1", ["VORG-2"], [rel("X", "case", "VORG-1", "case", "VORG-2", "hängt zusammen")]);
  assert.equal(selbst.neu.length, 0, "Verknüpfung zwischen den beiden fällt weg");
  const doppelt = zusammenfuehrenPlan("VORG-1", ["VORG-2"], [rel("A", "document", "D9", "case", "VORG-1"), rel("B", "document", "D9", "case", "VORG-2")]);
  assert.equal(doppelt.neu.length, 0, "schon am bleibenden – nicht doppelt");
});
test("Zusammen ansehen: gemeinsame Zeitleiste mit Kennzeichen, gleicher Eintrag einmal", () => {
  const z = zusammenZeitleiste([{ zeichen: "A", items: [{ id: "D1", at: "2026-11-04", title: "Abrechnung" }, { id: "D2", at: "2026-11-20", title: "Mail" }] }, { zeichen: "B", items: [{ id: "D5", at: "2026-10-01", title: "Garantie" }, { id: "D1", at: "2026-11-04", title: "Abrechnung" }] }]);
  assert.deepEqual(z.map((x) => `${x.id}:${x.zeichen.join("")}`), ["D5:B", "D1:AB", "D2:A"]);
});
test("Mail schreiben: Adresse der Gegenseite", () => {
  assert.deepEqual(gegenseiteMail("VORG-1", records, relations), { an: "post@kiesel.example", name: "Hausverwaltung Kiesel" });
  assert.equal(gegenseiteMail("VORG-2", records, relations), null);
});
test("2.28.122: offener Vorgang gleichen Namens wird genutzt (Groß/klein, Leerzeichen egal); erledigt/archiviert/gelöscht nicht – Gegenprobe: dann keiner (→ neu)", () => {
  assert.equal(offenerVorgangNamens(records, "  nebenkosten   LINDENWEG ")?.id, "VORG-1");
  assert.equal(offenerVorgangNamens(records, "Kfz alt"), null, "erledigt zählt nicht");
  const arch = rec("VORG-8", "case", { title: "Garage" }, "archiviert"), weg = rec("VORG-9", "case", { title: "Garage", geloeschtAm: "2026-12-01" }, "offen");
  assert.equal(offenerVorgangNamens([...records, arch, weg], "Garage"), null);
  const alt = { ...rec("VORG-5", "case", { title: "Garage" }, "offen"), createdAt: "2026-01-01" }, jung = { ...rec("VORG-6", "case", { title: "garage" }, "offen"), createdAt: "2026-06-01" };
  assert.equal(offenerVorgangNamens([jung, alt], "Garage").id, "VORG-5", "bei zweien der älteste");
  assert.equal(offenerVorgangNamens(records, ""), null);
});
const { vorgangNeuErlaubt, uebergabeVorgaenge } = await import("../lib/vorgang.ts");
test("2.28.143: neuer Vorgang nur, wenn er im Organizer selbst vergeben wurde (2.28.153: geordnet wird in Mappen, nichts entsteht von selbst)", () => {
  const e = (vorgang, datum, von = "ki") => ({ vorgang, datum, ...(von ? { von } : {}) });
  const s = vorgangNeuErlaubt([e("Mieterhöhung", "2026-10-01"), e("mieterhöhung ", "2015-01-01"), e("Jährliche Mitteilung 2014", "2014-03-01"), e("Jährliche Mitteilung 2014", "2014-04-01"), e("Einzelbrief", "2026-12-01"), e("Selbst vergeben", "2012-01-01", "du"), e("Ohne Angabe", "2026-12-01", ""), e("Ohne Angabe", "2026-12-02", ""), e("Ohne Datum", undefined), e("Ohne Datum", null), e("", "2026-12-01")], "2026-12-24");
  assert.deepEqual([...s].sort(), ["selbst vergeben"]);
});
test("2.28.143 Aufräumen: alle Vorgänge aus der Übergabe (2.28.153: ihre Briefe liegen in Mappen); von dir Bearbeitetes und Briefe verschiedener Absender nicht vorgewählt; eigene nie", () => {
  const Q = "Datei-Organizer", v = (id, title, mehr = {}) => ({ ...rec(id, "case", { title }, "aktiv"), source: Q, notes: null, ...mehr });
  const d = (id, documentDate, absender) => ({ id, originalName: `${id}.pdf`, documentDate, notes: absender ? `Absender: ${absender}` : null }), r = (doc, fall, source = Q) => ({ id: `${doc}-${fall}`, fromType: "document", fromId: doc, toType: "case", toId: fall, relationType: "gehört zu", createdAt: "x", source, notes: null });
  const l = uebergabeVorgaenge({ records: [v("VORG-000101", "Einzeln"), v("VORG-000102", "Alt"), v("VORG-000103", "Passt"), v("VORG-000109", "Zwei Absender"), v("VORG-000104", "Eigener", { source: "Von Hand" }), v("VORG-000105", "Mit Notiz", { notes: "wichtig" }), v("VORG-000106", "Umbenannt"), v("VORG-000107", "Mit Aufgabe"), v("VORG-000108", "Erledigt", { status: "erledigt" })],
    documents: [d("a", "2026-11-01"), d("b", "2014-01-01"), d("c", "2015-01-01"), d("e", "2026-11-02"), d("g", "2026-11-03", "Zeta GmbH"), d("f", "2010-01-01")],
    relations: [r("a", "VORG-000101"), r("b", "VORG-000102"), r("c", "VORG-000102"), r("a", "VORG-000103"), r("e", "VORG-000103"), r("a", "VORG-000109"), r("g", "VORG-000109"), r("b", "VORG-000104"), r("b", "VORG-000105"), r("b", "VORG-000106"), r("b", "VORG-000107"), { ...r("T", "VORG-000107"), fromType: "task" }],
    auditLog: [{ action: "Datensatz angelegt", recordId: "VORG-000101" }, { action: "Verknüpfung angelegt", recordId: "x", details: "a → VORG-000101 wurde verknüpft" }, { action: "Vorgang geändert", recordId: "VORG-000106" }] }, "2026-12-24", [Q]);
  assert.deepEqual(l.map((x) => [x.titel, x.zusatz, x.bearbeitet]), [["Alt", "2 Briefe · 2015", false], ["Einzeln", "1 Brief · 2026", false], ["Mit Aufgabe", "1 Brief · 2014", true], ["Mit Notiz", "1 Brief · 2014", true], ["Passt", "2 Briefe · 2026", false], ["Umbenannt", "1 Brief · 2014", true], ["Zwei Absender", "2 Briefe · 2026", true]]);
});
test("2.28.169 Aufräumen: „Erledigt“ und gleich „Rückgängig“ zählt nicht als Bearbeitung – Gegenprobe ohne „Rückgängig“: nicht vorgewählt", () => {
  const f = { ...rec("VORG-000101", "case", { title: "Einzeln" }, "aktiv"), source: "Datei-Organizer", notes: null }, e = { id: "p1", action: "Vorgänge erledigt: Stand geändert", details: "1: VORG-000101" }, z = { id: "p2", action: "Vorgänge wieder offen: Stand geändert", details: "1: VORG-000101", zurueckIds: ["p1"] };
  const von = (auditLog) => uebergabeVorgaenge({ records: [f], relations: [], documents: [], auditLog }, "2027-01-02", ["Datei-Organizer"])[0].bearbeitet; assert.equal(von([z, e]), false); assert.equal(von([e]), true);
});
const T = await import("../lib/vorgang-texte.ts");
test("2.28.169 Hinweise: bestätigter Wortlaut, zuerst die Dokumente, nie „Papierkorb“ – Gegenprobe: die Sätze bis 2.28.168 fallen durch", () => {
  assert.equal(T.zusammenText("Nebenkosten"), "Alle Dokumente bleiben erhalten. Sie liegen danach gemeinsam unter ‚Nebenkosten‘. Die anderen gewählten Namen verschwinden aus der Liste. Mit ‚Rückgängig‘ holst du sie zurück.");
  assert.equal(T.WEGRAEUMEN_TEXT, "Alle Dokumente bleiben in ihren Mappen. Nur die Einträge in dieser Liste verschwinden.");
  assert.equal(T.erledigtText(1), "Alle Dokumente bleiben erhalten. Der Vorgang gilt als fertig und steht nicht mehr unter ‚aktuell‘.");
  assert.equal(T.erledigtText(3), "Alle Dokumente bleiben erhalten. Die 3 Vorgänge gelten als fertig und stehen nicht mehr unter ‚aktuell‘.");
  const gut = (x) => /^(Alle|Deine) Dokumente (bleiben|liegen)/.test(x) && !/Papierkorb/.test(x);
  for (const x of [T.zusammenText("A"), T.zusammenFertigText("A"), T.WEGRAEUMEN_TEXT, T.ALTE_EINTRAEGE_HILFE, T.erledigtText(1), T.erledigtText(9), T.alteEintraegeText(1), T.alteEintraegeText(175)]) assert.ok(gut(x), x);
  for (const x of ["175 alte Vorgänge aus dem Datei-Organizer – ihre Briefe liegen in Mappen", "„A“ in „B“ zusammenführen? Alles, was daran hängt, hängt danach an „B“. Die anderen liegen im Papierkorb und lassen sich zurückholen."]) assert.ok(!gut(x), x);
});
console.log(`Vorgang (Bausitzung G): ${count} Proben grün`);
