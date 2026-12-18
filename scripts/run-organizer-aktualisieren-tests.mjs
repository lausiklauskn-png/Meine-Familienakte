// 2.28.125: erneute Übergabe aus dem Organizer aktualisiert das vorhandene Dokument (lib/organizer-aktualisieren.ts). Erfundene Daten.
import assert from "node:assert/strict";
import { organizerAktualisierung } from "../lib/organizer-aktualisieren.ts";
const alt = { titel: "Police · Muster Versicherung AG", category: "Versicherungen", documentDate: null,
  notes: "Im Datei-Organizer eingeordnet: Versicherungen · Art: Police · Absender: Muster Versicherung AG · Von dir an der Zeile gesetzt · Für die Steuer: 2025" };
const neu = { titel: "Versicherungsschein · Muster Versicherung AG · 04.03.2026", category: "Haus & Wohnung", documentDate: "2026-03-04",
  notes: "Im Datei-Organizer eingeordnet: Haus & Wohnung · Art: Versicherungsschein · Absender: Muster Versicherung AG · Betrag: 214,50 €" };
const frei = organizerAktualisierung(alt, neu, { titel: false, bereich: false, datum: false });
assert.equal(frei.felder.titel, neu.titel); assert.equal(frei.felder.category, "Haus & Wohnung"); assert.equal(frei.felder.documentDate, "2026-03-04");
assert.match(frei.felder.notes, /Art: Versicherungsschein/); assert.match(frei.felder.notes, /Betrag: 214,50 €/);
assert.match(frei.felder.notes, /Von dir an der Zeile gesetzt/); assert.match(frei.felder.notes, /Für die Steuer: 2025/); assert.doesNotMatch(frei.felder.notes, /Art: Police/);
assert.ok(frei.aenderungen.some((z) => /Titel: „Police · Muster Versicherung AG“ → „Versicherungsschein/.test(z)));
console.log("🟢 Organizer-Angaben überschreiben Titel, Bereich, Datum und die Organizer-Teile der Notiz; eigene Notizteile bleiben; Protokoll alt → neu");
const hand = organizerAktualisierung(alt, neu, { titel: true, bereich: true, datum: false });
assert.equal(hand.felder.titel, undefined); assert.equal(hand.felder.category, undefined); assert.equal(hand.felder.documentDate, "2026-03-04");
console.log("🟢 von Hand geänderter Titel und Bereich bleiben (Protokoll „Titel geändert“/„Bereich geändert“)");
assert.deepEqual(organizerAktualisierung({ ...alt, notes: neu.notes, titel: neu.titel, category: neu.category, documentDate: neu.documentDate }, neu, { titel: false, bereich: false, datum: false }).aenderungen, []);
console.log("🟢 gleiche Angaben → nichts zu tun (kein Protokolleintrag)");
console.log("Organizer aktualisieren: 3 grün");
