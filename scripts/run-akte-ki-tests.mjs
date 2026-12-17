// 2.28.123 (HS4/DO zu #411): „Direkt mit Claude“ der Akte (Mit KI bearbeiten, Organizer im Rahmen) – Antwortlänge 8000 Token
// (Teile bis 50 Dateien) und die Tagesgrenze der Akte gilt auch hier (vorher nur im Chat). Gegenprobe: unter der Grenze wird gefragt.
const assert = (await import("node:assert/strict")).default;
const { tagesgrenzeErreicht, DIREKT_MAX_TOKENS, leckVorDemSenden, LECK_GRUND } = await import("../app/claude-direkt.ts");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const g = { jeAuftragEur: 0.5, jeTagEur: 5 };
const voll = tagesgrenzeErreicht({ tag: "2026-12-17", eur: 5.01, auftraege: 40 }, g);
assert.ok(voll && /Tagesgrenze/.test(voll) && /5,01 € von 5,00 €/.test(voll), voll);
gruen(`Tagesgrenze erreicht → keine Anfrage, Grund: „${voll.slice(0, 70)}…“`);
assert.equal(tagesgrenzeErreicht({ tag: "2026-12-17", eur: 4.99, auftraege: 39 }, g), null);
gruen("Gegenprobe: unter der Grenze (4,99 € von 5 €) wird gefragt");
assert.equal(DIREKT_MAX_TOKENS, 8000);
gruen("Antwortlänge 8000 Token (Teil mit bis zu 50 Dateien)");
// 2.28.123 (HS4 3c): Organizer-Text vor dem Senden gegen das Profil der Akte – erfunden
const profil = { personen: ["Tore Sandmoor", "Lerchenstieg 14"], stellen: ["Stadtwerke Beispielstadt"] };
const l1 = leckVorDemSenden("Ordne ein: Lohnabrechnung für TORE SANDMOOR, Lerchenstieg 14", profil);
assert.ok(l1.leck && l1.grund === LECK_GRUND && !/Tore|Sandmoor|Lerchen/i.test(l1.grund), JSON.stringify(l1));
gruen("Leck vor dem Senden: Name in GROSS und Straße aus der Akte → nichts geht hinaus, Grund ohne Namen");
const l2 = leckVorDemSenden("Ordne ein: Lohnabrechnung für ⟦NAME-1⟧, ⟦ADRESSE-1⟧ – Stadtwerke Beispielstadt", profil);
assert.equal(l2.leck, false, JSON.stringify(l2));
gruen("Gegenprobe: verdeckter Text (und Stelle aus der Akte) geht durch");
globalThis.__leckPruefenAlt = true; assert.equal(leckVorDemSenden("Lohnabrechnung für TORE SANDMOOR", profil).leck, false); delete globalThis.__leckPruefenAlt;
gruen("Gegenprobe alter Stand (__leckPruefenAlt): ohne Prüfung ginge der Name hinaus");
console.log(`\nDirekt mit Claude (Akte): ${n} grün`);
