// Annahme aus Private Brain Pro (04.12.2026): Protokoll von Private Brain (docs/ARBEITSTISCH.md dort) –
// `akte-bereit` → `akte-hallo` → `akte-ablegen` → `akte-abgelegt`, Herkunft der Mail mit Rückweg.
const assert = (await import("node:assert/strict")).default;
const a = await import("../lib/akte-annahme.ts");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const f = (text, name, type = "application/pdf") => new File([text], name, { type });

const h = a.akteHallo(["Wohnen", "Wohnen", " Auto ", ""], ["content://a/tree/1", "file:///x", "content://a/tree/1"]);
assert.deepEqual(h, { typ: "akte-hallo", akte: "familienakte", name: "Familienakte", protokoll: 1, bereiche: ["Wohnen", "Auto"], orte: ["content://a/tree/1"] });
gruen("akte-hallo: Kennung „familienakte“, Name, Bereiche ohne Doppelte, nur content://-Orte");

const anker = "#pb-mail=" + encodeURIComponent(JSON.stringify({ a: "k1", f: "INBOX", v: "123", u: 7, m: "<a@b>" }));
const herkunft = { art: "mail", konto: "k1", ordner: "INBOX", validity: "123", uid: 7, messageId: "<a@b>", von: "Stadtwerke <werk@beispiel.invalid>", betreff: "Abschlag", datum: "2026-11-12T08:00:00Z", rueckweg: "https://beispiel.invalid/pb/" + anker, fremd: "x" };
const p = a.akteAblegenLesen({ typ: "akte-ablegen", id: "p1", quelle: "private-brain", dateien: [
  { datei: f("%PDF-1", "Rechnung.pdf"), bereich: "Wohnen", titel: "Abschlag November", datum: "2026-11-12", absender: "Stadtwerke", notiz: "bitte prüfen", herkunft },
  { datei: f("%PDF-2", "Rechnung.pdf"), herkunft },
  { datei: f("x", "a/b:c.txt", "text/plain") },
] });
assert.deepEqual(p.teile.map((t) => t.name), ["Rechnung.pdf", "Rechnung (2).pdf", "a_b_c.txt"]);
assert.equal(p.teile[1].datei.name, "Rechnung (2).pdf"); assert.equal(p.teile[0].bereich, "Wohnen"); assert.equal(p.teile[0].notiz, "bitte prüfen");
assert.equal(p.teile[0].mail.messageId, "<a@b>"); assert.equal(p.teile[0].mail.uid, "7"); assert.equal(p.teile[0].mail.fremd, undefined); assert.equal(p.teile[2].mail, undefined);
assert.equal(p.mail.betreff, "Abschlag");
gruen("akte-ablegen: jede Datei ein Teil mit Bereich und Herkunft, gleiche Namen durchgezählt, Namen entschärft, fremde Felder fallen weg");

const q = a.akteAblegenLesen({ id: "p2", dateien: [{ datei: f("", "leer.pdf") }, { datei: f("x", "gut.pdf", "böse typ"), datum: "kein Datum", herkunft: { art: "ordner", von: "x" } }, { bereich: "ohne Datei" }] });
assert.equal(q.teile.length, 1); assert.equal(q.teile[0].datei.type, "application/octet-stream"); assert.equal(q.teile[0].datum, undefined); assert.equal(q.teile[0].mail, undefined);
assert.deepEqual(q.ausgelassen.map((x) => x.grund), ["leer", "keine Datei"]); assert.equal(q.mail, null);
gruen("Unbrauchbare Dateien werden ausgelassen und benannt; der Rest kommt an");

for (const schlecht of [null, {}, { id: "x" }, { id: "x", dateien: [] }, { id: "", dateien: [{ datei: f("x", "a.pdf") }] }, { id: "x", dateien: [{ datei: "kein File" }] }, { id: "x", teile: [{ datei: f("x", "a.pdf") }] }, { id: "x", dateien: Array.from({ length: 31 }, (_, i) => ({ datei: f("x", `a${i}.pdf`) })) }])
  assert.throws(() => a.akteAblegenLesen(schlecht));
gruen("Gegenprobe: leer, ohne Kennung, ohne Datei, kein File, altes Feld „teile“, mehr als 30 → abgewiesen");

const m = a.mailHerkunftLesen(herkunft);
assert.equal(a.herkunftSatz(m), "aus Mail von Stadtwerke, 12.11.2026");
assert.equal(a.herkunftNotiz(m), "Aus Mail von Stadtwerke, 12.11.2026 · Betreff „Abschlag“");
assert.equal(a.rueckwegAnker(m), anker);
assert.deepEqual(a.mailHerkunftLesen({ art: "mail", von: "X", rueckweg: "https://fremd.invalid/" + anker }), { von: "X", konto: "k1", ordner: "INBOX", validity: "123", uid: "7", messageId: "<a@b>" });
assert.ok(a.rueckwegMoeglich(m)); assert.ok(!a.rueckwegMoeglich({ von: "x" })); assert.ok(!a.rueckwegMoeglich(null));
assert.equal(a.mailHerkunftLesen({ von: "x\u0000y" }), null); assert.equal(a.herkunftSatz(null), "");
gruen("Herkunft: Satz, Notiz, Rückweg-Anker in der Form von Private Brain; aus `rueckweg` wird nur der Anker gelesen, nie die Adresse");

assert.deepEqual(a.akteAbgelegt("p1", true, a.annahmeSatz(2, 1, m)), { typ: "akte-abgelegt", id: "p1", ok: true, text: "2 Unterlagen liegen im Eingang der Familienakte (aus Mail von Stadtwerke, 12.11.2026) – dort prüfen und ablegen. Eine Datei wurde nicht angenommen." });
gruen("akte-abgelegt: { id, ok, text }");
console.log(`Annahme aus Private Brain: ${n} grün`);
