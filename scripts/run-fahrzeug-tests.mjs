// B1 (HS2 10.12.2026): Auto ↔ Motorrad im Eingang und im Tagebuch. Erfundene Fahrzeuge, Kennzeichen mit erfundenem Ortskürzel „QX“.
// Gegenprobe: alter Stand (Motorrad zuerst, Teilwörter „strada“/„motoria“, keine Fahrzeuge der Akte) fällt in den Proben 1–4 durch.
import assert from "node:assert/strict";
import { buildDocumentIntakePlan } from "../lib/document-intake.ts";
import { buildMemoryAnalysis } from "../lib/family-memory.ts";

const AUTO = "Auto & Mobilität", MOTO = "Motorrad";
let n = 0, rot = 0;
const test = (name, fn) => { try { fn(); n++; console.log(`🟢 ${name}`); } catch (e) { rot++; console.log(`🔴 ${name}: ${e.message.split("\n")[0]}`); } };
const obj = (id, name, objectType, notes, extra = {}) => ({ id, recordType: "object", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z", status: "aktiv", source: "Probe", notes, data: { name, objectType, ...extra } });
const AKTE = [
  obj("OBJ-1", "Brummwerk Kombi 300", "Auto", "Kennzeichen: QX-ZZ 4711 (erfunden)"),
  obj("OBJ-2", "Knatterfix 125", "Motorrad", null, { kennzeichen: "QX-MR 88" }),
];
const plan = (name, textHint = "", records = []) => buildDocumentIntakePlan({ file: { name, size: 1000, textHint }, source: "file-picker", documents: [], records });
const lang = (s) => `${s}\n\nBei Rückfragen erreichen Sie uns werktags. Diese Mitteilung wurde maschinell erstellt und ist ohne Unterschrift gültig. Bitte bewahren Sie dieses Schreiben sorgfältig auf.`;

test("1 Kennzeichen eines Motorrads der Akte entscheidet, auch wenn „Auto“ im Text steht", () => {
  const p = plan("Werkstattrechnung.pdf", lang("Autowerkstatt Schraubenglück (erfunden)\nRechnung Nr. 2211\nFahrzeug: QX-MR 88\nInspektion, Kette gespannt, Auto-Waschanlage gratis"), AKTE);
  assert.equal(p.lifeArea, MOTO, p.lifeArea);
  assert.equal(p.documentType, "Motorradunterlage");
});
test("2 Kennzeichen eines Autos der Akte entscheidet, auch wenn „Motorrad“ im Text steht", () => {
  const p = plan("Dokumentscan 7.pdf", lang("Hauptuntersuchung Prüfbericht\nAmtliches Kennzeichen QX ZZ4711\nHinweis: Motorrad-Stellplätze befinden sich hinter der Halle."), AKTE);
  assert.equal(p.lifeArea, AUTO, p.lifeArea);
});
test("3 Ohne Fahrzeug der Akte: Auto vor Motorrad", () => {
  assert.equal(plan("Auto und Motorrad Angebot.pdf").lifeArea, AUTO);
});
test("4 Nur ganze Wörter: „Strada“/„Motoria“ in einem Autotext machen kein Motorrad", () => {
  assert.equal(plan("Pkw_Inspektion_Stradella_Service.pdf").lifeArea, AUTO);
  assert.equal(plan("Rechnung_Motoriaweg_12_Pkw.pdf").lifeArea, AUTO);
});
test("5 Gegenprobe: echter Motorradbrief bleibt Motorrad (ohne und mit Auto in der Akte)", () => {
  const brief = lang("Zulassungsbescheinigung Teil I\nFahrzeugklasse L3e – Krafträder\nArt des Aufbaus: Motorrad\nKennzeichen QX-AB 12");
  assert.equal(plan("Motorradbrief.pdf").lifeArea, MOTO);
  assert.equal(plan("Dokumentscan 8.pdf", brief).lifeArea, MOTO);
  assert.equal(plan("Dokumentscan 8.pdf", brief, [AKTE[0]]).lifeArea, MOTO);
});
test("6 Fahrzeugname der Akte (ganzes Wort) wählt das Fahrzeug und nennt es als Objekt", () => {
  const p = plan("TÜV_Knatterfix_125.pdf", "", AKTE);
  assert.equal(p.lifeArea, MOTO);
  assert.equal(p.assignment.steps.find((s) => s.stage === "object")?.selectedLabel, "Knatterfix 125");
});
test("7 Versicherungsbrief mit Kennzeichen bleibt bei Versicherungen", () => {
  assert.equal(plan("Versicherungsschein_Kfz.pdf", "Versicherungsschein Kfz-Haftpflicht QX-MR 88", AKTE).lifeArea, "Versicherungen");
});
test("8 Tagebuch: „Automatisch“ ist kein Auto, Motorrad als ganzes Wort", () => {
  const bereich = (t) => buildMemoryAnalysis({ originalText: t, captureType: "text", records: [], now: new Date("2026-12-10T10:00:00Z") }).lifeArea;
  assert.notEqual(bereich("Automatische Abbuchung der Stromrechnung geprüft"), AUTO);
  assert.equal(bereich("Heute mit dem Auto und dem Motorrad in der Werkstatt"), AUTO);
  assert.equal(bereich("Motorrad aus dem Winterlager geholt"), MOTO);
  assert.notEqual(bereich("Stradivari-Konzert mit Musikerin Motoria besucht"), MOTO);
});
console.log(`Fahrzeug-Proben: ${n} grün, ${rot} rot`);
if (rot) process.exit(1);
