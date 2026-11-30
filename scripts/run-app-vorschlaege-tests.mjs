import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { vorschlagNeu, vorschlagAendern, vorschlagWeg, alsGeteilt, buendeln, zumTeilen, vorschlaegeLesen } from "../lib/app-vorschlaege.ts";

// „App ändern“ – Vorschläge (Klaus 30.11.2026): merken, ändern, löschen, bündeln, beim Teilen Namen verdecken.
const fenster = {};
new Function("window", "self", "globalThis", readFileSync("public/native/25_pseudonym.js", "utf8"))(fenster, fenster, fenster);
const p = fenster.SbkimPseudonym || globalThis.SbkimPseudonym;
const t = new Date("2026-11-30T10:42:00Z");
let l = vorschlagNeu([], "  Kalender soll die Woche zeigen. ", "Termine", t);
l = vorschlagNeu(l, "", "x", t); assert.equal(l.length, 1, "leerer Vorschlag wird nicht gemerkt");
l = vorschlagNeu(l, "Frau Mara Testfeld soll im Steckbrief oben stehen.", "Familie", t);
l = vorschlagAendern(l, l[0].id, "Kalender soll\ndie Woche zeigen.");
assert.equal(vorschlaegeLesen(JSON.stringify(l)).length, 2); assert.deepEqual(vorschlaegeLesen("kaputt"), []);
const b = buendeln(l, "2.28.85", t);
assert.equal(b, "Verbesserungsvorschläge Familienakte 2.28.85 – 30.11.2026\n1. Kalender soll die Woche zeigen. (Seite Termine)\n2. Frau Mara Testfeld soll im Steckbrief oben stehen. (Seite Familie)");
console.log("🟢 merken, ändern, bündeln");
const s = zumTeilen(p, b, { personen: [], stellen: [] });
assert.ok(s && !/Mara|Testfeld/.test(s.text) && /Kalender soll die Woche/.test(s.text) && !/PSEUDONYMISIERT/.test(s.text) && s.verdeckt > 0, s?.text);
assert.equal(zumTeilen(undefined, b, { personen: [], stellen: [] }), null, "ohne Maske geht nichts hinaus");
console.log("🟢 beim Teilen Namen verdeckt, ohne Maske nichts");
l = alsGeteilt(l, [l[0].id], t); assert.ok(l[0].geteilt && !l[1].geteilt);
l = vorschlagWeg(l, l[0].id); assert.equal(l.length, 1);
console.log("🟢 geteilt markiert, löschbar");
const q = readFileSync("lib/app-vorschlaege.ts", "utf8");
assert.ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/.test(q), "kein Netzweg");
console.log("App-Vorschläge: alles grün");
