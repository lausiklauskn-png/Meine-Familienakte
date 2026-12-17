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
// Prüfung Runde 2 (M4): enger Textriegel und Ausnahmen – erfunden
const fall = (titel, text, bereich = "Archiv") => istGesundheitsUnterlage({ bereich, titel, text });
assert.ok(fall("Schreiben 12.03.2026", "Sehr geehrte Patientin, Diagnose: J45.9, Therapie fortsetzen.", "Energie & Versorgung"), "Arztbrief mit falschem Bereich");
assert.ok(fall("Bescheinigung", "Hiermit wird bescheinigt, dass Frau X arbeitsunfähig ist.", "Rente, Arbeit & Sozialversicherung"), "AU im Bereich Rente");
assert.ok(!fall("Rechnung · Autohaus Krähenwinkel", "Fehlerdiagnose am Fahrzeug, Befund: Bremsen verschlissen", "Gesundheit & Pflege"), "Werkstatt bleibt nicht hängen");
assert.ok(!fall("Steuerbescheid 2025", "Krankheitskosten als außergewöhnliche Belastung, Finanzamt Beispielstadt", "Gesundheit & Pflege"), "Steuerbescheid");
assert.ok(!fall("Rechnung · Tierarztpraxis Pfote", "Diagnose: Otitis beim Hund, Therapie mit Tropfen"), "Tierarzt");
assert.ok(!fall("Entgeltabrechnung März", "Arbeitnehmerbeiträge zur gesetzlichen Krankenversicherung 281,87"), "Lohnabrechnung");
gruen("Textriegel: Arztbrief/AU mit falschem Bereich bleiben hier; Werkstatt, Steuerbescheid, Tierarzt, Lohnabrechnung gehen");
globalThis.__gesundheitKi2Alt = true;
const alt = [fall("Schreiben 12.03.2026", "Diagnose: J45.9, Therapie fortsetzen.", "Energie & Versorgung"), fall("Rechnung · Autohaus Krähenwinkel", "Fehlerdiagnose", "Gesundheit & Pflege")];
delete globalThis.__gesundheitKi2Alt;
assert.deepEqual(alt, [false, true]);
gruen("Gegenprobe Stand vor Runde 2 (__gesundheitKi2Alt): Arztbrief im falschen Bereich ginge hinaus, Werkstatt bliebe hängen");
// Strom/Gas/Wasser nur als ganzes Wort (document-intake): „Gastritis“, „Wassereinlagerung“ sind keine Energie
const { buildDocumentIntakePlan } = await import("../lib/document-intake.ts");
const plan = (name, text) => buildDocumentIntakePlan({ file: { name, size: 10, textHint: text }, source: "upload", documents: [] }).lifeArea;
const arzt = plan("Dokumentscan 0815.txt", "Praxis Rabenhorst. Befund: Gastritis, leichte Wassereinlagerung.");
const strom = plan("Dokumentscan 0816.txt", "Stadtwerke: Ihre Stromabrechnung 2025");
globalThis.__intakeEnergieAlt = true; const arztAlt = plan("Dokumentscan 0815.txt", "Praxis Rabenhorst. Befund: Gastritis, leichte Wassereinlagerung."); delete globalThis.__intakeEnergieAlt;
assert.ok(arzt !== "Energie & Versorgung" && strom === "Energie & Versorgung" && arztAlt === "Energie & Versorgung", JSON.stringify({ arzt, strom, arztAlt }));
gruen(`Eingang: Arztbrief mit „Gastritis“ → ${arzt} (vorher ${arztAlt}), Stromabrechnung bleibt Energie`);
const { mitsendenText, mitsendenFrage } = await import("../lib/gesundheit-ki.ts");
assert.ok(mitsendenText(2) === "Diese 2 jetzt mitsenden" && /nur bei diesem Lauf/.test(mitsendenFrage(2)) && /✦-Fenster/.test(mitsendenFrage(2)));
gruen("„Diese n jetzt mitsenden“ mit Rückfrage – nur dieser Lauf, dauerhaft nur im ✦-Fenster");
console.log(`\nGesundheit zur KI: ${n} grün`);
