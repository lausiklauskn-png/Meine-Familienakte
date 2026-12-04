// Ein Eingabefenster am Kalender (Klaus 04.12.2026): Art statt Schlüsselwort, Kern `lib/kalender-eingabe.ts` (Quelle für die Private Akte).
const assert = (await import("node:assert/strict")).default;
const k = await import("../lib/kalender-eingabe.ts");
const m = await import("../lib/family-memory.ts");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const plan = (art, text) => k.speicherPlan(art, text, m.tagebuchAusText(text), !!m.erinnerungAusText(text)?.wunsch);

assert.deepEqual(k.EINGABE_ARTEN.map((a) => a.art), ["erinnerung", "tagebuch", "notiz"]);
assert.equal(k.eingabeArtAngabe("tagebuch").platzhalter, "Was war heute?");
assert.equal(new Set(k.EINGABE_ARTEN.map((a) => a.platzhalter)).size, 3);
gruen("drei Arten, jede mit eigenem Platzhalter (Tagebuch: „Was war heute?“)");

assert.equal(k.eingabeArt("tagebuch"), "tagebuch"); assert.equal(k.eingabeArt("notiz"), "notiz"); assert.equal(k.eingabeArt("x"), "erinnerung"); assert.equal(k.eingabeArt(undefined), "erinnerung");
gruen("unbekannte Art wird Erinnerung");

let p = plan("tagebuch", "Heute waren wir im Zoo");
assert.deepEqual(p, { tagebuch: true, inhalt: "Heute waren wir im Zoo", erinnerungAnbieten: false, stimmungAnbieten: true });
gruen("Tagebuch ohne Schlüsselwort: Tagebucheintrag mit Stimmung, keine Erinnerung");
p = plan("tagebuch", "Tagebucheintrag: heute Zoo");
assert.equal(p.tagebuch, true); assert.equal(p.inhalt, "Heute Zoo");
gruen("gesprochenes „Tagebucheintrag …“ fällt im Tagebuch weg");

p = plan("erinnerung", "Heute waren wir im Zoo");
assert.equal(p.tagebuch, false); assert.equal(p.erinnerungAnbieten, true); assert.equal(p.stimmungAnbieten, false);
p = plan("erinnerung", "Mach einen Tagebucheintrag: heute Zoo");
assert.equal(p.tagebuch, true); assert.equal(p.inhalt, "Heute Zoo");
gruen("Erinnerung wie bisher; „Tagebucheintrag …“ bleibt als Abkürzung");

p = plan("notiz", "Zählerstand 4711");
assert.deepEqual(p, { tagebuch: false, inhalt: "Zählerstand 4711", erinnerungAnbieten: false, stimmungAnbieten: false });
assert.equal(plan("notiz", "Erinnere mich morgen um 9 Uhr an den Zähler").erinnerungAnbieten, true);
gruen("Notiz ohne Erinnerung – außer der Text will ausdrücklich erinnert werden");

assert.equal(plan("erinnerung", "   ").erinnerungAnbieten, false);
gruen("leerer Text bietet keine Erinnerung an");

const quelle = (await import("node:fs")).readFileSync(new URL("../lib/kalender-eingabe.ts", import.meta.url), "utf8");
assert.ok(!/^import /m.test(quelle), "Kern hat Importe");
gruen("Kern ohne Importe (byte-gleich nachziehbar)");
console.log(`Kalender-Eingabe: ${n} grün`);
