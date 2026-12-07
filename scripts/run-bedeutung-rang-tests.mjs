// Probe S12 Punkt 1: Rangfolge der Bedeutungssuche wie in der Privaten Akte (lib/bedeutung-rang.ts).
//  1. Gleichheit mit Sage Modul 04 selbst (public/sbkim/04_match.js, queryLocal hybrid) – Reihenfolge der Abschnitte je Frage.
//  2. Messung am festen Satz tests/fixtures/bedeutung-satz.json: Treffer unter den ersten 3, alter Stand (roher Cosinus) gegen neu,
//     dazu die Wortsuche (family-search), die unverändert bleibt. Gegenprobe: der alte Stand muss schlechter abschneiden.
// Vektoren: Ersatz ohne Sprachmodell (Buchstaben-Dreiergruppen in 384 Fächern, dazu ein gemeinsamer Anteil – e5 liegt auch bei Fremdem
// um 0,82). Das misst die Rangfolge, nicht das Modell; mit e5-small selbst ist der Satz in der Probe nicht gerechnet.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { bedeutungRang, hybridRang, mitteVon, zentriert } from "../lib/bedeutung-rang.ts";
import { interpretFamilySearchQuery, scoreFamilySearchText } from "../lib/family-search.ts";

const satz = JSON.parse(readFileSync(new URL("../tests/fixtures/bedeutung-satz.json", import.meta.url), "utf8"));
const DIM = 384;
const GEMEINSAM = (() => { const v = new Float32Array(DIM); let s = 7; for (let i = 0; i < DIM; i++) { s = (s * 1103515245 + 12345) >>> 0; v[i] = (s / 2 ** 32) - 0.5; } return v; })();
function hash(t) { let h = 2166136261; for (const c of t) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
function ersatzVektor(text) {
  const v = new Float32Array(DIM), w = text.toLocaleLowerCase("de").match(/[\p{L}\p{N}]+/gu) || [];
  for (const wort of w) { const x = ` ${wort} `; for (let i = 0; i + 3 <= x.length; i++) { const h = hash(x.slice(i, i + 3)); v[h % DIM] += (h & 1) ? 1 : -1; } }
  let n = Math.hypot(...v) || 1; for (let i = 0; i < DIM; i++) v[i] /= n;
  const g = Math.hypot(...GEMEINSAM); for (let i = 0; i < DIM; i++) v[i] = v[i] * 0.38 + GEMEINSAM[i] / g * 0.62;
  n = Math.hypot(...v) || 1; for (let i = 0; i < DIM; i++) v[i] /= n;
  return v;
}
const abschnitte = satz.unterlagen.map((u) => ({ id: u.id, text: u.text, vektor: ersatzVektor("passage: " + u.text) }));
const frageVek = (f) => ersatzVektor("query: " + f);

// Fremdes liegt roh hoch (wie bei e5), zentriert um 0.
const roh = [], zen = [], mitte = mitteVon(abschnitte.map((a) => a.vektor));
for (let i = 0; i < abschnitte.length; i++) for (let j = i + 1; j < abschnitte.length; j++) {
  const a = abschnitte[i].vektor, b = abschnitte[j].vektor; let s = 0; for (let k = 0; k < DIM; k++) s += a[k] * b[k];
  roh.push(s); zen.push(zentriert(a, b, mitte));
}
const mittel = (x) => x.reduce((s, v) => s + v, 0) / x.length;
console.log(`ℹ️ Ersatz-Vektoren: roher Cosinus zwischen fremden Unterlagen im Mittel ${mittel(roh).toFixed(2)}, zentriert ${mittel(zen).toFixed(2)}.`);
assert.ok(mittel(roh) > 0.6 && Math.abs(mittel(zen)) < 0.15, "Die Ersatz-Vektoren müssen die Lage von e5 nachstellen (roh hoch, zentriert um 0).");

// 1. Gleichheit mit Sage Modul 04.
const kontext = { console: { info() {}, log() {}, warn() {} }, Float32Array, Math, Object, Array, JSON, Promise, Error, TypeError, RegExp, String, Number, isFinite, Date, Map, Set };
kontext.window = kontext; kontext.globalThis = kontext;
vm.createContext(kontext);
vm.runInContext(readFileSync(new URL("../public/sbkim/04_match.js", import.meta.url), "utf8"), kontext);
let gleich = 0;
for (const f of satz.fragen) {
  const q = frageVek(f.frage);
  kontext.SbkimEmbedding = { embedQuery: async () => q };
  const sage = await kontext.SbkimMatch.queryLocal(f.frage, abschnitte.length, { corpus: abschnitte.map((a, i) => ({ label: String(i), text: a.text, passageVec: a.vektor })), hybrid: true });
  const hier = hybridRang(f.frage, q, abschnitte);
  assert.equal(JSON.stringify(hier.map((t) => String(t.i))), JSON.stringify(Array.from(sage, (t) => t.label)), `Reihenfolge wie Sage Modul 04: „${f.frage}“`);
  sage.forEach((t, n) => assert.ok(Math.abs(t.fused - hier[n].fused) < 1e-12 && Math.abs(t.bm25 - hier[n].bm25) < 1e-9, `Werte wie Sage: „${f.frage}“`));
  gleich++;
}
console.log(`🟢 Rangfolge gleich Sage Modul 04 (queryLocal hybrid) bei ${gleich} von ${satz.fragen.length} Fragen.`);

// 2. Messung: Treffer unter den ersten 3.
const alt = (frage) => {
  // Stand vor S12 (app/private-meaning-index.ts): roher Cosinus, je Unterlage der beste Abschnitt, die besten 20.
  const q = frageVek(frage), m = new Map();
  for (const a of abschnitte) { let s = 0; for (let k = 0; k < DIM; k++) s += q[k] * a.vektor[k]; m.set(a.id, Math.max(m.get(a.id) ?? -1, s)); }
  return [...m].sort((x, y) => y[1] - x[1]).slice(0, 20).map(([id]) => id);
};
const neu = (frage) => bedeutungRang(frage, frageVek(frage), abschnitte).map((t) => t.id);
const wortsuche = (frage) => { const d = interpretFamilySearchQuery(frage); return abschnitte.map((a) => [a.id, scoreFamilySearchText(a.text, d)]).filter(([, s]) => s > 0).sort((x, y) => y[1] - x[1]).map(([id]) => id); };
const zaehle = (verfahren) => satz.fragen.filter((f) => verfahren(f.frage).slice(0, 3).includes(f.soll)).length;
const n = satz.fragen.length, a3 = zaehle(alt), n3 = zaehle(neu), w3 = zaehle(wortsuche);
const erster = (v) => satz.fragen.filter((f) => v(f.frage)[0] === f.soll).length;
console.log(`ℹ️ Messsatz ${satz.unterlagen.length} Unterlagen, ${n} Fragen – Treffer unter den ersten 3: alt (roher Cosinus) ${a3}/${n}, neu (wie Private Akte) ${n3}/${n}; an erster Stelle alt ${erster(alt)}/${n}, neu ${erster(neu)}/${n}.`);
console.log(`ℹ️ Wortsuche (unverändert) Treffer unter den ersten 3: ${w3}/${n}.`);
for (const f of satz.fragen) if (!neu(f.frage).slice(0, 3).includes(f.soll)) console.log(`   neu nicht unter den ersten 3: „${f.frage}“ → ${neu(f.frage).slice(0, 3).join(", ") || "nichts"}`);
for (const f of satz.fragen) if (!alt(f.frage).slice(0, 3).includes(f.soll)) console.log(`   alt nicht unter den ersten 3: „${f.frage}“ → ${alt(f.frage).slice(0, 3).join(", ")}`);
assert.ok(n3 >= a3 && erster(neu) >= erster(alt), `Neu nicht schlechter als alt (unter den ersten 3: ${n3} gegen ${a3}; an erster Stelle: ${erster(neu)} gegen ${erster(alt)}).`);
assert.ok(w3 >= 4, `Wortsuche bleibt bei mindestens 4 von ${n} (gemessen ${w3}).`);
// Gegenprobe: der alte Stand (roher Cosinus allein) hat nicht die Rangfolge der Privaten Akte – die ersten drei weichen ab.
const sageDok = (frage) => { const q = frageVek(frage), aus = []; for (const t of hybridRang(frage, q, abschnitte)) { const id = abschnitte[t.i].id; if (!aus.includes(id)) aus.push(id); } return aus.slice(0, 3).join(","); };
const anders = satz.fragen.filter((f) => alt(f.frage).slice(0, 3).join(",") !== sageDok(f.frage)).length;
assert.ok(anders > 0, "Gegenprobe: der alte Stand müsste bei mindestens einer Frage anders reihen als Sage Modul 04.");
console.log(`🟢 Gegenprobe: der alte Stand reiht bei ${anders} von ${n} Fragen die ersten drei anders als Sage Modul 04 (rot gegen die neue Probe).`);

// Kleinigkeiten: leer, kleiner Bestand ohne Mittelwert bleibt ungefiltert, Fremdes ohne Wort fällt bei Mittelwert heraus.
assert.deepEqual(bedeutungRang("  ", frageVek("x"), abschnitte), []);
assert.ok(bedeutungRang("Garantie Waschmaschine", frageVek("Garantie Waschmaschine"), abschnitte.slice(0, 2)).length >= 1, "Zwei Abschnitte: kein Mittelwert, nichts gefiltert.");
const treffer = bedeutungRang("Garantie Waschmaschine", frageVek("Garantie Waschmaschine"), abschnitte);
assert.equal(treffer[0].id, "d1"); assert.ok(treffer[0].imText && treffer[0].wort, "Die Wörter stehen in der Unterlage.");
assert.ok(treffer.length < abschnitte.length, "Fremdes ohne Wort und ohne Nähe fällt heraus.");
const fremd = bedeutungRang("When is our holiday at the lake?", frageVek("When is our holiday at the lake?"), abschnitte);
assert.ok(fremd.length >= 3 && fremd.every((t, i) => i === 0 || t.fused <= fremd[i - 1].fused || t.fused === 0), "Nie leer: ohne gemeinsames Wort füllen die nächstliegenden auf (hinten).");
console.log("🟢 Bedeutungssuche: Rangfolge wie die Private Akte (BM25 + Vektor, RRF, zentriert).");
