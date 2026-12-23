// 2.28.141 (HS5/Klaus 23.12.2026): Titel nach dem Schema der Akte und Dateiname beim Teilen/Drucken aus dem Titel. Alle Daten erfunden.
import assert from "node:assert/strict";
import { ausgabeName, schemaTitel, schemaVorschlaege, AUSGABE_NAME_LAENGE } from "../lib/titel-schema.ts";
let n = 0; const ok = (was, f) => { f(); n++; console.log(`🟢 ${was}`); };

ok("Dateiname beim Teilen: Titel mit der Endung der Datei, nur sichere Zeichen", () => {
  assert.equal(ausgabeName({ titel: "Rechnung · Probewerk GmbH · 05.03.2024", originalName: "scan_0012.PDF" }), "Rechnung - Probewerk GmbH - 05.03.2024.PDF");
  assert.equal(ausgabeName({ titel: "Az. 3/25: „Fall“ <neu>?", originalName: "a.pdf" }), "Az. 3 25 „Fall“ neu.pdf");
  assert.equal(ausgabeName({ titel: "Vertrag.pdf", originalName: "x.pdf" }), "Vertrag.pdf");
  assert.equal(ausgabeName({ titel: "Müller & Söhne", originalName: "ohne-endung" }), "Müller & Söhne");
  assert.equal(ausgabeName({ titel: "../../geheim", originalName: "b.pdf" }), "geheim.pdf");
});
ok("Ohne brauchbaren Titel bleibt der Dateiname; lange Titel werden gekürzt", () => {
  for (const titel of [null, "", "  ", "...", "CON", "///"]) assert.equal(ausgabeName({ titel, originalName: "Brief.pdf" }), "Brief.pdf");
  const l = ausgabeName({ titel: "Wort ".repeat(60), originalName: "Brief.pdf" }); assert.ok(l.length <= AUSGABE_NAME_LAENGE && /Wort\.pdf$/.test(l), l);
});
ok("Gegenprobe (alter Stand): der alte Dateiname geht hinaus", () => {
  globalThis.__ausgabeNameAlt = true; assert.equal(ausgabeName({ titel: "Rechnung", originalName: "scan_0012.pdf" }), "scan_0012.pdf"); delete globalThis.__ausgabeNameAlt;
});
ok("Schema nur mit Art und dazu Absender oder Datum", () => {
  assert.equal(schemaTitel({ art: "Rechnung", absender: "Probewerk GmbH", datum: "2024-03-05" }), "Rechnung · Probewerk GmbH · 05.03.2024");
  assert.equal(schemaTitel({ art: "Rechnung", absender: null, datum: "2024-03-05" }), "Rechnung · 05.03.2024");
  assert.equal(schemaTitel({ art: "Rechnung", absender: "unbekannt", datum: null }), null);
  assert.equal(schemaTitel({ art: "", absender: "Probewerk GmbH", datum: "2024-03-05" }), null);
});
const notiz = "Im Datei-Organizer eingeordnet: Finanzen · Art: Rechnung · Absender: Probewerk GmbH";
const dok = (id, titel, originalName, o = {}) => ({ id, titel, originalName, category: "Finanzen", notes: notiz, documentDate: "2024-03-05", ...o });
ok("Schon Übergebenes: Dateiname als Titel ist angehakt, ein eigener Name wird angeboten, aber nicht angehakt", () => {
  const v = schemaVorschlaege([dok("a", "RG-4711 final (2)", "RG-4711 final (2).pdf"), dok("b", "document(3)", "document(3).pdf"), dok("c", "Mein eigener Name", "scan_1.pdf"), dok("s", "Scan 12", "blatt.pdf")], []);
  assert.deepEqual(v.map((x) => [x.id, x.neu, x.vorausgewaehlt]), [["a", "Rechnung · Probewerk GmbH · 05.03.2024", true], ["b", "Rechnung · Probewerk GmbH · 05.03.2024", true], ["c", "Rechnung · Probewerk GmbH · 05.03.2024", false], ["s", "Rechnung · Probewerk GmbH · 05.03.2024", true]]);
});
ok("Nicht angeboten: schon nach Schema, von Hand benannt, nicht aus dem Organizer, aussortiert, Angaben fehlen", () => {
  const v = schemaVorschlaege([dok("a", "Rechnung · Probewerk · 05.03.2024", "a.pdf"), dok("b", "b", "b.pdf"), dok("c", "c", "c.pdf", { notes: "FaWoGa: Finanzen · Dokumentart: Rechnung · Absender: Probewerk GmbH" }), dok("d", "d", "d.pdf", { aussortiert: { am: "x" } }), dok("e", "e", "e.pdf", { notes: "Im Datei-Organizer eingeordnet: Finanzen" })],
    [{ id: "1", action: "Titel geändert", recordId: "b", details: "„x“ → „b“ (Von Hand geändert)." }]);
  assert.deepEqual(v, []);
});
ok("Zurückgenommene Handänderung zählt nicht mehr als von Hand", () => {
  const v = schemaVorschlaege([dok("b", "b", "b.pdf")], [{ id: "2", action: "x", recordId: "b", zurueckIds: ["1"] }, { id: "1", action: "Titel geändert", recordId: "b", details: "„x“ → „b“ (Von Hand geändert)." }]);
  assert.equal(v.length, 1);
});
console.log(`Titel und Dateiname: ${n} grün`);
