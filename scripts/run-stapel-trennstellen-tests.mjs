// 2.28.127 Vorschau H „Claude prüft Trennstellen“ (stapel-werkzeug/kern/trennstellen.ts) mit der echten umkehrbaren Maske der Akte
// (claudeTor, Modul 25). Erfundene Seiten. Gegenprobe: `--wurzel <alter Baum>` – dort fehlt das Modul → ROT.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { claudeTor } from "../lib/claude-tor.ts";

const i = process.argv.indexOf("--wurzel"); const wurzel = resolve(i > 0 ? process.argv[i + 1] : ".");
const datei = resolve(wurzel, "stapel-werkzeug/kern/trennstellen.ts");
if (!existsSync(datei)) { console.log(`🔴 kern/trennstellen.ts fehlt in ${wurzel}`); process.exit(1); }
const k = await import(pathToFileURL(datei).href);
const fenster = {}; new Function("window", "self", "globalThis", readFileSync("public/native/25_pseudonym.js", "utf8"))(fenster, fenster, fenster);
const p = fenster.SbkimPseudonym || globalThis.SbkimPseudonym;
const tor = claudeTor(p, { personen: ["Mara Testfeld"], stellen: [] });
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const z = (...s) => ({ zeilen: s.map((text) => ({ text })) });

// Stapel „scan_0042.pdf“ wie in der Vorschau: 9 Seiten, Linien nach 2, 3 und 7 (vor 3, 4, 8)
const seiten = [
  z("Stadtwerke Nordheim GmbH", "Rechnung Nr. 4711", "Frau Mara Testfeld", "Birkenweg 3, 12345 Musterstadt", "Kundennummer 88 1234", "Seite 1 von 3"),
  z("Seite 2 von 3", "Verbrauch Strom", "Kundennummer 88 1234"),
  z("Seite 3 von 3", "Gesamtbetrag 412,50 €", "Mit freundlichen Grüßen"),
  z("Finanzamt Beispielstadt", "Bescheid für 2025", "Frau Mara Testfeld", "Seite 1 von 2"),
  z("Seite 2 von 2", "Rechtsbehelfsbelehrung"),
  z("Krankenkasse Beispiel", "Mitteilung", "Seite 1 von 2"),
  z("Seite 2 von 2", "Mit freundlichen Grüßen"),
  z("Hausverwaltung Ahorn GmbH", "Nebenkostenabrechnung 2025", "Seite 1 von 2"),
  z("Seite 2 von 2", "Guthaben 31,20 €"),
];
const teile = [[0, 1], [2], [3, 4, 5, 6], [7, 8]];

