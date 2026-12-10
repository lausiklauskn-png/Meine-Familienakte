// B7 (HS2 10.12.2026): Speicher der Hintergrund-Zeilen – eine Zeile je Vorgang, nie ohne Namen, Ende nimmt nur die eigene Zeile.
import assert from "node:assert/strict";
import { runHintergrundSelfTests } from "../lib/hintergrund.ts";
const r = runHintergrundSelfTests();
for (const t of r) { assert.equal(t.passed, true, t.label); console.log(`🟢 ${t.label}`); }
console.log(`Hintergrund: ${r.length} grün`);
