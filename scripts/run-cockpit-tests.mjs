import assert from "node:assert/strict";
import { runFamilyCockpitSelfTests } from "../lib/family-cockpit.ts";

const results = runFamilyCockpitSelfTests();
assert.equal(results.length, 5, "Für das Interaktive Cockpit müssen fünf praktische Testabläufe vorhanden sein.");
for (const result of results) {
  assert.equal(result.status, "bestanden", `${result.label}: ${result.summary}`);
  console.log(`🟢 Cockpit ${result.label}: ${result.summary}`);
}

console.log("🟢 Cockpit-Integrität: vorhandenes Datenmodell wiederverwendet, keine zweite Datenbank und keine ungefragte Datenänderung");

// Plan HS 07.12.2026 (S2): Startkasten „Neue Unterlagen“ und „Neu in der Akte“ (lib/neue-unterlagen.ts); Name „Vorgänge“ als Konstante.
const { neueUnterlagenZaehlen, neueUnterlagenText, eingangZeilen, eingangHerkunft } = await import("../lib/neue-unterlagen.ts");
const { VORGAENGE_NAME, KALENDER_SEITE_NAME } = await import("../lib/vorgaenge-name.ts");
assert.equal(VORGAENGE_NAME, "Läuft noch"); assert.equal(KALENDER_SEITE_NAME, "Kalender & Fristen");
const eingang = [{ status: "Prüfung erforderlich" }, { status: "Übernommen", savedDocumentId: "D1" }, { status: "Nicht übernommen" }, { status: "Neu" }, { status: "Neu", dasselbe: true }];
const fristOffen = { recordType: "deadline", status: "offen", data: { fristPruefung: { stand: "erkannt" } } };
const z = neueUnterlagenZaehlen({ eingang, ordnerDateien: 1, tresorUebergaben: 2, records: [fristOffen, { recordType: "deadline", status: "erledigt", data: { fristPruefung: { stand: "erkannt" } } }, { recordType: "task", status: "offen", data: { fristPruefung: { stand: "bestätigt" } } }, { recordType: "deadline", status: "offen", data: {} }] });
assert.deepEqual(z, { eingang: 3, tresor: 2, fristen: 1, gesamt: 6 }, "Neue Unterlagen: nur Wartendes zählt (Eingang + Ordner + Pro-Tresor + unbestätigte Fristen).");
assert.equal(neueUnterlagenZaehlen({ eingang: [], tresorUebergaben: null }).tresor, null, "Ohne offenen Tresor wird nichts geraten.");
assert.equal(neueUnterlagenText(z), "3 im Eingang · 2 im Pro-Tresor · 1 Frist prüfen");
{ const { neueUnterlagenKurz } = await import("../lib/neue-unterlagen.ts");
  assert.equal(neueUnterlagenKurz(z), "5 ablegen · 1 Frist prüfen"); assert.equal(neueUnterlagenKurz({ eingang: 0, tresor: null, fristen: 25, gesamt: 25 }), "Fristen prüfen");
  assert.equal(neueUnterlagenKurz({ eingang: 2, tresor: 1, fristen: 0, gesamt: 3 }), "noch nicht abgelegt"); assert.equal(neueUnterlagenKurz({ eingang: 0, tresor: 0, fristen: 0, gesamt: 0 }), "nichts wartet");
  console.log("🟢 2.28.143: Kasten „Eingang“ nennt Fristen beim Namen (25 Fristen heißen nicht „noch nicht abgelegt“)"); }
{ const { buildFamilyCockpit } = await import("../lib/family-cockpit.ts");
  const doc = (id, documentDate, notes = "Im Datei-Organizer eingeordnet: Wohnen") => ({ id, originalName: `${id}.pdf`, category: "Wohnen", documentDate, status: "geprüft", createdAt: "2026-12-24T08:00:00Z", notes });
  const frist = (id, stand, mehr = {}, dueAt = "2026-12-28") => ({ id, recordType: "deadline", createdAt: "2026-12-24", updatedAt: "2026-12-24", status: "offen", source: "x", notes: null, data: { title: id, dueAt, ...(stand ? { fristPruefung: { stand, weg: "organizer", art: "zahlung", zitat: "bis 28.12.2026", zweiteZitat: "", abgleich: "gleich", ...mehr } } : {}) } });
  const rel = (f, d) => ({ id: `${f}-${d}`, fromType: "deadline", fromId: f, toType: "document", toId: d, relationType: "basiert auf", createdAt: "2026-12-24", source: "x", notes: null });
  const c = buildFamilyCockpit({ records: [frist("fest-alt"), frist("bestaetigt-alt", "bestaetigt"), frist("erkannt-alt", "erkannt"), frist("erkannt-neu", "erkannt"), frist("erkannt-geraten", "erkannt", { zitat: "zahlbar bis 28.12." }), frist("erkannt-ohne-brief", "erkannt")],
    documents: [doc("A", "2015-02-02"), doc("N", "2026-12-01"), doc("U", null)], relations: [rel("fest-alt", "A"), rel("bestaetigt-alt", "A"), rel("erkannt-alt", "A"), rel("erkannt-neu", "N"), rel("erkannt-geraten", "U")], versions: [], now: new Date("2026-12-24T10:00:00") });
  const da = c.priorities.filter((x) => x.sourceType === "deadline"), ids = da.map((x) => x.sourceId).sort();
  assert.deepEqual(ids, ["bestaetigt-alt", "erkannt-neu", "erkannt-ohne-brief", "fest-alt"]);
  assert.match(da.find((x) => x.sourceId === "erkannt-neu").detail, /^28\.12\.2026 · in 4 Tagen · Frist · erkannt, stimmt das\?$/); assert.doesNotMatch(da.find((x) => x.sourceId === "fest-alt").detail, /stimmt das/);
  console.log("🟢 2.28.143 „Handlungsbedarf“: feste und bestätigte immer, erkannte nur aus Briefen der letzten 12 Monate (mit „stimmt das?“) – ohne Brief bleibt sie stehen"); }
