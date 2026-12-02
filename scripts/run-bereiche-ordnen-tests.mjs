// Lebensbereiche ordnen (Plan 02.12.2026 Punkt 5): A–Z, Nächste Frist, Meiste Unterlagen, Zuletzt abgelegt, Eigene.
const assert = (await import("node:assert/strict")).default;
const { bereicheOrdnen } = await import("../lib/bereiche-ordnen.ts");
const l = [{ key: "w", titel: "Wohnen", zahl: 3, frist: "2026-12-20", zuletzt: "2026-11-01" }, { key: "a", titel: "Auto", zahl: 7, frist: null, zuletzt: "2026-12-01" }, { key: "g", titel: "Gesundheit", zahl: null, frist: "2026-12-05", zuletzt: null }];
const k = (art, e) => bereicheOrdnen(l, art, e).map((x) => x.key).join();
assert.equal(k("az"), "a,g,w"); assert.equal(k("meiste"), "a,w,g"); assert.equal(k("frist"), "g,w,a"); assert.equal(k("zuletzt"), "a,w,g"); assert.equal(k("eigene", ["w", "g"]), "w,g,a");
console.log("🟢 Bereiche ordnen: fünf Sortierungen\nBereiche ordnen: 1 grün");
