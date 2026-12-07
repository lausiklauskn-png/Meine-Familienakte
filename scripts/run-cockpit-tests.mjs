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
const { neueUnterlagenZaehlen, neueUnterlagenText, besuchGrenze, neuSeit } = await import("../lib/neue-unterlagen.ts");
const { VORGAENGE_NAME, KALENDER_SEITE_NAME } = await import("../lib/vorgaenge-name.ts");
assert.equal(VORGAENGE_NAME, "Vorgänge"); assert.equal(KALENDER_SEITE_NAME, "Kalender & Fristen");
const eingang = [{ status: "Prüfung erforderlich" }, { status: "Übernommen", savedDocumentId: "D1" }, { status: "Nicht übernommen" }, { status: "Neu" }, { status: "Neu", dasselbe: true }];
const fristOffen = { recordType: "deadline", status: "offen", data: { fristPruefung: { stand: "erkannt" } } };
const z = neueUnterlagenZaehlen({ eingang, ordnerDateien: 1, tresorUebergaben: 2, records: [fristOffen, { recordType: "deadline", status: "erledigt", data: { fristPruefung: { stand: "erkannt" } } }, { recordType: "task", status: "offen", data: { fristPruefung: { stand: "bestätigt" } } }, { recordType: "deadline", status: "offen", data: {} }] });
assert.deepEqual(z, { eingang: 3, tresor: 2, fristen: 1, gesamt: 6 }, "Neue Unterlagen: nur Wartendes zählt (Eingang + Ordner + Pro-Tresor + unbestätigte Fristen).");
assert.equal(neueUnterlagenZaehlen({ eingang: [], tresorUebergaben: null }).tresor, null, "Ohne offenen Tresor wird nichts geraten.");
assert.equal(neueUnterlagenText(z), "3 im Eingang · 2 im Pro-Tresor · 1 Frist prüfen");
assert.equal(neueUnterlagenText({ eingang: 0, tresor: null, fristen: 0, gesamt: 0 }), "nichts wartet");
assert.equal(neueUnterlagenZaehlen({ eingang: [], records: [{ recordType: "person", status: "offen", data: { fristPruefung: { stand: "erkannt" } } }] }).fristen, 0, "Nur Fristen und Aufgaben zählen (Regel von S4: fristenZuBestaetigen).");
const jetzt = new Date("2026-12-07T12:00:00Z");
assert.equal(besuchGrenze("2026-12-05T08:00:00.000Z", jetzt), "2026-12-05T08:00:00.000Z");
assert.equal(besuchGrenze(null, jetzt), "2026-11-30T12:00:00.000Z", "Erster Besuch: die letzten 7 Tage.");
assert.equal(besuchGrenze("kaputt", jetzt), "2026-11-30T12:00:00.000Z");
const items = [{ occurredAt: "2026-12-06T10:00:00Z", sourceType: "document", id: "a" }, { occurredAt: "2026-12-04T10:00:00Z", sourceType: "record", id: "b" }, { occurredAt: "2026-12-07T09:00:00Z", sourceType: "version", id: "c" }, { occurredAt: "2026-12-07T08:00:00Z", sourceType: "record", id: "d" }];
assert.deepEqual(neuSeit(items, "2026-12-05T00:00:00Z").map((i) => i.id), ["d", "a"], "Neu seit dem Besuch: neueste zuerst, ohne Neuigkeiten der App.");
console.log("🟢 Startkasten „Neue Unterlagen“ zählt nur Wartendes; „Neu in der Akte“ seit dem letzten Besuch (S2)");
