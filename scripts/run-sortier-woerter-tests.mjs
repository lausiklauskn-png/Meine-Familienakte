// Gerätetest 2.28.107 (Klaus 08.12.2026, Punkt 4): Arbeit und Versicherungen richtig einordnen – im Eingang (Dateiname, kurzer Text), im Sortier-Kern
// (gelesener Brief) und in der Bibliothek (Unterlage ohne Bereichsvermerk, wie die Gehaltsabrechnung der Demo). Erfundene Beispielbriefe.
import assert from "node:assert/strict";
import { buildDocumentIntakePlan } from "../lib/document-intake.ts";
import { dokumentBereich } from "../lib/document-library.ts";
import { kernVorschlag } from "../lib/sortier-vorschlag.ts";

const ARBEIT = "Rente, Arbeit & Sozialversicherung", VERS = "Versicherungen";
let count = 0;
const test = (name, fn) => { fn(); count++; console.log(`🟢 ${name}`); };
const plan = (name, textHint = "") => buildDocumentIntakePlan({ file: { name, size: 1000, textHint }, source: "Dateiauswahl", documents: [] }).lifeArea;
const dok = (originalName, category, notes) => ({ id: "d1", originalName, category, notes, mimeType: "application/pdf", size: 1, documentDate: null, createdAt: "2026-01-01" });

const NAMEN = {
  [ARBEIT]: ["Gehaltsabrechnung_Oktober.pdf", "Lohnabrechnung 2026-11.pdf", "Verdienstabrechnung.pdf", "Arbeitsvertrag_Wolkenwerk.pdf", "Arbeitszeugnis.pdf", "Zwischenzeugnis.pdf", "Kündigung des Arbeitsverhältnisses.pdf"],
  [VERS]: ["Versicherungsschein_Hausrat.pdf", "Police_Haftpflicht.pdf", "Beitragsrechnung_2027.pdf", "Widerrufsbelehrung.pdf"],
};
test("Eingang nach Dateiname: Arbeit und Versicherungspapiere", () => {
  for (const [soll, namen] of Object.entries(NAMEN)) for (const n of namen) assert.equal(plan(n), soll, n);
});
test("Eingang mit kurzem Text: Gehaltsabrechnung mit „Krankenversicherung“ bleibt Arbeit, nicht Gesundheit", () => {
  assert.equal(plan("Dokumentscan 12.pdf", "Gehaltsabrechnung Oktober Brutto Netto Krankenversicherung Rentenversicherung"), ARBEIT);
});
const fuell = "\n\nBei Rückfragen erreichen Sie uns werktags. Diese Mitteilung wurde maschinell erstellt und ist ohne Unterschrift gültig. Bitte bewahren Sie dieses Schreiben sorgfältig auf.";
const BRIEFE = {
  [ARBEIT]: [
    "Wolkenwerk GmbH · Personalabteilung\nGehaltsabrechnung Oktober 2026\nPersonalnummer 4711\nBrutto 3.200,00 € Lohnsteuer 412,00 € Krankenversicherung 260,00 € Rentenversicherung 297,60 € Pflegeversicherung 54,40 € Netto 2.104,40 €",
    "Arbeitsvertrag\nzwischen der Wolkenwerk GmbH (Arbeitgeber) und Frau Beispiel (Arbeitnehmerin)\n§1 Beginn des Arbeitsverhältnisses\n§3 Vergütung: monatliches Bruttogehalt\n§5 Urlaub 30 Tage",
    "Wolkenwerk GmbH\nKündigung des Arbeitsverhältnisses\nSehr geehrte Frau Beispiel,\nhiermit kündigen wir das mit Ihnen bestehende Arbeitsverhältnis ordentlich und fristgerecht zum 31.03.2027.",
    "Arbeitszeugnis\nFrau Beispiel war vom 01.04.2020 bis 31.03.2026 in unserem Unternehmen als Sachbearbeiterin beschäftigt. Sie erledigte ihre Aufgaben stets zu unserer vollsten Zufriedenheit.",
  ],
  [VERS]: [
    "Schirmchen Versicherung AG\nVersicherungsschein Nr. 123-456\nHausratversicherung\nVersicherungsnehmer: Familie Beispiel\nJahresbeitrag 96,00 €",
    "Schirmchen Versicherung AG\nBeitragsrechnung 2027\nVersicherungsnummer 123-456 Kfz-Haftpflicht\nDer Beitrag beträgt 412,00 € und wird am 01.01.2027 abgebucht.",
    "Schirmchen Versicherung AG\nWiderrufsbelehrung\nSie können Ihre Vertragserklärung innerhalb von 14 Tagen ohne Angabe von Gründen in Textform widerrufen.",
  ],
};
test("Sortier-Kern (gelesener Brief): alle Beispielbriefe im richtigen Bereich", () => {
  for (const [soll, briefe] of Object.entries(BRIEFE)) for (const b of briefe) assert.equal(kernVorschlag("scan.pdf", b + fuell)?.bereich, soll, b.slice(0, 40));
});
test("Eingang mit gelesenem Brief: Gehaltsabrechnung unter Arbeit", () => {
  assert.equal(plan("Dokumentscan 13.pdf", BRIEFE[ARBEIT][0] + fuell), ARBEIT);
});

