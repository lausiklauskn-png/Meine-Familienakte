// Annahme aus Private Brain Pro (04.12.2026): Protokoll `akte-hallo` / `akte-ablegen` / `akte-abgelegt`, Herkunft der Mail.
const assert = (await import("node:assert/strict")).default;
const a = await import("../lib/akte-annahme.ts");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const u = (t) => new TextEncoder().encode(t);

const h = a.akteHallo(["Wohnen", "Wohnen", " Auto ", ""]);
assert.deepEqual(h, { typ: "akte-hallo", akte: "Familienakte", fassung: 1, bereiche: ["Wohnen", "Auto"] });
gruen("akte-hallo nennt die Akte und ihre Bereiche (ohne Doppelte, ohne Leere)");

const mail = { konto: "k1", ordner: "INBOX", messageId: "<a@b>", von: "Stadtwerke <werk@beispiel.invalid>", betreff: "Abschlag", datum: "2026-11-12T08:00:00Z", fremd: "x" };
const p = a.akteAblegenLesen({ typ: "akte-ablegen", id: "p1", mail, teile: [
  { name: "Rechnung.pdf", typ: "application/pdf", bytes: u("%PDF-1"), bereich: "Wohnen", titel: "Abschlag November", datum: "2026-11-12", absender: "Stadtwerke" },
  { name: "Rechnung.pdf", typ: "application/pdf", bytes: u("%PDF-2") },
  { name: "../../etc/passwd", typ: "text/plain", bytes: u("x") },
] });
assert.equal(p.teile.length, 3);
assert.deepEqual(p.teile.map((t) => t.name), ["Rechnung.pdf", "Rechnung (2).pdf", "_.._etc_passwd"]);
assert.equal(p.teile[0].bereich, "Wohnen"); assert.equal(p.mail.messageId, "<a@b>"); assert.equal(p.mail.fremd, undefined);
gruen("Paket: jeder Anhang ein Teil mit Bereich, gleiche Namen durchgezählt, Pfade entschärft, fremde Felder fallen weg");

const q = a.akteAblegenLesen({ id: "p2", teile: [{ name: "leer.pdf", bytes: new Uint8Array(0) }, { name: "gut.pdf", bytes: u("x"), typ: "böse typ", datum: "kein Datum" }, { bytes: u("x") }] });
assert.equal(q.teile.length, 1); assert.equal(q.teile[0].typ, "application/octet-stream"); assert.equal(q.teile[0].datum, undefined);
assert.deepEqual(q.ausgelassen.map((x) => x.grund), ["leer", "kein brauchbarer Dateiname"]); assert.equal(q.mail, null);
gruen("Unbrauchbare Teile werden ausgelassen und benannt; der Rest kommt an");

for (const schlecht of [null, {}, { id: "x" }, { id: "x", teile: [] }, { id: "", teile: [{ name: "a", bytes: u("x") }] }, { id: "x", teile: [{ name: "a.pdf", bytes: "kein Uint8Array" }] }, { id: "x", teile: Array.from({ length: 31 }, (_, i) => ({ name: `a${i}.pdf`, bytes: u("x") })) }])
  assert.throws(() => a.akteAblegenLesen(schlecht));
gruen("Gegenprobe: leer, ohne Kennung, ohne Datei, falsche Bytes, mehr als 30 Teile → abgewiesen");

assert.equal(a.herkunftSatz(mail), "aus Mail von Stadtwerke, 12.11.2026");
assert.equal(a.herkunftNotiz(mail), "Aus Mail von Stadtwerke, 12.11.2026 · Betreff „Abschlag“");
assert.equal(a.herkunftSatz(null), "");
assert.ok(a.rueckwegMoeglich(mail)); assert.ok(!a.rueckwegMoeglich({ von: "x" })); assert.ok(!a.rueckwegMoeglich(null));
assert.equal(a.mailHerkunftLesen({ von: "x\u0000y" }), null);
gruen("Herkunft: Satz, Notiz, Rückweg nur mit Message-ID oder Konto + Ordner + Betreff");

const r = a.akteAbgelegt("p1", true, a.annahmeSatz(2, 1, mail), [{ name: "Rechnung.pdf", ok: true, bereich: "Wohnen", stand: "eingang" }]);
assert.equal(r.typ, "akte-abgelegt"); assert.equal(r.akte, "Familienakte"); assert.match(r.text, /2 Unterlagen liegen im Eingang der Familienakte \(aus Mail von Stadtwerke, 12\.11\.2026\).*Eine Datei wurde nicht angenommen/);
gruen("akte-abgelegt: Antwort mit Satz und Stand je Teil");
console.log(`Annahme aus Private Brain: ${n} grün`);