{ // 1 angeboten nur bei unsicher
  const sauber = seiten.map((s) => ({ ...s, schlecht: 0 }));
  assert.equal(k.trennUnsicher({ seiten: sauber }, [[0, 1, 2]], []).unsicher, false);
  assert.ok(k.trennUnsicher({ seiten: sauber }, teile, [2]).gruende.includes("unsicherer Schnitt"));
  assert.ok(k.trennUnsicher({ seiten: sauber.map((s, j) => ({ ...s, schlecht: j === 4 ? 9 : 0 })) }, [[0, 1, 2, 3, 4]], []).gruende.includes("schlecht gelesen"));
  gruen("Knopf nur bei unsicherem Stapel (sicher: kein Knopf; gestrichelt oder schlecht gelesen: angeboten)");
}
{ // 2 Auftrag pseudonymisiert, Linien genannt
  const a = k.trennAuftrag(tor, seiten, teile);
  const draussen = ["Mara", "Testfeld", "Birkenweg"].filter((w) => a.auftrag.includes(w));
  assert.deepEqual(draussen, [], `Claude sieht echte Angaben: ${draussen}`);
  assert.ok(a.auftrag.includes("Stadtwerke Nordheim GmbH") && a.auftrag.includes("Seite 3 von 3"), "Firma und Seitenzahl bleiben lesbar");
  assert.ok(a.auftrag.includes("VOR dieser Seite): 3, 4, 8"), a.auftrag.slice(0, 400));
  assert.equal(a.gesendet.length, 9); assert.equal(a.alleZurueck, false);
  gruen(`Auftrag pseudonymisiert (${Object.keys(a.map).length} Platzhalter), Trennstellen 3, 4, 8 genannt`);
  // 3 Antwort = Daten: nur gültige Vorschläge, Rückweg lokal
  const tok = Object.keys(a.map).find((x) => a.map[x].includes("Testfeld")) || "⟦NAME-1⟧";
  const antwort = 'Gern: ```json\n[{"vor":3,"urteil":"weg","grund":"Seite 3 setzt die Rechnung an ' + tok + ' fort"},{"vor":6,"urteil":"neu","grund":"eigener Briefkopf Krankenkasse"},' +
    '{"vor":4,"urteil":"stimmt","grund":"neuer Briefkopf"},{"vor":8,"urteil":"stimmt"},{"vor":1,"urteil":"neu"},{"vor":12,"urteil":"neu"},{"vor":5,"urteil":"weg"},{"vor":8,"urteil":"loeschen"},{"vor":"x"}]\n```';
  const v = k.trennAntwortLesen(tor, antwort, a.map, teile, a.gesendet);
  assert.deepEqual(v.map((x) => `${x.vor}${x.urteil}`), ["3weg", "4stimmt", "6neu", "8stimmt"]);
  assert.ok(v[0].grund.includes("Mara Testfeld"), v[0].grund);
  assert.equal(k.trennZusammenfassung(v), "Claude: 2 stimmt · 1 fehlt · 1 zu viel");
  assert.equal(k.trennAntwortLesen(tor, "Ich kann das nicht.", a.map, teile, a.gesendet), null);
  gruen(`Antwort: ${k.trennZusammenfassung(v)}; Ungültiges fällt weg, Grund zurückübersetzt; unlesbare Antwort → null`);
  // 4 Claude ändert nie selbst: nur Angetipptes
  const schnitte = new Map([[2, "vorschlag"], [3, "sicher"], [7, "vorschlag"]]);
  assert.equal(k.vorschlagGilt(v[0], schnitte), true); assert.equal(k.vorschlagGilt(v[2], schnitte), true);
  let m = k.vorschlagAnwenden(schnitte, v[0], "hand"); m = k.vorschlagAnwenden(m, v[2], "hand"); m = k.vorschlagAnwenden(m, v[1], "hand");
  assert.deepEqual([...m.keys()].sort((x, y) => x - y), [3, 5, 7]); assert.equal(m.get(5), "hand");
  assert.deepEqual([...schnitte.keys()], [2, 3, 7], "die alten Schnitte bleiben unberührt");
  assert.equal(k.vorschlagGilt(v[0], m), false, "nach dem Übernehmen gilt „weg“ nicht mehr");
  gruen("Nur Übernommenes ändert die Linien (weg: Schnitt 2 fort, neu: Schnitt 5 „hand“), alte Schnitte unberührt");
}
{ // 5 Leck: Seite bleibt hier, Rest geht; nur Leck → nichts hinaus
  const leckTor = { ...tor, verdecken: (t, m) => { const r = tor.verdecken(t, m); return /GEHEIMSACHE/.test(r.text) ? { ...r, leck: "GEHEIMSACHE" } : r; } };
  const s2 = [...seiten]; s2[4] = z("GEHEIMSACHE", "Seite 2 von 2");
  const a = k.trennAuftrag(leckTor, s2, teile);
  assert.deepEqual(a.zurueck, [5]); assert.ok(!a.auftrag.includes("GEHEIMSACHE") && a.auftrag.includes("### Seite 5\n(zurückgehalten)"));
  const v = k.trennAntwortLesen(tor, '[{"vor":5,"urteil":"neu","grund":"x"}]', a.map, teile, a.gesendet);
  assert.deepEqual(v, [], "kein Vorschlag an einer zurückgehaltenen Seite");
  assert.equal(k.trennAuftrag(leckTor, [z("GEHEIMSACHE")], [[0]]).alleZurueck, true);
  gruen("Seite mit Leck bleibt hier (Seite 5 zurückgehalten, kein Vorschlag dort); nur Leck → nichts geht hinaus");
}
{ // 6 großer Stapel: nur die Umgebung der Stellen geht
  const gross = Array.from({ length: 120 }, (_, j) => z(`Seite ${j + 1}`, "Text"));
  const gt = [Array.from({ length: 60 }, (_, j) => j), Array.from({ length: 60 }, (_, j) => 60 + j)];
  const a = k.trennAuftrag(tor, gross, gt, { extra: [99] });
  assert.deepEqual(a.gesendet, [60, 61, 62, 99, 100, 101]);
  gruen(`Großer Stapel (120 Seiten): nur ${a.gesendet.length} Seiten um die Stellen gehen hinaus`);
}
console.log(`\n${n} Proben grün (Trennstellen)`);
