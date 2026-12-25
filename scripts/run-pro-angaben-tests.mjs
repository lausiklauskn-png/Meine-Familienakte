// 2.28.144: Angaben einer einzeln weitergegebenen Unterlage reisen zu Private Brain Pro mit (lib/pro-angaben.ts). Erfundene Unterlage.
import assert from "node:assert/strict";
const p = await import("../lib/pro-angaben.ts"), z = await import("../lib/organizer-ziel.ts");
const d = { id: "DOC-1", titel: "Bescheid · Beispielamt · 04.03.2026", originalName: "Brief 3 von 13.pdf", category: "Korrespondenz", documentDate: "2026-03-04", notes: "FaWoGa: Steuern & Behörden · Dokumentart: Bescheid · Absender: Beispielamt", textAuszug: "Erfundener Text" };
const g = { name: "Brief 3 von 13.pdf", groesse: 12, sha256: "a".repeat(64) }, o = JSON.parse(p.angabenIndex(d, "Steuern & Behörden", g)), e = o.dateien[0];
assert.deepEqual([o.format, o.fassung, o.app, o.dateien.length], ["datei-organizer-index", 1, "Familienakte", 1]);
assert.deepEqual([e.schriftstueck, e.absender, e.datum, e.kategorie, e.titel, e.sha256, e.name, e.text], ["Bescheid", "Beispielamt", "2026-03-04", "Steuern & Behörden", d.titel, g.sha256, g.name, "Erfundener Text"]);
assert.match(p.angabenBezug("DOC-1"), /^organizer-akte-DOC-1$/); assert.ok(z.indexFuer(JSON.stringify(o), o.dateien), "dasselbe Format wie beim Organizer");
const leer = JSON.parse(p.angabenIndex({ ...d, titel: null, documentDate: null, notes: "Absender: unbekannt", textAuszug: "" }, "", g)).dateien[0]; assert.deepEqual(Object.keys(leer).sort(), ["groesse", "name", "pfad", "sha256"], "Unbekanntes wird nicht erfunden");
console.log("🟢 An Private Brain Pro: Art, Absender, Datum, Bereich, Titel und Text reisen mit; Unbekanntes bleibt weg\nAngaben: 1 Probe grün");
