import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runContextLinkingSelfTests } from "../lib/family-context-linking.ts";

const root = process.cwd();
const read = (file) => readFileSync(resolve(root, file), "utf8");
const portal = read("app/health-portal.tsx");
const vault = read("app/local-vault.ts");
const styles = read("app/globals.css");
const manifest = JSON.parse(read("lib/system-check-manifest.json"));

const tests = runContextLinkingSelfTests();
assert.equal(tests.length, 7, "Für die neue Kontextverknüpfung müssen genau sieben praktische Testfälle vorhanden sein.");
for (const test of tests) {
  assert.equal(test.passed, true, `${test.label}: ${test.summary}`);
  console.log(`🟢 ${test.label}: ${test.summary}`);
}

assert.ok(manifest.completedCapabilities.includes("Intelligente Dokument-Memory-Vorgangsverknüpfung v1"), "Die neue Verknüpfungsstufe fehlt im gemeinsamen Systemstand.");
assert.ok(manifest.contextLinkingReuse.length >= 7 && manifest.contextLinkingSafety.length >= 8, "Wiederverwendung oder Schutzregeln der Kontextverknüpfung sind unvollständig.");
assert.ok(portal.includes("Möglicher vorhandener Zusammenhang") && portal.includes("Warum vorgeschlagen?") && portal.includes("Nicht verknüpfen"), "Die bestätigungspflichtige Dokument-Verknüpfung ist unvollständig.");
assert.ok(portal.includes("Passendes Dokument gefunden") && portal.includes("Gehört dazu") && portal.includes("Was ist noch offen?"), "Memory-Rückbezug, Kontextanzeige oder offene Vorgangspunkte fehlen.");
assert.ok(portal.includes("Gemeinsame Vorgangschronologie") && /onAddMemoryToCase\(dossier\.id\), data: \{ "data-vorgang-werkzeug": "tagebuch" \}/.test(portal) && /onAddDocumentToCase\(dossier\.id\), data: \{ "data-vorgang-werkzeug": "unterlage" \}/.test(portal), "Die gemeinsame Vorgangsansicht oder die Wiederverwendung vorhandener Eingänge fehlt.");
assert.ok(vault.includes("confirmLocalContextLink") && vault.includes("rejectLocalContextLink") && vault.includes("removeLocalContextLink") && vault.includes("changeLocalContextLink"), "Bestätigen, Ablehnen, Ändern oder Lösen einer Verbindung ist nicht vollständig lokal gespeichert.");
assert.ok(styles.includes(".context-suggestion") && styles.includes(".related-context") && styles.includes(".case-timeline"), "Die responsive Kontext- und Chronologiedarstellung fehlt.");
assert.ok(!portal.includes("OPENAI_API_KEY") && !portal.includes("api.openai.com"), "Die Verknüpfung darf keine kostenpflichtige oder externe OpenAI-API verwenden.");

console.log("🟢 7 von 7 Verknüpfungstests bestanden; keine zweite Datenbank, Suche oder Chronologie erzeugt.");
{ // 2.28.124 (Klaus: Vorgangschronologie „Geschütztes Dokument“ mit Ablagezeit): echter Titel, Briefdatum, ohne Briefdatum ans Ende. Erfunden.
  const { buildCaseTimeline } = await import("../lib/family-context-linking.ts");
  const fall = { id: "CASE-1", recordType: "case", data: { title: "Arbeitsverhältnis · Muster Post AG" }, status: "offen", createdAt: "2026-12-17T20:24:00Z", updatedAt: "2026-12-17T20:24:00Z", source: "Test", notes: null };
  const docs = [
    { id: "D1", originalName: "Versicherungsnachweis · Muster Post AG · 24.02.1997", category: "Arbeit", documentDate: "1997-02-24", addedAt: "2026-12-17T20:24:00Z", notes: "Krankenkasse: Muster BKK" },
    { id: "D2", originalName: "Arbeitsvertrag · Muster Post AG", category: "Arbeit", documentDate: null, addedAt: "2026-12-17T20:24:00Z", notes: "Lohnfortzahlung im Krankheitsfall" },
    { id: "D3", originalName: "Arbeitsbescheinigung · Muster Post AG · 15.02.1999", category: "Arbeit", documentDate: "1999-02-15", addedAt: "2026-12-17T20:24:00Z", notes: "" }];
  const rel = docs.map((d, i) => ({ id: `R${i}`, fromType: "document", fromId: d.id, toType: "case", toId: fall.id, relationType: "gehört zu", createdAt: "2026-12-17T20:24:00Z", source: "Test", notes: null }));
  const input = { documents: docs, records: [fall], relations: rel, decisions: [] };
  const t = buildCaseTimeline(fall.id, input);
  assert.deepEqual(t.map((x) => x.title), [docs[0].originalName, docs[2].originalName, docs[1].originalName]);
  assert.ok(t.every((x) => !/Geschützt/.test(x.title)) && t[0].at.startsWith("1997-02-24") && t[2].at === "", JSON.stringify(t));
  globalThis.__chronologieAlt = true; const alt = buildCaseTimeline(fall.id, input); delete globalThis.__chronologieAlt;
  assert.ok(alt.some((x) => x.title === "Geschütztes Dokument") && alt.some((x) => x.at.startsWith("2026-12-17")), JSON.stringify(alt));
  console.log("🟢 Vorgangschronologie: echter Titel, Briefdatum, ohne Briefdatum ans Ende (nie Ablagezeit); Gegenprobe alter Stand: „Geschütztes Dokument“ mit Ablagetag");
}
