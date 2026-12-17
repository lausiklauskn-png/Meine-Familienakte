// 2.28.123 (HS4): Gesundheitsunterlagen bleiben bei „Gesundheit verdecken“ hier – nach Bereich/Art, nicht nach Wörtern. Erfunden.
import assert from "node:assert/strict";
import { istGesundheitsUnterlage, gesundheitAufteilen, gesundheitHinweis } from "../lib/gesundheit-ki.ts";
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const liste = [
  { id: "befund", bereich: "Sonstiges", titel: "Befund · Praxis Rabenhorst · 12.03.2026" },
  { id: "physio", bereich: "", titel: "Verordnung Physiotherapie · Praxis Rabenhorst" },
  { id: "kk", bereich: "Gesundheit & Pflege", titel: "Beitragsbescheid · Schirmchen Krankenkasse" },
  { id: "lohn", bereich: "Arbeit & Einkommen", titel: "Entgeltabrechnung · Krähenwinkel · März 2026", text: "Arbeitnehmerbeiträge zur gesetzlichen Krankenversicherung 281,87" },
  { id: "strom", bereich: "Energie & Versorgung", titel: "Rechnung · Stadtwerke · 01.02.2026" },
];
const { senden, zurueck } = gesundheitAufteilen(liste, (x) => x, true);
assert.deepEqual(zurueck.map((x) => x.id), ["befund", "physio", "kk"]);
assert.deepEqual(senden.map((x) => x.id), ["lohn", "strom"]);
gruen("verdeckt: Befund, Verordnung, Bereich Gesundheit bleiben hier; Lohnabrechnung mit „Krankenversicherung“ im Text geht (kein Wortfilter)");
assert.equal(gesundheitAufteilen(liste, (x) => x, false).zurueck.length, 0);
gruen("frei: alles geht");
assert.equal(gesundheitHinweis(3), "3 Gesundheitsunterlagen nicht gesendet"); assert.equal(gesundheitHinweis(1), "1 Gesundheitsunterlage nicht gesendet");
gruen("Hinweis „n Gesundheitsunterlagen nicht gesendet“");
assert.ok(!istGesundheitsUnterlage({ titel: "Rechnung · Apotheke am Markt" }) && istGesundheitsUnterlage({ art: "Arbeitsunfähigkeitsbescheinigung" }));
gruen("Art entscheidet: Apothekenrechnung nicht, AU schon");
globalThis.__gesundheitKiAlt = true; assert.equal(gesundheitAufteilen(liste, (x) => x, true).zurueck.length, 0); delete globalThis.__gesundheitKiAlt;
gruen("Gegenprobe alter Stand (__gesundheitKiAlt): alles ginge hinaus, auch der Befund");
const { GESUNDHEIT_SCHALTER_KI } = await import("../lib/gesundheit-ki.ts");
const { GESUNDHEIT_SCHALTER } = await import("../lib/claude-akte.ts");
assert.equal(GESUNDHEIT_SCHALTER_KI, GESUNDHEIT_SCHALTER);
gruen("derselbe Schalter wie im ✦-Fenster");
console.log(`\nGesundheit zur KI: ${n} grün`);