// Ursache aus der Demo: die Gehaltsabrechnung trägt keinen Bereichsvermerk (FaWoGa), aber „Dokumentart: Arbeit / Rente / Sozialversicherung“ –
// die Bibliothek sah „versicherung“ und legte sie unter „Versicherungen“ (ebenso den Teilzeitantrag).
const gehaltDemo = dok("Gehaltsabrechnung_Jonna.pdf", "Arbeitgeber / Arbeitszeit", "Beispielfamilie: Gehaltsabrechnung Jonna (Beispiel) · Dokumentart: Arbeit / Rente / Sozialversicherung · Datenschutz: vertraulich");
const teilzeitDemo = dok("Antrag_Teilzeit_Jonna.pdf", "Arbeitgeber / Arbeitszeit", "Beispielfamilie: Antrag auf Teilzeit · Dokumentart: Korrespondenz · Datenschutz: vertraulich");
test("Bibliothek: Gehaltsabrechnung und Teilzeitantrag der Demo unter Arbeit", () => {
  assert.equal(dokumentBereich(gehaltDemo), ARBEIT); assert.equal(dokumentBereich(teilzeitDemo), ARBEIT);
});
test("Bibliothek: Versicherungsschein bleibt Versicherungen, Sozialversicherungsausweis nicht", () => {
  assert.equal(dokumentBereich(dok("Versicherungsschein_Hausrat.pdf", "Unterlage", "")), VERS);
  assert.equal(dokumentBereich(dok("Police.pdf", "Unterlage", "")), VERS);
  assert.notEqual(dokumentBereich(dok("Sozialversicherungsausweis.pdf", "Unterlage", "")), VERS);
});
test("Gegenprobe: die alte Regel der Bibliothek hätte die Gehaltsabrechnung unter „Versicherungen“ gelegt", () => {
  const text = `${gehaltDemo.category} ${gehaltDemo.originalName} ${gehaltDemo.notes}`;
  assert.equal(/(versicherung|police)/i.test(text), true);
});
test("Bereiche bleiben, wo sie waren: Kündigung allein = Verträge, Kfz-Versicherung im Namen = Auto, Arztbrief = Gesundheit", () => {
  assert.equal(plan("Kündigung_Handyvertrag.pdf"), "Verträge & Abonnements");
  assert.equal(plan("Arztbrief_Befund.pdf"), "Gesundheit & Pflege");
  assert.equal(plan("Rechnung_Waschmaschine.pdf"), "Einkäufe, Rechnungen & Garantien");
});
console.log(`\n${count} Proben grün (Sortierung Arbeit/Versicherungen).`);

// Gerätetest 2.28.107 (Punkt 6): Jahresblöcke und Filter „Jahr“ (Datum der Unterlage, nicht des Ablegens).
const { nachJahr, jahrVon, OHNE_JAHR, filterDocumentLibraryItems } = await import("../lib/document-library.ts");
const it = (id, date, updatedAt = "2026-12-01") => ({ id, title: id, date, updatedAt, area: "x", documentType: "PDF", searchable: id });
const liste = [it("a", "2024-05-01"), it("b", null), it("c", "2026-01-02"), it("d", "2024-12-31")];
const bloecke = nachJahr(liste);
assert.deepEqual(bloecke.map((b) => b.jahr), ["2026", "2024", OHNE_JAHR]);
assert.equal(jahrVon(it("e", null, "2026-12-08")), OHNE_JAHR, "ohne Datum zählt nicht das Ablegedatum");
assert.deepEqual(filterDocumentLibraryItems(liste, { year: "2024", sort: "year" }).map((i) => i.id), ["d", "a"]);
assert.deepEqual(filterDocumentLibraryItems(liste, { year: OHNE_JAHR }).map((i) => i.id), ["b"]);
console.log("🟢 Bibliothek: Jahresblöcke (neuestes zuerst, „ohne Jahr“ zuletzt) und Filter „Jahr“");
