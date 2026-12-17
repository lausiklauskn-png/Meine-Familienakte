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
assert.equal(DIREKT_MAX_TOKENS, 64000);
gruen("Antwortlänge 64 000 Token (2.28.124; alle drei wählbaren Modelle tragen 128K, gestreamt)");
{ const { direktMaxTokens, DIREKT_MIN_TOKENS } = await import("../app/claude-direkt.ts");
  const frisch = { tag: "2026-12-17", eur: 0, auftraege: 0 };
  assert.equal(direktMaxTokens("claude-opus-5-5", frisch, g), 64000);
  assert.equal(direktMaxTokens("claude-haiku-5-5", frisch, g), 64000);
  assert.equal(direktMaxTokens("claude-opus-5-5", { ...frisch, eur: 4.9 }, g), 5000); // 0,10 € Rest / 20 $ je Mio. = 5000
  assert.equal(direktMaxTokens("claude-opus-5-5", { ...frisch, eur: 4.99 }, g), DIREKT_MIN_TOKENS);
  assert.equal(direktMaxTokens("unbekannt", frisch, g), 64000);
  gruen("Tagesgrenze deckelt die Antwortlänge: 5 € frei → 64 000; 0,10 € frei (Opus 20 $/Mio.) → 5000; fast nichts frei → 4000 Mindestmaß"); }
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
// Prüfung Runde 2 (M3): Akte nicht geladen → „nicht geprüft“ statt „kein Leck“; Leck mit Kennung des Schriftstücks
const { PROFIL_FEHLT_GRUND } = await import("../app/claude-direkt.ts");
const nb = leckVorDemSenden("Lohnabrechnung für ⟦NAME-1⟧", null);
assert.ok(nb.leck && nb.grund === PROFIL_FEHLT_GRUND, JSON.stringify(nb));
gruen("Akte nicht geladen → nicht gesendet, Grund „nicht geprüft“ (nicht stillschweigend „kein Leck“)");
const mehrere = "### T1\nRechnung für ⟦NAME-1⟧\n### T2\nStromabrechnung\n### T3\nLohnabrechnung TORE SANDMOOR";
const k3 = leckVorDemSenden(mehrere, profil);
assert.ok(k3.leck && k3.kennung === "T3" && /T3/.test(k3.grund) && !/Tore|Sandmoor/i.test(k3.grund), JSON.stringify(k3));
gruen("Leck mit Kennung: nur T3 zurückhalten, Grund nennt T3, keinen Namen");
// Runde 3 der Prüfung (M1): Markenzeile des Organizers „=== D07 ===“, mehrere Lecks als Liste, nie Namen im Grund
const org = "=== D01 ===\nStromabrechnung ⟦NAME-1⟧\n=== D07 ===\nLohnabrechnung TORE SANDMOOR\n=== D09 ===\nKontoauszug, Inhaber Tore Sandmoor\n=== D10 ===\nMietvertrag ⟦NAME-2⟧";
const ko = leckVorDemSenden(org, profil);
assert.deepEqual(ko.kennungen, ["D07", "D09"], JSON.stringify(ko));
assert.ok(ko.kennung === "D07" && /D07, D09/.test(ko.grund) && !/Tore|Sandmoor/i.test(ko.grund), ko.grund);
assert.deepEqual(leckVorDemSenden(mehrere, profil).kennungen, ["T3"]);
assert.deepEqual(leckVorDemSenden("Lohnabrechnung ⟦NAME-1⟧", profil).kennungen, []);
globalThis.__kennungAlt = true; const koAlt = leckVorDemSenden(org, profil); delete globalThis.__kennungAlt;
assert.deepEqual(koAlt.kennungen, [], JSON.stringify(koAlt));
gruen("Markenzeile „=== D07 ===“: Kennungen D07, D09 als Liste (Grund ohne Namen); „### T3“ weiter; Gegenprobe Stand 65279e1: keine Kennung → ganzer Auftrag bliebe liegen");
// Runde 3 der Prüfung (M2): solange die Akte nicht geladen ist (Start, Tresor zu), gibt es kein Profil → „nicht geprüft“, nichts senden
const { profilWennGeladen, akteProfilMerken, akteProfil } = await import("../app/akte-profil.ts");
const leerProfil = { personen: [], stellen: [] };
akteProfilMerken(profilWennGeladen(false, leerProfil));
const vorLaden = leckVorDemSenden("Lohnabrechnung für TORE SANDMOOR", akteProfil());
akteProfilMerken(profilWennGeladen(true, profil));
const nachLaden = leckVorDemSenden("Lohnabrechnung für TORE SANDMOOR", akteProfil());
globalThis.__profilLeerAlt = true; akteProfilMerken(profilWennGeladen(false, leerProfil)); const altStart = leckVorDemSenden("Lohnabrechnung für TORE SANDMOOR", akteProfil()); delete globalThis.__profilLeerAlt;
assert.ok(vorLaden.leck && vorLaden.grund === PROFIL_FEHLT_GRUND && nachLaden.leck && !altStart.leck, JSON.stringify({ vorLaden, nachLaden, altStart }));
gruen("Akte noch nicht geladen → Profil null → „nicht geprüft“, nichts gesendet; nach dem Laden greift das Profil; Gegenprobe Stand 65279e1: leeres Profil beim Start = „kein Leck“, der Name ginge hinaus");
// 2.28.124 (HS5): abgeschnitten / abgelehnt / leer → lesbarer Fehler statt stiller Rückgabe; Gegenprobe alter Stand
{
  const { direktAntwortText, DIREKT_ABGESCHNITTEN, DIREKT_ABGELEHNT, DIREKT_LEER } = await import("../app/claude-direkt.ts");
  const halb = { content: [{ type: "text", text: '{"plan":[{"id":"D01"' }], stop_reason: "max_tokens" };
  assert.throws(() => direktAntwortText(halb), (e) => e.message === DIREKT_ABGESCHNITTEN && /64\.000 Token/.test(e.message));
  assert.throws(() => direktAntwortText(halb, 5000), (e) => /5\.000 Token, gedeckelt durch den Rest der Tagesgrenze/.test(e.message));
  assert.throws(() => direktAntwortText({ content: [], stop_reason: "refusal" }), (e) => e.message === DIREKT_ABGELEHNT);
  assert.throws(() => direktAntwortText({ content: [{ type: "text", text: "  " }], stop_reason: "end_turn" }), (e) => e.message === DIREKT_LEER);
  assert.throws(() => direktAntwortText(undefined), (e) => e.message === DIREKT_LEER);
  assert.equal(direktAntwortText({ content: [{ type: "text", text: "ok" }, { type: "tool_use" }], stop_reason: "end_turn" }), "ok");
  gruen("Antwort abgeschnitten (max_tokens), abgelehnt oder leer → Fehler mit lesbarem Grund; vollständige Antwort geht durch");
  globalThis.__direktAntwortAlt = true;
  const alt = [direktAntwortText(halb), direktAntwortText({ content: [], stop_reason: "end_turn" })]; delete globalThis.__direktAntwortAlt;
  assert.deepEqual(alt, ['{"plan":[{"id":"D01"', ""]);
  gruen("Gegenprobe alter Stand (__direktAntwortAlt): halbe bzw. leere Antwort käme still zurück");
}
console.log(`\nDirekt mit Claude (Akte): ${n} grün`);
