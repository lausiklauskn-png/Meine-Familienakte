// 2.28.123 (HS4/DO zu #411): „Direkt mit Claude“ der Akte (Mit KI bearbeiten, Organizer im Rahmen) – Antwortlänge 8000 Token
// (Teile bis 50 Dateien) und die Tagesgrenze der Akte gilt auch hier (vorher nur im Chat). Gegenprobe: unter der Grenze wird gefragt.
const assert = (await import("node:assert/strict")).default;
const { tagesgrenzeErreicht, DIREKT_MAX_TOKENS } = await import("../app/claude-direkt.ts");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const g = { jeAuftragEur: 0.5, jeTagEur: 5 };
const voll = tagesgrenzeErreicht({ tag: "2026-12-17", eur: 5.01, auftraege: 40 }, g);
assert.ok(voll && /Tagesgrenze/.test(voll) && /5,01 € von 5,00 €/.test(voll), voll);
gruen(`Tagesgrenze erreicht → keine Anfrage, Grund: „${voll.slice(0, 70)}…“`);
assert.equal(tagesgrenzeErreicht({ tag: "2026-12-17", eur: 4.99, auftraege: 39 }, g), null);
gruen("Gegenprobe: unter der Grenze (4,99 € von 5 €) wird gefragt");
assert.equal(DIREKT_MAX_TOKENS, 8000);
gruen("Antwortlänge 8000 Token (Teil mit bis zu 50 Dateien)");
console.log(`\nDirekt mit Claude (Akte): ${n} grün`);
