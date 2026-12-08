// Gerätetest 2.28.107 (Klaus 08.12.2026, Punkt 5): Versicherungsfall als Vorgang – Verknüpfungen, Vorschlag beim Ablegen, Suche. Erfundene Beispiele.
import assert from "node:assert/strict";
import { fallVerknuepfungen, fallVerknuepfungenNeu, istVersicherungsfall, versicherungsfallVorschlag, vorgangSuchZusatz, VERSICHERUNGSFALL } from "../lib/versicherungsfall.ts";
import { interpretFamilySearchQuery, scoreFamilySearchText } from "../lib/family-search.ts";
import { INTAKE_DOCUMENT_TYPES } from "../lib/document-intake-metadata.ts";
import { buildDocumentIntakePlan } from "../lib/document-intake.ts";

const rec = (id, recordType, data, status = "aktiv") => ({ id, recordType, createdAt: "", updatedAt: "", status, source: null, notes: null, data });
const fall = rec("VORG-000001", "case", { title: "Parkrempler Supermarkt", caseType: VERSICHERUNGSFALL }, "offen");
const anderer = rec("VORG-000002", "case", { title: "Reparatur Waschmaschine", caseType: "Reparatur / Garantie" }, "offen");
const vers = rec("ORG-000001", "organisation", { name: "Schirmchen Kfz-Versicherung", contactType: "Versicherung" });
const vertrag = rec("VERTRAG-000001", "contract", { title: "Kfz-Versicherung Kombi" });
const auto = rec("OBJ-000001", "object", { name: "Brummwerk Kombi", objectType: "Auto" });
const gegner = rec("PER-000009", "person", { displayName: "Otto Fremdfahrer" });
const records = [fall, anderer, vers, vertrag, auto, gegner];
let count = 0;
const test = (name, fn) => { fn(); count++; console.log(`🟢 ${name}`); };

const neu = fallVerknuepfungenNeu(fall.id, { versicherung: vers.id, fahrzeug: auto.id, gegenseite: gegner.id }, records, []);
const relations = neu.map((r, i) => ({ ...r, id: `R${i}`, createdAt: "" }));
test("Art „Versicherungsfall“ erkannt, andere Vorgänge nicht", () => { assert.equal(istVersicherungsfall(fall), true); assert.equal(istVersicherungsfall(anderer), false); });
test("Verknüpfungen: Versicherung, Fahrzeug, Gegenseite – je Rolle; doppelte werden nicht neu angelegt", () => {
  assert.equal(neu.length, 3);
  const v = fallVerknuepfungen(fall, records, relations);
  assert.deepEqual([v.versicherung[0]?.id, v.fahrzeug[0]?.id, v.gegenseite[0]?.id], [vers.id, auto.id, gegner.id]);
  assert.equal(fallVerknuepfungenNeu(fall.id, { versicherung: vers.id }, records, relations).length, 0);
  assert.equal(fallVerknuepfungenNeu(fall.id, { fahrzeug: vers.id }, records, relations).length, 0, "falscher Typ für die Rolle");
});
test("Dokumentart „Versicherungsfall“ wählbar; Schadenmeldung im Eingang wird Versicherungsfall", () => {
  assert.ok(INTAKE_DOCUMENT_TYPES.includes("Versicherungsfall"));
  const p = buildDocumentIntakePlan({ file: { name: "Schadenmeldung_Parkplatz.pdf", size: 10 }, source: "Dateiauswahl", documents: [] });
  assert.equal(p.lifeArea, "Versicherungen"); assert.equal(p.documentType, "Versicherungsfall");
});
test("Ablegen: Schreiben der Versicherung mit Schadennummer → „Gehört zum Versicherungsfall …?“", () => {
  const v = versicherungsfallVorschlag({ text: "Schirmchen Kfz-Versicherung · Ihre Schadennummer 4711 · Wir haben den Schaden reguliert.", dokumentart: "Versicherungsunterlage" }, records, relations);
  assert.equal(v?.fall.id, fall.id); assert.ok(v.gruende.some((g) => /Versicherung/.test(g)));
  assert.equal(versicherungsfallVorschlag({ text: "Gutachten zum Fahrzeug Brummwerk Kombi", dokumentart: "Dokument" }, records, relations)?.fall.id, fall.id);
});
test("Gegenprobe Ablegen: Brief ohne Schadens- oder Namensbezug, erledigter Fall → kein Vorschlag", () => {
  assert.equal(versicherungsfallVorschlag({ text: "Elternbrief Schulausflug Wolkensee", dokumentart: "Korrespondenz" }, records, relations), null);
  const erledigt = [{ ...fall, status: "erledigt" }, ...records.slice(1)];
  assert.equal(versicherungsfallVorschlag({ text: "Schirmchen Kfz-Versicherung Schadennummer", dokumentart: VERSICHERUNGSFALL }, erledigt, relations), null);
});
const findet = (text, wort) => scoreFamilySearchText(text, interpretFamilySearchQuery(wort)) > 0;
test("Suche „Kfz-Versicherung“ findet Vertrag und Fall (über die verknüpfte Versicherung)", () => {
  assert.ok(findet("Kfz-Versicherung Kombi", "Kfz-Versicherung"));
  assert.ok(findet(`Parkrempler Supermarkt ${VERSICHERUNGSFALL} ${vorgangSuchZusatz(fall, records, relations)}`, "Kfz-Versicherung"));
});
test("Gegenprobe Suche: ohne die Namen der Verknüpfungen fände „Kfz-Versicherung“ den Fall nicht", () => {
  assert.equal(findet(`Parkrempler Supermarkt ${VERSICHERUNGSFALL}`, "Kfz-Versicherung"), false);
});
console.log(`\n${count} Proben grün (Versicherungsfall).`);
