// Probe S12 Punkt 2: Rückweg zur Mail an der abgelegten Unterlage (lib/akte-annahme.ts › mailHerkunftNachtragen, herkunftAusNotiz).
// Vorbild Private Akte (pa_herkunft_v1); hier steht die Herkunft in den Daten der Unterlage (`mailHerkunft`). Alles erfunden.
import assert from "node:assert/strict";
import { herkunftAusNotiz, mailHerkunftNachtragen, rueckwegAnker, rueckwegMoeglich } from "../lib/akte-annahme.ts";

const mail = { konto: "11111111-1111-4111-8111-111111111111", ordner: "INBOX", validity: "123", uid: "7", messageId: "<abschlag@beispiel.invalid>", von: "Stadtwerke <werk@beispiel.invalid>", betreff: "Abschlag", datum: "2026-11-12T08:00:00.000Z" };
let n = 0; const ok = (t) => { n++; console.log(`🟢 ${t}`); };

// 1. Aus dem übernommenen Eingang.
const eingang = [
  { status: "Übernommen", savedDocumentId: "DOC-1", uebergabeVorschlag: { quelle: "Private Brain Pro", mail } },
  { status: "Prüfung erforderlich", savedDocumentId: null, uebergabeVorschlag: { mail } },
  { status: "Übernommen", savedDocumentId: "DOC-2", uebergabeVorschlag: { quelle: "Datei-Organizer" } },
  { status: "Übernommen", savedDocumentId: "DOC-4", uebergabeVorschlag: { mail: { von: "Jemand", betreff: "ohne Kennung" } } },
];
const docs = [{ id: "DOC-1", notes: "Aus Mail von Stadtwerke, 12.11.2026 · Betreff „Abschlag“" }, { id: "DOC-2", notes: null }, { id: "DOC-3", notes: null }, { id: "DOC-4", notes: null }];
const r = mailHerkunftNachtragen(eingang, docs);
assert.equal(r.length, 1); assert.equal(r[0].id, "DOC-1"); assert.equal(r[0].mail.messageId, mail.messageId); assert.equal(r[0].mail.uid, "7");
ok("Übernommener Eingang mit Mail-Herkunft → die Unterlage bekommt sie; wartende, fremde und unvollständige (ohne Kennung) nicht");
assert.deepEqual(mailHerkunftNachtragen(eingang, [{ ...docs[0], mailHerkunft: { messageId: "<alt@x>" } }]), []);
ok("Vorhandene Herkunft wird nie überschrieben (kein zweites Schreiben)");

// 2. Alte Unterlagen: einmal aus einem sicheren Anker in der Notiz.
const anker = rueckwegAnker(mail);
const mitAnker = `Aus Mail von Stadtwerke · Rückweg https://beispiel.invalid/apps/pb-mail/index.html${anker}`;
const ausNotiz = herkunftAusNotiz(mitAnker);
assert.ok(ausNotiz && ausNotiz.konto === mail.konto && ausNotiz.ordner === "INBOX" && ausNotiz.uid === "7" && ausNotiz.messageId === mail.messageId && rueckwegMoeglich(ausNotiz));
assert.equal(rueckwegAnker(ausNotiz), anker, "Derselbe Anker öffnet dieselbe Mail.");
ok("Notiz mit vollständigem Anker #pb-mail=… → Herkunft gelesen, derselbe Anker");
for (const [notiz, warum] of [
  ["Aus Mail von Stadtwerke, 12.11.2026 · Betreff „Abschlag“", "nur der Satz, keine Kennung"],
  ["#pb-mail=%7Bkaputt", "kein JSON"],
  [`#pb-mail=${encodeURIComponent(JSON.stringify({ a: "", f: "", v: "", u: null, m: "" }))}`, "leerer Anker"],
  [`#pb-mail=${encodeURIComponent(JSON.stringify({ a: "k", f: "INBOX", v: "1", u: null, m: "" }))}`, "ohne UID und ohne Message-ID"],
  [null, "keine Notiz"],
]) assert.equal(herkunftAusNotiz(notiz), null, warum);
ok("Gegenprobe: ohne sicheren Anker (nur Satz, kaputt, leer, unvollständig) wird nichts geraten");
const alt = mailHerkunftNachtragen([], [{ id: "ALT", notes: mitAnker }, { id: "SATZ", notes: "Aus Mail von Stadtwerke" }]);
assert.deepEqual(alt.map((e) => e.id), ["ALT"]);
ok("Alte Unterlage: nur die mit Anker bekommt eine Herkunft");

// 3. Eingang hat Vorrang vor der Notiz; dieselbe Unterlage nur einmal.
const zwei = mailHerkunftNachtragen([eingang[0], { ...eingang[0], uebergabeVorschlag: { mail: { ...mail, uid: "8" } } }], [{ id: "DOC-1", notes: mitAnker.replace("%22u%22%3A7", "%22u%22%3A9") }]);
assert.equal(zwei.length, 1); assert.equal(zwei[0].mail.uid, "7");
ok("Eingang vor Notiz, je Unterlage eine Herkunft");
console.log(`🟢 Mail-Herkunft an der Unterlage: ${n} Prüfungen.`);
