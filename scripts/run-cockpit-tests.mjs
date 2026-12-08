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
assert.equal(VORGAENGE_NAME, "Vorgänge"); assert.equal(KALENDER_SEITE_NAME, "Kalender & Fristen");
const eingang = [{ status: "Prüfung erforderlich" }, { status: "Übernommen", savedDocumentId: "D1" }, { status: "Nicht übernommen" }, { status: "Neu" }, { status: "Neu", dasselbe: true }];
const fristOffen = { recordType: "deadline", status: "offen", data: { fristPruefung: { stand: "erkannt" } } };
const z = neueUnterlagenZaehlen({ eingang, ordnerDateien: 1, tresorUebergaben: 2, records: [fristOffen, { recordType: "deadline", status: "erledigt", data: { fristPruefung: { stand: "erkannt" } } }, { recordType: "task", status: "offen", data: { fristPruefung: { stand: "bestätigt" } } }, { recordType: "deadline", status: "offen", data: {} }] });
assert.deepEqual(z, { eingang: 3, tresor: 2, fristen: 1, gesamt: 6 }, "Neue Unterlagen: nur Wartendes zählt (Eingang + Ordner + Pro-Tresor + unbestätigte Fristen).");
assert.equal(neueUnterlagenZaehlen({ eingang: [], tresorUebergaben: null }).tresor, null, "Ohne offenen Tresor wird nichts geraten.");
assert.equal(neueUnterlagenText(z), "3 im Eingang · 2 im Pro-Tresor · 1 Frist prüfen");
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
assert.equal(zeilen[4].titel, "Kita-Anmeldung"); assert.equal(zeilen[6].titel, "Frist erkannt: Widerspruch bis 05.01.");
assert.equal(zeilen.length - 1 + 2, neueUnterlagenZaehlen({ eingang: voll, ordnerDateien: 1, tresorUebergaben: 2, records: [fristRec] }).gesamt, "Liste und Zahl zählen dasselbe (Tresor als eine Zeile mit Anzahl).");
assert.equal(eingangHerkunft({ uebergabeVorschlag: { mail: { art: "mail" } }, file: { name: "a.pdf" } }), "Mail", "Anhang aus einer Mail (Private Brain) trägt „Mail“.");
assert.deepEqual(eingangZeilen({ eingang: [], tresorUebergaben: null }), [], "Nichts wartet: leere Liste.");
console.log("🟢 Startkasten „Eingang“ zählt nur Wartendes und listet es mit Herkunft (Fund 9)");
