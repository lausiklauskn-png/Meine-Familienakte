import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { maskieren, runMaskeSelfTests } from "../lib/maske.ts";

// Maske (Pseudo-Knopf): verbesserte Erkennung auf dem echten Modul 25 (byte-1:1, Pin in run-ki-auftrag-tests.mjs).
const fenster = {};
new Function("window", "self", "globalThis", readFileSync("public/native/25_pseudonym.js", "utf8"))(fenster, fenster, fenster);
const p = fenster.SbkimPseudonym || globalThis.SbkimPseudonym;
assert.ok(p, "Modul 25 hat sich nicht angemeldet.");
for (const test of runMaskeSelfTests(p)) {
  assert.equal(test.passed, true, `${test.label}: ${test.summary}`);
  console.log(`🟢 ${test.label}: ${test.summary}`);
}
// Gegenprobe 2.28.136: mit dem alten Stand bleiben Versichertennummer in Gruppen, Kartennummer und Straße mitten im Satz lesbar.
{
  const satz = "Versicherte A 123 456 780, Karte 4111 1111 1111 1111, sie wohnt Am Alten Markt 7 und zieht um. Rückruf unter (0171) 9876543 oder 01719876543, bitte auf DE03 1203 0000 0000 2020 51 zahlen.", leer = { personen: [], stellen: [] };
  globalThis.__maske11Aus = true; const alt = maskieren(p, satz, leer).text; delete globalThis.__maske11Aus; const neu = maskieren(p, satz, leer).text;
  for (const w of ["A 123 456 780", "4111 1111", "Alten Markt 7", "(0171) 9876543", "01719876543", "DE03 1203"]) { assert.ok(alt.includes(w), `Gegenprobe: „${w}“ schon im alten Stand verdeckt`); assert.ok(!neu.includes(w), neu); }
  console.log("🟢 Gegenprobe: alter Stand lässt alle sechs lesbar");
}
// Kein Netzweg: die Maske und der Knopf rufen nichts im Netz auf.
for (const datei of ["lib/maske.ts", "app/pseudo-knopf.tsx"]) {
  const q = readFileSync(datei, "utf8").replace(/\/\/.*$/gm, "");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|import\(\s*["']https?:/.test(q), `${datei} enthält einen Netzaufruf.`);
}
{
  const m = readFileSync("app/mistral-senden.ts", "utf8").replace(/\/\/.*$/gm, "");
  assert.equal((m.match(/\bfetch\s*\(/g) || []).length, 1, "mistral-senden: genau ein Netzaufruf");
  assert.ok(/fetch\(MISTRAL_ADRESSE/.test(m) && !/XMLHttpRequest|WebSocket|sendBeacon/.test(m), "mistral-senden geht nur an Mistral");
}
console.log("🟢 Kein Netzweg in Maske und Pseudo-Knopf; einziger Weg hinaus ist mistral-senden (nur Mistral)");
console.log("Maske: alles grün");
