// B7 (HS2 10.12.2026): Speicher der Hintergrund-Zeilen – eine Zeile je Vorgang, nie ohne Namen, Ende nimmt nur die eigene Zeile.
import assert from "node:assert/strict";
import { runHintergrundSelfTests } from "../lib/hintergrund.ts";
const r = runHintergrundSelfTests();
for (const t of r) { assert.equal(t.passed, true, t.label); console.log(`🟢 ${t.label}`); }
// 2.28.124: Lesungen der Akte – nur die zuletzt gestartete gilt (Startkasten „Unterlagen“ blieb bei Klaus auf 0); Gegenprobe alter Stand
const { neuesteGewinnt } = await import("../lib/neueste-gewinnt.ts");
const spaet = (wert, ms) => new Promise((ok) => setTimeout(() => ok(wert), ms));
const reihe = async () => { const lesung = neuesteGewinnt(); let stand = null;
  const alt = lesung(spaet(0, 60)).then((x) => { if (x.aktuell) stand = x.wert; }); // Start-Lesung: alter Stand (0 Unterlagen), langsam
  const neu = lesung(spaet(27, 10)).then((x) => { if (x.aktuell) stand = x.wert; }); // nach der Ablage: 27, schnell
  await Promise.all([alt, neu]); return stand; };
assert.equal(await reihe(), 27);
console.log("🟢 Lesungen der Akte: die alte, langsame Lesung (0) überschreibt die neue (27) nicht mehr");
globalThis.__neuesteGewinntAlt = true; const alt = await reihe(); delete globalThis.__neuesteGewinntAlt;
assert.equal(alt, 0);
console.log("🟢 Gegenprobe alter Stand (__neuesteGewinntAlt): die zuletzt angekommene alte Lesung setzt 0 – so blieb der Kasten bei 0");
console.log(`Hintergrund: ${r.length + 2} grün`);
