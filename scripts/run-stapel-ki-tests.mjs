// „Mit KI bearbeiten“ (Block P3, stapel-werkzeug/ki-bearbeiten.ts) mit der echten umkehrbaren Maske der Akte (claudeTor = Weg von
// KI-E-Mail und Copilot, Modul 25). Erfundene Briefe. Proben: was die KI sieht, enthält keinen echten Namen; der Vorschlag trägt nach dem
// Rückweg den echten Namen (Gegenprobe nur verdeckt: Absender fehlt im Titel); Berichtigungen nur an der richtigen Stelle, Kennzeichen/
// IBAN/Aktenzeichen geschützt; Zählwerte ohne Text.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { claudeTor } from "../lib/claude-tor.ts";
import * as ki from "../stapel-werkzeug/ki-bearbeiten.ts";

const fenster = {}; new Function("window", "self", "globalThis", readFileSync("public/native/25_pseudonym.js", "utf8"))(fenster, fenster, fenster);
const p = fenster.SbkimPseudonym || globalThis.SbkimPseudonym;
const tor = claudeTor(p, { personen: ["Mara Testfeld"], stellen: [] });
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };

{ // Weg 1 – pseudonymisiert hin, echte Namen zurück
  const teile = [
    { id: "a", text: "Ole Brink\nLindenweg 12, 12345 Musterstadt\nAn: Mara Testfeld, Birkenweg 3\nRechnung vom 03.11.2026 über 412,50 €, zahlbar bis 30.12.2026.\nMit freundlichen Grüßen Ole Brink, Hausmeisterdienst" },
    { id: "b", text: "Stadtwerke Nordheim GmbH\nAbschlag Strom, fällig 15.01.2027.\nHerrn Tore Wiek" },
  ];
  const a = ki.sortierAuftrag(tor, teile, ["Wohnen", "Energie", "Sonstiges"], ["Rechnung", "Abschlag"]);
  assert.equal(a.leck, null);
  const draussen = ["Ole", "Brink", "Mara", "Testfeld", "Lindenweg", "Tore", "Wiek"].filter((w) => new RegExp(`(?<![\\p{L}])${w}(?![\\p{L}])`, "u").test(a.auftrag));
  assert.deepEqual(draussen, [], `KI sieht echte Namen: ${draussen}`);
  assert.ok(a.auftrag.includes("Stadtwerke Nordheim GmbH") && a.auftrag.includes("412,50 €") && a.auftrag.includes("30.12.2026"), "Firma, Betrag, Datum bleiben lesbar");
  const tok = Object.keys(a.map).find((k) => a.map[k] === "Ole Brink"); assert.ok(tok, JSON.stringify(a.map));
  const antwort = `Hier: [{"nr":1,"absender":"${tok}","art":"Rechnung","datum":"2026-11-03","bereich":"Wohnen","frist":"2026-12-30","fristWas":"Zahlung an ${tok}"},{"nr":2,"absender":"Stadtwerke Nordheim","art":"Abschlag","datum":null,"bereich":"Strom","frist":"2027-01-15","fristWas":"Abschlag"},{"nr":9,"absender":"x"}]`;
  const v = ki.sortierAntwortLesen(tor, antwort, a.map, teile, ["Wohnen", "Energie", "Sonstiges"]);
  assert.equal(v.size, 2, "unbekannter Teil fällt weg");
  assert.equal(v.get("a").titel, "Ole Brink – Rechnung – 03.11.2026"); assert.equal(v.get("a").frist.was, "Zahlung an Ole Brink");
  assert.equal(v.get("b").bereich, "", "Bereich nur aus der Liste");
  // Gegenprobe: nur verdeckt (ohne Rückweg) → Absender fehlt im Titel
  const nurVerdeckt = { ...tor, zurueck: (t) => ({ text: t, offen: [] }) };
  const g = ki.sortierAntwortLesen(nurVerdeckt, antwort, a.map, teile, ["Wohnen"]);
  assert.ok(!g.get("a").titel.includes("Ole Brink") && !g.get("a").absender, `Gegenprobe: ${g.get("a").titel}`);
  gruen(`Sortieren: KI sieht keinen echten Namen (${Object.keys(a.map).length} Platzhalter), nach dem Rückweg „${v.get("a").titel}“; Gegenprobe nur verdeckt: „${g.get("a").titel}“`);
}
{ // Weg 2 – Berichtigungen an der richtigen Stelle, Schutz
  const seiten = [{ zeilen: [{ text: "Rechnung vom 1O.12.2026 über 12O,50 €" }, { text: "Kennzeichen: XY-AB 12O" }, { text: "Sehr geehrte Frau Mara Testfeld" }, { text: "IBAN DE89 37O4 0044 0532 0130 00" }] }];
  const a = ki.ocrAuftrag(tor, seiten);
  assert.ok(!/Mara|Testfeld/.test(a.auftrag) && a.leck === null, a.auftrag);
  const ant = JSON.stringify([{ zeile: "S1Z1", alt: "1O.12.2026", neu: "10.12.2026" }, { zeile: "S1Z1", alt: "12O,50", neu: "120,50" }, { zeile: "S1Z2", alt: "12O", neu: "120" },
    { zeile: "S1Z3", alt: [...a.zeilen.get("S1Z3").matchAll(/⟦[^⟧]+⟧/g)][0]?.[0] || "⟦NAME-1⟧", neu: "Anna" }, { zeile: "S1Z1", alt: "gibtsnicht", neu: "x" }, { zeile: "S1Z4", alt: "37O4", neu: "3704" }]);
  const b = ki.ocrAntwortLesen(ant, a.zeilen, seiten);
  assert.equal(b.length, 4, JSON.stringify(b));
  const d = b.find((x) => x.alt === "1O.12.2026"); assert.ok(d && d.s === 13 && d.art === "datum" && !d.schutz);
  assert.ok(b.find((x) => x.alt === "12O,50").art === "betrag");
  assert.ok(b.find((x) => x.zeile === 1).schutz, "Kennzeichen geschützt"); assert.ok(b.find((x) => x.zeile === 3).schutz, "IBAN geschützt");
  assert.equal(ki.berichtigungsArt("VVohnung", "Wohnung"), "VVW"); assert.equal(ki.berichtigungsArt("Tl", "11"), "T1"); assert.equal(ki.berichtigungsArt("B5", "35"), "B3");
  assert.ok(!ki.istGeschuetzt("1O.12.2026", "Rechnung vom 1O.12.2026"), "Gegenprobe: Datum nicht geschützt");
  gruen("Texterkennung prüfen: 4 von 6 Vorschlägen angenommen (Platzhalter und Unbekanntes abgewiesen), Lage im echten Text, Kennzeichen/IBAN geschützt");
}
{ // Lernen – nur Zählwerte
  let z = {};
  z = ki.lernZaehlen(z, { weg: "ocr", art: "O0", entscheidung: "angenommen", stufe: "unsicher" });
  z = ki.lernZaehlen(z, { weg: "ocr", art: "O0", entscheidung: "angenommen", stufe: "unsicher" });
  z = ki.lernZaehlen(z, { weg: "sortieren", art: "Ole Brink", entscheidung: "geaendert", stufe: "Mara Testfeld.pdf" });
  assert.equal(z["ocr|O0|angenommen|unsicher"], 2);
  assert.ok(!/Ole|Brink|Mara|Testfeld|pdf/.test(JSON.stringify(z)), JSON.stringify(z));
  let voll = {}; for (let i = 0; i < 500; i++) voll = ki.lernZaehlen(voll, { weg: i % 2 ? "ocr" : "sortieren", art: ["O0", "T1", "B3", "titel"][i % 4], entscheidung: ["angenommen", "abgelehnt", "geaendert"][i % 3], stufe: ["unsicher", "sicher", "geschuetzt"][i % 3] });
  assert.ok(Object.keys(voll).length <= ki.LERN_MAX_SCHLUESSEL);
  gruen(`Lernen: nur Zählwerte (${JSON.stringify(z)}), kein Text auch bei Namen in der Eingabe (Gegenprobe), begrenzt`);
}
console.log(`\nMit KI bearbeiten: ${n} grün`);
