// 2.28.146: Doppelte Unterlagen am Inhalt (lib/doppelte-unterlagen.ts). Wichtigster Fall: Formularbriefe, die sich fast gleichen, sind NIE ein Doppel (24.12.2026 hielt die
// Akte zwei Prüfberichte für denselben Brief). Alle Texte erfunden.
import assert from "node:assert/strict";
import { doppelteUnterlagen, merkmale, paarSchluessel } from "../lib/doppelte-unterlagen.ts";
let gruen = 0, rot = 0; const probe = async (n, f) => { try { const x = await f(); console.log(`🟢 ${n}${x ? ` – ${x}` : ""}`); gruen++; } catch (e) { console.log(`🔴 ${n}: ${String(e.message).slice(0, 400)}`); rot++; } };
const W = "Prüfstelle Beispielstadt Untersuchung Hauptuntersuchung Fahrzeug Halter Ergebnis ohne festgestellte Mängel Plakette zugeteilt nächste Vorführung spätestens Bremsen Beleuchtung Reifen Abgasuntersuchung bestanden Sachverständiger Unterschrift Gebühr einschließlich Umsatzsteuer Zahlung dankend erhalten Bericht aufbewahren Zulassungsstelle vorlegen Kilometerstand abgelesen Motorraum besichtigt".split(" ");
const bericht = (tag, kz, km, geb) => `${W.join(" ")}\nDatum: ${tag}\nKennzeichen XX-${kz} Berichtsnummer 4711${kz}\nKilometerstand ${km}\nGebühr ${geb} EUR`;
/** Texterkennung verliest jedes n-te Wort (nur Buchstaben). */
const verlesen = (t, n) => { let i = 0; return t.replace(/[A-Za-zÄÖÜäöüß]{5,}/g, (w) => ++i % n === 0 ? w.slice(0, 2) + "x" + w.slice(3) : w); };
const suche = (l, o) => doppelteUnterlagen(l, o), gr = (r) => r.gruppen.map((g) => g.ids.join("+")).join();
const A = bericht("05.01.2015", "AB 123", "84211", "112,50");
await probe("Derselbe Brief zweimal gescannt (jedes zwölfte Wort verlesen, Datum einmal ausgeschrieben): gefunden", async () => {
  const r = await suche([{ id: "a", text: A }, { id: "b", text: verlesen(A, 12).replace("05.01.2015", "5. Januar 2015") }, { id: "c", text: "Ganz anderer erfundener Brief. ".repeat(20) }]);
  assert.equal(gr(r), "a+b"); assert.equal(r.gruppen[0].art, "inhalt"); assert.deepEqual(r.gruppen[0].unterschied, []); assert.equal(r.ohneText, 1);
});
await probe("Zwei Prüfberichte (anderes Auto, anderer Tag), Gehalt April und Mai, zwei Rechnungen vom selben Tag mit anderer Nummer: nie ein Doppel", async () => {
  assert.equal(gr(await suche([{ id: "a", text: A }, { id: "b", text: bericht("09.02.2016", "CD 456", "91873", "119,80") }])), "");
  assert.equal(gr(await suche([{ id: "a", text: A }, { id: "b", text: A.replace("05.01.2015", "05.02.2015") }])), "", "nur der Monat ist anders");
  assert.equal(gr(await suche([{ id: "a", text: A }, { id: "b", text: bericht("05.01.2015", "CD 456", "91873", "112,50") }])), "", "gleicher Tag, andere Nummern");
});
await probe("Eine Zahl um ein Zeichen anders (Lesefehler?): wird gezeigt und genannt, nicht verschwiegen", async () => { const r = await suche([{ id: "a", text: A }, { id: "b", text: A.replace("84211", "84271") }]); assert.equal(gr(r), "a+b"); assert.deepEqual(r.gruppen[0].unterschied, ["84211 / 84271"]); });
await probe("Eine Seite fehlt eine Zahl (nicht gelesen): weiter dasselbe", async () => { assert.equal(gr(await suche([{ id: "a", text: A }, { id: "b", text: A.replace("Kilometerstand 84211", "Kilometerstand") }])), "a+b"); });
await probe("Dieselbe Datei zweimal, auch ohne Text; drei gleiche ergeben eine Gruppe; „zwei Briefe“ bestätigt kommt nicht wieder, ein dritter schon", async () => {
  const r = await suche([{ id: "a", checksum: "x" }, { id: "b", checksum: "x" }]); assert.equal(gr(r), "a+b"); assert.equal(r.gruppen[0].art, "datei"); const l = [{ id: "a", text: A }, { id: "b", text: A }]; assert.equal(gr(await suche([...l, { id: "c", text: verlesen(A, 15) }])), "a+b+c");
  const getrennt = new Set([paarSchluessel("b", "a")]); assert.equal(gr(await suche(l, { getrennt })), ""); assert.equal((await suche([...l, { id: "c", text: A }], { getrennt })).gruppen[0].ids.length, 3);
});
await probe("Wenig Text (Quittung) sagt nichts; Seitenzahlen zählen nicht als Nummer", async () => { assert.equal(gr(await suche([{ id: "a", text: "Quittung 12,50" }, { id: "b", text: "Quittung 12,50" }])), ""); assert.deepEqual([...merkmale("a", "Seite 1 von 12").zahlen], []); });
await probe("3000 Unterlagen, davon 300 gleiche Formulare und 5 echte Doppel: genau die 5, in wenigen Sekunden; Anhalten geht", async () => {
  const wort = (n) => { let s = "", x = n * 7919 + 13; for (let i = 0; i < 7; i++) { s += String.fromCharCode(97 + x % 26); x = Math.floor(x / 26) + n * 31 + i; } return s; }, l = [];
  for (let i = 0; i < 2695; i++) l.push({ id: `d${i}`, text: Array.from({ length: 150 }, (_, k) => k % 3 ? wort((i * 37 + k * 11) % 9000) : W[(i + k) % W.length]).join(" ") + ` Nummer ${100000 + i}` });
  for (let i = 0; i < 300; i++) l.push({ id: `f${i}`, text: bericht(`${String(1 + i % 28).padStart(2, "0")}.${String(1 + i % 12).padStart(2, "0")}.${2000 + i % 25}`, `QQ ${1000 + i}`, String(50000 + i * 37), "112,50") }); for (let i = 0; i < 5; i++) l.push({ id: `z${i}`, text: verlesen(l[i * 100].text, 20) });
  const t = Date.now(), r = await suche(l); const ms = Date.now() - t; assert.equal(r.gruppen.length, 5, gr(r).slice(0, 200)); assert.ok(ms < 20000, `${ms} ms`); const c = new AbortController(); c.abort(); await assert.rejects(suche(l, { abbruch: c.signal })); return `${ms} ms`;
});
await probe("Gegenprobe: ohne den Vergleich von Tag und Nummern (nur ähnliche Wörter) gälten die zwei Prüfberichte als einer", async () => { const x = merkmale("a", A), y = merkmale("b", bericht("09.02.2016", "CD 456", "91873", "119,80")); const g = [...x.woerter].filter((w) => y.woerter.has(w)).length; assert.ok(g / (x.woerter.size + y.woerter.size - g) >= 0.8); });
console.log(`Doppelte Unterlagen: ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