assert.equal(neueUnterlagenText({ eingang: 0, tresor: null, fristen: 0, gesamt: 0 }), "nichts wartet");
assert.equal(neueUnterlagenZaehlen({ eingang: [], records: [{ recordType: "person", status: "offen", data: { fristPruefung: { stand: "erkannt" } } }] }).fristen, 0, "Nur Fristen und Aufgaben zählen (Regel von S4: fristenZuBestaetigen).");
// Gerätetest 2.28.106 Fund 9: EIN Kasten „Eingang“ – die Liste zeigt genau das Gezählte, je Zeile ein Herkunfts-Schildchen.
const voll = [{ id: "E1", status: "Prüfung erforderlich", file: { name: "Rechnung.pdf" }, proUebergabe: { quelle: "datei-organizer" } },
  { id: "E2", status: "Neu", file: { name: "Brief.eml" } }, { id: "E3", status: "Neu", file: { name: "scan.pdf" }, source: "local-inbox" },
  { id: "E4", status: "Neu", file: { name: "foto.pdf" }, source: "camera-scan", analysis: { title: "Kita-Anmeldung" } },
  { id: "E5", status: "Übernommen", savedDocumentId: "D9", file: { name: "alt.pdf" } }];
const fristRec = { id: "F1", recordType: "deadline", status: "offen", data: { title: "Widerspruch", dueAt: "2027-01-05", fristPruefung: { stand: "erkannt" } } };
const zeilen = eingangZeilen({ eingang: voll, ordnerDateien: ["neu.pdf"], tresorUebergaben: 2, records: [fristRec] });
assert.deepEqual(zeilen.map((x) => x.herkunft), ["Tresor", "Tresor", "Mail", "Ordner", "Datei", "Ordner", "Frist"], "Herkunfts-Schildchen je Zeile");
assert.equal(zeilen[4].titel, "Kita-Anmeldung"); assert.equal(zeilen[6].titel, "Frist erkannt: Widerspruch bis 05.01.2027");
assert.equal(zeilen.length - 1 + 2, neueUnterlagenZaehlen({ eingang: voll, ordnerDateien: 1, tresorUebergaben: 2, records: [fristRec] }).gesamt, "Liste und Zahl zählen dasselbe (Tresor als eine Zeile mit Anzahl).");
assert.equal(eingangHerkunft({ uebergabeVorschlag: { mail: { art: "mail" } }, file: { name: "a.pdf" } }), "Mail", "Anhang aus einer Mail (Private Brain) trägt „Mail“.");
assert.deepEqual(eingangZeilen({ eingang: [], tresorUebergaben: null }), [], "Nichts wartet: leere Liste.");
console.log("🟢 Startkasten „Eingang“ zählt nur Wartendes und listet es mit Herkunft (Fund 9)");
{ // 2.28.124 (Klaus: „Tresor · <Scan-Zeitstempel> – Brief 4 von 19“ im Startkasten): Vorschlag als Titel, Dateiname klein; Herkunft ehrlich. Erfunden.
  const teil = { id: "S4", status: "Prüfung erforderlich", file: { name: "20261217 0812 – Brief 4 von 19.pdf" }, analysis: { title: "20261217 0812 – Brief 4 von 19", date: "1997-02-24" },
    stapelTeil: { vonId: "X", nr: 4, anzahl: 19, name: "Scan" }, uebergabeVorschlag: { quelle: "KI", name: "x", dokumentart: "Versicherungsnachweis", hinweis: "Absender: Muster Post AG · Datum: 24.02.1997" } };
  const ki = { id: "K1", status: "Neu", file: { name: "Scan 12.pdf" }, uebergabeVorschlag: { quelle: "KI", name: "x", dokumentart: "Rechnung", hinweis: "Absender: Stadtwerke Beispielstadt" } };
  const ohne = { id: "O1", status: "Neu", file: { name: "20261217 0815 – Brief 5 von 19.pdf" }, analysis: { title: "20261217 0815 – Brief 5 von 19" } };
  const z = eingangZeilen({ eingang: [teil, ki, ohne] });
  assert.deepEqual(z.map((x) => [x.herkunft, x.titel, x.datei || ""]), [
    ["Stapel", "Versicherungsnachweis · Muster Post AG · 24.02.1997", "20261217 0812 – Brief 4 von 19.pdf"],
    ["Vorschlag", "Rechnung · Stadtwerke Beispielstadt", "Scan 12.pdf"],
    ["Datei", "20261217 0815 – Brief 5 von 19.pdf", ""]]);
  globalThis.__eingangTitelAlt = true; const alt = eingangZeilen({ eingang: [teil, ki] }); delete globalThis.__eingangTitelAlt;
  assert.deepEqual(alt.map((x) => [x.herkunft, x.titel]), [["Tresor", "20261217 0812 – Brief 4 von 19"], ["Tresor", "Scan 12.pdf"]]);
  console.log("🟢 2.28.124 Eingangszeilen: Vorschlag „Art · Absender · Datum“ als Titel, Dateiname klein; „Stapel“/„Vorschlag“ statt „Tresor“; Gegenprobe alter Stand: „Tresor · … – Brief 4 von 19“");
}
{ // 2.28.152 (Klaus hielt „175 offene Vorgänge“ für 175 unerledigte Aufgaben): offen ist ein Vorgang nur, wenn an ihm selbst oder an einer seiner Unterlagen etwas wartet
  const { buildFamilyCockpit } = await import("../lib/family-cockpit.ts"), am = "2026-12-24T08:00:00Z", r = (id, recordType, data, status = "aktiv") => ({ id, recordType, createdAt: am, updatedAt: am, status, source: "x", notes: null, data }), v = (a, ta, b, tb) => ({ id: `${a}-${b}`, fromType: ta, fromId: a, toType: tb, toId: b, relationType: "gehört zu", createdAt: am, source: "x", notes: null });
  const records = [r("P", "person", { name: "Erfunden Muster" }), ...["leer", "aufgabe", "brief", "person", "fertig"].map((x) => r(`C-${x}`, "case", { title: x })), r("T1", "task", { title: "t1", dueAt: "2027-01-05" }, "offen"), r("F1", "deadline", { title: "f1", dueAt: "2027-01-05" }, "offen"), r("T2", "task", { title: "t2", dueAt: "2027-01-05" }, "offen"), r("T3", "task", { title: "t3", dueAt: "2026-12-01" }, "erledigt")];
  const documents = [{ id: "D1", originalName: "D1.pdf", category: "Wohnen", documentDate: "2026-12-20", status: "geprüft", createdAt: am, notes: "" }];
  const relations = [v("C-aufgabe", "case", "T1", "task"), v("C-brief", "case", "D1", "document"), v("F1", "deadline", "D1", "document"), v("C-person", "case", "P", "person"), v("T2", "task", "P", "person"), v("C-fertig", "case", "T3", "task")];
  const c = buildFamilyCockpit({ records, relations, documents, versions: [], auditLog: [], memoryDrafts: [], now: new Date("2026-12-30T10:00:00Z") }).cases, offen = c.filter((x) => x.offen).map((x) => x.title).sort();
  assert.deepEqual(offen, ["aufgabe", "brief"]); assert.deepEqual(c.slice(0, 2).map((x) => x.offen), [true, true], "Wartendes steht oben");
  console.log("🟢 2.28.152 Vorgänge: offen nur mit eigener Aufgabe oder Frist (auch über einen Brief), nicht über dieselbe Person, nicht mit Erledigtem"); }
